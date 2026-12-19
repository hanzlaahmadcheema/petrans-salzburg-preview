const {test}=require('node:test');
const assert=require('node:assert/strict');
const register=require('../account-api');

test('account APIs bind every operation to verified identity and hide private fields',async()=>{
  const old=process.env.PETRANS_ACCOUNTS_ENABLED;
  const routes=new Map();
  const app={get:(path,fn)=>routes.set('GET '+path,fn),post:(path,fn)=>routes.set('POST '+path,fn)};
  const account={id:'11111111-1111-4111-8111-111111111111',email:'test@example.com',emailConfirmedAt:'2026-12-01T00:00:00Z'};
  const calls=[];
  let denied=false,limited=false,linkResult=true,providerFailure=false;
  const rows=Array.from({length:21},(_,i)=>({reference:'PET-202612-'+String(100+i),createdAt:'2026-12-16T07:00:00Z',
    totalCents:19950,currency:'EUR',status:'PENDING_OWNER_CONFIRMATION',paymentStatus:'UNPAID',
    id:'PRIVATE_TOKEN',customer:{email:'PRIVATE_EMAIL'},notification:'PRIVATE_INTERNAL',pickup:'Salzburg',destination:'City tour'}));
  register(app,{rateLimit:()=>!limited,authenticate:async()=>{if(denied)throw Object.assign(Error('PRIVATE'),{statusCode:401});return account;},
    store:{profile:async(user,fields)=>{calls.push(['profile',user,fields]);return {...user,...fields,secret:'PRIVATE'};},
      bookings:async(user,cursor)=>{calls.push(['bookings',user,cursor]);if(providerFailure)throw Error('PRIVATE');return rows;},
      link:async(user,ref,token)=>{calls.push(['link',user,ref,token]);return linkResult;}}});
  async function invoke(method,path,{body={},query={},token}={}){
    const result={status:200,headers:{}};
    const res={set:(key,value)=>{result.headers[key]=value;return res;},status:code=>{result.status=code;return res;},json:data=>{result.body=data;return res;}};
    await routes.get(method+' '+path)({ip:'fixture',body,query,get:()=>token},res);
    return result;
  }
  try{
    delete process.env.PETRANS_ACCOUNTS_ENABLED;
    assert.equal((await invoke('GET','/api/account/bookings')).status,503);assert.equal(calls.length,0);
    assert.deepEqual((await invoke('GET','/api/account/session')).body.account,account);
    process.env.PETRANS_ACCOUNTS_ENABLED='true';denied=true;
    assert.equal((await invoke('GET','/api/account/bookings')).status,401);assert.equal(calls.length,0);denied=false;
    assert.equal((await invoke('GET','/api/account/bookings',{query:{user_id:'OTHER'}})).status,422);
    assert.equal((await invoke('POST','/api/account/profile',{body:{fullName:'Test User',id:'OTHER'}})).status,422);
    for(const body of [{fullName:'x'},{fullName:'Test\nUser'},{phoneNumber:'bad'},{phoneNumber:'123'}]){
      assert.equal((await invoke('POST','/api/account/profile',{body})).status,422);
    }
    const profile=await invoke('POST','/api/account/profile',{body:{fullName:'Test User',phoneNumber:'+436600000000'}});
    assert.equal(profile.status,200);assert.equal(profile.body.profile.id,account.id);assert.ok(!JSON.stringify(profile).includes('PRIVATE'));
    const page=await invoke('GET','/api/account/bookings');
    assert.equal(page.body.bookings.length,20);assert.ok(page.body.nextCursor);assert.equal(page.headers['Cache-Control'],'no-store');
    assert.ok(!JSON.stringify(page).includes('PRIVATE'));
    await invoke('GET','/api/account/bookings',{query:{cursor:page.body.nextCursor}});
    assert.equal(calls.at(-1)[1].id,account.id);assert.equal(calls.at(-1)[2].reference,'PET-202612-119');
    for(const cursor of ['bad','!','x'.repeat(600),Buffer.from(JSON.stringify({reference:'OTHER',createdAt:'bad'})).toString('base64url')]){
      assert.equal((await invoke('GET','/api/account/bookings',{query:{cursor}})).status,422);
    }
    const token='22222222-2222-4222-8222-222222222222';
    assert.equal((await invoke('POST','/api/account/link-booking',{body:{reference:'PET-202612-019'}})).status,422);
    assert.equal((await invoke('POST','/api/account/link-booking',{body:{reference:'PET-202612-019',user_id:'OTHER'},token})).status,422);
    const linked=await invoke('POST','/api/account/link-booking',{body:{reference:'PET-202612-019'},token});
    assert.equal(linked.status,200);assert.deepEqual(calls.at(-1),['link',account,'PET-202612-019',token]);
    linkResult=false;assert.equal((await invoke('POST','/api/account/link-booking',{body:{reference:'PET-202612-019'},token})).status,404);
    providerFailure=true;const failed=await invoke('GET','/api/account/bookings');assert.equal(failed.status,503);assert.ok(!JSON.stringify(failed).includes('PRIVATE'));
    limited=true;assert.equal((await invoke('GET','/api/account/session')).status,429);
  }finally{if(old===undefined)delete process.env.PETRANS_ACCOUNTS_ENABLED;else process.env.PETRANS_ACCOUNTS_ENABLED=old;}
});

test('account storage sends bounded service RPCs using only verified ownership arguments',async()=>{
  const store=require('../account-store');
  const previous={url:process.env.SUPABASE_URL,key:process.env.SUPABASE_SECRET_KEY,fetch:global.fetch};
  process.env.SUPABASE_URL='https://qa-account.example.test';
  process.env.SUPABASE_SECRET_KEY='sb_secret_local_fixture';
  const calls=[];
  global.fetch=async(url,options)=>{
    calls.push({url:String(url),args:JSON.parse(options.body)});
    assert.equal(options.headers.apikey,'sb_secret_local_fixture');
    assert.equal(options.redirect,'error');
    return {ok:true,json:async()=>true};
  };
  try{
    const account={id:'11111111-1111-4111-8111-111111111111',email:'test@example.com',emailConfirmedAt:'2026-12-01T00:00:00Z'};
    await store.profile(account,{fullName:'Test User',phoneNumber:'+436600000000',user_id:'OTHER'});
    assert.equal(calls[0].args.verified_user_id,account.id);assert.ok(!JSON.stringify(calls).includes('OTHER'));
    await store.bookings(account,{createdAt:'2026-12-16T00:00:00Z',reference:'PET-202612-019'});
    assert.deepEqual(calls[1].args,{verified_user_id:account.id,before_time:'2026-12-16T00:00:00Z',before_reference:'PET-202612-019',page_size:21});
    await store.link(account,'PET-202612-019','receipt-token');
    assert.equal(calls[2].args.verified_user_id,account.id);assert.equal(calls[2].args.private_booking_token,'receipt-token');
    await store.insertBooking({id:'server-generated',requestId:'ignored'},'server-request-id',account);
    assert.ok(calls[3].url.endsWith('/rest/v1/rpc/petrans_account_book'));
    assert.deepEqual(calls[3].args,{booking:{id:'server-generated',requestId:'server-request-id'},
      verified_user_id:account.id,verified_email:account.email,verified_at:account.emailConfirmedAt});
    global.fetch=async()=>({ok:false});
    await assert.rejects(store.bookings(account),/Account storage unavailable/);
  }finally{
    global.fetch=previous.fetch;
    for(const [key,value]of [['SUPABASE_URL',previous.url],['SUPABASE_SECRET_KEY',previous.key]]){
      if(value===undefined)delete process.env[key];else process.env[key]=value;
    }
  }
});

test('account configuration does not enable Google sign-in until both auth and account storage are configured',async()=>{
  const keys=['PETRANS_ACCOUNTS_ENABLED','PETRANS_BOOKING_STORE','SUPABASE_URL','SUPABASE_PUBLISHABLE_KEY','SUPABASE_SECRET_KEY'];
  const previous=Object.fromEntries(keys.map(key=>[key,process.env[key]]));
  const routes=new Map();const app={get:(path,fn)=>routes.set('GET '+path,fn),post(){}};
  register(app,{rateLimit:()=>true});
  async function config(){
    const result={headers:{}};const res={set(k,v){result.headers[k]=v;return res;},status(n){result.status=n;return res;},json(body){result.body=body;return res;}};
    await routes.get('GET /api/account/config')({ip:'fixture'},res);return result;
  }
  try{
    process.env.PETRANS_ACCOUNTS_ENABLED='true';process.env.SUPABASE_URL='https://qa-account.example.test';
    process.env.SUPABASE_PUBLISHABLE_KEY='sb_publishable_fixture';process.env.PETRANS_BOOKING_STORE='supabase';
    delete process.env.SUPABASE_SECRET_KEY;
    assert.deepEqual((await config()).body,{success:true,configured:false});
    process.env.SUPABASE_SECRET_KEY='sb_secret_fixture';process.env.PETRANS_BOOKING_STORE='legacy';
    assert.deepEqual((await config()).body,{success:true,configured:false});
    process.env.PETRANS_BOOKING_STORE='supabase';
    const ready=await config();
    assert.deepEqual(ready.body,{success:true,configured:true,url:'https://qa-account.example.test',publishableKey:'sb_publishable_fixture'});
    assert.equal(ready.headers['Cache-Control'],'no-store');
    assert.doesNotMatch(JSON.stringify(ready),/sb_secret_fixture/);
  }finally{
    for(const [key,value]of Object.entries(previous)){if(value===undefined)delete process.env[key];else process.env[key]=value;}
  }
});

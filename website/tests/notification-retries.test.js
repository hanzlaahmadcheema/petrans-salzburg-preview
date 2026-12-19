const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {eligible,runRetries,registerRetries}=require('../notification-retries');
const {notificationDeliveryEnabled}=require('../notifications');
const reference='PET-202612-001';
const ready={reference,paymentMethod:'PAY_TO_DRIVER_CASH',paymentStatus:'UNPAID'};

test('Vercel retry schedule uses the authenticated GET route at a Hobby-compatible interval',()=>{
  const config=JSON.parse(fs.readFileSync(path.join(__dirname,'../../vercel.json'),'utf8'));
  assert.deepEqual(config.schedules['petrans-notification-retries'],{
    schedule:'*/15 * * * *',path:'/api/internal/notifications/retry',requestMethod:'GET'
  });
});

test('transactional notifications have an independent fail-closed production gate',()=>{
  const keys=['NODE_ENV','VERCEL_ENV','NOTIFICATIONS_ENABLED','NOTIFICATIONS_LIVE_MODE','BREVO_SANDBOX_MODE','PETRANS_LIVE_MODE'];
  const previous=Object.fromEntries(keys.map(key=>[key,process.env[key]]));
  try{
    for(const key of keys)delete process.env[key];
    process.env.VERCEL_ENV='production';process.env.NOTIFICATIONS_ENABLED='true';
    process.env.PETRANS_LIVE_MODE='false';
    assert.equal(notificationDeliveryEnabled(),false);
    process.env.NOTIFICATIONS_LIVE_MODE='true';
    assert.equal(notificationDeliveryEnabled(),true);
    process.env.BREVO_SANDBOX_MODE='true';
    assert.equal(notificationDeliveryEnabled(),false);
    process.env.VERCEL_ENV='preview';
    assert.equal(notificationDeliveryEnabled(),true);
    process.env.BREVO_SANDBOX_MODE='false';
    assert.equal(notificationDeliveryEnabled(),false);
    process.env.NOTIFICATIONS_ENABLED='false';
    assert.equal(notificationDeliveryEnabled(),false);
  }finally{
    for(const [key,value] of Object.entries(previous)){
      if(value===undefined)delete process.env[key];else process.env[key]=value;
    }
  }
});

test('retry eligibility rechecks payment, outcome, schedule and active leases',()=>{
  const now=Date.parse('2026-12-16T10:00:00Z');
  assert.equal(eligible(ready,now),true);
  assert.equal(eligible({...ready,paymentMethod:'STRIPE_ONLINE',paymentStatus:'PAID'},now),true);
  assert.equal(eligible({...ready,paymentMethod:'STRIPE_ONLINE',paymentStatus:'PAID_TEST_MODE',notification:{status:'DELIVERY_INCOMPLETE'}},now),true);
  assert.equal(eligible({...ready,notification:{status:'ACCEPTED'},notificationEvents:{payment_confirmed:{status:'DELIVERY_INCOMPLETE'}}},now),true);
  assert.equal(eligible({...ready,notification:{status:'ACCEPTED'},notificationEvents:{payment_confirmed:{status:'DELIVERY_INCOMPLETE',nextAttemptAt:'2026-12-16T11:00:00Z'}}},now),false);
  for(const state of ['PENDING_ONLINE_PAYMENT','REFUNDED','PARTIALLY_REFUNDED']){
    assert.equal(eligible({...ready,paymentMethod:'STRIPE_ONLINE',paymentStatus:state},now),false);
  }
  for(const status of ['ACCEPTED','NOT_SENT','RECONCILIATION_REQUIRED']){
    assert.equal(eligible({...ready,notification:{status}},now),false);
  }
  assert.equal(eligible({...ready,notification:{status:'DELIVERY_INCOMPLETE',nextAttemptAt:'2026-12-16T11:00:00Z'}},now),false);
  assert.equal(eligible({...ready,notification:{status:'PENDING',leaseToken:'lease',leaseExpiresAt:'2026-12-16T10:01:00Z'}},now),false);
  assert.throws(()=>eligible({...ready,notification:{status:'PENDING',nextAttemptAt:'invalid'}},now));
});

test('worker processes only a bounded stored reference without creating bookings',async()=>{
  let row=structuredClone(ready),sent=0;
  const records={dueNotifications:async limit=>{assert.equal(limit,1);return [reference];},
    find:async ref=>{assert.equal(ref,reference);return row;}};
  const dispatch=async booking=>{assert.equal(booking,row);sent++;return {status:'ACCEPTED'};};
  assert.deepEqual(await runRetries({records,dispatch}),{processed:1,accepted:1,deferred:0,reconciliationRequired:0,failed:0});
  row={...ready,notification:{status:'ACCEPTED'}};
  assert.equal((await runRetries({records,dispatch})).deferred,1);assert.equal(sent,1);
  row=structuredClone(ready);
  const reconcile=async()=>{row.notification={status:'RECONCILIATION_REQUIRED'};throw Error('PRIVATE_PROVIDER_DATA');};
  assert.equal((await runRetries({records,dispatch:reconcile})).reconciliationRequired,1);
  for(const references of [[reference,reference],['invalid'],{data:reference}]){
    await assert.rejects(runRetries({records:{...records,dueNotifications:async()=>references},dispatch}));
  }
});

test('recovery endpoint requires dedicated credentials and all release gates, rejects arbitrary jobs and hides private errors',async()=>{
  const keys=['NOTIFICATION_RETRY_TOKEN','CRON_SECRET','NOTIFICATION_RETRIES_ENABLED','NOTIFICATIONS_ENABLED','PETRANS_BOOKING_STORE','BREVO_API_KEY'];
  const previous=Object.fromEntries(keys.map(key=>[key,process.env[key]]));
  const handlers={},token='fixture-recovery-token-with-32-characters';
  let limited=false,enabled=true,reads=0,fail=false;
  const app={get:(path,handler)=>{handlers.GET=handler;},post:(path,handler)=>{handlers.POST=handler;}};
  const records={dueNotifications:async()=>{reads++;if(fail)throw Error('PRIVATE_KEY_AND_CUSTOMER');return [];}};
  registerRetries(app,{records,dispatch:async()=>{throw Error('Unexpected dispatch');},rateLimit:()=>!limited,isEnabled:()=>enabled});
  const invoke=async(method='POST',options={})=>{
    const req={method,ip:'127.0.0.1',query:options.query || {},body:options.body===undefined?{}:options.body,get:()=>options.auth};
    const res={statusCode:200,status(code){this.statusCode=code;return this;},set(){},json(body){this.body=body;return this;}};
    await handlers[method](req,res);return {status:res.statusCode,body:res.body};
  };
  try{
    for(const key of keys)delete process.env[key];
    assert.equal((await invoke()).status,503);assert.equal(reads,0);
    process.env.CRON_SECRET='too-short';assert.equal((await invoke()).status,503);assert.equal(reads,0);
    delete process.env.CRON_SECRET;
    process.env.NOTIFICATION_RETRY_TOKEN=token;
    assert.equal((await invoke()).status,401);
    assert.equal((await invoke('POST',{auth:'Bearer '+token+'wrong'})).status,401);
    const auth='Bearer '+token;
    assert.equal((await invoke('POST',{auth})).status,503);assert.equal(reads,0);
    Object.assign(process.env,{NOTIFICATION_RETRIES_ENABLED:'true',NOTIFICATIONS_ENABLED:'true',PETRANS_BOOKING_STORE:'supabase',BREVO_API_KEY:'fixture-only'});
    enabled=false;assert.equal((await invoke('POST',{auth})).status,503);enabled=true;
    assert.equal((await invoke('POST',{auth,body:{reference}})).status,422);
    assert.equal((await invoke('GET',{auth,query:{reference}})).status,422);
    assert.equal((await invoke('POST',{auth,body:[]})).status,422);
    assert.equal((await invoke('POST',{auth})).status,200);
    assert.equal((await invoke('GET',{auth})).status,200);assert.equal(reads,2);
    delete process.env.NOTIFICATION_RETRY_TOKEN;process.env.CRON_SECRET=token;
    assert.equal((await invoke('POST',{auth})).status,200);assert.equal(reads,3);
    fail=true;const failed=await invoke('POST',{auth});assert.equal(failed.status,503);
    assert.ok(!JSON.stringify(failed).includes('PRIVATE'));
    limited=true;assert.equal((await invoke('POST',{auth})).status,429);
  }finally{for(const key of keys){if(previous[key]===undefined)delete process.env[key];else process.env[key]=previous[key];}}
});

test('due-job adapter uses service RPC with a bounded batch',async()=>{
  const previous={fetch:global.fetch,url:process.env.SUPABASE_URL,key:process.env.SUPABASE_SECRET_KEY};
  const calls=[];process.env.SUPABASE_URL='https://qa-retries.example.test';process.env.SUPABASE_SECRET_KEY='sb_secret_fixture_only';
  global.fetch=async(url,options)=>{calls.push({url:String(url),args:JSON.parse(options.body)});return {ok:true,json:async()=>[reference]};};
  try{
    const store=require('../supabase-booking-store');
    assert.deepEqual(await store.dueNotifications(),[reference]);
    assert.ok(calls[0].url.endsWith('/rest/v1/rpc/petrans_due_notifications'));
    assert.deepEqual(calls[0].args,{batch_size:1});
    for(const size of [0,6,1.5,'1'])assert.throws(()=>store.dueNotifications(size));
    assert.equal(calls.length,1);
  }finally{
    global.fetch=previous.fetch;
    for(const [key,value]of [['SUPABASE_URL',previous.url],['SUPABASE_SECRET_KEY',previous.key]]){
      if(value===undefined)delete process.env[key];else process.env[key]=value;
    }
  }
});

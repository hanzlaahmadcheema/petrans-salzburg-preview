const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const vm=require('node:vm');
const {randomUUID}=require('node:crypto');

test('airport board links bind one booking and expire after pickup',()=>{
  const vercel=JSON.parse(fs.readFileSync(path.join(__dirname,'../../vercel.json'),'utf8'));
  assert.equal(vercel.builds.find(build=>build.src==='website/server.js').config.includeFiles,
    'website/brand/**');
  assert.ok(fs.existsSync(path.join(__dirname,'../brand/NotoSansDisplay-Bold.ttf')));
  const prior={WELCOME_BOARD_SIGNING_SECRET:process.env.WELCOME_BOARD_SIGNING_SECRET,
    PETRANS_PUBLIC_URL:process.env.PETRANS_PUBLIC_URL};
  process.env.WELCOME_BOARD_SIGNING_SECRET='synthetic-board-signing-secret-32-chars-plus';
  process.env.PETRANS_PUBLIC_URL='https://petrans-acceptance.example';
  try{
    const board=require('../welcome-board');
    const booking={id:randomUUID(),reference:'PET-209905-001',pickupAddress:'Salzburg Airport (SZG)',
      pickupAtUtc:'2099-05-12T09:45:00.000Z',customer:{fullName:'Zoë García & Test'}};
    const link=board.access(booking);
    assert.ok(link?.startsWith('https://petrans-acceptance.example/api/owner/welcome-board/'));
    const url=new URL(link);
    const expires=url.searchParams.get('expires');
    const token=url.searchParams.get('token');
    assert.ok(board.authorized(booking,expires,token));
    assert.equal(board.authorized({...booking,id:randomUUID()},expires,token),false);
    assert.equal(board.authorized({...booking,customer:{fullName:'Another Guest'}},expires,token),false);
    assert.equal(board.authorized(booking,expires,token,Number(expires)*1000),false);
    assert.equal(board.authorized(booking,expires,'0'.repeat(64)),false);
    assert.equal(board.access({...booking,pickupAddress:'Salzburg Old Town'}),null);
    const svg=board.boardSvg('Zoë García & <Test>');
    assert.match(svg,/Zoë García &amp; &lt;Test&gt;/);
    assert.doesNotMatch(svg,/phone|email|payment|Hallstatt/i);
    const long=board.boardSvg('Alexandra Maria von Hohenberg-Salzburg O’Connor');
    assert.equal((long.match(/<text /g)||[]).length,4);
    assert.match(long,/Alexandra Maria/);
    assert.match(long,/Hohenberg-Salzburg/);
    assert.match(board.boardSvg(booking.customer.fullName,{width:3840,height:2160}),/width="3840" height="2160"/);
    const html=board.boardHtml(booking,url.pathname+url.search,'syntheticNonce');
    assert.match(html,/Full screen/);
    assert.match(html,/Exit full screen/);
    assert.match(html,/wakeLock/);
    assert.match(html,/format=print/);
    assert.match(html,/Pickup details/);
    for(const control of ['Edit name','Decrease name size','Increase name size','Light theme',
      'Landscape','Print','Trip info','Home','Contact PETRANS','Download PNG','Print-quality PNG'])assert.match(html,new RegExp(control));
    assert.match(html,/screen\.orientation\.lock/);
    assert.match(html,/downloadEdited/);
    const inline=html.match(/<script nonce="syntheticNonce">([\s\S]*?)<\/script>/)?.[1];
    assert.ok(inline);
    assert.doesNotThrow(()=>new vm.Script(inline));
    assert.doesNotMatch(html,/phoneNumber|paymentStatus|customer\.email/);
    assert.match(board.boardHtml({...booking,customer:{fullName:'Test Alexandra María von Hohenberg-Salzburg O’Connor'}},url.pathname+url.search,'syntheticNonce'),
      /Test Alexandra María von Hohenberg-Salzburg O’Connor/);
  }finally{
    for(const [key,value] of Object.entries(prior)){
      if(value===undefined)delete process.env[key];else process.env[key]=value;
    }
  }
});

test('board endpoint denies unsigned access and serves only signed airport guest names',async t=>{
  const data=fs.mkdtempSync(path.join(os.tmpdir(),'petrans-board-'));
  const prior={PETRANS_DATA_DIR:process.env.PETRANS_DATA_DIR,PETRANS_BOOKING_STORE:process.env.PETRANS_BOOKING_STORE,
    WELCOME_BOARD_SIGNING_SECRET:process.env.WELCOME_BOARD_SIGNING_SECRET,PETRANS_PUBLIC_URL:process.env.PETRANS_PUBLIC_URL,
    BREVO_API_KEY:process.env.BREVO_API_KEY,NOTIFICATIONS_ENABLED:process.env.NOTIFICATIONS_ENABLED,
    NOTIFICATIONS_CONTROLLED_TEST:process.env.NOTIFICATIONS_CONTROLLED_TEST,VERCEL_ENV:process.env.VERCEL_ENV};
  process.env.PETRANS_DATA_DIR=data;
  process.env.PETRANS_BOOKING_STORE='legacy';
  process.env.WELCOME_BOARD_SIGNING_SECRET='synthetic-board-signing-secret-32-chars-plus';
  process.env.PETRANS_PUBLIC_URL='https://petrans-acceptance.example';
  const records=require('../booking-store');
  const app=require('../server');
  const board=require('../welcome-board');
  const booking=await records.insert({id:randomUUID(),pickupAddress:'Salzburg Airport (SZG)',
    pickupAtUtc:'2099-05-12T09:45:00.000Z',pickupDateTime:'2099-05-12T11:45:00',
    dropoffAddress:'Salzburg Old Town',serviceType:'ONE_WAY',vehicleCategory:'V_CLASS',
    passengerCount:1,largeLuggageCount:0,cabinBagsCount:0,intermediateStopsCount:0,
    paymentMethod:'PAY_TO_DRIVER_CASH',paymentStatus:'UNPAID',pricing:{grossTotal:45},testMode:true,
    customer:{fullName:'Test <Guest> & Zoë',email:'hello@hanzlaahmad.com',
      phoneNumber:'+43 660 000 0000',commChannel:'EMAIL_ONLY',preferredLanguage:'en'}},randomUUID());
  const listener=app.listen(0,'127.0.0.1');
  await new Promise(resolve=>listener.once('listening',resolve));
  t.after(async()=>{
    await new Promise(resolve=>listener.close(resolve));
    fs.rmSync(data,{recursive:true,force:true});
    for(const [key,value] of Object.entries(prior)){
      if(value===undefined)delete process.env[key];else process.env[key]=value;
    }
  });
  const base=`http://127.0.0.1:${listener.address().port}`;
  const link=new URL(board.access(booking));
  assert.equal((await fetch(base+link.pathname)).status,404);
  const html=await fetch(base+link.pathname+link.search);
  assert.equal(html.status,200);
  assert.match(html.headers.get('cache-control'),/no-store/);
  assert.equal(html.headers.get('referrer-policy'),'no-referrer');
  assert.match(html.headers.get('content-security-policy'),/nonce-/);
  const content=await html.text();
  assert.match(content,/Test &lt;Guest&gt; &amp; Zoë/);
  assert.doesNotMatch(content,/phone|email|payment|pickupAtUtc/i);
  const wrong=new URL(link);wrong.searchParams.set('token','f'.repeat(64));
  assert.equal((await fetch(base+wrong.pathname+wrong.search)).status,404);
  const other=await records.insert({id:randomUUID(),pickupAddress:'Salzburg Airport (SZG)',
    pickupAtUtc:'2099-05-12T09:45:00.000Z',customer:{fullName:'Other Passenger'}},randomUUID());
  assert.equal((await fetch(base+link.pathname.replace(booking.reference,other.reference)+link.search)).status,404);
  const png=await fetch(base+link.pathname+link.search+'&format=png');
  assert.equal(png.status,200);
  assert.equal(png.headers.get('content-type'),'image/png');
  const pngBuffer=Buffer.from(await png.arrayBuffer());
  assert.deepEqual(pngBuffer.subarray(0,8),Buffer.from([137,80,78,71,13,10,26,10]));
  const {data:pixels,info}=await require('sharp')(pngBuffer).removeAlpha().raw().toBuffer({resolveWithObject:true});
  let whitePixels=0;
  for(let y=450;y<750;y++)for(let x=600;x<800;x++){
    const offset=(y*info.width+x)*info.channels;
    if(pixels[offset]>210&&pixels[offset+1]>210&&pixels[offset+2]>210)whitePixels++;
  }
  assert.ok(whitePixels>1000,'the passenger name must render as large visible text');
  const print=await fetch(base+link.pathname+link.search+'&format=print');
  assert.equal(print.status,200);
  const printImage=await require('sharp')(Buffer.from(await print.arrayBuffer())).metadata();
  assert.equal(printImage.width,3840);
  assert.equal(printImage.height,2160);
  assert.equal(printImage.density,300);

  process.env.BREVO_API_KEY='synthetic-brevo-key';
  process.env.NOTIFICATIONS_ENABLED='true';
  process.env.NOTIFICATIONS_CONTROLLED_TEST='true';
  process.env.VERCEL_ENV='preview';
  const originalFetch=global.fetch;
  const sent=[];
  global.fetch=async(_url,options)=>{
    const email=JSON.parse(options.body);sent.push(email);
    return Response.json({messageId:'synthetic-'+sent.length},{status:201});
  };
  try{
    const {dispatchBookingNotifications}=require('../notifications');
    assert.equal((await dispatchBookingNotifications(booking)).status,'ACCEPTED');
    assert.equal(sent.length,2);
    const owner=sent.find(email=>email.to[0].email==='info@petranstaxisalzburg.com');
    const customer=sent.find(email=>email.to[0].email==='hello@hanzlaahmad.com');
    assert.ok(owner?.attachment?.[0]?.content);
    assert.equal(customer.attachment,undefined);
    assert.match(owner.htmlContent,/Open meeting board/);
    assert.match(owner.htmlContent,/Download meeting board/);
    assert.deepEqual(Buffer.from(owner.attachment[0].content,'base64').subarray(0,8),
      Buffer.from([137,80,78,71,13,10,26,10]));
    assert.equal((await dispatchBookingNotifications(await records.find(booking.reference))).status,'ACCEPTED');
    assert.equal(sent.length,2);
  }finally{global.fetch=originalFetch;}
});

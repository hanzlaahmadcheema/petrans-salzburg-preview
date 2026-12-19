const test=require('node:test');
const assert=require('node:assert/strict');
const {create,session}=require('../public/booking-account');
const KEY='petrans-account-session',token='fixture.payload.signature';

test('booking account choice requires verified identity and remains explicitly optional',async()=>{
  const values=new Map(),calls=[];
  const storage={getItem:key=>values.get(key)||null};
  const panel={hidden:true},choice={checked:false,disabled:true},status={textContent:''};
  let now=100000,enabled=true;
  const client=create({storage,panel,choice,status,text:(en)=>en,now:()=>now,
    request:async(url,headers)=>{calls.push({url,headers});return url.endsWith('/config')?{configured:enabled}:
      url.endsWith('/session')?{account:{id:'11111111-1111-4111-8111-111111111111',email:'test@example.com'}}:
      {profile:{id:'11111111-1111-4111-8111-111111111111',email:'test@example.com',fullName:'Test User'}};}});
  await client.initialize();assert.equal(calls.length,0);assert.equal(panel.hidden,true);
  assert.deepEqual(client.submission(),{headers:{},identityKey:''});
  values.set(KEY,JSON.stringify({accessToken:token,expiresAt:now+60000,signedInAt:now-1}));
  await client.initialize();
  assert.equal(panel.hidden,false);assert.equal(choice.disabled,false);assert.equal(choice.checked,true);
  assert.equal(status.textContent,'Signed in as test@example.com');
  assert.equal(calls[1].headers.Authorization,'Bearer '+token);
  choice.checked=true;
  assert.deepEqual(client.submission(),{headers:{Authorization:'Bearer '+token},identityKey:'11111111-1111-4111-8111-111111111111'});
  now+=60000;
  assert.throws(()=>client.submission(),{code:'ACCOUNT_SESSION_REQUIRED'});
  choice.checked=false;assert.deepEqual(client.submission(),{headers:{},identityKey:''});
  values.set(KEY,JSON.stringify({accessToken:token,expiresAt:now+60000,signedInAt:now-1}));enabled=false;
  await client.initialize();assert.equal(choice.disabled,true);assert.equal(choice.checked,false);
  assert.match(status.textContent,/continue as a guest/);
  for(const value of ['invalid','{}',JSON.stringify({accessToken:token,expiresAt:Infinity}),JSON.stringify({accessToken:'invalid',expiresAt:now+60000})]){
    values.set(KEY,value);assert.equal(session(storage,now),null);
  }
});

test('booking submission binds the optional header and idempotency scope without changing guest payloads',async()=>{
  const fs=require('node:fs'),vm=require('node:vm'),{webcrypto}=require('node:crypto');
  const source=fs.readFileSync(require.resolve('../public/booking.js'),'utf8');
  const method=source.slice(source.indexOf('async function submitBooking()'),source.indexOf('function renderConfirmationView('));
  const requests=[],errors=[],keys=[],values=new Map();
  let selected={headers:{},identityKey:''};
  const nodes=new Map();
  const context=vm.createContext({checkingPayment:false,submitting:false,redirectingToStripe:false,stripePaymentBookingRef:null,
    appState:{currentQuote:{},currentStep:3,serviceType:'ONE_WAY',distanceKm:82,paymentMethod:'PAY_TO_DRIVER_CASH',
      childSeats:{},hospitality:{},customer:{name:'Test User'},pickupDate:'2026-12-31',pickupTime:'10:00'},
    window:{PETRANS_BOOKING_ACCOUNT:{submission:()=>{if(selected instanceof Error)throw selected;return selected;}}},
    document:{getElementById:id=>{if(!nodes.has(id))nodes.set(id,{});return nodes.get(id);}},
    calculateClientPrice:()=>({grossTotal:218.12}),localText:en=>en,isAirportPickup:()=>false,bookingError:message=>errors.push(message),
    crypto:webcrypto,TextEncoder,AbortSignal,
    sessionStorage:{getItem:key=>values.get(key)||null,setItem:(key,value)=>{keys.push(key);values.set(key,value);}},
    fetch:async(url,options)=>{requests.push({url,options,payload:JSON.parse(options.body)});return {ok:true,json:async()=>({booking:{pricing:{grossTotal:218.12}}})};},
    renderConfirmationView:()=>{},goToStep:()=>{},updateStep3CtaLabel:()=>{}});
  vm.runInContext(method,context);
  await context.submitBooking();
  assert.equal(requests[0].options.headers.Authorization,undefined);
  const guestRequestId=requests[0].payload.requestId;
  selected={headers:{Authorization:'Bearer '+token},identityKey:'verified-owner'};
  await context.submitBooking();
  assert.equal(requests[1].options.headers.Authorization,'Bearer '+token);
  assert.notEqual(requests[1].payload.requestId,guestRequestId);
  assert.equal(requests[1].payload.expectedCents,21812);
  assert.equal(requests[1].payload.user_id,undefined);
  selected={headers:{},identityKey:''};
  context.fetch=async()=>({ok:false,json:async()=>({code:'NOTIFICATION_REVIEW_REQUIRED',bookingReference:'PET-202612-001'})});
  context.renderConfirmationView=()=>{throw Error('Must not claim notification success');};
  await context.submitBooking();
  assert.match(errors.at(-1),/request is saved/);assert.match(errors.at(-1),/PET-202612-001/);
  context.localText=(en,de)=>de;await context.submitBooking();assert.match(errors.at(-1),/Anfrage wurde gespeichert/);
  context.localText=en=>en;
  selected=Object.assign(Error('expired'),{code:'ACCOUNT_SESSION_REQUIRED'});
  await context.submitBooking();
  assert.equal(requests.length,2);assert.match(errors.at(-1),/session expired/);
  assert.equal(nodes.get('btn-step-next').disabled,false);
  assert.equal(nodes.get('mobile-sticky-continue-btn').disabled,false);
});

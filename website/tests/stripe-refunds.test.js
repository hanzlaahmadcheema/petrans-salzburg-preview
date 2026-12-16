const test=require('node:test');
const assert=require('node:assert/strict');
const {recordRefund,isRefunded}=require('../stripe-refunds');
function fixture(){
  let booking={reference:'PET-202612-001',paymentMethod:'STRIPE_ONLINE',paymentStatus:'PAID_TEST_MODE',
    stripePaymentIntentId:'pi_fixture',pricing:{grossTotal:210},status:'PENDING_OWNER_CONFIRMATION'};
  const charge={id:'ch_fixture',payment_intent:'pi_fixture',paid:true,captured:true,amount:21000,
    amount_captured:21000,amount_refunded:1000,currency:'eur',livemode:false};
  const intent={id:'pi_fixture',status:'succeeded',amount:21000,amount_received:21000,currency:'eur',livemode:false,
    metadata:{bookingReference:booking.reference},latest_charge:charge};
  let writes=0,conflicts=0,refundPages;
  const records={find:async ref=>ref===booking.reference?structuredClone(booking):null,update:async(before,changes)=>{
    if(conflicts-->0)return false;
    if(JSON.stringify(before)!==JSON.stringify(booking))return false;
    booking={...booking,...changes};writes++;return true;
  }};
  const stripe={refunds:{list:async params=>{
    assert.equal(params.charge,'ch_fixture');
    if(refundPages)return refundPages(params);
    return {has_more:false,data:[{id:'re_fixture',charge:'ch_fixture',payment_intent:'pi_fixture',currency:'eur',
      amount:charge.amount_refunded,status:'succeeded'}]};
  }},paymentIntents:{retrieve:async(id,options)=>{
    assert.equal(id,'pi_fixture');assert.deepEqual(options,{expand:['latest_charge']});return structuredClone(intent);
  }},checkout:{sessions:{retrieve:async()=>({id:'cs_fixture',payment_status:'paid',payment_intent:'pi_fixture'})}}};
  return {charge,intent,records,stripe,get booking(){return booking;},get writes(){return writes;},
    setBooking:patch=>{booking={...booking,...patch};},conflict:n=>{conflicts=n;},refundPages:fn=>{refundPages=fn;},
    send:(eventId='evt_refund_fixture')=>recordRefund({charge:{id:'ch_fixture',payment_intent:'pi_fixture',amount_refunded:1},
      eventId,stripe,records,live:false,validCheckoutSession:(b,s)=>b.stripeCheckoutSessionId===s.id})};
}
test('refunds use current provider totals, preserve booking status and deduplicate delivery',async()=>{
  const f=fixture();
  assert.equal(await f.send(),true);assert.equal(f.booking.paymentStatus,'PARTIALLY_REFUNDED_TEST_MODE');
  assert.equal(f.booking.status,'PENDING_OWNER_CONFIRMATION');assert.equal(f.booking.pricing.grossTotal,210);
  assert.equal(await f.send(),true);assert.equal(f.writes,1);
  f.charge.amount_refunded=21000;
  assert.equal(await f.send('evt_refund_full'),true);assert.equal(f.booking.paymentStatus,'REFUNDED_TEST_MODE');
  f.charge.amount_refunded=1000;
  assert.equal(await f.send('evt_delayed_partial'),true);assert.equal(f.booking.paymentStatus,'REFUNDED_TEST_MODE');
  assert.equal(f.writes,2);
  assert.deepEqual(f.booking.stripeWebhookEvents,['evt_refund_fixture','evt_refund_full']);
});

test('only succeeded refund records count, including paginated records',async()=>{
  const make=(id,amount,status='succeeded')=>({id,amount,status,charge:'ch_fixture',payment_intent:'pi_fixture',currency:'eur'});
  const pending=fixture();pending.charge.amount_refunded=21000;
  pending.refundPages(()=>({has_more:false,data:[make('re_pending',21000,'pending')]}));
  assert.equal(await pending.send(),true);assert.equal(pending.writes,0);assert.equal(pending.booking.paymentStatus,'PAID_TEST_MODE');
  const mixed=fixture();mixed.charge.amount_refunded=21000;
  mixed.refundPages(params=>params.starting_after?{has_more:false,data:[make('re_pending',20000,'pending')]}:
    {has_more:true,data:[make('re_ok',1000)]});
  assert.equal(await mixed.send(),true);assert.equal(mixed.booking.paymentStatus,'PARTIALLY_REFUNDED_TEST_MODE');
  const failed=fixture();failed.charge.amount_refunded=0;
  failed.refundPages(()=>({has_more:false,data:[make('re_failed',21000,'failed')]}));
  assert.equal(await failed.send(),true);assert.equal(failed.writes,0);
  const truncated=fixture();truncated.refundPages(()=>({has_more:true,data:[make('re_duplicate',1000)]}));
  assert.equal(await truncated.send(),false);assert.equal(truncated.writes,0);
});
test('refunds reject mismatched provider data and retry unrecorded compare-and-swap conflicts',async()=>{
  for(const patch of [{currency:'usd'},{livemode:true},{amount:1},{amount_captured:1},{amount_refunded:0},
    {amount_refunded:21001},{amount_refunded:1.5},{paid:false},{captured:false},{id:'ch_other'},{payment_intent:'pi_other'}]){
    const f=fixture();Object.assign(f.charge,patch);assert.equal(await f.send(),false,JSON.stringify(patch));assert.equal(f.writes,0);
  }
  for(const patch of [{status:'processing'},{currency:'usd'},{livemode:true},{amount_received:1},{amount:1}]){
    const f=fixture();Object.assign(f.intent,patch);assert.equal(await f.send(),false);assert.equal(f.writes,0);
  }
  const wrong=fixture();wrong.setBooking({stripePaymentIntentId:'pi_other'});assert.equal(await wrong.send(),false);
  const cash=fixture();cash.setBooking({paymentMethod:'PAY_TO_DRIVER_CASH'});assert.equal(await cash.send(),false);
  const conflict=fixture();conflict.conflict(1);assert.equal(await conflict.send(),true);assert.equal(conflict.writes,1);
  const unavailable=fixture();unavailable.conflict(3);assert.equal(await unavailable.send(),false);assert.equal(unavailable.writes,0);
});
test('refund before success requires verified active Checkout ownership',async()=>{
  const f=fixture();f.setBooking({paymentStatus:'PENDING_ONLINE_PAYMENT',stripePaymentIntentId:null,stripeCheckoutSessionId:'cs_fixture'});
  assert.equal(await f.send(),true);assert.equal(f.booking.stripePaymentIntentId,'pi_fixture');
  assert.equal(f.booking.paymentStatus,'PARTIALLY_REFUNDED_TEST_MODE');
  const wrong=fixture();wrong.setBooking({stripePaymentIntentId:null,stripeCheckoutSessionId:'cs_other'});
  assert.equal(await wrong.send(),false);
  const unrelated=fixture();unrelated.intent.metadata={};assert.equal(await unrelated.send(),true);assert.equal(unrelated.writes,0);
  for(const status of ['REFUNDED','PARTIALLY_REFUNDED','REFUNDED_TEST_MODE','PARTIALLY_REFUNDED_TEST_MODE'])assert.equal(isRefunded(status),true);
  assert.equal(isRefunded('PAID_TEST_MODE'),false);
});

test('refunded Checkout returns show localized guidance and prevent paying again',async()=>{
  const fs=require('node:fs'),vm=require('node:vm');
  const source=fs.readFileSync(require.resolve('../public/booking.js'),'utf8');
  const method=source.slice(source.indexOf('async function handleStripeReturnParams()'),source.indexOf('function resetBookingEngine()'));
  for(const language of ['en','de'])for(const status of ['refunded','partially_refunded']){
    const buttons=[{},{}];let notice,confirmed=false;
    const element=()=>({setAttribute(){},scrollIntoView(){},remove(){},append(){},addEventListener(){},focus(){}});
    const context=vm.createContext({URLSearchParams,checkingPayment:false,
      window:{location:{search:'?stripe_return=1&ref=PET-202612-001&session_id=cs_fixture'}},
      sessionStorage:{getItem:()=>null},document:{createElement:element,getElementById:id=>
        id==='step-pane-1'?{prepend:value=>{notice=value;}}:buttons[id==='btn-step-next'?0:1]},
      checkHostedCheckout:async()=>({success:true,status,booking:{paymentStatus:'REFUNDED_TEST_MODE'}}),
      localText:(en,de)=>language==='de'?de:en,renderConfirmationView:()=>{confirmed=true;},goToStep:()=>{confirmed=true;}});
    vm.runInContext(method,context);await context.handleStripeReturnParams();
    assert.equal(confirmed,false);assert.equal(buttons[0].disabled,true);assert.equal(buttons[1].disabled,true);
    assert.match(notice.textContent,language==='de'?/nicht erneut zahlen/:/Do not pay again/);
    assert.match(notice.textContent,status==='partially_refunded'?(language==='de'?/Teilerstattung/:/partial refund/):(language==='de'?/erstattet/:/refunded/));
  }
});

const test=require('node:test');
const assert=require('node:assert/strict');
const claim=require('../notification-lease');

test('durable notification lease excludes concurrent senders and allows expired recovery',async()=>{
  let now=Date.parse('2026-12-16T10:00:00Z');
  let row={reference:'PET-202612-001',notification:{status:'DELIVERY_INCOMPLETE',attemptCount:2,
    channels:{ownerAlert:{dispatched:true,brevoMessageId:'provider-accepted'}}}};
  const records={find:async()=>structuredClone(row),update:async(before,changes)=>{
    if(JSON.stringify(before)!==JSON.stringify(row))return false;
    row={...row,...structuredClone(changes)};return true;
  }};
  const pending={id:'job-fixture',channels:{customerEmail:{dispatched:false},ownerAlert:{dispatched:false}}};
  const first=await claim(records,row.reference,pending,'request',()=>now);
  assert.equal(first.notification.status,'PENDING');assert.equal(first.notification.attemptCount,3);
  assert.equal(row.notification.leaseToken,first.notification.leaseToken);
  assert.equal(first.notification.channels.ownerAlert.brevoMessageId,'provider-accepted');
  await assert.rejects(claim(records,row.reference,pending,'request',()=>now),/already in progress/);
  now+=60001;
  row.notification.channels.customerEmail.lastOutcome='REJECTED';
  const recovered=await claim(records,row.reference,pending,'request',()=>now);
  assert.notEqual(recovered.notification.leaseToken,first.notification.leaseToken);
  assert.equal(recovered.notification.attemptCount,4);
  row.notification.status='ACCEPTED';
  assert.equal((await claim(records,row.reference,pending,'request',()=>now)).accepted.status,'ACCEPTED');
});

test('ambiguous expired sends and exhausted retries require reconciliation',async()=>{
  for(const notification of [
    {status:'PENDING',leaseToken:'expired',leaseExpiresAt:'2026-01-01T00:00:00Z',channels:{customerEmail:{dispatched:false,lastOutcome:'IN_FLIGHT'}}},
    {status:'DELIVERY_INCOMPLETE',attemptCount:5,channels:{customerEmail:{dispatched:false,lastOutcome:'REJECTED'}}}
  ]){
    let row={notification};
    const records={find:async()=>structuredClone(row),update:async(before,changes)=>{row={...row,...changes};return true;}};
    await assert.rejects(claim(records,'PET-202612-001',{channels:{}},'request',()=>Date.parse('2026-12-16T00:00:00Z')),/reconciliation/);
    assert.equal(row.notification.status,'RECONCILIATION_REQUIRED');assert.equal(row.notification.leaseToken,null);
  }
});

test('notification claim fails before delivery when persistence is unavailable',async()=>{
  const pending={channels:{customerEmail:{dispatched:false}}};
  await assert.rejects(claim({find:async()=>null},'PET-202612-001',pending),/booking unavailable/);
  let writes=0;
  await assert.rejects(claim({find:async()=>({}),update:async()=>{writes++;return false;}},'PET-202612-001',pending),/claim not saved/);
  assert.equal(writes,3);
});

test('email meeting instructions use the pickup address and split passenger and luggage details',()=>{
  const {buildCustomerEmail}=require('../notifications');
  for(const preferredLanguage of ['en','de']){
    const booking={reference:'PET-202612-001',pickupAddress:'Salzburg Old Town',dropoffAddress:'Hallstatt',
      pickupAtUtc:'2026-12-31T10:00:00Z',flightNumber:'OS915',passengerCount:1,largeLuggageCount:1,
      customer:{fullName:'Test User',preferredLanguage},pricing:{grossTotal:210}};
    const email=buildCustomerEmail(booking);
    assert.ok(email.html.includes(preferredLanguage==='de'?'Fahrgäste':'Passengers'));
    assert.ok(email.html.includes(preferredLanguage==='de'?'Große Koffer / Handgepäck':'Large / cabin bags'));
    assert.match(email.html,/<strong[^>]*>1<\/strong>/);
    assert.match(email.html,/<strong[^>]*>1 \/ 0<\/strong>/);
    assert.ok(!email.html.includes('Omer'));assert.ok(!email.text.includes('Omer'));
    assert.match(email.text,/Zehn Minuten|Ten minutes/);assert.ok(!email.text.includes('60 minutes')&&!email.text.includes('60 Minuten'));
    assert.ok(!email.html.includes('60 minutes')&&!email.html.includes('60 Minuten'));
    const airport=buildCustomerEmail({...booking,pickupAddress:'Salzburg Airport (SZG)'});
    assert.match(airport.text,/60 Minuten|60 minutes/);
    const summer=buildCustomerEmail({...booking,pickupAtUtc:'2026-07-01T12:00:00Z'});
    assert.match(summer.text,/14:00 \(Salzburg\)/);
    assert.match(email.text,/11:00 \(Salzburg\)/);
  }
});

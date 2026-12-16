const test=require('node:test');
const assert=require('node:assert/strict');
const accountForBooking=require('../account-booking');

test('booking identity is optional for guests and fails closed for account requests',async()=>{
  const previous={enabled:process.env.PETRANS_ACCOUNTS_ENABLED,store:process.env.PETRANS_BOOKING_STORE};
  let calls=0;
  const identity={id:'11111111-1111-4111-8111-111111111111',email:'test@example.com',emailConfirmedAt:'2026-12-01T00:00:00Z'};
  const authenticate=async()=>{calls++;return identity;};
  const guest={get:()=>undefined};
  const signedIn={get:()=> 'Bearer synthetic-fixture',body:{user_id:'UNTRUSTED'}};
  try{
    process.env.PETRANS_ACCOUNTS_ENABLED='false';
    process.env.PETRANS_BOOKING_STORE='supabase';
    assert.equal(await accountForBooking(guest,authenticate),null);
    await assert.rejects(accountForBooking(signedIn,authenticate),{statusCode:503,code:'ACCOUNT_UNAVAILABLE'});
    assert.equal(calls,0);
    process.env.PETRANS_ACCOUNTS_ENABLED='true';
    process.env.PETRANS_BOOKING_STORE='file';
    await assert.rejects(accountForBooking(signedIn,authenticate),{statusCode:503,code:'ACCOUNT_UNAVAILABLE'});
    assert.equal(calls,0);
    process.env.PETRANS_BOOKING_STORE='supabase';
    assert.equal(await accountForBooking(signedIn,authenticate),identity);
    assert.equal(calls,1);
    await assert.rejects(accountForBooking(signedIn,async()=>{throw Object.assign(Error('private'),{statusCode:401});}),
      {statusCode:401,code:'ACCOUNT_SESSION_REQUIRED',message:'Sign in again to continue.'});
    const providerError=Object.assign(Error('Account authentication unavailable.'),{statusCode:503});
    await assert.rejects(accountForBooking(signedIn,async()=>{throw providerError;}),error=>error===providerError);
  }finally{
    for(const [key,value] of [['PETRANS_ACCOUNTS_ENABLED',previous.enabled],['PETRANS_BOOKING_STORE',previous.store]]){
      if(value===undefined)delete process.env[key];else process.env[key]=value;
    }
  }
});

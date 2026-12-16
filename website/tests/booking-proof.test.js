const {test}=require('node:test');
const assert=require('node:assert/strict');
const {remember,read}=require('../public/booking-proof');

test('receipt proof is minimal, tab-scoped, bounded and never inferred from reference alone',()=>{
  const values=new Map();const storage={setItem:(k,v)=>values.set(k,v),getItem:k=>values.get(k),removeItem:k=>values.delete(k)};
  const booking={reference:'PET-202612-019',id:'11111111-1111-4111-8111-111111111111',customer:{email:'PRIVATE_CUSTOMER'}};
  assert.equal(read(storage,booking.reference,1000),null);
  assert.equal(remember(storage,booking,1000),true);
  assert.ok(!JSON.stringify([...values]).includes('PRIVATE_CUSTOMER'));
  assert.equal(read(storage,booking.reference,1001),booking.id);
  assert.equal(read(storage,'PET-202612-020',1001),null);
  assert.equal(read(storage,booking.reference,86401000),null);assert.equal(values.size,0);
  assert.equal(remember(storage,{...booking,id:'not-a-token'},1000),false);
  assert.equal(remember(storage,{...booking,reference:'bad'},1000),false);
  values.set('booking-proof:'+booking.reference,JSON.stringify({id:booking.id,expiresAt:999999999}));
  assert.equal(read(storage,booking.reference,1000),null);
  assert.equal(remember({setItem:()=>{throw Error('Storage blocked');}},booking),false);
  assert.equal(read({getItem:()=>{throw Error('Storage blocked');}},booking.reference),null);
  const fs=require('node:fs'),path=require('node:path');
  for(const language of ['', 'de/']){
    const html=fs.readFileSync(path.join(__dirname,'../public',language,'booking.html'),'utf8');
    const proofIndex=html.indexOf('/booking-proof.js'), bookingIndex=html.indexOf('/booking.js');
    assert.ok(proofIndex>=0 && bookingIndex>=0 && proofIndex<bookingIndex);
  }
});

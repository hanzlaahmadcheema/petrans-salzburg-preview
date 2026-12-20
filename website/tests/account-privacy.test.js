const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const session=require('../public/account-session');

function storage(){const values=new Map();return {getItem:key=>values.get(key)||null,
  setItem:(key,value)=>values.set(key,String(value)),removeItem:key=>values.delete(key)};}

test('sign-out invalidates other tabs without leaving personal contact drafts',()=>{
  const first=storage(),other=storage(),shared=storage(),now=100000;
  for(const tab of [first,other])tab.setItem(session.KEY,JSON.stringify({accessToken:'a.b.c',signedInAt:now-1,expiresAt:now+3600000}));
  first.setItem('petrans-contact-draft','PRIVATE');other.setItem('petrans-contact-draft','PRIVATE');
  assert.ok(session.read(other,shared,now));
  session.clear(first,shared,now);
  assert.equal(first.getItem('petrans-contact-draft'),null);
  assert.equal(session.read(other,shared,now),null,'the other tab must reject its old token immediately');
  assert.equal(session.read(first,shared,now),null);
  assert.equal(session.read(other,shared,now+3600001),null);
});

test('verified account autofill preserves manual edits, separates accounts, and restores checkout draft',async()=>{
  const source=fs.readFileSync(require.resolve('../public/booking.js'),'utf8');
  const code=source.slice(source.indexOf('function purgeLegacyCustomerCache()'),source.indexOf('// Senior / Low Vision Accessibility Mode Toggle'));
  const tab=storage(),shared=storage(),nodes=new Map(),navigations=[];
  const node=id=>{if(!nodes.has(id))nodes.set(id,{value:'',textContent:'',classList:{add(){this.hidden=true;},remove(){this.hidden=false;}},
    options:id==='cust-phone-cc'?[{value:'+43'},{value:'+49'},{value:''}]:[]});return nodes.get(id);};
  const appState={currentStep:3,serviceType:'ONE_WAY',customer:{fullName:'',email:'',phoneNumber:''}};
  const steps=[];
  const context=vm.createContext({sessionStorage:tab,localStorage:shared,document:{documentElement:{lang:'en'},getElementById:node},
    appState,window:{PETRANS_ACCOUNT_SESSION:{read:()=>null},addEventListener(){},PETRANS_BOOKING_ACCOUNT:null},
    location:{pathname:'/booking.html',assign:path=>navigations.push(path)},
    localText:en=>en,captureContactDraft:()=>{},saveBookingDraft:()=>steps.push('saved'),
    goToStep:async step=>{steps.push(step);appState.currentStep=step;},Date,JSON,Event:class {}});
  vm.runInContext(code,context);
  tab.setItem('petrans_saved_customer',JSON.stringify({fullName:'Previous customer'}));
  tab.setItem('petrans-contact-draft','PRIVATE');context.purgeLegacyCustomerCache();
  assert.equal(tab.getItem('petrans-contact-draft'),null);
  const a='11111111-1111-4111-8111-111111111111',b='22222222-2222-4222-8222-222222222222';
  context.applyVerifiedProfile({id:a,fullName:'First Customer',email:'first@example.com',phoneNumber:'+43 6600000000'});
  assert.equal(node('cust-name').value,'First Customer');assert.equal(node('cust-phone').value,'6600000000');
  node('cust-name').value='Manually entered passenger';
  context.applyVerifiedProfile({id:a,fullName:'First Customer',email:'first@example.com'});
  assert.equal(node('cust-name').value,'Manually entered passenger');
  context.applyVerifiedProfile({id:b,fullName:'Second Customer',email:'second@example.com'});
  assert.equal(node('cust-name').value,'Second Customer');assert.equal(node('cust-email').value,'second@example.com');
  assert.equal(appState.serviceType,'ONE_WAY');
  context.startCheckoutGoogle();assert.deepEqual(navigations,['/account.html?checkout=1']);
  assert.equal(JSON.parse(tab.getItem('petrans-account-checkout-return')).path,'/booking.html');
  appState.currentStep=1;await context.resumeCheckoutAfterAuth();
  assert.deepEqual(steps,['saved',2,3]);assert.equal(tab.getItem('petrans-account-checkout-return'),null);
  context.clearAccountContact();assert.equal(node('cust-name').value,'');assert.equal(node('cust-email').value,'');
  assert.equal(node('cust-phone-cc').value,'+43');
  assert.equal(tab.getItem('petrans-contact-draft'),null);assert.equal(appState.serviceType,'ONE_WAY');
});

const {test}=require('node:test');
const assert=require('node:assert/strict');
const {webcrypto,createHash}=require('node:crypto');
const {oauthRequest,sessionValue,consumeVerifier,paymentLabel}=require('../public/account');

test('account payment labels distinguish refunds from paid and unpaid in both languages',()=>{
  assert.equal(paymentLabel('REFUNDED_TEST_MODE',en=>en),'Refunded in test mode');
  assert.equal(paymentLabel('PARTIALLY_REFUNDED',(en,de)=>de),'Teilweise erstattet');
  assert.equal(paymentLabel('PAID_TEST_MODE',en=>en),'Paid in test mode');
  assert.equal(paymentLabel('UNPAID',(en,de)=>de),'Nicht bezahlt');
});

test('Google OAuth uses a tab-bound expiring PKCE verifier and exact account callback',async()=>{
  const values=new Map();const storage={setItem:(k,v)=>values.set(k,v),getItem:k=>values.get(k),removeItem:k=>values.delete(k)};
  const config={url:'https://qa-auth.example.test',publishableKey:'sb_publishable_fixture'};
  const url=new URL(await oauthRequest(config,'https://petrans.example.test','/de/account.html',storage,webcrypto));
  assert.equal(url.origin,config.url);assert.equal(url.pathname,'/auth/v1/authorize');
  assert.equal(url.searchParams.get('provider'),'google');assert.equal(url.searchParams.get('code_challenge_method'),'s256');
  const pending=JSON.parse(values.get('petrans-account-pkce'));
  assert.equal(url.searchParams.get('code_challenge'),createHash('sha256').update(pending.verifier).digest('base64url'));
  const callback=new URL(url.searchParams.get('redirect_to'));
  assert.equal(callback.origin,'https://petrans.example.test');assert.equal(callback.pathname,'/de/account.html');
  assert.equal(callback.searchParams.get('oauth_state'),pending.state);
  assert.equal(consumeVerifier(storage,pending.state),pending.verifier);
  assert.throws(()=>consumeVerifier(storage,pending.state));
  for(const patch of [{state:'wrong'},{createdAt:Date.now()-600001},{createdAt:Date.now()+10000},{verifier:'short'}]){
    storage.setItem('petrans-account-pkce',JSON.stringify({...pending,...patch}));
    assert.throws(()=>consumeVerifier(storage,pending.state));assert.equal(values.size,0);
  }
  await assert.rejects(oauthRequest(config,'https://petrans.example.test','//evil.example.test',storage,webcrypto));
  await assert.rejects(oauthRequest({...config,url:'http://qa-auth.example.test'},'https://petrans.example.test','/account.html',storage,webcrypto));
  await assert.rejects(oauthRequest({...config,publishableKey:'sb_secret_fixture'},'https://petrans.example.test','/account.html',storage,webcrypto));
});

test('browser session retains only a bounded access token and expiry',()=>{
  assert.deepEqual(sessionValue({access_token:'fixture.payload.signature',expires_in:3600,refresh_token:'PRIVATE',provider_token:'PRIVATE'},1000),
    {accessToken:'fixture.payload.signature',expiresAt:3601000,signedInAt:1000});
  for(const patch of [{access_token:'bad'},{expires_in:0},{expires_in:90000},{expires_in:'3600'},{access_token:'x'.repeat(9000)}]){
    assert.throws(()=>sessionValue({access_token:'fixture.payload.signature',expires_in:3600,...patch}));
  }
});

const {test} = require('node:test');
const assert = require('node:assert/strict');
const {requireAccount, authConfiguration} = require('../account-auth');

test('account sessions require provider-verified identity and confirmed email', async t => {
  const previous = {url:process.env.SUPABASE_URL,key:process.env.SUPABASE_PUBLISHABLE_KEY,fetch:global.fetch};
  process.env.SUPABASE_URL = 'https://qa-auth.example.test';
  process.env.SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_local_fixture';
  const token = 'Bearer fixture.payload.signature';
  const request = {get:()=>token};
  const verified = {id:'11111111-1111-4111-8111-111111111111',aud:'authenticated',email:'test@example.com',email_confirmed_at:'2026-12-01T12:00:00Z'};
  try {
    let calls = 0;
    global.fetch = async (url, options) => {
      calls++;
      assert.equal(url,'https://qa-auth.example.test/auth/v1/user');
      assert.equal(options.headers.Authorization,token);
      assert.equal(options.redirect,'error');
      return {ok:true,status:200,json:async()=>({...verified,user_metadata:{role:'admin',email:'someone-else@example.com'}})};
    };
    assert.deepEqual(await requireAccount(request),{id:verified.id,email:verified.email,emailConfirmedAt:verified.email_confirmed_at,
      suggestedName:'',suggestedPhone:'',avatarUrl:''});
    assert.equal(calls,1);
    global.fetch=async()=>({ok:true,status:200,json:async()=>({...verified,app_metadata:{provider:'google'},
      user_metadata:{full_name:'Test Customer',avatar_url:'https://lh3.googleusercontent.com/photo'},
      phone:'+436600000000',phone_confirmed_at:'2026-12-01T00:00:00Z'})});
    assert.deepEqual(await requireAccount(request),{id:verified.id,email:verified.email,emailConfirmedAt:verified.email_confirmed_at,
      suggestedName:'Test Customer',suggestedPhone:'+436600000000',avatarUrl:'https://lh3.googleusercontent.com/photo'});
    global.fetch=async()=>({ok:true,status:200,json:async()=>({...verified,app_metadata:{provider:'google'},
      user_metadata:{full_name:'Manual\nInjection',avatar_url:'https://evil.example.test/pixel'}})});
    assert.deepEqual(await requireAccount(request),{id:verified.id,email:verified.email,emailConfirmedAt:verified.email_confirmed_at,
      suggestedName:'',suggestedPhone:'',avatarUrl:''});
    for (const value of ['', 'Bearer forged', 'Bearer '+ 'x'.repeat(9000)]) {
      await assert.rejects(requireAccount({get:()=>value}),{statusCode:401});
    }
    assert.equal(calls,1,'malformed credentials must not contact the provider');
    for (const patch of [{id:'bad'}, {aud:'anon'}, {is_anonymous:true}, {email_confirmed_at:null}, {email:'bad'},
      {email_confirmed_at:undefined,user_metadata:{email_verified:true}}]) {
      global.fetch = async()=>({ok:true,status:200,json:async()=>({...verified,...patch})});
      await assert.rejects(requireAccount(request),{statusCode:401});
    }
    for (const status of [401,403,429,500]) {
      global.fetch = async()=>({ok:false,status});
      await assert.rejects(requireAccount(request),{statusCode:[401,403].includes(status)?401:503});
    }
    global.fetch = async()=>{throw Error('private provider detail');};
    await assert.rejects(requireAccount(request),e=>e.statusCode===503&&!e.message.includes('private'));
    global.fetch = async()=>({ok:true,status:200,json:async()=>{throw Error('bad body');}});
    await assert.rejects(requireAccount(request),{statusCode:503});
    delete process.env.SUPABASE_PUBLISHABLE_KEY;
    assert.equal(authConfiguration(),null);
    await assert.rejects(requireAccount(request),{statusCode:503});
    process.env.SUPABASE_PUBLISHABLE_KEY = 'sb_secret_never_public';
    assert.equal(authConfiguration(),null);
    process.env.SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_local_fixture';
    process.env.SUPABASE_URL = 'http://qa-auth.example.test';
    assert.equal(authConfiguration(),null);
  } finally {
    global.fetch = previous.fetch;
    for (const [key,value] of [['SUPABASE_URL',previous.url],['SUPABASE_PUBLISHABLE_KEY',previous.key]]) {
      if (value === undefined) delete process.env[key]; else process.env[key] = value;
    }
  }
});

'use strict';

const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createRateLimiter}=require('../rate-limiter');

test('local rate limits remain available for isolated tests without Upstash configuration',async()=>{
  let now=1_000;
  const limit=createRateLimiter({env:{},now:()=>now});
  assert.equal(await limit('chat:127.0.0.1',2),true);
  assert.equal(await limit('chat:127.0.0.1',2),true);
  assert.equal(await limit('chat:127.0.0.1',2),false);
  now+=60_001;
  assert.equal(await limit('chat:127.0.0.1',2),true);
});

test('Upstash REST increments an opaque per-client fixed-window key atomically',async()=>{
  const env={UPSTASH_REDIS_REST_URL:'https://qa-redis.example.test',UPSTASH_REDIS_REST_TOKEN:'fixture-secret'};
  const counts=new Map(),calls=[];
  const fetchImpl=async(url,options)=>{
    calls.push({url:String(url),options});
    const [command,script,keyCount,key,ttl]=JSON.parse(options.body);
    assert.equal(command,'EVAL');assert.match(script,/INCR/);assert.equal(keyCount,'1');assert.match(ttl,/^\d+$/);
    const count=(counts.get(key)||0)+1;counts.set(key,count);
    return {ok:true,json:async()=>({result:count})};
  };
  const first=createRateLimiter({env,fetchImpl,now:()=>120_001});
  const second=createRateLimiter({env,fetchImpl,now:()=>120_001});
  assert.equal(await first('booking:203.0.113.9',2),true);
  assert.equal(await second('booking:203.0.113.9',2),true);
  assert.equal(await first('booking:203.0.113.9',2),false);
  assert.equal(calls.length,3);
  assert.equal(calls[0].url,'https://qa-redis.example.test/');
  assert.equal(calls[0].options.headers.Authorization,'Bearer fixture-secret');
  assert.ok(!calls[0].options.body.includes('203.0.113.9'));
  assert.equal(JSON.parse(calls[0].options.body)[3],JSON.parse(calls[2].options.body)[3]);
});

test('configured Upstash failures and incomplete configuration fail closed without local fallback',async()=>{
  const tokenOnly=createRateLimiter({env:{UPSTASH_REDIS_REST_TOKEN:'fixture-secret'}});
  assert.equal(await tokenOnly('booking:127.0.0.1'),false);
  const unavailable=createRateLimiter({env:{UPSTASH_REDIS_REST_URL:'https://qa-redis.example.test',UPSTASH_REDIS_REST_TOKEN:'fixture-secret'},
    fetchImpl:async()=>({ok:false})});
  assert.equal(await unavailable('booking:127.0.0.1'),false);
  const malformed=createRateLimiter({env:{UPSTASH_REDIS_REST_URL:'http://qa-redis.example.test',UPSTASH_REDIS_REST_TOKEN:'fixture-secret'}});
  assert.equal(await malformed('booking:127.0.0.1'),false);
});

test('Vercel Production retains the documented local fallback when Upstash is optional',async()=>{
  const limit=createRateLimiter({env:{VERCEL_ENV:'production'},now:()=>1000});
  assert.equal(await limit('booking:127.0.0.1',1),true);
  assert.equal(await limit('booking:127.0.0.1',1),false);
});

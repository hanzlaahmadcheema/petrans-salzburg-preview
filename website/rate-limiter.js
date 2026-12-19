'use strict';

const {createHash}=require('node:crypto');

const WINDOW_MS=60_000;
const EXPIRY_MS=WINDOW_MS+1_000;
const INCREMENT_SCRIPT="local count=redis.call('INCR',KEYS[1]); if count==1 then redis.call('PEXPIRE',KEYS[1],ARGV[1]); end; return count";

function createRateLimiter({env=process.env,fetchImpl=(...args)=>fetch(...args),now=Date.now,localState=new Map()}={}){
  function localLimit(identity,maxRequests){
    const recent=(localState.get(identity)||[]).filter(timestamp=>now()-timestamp<WINDOW_MS);
    if(recent.length>=maxRequests)return false;
    recent.push(now());localState.set(identity,recent);
    if(localState.size>1000)localState.delete(localState.keys().next().value);
    return true;
  }

  return async function rateLimit(identity,maxRequests=20){
    if(typeof identity!=='string'||!identity||!Number.isSafeInteger(maxRequests)||maxRequests<1)return false;
    const url=env.UPSTASH_REDIS_REST_URL;
    const token=env.UPSTASH_REDIS_REST_TOKEN;
    if(!url&&!token)return localLimit(identity,maxRequests);
    if(typeof url!=='string'||typeof token!=='string'||!token)return false;

    let endpoint;
    try{
      endpoint=new URL(url);
      if(endpoint.protocol!=='https:'||endpoint.username||endpoint.password||endpoint.hash)return false;
    }catch{return false;}

    const bucket=Math.floor(now()/WINDOW_MS);
    const digest=createHash('sha256').update(identity).digest('hex');
    const key=`petrans:rate:v1:${digest}:${bucket}`;
    try{
      const response=await fetchImpl(endpoint.href,{method:'POST',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},
        body:JSON.stringify(['EVAL',INCREMENT_SCRIPT,'1',key,String(EXPIRY_MS)]),signal:AbortSignal.timeout(2500)});
      if(!response.ok)return false;
      const payload=await response.json();
      return Number.isSafeInteger(payload?.result)&&payload.result>=1&&payload.result<=maxRequests;
    }catch{return false;}
  };
}

module.exports={createRateLimiter};

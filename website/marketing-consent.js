const {randomBytes,createHash}=require('node:crypto');

function digest(token){return createHash('sha256').update(token).digest('hex');}
async function rpc(name,args){
  const url=process.env.SUPABASE_URL,key=process.env.SUPABASE_SECRET_KEY;
  if(!url||!key?.startsWith('sb_secret_'))throw Error('Marketing consent storage unavailable');
  const response=await fetch(new URL('/rest/v1/rpc/'+name,url),{method:'POST',redirect:'error',signal:AbortSignal.timeout(8000),headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify(args)});
  if(!response.ok)throw Error('Marketing consent storage unavailable');
  return response.json();
}
async function record({email,language='en',source='booking'}){
  if(typeof email!=='string'||email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||!['en','de'].includes(language)||!['booking','website'].includes(source))throw Object.assign(Error('Enter a valid email and consent source.'),{statusCode:422});
  const confirmationToken=randomBytes(32).toString('base64url');
  const unsubscribeToken=randomBytes(32).toString('base64url');
  const result=await rpc('petrans_marketing_record',{p_email:email.trim(),p_language:language,p_source:source,
    p_confirmation_hash:digest(confirmationToken),p_unsubscribe_hash:digest(unsubscribeToken)});
  return {status:result?.status||'PENDING_CONFIRMATION',confirmationToken,unsubscribeToken};
}
async function confirm(token){
  if(typeof token!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(token))return false;
  return rpc('petrans_marketing_confirm',{p_confirmation_hash:digest(token)});
}
async function unsubscribe(token){
  if(typeof token!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(token))return false;
  return rpc('petrans_marketing_unsubscribe',{p_unsubscribe_hash:digest(token)});
}
module.exports={record,confirm,unsubscribe};

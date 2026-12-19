// PETRANS Vercel functions call the documented Agent Inbox POST /notify API.
// This is the owner's agent messaging service, not Meta Business Cloud API.
function enabled() {
  const environment=process.env.VERCEL_ENV||process.env.NODE_ENV;
  return process.env.AGENT_INBOX_ENABLED==='true' && process.env.NOTIFICATIONS_ENABLED==='true' &&
    (environment==='preview' || (environment==='production' && process.env.NOTIFICATIONS_LIVE_MODE==='true'));
}

async function send({title,message}) {
  const base=process.env.AGENT_INBOX_URL;
  if(!base)return sendEmbedded({title,message});
  const key=process.env.AGENT_INBOX_API_KEY;
  if(!key || key.length<32) return {outcome:'NOT_CONFIGURED'};
  let url;
  try{
    url=new URL(base);
    if(url.protocol!=='https:' || url.username || url.password || url.search || url.hash ||
      !['','/'].includes(url.pathname))return {outcome:'NOT_CONFIGURED'};
  }catch{return {outcome:'NOT_CONFIGURED'};}
  if(typeof title!=='string'||title.length>200||typeof message!=='string'||message.length>4000)
    return {outcome:'REJECTED'};
  try{
    const response=await fetch(new URL('/notify',url),{
      method:'POST',redirect:'error',signal:AbortSignal.timeout(6000),
      headers:{'X-API-Key':key,'Content-Type':'application/json'},
      body:JSON.stringify({title,message,urgency:'high',source:'petrans-booking',needs_reply:false})
    });
    const body=await response.json().catch(()=>null);
    if(response.ok && body?.ok===true && typeof body.id==='string' && /^[a-f0-9-]{36}$/i.test(body.id))
      return {outcome:body.delivered===true?'ACCEPTED':'STORED_NOT_DELIVERED',id:body.id};
    if(response.status>=400 && response.status<500 && response.status!==408 && response.status!==409)
      return {outcome:'REJECTED'};
  }catch{}
  // A timed-out or 5xx send may already exist in Agent Inbox. Never blindly
  // retry it without reconciliation; its API does not accept an idempotency key.
  return {outcome:'UNKNOWN'};
}

// Vercel serverless sender for installations without a separate Agent Inbox
// Worker. The operator's Agent Platform credentials never leave the server.
async function sendEmbedded({title,message}) {
  const key=process.env.WHATSAPP_API_KEY;
  const id=String(process.env.WHATSAPP_USER_ID||'');
  if(!key || !/^\d{1,20}$/.test(id))return {outcome:'NOT_CONFIGURED'};
  if(typeof title!=='string'||title.length>200||typeof message!=='string'||message.length>4000)
    return {outcome:'REJECTED'};
  try {
    const response=await fetch('https://api.whatsapp.com/agent/v1/messages',{
      method:'POST',redirect:'error',signal:AbortSignal.timeout(6000),
      headers:{Authorization:`Bearer ${key}`,'Content-Type':'application/json'},
      body:JSON.stringify({messaging_product:'whatsapp',to:`user:${id}`,type:'text',
        text:{body:`${title}\n\n${message}`.slice(0,4096)}})
    });
    const body=await response.json().catch(()=>null);
    if(response.ok && typeof body?.messages?.[0]?.id==='string')
      return {outcome:'ACCEPTED',id:body.messages[0].id};
    if(response.status>=400 && response.status<500 && ![408,409].includes(response.status))
      return {outcome:'REJECTED'};
  }catch{}
  // The platform may have accepted a timed-out request. Hold for manual
  // reconciliation instead of risking a duplicate message.
  return {outcome:'UNKNOWN'};
}

module.exports={enabled,send};

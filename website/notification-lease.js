const {randomUUID}=require('node:crypto');

// Claims live in the durable booking row, using the store's compare-and-swap.
// No process-local lock or expiring Redis key is the source of truth.
module.exports=async function claimNotification(records,reference,pending,now=Date.now){
  for(let attempt=0;attempt<3;attempt++){
    const current=await records.find(reference);
    if(!current)throw Error('Notification booking unavailable');
    const prior=current.notification;
    if(prior?.status==='ACCEPTED')return {accepted:prior};
    if(prior?.leaseToken && Date.parse(prior.leaseExpiresAt)>now())throw Error('Notification delivery already in progress');
    const uncertain=Object.values(prior?.channels || {}).some(channel=>!channel.dispatched &&
      (channel.lastOutcome==='UNKNOWN' || (prior?.leaseToken && channel.lastOutcome!=='REJECTED')));
    if(prior?.status==='RECONCILIATION_REQUIRED' || uncertain || prior?.attemptCount>=5){
      if(prior?.status!=='RECONCILIATION_REQUIRED'){
        const notification={...prior,status:'RECONCILIATION_REQUIRED',leaseToken:null,leaseExpiresAt:null,nextAttemptAt:null};
        if(!await records.update(current,{notification}))continue;
      }
      throw Error('Notification needs provider reconciliation');
    }
    const notification={...pending,channels:{...pending.channels},status:'PENDING',
      attemptCount:(Number.isSafeInteger(prior?.attemptCount)?prior.attemptCount:0)+1,
      lastAttemptAt:new Date(now()).toISOString(),leaseToken:randomUUID(),leaseExpiresAt:new Date(now()+60000).toISOString()};
    for(const channel of Object.keys(notification.channels)){
      if(prior?.channels?.[channel]?.dispatched)notification.channels[channel]=prior.channels[channel];
      else notification.channels[channel]={...notification.channels[channel],lastOutcome:'IN_FLIGHT'};
    }
    if(await records.update(current,{notification}))return {notification};
  }
  throw Error('Notification claim not saved');
};

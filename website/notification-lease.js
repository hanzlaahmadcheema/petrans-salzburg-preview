const {randomUUID}=require('node:crypto');

const eventNames=new Set(['request','payment_confirmed','owner_accepted','owner_cancelled']);
function eventState(booking,eventType){
  return eventType==='request' ? booking?.notification : booking?.notificationEvents?.[eventType];
}
function eventChange(booking,eventType,state){
  return eventType==='request' ? {notification:state} : {
    notificationEvents:{...(booking.notificationEvents||{}),[eventType]:state}
  };
}

// Claims live in the durable booking row, using the store's compare-and-swap.
// No process-local lock or expiring Redis key is the source of truth.
module.exports=async function claimNotification(records,reference,pending,eventType='request',now=Date.now){
  if(!eventNames.has(eventType))throw Error('Invalid notification event');
  for(let attempt=0;attempt<3;attempt++){
    const current=await records.find(reference);
    if(!current)throw Error('Notification booking unavailable');
    const prior=eventState(current,eventType);
    if(prior?.status==='ACCEPTED')return {accepted:prior};
    if(prior?.leaseToken && Date.parse(prior.leaseExpiresAt)>now())throw Error('Notification delivery already in progress');
    const uncertain=Object.values(prior?.channels || {}).some(channel=>!channel.dispatched &&
      (['UNKNOWN','STORED_NOT_DELIVERED'].includes(channel.lastOutcome) ||
        (prior?.leaseToken && channel.lastOutcome!=='REJECTED')));
    if(prior?.status==='RECONCILIATION_REQUIRED' || uncertain || prior?.attemptCount>=5){
      if(prior?.status!=='RECONCILIATION_REQUIRED'){
        const notification={...prior,status:'RECONCILIATION_REQUIRED',leaseToken:null,leaseExpiresAt:null,nextAttemptAt:null};
        if(!await records.update(current,eventChange(current,eventType,notification)))continue;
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
    if(await records.update(current,eventChange(current,eventType,notification)))return {notification};
  }
  throw Error('Notification claim not saved');
};

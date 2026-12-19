const {timingSafeEqual}=require('node:crypto');
const {notificationDeliveryEnabled}=require('./notifications');
const referencePattern=/^PET-\d{6}-\d{3,}$/;

function eligible(booking,now){
  if(!booking || !((booking.paymentMethod==='PAY_TO_DRIVER_CASH' && booking.paymentStatus==='UNPAID') ||
    (booking.paymentMethod==='STRIPE_ONLINE' && ['PAID','PAID_TEST_MODE'].includes(booking.paymentStatus))))return false;
  const states=[booking.notification,...Object.values(booking.notificationEvents||{})].filter(Boolean);
  if(!states.length)return true;
  return states.some(state=>{
    if(!['PENDING','DELIVERY_INCOMPLETE'].includes(state.status))return false;
    for(const field of ['nextAttemptAt','leaseExpiresAt'])
      if(state[field] && !Number.isFinite(Date.parse(state[field])))throw Error('Invalid notification schedule');
    return !(state.nextAttemptAt && Date.parse(state.nextAttemptAt)>now) &&
      !(state.leaseToken && state.leaseExpiresAt && Date.parse(state.leaseExpiresAt)>now);
  });
}

async function runRetries({records,dispatch,now=Date.now}){
  // One booking per invocation bounds provider calls and serverless runtime.
  const references=await records.dueNotifications(1);
  if(!Array.isArray(references) || references.length>1 || references.some(ref=>typeof ref!=='string' || !referencePattern.test(ref)))throw Error('Invalid notification queue response');
  const result={processed:0,accepted:0,deferred:0,reconciliationRequired:0,failed:0};
  for(const reference of references){
    const booking=await records.find(reference);
    if(!eligible(booking,now())){result.deferred++;continue;}
    result.processed++;
    try{
      const delivered=await dispatch(booking);
      if(delivered?.status!=='ACCEPTED')throw Error('Notification not accepted');
      result.accepted++;
    }catch{
      const latest=await records.find(reference);
      if(latest?.notification?.status==='RECONCILIATION_REQUIRED')result.reconciliationRequired++;
      else result.failed++;
    }
  }
  return result;
}

function registerRetries(app,{records,dispatch,rateLimit,isEnabled=notificationDeliveryEnabled}){
  const handler=async(req,res)=>{
    res.set('Cache-Control','no-store');
    if(!await rateLimit('notification-retry:'+req.ip,10))return res.status(429).json({success:false});
    const secrets=[process.env.NOTIFICATION_RETRY_TOKEN,process.env.CRON_SECRET]
      .filter(secret=>typeof secret==='string' && secret.length>=32);
    if(!secrets.length)return res.status(503).json({success:false,error:'Notification recovery is unavailable.'});
    const supplied=Buffer.from(req.get('authorization') || '');
    let authorized=false;
    for(const secret of secrets){
      const expected=Buffer.from('Bearer '+secret);
      if(supplied.length===expected.length && timingSafeEqual(supplied,expected))authorized=true;
    }
    if(!authorized)return res.status(401).json({success:false});
    if(process.env.NOTIFICATION_RETRIES_ENABLED!=='true' ||
      process.env.PETRANS_BOOKING_STORE!=='supabase' || !process.env.BREVO_API_KEY || !isEnabled()){
      return res.status(503).json({success:false,error:'Notification recovery is disabled or unavailable.'});
    }
    if(Object.keys(req.query || {}).length || (req.method==='POST' && (!req.body || Array.isArray(req.body) ||
      typeof req.body!=='object' || Object.keys(req.body).length))){return res.status(422).json({success:false});}
    try{
      const result=await runRetries({records,dispatch});
      return res.status(result.failed || result.reconciliationRequired?503:200)
        .json({success:!result.failed && !result.reconciliationRequired,...result});
    }catch{
      console.error('[Notifications] Recovery run failed.');
      return res.status(503).json({success:false,error:'Notification recovery failed. Review the private booking log.'});
    }
  };
  app.get('/api/internal/notifications/retry',handler);
  app.post('/api/internal/notifications/retry',handler);
}
module.exports={eligible,runRetries,registerRetries};

const refundedStates=new Set(['REFUNDED','REFUNDED_TEST_MODE','PARTIALLY_REFUNDED','PARTIALLY_REFUNDED_TEST_MODE']);
const isRefunded=status=>refundedStates.has(status);

// Reconcile signed refund events against current provider data, not event amounts.
// This observes an owner-initiated refund; it never creates one.
async function recordRefund({charge,eventId,stripe,records,live,validCheckoutSession}){
  if(typeof charge?.payment_intent!=='string' || typeof charge.id!=='string' || typeof eventId!=='string')return false;
  const intent=await stripe.paymentIntents.retrieve(charge.payment_intent,{expand:['latest_charge']});
  const reference=intent.metadata?.bookingReference;
  if(!reference)return true; // Another integration in the same Stripe account.
  const currentCharge=intent.latest_charge;
  if(intent.id!==charge.payment_intent || !currentCharge || typeof currentCharge!=='object' ||
    currentCharge.id!==charge.id || currentCharge.payment_intent!==intent.id)return false;
  let confirmedCents=0,cursor,complete=false;
  const seen=new Set();
  // Bound provider work and fail for manual reconciliation rather than silently
  // truncate a payment with an unusually large refund history.
  for(let page=0;page<10;page++){
    const result=await stripe.refunds.list({charge:currentCharge.id,limit:100,...(cursor?{starting_after:cursor}:{})});
    if(!Array.isArray(result.data) || typeof result.has_more!=='boolean' || result.data.length>100)return false;
    for(const refund of result.data){
      if(typeof refund.id!=='string' || seen.has(refund.id) || refund.charge!==currentCharge.id ||
        refund.payment_intent!==intent.id || refund.currency!=='eur' || !Number.isSafeInteger(refund.amount) || refund.amount<=0 ||
        !['succeeded','pending','requires_action','failed','canceled'].includes(refund.status))return false;
      seen.add(refund.id);if(refund.status==='succeeded')confirmedCents+=refund.amount;
    }
    if(!result.has_more){complete=true;break;}
    if(!result.data.length)return false;
    cursor=result.data.at(-1).id;
  }
  if(!complete || !Number.isSafeInteger(confirmedCents) || confirmedCents>currentCharge.amount_refunded)return false;
  for(let attempt=0;attempt<3;attempt++){
    const booking=await records.find(reference);
    if(!booking || booking.paymentMethod!=='STRIPE_ONLINE')return false;
    const cents=Math.round(booking.pricing.grossTotal*100);
    if(!Number.isSafeInteger(cents) || cents<=0 || intent.status!=='succeeded' ||
      intent.currency!=='eur' || intent.livemode!==live || intent.amount!==cents || intent.amount_received!==cents ||
      currentCharge.currency!=='eur' || currentCharge.livemode!==live || !currentCharge.paid || !currentCharge.captured ||
      currentCharge.amount!==cents || currentCharge.amount_captured!==cents ||
      !Number.isSafeInteger(currentCharge.amount_refunded) || currentCharge.amount_refunded<0 || currentCharge.amount_refunded>cents)return false;
    if(booking.stripePaymentIntentId){
      if(booking.stripePaymentIntentId!==intent.id)return false;
    }else{
      // A refund webhook may arrive before the successful-payment webhook.
      if(!booking.stripeCheckoutSessionId)return false;
      const session=await stripe.checkout.sessions.retrieve(booking.stripeCheckoutSessionId);
      if(!validCheckoutSession(booking,session) || session.payment_status!=='paid' || session.payment_intent!==intent.id)return false;
    }
    if(!['PENDING_ONLINE_PAYMENT','PAID','PAID_TEST_MODE'].includes(booking.paymentStatus) && !isRefunded(booking.paymentStatus))return false;
    // Pending/failed refunds do not establish a completed refund.
    if(confirmedCents===0)return currentCharge.amount_refunded===0 || seen.size>0;
    const full=confirmedCents===cents;
    const paymentStatus=(full?'REFUNDED':'PARTIALLY_REFUNDED')+(live?'':'_TEST_MODE');
    // A delayed/stale partial observation must never undo a full refund.
    if(['REFUNDED','REFUNDED_TEST_MODE'].includes(booking.paymentStatus) && !full)return true;
    if(booking.paymentStatus===paymentStatus && booking.stripeWebhookEvents?.includes(eventId))return true;
    const changes={paymentStatus,stripePaymentIntentId:intent.id,
      stripeWebhookEvents:[...new Set([...(booking.stripeWebhookEvents || []),eventId])].slice(-100)};
    if(await records.update(booking,changes))return true;
  }
  return false; // Retry webhook delivery rather than acknowledge an unrecorded update.
}
module.exports={recordRefund,isRefunded};

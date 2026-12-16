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
  for(let attempt=0;attempt<3;attempt++){
    const booking=await records.find(reference);
    if(!booking || booking.paymentMethod!=='STRIPE_ONLINE')return false;
    const cents=Math.round(booking.pricing.grossTotal*100);
    if(!Number.isSafeInteger(cents) || cents<=0 || intent.status!=='succeeded' ||
      intent.currency!=='eur' || intent.livemode!==live || intent.amount!==cents || intent.amount_received!==cents ||
      currentCharge.currency!=='eur' || currentCharge.livemode!==live || !currentCharge.paid || !currentCharge.captured ||
      currentCharge.amount!==cents || currentCharge.amount_captured!==cents ||
      !Number.isSafeInteger(currentCharge.amount_refunded) || currentCharge.amount_refunded<=0 || currentCharge.amount_refunded>cents)return false;
    if(booking.stripePaymentIntentId){
      if(booking.stripePaymentIntentId!==intent.id)return false;
    }else{
      // A refund webhook may arrive before the successful-payment webhook.
      if(!booking.stripeCheckoutSessionId)return false;
      const session=await stripe.checkout.sessions.retrieve(booking.stripeCheckoutSessionId);
      if(!validCheckoutSession(booking,session) || session.payment_status!=='paid' || session.payment_intent!==intent.id)return false;
    }
    if(!['PENDING_ONLINE_PAYMENT','PAID','PAID_TEST_MODE'].includes(booking.paymentStatus) && !isRefunded(booking.paymentStatus))return false;
    const full=currentCharge.amount_refunded===cents;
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

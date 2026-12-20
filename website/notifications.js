/**
 * PETRANS Taxi & Tour Salzburg — Transactional Notification & Dispatch Engine
 * 
 * Handles durable per-booking customer and operator notifications.
 * 3. Durable per-booking delivery state, plus a local QA outbox file
 */

const fs = require('fs');
const { createHash } = require('node:crypto');
const path = require('path');
const claimNotification=require('./notification-lease');
const welcomeBoard=require('./welcome-board');
const agentInbox=require('./agent-inbox-client');

const NOTIFICATIONS_FILE = path.join(process.env.PETRANS_DATA_DIR || path.join(__dirname, 'data'), 'notifications.json');

// Ensure notifications store file exists
function loadOutbox() {
  try {
    if (fs.existsSync(NOTIFICATIONS_FILE)) {
      const rows = JSON.parse(fs.readFileSync(NOTIFICATIONS_FILE, 'utf8'));
      if (!Array.isArray(rows)) throw Error('Invalid outbox');
      return rows;
    }
  } catch (err) {
    console.warn('[Notifications] Could not read outbox.');
    throw Error('Notification outbox unavailable');
  }
  return [];
}

function saveOutbox(outbox) {
  try {
    const dir = path.dirname(NOTIFICATIONS_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(NOTIFICATIONS_FILE + '.tmp', JSON.stringify(outbox.slice(0, 200), null, 2), {mode:0o600,flush:true});
    fs.renameSync(NOTIFICATIONS_FILE + '.tmp', NOTIFICATIONS_FILE);
  } catch (err) {
    console.error('[Notifications] Failed to persist outbox.');
    throw Error('Notification outbox unavailable');
  }
}

const {buildCustomerEmail,buildOwnerAlert,buildLifecycleEmail}=require('./notification-content');
const CONTROLLED_TEST_CUSTOMER_RECIPIENTS = Object.freeze([
  'hello@hanzlaahmad.com',
  'hanzlaahmadch@gmail.com'
]);
const CONTROLLED_TEST_OWNER_RECIPIENT = 'hello@hanzlaahmad.com';

function liveModeEnabled() {
  return process.env.PETRANS_LIVE_MODE === 'true' &&
    (process.env.VERCEL_ENV || process.env.NODE_ENV) === 'production';
}

function notificationDeliveryEnabled() {
  const environment = process.env.VERCEL_ENV || process.env.NODE_ENV;
  const controlledMode = environment === 'preview' &&
    process.env.NOTIFICATIONS_CONTROLLED_TEST === 'true' &&
    process.env.BREVO_SANDBOX_MODE !== 'true';
  const sandboxMode = process.env.BREVO_SANDBOX_MODE === 'true' &&
    (environment === 'test' || environment === 'preview');
  const productionMode = environment === 'production' &&
    process.env.NOTIFICATIONS_LIVE_MODE === 'true' &&
    process.env.BREVO_SANDBOX_MODE !== 'true';
  return process.env.NOTIFICATIONS_ENABLED === 'true' && (sandboxMode || productionMode || controlledMode);
}

function isControlledPreview() {
  return process.env.VERCEL_ENV === 'preview' &&
    process.env.NOTIFICATIONS_CONTROLLED_TEST === 'true';
}

function getOwnerEmailRecipient(ownerAlert) {
  return isControlledPreview() ? CONTROLLED_TEST_OWNER_RECIPIENT : ownerAlert.recipientEmail;
}

function previewDiagnostics() {
  const controlledPreview = isControlledPreview();
  const ownerEmailRecipient = getOwnerEmailRecipient({recipientEmail:'info@petranstaxisalzburg.com'});
  return {
    deliveryEnabled: notificationDeliveryEnabled(),
    controlledPreview,
    brevoConfigured: Boolean(process.env.BREVO_API_KEY?.trim()),
    brevoSandboxMode: process.env.BREVO_SANDBOX_MODE === 'true',
    customerTestRecipientAllowlist: controlledPreview ? 'enforced' : 'not-enforced',
    ownerEmailRecipient,
    ownerEmailRecipientInControlledAllowlist: controlledPreview &&
      CONTROLLED_TEST_CUSTOMER_RECIPIENTS.includes(ownerEmailRecipient)
  };
}

const NOTIFICATION_EVENTS=new Set(['request','payment_confirmed','owner_accepted','owner_cancelled']);
function notificationState(booking,eventType){
  return eventType==='request'?booking?.notification:booking?.notificationEvents?.[eventType];
}
function notificationChange(booking,eventType,state){
  return eventType==='request'?{notification:state}:{notificationEvents:{...(booking.notificationEvents||{}),[eventType]:state}};
}

async function persistAcceptedChannel(records,reference,leaseToken,channel,entry,eventType){
  for(let attempt=0;attempt<3;attempt++){
    const current=await records.find(reference);
    const prior=notificationState(current,eventType);
    if(prior?.status==='ACCEPTED')return;
    if(prior?.leaseToken!==leaseToken)throw Error('Notification lease changed');
    const notification={...prior,channels:{...prior.channels,[channel]:entry}};
    if(await records.update(current,notificationChange(current,eventType,notification)))return;
  }
  throw Error('Accepted notification channel not saved');
}

async function dispatchBookingNotifications(booking,eventType='request') {
  if(!NOTIFICATION_EVENTS.has(eventType))throw Error('Unsupported notification event');
  const controlledMode=isControlledPreview();
  const controlledBooking=controlledMode && CONTROLLED_TEST_CUSTOMER_RECIPIENTS.includes(booking.customer?.email?.toLowerCase());
  const customerEmail=eventType==='request'?buildCustomerEmail(booking):buildLifecycleEmail(booking,eventType);
  const ownerAlert=eventType==='request'?buildOwnerAlert(booking):null;
  const channels={customerEmail:{to:booking.customer?.email,subject:customerEmail.subject,
    dispatched:false,previewText:customerEmail.text.substring(0,250)}};
  if(ownerAlert)channels.ownerAlert={toPhone:ownerAlert.recipientPhone,
    toEmail:getOwnerEmailRecipient(ownerAlert),
    subject:ownerAlert.subject,whatsAppManifest:ownerAlert.whatsAppText,dispatched:false};
  if(ownerAlert && agentInbox.enabled() && (!controlledMode || controlledBooking))
    channels.agentInbox={subject:ownerAlert.subject,dispatched:false};
  if(booking.testMode)for(const entry of Object.values(channels))entry.subject='[TEST] '+entry.subject;
  let notificationRecord = {
    id: `notif_${booking.id}_${eventType}`,
    eventType,
    bookingReference: booking.reference,
    timestamp: new Date().toISOString(),
    status: 'NOT_SENT',
    channels
  };

  const sandboxMode=process.env.BREVO_SANDBOX_MODE==='true'&&
    ((process.env.VERCEL_ENV||process.env.NODE_ENV)==='test'||(process.env.VERCEL_ENV||process.env.NODE_ENV)==='preview');
  const enabled = notificationDeliveryEnabled() && (!controlledMode || controlledBooking);
  const records = require('./booking-store');
  const already=notificationState(booking,eventType);
  if(already?.status==='ACCEPTED')return already;
  if (enabled) {
    if (!process.env.BREVO_API_KEY) {
      const current=await records.find(booking.reference);
      const prior=notificationState(current,eventType);
      if(!prior || prior.status==='NOT_SENT'){
        for(const entry of Object.values(notificationRecord.channels))entry.lastOutcome='NOT_CONFIGURED';
        notificationRecord.status='DELIVERY_INCOMPLETE';
        notificationRecord.attemptCount=0;
        notificationRecord.nextAttemptAt=new Date(Date.now()+60000).toISOString();
        if(!current || !await records.update(current,notificationChange(current,eventType,notificationRecord)))
          throw Error('Notification state not saved');
      }
      throw Error('Transactional email is not configured');
    }
    const claim=await claimNotification(records,booking.reference,notificationRecord,eventType);
    if(claim.accepted)return claim.accepted;
    notificationRecord=claim.notification;
    await Promise.all(Object.entries(notificationRecord.channels).map(async ([channel, entry]) => {
      const prior = notificationRecord.channels[channel];
      if (prior?.dispatched) {
        notificationRecord.channels[channel] = prior;
        return;
      }
      const owner = channel === 'ownerAlert';
      const inbox=channel==='agentInbox';
      const to = owner ? entry.toEmail : entry.to;
      if (!to && !inbox){entry.lastOutcome='UNKNOWN';return;}
      try {
        let boardUrl=null;
        let boardAttachment=null;
        if((owner||inbox) && eventType==='request' && welcomeBoard.eligible(booking)){
          boardUrl=welcomeBoard.access(booking);
          if(!boardUrl){entry.lastOutcome='REJECTED';throw Error('Welcome board is not configured');}
          if(owner)boardAttachment=await require('sharp')(Buffer.from(welcomeBoard.boardSvg(booking.customer.fullName)))
            .png({compressionLevel:8}).withMetadata({density:300}).toBuffer();
        }
        if(inbox){
          const result=await agentInbox.send({title:entry.subject,message:buildOwnerAlert(booking,boardUrl).whatsAppText});
          entry.lastOutcome=result.outcome;
          if(result.id)entry.agentInboxId=result.id;
          if(result.outcome==='ACCEPTED'){
            entry.dispatched=true;
            await persistAcceptedChannel(records,booking.reference,notificationRecord.leaseToken,channel,entry,eventType);
          }
          return;
        }
        // RFC 9562 UUIDv5, using the URL namespace and a distinct name per notification.
        const hash = createHash('sha1')
          .update(Buffer.from('6ba7b8119dad11d180b400c04fd430c8','hex'))
          .update('https://petranstaxisalzburg.com/notifications/' + booking.id + '/' + eventType + '/' + channel)
          .digest();
        hash[6] = (hash[6] & 0x0f) | 0x50;
        hash[8] = (hash[8] & 0x3f) | 0x80;
        const idempotencyKey = hash.subarray(0,16).toString('hex')
          .replace(/^(........)(....)(....)(....)(............)$/, '$1-$2-$3-$4-$5');
        const content=owner?buildOwnerAlert(booking,boardUrl):customerEmail;
        const response = await fetch('https://api.brevo.com/v3/smtp/email', {
          method:'POST', signal:AbortSignal.timeout(6000), redirect:'error',
          headers:{'api-key':process.env.BREVO_API_KEY, 'Content-Type':'application/json'},
          body:JSON.stringify({
            sender:{name:'PETRANS Salzburg', email:'info@petranstaxisalzburg.com'}, to:[{email:to}],
            subject:entry.subject, headers:{idempotencyKey,...(sandboxMode?{'X-Sib-Sandbox':'drop'}:{})},
            textContent:content.text,
            htmlContent:content.html,
            ...(boardAttachment?{attachment:[{name:'petrans-welcome-board.png',content:boardAttachment.toString('base64')}]}:{})
          })
        });
        const result = await response.json();
        if(!response.ok){
          entry.lastOutcome=response.status>=400 && response.status<500 && ![408,409].includes(response.status)?'REJECTED':'UNKNOWN';
          throw Error('Delivery rejected');
        }
        if(typeof result.messageId!=='string' || !result.messageId)throw Error('Delivery unverified');
        entry.dispatched = true;
        entry.lastOutcome='ACCEPTED';
        entry.brevoMessageId = result.messageId;
        await persistAcceptedChannel(records,booking.reference,notificationRecord.leaseToken,channel,entry,eventType);
      } catch {
        if(!entry.dispatched && entry.lastOutcome!=='REJECTED')entry.lastOutcome='UNKNOWN';
        console.error(entry.dispatched ? '[Notifications] Accepted email state not saved' : '[Notifications] Email request failed', booking.reference, channel);
      }
    }));
    notificationRecord.status = Object.values(notificationRecord.channels).every(c => c.dispatched) ? 'ACCEPTED' : 'DELIVERY_INCOMPLETE';
    if(notificationRecord.status!=='ACCEPTED' && (notificationRecord.attemptCount>=5 ||
      Object.values(notificationRecord.channels).some(c=>!c.dispatched &&
        ['UNKNOWN','STORED_NOT_DELIVERED','NOT_CONFIGURED'].includes(c.lastOutcome)))){
      notificationRecord.status='RECONCILIATION_REQUIRED';
    }
  } else {
    console.warn('[Notifications] Email disabled', booking.reference);
  }

  const current = await records.find(booking.reference);
  const currentState=notificationState(current,eventType);
  if(currentState?.status==='ACCEPTED')return currentState;
  if(enabled && currentState?.leaseToken!==notificationRecord.leaseToken)throw Error('Notification lease changed');
  for (const channel of Object.keys(notificationRecord.channels)) {
    const accepted = currentState?.channels?.[channel];
    if (accepted?.dispatched) notificationRecord.channels[channel] = accepted;
  }
  if (Object.values(notificationRecord.channels).every(entry => entry.dispatched)) notificationRecord.status = 'ACCEPTED';
  if(enabled){
    notificationRecord.leaseToken=null;notificationRecord.leaseExpiresAt=null;
    notificationRecord.nextAttemptAt=notificationRecord.status==='DELIVERY_INCOMPLETE'
      ? new Date(Date.now()+Math.min(3600000,60000*2**Math.min(notificationRecord.attemptCount-1,6))).toISOString():null;
  }
  if (!current || !await records.update(current, notificationChange(current,eventType,notificationRecord))) {
    // A concurrent caller may already have recorded both accepted messages.
    const latest = await records.find(booking.reference);
    const latestState=notificationState(latest,eventType);
    if (latestState?.status === 'ACCEPTED') return latestState;
    throw Error('Notification state not saved');
  }
  if (process.env.PETRANS_BOOKING_STORE !== 'supabase' && !process.env.VERCEL && !process.env.UPSTASH_REDIS_REST_URL) saveOutbox([notificationRecord,...loadOutbox()]);
  if (notificationRecord.status === 'DELIVERY_INCOMPLETE') throw Error('Notification delivery incomplete');
  if (notificationRecord.status === 'RECONCILIATION_REQUIRED') throw Error('Notification needs provider reconciliation');
  return notificationRecord;
}

async function dispatchPendingNotifications(booking){
  const pending=[];
  if(!booking.notification || ['PENDING','DELIVERY_INCOMPLETE'].includes(booking.notification.status))pending.push('request');
  for(const [eventType,state] of Object.entries(booking.notificationEvents||{}))
    if(['PENDING','DELIVERY_INCOMPLETE'].includes(state?.status))pending.push(eventType);
  const results=[];
  for(const eventType of pending)results.push(await dispatchBookingNotifications(booking,eventType));
  return {status:results.length&&results.every(result=>result.status==='ACCEPTED')?'ACCEPTED':'NOT_SENT',events:results};
}

module.exports = {
  liveModeEnabled,
  notificationDeliveryEnabled,
  getOwnerEmailRecipient,
  previewDiagnostics,
  buildCustomerEmail,
  buildOwnerAlert,
  buildLifecycleEmail,
  dispatchBookingNotifications,
  dispatchPendingNotifications,
  loadOutbox
};

const express = require('express');
const { randomUUID, createHash, createCipheriv, createDecipheriv, timingSafeEqual } = require('node:crypto');
const { isDeepStrictEqual } = require('node:util');
const path = require('path');
const fs = require('fs');
const { PETRANS_PRICING, calculatePetransQuote } = require('./pricing-config.js');
const { dispatchBookingNotifications, dispatchPendingNotifications, loadOutbox, liveModeEnabled } = require('./notifications.js');
const {recordRefund,isRefunded}=require('./stripe-refunds');
const marketingConsent=require('./marketing-consent');
const {createRateLimiter}=require('./rate-limiter');

const app = express();
const PORT = process.env.PORT || 3000;
const checkChatRateLimit=createRateLimiter();
app.set('trust proxy', 1);

function getStripeMode() {
  const secret = process.env.STRIPE_SECRET_KEY?.trim();
  const publishable = process.env.STRIPE_PUBLISHABLE_KEY?.trim();
  for (const mode of ['test', 'live']) {
    if ((mode === 'live') !== liveModeEnabled()) continue;
    if (secret?.startsWith(`sk_${mode}_`) && publishable?.startsWith(`pk_${mode}_`)) return mode;
  }
  return 'unconfigured';
}

function getStripeClient() {
  if (getStripeMode() === 'unconfigured') return null;
  return require('stripe')(process.env.STRIPE_SECRET_KEY.trim(), { timeout: 8000, maxNetworkRetries: 1 });
}

app.disable('x-powered-by');
app.use((req, res, next) => {
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.set('X-Frame-Options', 'SAMEORIGIN');
  if (!liveModeEnabled()) res.set('X-Robots-Tag', 'noindex');
  next();
});
app.use('/api', async (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  if (req.method === 'POST' && req.headers.origin) {
    try {
      if (new URL(req.headers.origin).host !== req.get('host')) return res.sendStatus(403);
    } catch { return res.sendStatus(403); }
  }
  if (req.method === 'POST' && req.path !== '/stripe/webhook' && !req.is('application/json')) return res.sendStatus(415);
  if (req.method === 'POST' && ['/bookings', '/stripe/create-payment-intent', '/stripe/create-checkout-session','/chat/booking/quote','/chat/booking/confirm'].includes(req.path)
      && !await checkChatRateLimit('booking:' + req.ip)) return res.status(429).json({success:false, error:'Please try again later.'});
  if (req.method === 'POST' && req.path === '/stripe/switch-to-cash'
      && !await checkChatRateLimit('cash-switch:' + req.ip, 10)) return res.status(429).json({success:false, error:'Please try again later.'});
  if(req.method==='POST'&&['/marketing/consent','/marketing/confirm','/marketing/unsubscribe'].includes(req.path)&&
      !await checkChatRateLimit('marketing:'+req.ip,10))return res.status(429).json({success:false,error:'Please try again later.'});
  if (req.method === 'GET' && ['/stripe/session-status','/stripe/payment-intent-status'].includes(req.path)
      && !await checkChatRateLimit('stripe-status:' + req.ip, 60)) return res.status(429).json({success:false,error:'Payment status checks are busy. Please try again shortly.'});
  if (req.method === 'POST' && ['/locations/search', '/locations/reverse'].includes(req.path)
      && !await checkChatRateLimit('locations:' + req.ip, 60)) return res.status(429).json({success:false, error:'Address search is busy. Please try again shortly.'});
  next();
});

function ownerOnly(req, res, next) {
  const token = process.env.OWNER_API_TOKEN;
  if (!token || token.length < 32) return res.sendStatus(403);
  const expected = Buffer.from('Bearer ' + token);
  const supplied = Buffer.from(req.get('authorization') || '');
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return res.sendStatus(403);
  next();
}

app.use('/api/customers', ownerOnly);
app.get(['/api/bookings','/api/notifications'], ownerOnly);
app.all('/stripe-test-checkout.html', (req, res) => res.sendStatus(410));
app.all('/api/stripe/confirm-test-payment', express.json({ limit: '32kb' }), (req, res) => res.sendStatus(410));

app.post('/api/stripe/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  const stripe = getStripeClient();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripe || !secret) return res.sendStatus(503);
  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, req.get('stripe-signature'), secret);
  } catch {
    return res.sendStatus(400);
  }
  if(['charge.refunded','refund.updated','refund.failed'].includes(event.type)){
    const object=event.data.object;
    const charge=event.type==='charge.refunded' ? object : {id:object.charge,payment_intent:object.payment_intent};
    if(!await recordRefund({charge,eventId:event.id,stripe,records,
      live:getStripeMode()==='live',validCheckoutSession}))return res.sendStatus(409);
  } else if (event.type === 'payment_intent.succeeded') {
    const intent = event.data.object;
    const booking = await records.find(intent.metadata?.bookingReference);
    if (intent.metadata?.bookingReference && (!booking || !await recordPayment(booking, intent))) return res.sendStatus(409);
  } else if (['checkout.session.completed','checkout.session.async_payment_succeeded'].includes(event.type)) {
    const session = event.data.object;
    if (session.payment_status === 'paid') {
      const reference = session.metadata?.bookingReference;
      if (reference) {
        const booking = await records.find(reference);
        if (!booking || !await recordCheckoutSessionPayment(booking,session,event.id)) return res.sendStatus(409);
      }
    }
  }
  res.json({ received: true });
});

app.use(express.json({limit:'32kb'}));
// Register German extensionless routes before express.static to prevent directory-slash redirects
app.get('/de', (req, res) => {
  if (req.path === '/de') {
    const q = req.url.indexOf('?');
    return res.redirect(301, '/de/' + (q !== -1 ? req.url.slice(q) : ''));
  }
  return res.sendFile(path.join(__dirname, 'public', 'de', 'index.html'));
});
app.get('/de/booking', (req, res) => res.sendFile(path.join(__dirname, 'public', 'de', 'booking.html')));
app.get('/de/tours', (req, res) => res.sendFile(path.join(__dirname, 'public', 'de', 'tours.html')));
app.get('/de/europe-tours', (req, res) => res.sendFile(path.join(__dirname, 'public', 'de', 'europe-tours.html')));
app.get('/de/pricing.md', (req, res) => res.type('text/markdown; charset=utf-8').sendFile(path.join(__dirname, 'public', 'de', 'pricing.md')));
app.get('/pricing.md', (req, res) => res.type('text/markdown; charset=utf-8').sendFile(path.join(__dirname, 'public', 'pricing.md')));

// Old bookmarks must re-enter the validated checkout. Never forward payment or customer fields.
app.get(/^\/(de\/)?booking(?:\/(vehicle|place|details|review|confirmation)(?:\.html)?)?\/?$/i, openBookingLink);
app.use(express.static(path.join(__dirname, 'public')));

const records = require('./booking-store');
const validateRequest = require('./validate-booking');
const accountForBooking = require('./account-booking');
const accountStore = require('./account-store');
require('./account-api')(app, {rateLimit:checkChatRateLimit});
require('./notification-retries').registerRetries(app,{records,dispatch:dispatchPendingNotifications,rateLimit:checkChatRateLimit});

function mockMarketingEnabled(){
  const environment=process.env.VERCEL_ENV||process.env.NODE_ENV;
  return process.env.MARKETING_MOCK_DELIVERY==='true' && ['test','preview'].includes(environment);
}

app.post('/api/marketing/consent',async(req,res)=>{
  const language=req.body?.language==='de'?'de':'en';
  if(!mockMarketingEnabled())
    return res.status(503).json({success:false,error:language==='de'
      ? 'Die Marketing-Anmeldung ist in dieser Umgebung derzeit deaktiviert.'
      : 'Marketing signup is currently disabled in this environment.'});
  if(!req.body||Array.isArray(req.body)||typeof req.body!=='object'||Object.keys(req.body).sort().join(',')!=='consent,email,language,source'||req.body.consent!==true)
    return res.status(422).json({success:false,error:language==='de'
      ? 'Bitte stimmen Sie dem Erhalt von Marketing-E-Mails ausdrücklich zu.'
      : 'Explicit marketing consent is required.'});
  try{
    const consent=await marketingConsent.record({email:req.body.email,language:req.body.language,source:req.body.source});
    const base=`${req.protocol}://${req.get('host')}/marketing-consent.html`;
    return res.status(202).json({success:true,status:consent.status,delivery:'MOCKED',
      confirmationUrl:base+'?confirm='+encodeURIComponent(consent.confirmationToken)+'&lang='+req.body.language,
      unsubscribeUrl:base+'?unsubscribe='+encodeURIComponent(consent.unsubscribeToken)+'&lang='+req.body.language});
  }catch(err){return res.status(err.statusCode||503).json({success:false,error:err.statusCode===422?err.message:'Consent could not be recorded. Please try again later.'});}
});
app.post('/api/marketing/confirm',async(req,res)=>{
  if(!req.body||Object.keys(req.body).join(',')!=='token')return res.sendStatus(422);
  try{return res.json({success:await marketingConsent.confirm(req.body.token)});}catch{return res.status(503).json({success:false,error:'Consent confirmation is unavailable.'});}
});
app.post('/api/marketing/unsubscribe',async(req,res)=>{
  if(!req.body||Object.keys(req.body).join(',')!=='token')return res.sendStatus(422);
  try{return res.json({success:await marketingConsent.unsubscribe(req.body.token)});}catch{return res.status(503).json({success:false,error:'Unsubscribe is unavailable.'});}
});

// Persistent customers store (Autofill & Returning Client CRM)
const CUSTOMERS_FILE = path.join(process.env.PETRANS_DATA_DIR || path.join(__dirname, 'data'), 'customers.json');
let customersStore = {};
let customersUnavailable = false;

try {
  if (fs.existsSync(CUSTOMERS_FILE)) {
    customersStore = JSON.parse(fs.readFileSync(CUSTOMERS_FILE, 'utf8'));
    if (!customersStore || Array.isArray(customersStore) || typeof customersStore !== 'object') throw Error('Invalid customer store');
  }
} catch (e) {
  console.warn('[Server] Could not load customers file.');
  customersUnavailable = true;
}

function persistCustomers() {
  if (customersUnavailable) throw Error('Customer storage unavailable');
  try {
    const dir = path.dirname(CUSTOMERS_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(CUSTOMERS_FILE + '.tmp', JSON.stringify(customersStore, null, 2), {mode:0o600,flush:true});
    fs.renameSync(CUSTOMERS_FILE + '.tmp', CUSTOMERS_FILE);
  } catch (e) {
    console.error('[Server] Failed to persist customers.');
    customersUnavailable = true;
    throw Error('Customer storage unavailable');
  }
}

function upsertCustomerProfile(customerData) {
  if (customersUnavailable) throw Error('Customer storage unavailable');
  if (!customerData) return null;
  const email = (customerData.email || '').trim().toLowerCase();
  const phone = (customerData.phoneNumber || customerData.phone || '').trim().replace(/[\s\-\(\)]/g, '');
  const key = email || phone;
  if (!key) return null;

  const existing = customersStore[key] || customersStore[phone] || customersStore[email] || {};
  const updated = {
    fullName: customerData.fullName || customerData.name || existing.fullName || '',
    email: email || existing.email || '',
    phoneNumber: customerData.phoneNumber || customerData.phone || existing.phoneNumber || '',
    preferredLanguage: customerData.preferredLanguage || customerData.language || existing.preferredLanguage || 'en',
    commChannel: customerData.commChannel || existing.commChannel || 'WHATSAPP_EMAIL',
    companyName: customerData.companyName || customerData.company || existing.companyName || '',
    taxNumber: customerData.taxNumber || customerData.tax || existing.taxNumber || '',
    billingStreet: customerData.billingStreet || customerData.street || existing.billingStreet || '',
    lastBookingDate: new Date().toISOString(),
    totalBookings: (existing.totalBookings || 0) + 1
  };

  if (email) customersStore[email] = updated;
  if (phone) customersStore[phone] = updated;
  persistCustomers();
  return updated;
}

// Pricing calculation wrapper mapping to centralized engine
function calculateQuote(input) {
  return calculatePetransQuote(input);
}

// --- API ROUTES ---

// 0. Centralized Pricing Config Endpoint
app.get('/api/pricing-config', (req, res) => {
  res.json({
    success: true,
    pricing: PETRANS_PRICING
  });
});

// 1. Live Quote Endpoint
app.post('/api/quote', (req, res) => {
  try {
    const quote = validateRequest.previewQuote(req.body);
    res.json({ success: true, quote });
  } catch (err) {
    res.status(400).json({ success: false, error: 'Check the service, vehicle and route or duration.' });
  }
});

// Only POST /api/bookings may create records, after validation and explicit checkout.
function notificationReviewError(reference){
  return Object.assign(Error('Booking saved; notification needs review.'),
    {statusCode:503,code:'NOTIFICATION_REVIEW_REQUIRED',bookingReference:reference});
}
function publicNotificationState(booking){
  const notification=booking?.notification;
  return {
    status:notification?.status || 'NOT_SENT',
    dispatched:notification?.channels?.ownerAlert?.dispatched === true
  };
}
async function dispatchRequestNotification(booking){
  try{return await dispatchBookingNotifications(booking);}
  catch{throw notificationReviewError(booking.reference);}
}
async function createBookingRecord(data, schedule, dryRun = false, account = null) {
  const passengers = parseInt(data.passengerCount) || 1;
  const luggage = parseInt(data.largeLuggageCount) || 0;
  const vehicleCategory = data.vehicleCategory || 'V_CLASS';

  if (vehicleCategory === 'E_CLASS') {
    if (passengers > 3) {
      const err = new Error('Capacity exceeded: Maximum 3 passengers allowed in Mercedes-Benz E-Class Sedan. Please select V-Class, Vito, or Renault van.');
      err.statusCode = 422;
      throw err;
    }
    if (luggage > 2) {
      const err = new Error('Luggage limit exceeded: Maximum 2 large suitcases allowed in Mercedes-Benz E-Class Sedan. Please select V-Class, Vito, or Renault van.');
      err.statusCode = 422;
      throw err;
    }
  } else if (vehicleCategory === 'V_CLASS') {
    if (passengers > 6) {
      const err = new Error('Capacity exceeded: Maximum 6 passengers allowed in Mercedes-Benz V-Class. Please select Vito or Renault van for 7-8 passengers.');
      err.statusCode = 422;
      throw err;
    }
    if (luggage > 6) {
      const err = new Error('Luggage limit exceeded: Maximum 6 large suitcases allowed in Mercedes-Benz V-Class.');
      err.statusCode = 422;
      throw err;
    }
  } else if (vehicleCategory === 'SPRINTER') {
    if (passengers > 12) {
      const err = new Error('Capacity exceeded: Maximum 12 passengers allowed per Sprinter.');
      err.statusCode = 422;
      throw err;
    }
    if (luggage > 12) {
      const err = new Error('Luggage limit exceeded: Maximum 12 large suitcases allowed in Sprinter.');
      err.statusCode = 422;
      throw err;
    }
  } else {
    if (passengers > 8) {
      const err = new Error('Capacity exceeded: Maximum 8 passengers allowed per Vito or Renault van. Please select Sprinter for 9-12 passengers.');
      err.statusCode = 422;
      throw err;
    }
    if (luggage > 8) {
      const err = new Error('Luggage limit exceeded: Maximum 8 large suitcases allowed in our minivans. Please select Sprinter for up to 12 suitcases.');
      err.statusCode = 422;
      throw err;
    }
  }

  const isTour = data.serviceType === 'TOUR';
  const quote = calculateQuote({
    serviceType: data.serviceType,
    distanceKm: isTour ? PETRANS_PRICING.TOUR_RATES[data.tourKey].distanceKm : data.distanceKm,
    intermediateStopsCount: data.intermediateStopsCount,
    vehicleCategory,
    tourKey: isTour ? data.tourKey : null,
    tourHours: isTour ? data.tourHours : null,
    paymentMethod: data.paymentMethod
  });

  const customer = data.customer;
  const newBooking = {
    id: randomUUID(),
    status: 'PENDING_OWNER_CONFIRMATION',
    tourKey: isTour ? data.tourKey : null,
    tourHours: isTour ? data.tourHours : null,
    intermediateStopsCount: data.intermediateStopsCount || 0,
    createdAt: new Date().toISOString(),
    customer: {
      fullName: customer.fullName.trim(),
      email: customer.email,
      phoneNumber: customer.phoneNumber.trim(),
      preferredLanguage: customer.preferredLanguage || customer.language || 'en',
      commChannel: customer.commChannel || 'WHATSAPP_EMAIL',
      ...(customer.isCompanyInvoice ? {
        isCompanyInvoice: true,
        companyName: customer.companyName.trim(),
        taxNumber: customer.taxNumber?.trim() || '',
        billingStreet: customer.billingStreet.trim()
      } : {})
    },
    serviceType: data.serviceType || 'ONE_WAY',
    pickupLoc: {lat:data.pickupLoc.lat, lng:data.pickupLoc.lng},
    dropoffLoc: isTour ? null : {lat:data.dropoffLoc.lat, lng:data.dropoffLoc.lng},
    pickupAddress: data.pickupAddress.trim(),
    dropoffAddress: isTour ? PETRANS_PRICING.TOUR_RATES[data.tourKey].title : data.dropoffAddress.trim(),
    pickupAtUtc: schedule.pickupAtUtc,
    returnAtUtc: schedule.returnAtUtc,
    pickupDateTime: data.pickupDateTime,
    returnDateTime: data.serviceType === 'RETURN' ? data.returnDateTime : null,
    waterPreference: isTour ? data.waterPreference || 'STILL' : null,
    flightNumber: data.flightNumber || null,
    passengerCount: passengers,
    largeLuggageCount: luggage,
    cabinBagsCount: parseInt(data.cabinBagsCount) || 0,
    babySeatsCount: data.babySeatsCount || 0,
    childSeatsCount: data.childSeatsCount || 0,
    boosterSeatsCount: parseInt(data.boosterSeatsCount) || 0,
    skiEquipmentCount: parseInt(data.skiEquipmentCount) || 0,
    specialRequests: data.specialRequests || '',
    vehicleCategory,
    paymentMethod: data.paymentMethod || 'PAY_TO_DRIVER_CASH',
    paymentStatus: data.paymentMethod === 'STRIPE_ONLINE' ? 'PENDING_ONLINE_PAYMENT' : 'UNPAID',
    pricing: quote
  };

  if (dryRun) return {newBooking};
  const stored = account
    ? await accountStore.insertBooking(newBooking,data.requestId,account)
    : await records.insert(newBooking, data.requestId);
  if (stored.id !== newBooking.id) {
    const generated = ['id','reference','createdAt','status','paymentStatus'];
    for (const key of Object.keys(newBooking)) {
      // Pre-UTC records already compare the exact local pickup and return fields below.
      if ((key === 'pickupAtUtc' || key === 'returnAtUtc') && !Object.hasOwn(stored,key)) continue;
      if (!generated.includes(key) && !isDeepStrictEqual(stored[key],newBooking[key])) {
        throw Object.assign(Error('Request changed'), {statusCode:409});
      }
    }
    let notificationRecord = stored.notification;
    if(stored.paymentMethod==='PAY_TO_DRIVER_CASH' && notificationRecord?.status==='RECONCILIATION_REQUIRED'){
      throw notificationReviewError(stored.reference);
    }
    if (stored.paymentMethod === 'PAY_TO_DRIVER_CASH' &&
        (!notificationRecord || ['PENDING','DELIVERY_INCOMPLETE'].includes(notificationRecord.status))) {
      notificationRecord = await dispatchRequestNotification(stored);
    }
    return { newBooking: stored, notificationRecord };
  }
  let notificationRecord = null;
  if (newBooking.paymentMethod !== 'STRIPE_ONLINE') {
    notificationRecord = await dispatchRequestNotification(stored);
  }

  return { newBooking:stored, notificationRecord };
}

function aiBookingKey(){
  const secret=process.env.AI_BOOKING_SIGNING_SECRET;
  if(!aiBookingEnabled())return null;
  return createHash('sha256').update(secret).digest();
}
function aiBookingEnabled(){
  const deploymentEnvironment=process.env.VERCEL_ENV||process.env.NODE_ENV;
  const supportedEnvironment=['test','preview'].includes(deploymentEnvironment);
  return supportedEnvironment && process.env.AI_BOOKING_ENABLED==='true' && typeof process.env.AI_BOOKING_SIGNING_SECRET==='string' &&
    process.env.AI_BOOKING_SIGNING_SECRET.length>=32;
}
function sealAiBooking(data,now=Date.now()){
  const key=aiBookingKey();if(!key)throw Object.assign(Error('AI booking is unavailable'),{statusCode:503});
  const iv=require('node:crypto').randomBytes(12);
  const cipher=createCipheriv('aes-256-gcm',key,iv);
  const encrypted=Buffer.concat([cipher.update(JSON.stringify({expiresAt:now+10*60*1000,data}),'utf8'),cipher.final()]);
  return [iv,cipher.getAuthTag(),encrypted].map(part=>part.toString('base64url')).join('.');
}
function openAiBooking(token,now=Date.now()){
  const key=aiBookingKey();if(!key || typeof token!=='string')throw Object.assign(Error('AI booking is unavailable'),{statusCode:503});
  const parts=token.split('.');if(parts.length!==3 || parts.some(part=>!/^[A-Za-z0-9_-]+$/.test(part)))throw Object.assign(Error('Invalid quote'),{statusCode:422});
  try{
    const [iv,tag,ciphertext]=parts.map(part=>Buffer.from(part,'base64url'));
    if(iv.length!==12 || tag.length!==16 || ciphertext.length>16000)throw Error();
    const decipher=createDecipheriv('aes-256-gcm',key,iv);decipher.setAuthTag(tag);
    const payload=JSON.parse(Buffer.concat([decipher.update(ciphertext),decipher.final()]).toString('utf8'));
    if(!Number.isFinite(payload.expiresAt)||payload.expiresAt<now||!payload.data?.requestId)throw Error();
    return payload.data;
  }catch{throw Object.assign(Error('Quote expired or invalid. Please request a fresh quote.'),{statusCode:422});}
}
async function prepareAiBookingData(input){
  if(!input || Array.isArray(input) || typeof input!=='object')throw Object.assign(Error('Check the booking details.'),{statusCode:422});
  const allowed=new Set(['serviceType','pickupAddress','dropoffAddress','pickupDateTime','returnDateTime','passengerCount',
    'largeLuggageCount','cabinBagsCount','vehicleCategory','intermediateStopsCount','paymentMethod','tourKey','tourHours',
    'flightNumber','babySeatsCount','childSeatsCount','boosterSeatsCount','skiEquipmentCount','waterPreference',
    'specialRequests','fullName','email','phoneNumber','lang']);
  if(Object.keys(input).some(key=>!allowed.has(key)))throw Object.assign(Error('Unsupported booking detail.'),{statusCode:422});
  const lang=input.lang==='de'?'de':'en';
  if(!['ONE_WAY','RETURN','TOUR'].includes(input.serviceType) || !['E_CLASS','V_CLASS','VITO','RENAULT','SPRINTER'].includes(input.vehicleCategory) ||
     !['STRIPE_ONLINE','PAY_TO_DRIVER_CASH'].includes(input.paymentMethod))throw Object.assign(Error('Choose a valid trip, vehicle and payment method.'),{statusCode:422});
  if(input.paymentMethod==='STRIPE_ONLINE'&&!cardAvailable())throw Object.assign(Error('Online card payment is unavailable. Choose cash or use the booking form.'),{statusCode:503});
  const passengerCount=Number(input.passengerCount);
  const tripCapacity=Math.min(AI_VEHICLE_CAPACITY[input.vehicleCategory],input.serviceType==='TOUR'?8:AI_VEHICLE_CAPACITY.SPRINTER);
  if(!Number.isInteger(passengerCount) || passengerCount<1 || passengerCount>tripCapacity)
    throw Object.assign(Error('Selected vehicle does not fit the passenger count.'),{statusCode:422});
  const pickupAddress=String(input.pickupAddress||'').trim();
  if(pickupAddress.length<3||pickupAddress.length>200)throw Object.assign(Error('Enter a valid pickup address.'),{statusCode:422});
  const customer={fullName:String(input.fullName||'').trim(),email:String(input.email||'').trim(),
    phoneNumber:String(input.phoneNumber||'').trim(),preferredLanguage:lang,commChannel:'WHATSAPP_EMAIL'};
  const common={requestId:randomUUID(),serviceType:input.serviceType,pickupAddress,pickupDateTime:input.pickupDateTime,
    returnDateTime:input.serviceType==='RETURN'?input.returnDateTime:null,passengerCount,vehicleCategory:input.vehicleCategory,
    paymentMethod:input.paymentMethod,largeLuggageCount:Number(input.largeLuggageCount||0),cabinBagsCount:Number(input.cabinBagsCount||0),
    intermediateStopsCount:Number(input.intermediateStopsCount||0),flightNumber:String(input.flightNumber||''),
    babySeatsCount:Number(input.babySeatsCount||0),childSeatsCount:Number(input.childSeatsCount||0),boosterSeatsCount:Number(input.boosterSeatsCount||0),
    skiEquipmentCount:Number(input.skiEquipmentCount||0),specialRequests:String(input.specialRequests||''),customer};
  let data;
  if(input.serviceType==='TOUR'){
    const rate=PETRANS_PRICING.TOUR_RATES[input.tourKey];
    if(!rate || (input.tourKey==='salzburg-city'&&(!Number.isInteger(Number(input.tourHours))||Number(input.tourHours)<3||Number(input.tourHours)>24)))
      throw Object.assign(Error('Choose an available tour and duration.'),{statusCode:422});
    const pickup=await geocodeAiAddress(pickupAddress,lang);
    data={...common,tourKey:input.tourKey,tourHours:Number(input.tourHours||8),pickupLoc:{lat:pickup.coordinates[1],lng:pickup.coordinates[0]},
      dropoffAddress:rate.title,dropoffLoc:null,waterPreference:input.waterPreference==='SPARKLING'?'SPARKLING':'STILL',distanceKm:rate.distanceKm};
  }else{
    const dropoffAddress=String(input.dropoffAddress||'').trim();
    if(dropoffAddress.length<3||dropoffAddress.length>200)throw Object.assign(Error('Enter a valid destination.'),{statusCode:422});
    const route=await calculateAiTransferQuotes({pickup:pickupAddress,dropoff:dropoffAddress},lang,passengerCount,
      {serviceType:input.serviceType,intermediateStopsCount:common.intermediateStopsCount});
    if(!route || !route.vehicles.some(vehicle=>vehicle.vehicleCategory===input.vehicleCategory))
      throw Object.assign(Error('Selected vehicle does not fit the passenger count.'),{statusCode:422});
    data={...common,pickupAddress:route.route.pickup,dropoffAddress:route.route.dropoff,pickupLoc:{lat:route.points.pickup.lat,lng:route.points.pickup.lng},
      dropoffLoc:{lat:route.points.dropoff.lat,lng:route.points.dropoff.lng},distanceKm:route.distanceKm};
  }
  data.expectedCents=Math.round(calculatePetransQuote(data).grossTotal*100);
  const schedule=await validateRequest(data);
  return {data,schedule,quote:calculatePetransQuote(data)};
}

// 2. Booking Submission Endpoint with Automated Notification Dispatch
app.post('/api/bookings', async (req, res) => {
  try {
    const data = req.body;
    if (data?.paymentMethod === 'STRIPE_ONLINE' && !cardAvailable()) return res.sendStatus(503);
    const account = await accountForBooking(req);
    const schedule = await validateRequest(data);
    const { newBooking, notificationRecord } = await createBookingRecord(data, schedule, false, account);
    const isDe = (newBooking.customer?.preferredLanguage === 'de');
    const isAirportPickup = validateRequest.isAirportPickup(data.pickupAddress);

    const { notification, requestId, ...publicBooking } = newBooking;
    res.status(201).json({
      success: true,
      booking: publicBooking,
      notification: {
        dispatched: notificationRecord?.channels.ownerAlert.dispatched === true,
        status: notificationRecord?.status || 'NOT_SENT',
        recordId: notificationRecord?.id || null
      },
      instructions: {
        meetingPoint: isAirportPickup
          ? (isDe
              ? 'Flughafen Salzburg Ankunftshalle: Ihr Fahrer erwartet Sie persönlich mit digitalem Namensschild.'
              : 'Salzburg Airport Arrival Hall, Driver holding digital Name Board with your name.')
          : (isDe
              ? 'Ihr Fahrer erwartet Sie pünktlich direkt an Ihrer angegebenen Abholadresse.'
              : 'Your driver will meet you directly at the pickup address at the confirmed time.'),
        waitingPolicy: isAirportPickup
          ? (isDe
              ? '60 Minuten kostenlose Wartezeit ab der tatsächlichen Landung inklusive.'
              : '60 minutes complimentary flight delay buffer included from verified touchdown.')
          : (isDe
              ? '10 Minuten kostenlose Wartezeit an Ihrer Hotel- oder Privatadresse inklusive.'
              : '10 minutes complimentary waiting time at hotel or private address.'),
        cancellationPolicy: isDe
          ? 'Kostenlose Stornierung bis 24 Stunden vor der geplanten Abholzeit.'
          : 'Free cancellation up to 24 hours prior to scheduled pickup time.',
        ownerContact: {
          name: isDe ? 'Omar Farooq (Geschäftsführer & Fahrer)' : 'Omar Farooq (CEO & Lead Driver)',
          phone: '+43 660 1640064',
          whatsapp: 'https://wa.me/436601640064',
          email: 'info@petranstaxisalzburg.com'
        }
      }
    });
  } catch (err) {
    console.error('[PETRANS] Booking rejected', err.statusCode || 503);
    const error = err.code==='NOTIFICATION_REVIEW_REQUIRED'
      ? 'Your request is saved, but email delivery needs review. Contact PETRANS with the booking reference.'
      : err.statusCode === 422 ? err.message : err.code === 'ROUTE_UNAVAILABLE'
      ? 'We could not verify this route right now. Please retry shortly.'
      : 'Booking unavailable. Please check your details or contact PETRANS.';
    res.status(err.statusCode || 503).json({ success:false, error,
      ...(['ROUTE_UNAVAILABLE','ACCOUNT_UNAVAILABLE','ACCOUNT_SESSION_REQUIRED','NOTIFICATION_REVIEW_REQUIRED'].includes(err.code) ? {code:err.code} : {}),
      ...(err.code==='NOTIFICATION_REVIEW_REQUIRED' ? {bookingReference:err.bookingReference} : {}) });
  }
});

// The model never supplies a price or creates a booking. A short-lived encrypted
// quote is recalculated by the server and creates a booking only after consent.
app.post('/api/chat/booking/quote',async(req,res)=>{
  if(!aiBookingEnabled())return res.status(503).json({success:false,error:'Conversational booking is unavailable. Please use the booking form.'});
  if(!await checkChatRateLimit('ai-booking-quote:'+req.ip,10))return res.sendStatus(429);
  try{
    const prepared=await prepareAiBookingData(req.body);
    return res.json({success:true,quoteToken:sealAiBooking({...req.body,requestId:prepared.data.requestId,expectedCents:prepared.data.expectedCents}),expiresInSeconds:600,
      amountEur:prepared.quote.grossTotal,currency:'EUR',distanceKm:prepared.data.distanceKm,
      serviceType:prepared.data.serviceType,vehicleCategory:prepared.data.vehicleCategory,
      pickupAddress:prepared.data.pickupAddress,dropoffAddress:prepared.data.dropoffAddress,
      passengerCount:prepared.data.passengerCount,paymentMethod:prepared.data.paymentMethod});
  }catch(err){return res.status(err.statusCode||503).json({success:false,error:err.statusCode===422||err.statusCode===503?err.message:'Could not calculate a verified fare. Please retry.'});}
});

app.post('/api/chat/booking/confirm',async(req,res)=>{
  if(!aiBookingEnabled())return res.status(503).json({success:false,error:'Conversational booking is unavailable. Please use the booking form.'});
  if(!await checkChatRateLimit('ai-booking-confirm:'+req.ip,5))return res.sendStatus(429);
  if(!req.body||Array.isArray(req.body)||Object.keys(req.body).sort().join(',')!=='confirmed,quoteToken'||req.body.confirmed!==true||typeof req.body.quoteToken!=='string'||req.body.quoteToken.length>22000)
    return res.status(422).json({success:false,error:'Review the fare and explicitly confirm before booking.'});
  try{
    const quoted=openAiBooking(req.body.quoteToken);
    const {requestId,expectedCents,...input}=quoted;
    const prepared=await prepareAiBookingData(input);
    if(!Number.isSafeInteger(expectedCents)||expectedCents!==Math.round(prepared.quote.grossTotal*100))return res.status(409).json({success:false,error:'The fare changed. Please request a fresh quote.'});
    prepared.data.requestId=requestId;
    const {newBooking,notificationRecord}=await createBookingRecord(prepared.data,prepared.schedule,false,null);
    const booking=(await records.find(newBooking.reference))||newBooking;
    return res.status(201).json({success:true,booking:{reference:booking.reference,id:booking.id,
      pricing:booking.pricing,paymentMethod:booking.paymentMethod,paymentStatus:booking.paymentStatus,
      status:booking.status,customer:booking.customer,serviceType:booking.serviceType,
      pickupAddress:booking.pickupAddress,dropoffAddress:booking.dropoffAddress,
      distanceKm:booking.distanceKm,vehicleCategory:booking.vehicleCategory},
      notification:publicNotificationState({notification:notificationRecord||booking.notification}),
      bookingToken:booking.id,requiresPayment:booking.paymentMethod==='STRIPE_ONLINE'});
  }catch(err){
    if(err.code==='NOTIFICATION_REVIEW_REQUIRED')return res.status(503).json({
      success:false,code:err.code,bookingReference:err.bookingReference,error:'Booking saved. Notification needs review.'});
    return res.status(err.statusCode||503).json({success:false,error:err.statusCode===422?err.message:'Booking could not be saved. Please use the booking form.'});
  }
});

// 3. List Recent Bookings (for Verification / Dashboard)
app.get('/api/bookings', async (req, res) => {
  const bookingsStore = await records.list();
  res.json({ success: true, count: bookingsStore.length, bookings: bookingsStore });
});

app.post('/api/bookings/:reference/decision', ownerOnly, async (req,res)=>{
  if(!await checkChatRateLimit('owner-decision:'+req.ip,20))return res.sendStatus(429);
  if(!/^PET-\d{6}-\d{3,}$/.test(req.params.reference) ||
     !req.body || Array.isArray(req.body) || typeof req.body!=='object' ||
     Object.keys(req.body).length!==1 || !['accept','cancel'].includes(req.body.decision))return res.sendStatus(422);
  try{
    const booking=await records.find(req.params.reference);
    if(!booking)return res.sendStatus(404);
    const decision=req.body.decision;
    const targetStatus=decision==='accept'?'CONFIRMED':'CANCELLED';
    const event=decision==='accept'?'owner_accepted':'owner_cancelled';
    if(booking.status===targetStatus){
      return res.json({success:true,reference:booking.reference,status:targetStatus,
        notificationStatus:booking.notificationEvents?.[event]?.status||'NOT_SENT'});
    }
    const cashUnpaid=booking.paymentMethod==='PAY_TO_DRIVER_CASH'&&booking.paymentStatus==='UNPAID';
    const paid=booking.paymentMethod==='STRIPE_ONLINE'&&['PAID','PAID_TEST_MODE'].includes(booking.paymentStatus);
    const safelyCancellable=cashUnpaid||isRefunded(booking.paymentStatus);
    if(booking.status!=='PENDING_OWNER_CONFIRMATION' || (decision==='accept'&&!(cashUnpaid||paid)) ||
       (decision==='cancel'&&!safelyCancellable))return res.sendStatus(409);
    const decisionAt=new Date().toISOString();
    if(!await records.update(booking,{status:targetStatus,ownerDecision:decision,ownerDecisionAt:decisionAt}))return res.sendStatus(409);
    let notificationStatus='NOT_SENT';
    try{notificationStatus=(await dispatchBookingNotifications({...booking,status:targetStatus,ownerDecision:decision,ownerDecisionAt:decisionAt},event)).status;}
    catch{
      notificationStatus=(await records.find(booking.reference))?.notificationEvents?.[event]?.status||'NOT_SENT';
      console.error('[Notifications] Owner decision email needs review',booking.reference,event);
    }
    return res.json({success:true,reference:booking.reference,status:targetStatus,notificationStatus});
  }catch{
    return res.status(503).json({success:false,error:'Booking decision could not be saved. Retry or review the booking record.'});
  }
});

// A booking reference is public. Payment operations also require the private booking ID.
function cardAvailable() {
  return getStripeMode() !== 'unconfigured' && Boolean(process.env.STRIPE_WEBHOOK_SECRET?.trim());
}

function checkoutReturnOrigin(req) {
  const configured = process.env.PETRANS_PUBLIC_URL?.trim();
  if (configured) {
    try {
      const url = new URL(configured);
      if (url.protocol !== 'https:' || url.username || url.password || url.pathname !== '/' || url.search || url.hash) return null;
      return url.origin;
    } catch { return null; }
  }

  if (process.env.VERCEL_ENV === 'production') return null;

  const deploymentHost = process.env.VERCEL_URL?.trim();
  if (deploymentHost) {
    try {
      const url = new URL(`https://${deploymentHost}`);
      if (url.username || url.password || url.pathname !== '/' || url.search || url.hash) return null;
      return url.origin;
    } catch { return null; }
  }

  if (process.env.VERCEL === '1' || process.env.VERCEL_ENV) return null;
  try {
    const url = new URL(`${req.protocol}://${req.get('host')}`);
    if (!['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) return null;
    return url.origin;
  } catch { return null; }
}

app.get('/api/stripe/config', (req, res) => {
  const configured = cardAvailable();
  if (!configured) console.error('[Stripe] Card payments unavailable. Check matching keys and webhook configuration.');
  res.json({success:true, configured, mode:getStripeMode()});
});

async function recordPayment(booking, intent) {
  const cents = Math.round(booking.pricing.grossTotal * 100);
  if (booking.paymentMethod !== 'STRIPE_ONLINE' || intent.status !== 'succeeded' ||
      intent.id !== booking.stripePaymentIntentId || intent.currency !== 'eur' ||
      intent.metadata?.bookingReference !== booking.reference ||
      intent.livemode !== (getStripeMode() === 'live') ||
      intent.amount !== cents || intent.amount_received !== cents) return false;
  const paymentStatus = intent.livemode ? 'PAID' : 'PAID_TEST_MODE';
  if(isRefunded(booking.paymentStatus))return true;
  if (booking.paymentStatus === paymentStatus) {
    if(!booking.notification||['PENDING','DELIVERY_INCOMPLETE'].includes(booking.notification.status))await dispatchBookingNotifications(booking,'request');
    if (!booking.notificationEvents?.payment_confirmed || ['PENDING','DELIVERY_INCOMPLETE'].includes(booking.notificationEvents.payment_confirmed.status)) {
      await dispatchBookingNotifications(booking,'payment_confirmed');
    }
    return true;
  }
  if (booking.paymentStatus !== 'PENDING_ONLINE_PAYMENT') return false;
  if (!await records.update(booking, {paymentStatus})) {
    return (await records.find(booking.reference))?.paymentStatus === paymentStatus;
  }
  await dispatchBookingNotifications({...booking,paymentStatus},'request');
  await dispatchBookingNotifications({...booking, paymentStatus},'payment_confirmed');
  return true;
}

function checkoutTripSummary(booking) {
  return `${booking.pickupAddress} → ${booking.dropoffAddress}`;
}

function validCheckoutSession(booking, session) {
  return booking?.paymentMethod === 'STRIPE_ONLINE' &&
    session?.id === booking.stripeCheckoutSessionId &&
    session.adaptive_pricing?.enabled === false &&
    session.currency === 'eur' && session.mode === 'payment' &&
    session.livemode === (getStripeMode() === 'live') &&
    session.amount_total === Math.round(booking.pricing.grossTotal * 100) &&
    session.client_reference_id === booking.reference &&
    session.metadata?.bookingReference === booking.reference &&
    session.metadata?.customerName === booking.customer.fullName.slice(0,500) &&
    session.metadata?.customerPhone === booking.customer.phoneNumber.slice(0,500) &&
    session.metadata?.tripSummary === checkoutTripSummary(booking).slice(0,450);
}

async function recordCheckoutSessionPayment(booking, session, eventId = null) {
  if (!validCheckoutSession(booking, session) || session.payment_status !== 'paid' ||
      typeof session.payment_intent !== 'string') return false;
  const stripe = getStripeClient();
  if (!stripe) return false;
  const intent = await stripe.paymentIntents.retrieve(session.payment_intent);
  const cents = Math.round(booking.pricing.grossTotal * 100);
  if (intent.status !== 'succeeded' || intent.currency !== 'eur' || intent.livemode !== session.livemode ||
      intent.amount !== cents || intent.amount_received !== cents ||
      intent.metadata?.bookingReference !== booking.reference ||
      intent.metadata?.customerName !== booking.customer.fullName.slice(0,500) ||
      intent.metadata?.customerPhone !== booking.customer.phoneNumber.slice(0,500) ||
      intent.metadata?.tripSummary !== checkoutTripSummary(booking).slice(0,450)) return false;

  const paymentStatus = intent.livemode ? 'PAID' : 'PAID_TEST_MODE';
  if(isRefunded(booking.paymentStatus))return true;
  if (booking.paymentStatus === paymentStatus) {
    if(!booking.notification||['PENDING','DELIVERY_INCOMPLETE'].includes(booking.notification.status))await dispatchBookingNotifications(booking,'request');
    if (!booking.notificationEvents?.payment_confirmed || ['PENDING','DELIVERY_INCOMPLETE'].includes(booking.notificationEvents.payment_confirmed.status)) {
      await dispatchBookingNotifications(booking,'payment_confirmed');
    }
    return true;
  }
  if (booking.paymentStatus !== 'PENDING_ONLINE_PAYMENT') return false;
  const stripeWebhookEvents = eventId
    ? [...new Set([...(booking.stripeWebhookEvents || []), eventId])].slice(-100)
    : booking.stripeWebhookEvents;
  const changes = {paymentStatus, stripePaymentIntentId:intent.id};
  if (stripeWebhookEvents) changes.stripeWebhookEvents = stripeWebhookEvents;
  if (!await records.update(booking, changes)) {
    return (await records.find(booking.reference))?.paymentStatus === paymentStatus;
  }
  await dispatchBookingNotifications({...booking,...changes},'request');
  await dispatchBookingNotifications({...booking, ...changes},'payment_confirmed');
  return true;
}

function hasBookingToken(booking, token) {
  // Historic row IDs were timestamps. Only server-issued random UUIDs can authorize guest access.
  return typeof token === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(token)
    && booking?.id === token;
}

app.post('/api/stripe/switch-to-cash', async (req, res) => {
  try {
    const data = req.body;
    if (data?.paymentMethod !== 'PAY_TO_DRIVER_CASH') return res.sendStatus(422);
    const booking = await records.find(data?.bookingReference);
    if (!hasBookingToken(booking, req.get('X-Booking-Token'))) return res.sendStatus(404);
    const schedule = await validateRequest(data);
    const {newBooking: candidate} = await createBookingRecord(data, schedule, true);
    const ignored = new Set(['id','reference','createdAt','status','paymentStatus','paymentMethod','pricing']);
    if (Object.keys(candidate).some(key => !ignored.has(key) && !isDeepStrictEqual(candidate[key], booking[key])) ||
        data.expectedCents !== Math.round(candidate.pricing.grossTotal * 100)) return res.sendStatus(409);
    if (booking.paymentMethod === 'PAY_TO_DRIVER_CASH' && booking.paymentStatus === 'UNPAID') {
      if (!booking.notification || ['PENDING','DELIVERY_INCOMPLETE'].includes(booking.notification.status)) {
        await dispatchBookingNotifications(booking);
      }
      const latest=await records.find(booking.reference);
      const {notification, requestId, ...publicBooking} = latest;
      return res.json({success:true, booking:publicBooking, notification:publicNotificationState(latest)});
    }
    if (booking.paymentMethod !== 'STRIPE_ONLINE' || booking.paymentStatus !== 'PENDING_ONLINE_PAYMENT') return res.sendStatus(409);
    const stripe = getStripeClient();
    if (booking.stripeCheckoutSessionId) {
      if (!stripe) return res.sendStatus(409);
      const session = await stripe.checkout.sessions.retrieve(booking.stripeCheckoutSessionId);
      if (!validCheckoutSession(booking, session)) return res.sendStatus(409);
      if (session.payment_status === 'paid') {
        await recordCheckoutSessionPayment(booking, session);
        return res.sendStatus(409);
      }
      if (session.status === 'open') {
        const expired = await stripe.checkout.sessions.expire(session.id);
        if (expired.status !== 'expired') return res.sendStatus(409);
      } else if (session.status !== 'expired') {
        return res.sendStatus(409);
      }
    } else if (booking.stripePaymentIntentId) {
      if (!stripe) return res.sendStatus(409);
      const intent = await stripe.paymentIntents.retrieve(booking.stripePaymentIntentId);
      if (intent.id !== booking.stripePaymentIntentId || intent.currency !== 'eur' ||
          intent.amount !== Math.round(booking.pricing.grossTotal * 100) ||
          intent.metadata?.bookingReference !== booking.reference ||
          intent.livemode !== (getStripeMode() === 'live')) return res.sendStatus(409);
      if (intent.status !== 'canceled') {
        if (!['requires_payment_method','requires_confirmation','requires_action'].includes(intent.status)) return res.sendStatus(409);
        const canceled = await stripe.paymentIntents.cancel(intent.id, {cancellation_reason:'requested_by_customer'},
          {idempotencyKey:'petrans-cash-' + booking.id});
        if (canceled.status !== 'canceled') return res.sendStatus(409);
      }
    }
    const changes = {paymentMethod:'PAY_TO_DRIVER_CASH', paymentStatus:'UNPAID', pricing:candidate.pricing,
      stripeCheckoutSessionId:null};
    if (!await records.update(booking, changes)) return res.sendStatus(409);
    const converted = {...booking, ...changes};
    await dispatchBookingNotifications(converted);
    const latest=await records.find(booking.reference);
    const {notification, requestId, ...publicBooking} = latest;
    res.json({success:true, booking:publicBooking, notification:publicNotificationState(latest)});
  } catch (err) {
    res.status(err.statusCode === 422 ? 422 : 503).json({success:false,
      error:'Could not safely change payment method. Check payment status before retrying.'});
  }
});

app.all('/api/stripe/create-payment-intent', (req,res) => res.sendStatus(410));

app.get('/api/stripe/payment-intent-status', async (req, res) => {
  const booking = await records.find(req.query.ref);
  if (!hasBookingToken(booking,req.get('X-Booking-Token')) || !booking.stripePaymentIntentId ||
      (req.query.payment_intent && req.query.payment_intent !== booking.stripePaymentIntentId)) return res.sendStatus(404);
  const stripe = getStripeClient();
  if (!stripe) return res.sendStatus(503);
  const intent = await stripe.paymentIntents.retrieve(booking.stripePaymentIntentId);
  if (intent.status === 'succeeded' && !await recordPayment(booking, intent)) return res.sendStatus(409);
  const latest=await records.find(booking.reference);
  const { notification, requestId, ...publicBooking } = latest;
  res.json({success:true, intentStatus:intent.status, mode:getStripeMode(), booking:publicBooking,
    notification:publicNotificationState(latest)});
});

app.post('/api/stripe/create-checkout-session', async (req, res) => {
  try {
    if (!cardAvailable()) return res.sendStatus(503);
    const booking = await records.find(req.body?.bookingReference);
    if (!hasBookingToken(booking, req.get('X-Booking-Token'))) return res.sendStatus(404);
    if (booking.paymentStatus !== 'PENDING_ONLINE_PAYMENT' || booking.paymentMethod !== 'STRIPE_ONLINE' ||
        booking.stripePaymentIntentId) return res.sendStatus(409);
    const quote = calculateQuote({...booking, distanceKm:booking.pricing.distanceKm});
    const amount = Math.round(quote.grossTotal * 100);
    if (!Number.isSafeInteger(amount) || amount < 50 || quote.grossTotal !== booking.pricing.grossTotal ||
        req.body.expectedCents !== amount) return res.sendStatus(409);

    const stripe = getStripeClient();
    let current = booking;
    if (current.stripeCheckoutSessionId) {
      const existing = await stripe.checkout.sessions.retrieve(current.stripeCheckoutSessionId);
      if (!validCheckoutSession(current, existing)) return res.sendStatus(409);
      if (existing.status === 'open') {
        return res.json({success:true, sessionId:existing.id, url:existing.url, mode:getStripeMode(), amountEur:quote.grossTotal});
      }
      if (existing.payment_status === 'paid') {
        if (!await recordCheckoutSessionPayment(current, existing)) return res.sendStatus(409);
        const paid = await records.find(current.reference);
        const {notification, requestId, ...publicBooking} = paid;
        return res.json({success:true, paid:true, booking:publicBooking,
          notification:publicNotificationState(paid), mode:getStripeMode(), amountEur:quote.grossTotal});
      }
      if (existing.status !== 'expired') return res.sendStatus(409);
      current = await records.find(booking.reference);
    }

    const attempt = Number(current.stripeCheckoutAttempts || 0) + 1;
    const lang = current.customer.preferredLanguage === 'de' ? 'de' : 'en';
    const isTour = current.serviceType === 'TOUR';
    const trip = checkoutTripSummary(current).slice(0, 450);
    const successPath = lang === 'de' ? '/de/booking.html' : '/booking.html';
    const origin = checkoutReturnOrigin(req);
    if (!origin) return res.sendStatus(503);
    const originKey = createHash('sha256').update(origin).digest('hex').slice(0,16);
    const session = await stripe.checkout.sessions.create({
      mode:'payment', allowed_payment_method_types:['card'], currency:'eur',
      adaptive_pricing:{enabled:false},
      client_reference_id:current.reference,
      customer_email:current.customer.email,
      locale:lang === 'de' ? 'de' : 'en',
      line_items:[{quantity:1,price_data:{currency:'eur',unit_amount:amount,
        product_data:{name:isTour ? 'PETRANS private tour' : 'PETRANS private transfer',description:trip}}}],
      metadata:{bookingReference:current.reference,customerName:current.customer.fullName.slice(0,500),
        customerPhone:current.customer.phoneNumber.slice(0,500),tripSummary:trip},
      payment_intent_data:{metadata:{bookingReference:current.reference,customerName:current.customer.fullName.slice(0,500),
        customerPhone:current.customer.phoneNumber.slice(0,500),tripSummary:trip}},
      success_url:`${origin}${successPath}?stripe_return=1&ref=${encodeURIComponent(current.reference)}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url:`${origin}${successPath}?stripe_cancel=1&ref=${encodeURIComponent(current.reference)}`
    // All parameters stay identical across retries, including after an ambiguous
    // provider timeout. Stripe supplies its default expiry; a moving expires_at
    // or request-language change would invalidate the same idempotency key.
    }, {idempotencyKey:`petrans-checkout-v2-${current.id}-${attempt}-${originKey}`});
    if (session.mode !== 'payment' || session.adaptive_pricing?.enabled !== false ||
        session.currency !== 'eur' || session.amount_total !== amount ||
        session.client_reference_id !== current.reference || session.metadata?.bookingReference !== current.reference ||
        session.livemode !== (getStripeMode() === 'live') || !session.url || session.status !== 'open') return res.sendStatus(409);
    const updated = await records.update(current,{stripeCheckoutSessionId:session.id,stripeCheckoutAttempts:attempt});
    if (!updated) {
      const winner = await records.find(current.reference);
      if (!winner?.stripeCheckoutSessionId) return res.sendStatus(409);
      const winnerSession = await stripe.checkout.sessions.retrieve(winner.stripeCheckoutSessionId);
      if (!validCheckoutSession(winner,winnerSession) || winnerSession.status !== 'open') return res.sendStatus(409);
      return res.json({success:true,sessionId:winnerSession.id,url:winnerSession.url,mode:getStripeMode(),amountEur:quote.grossTotal});
    }
    res.json({success:true,sessionId:session.id,url:session.url,mode:getStripeMode(),amountEur:quote.grossTotal});
  } catch (err) {
    // Provider request IDs let the owner find the failure in Stripe without
    // exposing card/customer data, credentials or raw provider messages.
    console.error('[Stripe] Could not create hosted Checkout session.', {
      requestId: /^req_[a-zA-Z0-9]+$/.test(err?.requestId || '') ? err.requestId : undefined,
      code: /^[a-z_]{1,80}$/.test(err?.code || '') ? err.code : undefined,
      param: /^[a-z_\.\[\]0-9]{1,80}$/.test(err?.param || '') ? err.param : undefined
    });
    res.status(503).json({success:false,error:'Secure card checkout is temporarily unavailable. Choose Cash to Driver or try again shortly.'});
  }
});

app.get('/api/stripe/session-status', async (req, res) => {
  try {
    const booking = await records.find(req.query.ref);
    if (!hasBookingToken(booking,req.get('X-Booking-Token')) || !booking.stripeCheckoutSessionId ||
        req.query.session_id !== booking.stripeCheckoutSessionId) return res.sendStatus(404);
    const stripe = getStripeClient();
    if (!stripe) return res.sendStatus(503);
    const session = await stripe.checkout.sessions.retrieve(booking.stripeCheckoutSessionId);
    if (!validCheckoutSession(booking,session)) return res.sendStatus(409);
    if (session.payment_status === 'paid' && !await recordCheckoutSessionPayment(booking,session)) return res.sendStatus(409);
    const latest = await records.find(booking.reference);
    const {notification,requestId,...publicBooking} = latest;
    res.json({success:true,status:isRefunded(latest.paymentStatus)
      ? (latest.paymentStatus.startsWith('PARTIALLY_')?'partially_refunded':'refunded')
      : session.payment_status === 'paid' ? 'paid' : session.status,
      mode:getStripeMode(),booking:publicBooking,notification:publicNotificationState(latest)});
  } catch {
    res.status(503).json({success:false,error:'Payment status is temporarily unavailable.'});
  }
});

// 3a. Customer Profile Database Endpoints (Autofill for Returning Clients)
app.use('/api/customers', (req, res, next) => {
  if (customersUnavailable) return res.status(503).json({success:false,error:'Customer storage unavailable. Contact the site operator.'});
  next();
});
app.get('/api/customers/lookup', (req, res) => {
  const query = (req.query.query || req.query.email || req.query.phone || '').trim().toLowerCase();
  const cleanPhone = query.replace(/[\s\-\(\)\+]/g, '');
  const profile = customersStore[query] || customersStore[cleanPhone] || customersStore['+' + cleanPhone];
  if (profile) {
    res.json({ success: true, found: true, customer: profile });
  } else {
    res.json({ success: true, found: false });
  }
});

app.post('/api/customers', (req, res) => {
  try {
    const profile = upsertCustomerProfile(req.body);
    if (!profile) return res.status(400).json({ success: false, error: 'Email or phone required' });
    res.json({ success: true, customer: profile });
  } catch (err) {
    res.status(503).json({ success: false, error: 'Customer storage unavailable. Contact the site operator.' });
  }
});

app.get('/api/customers', (req, res) => {
  const uniqueList = Array.from(new Set(Object.values(customersStore)));
  res.json({ success: true, count: uniqueList.length, customers: uniqueList });
});

// 3b. List Outbound Notification Logs
app.get('/api/notifications', async (req, res) => {
  if (process.env.PETRANS_BOOKING_STORE === 'supabase') {
    const recent = await records.list();
    return res.json({success:true, outbox:recent.flatMap(booking=>[
      booking.notification,...Object.values(booking.notificationEvents||{})]).filter(Boolean)});
  }
  res.json({ success: true, outbox: loadOutbox() });
});

// 4. Flight Status Tracking Endpoint (Salzburg Airport SZG)
app.get('/api/flight-status', (req, res) => {
  res.status(503).json({success:false, error:'Live flight status unavailable. Please contact dispatch.'});
});

async function fetchPhotonWithTransientRetry(url) {
  const deadline = Date.now() + 8000;
  for (let attempt = 0; attempt < 2; attempt++) {
    const remainingMs = deadline - Date.now();
    if (remainingMs <= 0) throw new Error('Photon request timed out');
    const response = await fetch(url, {
      headers:{Accept:'application/json'}, signal:AbortSignal.timeout(remainingMs)
    });
    if (attempt === 0 && response.status >= 500) {
      await response.body?.cancel();
      await new Promise(resolve => setTimeout(resolve, Math.min(150, Math.max(0, deadline - Date.now()))));
      continue;
    }
    return response;
  }
  throw new Error('Photon request failed');
}

app.post('/api/locations/search', async (req, res) => {
  const query = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
  const lang = req.body?.language === 'de' ? 'de' : 'en';
  if (query.length < 3 || query.length > 200 || /[\u0000-\u001f\u007f]/.test(query)) {
    return res.status(400).json({success:false, error:'Enter an address between 3 and 200 characters.'});
  }

  const params = new URLSearchParams({
    limit:'5', lat:'47.8095', lon:'13.055', zoom:'12', lang, q:query
  });
  try {
    const response = await fetchPhotonWithTransientRetry('https://photon.komoot.io/api/?' + params.toString());
    if (!response.ok) return res.status(503).json({success:false, error:'Address search is temporarily unavailable.'});
    const data = await response.json();
    if (!Array.isArray(data.features)) return res.status(503).json({success:false, error:'Address search is temporarily unavailable.'});
    res.json({success:true, features:data.features});
  } catch {
    res.status(503).json({success:false, error:'Address search is temporarily unavailable.'});
  }
});

app.post('/api/locations/reverse', async (req, res) => {
  const lat = req.body?.lat;
  const lng = req.body?.lng;
  const lang = req.body?.language === 'de' ? 'de' : 'en';
  if (typeof lat !== 'number' || !Number.isFinite(lat) || Math.abs(lat) > 90
      || typeof lng !== 'number' || !Number.isFinite(lng) || Math.abs(lng) > 180) {
    return res.status(400).json({success:false, error:'A valid map location is required.'});
  }

  const params = new URLSearchParams({lat:String(lat), lon:String(lng), lang});
  try {
    const response = await fetchPhotonWithTransientRetry('https://photon.komoot.io/reverse?' + params.toString());
    if (!response.ok) return res.status(503).json({success:false, error:'Address lookup is temporarily unavailable.'});
    const data = await response.json();
    if (!Array.isArray(data.features)) return res.status(503).json({success:false, error:'Address lookup is temporarily unavailable.'});
    res.json({success:true, features:data.features});
  } catch {
    res.status(503).json({success:false, error:'Address lookup is temporarily unavailable.'});
  }
});

// 5. Multilingual AI Concierge Chat Assistant Endpoint (Groq-Powered + Deterministic Fallback)
const AI_VEHICLE_CARDS = [
  {
    type: 'vehicle',
    id: 'V_CLASS',
    title: 'Mercedes-Benz V-Class',
    subtitle: 'Luxury Van • Up to 6 guests • 6 large + 6 cabin bags',
    priceLabel: '€2.80 / km',
    image: '/images/mercedes-v-class-updated.png',
    actionLabel: 'Choose V-Class',
    actionValue: 'I choose Mercedes-Benz V-Class'
  },
  {
    type: 'vehicle',
    id: 'VITO',
    title: 'Mercedes-Benz Vito (or similar van)',
    subtitle: 'Premium Van • Up to 8 guests • Alpine All-Wheel Drive',
    priceLabel: '€2.60 / km',
    image: '/images/mercedes-vito-updated.png',
    actionLabel: 'Choose Vito',
    actionValue: 'I choose Mercedes-Benz Vito (or similar van)'
  },
  {
    type: 'vehicle',
    id: 'E_CLASS',
    title: 'Mercedes-Benz E-Class',
    subtitle: 'Premium Car • Up to 3 guests • 2 large + 2 cabin bags',
    priceLabel: '€2.50 / km',
    image: '/images/mercedes-e-class-updated.png',
    actionLabel: 'Choose E-Class',
    actionValue: 'I choose Mercedes-Benz E-Class'
  },
  {
    type: 'vehicle',
    id: 'RENAULT',
    title: 'Renault (or similar van)',
    subtitle: 'Standard Van • Up to 8 guests • 8 large + 8 cabin bags',
    priceLabel: '€2.50 / km',
    image: '/images/renault-traffic-updated.png',
    actionLabel: 'Choose Renault',
    actionValue: 'I choose Renault (or similar van)'
  },
  {
    type: 'vehicle',
    id: 'SPRINTER',
    title: 'Sprinter (or similar)',
    subtitle: 'Group Minibus • Up to 12 guests • 12 large + 12 cabin bags',
    priceLabel: '€3.50 / km',
    image: '/images/sprinter-car.png',
    actionLabel: 'Choose Sprinter',
    actionValue: 'I choose Sprinter (or similar)'
  }
];

const AI_VEHICLE_CAPACITY = { V_CLASS: 6, VITO: 8, E_CLASS: 3, RENAULT: 8, SPRINTER: 12 };

function getRequestedPassengerCount(messages = []) {
  const countWords = {
    one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,
    ein:1,eine:1,einen:1,eins:1,zwei:2,drei:3,vier:4,fünf:5,sechs:6,sieben:7,acht:8,neun:9,zehn:10,elf:11,zwölf:12,
    एक:1,दो:2,तीन:3,चार:4,पाँच:5,पांच:5,छह:6,छः:6,सात:7,आठ:8,नौ:9,दस:10,ग्यारह:11,बारह:12,
    ایک:1,دو:2,تین:3,چار:4,پانچ:5,چھ:6,چھے:6,سات:7,آٹھ:8,آٹھ:8,نو:9,دس:10,گیارہ:11,بارہ:12
  };
  const quantity = '(\\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|ein|eine|einen|eins|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf)';
  const patterns = [
    new RegExp('(?:party|group|family)\\s+of\\s+'+quantity,'i'),
    new RegExp('\\b'+quantity+'\\s*(?:passengers?|pax|guests?|people|persons?|travelers?|travellers?|passagiere?|fahrgäste?|gäste|personen?)\\b','i'),
    new RegExp('\\b(?:we are|there are|wir sind)\\s+'+quantity+'\\b','i'),
    new RegExp('(?:^|[^\\p{L}\\p{N}])([0-9٠-٩۰-۹०-९]{1,2}|'+Object.keys(countWords).sort((a,b)=>b.length-a.length).join('|')+')\\s*(?:लोगों?|लोग|यात्री|यात्रियों|व्यक्ति|व्यक्तियों|مسافروں|مسافر|افراد|لوگوں|لوگ)(?=$|[^\\p{L}\\p{N}])','iu')
  ];
  for (const message of messages.filter(Boolean).reverse()) {
    for (const pattern of patterns) {
      const match = message.match(pattern);
      if (match) {
        const value=match[1].toLocaleLowerCase();
        const asciiDigits=Array.from(value,char=>{
          const code=char.codePointAt(0);
          for(const start of [0x0660,0x06f0,0x0966]) if(code>=start&&code<=start+9) return String(code-start);
          return char;
        }).join('');
        return /^\d+$/.test(asciiDigits)?Number(asciiDigits):countWords[value]||null;
      }
    }
  }
  return null;
}

function needsExactBookingDate(text) {
  const value=String(text||'');
  const bookingIntent=/\b(?:book(?:ing)?|reserve|reservation|schedule|pickup|pick-up|pick up|ride|trip|transfer|travel|buchen|buchung|reservieren|reservierung|abholung|abholen|fahrt|reise)\b/i.test(value)||/(?:यात्रा|टैक्सी|बुक|بک|سفر|ٹیکسی)/u.test(value);
  if(!bookingIntent)return false;
  const weekdays={
    en:{monday:1,tuesday:2,wednesday:3,thursday:4,friday:5,saturday:6,sunday:0},
    de:{montag:1,dienstag:2,mittwoch:3,donnerstag:4,freitag:5,samstag:6,sonntag:0},
    hi:{'सोमवार':1,'मंगलवार':2,'बुधवार':3,'गुरुवार':4,'शुक्रवार':5,'शनिवार':6,'रविवार':0},
    ur:{'پیر':1,'منگل':2,'بدھ':3,'جمعرات':4,'جمعہ':5,'ہفتہ':6,'اتوار':0}
  };
  const knownWeekdays={...weekdays.en,...weekdays.de,...weekdays.hi,...weekdays.ur};
  const lower=value.toLocaleLowerCase();
  const weekdayName=Object.keys(knownWeekdays).find(day=>/^[a-z]+$/i.test(day)
    ? new RegExp(`\\b${day}\\b`,'i').test(value) : lower.includes(day));
  const hasRelativeDate=/\b(?:today|tomorrow|tonight|day after tomorrow|this week|next week|this weekend|next weekend|next month|morgen|übermorgen|heute|heute abend|diese woche|nächste woche|dieses wochenende|nächstes wochenende|nächsten monat)\b/i.test(value)||/(?:आज|कल|परसों|अगले सप्ताह|अगले हफ्ते|آج|کل|پرسوں|اگلے ہفتے)/u.test(value);
  const iso=value.match(/\b(20\d{2})-(\d{2})-(\d{2})\b/);
  const dmy=value.match(/\b(\d{1,2})\.(\d{1,2})\.(20\d{2})\b/);
  const fullDate=iso
    ? {year:Number(iso[1]),month:Number(iso[2]),day:Number(iso[3])}
    : dmy ? {year:Number(dmy[3]),month:Number(dmy[2]),day:Number(dmy[1])} : null;
  if(!weekdayName&&!hasRelativeDate)return false;
  if(!fullDate)return true;
  const date=new Date(Date.UTC(fullDate.year,fullDate.month-1,fullDate.day));
  if(date.getUTCFullYear()!==fullDate.year||date.getUTCMonth()!==fullDate.month-1||date.getUTCDate()!==fullDate.day)return true;
  return !!weekdayName&&date.getUTCDay()!==knownWeekdays[weekdayName];
}

function isPaymentConfirmationQuestion(text) {
  const value=String(text||'');
  const mentionsPayment=/(?:\bstripe\b|\bcard\b|\bcredit\b|\bdebit\b|\bpayment\b|\bpaid\b|\bpay\b|\bzahlung\b|\bkarte\b|\bbezahlt\b|भुगतान|कार्ड|ادائیگی|کارڈ)/iu.test(value);
  const mentionsBookingState=/(?:\bconfirm\w*\b|\bautomatically\b|\bauto[- ]?confirm\w*\b|\bbestätig\w*\b|\bbestätigung\b|\bautomatisch\b|(?:बुकिंग.{0,30})?(?:अपने आप|खुद से|स्वतः|पक्की|पुष्टि)|(?:خود بخود|خودکار|تصدیق|پکی))/iu.test(value);
  return mentionsPayment&&mentionsBookingState;
}

function paymentConfirmationReply(lang) {
  const replies={
    en:'A successful Stripe payment does not automatically confirm your ride. The booking stays Pending Owner Confirmation until PETRANS confirms it. Dispatch responds within 15–30 minutes by WhatsApp or email.',
    de:'Eine erfolgreiche Stripe-Zahlung bestätigt Ihre Fahrt nicht automatisch. Die Buchung bleibt „Pending Owner Confirmation“, bis PETRANS sie bestätigt. Der Dispatch meldet sich innerhalb von 15–30 Minuten per WhatsApp oder E-Mail.',
    hi:'Stripe से भुगतान सफल होने पर आपकी बुकिंग अपने आप पक्की नहीं होती। PETRANS की पुष्टि तक स्थिति “Pending Owner Confirmation” रहती है। डिस्पैच 15–30 मिनट में WhatsApp या ईमेल से जवाब देगा।',
    ur:'Stripe کی ادائیگی کامیاب ہونے سے بکنگ خود بخود پکی نہیں ہوتی۔ PETRANS کی تصدیق تک اس کی حالت “Pending Owner Confirmation” رہتی ہے۔ ڈسپیچ 15–30 منٹ میں WhatsApp یا ای میل کے ذریعے جواب دے گا۔'
  };
  return replies[lang]||replies.en;
}

function containsContactDetails(value) {
  const text = String(value || '');
  if (/\S+@\S+\.\S+/.test(text)) return true;
  const withoutDates = text.replace(/\b(?:\d{4}[./-]\d{1,2}[./-]\d{1,2}|\d{1,2}[./-]\d{1,2}[./-]\d{2,4})\b/g, ' ');
  return /\+?\d(?:[\s().-]*\d){7,}/.test(withoutDates);
}

function isExplicitTransferIntent(text = '') {
  return /\btransfer\b|\bairport\s+(?:to|from|pickup)\b|\b(?:from|von|vom)\b.{0,120}\b(?:to|nach)\b/i.test(text);
}

function extractAiTransferRoute(message = '') {
  const months = '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?|januar|februar|märz|maerz|mai|juni|juli|august|september|oktober|november|dezember)';
  const source = String(message).trim().replace(
    new RegExp(`\\s+(?:on|am)\\s+(?=(?:\\d{1,2}(?:st|nd|rd|th)?\\s+${months}\\b|${months}\\s+\\d{1,2}(?:st|nd|rd|th)?\\b|\\d{1,2}[./-]\\d{1,2}(?:[./-]\\d{2,4})?|\\d{4}[./-]\\d{1,2}[./-]\\d{1,2}|today\\b|tomorrow\\b|next\\s+[\\p{L}]+\\b|monday\\b|tuesday\\b|wednesday\\b|thursday\\b|friday\\b|saturday\\b|sunday\\b)).*$`, 'iu'),
    ''
  );
  const quantity = '(?:\\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|ein|eine|einen|eins|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf)';
  const destinationEnd = '(?=\\s+(?:(?:for|für|with|and|mit)\\s+'+quantity+'\\b|and back\\b|und zurück\\b)|[?.!,]|$)';
  const fromMatch = source.match(new RegExp('\\b(?:from|starting at|pickup (?:at|from)|von|vom|ab)\\s+(.{2,120}?)\\s+(?:to|nach|and drop(?:-?off)?(?: at)?)\\s+(.{2,120}?)' + destinationEnd, 'i'));
  const request = source.replace(/^(?:i|we)\s+(?:need|want|would like|are looking for)\s+(?:(?:to\s+)?(?:book|arrange|schedule)\s+)?(?:(?:a|an|the)\s+)?/i, '');
  const directMatch = request.match(new RegExp('^(.{2,120}?)\\s+(?:to|nach)\\s+(.{2,120}?)\\s+(?:transfer|ride|trip|journey|fahrt)\\b' + destinationEnd, 'i'));
  const match = fromMatch || directMatch;
  if (!match) return null;
  const pickup = match[1].trim().replace(/[?.!,]+$/,'');
  const dropoff = match[2].trim().replace(/[?.!,]+$/,'');
  return pickup && dropoff ? {pickup,dropoff} : null;
}

function getAiTransferOptions(messages) {
  let serviceType;
  let intermediateStopsCount;
  for (const message of messages) {
    if (serviceType === undefined) {
      if (/\b(?:one[ -]way|einfache fahrt|nur hinfahrt)\b/i.test(message)) {
        serviceType = 'ONE_WAY';
      } else if (/\b(?:round[ -]trip|return (?:trip|transfer|journey)|and back|hin[ -]*(?:und|&)[ -]*rückfahrt|und zurück|mit rückfahrt)\b/i.test(message)) {
        serviceType = 'RETURN';
      }
    }
    if (intermediateStopsCount === undefined) {
      const count = message.match(/\b(\d+)\s*(?:stops?|zwischenstopps?)\b/i);
      if (count) intermediateStopsCount = Number(count[1]);
      else if (/\b(?:no stops|ohne zwischenstopps?)\b/i.test(message)) intermediateStopsCount = 0;
    }
  }
  return {serviceType:serviceType ?? 'ONE_WAY', intermediateStopsCount:intermediateStopsCount ?? 0};
}

async function geocodeAiAddress(query, lang) {
  const normalizedInput = String(query).normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
  if (/\b(?:salzburg\s+(?:airport|flughafen)|(?:airport|flughafen)\s+salzburg|szg|w\.?\s*a\.?\s*mozart)\b/.test(normalizedInput)) {
    return {label:'Salzburg Airport W. A. Mozart (SZG)',coordinates:[13.0043,47.7933]};
  }
  const url = new URL('https://photon.komoot.io/api/');
  url.search = new URLSearchParams({q:query,limit:'5',lat:'47.8095',lon:'13.055',zoom:'12',lang}).toString();
  const response = await fetch(url,{headers:{Accept:'application/json'},signal:AbortSignal.timeout(7000)});
  if (!response.ok) throw Error('Location search unavailable');
  const data = await response.json();
  const features = Array.isArray(data.features) ? data.features : [];
  const normalize=value=>String(value||'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  const canonical=value=>normalize(value).split(/\s+/).map(token=>({flughafen:'airport',bahnhof:'station'}[token]||token)).join(' ');
  const tokenKey=value=>canonical(value).split(/\s+/).filter(Boolean).sort().join(' ');
  const normalizedQuery=canonical(query), queryTokenKey=tokenKey(query);
  const tokens = normalizedQuery.split(/\s+/).filter(t=>t.length>2 && !['the','station','terminal','bahnhof'].includes(t));
  const candidates = features.map(feature=>{
    const p=feature?.properties||{};
    const name=canonical(p.name);
    const label=canonical([p.name,p.street,p.city,p.district,p.state,p.country].filter(Boolean).join(' '));
    const matched=tokens.filter(t=>label.includes(t)).length;
    const coords=feature?.geometry?.coordinates;
    const nameRelevance=name===normalizedQuery||tokenKey(name)===queryTokenKey?4:name.startsWith(normalizedQuery)?3:tokens.length&&tokens.every(t=>name.includes(t))?2:name?1:0;
    const placeType=p.osm_value==='aerodrome'?5:p.osm_value==='station'?4:p.osm_value==='village'?3:p.osm_value==='town'?2:p.osm_value==='city'?1:0;
    return {feature,label,matched,score:tokens.length?matched/tokens.length:0,nameRelevance,placeType,coords};
  }).filter(x=>Array.isArray(x.coords)&&Number.isFinite(x.coords[0])&&Number.isFinite(x.coords[1])&&x.score>=0.6)
    .sort((a,b)=>b.score-a.score||b.nameRelevance-a.nameRelevance||b.placeType-a.placeType);
  if (!candidates.length) throw Error('Address could not be verified');
  if (candidates[1] && candidates[1].score===candidates[0].score && candidates[1].nameRelevance===candidates[0].nameRelevance &&
      candidates[1].placeType===candidates[0].placeType && candidates[1].label!==candidates[0].label) throw Error('Address is ambiguous');
  return {label:candidates[0].label,coordinates:candidates[0].coords};
}

async function calculateAiTransferQuotes(route, lang, passengers, options) {
  if (!route || !passengers || passengers<1 || passengers>AI_VEHICLE_CAPACITY.SPRINTER) return null;
  const [pickup,dropoff]=await Promise.all([
    geocodeAiAddress(route.pickup,lang),geocodeAiAddress(route.dropoff,lang)
  ]);
  const [aLon,aLat]=pickup.coordinates,[bLon,bLat]=dropoff.coordinates;
  if (Math.abs(aLat-bLat)<0.0005 && Math.abs(aLon-bLon)<0.0005) throw Error('Pickup and destination are the same');
  const osrm=`https://router.project-osrm.org/route/v1/driving/${aLon},${aLat};${bLon},${bLat}?overview=false&alternatives=false&steps=false`;
  const response=await fetch(osrm,{headers:{Accept:'application/json'},signal:AbortSignal.timeout(8000)});
  if(!response.ok)throw Error('Route calculation unavailable');
  const data=await response.json();
  const metres=data?.routes?.[0]?.distance;
  if(!Number.isFinite(metres)||metres<=0)throw Error('Route calculation unavailable');
  const distanceKm=Math.max(1,Math.round(metres/100)/10);
  const vehicles=['E_CLASS','V_CLASS','VITO','RENAULT','SPRINTER'].filter(id=>passengers<=AI_VEHICLE_CAPACITY[id]);
  if(!vehicles.length)return null;
  return {route,distanceKm,...options,points:{
    pickup:{label:route.pickup,lat:aLat,lng:aLon},
    dropoff:{label:route.dropoff,lat:bLat,lng:bLon}
  },vehicles:vehicles.map(vehicleCategory=>({
    vehicleCategory,
    name:PETRANS_PRICING.CAPACITIES[vehicleCategory].name,
    card:calculateQuote({...options,vehicleCategory,distanceKm,paymentMethod:'STRIPE_ONLINE'}).grossTotal,
    cash:calculateQuote({...options,vehicleCategory,distanceKm,paymentMethod:'PAY_TO_DRIVER_CASH'}).grossTotal
  }))};
}

function formatAiTransferVehicleGuidance(passengers,lang){
  return Object.entries(AI_VEHICLE_CAPACITY)
    .filter(([,capacity])=>passengers<=capacity)
    .map(([vehicleCategory,capacity])=>{
      const name=PETRANS_PRICING.CAPACITIES[vehicleCategory]?.name||vehicleCategory;
      const rate=PETRANS_PRICING.VEHICLE_RATES[vehicleCategory];
      const formattedRate=new Intl.NumberFormat(lang==='de'?'de-AT':'en-IE',{minimumFractionDigits:2,maximumFractionDigits:2}).format(rate);
      const capacityLabel=lang==='de'?`bis zu ${capacity} Fahrgäste`
        :lang==='hi'?`अधिकतम ${capacity} यात्री`
        :lang==='ur'?`زیادہ سے زیادہ ${capacity} مسافر`
        :`up to ${capacity} passengers`;
      return `${name} (${capacityLabel}, €${formattedRate}/km)`;
    }).join(lang==='de'?' oder ':lang==='ur'?'، ':', ');
}

function formatAiTransferQuote(result,lang,passengers){
  const fmt=value=>`€${Number(value).toFixed(2)}`;
  const route=`${result.route.pickup} → ${result.route.dropoff}`;
  const rows=result.vehicles.map(v=>{
    const name=lang==='de' ? ({
      V_CLASS:'Mercedes-Benz V-Class',
      VITO:'Mercedes-Benz Vito (oder ähnlicher Van)',
      E_CLASS:'Mercedes-Benz E-Class Limousine',
      RENAULT:'Renault (oder ähnlicher Van)',
      SPRINTER:'Sprinter (oder ähnlicher Minibus)'
    }[v.vehicleCategory]||v.name) : v.name;
    return lang==='de'
      ? `${name}: ${fmt(v.card)} Karte / ${fmt(v.cash)} Barzahlung`
      : `${name}: ${fmt(v.card)} card / ${fmt(v.cash)} cash`;
  }).join('; ');
  const isReturn = result.serviceType === 'RETURN';
  const stops = result.intermediateStopsCount;
  const distance = isReturn ? (lang === 'de' ? ' km je Strecke' : ' km each way') : ' km';
  const stopNote = stops ? (lang === 'de' ? ` mit ${stops} Zwischenstopps` : ` with ${stops} intermediate stops`) : '';
  return lang==='de'
    ? `${isReturn ? 'Berechnete Hin- und Rückfahrt' : 'Berechnete einfache Route'} ${route} (${result.distanceKm}${distance}) für ${passengers} Fahrgäste${stopNote}: ${rows}. Die Schätzung basiert auf der aktuell berechneten Route; bitte prüfen Sie die Orte und den endgültigen Preis im Buchungsformular.`
    : `Calculated ${isReturn ? 'round trip' : 'one-way route'} ${route} (${result.distanceKm}${distance}) for ${passengers} passengers${stopNote}: ${rows}. This estimate uses the route currently returned by routing; please verify the places and final price in the booking form.`;
}

function selectedTour(messages) {
  for (const text of messages.slice().reverse()) {
    if (/transfer|taxi/i.test(text)) return null;
    if (!/tour/i.test(text)) continue;
    const matches = AI_TOUR_CARDS.filter(card =>
      text.toLowerCase().includes(card.id.replaceAll('-', ' ')) ||
      (card.id === 'eagles-nest' && /eagle.s nest|kehlsteinhaus/i.test(text)));
    return matches.length === 1 ? matches[0].id : null;
  }
  return null;
}

function getSelectedAiVehicle(message) {
  const text = String(message || '').toLowerCase();
  if (!/(?:choose|select|take|book|wähle|nehme|auswähle|\bbuche[n]?\b)/i.test(text)) return null;
  if (text.includes('e-class') || text.includes('e class')) return 'E_CLASS';
  if (text.includes('v-class') || text.includes('v class')) return 'V_CLASS';
  if (text.includes('vito')) return 'VITO';
  if (text.includes('renault')) return 'RENAULT';
  if (text.includes('sprinter')) return 'SPRINTER';
  return null;
}

const AI_TOUR_CARDS = [
  {
    type: 'tour',
    id: 'hallstatt',
    title: 'Hallstatt & Salzkammergut (8h)',
    subtitle: 'Up to 8 guests • Private Mercedes Minivan',
    priceLabel: '€450.00',
    image: '/images/destinations/hallstatt-hero.webp',
    actionLabel: 'Select Hallstatt',
    actionValue: 'I want to book the Hallstatt 8-hour day tour'
  },
  {
    type: 'tour',
    id: 'eagles-nest',
    title: "Eagle's Nest & Alps (8h)",
    subtitle: 'Up to 8 guests • Berchtesgaden & Königssee',
    priceLabel: '€450.00',
    image: '/images/destinations/eagles-nest-hero.webp',
    actionLabel: "Select Eagle's Nest",
    actionValue: "I want to book the Eagle's Nest 8-hour day tour"
  },
  {
    type: 'tour',
    id: 'zell-am-see',
    title: 'Zell am See & Kaprun (8h)',
    subtitle: 'Up to 8 guests • Alpine Glacier & Lake',
    priceLabel: '€500.00',
    image: '/images/destinations/zell-am-see-hero.webp',
    actionLabel: 'Select Zell am See',
    actionValue: 'I want to book the Zell am See & Kaprun 8-hour day tour'
  },
  {
    type: 'tour',
    id: 'innsbruck',
    title: 'Innsbruck & Tyrol (8-9h)',
    subtitle: 'Up to 8 guests • Golden Roof & Alps',
    priceLabel: '€600.00',
    image: '/images/destinations/innsbruck-hero.webp',
    actionLabel: 'Select Innsbruck',
    actionValue: 'I want to book the Innsbruck 8-hour day tour'
  }
];

const AI_VEHICLE_CARDS_DE = [
  {
    type: 'vehicle',
    id: 'V_CLASS',
    title: 'Mercedes-Benz V-Class',
    subtitle: 'Luxus-Van • Max. 6 Passagiere • 6 Koffer',
    priceLabel: '€2.80 / km',
    image: '/images/mercedes-v-class-updated.png',
    actionLabel: 'V-Class wählen',
    actionValue: 'Ich wähle Mercedes-Benz V-Class VIP'
  },
  {
    type: 'vehicle',
    id: 'VITO',
    title: 'Mercedes-Benz Vito (oder ähnlicher Van)',
    subtitle: 'Premium-Van • Max. 8 Passagiere • 4MATIC Allrad',
    priceLabel: '€2.60 / km',
    image: '/images/mercedes-vito-updated.png',
    actionLabel: 'Vito 4MATIC wählen',
    actionValue: 'Ich wähle Mercedes-Benz Vito Tourer 4MATIC'
  },
  {
    type: 'vehicle',
    id: 'E_CLASS',
    title: 'Mercedes-Benz E-Class',
    subtitle: 'Premium-Limousine • Max. 3 Passagiere • 2 Koffer',
    priceLabel: '€2.50 / km',
    image: '/images/mercedes-e-class-updated.png',
    actionLabel: 'E-Class wählen',
    actionValue: 'Ich wähle Mercedes-Benz E-Class Limousine'
  },
  {
    type: 'vehicle',
    id: 'RENAULT',
    title: 'Renault (oder ähnlicher Van)',
    subtitle: 'Standard-Van • Max. 8 Passagiere • 8 Koffer',
    priceLabel: '€2.50 / km',
    image: '/images/renault-traffic-updated.png',
    actionLabel: 'Renault Van wählen',
    actionValue: 'Ich wähle Renault Standard Van'
  },
  {
    type: 'vehicle',
    id: 'SPRINTER',
    title: 'Sprinter (oder ähnlicher Kleinbus)',
    subtitle: 'Gruppen-Minibus • Max. 12 Passagiere • 12 Koffer',
    priceLabel: '€3.50 / km',
    image: '/images/sprinter-car.png',
    actionLabel: 'Sprinter wählen',
    actionValue: 'Ich wähle Sprinter Gruppen-Minibus'
  }
];

const AI_TOUR_CARDS_DE = [
  {
    type: 'tour',
    id: 'hallstatt',
    title: 'Hallstatt & Salzkammergut (8 Std.)',
    subtitle: 'Bis zu 8 Gäste • Privater Mercedes-Minivan',
    priceLabel: '€450.00',
    image: '/images/destinations/hallstatt-hero.webp',
    actionLabel: 'Hallstatt wählen',
    actionValue: 'Ich möchte die 8-Stunden-Tagestour nach Hallstatt buchen'
  },
  {
    type: 'tour',
    id: 'eagles-nest',
    title: 'Kehlsteinhaus & Alpen (8 Std.)',
    subtitle: 'Bis zu 8 Gäste • Berchtesgaden & Königssee',
    priceLabel: '€450.00',
    image: '/images/destinations/eagles-nest-hero.webp',
    actionLabel: 'Kehlsteinhaus wählen',
    actionValue: 'Ich möchte die 8-Stunden-Tagestour zum Kehlsteinhaus buchen'
  },
  {
    type: 'tour',
    id: 'zell-am-see',
    title: 'Zell am See & Kaprun (8 Std.)',
    subtitle: 'Bis zu 8 Gäste • Alpengletscher & See',
    priceLabel: '€500.00',
    image: '/images/destinations/zell-am-see-hero.webp',
    actionLabel: 'Zell am See wählen',
    actionValue: 'Ich möchte die 8-Stunden-Tagestour nach Zell am See & Kaprun buchen'
  },
  {
    type: 'tour',
    id: 'innsbruck',
    title: 'Innsbruck & Tirol (8–9 Std.)',
    subtitle: 'Bis zu 8 Gäste • Goldenes Dachl & Alpen',
    priceLabel: '€600.00',
    image: '/images/destinations/innsbruck-hero.webp',
    actionLabel: 'Innsbruck wählen',
    actionValue: 'Ich möchte die 8-Stunden-Tagestour nach Innsbruck buchen'
  }
];

function getLocalizedVehicleCards(lang) {
  if (lang === 'de') return AI_VEHICLE_CARDS_DE;
  if (lang !== 'hi' && lang !== 'ur') return AI_VEHICLE_CARDS;
  const labels = lang === 'hi' ? {
    V_CLASS: ['लक्ज़री वैन • अधिकतम 6 यात्री • 6 बड़े और 6 केबिन बैग', 'V-Class चुनें', 'मैं Mercedes-Benz V-Class चुनता हूँ'],
    VITO: ['प्रीमियम वैन • अधिकतम 8 यात्री • ऑल-व्हील ड्राइव', 'Vito चुनें', 'मैं Mercedes-Benz Vito चुनता हूँ'],
    E_CLASS: ['प्रीमियम कार • अधिकतम 3 यात्री • 2 बड़े और 2 केबिन बैग', 'E-Class चुनें', 'मैं Mercedes-Benz E-Class चुनता हूँ'],
    RENAULT: ['स्टैंडर्ड वैन • अधिकतम 8 यात्री • 8 बड़े और 8 केबिन बैग', 'Renault चुनें', 'मैं Renault चुनता हूँ'],
    SPRINTER: ['ग्रुप मिनीबस • अधिकतम 12 यात्री • 12 बड़े और 12 केबिन बैग', 'Sprinter चुनें', 'मैं Sprinter चुनता हूँ']
  } : {
    V_CLASS: ['لگژری وین • زیادہ سے زیادہ 6 مسافر • 6 بڑے اور 6 کیبن بیگ', 'V-Class منتخب کریں', 'میں Mercedes-Benz V-Class منتخب کرتا ہوں'],
    VITO: ['پریمیم وین • زیادہ سے زیادہ 8 مسافر • آل وہیل ڈرائیو', 'Vito منتخب کریں', 'میں Mercedes-Benz Vito منتخب کرتا ہوں'],
    E_CLASS: ['پریمیم کار • زیادہ سے زیادہ 3 مسافر • 2 بڑے اور 2 کیبن بیگ', 'E-Class منتخب کریں', 'میں Mercedes-Benz E-Class منتخب کرتا ہوں'],
    RENAULT: ['معیاری وین • زیادہ سے زیادہ 8 مسافر • 8 بڑے اور 8 کیبن بیگ', 'Renault منتخب کریں', 'میں Renault منتخب کرتا ہوں'],
    SPRINTER: ['گروپ منی بس • زیادہ سے زیادہ 12 مسافر • 12 بڑے اور 12 کیبن بیگ', 'Sprinter منتخب کریں', 'میں Sprinter منتخب کرتا ہوں']
  };
  return AI_VEHICLE_CARDS.map(card => {
    const [subtitle, actionLabel, actionDisplayValue] = labels[card.id];
    return { ...card, subtitle, actionLabel, actionDisplayValue };
  });
}

function getLocalizedTourCards(lang) {
  if (lang === 'de') return AI_TOUR_CARDS_DE;
  if (lang !== 'hi' && lang !== 'ur') return AI_TOUR_CARDS;
  const labels = lang === 'hi' ? {
    hallstatt: ['8 मेहमान तक • निजी Mercedes मिनीवैन', 'Hallstatt चुनें', 'मैं Hallstatt की 8 घंटे की डे टूर बुक करना चाहता हूँ'],
    'eagles-nest': ['8 मेहमान तक • Berchtesgaden और Königssee', 'Eagle’s Nest चुनें', 'मैं Eagle’s Nest की 8 घंटे की डे टूर बुक करना चाहता हूँ'],
    'zell-am-see': ['8 मेहमान तक • अल्पाइन ग्लेशियर और झील', 'Zell am See चुनें', 'मैं Zell am See और Kaprun की 8 घंटे की डे टूर बुक करना चाहता हूँ'],
    innsbruck: ['8 मेहमान तक • Golden Roof और Alps', 'Innsbruck चुनें', 'मैं Innsbruck की डे टूर बुक करना चाहता हूँ']
  } : {
    hallstatt: ['8 مہمانوں تک • نجی Mercedes منی وین', 'Hallstatt منتخب کریں', 'میں Hallstatt کا 8 گھنٹے کا ڈے ٹور بک کرنا چاہتا ہوں'],
    'eagles-nest': ['8 مہمانوں تک • Berchtesgaden اور Königssee', 'Eagle’s Nest منتخب کریں', 'میں Eagle’s Nest کا 8 گھنٹے کا ڈے ٹور بک کرنا چاہتا ہوں'],
    'zell-am-see': ['8 مہمانوں تک • الپائن گلیشیئر اور جھیل', 'Zell am See منتخب کریں', 'میں Zell am See اور Kaprun کا 8 گھنٹے کا ڈے ٹور بک کرنا چاہتا ہوں'],
    innsbruck: ['8 مہمانوں تک • Golden Roof اور Alps', 'Innsbruck منتخب کریں', 'میں Innsbruck کا ڈے ٹور بک کرنا چاہتا ہوں']
  };
  return AI_TOUR_CARDS.map(card => {
    const [subtitle, actionLabel, actionDisplayValue] = labels[card.id];
    return { ...card, subtitle, actionLabel, actionDisplayValue };
  });
}

function getLocalizedVehicleQuickReplies(lang) {
  if (lang === 'de') return [
    { label: 'E-Class wählen (1–3)', value: 'Ich wähle Mercedes-Benz E-Class Limousine' },
    { label: 'V-Class wählen (1–6)', value: 'Ich wähle Mercedes-Benz V-Class VIP' },
    { label: 'Vito 4MATIC wählen', value: 'Ich wähle Mercedes-Benz Vito Tourer 4MATIC' }
  ];
  if (lang === 'hi') return [
    { label: 'E-Class चुनें (1–3)', displayLabel: 'मैं Mercedes-Benz E-Class चुनता हूँ', value: 'I choose Mercedes-Benz E-Class Sedan' },
    { label: 'V-Class चुनें (1–6)', displayLabel: 'मैं Mercedes-Benz V-Class चुनता हूँ', value: 'I choose Mercedes-Benz V-Class VIP' },
    { label: 'Vito चुनें', displayLabel: 'मैं Mercedes-Benz Vito चुनता हूँ', value: 'I choose Mercedes-Benz Vito Tourer 4MATIC' }
  ];
  if (lang === 'ur') return [
    { label: 'E-Class منتخب کریں (1–3)', displayLabel: 'میں Mercedes-Benz E-Class منتخب کرتا ہوں', value: 'I choose Mercedes-Benz E-Class Sedan' },
    { label: 'V-Class منتخب کریں (1–6)', displayLabel: 'میں Mercedes-Benz V-Class منتخب کرتا ہوں', value: 'I choose Mercedes-Benz V-Class VIP' },
    { label: 'Vito منتخب کریں', displayLabel: 'میں Mercedes-Benz Vito منتخب کرتا ہوں', value: 'I choose Mercedes-Benz Vito Tourer 4MATIC' }
  ];
  return [
    { label: 'Select E-Class (1-3)', value: 'I choose Mercedes-Benz E-Class Sedan' },
    { label: 'Select V-Class (1-6)', value: 'I choose Mercedes-Benz V-Class VIP' },
    { label: 'Select Vito 4MATIC', value: 'I choose Mercedes-Benz Vito Tourer 4MATIC' }
  ];
}

function getLocalizedTourQuickReplies(lang) {
  if (lang === 'de') return [
    { label: 'Hallstatt (€450)', value: 'Ich möchte die 8-Stunden-Tagestour nach Hallstatt buchen' },
    { label: 'Kehlsteinhaus (€450)', value: 'Ich möchte die 8-Stunden-Tagestour zum Kehlsteinhaus buchen' },
    { label: 'Zell am See (€500)', value: 'Ich möchte die 8-Stunden-Tagestour nach Zell am See & Kaprun buchen' }
  ];
  if (lang === 'hi') return [
    { label: 'Hallstatt (€450)', displayLabel: 'मैं Hallstatt की 8 घंटे की डे टूर बुक करना चाहता हूँ', value: 'I want to book the Hallstatt 8-hour day tour' },
    { label: 'Eagle’s Nest (€450)', displayLabel: 'मैं Eagle’s Nest की 8 घंटे की डे टूर बुक करना चाहता हूँ', value: "I want to book the Eagle's Nest 8-hour day tour" },
    { label: 'Zell am See (€500)', displayLabel: 'मैं Zell am See और Kaprun की डे टूर बुक करना चाहता हूँ', value: 'I want to book the Zell am See & Kaprun 8-hour day tour' }
  ];
  if (lang === 'ur') return [
    { label: 'Hallstatt (€450)', displayLabel: 'میں Hallstatt کا 8 گھنٹے کا ڈے ٹور بک کرنا چاہتا ہوں', value: 'I want to book the Hallstatt 8-hour day tour' },
    { label: 'Eagle’s Nest (€450)', displayLabel: 'میں Eagle’s Nest کا 8 گھنٹے کا ڈے ٹور بک کرنا چاہتا ہوں', value: "I want to book the Eagle's Nest 8-hour day tour" },
    { label: 'Zell am See (€500)', displayLabel: 'میں Zell am See اور Kaprun کا ڈے ٹور بک کرنا چاہتا ہوں', value: 'I want to book the Zell am See & Kaprun 8-hour day tour' }
  ];
  return [
    { label: 'Hallstatt (€450)', value: 'I want to book the Hallstatt 8-hour day tour' },
    { label: "Eagle's Nest (€450)", value: "I want to book the Eagle's Nest 8-hour day tour" },
    { label: 'Zell am See (€500)', value: 'I want to book the Zell am See & Kaprun 8-hour day tour' }
  ];
}

const AI_TOOLS = [
  {
    type: 'function',
    function: {
      name: 'show_vehicle_options',
      description: 'Display interactive visual cards with photos and buttons for the 3 Mercedes-Benz fleet vehicles (E-Class, V-Class, Vito). Call this ONLY when the user has NOT chosen a vehicle yet or explicitly asks to see/change vehicles. NEVER call this after the user already chose a vehicle or while collecting bags/addresses/dates.',
      parameters: { type: 'object', properties: {}, additionalProperties: false }
    }
  },
  {
    type: 'function',
    function: {
      name: 'show_tour_options',
      description: 'Display interactive visual cards with photos, EUR prices, and selection buttons for popular 8-hour private Alpine day tours. Call this ONLY when the user wants a day tour and has NOT chosen a specific tour yet. NEVER call this if the user already named a specific tour like Hallstatt, Eagle\'s Nest, Zell am See, or Innsbruck.',
      parameters: { type: 'object', properties: {}, additionalProperties: false }
    }
  },
  {
    type: 'function',
    function: {
      name: 'show_destination_suggestions',
      description: 'Display clickable quick-reply buttons for popular transfer destinations/drop-off addresses (Salzburg Old Town, Hallstatt, Zell am See, Munich Airport MUC, Innsbruck, Vienna). Call this whenever the user asks for drop-off/pickup suggestions or needs ideas for transfer destinations.',
      parameters: { type: 'object', properties: {}, additionalProperties: false }
    }
  },
  {
    type: 'function',
    function: {
      name: 'calculate_trip_quote',
      description: 'Calculate a tour price with the selected duration. Transfers require the booking form.',
      parameters: {
        type: 'object',
        properties: {
          serviceType: { type: 'string', enum: ['ONE_WAY', 'RETURN', 'TOUR', 'HOURLY'] },
          vehicleCategory: { type: 'string', enum: ['E_CLASS', 'V_CLASS', 'VITO', 'RENAULT', 'SPRINTER'] },
          pickupAddress: { type: 'string' },
          dropoffAddress: { type: 'string' },
          tourKey: { type: 'string' },
          distanceKm: { type: 'number' },
          tourHours: { type: 'number' },
          intermediateStopsCount: { type: 'number' },
          paymentMethod: { type: 'string', enum: ['STRIPE_ONLINE', 'PAY_TO_DRIVER_CASH'] }
        },
        required: ['serviceType', 'vehicleCategory']
      }
    }
  },
];

async function executeAiTool(name, args, uiState, context = {}) {
  if (name === 'show_vehicle_options') {
    if (context.vehicleAlreadyChosen && !context.explicitVehicleRequest) {
      return { ok: true, skipped: 'Vehicle already chosen by user; do not re-display vehicle cards.' };
    }
    uiState.cards = getLocalizedVehicleCards(context.lang);
    uiState.quickReplies = getLocalizedVehicleQuickReplies(context.lang);
    return { ok: true, shown: ['V_CLASS', 'VITO', 'E_CLASS', 'RENAULT', 'SPRINTER'] };
  }
  if (name === 'show_destination_suggestions') {
    const isDe = context.lang === 'de';
    uiState.quickReplies = isDe
      ? [
          { label: 'Salzburg Altstadt (€45)', value: 'Zielort ist Salzburg Altstadt / Zentrum' },
          { label: 'Hallstatt Lahn', value: 'Zielort ist Hallstatt Lahn Terminal' },
          { label: 'Zell am See / Kaprun', value: 'Zielort ist Zell am See / Kaprun' },
          { label: 'Flughafen München (MUC)', value: 'Zielort ist Flughafen München (MUC)' },
          { label: 'Innsbruck', value: 'Zielort ist Innsbruck Zentrum' },
          { label: 'Wien / Flughafen VIE', value: 'Zielort ist Wien Zentrum' }
        ]
      : [
          { label: 'Salzburg Old Town (€45)', value: 'Drop-off is Salzburg City Center / Old Town' },
          { label: 'Hallstatt Lahn', value: 'Drop-off is Hallstatt Lahn Terminal' },
          { label: 'Zell am See / Kaprun', value: 'Drop-off is Zell am See / Kaprun' },
          { label: 'Munich Airport (MUC)', value: 'Drop-off is Munich Airport (MUC)' },
          { label: 'Innsbruck', value: 'Drop-off is Innsbruck City Center' },
          { label: 'Vienna / VIE', value: 'Drop-off is Vienna City Center' }
        ];
    return { ok: true, destinations: uiState.quickReplies.map(q => q.label) };
  }
  if (name === 'show_tour_options') {
    const tourCards = getLocalizedTourCards(context.lang);
    uiState.cards = tourCards;
    uiState.quickReplies = getLocalizedTourQuickReplies(context.lang);
    return { ok: true, shown: tourCards.map(t => ({ id: t.id, title: t.title, price: t.priceLabel })) };
  }
  if (name === 'calculate_trip_quote') {
    if (args.serviceType !== 'TOUR' || !Object.hasOwn(PETRANS_PRICING.TOUR_RATES, args.tourKey) ||
        (args.tourKey === 'salzburg-city' && !(Number.isInteger(args.tourHours) && args.tourHours >= 3 && args.tourHours <= 24))) {
      return {ok:false, error:'Use the booking form for a verified route or tour duration. Do not estimate a fare.'};
    }
    const quote = calculateQuote({
      serviceType: args.serviceType,

      intermediateStopsCount: args.intermediateStopsCount || 0,
      vehicleCategory: args.vehicleCategory,
      tourKey: args.tourKey,
      tourHours: args.tourHours || 8,
      paymentMethod: args.paymentMethod || 'PAY_TO_DRIVER_CASH'
    });
    return { ok: true, quote };
  }
  return { ok: false, error: 'Unknown tool' };
}

const PETRANS_SYSTEM_PROMPT = `You are the 24/7 interactive AI Concierge for PETRANS Taxi & Tour Salzburg — "Safe, Comfortable, Reliable" (owner & lead driver: Omar Farooq, location: Salzburg, Austria, website: petranstaxisalzburg.com, email: info@petranstaxisalzburg.com, phone/WhatsApp: +43 660 1640064).
Respond concisely, warmly, and clearly in the user's language (English, German, Hindi, or Urdu).

Formatting Rules (CRITICAL - compact chat bubble):
- NEVER use Markdown tables (no | pipes or |---| separators).
- NEVER use **asterisks** or Markdown headings (#). Write clean plain text with short lines and simple "- " bullet points.
- NEVER use ANY Unicode emojis (no 1️⃣, no checkmarks, no cars, no flags).
- Keep replies concise (under 90 words).

Booking guidance:
- Guide the customer step by step, moving FORWARD on every turn (NEVER repeat a step or re-ask for details the user already gave in earlier messages!):
  1. If they have not picked Transfer vs. Tour yet, ask which they want. If they say "day tour" without naming a place, IMMEDIATELY call show_tour_options.
  2. A route such as Salzburg Airport to Hallstatt is a transfer unless the user explicitly asks for a tour/day trip. Never show a tour card or flat tour price for a transfer. Never invent or quote a fare yourself. For a named tour, show_vehicle_options ONLY if they haven't picked a vehicle yet.
  3. Once they pick a vehicle, NEVER call show_vehicle_options again unless they explicitly ask to see or change cars. Ask ONLY for the missing trip details (pickup, dropoff for transfers, date/time, passengers).
  4. If the user asks for destination or drop-off suggestions, IMMEDIATELY call show_destination_suggestions so they get clickable destination buttons.
- Never ask for customer contact or payment details in free-form chat, create a reservation, invent a booking reference, claim owner acceptance, or say a payment succeeded. A successful Stripe payment does not confirm a driver or reservation by itself: every booking remains Pending Owner Confirmation until the owner accepts it. Dispatch responds within 15–30 minutes by WhatsApp/email. Never promise an email, SMS, receipt or confirmation unless the server has recorded that exact event. When a calculated route and vehicle are available, direct the guest to the structured "Start booking here" card. That secure form gathers details, calls the server-only fare calculator, shows the exact price and requires the customer to explicitly confirm before a booking is created. Payment is completed separately through Stripe Checkout; never claim it succeeded before server confirmation. Otherwise use the regular booking form.
- Capacity is a hard constraint: never offer or confirm a vehicle that cannot seat the full passenger count. E-Class fits at most 3, V-Class 6, Vito/Renault 8, and Sprinter 12. Filter vehicle options before showing them, including across chat turns. If a selected vehicle is too small, explain the limit and show only vehicles with enough seats.

Key Facts:
- Fleet:
  1) Mercedes-Benz V-Class (Luxury Van): max 6 pax, 6 large + 6 cabin bags, EUR 2.80/km.
  2) Mercedes-Benz Vito (or similar van) (Premium Van): max 8 pax, 8 large + 8 cabin bags, EUR 2.60/km.
  3) Mercedes-Benz E-Class (Premium Car): max 3 pax, 2 large + 2 cabin bags, EUR 2.50/km.
  4) Renault (or similar van) (Standard Van): max 8 pax, 8 large + 8 cabin bags, EUR 2.50/km.
  5) Sprinter (or similar) (Group Minibus): max 12 pax, 12 large + 12 cabin bags, EUR 3.50/km.
- Transfer Pricing: EUR 45.00 minimum floor, selected vehicle per-km rate applies to the full distance, 5% off the full round-trip fare, EUR 20 per selected stop counted once across the booking before discounts; cash 5% applies after the return discount; payable totals round half up to cents at each stage, all tolls/vignettes/20% VAT included.
- 8-Hour Tours (up to 8 guests): Hallstatt (EUR 450), Sound of Music (EUR 450), Eagle's Nest (EUR 450), Werfen Ice Caves (EUR 450), Bad Gastein (EUR 500), Zell am See / Kaprun (EUR 500), Grossglockner (EUR 550), Swarovski Crystal Worlds (EUR 550), Innsbruck & Swarovski (EUR 600), Innsbruck (EUR 600), Salzburg City Tour (EUR 70/hr, min 3h = EUR 210).
- Payment Options: Only two options: (1) Online Credit/Debit Card via Stripe Checkout (Visa, Mastercard, Debit Card) OR (2) Cash paid directly to the driver with an automatic 5% Cash Discount (recommended for best value)! Payment is selected only on the booking form.
- Airport Pickup: SZG Arrival Hall with digital name board, 60 min free waiting after touchdown. Free child/infant seats & ski gear. Free cancellation 24h prior.

Strict Rules:
1. NEVER promise custom/arbitrary discounts or coupons (only the official 5% full Round Trip discount and official 5% Cash-to-Driver discount exist). Custom requests must go to Omar Farooq on WhatsApp (+43 660 1640064).`;

async function getFallbackChatReply(rawMessage, text, lang, history) {
  const pax = getRequestedPassengerCount([...history.filter(m => m?.role === 'user').map(m => String(m.content || '')), text]);
  if (lang === 'de') {
    if (text.includes('ich wähle mercedes-benz') || text.includes('ich wähle renault') || text.includes('i choose mercedes-benz') || text.includes('i choose renault')) {
      const chosen = text.includes('e-class')
        ? 'Mercedes-Benz E-Class Limousine'
        : text.includes('vito')
        ? 'Mercedes-Benz Vito (oder ähnlicher Van)'
        : text.includes('renault')
        ? 'Renault (oder ähnlicher Van)'
        : 'Mercedes-Benz V-Class VIP';
      return {
        reply: `Bitte prüfen Sie Ihre Auswahl (${chosen}) im Buchungsformular. Es wurde noch keine Anfrage gesendet.`
      };
    }
    if (isExplicitTransferIntent(text)) {
      const reply = pax
        ? `Für eine einfache Transferfahrt mit ${pax} Fahrgästen passen ${pax <= 3 ? 'E-Class (max. 3; €2,50/km), V-Class (max. 6; €2,80/km), Vito (max. 8; €2,60/km) oder Renault (max. 8; €2,50/km)' : pax <= 6 ? 'V-Class (max. 6; €2,80/km), Vito (max. 8; €2,60/km) oder Renault (max. 8; €2,50/km)' : pax <= 8 ? 'Vito (max. 8; €2,60/km) oder Renault (max. 8; €2,50/km)' : 'kontaktieren Sie bitte den Dispatch für mehrere Fahrzeuge'}. Der genaue EUR-Festpreis hängt von der berechneten Strecke ab. Bitte öffnen Sie das Buchungsformular für die aktuelle Routenberechnung; bei Barzahlung gilt 5 % Rabatt.`
        : 'Für einen Transfer benötige ich Abholort, Ziel und Passagierzahl. Das Buchungsformular berechnet den genauen EUR-Festpreis anhand der Route und des gewählten Fahrzeugs.';
      return { reply };
    }
    if (text.includes('ich möchte die') || ((text.includes('hallstatt') || text.includes('kehlsteinhaus') || text.includes('zell am see') || text.includes('innsbruck')) && text.includes('buchen'))) {
      return {
        reply: pax ? 'Welches Fahrzeug wünschen Sie für Ihre Tour?' : 'Welches Fahrzeug wünschen Sie für Ihre Tour und wie viele Passagiere reisen mit?',
        cards: AI_VEHICLE_CARDS_DE,
        quickReplies: [
          { label: 'E-Class wählen (1–3)', value: 'Ich wähle Mercedes-Benz E-Class Limousine' },
          { label: 'V-Class wählen (1–6)', value: 'Ich wähle Mercedes-Benz V-Class VIP' },
          { label: 'Vito 4MATIC wählen', value: 'Ich wähle Mercedes-Benz Vito Tourer 4MATIC' }
        ]
      };
    }
    if (text.includes('hallstatt')) {
      return {
        reply: 'Unsere private 8-Stunden-Tagestour nach Hallstatt & ins Salzkammergut kostet pauschal €450.00 für bis zu 8 Gäste (inkl. Maut, Vignette, MwSt., WLAN, Wasser & Kindersitzen). Wie viele Personen reisen mit und welches Datum wünschen Sie?',
        cards: [AI_TOUR_CARDS_DE[0]],
        quickReplies: [
          { label: '1–3 Gäste (E-Class)', value: 'Ich wähle Mercedes-Benz E-Class Limousine' },
          { label: '4–8 Gäste (Vito)', value: 'Ich wähle Mercedes-Benz Vito Tourer 4MATIC' }
        ]
      };
    }
    if (text.includes('treff') || text.includes('abhol') || (text.includes('flughafen') && !text.includes('buchen'))) {
      return {
        reply: 'Am Flughafen Salzburg (SZG) erwartet Sie Ihr Fahrer direkt in der Ankunftshalle mit einem digitalen Namensschild. 60 Minuten kostenlose Wartezeit ab tatsächlicher Landung sind inklusive! Möchten Sie eine Abholung buchen?',
        quickReplies: [
          { label: 'Flughafenabholung buchen', value: 'Ich möchte eine Abholung am Flughafen Salzburg buchen' },
          { label: 'Mercedes-Flotte ansehen', value: 'Zeigen Sie mir Ihre Mercedes-Fahrzeuge' }
        ]
      };
    }
    if (text.includes('tour') || text.includes('ausflug') || text.includes('enthalten')) {
      return {
        reply: 'Hier sind unsere beliebtesten privaten 8-Stunden-Alpentouren ab Salzburg (Pauschalpreise für bis zu 8 Gäste inkl. Fahrer, Maut & MwSt.). Welches Ziel interessiert Sie?',
        cards: AI_TOUR_CARDS_DE,
        quickReplies: [
          { label: 'Hallstatt (€450)', value: 'Ich möchte die 8-Stunden-Tagestour nach Hallstatt buchen' },
          { label: 'Kehlsteinhaus (€450)', value: 'Ich möchte die 8-Stunden-Tagestour zum Kehlsteinhaus buchen' },
          { label: 'Zell am See (€500)', value: 'Ich möchte die 8-Stunden-Tagestour nach Zell am See & Kaprun buchen' }
        ]
      };
    }
    if (text.includes('flotte') || text.includes('fahrzeug') || text.includes('auto') || text.includes('mercedes') || text.includes('v-class') || text.includes('vito') || text.includes('e-class') || text.includes('renault')) {
      return {
        reply: 'Hier ist unsere obsidianschwarze Mercedes-Benz Flotte. Welches Fahrzeug passt am besten zu Ihrer Gruppe?',
        cards: AI_VEHICLE_CARDS_DE,
        quickReplies: [
          { label: 'E-Class wählen', value: 'Ich wähle Mercedes-Benz E-Class Limousine' },
          { label: 'V-Class wählen', value: 'Ich wähle Mercedes-Benz V-Class VIP' },
          { label: 'Vito 4MATIC wählen', value: 'Ich wähle Mercedes-Benz Vito Tourer 4MATIC' }
        ]
      };
    }
    if (text.includes('kindersitz') || text.includes('babyschale') || text.includes('ski')) {
      return { reply: 'Babyschalen, Kindersitze, Sitzerhöhungen sowie der gesamte Ski- und Snowboardtransport sind bei PETRANS zu 100 % kostenlos!' };
    }
    if (text.includes('preis') || text.includes('kosten') || text.includes('barzahl') || text.includes('rabatt')) {
      return { reply: 'Unsere Fahrten werden zu transparenten Fixpreisen berechnet (Mindestpreis €45.00 inkl. 20 % MwSt. und Maut). Bei Barzahlung beim Fahrer erhalten Sie sofort 5 % Rabatt. Tagestouren ab €450 pauschal bis 8 Gäste.' };
    }
    if (text.includes('storno') || text.includes('stornier')) {
      return { reply: 'Sie können bis 24 Stunden vor der Abholung zu 100 % kostenlos stornieren oder umbuchen. Schreiben Sie uns einfach per WhatsApp: https://wa.me/436601640064' };
    }
    return {
      reply: 'Grüß Gott! Ich bin Ihr PETRANS KI-Concierge. Möchten Sie einen Privattransfer oder eine 8-Stunden-Alpentour buchen?',
      quickReplies: [
        { label: 'Flughafentransfer', value: 'Ich möchte eine Abholung am Flughafen Salzburg buchen' },
        { label: '8-Std. Tagestour', value: 'Ich möchte eine 8-Stunden-Tagestour buchen' },
        { label: 'Mercedes-Flotte', value: 'Zeigen Sie mir Ihre Mercedes-Fahrzeuge' }
      ]
    };
  }
  if (lang === 'ur' || lang === 'hi') {
    const mentionsNativeAirport = lang === 'hi'
      ? /हवाई अड्ड(?:ा|े)|एयरपोर्ट|विमान|उड़ान/u.test(text)
      : /ہوائی اڈ(?:ہ|ے)|ائیرپورٹ|ایئرپورٹ|پرواز/u.test(text);
    if (mentionsNativeAirport || text.includes('airport') || text.includes('flight') || text.includes('milega') || text.includes('milna')) {
      return { reply: lang === 'hi'
        ? 'Salzburg Airport (SZG) पर आपका ड्राइवर आगमन हॉल में आपके नाम के बोर्ड के साथ मिलेगा। वास्तविक लैंडिंग के बाद 60 मिनट तक प्रतीक्षा निःशुल्क है।'
        : 'Salzburg Airport (SZG) پر آپ کا ڈرائیور آمد ہال میں آپ کے نام کے بورڈ کے ساتھ ملے گا۔ اصل لینڈنگ کے بعد 60 منٹ تک انتظار مفت ہے۔' };
    }
    const mentionsNativeFare = lang === 'hi'
      ? /किराया|कीमत|मूल्य|दर/u.test(text)
      : /کرایہ|قیمت|ریٹ|فیس/u.test(text);
    if (mentionsNativeFare || text.includes('kiraya') || text.includes('price') || text.includes('rate')) {
      const vehicleGuidance=pax?formatAiTransferVehicleGuidance(pax,lang):'';
      return { reply: lang === 'hi'
        ? `सटीक यात्रा किराया सत्यापित मार्ग, चुने गए वाहन और विकल्पों पर निर्भर करता है।${pax?` ${pax} यात्रियों के लिए उपयुक्त वाहन: ${vehicleGuidance}.`:''} कृपया पिकअप स्थान, गंतव्य और यात्रियों की संख्या बताएँ, या बुकिंग फॉर्म में मार्ग जाँचें। सत्यापित मार्ग के बिना मैं कुल कीमत का अनुमान नहीं दूँगा।`
        : `درست سفر کا کرایہ تصدیق شدہ راستے، منتخب گاڑی اور اختیارات پر منحصر ہے۔${pax?` ${pax} مسافروں کے لیے موزوں گاڑیاں: ${vehicleGuidance}۔`:''} براہِ کرم پک اپ مقام، منزل اور مسافروں کی تعداد بتائیں، یا بکنگ فارم میں راستہ چیک کریں۔ تصدیق شدہ راستے کے بغیر میں کل قیمت کا اندازہ نہیں دوں گا۔` };
    }
    return { reply: lang === 'hi'
      ? 'नमस्ते! मैं PETRANS Salzburg का आभासी सहायक हूँ। मैं ट्रांसफ़र, निजी टूर और बुकिंग प्रक्रिया के बारे में मदद कर सकता हूँ। बताइए, आपको किस जानकारी की ज़रूरत है?'
      : 'السلام علیکم! میں PETRANS Salzburg کا ورچوئل معاون ہوں۔ میں ٹرانسفر، نجی ٹور اور بکنگ کے طریقہ کار میں مدد کر سکتا ہوں۔ بتائیں، آپ کو کس معلومات کی ضرورت ہے؟' };
  }

  // Vehicle explicitly chosen -> move forward to trip details & contact
  if (text.includes('i choose mercedes-benz') || text.includes('i choose renault')) {
    const chosen = text.includes('e-class')
      ? 'Mercedes-Benz E-Class Sedan'
      : text.includes('vito')
      ? 'Mercedes-Benz Vito (or similar van)'
      : text.includes('renault')
      ? 'Renault (or similar van)'
      : 'Mercedes-Benz V-Class VIP';
    return {
      reply: `Review your selection (${chosen}) on the booking form. No request has been sent.`
    };
  }

  if (isExplicitTransferIntent(text)) {
    const reply = pax
      ? `For a one-way transfer with ${pax} passengers, suitable vehicles are ${pax <= 3 ? 'E-Class (max 3; €2.50/km), V-Class (max 6; €2.80/km), Vito (max 8; €2.60/km), or Renault (max 8; €2.50/km)' : pax <= 6 ? 'V-Class (max 6; €2.80/km), Vito (max 8; €2.60/km), or Renault (max 8; €2.50/km)' : pax <= 8 ? 'Vito (max 8; €2.60/km) or Renault (max 8; €2.50/km)' : 'please contact dispatch for multiple vehicles'}. The exact EUR fare depends on the routed distance. Open the booking form for a current route quote; cash payment is 5% off.`
      : 'For a transfer quote, I need the pickup, destination and passenger count. The booking form calculates the exact EUR fare from the routed distance and selected vehicle.';
    return { reply };
  }

  // Specific tour selected -> move forward to vehicle choice
  if (text.includes('i want to book the') || (text.includes('hallstatt') && text.includes('book'))) {
    return {
      reply: pax ? 'Which vehicle would you like for your tour?' : 'Which vehicle would you like for your tour, and how many passengers are traveling?',
      cards: AI_VEHICLE_CARDS,
      quickReplies: [
        { label: 'Choose E-Class (1-3)', value: 'I choose Mercedes-Benz E-Class Sedan' },
        { label: 'Choose V-Class (1-6)', value: 'I choose Mercedes-Benz V-Class VIP' },
        { label: 'Choose Vito 4MATIC', value: 'I choose Mercedes-Benz Vito Tourer 4MATIC' }
      ]
    };
  }

  if (text.includes('meeting') || text.includes('where') || (text.includes('airport') && !text.includes('pickup') && !text.includes('book') && !text.includes('passengers'))) {
    return {
      reply: 'At Salzburg Airport (SZG), your personal driver greets you inside the Arrival Hall with a digital Name Board and 60 minutes free waiting after touchdown! Would you like to book an airport pickup now?',
      quickReplies: [
        { label: 'Book Airport Pickup', value: 'I want to book a pickup from Salzburg Airport' },
        { label: 'View Mercedes Fleet', value: 'Show me your Mercedes vehicles with photos' }
      ]
    };
  }
  if (text.includes('hallstatt')) {
    return {
      reply: 'Our 8-hour private Hallstatt & Salzkammergut Lakes tour is €450.00 flat for up to 8 guests in a suitable van (tolls, VAT, Wi-Fi, water & child seats included). How many passengers are traveling and what date would you like?',
      cards: [AI_TOUR_CARDS[0]],
      quickReplies: [
        { label: '1-3 Guests (E-Class)', value: 'I choose Mercedes-Benz E-Class Sedan' },
        { label: '4-8 Guests (Vito)', value: 'I choose Mercedes-Benz Vito Tourer 4MATIC' }
      ]
    };
  }
  if (text.includes('tour') || text.includes('included')) {
    return {
      reply: 'Here are our most popular 8-hour private Alpine day tours (up to 8 guests, driver & all tolls/VAT included). Which destination would you like?',
      cards: AI_TOUR_CARDS,
      quickReplies: [
        { label: 'Hallstatt (€450)', value: 'I want to book the Hallstatt 8-hour day tour' },
        { label: "Eagle's Nest (€450)", value: "I want to book the Eagle's Nest 8-hour day tour" },
        { label: 'Zell am See (€500)', value: 'I want to book the Zell am See & Kaprun 8-hour day tour' }
      ]
    };
  }
  if (text.includes('v-class') || text.includes('e-class') || text.includes('vito') || text.includes('renault') || text.includes('fleet') || text.includes('vehicle') || text.includes('car') || text.includes('guest') || text.includes('passenger') || text.includes('fit') || text.includes('luggage')) {
    return {
      reply: 'Here is our Obsidian Black Mercedes-Benz fleet. Which vehicle suits your group?',
      cards: AI_VEHICLE_CARDS,
      quickReplies: [
        { label: 'Choose E-Class', value: 'I choose Mercedes-Benz E-Class Sedan' },
        { label: 'Choose V-Class', value: 'I choose Mercedes-Benz V-Class VIP' },
        { label: 'Choose Vito', value: 'I choose Mercedes-Benz Vito Tourer 4MATIC' }
      ]
    };
  }
  if (text.includes('ski') || text.includes('child') || text.includes('baby') || text.includes('seat')) {
    return { reply: 'Infant seats, child booster seats, and all ski/snowboard equipment are transported 100% FREE of charge in our Mercedes V-Class and Vito fleet.' };
  }
  if (text.includes('cancel') || text.includes('refund')) {
    return { reply: 'We offer free cancellation up to 24 hours before your scheduled pickup. For custom adjustments, Omar Farooq is reachable on WhatsApp: https://wa.me/436601640064' };
  }
  return {
    reply: 'Welcome to PETRANS Salzburg! I can help you choose a Mercedes, explore fares and open the booking form. What would you like to book today?',
    quickReplies: [
      { label: 'Private Transfer', value: 'I want to book a private transfer' },
      { label: '8-Hour Day Tour', value: 'I want to book an 8-hour day tour' },
      { label: 'View Mercedes Fleet', value: 'Show me your Mercedes vehicles with photos' }
    ]
  };
}

app.post('/api/chat', async (req, res) => {
  const clientIp = req.ip || 'unknown';
  if (!await checkChatRateLimit(clientIp)) {
    return res.status(429).json({
      success: false,
      reply: 'Too many requests. Please wait a moment or contact Omar Farooq directly on WhatsApp (+43 660 1640064).',
      hotline: '+43 660 1640064',
      whatsapp: 'https://wa.me/436601640064'
    });
  }

  const { message, lang = 'en', history = [] } = req.body || {};
  if (typeof message !== 'string' || !message.trim() || message.length > 1000 || !Array.isArray(history) ||
      !['de','en','ur','hi'].includes(lang)) return res.sendStatus(400);
  const cleanMessage = message.trim();
  const text = cleanMessage.toLowerCase();
  const priorUserMessages = history
    .filter(m => m && m.role === 'user' && typeof m.content === 'string')
    .slice(-10)
    .map(m => m.content.slice(0, 1000));
  const conversationText = [...priorUserMessages, cleanMessage].join(' ');
  const conversationIntentText = conversationText.toLowerCase();
  const partySize = getRequestedPassengerCount([...priorUserMessages, cleanMessage]);
  const maxPassengers = Math.max(...Object.values(AI_VEHICLE_CAPACITY));
  const capacityQuestion = /vehicle|vehicles|fleet|car|passenger|guest|group|fit|capacity|fahrzeug|fahrgäste|fahrgast|passagier|personen|gruppe|passt|यात्री|यात्रियों|गाड़ी|مسافر|مسافروں|گاڑی/i.test(conversationIntentText);
  const routeDetails = [cleanMessage, ...priorUserMessages.slice().reverse()].map(extractAiTransferRoute).find(Boolean);
  if (partySize > maxPassengers) {
    return res.json({
      success: true,
      reply: lang === 'de'
        ? `Die Onlinebuchung ist für bis zu ${maxPassengers} Fahrgäste möglich. Bitte rufen Sie PETRANS an, um die Fahrt für Ihre Gruppe anzufragen.`
        : `Online booking supports up to ${maxPassengers} passengers. Please call PETRANS to enquire about your group's trip.`,
      bookingAction: 'contact'
    });
  }
  if(isPaymentConfirmationQuestion(conversationText)){
    return res.json({success:true,reply:paymentConfirmationReply(lang),provider:'policy',cards:[],quickReplies:[],
      bookingConfirmation:null,bookingTransfer:null,bookingVehicle:null,bookingPassengers:partySize,bookingTour:null});
  }
  if(needsExactBookingDate(conversationText)){
    const reply=lang==='de'
      ? 'Welches genaue Kalenderdatum meinen Sie? Bitte geben Sie das Datum im Format JJJJ-MM-TT an. Es wurde keine Buchung erstellt.'
      : lang==='hi'
        ? 'कृपया सही कैलेंडर तारीख YYYY-MM-DD प्रारूप में बताएं। अभी कोई बुकिंग नहीं की गई है।'
        : lang==='ur'
          ? 'براہِ کرم درست تاریخ YYYY-MM-DD کی شکل میں بتائیں۔ ابھی کوئی بکنگ نہیں کی گئی۔'
          : 'Which exact calendar date do you mean? Please enter it as YYYY-MM-DD. No booking has been created.';
    return res.json({success:true,reply,provider:'fallback',cards:[],quickReplies:[],bookingConfirmation:null,
      bookingTransfer:null,bookingVehicle:null,bookingPassengers:partySize,bookingTour:null});
  }

  let reply = '';
  let bookingTransfer;
  let provider = 'fallback';
  const uiState = { cards: [], quickReplies: [], bookingConfirmation: null };
  const unauthorizedPromisesDetected = false;

  // Strict Mandate: AI assistant must never promise unauthorized discounts (official 5% cash discount is allowed)
  if (containsContactDetails(cleanMessage)) {
    reply = lang === 'de'
      ? 'Bitte geben Sie Kontaktdaten nur im Buchungsformular ein. Es wurde noch keine Anfrage gesendet.'
      : 'Please enter contact details only on the booking form. No request has been sent.';
  } else if ((text.includes('discount') && !text.includes('cash')) || text.includes('cheaper') || text.includes('deal') || text.includes('bargain') || (text.includes('rabatt') && !text.includes('bar')) || text.includes('billiger')) {
    reply = lang === 'de'
      ? 'Alle PETRANS-Preise sind vorab kalkulierte Fixpreise gemäß unserer transparenten Preisliste ohne versteckte Gebühren. Individuelle Sondervereinbarungen besprechen Sie bitte direkt mit Inhaber Omar Farooq per WhatsApp (+43 660 1640064).'
      : 'All PETRANS fares are fixed and pre-calculated according to our transparent rate schedule with zero hidden charges. Any custom rate adjustments must be discussed directly with owner Omar Farooq on WhatsApp (+43 660 1640064).';
  } else if (partySize >= 9 && partySize <= maxPassengers && capacityQuestion && !routeDetails) {
    reply = lang === 'de'
      ? 'Für Transfers bietet der Sprinter Platz für bis zu 12 Fahrgäste (€3,50/km). Den genauen Preis kann ich erst nach Prüfung der Route nennen. Private Touren sind online auf 8 Fahrgäste begrenzt; größere Tourgruppen müssen direkt angefragt werden.'
      : lang === 'hi'
      ? 'ट्रांसफ़र के लिए Sprinter में अधिकतम 12 यात्री बैठ सकते हैं (€3.50 प्रति किमी); सही किराया सत्यापित मार्ग पर निर्भर है। निजी टूर की ऑनलाइन सीमा 8 यात्री है।'
      : lang === 'ur'
      ? 'ٹرانسفر کے لیے Sprinter میں زیادہ سے زیادہ 12 مسافر بیٹھ سکتے ہیں (€3.50 فی کلومیٹر)؛ درست کرایہ تصدیق شدہ راستے پر منحصر ہے۔ نجی ٹور کی آن لائن حد 8 مسافر ہے۔'
      : 'For transfers, a Sprinter fits up to 12 passengers (€3.50/km); the exact fare depends on a verified route. Private tours are limited to 8 passengers online, so larger tour groups must enquire directly.';
    uiState.cards = getLocalizedVehicleCards(lang).filter(card => card.id === 'SPRINTER');
  } else if (['en', 'de'].includes(lang) && isExplicitTransferIntent(conversationIntentText)) {
    const latestFirst = [cleanMessage, ...priorUserMessages.slice().reverse()];
    const route = latestFirst.map(extractAiTransferRoute).find(Boolean);
    const options = getAiTransferOptions(latestFirst);
    if (options.intermediateStopsCount > 5) {
      reply = lang === 'de'
        ? 'Online sind bis zu fünf Zwischenstopps möglich. Bitte reduzieren Sie die Anzahl oder fragen Sie PETRANS direkt.'
        : 'Online booking supports up to five intermediate stops. Please reduce the number or contact PETRANS.';
    } else if (route && partySize) {
      try {
        const quote = await calculateAiTransferQuotes(route, lang, partySize, options);
        if (quote) {
          const requestedVehicle = getSelectedAiVehicle(cleanMessage);
          const vehicle = quote.vehicles.find(option => option.vehicleCategory === requestedVehicle) || quote.vehicles[0];
          bookingTransfer = {...quote.points, ...options, passengers:partySize, vehicle:vehicle.vehicleCategory};
        }
        reply = quote
          ? formatAiTransferQuote(quote, lang, partySize)
          : (lang === 'de'
            ? 'Für diese Gruppengröße konnte ich kein passendes Fahrzeug berechnen. Bitte wählen Sie im Buchungsformular ein Fahrzeug mit ausreichender Kapazität.'
            : 'I could not calculate a suitable vehicle for this group size. Please choose a vehicle with enough capacity in the booking form.');
      } catch {
        const compatibleVehicles=formatAiTransferVehicleGuidance(partySize,lang);
        reply = lang === 'de'
          ? `Ich konnte die Route gerade nicht verlässlich berechnen. Für ${partySize} Fahrgäste passen: ${compatibleVehicles}. Bitte verwenden Sie das Buchungsformular, damit die Route und der Gesamtpreis geprüft werden. Es wurde keine Anfrage gesendet.`
          : `I could not verify the route just now. Vehicles that fit ${partySize} passengers: ${compatibleVehicles}. Please use the booking form to verify the route and total fare. No request has been sent.`;
      }
    } else {
      const fallback = await getFallbackChatReply(cleanMessage, text, lang, history);
      reply = fallback.reply;
      if (fallback.cards) uiState.cards = fallback.cards;
      if (fallback.quickReplies) uiState.quickReplies = fallback.quickReplies;
    }
  } else if (process.env.GROQ_API_KEY && cleanMessage) {
    try {
      const safeHistory = Array.isArray(history)
        ? history
            .slice(-10)
            .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
            .map(m => ({ role: m.role, content: m.content.slice(0, 1000) }))
        : [];

      const userHistoryText = safeHistory.filter(m => m.role === 'user').map(m => m.content.toLowerCase()).join(' ');
      const vehicleAlreadyChosen = text.includes('i choose mercedes-benz') || text.includes('ich wähle mercedes-benz') || userHistoryText.includes('i choose mercedes-benz') || userHistoryText.includes('ich wähle mercedes-benz');
      const partySize = getRequestedPassengerCount([...safeHistory.filter(m => m.role === 'user').map(m => m.content), cleanMessage]);
      const explicitVehicleRequest = (text.includes('show') || text.includes('zeig')) && (text.includes('vehicle') || text.includes('fleet') || text.includes('car') || text.includes('fahrzeug') || text.includes('flotte'));

      const modelName = process.env.GROQ_MODEL || 'openai/gpt-oss-20b';
      const languageDirective = lang === 'hi'
        ? 'Required response language: Hindi in Devanagari script. Do not switch to English or German; keep official vehicle and place names unchanged only when helpful.'
        : lang === 'ur'
        ? 'Required response language: Urdu in Urdu script. Do not switch to English or German; keep official vehicle and place names unchanged only when helpful.'
        : `Required response language: ${lang === 'de' ? 'German' : 'English'}.`;
      const messages = [
        { role: 'system', content: `${PETRANS_SYSTEM_PROMPT}\n${aiBookingEnabled() ? '' : 'Guided booking is disabled. Only direct guests to the regular booking form.'}\nPreferred UI language code: ${lang}\n${languageDirective}` },
        ...safeHistory,
        { role: 'user', content: cleanMessage }
      ];

      for (let round = 0; round < 3; round++) {
        const groqPayload = {
          model: modelName,
          messages,
          tools: AI_TOOLS,
          tool_choice: 'auto',
          max_tokens: 900,
          temperature: 0.4
        };
        if (modelName.includes('gpt-oss')) {
          groqPayload.reasoning_effort = 'low';
        }

        let groqRes;
        for (let attempt = 0; attempt < 2; attempt++) {
          try {
            groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
                'Content-Type': 'application/json'
              },
              body: JSON.stringify(groqPayload),
              signal: AbortSignal.timeout(12000)
            });
            break;
          } catch (fetchErr) {
            if (attempt === 1) throw fetchErr;
          }
        }

        if (!groqRes.ok) {
          console.warn('[PETRANS Groq] Non-OK response:', groqRes.status);
          break;
        }

        const groqData = await groqRes.json();
        const choiceMsg = groqData?.choices?.[0]?.message;
        if (!choiceMsg) break;

        if (Array.isArray(choiceMsg.tool_calls) && choiceMsg.tool_calls.length > 0) {
          messages.push(choiceMsg);
          for (const tc of choiceMsg.tool_calls) {
            let parsedArgs = {};
            try {
              parsedArgs = JSON.parse(tc.function?.arguments || '{}');
            } catch (e) {}
            const toolResult = await executeAiTool(tc.function?.name, parsedArgs, uiState, {
              vehicleAlreadyChosen,
              explicitVehicleRequest,
              partySize,
              lang
            });
            messages.push({
              role: 'tool',
              tool_call_id: tc.id,
              content: JSON.stringify(toolResult)
            });
          }
          continue;
        }

        const groqReply = choiceMsg.content?.trim();
        if (groqReply) {
          reply = groqReply;
          provider = 'groq';
        }
        break;
      }
    } catch (err) {
      console.warn('[PETRANS Groq] Request failed, using fallback.');
    }
  }

  if (!reply) {
    const fb = await getFallbackChatReply(cleanMessage, text, lang, history);
    reply = fb.reply;
    if (fb.cards && !uiState.cards.length) uiState.cards = fb.cards;
    if (fb.quickReplies && !uiState.quickReplies.length) uiState.quickReplies = fb.quickReplies;
    if (fb.bookingConfirmation && !uiState.bookingConfirmation) uiState.bookingConfirmation = fb.bookingConfirmation;
  }

  const userMessages = [...priorUserMessages, cleanMessage];
  const selectedVehicle = getSelectedAiVehicle(cleanMessage);
  if (partySize && selectedVehicle && partySize > (AI_VEHICLE_CAPACITY[selectedVehicle] || 0)) {
    bookingTransfer = undefined;
    const isDe = lang === 'de';
    const vehicleName = selectedVehicle === 'E_CLASS' ? 'E-Class' : selectedVehicle === 'V_CLASS' ? 'V-Class' : selectedVehicle;
    const capacity = AI_VEHICLE_CAPACITY[selectedVehicle];
    reply = isDe
      ? `Die ${vehicleName} bietet Platz für höchstens ${capacity} Gäste und passt daher nicht für Ihre Gruppe mit ${partySize} Personen. Ich zeige Ihnen passende Fahrzeuge.`
      : `The ${vehicleName} fits up to ${capacity} passengers, so it cannot take your group of ${partySize}. Here are vehicles that fit.`;
    uiState.cards = getLocalizedVehicleCards(lang).filter(card => (AI_VEHICLE_CAPACITY[card.id] || 0) >= partySize);
    uiState.quickReplies = [];
    uiState.bookingConfirmation = null;
  }

  if (partySize) {
    uiState.cards = uiState.cards.filter(card => card.type !== 'vehicle' || (AI_VEHICLE_CAPACITY[card.id] || 0) >= partySize);
    uiState.quickReplies = uiState.quickReplies.filter(choice => {
      const vehicleId = getSelectedAiVehicle(choice.value);
      return !vehicleId || partySize <= (AI_VEHICLE_CAPACITY[vehicleId] || 0);
    });
  }

  // Provide helpful contextual quick-reply buttons if none set yet and booking not finished
  if (!uiState.quickReplies.length && !uiState.bookingConfirmation && !text.includes('discount') && !text.includes('rabatt')) {
    if (reply.toLowerCase().includes('transfer') && reply.toLowerCase().includes('tour')) {
      uiState.quickReplies = lang === 'de'
        ? [
            { label: 'Privattransfer', value: 'Ich möchte einen privaten Transfer buchen' },
            { label: '8-Std. Tagestour', value: 'Ich möchte eine 8-Stunden-Tagestour buchen' },
            { label: 'Mercedes-Flotte ansehen', value: 'Zeigen Sie mir Ihre Mercedes-Fahrzeuge' }
          ]
        : [
            { label: 'Private Transfer', value: 'I want to book a private transfer' },
            { label: '8-Hour Day Tour', value: 'I want to book an 8-hour day tour' },
            { label: 'View Mercedes Fleet', value: 'Show me your Mercedes vehicles with photos' }
          ];
    }
  }

  res.json({
    success: true,
    reply,
    provider,
    cards: uiState.cards,
    quickReplies: uiState.quickReplies,
    guidedBookingEnabled: aiBookingEnabled(),
    bookingConfirmation: null,
    bookingTransfer,
    bookingVehicle: partySize > AI_VEHICLE_CAPACITY[selectedVehicle] ? null : selectedVehicle,
    bookingPassengers: partySize,
    bookingTour: selectedTour(userMessages),
    unauthorizedPromisesDetected,
    hotline: '+43 660 1640064',
    whatsapp: 'https://wa.me/436601640064'
  });
});

// 6. Healthcheck Endpoint
app.use((err, req, res, next) => {
  console.error('[PETRANS] Request failed', req.method, req.path, err.type || err.name, err.requestId || '');
  const status = [400,413,415].includes(err.status) ? err.status : 503;
  res.status(status).json({ success:false, error:status === 413
    ? 'Request too large. Please shorten your input.'
    : 'Request unavailable. Please retry or contact PETRANS.' });
});

app.get('/api/health', async (req, res) => {
  let storageReady = false;
  try {
    storageReady = await records.ping() === true;
  } catch {}
  const ready = storageReady;
  res.status(ready ? 200 : 503).json({
    status: ready ? 'ONLINE' : 'DEGRADED',
    bookingStorage: ready ? 'READY' : 'UNAVAILABLE',
    service: 'PETRANS Taxi & Tour Salzburg Website',
    timestamp: new Date().toISOString(),
    version: require('./package.json').version
  });
});

function openBookingLink(req, res) {
  const prefix = req.params[0] ? '/de' : '';
  res.set('Cache-Control', 'no-store');
  if (req.params[1]?.toLowerCase() === 'confirmation') {
    return res.sendFile(path.join(__dirname, 'public', prefix, 'booking', 'confirmation.html'));
  }
  const params = new URLSearchParams();
  const query = req.query;
  for (const key of ['service','vehicle','car','pickup','origin','dropoff','dest','destination','route',
    'tour','hours','pax','passengers','luggage','bags','stops']) {
    const value = query[key];
    if (typeof value === 'string' && value.length <= 300 && value.trim()) params.set(key, value.trim());
  }
  const suffix = params.size ? '?' + params.toString() : '';
  res.redirect(302, prefix + '/booking.html' + suffix);
}

// 8. Client Review & Visiting Card Showcase Routes
app.get('/card-preview', (req, res) => res.sendFile(path.join(__dirname, 'public', 'card-preview.html')));
app.get('/visiting-card', (req, res) => res.sendFile(path.join(__dirname, 'public', 'card-preview.html')));
app.get('/logo', (req, res) => res.sendFile(path.join(__dirname, 'public', 'logo.html')));

// Start Server if executed directly
if (require.main === module) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[PETRANS Production Server] Running at http://localhost:${PORT}`);
    console.log(`[PETRANS Production Server] Serving static web app from ${path.join(__dirname, 'public')}`);
  });
}

module.exports = app;

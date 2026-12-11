const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const { PETRANS_PRICING, calculatePetransQuote } = require('./pricing-config.js');
const { dispatchBookingNotifications, loadOutbox } = require('./notifications.js');

const app = express();
const PORT = process.env.PORT || 3000;

function getStripeClient() {
  const key = (process.env.STRIPE_SECRET_KEY || '').trim();
  if (!key || key.includes('your_') || key.includes('placeholder')) return null;
  try {
    return require('stripe')(key);
  } catch (err) {
    console.warn('[Stripe] Failed to initialize client:', err.message);
    return null;
  }
}

function getStripeMode() {
  const key = (process.env.STRIPE_SECRET_KEY || '').trim();
  if (!key || key.includes('your_') || key.includes('placeholder')) return 'simulated_test';
  return key.startsWith('sk_live_') ? 'live' : 'test';
}

app.use(cors());

// Stripe webhook requires raw body BEFORE express.json()
app.post('/api/stripe/webhook', express.raw({ type: 'application/json' }), (req, res) => {
  const stripe = getStripeClient();
  let event;
  try {
    if (stripe && process.env.STRIPE_WEBHOOK_SECRET) {
      const sig = req.headers['stripe-signature'];
      event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
    } else {
      event = JSON.parse(req.body.toString('utf8'));
    }
  } catch (err) {
    console.warn('[Stripe Webhook] Signature/payload verification failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  if (event && event.type === 'checkout.session.completed') {
    const session = event.data?.object;
    const ref = session?.metadata?.bookingReference || session?.client_reference_id;
    const booking = bookingsStore.find(b => b.reference === ref);
    if (booking) {
      booking.paymentStatus = getStripeMode() === 'live' ? 'PAID' : 'PAID_TEST_MODE';
      booking.stripeSessionId = session.id || booking.stripeSessionId;
      booking.stripePaymentIntentId = session.payment_intent || null;
      persistBookings();
    }
  } else if (event && event.type === 'payment_intent.succeeded') {
    const intent = event.data?.object;
    const ref = intent?.metadata?.bookingReference;
    const booking = bookingsStore.find(b => b.reference === ref || b.stripePaymentIntentId === intent?.id);
    if (booking) {
      booking.paymentStatus = getStripeMode() === 'live' ? 'PAID' : 'PAID_TEST_MODE';
      booking.stripePaymentIntentId = intent.id || booking.stripePaymentIntentId;
      persistBookings();
    }
  }

  res.json({ received: true });
});

app.use(express.json());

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

app.use(express.static(path.join(__dirname, 'public')));

// Persistent bookings store
const BOOKINGS_FILE = path.join(__dirname, 'data', 'bookings.json');
let bookingsStore = [];

try {
  if (fs.existsSync(BOOKINGS_FILE)) {
    bookingsStore = JSON.parse(fs.readFileSync(BOOKINGS_FILE, 'utf8'));
  }
} catch (e) {
  console.warn('[Server] Could not load bookings file, starting with empty store:', e.message);
}

function persistBookings() {
  try {
    const dir = path.dirname(BOOKINGS_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(BOOKINGS_FILE, JSON.stringify(bookingsStore.slice(0, 100), null, 2), 'utf8');
  } catch (e) {
    console.error('[Server] Failed to persist bookings:', e.message);
  }
}

// Persistent customers store (Autofill & Returning Client CRM)
const CUSTOMERS_FILE = path.join(__dirname, 'data', 'customers.json');
let customersStore = {};

try {
  if (fs.existsSync(CUSTOMERS_FILE)) {
    customersStore = JSON.parse(fs.readFileSync(CUSTOMERS_FILE, 'utf8'));
  }
} catch (e) {
  console.warn('[Server] Could not load customers file, starting with empty store:', e.message);
}

function persistCustomers() {
  try {
    const dir = path.dirname(CUSTOMERS_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(CUSTOMERS_FILE, JSON.stringify(customersStore, null, 2), 'utf8');
  } catch (e) {
    console.error('[Server] Failed to persist customers:', e.message);
  }
}

function upsertCustomerProfile(customerData) {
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
    const quote = calculateQuote(req.body);
    res.json({ success: true, quote });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// Shared Booking Creation Helper (Used by POST /api/bookings and AI Concierge)
async function createBookingRecord(data, statusOverride = 'PENDING_OWNER_CONFIRMATION') {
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

  const randomHex = Math.random().toString(36).substring(2, 6).toUpperCase();
  const bookingReference = `PET-2026-${randomHex}`;

  const quote = calculateQuote({
    serviceType: data.serviceType,
    distanceKm: data.distanceKm,
    intermediateStopsCount: data.intermediateStopsCount,
    vehicleCategory,
    tourKey: data.tourKey,
    tourHours: data.tourHours,
    paymentMethod: data.paymentMethod
  });

  const newBooking = {
    id: `bk_${Date.now()}`,
    reference: bookingReference,
    status: statusOverride,
    createdAt: new Date().toISOString(),
    customer: {
      fullName: data.customer?.fullName || 'Valued Guest',
      email: data.customer?.email || '',
      phoneNumber: data.customer?.phoneNumber || '',
      preferredLanguage: data.customer?.preferredLanguage || 'en'
    },
    serviceType: data.serviceType || 'ONE_WAY',
    pickupAddress: data.pickupAddress || 'Salzburg Airport (SZG)',
    dropoffAddress: data.dropoffAddress || 'Hallstatt Lahn',
    pickupDateTime: data.pickupDateTime || new Date().toISOString(),
    returnDateTime: data.returnDateTime || null,
    flightNumber: data.flightNumber || null,
    passengerCount: passengers,
    largeLuggageCount: luggage,
    cabinBagsCount: parseInt(data.cabinBagsCount) || 0,
    childSeatsCount: parseInt(data.childSeatsCount) || 0,
    boosterSeatsCount: parseInt(data.boosterSeatsCount) || 0,
    skiEquipmentCount: parseInt(data.skiEquipmentCount) || 0,
    specialRequests: data.specialRequests || '',
    vehicleCategory,
    paymentMethod: data.paymentMethod || 'PAY_TO_DRIVER_CASH',
    paymentStatus: data.paymentMethod === 'STRIPE_ONLINE' ? 'PENDING_ONLINE_PAYMENT' : 'UNPAID',
    pricing: quote
  };

  bookingsStore.unshift(newBooking);
  persistBookings();

  if (data.customer) {
    upsertCustomerProfile({
      ...data.customer,
      companyName: data.companyName || data.customer.companyName,
      taxNumber: data.taxNumber || data.customer.taxNumber,
      billingStreet: data.billingStreet || data.customer.billingStreet
    });
  }

  let notificationRecord = null;
  try {
    notificationRecord = await dispatchBookingNotifications(newBooking);
  } catch (notifErr) {
    console.error('[Server] Notification dispatch error:', notifErr.message);
  }

  return { newBooking, notificationRecord };
}

// 2. Booking Submission Endpoint with Automated Notification Dispatch
app.post('/api/bookings', async (req, res) => {
  try {
    const data = req.body;
    const { newBooking, notificationRecord } = await createBookingRecord(data, 'PENDING_OWNER_CONFIRMATION');
    const isDe = (newBooking.customer?.preferredLanguage === 'de');
    const isAirportPickup = Boolean(data.pickupAddress?.toLowerCase().includes('airport') || data.pickupAddress?.toLowerCase().includes('flughafen') || data.flightNumber);

    res.status(201).json({
      success: true,
      booking: newBooking,
      notification: {
        dispatched: true,
        status: notificationRecord?.status || 'DISPATCHED_TO_QUEUE',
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
          name: isDe ? 'Omer Farooq (Geschäftsführer & Fahrer)' : 'Omer Farooq (CEO & Lead Driver)',
          phone: '+43 660 1640064',
          whatsapp: 'https://wa.me/436601640064',
          email: 'info@petranstaxisalzburg.com'
        }
      }
    });
  } catch (err) {
    res.status(err.statusCode || 500).json({ success: false, error: err.message });
  }
});

// 3. List Recent Bookings (for Verification / Dashboard)
app.get('/api/bookings', (req, res) => {
  res.json({ success: true, count: bookingsStore.length, bookings: bookingsStore });
});

// 3b. Stripe PaymentIntent, Checkout & Test-Mode Payment Endpoints
app.get('/api/stripe/config', (req, res) => {
  const pk = (process.env.STRIPE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || '').trim();
  res.json({
    success: true,
    configured: Boolean(getStripeClient() && pk),
    mode: getStripeMode(),
    publishableKey: pk || null
  });
});

app.post('/api/stripe/create-payment-intent', async (req, res) => {
  try {
    const stripe = getStripeClient();
    if (!stripe) {
      return res.status(503).json({ success: false, error: 'Stripe secret key is not configured.' });
    }

    const { bookingReference } = req.body || {};
    let booking = bookingReference ? bookingsStore.find(b => b.reference === bookingReference) : null;
    if (!booking && req.body && req.body.serviceType) {
      const created = await createBookingRecord({ ...req.body, paymentMethod: 'STRIPE_ONLINE' }, 'PENDING_OWNER_CONFIRMATION');
      booking = created.newBooking;
    }
    if (!booking) {
      return res.status(404).json({ success: false, error: 'Booking not found.' });
    }

    // Always recompute authoritative EUR amount server-side from pricing-config
    const quote = calculateQuote({
      serviceType: booking.serviceType,
      distanceKm: booking.pricing?.distanceKm || req.body?.distanceKm || 5.5,
      intermediateStopsCount: booking.pricing?.intermediateStopsCount || req.body?.intermediateStopsCount || 0,
      vehicleCategory: booking.vehicleCategory,
      tourKey: req.body?.tourKey || null,
      tourHours: req.body?.tourHours || 8,
      paymentMethod: 'STRIPE_ONLINE'
    });
    const serverAmount = booking.pricing?.grossTotal ? Number(booking.pricing.grossTotal) : Number(quote.grossTotal);
    const amountCents = Math.round(serverAmount * 100);
    if (amountCents < 50) {
      return res.status(400).json({ success: false, error: 'Invalid booking total amount.' });
    }

    const tripSummary = booking.serviceType === 'TOUR'
      ? (booking.pricing?.appliedRules?.[0] || booking.dropoffAddress || 'Private Alpine Tour')
      : `${booking.pickupAddress} -> ${booking.dropoffAddress}`;

    const paymentIntent = await stripe.paymentIntents.create({
      amount: amountCents,
      currency: 'eur',
      automatic_payment_methods: { enabled: true },
      description: `PETRANS Salzburg — ${booking.reference} (${tripSummary})`,
      receipt_email: booking.customer?.email || undefined,
      metadata: {
        bookingReference: booking.reference,
        customerName: booking.customer?.fullName || 'Guest',
        customerPhone: booking.customer?.phoneNumber || '',
        tripSummary: tripSummary.slice(0, 450)
      }
    });

    booking.stripePaymentIntentId = paymentIntent.id;
    persistBookings();

    return res.json({
      success: true,
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
      bookingReference: booking.reference,
      amountEur: serverAmount,
      mode: getStripeMode()
    });
  } catch (err) {
    console.error('[Stripe PaymentIntent Error]', err.message);
    return res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/stripe/payment-intent-status', async (req, res) => {
  try {
    const { payment_intent, ref } = req.query || {};
    const booking = bookingsStore.find(b => b.reference === ref || (payment_intent && b.stripePaymentIntentId === payment_intent));
    if (!booking) {
      return res.status(404).json({ success: false, error: 'Booking not found.' });
    }

    const stripe = getStripeClient();
    let intentStatus = null;
    let lastPaymentError = null;
    if (stripe && (payment_intent || booking.stripePaymentIntentId)) {
      const piId = String(payment_intent || booking.stripePaymentIntentId);
      const intent = await stripe.paymentIntents.retrieve(piId);
      intentStatus = intent.status;
      lastPaymentError = intent.last_payment_error?.message || null;
      if (intent.status === 'succeeded') {
        booking.paymentStatus = getStripeMode() === 'live' ? 'PAID' : 'PAID_TEST_MODE';
        booking.stripePaymentIntentId = intent.id;
        persistBookings();
      }
    }

    return res.json({
      success: true,
      intentStatus,
      lastPaymentError,
      mode: getStripeMode(),
      booking
    });
  } catch (err) {
    console.error('[Stripe PaymentIntent Status]', err.message);
    return res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/stripe/create-checkout-session', async (req, res) => {
  try {
    const { bookingReference, lang = 'en' } = req.body || {};
    const booking = bookingsStore.find(b => b.reference === bookingReference);
    if (!booking) {
      return res.status(404).json({ success: false, error: 'Booking not found.' });
    }

    const grossTotal = Number(booking.pricing?.grossTotal || 0);
    const amountCents = Math.round(grossTotal * 100);
    if (amountCents < 50) {
      return res.status(400).json({ success: false, error: 'Invalid booking total amount.' });
    }

    const origin = req.headers.origin || `${req.protocol}://${req.get('host')}`;
    const targetLang = lang === 'de' || booking.customer?.preferredLanguage === 'de' ? 'de' : 'en';
    const bookingPage = targetLang === 'de' ? '/de/booking.html' : '/booking.html';

    const stripe = getStripeClient();
    if (stripe) {
      const routeTitle = booking.serviceType === 'TOUR'
        ? (booking.pricing?.appliedRules?.[0] || 'PETRANS Private Alpine Tour')
        : `${booking.pickupAddress} -> ${booking.dropoffAddress}`;

      const session = await stripe.checkout.sessions.create({
        mode: 'payment',
        allowed_payment_method_types: ['card'],
        locale: targetLang,
        customer_email: booking.customer?.email || undefined,
        client_reference_id: booking.reference,
        metadata: { bookingReference: booking.reference },
        line_items: [{
          price_data: {
            currency: 'eur',
            unit_amount: amountCents,
            product_data: {
              name: `PETRANS Salzburg — ${booking.reference}`,
              description: `${routeTitle} (${booking.pricing?.vehicleName || booking.vehicleCategory})`
            }
          },
          quantity: 1
        }],
        success_url: `${origin}${bookingPage}?stripe_success=1&ref=${encodeURIComponent(booking.reference)}&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${origin}${bookingPage}?stripe_canceled=1&ref=${encodeURIComponent(booking.reference)}`
      });

      booking.stripeSessionId = session.id;
      persistBookings();
      return res.json({
        success: true,
        mode: getStripeMode(),
        sessionId: session.id,
        url: session.url
      });
    }

    // Simulated Test Mode when STRIPE_SECRET_KEY is not yet configured in .env
    const simSessionId = `cs_test_sim_${booking.reference}`;
    booking.stripeSessionId = simSessionId;
    persistBookings();
    return res.json({
      success: true,
      mode: 'simulated_test',
      sessionId: simSessionId,
      url: `${origin}/stripe-test-checkout.html?ref=${encodeURIComponent(booking.reference)}&lang=${targetLang}`
    });
  } catch (err) {
    console.error('[Stripe Checkout Error]', err.message);
    return res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/stripe/confirm-test-payment', (req, res) => {
  if (getStripeMode() === 'live') {
    return res.status(403).json({ success: false, error: 'Test payment confirmation disabled in live mode.' });
  }
  const { bookingReference } = req.body || {};
  const booking = bookingsStore.find(b => b.reference === bookingReference);
  if (!booking) {
    return res.status(404).json({ success: false, error: 'Booking not found.' });
  }
  booking.paymentStatus = 'PAID_TEST_MODE';
  persistBookings();
  return res.json({ success: true, mode: getStripeMode(), booking });
});

app.get('/api/stripe/session-status', async (req, res) => {
  const { ref, session_id } = req.query || {};
  const booking = bookingsStore.find(b => b.reference === ref || (session_id && b.stripeSessionId === session_id));
  if (!booking) {
    return res.status(404).json({ success: false, error: 'Booking not found.' });
  }

  const stripe = getStripeClient();
  if (stripe && session_id && !String(session_id).startsWith('cs_test_sim_')) {
    try {
      const session = await stripe.checkout.sessions.retrieve(String(session_id));
      if (session.payment_status === 'paid') {
        booking.paymentStatus = getStripeMode() === 'live' ? 'PAID' : 'PAID_TEST_MODE';
        booking.stripePaymentIntentId = session.payment_intent || null;
        persistBookings();
      }
    } catch (err) {
      console.warn('[Stripe Session Status]', err.message);
    }
  }

  return res.json({ success: true, mode: getStripeMode(), booking });
});

// 3a. Customer Profile Database Endpoints (Autofill for Returning Clients)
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
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/customers', (req, res) => {
  const uniqueList = Array.from(new Set(Object.values(customersStore)));
  res.json({ success: true, count: uniqueList.length, customers: uniqueList });
});

// 3b. List Outbound Notification Logs
app.get('/api/notifications', (req, res) => {
  res.json({ success: true, outbox: loadOutbox() });
});

// 4. Flight Status Tracking Endpoint (Salzburg Airport SZG)
app.get('/api/flight-status', (req, res) => {
  const flight = (req.query.flight || req.query.flightNumber || 'OS265').toUpperCase();
  res.json({
    success: true,
    airport: 'Salzburg W. A. Mozart (SZG)',
    flightNumber: flight,
    airline: flight.startsWith('OS') ? 'Austrian Airlines' : flight.startsWith('LH') ? 'Lufthansa' : 'British Airways',
    scheduledLanding: '14:15 CET',
    actualTouchdown: '14:35 CET',
    status: 'ACTIVE_DELAYED_20MIN',
    delayMinutes: 20,
    complimentaryBufferMinutes: 60,
    terminal: 'Arrival Hall Terminal 1',
    driverBufferNote: 'Driver pickup time automatically shifted. 60 minutes free waiting active from 14:35 CET.'
  });
});

// 5. Multilingual AI Concierge Chat Assistant Endpoint (Groq-Powered + Deterministic Fallback)
const chatRateLimitMap = new Map();

function checkChatRateLimit(ip) {
  const now = Date.now();
  const windowMs = 60 * 1000;
  const maxRequests = 20;
  const recent = (chatRateLimitMap.get(ip) || []).filter(ts => now - ts < windowMs);
  if (recent.length >= maxRequests) {
    return false;
  }
  recent.push(now);
  chatRateLimitMap.set(ip, recent);
  if (chatRateLimitMap.size > 1000) {
    const firstKey = chatRateLimitMap.keys().next().value;
    chatRateLimitMap.delete(firstKey);
  }
  return true;
}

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
  return lang === 'de' ? AI_VEHICLE_CARDS_DE : AI_VEHICLE_CARDS;
}

function getLocalizedTourCards(lang) {
  return lang === 'de' ? AI_TOUR_CARDS_DE : AI_TOUR_CARDS;
}

const AI_ROUTE_DISTANCES = [
  { match: ['hallstatt'], km: 73, label: 'Hallstatt Lahn Terminal' },
  { match: ['zell am see', 'kaprun'], km: 85, label: 'Zell am See / Kaprun' },
  { match: ['munich airport', 'muc'], km: 175, label: 'Munich Airport (MUC)' },
  { match: ['munich'], km: 145, label: 'Munich City Center' },
  { match: ['innsbruck'], km: 185, label: 'Innsbruck' },
  { match: ['bad gastein'], km: 100, label: 'Bad Gastein' },
  { match: ['eagles nest', "eagle's nest", 'berchtesgaden'], km: 30, label: "Eagle's Nest / Berchtesgaden" },
  { match: ['saalbach'], km: 92, label: 'Saalbach-Hinterglemm' },
  { match: ['vienna', 'vie'], km: 300, label: 'Vienna' },
  { match: ['prague'], km: 375, label: 'Prague' },
  { match: ['werfen'], km: 50, label: 'Werfen Ice Caves' },
  { match: ['swarovski', 'wattens'], km: 165, label: 'Swarovski Crystal Worlds' },
  { match: ['old town', 'altstadt', 'city center', 'salzburg airport', 'szg'], km: 5.5, label: 'Salzburg Airport / City Center' }
];

function inferRouteKm(pickup, dropoff) {
  const combined = `${pickup || ''} ${dropoff || ''}`.toLowerCase();
  for (const r of AI_ROUTE_DISTANCES) {
    if (r.match.some(k => combined.includes(k))) return r.km;
  }
  return 25;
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
      description: 'Calculate the exact official fixed EUR fare using PETRANS pricing rules before confirming a booking.',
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
  {
    type: 'function',
    function: {
      name: 'confirm_direct_booking',
      description: 'Confirm and save a reservation directly on the customer behalf without checkout once trip details, vehicle, date/time, and customer contact (fullName, phoneNumber, email) are collected.',
      parameters: {
        type: 'object',
        properties: {
          serviceType: { type: 'string', enum: ['ONE_WAY', 'RETURN', 'TOUR', 'HOURLY'] },
          vehicleCategory: { type: 'string', enum: ['E_CLASS', 'V_CLASS', 'VITO', 'RENAULT', 'SPRINTER'] },
          pickupAddress: { type: 'string' },
          dropoffAddress: { type: 'string' },
          tourKey: { type: 'string' },
          pickupDateTime: { type: 'string' },
          passengerCount: { type: 'number' },
          largeLuggageCount: { type: 'number' },
          flightNumber: { type: 'string' },
          childSeatsCount: { type: 'number' },
          skiEquipmentCount: { type: 'number' },
          paymentMethod: { type: 'string', enum: ['STRIPE_ONLINE', 'PAY_TO_DRIVER_CASH'] },
          fullName: { type: 'string' },
          phoneNumber: { type: 'string' },
          email: { type: 'string' },
          preferredLanguage: { type: 'string' },
          specialRequests: { type: 'string' }
        },
        required: ['serviceType', 'vehicleCategory', 'pickupAddress', 'dropoffAddress', 'pickupDateTime', 'passengerCount', 'fullName', 'phoneNumber']
      }
    }
  }
];

async function executeAiTool(name, args, uiState, context = {}) {
  if (name === 'show_vehicle_options') {
    if (context.vehicleAlreadyChosen && !context.explicitVehicleRequest) {
      return { ok: true, skipped: 'Vehicle already chosen by user; do not re-display vehicle cards.' };
    }
    const isDe = context.lang === 'de';
    uiState.cards = getLocalizedVehicleCards(context.lang);
    uiState.quickReplies = isDe
      ? [
          { label: 'E-Class wählen (1–3)', value: 'Ich wähle Mercedes-Benz E-Class Limousine' },
          { label: 'V-Class wählen (1–8)', value: 'Ich wähle Mercedes-Benz V-Class VIP' },
          { label: 'Vito 4MATIC wählen', value: 'Ich wähle Mercedes-Benz Vito Tourer 4MATIC' }
        ]
      : [
          { label: 'Select E-Class (1-3)', value: 'I choose Mercedes-Benz E-Class Sedan' },
          { label: 'Select V-Class (1-8)', value: 'I choose Mercedes-Benz V-Class VIP' },
          { label: 'Select Vito 4MATIC', value: 'I choose Mercedes-Benz Vito Tourer 4MATIC' }
        ];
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
    const isDe = context.lang === 'de';
    const tourCards = getLocalizedTourCards(context.lang);
    uiState.cards = tourCards;
    uiState.quickReplies = isDe
      ? [
          { label: 'Hallstatt (€450)', value: 'Ich möchte die 8-Stunden-Tagestour nach Hallstatt buchen' },
          { label: 'Kehlsteinhaus (€450)', value: 'Ich möchte die 8-Stunden-Tagestour zum Kehlsteinhaus buchen' },
          { label: 'Zell am See (€500)', value: 'Ich möchte die 8-Stunden-Tagestour nach Zell am See & Kaprun buchen' }
        ]
      : [
          { label: 'Hallstatt (€450)', value: 'I want to book the Hallstatt 8-hour day tour' },
          { label: "Eagle's Nest (€450)", value: "I want to book the Eagle's Nest 8-hour day tour" },
          { label: 'Zell am See (€500)', value: 'I want to book the Zell am See & Kaprun 8-hour day tour' }
        ];
    return { ok: true, shown: tourCards.map(t => ({ id: t.id, title: t.title, price: t.priceLabel })) };
  }
  if (name === 'calculate_trip_quote') {
    const km = args.distanceKm || inferRouteKm(args.pickupAddress, args.dropoffAddress);
    const quote = calculateQuote({
      serviceType: args.serviceType,
      distanceKm: km,
      intermediateStopsCount: args.intermediateStopsCount || 0,
      vehicleCategory: args.vehicleCategory,
      tourKey: args.tourKey,
      tourHours: args.tourHours || 8,
      paymentMethod: args.paymentMethod || 'PAY_TO_DRIVER_CASH'
    });
    return { ok: true, quote };
  }
  if (name === 'confirm_direct_booking') {
    const km = inferRouteKm(args.pickupAddress, args.dropoffAddress);
    const { newBooking } = await createBookingRecord({
      serviceType: args.serviceType,
      vehicleCategory: args.vehicleCategory,
      pickupAddress: args.pickupAddress,
      dropoffAddress: args.dropoffAddress,
      tourKey: args.tourKey,
      distanceKm: km,
      pickupDateTime: args.pickupDateTime,
      passengerCount: args.passengerCount || 2,
      largeLuggageCount: args.largeLuggageCount || 0,
      flightNumber: args.flightNumber || '',
      childSeatsCount: args.childSeatsCount || 0,
      skiEquipmentCount: args.skiEquipmentCount || 0,
      specialRequests: args.specialRequests || '',
      paymentMethod: args.paymentMethod || 'PAY_TO_DRIVER_CASH',
      customer: {
        fullName: args.fullName,
        phoneNumber: args.phoneNumber,
        email: args.email || '',
        preferredLanguage: args.preferredLanguage || 'en'
      }
    }, 'CONFIRMED');
    uiState.bookingConfirmation = {
      reference: newBooking.reference,
      status: newBooking.status,
      serviceType: newBooking.serviceType,
      vehicleCategory: newBooking.vehicleCategory,
      pickupAddress: newBooking.pickupAddress,
      dropoffAddress: newBooking.dropoffAddress,
      pickupDateTime: newBooking.pickupDateTime,
      passengerCount: newBooking.passengerCount,
      totalEur: newBooking.pricing.grossTotal,
      customerName: newBooking.customer.fullName
    };
    return { ok: true, confirmedBooking: uiState.bookingConfirmation };
  }
  return { ok: false, error: 'Unknown tool' };
}

const PETRANS_SYSTEM_PROMPT = `You are the 24/7 interactive AI Concierge for PETRANS Taxi & Tour Salzburg — "Safe, Comfortable, Reliable" (owner & lead driver: Omer Farooq, address: Ignaz Harrer Strasse 45 / Top 8, 5020 Salzburg, website: petranstaxisalzburg.com, email: info@petranstaxisalzburg.com, phone/WhatsApp: +43 660 1640064).
Respond concisely, warmly, and clearly in the user's language (English, German, Hindi, or Urdu).

Formatting Rules (CRITICAL - compact chat bubble):
- NEVER use Markdown tables (no | pipes or |---| separators).
- NEVER use **asterisks** or Markdown headings (#). Write clean plain text with short lines and simple "- " bullet points.
- NEVER use ANY Unicode emojis (no 1️⃣, no checkmarks, no cars, no flags).
- Keep replies concise (under 90 words).

Interactive Walkthrough & Direct Booking (NO Checkout Required):
- Guide the customer step by step, moving FORWARD on every turn (NEVER repeat a step or re-ask for details the user already gave in earlier messages!):
  1. If they have not picked Transfer vs. Tour yet, ask which they want. If they say "day tour" without naming a place, IMMEDIATELY call show_tour_options.
  2. The moment they select or name a specific tour (like Hallstatt or Innsbruck) or a transfer route, acknowledge their choice and price, DO NOT call show_tour_options again—instead call show_vehicle_options ONLY if they haven't picked a vehicle yet.
  3. Once they pick a vehicle, NEVER call show_vehicle_options again unless they explicitly ask to see or change cars. Ask ONLY for the missing trip details (pickup, dropoff for transfers, date/time, passengers, full name, phone).
  4. If the user asks for destination or drop-off suggestions, IMMEDIATELY call show_destination_suggestions so they get clickable destination buttons.
- CRITICAL: The moment you have serviceType, vehicleCategory, pickupAddress, dropoffAddress (or tourKey), pickupDateTime, passengerCount, fullName, and phoneNumber, IMMEDIATELY call confirm_direct_booking (defaulting largeLuggageCount, childSeatsCount, and skiEquipmentCount to 0 if not mentioned). Do NOT delay confirmation by asking optional questions once you have those fields!
- Once confirm_direct_booking succeeds, congratulate them and share their booking reference (PET-2026-XXXX) and exact EUR total.

Key Facts:
- Fleet:
  1) Mercedes-Benz V-Class (Luxury Van): max 6 pax, 6 large + 6 cabin bags, EUR 2.80/km.
  2) Mercedes-Benz Vito (or similar van) (Premium Van): max 8 pax, 8 large + 8 cabin bags, EUR 2.60/km.
  3) Mercedes-Benz E-Class (Premium Car): max 3 pax, 2 large + 2 cabin bags, EUR 2.50/km.
  4) Renault (or similar van) (Standard Van): max 8 pax, 8 large + 8 cabin bags, EUR 2.50/km.
  5) Sprinter (or similar) (Group Minibus): max 12 pax, 12 large + 12 cabin bags, EUR 3.50/km.
- Transfer Pricing: EUR 45.00 minimum floor, >150km drops to EUR 2.20/km, 5% return leg discount, EUR 20/stop, all tolls/vignettes/20% VAT included.
- 8-Hour Tours (up to 8 guests): Hallstatt (EUR 450), Sound of Music (EUR 450), Eagle's Nest (EUR 450), Werfen Ice Caves (EUR 450), Bad Gastein (EUR 500), Zell am See / Kaprun (EUR 500), Grossglockner (EUR 550), Swarovski Crystal Worlds (EUR 550), Innsbruck & Swarovski (EUR 600), Innsbruck (EUR 600), Salzburg City Tour (EUR 70/hr, min 3h = EUR 210).
- Payment Options: Only two options: (1) Online Credit/Debit Card via Stripe Checkout (Visa, Mastercard, Debit Card) OR (2) Cash paid directly to the driver with an automatic 5% Cash Discount (recommended for best value)! When confirming a booking, ask or set paymentMethod (PAY_TO_DRIVER_CASH or STRIPE_ONLINE).
- Airport Pickup: SZG Arrival Hall with digital name board, 60 min free waiting after touchdown. Free child/infant seats & ski gear. Free cancellation 24h prior.

Strict Rules:
1. NEVER promise custom/arbitrary discounts or coupons (only the official 5% Return Leg discount and official 5% Cash-to-Driver discount exist). Custom requests must go to Omer Farooq on WhatsApp (+43 660 1640064).`;

async function tryDirectBookingFromChat(rawMessage, text, lang, history = []) {
  const phoneMatch = rawMessage.match(/(\+?\d[\d\s\-]{6,}\d)/);
  const nameMatch = rawMessage.match(/name\s+([A-Za-zÄÖÜäöüß\s.'-]{2,40}?)(?:,|$|\s+phone|\s+telefon|\s+email|\s+e-mail)/i);
  const paxMatch = rawMessage.match(/(\d+)\s*(?:passengers|passenger|pax|guests|people|passagiere|passagier|gäste|personen)/i);
  if (!phoneMatch || !(paxMatch || nameMatch || text.includes('pickup') || text.includes('abholung') || text.includes('datum') || text.includes('date') || text.includes('202'))) {
    return null;
  }

  const userHistText = history.filter(m => m && m.role === 'user').map(m => m.content || '').join(' ').toLowerCase();
  const userAllText = `${userHistText} ${text}`;
  const allText = `${history.map(m => m.content || '').join(' ').toLowerCase()} ${text}`;
  let vehicleCategory = 'V_CLASS';
  if (userAllText.includes('v-class') || userAllText.includes('v class')) vehicleCategory = 'V_CLASS';
  else if (userAllText.includes('e-class') || userAllText.includes('e class')) vehicleCategory = 'E_CLASS';
  else if (userAllText.includes('renault')) vehicleCategory = 'RENAULT';
  else if (userAllText.includes('sprinter')) vehicleCategory = 'SPRINTER';
  else if (userAllText.includes('vito')) vehicleCategory = 'VITO';

  let serviceType = 'ONE_WAY';
  let tourKey = null;
  let dropoffAddress = lang === 'de' ? 'Salzburg Zentrum' : 'Salzburg City Center';
  if (allText.includes('kehlsteinhaus')) {
    serviceType = 'TOUR';
    tourKey = 'eagles-nest';
    dropoffAddress = 'Kehlsteinhaus & Berchtesgaden';
  } else {
    for (const t of AI_TOUR_CARDS) {
      if (allText.includes(t.id) || allText.includes(t.title.toLowerCase().split(' ')[0])) {
        serviceType = 'TOUR';
        tourKey = t.id;
        dropoffAddress = t.title;
        break;
      }
    }
  }
  const pickupMatch = rawMessage.match(/(?:pickup|abholung)\s+([^,\n]+?)(?:\s+on\s+|\s+at\s+|\s+am\s+|\s+um\s+|,|$)/i);
  const pickupAddress = pickupMatch ? pickupMatch[1].trim() : (allText.includes('szg') || allText.includes('airport') || allText.includes('flughafen') ? 'Salzburg Airport (SZG)' : 'Salzburg');
  const dateMatch = rawMessage.match(/(\d{4}-\d{2}-\d{2})/);
  const timeMatch = rawMessage.match(/(\d{1,2}:\d{2})/);
  const pickupDateTime = `${dateMatch ? dateMatch[1] : new Date().toISOString().slice(0, 10)}T${timeMatch ? timeMatch[1].padStart(5, '0') : '09:00'}:00`;
  const emailMatch = rawMessage.match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);

  try {
    const { newBooking } = await createBookingRecord({
      serviceType,
      vehicleCategory,
      pickupAddress,
      dropoffAddress,
      tourKey,
      distanceKm: inferRouteKm(pickupAddress, dropoffAddress),
      pickupDateTime,
      passengerCount: paxMatch ? parseInt(paxMatch[1], 10) : 2,
      paymentMethod: 'DIRECT_AI_CONFIRMATION',
      customer: {
        fullName: nameMatch ? nameMatch[1].trim() : (lang === 'de' ? 'Geschätzter Gast' : 'Valued Guest'),
        phoneNumber: phoneMatch[1].trim(),
        email: emailMatch ? emailMatch[1].trim() : '',
        preferredLanguage: lang === 'de' ? 'de' : 'en'
      }
    }, 'CONFIRMED');
    return {
      reply: lang === 'de'
        ? `Ihre Buchung ist bestätigt! Referenz: ${newBooking.reference}. Garantierter Fixpreis: EUR ${newBooking.pricing.grossTotal.toFixed(2)}.`
        : `Your booking is confirmed! Reference: ${newBooking.reference}. Fixed Fare: EUR ${newBooking.pricing.grossTotal.toFixed(2)}.`,
      bookingConfirmation: {
        reference: newBooking.reference,
        status: newBooking.status,
        serviceType: newBooking.serviceType,
        vehicleCategory: newBooking.vehicleCategory,
        pickupAddress: newBooking.pickupAddress,
        dropoffAddress: newBooking.dropoffAddress,
        pickupDateTime: newBooking.pickupDateTime,
        passengerCount: newBooking.passengerCount,
        totalEur: newBooking.pricing.grossTotal,
        customerName: newBooking.customer.fullName
      }
    };
  } catch (e) {
    return { reply: e.message };
  }
}

async function getFallbackChatReply(rawMessage, text, lang, history = []) {
  const parsedDirectBooking = await tryDirectBookingFromChat(rawMessage, text, lang, history);
  if (parsedDirectBooking) return parsedDirectBooking;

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
        reply: `Ausgezeichnet, ${chosen} ausgewählt! Bitte teilen Sie mir Abholort, Datum/Uhrzeit, Passagieranzahl sowie Ihren vollständigen Namen und Ihre Telefon-/WhatsApp-Nummer mit, damit ich Ihre Buchung direkt bestätigen kann.`
      };
    }
    if (text.includes('ich möchte die') || ((text.includes('hallstatt') || text.includes('kehlsteinhaus') || text.includes('zell am see') || text.includes('innsbruck')) && text.includes('buchen'))) {
      return {
        reply: 'Ausgezeichnete Wahl! Welches Mercedes-Fahrzeug wünschen Sie für Ihre Tour und wie viele Passagiere reisen mit?',
        cards: AI_VEHICLE_CARDS_DE,
        quickReplies: [
          { label: 'E-Class wählen (1–3)', value: 'Ich wähle Mercedes-Benz E-Class Limousine' },
          { label: 'V-Class wählen (1–8)', value: 'Ich wähle Mercedes-Benz V-Class VIP' },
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
          { label: '4–8 Gäste (V-Class)', value: 'Ich wähle Mercedes-Benz V-Class VIP' }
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
    if (text.includes('airport') || text.includes('flight') || text.includes('milega') || text.includes('milna')) {
      return { reply: 'Salzburg Airport par hamara driver arrival hall mein aapke naam ke digital board ke saath aapka intezaar karega. Flight land hone ke baad 60 minutes tak complimentary waiting shamil hai.' };
    }
    if (text.includes('kiraya') || text.includes('price') || text.includes('rate')) {
      return { reply: 'PETRANS ke rates transparent fixed pricing par mabni hain (minimum fare €45.00). Hallstatt jaisi 8-hour day tour flat €450 mein 8 passengers ke liye available hai. Ski gear aur child seats bilkul free hain.' };
    }
    return { reply: 'Aadab! Main PETRANS ka AI Concierge hoon. Salzburg transfers ya 8-hour day tours ke bare mein aap mujh se poochein. Omer Farooq (+43 660 1640064) se bhi direct WhatsApp par baat kar sakte hain.' };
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
      reply: `Great, ${chosen} selected! Please share your pickup location, date/time, number of passengers, plus your Full Name and Phone/WhatsApp so I can confirm your booking immediately.`
    };
  }

  // Specific tour selected -> move forward to vehicle choice
  if (text.includes('i want to book the') || (text.includes('hallstatt') && text.includes('book'))) {
    return {
      reply: 'Great choice! Which Mercedes vehicle would you like for your tour, and how many passengers are traveling?',
      cards: AI_VEHICLE_CARDS,
      quickReplies: [
        { label: 'Choose E-Class (1-3)', value: 'I choose Mercedes-Benz E-Class Sedan' },
        { label: 'Choose V-Class (1-8)', value: 'I choose Mercedes-Benz V-Class VIP' },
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
      reply: 'Our 8-hour private Hallstatt & Salzkammergut Lakes tour is €450.00 flat for up to 8 guests in a Mercedes-Benz V-Class or Vito 4MATIC (tolls, VAT, Wi-Fi, water & child seats included). How many passengers are traveling and what date would you like?',
      cards: [AI_TOUR_CARDS[0]],
      quickReplies: [
        { label: '1-3 Guests (E-Class)', value: 'I choose Mercedes-Benz E-Class Sedan' },
        { label: '4-8 Guests (V-Class)', value: 'I choose Mercedes-Benz V-Class VIP' }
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
    return { reply: 'We offer free cancellation up to 24 hours before your scheduled pickup. For custom adjustments, Omer Farooq is reachable on WhatsApp: https://wa.me/436601640064' };
  }
  return {
    reply: 'Welcome to PETRANS Salzburg! I can help you choose a Mercedes, quote a fixed fare, and confirm your booking right here. What would you like to book today?',
    quickReplies: [
      { label: 'Private Transfer', value: 'I want to book a private transfer' },
      { label: '8-Hour Day Tour', value: 'I want to book an 8-hour day tour' },
      { label: 'View Mercedes Fleet', value: 'Show me your Mercedes vehicles with photos' }
    ]
  };
}

app.post('/api/chat', async (req, res) => {
  const clientIp = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.ip || 'unknown';
  if (!checkChatRateLimit(clientIp)) {
    return res.status(429).json({
      success: false,
      reply: 'Too many requests. Please wait a moment or contact Omer Farooq directly on WhatsApp (+43 660 1640064).',
      hotline: '+43 660 1640064',
      whatsapp: 'https://wa.me/436601640064'
    });
  }

  const { message, lang = 'en', history = [] } = req.body || {};
  const cleanMessage = String(message || '').trim().slice(0, 1000);
  const text = cleanMessage.toLowerCase();

  let reply = '';
  let provider = 'fallback';
  const uiState = { cards: [], quickReplies: [], bookingConfirmation: null };
  const unauthorizedPromisesDetected = false;

  // Strict Mandate: AI assistant must never promise unauthorized discounts (official 5% cash discount is allowed)
  if ((text.includes('discount') && !text.includes('cash')) || text.includes('cheaper') || text.includes('deal') || text.includes('bargain') || (text.includes('rabatt') && !text.includes('bar')) || text.includes('billiger')) {
    reply = lang === 'de'
      ? 'Alle PETRANS-Preise sind vorab kalkulierte Fixpreise gemäß unserer transparenten Preisliste ohne versteckte Gebühren. Individuelle Sondervereinbarungen besprechen Sie bitte direkt mit Inhaber Omer Farooq per WhatsApp (+43 660 1640064).'
      : 'All PETRANS fares are fixed and pre-calculated according to our transparent rate schedule with zero hidden charges. Any custom rate adjustments must be discussed directly with owner Omer Farooq on WhatsApp (+43 660 1640064).';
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
      const explicitVehicleRequest = (text.includes('show') || text.includes('zeig')) && (text.includes('vehicle') || text.includes('fleet') || text.includes('car') || text.includes('fahrzeug') || text.includes('flotte'));

      const modelName = process.env.GROQ_MODEL || 'openai/gpt-oss-20b';
      const messages = [
        { role: 'system', content: `${PETRANS_SYSTEM_PROMPT}\nPreferred UI language code: ${lang}` },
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
      console.warn('[PETRANS Groq] Request failed, using fallback:', err.message);
    }
  }

  if (!reply) {
    const fb = await getFallbackChatReply(cleanMessage, text, lang, history);
    reply = fb.reply;
    if (fb.cards && !uiState.cards.length) uiState.cards = fb.cards;
    if (fb.quickReplies && !uiState.quickReplies.length) uiState.quickReplies = fb.quickReplies;
    if (fb.bookingConfirmation && !uiState.bookingConfirmation) uiState.bookingConfirmation = fb.bookingConfirmation;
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
    bookingConfirmation: uiState.bookingConfirmation,
    unauthorizedPromisesDetected,
    hotline: '+43 660 1640064',
    whatsapp: 'https://wa.me/436601640064'
  });
});

// 6. Healthcheck Endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ONLINE',
    service: 'PETRANS Taxi & Tour Salzburg Website',
    timestamp: new Date().toISOString(),
    version: '1.0.0-production-ready'
  });
});

// 7. Dedicated Multi-Page Booking HTML Routes
app.get('/booking/vehicle', (req, res) => res.sendFile(path.join(__dirname, 'public', 'booking', 'vehicle.html')));
app.get('/booking/place', (req, res) => res.sendFile(path.join(__dirname, 'public', 'booking', 'place.html')));
app.get('/booking/details', (req, res) => res.sendFile(path.join(__dirname, 'public', 'booking', 'details.html')));
app.get('/booking/review', (req, res) => res.sendFile(path.join(__dirname, 'public', 'booking', 'review.html')));
app.get('/booking/confirmation', (req, res) => res.sendFile(path.join(__dirname, 'public', 'booking', 'confirmation.html')));

// 7b. German (/de) Multi-Page Booking Fallback Routes
app.get('/de/booking/vehicle', (req, res) => res.sendFile(path.join(__dirname, 'public', 'de', 'booking', 'vehicle.html')));
app.get('/de/booking/place', (req, res) => res.sendFile(path.join(__dirname, 'public', 'de', 'booking', 'place.html')));
app.get('/de/booking/details', (req, res) => res.sendFile(path.join(__dirname, 'public', 'de', 'booking', 'details.html')));
app.get('/de/booking/review', (req, res) => res.sendFile(path.join(__dirname, 'public', 'de', 'booking', 'review.html')));
app.get('/de/booking/confirmation', (req, res) => res.sendFile(path.join(__dirname, 'public', 'de', 'booking', 'confirmation.html')));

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

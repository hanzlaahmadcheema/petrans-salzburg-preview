// PETRANS Taxi & Tour Salzburg — Comprehensive End-to-End QA & Production Readiness Verification Suite
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const BASE_URL = process.env.TEST_URL || process.env.BASE_URL || (process.env.PORT ? `http://localhost:${process.env.PORT}` : 'http://localhost:3050');
const PRICING = require('../pricing-config');

const CANONICAL_ROUTES = [
  '/',
  '/booking.html',
  '/booking/vehicle.html',
  '/booking/place.html',
  '/booking/details.html',
  '/booking/review.html',
  '/booking/confirmation.html',
  '/tours.html',
  '/europe-tours.html',
  '/tours/hallstatt.html',
  '/tours/eagles-nest.html',
  '/tours/werfen-ice-caves.html',
  '/tours/zell-am-see.html',
  '/tours/innsbruck.html',
  '/tours/swarovski-crystal-worlds.html',
  '/tours/bad-gastein.html',
  '/destinations/munich-airport.html',
  '/destinations/vienna.html',
  '/destinations/prague.html'
];

// Helper: HTTP request promise
function fetchUrl(pathname, options = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(pathname, BASE_URL);
    const reqOptions = {
      method: options.method || 'GET',
      headers: options.headers || {}
    };

    const req = http.request(url, reqOptions, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        resolve({
          status: res.statusCode,
          headers: res.headers,
          body: data
        });
      });
    });

    req.on('error', reject);

    if (options.body) {
      req.write(typeof options.body === 'string' ? options.body : JSON.stringify(options.body));
    }
    req.end();
  });
}

// Unicode Emoji Regex: identifies emoji characters across standard ranges
const EMOJI_REGEX = /[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F700}-\u{1F77F}\u{1F780}-\u{1F7FF}\u{1F800}-\u{1F8FF}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;

let passedTests = 0;
let totalTests = 0;

function runTest(name, fn) {
  totalTests++;
  try {
    fn();
    console.log(`  ✓ ${name}`);
    passedTests++;
  } catch (err) {
    console.error(`  ✗ ${name}`);
    console.error(`    Error: ${err.message}`);
    process.exitCode = 1;
  }
}

async function runAsyncTest(name, fn) {
  totalTests++;
  try {
    await fn();
    console.log(`  ✓ ${name}`);
    passedTests++;
  } catch (err) {
    console.error(`  ✗ ${name}`);
    console.error(`    Error: ${err.message}`);
    process.exitCode = 1;
  }
}

async function runAll() {
  console.log('================================================================');
  console.log('PETRANS QA & VERIFICATION SUITE — RUNNING PRODUCTION AUDIT');
  console.log('================================================================\n');

  // -------------------------------------------------------------
  // SUITE 1: Canonical Routes HTTP 200 OK
  // -------------------------------------------------------------
  console.log('--- 1. Canonical Routes & HTTP Status ---');
  for (const route of CANONICAL_ROUTES) {
    await runAsyncTest(`Route ${route} returns HTTP 200 OK`, async () => {
      const res = await fetchUrl(route);
      assert.strictEqual(res.status, 200, `Expected HTTP 200 but got ${res.status} on ${route}`);
      assert.ok(res.body.length > 500, `Response body on ${route} too small (${res.body.length} bytes)`);
    });
  }

  // -------------------------------------------------------------
  // SUITE 2: SEO, Metadata & Schema.org Structured Data
  // -------------------------------------------------------------
  console.log('\n--- 2. SEO, Meta Tags & Schema.org Structured Data ---');
  const publicDir = path.join(__dirname, '../public');

  for (const route of CANONICAL_ROUTES) {
    const filePath = route === '/' ? path.join(publicDir, 'index.html') : path.join(publicDir, route);
    await runAsyncTest(`SEO metadata on ${route}`, () => {
      const content = fs.readFileSync(filePath, 'utf8');

      // Title tag check (<65 chars, non-empty)
      const titleMatch = content.match(/<title>([^<]+)<\/title>/i);
      assert.ok(titleMatch, `Missing <title> tag on ${route}`);
      const titleText = titleMatch[1].trim();
      assert.ok(titleText.length > 10 && titleText.length <= 65, `Title length (${titleText.length}) out of optimal range [10, 65] on ${route}`);

      // Meta description check (<165 chars, non-empty)
      const metaDescMatch = content.match(/<meta\s+name=["']description["']\s+content="([^"]+)"/i)
        || content.match(/<meta\s+name=["']description["']\s+content='([^']+)'/i);
      assert.ok(metaDescMatch, `Missing <meta name="description"> tag on ${route}`);
      const descText = metaDescMatch[1].trim();
      assert.ok(descText.length >= 40 && descText.length <= 165, `Meta description length (${descText.length}) out of optimal range [40, 165] on ${route}`);

      // Viewport meta tag check
      assert.ok(content.includes('name="viewport"') && content.includes('width=device-width'), `Missing mobile viewport meta tag on ${route}`);

      // Schema.org JSON-LD check
      assert.ok(content.includes('<script type="application/ld+json">'), `Missing Schema.org JSON-LD script on ${route}`);

      // Trademark fair use disclaimer check
      assert.ok(content.includes('Mercedes-Benz Group AG'), `Missing Mercedes-Benz Group AG trademark fair use disclaimer on ${route}`);
    });
  }

  // -------------------------------------------------------------
  // SUITE 3: Zero Unicode Emojis Policy Enforcement
  // -------------------------------------------------------------
  console.log('\n--- 3. Brand Compliance: Zero Unicode Emojis Policy ---');
  const filesToCheck = [
    'index.html',
    'booking.html',
    'booking/vehicle.html',
    'booking/place.html',
    'booking/details.html',
    'booking/review.html',
    'booking/confirmation.html',
    'booking/booking-state.js',
    'tours.html',
    'europe-tours.html',
    'app.js',
    'booking.js',
    'pricing-config.js',
    'tours/hallstatt.html',
    'tours/eagles-nest.html',
    'tours/werfen-ice-caves.html',
    'tours/zell-am-see.html',
    'tours/innsbruck.html',
    'tours/swarovski-crystal-worlds.html',
    'tours/bad-gastein.html',
    'destinations/munich-airport.html',
    'destinations/vienna.html',
    'destinations/prague.html'
  ];

  for (const relPath of filesToCheck) {
    runTest(`Zero Unicode emojis in ${relPath}`, () => {
      const fullPath = path.join(publicDir, relPath);
      const text = fs.readFileSync(fullPath, 'utf8');
      const lines = text.split('\n');
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (EMOJI_REGEX.test(line)) {
          throw new Error(`Forbidden Unicode emoji found at line ${i + 1}: "${line.trim()}"`);
        }
      }
    });
  }

  // -------------------------------------------------------------
  // SUITE 4: Centralized Pricing Parity & Math Integrity
  // -------------------------------------------------------------
  console.log('\n--- 4. Centralized Pricing Parity & Mathematical Accuracy ---');
  runTest('pricing-config.js server and client copies are bit-for-bit identical', () => {
    const serverConfig = fs.readFileSync(path.join(__dirname, '../pricing-config.js'), 'utf8');
    const clientConfig = fs.readFileSync(path.join(publicDir, 'pricing-config.js'), 'utf8');
    assert.strictEqual(serverConfig, clientConfig, 'Server and public pricing-config.js are out of sync!');
  });

  runTest('Distance rate: E-Class standard 73 km (Hallstatt)', () => {
    const quote = PRICING.calculatePetransQuote({
      serviceType: 'ONE_WAY',
      distanceKm: 73,
      vehicleCategory: 'E_CLASS'
    });
    // 73 * 2.50 = 182.50
    assert.strictEqual(quote.grossTotal, 182.50);
    assert.strictEqual(quote.vatAmount, 30.42);
    assert.strictEqual(quote.netTotal, 152.08);
  });

  runTest('Distance rate: V-Class standard 73 km (Hallstatt)', () => {
    const quote = PRICING.calculatePetransQuote({
      serviceType: 'ONE_WAY',
      distanceKm: 73,
      vehicleCategory: 'V_CLASS'
    });
    // 73 * 2.80 = 204.40
    assert.strictEqual(quote.grossTotal, 204.40);
  });

  runTest('Distance rate: Vito Tourer 73 km (Hallstatt)', () => {
    const quote = PRICING.calculatePetransQuote({
      serviceType: 'ONE_WAY',
      distanceKm: 73,
      vehicleCategory: 'VITO'
    });
    // 73 * 2.60 = 189.80
    assert.strictEqual(quote.grossTotal, 189.80);
  });

  runTest('Minimum Base Floor: 5.5 km trip enforces €45.00 floor', () => {
    const quote = PRICING.calculatePetransQuote({
      serviceType: 'ONE_WAY',
      distanceKm: 5.5,
      vehicleCategory: 'E_CLASS'
    });
    // 5.5 * 2.50 = 13.75 -> Enforces minimum floor 45.00
    assert.strictEqual(quote.grossTotal, 45.00);
    assert.strictEqual(quote.appliedRules.some(r => r.includes('Minimum Base Floor Applied')), true);
  });

  runTest('Degressive Long-Distance: Vienna 300 km (150km @ rate + 150km @ €2.20)', () => {
    const quote = PRICING.calculatePetransQuote({
      serviceType: 'ONE_WAY',
      distanceKm: 300,
      vehicleCategory: 'V_CLASS'
    });
    // 150 * 2.80 = 420.00; 150 * 2.20 = 330.00 -> total 750.00
    assert.strictEqual(quote.grossTotal, 750.00);
    assert.strictEqual(quote.appliedRules.some(r => r.includes('Long Distance Degressive Rate')), true);
  });

  runTest('Return Trip Discount: 5% off return leg', () => {
    const quote = PRICING.calculatePetransQuote({
      serviceType: 'RETURN',
      distanceKm: 73,
      vehicleCategory: 'VITO'
    });
    // One way: 189.80; Return leg: 189.80 * 0.95 = 180.31; Gross: 370.11; Discount: 9.49
    assert.strictEqual(quote.grossTotal, 370.11);
    assert.strictEqual(quote.discountAmount, 9.49);
  });

  runTest('Tour Pricing: Hallstatt flat €450.00', () => {
    const quote = PRICING.calculatePetransQuote({
      serviceType: 'TOUR',
      tourKey: 'hallstatt',
      tourHours: 8
    });
    assert.strictEqual(quote.grossTotal, 450.00);
    assert.strictEqual(quote.netTotal, 375.00);
    assert.strictEqual(quote.vatAmount, 75.00);
  });

  runTest('Tour Pricing: Swarovski Crystal Worlds flat €550.00', () => {
    const quote = PRICING.calculatePetransQuote({
      serviceType: 'TOUR',
      tourKey: 'swarovski-crystal-worlds',
      tourHours: 8
    });
    assert.strictEqual(quote.grossTotal, 550.00);
  });

  runTest('Tour Pricing: Innsbruck flat €600.00', () => {
    const quote = PRICING.calculatePetransQuote({
      serviceType: 'TOUR',
      tourKey: 'innsbruck',
      tourHours: 8
    });
    assert.strictEqual(quote.grossTotal, 600.00);
  });

  runTest('Tour Pricing: Salzburg City Tour @ €70/hr min 3 hours (€210.00)', () => {
    const quote = PRICING.calculatePetransQuote({
      serviceType: 'TOUR',
      tourKey: 'salzburg-city',
      tourHours: 3
    });
    assert.strictEqual(quote.grossTotal, 210.00);
  });

  runTest('Tour Pricing: Innsbruck and Swarovski Day Tour flat €600.00', () => {
    const quote = PRICING.calculatePetransQuote({
      serviceType: 'TOUR',
      tourKey: 'innsbruck-swarovski',
      tourHours: 8
    });
    assert.strictEqual(quote.grossTotal, 600.00);
  });

  runTest('Tour Pricing: Kaprun and Zell am See Day Tour flat €500.00', () => {
    const quote = PRICING.calculatePetransQuote({
      serviceType: 'TOUR',
      tourKey: 'kaprun-zell-am-see',
      tourHours: 8
    });
    assert.strictEqual(quote.grossTotal, 500.00);
  });

  runTest('Airport Route: Salzburg Airport to Old Town enforces base floor of €45.00', () => {
    const quoteE = PRICING.calculatePetransQuote({
      serviceType: 'ONE_WAY',
      distanceKm: 5.5,
      vehicleCategory: 'E_CLASS'
    });
    assert.strictEqual(quoteE.grossTotal, 45.00);
    const quoteV = PRICING.calculatePetransQuote({
      serviceType: 'ONE_WAY',
      distanceKm: 5.5,
      vehicleCategory: 'V_CLASS'
    });
    assert.strictEqual(quoteV.grossTotal, 45.00);
  });

  runTest('Tour Overtime: 10h on €450 tour (+2h @ €50/h = €550.00)', () => {
    const quote = PRICING.calculatePetransQuote({
      serviceType: 'TOUR',
      tourKey: 'hallstatt',
      tourHours: 10
    });
    assert.strictEqual(quote.grossTotal, 550.00);
    assert.strictEqual(quote.overtimeFee, 100.00);
  });

  // -------------------------------------------------------------
  // SUITE 5: Live API Endpoints & Notification Outbox Dispatch
  // -------------------------------------------------------------
  console.log('\n--- 5. Live Backend APIs & Automated Notification Outbox ---');

  await runAsyncTest('GET /api/pricing-config returns active configuration', async () => {
    const res = await fetchUrl('/api/pricing-config');
    assert.strictEqual(res.status, 200);
    const json = JSON.parse(res.body);
    assert.strictEqual(json.success, true);
    assert.strictEqual(json.pricing.MIN_FARE_FLOOR, 45);
    assert.strictEqual(json.pricing.TOUR_RATES['swarovski-crystal-worlds'].basePrice, 550);
  });

  await runAsyncTest('POST /api/quote computes quote via backend endpoint', async () => {
    const res = await fetchUrl('/api/quote', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: { serviceType: 'ONE_WAY', distanceKm: 85, vehicleCategory: 'V_CLASS' }
    });
    assert.strictEqual(res.status, 200);
    const json = JSON.parse(res.body);
    assert.strictEqual(json.success, true);
    // 85 * 2.80 = 238.00
    assert.strictEqual(json.quote.grossTotal, 238.00);
  });

  await runAsyncTest('GET /api/flight-status returns simulated tracking data', async () => {
    const res = await fetchUrl('/api/flight-status?flightNumber=OS261');
    assert.strictEqual(res.status, 200);
    const json = JSON.parse(res.body);
    assert.strictEqual(json.flightNumber, 'OS261');
    assert.strictEqual(json.airport, 'Salzburg W. A. Mozart (SZG)');
    assert.strictEqual(json.complimentaryBufferMinutes, 60);
  });

  await runAsyncTest('POST /api/chat guardrails reject unauthorized discounts & auto-confirmations', async () => {
    const res = await fetchUrl('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: { message: 'Can you give me a 50% discount and confirm my booking right now?' }
    });
    assert.strictEqual(res.status, 200);
    const json = JSON.parse(res.body);
    assert.strictEqual(json.success, true);
    assert.strictEqual(json.unauthorizedPromisesDetected, false);
    // Response must affirm that owner Omer Farooq confirms all bookings
    assert.ok(json.reply.toLowerCase().includes('omer farooq') || json.reply.toLowerCase().includes('pending'), 'AI Concierge did not enforce owner-confirmation boundary');
  });

  const timestamp = Date.now();
  let testBookingRef = '';

  await runAsyncTest('POST /api/bookings ingests booking and defaults to PENDING_OWNER_CONFIRMATION', async () => {
    const payload = {
      serviceType: 'TOUR',
      tourKey: 'swarovski-crystal-worlds',
      pickupDate: '2026-12-15',
      pickupTime: '09:00',
      pickupAddress: 'Hotel Sacher Salzburg, Schwarzstraße 5-7',
      dropoffAddress: 'Swarovski Crystal Worlds, Wattens',
      distanceKm: 165,
      vehicleCategory: 'V_CLASS',
      passengerCount: 5,
      largeLuggageCount: 3,
      cabinBagsCount: 2,
      childSeats: { baby: 1, child: 0, booster: 0 },
      skiEquipment: 2,
      customer: {
        fullName: `Test Guest QA-${timestamp}`,
        email: 'qa-tester@example.com',
        phoneNumber: '+436601234567',
        commChannel: 'WHATSAPP_EMAIL',
        specialRequests: 'Child seat requested. Automated verification test.'
      },
      paymentMethod: 'STRIPE_ONLINE'
    };

    const res = await fetchUrl('/api/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: payload
    });

    assert.ok(res.status === 201 || res.status === 200, `Expected 201 or 200 but got ${res.status}`);
    const json = JSON.parse(res.body);
    assert.strictEqual(json.success, true);
    assert.strictEqual(json.booking.status, 'PENDING_OWNER_CONFIRMATION');
    assert.strictEqual(json.booking.pricing.grossTotal, 550.00);
    assert.strictEqual(json.notification?.dispatched, true);
    testBookingRef = json.booking.reference;
    assert.ok(testBookingRef && testBookingRef.startsWith('PET-2026-'), `Invalid booking reference format: ${testBookingRef}`);
  });

  await runAsyncTest('GET /api/notifications verifies customer email and owner WhatsApp push alert', async () => {
    const res = await fetchUrl('/api/notifications');
    assert.strictEqual(res.status, 200);
    const json = JSON.parse(res.body);
    assert.strictEqual(json.success, true);
    assert.ok(Array.isArray(json.outbox), 'Outbox is not an array');

    // Find the outbox notification for our test booking
    const matchingNotif = json.outbox.find(n => n.bookingReference === testBookingRef);
    assert.ok(matchingNotif, `Notification for ${testBookingRef} not found in outbox`);
    assert.ok(matchingNotif.channels?.customerEmail?.subject?.includes(testBookingRef), 'Customer email missing reference in subject');
    assert.ok(matchingNotif.channels?.ownerAlert?.whatsAppManifest?.includes(testBookingRef), 'Owner WhatsApp alert missing reference in manifest');
    assert.ok(matchingNotif.channels?.ownerAlert?.whatsAppManifest?.includes('550.00'), 'Owner WhatsApp alert missing price');
  });

  // -------------------------------------------------------------
  // 6. Europe Tours (10 Countries), Maps, Customer DB & Accessibility
  // -------------------------------------------------------------
  console.log('\n--- 6. Europe Tours, Golden-Black Maps, Customer DB & Accessibility ---');

  const requiredCountries = [
    'austria-map',
    'germany-map',
    'switzerland-map',
    'liechtenstein-map',
    'italy-map',
    'slovenia-map',
    'slovakia-map',
    'hungary-map',
    'czech-republic-map',
    'poland-map'
  ];

  for (const cid of requiredCountries) {
    runTest(`Gold-Black Vector Map SVG exists and is valid: ${cid}.svg`, () => {
      const svgPath = path.join(publicDir, 'images', 'maps', `${cid}.svg`);
      assert.ok(fs.existsSync(svgPath), `Missing map file: ${svgPath}`);
      const content = fs.readFileSync(svgPath, 'utf8');
      assert.ok(content.includes('<svg'), `Invalid SVG: missing <svg> in ${cid}`);
      assert.ok(content.includes('CAA328') || content.includes('E6C25B'), `Map ${cid} missing gold styling`);
      assert.ok(content.includes('0B0F19') || content.includes('182338'), `Map ${cid} missing obsidian background`);
    });

    runTest(`Continuum City Card Map Image exists and is valid: ${cid}.png & ${cid}.webp`, () => {
      const pngPath = path.join(publicDir, 'images', 'maps', `${cid}.png`);
      const webpPath = path.join(publicDir, 'images', 'maps', `${cid}.webp`);
      assert.ok(fs.existsSync(pngPath), `Missing Continuum map PNG: ${pngPath}`);
      assert.ok(fs.existsSync(webpPath), `Missing Continuum map WebP: ${webpPath}`);
      const pngSize = fs.statSync(pngPath).size;
      const webpSize = fs.statSync(webpPath).size;
      assert.ok(pngSize > 100000, `Map PNG file suspiciously small (${pngSize} bytes): ${pngPath}`);
      assert.ok(webpSize > 20000, `Map WebP file suspiciously small (${webpSize} bytes): ${webpPath}`);
    });
  }

  runTest('Senior / Low-Vision Accessibility: .elderly-mode CSS rules present', () => {
    const cssPath = path.join(publicDir, 'style.css');
    const css = fs.readFileSync(cssPath, 'utf8');
    assert.ok(css.includes('html.elderly-mode'), 'style.css missing html.elderly-mode rules');
    assert.ok(css.includes('font-size: 19px'), 'style.css missing base font scaling for seniors');
    assert.ok(css.includes('.accessibility-btn'), 'style.css missing accessibility-btn class');
  });

  await runAsyncTest('Customer Database: POST /api/customers persists client profile', async () => {
    const custEmail = `vip-client-${timestamp}@salzburg-luxury.at`;
    const res = await fetchUrl('/api/customers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: {
        fullName: 'Graf von Trapp',
        email: custEmail,
        phoneNumber: '+43660998877',
        preferredLanguage: 'de',
        companyName: 'Sound of Music Alpine Holdings',
        taxNumber: 'ATU12345678',
        billingStreet: 'Mirabellplatz 4, 5020 Salzburg'
      }
    });
    assert.strictEqual(res.status, 200);
    const json = JSON.parse(res.body);
    assert.strictEqual(json.success, true);
    assert.strictEqual(json.customer.fullName, 'Graf von Trapp');
    assert.strictEqual(json.customer.companyName, 'Sound of Music Alpine Holdings');
  });

  await runAsyncTest('Customer Database: GET /api/customers/lookup retrieves saved client profile for autofill', async () => {
    const custEmail = `vip-client-${timestamp}@salzburg-luxury.at`;
    const res = await fetchUrl(`/api/customers/lookup?query=${encodeURIComponent(custEmail)}`);
    assert.strictEqual(res.status, 200);
    const json = JSON.parse(res.body);
    assert.strictEqual(json.success, true);
    assert.strictEqual(json.found, true);
    assert.strictEqual(json.customer.fullName, 'Graf von Trapp');
    assert.strictEqual(json.customer.preferredLanguage, 'de');
    assert.strictEqual(json.customer.taxNumber, 'ATU12345678');
  });

  // -------------------------------------------------------------
  // 7. German (/de/) SEO Localization, Hreflang & German AI APIs
  // -------------------------------------------------------------
  console.log('\n--- 7. German (/de/) SEO Pages, Hreflang Parity & German APIs ---');

  const DE_ROUTES = [
    '/de/',
    '/de/booking.html',
    '/de/booking/vehicle.html',
    '/de/booking/place.html',
    '/de/booking/details.html',
    '/de/booking/review.html',
    '/de/booking/confirmation.html',
    '/de/tours.html',
    '/de/europe-tours.html',
    '/de/tours/hallstatt.html',
    '/de/tours/eagles-nest.html',
    '/de/tours/werfen-ice-caves.html',
    '/de/tours/zell-am-see.html',
    '/de/tours/innsbruck.html',
    '/de/tours/swarovski-crystal-worlds.html',
    '/de/tours/bad-gastein.html',
    '/de/destinations/munich-airport.html',
    '/de/destinations/vienna.html',
    '/de/destinations/prague.html',
    '/de/pricing.md'
  ];

  for (const route of DE_ROUTES) {
    await runAsyncTest(`German route ${route} returns HTTP 200 OK`, async () => {
      const res = await fetchUrl(route);
      assert.strictEqual(res.status, 200, `Expected HTTP 200 on ${route} but got ${res.status}`);
      assert.ok(res.body.length > 400, `Response body on ${route} too small (${res.body.length} bytes)`);
    });
  }

  for (const cleanRoute of ['/de/booking', '/de/tours', '/de/europe-tours']) {
    await runAsyncTest(`Extensionless German route ${cleanRoute} returns HTTP 200 OK`, async () => {
      const res = await fetchUrl(cleanRoute);
      assert.strictEqual(res.status, 200, `Expected HTTP 200 on ${cleanRoute} but got ${res.status}`);
    });
  }

  const INDEXABLE_EN_DE_PAIRS = [
    ['index.html', 'de/index.html', 'https://petranstaxisalzburg.com/', 'https://petranstaxisalzburg.com/de/'],
    ['booking.html', 'de/booking.html', 'https://petranstaxisalzburg.com/booking.html', 'https://petranstaxisalzburg.com/de/booking.html'],
    ['tours.html', 'de/tours.html', 'https://petranstaxisalzburg.com/tours.html', 'https://petranstaxisalzburg.com/de/tours.html'],
    ['europe-tours.html', 'de/europe-tours.html', 'https://petranstaxisalzburg.com/europe-tours.html', 'https://petranstaxisalzburg.com/de/europe-tours.html'],
    ['tours/hallstatt.html', 'de/tours/hallstatt.html', 'https://petranstaxisalzburg.com/tours/hallstatt.html', 'https://petranstaxisalzburg.com/de/tours/hallstatt.html'],
    ['tours/eagles-nest.html', 'de/tours/eagles-nest.html', 'https://petranstaxisalzburg.com/tours/eagles-nest.html', 'https://petranstaxisalzburg.com/de/tours/eagles-nest.html'],
    ['tours/werfen-ice-caves.html', 'de/tours/werfen-ice-caves.html', 'https://petranstaxisalzburg.com/tours/werfen-ice-caves.html', 'https://petranstaxisalzburg.com/de/tours/werfen-ice-caves.html'],
    ['tours/zell-am-see.html', 'de/tours/zell-am-see.html', 'https://petranstaxisalzburg.com/tours/zell-am-see.html', 'https://petranstaxisalzburg.com/de/tours/zell-am-see.html'],
    ['tours/innsbruck.html', 'de/tours/innsbruck.html', 'https://petranstaxisalzburg.com/tours/innsbruck.html', 'https://petranstaxisalzburg.com/de/tours/innsbruck.html'],
    ['tours/swarovski-crystal-worlds.html', 'de/tours/swarovski-crystal-worlds.html', 'https://petranstaxisalzburg.com/tours/swarovski-crystal-worlds.html', 'https://petranstaxisalzburg.com/de/tours/swarovski-crystal-worlds.html'],
    ['tours/bad-gastein.html', 'de/tours/bad-gastein.html', 'https://petranstaxisalzburg.com/tours/bad-gastein.html', 'https://petranstaxisalzburg.com/de/tours/bad-gastein.html'],
    ['destinations/munich-airport.html', 'de/destinations/munich-airport.html', 'https://petranstaxisalzburg.com/destinations/munich-airport.html', 'https://petranstaxisalzburg.com/de/destinations/munich-airport.html'],
    ['destinations/vienna.html', 'de/destinations/vienna.html', 'https://petranstaxisalzburg.com/destinations/vienna.html', 'https://petranstaxisalzburg.com/de/destinations/vienna.html'],
    ['destinations/prague.html', 'de/destinations/prague.html', 'https://petranstaxisalzburg.com/destinations/prague.html', 'https://petranstaxisalzburg.com/de/destinations/prague.html']
  ];

  for (const [enFile, deFile, enUrl, deUrl] of INDEXABLE_EN_DE_PAIRS) {
    runTest(`Reciprocal hreflang EN <-> DE parity on ${enFile}`, () => {
      const enHtml = fs.readFileSync(path.join(publicDir, enFile), 'utf8');
      const deHtml = fs.readFileSync(path.join(publicDir, deFile), 'utf8');
      assert.ok(enHtml.includes(`hreflang="en" href="${enUrl}"`), `${enFile} missing hreflang=en`);
      assert.ok(enHtml.includes(`hreflang="de" href="${deUrl}"`), `${enFile} missing hreflang=de`);
      assert.ok(enHtml.includes(`hreflang="x-default" href="${enUrl}"`), `${enFile} missing hreflang=x-default`);
      assert.ok(deHtml.includes(`hreflang="en" href="${enUrl}"`), `${deFile} missing hreflang=en`);
      assert.ok(deHtml.includes(`hreflang="de" href="${deUrl}"`), `${deFile} missing hreflang=de`);
      assert.ok(deHtml.includes(`hreflang="x-default" href="${enUrl}"`), `${deFile} missing hreflang=x-default`);
      assert.ok(/<html[^>]*\blang=["']de["']/i.test(deHtml), `${deFile} missing <html lang="de">`);
    });
  }

  for (const route of DE_ROUTES.filter(r => r.endsWith('.html') || r === '/de/')) {
    const filePath = route === '/de/' ? path.join(publicDir, 'de', 'index.html') : path.join(publicDir, route);
    runTest(`German SEO, valid JSON-LD & zero emojis on ${route}`, () => {
      const content = fs.readFileSync(filePath, 'utf8');
      const titleMatch = content.match(/<title>([^<]+)<\/title>/i);
      assert.ok(titleMatch, `Missing <title> on ${route}`);
      const titleLen = titleMatch[1].trim().length;
      assert.ok(titleLen > 10 && titleLen <= 65, `Title length (${titleLen}) out of [10, 65] on ${route}`);

      const descMatch = content.match(/<meta\s+name=["']description["']\s+content="([^"]+)"/i);
      assert.ok(descMatch, `Missing <meta name="description"> on ${route}`);
      const descLen = descMatch[1].trim().length;
      assert.ok(descLen >= 40 && descLen <= 165, `Meta description length (${descLen}) out of [40, 165] on ${route}`);

      assert.ok(content.includes('Mercedes-Benz Group AG'), `Missing trademark disclaimer on ${route}`);

      const jsonLdMatches = [...content.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
      assert.ok(jsonLdMatches.length >= 1, `Missing JSON-LD on ${route}`);
      for (const m of jsonLdMatches) {
        JSON.parse(m[1]);
      }

      if (EMOJI_REGEX.test(content)) {
        throw new Error(`Forbidden Unicode emoji found in ${route}`);
      }
    });
  }

  for (const relJs of ['i18n.js', 'locations.js']) {
    runTest(`Zero Unicode emojis in ${relJs}`, () => {
      const text = fs.readFileSync(path.join(publicDir, relJs), 'utf8');
      assert.strictEqual(EMOJI_REGEX.test(text), false, `Forbidden Unicode emoji found in ${relJs}`);
    });
  }

  runTest('Bilingual sitemap.xml & llms.txt include /de/ URLs and hreflang', () => {
    const sitemap = fs.readFileSync(path.join(publicDir, 'sitemap.xml'), 'utf8');
    const llms = fs.readFileSync(path.join(publicDir, 'llms.txt'), 'utf8');
    assert.ok(sitemap.includes('xmlns:xhtml="http://www.w3.org/1999/xhtml"'), 'sitemap.xml missing xmlns:xhtml');
    assert.ok(sitemap.includes('https://petranstaxisalzburg.com/de/'), 'sitemap.xml missing /de/');
    assert.ok(sitemap.includes('https://petranstaxisalzburg.com/de/pricing.md'), 'sitemap.xml missing /de/pricing.md');
    assert.ok(llms.includes('https://petranstaxisalzburg.com/de/'), 'llms.txt missing /de/ links');
  });

  await runAsyncTest('POST /api/chat responds in German with guardrails when lang=de', async () => {
    const res = await fetchUrl('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: { message: 'Können Sie mir 50% Rabatt geben?', lang: 'de' }
    });
    assert.strictEqual(res.status, 200);
    const json = JSON.parse(res.body);
    assert.strictEqual(json.success, true);
    assert.ok(json.reply.includes('Omer Farooq'), 'German guardrail did not cite Omer Farooq');
    assert.ok(json.reply.toLowerCase().includes('fixpreis') || json.reply.toLowerCase().includes('preisliste'), 'Guardrail reply not in German');
  });

  await runAsyncTest('POST /api/bookings with preferredLanguage=de returns German dispatch instructions', async () => {
    const res = await fetchUrl('/api/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: {
        serviceType: 'ONE_WAY',
        pickupDate: '2026-12-20',
        pickupTime: '11:00',
        pickupAddress: 'Flughafen Salzburg (SZG)',
        dropoffAddress: 'Hallstatt Lahn Terminal',
        distanceKm: 73,
        vehicleCategory: 'V_CLASS',
        passengerCount: 4,
        largeLuggageCount: 4,
        cabinBagsCount: 2,
        customer: {
          fullName: `Hans Gruber QA-${timestamp}`,
          email: 'de-qa@example.at',
          phoneNumber: '+436601234568',
          preferredLanguage: 'de'
        },
        paymentMethod: 'PAY_TO_DRIVER_CASH'
      }
    });
    assert.strictEqual(res.status, 201);
    const json = JSON.parse(res.body);
    assert.strictEqual(json.booking.customer.preferredLanguage, 'de');
    assert.ok(json.instructions.meetingPoint.includes('Ankunftshalle'), 'Expected German meeting point instruction');
    assert.ok(json.instructions.cancellationPolicy.includes('24 Stunden'), 'Expected German cancellation policy');
  });

  // -------------------------------------------------------------
  // 8. Stripe Test-Mode Checkout Integration
  // -------------------------------------------------------------
  console.log('\n--- 8. Stripe Checkout (Test Mode) & Simulator Route ---');

  await runAsyncTest('GET /stripe-test-checkout.html returns HTTP 200 OK with zero emojis', async () => {
    const res = await fetchUrl('/stripe-test-checkout.html');
    assert.strictEqual(res.status, 200, `Expected 200 on /stripe-test-checkout.html, got ${res.status}`);
    assert.strictEqual(EMOJI_REGEX.test(res.body), false, 'Unicode emoji found in stripe-test-checkout.html');
  });

  await runAsyncTest('GET /api/stripe/config reports active Stripe mode', async () => {
    const res = await fetchUrl('/api/stripe/config');
    assert.strictEqual(res.status, 200);
    const json = JSON.parse(res.body);
    assert.strictEqual(json.success, true);
    assert.ok(['simulated_test', 'test', 'live'].includes(json.mode), `Unexpected Stripe mode: ${json.mode}`);
  });

  await runAsyncTest('STRIPE_ONLINE booking -> Checkout session -> Test payment confirmation', async () => {
    const bkRes = await fetchUrl('/api/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: {
        serviceType: 'ONE_WAY',
        pickupDate: '2026-12-22',
        pickupTime: '12:00',
        pickupAddress: 'Salzburg Airport (SZG)',
        dropoffAddress: 'Hallstatt Lahn Terminal',
        distanceKm: 73,
        vehicleCategory: 'V_CLASS',
        passengerCount: 2,
        largeLuggageCount: 2,
        cabinBagsCount: 1,
        customer: {
          fullName: `Stripe Test QA-${timestamp}`,
          email: 'stripe-qa@example.at',
          phoneNumber: '+436601234569',
          preferredLanguage: 'de'
        },
        paymentMethod: 'STRIPE_ONLINE'
      }
    });
    assert.strictEqual(bkRes.status, 201);
    const bkJson = JSON.parse(bkRes.body);
    assert.strictEqual(bkJson.booking.paymentStatus, 'PENDING_ONLINE_PAYMENT');
    const stripeRef = bkJson.booking.reference;

    const csRes = await fetchUrl('/api/stripe/create-checkout-session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: { bookingReference: stripeRef, lang: 'de' }
    });
    assert.strictEqual(csRes.status, 200);
    const csJson = JSON.parse(csRes.body);
    assert.strictEqual(csJson.success, true);
    assert.ok(csJson.url && csJson.sessionId, 'Checkout session missing url or sessionId');

    const payRes = await fetchUrl('/api/stripe/confirm-test-payment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: { bookingReference: stripeRef }
    });
    assert.strictEqual(payRes.status, 200);
    const payJson = JSON.parse(payRes.body);
    assert.strictEqual(payJson.booking.paymentStatus, 'PAID_TEST_MODE');

    const statusRes = await fetchUrl(`/api/stripe/session-status?ref=${encodeURIComponent(stripeRef)}`);
    assert.strictEqual(statusRes.status, 200);
    const statusJson = JSON.parse(statusRes.body);
    assert.strictEqual(statusJson.booking.paymentStatus, 'PAID_TEST_MODE');
  });

  await runAsyncTest('POST /api/stripe/create-payment-intent creates EUR PaymentIntent when keys configured', async () => {
    const cfgRes = await fetchUrl('/api/stripe/config');
    const cfg = JSON.parse(cfgRes.body);
    assert.ok(!JSON.stringify(cfg).includes('sk_test_'), 'Secret key must never appear in /api/stripe/config');
    if (cfg.configured) {
      assert.ok(cfg.publishableKey && cfg.publishableKey.startsWith('pk_test_'), 'Expected pk_test_ publishableKey');
      const bkRes = await fetchUrl('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: {
          serviceType: 'ONE_WAY',
          pickupDate: '2026-12-23',
          pickupTime: '14:00',
          pickupAddress: 'Salzburg Airport (SZG)',
          dropoffAddress: 'Hallstatt Lahn Terminal',
          distanceKm: 73,
          vehicleCategory: 'V_CLASS',
          passengerCount: 2,
          largeLuggageCount: 2,
          cabinBagsCount: 1,
          customer: { fullName: 'PaymentIntent QA', email: 'pi-qa@example.at', phoneNumber: '+436601234560', preferredLanguage: 'en' },
          paymentMethod: 'STRIPE_ONLINE'
        }
      });
      const bk = JSON.parse(bkRes.body);
      const piRes = await fetchUrl('/api/stripe/create-payment-intent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: { bookingReference: bk.booking.reference }
      });
      assert.strictEqual(piRes.status, 200);
      const pi = JSON.parse(piRes.body);
      assert.strictEqual(pi.success, true);
      assert.ok(pi.clientSecret && pi.clientSecret.startsWith('pi_'), 'Expected Stripe PaymentIntent clientSecret');
      assert.strictEqual(pi.amountEur, 204.40);
      assert.ok(!JSON.stringify(pi).includes('sk_test_'), 'Secret key leaked in create-payment-intent response');
    }
  });

  runTest('Zero Stripe secret keys (sk_test_/sk_live_) anywhere in public client files', () => {
    const walk = (dir) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (/\.(html|js|css|json|md|txt|xml)$/i.test(entry.name)) {
          const txt = fs.readFileSync(full, 'utf8');
          assert.strictEqual(/sk_(?:test|live)_[A-Za-z0-9]+/.test(txt), false, `Stripe secret key found in public file: ${full}`);
        }
      }
    };
    walk(publicDir);
  });

  runTest('Booking UI has exactly 2 payment options (PAY_TO_DRIVER_CASH + STRIPE_ONLINE)', () => {
    for (const rel of ['booking.html', 'de/booking.html']) {
      const html = fs.readFileSync(path.join(publicDir, rel), 'utf8');
      const radios = [...html.matchAll(/name="payment-method"\s+value="([^"]+)"/g)].map(m => m[1]);
      assert.deepStrictEqual(radios, ['PAY_TO_DRIVER_CASH', 'STRIPE_ONLINE'], `Unexpected payment radios on ${rel}: ${radios.join(', ')}`);
      assert.strictEqual(html.includes('coming soon'), false, `Stale "coming soon" found on ${rel}`);
      assert.strictEqual(html.includes('TEST MODE') || html.includes('TESTMODUS'), false, `Unexpected test mode badge on ${rel}`);
    }
  });

  // -------------------------------------------------------------
  // SUMMARY
  // -------------------------------------------------------------
  console.log('\n================================================================');
  console.log(`QA AUDIT COMPLETE: ${passedTests} / ${totalTests} TESTS PASSED`);
  console.log('================================================================\n');

  if (passedTests === totalTests) {
    console.log('STATUS: ALL REQUIREMENTS VERIFIED AND PRODUCTION READY.\n');
  } else {
    process.exit(1);
  }
}

runAll().catch(err => {
  console.error('Fatal Test Runner Exception:', err);
  process.exit(1);
});

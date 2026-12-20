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

    req.on('error', error => reject(new Error(`${reqOptions.method} ${url.pathname} failed: ${error.message}`)));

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
  console.log('PETRANS local smoke and regression suite');
  console.log('================================================================\n');

  // -------------------------------------------------------------
  // SUITE 1: Canonical Routes HTTP 200 OK
  // -------------------------------------------------------------
  console.log('--- 1. Canonical Routes & HTTP Status ---');
  for (const prefix of ['', '/de']) {
    for (const step of ['vehicle','place','details','review']) {
      const route = prefix + '/booking/' + step + '.html';
      await runAsyncTest('Redirect ' + route + ' to three-step checkout', async () => {
        const response = await fetchUrl(route);
        assert.strictEqual(response.status, 302);
        assert.strictEqual(response.headers.location, prefix + '/booking.html');
      });
    }
  }
  for (const route of CANONICAL_ROUTES) {
    await runAsyncTest(`Route ${route} returns HTTP 200 OK`, async () => {
      const res = await fetchUrl(route);
      assert.strictEqual(res.status, 200, `Expected HTTP 200 but got ${res.status} on ${route}`);
      assert.ok(res.body.length > 500, `Response body on ${route} too small (${res.body.length} bytes)`);
    });
  }

  runTest('Homepage fleet descriptions include the approved Renault vehicle', () => {
    const enHome = fs.readFileSync(path.join(__dirname, '../public/index.html'), 'utf8');
    const deHome = fs.readFileSync(path.join(__dirname, '../public/de/index.html'), 'utf8');
    assert.match(enHome, /Mercedes-Benz &amp; Renault Fleet/);
    assert.match(deHome, /Mercedes-Benz &amp; Renault Flotte/);
    assert.doesNotMatch(enHome, /Exclusively Mercedes-Benz Fleet/);
    assert.doesNotMatch(deHome, /Exklusive Mercedes-Benz Flotte/);
    assert.match(enHome, /Flight Number Checked Manually/);
    assert.match(deHome, /Flugnummer wird manuell geprüft/);
    assert.doesNotMatch(enHome, /Active Live Tracking/);
    assert.doesNotMatch(deHome, /Aktive Live-Flugverfolgung|Flugzeit-Synchronisation in Echtzeit/);
  });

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

  runTest('Long-distance fare: Vienna 300 km uses the approved per-km rate throughout', () => {
    const quote = PRICING.calculatePetransQuote({
      serviceType: 'ONE_WAY',
      distanceKm: 300,
      vehicleCategory: 'V_CLASS'
    });
    // 300 * €2.80 = €840.00; no degressive rate is authorized.
    assert.strictEqual(quote.grossTotal, 840.00);
    assert.strictEqual(quote.appliedRules.some(r => r.includes('Long Distance Degressive Rate')), false);
  });

  runTest('Return Trip Discount: 5% off the full round-trip fare', () => {
    const quote = PRICING.calculatePetransQuote({
      serviceType: 'RETURN',
      distanceKm: 73,
      vehicleCategory: 'VITO'
    });
    // (73 * €2.60) * 2 * 0.95 = €360.62.
    assert.strictEqual(quote.grossTotal, 360.62);
    assert.strictEqual(quote.discountAmount, 18.98);
  });

  runTest('Return stops are charged once before return and cash discounts', () => {
    const quote = PRICING.calculatePetransQuote({
      serviceType: 'RETURN', distanceKm: 82, vehicleCategory: 'V_CLASS',
      intermediateStopsCount: 3, paymentMethod: 'PAY_TO_DRIVER_CASH'
    });
    // (€229.60 * 2 + €60) * 0.95 * 0.95, rounded half up at each stage.
    assert.strictEqual(quote.grossTotal, 468.58);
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

  runTest('City Tour: 4 hours costs €280.00', () => {
    const quote = PRICING.calculatePetransQuote({ serviceType: 'TOUR', tourKey: 'salzburg-city', tourHours: 4 });
    assert.strictEqual(quote.grossTotal, 280.00);
  });

  runTest('City Tour: 8 hours costs €560.00', () => {
    const quote = PRICING.calculatePetransQuote({ serviceType: 'TOUR', tourKey: 'salzburg-city', tourHours: 8 });
    assert.strictEqual(quote.grossTotal, 560.00);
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

  await runAsyncTest('Flight status cannot simulate a provider result', async () => {
    const res = await fetchUrl('/api/flight-status?flightNumber=OS261');
    assert.strictEqual(res.status, 503);
    assert.strictEqual(JSON.parse(res.body).success, false);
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
    assert.ok(json.reply.toLowerCase().includes('omar farooq') || json.reply.toLowerCase().includes('pending'), 'AI Concierge did not enforce owner-confirmation boundary');
  });

  await runAsyncTest('AI distinguishes a Hallstatt transfer from the flat-price Hallstatt tour', async () => {
    const transferRes = await fetchUrl('/api/chat', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: { message: 'We are 4 passengers travelling from Salzburg Airport to Hallstatt. Which vehicle fits us, and what is the fare?' }
    });
    assert.strictEqual(transferRes.status, 200);
    const transfer = JSON.parse(transferRes.body);
    assert.strictEqual(transfer.provider, 'fallback');
    assert.strictEqual(transfer.bookingPassengers, 4);
    assert.strictEqual(transfer.bookingTour, null);
    assert.match(transfer.reply, /V-Class.*Vito.*Renault/i);
    assert.ok(/Calculated one-way route .*\d+(?:\.\d+)? km.*€/.test(transfer.reply) || /could not verify the route.*booking form/i.test(transfer.reply),
      'Transfer response must show a routed fare or a clear form fallback');
    assert.doesNotMatch(transfer.reply, /tour|€450/i);
    assert.ok(!transfer.cards.some(card => card.type === 'tour'));

    const germanRes = await fetchUrl('/api/chat', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: { lang: 'de', message: 'Wir sind 4 Personen und möchten einen Transfer vom Flughafen Salzburg nach Hallstatt, keine Tour. Welche Fahrzeuge passen und wie hoch ist der Preis?' }
    });
    const german = JSON.parse(germanRes.body);
    assert.strictEqual(germanRes.status, 200);
    assert.ok(/berechnete einfache Route .*\d+(?:[.,]\d+)? km.*€/i.test(german.reply) || /Route gerade nicht verlässlich berechnen.*Buchungsformular/i.test(german.reply),
      'German transfer response must show a routed fare or a clear form fallback');
    assert.match(german.reply, /V-Class.*Vito.*Renault/i);
    assert.doesNotMatch(german.reply, /Tagestour|€450/i);

    const tourRes = await fetchUrl('/api/chat', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: { message: 'I want the 8-hour Hallstatt tour for 4 passengers' }
    });
    const tour = JSON.parse(tourRes.body);
    assert.strictEqual(tourRes.status, 200);
    assert.strictEqual(tour.bookingTour, 'hallstatt');
    assert.match(tour.reply, /€450/);
    assert.ok(tour.cards.some(card => card.type === 'tour'));
  });

  await runAsyncTest('POST /api/bookings rejects incomplete booking without writing it', async () => {
    const res = await fetchUrl('/api/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: { serviceType: 'TOUR', paymentMethod: 'PAY_TO_DRIVER_CASH' }
    });
    assert.strictEqual(res.status, 422);
    const json = JSON.parse(res.body);
    assert.strictEqual(json.success, false);
    assert.strictEqual(json.error, 'Check your booking details.');
  });

  await runAsyncTest('Booking list and notification endpoints reject unauthenticated dashboard access', async () => {
    const res = await fetchUrl('/api/bookings');
    assert.strictEqual(res.status, 403);
    const notifications = await fetchUrl('/api/notifications');
    assert.strictEqual(notifications.status, 403);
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

  await runAsyncTest('Customer CRM endpoints reject unauthenticated access', async () => {
    const read = await fetchUrl('/api/customers/lookup?query=test%40example.com');
    assert.strictEqual(read.status, 403);
    const write = await fetchUrl('/api/customers', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: {}
    });
    assert.strictEqual(write.status, 403);
  });

  // -------------------------------------------------------------
  // 7. German (/de/) SEO Localization, Hreflang & German AI APIs
  // -------------------------------------------------------------
  console.log('\n--- 7. German (/de/) SEO Pages, Hreflang Parity & German APIs ---');

  const DE_ROUTES = [
    '/de/',
    '/de/booking.html',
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
    assert.ok(json.reply.includes('Omar Farooq'), 'German guardrail did not cite Omar Farooq');
    assert.ok(json.reply.toLowerCase().includes('fixpreis') || json.reply.toLowerCase().includes('preisliste'), 'Guardrail reply not in German');
  });

  await runAsyncTest('POST /api/bookings rejects incomplete German-language booking data', async () => {
    const res = await fetchUrl('/api/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: { serviceType: 'ONE_WAY', paymentMethod: 'PAY_TO_DRIVER_CASH', customer: { preferredLanguage: 'de' } }
    });
    assert.strictEqual(res.status, 422);
    const json = JSON.parse(res.body);
    assert.strictEqual(json.success, false);
    assert.strictEqual(json.error, 'Check your booking details.');
  });

  // -------------------------------------------------------------
  // 8. Stripe Test-Mode Checkout Integration
  // -------------------------------------------------------------
  console.log('\n--- 8. Stripe Checkout (Test Mode) & Simulator Route ---');

  await runAsyncTest('Simulator and legacy PaymentIntent creation are retired; hosted Checkout fails explicitly when unavailable', async () => {
    for (const route of ['/stripe-test-checkout.html','/api/stripe/confirm-test-payment',
      '/api/stripe/create-payment-intent']) {
      const method = route.includes('/api/') ? 'POST' : 'GET';
      const request = { method, headers:{'Content-Type':'application/json'} };
      if (method === 'POST') request.body = {};
      const res = await fetchUrl(route,request);
      assert.strictEqual(res.status,410,route);
    }
    assert.strictEqual((await fetchUrl('/api/stripe/session-status')).status,404);
    const checkout = await fetchUrl('/api/stripe/create-checkout-session',{
      method:'POST',headers:{'Content-Type':'application/json'},body:{}});
    assert.ok([404,503].includes(checkout.status),String(checkout.status));
  });

  await runAsyncTest('GET /api/stripe/config reports mode without exposing a publishable key', async () => {
    const res = await fetchUrl('/api/stripe/config');
    assert.strictEqual(res.status,200);
    const json = JSON.parse(res.body);
    assert.strictEqual(json.success,true);
    assert.ok(['unconfigured','test'].includes(json.mode));
    assert.strictEqual(Object.hasOwn(json,'publishableKey'),false);
    assert.doesNotMatch(JSON.stringify(json),/sk_(?:test|live)_/);
  });

  if (process.env.PETRANS_TEST_CHECKOUT === 'true') {
    await runAsyncTest('Create a test-only EUR hosted Checkout Session from the server quote', async () => {
      assert.ok(['127.0.0.1','localhost'].includes(new URL(BASE_URL).hostname));
      const cfg = JSON.parse((await fetchUrl('/api/stripe/config')).body);
      assert.ok(cfg.configured && cfg.mode === 'test');
      const bkRes = await fetchUrl('/api/bookings', {
        method:'POST',headers:{'Content-Type':'application/json'},body:{
          requestId:require('node:crypto').randomUUID(),serviceType:'TOUR',tourKey:'salzburg-city',tourHours:3,
          pickupDateTime:'2099-05-12T11:45:00',pickupAddress:'Salzburg Central Train Station (Hbf)',
          pickupLoc:{lat:47.8131,lng:13.0450},dropoffAddress:'Salzburg City Tour',flightNumber:'',
          vehicleCategory:'V_CLASS',passengerCount:2,expectedCents:21000,paymentMethod:'STRIPE_ONLINE',
          customer:{fullName:'Test User',email:'test@example.com',phoneNumber:'+43 660 000 0000'}
        }
      });
      assert.strictEqual(bkRes.status,201);
      const {booking}=JSON.parse(bkRes.body);
      assert.strictEqual(booking.paymentStatus,'PENDING_ONLINE_PAYMENT');
      const checkout=await fetchUrl('/api/stripe/create-checkout-session',{
        method:'POST',headers:{'Content-Type':'application/json','X-Booking-Token':booking.id},
        body:{bookingReference:booking.reference,expectedCents:21000,language:'en'}
      });
      assert.strictEqual(checkout.status,200,checkout.body);
      const session=JSON.parse(checkout.body);
      assert.strictEqual(session.mode,'test');
      assert.strictEqual(session.amountEur,210);
      assert.ok(session.sessionId.startsWith('cs_test_'));
      assert.ok(new URL(session.url).hostname.endsWith('stripe.com'));
      assert.doesNotMatch(checkout.body,/sk_(?:test|live)_/);
      const status=await fetchUrl('/api/stripe/session-status?ref='+encodeURIComponent(booking.reference)+
        '&session_id='+encodeURIComponent(session.sessionId),{headers:{'X-Booking-Token':booking.id}});
      assert.strictEqual(status.status,200,status.body);
      assert.strictEqual(JSON.parse(status.body).status,'open');
      assert.strictEqual((await require('../booking-store').find(booking.reference)).paymentStatus,'PENDING_ONLINE_PAYMENT');
    });
  } else {
    console.log('  SKIP provider Checkout. Requires an isolated local test Stripe sandbox and PETRANS_TEST_CHECKOUT=true.');
  }

  runTest('Zero Stripe secret keys anywhere in public client files', () => {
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
    console.log('STATUS: Local smoke checks passed; deployment and production readiness remain separately unverified.\n');
  } else {
    process.exit(1);
  }
}

runAll().catch(err => {
  console.error('Fatal Test Runner Exception:', err);
  process.exit(1);
});

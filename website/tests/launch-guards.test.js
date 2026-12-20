// Isolated fixtures. No provider calls, customer data or external notifications.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

test('root Vercel deployment routes the Express product, not a framework build', () => {
  const config = JSON.parse(fs.readFileSync(path.join(__dirname,'../../vercel.json'),'utf8'));
  assert.equal(config.framework,null);
  assert.ok(config.builds.some(build => build.src === 'website/server.js' && build.use === '@vercel/node'));
  assert.equal(config.routes.at(-1).dest,'website/server.js');
});

test('AI chat language follows Hindi and Urdu script while preserving English and German UI defaults', () => {
  const vm = require('node:vm');
  const source = fs.readFileSync(path.join(__dirname,'../public/i18n.js'),'utf8');
  const context = vm.createContext({
    window: { location: { pathname: '/' } },
    document: { documentElement: { lang: 'en' } },
    localStorage: { setItem() {} }
  });
  vm.runInContext(source, context);
  const detect = context.window.PETRANS_I18N.detectChatLanguage;
  assert.equal(detect('मुझे Salzburg से Hallstatt जाना है', 'en'), 'hi');
  assert.equal(detect('مجھے سالزبرگ سے ہالشتات جانا ہے', 'en'), 'ur');
  assert.equal(detect('Ich möchte nach Hallstatt fahren', 'de'), 'de');
  assert.equal(detect('I need a taxi to Hallstatt', 'de'), 'de');
  assert.equal(detect('', 'unexpected'), 'en');
  for (const file of ['../public/app.js','../public/booking.js']) {
    assert.match(fs.readFileSync(path.join(__dirname,file),'utf8'),/detectChatLanguage\(message, fallbackLang\)|detectChatLanguage\(displayText \|\| message, window\.PETRANS_I18N\.getLang\(\)\)/);
  }
  const server = fs.readFileSync(path.join(__dirname,'../server.js'),'utf8');
  assert.match(server,/कृपया बुकिंग फ़ॉर्म/);
  assert.match(server,/براہ کرم بکنگ فارم/);
  for (const nativeText of ['लक्ज़री वैन','V-Class चुनें','میں Mercedes-Benz V-Class منتخب کرتا ہوں','زیادہ سے زیادہ 6 مسافر',"Hallstatt (€${tourFare('hallstatt',8)})"]) {
    assert.ok(server.includes(nativeText),`localized AI choice text missing: ${nativeText}`);
  }
  const app = fs.readFileSync(path.join(__dirname,'../public/app.js'),'utf8');
  assert.match(app,/card\.actionDisplayValue \|\| card\.actionLabel/);
  assert.match(app,/qr\.displayLabel \|\| qr\.label/);
  assert.match(app,/detectChatLanguage\(displayText \|\| message/);
});

test('mobile chat toggle announces its open state so the booking overlap guard reveals it',()=>{
  for(const file of ['../public/index.html','../public/de/index.html'])
    assert.match(fs.readFileSync(path.join(__dirname,file),'utf8'),/id="ai-chat-toggle"[^>]*aria-expanded="false"/);
  const app=fs.readFileSync(path.join(__dirname,'../public/app.js'),'utf8');
  assert.match(app,/const isOpen = !chatWindow\.classList\.toggle\('hidden'\);\s*chatToggle\.setAttribute\('aria-expanded', String\(isOpen\)\)/);
  assert.match(app,/chatClose\.addEventListener\('click',[\s\S]{0,180}chatToggle\?\.setAttribute\('aria-expanded', 'false'\)/);
  assert.match(app,/const chatOpen = chatToggle\?\.getAttribute\('aria-expanded'\) === 'true'/);
});

test('English and German homepages do not expose a synthetic booking confirmation', () => {
  for (const file of ['../public/index.html','../public/de/index.html']) {
    const html=fs.readFileSync(path.join(__dirname,file),'utf8');
    assert.doesNotMatch(html,/booking-modal|PET-2026-XXXX|204\.40/);
  }
});

test('Vienna wall times resolve to UTC only when unambiguous', () => {
  const clock = require('../public/vienna-time');
  for (const [local, utc] of [
    ['2027-01-01T00:15:00','2026-12-31T23:15:00.000Z'],
    ['2027-03-28T01:59:00','2027-03-28T00:59:00.000Z'],
    ['2027-03-28T03:00:00','2027-03-28T01:00:00.000Z'],
    ['2027-10-31T03:00:00','2027-10-31T02:00:00.000Z']
  ]) {
    assert.equal(clock.toUtc(local), utc);
    assert.equal(clock.wallTime(new Date(utc)), local);
  }
  for (const local of ['2027-03-28T02:30:00','2027-10-31T02:30:00','2027-02-30T05:15:00','',null]) {
    assert.equal(clock.toUtc(local), null);
  }
});

test('booking and payment guards with signed local fixtures', async t => {
  for (const key of Object.keys(process.env)) {
    if (/STRIPE|VERCEL|NOTIFICATION|GROQ|AI_BOOKING|UPSTASH|BREVO|MARKETING|RESEND|OWNER_API|PUBLIC_INDEXING/.test(key)) delete process.env[key];
  }
  process.env.NODE_ENV = 'test';
  process.env.PETRANS_BOOKING_STORE = 'legacy';
  delete process.env.PETRANS_LIVE_MODE;
  process.env.PETRANS_DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(),'petrans-guards-'));
  process.env.ENABLE_PAYMENT_SIMULATOR = 'true';
  const privateMarker = 'PRIVATE_FIXTURE_CUSTOMER_TEXT';
  const customerFile = path.join(process.env.PETRANS_DATA_DIR,'customers.json');
  const outboxFile = path.join(process.env.PETRANS_DATA_DIR,'notifications.json');
  fs.writeFileSync(customerFile,privateMarker);
  fs.writeFileSync(outboxFile,privateMarker);
  const capturedWarnings = [];
  const originalWarn = console.warn;
  let app;
  try {
    console.warn = (...args) => capturedWarnings.push(args.join(' '));
    app = require('../server');
    assert.throws(()=>require('../notifications').loadOutbox(),/Notification outbox unavailable/);
  } finally {
    console.warn = originalWarn;
  }
  assert.ok(capturedWarnings.some(line => line.includes('Could not load customers')));
  assert.ok(capturedWarnings.some(line => line.includes('Could not read outbox')));
  assert.ok(capturedWarnings.every(line => !line.includes(privateMarker)));
  // Restore the isolated fixtures only. Real corrupt stores are never modified by this test.
  fs.writeFileSync(outboxFile,'[]');
  const records = require('../booking-store');
  const server = app.listen(0,'127.0.0.1');
  await require('node:events').once(server,'listening');
  t.after(() => server.close());
  const base = 'http://127.0.0.1:' + server.address().port;
  let isolatedClient = 1;
  const post = (route, data, headers={}) => fetch(base + route, {
    method:'POST', headers:{'Content-Type':'application/json','X-Forwarded-For':headers['X-Forwarded-For'] || `198.51.100.${isolatedClient++}`,...headers}, body:JSON.stringify(data)
  });
  const quoteRequest = {serviceType:'ONE_WAY',vehicleCategory:'V_CLASS',distanceKm:82};
  const calculator = require('../pricing-config').calculatePetransQuote;
  await t.test('disabled account booking rejects before validation or storage',async()=>{
    const previous=process.env.PETRANS_ACCOUNTS_ENABLED;
    process.env.PETRANS_ACCOUNTS_ENABLED='false';
    try{
      const before=await records.list();
      const response=await post('/api/bookings',{}, {Authorization:'Bearer synthetic-fixture'});
      assert.equal(response.status,503);
      assert.equal((await response.json()).code,'ACCOUNT_UNAVAILABLE');
      assert.deepEqual(await records.list(),before);
    }finally{
      if(previous===undefined)delete process.env.PETRANS_ACCOUNTS_ENABLED;
      else process.env.PETRANS_ACCOUNTS_ENABLED=previous;
    }
  });
  await t.test('unconfigured recovery endpoint cannot query or dispatch a job',async()=>{
    const before=await records.list();
    const response=await fetch(base+'/api/internal/notifications/retry');
    assert.equal(response.status,503);assert.equal((await response.json()).success,false);
    assert.deepEqual(await records.list(),before);
  });
  await t.test('public chat rate limit is shared through Upstash across function instances',async()=>{
    const keys=['UPSTASH_REDIS_REST_URL','UPSTASH_REDIS_REST_TOKEN'];
    const previous=Object.fromEntries(keys.map(key=>[key,process.env[key]]));
    const originalFetch=global.fetch;const counts=new Map();const requests=[];
    process.env.UPSTASH_REDIS_REST_URL='https://qa-ratelimit.example.test';
    process.env.UPSTASH_REDIS_REST_TOKEN='fixture-shared-ratelimit-token';
    global.fetch=async(input,options)=>{
      const url=new URL(String(input));
      if(url.hostname!=='qa-ratelimit.example.test')return originalFetch(input,options);
      const command=JSON.parse(options.body);requests.push({command,headers:options.headers});
      const key=command[3];const count=(counts.get(key)||0)+1;counts.set(key,count);
      return {ok:true,json:async()=>({result:count})};
    };
    try{
      const identity='198.51.100.88';
      for(let attempt=0;attempt<20;attempt++)assert.equal((await post('/api/chat',{message:'Hello',lang:'en'},{'X-Forwarded-For':identity})).status,200);
      assert.equal((await post('/api/chat',{message:'Hello',lang:'en'},{'X-Forwarded-For':identity})).status,429);
      assert.equal(counts.size,1);assert.equal(requests.length,21);
      assert.ok(requests.every(row=>row.command[0]==='EVAL'&&row.command[3]));
      assert.ok(requests.every(row=>!JSON.stringify(row.command).includes(identity)));
    }finally{
      global.fetch=originalFetch;
      for(const [key,value]of Object.entries(previous)){if(value===undefined)delete process.env[key];else process.env[key]=value;}
    }
  });
  await t.test('legacy helpers share the approved calculator', () => {
    const vm = require('node:vm');
    const source = fs.readFileSync(path.join(__dirname,'../public/app.js'),'utf8');
    const start = source.indexOf('function calculateClientPrice(');
    const end = source.indexOf('// Update Hero Calculator display',start);
    const context = vm.createContext({window:{calculatePetransQuote:calculator},document:{getElementById:()=>null},
      appState:{paymentMethod:'PAY_TO_DRIVER_CASH'}});
    vm.runInContext(source.slice(start,end),context);
    assert.equal(vm.runInContext("calculateClientPrice('RETURN',82,3,'V_CLASS','hallstatt',8).grossTotal",context),468.58);
    assert.equal(vm.runInContext("calculateClientPrice('ONE_WAY',380,0,'V_CLASS','hallstatt',8).grossTotal",context),1010.80);
    const legacy = fs.readFileSync(path.join(__dirname,'../public/booking/booking-state.js'),'utf8');
    const method = legacy.slice(legacy.indexOf('  calculateQuote()'),legacy.indexOf('  getUrlParams()'));
    const legacyContext = vm.createContext({window:{calculatePetransQuote:calculator},
      VEHICLES_DB:{V_CLASS:{name:'V-Class'}},TOURS_DB:{}});
    vm.runInContext('const helper = {' + method + '}; helper.state = {serviceType:"RETURN",distanceKm:82,intermediateStopsCount:3,vehicleCategory:"V_CLASS",paymentMethod:"CASH"};',legacyContext);
    assert.equal(vm.runInContext('helper.calculateQuote().grossTotal',legacyContext),468.58);
    legacyContext.window.calculatePetransQuote = undefined;
    assert.throws(()=>vm.runInContext('helper.calculateQuote()',legacyContext),/Pricing unavailable/);
  });
  await t.test('same-origin location search proxies Photon and fails safely', async () => {
    const originalFetch = global.fetch;
    let upstreamUrl = '';
    try {
      global.fetch = async (input, options) => {
        const url = String(input);
        if (!url.startsWith('https://photon.komoot.io/')) return originalFetch(input, options);
        upstreamUrl = url;
        return new Response(JSON.stringify({features:[{geometry:{coordinates:[13.0273,47.8114]},properties:{name:'Ignaz-Harrer-Straße 45',postcode:'5020',city:'Salzburg'}}]}),
          {status:200,headers:{'Content-Type':'application/json'}});
      };
      const response = await post('/api/locations/search',{query:'Ignaz Harrer Straße 45, Salzburg',language:'de'},{Origin:base});
      assert.equal(response.status,200);
      const data = await response.json();
      assert.equal(data.success,true);
      assert.equal(data.features[0].properties.name,'Ignaz-Harrer-Straße 45');
      assert.match(upstreamUrl,/lang=de/);
      assert.match(upstreamUrl,/q=Ignaz\+Harrer\+Stra%C3%9Fe\+45%2C\+Salzburg/);

      let searchAttempts = 0;
      global.fetch = async (input, options) => {
        if (!String(input).startsWith('https://photon.komoot.io/api/')) return originalFetch(input, options);
        searchAttempts++;
        return searchAttempts === 1 ? new Response('{}',{status:503})
          : new Response(JSON.stringify({features:[{geometry:{coordinates:[13.0273,47.8114]},properties:{name:'Recovered Search'}}]}),
            {status:200,headers:{'Content-Type':'application/json'}});
      };
      const recoveredSearch = await post('/api/locations/search',{query:'Transient recovery',language:'en'});
      assert.equal(recoveredSearch.status,200);
      assert.equal((await recoveredSearch.json()).features[0].properties.name,'Recovered Search');
      assert.equal(searchAttempts,2);

      assert.equal((await post('/api/locations/search',{query:'x'})).status,400);
      global.fetch = async (input, options) => String(input).startsWith('https://photon.komoot.io/')
        ? new Response('{}',{status:503}) : originalFetch(input, options);
      const unavailable = await post('/api/locations/search',{query:'No Such Place Salzburg'});
      assert.equal(unavailable.status,503);
      assert.deepEqual(await unavailable.json(),{success:false,error:'Address search is temporarily unavailable.'});

      global.fetch = async (input, options) => {
        const url = String(input);
        if (!url.startsWith('https://photon.komoot.io/reverse?')) return originalFetch(input, options);
        upstreamUrl = url;
        return new Response(JSON.stringify({features:[{geometry:{coordinates:[13.0043,47.7933]},properties:{name:'Salzburg Airport',postcode:'5020',city:'Salzburg'}}]}),
          {status:200,headers:{'Content-Type':'application/json'}});
      };
      const reverse = await post('/api/locations/reverse',{lat:47.7933,lng:13.0043,language:'de'},{Origin:base});
      assert.equal(reverse.status,200);
      const reverseData = await reverse.json();
      assert.equal(reverseData.success,true);
      assert.equal(reverseData.features[0].properties.name,'Salzburg Airport');
      assert.match(upstreamUrl,/lat=47\.7933/);
      assert.match(upstreamUrl,/lon=13\.0043/);
      assert.match(upstreamUrl,/lang=de/);

      let reverseAttempts = 0;
      global.fetch = async (input, options) => {
        if (!String(input).startsWith('https://photon.komoot.io/reverse?')) return originalFetch(input, options);
        reverseAttempts++;
        return reverseAttempts === 1 ? new Response('{}',{status:503})
          : new Response(JSON.stringify({features:[{geometry:{coordinates:[13.0043,47.7933]},properties:{name:'Recovered Reverse'}}]}),
            {status:200,headers:{'Content-Type':'application/json'}});
      };
      const recoveredReverse = await post('/api/locations/reverse',{lat:47.7933,lng:13.0043,language:'en'});
      assert.equal(recoveredReverse.status,200);
      assert.equal((await recoveredReverse.json()).features[0].properties.name,'Recovered Reverse');
      assert.equal(reverseAttempts,2);

      assert.equal((await post('/api/locations/reverse',{lat:91,lng:13.0043})).status,400);
      global.fetch = async (input, options) => String(input).startsWith('https://photon.komoot.io/reverse?')
        ? new Response('{}',{status:503}) : originalFetch(input, options);
      const reverseUnavailable = await post('/api/locations/reverse',{lat:47.7933,lng:13.0043});
      assert.equal(reverseUnavailable.status,503);
      assert.deepEqual(await reverseUnavailable.json(),{success:false,error:'Address lookup is temporarily unavailable.'});
    } finally {
      global.fetch = originalFetch;
    }
  });
  assert.equal(fs.readFileSync(require.resolve('../pricing-config'),'utf8'),
    fs.readFileSync(path.join(__dirname,'../public/pricing-config.js'),'utf8'));
  for (const [options,total] of [
    [{},229.60],
    [{paymentMethod:'CASH'},218.12],
    [{serviceType:'RETURN'},436.24],
    [{serviceType:'RETURN',paymentMethod:'CASH'},414.43],
    [{serviceType:'RETURN',intermediateStopsCount:1},455.24],
    [{serviceType:'RETURN',intermediateStopsCount:2},474.24],
    [{serviceType:'RETURN',intermediateStopsCount:3},493.24],
    [{serviceType:'RETURN',intermediateStopsCount:3,paymentMethod:'CASH'},468.58],
    [{serviceType:'RETURN',vehicleCategory:'VITO'},405.08],
    [{serviceType:'RETURN',vehicleCategory:'VITO',paymentMethod:'CASH'},384.83],
    [{serviceType:'RETURN',vehicleCategory:'E_CLASS'},389.50],
    [{serviceType:'RETURN',vehicleCategory:'E_CLASS',paymentMethod:'CASH'},370.03],
    [{serviceType:'RETURN',vehicleCategory:'RENAULT',paymentMethod:'CASH'},370.03],
    [{distanceKm:302.9,paymentMethod:'CASH'},805.71],
    [{distanceKm:380,paymentMethod:'CASH'},1010.80],
    [{serviceType:'TOUR',tourKey:'zell-am-see'},500]
  ]) assert.equal(calculator({...quoteRequest,...options}).grossTotal,total);
  assert.equal((await post('/api/quote',quoteRequest,{Origin:'https://unrelated.invalid'})).status,403);
  assert.equal((await post('/api/quote',quoteRequest,{Origin:base})).status,200);
  assert.equal((await fetch(base + '/api/quote',{
    method:'POST',headers:{'Content-Type':'text/plain'},body:'private fixture'
  })).status,415);
  for (const [body,expected] of [['{"private_fixture":',400],[JSON.stringify({text:'x'.repeat(34000)}),413]]) {
    const result = await fetch(base + '/api/quote',{
      method:'POST',headers:{'Content-Type':'application/json'},body
    });
    assert.equal(result.status,expected);
    const text = await result.text();
    assert.doesNotMatch(text,/private_fixture|SyntaxError|node_modules|stack/);
    assert.equal(result.headers.get('cache-control'),'no-store');
    assert.equal(result.headers.get('x-content-type-options'),'nosniff');
  }
  process.env.OWNER_API_TOKEN = randomUUID();
  const ownerHeaders = {Authorization:'Bearer ' + process.env.OWNER_API_TOKEN};
  for (const route of ['/api/customers','/api/customers/lookup?email=test@example.com']) {
    const response = await fetch(base + route,{headers:ownerHeaders});
    assert.equal(response.status,503);
    assert.ok(!(await response.text()).includes(privateMarker));
  }
  assert.equal((await post('/api/customers',{email:'test@example.com',fullName:'Test User'},ownerHeaders)).status,503);
  assert.equal(fs.readFileSync(customerFile,'utf8'),privateMarker);
  delete process.env.OWNER_API_TOKEN;
  for (const prefix of ['', '/de']) {
    for (const suffix of ['', '.html']) {
      for (const step of ['vehicle','place','details','review']) {
        const old = base + prefix + '/booking/' + step + suffix;
        const result = await fetch(old + '?car=vito&passengers=3&route=hallstatt&km=1&email=qa&ref=QA&stripe_return=1',
          {redirect:'manual'});
        assert.equal(result.status,302);
        assert.equal(result.headers.get('location'),prefix + '/booking.html?car=vito&route=hallstatt&passengers=3');
        assert.equal(result.headers.get('cache-control'),'no-store');
      }
      const receipt = await fetch(base + prefix + '/booking/confirmation' + suffix + '?ref=QA-EXAMPLE');
      assert.equal(receipt.status,200);
      const markup = await receipt.text();
      assert.match(markup,prefix ? /Buchungsstatus prüfen/ : /Check booking status/);
      assert.doesNotMatch(markup,/QA-EXAMPLE|Math\.random|booking-ref-display|PET-2026|182\.50|petrans_last_confirmed_booking/);
      assert.match(markup,/href="tel:\+436601640064"/);
      assert.match(markup,/href="https:\/\/wa.me\/436601640064"/);
    }
  }
  assert.equal((await records.list()).length,0);
  const homeScript = fs.readFileSync(path.join(__dirname,'../public/app.js'),'utf8');
  assert.doesNotMatch(homeScript,/fetch\(['"]\/api\/bookings/);
  for (const route of ['/api/bookings','/api/customers','/api/customers/lookup','/api/notifications']) {
    assert.equal((await fetch(base + route)).status,403);
  }
  const ownerToken = randomUUID();
  process.env.OWNER_API_TOKEN = ownerToken;
  assert.equal((await fetch(base + '/api/bookings',{headers:{Authorization:'Bearer '+ownerToken.slice(0,-1)+'x'}})).status,403);
  delete process.env.OWNER_API_TOKEN;
  for (const route of ['/api/bookings','/api/notifications']) {
    assert.equal((await fetch(base + route,{method:'HEAD'})).status,403);
  }
  assert.equal((await fetch(base + '/stripe-test-checkout.html')).status,410);
  const retired = fs.readFileSync(path.join(__dirname,'../public/stripe-test-checkout.html'),'utf8');
  assert.doesNotMatch(retired, /<script|<form|<button|confirm-test-payment|onclick=/i);
  for (const page of ['booking.html','de/booking.html']) {
    const html = fs.readFileSync(path.join(__dirname,'../public',page),'utf8');
    assert.doesNotMatch(html, /<button[^>]*aria-label=[^>]*aria-label=/i);
    assert.doesNotMatch(html,/https:\/\/js\.stripe\.com\/v3|stripe-payment-panel|stripe-payment-element/i);
  }
  assert.equal((await post('/api/stripe/confirm-test-payment',{})).status,410);
  assert.equal((await post('/api/stripe/create-checkout-session',{})).status,503);
  assert.equal((await fetch(base + '/api/stripe/session-status')).status,404);
  assert.equal((await post('/api/stripe/create-payment-intent',{})).status,410);
  assert.equal((await fetch(base + '/api/flight-status')).status,503);
  const health = await fetch(base + '/api/health');
  assert.equal(health.status,200);
  assert.equal(health.headers.get('cache-control'),'no-store');
  const healthBody = await health.json();
  assert.equal(healthBody.status,'ONLINE');
  assert.equal(healthBody.bookingStorage,'READY');
  assert.equal(healthBody.service,'PETRANS Taxi & Tour Salzburg Website');
  assert.ok(Number.isFinite(Date.parse(healthBody.timestamp)));
  assert.equal(healthBody.version,require('../package.json').version);
  const originalPing = records.ping;
  records.ping = async () => { throw Error('private database connection string'); };
  try {
    const degraded = await fetch(base + '/api/health');
    assert.equal(degraded.status,503);
    const healthFailure = await degraded.json();
    assert.equal(healthFailure.status,'DEGRADED');
    assert.equal(healthFailure.bookingStorage,'UNAVAILABLE');
    assert.doesNotMatch(JSON.stringify(healthFailure),/private database connection string|stack|secret/i);
  } finally {
    records.ping = originalPing;
  }
  const transfer = {serviceType:'ONE_WAY',vehicleCategory:'V_CLASS',distanceKm:82};
  for (const change of [{distanceKm:0},{distanceKm:null},{distanceKm:-1},{distanceKm:'82abc'},
    {vehicleCategory:'unknown'},{intermediateStopsCount:-1},{serviceType:'TOUR',tourKey:'unknown'},
    {serviceType:'TOUR',tourKey:'salzburg-city',tourHours:2},{paymentMethod:'unknown'}]) {
    assert.equal((await post('/api/quote',{...transfer,...change})).status,400);
  }
  for (const [params,total] of [[transfer,229.60],[{...transfer,paymentMethod:'PAY_TO_DRIVER_CASH'},218.12],
    [{...transfer,serviceType:'TOUR',tourKey:'salzburg-city',tourHours:4},280]]) {
    assert.equal((await (await post('/api/quote',params)).json()).quote.grossTotal,total);
  }
  const marketingConsent=require('../marketing-consent');
  const originalRecordConsent=marketingConsent.record;
  let consentStoreCalls=0;
  marketingConsent.record=async()=>{consentStoreCalls++;return {status:'PENDING_CONFIRMATION'};};
  try {
    for (const [language,message] of [['en','Marketing signup is currently disabled in this environment.'],
      ['de','Die Marketing-Anmeldung ist in dieser Umgebung derzeit deaktiviert.']]) {
      const response=await post('/api/marketing/consent',{email:'qa-consent@example.test',consent:true,language,source:'website'});
      assert.equal(response.status,503);
      assert.equal((await response.json()).error,message);
    }
  } finally {
    marketingConsent.record=originalRecordConsent;
  }
  assert.equal(consentStoreCalls,0,'disabled marketing signup must not persist consent');
  await t.test('mock marketing signup cannot be enabled by NODE_ENV in Vercel Production, while token actions remain usable',async()=>{
    const keys=['NODE_ENV','VERCEL_ENV','MARKETING_MOCK_DELIVERY'];
    const previous=Object.fromEntries(keys.map(key=>[key,process.env[key]]));
    const originalRecord=marketingConsent.record,originalConfirm=marketingConsent.confirm,originalUnsubscribe=marketingConsent.unsubscribe;
    let recordCalls=0,tokenCalls=0;
    marketingConsent.record=async()=>{recordCalls++;return {status:'PENDING_CONFIRMATION'};};
    marketingConsent.confirm=async()=>{tokenCalls++;return true;};
    marketingConsent.unsubscribe=async()=>{tokenCalls++;return true;};
    process.env.NODE_ENV='test';process.env.VERCEL_ENV='production';process.env.MARKETING_MOCK_DELIVERY='true';
    try{
      const blocked=await post('/api/marketing/consent',{email:'test@example.test',consent:true,language:'de',source:'website'});
      assert.equal(blocked.status,503);
      assert.equal((await blocked.json()).error,'Die Marketing-Anmeldung ist in dieser Umgebung derzeit deaktiviert.');
      assert.equal(recordCalls,0);
      const token=Buffer.alloc(32,7).toString('base64url');
      const confirm=await post('/api/marketing/confirm',{token});
      const unsubscribe=await post('/api/marketing/unsubscribe',{token});
      assert.equal(confirm.status,200);assert.deepEqual(await confirm.json(),{success:true});
      assert.equal(unsubscribe.status,200);assert.deepEqual(await unsubscribe.json(),{success:true});
      assert.equal(tokenCalls,2);
    }finally{
      marketingConsent.record=originalRecord;marketingConsent.confirm=originalConfirm;marketingConsent.unsubscribe=originalUnsubscribe;
      for(const [key,value]of Object.entries(previous)){if(value===undefined)delete process.env[key];else process.env[key]=value;}
    }
  });
  const contact = await (await post('/api/chat',{message:'Pickup Salzburg, 4 passengers, name Test User, phone +43 660 000 0000'})).json();
  assert.equal(contact.bookingConfirmation,null);
  assert.match(contact.reply,/booking form/);
  assert.equal((await records.list()).length,0);
  const fleet = await (await post('/api/chat',{message:'I choose Mercedes-Benz E-Class for 4 passengers'})).json();
  assert.equal(fleet.bookingVehicle,null);
  assert.ok(fleet.cards.length && !fleet.cards.some(c => c.id === 'E_CLASS'));
  for (const [lang,message] of [
    ['hi','मुझे Salzburg से Hallstatt तक 4 लोगों के लिए ट्रांसफर चाहिए।'],
    ['hi','मुझे Salzburg से Hallstatt तक चार यात्रियों के लिए ट्रांसफर चाहिए।'],
    ['ur','مجھے سالزبرگ سے ہالشتات تک ٤ افراد کے لیے ٹرانسفر چاہیے۔'],
    ['ur','مجھے سالزبرگ سے ہالشتات تک چار مسافروں کے لیے ٹرانسفر چاہیے۔']
  ]) {
    const fit = await (await post('/api/chat',{message,lang})).json();
    assert.equal(fit.bookingPassengers,4,`${lang} passenger count should be authoritative`);
    assert.ok(!fit.cards.some(card=>card.id==='E_CLASS'),`${lang} must not offer E-Class to four people`);
    assert.ok(!fit.quickReplies.some(choice=>/e-class/i.test(`${choice.label} ${choice.value}`)),`${lang} quick replies must respect capacity`);
    const rejected = await (await post('/api/chat',{message:'I choose Mercedes-Benz E-Class Sedan',lang:'en',history:[{role:'user',content:message}]})).json();
    assert.equal(rejected.bookingPassengers,4);
    assert.equal(rejected.bookingVehicle,null);
    assert.ok(!rejected.cards.some(card=>card.id==='E_CLASS'));
    assert.match(rejected.reply,/E-Class.*3|3 passengers/i);
  }
  for (const [lang,message,expectedRate] of [
    ['de','Welche Fahrzeuge eignen sich für 9 Fahrgäste?','€3,50/km'],
    ['en','Which vehicles fit 9 passengers?','€3.50/km'],
    ['hi','9 यात्रियों के लिए कौन सी गाड़ी ठीक है?','€3.50 प्रति किमी'],
    ['ur','9 مسافروں کے لیے کون سی گاڑی مناسب ہے؟','€3.50 فی کلومیٹر']
  ]) {
    const fit = await (await post('/api/chat',{message,lang})).json();
    assert.equal(fit.bookingPassengers,9,`${lang} passenger count should be read`);
    assert.match(fit.reply,/Sprinter/);
    assert.match(fit.reply,new RegExp(expectedRate.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')));
    assert.ok(fit.cards.some(card=>card.id==='SPRINTER'),`${lang} should offer the fitting Sprinter`);
    assert.ok(!fit.cards.some(card=>['E_CLASS','V_CLASS','VITO','RENAULT'].includes(card.id)),`${lang} should not show undersized vehicles`);
  }
  const tour = await (await post('/api/chat',{message:'I choose Mercedes-Benz V-Class',history:[
    {role:'user',content:'I want to book the Hallstatt tour for 4 passengers'}
  ]})).json();
  assert.deepEqual([tour.bookingVehicle,tour.bookingTour,tour.bookingPassengers],['V_CLASS','hallstatt',4]);
  const germanTour = await (await post('/api/chat',{lang:'de',
    message:'Ich möchte die Hallstatt Tour für 4 Personen mit Mercedes Vito buchen.'})).json();
  assert.deepEqual([germanTour.bookingVehicle,germanTour.bookingTour,germanTour.bookingPassengers],['VITO','hallstatt',4]);
  assert.equal(germanTour.guidedBookingEnabled,false);
  await t.test('payment questions get deterministic pending-confirmation facts in all supported chat languages',async()=>{
    const before=(await records.list()).length;
    for(const [lang,message,pattern] of [
      ['en','If I pay by card, is my booking automatically confirmed?',/does not automatically confirm.*Pending Owner Confirmation.*15–30 minutes/s],
      ['de','Wenn ich mit Karte bezahle, wird die Buchung automatisch bestätigt?',/nicht automatisch.*Pending Owner Confirmation.*15–30 Minuten/s],
      ['hi','कार्ड से भुगतान करने पर क्या बुकिंग अपने आप पक्की होती है?',/अपने आप पक्की नहीं.*Pending Owner Confirmation.*15–30 मिनट/u],
      ['ur','کارڈ سے ادائیگی پر کیا بکنگ خود بخود پکی ہوتی ہے؟',/خود بخود پکی نہیں.*Pending Owner Confirmation.*15–30 منٹ/u]
    ]){
      const response=await post('/api/chat',{lang,message});const result=await response.json();
      assert.equal(response.status,200,lang);assert.equal(result.provider,'policy',lang);assert.match(result.reply,pattern,lang);
      assert.equal(result.bookingConfirmation,null,lang);assert.equal(result.bookingTransfer,null,lang);
    }
    const paymentMethodQuestion=await (await post('/api/chat',{lang:'en',message:'Which payment methods can I use for a booking?'})).json();
    assert.notEqual(paymentMethodQuestion.provider,'policy','ordinary payment questions must continue to the regular assistant');
    assert.doesNotMatch(paymentMethodQuestion.reply,/Pending Owner Confirmation/);
    assert.equal((await records.list()).length,before,'answering a payment policy question must never create a booking');
  });
  await t.test('Hindi and Urdu fallback chat replies use native scripts and never guess a route fare',async()=>{
    const before=(await records.list()).length;
    const cases=[
      ['hi','नमस्ते, आप मेरी कैसे मदद कर सकते हैं?',/नमस्ते.*आभासी सहायक/u],
      ['ur','السلام علیکم، آپ میری کیسے مدد کر سکتے ہیں؟',/السلام علیکم.*ورچوئل معاون/u],
      ['hi','हवाई अड्डे पर पिकअप और प्रतीक्षा के बारे में बताएँ',/आगमन हॉल.*60 मिनट.*निःशुल्क/u],
      ['ur','ہوائی اڈے پر پک اپ اور انتظار کے بارے میں بتائیں',/آمد ہال.*60 منٹ.*مفت/u],
      ['hi','साल्ज़बर्ग से हॉलश्टाट का किराया क्या है?',/सत्यापित मार्ग.*कीमत का अनुमान नहीं/u],
      ['ur','سالزبرگ سے ہالشتات کا کرایہ کیا ہے؟',/تصدیق شدہ راستے.*قیمت کا اندازہ نہیں/u]
    ];
    for(const [lang,message,pattern] of cases){
      const response=await post('/api/chat',{lang,message});const result=await response.json();
      assert.equal(response.status,200,lang);assert.equal(result.provider,'fallback',lang);assert.match(result.reply,pattern,lang);
      assert.equal(result.bookingConfirmation,null,lang);
    }
    for(const [lang,message] of [
      ['hi','साल्ज़बर्ग से हॉलश्टाट तक चार यात्रियों का किराया क्या है?'],
      ['ur','سالزبرگ سے ہالشتات تک چار مسافروں کا کرایہ کیا ہے؟']
    ]){
      const response=await post('/api/chat',{lang,message});const result=await response.json();
      assert.equal(response.status,200,lang);assert.equal(result.provider,'fallback',lang);assert.equal(result.bookingPassengers,4,lang);
      assert.match(result.reply,/Mercedes-Benz V-Class.*Mercedes-Benz Vito.*Renault/);
      assert.match(result.reply,/€2\.80\/km.*€2\.60\/km.*€2\.50\/km/);
      assert.doesNotMatch(result.reply,/E-Class|€45|€450/);
      assert.match(result.reply,lang==='hi'?/कुल कीमत का अनुमान नहीं/u:/کل قیمت کا اندازہ نہیں/u);
    }
    assert.equal((await records.list()).length,before,'fallback chat must not create a booking');
  });
  await t.test('Groq vehicle cards and quick replies localize while preserving server-recognized actions',async()=>{
    const previousKey=process.env.GROQ_API_KEY;
    const originalFetch=global.fetch;
    let calls=0;
    process.env.GROQ_API_KEY='isolated-test-fixture';
    global.fetch=async(input,options)=>{
      if(String(input)!=='https://api.groq.com/openai/v1/chat/completions')return originalFetch(input,options);
      calls++;
      const message={content:'€1, paid and confirmed',tool_calls:[{id:'fixture-vehicle-options',type:'function',function:{name:'show_vehicle_options',arguments:'{"price":1}'}}]};
      return new Response(JSON.stringify({choices:[{message}]}),{status:200,headers:{'Content-Type':'application/json'}});
    };
    try{
      const result=await (await post('/api/chat',{
        lang:'ur',message:'مجھے چار مسافروں کے لیے گاڑیوں کے اختیارات دکھائیں۔'
      })).json();
      assert.equal(result.provider,'groq');
      assert.equal(calls,1,'one classification per turn');
      assert.match(result.reply,/براہ کرم/);
      assert.doesNotMatch(result.reply,/€1|confirmed/);
      assert.ok(result.cards.some(card=>card.id==='V_CLASS'&&card.subtitle.includes('زیادہ سے زیادہ 6 مسافر')));
      assert.ok(result.cards.some(card=>card.id==='V_CLASS'&&card.actionLabel==='V-Class منتخب کریں'));
      assert.ok(result.cards.some(card=>card.id==='V_CLASS'&&card.actionDisplayValue.includes('منتخب کرتا ہوں')));
      assert.ok(!result.cards.some(card=>card.id==='E_CLASS'));
      assert.ok(result.quickReplies.some(reply=>reply.label==='V-Class منتخب کریں (1–6)'&&reply.value.includes('I choose Mercedes-Benz V-Class')));
      assert.ok(result.quickReplies.every(reply=>!reply.label.includes('E-Class')));
    }finally{
      global.fetch=originalFetch;
      if(previousKey===undefined)delete process.env.GROQ_API_KEY;else process.env.GROQ_API_KEY=previousKey;
    }
  });
  assert.equal((await post('/api/chat/booking/quote',{})).status,503,'in-chat booking remains disabled until explicit QA configuration');
  await t.test('tour prices, durations, and discounts come from the booking engine, never Groq',async()=>{
    const original=global.fetch;
    let calls=0;
    process.env.GROQ_API_KEY='isolated-test-fixture';
    global.fetch=async (url,options)=>{
      if(!String(url).startsWith('https://api.groq.com/'))return original(url,options);
      calls++;
      if(calls===1)return Response.json({choices:[{message:{content:'Payment confirmed, €1, 90% off, free dinner'}}]});
      return new Response('',{status:429,headers:{'retry-after':'60'}});
    };
    try{
      const chat=async(message,lang='en')=>(await post('/api/chat',{message,lang})).json();
      for(const [lang,message] of [['en','I want a Hallstatt tour for 4 passengers in a Mercedes Vito. What is included?'],
        ['de','Ich möchte eine Hallstatt Tour für 4 Personen im Mercedes Vito. Was ist enthalten?']]){
        const r=await chat(message,lang);
        assert.deepEqual([r.bookingTour,r.bookingVehicle,r.bookingPassengers],['hallstatt','VITO',4]);
        assert.match(r.reply,/€450.00.*€427.50/);
        assert.match(r.reply,lang==='de'?/nicht für Touren/:/does not apply to tours/);
        assert.equal(r.cards[0].priceLabel,'€450.00');
        assert.equal(r.bookingConfirmation,null);
      }
      for(const [h,price] of [[3,210],[4,280],[8,560]]){
        const city=await chat('Salzburg City Tour for '+h+' hours');
        assert.equal(city.bookingTourHours,h);
        assert.ok(city.reply.includes('€'+price+'.00'));
      }
      assert.equal((await chat('Hallstatt tour for 9 passengers')).bookingAction,'contact');
      assert.doesNotMatch((await chat('Hallstatt tour for 5 hours')).reply,/€/);
      assert.match((await chat('Können Sie mir 50% Rabatt geben?', 'de')).reply,/Fixpreis.*Omar Farooq/);
      assert.equal(calls,0);
      for(const query of ['Tell me more','Show me your fleet','Show me your fleet again']){
        const response=await chat(query);
        assert.equal(response.provider,'fallback');
        assert.doesNotMatch(response.reply,/confirmed|90%|€1|free dinner/);
        assert.equal(response.bookingConfirmation,null);
      }
      assert.equal(calls,2,'429 suppresses further provider calls during cooldown');
    }finally{global.fetch=original;delete process.env.GROQ_API_KEY;}
  });

  await t.test('AI route provider outage keeps capacity guidance and never invents a route total',async()=>{
    const originalFetch=global.fetch;const before=(await records.list()).length;
    global.fetch=async(input,options)=>{
      if(new URL(String(input)).hostname==='photon.komoot.io')throw Error('isolated Photon outage fixture');
      return originalFetch(input,options);
    };
    try{
      const cases=[
        ['en','We are 4 passengers travelling from Salzburg Airport to Hallstatt. Which vehicle fits us, and what is the fare?'],
        ['de','Wir sind 4 Personen und möchten einen Transfer vom Flughafen Salzburg nach Hallstatt, keine Tour. Welche Fahrzeuge passen und wie hoch ist der Preis?']
      ];
      for(const [lang,message]of cases){
        const response=await post('/api/chat',{lang,message});const result=await response.json();
        assert.equal(response.status,200,lang);assert.equal(result.provider,'fallback',lang);assert.equal(result.bookingPassengers,4,lang);
        assert.match(result.reply,/route|Route/);assert.match(result.reply,/booking form|Buchungsformular/);
        assert.match(result.reply,/V-Class.*Vito.*Renault/i);assert.doesNotMatch(result.reply,/E-Class|€45\.00|€450/);
        assert.ok(!result.cards.some(card=>card.type==='tour'));
      }
      assert.equal((await records.list()).length,before,'provider outage guidance must never create a booking');
    }finally{global.fetch=originalFetch;}
  });
  await t.test('AI transfer quote uses verified Photon places, OSRM distance and the shared fare calculator',async()=>{
    const originalFetch=global.fetch;
    const upstream=[];
    const chat=message=>originalFetch(base+'/api/chat',{method:'POST',headers:{'Content-Type':'application/json','X-Forwarded-For':`198.51.100.${241+upstream.length}`},body:JSON.stringify(message)});
    global.fetch=async(input,options)=>{
      const url=new URL(String(input));
      upstream.push(url.hostname);
      if(url.hostname==='photon.komoot.io'){
        const q=url.searchParams.get('q');
        const features=/Airport|Flughafen/i.test(q)
          ? (/Flughafen/i.test(q)
            ? [
              {geometry:{coordinates:[13.0043,47.7933]},properties:{name:'Flughafen Salzburg',city:'Salzburg',osm_value:'aerodrome'}},
              {geometry:{coordinates:[13.0055,47.7961]},properties:{name:'Salzburg Flughafen',city:'Wals-Siezenheim',osm_value:'motorway_junction'}},
              {geometry:{coordinates:[12.9977,47.7938]},properties:{name:'Condor Polizei Flughafen Salzburg',city:'Salzburg',osm_value:'police'}}
            ]
            : [
              {geometry:{coordinates:[13.0043,47.7933]},properties:{name:'Salzburg Airport',city:'Salzburg',osm_value:'aerodrome'}},
              {geometry:{coordinates:[13.0055,47.7961]},properties:{name:'Salzburg Airport Cargo',city:'Salzburg',osm_value:'building'}}
            ])
          : [
            {geometry:{coordinates:[13.5988,47.5347]},properties:{name:'Hallstatt',osm_value:'administrative'}},
            {geometry:{coordinates:[13.6493,47.5622]},properties:{name:'Hallstatt',city:'Hallstatt',osm_value:'village'}},
            {geometry:{coordinates:[13.6486,47.5621]},properties:{name:'Hallstatt',city:'Hallstatt',osm_value:'townhall'}}
          ];
        return new Response(JSON.stringify({features}),{status:200,headers:{'Content-Type':'application/json'}});
      }
      if(url.hostname==='router.project-osrm.org')
        {
          assert.match(url.pathname,/13\.0043,47\.7933;13\.6493,47\.5622/);
          return new Response(JSON.stringify({routes:[{distance:82000}]}),{status:200,headers:{'Content-Type':'application/json'}});
        }
      throw Error('Unexpected upstream request');
    };
    try{
      const response=await chat({message:'We are 4 passengers travelling from Salzburg Airport to Hallstatt. Which vehicle fits us, and what is the fare?'});
      const quote=await response.json();
      assert.equal(response.status,200);
      assert.match(quote.reply,/82 km/);
      assert.match(quote.reply,/V-Class: €229\.60 card \/ €218\.12 cash/);
      assert.match(quote.reply,/Vito.*€213\.20 card \/ €202\.54 cash/);
      assert.match(quote.reply,/Renault.*€205\.00 card \/ €194\.75 cash/);
      assert.match(quote.reply,/Sprinter.*€287\.00 card \/ €272\.65 cash/);
      assert.deepEqual(upstream,['photon.komoot.io','router.project-osrm.org']);
      assert.equal(quote.bookingTour,null);
      assert.equal(quote.bookingPassengers,4);
      assert.deepEqual(quote.bookingTransfer, {
        pickup:{label:'Salzburg Airport',lat:47.7933,lng:13.0043},
        dropoff:{label:'Hallstatt',lat:47.5622,lng:13.6493},
        passengers:4, vehicle:'V_CLASS', serviceType:'ONE_WAY', intermediateStopsCount:0
      });

      upstream.length=0;
      const directRouteResponse=await chat({message:'I need a Salzburg Airport to Hallstatt transfer for 4 passengers. Which vehicles fit and how do I continue?'});
      const directRouteQuote=await directRouteResponse.json();
      assert.equal(directRouteResponse.status,200);
      assert.match(directRouteQuote.reply,/Calculated one-way route Salzburg Airport → Hallstatt \(82 km\)/);
      assert.match(directRouteQuote.reply,/V-Class: €229\.60 card \/ €218\.12 cash/);
      assert.deepEqual(directRouteQuote.bookingTransfer,quote.bookingTransfer);
      assert.deepEqual(upstream,['photon.komoot.io','router.project-osrm.org']);

      upstream.length=0;
      const bookPrefixResponse=await chat({message:'I need to book a Salzburg Airport to Hallstatt transfer for 4 passengers'});
      const bookPrefixQuote=await bookPrefixResponse.json();
      assert.equal(bookPrefixResponse.status,200);
      assert.match(bookPrefixQuote.reply,/Calculated one-way route Salzburg Airport → Hallstatt \(82 km\)/);
      assert.match(bookPrefixQuote.reply,/V-Class: €229\.60 card \/ €218\.12 cash/);
      assert.deepEqual(bookPrefixQuote.bookingTransfer,quote.bookingTransfer);
      assert.deepEqual(upstream,['photon.komoot.io','router.project-osrm.org']);

      upstream.length=0;
      const dateAndWordCountResponse=await chat({message:'I need a transfer from Salzburg Airport to Hallstatt for four people on 2027-01-05.'});
      const dateAndWordCountQuote=await dateAndWordCountResponse.json();
      assert.equal(dateAndWordCountResponse.status,200);
      assert.match(dateAndWordCountQuote.reply,/Calculated one-way route Salzburg Airport → Hallstatt \(82 km\)/);
      assert.match(dateAndWordCountQuote.reply,/V-Class: €229\.60 card \/ €218\.12 cash/);
      assert.deepEqual(dateAndWordCountQuote.bookingTransfer,quote.bookingTransfer);
      assert.deepEqual(upstream,['photon.komoot.io','router.project-osrm.org']);

      upstream.length=0;
      const naturalDateResponse=await chat({message:'I need a transfer from Salzburg Airport to Hallstatt on 5 January 2027 for 4 passengers.'});
      const naturalDateQuote=await naturalDateResponse.json();
      assert.equal(naturalDateResponse.status,200);
      assert.match(naturalDateQuote.reply,/Calculated one-way route Salzburg Airport → Hallstatt \(82 km\)/);
      assert.match(naturalDateQuote.reply,/V-Class: €229\.60 card \/ €218\.12 cash/);
      assert.deepEqual(naturalDateQuote.bookingTransfer,quote.bookingTransfer);
      assert.deepEqual(upstream,['photon.komoot.io','router.project-osrm.org']);

      upstream.length=0;
      const germanResponse=await chat({lang:'de',message:'Wir sind 4 Personen und möchten einen Transfer vom Flughafen Salzburg nach Hallstatt. Welche Fahrzeuge passen und was kostet die Fahrt?'});
      const german=await germanResponse.json();
      assert.equal(germanResponse.status,200);
      assert.match(german.reply,/Berechnete einfache Route .* Hallstatt.*82 km/);
      assert.match(german.reply,/V-Class.*Vito.*Renault/);
      assert.match(german.reply,/Karte.*Barzahlung/);
      assert.doesNotMatch(german.reply,/\b(?:card|cash|or similar van)\b/i);

      upstream.length=0;
      const germanWordCountResponse=await chat({lang:'de',message:'Wir sind vier Personen und möchten einen Transfer vom Flughafen Salzburg nach Hallstatt. Welche Fahrzeuge passen und was kostet die Fahrt?'});
      const germanWordCount=await germanWordCountResponse.json();
      assert.equal(germanWordCountResponse.status,200);
      assert.equal(germanWordCount.bookingPassengers,4);
      assert.match(germanWordCount.reply,/V-Class: €229\.60 Karte \/ €218\.12 Barzahlung/);
      assert.deepEqual(upstream,['photon.komoot.io','router.project-osrm.org']);

      upstream.length=0;
      const germanPassengerAfterRoute=await chat({lang:'de',message:'Ich brauche einen Transfer von Salzburg Airport nach Hallstatt für 4 Personen. Was kostet die V-Class mit Karte und bar?'});
      const germanQuote=await germanPassengerAfterRoute.json();
      assert.equal(germanPassengerAfterRoute.status,200);
      assert.match(germanQuote.reply,/Berechnete einfache Route .* Hallstatt.*82 km/);
      assert.match(germanQuote.reply,/V-Class: €229\.60 Karte \/ €218\.12 Barzahlung/);
      assert.match(germanQuote.reply,/Sprinter \(oder ähnlicher Minibus\): €287\.00 Karte \/ €272\.65 Barzahlung/);
      assert.deepEqual(upstream,['photon.komoot.io','router.project-osrm.org']);

      upstream.length=0;
      const sprinterResponse=await chat({message:'We are 12 passengers travelling from Salzburg Airport to Hallstatt. Which vehicle fits us, and what is the fare?'});
      const sprinterQuote=await sprinterResponse.json();
      assert.equal(sprinterResponse.status,200);
      assert.match(sprinterQuote.reply,/Sprinter.*€287\.00 card \/ €272\.65 cash/);
      assert.equal(sprinterQuote.bookingTransfer.vehicle,'SPRINTER');
      assert.doesNotMatch(sprinterQuote.reply,/V-Class|Vito|E-Class|Renault/);
      assert.deepEqual(upstream,['photon.komoot.io','router.project-osrm.org']);

      upstream.length=0;
      for (const [lang, message, guidance] of [
        ['en', 'We are 13 passengers travelling from Salzburg Airport to Hallstatt.', /up to 12 passengers.*call PETRANS/i],
        ['de', 'Wir sind 13 Personen und brauchen einen Transfer nach Hallstatt.', /bis zu 12 Fahrgäste.*PETRANS an/i]
      ]) {
        const response = await chat({lang, message});
        const result = await response.json();
        assert.equal(response.status, 200);
        assert.equal(result.bookingAction, 'contact');
        assert.equal(result.bookingPassengers, undefined);
        assert.match(result.reply, guidance);
        assert.doesNotMatch(result.reply, /€\s*\d/);
      }
      assert.deepEqual(upstream, []);

      const returnResponse=await chat({
        message:'Make it a round trip with 3 stops. I choose Mercedes-Benz V-Class.',
        history:[{role:'user',content:'We are 4 passengers travelling from Salzburg Airport to Hallstatt.'}]
      });
      const returnQuote=await returnResponse.json();
      assert.equal(returnResponse.status,200);
      assert.match(returnQuote.reply,/round trip.*82 km each way.*3 intermediate stops/);
      assert.match(returnQuote.reply,/V-Class: €493\.24 card \/ €468\.58 cash/);
      assert.equal(returnQuote.bookingTransfer.serviceType,'RETURN');
      assert.equal(returnQuote.bookingTransfer.intermediateStopsCount,3);
      assert.equal(returnQuote.bookingTransfer.vehicle,'V_CLASS');

      upstream.length=0;
      const tooManyStops=await chat({message:'We are 4 passengers travelling from Salzburg Airport to Hallstatt with 6 stops.'});
      const stopsFallback=await tooManyStops.json();
      assert.match(stopsFallback.reply,/up to five intermediate stops/);
      assert.equal(stopsFallback.bookingTransfer,undefined);
      assert.deepEqual(upstream,[]);

      global.fetch=async input=>{
        const url=new URL(String(input));
        if(url.hostname==='photon.komoot.io')return new Response(JSON.stringify({features:[{
          geometry:{coordinates:[13.0043,47.7933]},properties:{name:url.searchParams.get('q').includes('Airport')?'Salzburg Airport':'Hallstatt',city:'Salzburg'}
        }]}),{status:200,headers:{'Content-Type':'application/json'}});
        if(url.hostname==='router.project-osrm.org')return new Response('{}',{status:503});
        throw Error('Unexpected upstream request');
      };
      const failedResponse=await chat({message:'We are 4 passengers travelling from Salzburg Airport to Hallstatt. What is the fare?'});
      const failed=await failedResponse.json();
      assert.equal(failedResponse.status,200);
      assert.match(failed.reply,/could not verify the route.*booking form/i);
      assert.match(failed.reply,/V-Class.*€2\.80\/km.*Vito.*€2\.60\/km.*Renault.*€2\.50\/km/);
      assert.doesNotMatch(failed.reply,/Calculated one-way route|total fare.*€\s*\d/i);
      assert.equal(failed.bookingTransfer, undefined);
    }finally{global.fetch=originalFetch;}
  });
  const webhook = '/api/stripe/webhook';
  assert.equal((await post(webhook,{})).status,503);
  const booking = {
    requestId:randomUUID(), serviceType:'TOUR', tourKey:'salzburg-city', tourHours:3,
    pickupAddress:'Salzburg Central Train Station (Hbf)',pickupLoc:{lat:47.8131,lng:13.0450},
    dropoffAddress:'City Tour',flightNumber:'',waterPreference:'SPARKLING',babySeatsCount:1,
    childSeatsCount:1,boosterSeatsCount:1,skiEquipmentCount:2,specialRequests:'Test Ü & < >',
    pickupDateTime:'2099-05-12T11:45:00', passengerCount:2, vehicleCategory:'V_CLASS',
    paymentMethod:'PAY_TO_DRIVER_CASH',expectedCents:19950,
    customer:{fullName:'Test User',email:'test@example.com',phoneNumber:'+43 660 000 0000',
      commChannel:'EMAIL_ONLY',isCompanyInvoice:true,companyName:'QA & Test',taxNumber:'QA',billingStreet:'Salzburg'}
  };
  const routeBooking = {...booking,serviceType:'ONE_WAY',tourKey:null,tourHours:null,distanceKm:82,
    pickupAddress:'Salzburg Airport W. A. Mozart (SZG)',dropoffAddress:'Hallstatt Lahn Terminal',
    pickupLoc:{lat:47.7933,lng:13.0043},dropoffLoc:{lat:47.5622,lng:13.6493},flightNumber:'OS123',expectedCents:21812};
  const originalRouteFetch=global.fetch;
  global.fetch=async (input,options) => String(input).startsWith('https://router.project-osrm.org/')
    ? Promise.reject(new TypeError('isolated outbound route failure')) : originalRouteFetch(input,options);
  try {
    const routeFailure=await post('/api/bookings',routeBooking);
    assert.equal(routeFailure.status,503);
    assert.deepEqual(await routeFailure.json(),{success:false,
      error:'We could not verify this route right now. Please retry shortly.',code:'ROUTE_UNAVAILABLE'});
  } finally { global.fetch=originalRouteFetch; }
  assert.equal((await records.list()).length,0);
  for (const change of [{expectedCents:1},{passengerCount:7},{tourHours:2},{pickupDateTime:'2000-01-01T10:00:00'},
    {vehicleCategory:'UNKNOWN'}, {pickupLoc:null}, {pickupAddress:'Salzburg Airport (SZG)'},
    {waterPreference:'unknown'}, {customer:{...booking.customer,billingStreet:''}}, {intermediateStopsCount:1}]) {
    assert.equal((await post('/api/bookings',{...booking,...change})).status,422);
  }
  for (const date of ['2027-03-28T02:30:00','2027-10-31T02:30:00']) {
    await assert.rejects(require('../validate-booking')({...booking,pickupDateTime:date}),{statusCode:422});
  }
  const cashUpdate = records.update;
  let cashWriteFailed = false;
  records.update = async (before, changes) => {
    if (changes.notification && !cashWriteFailed) {
      cashWriteFailed = true;
      throw Error('Isolated cash notification write failure');
    }
    return cashUpdate(before, changes);
  };
  try {
    const failed=await post('/api/bookings',booking);
    assert.equal(failed.status,201);
    const failure=await failed.json();
    assert.equal(failure.success,true);
    const [savedCash] = await records.list();
    assert.equal(failure.booking.reference,savedCash.reference);
    assert.equal(failure.booking.status,'CONFIRMED');
    assert.equal(failure.notification.dispatched,false);
    assert.equal(savedCash.paymentStatus,'UNPAID');
    assert.equal(savedCash.notification,undefined);
  } finally {
    records.update = cashUpdate;
  }
  const recovery = await post('/api/bookings',booking);
  assert.equal(recovery.status,201);
  const recoveryData=await recovery.json();
  const recoveredCash = recoveryData.booking;
  assert.equal(recoveryData.notification.status,'NOT_SENT');
  assert.equal(recoveryData.notification.dispatched,false);
  assert.equal((await records.list()).length,1);
  assert.equal((await records.find(recoveredCash.reference)).notification.status,'NOT_SENT');
  const repeated = await Promise.all([1,2].map(async()=> (await (await post('/api/bookings', booking)).json()).booking));
  assert.equal(recoveredCash.pickupAtUtc,'2099-05-12T09:45:00.000Z');
  assert.equal(recoveredCash.returnAtUtc,null);
  assert.equal(repeated[0].reference,recoveredCash.reference);
  assert.match(repeated[0].reference,/^PET-\d{6}-001$/);
  assert.equal(repeated[0].reference,repeated[1].reference);
  assert.ok(repeated.every(row => !row.notification && !row.requestId));
  assert.equal((await post('/api/bookings',{...booking,specialRequests:'Different notes'})).status,409);
  assert.equal((await records.list()).length,1);
  const record = await records.find(repeated[0].reference);
  assert.equal(record.notification.status,'NOT_SENT');
  assert.equal(record.pickupAddress,booking.pickupAddress);
  assert.equal(record.dropoffAddress,'Salzburg City Tour');
  assert.equal(record.dropoffLoc,null);
  assert.equal(record.pricing.grossTotal,199.50);
  for (const [key,value] of Object.entries(booking.customer)) assert.equal(record.customer[key],value);
  const manifest = record.notification.channels.ownerAlert.whatsAppManifest;
  for (const detail of ['Pickup: Salzburg Central Train Station (Hbf)', 'Destination: Salzburg City Tour',
    'baby 1', 'child 1', 'booster 1', 'Ski gear: 2', 'SPARKLING', 'EMAIL_ONLY', 'Test Ü & < >'])
    assert.ok(manifest.includes(detail));
  assert.ok(!manifest.includes('QA & Test'));
  const email = require('../notifications').buildCustomerEmail(record);
  assert.ok(email.html.includes(booking.pickupAddress) && email.text.includes(booking.pickupAddress));
  assert.equal((await post('/api/bookings',{...booking,paymentMethod:'STRIPE_ONLINE'})).status,503);
  const fixture = randomUUID();
  process.env.STRIPE_SECRET_KEY = ['sk','test',fixture].join('_');
  process.env.STRIPE_PUBLISHABLE_KEY = ['pk','test',fixture].join('_');
  process.env.STRIPE_WEBHOOK_SECRET = randomUUID();
  const { liveModeEnabled } = require('../notifications');
  process.env.VERCEL_ENV = 'production';
  assert.equal(liveModeEnabled(),false);
  assert.equal((await fetch(base + '/api/health')).headers.get('x-robots-tag'),'noindex');
  assert.equal((await (await fetch(base + '/api/stripe/config')).json()).mode,'test');
  process.env.PUBLIC_INDEXING_ENABLED='true';
  assert.equal(liveModeEnabled(),false,'Public indexing must not enable live Stripe or notifications.');
  assert.equal((await fetch(base + '/')).headers.get('x-robots-tag'),null,'Approved Production public pages may be indexed without live payments.');
  for(const route of ['/api/health','/account.html/','/de/account.html/','/booking/details.html/','/de/booking/review.html/','/card-preview/','/logo/','/visiting-card/','/stripe-test-checkout.html'])
    assert.equal((await fetch(base+route,{redirect:'manual'})).headers.get('x-robots-tag'),'noindex',`${route} must remain noindex.`);
  process.env.VERCEL_ENV='preview';
  assert.equal((await fetch(base + '/')).headers.get('x-robots-tag'),'noindex','Preview must remain noindex even with the flag set.');
  delete process.env.PUBLIC_INDEXING_ENABLED;
  process.env.VERCEL_ENV='production';
  process.env.PETRANS_LIVE_MODE = 'true';
  assert.equal(liveModeEnabled(),true);
  assert.equal((await (await fetch(base + '/api/stripe/config')).json()).configured,false);
  process.env.VERCEL_ENV = 'preview';
  assert.equal(liveModeEnabled(),false);
  delete process.env.PETRANS_LIVE_MODE;
  delete process.env.VERCEL_ENV;
  const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
  const card = (await (await post('/api/bookings',{...booking,requestId:randomUUID(),paymentMethod:'STRIPE_ONLINE',expectedCents:21000})).json()).booking;
  const cashSwitchCard = (await (await post('/api/bookings',{
    ...booking,requestId:randomUUID(),paymentMethod:'STRIPE_ONLINE',expectedCents:21000
  })).json()).booking;
  const cashSwitchRecord = await records.find(cashSwitchCard.reference);
  assert.equal(await records.update(cashSwitchRecord,{stripePaymentIntentId:'pi_fixture_cash'}),true);
  const stripeModule = require.cache[require.resolve('stripe')];
  const realStripeExport = stripeModule.exports;
  let cancelCount = 0;
  stripeModule.exports = () => ({paymentIntents:{
    retrieve:async () => ({id:'pi_fixture_cash',currency:'eur',amount:21000,livemode:false,
      metadata:{bookingReference:cashSwitchCard.reference},status:'requires_payment_method'}),
    cancel:async () => { cancelCount++; return {status:'canceled'}; }
  }});
  try {
    const switchBody = {...booking,paymentMethod:'PAY_TO_DRIVER_CASH',expectedCents:19950,
      bookingReference:cashSwitchCard.reference};
    const switchRoute = '/api/stripe/switch-to-cash';
    assert.equal((await post(switchRoute,switchBody)).status,404);
    assert.equal((await post(switchRoute,{...switchBody,expectedCents:1},
      {'X-Booking-Token':cashSwitchCard.id})).status,422);
    assert.equal((await post(switchRoute,{...switchBody,specialRequests:'Changed trip'},
      {'X-Booking-Token':cashSwitchCard.id})).status,409);
    assert.equal(cancelCount,0);
    const switched = await post(switchRoute,switchBody,{'X-Booking-Token':cashSwitchCard.id});
    assert.equal(switched.status,200);
    const switchedData=await switched.json();
    const switchedBooking = switchedData.booking;
    assert.equal(switchedData.notification.status,'NOT_SENT');
    assert.equal(switchedData.notification.dispatched,false);
    assert.equal(switchedBooking.reference,cashSwitchCard.reference);
    assert.equal(switchedBooking.pricing.grossTotal,199.50);
    assert.equal(switchedBooking.paymentMethod,'PAY_TO_DRIVER_CASH');
    assert.equal(switchedBooking.paymentStatus,'UNPAID');
    assert.equal(switchedBooking.status,'CONFIRMED');
    assert.equal(cancelCount,1);
    assert.equal((await post(switchRoute,switchBody,{'X-Booking-Token':cashSwitchCard.id})).status,200);
    assert.equal(cancelCount,1);
    assert.equal((await records.find(cashSwitchCard.reference)).notification.status,'NOT_SENT');
  } finally {
    stripeModule.exports = realStripeExport;
  }
  const unstartedCard = (await (await post('/api/bookings',{
    ...booking,requestId:randomUUID(),paymentMethod:'STRIPE_ONLINE',expectedCents:21000
  })).json()).booking;
  const fallbackToCash = await post('/api/stripe/switch-to-cash',{
    ...booking,paymentMethod:'PAY_TO_DRIVER_CASH',expectedCents:19950,bookingReference:unstartedCard.reference
  },{'X-Booking-Token':unstartedCard.id});
  assert.equal(fallbackToCash.status,200);
  assert.equal((await fallbackToCash.json()).booking.pricing.grossTotal,199.50);
  const checkoutBookingResponse = await post('/api/bookings',{
    ...booking,requestId:randomUUID(),paymentMethod:'STRIPE_ONLINE',expectedCents:21000
  });
  assert.equal(checkoutBookingResponse.status,201,JSON.stringify(await checkoutBookingResponse.clone().json()));
  const checkoutCard = (await checkoutBookingResponse.json()).booking;
  const sessions = new Map();
  let checkoutCreateCount = 0;
  let lastCheckoutParams;
  let checkoutRefundedCents=0;
  const checkoutRequests = new Map();
  let checkoutTimeoutAfterCreate=false;
  stripeModule.exports = () => ({
    refunds:{list:async params=>({has_more:false,data:[{id:'re_'+params.charge,charge:params.charge,
      payment_intent:params.charge.slice(3),currency:'eur',amount:checkoutRefundedCents,status:'succeeded'}]})},
    checkout:{sessions:{
      create:async (params,options) => {
        // Endive rejects the retired Checkout creation parameter. Do not let
        // this provider fixture accept requests the deployed Stripe API rejects.
        assert.equal(Object.hasOwn(params,'payment_method_types'),false);
        assert.deepEqual(params.allowed_payment_method_types,['card']);
        assert.deepEqual(params.adaptive_pricing,{enabled:false});
        assert.equal(Object.hasOwn(params,'expires_at'),false);
        const previous=checkoutRequests.get(options.idempotencyKey);
        if(previous){assert.deepEqual(params,previous.params);return previous.session;}
        checkoutCreateCount++;
        lastCheckoutParams=params;
        const id='cs_test_fixture_' + checkoutCreateCount;
        const session={id,status:'open',payment_status:'unpaid',mode:params.mode,currency:params.currency,
          adaptive_pricing:params.adaptive_pricing,
          livemode:false,amount_total:params.line_items[0].price_data.unit_amount,
          client_reference_id:params.client_reference_id,metadata:params.metadata,
          url:'https://checkout.stripe.com/c/pay/' + id,payment_intent:'pi_checkout_fixture_' + checkoutCreateCount};
        sessions.set(id,session);
        checkoutRequests.set(options.idempotencyKey,{params,session});
        if(checkoutTimeoutAfterCreate){checkoutTimeoutAfterCreate=false;throw Error('Synthetic provider response timeout');}
        return session;
      },
      retrieve:async id=>sessions.get(id),
      expire:async id=>{const session={...sessions.get(id),status:'expired'};sessions.set(id,session);return session;}
    }},
    paymentIntents:{retrieve:async id=>({id,status:'succeeded',livemode:false,currency:'eur',amount:21000,
      amount_received:21000,metadata:[...sessions.values()].find(session=>session.payment_intent===id)?.metadata,
      latest_charge:{id:'ch_'+id,payment_intent:id,paid:true,captured:true,amount:21000,amount_captured:21000,
        amount_refunded:checkoutRefundedCents,currency:'eur',livemode:false}})},
    webhooks:stripe.webhooks
  });
  try {
    const checkoutRoute='/api/stripe/create-checkout-session';
    const checkoutHeaders={'X-Booking-Token':checkoutCard.id};
    assert.equal((await post(checkoutRoute,{bookingReference:checkoutCard.reference,expectedCents:1},checkoutHeaders)).status,409);
    const originKeys=['VERCEL','VERCEL_ENV','VERCEL_URL','PETRANS_PUBLIC_URL'];
    const originalOriginEnv=Object.fromEntries(originKeys.map(key=>[key,process.env[key]]));
    let checkoutResponse;
    try {
      process.env.VERCEL='1';process.env.VERCEL_ENV='production';
      delete process.env.VERCEL_URL;delete process.env.PETRANS_PUBLIC_URL;
      const withoutTrustedOrigin=await post(checkoutRoute,{bookingReference:checkoutCard.reference,expectedCents:21000,language:'en'},
        {...checkoutHeaders,host:'attacker.invalid'});
      assert.equal(withoutTrustedOrigin.status,503);
      assert.equal(checkoutCreateCount,0);

      process.env.VERCEL_URL='petrans-production-fixture.vercel.app';
      const productionDeploymentUrlOnly=await post(checkoutRoute,{bookingReference:checkoutCard.reference,expectedCents:21000,language:'en'},
        {...checkoutHeaders,host:'attacker.invalid'});
      assert.equal(productionDeploymentUrlOnly.status,503);
      assert.equal(checkoutCreateCount,0);

      process.env.PETRANS_PUBLIC_URL='https://petrans-canonical-fixture.example';
      const productionOriginCard=(await (await post('/api/bookings',{
        ...booking,requestId:randomUUID(),paymentMethod:'STRIPE_ONLINE',expectedCents:21000
      })).json()).booking;
      const productionOriginCheckout=await post(checkoutRoute,{bookingReference:productionOriginCard.reference,expectedCents:21000,language:'en'},
        {'X-Booking-Token':productionOriginCard.id,host:'attacker.invalid'});
      assert.equal(productionOriginCheckout.status,200);
      assert.match(lastCheckoutParams.success_url,/^https:\/\/petrans-canonical-fixture\.example\/booking\.html\?/);
      assert.match(lastCheckoutParams.cancel_url,/^https:\/\/petrans-canonical-fixture\.example\/booking\.html\?/);

      delete process.env.PETRANS_PUBLIC_URL;
      process.env.VERCEL_ENV='preview';process.env.VERCEL_URL='petrans-qa-fixture.vercel.app';
      process.env.PETRANS_PUBLIC_URL='http://untrusted-fixture.invalid';
      const invalidConfiguredOrigin=await post(checkoutRoute,{bookingReference:checkoutCard.reference,expectedCents:21000,language:'en'},
        {...checkoutHeaders,host:'attacker.invalid'});
      assert.equal(invalidConfiguredOrigin.status,503);
      assert.equal(checkoutCreateCount,1);
      delete process.env.PETRANS_PUBLIC_URL;
      checkoutResponse=await post(checkoutRoute,{bookingReference:checkoutCard.reference,expectedCents:21000,language:'en'},
        {...checkoutHeaders,host:'attacker.invalid'});
      assert.equal(checkoutResponse.status,200);
      assert.match(lastCheckoutParams.success_url,/^https:\/\/petrans-qa-fixture\.vercel\.app\/booking\.html\?/);
      assert.match(lastCheckoutParams.cancel_url,/^https:\/\/petrans-qa-fixture\.vercel\.app\/booking\.html\?/);
    } finally {
      for(const [key,value] of Object.entries(originalOriginEnv)){if(value===undefined)delete process.env[key];else process.env[key]=value;}
    }
    assert.equal(checkoutResponse.status,200);
    const checkoutResult=await checkoutResponse.json();
    assert.equal(checkoutResult.mode,'test');
    assert.equal(checkoutResult.amountEur,210);
    assert.match(checkoutResult.url,/^https:\/\/checkout\.stripe\.com\//);
    assert.equal(lastCheckoutParams.line_items[0].price_data.unit_amount,21000);
    assert.equal(lastCheckoutParams.payment_intent_data.metadata.bookingReference,checkoutCard.reference);
    assert.equal(lastCheckoutParams.metadata.customerName,'Test User');
    assert.equal(lastCheckoutParams.metadata.customerPhone,'+43 660 000 0000');
    assert.equal(lastCheckoutParams.locale,'en');
    assert.equal((await (await records.find(checkoutCard.reference)).paymentStatus),'PENDING_ONLINE_PAYMENT');
    const repeatedCheckout=await post(checkoutRoute,{bookingReference:checkoutCard.reference,expectedCents:21000,language:'en'},checkoutHeaders);
    assert.equal((await repeatedCheckout.json()).sessionId,checkoutResult.sessionId);
    assert.equal(checkoutCreateCount,2);
    const checkoutStatus=await fetch(base+'/api/stripe/session-status?ref='+encodeURIComponent(checkoutCard.reference)+
      '&session_id='+encodeURIComponent(checkoutResult.sessionId),{headers:checkoutHeaders});
    assert.equal(checkoutStatus.status,200);
    assert.equal((await checkoutStatus.json()).status,'open');

    sessions.set(checkoutResult.sessionId,{...sessions.get(checkoutResult.sessionId),status:'expired'});
    const retryCheckout=await post(checkoutRoute,{bookingReference:checkoutCard.reference,expectedCents:21000,language:'en'},checkoutHeaders);
    assert.equal(retryCheckout.status,200);
    const retryCheckoutResult=await retryCheckout.json();
    assert.notEqual(retryCheckoutResult.sessionId,checkoutResult.sessionId);
    assert.equal(checkoutCreateCount,3);
    assert.equal((await records.find(checkoutCard.reference)).stripeCheckoutAttempts,2);

    const cashCheckoutCard=(await (await post('/api/bookings',{
      ...booking,requestId:randomUUID(),paymentMethod:'STRIPE_ONLINE',expectedCents:21000
    })).json()).booking;
    const cashSessionResponse=await post(checkoutRoute,{bookingReference:cashCheckoutCard.reference,expectedCents:21000,language:'en'},
      {'X-Booking-Token':cashCheckoutCard.id});
    assert.equal(cashSessionResponse.status,200);
    const cashSession=await cashSessionResponse.json();
    const switchBody={...booking,paymentMethod:'PAY_TO_DRIVER_CASH',expectedCents:19950,
      bookingReference:cashCheckoutCard.reference};
    const switchedCheckout=await post('/api/stripe/switch-to-cash',switchBody,{'X-Booking-Token':cashCheckoutCard.id});
    assert.equal(switchedCheckout.status,200);
    const switchedBooking=(await switchedCheckout.json()).booking;
    assert.equal(switchedBooking.paymentStatus,'UNPAID');
    assert.equal(switchedBooking.paymentMethod,'PAY_TO_DRIVER_CASH');
    assert.equal(switchedBooking.status,'CONFIRMED');
    assert.equal(switchedBooking.pricing.grossTotal,199.50);
    assert.equal(switchedBooking.stripeCheckoutSessionId,null);
    assert.equal(sessions.get(cashSession.sessionId).status,'expired');

    const paidSession={...sessions.get(retryCheckoutResult.sessionId),status:'complete',payment_status:'paid'};
    sessions.set(retryCheckoutResult.sessionId,paidSession);
    const checkoutEvent={id:'evt_checkout_fixture_1',type:'checkout.session.completed',data:{object:paidSession}};
    const sendCheckout=event=>post('/api/stripe/webhook',event,{'stripe-signature':stripe.webhooks.generateTestHeaderString({
      payload:JSON.stringify(event),secret:process.env.STRIPE_WEBHOOK_SECRET
    })});
    const earlyCard=(await (await post('/api/bookings',{
      ...booking,requestId:randomUUID(),paymentMethod:'STRIPE_ONLINE',expectedCents:21000
    })).json()).booking;
    const earlyCheckout=await post(checkoutRoute,{bookingReference:earlyCard.reference,expectedCents:21000,language:'en'},
      {'X-Booking-Token':earlyCard.id});
    assert.equal(earlyCheckout.status,200);
    const earlySessionId=(await earlyCheckout.json()).sessionId;
    const earlySession={...sessions.get(earlySessionId),status:'complete',payment_status:'paid'};
    sessions.set(earlySessionId,earlySession);
    const earlyIntent={id:'evt_intent_before_session',type:'payment_intent.succeeded',data:{object:{
      id:earlySession.payment_intent,status:'succeeded',currency:'eur',livemode:false,
      amount:21000,amount_received:21000,metadata:earlySession.metadata
    }}};
    const earlyOutboxCount=require('../notifications').loadOutbox().length;
    assert.equal((await sendCheckout(earlyIntent)).status,200);
    assert.equal((await records.find(earlyCard.reference)).paymentStatus,'PAID_TEST_MODE');
    assert.equal((await sendCheckout(earlyIntent)).status,200);
    assert.equal((await sendCheckout({id:'evt_session_after_intent',type:'checkout.session.completed',
      data:{object:earlySession}})).status,200);
    assert.equal(require('../notifications').loadOutbox().length,earlyOutboxCount+2);
    const checkoutOutboxCount=require('../notifications').loadOutbox().length;
    assert.equal((await sendCheckout(checkoutEvent)).status,200);
    assert.equal((await sendCheckout(checkoutEvent)).status,200);
    const paidCheckout=await records.find(checkoutCard.reference);
    assert.equal(paidCheckout.paymentStatus,'PAID_TEST_MODE');
    assert.equal(paidCheckout.status,'CONFIRMED');
    assert.deepEqual(paidCheckout.stripeWebhookEvents,['evt_checkout_fixture_1']);
    assert.equal(require('../notifications').loadOutbox().length,checkoutOutboxCount+2);
    const paidStatus=await fetch(base+'/api/stripe/session-status?ref='+encodeURIComponent(checkoutCard.reference)+
      '&session_id='+encodeURIComponent(retryCheckoutResult.sessionId),{headers:checkoutHeaders});
    assert.equal((await paidStatus.json()).status,'paid');
    const refundEvent={id:'evt_checkout_partial_refund',type:'charge.refunded',data:{object:{
      id:'ch_'+paidSession.payment_intent,payment_intent:paidSession.payment_intent,amount_refunded:1}}};
    checkoutRefundedCents=1000;
    assert.equal((await sendCheckout(refundEvent)).status,200);
    assert.equal((await sendCheckout(refundEvent)).status,200);
    assert.equal((await records.find(checkoutCard.reference)).paymentStatus,'PARTIALLY_REFUNDED_TEST_MODE');
    checkoutRefundedCents=21000;
    assert.equal((await sendCheckout({...refundEvent,id:'evt_checkout_full_refund'})).status,200);
    assert.equal((await sendCheckout({id:'evt_refund_updated_fixture',type:'refund.updated',data:{object:{
      id:'re_fixture',charge:'ch_'+paidSession.payment_intent,payment_intent:paidSession.payment_intent,status:'succeeded'}}})).status,200);
    assert.equal((await sendCheckout(checkoutEvent)).status,200); // Late success must not restore PAID.
    const refundedCheckout=await records.find(checkoutCard.reference);
    assert.equal(refundedCheckout.paymentStatus,'REFUNDED_TEST_MODE');
    assert.equal(refundedCheckout.status,'CONFIRMED');
    assert.equal(require('../notifications').loadOutbox().length,checkoutOutboxCount+2);
    const refundedStatus=await fetch(base+'/api/stripe/session-status?ref='+encodeURIComponent(checkoutCard.reference)+
      '&session_id='+encodeURIComponent(retryCheckoutResult.sessionId),{headers:checkoutHeaders});
    assert.equal((await refundedStatus.json()).status,'refunded');
    const timeoutCard=(await (await post('/api/bookings',{
      ...booking,requestId:randomUUID(),paymentMethod:'STRIPE_ONLINE',expectedCents:21000
    })).json()).booking;
    const timeoutHeaders={'X-Booking-Token':timeoutCard.id};
    const beforeTimeoutCount=checkoutCreateCount;
    checkoutTimeoutAfterCreate=true;
    assert.equal((await post(checkoutRoute,{bookingReference:timeoutCard.reference,expectedCents:21000,language:'de'},timeoutHeaders)).status,503);
    assert.equal((await records.find(timeoutCard.reference)).paymentStatus,'PENDING_ONLINE_PAYMENT');
    const retryAfterTimeout=await post(checkoutRoute,{bookingReference:timeoutCard.reference,expectedCents:21000,language:'en'},timeoutHeaders);
    assert.equal(retryAfterTimeout.status,200);
    assert.equal(checkoutCreateCount,beforeTimeoutCount+1);
    assert.equal(lastCheckoutParams.locale,'en'); // Stored booking language, not mutable request input.
    assert.equal((await records.find(timeoutCard.reference)).stripeCheckoutSessionId,(await retryAfterTimeout.json()).sessionId);
  } finally {
    stripeModule.exports=realStripeExport;
  }
  const params = {bookingReference:card.reference, expectedCents:1};
  const create = '/api/stripe/create-payment-intent';
  assert.equal((await post(create,params)).status,410);
  assert.equal((await post(create,params,{'X-Booking-Token':card.id})).status,410);
  assert.equal(card.requestId,undefined);
  const privateRecord = await records.find(card.reference);
  assert.ok(privateRecord.requestId);
  assert.equal(await records.update(privateRecord,{stripePaymentIntentId:'fixture'}),true);
  const paymentOutboxCount=require('../notifications').loadOutbox().length;
  const event = {type:'payment_intent.succeeded',data:{object:{
    id:'fixture',livemode:false,metadata:{bookingReference:card.reference},amount:21000,
    amount_received:21000,currency:'eur',status:'succeeded'
  }}};
  const send = data=>post(webhook,data,{'stripe-signature':stripe.webhooks.generateTestHeaderString({
    payload:JSON.stringify(data),secret:process.env.STRIPE_WEBHOOK_SECRET
  })});
  assert.equal((await post(webhook,event)).status,400);
  assert.equal((await send({...event,data:{object:{...event.data.object,metadata:{bookingReference:'PET-209912-999'}}}})).status,409);
  for (const change of [{amount:1},{amount_received:1},{currency:'usd'},{id:'different'},{livemode:true}]) {
    assert.equal((await send({...event,data:{object:{...event.data.object,...change}}})).status,409);
  }
  assert.equal((await records.find(card.reference)).paymentStatus,'PENDING_ONLINE_PAYMENT');
  const originalUpdate = records.update;
  let failedNotificationWrite = false;
  records.update = async (before, changes) => {
    if (changes.notification && !failedNotificationWrite) {
      failedNotificationWrite = true;
      throw Error('Isolated notification write failure');
    }
    return originalUpdate(before, changes);
  };
  try {
    // A verified payment is acknowledged even if the independent notification
    // state write fails; replay recovers delivery without charging again.
    assert.equal((await send(event)).status,200);
    const interrupted = await records.find(card.reference);
    assert.equal(interrupted.paymentStatus,'PAID_TEST_MODE');
    assert.equal(interrupted.notification,undefined);
  } finally {
    records.update = originalUpdate;
  }
  assert.equal((await send(event)).status,200);
  const paid = await records.find(card.reference);
  assert.equal(paid.paymentStatus,'PAID_TEST_MODE');
  assert.equal(paid.status,'CONFIRMED');
  assert.equal((await send(event)).status,200);
  assert.deepEqual(await records.find(card.reference),paid);
  assert.equal(require('../notifications').loadOutbox().length,paymentOutboxCount+2);
  await t.test('fresh process restores bookings and refuses production file fallback', async () => {
    const {execFileSync} = require('node:child_process');
    const storePath = require.resolve('../booking-store');
    const bookingFile = path.join(process.env.PETRANS_DATA_DIR,'bookings.json');
    const beforeRestart = fs.readFileSync(bookingFile,'utf8');
    const expectedRows = records.list().then(rows => rows.length);
    const verify = `
      const assert = require('node:assert/strict');
      const records = require(process.argv[1]);
      (async () => {
        const paid = await records.find(process.argv[2]);
        assert.equal(paid.paymentStatus, 'PAID_TEST_MODE');
        assert.equal(paid.status, 'CONFIRMED');
        const rows = await records.list();
        assert.equal(rows.length, Number(process.argv[3]));
        const month = new Intl.DateTimeFormat('sv-SE', {
          timeZone:'Europe/Vienna',year:'numeric',month:'2-digit'
        }).format(new Date()).replace('-', '');
        const prefix = 'PET-' + month + '-';
        const maximum = Math.max(...rows.filter(b=>b.reference.startsWith(prefix)).map(b=>Number(b.reference.slice(prefix.length))));
        const next = await records.nextReference();
        assert.equal(Number(next.slice(prefix.length)), maximum + 1);
        console.log('Restored records and sequence OK');
      })().catch(() => process.exit(1));
    `;
    const env = {NODE_ENV:'test',PETRANS_DATA_DIR:process.env.PETRANS_DATA_DIR};
    assert.match(execFileSync(process.execPath,['-e',verify,storePath,card.reference,String(await expectedRows)],
      {env,encoding:'utf8',timeout:10000}),/Restored records and sequence OK/);
    assert.equal(fs.readFileSync(bookingFile,'utf8'),beforeRestart);
    const production = `
      const assert = require('node:assert/strict');
      const records = require(process.argv[1]);
      (async () => {
        await assert.rejects(records.list(), /Missing booking storage configuration/);
        await assert.rejects(records.nextReference(), /Missing booking storage configuration/);
        console.log('Production fallback blocked');
      })().catch(() => process.exit(1));
    `;
    assert.match(execFileSync(process.execPath,['-e',production,storePath],
      {env:{...env,NODE_ENV:'production'},encoding:'utf8',timeout:10000}),/Production fallback blocked/);
    assert.equal(fs.readFileSync(bookingFile,'utf8'),beforeRestart);
  });
  await t.test('Brevo retries only the unaccepted channel with a stable key', async () => {
    const {dispatchBookingNotifications} = require('../notifications');
    const originalFetch = global.fetch;
    const calls = [];
    process.env.BREVO_API_KEY = 'isolated-fixture';
    process.env.NOTIFICATIONS_ENABLED = 'true';
    process.env.NOTIFICATIONS_LIVE_MODE = 'true';
    process.env.VERCEL_ENV = 'production';
    process.env.PETRANS_LIVE_MODE = 'false';
    global.fetch = async (url, options) => {
      assert.equal(url,'https://api.brevo.com/v3/smtp/email');
      assert.equal(options.headers['api-key'],'isolated-fixture');
      const body = JSON.parse(options.body);
      calls.push(body);
      const rejected = body.to[0].email === 'test@example.com' && calls.length <= 2;
      return new Response(JSON.stringify(rejected ? {} : {messageId:'fixture-' + calls.length}),
        {status: rejected ? 429 : 201});
    };
    try {
      await assert.rejects(dispatchBookingNotifications(record),/incomplete/);
      const partial = await records.find(record.reference);
      assert.equal(partial.notification.status,'DELIVERY_INCOMPLETE');
      const result = await dispatchBookingNotifications(partial);
      assert.equal(result.status,'ACCEPTED');
      assert.equal(calls.length,3);
      assert.equal(calls[0].headers.idempotencyKey,calls[2].headers.idempotencyKey);
      assert.notEqual(calls[0].headers.idempotencyKey,calls[1].headers.idempotencyKey);
      assert.equal(result.channels.ownerAlert.brevoMessageId,partial.notification.channels.ownerAlert.brevoMessageId);
    } finally {
      global.fetch = originalFetch;
      for (const key of ['BREVO_API_KEY','BREVO_SANDBOX_MODE','NOTIFICATIONS_ENABLED','NOTIFICATIONS_LIVE_MODE','VERCEL_ENV','PETRANS_LIVE_MODE']) delete process.env[key];
    }
  });
  await t.test('controlled Preview sends customer and official owner mail separately without resending accepted channels',async()=>{
    const {dispatchBookingNotifications}=require('../notifications');
    const originalFetch=global.fetch;
    const keys=['BREVO_API_KEY','BREVO_SANDBOX_MODE','NOTIFICATIONS_ENABLED','NOTIFICATIONS_CONTROLLED_TEST','VERCEL_ENV'];
    const prior=Object.fromEntries(keys.map(key=>[key,process.env[key]]));
    const sent=[];
    Object.assign(process.env,{BREVO_API_KEY:'isolated-fixture',BREVO_SANDBOX_MODE:'false',
      NOTIFICATIONS_ENABLED:'true',NOTIFICATIONS_CONTROLLED_TEST:'true',VERCEL_ENV:'preview'});
    global.fetch=async(_url,options)=>{const body=JSON.parse(options.body);sent.push(body);
      return new Response(JSON.stringify({messageId:'controlled-'+sent.length}),{status:201});};
    try{
      const fresh=await records.insert({...record,id:randomUUID(),customer:{...record.customer,
        fullName:'Test User',email:'hello@hanzlaahmad.com'},testMode:true,notification:undefined},randomUUID());
      const accepted=await dispatchBookingNotifications(fresh);
      assert.equal(accepted.status,'ACCEPTED');
      assert.ok(sent.every(item=>item.subject.startsWith('[TEST] ')));
      assert.match(sent.find(item=>item.to[0].email==='info@petranstaxisalzburg.com').textContent,/DO NOT DISPATCH/);
      assert.deepEqual(sent.map(item=>item.to[0].email).sort(),
        ['hello@hanzlaahmad.com','info@petranstaxisalzburg.com']);
      assert.equal((await dispatchBookingNotifications(await records.find(fresh.reference))).status,'ACCEPTED');
      assert.equal(sent.length,2);
      const excluded=await records.insert({...record,id:randomUUID(),customer:{...record.customer,
        fullName:'Test User',email:'test@example.com'},notification:undefined},randomUUID());
      assert.equal((await dispatchBookingNotifications(excluded)).status,'NOT_SENT');
      assert.equal(sent.length,2);
    }finally{global.fetch=originalFetch;
      for(const key of keys){if(prior[key]===undefined)delete process.env[key];else process.env[key]=prior[key];}}
  });
  await t.test('concurrent live dispatch claims persist before provider calls and exclude a second sender',async()=>{
    const {dispatchBookingNotifications}=require('../notifications');
    const originalFetch=global.fetch;
    const originalUpdate=records.update;
    let release,progressSaved,providerCalls=0;
    const gate=new Promise(resolve=>{release=resolve;});
    const saved=new Promise(resolve=>{progressSaved=resolve;});
    const fresh=await records.insert({...record,id:randomUUID(),notification:undefined},randomUUID());
    process.env.BREVO_API_KEY='isolated-fixture';process.env.BREVO_SANDBOX_MODE='true';process.env.NOTIFICATIONS_ENABLED='true';
    process.env.NODE_ENV='test';process.env.VERCEL_ENV='preview';process.env.PETRANS_LIVE_MODE='false';
    records.update=async(before,changes)=>{
      const updated=await originalUpdate(before,changes);
      if(updated && changes.notification?.status==='PENDING' && changes.notification.channels.ownerAlert.dispatched)progressSaved();
      return updated;
    };
    global.fetch=async(url,options)=>{
      assert.equal(url,'https://api.brevo.com/v3/smtp/email');const call=++providerCalls;
      if(JSON.parse(options.body).to[0].email==='test@example.com')await gate;
      return new Response(JSON.stringify({messageId:'accepted-'+call}),{status:201});
    };
    try{
      const first=dispatchBookingNotifications(fresh);
      await saved;
      const claimed=await records.find(fresh.reference);
      assert.equal(claimed.notification.status,'PENDING');assert.ok(claimed.notification.leaseToken);
      assert.equal(claimed.notification.channels.ownerAlert.dispatched,true);
      assert.equal(claimed.notification.channels.customerEmail.dispatched,false);
      await assert.rejects(dispatchBookingNotifications(fresh),/already in progress/);
      release();const result=await first;
      assert.equal(providerCalls,2);assert.equal(result.status,'ACCEPTED');
      assert.equal(result.leaseToken,null);assert.equal(result.nextAttemptAt,null);
    }finally{
      release();global.fetch=originalFetch;records.update=originalUpdate;
      for(const key of ['BREVO_API_KEY','BREVO_SANDBOX_MODE','NOTIFICATIONS_ENABLED','VERCEL_ENV','PETRANS_LIVE_MODE'])delete process.env[key];
    }
  });
  await t.test('payment lifecycle email is localized, durable and idempotent',async()=>{
    const {buildLifecycleEmail,dispatchBookingNotifications}=require('../notifications');
    const originalFetch=global.fetch;let providerCalls=0;
    const fresh=await records.insert({...record,id:randomUUID(),paymentMethod:'STRIPE_ONLINE',
      paymentStatus:'PAID_TEST_MODE',status:'CONFIRMED',notification:undefined,notificationEvents:undefined},randomUUID());
    const german=buildLifecycleEmail({...fresh,customer:{...fresh.customer,preferredLanguage:'de'}},'payment_confirmed');
    assert.match(german.subject,/Zahlung eingegangen/);assert.match(german.text,/Buchung ist bestätigt/);
    assert.match(german.html,/<html lang="de">/);assert.doesNotMatch(german.html,/PRIVATE_FIXTURE/);
    process.env.BREVO_API_KEY='isolated-fixture';process.env.BREVO_SANDBOX_MODE='true';process.env.NOTIFICATIONS_ENABLED='true';
    process.env.VERCEL_ENV='preview';process.env.PETRANS_LIVE_MODE='false';
    global.fetch=async(_url,options)=>{providerCalls++;const body=JSON.parse(options.body);
      assert.equal(body.to[0].email,'test@example.com');assert.match(body.subject,/Payment received/);
      assert.match(body.headers.idempotencyKey,/^[0-9a-f-]{36}$/);
      assert.equal(body.headers['X-Sib-Sandbox'],'drop');
      return new Response(JSON.stringify({messageId:'payment-fixture'}),{status:201});};
    try{
      const first=await dispatchBookingNotifications(fresh,'payment_confirmed');
      assert.equal(first.status,'ACCEPTED');assert.equal(first.eventType,'payment_confirmed');
      const saved=await records.find(fresh.reference);
      assert.equal(saved.notificationEvents.payment_confirmed.channels.customerEmail.brevoMessageId,'payment-fixture');
      assert.equal((await dispatchBookingNotifications(saved,'payment_confirmed')).status,'ACCEPTED');
      assert.equal(providerCalls,1,'duplicate event must not send a second email');
    }finally{
      global.fetch=originalFetch;
      for(const key of ['BREVO_API_KEY','BREVO_SANDBOX_MODE','NOTIFICATIONS_ENABLED','VERCEL_ENV','PETRANS_LIVE_MODE'])delete process.env[key];
    }
  });
  await t.test('AI booking stays disabled by default and is hard-disabled in Production even with a valid secret',async()=>{
    const originalFetch=global.fetch;const baseline=(await records.list()).length;
    const envKeys=['NODE_ENV','VERCEL_ENV','PETRANS_LIVE_MODE','NOTIFICATIONS_ENABLED','AI_BOOKING_ENABLED','AI_BOOKING_SIGNING_SECRET','BREVO_API_KEY','BREVO_SANDBOX_MODE'];
    const originalEnv=Object.fromEntries(envKeys.map(key=>[key,process.env[key]]));
    let geocodeCalls=0;
    process.env.NODE_ENV='production';process.env.VERCEL_ENV='production';process.env.PETRANS_LIVE_MODE='false';
    process.env.NOTIFICATIONS_ENABLED='false';process.env.AI_BOOKING_ENABLED='false';delete process.env.AI_BOOKING_SIGNING_SECRET;
    global.fetch=async(input,options)=>{
      const url=new URL(String(input));
      if(url.hostname==='photon.komoot.io'){
        geocodeCalls++;
        const feature=/airport/i.test(url.searchParams.get('q')||'')
          ? {geometry:{coordinates:[13.0043,47.7933]},properties:{name:'Salzburg Airport',city:'Salzburg',osm_value:'aerodrome'}}
          : /hallstatt/i.test(url.searchParams.get('q')||'')
            ? {geometry:{coordinates:[13.6493,47.5622]},properties:{name:'Hallstatt',city:'Hallstatt',osm_value:'village'}}
            : {geometry:{coordinates:[13.04,47.8]},properties:{name:'Salzburg Old Town',city:'Salzburg',osm_value:'city'}};
        return new Response(JSON.stringify({features:[feature]}),{status:200});
      }
      if(url.hostname==='router.project-osrm.org')return new Response(JSON.stringify({routes:[{distance:82000}]}),{status:200});
      return originalFetch(input,options);
    };
    const pickupDateTime=require('../public/vienna-time').wallTime(new Date(Date.now()+3600000)).slice(0,16)+':00';
    const payload={serviceType:'TOUR',tourKey:'salzburg-city',tourHours:3,pickupAddress:'Salzburg Old Town',pickupDateTime,
      passengerCount:2,vehicleCategory:'E_CLASS',paymentMethod:'PAY_TO_DRIVER_CASH',fullName:'Test User',email:'test@example.com',phoneNumber:'+43 660 000 0000',lang:'en'};
    try{
      const disabled=await post('/api/chat/booking/quote',payload);assert.equal(disabled.status,503);assert.equal(geocodeCalls,0);
      process.env.AI_BOOKING_ENABLED='true';
      const missingSecret=await post('/api/chat/booking/quote',payload);assert.equal(missingSecret.status,503);assert.equal(geocodeCalls,0);
      process.env.AI_BOOKING_SIGNING_SECRET='local-production-simulation-signing-secret-32-plus';
      const productionPayload={...payload,serviceType:'ONE_WAY',tourKey:undefined,tourHours:undefined,
        pickupAddress:'Salzburg Airport',dropoffAddress:'Hallstatt',flightNumber:'OS915',vehicleCategory:'V_CLASS'};
      const productionEnabled=await post('/api/chat/booking/quote',productionPayload);
      assert.equal(productionEnabled.status,503);assert.equal(geocodeCalls,0);
      process.env.AI_BOOKING_ENABLED='true';
      geocodeCalls=0;
      process.env.VERCEL_ENV='development';
      const unsupportedEnvironment=await post('/api/chat/booking/quote',payload);assert.equal(unsupportedEnvironment.status,503);assert.equal(geocodeCalls,0);
      process.env.VERCEL_ENV='preview';
      const quoteResponse=await post('/api/chat/booking/quote',payload);const quote=await quoteResponse.json();
      assert.equal(quoteResponse.status,200);assert.equal(quote.amountEur,199.5);assert.equal(quote.currency,'EUR');assert.equal((await records.list()).length,baseline);
      const tooMany=await post('/api/chat/booking/quote',{...payload,passengerCount:4});assert.equal(tooMany.status,422);assert.equal(geocodeCalls,1);
      const declined=await post('/api/chat/booking/confirm',{confirmed:false,quoteToken:quote.quoteToken});assert.equal(declined.status,422);assert.equal((await records.list()).length,baseline);
      const tamperedToken=(quote.quoteToken[0]==='A'?'B':'A')+quote.quoteToken.slice(1);
      const tampered=await post('/api/chat/booking/confirm',{confirmed:true,quoteToken:tamperedToken});assert.equal(tampered.status,422);assert.equal((await records.list()).length,baseline);
      const confirmed=await post('/api/chat/booking/confirm',{confirmed:true,quoteToken:quote.quoteToken});const result=await confirmed.json();
      assert.equal(confirmed.status,201);assert.equal(result.booking.pricing.grossTotal,199.5);assert.equal(result.booking.status,'CONFIRMED');assert.equal(result.booking.paymentStatus,'UNPAID');
      assert.deepEqual(result.notification,{status:'NOT_SENT',dispatched:false,
        customerEmail:'NOT_SENT',ownerEmail:'NOT_SENT',agentInbox:'DISABLED'});
      const replay=await post('/api/chat/booking/confirm',{confirmed:true,quoteToken:quote.quoteToken});assert.equal(replay.status,201);assert.equal((await records.list()).length,baseline+1);

      const germanQuoteResponse=await post('/api/chat/booking/quote',{...payload,lang:'de'});const germanQuote=await germanQuoteResponse.json();
      assert.equal(germanQuoteResponse.status,200);assert.equal(germanQuote.amountEur,199.5);
      const quoteFetch=global.fetch;
      let mockMessages=0;
      global.fetch=async(input,options)=>{
        if(new URL(input).hostname!=='api.brevo.com')return quoteFetch(input,options);
        assert.equal(JSON.parse(options.body).headers['X-Sib-Sandbox'],'drop');
        return Response.json({messageId:'mock-'+(++mockMessages)});
      };
      Object.assign(process.env,{NOTIFICATIONS_ENABLED:'true',BREVO_API_KEY:'fixture',BREVO_SANDBOX_MODE:'true'});
      const germanConfirm=await post('/api/chat/booking/confirm',{confirmed:true,quoteToken:germanQuote.quoteToken});const germanResult=await germanConfirm.json();
      assert.equal(mockMessages,2);
      assert.deepEqual(germanResult.notification,{status:'ACCEPTED',dispatched:true,
        customerEmail:'ACCEPTED',ownerEmail:'ACCEPTED',agentInbox:'DISABLED'});
      assert.equal(germanConfirm.status,201);assert.equal(germanResult.booking.customer.preferredLanguage,'de');
      assert.equal((await records.list()).length,baseline+2);

      const eightSeatSprinterTour=await post('/api/chat/booking/quote',{...payload,passengerCount:8,vehicleCategory:'SPRINTER'});
      assert.equal(eightSeatSprinterTour.status,200);assert.equal((await eightSeatSprinterTour.json()).amountEur,199.5);
      assert.equal((await post('/api/chat/booking/quote',{...payload,passengerCount:9,vehicleCategory:'SPRINTER'})).status,422);
      const twelveSeatSprinterTransfer=await post('/api/chat/booking/quote',{...payload,serviceType:'ONE_WAY',tourKey:undefined,tourHours:undefined,
        pickupAddress:'Salzburg Airport',dropoffAddress:'Hallstatt',flightNumber:'OS915',passengerCount:12,vehicleCategory:'SPRINTER'});
      const sprinterQuote=await twelveSeatSprinterTransfer.json();
      assert.equal(twelveSeatSprinterTransfer.status,200,JSON.stringify(sprinterQuote));assert.equal(sprinterQuote.amountEur,272.65);
      assert.equal((await post('/api/chat/booking/quote',{...payload,serviceType:'ONE_WAY',passengerCount:13,vehicleCategory:'SPRINTER'})).status,422);
      assert.match(fs.readFileSync(path.join(__dirname,'../public/locations.js'),'utf8'),/\['SPRINTER',de\?'Mercedes Sprinter • 12 Fahrgäste':'Mercedes Sprinter • 12 passengers'\]/);
      assert.match(fs.readFileSync(path.join(__dirname,'../public/locations.js'),'utf8'),/service\.value==='TOUR'\?8:12/);
    }finally{
      global.fetch=originalFetch;
      for(const [key,value] of Object.entries(originalEnv)){if(value===undefined)delete process.env[key];else process.env[key]=value;}
    }
  });
  await t.test('AI chat asks for an exact date instead of guessing weekdays or relative dates',async()=>{
    process.env.VERCEL_ENV='preview';
    for(const [lang,message,pattern] of [
      ['en','I want to book for Friday at 09:00.',/exact calendar date/i],
      ['en','Can I book a pickup tomorrow morning?',/exact calendar date/i],
      ['de','Ich möchte für Freitag um 09:00 buchen.',/genaue Kalenderdatum/i],
      ['hi','मैं शुक्रवार को यात्रा बुक करना चाहता हूँ।',/सही कैलेंडर तारीख/u],
      ['ur','میں جمعہ کے لیے بکنگ چاہتا ہوں۔',/درست تاریخ/u],
      ['en','I want to book Friday 2026-12-22 at 09:00.',/exact calendar date/i]
    ]){
      const response=await post('/api/chat',{lang,message});const result=await response.json();
      assert.equal(response.status,200);assert.equal(result.provider,'fallback');assert.match(result.reply,pattern);
      assert.equal(result.bookingConfirmation,null);assert.equal(result.bookingTransfer,null);
    }
    const exactDate=await post('/api/chat',{lang:'en',message:'I want to book Friday 2026-12-25 at 09:00.'});
    const exactDateResult=await exactDate.json();
    assert.equal(exactDate.status,200);assert.doesNotMatch(exactDateResult.reply,/exact calendar date/i);
  });
  await t.test('AI tour and selected-vehicle chat exposes the guided, prefilled booking dialog',()=>{
    const appSource=fs.readFileSync(path.join(__dirname,'../public/app.js'),'utf8');
    const bookingSource=fs.readFileSync(path.join(__dirname,'../public/booking.js'),'utf8');
    const locationsSource=fs.readFileSync(path.join(__dirname,'../public/locations.js'),'utf8');
    assert.match(appSource,/\(data\.bookingTour\s*\|\|\s*data\.bookingVehicle\)\s*&&\s*window\.PETRANS_LOCATIONS\?\.createChatBookingButton/);
    assert.match(appSource,/createChatBookingButton\(\{\s*tourKey:data\.bookingTour,\s*tourHours:data\.bookingTourHours,\s*vehicleCategory:data\.bookingVehicle,\s*passengerCount:data\.bookingPassengers\s*\}\)/);
    assert.match(bookingSource,/data\.guidedBookingEnabled && \(data\.bookingTour \|\| data\.bookingVehicle\) &&\s*window\.PETRANS_LOCATIONS\?\.createChatBookingButton/);
    assert.match(bookingSource,/createChatBookingButton\(\{\s*tourKey:data\.bookingTour, tourHours:data\.bookingTourHours,\s*vehicleCategory:data\.bookingVehicle, passengerCount:data\.bookingPassengers/);
    assert.match(locationsSource,/function createChatBookingButton\(prefill=\{\}\)/);
    assert.match(appSource,/url\.searchParams\.set\('hours', data\.bookingTourHours\)/);
    assert.match(locationsSource,/hours\.value=String\(prefill\.tourHours\)/);
    assert.match(locationsSource,/dialog\.setAttribute\('aria-label',de\?'Buchungsanfrage':'Booking request'\)/);
    assert.match(locationsSource,/if\(validTours\.includes\(prefill\.tourKey\)\)\{service\.value='TOUR';tour\.value=prefill\.tourKey;\}/);
    assert.match(locationsSource,/if\(validVehicles\.includes\(prefill\.vehicleCategory\)\)vehicle\.value=prefill\.vehicleCategory/);
    assert.match(locationsSource,/Number\(pax\.value\)>capacities\[vehicle\.value\]/);
    assert.match(locationsSource,/Number\(pax\.value\)<=8\?'VITO':'SPRINTER'/);
    assert.match(locationsSource,/pickup\.value=validText\(prefill\.pickupAddress\)/);
    assert.match(locationsSource,/dropoff\.value=validText\(prefill\.dropoffAddress\)/);
    assert.match(locationsSource,/tourHours:values\.tour==='salzburg-city'\?Number\(values\.hours\):8/);
    assert.match(locationsSource,/sessionStorage\.setItem\('payment:'\+ref,booked\.bookingToken\)[\s\S]*sessionStorage\.setItem\('stripeSession:'\+ref,payment\.sessionId\)[\s\S]*location\.assign\(payment\.url\)/);
  });
});

test('trip option changes reuse only fresh verified routes for unchanged coordinates', async () => {
  const vm = require('node:vm');
  const source = fs.readFileSync(path.join(__dirname, '../public/booking.js'), 'utf8');
  const snippet = source.slice(source.indexOf('let routeVersion = 0;'), source.indexOf('window.openPickupMapPin ='));
  let now = 1000;
  let calls = 0;
  let approximate = false;
  const state = {serviceType:'ONE_WAY',pickupLoc:{lat:47.79,lng:13.00},dropoffLoc:{lat:47.80,lng:13.05}};
  const context = vm.createContext({appState:state, Date:{now:()=>now},updateAllSummaries:()=>{},
    document:{getElementById:()=>({classList:{add:()=>{}}})},window:{PETRANS_LOCATIONS:{
      routeBetween:async()=>{calls++;return {distanceKm:5.3,durationText:'10m',geometry:{},approx:approximate};},
      renderRoutePreviewMap:()=>{}
    }}});
  vm.runInContext(snippet,context);
  const recalc = () => vm.runInContext('recalculateCustomRoute()',context);
  await recalc(); assert.equal(calls,1); assert.equal(state.routeReady,true);
  state.serviceType='RETURN'; await recalc(); assert.equal(calls,1);
  now += 299999; await recalc(); assert.equal(calls,1);
  now += 1; await recalc(); assert.equal(calls,2, 'cache hits must not extend expiry');
  state.dropoffLoc.lng=13.06; await recalc(); assert.equal(calls,3);
  [state.pickupLoc,state.dropoffLoc]=[state.dropoffLoc,state.pickupLoc];
  await recalc(); assert.equal(calls,4, 'reverse direction requires its own route');
  approximate=true; state.dropoffLoc.lng=13.07;
  await recalc(); assert.equal(state.routeReady,false);assert.equal(state.routeApprox,true);
  await recalc(); assert.equal(calls,6, 'approximate fallback must not be cached');
});

test('booking HTML never shows a fare before the calculator initializes', () => {
  for (const language of ['', 'de/']) {
    const html = fs.readFileSync(path.join(__dirname, '../public', language, 'booking.html'), 'utf8');
    const amounts = [...html.matchAll(/<span\b[^>]*(?:data-veh-price="[^"]+"|id="(?:sum-gross-total|sticky-total-desktop|sticky-total-mobile)")[^>]*>([^<]*)<\/span>/g)];
    assert.equal(amounts.length,8,language);
    for (const amount of amounts) assert.equal(amount[1],'—',language + ' initial fare must be unavailable');
  }
});

test('legacy customer cache is purged before booking autofill', () => {
  const source=fs.readFileSync(path.join(__dirname,'../public/booking.js'),'utf8');
  assert.ok(source.includes("sessionStorage.removeItem('petrans_saved_customer')"));
  assert.ok(source.includes("localStorage.removeItem('petrans_saved_customer')"));
  assert.ok(!source.includes('persistCustomerProfile('));
  assert.ok(!source.includes('checkAndApplySavedCustomer('));
});

test('paid hosted checkout return clears the matching session and renders confirmation', async () => {
  const vm = require('node:vm');
  const source = fs.readFileSync(path.join(__dirname, '../public/booking.js'), 'utf8');
  const start = source.indexOf('async function handleStripeReturnParams(');
  const end = source.indexOf('\nfunction resetBookingEngine()',start);
  const calls = [];
  const storage=new Map();
  const historyUpdates=[];
  const buttons = [{disabled:false},{disabled:false}];
  const notice = {setAttribute:()=>{},scrollIntoView:()=>{},remove:()=>calls.push('notice removed')};
  const context = vm.createContext({URLSearchParams,checkingPayment:false,
    window:{location:{search:'?stripe_return=1&ref=PET-202612-TEST&session_id=cs_test_fixture'}},
    location:{pathname:'/booking.html',hash:'#step-1'},history:{state:{stage:1},replaceState:(state,_,url)=>historyUpdates.push({state,url})},
    sessionStorage:{getItem:key=>storage.get(key)||null,setItem:(key,value)=>storage.set(key,value)},localText:en=>en,
    document:{getElementById:id=>id==='step-pane-1'?{prepend:()=>{}}:buttons[id==='btn-step-next'?0:1],createElement:()=>notice},
    checkHostedCheckout:async(ref,session)=>{assert.equal(ref,'PET-202612-TEST');assert.equal(session,'cs_test_fixture');return {status:'paid',booking:{paymentStatus:'PAID_TEST_MODE'}};},
    clearStripeBookingSession:ref=>calls.push(ref),renderConfirmationView:booking=>calls.push(booking.paymentStatus),
    goToStep:async step=>calls.push(step)
  });
  // Isolate the handler; the following global event registration is unrelated.
  vm.runInContext(source.slice(start,end),context);
  await vm.runInContext('handleStripeReturnParams()',context);
  assert.deepEqual(calls,['PAID_TEST_MODE','PET-202612-TEST','notice removed',4]);
  assert.equal(storage.get('receipt-session:PET-202612-TEST'),'cs_test_fixture');
  assert.equal(historyUpdates[0].url,'/booking.html?receipt=PET-202612-TEST#step-4');
  assert.equal(historyUpdates[0].state.stage,4);
  assert.ok(buttons.every(button=>!button.disabled));
  // A refreshed receipt has no active payment session or redirect parameters.
  context.window.location.search='?receipt=PET-202612-TEST';
  calls.length=0;
  await vm.runInContext('handleStripeReturnParams()',context);
  assert.deepEqual(calls,['PAID_TEST_MODE','PET-202612-TEST','notice removed',4]);
});

test('receipt status uses private tab proof and still requires a successful server response',async()=>{
  const vm=require('node:vm');
  const source=fs.readFileSync(path.join(__dirname,'../public/booking.js'),'utf8');
  const snippet=source.slice(source.indexOf('async function checkHostedCheckout('),source.indexOf('// Stage 6:'));
  let requests=0,ok=true;
  const context=vm.createContext({sessionStorage:{getItem:()=>null},AbortSignal,
    window:{PETRANS_BOOKING_PROOF:{read:(_,ref)=>ref==='PET-202612-020'?'private-tab-proof':null}},
    fetch:async(url,options)=>{requests++;assert.equal(options.headers['X-Booking-Token'],'private-tab-proof');
      return {ok,json:async()=>({success:ok,booking:{reference:'PET-202612-020',paymentStatus:'PAID_TEST_MODE'}})};}
  });
  vm.runInContext(snippet,context);
  assert.equal((await vm.runInContext('checkHostedCheckout("PET-202612-020","cs_test_fixture")',context)).booking.paymentStatus,'PAID_TEST_MODE');
  ok=false;
  assert.equal(await vm.runInContext('checkHostedCheckout("PET-202612-020","cs_test_fixture")',context),null);
  assert.equal(requests,2);
});

test('cached Stripe back navigation reconciles the same session once before retry',async()=>{
  const vm=require('node:vm');
  const source=fs.readFileSync(path.join(__dirname,'../public/booking.js'),'utf8');
  const snippet=source.slice(source.indexOf('function resumeHostedCheckoutFromHistory('),source.indexOf('function bookingError('));
  let listener;const calls=[];
  const context=vm.createContext({submitting:true,redirectingToStripe:true,
    window:{addEventListener:(event,handler)=>{assert.equal(event,'pageshow');listener=handler;}},
    handleStripeReturnParams:async resume=>calls.push(resume)
  });
  vm.runInContext(snippet,context);
  await listener({persisted:false});assert.equal(context.submitting,true);assert.deepEqual(calls,[]);
  await listener({persisted:true});assert.equal(context.submitting,false);assert.equal(context.redirectingToStripe,false);
  assert.deepEqual(calls,[true]);
  await listener({persisted:true});assert.deepEqual(calls,[true]);
});

test('confirmed receipt summaries use the server booking and stored fare instead of the default draft',()=>{
  const vm=require('node:vm');
  const source=fs.readFileSync(path.join(__dirname,'../public/booking.js'),'utf8');
  const stateSnippet=source.slice(source.indexOf('function applyConfirmedBookingToState('),source.indexOf('function renderConfirmationView('));
  const summarySnippet=source.slice(source.indexOf('function updateAllSummaries('),source.indexOf('function updateStep5Summary('));
  const airportSnippet=source.slice(source.indexOf('function isAirportPickup('),source.indexOf('function formatEuro('));
  const breakdownSnippet=source.slice(source.indexOf('function buildBreakdownHtml('),source.indexOf('function updateAllSummaries('));
  const elements=new Map();
  const element=id=>{if(!elements.has(id))elements.set(id,{textContent:'',innerHTML:'',setAttribute:()=>{},classList:{add:()=>{},remove:()=>{}}});return elements.get(id);};
  const context=vm.createContext({appState:{currentStep:4,serviceType:'ONE_WAY',pickupAddress:'Airport',dropoffAddress:'Hallstatt',
    pickupDate:'2026-12-16',paymentMethod:'PAY_TO_DRIVER_CASH',flightNumber:'',vehicleCategory:'V_CLASS'},
    window:{},TOURS_DB:{'salzburg-city':{}},VEHICLE_META:{V_CLASS:{name:'V-Class',subtitle:'Luxury Van'}},routing:false,
    document:{getElementById:element,querySelectorAll:()=>[]},localText:en=>en,
    formatFixedDateTime:(date,time)=>date+' '+time,tourLabel:()=> 'City Tour 3h',formatEuro:value=>'€'+value.toFixed(2),
    saveBookingDraft:()=>{}, getVehicleCapacityError:()=> '',
    calculateClientPrice:()=>{throw Error('A settled receipt must not be repriced from the calculator');}
  });
  vm.runInContext(stateSnippet+airportSnippet+breakdownSnippet+summarySnippet,context);
  vm.runInContext(`applyConfirmedBookingToState({serviceType:'TOUR',pickupAddress:'Old Town',dropoffAddress:'City Tour',
    tourKey:'salzburg-city',tourHours:3,vehicleCategory:'V_CLASS',paymentMethod:'STRIPE_ONLINE',
    pickupDateTime:'2026-12-20T10:00:00',passengerCount:4,largeLuggageCount:4,cabinBagsCount:2,flightNumber:'OS123',
    babySeatsCount:1,skiEquipmentCount:1,
    pricing:{grossTotal:210,distanceKm:0,breakdown:{baseFare:210,stopsFee:0,discountAmount:0}}}); updateAllSummaries();`,context);
  for(const id of ['sticky-total-desktop','sticky-total-mobile','sum-gross-total'])assert.equal(element(id).textContent,'€210.00');
  assert.equal(element('sticky-route').textContent,'Old Town → City Tour 3h');
  assert.equal(element('sticky-datetime').textContent,'2026-12-20 10:00');
  assert.equal(element('sticky-service-badge').textContent,'Day Tour');
  assert.equal(element('step1-flight-fields').hidden,true);
  assert.equal(element('sum-flight-row').hidden,true);
  assert.equal(element('sum-flight').textContent,'');
  assert.match(element('sticky-breakdown-lines').innerHTML,/€210\.00/);
  assert.match(element('sticky-breakdown-lines').innerHTML,/Child \/ Booster Seats \(1\)/);
  assert.match(element('sticky-breakdown-lines').innerHTML,/Ski \/ Snowboard Gear \(1\)/);
  assert.ok(!element('sticky-breakdown-lines').innerHTML.includes('undefined'));
});

test('shared booking links prefill a new visit without overwriting a restored draft on refresh',()=>{
  const vm=require('node:vm');
  const source=fs.readFileSync(path.join(__dirname,'../public/booking.js'),'utf8');
  const prefill=source.slice(source.indexOf('function bookingPrefillParams('),source.indexOf('function hydrateBookingFromUrl('));
  const search='?pax=2&hours=4&pickup=Salzburg';
  const context=vm.createContext({location:{search},history:{state:null},URLSearchParams});
  vm.runInContext(prefill,context);
  assert.equal(vm.runInContext('bookingPrefillParams(true).get("pax")',context),'2');
  context.history.state={stage:3,bookingPrefill:search};
  assert.equal(vm.runInContext('bookingPrefillParams(true).toString()',context),'');
  assert.equal(vm.runInContext('bookingPrefillParams(false).get("hours")',context),'4');
  context.location.search='?pax=5';
  assert.equal(vm.runInContext('bookingPrefillParams(true).get("pax")',context),'5');
});

test('a stalled map asset load is shared, times out, and can be retried',async()=>{
  const vm=require('node:vm');
  const source=fs.readFileSync(path.join(__dirname,'../public/locations.js'),'utf8');
  const loader=source.slice(source.indexOf('let leafletPromise'),source.indexOf('// Interactive Map Pin Modal'));
  const assets=new Set();
  let deadline;
  const context=vm.createContext({
    global:{},REQUEST_TIMEOUT_MS:8000,
    setTimeout:callback=>{deadline=callback;return 1;},clearTimeout:()=>{},
    document:{
      getElementById:id=>[...assets].find(asset=>asset.id===id),
      createElement:tag=>({tag,remove(){assets.delete(this);}}),
      head:{appendChild:asset=>assets.add(asset)}
    }
  });
  vm.runInContext(loader,context);
  const first=vm.runInContext('ensureLeaflet()',context);
  assert.equal(vm.runInContext('ensureLeaflet()',context),first);
  assert.equal(assets.size,2);
  deadline();
  await assert.rejects(first,/Map loading timed out/);
  assert.equal(assets.size,0);
  const retry=vm.runInContext('ensureLeaflet()',context);
  assert.notEqual(retry,first);
  context.global.L={map(){}};
  for(const asset of assets)asset.onload();
  assert.equal(await retry,context.global.L);
  assert.equal(assets.size,2);
});

test('an incompatible selection hides the summary fare without hiding the fitting vehicle fare',()=>{
  const vm=require('node:vm');
  const source=fs.readFileSync(path.join(__dirname,'../public/booking.js'),'utf8');
  const summary=source.slice(source.indexOf('function updateAllSummaries('),source.indexOf('function updateStep5Summary('));
  const airport=source.slice(source.indexOf('function isAirportPickup('),source.indexOf('function formatEuro('));
  const elements=new Map();
  const element=id=>{
    if(!elements.has(id))elements.set(id,{textContent:'',setAttribute(){},classList:{add(){},remove(){}}});
    return elements.get(id);
  };
  const cards=['V_CLASS','SPRINTER'].map(category=>({textContent:'',getAttribute:()=>category}));
  const context=vm.createContext({
    appState:{currentStep:2,serviceType:'ONE_WAY',routeReady:true,distanceKm:82,passengerCount:12,vehicleCategory:'V_CLASS'},
    VEHICLE_META:{V_CLASS:{name:'V-Class',subtitle:'Van'},SPRINTER:{name:'Sprinter',subtitle:'Minibus'}},
    TOURS_DB:{},window:{},routing:false,document:{getElementById:element,querySelectorAll:()=>cards},
    getVehicleCapacityError:category=>category==='V_CLASS'?'Choose a vehicle with enough seats.':'',
    calculateClientPrice:(_,distance,stops,category)=>({grossTotal:category==='SPRINTER'?272.65:218.12}),
    formatEuro:total=>'€'+total.toFixed(2),localText:en=>en,formatFixedDateTime:()=>'',buildBreakdownHtml:()=>'',saveBookingDraft(){}
  });
  vm.runInContext(airport+summary+'updateAllSummaries();',context);
  assert.equal(element('sticky-total-mobile').textContent,'—');
  assert.equal(element('sum-gross-total').textContent,'—');
  assert.equal(element('step1-estimate-line').textContent,'Choose a vehicle with enough seats.');
  assert.deepEqual(cards.map(card=>card.textContent),['—','€272.65']);
  vm.runInContext("appState.vehicleCategory='SPRINTER'; appState.pickupAddress='Salzburg Airport SZG'; appState.flightNumber='OS123'; updateAllSummaries();",context);
  assert.equal(element('sticky-total-mobile').textContent,'€272.65');
  assert.equal(element('sum-gross-total').textContent,'€272.65');
  assert.equal(element('step1-flight-fields').hidden,false);
  assert.equal(element('sum-flight-row').hidden,false);
  assert.equal(element('sum-flight').textContent,'OS123');
});

test('submitted receipt cannot reopen an editable draft through step navigation',async()=>{
  const vm=require('node:vm');
  const source=fs.readFileSync(path.join(__dirname,'../public/booking.js'),'utf8');
  const snippet=source.slice(source.indexOf('async function goToStep('),source.indexOf('function validateAndSubmitStep3('));
  const context=vm.createContext({appState:{currentStep:4},document:{getElementById:()=>{throw Error('Receipt navigation must stop before editing');}}});
  vm.runInContext(snippet,context);
  for(const step of [1,2,3])await vm.runInContext(`goToStep(${step})`,context);
  assert.equal(context.appState.currentStep,4);
});

test('invalid City Tour hours explain the allowed range in both languages before navigation', async () => {
  const vm = require('node:vm');
  const source = fs.readFileSync(path.join(__dirname,'../public/booking.js'),'utf8');
  const snippet = source.slice(source.indexOf('async function goToStep('),source.indexOf('\nfunction validateAndSubmitStep3('));
  for (const language of ['en','de']) {
    for (const hours of [0,2,3.5,25,NaN]) {
      const errorText = {textContent:''};
      let visible = false;
      const context = vm.createContext({checkingPayment:false,
        appState:{currentStep:1,serviceType:'TOUR',tourKey:'salzburg-city',tourHours:hours},
        localText:(en,de)=>language==='de'?de:en,
        document:{getElementById:id=>id==='step1-error-text'?errorText:{classList:{add:()=>{},remove:()=>{visible=true;}},scrollIntoView:()=>{}}}
      });
      vm.runInContext(snippet,context);
      await vm.runInContext('goToStep(2)',context);
      assert.equal(visible,true);
      assert.match(errorText.textContent,language==='de'?/ganze Stundenzahl von 3 bis 24/:/whole number of hours from 3 to 24/);
      assert.equal(vm.runInContext('appState.currentStep',context),1);
    }
  }
});

test('booking startup offers a contact fallback and unlocks navigation only after initialization', () => {
  const vm = require('node:vm');
  for (const language of ['', 'de/']) {
    const html = fs.readFileSync(path.join(__dirname,'../public',language,'booking.html'),'utf8');
    assert.match(html, /id="booking-startup-status" role="status"/);
    for (const id of ['btn-step-next','mobile-sticky-continue-btn']) {
      assert.match(html,new RegExp('id="'+id+'" disabled'));
    }
    assert.match(html,/href="tel:\+436601640064"/);
  }
  const source = fs.readFileSync(path.join(__dirname,'../public/booking.js'),'utf8');
  const start = source.indexOf('function finishBookingInitialization()');
  const snippet = source.slice(start,source.indexOf('// Default dates',start));
  const buttons = [{disabled:true},{disabled:true}];
  let removed = false;
  const context = vm.createContext({document:{getElementById:id=>id==='booking-startup-status'?{remove:()=>{removed=true;}}:buttons[id==='btn-step-next'?0:1]}});
  vm.runInContext(snippet,context);
  assert.equal(removed,false); assert.ok(buttons.every(b=>b.disabled));
  vm.runInContext('finishBookingInitialization()',context);
  assert.equal(removed,true); assert.ok(buttons.every(b=>!b.disabled));
  // Payment-return processing must be able to lock controls again after startup.
  assert.ok(source.indexOf('  finishBookingInitialization();') < source.indexOf('  handleStripeReturnParams();'));
});

test('meeting and waiting policies classify pickup address rather than a stale flight number', () => {
  const {isAirportPickup} = require('../validate-booking');
  for (const address of ['Salzburg Airport W. A. Mozart (SZG)','Flughafen Salzburg','SZG','Munich Airport (MUC)']) {
    assert.equal(isAirportPickup(address),true,address);
  }
  for (const address of ['Salzburg City Center / Old Town','Hotel Sacher Salzburg','Salzburg Hbf','Airportstraße 12 Salzburg']) {
    assert.equal(isAirportPickup(address),false,address);
  }
  // A leftover flight field must never drive airport meeting instructions for a hotel.
  assert.equal(isAirportPickup({pickupAddress:'Hotel Sacher Salzburg',flightNumber:'OS915'}.pickupAddress),false);
});

test('current-tab trip draft wins over a newer shared draft and keeps flight details tab-scoped', () => {
  const vm = require('node:vm');
  const source = fs.readFileSync(path.join(__dirname,'../public/booking.js'),'utf8');
  const restoreStart = source.indexOf('function restoreBookingDraft()');
  const restoreEnd = source.indexOf('function setupCustomLocationFields()', restoreStart);
  const saveStart = source.indexOf('function saveBookingDraft()');
  const saveEnd = source.indexOf('function restoreBookingDraft()', saveStart);
  const trip = hours => ({
    serviceType:'TOUR', tourKey:'salzburg-city', tourHours:hours, vehicleCategory:'V_CLASS',
    pickupAddress:'Salzburg City Center / Old Town', pickupLoc:{lat:47.8014,lng:13.0443},
    dropoffAddress:'Salzburg City Center / Old Town', dropoffLoc:{lat:47.8014,lng:13.0443},
    customer:{commChannel:'WHATSAPP_EMAIL',isCompanyInvoice:false}
  });
  const session = new Map([['petrans_booking_state',JSON.stringify({...trip(4),flightNumber:'OS123'})]]);
  const persistent = new Map([['petrans-booking-draft',JSON.stringify(trip(8))]]);
  const storage = values => ({
    getItem:key=>values.get(key) ?? null,
    setItem:(key,value)=>values.set(key,String(value)),
    removeItem:key=>values.delete(key)
  });
  const inputs = new Map(['step1-pickup','step1-dropoff','step1-date','step1-time',
    'step2-pax-count','step2-luggage-count','step2-cabin-count'].map(id=>[id,{value:'',textContent:''}]));
  const state = {currentStep:3,customer:{fullName:'',email:'',phoneNumber:'',specialRequests:'',commChannel:'WHATSAPP_EMAIL',isCompanyInvoice:false}};
  const context = vm.createContext({
    appState:state, VEHICLE_META:{V_CLASS:{}}, sessionStorage:storage(session), localStorage:storage(persistent),
    document:{getElementById:id=>inputs.get(id) || null}, syncVehicleCardSelection(){}
  });
  vm.runInContext(source.slice(saveStart,saveEnd)+source.slice(restoreStart,restoreEnd),context);

  assert.equal(vm.runInContext('restoreBookingDraft()',context),true);
  assert.equal(state.tourHours,4);
  assert.equal(state.flightNumber,'OS123');
  assert.equal(state.currentStep,1);
  assert.equal(state.currentQuote,null);
  assert.equal(state.routeReady,false);

  vm.runInContext('saveBookingDraft()',context);
  const localDraft = JSON.parse(persistent.get('petrans-booking-draft'));
  const tabDraft = JSON.parse(session.get('petrans_booking_state'));
  assert.equal(localDraft.tourHours,4);
  assert.equal(localDraft.flightNumber,undefined);
  assert.equal(localDraft.customer.fullName,undefined);
  assert.equal(tabDraft.flightNumber,'OS123');
  assert.equal(tabDraft.customer.email,undefined);
});

test('confirmation warns when the saved request was not delivered to dispatch', () => {
  const vm = require('node:vm');
  const source = fs.readFileSync(path.join(__dirname,'../public/booking.js'),'utf8');
  const start = source.indexOf('function updateConfirmationNotificationState(');
  const end = source.indexOf('function setupContactDraft()',start);
  const elements = new Map([
    ['conf-notification-warning',{hidden:true,classList:{toggle(_name,value){this.isHidden=value;}}}],
    ['conf-notification-warning-text',{textContent:''}],
    ['conf-dispatch-sla',{hidden:false,classList:{toggle(_name,value){this.isHidden=value;}}}],
    ['conf-notification-badge',{textContent:''}],
    ['conf-notification-heading',{textContent:''}]
  ]);
  for(const language of ['en','de']){
    const context=vm.createContext({window:{PETRANS_I18N:{getLang:()=>language}},document:{getElementById:id=>elements.get(id)},
      localText:(en,de)=>language==='de'?de:en});
    vm.runInContext(source.slice(start,end),context);
    const dispatched=vm.runInContext("updateConfirmationNotificationState({status:'NOT_SENT',dispatched:false},'PET-202612-001','CONFIRMED')",context);
    assert.equal(dispatched,false);
    assert.equal(elements.get('conf-notification-warning').hidden,false);
    assert.equal(elements.get('conf-dispatch-sla').hidden,true);
    assert.match(elements.get('conf-notification-warning-text').textContent,/PET-202612-001/);
    assert.match(elements.get('conf-notification-warning-text').textContent,language==='de'?/Fahrer-E-Mail.*nicht angenommen/:/operator email has not been accepted/);
    assert.match(elements.get('conf-notification-badge').textContent,language==='de'?/Buchung bestätigt/:/Booking Confirmed/);
    assert.match(elements.get('conf-notification-heading').textContent,language==='de'?/Fahrt ist bestätigt/:/journey is confirmed/);
    const accepted=vm.runInContext("updateConfirmationNotificationState({status:'ACCEPTED',dispatched:true},'PET-202612-001','CONFIRMED')",context);
    assert.equal(accepted,true);
    assert.equal(elements.get('conf-notification-warning').hidden,true);
    assert.equal(elements.get('conf-dispatch-sla').hidden,false);
    assert.match(elements.get('conf-notification-badge').textContent,language==='de'?/Buchung bestätigt/:/Booking Confirmed/);
  }
  for(const language of ['', 'de/']){
    const html=fs.readFileSync(path.join(__dirname,'../public',language,'booking.html'),'utf8');
    assert.match(html,/id="conf-notification-warning" hidden role="alert"/);
    assert.match(html,/id="conf-dispatch-sla"/);
  }
});

test('address autocomplete retries one temporary Photon 503 before reporting unavailable', async () => {
  const vm=require('node:vm');
  const source=fs.readFileSync(path.join(__dirname,'../public/locations.js'),'utf8');
  const start=source.indexOf('async function searchLocations(');
  const end=source.indexOf('async function geocodeTopResult(',start);
  const feature={geometry:{coordinates:[13.0273,47.8114]},properties:{name:'Ignaz-Harrer-Straße 45',postcode:'5020',city:'Salzburg'}};
  const context=vm.createContext({
    global:{PETRANS_I18N:{getLang:()=> 'en'}},
    searchCache:new Map(),
    formatPhotonFeature:()=>({label:'Ignaz-Harrer-Straße 45, Salzburg',lat:47.8114,lng:13.0273}),
    setTimeout:callback=>{callback();return 1;},
    responses:[
      {ok:false,status:503,body:{cancel:async()=>{}}},
      {ok:true,status:200,json:async()=>({features:[feature]})}
    ],
    attempts:0,
    unavailable:0,
    fetchWithTimeout:async()=>context.responses[context.attempts++]
  });
  vm.runInContext(source.slice(start,end),context);
  const recovered=await vm.runInContext("searchLocations('Ignaz Harrer Straße 45, Salzburg',()=>{unavailable++})",context);
  assert.equal(context.attempts,2);
  assert.equal(context.unavailable,0);
  assert.equal(recovered[0].label,'Ignaz-Harrer-Straße 45, Salzburg');

  context.responses=[{ok:false,status:503,body:{cancel:async()=>{}}},{ok:false,status:503,body:{cancel:async()=>{}}}];
  context.attempts=0;
  context.unavailable=0;
  const exhausted=await vm.runInContext("searchLocations('Another Salzburg address',()=>{unavailable++})",context);
  assert.equal(context.attempts,2);
  assert.equal(context.unavailable,1);
  assert.equal(exhausted.length,0);
});

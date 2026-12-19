// Requires local PostgreSQL server binaries. Every run creates its own Unix-socket-only cluster.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {execFile, execFileSync} = require('node:child_process');
const {promisify} = require('node:util');
const {mkdtempSync, writeFileSync} = require('node:fs');
const {tmpdir, userInfo} = require('node:os');
const path = require('node:path');
const {randomUUID} = require('node:crypto');
const exec = promisify(execFile);

test('booking store against isolated PostgreSQL with service-role RPC transport fixture', async t => {
  const root = mkdtempSync(path.join(tmpdir(),'petrans-postgres-'));
  const data = path.join(root,'db');
  const bin = execFileSync('pg_config',['--bindir'],{encoding:'utf8'}).trim();
  const env = {PATH:process.env.PATH, LANG:'C', TMPDIR:root, PGHOST:root, PGDATABASE:'postgres', PGUSER:userInfo().username};
  const pg = (name, args) => exec(path.join(bin,name),args,{env,timeout:20000});
  await pg('initdb',['-D',data,'-A','peer','--no-locale','-E','UTF8']);
  await pg('pg_ctl',['-D',data,'-l',path.join(root,'postgres.log'),'-o',"-c listen_addresses='' -k " + root,'-w','start']);
  t.after(() => pg('pg_ctl',['-D',data,'-m','fast','-w','stop']));
  const sql = async statement => (await pg('psql',['-XqAt','-v','ON_ERROR_STOP=1','-c',statement])).stdout.trim();
  await sql(`create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth; create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
    grant usage on schema auth to authenticated;`);
  const migrationEnv={...env};
  await exec(process.execPath,[path.join(__dirname,'../db/migrate.js')],{env:migrationEnv,timeout:60000});
  await exec(process.execPath,[path.join(__dirname,'../db/migrate.js')],{env:migrationEnv,timeout:60000});
  assert.equal(await sql('select count(*) from public.petrans_schema_migrations'),'8');

  // Translate the five known RPCs to real SQL. Hosted gateway authentication is tested separately.
  const sent = [];
  process.env.PETRANS_BOOKING_STORE = 'supabase';
  process.env.SUPABASE_URL = 'https://qa.example.invalid';
  process.env.SUPABASE_SECRET_KEY = 'sb_secret_local_fixture';
  const originalFetch = global.fetch;
  t.after(() => { global.fetch = originalFetch; });
  global.fetch = async (url, options) => {
    assert.equal(url.origin,process.env.SUPABASE_URL);
    assert.equal(options.headers.apikey,'sb_secret_local_fixture');
    assert.equal(options.redirect,'error');
    const body = JSON.parse(options.body);
    const literal = value => "'" + value.replaceAll("'","''") + "'";
    const json = value => literal(JSON.stringify(value)) + '::jsonb';
    let stmt;
    switch (url.pathname) {
      case '/rest/v1/rpc/petrans_book': stmt = 'petrans_book(' + json(body.booking) + ')'; break;
      case '/rest/v1/rpc/petrans_booking': stmt = 'petrans_booking(' + literal(body.booking_reference) + ')'; break;
      case '/rest/v1/rpc/petrans_recent_bookings': stmt = 'petrans_recent_bookings()'; break;
      case '/rest/v1/rpc/petrans_storage_ready': stmt = 'petrans_storage_ready()'; break;
      case '/rest/v1/rpc/petrans_update_booking':
        stmt = 'petrans_update_booking(' + json(body.previous) + ',' + json(body.changes) + ')'; break;
      default: assert.fail('Unexpected RPC');
    }
    sent.push(url.pathname);
    const result = await sql('set role service_role; select to_jsonb(public.' + stmt + ');');
    return Response.json(result ? JSON.parse(result) : null);
  };
  const records = require('../booking-store');
  assert.equal(await records.ping(),true);
  const booking = {
    id:randomUUID(), createdAt:new Date().toISOString(), pickupAtUtc:'2099-05-12T09:45:00.000Z',
    status:'PENDING_OWNER_CONFIRMATION', paymentStatus:'PENDING_ONLINE_PAYMENT',
    pricing:{grossTotal:218.12,discountAmount:11.48,currency:'EUR'}
  };
  const requestId = randomUUID();
  const attempts = await Promise.all(Array.from({length:6}, () =>
    records.insert({...booking,id:randomUUID()},requestId)));
  const stored = attempts[0];
  assert.ok(attempts.every(row => row.reference === stored.reference && row.id === stored.id));
  assert.match(stored.reference,/^PET-\d{6}-001$/);
  assert.equal(await sql('select total_cents,discount_cents,original_fare_cents from petrans.bookings'),'21812|1148|22960');
  await assert.rejects(records.insert({...booking,id:randomUUID(),pricing:{...booking.pricing,grossTotal:1.001}},randomUUID()),
    /check constraint/);
  assert.equal(await sql('select last_number from petrans.reference_counters'),'1');
  const updates = await Promise.all([1,2].map(() => records.update(stored,{stripePaymentIntentId:'qa_intent'})));
  assert.deepEqual(updates.sort(),[false,true]);
  const withIntent = await records.find(stored.reference);
  assert.equal(await records.update(withIntent,{stripeCheckoutSessionId:'cs_test_qa',stripeCheckoutAttempts:1}),true);
  const withCheckout = await records.find(stored.reference);
  assert.equal(await records.update(withCheckout,{stripeWebhookEvents:['evt_qa_1']}),true);
  const withEvent = await records.find(stored.reference);
  assert.equal(await records.update(withEvent,{paymentStatus:'PAID_TEST_MODE'}),true);
  assert.equal((await records.list())[0].status,'PENDING_OWNER_CONFIRMATION');
  const other = await records.insert(booking,randomUUID());
  await assert.rejects(records.update(other,{stripePaymentIntentId:'qa_intent'}),/unique constraint/);
  await assert.rejects(records.update(other,{stripeCheckoutSessionId:'cs_test_qa'}),/unique constraint/);
  await assert.rejects(records.update(other,{pricing:{grossTotal:1}}),/constraint|Invalid booking update/);
  assert.equal((await records.find(other.reference)).pricing.grossTotal,218.12);
  for (const role of ['anon','authenticated']) {
    assert.equal(await sql("select has_function_privilege('" + role +
      "',p.oid,'EXECUTE') from pg_proc p where p.proname in ('petrans_book','petrans_booking','petrans_recent_bookings','petrans_update_booking','petrans_storage_ready')"),'f\nf\nf\nf\nf');
    assert.equal(await sql("select has_schema_privilege('" + role + "','petrans','USAGE')"),role==='anon'?'f':'t');
    assert.equal(await sql("select has_table_privilege('"+role+"','public.petrans_schema_migrations','SELECT')"),'f');
  }
  const month = stored.reference.slice(4,10);
  const historic = {
    id:'booking_12345678',reference:'PET-OLD-ABCD',createdAt:'2025-12-31T23:45:00Z',
    pickupDateTime:'2026-01-01T01:30:00',returnDateTime:'2026-01-02T12:30:00+01:00',
    status:'PENDING_OWNER_CONFIRMATION',paymentStatus:'PAID_TEST_MODE',stripePaymentIntentId:'qa_historic',
    pricing:{grossTotal:429.12,discountAmount:15.22,currency:'EUR'}
  };
  const modern = {...historic,id:randomUUID(),reference:'PET-' + month + '-999',stripePaymentIntentId:'qa_modern'};
  const importBatch = rows => {
    const file = path.join(root,'bookings.csv');
    const counters = path.join(root,'counters.csv');
    writeFileSync(file,rows.map(row => '"' + JSON.stringify(row).replaceAll('"','""') + '"').join('\n') + '\n');
    writeFileSync(counters,'200001,2222\n');
    return pg('psql',['-Xq','-v','ON_ERROR_STOP=1','-c',
      'create temporary table petrans_import_counters(month text primary key,last_number bigint); ' +
      'create temporary table petrans_import(record jsonb not null);',
      '-c',"\\copy petrans_import from '" + file + "' with (format csv)",
      '-c',"\\copy petrans_import_counters from '" + counters + "' with (format csv)",
      '-f',path.join(__dirname,'../db/import-bookings.sql')]);
  };
  await importBatch([historic,modern]);
  await importBatch([historic,modern]);
  assert.deepEqual(await records.find(historic.reference),historic);
  assert.equal(await sql("select last_number from petrans.reference_counters where month='200001'"),'2222');
  assert.equal(await sql("select pickup_at at time zone 'UTC' from petrans.bookings where imported limit 1"),
    '2026-01-01 00:30:00');
  assert.equal((await records.insert({...booking,id:randomUUID()},randomUUID())).reference,'PET-' + month + '-1000');
  const beforeConflict = (await records.list()).length;
  const newHistoric = {...historic,id:'test-new',reference:'PET-OLD-NEW',stripePaymentIntentId:'qa_new'};
  await assert.rejects(importBatch([newHistoric,{...historic,paymentStatus:'UNPAID'}]),/did not reconcile/);
  await assert.rejects(importBatch([{...newHistoric,pickupDateTime:'2027-10-31T02:30:00'}]),/manual resolution/);
  assert.equal((await records.list()).length,beforeConflict);
  assert.equal((await records.find(historic.reference)).paymentStatus,'PAID_TEST_MODE');
  await pg('pg_ctl',['-D',data,'-l',path.join(root,'postgres.log'),'-m','fast','-w','restart']);
  assert.deepEqual(await records.find(historic.reference),historic);

  // Use the actual Express entry point. Browser and hosted gateway verification are separate.
  process.env.NODE_ENV = 'test';
  process.env.PETRANS_DATA_DIR = root;
  process.env.PETRANS_LIVE_MODE = 'false';
  process.env.NOTIFICATIONS_ENABLED = 'false';
  process.env.OWNER_API_TOKEN = randomUUID();
  const server = require('../server').listen(0,'127.0.0.1');
  await new Promise((resolve,reject) => { server.once('listening',resolve); server.once('error',reject); });
  t.after(() => new Promise(resolve => {
    server.close(resolve);
    server.closeAllConnections?.();
  }));
  const base = 'http://127.0.0.1:' + server.address().port;
  const form = {
    requestId:randomUUID(),serviceType:'TOUR',tourKey:'salzburg-city',tourHours:3,
    paymentMethod:'PAY_TO_DRIVER_CASH',expectedCents:19950,passengerCount:2,vehicleCategory:'V_CLASS',
    pickupAddress:'Salzburg Hbf',pickupLoc:{lat:47.8131,lng:13.045},dropoffAddress:'City Tour',
    pickupDateTime:'2099-05-12T11:45:00',flightNumber:'',
    customer:{fullName:'Test User',email:'test@example.com',phoneNumber:'+43 660 000 0000'}
  };
  const postForm = body => originalFetch(base + '/api/bookings',{method:'POST',
    headers:{'Content-Type':'application/json'}, body:JSON.stringify(body)});
  const first = await postForm(form);
  assert.equal(first.status,201);
  const result = await first.json();
  assert.equal(result.booking.status,'PENDING_OWNER_CONFIRMATION');
  assert.equal(result.notification.status,'NOT_SENT');
  const row = await records.find(result.booking.reference);
  assert.equal(row.requestId,form.requestId);
  assert.equal(row.pricing.grossTotal,199.50);
  assert.equal(row.pickupAtUtc,'2099-05-12T09:45:00.000Z');
  assert.equal((await (await postForm(form)).json()).booking.reference,row.reference);
  assert.equal((await postForm({...form,specialRequests:'Changed'})).status,409);
  const ownerHeaders={Authorization:'Bearer '+process.env.OWNER_API_TOKEN,'Content-Type':'application/json'};
  const cancelled=await originalFetch(base+'/api/bookings/'+encodeURIComponent(row.reference)+'/decision',{
    method:'POST',headers:ownerHeaders,body:JSON.stringify({decision:'cancel'})});
  assert.equal(cancelled.status,200);
  assert.deepEqual(await cancelled.json(),{success:true,reference:row.reference,status:'CANCELLED',notificationStatus:'NOT_SENT'});
  const cancelledRow=await records.find(row.reference);
  assert.equal(cancelledRow.notificationEvents.owner_cancelled.status,'NOT_SENT');
  assert.equal((await originalFetch(base+'/api/bookings/'+encodeURIComponent(row.reference)+'/decision',{
    method:'POST',headers:ownerHeaders,body:JSON.stringify({decision:'cancel'})})).status,200);
  assert.equal((await originalFetch(base+'/api/bookings/'+encodeURIComponent(row.reference)+'/decision',{
    method:'POST',headers:ownerHeaders,body:JSON.stringify({decision:'accept'})})).status,409);
  const logs = await originalFetch(base + '/api/notifications',{headers:{Authorization:'Bearer ' + process.env.OWNER_API_TOKEN}});
  assert.equal(logs.status,200);
  assert.ok((await logs.json()).outbox.some(entry => entry.bookingReference === row.reference));
  const backup = path.join(root,'bookings.dump');
  await pg('pg_dump',['--format=custom','--file',backup,'postgres']);
  await pg('createdb',['petrans_restore_qa']);
  await pg('pg_restore',['--exit-on-error','--single-transaction','--dbname','petrans_restore_qa',backup]);
  const digestQuery = "select md5(string_agg(record::text, E'\\n' order by id)),count(*),sum(total_cents) from petrans.bookings;";
  const restored = await pg('psql',['-XqAt','-v','ON_ERROR_STOP=1','-d','petrans_restore_qa','-c',digestQuery]);
  assert.equal(restored.stdout.trim(),await sql(digestQuery));
  const countersQuery = 'select month,last_number from petrans.reference_counters order by month;';
  const restoredCounters = await pg('psql',['-XqAt','-d','petrans_restore_qa','-c',countersQuery]);
  assert.equal(restoredCounters.stdout.trim(),await sql(countersQuery));
  await t.test('due-notification RPC selects only eligible oldest jobs and denies public execution',async tDue=>{
    const literal=value=>"'"+JSON.stringify(value).replaceAll("'","''")+"'::jsonb";
    const due={...booking,paymentMethod:'PAY_TO_DRIVER_CASH',paymentStatus:'UNPAID',
      createdAt:new Date(Date.now()-120000).toISOString()};
    const add=async(patch={})=>{
      const value={...due,...patch,id:randomUUID(),requestId:randomUUID()};
      return JSON.parse(await sql('set role service_role; select public.petrans_book('+literal(value)+');'));
    };
    const oldest=await add();
    const later=await add({createdAt:new Date(Date.now()-60000).toISOString(),notification:{status:'DELIVERY_INCOMPLETE',nextAttemptAt:new Date(Date.now()-1000).toISOString()}});
    const lifecycle=await add({createdAt:new Date(Date.now()-90000).toISOString(),notification:{status:'ACCEPTED'},
      notificationEvents:{payment_confirmed:{status:'DELIVERY_INCOMPLETE',nextAttemptAt:new Date(Date.now()-1000).toISOString()}}});
    await add({notification:{status:'ACCEPTED'}});
    await add({notification:{status:'NOT_SENT'}});
    await add({notification:{status:'RECONCILIATION_REQUIRED'}});
    await add({notification:{status:'PENDING',leaseToken:'busy',leaseExpiresAt:new Date(Date.now()+60000).toISOString()}});
    await add({notification:{status:'DELIVERY_INCOMPLETE',nextAttemptAt:new Date(Date.now()+60000).toISOString()}});
    await add({paymentMethod:'STRIPE_ONLINE',paymentStatus:'PENDING_ONLINE_PAYMENT'});
    const paidTest=await add({paymentMethod:'STRIPE_ONLINE',paymentStatus:'PAID_TEST_MODE'});
    assert.deepEqual(JSON.parse(await sql('set role service_role; select public.petrans_due_notifications(1);')),[oldest.reference]);
    assert.deepEqual(JSON.parse(await sql('set role service_role; select public.petrans_due_notifications(5);')),[oldest.reference,paidTest.reference,later.reference,lifecycle.reference]);
    const claimed=await records.find(lifecycle.reference);
    assert.equal(await records.update(claimed,{status:'CONFIRMED',ownerDecision:'accept',ownerDecisionAt:new Date().toISOString(),
      notificationEvents:{...claimed.notificationEvents,owner_accepted:{status:'NOT_SENT'}}}),true);
    assert.equal((await records.find(lifecycle.reference)).status,'CONFIRMED');
    for(const role of ['anon','authenticated'])await assert.rejects(sql('set role '+role+'; select public.petrans_due_notifications(1);'),/permission denied/);
    assert.equal(await sql("select prosecdef from pg_proc where oid='public.petrans_due_notifications(integer)'::regprocedure"),'f');
    await tDue.test('marketing consent confirmation and unsubscribe are durable and service-only',async()=>{
      const {createHash}=require('node:crypto');const confirmToken='qa-confirm-token';const unsubscribeToken='qa-unsubscribe-token';
      const hash=value=>createHash('sha256').update(value).digest('hex');
      const result=JSON.parse(await sql("set role service_role; select public.petrans_marketing_record('QA@example.com','de','website','"+hash(confirmToken)+"','"+hash(unsubscribeToken)+"');"));
      assert.deepEqual(result,{status:'PENDING_CONFIRMATION'});
      assert.equal(await sql("set role service_role; select public.petrans_marketing_confirm('"+hash(confirmToken)+"');"),'t');
      assert.equal(await sql("select status from petrans.marketing_consents where email_normalized='qa@example.com'"),'CONFIRMED');
      assert.equal(await sql("set role service_role; select public.petrans_marketing_unsubscribe('"+hash(unsubscribeToken)+"');"),'t');
      assert.equal(await sql("select status||'|'||(confirmation_hash is null)::text from petrans.marketing_consents where email_normalized='qa@example.com'"),'UNSUBSCRIBED|true');
      for(const role of ['anon','authenticated'])await assert.rejects(sql('set role '+role+"; select public.petrans_marketing_confirm('"+hash(confirmToken)+"');"),/permission denied/);
      assert.equal(await sql("select relrowsecurity from pg_class where oid='petrans.marketing_consents'::regclass"),'t');
    });
  });
  delete process.env.SUPABASE_SECRET_KEY;
  const lastCall = sent.length;
  await assert.rejects(records.list(),/Missing Supabase/);
  assert.equal(sent.length,lastCall);
});

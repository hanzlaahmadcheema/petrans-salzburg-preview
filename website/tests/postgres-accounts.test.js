// Real SQL acceptance for the proposal, in a disposable Unix-socket-only cluster.
// Never connects to Supabase or applies a hosted migration.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {execFile,execFileSync}=require('node:child_process');
const {promisify}=require('node:util');
const {mkdtempSync}=require('node:fs');
const {tmpdir,userInfo}=require('node:os');
const path=require('node:path');
const {randomUUID}=require('node:crypto');
const exec=promisify(execFile);

test('tracked migration chain enforces PostgreSQL account RLS, ownership, replay and pagination',async t=>{
  const root=mkdtempSync(path.join(tmpdir(),'petrans-accounts-'));
  const data=path.join(root,'db');
  const bin=execFileSync('pg_config',['--bindir'],{encoding:'utf8'}).trim();
  const env={PATH:process.env.PATH,LANG:'C',TMPDIR:root,PGHOST:root,PGDATABASE:'postgres',PGUSER:userInfo().username};
  const pg=(name,args)=>exec(path.join(bin,name),args,{env,timeout:20000});
  await pg('initdb',['-D',data,'-A','peer','--no-locale','-E','UTF8']);
  await pg('pg_ctl',['-D',data,'-l',path.join(root,'postgres.log'),'-o',"-c listen_addresses='' -k "+root,'-w','start']);
  t.after(()=>pg('pg_ctl',['-D',data,'-m','fast','-w','stop']));
  const sql=async statement=>(await pg('psql',['-XqAt','-v','ON_ERROR_STOP=1','-c',statement])).stdout.trim();
  const literal=value=>"'"+String(value).replaceAll("'","''")+"'";
  const json=value=>literal(JSON.stringify(value))+'::jsonb';
  const call=async expression=>JSON.parse((await sql('set role service_role; select to_jsonb('+expression+')'))||'null');
  const a=randomUUID(),b=randomUUID();
  await sql(`create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth; create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
    grant usage on schema auth to authenticated;
    insert into auth.users values ('${a}'),('${b}');`);
  await exec(process.execPath,[path.resolve(__dirname,'../db/migrate.js')],{env,timeout:60000});
  assert.equal(await sql('select count(*) from public.petrans_schema_migrations'),'8');
  const profile=(id,email)=>call(`public.petrans_account_profile('${id}',${literal(email)},now()-interval '1 minute','Test User',null)`);
  await profile(a,'a@example.com');await profile(b,'b@example.com');
  const makeBooking=(email='a@example.com')=>({id:randomUUID(),requestId:randomUUID(),createdAt:new Date().toISOString(),
    pickupAtUtc:'2099-12-20T09:00:00Z',pickupAddress:'Test pickup',dropoffAddress:'Test destination',
    status:'PENDING_OWNER_CONFIRMATION',paymentStatus:'UNPAID',customer:{email},
    pricing:{grossTotal:199.5,discountAmount:10.5,currency:'EUR'}});
  const book=booking=>call('public.petrans_book('+json(booking)+')');
  const own=booking=>call(`public.petrans_account_book(${json(booking)},'${a}','a@example.com',now()-interval '1 minute')`);
  const link=(id,booking,proof=booking.id)=>call(`public.petrans_link_guest_booking('${id}',${literal(booking.reference)},${literal(proof)})`);
  const history=(id,time=null,reference=null,size=20)=>call(`public.petrans_account_bookings('${id}',${time?literal(time):'null'},${reference?literal(reference):'null'},${size})`);

  await t.test('anonymous and authenticated clients cannot call service functions or read private bookings',async()=>{
    for(const role of ['anon','authenticated']){
      assert.equal(await sql(`select bool_and(not has_function_privilege('${role}',oid,'EXECUTE')) from pg_proc where proname in ('petrans_account_profile','petrans_account_book','petrans_link_guest_booking','petrans_account_bookings')`),'t');
      await assert.rejects(sql(`set role ${role}; select * from petrans.bookings`),/permission denied/);
    }
    await assert.rejects(sql('set role anon; select * from petrans.account_profiles'),/permission denied/);
  });
  await t.test('RLS permits own profile only and forbids email or ownership changes',async()=>{
    const asA=`set role authenticated; set request.jwt.claim.sub='${a}'; `;
    assert.equal(await sql(asA+'select count(*) from petrans.account_profiles'),'1');
    assert.equal(await sql(asA+`select count(*) from petrans.account_profiles where user_id='${b}'`),'0');
    await sql(asA+`update petrans.account_profiles set full_name='Own Name' where user_id='${a}'`);
    await sql(asA+`update petrans.account_profiles set full_name='Wrong Name' where user_id='${b}'`);
    assert.equal(await sql(`select full_name from petrans.account_profiles where user_id='${b}'`),'Test User');
    await assert.rejects(sql(asA+"update petrans.account_profiles set verified_email='forged@example.com'"),/permission denied/);
    await assert.rejects(sql(asA+`update petrans.account_profiles set user_id='${b}'`),/permission denied/);
  });
  const guest=await book(makeBooking());
  await t.test('guest linking requires proof plus verified email and cannot transfer ownership',async()=>{
    assert.equal(await link(a,guest,randomUUID()),false);
    assert.equal(await link(b,guest),false);
    assert.equal(await link(a,guest),true);
    assert.equal(await link(a,guest),true);
    // Even a different verified identity sharing the email and proof cannot take ownership.
    await profile(b,'a@example.com');
    assert.equal(await link(b,guest),false);
    const race=await book(makeBooking());
    assert.deepEqual((await Promise.all([link(a,race),link(b,race)])).sort(),[false,true]);
    assert.equal(await sql(`select count(*) from petrans.booking_accounts where booking_reference=${literal(race.reference)}`),'1');
  });
  await t.test('signed-in request replay is idempotent and cannot claim a guest request',async()=>{
    const input=makeBooking();const saved=await own(input);
    assert.equal((await own(input)).reference,saved.reference);
    assert.equal((await own({...input,id:randomUUID()})).reference,saved.reference);
    const replay=makeBooking();await book(replay);
    await assert.rejects(own({...replay,id:randomUUID()}),/Booking request conflict/);
  });
  await t.test('history is bounded, private and account-separated; auth deletion preserves history',async()=>{
    const privateRecord=await book(makeBooking());
    await link(b,privateRecord);
    const rows=await history(a,null,null,1);assert.equal(rows.length,1);
    const more=await history(a,rows[0].createdAt,rows[0].reference,1);
    assert.equal(more.length,1);
    assert.ok(more.every(row=>row.reference!==rows[0].reference));
    const all=await history(a,null,null,50);
    assert.ok(all.every(row=>row.reference!==privateRecord.reference));
    for(const row of all){
      assert.equal(row.id,undefined);assert.equal(row.customer,undefined);assert.equal(row.notification,undefined);
      assert.equal(row.currency,'EUR');assert.equal(row.totalCents,19950);
    }
    const asA=`set role authenticated; set request.jwt.claim.sub='${a}'; `;
    assert.equal(await sql(asA+`select count(*) from petrans.booking_accounts where user_id='${b}'`),'0');
    await assert.rejects(sql(`delete from auth.users where id='${a}'`),/foreign key constraint/);
    assert.ok((await history(a)).length>0);
  });
});

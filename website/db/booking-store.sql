-- Review and apply to an empty PETRANS QA database first, using an administrative connection.
-- Assumes the standard Supabase anon, authenticated and service_role roles exist.
begin;

create schema petrans;
revoke all on schema petrans from public, anon, authenticated;
grant usage on schema petrans to service_role;

create table petrans.reference_counters (
  month text primary key check (month ~ '^[0-9]{6}$'),
  last_number bigint not null check (last_number > 0)
);

create table petrans.bookings (
  record jsonb not null,
  imported boolean not null default false,
  id text generated always as (record->>'id') stored primary key,
  request_id uuid generated always as ((record->>'requestId')::uuid) stored unique,
  reference text generated always as (record->>'reference') stored not null unique,
  stripe_intent text generated always as (record->>'stripePaymentIntentId') stored unique,
  stripe_checkout_session text generated always as (record->>'stripeCheckoutSessionId') stored unique,
  created_at timestamptz not null,
  pickup_at timestamptz not null,
  return_at timestamptz,
  total_cents bigint generated always as (((record#>>'{pricing,grossTotal}')::numeric * 100)::bigint) stored not null,
  discount_cents bigint generated always as (((record#>>'{pricing,discountAmount}')::numeric * 100)::bigint) stored not null,
  original_fare_cents bigint generated always as (
    (((record#>>'{pricing,grossTotal}')::numeric + (record#>>'{pricing,discountAmount}')::numeric) * 100)::bigint
  ) stored not null,
  check ((record#>>'{pricing,grossTotal}')::numeric * 100 = total_cents),
  check ((record#>>'{pricing,discountAmount}')::numeric * 100 = discount_cents),
  check (octet_length(id) between 1 and 128 and octet_length(reference) between 1 and 128),
  check (imported or (reference ~ '^PET-[0-9]{6}-[0-9]{3,}$' and request_id is not null
    and id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$')),
  check ((record#>>'{pricing,currency}' = 'EUR') is true),
  check (total_cents >= 0 and discount_cents >= 0),
  check (return_at is null or return_at > pickup_at)
);
create index bookings_recent on petrans.bookings (created_at desc, id desc);
alter table petrans.bookings enable row level security;
alter table petrans.reference_counters enable row level security;
revoke all on all tables in schema petrans from public, anon, authenticated;
grant select, insert, update on petrans.bookings, petrans.reference_counters to service_role;

create function public.petrans_book(booking jsonb) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare
  existing jsonb;
  month_key text := to_char(now() at time zone 'Europe/Vienna', 'YYYYMM');
  allocated bigint;
begin
  -- Serialize only requests with the same idempotency key before allocating a reference.
  perform pg_advisory_xact_lock(hashtextextended((booking->>'requestId')::uuid::text, 0));
  select record into existing from petrans.bookings where request_id = (booking->>'requestId')::uuid;
  if found then return existing; end if;
  insert into petrans.reference_counters as c (month,last_number) values (month_key,1)
    on conflict (month) do update set last_number = c.last_number + 1 returning last_number into allocated;
  booking := booking || jsonb_build_object('reference',
    'PET-' || month_key || '-' || lpad(allocated::text, greatest(3,length(allocated::text)),'0'));
  insert into petrans.bookings(record,created_at,pickup_at,return_at)
    values (booking,(booking->>'createdAt')::timestamptz,(booking->>'pickupAtUtc')::timestamptz,
            (booking->>'returnAtUtc')::timestamptz);
  return booking;
end
$$;

create function public.petrans_booking(booking_reference text) returns jsonb
language sql stable security invoker set search_path = '' as $$
  select record from petrans.bookings where reference = booking_reference
$$;

create function public.petrans_recent_bookings() returns jsonb
language sql stable security invoker set search_path = '' as $$
  select coalesce(jsonb_agg(record order by created_at desc, id desc),'[]'::jsonb)
  from (select record, created_at, id from petrans.bookings order by created_at desc, id desc limit 100) recent
$$;

create function public.petrans_update_booking(previous jsonb, changes jsonb) returns boolean
language plpgsql security invoker set search_path = '' as $$
begin
  if jsonb_typeof(changes) is distinct from 'object' or
     changes - array['notification','notificationEvents','status','ownerDecisionAt','ownerDecision','stripePaymentIntentId','stripeCheckoutSessionId','stripeCheckoutAttempts',
       'stripeWebhookEvents','paymentStatus','paymentMethod','pricing'] <> '{}'::jsonb then
    raise exception 'Invalid booking update';
  end if;
  update petrans.bookings set record = record || changes
    where id = previous->>'id' and record = previous;
  return found;
end
$$;

create function public.petrans_storage_ready() returns boolean
language sql stable security invoker set search_path = '' as $$
  select count(*) >= 0 from petrans.bookings where false
$$;

revoke all on function public.petrans_book(jsonb), public.petrans_booking(text),
  public.petrans_recent_bookings(), public.petrans_update_booking(jsonb,jsonb),
  public.petrans_storage_ready() from public, anon, authenticated;
grant execute on function public.petrans_book(jsonb), public.petrans_booking(text),
  public.petrans_recent_bookings(), public.petrans_update_booking(jsonb,jsonb),
  public.petrans_storage_ready() to service_role;
commit;

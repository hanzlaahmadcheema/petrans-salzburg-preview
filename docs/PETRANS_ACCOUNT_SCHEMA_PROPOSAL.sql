-- Reviewed source; tested in disposable local PostgreSQL and owner-approved QA.
-- Applied to wfzvevqoqjhcuqabzfae on 2026-12-16; never applied to production.
-- Do not rerun blindly: table/function creation is intentionally not idempotent.
-- Generate a migration through the Supabase CLI after review/explicit approval.
-- Requires the existing petrans booking schema and Supabase Auth.
begin;

create table petrans.account_profiles (
  user_id uuid primary key references auth.users(id) on delete restrict,
  verified_email text not null check (length(verified_email) between 3 and 254),
  email_confirmed_at timestamptz not null,
  full_name text not null default '' check (length(full_name) <= 120),
  phone_number text not null default '' check (length(phone_number) <= 32),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Separate ownership avoids rewriting legacy booking JSON or guest receipts.
-- One booking can belong to one verified account. No automatic email-only linking.
create table petrans.booking_accounts (
  booking_reference text primary key references petrans.bookings(reference) on delete restrict,
  user_id uuid not null references petrans.account_profiles(user_id) on delete restrict,
  linked_at timestamptz not null default now()
);
create index booking_accounts_user on petrans.booking_accounts(user_id, booking_reference);

alter table petrans.account_profiles enable row level security;
alter table petrans.booking_accounts enable row level security;
revoke all on petrans.account_profiles, petrans.booking_accounts from public, anon, authenticated;
grant usage on schema petrans to authenticated;
grant select on petrans.account_profiles, petrans.booking_accounts to authenticated;
grant update(full_name, phone_number) on petrans.account_profiles to authenticated;
grant select, insert, update on petrans.account_profiles, petrans.booking_accounts to service_role;

create policy account_profile_read on petrans.account_profiles for select to authenticated
  using ((select auth.uid()) = user_id);
create policy account_profile_edit on petrans.account_profiles for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy booking_account_read on petrans.booking_accounts for select to authenticated
  using ((select auth.uid()) = user_id);

-- Called ONLY by the trusted API after live Supabase Auth verification.
create function public.petrans_account_profile(
  verified_user_id uuid, verified_email text, verified_at timestamptz,
  supplied_name text default null, supplied_phone text default null
) returns jsonb language plpgsql security invoker set search_path = '' as $$
declare profile petrans.account_profiles;
begin
  if verified_user_id is null or verified_at is null or verified_at > now()
     or verified_email is null or verified_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'Invalid verified identity';
  end if;
  if (supplied_name is not null and (length(trim(supplied_name)) not between 2 and 120))
     or (supplied_phone is not null and length(supplied_phone) not between 7 and 32) then
    raise exception 'Invalid profile';
  end if;
  insert into petrans.account_profiles as current_profile(user_id,verified_email,email_confirmed_at,full_name,phone_number)
    values (verified_user_id,lower(trim(verified_email)),verified_at,coalesce(supplied_name,''),coalesce(supplied_phone,''))
    on conflict(user_id) do update set verified_email=excluded.verified_email,
      email_confirmed_at=excluded.email_confirmed_at,
      full_name=coalesce(supplied_name,current_profile.full_name),
      phone_number=coalesce(supplied_phone,current_profile.phone_number),updated_at=now()
    returning * into profile;
  return jsonb_build_object('id',profile.user_id,'email',profile.verified_email,
    'fullName',profile.full_name,'phoneNumber',profile.phone_number);
end
$$;

-- New signed-in booking and ownership are one transaction. A replayed guest
-- request ID must never become an implicit ownership claim.
create function public.petrans_account_book(
  booking jsonb, verified_user_id uuid, verified_email text, verified_at timestamptz
) returns jsonb language plpgsql security invoker set search_path = '' as $$
declare saved jsonb; linked_user uuid;
begin
  perform public.petrans_account_profile(verified_user_id,verified_email,verified_at);
  saved := public.petrans_book(booking);
  select a.user_id into linked_user from petrans.booking_accounts a
    where a.booking_reference=saved->>'reference';
  if linked_user is not null then
    if linked_user is distinct from verified_user_id then
      raise exception 'Booking request conflict';
    end if;
    return saved;
  end if;
  if saved->>'id' is distinct from booking->>'id' then
    if linked_user is distinct from verified_user_id then
      raise exception 'Booking request conflict';
    end if;
    return saved;
  end if;
  insert into petrans.booking_accounts(booking_reference,user_id)
    values (saved->>'reference',verified_user_id);
  return saved;
end
$$;

-- Explicit guest link requires BOTH verified account email and private receipt proof.
create function public.petrans_link_guest_booking(
  verified_user_id uuid, target_reference text, private_booking_token text
) returns boolean language plpgsql security invoker set search_path = '' as $$
declare booking jsonb; email text; linked_user uuid;
begin
  select p.verified_email into email from petrans.account_profiles p where p.user_id=verified_user_id;
  if email is null then return false; end if;
  select b.record into booking from petrans.bookings b
    where b.reference=target_reference for update;
  if booking is null or private_booking_token is null
     or booking->>'id' is distinct from private_booking_token
     or lower(trim(booking#>>'{customer,email}')) is distinct from email then return false; end if;
  insert into petrans.booking_accounts as a(booking_reference,user_id)
    values (target_reference,verified_user_id)
    on conflict on constraint booking_accounts_pkey do nothing;
  select a.user_id into linked_user from petrans.booking_accounts a
    where a.booking_reference=target_reference;
  return linked_user=verified_user_id;
end
$$;

-- Only whitelisted fields leave the booking store. No private ID or customer details.
create function public.petrans_account_bookings(
  verified_user_id uuid, before_time timestamptz default null,
  before_reference text default null, page_size integer default 20
) returns jsonb language sql stable security invoker set search_path = '' as $$
  select coalesce(jsonb_agg(page.item order by page.created_at desc,page.reference desc),'[]'::jsonb)
  from (
    select b.created_at,b.reference,jsonb_build_object(
      'reference',b.reference,'createdAt',b.created_at,'status',b.record->>'status',
      'paymentStatus',b.record->>'paymentStatus','totalCents',b.total_cents,'currency','EUR',
      'pickup',b.record->>'pickupAddress','destination',b.record->>'dropoffAddress',
      'pickupAtUtc',b.record->>'pickupAtUtc','returnAtUtc',b.record->>'returnAtUtc',
      'vehicleCategory',b.record->>'vehicleCategory') as item
    from petrans.bookings b join petrans.booking_accounts a on a.booking_reference=b.reference
    where a.user_id=verified_user_id and
      (before_time is null or (b.created_at,b.reference)<(before_time,before_reference))
    order by b.created_at desc,b.reference desc limit greatest(1,least(coalesce(page_size,20),50))
  ) page
$$;

revoke all on function public.petrans_account_profile(uuid,text,timestamptz,text,text),
  public.petrans_account_book(jsonb,uuid,text,timestamptz),
  public.petrans_link_guest_booking(uuid,text,text),
  public.petrans_account_bookings(uuid,timestamptz,text,integer) from public, anon, authenticated;
grant execute on function public.petrans_account_profile(uuid,text,timestamptz,text,text),
  public.petrans_account_book(jsonb,uuid,text,timestamptz),
  public.petrans_link_guest_booking(uuid,text,text),
  public.petrans_account_bookings(uuid,timestamptz,text,integer) to service_role;

commit;

-- Rollback policy: disable account feature at the application boundary first.
-- Keep profiles/ownership records and guest booking tables intact. No DROP or DELETE.
-- Review PostgreSQL role/RLS/parallel-link/pagination tests in isolated QA before use.

-- Minimal service-only booking database readiness probe.

create or replace function public.petrans_storage_ready() returns boolean
language sql stable security invoker set search_path = '' as $$
  select count(*) >= 0 from petrans.bookings where false
$$;

revoke all on function public.petrans_storage_ready() from public, anon, authenticated;
grant execute on function public.petrans_storage_ready() to service_role;

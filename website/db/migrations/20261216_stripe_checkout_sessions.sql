-- Add the unique Checkout Session reference after the initial booking schema.
-- The baseline intentionally omits this generated column to prevent duplication.
alter table petrans.bookings
  add column stripe_checkout_session text generated always as (record->>'stripeCheckoutSessionId') stored unique;
create or replace function public.petrans_update_booking(previous jsonb, changes jsonb) returns boolean
language plpgsql security invoker set search_path = '' as $$
begin
  if jsonb_typeof(changes) is distinct from 'object' or
     changes - array['notification','stripePaymentIntentId','stripeCheckoutSessionId','stripeCheckoutAttempts',
       'stripeWebhookEvents','paymentStatus','paymentMethod','pricing'] <> '{}'::jsonb then
    raise exception 'Invalid booking update';
  end if;
  update petrans.bookings set record = record || changes
    where id = previous->>'id' and record = previous;
  return found;
end
$$;
revoke all on function public.petrans_update_booking(jsonb,jsonb) from public, anon, authenticated;
grant execute on function public.petrans_update_booking(jsonb,jsonb) to service_role;

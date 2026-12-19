-- Preserve event-scoped retries and include paid Stripe test bookings.
create or replace function public.petrans_due_notifications(batch_size integer default 1)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select coalesce(jsonb_agg(job.reference order by job.due_at,job.reference),'[]'::jsonb)
  from (
    select b.reference,min(coalesce((state.value->>'nextAttemptAt')::timestamptz,b.created_at)) as due_at
    from petrans.bookings b
    cross join lateral (
      select 'request'::text as event_type,coalesce(nullif(b.record->'notification','null'::jsonb),'{}'::jsonb) as value
      union all
      select event.key,event.value from jsonb_each(coalesce(nullif(b.record->'notificationEvents','null'::jsonb),'{}'::jsonb)) event
    ) state
    where ((b.record->>'paymentMethod'='PAY_TO_DRIVER_CASH' and b.record->>'paymentStatus'='UNPAID') or
      (b.record->>'paymentMethod'='STRIPE_ONLINE' and b.record->>'paymentStatus' in ('PAID','PAID_TEST_MODE')))
      and (state.value->>'status' in ('PENDING','DELIVERY_INCOMPLETE') or
        (state.event_type='request' and (b.record->'notification' is null or b.record->'notification'='null'::jsonb)))
      and coalesce((state.value->>'nextAttemptAt')::timestamptz,b.created_at)<=now()
      and (state.value->>'leaseToken' is null or state.value->>'leaseExpiresAt' is null or
        (state.value->>'leaseExpiresAt')::timestamptz<=now())
    group by b.reference
    order by due_at,b.reference limit greatest(1,least(coalesce(batch_size,1),5))
  ) job
$$;

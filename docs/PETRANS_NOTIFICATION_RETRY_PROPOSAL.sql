-- REVIEW DRAFT ONLY. Not applied. Requires explicit migration approval.
-- The existing booking row remains the durable request-mail job and lease.
begin;
create function public.petrans_due_notifications(batch_size integer default 1)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select coalesce(jsonb_agg(job.reference order by job.due_at,job.reference),'[]'::jsonb)
  from (
    select b.reference,coalesce((b.record#>>'{notification,nextAttemptAt}')::timestamptz,b.created_at) as due_at
    from petrans.bookings b
    where (
      (b.record->>'paymentMethod'='PAY_TO_DRIVER_CASH' and b.record->>'paymentStatus'='UNPAID') or
      (b.record->>'paymentMethod'='STRIPE_ONLINE' and b.record->>'paymentStatus'='PAID')
    ) and (
      b.record->'notification' is null or b.record->'notification'='null'::jsonb or
      b.record#>>'{notification,status}' in ('PENDING','DELIVERY_INCOMPLETE')
    ) and coalesce((b.record#>>'{notification,nextAttemptAt}')::timestamptz,b.created_at)<=now()
      and (b.record#>>'{notification,leaseToken}' is null or
        b.record#>>'{notification,leaseExpiresAt}' is null or
        (b.record#>>'{notification,leaseExpiresAt}')::timestamptz<=now())
    order by due_at,b.reference limit greatest(1,least(coalesce(batch_size,1),5))
  ) job
$$;
revoke all on function public.petrans_due_notifications(integer) from public,anon,authenticated;
grant execute on function public.petrans_due_notifications(integer) to service_role;
commit;
-- Rollback: disable NOTIFICATION_RETRIES_ENABLED and the external scheduler.
-- Preserve booking rows, notification state and provider acceptance IDs.

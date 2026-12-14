-- Requires both temporary staging tables from audit/RUNBOOK.md in this session.
-- A conflicting record aborts the entire batch. No existing booking is overwritten.
begin;
set local time zone 'UTC';
lock table petrans.reference_counters, petrans.bookings in share row exclusive mode;

create or replace function pg_temp.import_instant(value text) returns timestamptz
language plpgsql strict as $$
declare
  wall timestamp;
  instant timestamptz;
begin
  if value ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(\.[0-9]+)?(Z|[+-][0-9]{2}:[0-9]{2})$' then
    return value::timestamptz;
  end if;
  if value !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}(:[0-9]{2})?$' then
    raise exception 'Unrecognized historic timestamp';
  end if;
  wall := value::timestamp;
  instant := wall at time zone 'Europe/Vienna';
  if instant at time zone 'Europe/Vienna' <> wall
     or (instant - interval '1 hour') at time zone 'Europe/Vienna' = wall
     or (instant + interval '1 hour') at time zone 'Europe/Vienna' = wall then
    raise exception 'Historic Vienna clock change needs manual resolution';
  end if;
  return instant;
end
$$;

insert into petrans.bookings(record,imported,created_at,pickup_at,return_at)
select record,true,pg_temp.import_instant(record->>'createdAt'),
  pg_temp.import_instant(coalesce(record->>'pickupAtUtc',record->>'pickupDateTime')),
  pg_temp.import_instant(coalesce(record->>'returnAtUtc',record->>'returnDateTime'))
from pg_temp.petrans_import
on conflict (id) do nothing;

do $$
begin
  if not exists (select from pg_temp.petrans_import) then raise exception 'Empty import batch'; end if;
  if exists (select from pg_temp.petrans_import group by record->>'id' having count(*) > 1) then
    raise exception 'Duplicate source ID';
  end if;
  if exists (select from pg_temp.petrans_import s left join petrans.bookings b on b.id = s.record->>'id'
             where b.record is distinct from s.record) then
    raise exception 'Imported snapshot did not reconcile';
  end if;
end
$$;

insert into petrans.reference_counters as c (month,last_number)
select substring(reference from 5 for 6), max(substring(reference from 12)::bigint)
from petrans.bookings where reference ~ '^PET-[0-9]{6}-[0-9]{3,}$'
group by substring(reference from 5 for 6)
on conflict (month) do update set last_number = greatest(c.last_number,excluded.last_number);
-- An allocation in the old store may be higher than its largest persisted reference.
insert into petrans.reference_counters as c (month,last_number)
select month,last_number from pg_temp.petrans_import_counters
on conflict (month) do update set last_number = greatest(c.last_number,excluded.last_number);
commit;

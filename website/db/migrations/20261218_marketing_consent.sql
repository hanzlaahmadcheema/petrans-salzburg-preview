-- PETRANS isolated QA: private consent ledger and hashed, one-use confirmation/unsubscribe tokens.
begin;
create table if not exists petrans.marketing_consents(
  id uuid primary key default gen_random_uuid(),
  email text not null,
  email_normalized text not null unique,
  language text not null check(language in ('en','de')),
  source text not null check(source in ('booking','website')),
  status text not null check(status in ('PENDING_CONFIRMATION','CONFIRMED','UNSUBSCRIBED')),
  consented_at timestamptz not null default now(),
  confirmed_at timestamptz,
  unsubscribed_at timestamptz,
  confirmation_hash text,
  unsubscribe_hash text not null,
  updated_at timestamptz not null default now()
);
alter table petrans.marketing_consents enable row level security;
revoke all on table petrans.marketing_consents from public,anon,authenticated;
grant usage on schema petrans to service_role;
grant select,insert,update on petrans.marketing_consents to service_role;

create or replace function public.petrans_marketing_record(p_email text,p_language text,p_source text,p_confirmation_hash text,p_unsubscribe_hash text)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare normalized text; result_status text;
begin
  normalized:=lower(trim(p_email));
  if length(normalized)>254 or normalized !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' or
    p_language not in ('en','de') or p_source not in ('booking','website') or
    p_confirmation_hash !~ '^[a-f0-9]{64}$' or p_unsubscribe_hash !~ '^[a-f0-9]{64}$' then
    raise exception 'Invalid marketing consent';
  end if;
  insert into petrans.marketing_consents(email,email_normalized,language,source,status,consented_at,confirmed_at,unsubscribed_at,confirmation_hash,unsubscribe_hash,updated_at)
  values(trim(p_email),normalized,p_language,p_source,'PENDING_CONFIRMATION',now(),null,null,p_confirmation_hash,p_unsubscribe_hash,now())
  on conflict(email_normalized) do update set email=excluded.email,language=excluded.language,source=excluded.source,status='PENDING_CONFIRMATION',
    consented_at=now(),confirmed_at=null,unsubscribed_at=null,confirmation_hash=excluded.confirmation_hash,unsubscribe_hash=excluded.unsubscribe_hash,updated_at=now();
  select status into result_status from petrans.marketing_consents where email_normalized=normalized;
  return jsonb_build_object('status',result_status);
end $$;

create or replace function public.petrans_marketing_confirm(p_confirmation_hash text)
returns boolean language sql security invoker set search_path='' as $$
  with changed as(update petrans.marketing_consents set status='CONFIRMED',confirmed_at=now(),confirmation_hash=null,updated_at=now()
    where confirmation_hash=p_confirmation_hash and status='PENDING_CONFIRMATION' returning 1) select exists(select 1 from changed)
$$;
create or replace function public.petrans_marketing_unsubscribe(p_unsubscribe_hash text)
returns boolean language sql security invoker set search_path='' as $$
  with changed as(update petrans.marketing_consents set status='UNSUBSCRIBED',unsubscribed_at=now(),updated_at=now()
    where unsubscribe_hash=p_unsubscribe_hash and status in ('PENDING_CONFIRMATION','CONFIRMED') returning 1) select exists(select 1 from changed)
$$;
revoke all on function public.petrans_marketing_record(text,text,text,text,text),public.petrans_marketing_confirm(text),public.petrans_marketing_unsubscribe(text) from public,anon,authenticated;
grant execute on function public.petrans_marketing_record(text,text,text,text,text),public.petrans_marketing_confirm(text),public.petrans_marketing_unsubscribe(text) to service_role;
commit;

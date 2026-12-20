alter table ptc_private.enquiries drop constraint enquiries_stage_check,
  add constraint enquiries_stage_check check (stage in ('New','Contacted','Qualified','Proposal','Won','Lost','Test','Archived')),
  add column amount integer not null default 0 check (amount>=0),
  add column history jsonb not null default '[]';

-- Each copy includes the full CRM record but omits the short-lived abuse prevention hash.
create table ptc_private.lead_snapshots (
  captured_at timestamptz primary key default now(),
  records jsonb not null check(jsonb_typeof(records)='array')
);
alter table ptc_private.lead_snapshots enable row level security;
revoke all on ptc_private.lead_snapshots from public,anon,authenticated;
create function ptc_private.snapshot_leads() returns integer
language plpgsql set search_path='' as $$
declare n int;
begin
  insert into ptc_private.lead_snapshots(records)
    select coalesce(jsonb_agg(to_jsonb(e)-'source_hash' order by e.id),'[]') from ptc_private.enquiries e
    returning jsonb_array_length(records) into n;
  delete from ptc_private.lead_snapshots where captured_at < now()-interval '14 days';
  return n;
end $$;
revoke all on function ptc_private.snapshot_leads from public,anon,authenticated;

-- Restore only a missing record. Never replay mail or overwrite a newer edit.
create function ptc_private.restore_missing(p_time timestamptz, p_id uuid) returns boolean
language plpgsql set search_path='' as $$
begin
  insert into ptc_private.enquiries
    select (jsonb_populate_record(null::ptc_private.enquiries,
      case when item->>'state'='pending' then item || '{"state":"needs_review","next_attempt":null}'::jsonb else item end)).*
    from ptc_private.lead_snapshots s cross join lateral jsonb_array_elements(s.records) item
    where s.captured_at=p_time and item->>'id'=p_id::text
    on conflict(id) do nothing;
  return found;
end $$;
revoke all on function ptc_private.restore_missing from public,anon,authenticated;

create or replace function ptc_private.require_owner() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (
    select 1 from auth.users u join auth.sessions s on u.id=s.user_id
    where u.id=auth.uid() and s.id::text=auth.jwt()->>'session_id'
      and u.email='pixeltocloud@gmail.com' and u.email_confirmed_at is not null
      and u.deleted_at is null and not u.is_anonymous
      and (u.banned_until is null or u.banned_until<=now())
      and (s.not_after is null or s.not_after>now())
      and (not exists(select 1 from auth.mfa_factors f where f.user_id=u.id and f.status='verified')
        or (auth.jwt()->>'aal'='aal2' and s.aal='aal2'))
  ) then raise insufficient_privilege using message='Owner access required';
  end if;
end $$;

drop function public.owner_leads(timestamptz,uuid);
create function public.owner_leads(p_before timestamptz default null, p_cursor uuid default null)
returns table(id uuid,created_at timestamptz,page text,fields jsonb,state text,attempts integer,
  stage text, notes text, follow_up date, revision integer, amount integer, history jsonb)
language plpgsql security definer set search_path = '' as $$
begin
  perform ptc_private.require_owner();
  return query select e.id,e.created_at,e.page,e.fields,e.state,e.attempts,
    e.stage,e.notes,e.follow_up,e.revision,e.amount,e.history
    from ptc_private.enquiries e
    where p_before is null or (e.created_at,e.id)<(p_before,p_cursor)
    order by e.created_at desc,e.id desc limit 100;
end $$;

drop function public.owner_update_lead(uuid,integer,text,text,date);
create function public.owner_update_lead(p_id uuid,p_revision integer,p_stage text,p_notes text,p_follow_up date,p_amount integer default null)
returns integer language plpgsql security definer set search_path = '' as $$
declare updated integer;
begin
  perform ptc_private.require_owner();
  update ptc_private.enquiries set stage=p_stage,notes=p_notes,follow_up=p_follow_up,revision=revision+1,
    amount=coalesce(p_amount,amount),
    history=jsonb_build_array(jsonb_build_object('at',now(),'stage',p_stage,'notes',p_notes,
      'follow_up',p_follow_up,'amount',coalesce(p_amount,amount))) || history
    where id=p_id and revision=p_revision returning revision into updated;
  if updated is null then raise exception 'Refresh before editing' using errcode='40001'; end if;
  return updated;
end $$;

create function public.owner_add_lead(p_id uuid,p_name text,p_email text,p_phone text,p_source text)
returns uuid language plpgsql security definer set search_path='' as $$
declare details jsonb;
begin
  perform ptc_private.require_owner();
  if nullif(trim(p_name),'') is null or (nullif(trim(p_email),'') is null and nullif(trim(p_phone),'') is null)
    or length(concat(p_name,p_email,p_phone,p_source))>1000 then raise exception 'Invalid lead'; end if;
  details:=jsonb_build_object('name',trim(p_name),'email',coalesce(trim(p_email),''),'phone',coalesce(trim(p_phone),''),
    'source',coalesce(nullif(trim(p_source),''),'Manual'));
  insert into ptc_private.enquiries(id,page,fields,state,next_attempt)
    values(p_id,'/manual/',details,'accepted',null) on conflict do nothing;
  if not found and not exists(select from ptc_private.enquiries where id=p_id and fields=details and page='/manual/')
    then raise exception 'Reference conflict'; end if;
  return p_id;
end $$;

revoke all on function public.owner_leads, public.owner_add_lead, public.owner_update_lead from public,anon,authenticated;
grant execute on function public.owner_leads, public.owner_add_lead, public.owner_update_lead to authenticated;
create or replace function public.submit_enquiry(p_id uuid, p_page text, p_fields jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  source text := nullif(current_setting('request.headers', true),'')::jsonb->>'x-forwarded-for';
begin
  if p_id is null or p_page is null or p_page not in ('/', '/contact/', '/start-project/', '/clinics/',
    '/restaurants/', '/shops/', '/ca-firms/', '/coaching/', '/schools/', '/hotels/', '/real-estate/', '/manufacturers/')
    or p_fields is null or jsonb_typeof(p_fields) <> 'object' or octet_length(p_fields::text) > 32768 then
    raise exception 'Invalid submission';
  end if;
  if exists (select 1 from jsonb_each(p_fields) where key not in (
    'name','email','phone','company','industry','website','country','projectType','goals','features',
    'integrations','budget','timeline','contactMethod','message','coupon','source','requestType','businessType','business','city','consent'
  ) or jsonb_typeof(value) <> 'string') or nullif(trim(p_fields->>'name'),'') is null then
    raise exception 'Invalid details';
  end if;
  if p_fields ? 'source' and (p_fields->>'source') !~ '^[A-Za-z0-9._/-]{1,64}$' then raise exception 'Invalid source'; end if;
  if p_page in ('/contact/','/start-project/') then
    if coalesce(p_fields->>'email','') !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
      or length(trim(coalesce(p_fields->>'message',''))) < 20 then raise exception 'Invalid project'; end if;
  elsif (p_fields->>'consent') is distinct from 'Yes' or nullif(trim(p_fields->>'business'),'') is null
    or nullif(trim(p_fields->>'city'),'') is null
    or length(regexp_replace(coalesce(p_fields->>'phone',''),'[^0-9]','','g')) not between 7 and 15 then
    raise exception 'Invalid check';
  end if;

  if source is not null then
    source := md5(split_part(source,',',1) || current_date::text);
    perform pg_advisory_xact_lock(hashtext(source));
    if (select count(*) from ptc_private.enquiries where source_hash=source and created_at>now()-interval '10 minutes' and id<>p_id) >= 25 then
      raise exception 'Please try later';
    end if;
  end if;
  insert into ptc_private.enquiries (id,page,fields,source_hash) values (p_id,p_page,p_fields,source) on conflict do nothing;
  if not found and not exists (select 1 from ptc_private.enquiries where id=p_id and page=p_page and fields=p_fields) then
    raise exception 'Reference conflict';
  end if;
  return p_id;
end;
$$;
revoke all on function public.submit_enquiry(uuid,text,jsonb) from public, anon, authenticated;
grant execute on function public.submit_enquiry(uuid,text,jsonb) to anon;


-- Counts only. Never include customer details in summaries.
create function ptc_private.daily_summary() returns void
language plpgsql set search_path='' as $$
declare summary jsonb; response extensions.http_response;
begin
  select jsonb_build_object(
    'New in last 24 hours',count(*) filter(where created_at>now()-interval '24 hours'),
    'Due today or overdue',count(*) filter(where follow_up<=(now() at time zone 'Asia/Kolkata')::date and stage not in ('Won','Lost','Archived')),
    'Notification issues',count(*) filter(where state='needs_review' or (state='pending' and created_at<now()-interval '1 hour')),
    'Review','https://pixeltocloud.com/leads/','_subject','PixelToCloud daily lead summary')
    into summary from ptc_private.enquiries where stage<>'Test';
  if not exists(select from auth.users where email='pixeltocloud@gmail.com' and email_confirmed_at is not null and deleted_at is null)
    or not exists(select from ptc_private.enquiries where stage<>'Test' and
      (created_at>now()-interval '24 hours' or state<>'accepted' or (follow_up<=(now() at time zone 'Asia/Kolkata')::date and stage not in ('Won','Lost','Archived')))) then return; end if;
  perform extensions.http_set_curlopt('CURLOPT_TIMEOUT_MS','6000');
  select * into response from extensions.http(('POST','https://formsubmit.co/ajax/pixeltocloud@gmail.com',
    array[extensions.http_header('Accept','application/json'),extensions.http_header('Referer','https://pixeltocloud.com/leads/')],
    'application/json',summary::text)::extensions.http_request);
  if (response.status between 200 and 299 and response.content::jsonb->>'success'='true') is not true
    then raise exception 'Daily summary rejected'; end if;
end $$;
revoke all on function ptc_private.daily_summary from public,anon,authenticated;
update ptc_private.enquiries set stage='Test',revision=revision+1
  where id in ('dd624a36-7b63-4b23-9b58-925e074b7644','55a0ba62-cd52-4593-91fa-71da8e10f367')
    and stage='New' and revision=0 and fields->>'email' like '%example.%';
select ptc_private.snapshot_leads();
select cron.schedule('ptc-daily-snapshot','30 19 * * *','select ptc_private.snapshot_leads()');
select cron.schedule('ptc-daily-summary','30 3 * * *','select ptc_private.daily_summary()');

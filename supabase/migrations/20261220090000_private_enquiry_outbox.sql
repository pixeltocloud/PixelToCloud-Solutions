-- Run once as the project owner. The only public operation is submit_enquiry.
create extension if not exists pg_cron;
create schema if not exists ptc_private;
revoke all on schema ptc_private from public, anon, authenticated;
create table ptc_private.enquiries (
  id uuid primary key,
  created_at timestamptz not null default now(),
  page text not null,
  source_hash text,
  fields jsonb not null,
  attempts int not null default 0,
  next_attempt timestamptz default now(),
  accepted_at timestamptz,
  last_status int,
  state text not null default 'pending' check (state in ('pending','accepted','needs_review'))
);
alter table ptc_private.enquiries enable row level security;
revoke all on ptc_private.enquiries from public, anon, authenticated;
create index enquiries_due on ptc_private.enquiries (next_attempt) where next_attempt is not null;

create function public.submit_enquiry(p_id uuid, p_page text, p_fields jsonb)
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
    'integrations','budget','timeline','contactMethod','message','coupon','requestType','businessType','business','city','consent'
  ) or jsonb_typeof(value) <> 'string') or nullif(trim(p_fields->>'name'),'') is null then
    raise exception 'Invalid details';
  end if;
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

-- A separate transaction processes only committed leads. Never send to a user-supplied recipient.
create extension if not exists http with schema extensions;
create or replace function ptc_private.flush_enquiries() returns void
language plpgsql set search_path = '' as $$
declare
  lead ptc_private.enquiries%rowtype;
  response extensions.http_response;
  accepted boolean;
  subject text;
begin
  perform extensions.http_set_curlopt('CURLOPT_TIMEOUT_MS','6000');
  update ptc_private.enquiries set source_hash=null where source_hash is not null and created_at < now()-interval '15 minutes';
  for lead in select * from ptc_private.enquiries
    where state='pending' and next_attempt <= now() order by next_attempt limit 6 for update skip locked
  loop
    accepted := false;
    response := null;
    subject := case when lead.page in ('/contact/','/start-project/')
      then 'PixelToCloud inquiry from ' || (lead.fields->>'name')
      else 'Google check request: ' || (lead.fields->>'business') end;
    begin
      select * into response from extensions.http((
        'POST','https://formsubmit.co/ajax/pixeltocloud@gmail.com',
        array[extensions.http_header('Accept','application/json'),
          extensions.http_header('Referer','https://pixeltocloud.com'||lead.page)],
        'application/json',
        (lead.fields || jsonb_build_object('_subject',left(regexp_replace(subject,'[[:cntrl:]]',' ','g'),150),
          '_template','table','reference',lead.id,'page','https://pixeltocloud.com'||lead.page))::text
      )::extensions.http_request);
      accepted := coalesce(response.status between 200 and 299 and response.content::jsonb->>'success'='true',false);
    exception when others then
      accepted := false;
    end;
    update ptc_private.enquiries set last_status=response.status, attempts=attempts+1,
      state=case when accepted then 'accepted' when attempts >= 4 then 'needs_review' else 'pending' end,
      accepted_at=case when accepted then clock_timestamp() end,
      next_attempt=case when not accepted and attempts < 4 then clock_timestamp()+interval '1 minute' * power(3,attempts) end
      where id=lead.id;
  end loop;
end;
$$;
revoke all on function ptc_private.flush_enquiries() from public,anon,authenticated;
select cron.schedule('ptc-enquiry-mail','* * * * *','select ptc_private.flush_enquiries()');

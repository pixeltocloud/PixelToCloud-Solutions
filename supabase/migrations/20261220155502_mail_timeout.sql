create or replace function ptc_private.flush_enquiries() returns void
language plpgsql set search_path = '' as $$
declare
  lead ptc_private.enquiries%rowtype;
  response extensions.http_response;
  accepted boolean;
  subject text;
begin
  perform extensions.http_set_curlopt('CURLOPT_TIMEOUT_MS','16000');
  update ptc_private.enquiries set source_hash=null where source_hash is not null and created_at < now()-interval '15 minutes';
  for lead in select * from ptc_private.enquiries
    where state='pending' and next_attempt <= now() order by next_attempt limit 3 for update skip locked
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
create or replace function ptc_private.daily_summary() returns void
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
  perform extensions.http_set_curlopt('CURLOPT_TIMEOUT_MS','16000');
  select * into response from extensions.http(('POST','https://formsubmit.co/ajax/pixeltocloud@gmail.com',
    array[extensions.http_header('Accept','application/json'),extensions.http_header('Referer','https://pixeltocloud.com/leads/')],
    'application/json',summary::text)::extensions.http_request);
  if (response.status between 200 and 299 and response.content::jsonb->>'success'='true') is not true
    then raise exception 'Daily summary rejected'; end if;
end $$;
revoke all on function ptc_private.daily_summary from public,anon,authenticated;

-- Pin each provider and payload across retries. Keep the provider key only in Vault.
alter table ptc_private.enquiries
  add column mail_provider text check (mail_provider in ('resend','formsubmit')),
  add column mail_reference text,
  add column first_dispatch timestamptz,
  add column mail_result text;

create function ptc_private.mail_outcome(provider text, status integer, body text)
returns text language plpgsql immutable set search_path='' as $$
begin
  if status between 200 and 299 then
    if provider='resend' and nullif(body::jsonb->>'id','') is not null then return 'acknowledged'; end if;
    if provider='formsubmit' and body::jsonb->>'success'='true' then return 'acknowledged'; end if;
  end if;
  if status=429 then return 'retry'; end if;
  if provider='resend' and (status is null or status>=500 or status=408) then return 'retry'; end if;
  if status between 400 and 499 and status<>408 then return 'rejected'; end if;
  return 'uncertain';
exception when invalid_text_representation then return 'uncertain';
end $$;
revoke all on function ptc_private.mail_outcome from public,anon,authenticated;

-- Commit the dispatch marker before HTTP. A crashed or timed-out worker cannot
-- re-send an ambiguous FormSubmit delivery on the next invocation.
create function ptc_private.claim_mail() returns void
language plpgsql set search_path='' as $$
declare provider text;
begin
  update ptc_private.enquiries set source_hash=null where source_hash is not null and created_at<now()-interval '15 minutes';
  update ptc_private.enquiries set state='needs_review',mail_result='uncertain',next_attempt=null
    where state='pending' and mail_result='claimed' and next_attempt<now()-interval '3 minutes';
  if exists(select from ptc_private.enquiries where state='pending' and mail_result='claimed') then return; end if;
  if not exists(select from ptc_private.enquiries where state='pending' and next_attempt<=now()) then return; end if;
  provider:=case when exists(select from vault.decrypted_secrets where name='ptc_resend_key' and length(decrypted_secret)>10)
      then 'resend' else 'formsubmit' end;
  update ptc_private.enquiries set mail_provider=coalesce(mail_provider,provider),
    mail_result='claimed',first_dispatch=coalesce(first_dispatch,now()),next_attempt=now()
    where id in (select id from ptc_private.enquiries where state='pending' and next_attempt<=now()
      order by next_attempt,id limit 2 for update skip locked);
end $$;
revoke all on function ptc_private.claim_mail from public,anon,authenticated;

create or replace function ptc_private.flush_enquiries() returns void
language plpgsql set search_path='' as $$
declare
  lead ptc_private.enquiries%rowtype;
  response extensions.http_response;
  token text;
  outcome text;
  topic text;
  retry boolean;
begin
  perform extensions.http_set_curlopt('CURLOPT_TIMEOUT_MS','25000');
  for lead in select * from ptc_private.enquiries where state='pending' and mail_result='claimed'
    order by next_attempt,id limit 2 for update skip locked loop
    response:=null;
    outcome:=null;
    topic:='PixelToCloud | ' || case when lead.page='/start-project/' then 'Project brief'
      when lead.page='/contact/' then 'New enquiry' else 'Google check' end || ' | ' || lead.id;
    begin
      if lead.mail_provider='resend' then
        select decrypted_secret into token from vault.decrypted_secrets where name='ptc_resend_key';
        if token is null or lead.first_dispatch<now()-interval '23 hours' then
          outcome:='check_configuration';
        else
          select * into response from extensions.http((
            'POST','https://api.resend.com/emails',
            array[extensions.http_header('Authorization','Bearer '||token),
              extensions.http_header('Idempotency-Key','ptc-lead/'||lead.id)],
            'application/json', jsonb_build_object(
              'from','PixelToCloud <leads@pixeltocloud.com>','to',jsonb_build_array('pixeltocloud@gmail.com'),
              'subject',topic,'text',topic||E'\nhttps://pixeltocloud.com/leads/\nPage: '||lead.page||E'\n'||jsonb_pretty(lead.fields)
            )::text)::extensions.http_request);
        end if;
      else
        select * into response from extensions.http((
          'POST','https://formsubmit.co/ajax/pixeltocloud@gmail.com',
          array[extensions.http_header('Accept','application/json'),
            extensions.http_header('Referer','https://pixeltocloud.com'||lead.page)],
          'application/json',
          (lead.fields || jsonb_build_object('_subject',topic,'_template','table','reference',lead.id,
            'page','https://pixeltocloud.com'||lead.page))::text
        )::extensions.http_request);
      end if;
    exception when others then
      response:=null;
    end;
    outcome:=coalesce(outcome,ptc_private.mail_outcome(lead.mail_provider,response.status,response.content));
    retry:=outcome='retry' and lead.attempts<4;
    update ptc_private.enquiries set attempts=attempts+1,last_status=response.status,mail_result=outcome,
      state=case when outcome='acknowledged' then 'accepted' when retry then 'pending' else 'needs_review' end,
      mail_reference=case when lead.mail_provider='resend' and outcome='acknowledged' then response.content::jsonb->>'id' end,
      accepted_at=case when outcome='acknowledged' then clock_timestamp() end,
      next_attempt=case when retry then clock_timestamp()+interval '1 minute'*power(3,attempts) end
      where id=lead.id;
  end loop;
end $$;
revoke all on function ptc_private.flush_enquiries from public,anon,authenticated;
-- One scheduler job with an explicit transaction boundary.
create procedure ptc_private.deliver_mail()
language plpgsql as $$
begin
  perform ptc_private.claim_mail();
  commit;
  perform ptc_private.flush_enquiries();
end $$;
revoke all on procedure ptc_private.deliver_mail from public,anon,authenticated;
select cron.schedule('ptc-enquiry-mail','* * * * *','call ptc_private.deliver_mail()');

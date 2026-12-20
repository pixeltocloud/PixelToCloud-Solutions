-- Only the scheduled worker can send summaries. Keep the recipient fixed.
create function ptc_private.send_lead_summary(summary jsonb, is_test boolean default false) returns void
language plpgsql set search_path='' as $$
declare
  token text;
  response extensions.http_response;
  subject text := case when is_test then '[TEST] ' else '' end || 'PixelToCloud daily lead summary';
begin
  select decrypted_secret into token from vault.decrypted_secrets where name='ptc_resend_key';
  if coalesce(length(token),0)<=10 then raise exception 'Resend configuration missing'; end if;
  perform extensions.http_set_curlopt('CURLOPT_TIMEOUT_MS','25000');
  select * into response from extensions.http((
    'POST','https://api.resend.com/emails',
    array[extensions.http_header('Authorization','Bearer '||token),
      extensions.http_header('Idempotency-Key','ptc-summary/'||is_test::text||'/'||(now() at time zone 'Asia/Kolkata')::date)],
    'application/json',jsonb_build_object(
      'from','PixelToCloud <leads@pixeltocloud.com>','to',jsonb_build_array('pixeltocloud@gmail.com'),
      'subject',subject,'text',concat_ws(E'\n',subject,
        'New in last 24 hours: '||(summary->>'New in last 24 hours')::bigint,
        'Due today or overdue: '||(summary->>'Due today or overdue')::bigint,
        'Notification issues: '||(summary->>'Notification issues')::bigint,
        'https://pixeltocloud.com/leads/'))::text)::extensions.http_request);
  if ptc_private.mail_outcome('resend',response.status,response.content) is distinct from 'acknowledged'
    then raise exception 'Daily summary rejected'; end if;
exception when others then raise exception 'Daily summary delivery failed';
end $$;
revoke all on function ptc_private.send_lead_summary(jsonb,boolean) from public,anon,authenticated;

-- Counts only. Never include customer details in summaries.
create or replace function ptc_private.daily_summary() returns void
language plpgsql set search_path='' as $$
declare summary jsonb;
begin
  select jsonb_build_object(
    'New in last 24 hours',count(*) filter(where created_at>now()-interval '24 hours'),
    'Due today or overdue',count(*) filter(where follow_up<=(now() at time zone 'Asia/Kolkata')::date and stage not in ('Won','Lost','Archived')),
    'Notification issues',count(*) filter(where state='needs_review' or (state='pending' and created_at<now()-interval '1 hour')),
    'Review','https://pixeltocloud.com/leads/')
    into summary from ptc_private.enquiries where stage<>'Test';
  if not exists(select from auth.users where email='pixeltocloud@gmail.com' and email_confirmed_at is not null and deleted_at is null)
    or not exists(select from ptc_private.enquiries where stage<>'Test' and
      (created_at>now()-interval '24 hours' or state<>'accepted' or (follow_up<=(now() at time zone 'Asia/Kolkata')::date and stage not in ('Won','Lost','Archived')))) then return; end if;
  perform ptc_private.send_lead_summary(summary);
end $$;
revoke all on function ptc_private.daily_summary() from public,anon,authenticated;

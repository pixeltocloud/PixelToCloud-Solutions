create function public.lead_mail_healthy() returns boolean
language plpgsql security definer set search_path='' as $$
declare headers jsonb:=nullif(current_setting('request.headers',true),'')::jsonb;
begin
  if not exists(select from ptc_private.archive_config
    where token_digest=encode(extensions.digest(headers->>'x-archive-token','sha256'),'hex'))
    then raise insufficient_privilege using message='Access denied'; end if;
  return not exists(select from ptc_private.enquiries where stage<>'Test' and
    (state='needs_review' or (state='pending' and created_at<now()-interval '15 minutes')))
    and exists(select from cron.job j join cron.job_run_details r using(jobid)
      where j.jobname='ptc-enquiry-mail' and j.active and r.status='succeeded' and r.end_time>now()-interval '15 minutes');
end $$;
revoke all on function public.lead_mail_healthy from public,anon,authenticated;
grant execute on function public.lead_mail_healthy to anon;

-- Reconcile confirmed deliveries from Gmail without granting arbitrary
-- outbox edits or pretending that the provider acknowledged the message.
create function public.owner_confirm_mail(p_id uuid) returns boolean
language plpgsql security definer set search_path='' as $$
begin
  perform ptc_private.require_owner();
  update ptc_private.enquiries set state='accepted', accepted_at=now(), mail_result='owner_confirmed',next_attempt=null
    where id=p_id and state='needs_review';
  return found;
end $$;
revoke all on function public.owner_confirm_mail from public,anon,authenticated;
grant execute on function public.owner_confirm_mail to authenticated;

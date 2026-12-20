create or replace function ptc_private.claim_mail() returns void
language plpgsql set search_path='' as $$
declare provider text;
begin
  update ptc_private.enquiries set source_hash=null where source_hash is not null and created_at<now()-interval '15 minutes';
  update ptc_private.enquiries set state='needs_review',mail_result='uncertain',next_attempt=null
    where state='pending' and mail_result='claimed' ;
  if not exists(select from ptc_private.enquiries where state='pending' and next_attempt<=now()) then return; end if;
  provider:=case when exists(select from vault.decrypted_secrets where name='ptc_resend_key' and length(decrypted_secret)>10)
      then 'resend' else 'formsubmit' end;
  update ptc_private.enquiries set mail_provider=coalesce(mail_provider,provider),
    mail_result='claimed',first_dispatch=coalesce(first_dispatch,now()),next_attempt=now()
    where id in (select id from ptc_private.enquiries where state='pending' and next_attempt<=now()
      order by next_attempt,id limit 2 for update skip locked);
end $$;
revoke all on function ptc_private.claim_mail from public,anon,authenticated;

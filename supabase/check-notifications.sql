begin;
do $$ declare lead uuid:=gen_random_uuid();begin
  if ptc_private.mail_outcome('formsubmit',null,null)<>'uncertain'
    or ptc_private.mail_outcome('formsubmit',200,'not-json')<>'uncertain'
    or ptc_private.mail_outcome('resend',null,null)<>'retry'
    or ptc_private.mail_outcome('resend',200,'{"id":"ok"}')<>'acknowledged'
    or ptc_private.mail_outcome('resend',401,'{}')<>'rejected'
    or ptc_private.mail_outcome('formsubmit',429,'{}')<>'retry'
    or ptc_private.mail_outcome('formsubmit',200,'{"success":"true"}')<>'acknowledged'
    then raise exception 'incorrect provider classification'; end if;
  insert into ptc_private.enquiries(id,page,fields,stage,next_attempt) values(lead,'/contact/','{}','Test','-infinity');
  perform ptc_private.claim_mail();
  if not exists(select from ptc_private.enquiries where id=lead and mail_result='claimed') then raise exception 'claim failed'; end if;
  perform ptc_private.claim_mail();
  if not exists(select from ptc_private.enquiries where id=lead and state='needs_review' and next_attempt is null)
    then raise exception 'crash recovery failed'; end if;
end $$;
select 'passed' as delivery_tests;
rollback;

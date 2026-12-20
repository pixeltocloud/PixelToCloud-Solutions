-- Run only in a test environment without an owner account. This transaction rolls back.
begin;
insert into auth.users(id,email,email_confirmed_at) values ('00000000-0000-4000-8000-000000000001','pixeltocloud@gmail.com',now());
insert into auth.sessions(id,user_id) values ('00000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000001');
set local role authenticated;
do $$ declare lead uuid:=gen_random_uuid(); begin
begin perform public.owner_leads(); raise exception 'unauthorized read'; exception when insufficient_privilege then null; end;
begin perform public.owner_add_lead(lead,'QA','a@example.com','','Test'); raise exception 'unauthorized write'; exception when insufficient_privilege then null; end;
perform set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","session_id":"00000000-0000-4000-8000-000000000002"}',true);
perform public.owner_add_lead(lead,'QA','a@example.com','','Test');
perform public.owner_update_lead(lead,0,'Won','rollback',current_date,1250);
if not exists(select from public.owner_leads() where id=lead and amount=1250 and history->0->>'notes'='rollback' and follow_up=current_date) then raise exception 'save failed'; end if;
begin perform public.owner_update_lead(lead,0,'Lost','',null); raise exception 'stale overwrite'; exception when serialization_failure then null; end;
end $$;
reset role;
insert into auth.mfa_factors(id,user_id,factor_type,status,created_at,updated_at,secret)
values(gen_random_uuid(),'00000000-0000-4000-8000-000000000001','totp','verified',now(),now(),'synthetic');
set local role authenticated;
do $$ begin
begin perform public.owner_leads(); raise exception 'MFA bypass'; exception when insufficient_privilege then null; end;
end $$;
reset role;
update auth.sessions set aal='aal2' where id='00000000-0000-4000-8000-000000000002';
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","session_id":"00000000-0000-4000-8000-000000000002","aal":"aal2"}',true);
select count(*) from public.owner_leads();
reset role;
do $$ declare lead uuid:=gen_random_uuid(); t timestamptz; begin
perform public.submit_enquiry(lead,'/contact/','{"name":"Example","message":"This is a synthetic test","email":"a@example.com","source":"google"}');
insert into ptc_private.lead_snapshots(captured_at,records) select clock_timestamp(),jsonb_build_array(to_jsonb(e)-'source_hash') from ptc_private.enquiries e where id=lead returning captured_at into t;
delete from ptc_private.enquiries where id=lead;
if not ptc_private.restore_missing(t,lead) then raise exception 'not restored'; end if;
if ptc_private.restore_missing(t,lead) or not exists(select from ptc_private.enquiries where id=lead and state='needs_review' and fields->>'source'='google') then raise exception 'restore failed'; end if;
end $$;
select 'passed' result,has_function_privilege('anon','public.owner_leads(timestamptz,uuid)','execute') anon_read;
rollback;

-- Provision a public encryption key and SHA-256 digest separately in SQL Editor.
create table ptc_private.archive_config (
  singleton boolean primary key default true check(singleton),
  recipient text not null,
  token_digest text not null check(length(token_digest)=64)
);
alter table ptc_private.archive_config enable row level security;
revoke all on ptc_private.archive_config from public, anon, authenticated;
create function public.encrypted_lead_archive() returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  headers jsonb:=nullif(current_setting('request.headers',true),'')::jsonb;
  recipient_key text;
  payload jsonb;
  ciphertext bytea;
begin
  select recipient into recipient_key from ptc_private.archive_config
    where token_digest=encode(extensions.digest(headers->>'x-archive-token','sha256'),'hex');
  if recipient_key is null then raise insufficient_privilege using message='Archive access denied'; end if;
  select jsonb_build_object('version',1,'created',now(),'records',
    coalesce(jsonb_agg(to_jsonb(e)-'source_hash' order by id),'[]'::jsonb))
    into payload from ptc_private.enquiries e;
  ciphertext:=extensions.pgp_pub_encrypt(payload::text,extensions.dearmor(recipient_key),'cipher-algo=aes256,compress-algo=1');
  return jsonb_build_object('archive',encode(ciphertext,'base64'),'sha256',encode(extensions.digest(ciphertext,'sha256'),'hex'));
end $$;
revoke all on function public.encrypted_lead_archive from public,anon,authenticated;
grant execute on function public.encrypted_lead_archive to anon;

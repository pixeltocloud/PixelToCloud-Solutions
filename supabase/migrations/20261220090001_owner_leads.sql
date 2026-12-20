alter table ptc_private.enquiries
  add column stage text not null default 'New' check (stage in ('New','Contacted','Qualified','Proposal','Won','Lost','Test')),
  add column notes text not null default '' check (length(notes)<=4000),
  add column follow_up date,
  add column revision integer not null default 0;

create function ptc_private.require_owner() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (
    select 1 from auth.users u join auth.sessions s on u.id=s.user_id
    where u.id=auth.uid() and s.id::text=auth.jwt()->>'session_id'
      and u.email='pixeltocloud@gmail.com' and u.email_confirmed_at is not null
      and u.deleted_at is null and not u.is_anonymous
      and (u.banned_until is null or u.banned_until<=now())
      and (s.not_after is null or s.not_after>now())
  ) then raise insufficient_privilege using message='Owner access required';
  end if;
end $$;
revoke all on function ptc_private.require_owner() from public, anon, authenticated;

create function public.owner_leads(p_before timestamptz default null, p_cursor uuid default null)
returns table(id uuid,created_at timestamptz,page text,fields jsonb,state text,attempts integer,
  stage text, notes text, follow_up date, revision integer)
language plpgsql security definer set search_path = '' as $$
begin
  perform ptc_private.require_owner();
  return query select e.id,e.created_at,e.page,e.fields,e.state::text,e.attempts::integer,
    e.stage,e.notes,e.follow_up,e.revision
    from ptc_private.enquiries e
    where p_before is null or (e.created_at,e.id)<(p_before,p_cursor)
    order by e.created_at desc,e.id desc limit 100;
end $$;
revoke all on function public.owner_leads from public,anon,authenticated;
grant execute on function public.owner_leads to authenticated;

create function public.owner_update_lead(p_id uuid,p_revision integer,p_stage text,p_notes text,p_follow_up date)
returns integer language plpgsql security definer set search_path = '' as $$
declare updated integer;
begin
  perform ptc_private.require_owner();
  update ptc_private.enquiries set stage=p_stage,notes=p_notes,follow_up=p_follow_up,revision=revision+1
    where id=p_id and revision=p_revision returning revision into updated;
  if updated is null then raise exception 'Refresh before editing' using errcode='40001'; end if;
  return updated;
end $$;
revoke all on function public.owner_update_lead from public,anon,authenticated;
grant execute on function public.owner_update_lead to authenticated;

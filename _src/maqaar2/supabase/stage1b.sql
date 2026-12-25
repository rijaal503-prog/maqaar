-- Stage 1b: colleagues in the same workspace can see each other's names (for calendars, staff lists).
create or replace function public.shares_org(p_user uuid) returns boolean language sql stable security definer set search_path = public as
$$ select exists(select 1 from public.org_members a join public.org_members b on a.org_id = b.org_id
                 where a.user_id = auth.uid() and a.active and b.user_id = p_user and b.active) $$;
drop policy if exists colleague_read on public.profiles;
create policy colleague_read on public.profiles for select using (public.shares_org(id));
grant execute on function public.shares_org(uuid) to authenticated;
-- staff email (for the staff list) without exposing auth.users
create or replace function public.org_staff(p_org uuid) returns table (member_id uuid, user_id uuid, full_name text, email text, role text, title text, active boolean, doctor_share_percent numeric, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select m.id, m.user_id, p.full_name, u.email::text, m.role, m.title, m.active, m.doctor_share_percent, m.created_at
  from org_members m join profiles p on p.id = m.user_id join auth.users u on u.id = m.user_id
  where m.org_id = p_org and public.in_org(p_org) order by m.created_at $$;
revoke execute on function public.org_staff(uuid) from anon, public;
grant execute on function public.org_staff(uuid) to authenticated;

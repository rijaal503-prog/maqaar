-- Maqaar.com – Stage 8: move "African beuty" out of the doctors list into a beauty business (Qurxin & Daryeel).
-- Reversible: the doctor row is only set to draft (not deleted).
do $$
declare d record; o uuid;
begin
  select * into d from public.doctors where id = '5878ba3c-fab7-4a64-b9d3-c44a9011b3af';
  if not found then return; end if;
  if d.user_id is not null and not exists (select 1 from public.organizations where owner_id = d.user_id and kind = 'beauty_center') then
    insert into public.organizations (name, kind, country_id, owner_id)
      values ('African Beauty', 'beauty_center', d.country_id, d.user_id) returning id into o;
    insert into public.org_members (org_id, user_id, role) values (o, d.user_id, 'owner') on conflict do nothing;
  end if;
  update public.doctors set status = 'draft' where id = d.id;
  raise notice 'user_id=%, org=%', d.user_id, o;
end $$;
select d.status, d.user_id is not null as has_owner,
  (select count(*) from public.organizations o where o.owner_id = d.user_id and o.kind = 'beauty_center') as beauty_orgs
from public.doctors d where d.id = '5878ba3c-fab7-4a64-b9d3-c44a9011b3af';

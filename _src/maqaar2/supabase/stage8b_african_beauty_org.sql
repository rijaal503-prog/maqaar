-- Maqaar.com – Stage 8b: African Beauty as a beauty business (Qurxin & Daryeel), held by the Maqaar admin until the real owner joins.
do $$
declare a uuid; d record; o uuid;
begin
  select id into a from public.profiles where role = 'admin' order by created_at limit 1;
  select * into d from public.doctors where id = '5878ba3c-fab7-4a64-b9d3-c44a9011b3af';
  if a is null or not found then raise exception 'admin or row missing'; end if;
  select id into o from public.organizations where name = 'African Beauty' and kind = 'beauty_center';
  if o is null then
    insert into public.organizations (name, kind, country_id, owner_id) values ('African Beauty', 'beauty_center', d.country_id, a) returning id into o;
  end if;
  insert into public.org_members (org_id, user_id, role) values (o, a, 'owner') on conflict do nothing;
end $$;
select o.id, o.name, o.kind, o.status, d.photo_url, d.city_id from public.organizations o, public.doctors d
where o.name = 'African Beauty' and d.id = '5878ba3c-fab7-4a64-b9d3-c44a9011b3af';

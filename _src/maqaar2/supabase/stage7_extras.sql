-- Maqaar.com · Stage 7: before/after results gallery (consent + admin approval), callback requests, newsletter, public stats.

-- ───────── before / after results ─────────
create table if not exists public.results_gallery (
  id uuid primary key default gen_random_uuid(),
  doctor_id uuid references public.doctors(id) on delete cascade,
  clinic_id uuid references public.clinics(id) on delete cascade,
  uploaded_by uuid not null default auth.uid() references public.profiles(id),
  specialty_id text not null references public.specialties(id),
  before_url text not null check (before_url ~ '^https://'), after_url text not null check (after_url ~ '^https://'),
  caption text check (length(caption) <= 300), weeks int check (weeks between 0 and 520),
  consent_confirmed boolean not null check (consent_confirmed),          -- the doctor confirms written patient consent
  identifiable boolean not null default false check (not identifiable),  -- faces / names / tattoos must be cropped out
  status text not null default 'pending' check (status in ('pending','published','hidden')), admin_note text,
  created_at timestamptz default now(),
  check ((doctor_id is null) <> (clinic_id is null))
);
alter table public.results_gallery enable row level security;
drop policy if exists pub_read on public.results_gallery;
create policy pub_read on public.results_gallery for select using (status = 'published' or uploaded_by = auth.uid() or public.is_admin());
drop policy if exists owner_insert on public.results_gallery;
create policy owner_insert on public.results_gallery for insert with check (uploaded_by = auth.uid() and status = 'pending' and (
  (doctor_id is not null and exists (select 1 from public.doctors d where d.id = doctor_id and d.user_id = auth.uid() and not d.is_sample))
  or (clinic_id is not null and exists (select 1 from public.clinics c where c.id = clinic_id and (c.owner_id = auth.uid() or (c.org_id is not null and public.is_mgmt(c.org_id))) and not c.is_sample))));
drop policy if exists owner_delete on public.results_gallery;
create policy owner_delete on public.results_gallery for delete using (uploaded_by = auth.uid() or public.is_admin());
drop policy if exists admin_update on public.results_gallery;
create policy admin_update on public.results_gallery for update using (public.is_admin()) with check (public.is_admin());
grant select on public.results_gallery to anon, authenticated;
grant insert, update, delete on public.results_gallery to authenticated;

create or replace function public.trg_results_notify() returns trigger language plpgsql security definer set search_path = public as $$
declare a uuid;
begin
  if tg_op = 'INSERT' then
    for a in select id from profiles where role = 'admin' loop perform notify(a, 'result_pending', jsonb_build_object('id', new.id)); end loop;
  elsif new.status is distinct from old.status and new.status in ('published','hidden') then
    perform notify(new.uploaded_by, 'result_' || new.status, jsonb_build_object('id', new.id, 'note', new.admin_note));
  end if;
  return new;
end $$;
drop trigger if exists results_notify on public.results_gallery;
create trigger results_notify after insert or update on public.results_gallery for each row execute function public.trg_results_notify();

-- ───────── "call me back" requests (Maqaar helps the patient find a doctor) ─────────
create table if not exists public.callback_requests (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 2 and 120), phone text not null check (length(phone) between 6 and 30),
  concern text check (length(concern) <= 120), city_id text references public.cities(id), note text check (length(note) <= 500),
  lang text, page text check (length(page) <= 200),
  status text not null default 'new' check (status in ('new','called','matched','closed')), handled_by uuid, admin_note text,
  created_at timestamptz default now()
);
alter table public.callback_requests enable row level security;
drop policy if exists anyone_insert on public.callback_requests;
create policy anyone_insert on public.callback_requests for insert with check (status = 'new' and handled_by is null and admin_note is null);
drop policy if exists admin_all on public.callback_requests;
create policy admin_all on public.callback_requests for all using (public.is_admin()) with check (public.is_admin());
grant insert on public.callback_requests to anon, authenticated;
grant select, update, delete on public.callback_requests to authenticated;
-- simple flood guard: at most 3 requests per phone number per day
create or replace function public.trg_callback_guard() returns trigger language plpgsql security definer set search_path = public as $$
declare a uuid;
begin
  if (select count(*) from callback_requests where phone = new.phone and created_at > now() - interval '1 day') >= 3 then raise exception 'We already have your request. We will call you soon.'; end if;
  for a in select id from profiles where role = 'admin' loop perform notify(a, 'callback_request', jsonb_build_object('name', new.name)); end loop;
  return new;
end $$;
drop trigger if exists callback_guard on public.callback_requests;
create trigger callback_guard before insert on public.callback_requests for each row execute function public.trg_callback_guard();

-- ───────── newsletter ─────────
create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(), email text not null unique check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  lang text, created_at timestamptz default now(), unsubscribed_at timestamptz
);
alter table public.newsletter_subscribers enable row level security;
drop policy if exists admin_all on public.newsletter_subscribers;
create policy admin_all on public.newsletter_subscribers for all using (public.is_admin()) with check (public.is_admin());
grant select, update, delete on public.newsletter_subscribers to authenticated;
create or replace function public.subscribe_newsletter(p_email text, p_lang text default null) returns void language plpgsql security definer set search_path = public as $$
begin
  insert into newsletter_subscribers (email, lang) values (lower(trim(p_email)), left(p_lang, 5))
  on conflict (email) do update set unsubscribed_at = null;
end $$;
revoke execute on function public.subscribe_newsletter(text, text) from public;
grant execute on function public.subscribe_newsletter(text, text) to anon, authenticated;

-- ───────── public stats (real counts only; samples excluded) ─────────
create or replace function public.public_stats() returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'doctors', (select count(*) from doctors where status = 'published' and not is_sample),
    'verified', (select count(*) from doctors where status = 'published' and not is_sample and verification = 'verified'),
    'clinics', (select count(*) from clinics where status = 'published' and not is_sample),
    'cities', (select count(distinct city_id) from (select city_id from doctors where status = 'published' and not is_sample union all select city_id from clinics where status = 'published' and not is_sample) x),
    'bookings', (select count(*) from appointments where status in ('confirmed','checked_in','in_consultation','completed')) + (select count(*) from package_bookings where status in ('confirmed','completed')),
    'reviews', (select count(*) from reviews where status = 'published')
  )
$$;
grant execute on function public.public_stats() to anon, authenticated;

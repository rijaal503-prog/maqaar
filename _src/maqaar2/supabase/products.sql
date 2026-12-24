-- Maqaar.com · skin-care companies, products and the skin-conditions library
-- Safe to re-run.

-- 1) A fourth account type: company (brand, distributor, pharmacy …)
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check check (role in ('patient','doctor','clinic','company','admin'));
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, role, preferred_lang)
  values (new.id, new.raw_user_meta_data->>'full_name',
          case when new.raw_user_meta_data->>'role' in ('doctor','clinic','company') then new.raw_user_meta_data->>'role' else 'patient' end,
          coalesce(new.raw_user_meta_data->>'lang','en'));
  return new;
end $$;

-- 2) Companies
create table if not exists public.companies (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null, owner_id uuid references public.profiles(id),
  name text not null,
  kind text not null default 'brand' check (kind in ('brand','manufacturer','distributor','pharmacy','retailer')),
  about jsonb, logo_url text,
  country_id text not null references public.countries(id), city_id text references public.cities(id),
  address text, phone text, email text, website text,
  countries_served text[] default '{}',
  verification text not null default 'unverified' check (verification in ('unverified','pending','verified','rejected')),
  verified_at timestamptz,
  premium boolean not null default false,
  status text not null default 'draft' check (status in ('draft','published','suspended')),
  created_at timestamptz default now()
);
alter table public.companies enable row level security;
create or replace function public.owns_company(c uuid) returns boolean language sql stable security definer set search_path = public as
$$ select exists(select 1 from public.companies where id = c and owner_id = auth.uid()) $$;
create or replace function public.company_live(c uuid) returns boolean language sql stable security definer set search_path = public as
$$ select exists(select 1 from public.companies where id = c and status = 'published') $$;

drop policy if exists admin_all on public.companies;
create policy admin_all on public.companies for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists pub_read on public.companies;
create policy pub_read on public.companies for select using (status = 'published' or owner_id = auth.uid());
drop policy if exists own_insert on public.companies;
create policy own_insert on public.companies for insert with check (owner_id = auth.uid() and verification = 'unverified' and premium = false and status = 'draft');
drop policy if exists own_update on public.companies;
create policy own_update on public.companies for update using (owner_id = auth.uid())
  with check (owner_id = auth.uid()
    and verification = (select c.verification from public.companies c where c.id = companies.id)
    and premium = (select c.premium from public.companies c where c.id = companies.id)
    and status = (select c.status from public.companies c where c.id = companies.id));

-- 3) Products (visible only while the company is published; admins can hide any product)
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  slug text unique not null,
  name text not null, brand text,
  category text not null,
  skin_types text[] default '{}',          -- dry, oily, combination, normal, sensitive, all
  concerns text[] default '{}',            -- specialty ids: acne, eczema, pigmentation …
  description jsonb, ingredients text, size text,
  price numeric, currency text default 'USD',
  price_status text not null default 'estimated' check (price_status in ('estimated','confirmed')),
  where_to_buy text, image_url text,
  prescription_only boolean not null default false,
  no_mercury_confirmed boolean not null default false,   -- seller confirms no mercury / no undeclared steroids
  status text not null default 'draft' check (status in ('draft','published','hidden')),
  created_at timestamptz default now(),
  check (status <> 'published' or no_mercury_confirmed)
);
alter table public.products enable row level security;
drop policy if exists admin_all on public.products;
create policy admin_all on public.products for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists pub_read on public.products;
create policy pub_read on public.products for select using ((status = 'published' and public.company_live(company_id)) or public.owns_company(company_id));
drop policy if exists own_insert on public.products;
create policy own_insert on public.products for insert with check (public.owns_company(company_id) and status in ('draft','published'));
drop policy if exists own_update on public.products;
create policy own_update on public.products for update using (public.owns_company(company_id) and status <> 'hidden')
  with check (public.owns_company(company_id) and status in ('draft','published'));
drop policy if exists own_delete on public.products;
create policy own_delete on public.products for delete using (public.owns_company(company_id));
create index if not exists products_company on public.products (company_id);
create index if not exists products_cat on public.products (category) where status = 'published';

-- 4) Skin-conditions library: nothing is public until a named doctor has reviewed it
create table if not exists public.conditions (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name jsonb not null, summary jsonb, body jsonb,         -- per language: {"en": "...", "so": "..."}
  specialty_id text references public.specialties(id),
  reviewed_by text, reviewed_at date,
  status text not null default 'draft' check (status in ('draft','published')),
  updated_at timestamptz default now(),
  check (status = 'draft' or (reviewed_by is not null and reviewed_at is not null))
);
alter table public.conditions enable row level security;
drop policy if exists admin_all on public.conditions;
create policy admin_all on public.conditions for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists pub_read on public.conditions;
create policy pub_read on public.conditions for select using (status = 'published');

-- 5) Company verification goes through the same queue
alter table public.verification_requests add column if not exists company_id uuid references public.companies(id) on delete cascade;
drop function if exists public.submit_verification(uuid, uuid, jsonb);
create or replace function public.submit_verification(p_doctor uuid, p_clinic uuid, p_docs jsonb, p_company uuid default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare rid uuid; d jsonb;
begin
  if p_doctor is not null and not public.owns_doctor(p_doctor) then raise exception 'not owner'; end if;
  if p_clinic is not null and not public.owns_clinic(p_clinic) then raise exception 'not owner'; end if;
  if p_company is not null and not public.owns_company(p_company) then raise exception 'not owner'; end if;
  if p_doctor is null and p_clinic is null and p_company is null then raise exception 'nothing to verify'; end if;
  insert into verification_requests (doctor_id, clinic_id, company_id, submitted_by) values (p_doctor, p_clinic, p_company, auth.uid()) returning id into rid;
  for d in select * from jsonb_array_elements(coalesce(p_docs,'[]'::jsonb)) loop
    if split_part(d->>'path','/',1) <> auth.uid()::text then raise exception 'bad path'; end if;
    insert into verification_documents (request_id, kind, storage_path) values (rid, d->>'kind', d->>'path');
  end loop;
  update doctors set verification = 'pending' where id = p_doctor and verification in ('unverified','rejected');
  update clinics set verification = 'pending' where id = p_clinic and verification in ('unverified','rejected');
  update companies set verification = 'pending' where id = p_company and verification in ('unverified','rejected');
  return rid;
end $$;
create or replace function public.decide_verification(p_request uuid, p_approve boolean, p_note text default null) returns void
language plpgsql security definer set search_path = public as $$
declare r verification_requests;
begin
  if not public.is_admin() then raise exception 'admin only'; end if;
  update verification_requests set status = case when p_approve then 'approved' else 'rejected' end, admin_note = p_note, decided_by = auth.uid(), decided_at = now()
    where id = p_request and status = 'pending' returning * into r;
  if r.id is null then raise exception 'not pending'; end if;
  if p_approve then
    update doctors set verification = 'verified', verified_at = now(), status = 'published' where id = r.doctor_id;
    update clinics set verification = 'verified', verified_at = now(), status = 'published' where id = r.clinic_id;
    update companies set verification = 'verified', verified_at = now(), status = 'published' where id = r.company_id;
  else
    update doctors set verification = 'rejected' where id = r.doctor_id;
    update clinics set verification = 'rejected' where id = r.clinic_id;
    update companies set verification = 'rejected' where id = r.company_id;
  end if;
  insert into audit_log (actor, action, entity, entity_id, data) values (auth.uid(), case when p_approve then 'verify' else 'reject' end, 'verification_request', p_request::text, jsonb_build_object('note', p_note));
end $$;
revoke execute on function public.submit_verification(uuid, uuid, jsonb, uuid), public.decide_verification(uuid, boolean, text) from anon, public;
grant execute on function public.submit_verification(uuid, uuid, jsonb, uuid), public.decide_verification(uuid, boolean, text) to authenticated;

-- 6) Privileges
grant select on public.companies, public.products, public.conditions to anon, authenticated;
grant insert, update, delete on public.companies, public.products, public.conditions to authenticated;
grant execute on function public.owns_company(uuid), public.company_live(uuid) to anon, authenticated;

-- 7) Public images (logos, product photos): anyone can view, owners upload into their own folder
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
drop policy if exists "media own upload" on storage.objects;
create policy "media own upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "media own delete" on storage.objects;
create policy "media own delete" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);

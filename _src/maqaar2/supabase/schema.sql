-- Maqaar.com · Supabase / PostgreSQL schema with Row Level Security
-- Run once in Supabase → SQL Editor. Safe defaults: everything locked, then opened per role.
-- Roles live in public.profiles.role: 'patient' | 'doctor' | 'clinic' | 'admin'.

create extension if not exists "pgcrypto";

-- ───────────── Reference data (admin-managed) ─────────────
create table public.countries (
  id text primary key,                       -- 'so', 'ke' …
  name jsonb not null,                       -- {"en":"Somalia","so":"Soomaaliya",…}
  currency text not null,
  active boolean not null default true,
  sort int default 0
);
create table public.cities (
  id text primary key,                       -- 'mogadishu'
  country_id text not null references public.countries(id),
  name jsonb not null,
  lat double precision, lng double precision,
  seo_page boolean not null default false,
  active boolean not null default true
);
create table public.specialties (
  id text primary key,                       -- 'acne'
  name jsonb not null, description jsonb, keywords text[] default '{}',
  icon text, sort int default 0
);
create table public.languages (
  code text primary key, name text not null, dir text not null default 'ltr', active boolean default true
);
create table public.exchange_rates (
  currency text primary key, per_usd numeric not null, updated_at timestamptz default now()
);
-- Reviewed long-form content per language (no machine translation of medical text without review)
create table public.content_pages (
  id uuid primary key default gen_random_uuid(),
  slug text not null, lang text not null references public.languages(code),
  title text not null, body text not null,
  reviewed_by uuid, reviewed_at timestamptz, published boolean default false,
  unique (slug, lang)
);

-- ───────────── Accounts ─────────────
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'patient' check (role in ('patient','doctor','clinic','admin')),
  full_name text, phone text, preferred_lang text default 'en', country_id text references public.countries(id),
  created_at timestamptz default now()
);
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin') $$;

-- New sign-ups always start as patient; role upgrades are done by admins only.
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin insert into public.profiles (id, full_name) values (new.id, new.raw_user_meta_data->>'full_name'); return new; end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- ───────────── Providers ─────────────
create table public.clinics (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null, owner_id uuid references public.profiles(id),
  name text not null, about jsonb, logo_url text, photos text[] default '{}',
  country_id text not null references public.countries(id), city_id text not null references public.cities(id),
  address text, lat double precision, lng double precision, phone text, email text, website text,
  hours jsonb,                                         -- {"mon":["08:00","18:00"],…}
  hair_transplant boolean default false,
  verification text not null default 'unverified' check (verification in ('unverified','pending','verified','rejected')),
  verified_at timestamptz,
  premium boolean not null default false,              -- paid; NEVER implies verification
  status text not null default 'draft' check (status in ('draft','published','suspended')),
  created_at timestamptz default now()
);
create table public.doctors (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null, user_id uuid references public.profiles(id),
  full_name text not null, title text, gender text, photo_url text, about jsonb,
  country_id text not null references public.countries(id), city_id text not null references public.cities(id),
  years_experience int, qualifications jsonb default '[]', experience jsonb default '[]',
  license_number text,                                 -- visible to admins only (see view below)
  online boolean default false, in_clinic boolean default true, sees_children boolean default false,
  verification text not null default 'unverified' check (verification in ('unverified','pending','verified','rejected')),
  verified_at timestamptz,
  premium boolean not null default false,
  status text not null default 'draft' check (status in ('draft','published','suspended')),
  created_at timestamptz default now()
);
create table public.clinic_doctors (clinic_id uuid references public.clinics(id) on delete cascade, doctor_id uuid references public.doctors(id) on delete cascade, primary key (clinic_id, doctor_id));
create table public.doctor_specialties (doctor_id uuid references public.doctors(id) on delete cascade, specialty_id text references public.specialties(id), primary key (doctor_id, specialty_id));
create table public.clinic_specialties (clinic_id uuid references public.clinics(id) on delete cascade, specialty_id text references public.specialties(id), primary key (clinic_id, specialty_id));
create table public.doctor_languages (doctor_id uuid references public.doctors(id) on delete cascade, lang text, primary key (doctor_id, lang));

create table public.services (
  id uuid primary key default gen_random_uuid(),
  doctor_id uuid references public.doctors(id) on delete cascade,
  clinic_id uuid references public.clinics(id) on delete cascade,
  kind text not null check (kind in ('initial','followup','online','procedure')),
  name text not null, price numeric not null, currency text not null default 'USD',
  price_status text not null default 'estimated' check (price_status in ('estimated','confirmed')),
  check (doctor_id is not null or clinic_id is not null)
);
create table public.availability (
  id uuid primary key default gen_random_uuid(),
  doctor_id uuid not null references public.doctors(id) on delete cascade,
  clinic_id uuid references public.clinics(id),
  weekday int not null check (weekday between 0 and 6), start_time time not null, end_time time not null,
  slot_minutes int not null default 30, mode text not null default 'clinic' check (mode in ('clinic','online'))
);
create table public.time_off (id uuid primary key default gen_random_uuid(), doctor_id uuid references public.doctors(id) on delete cascade, starts timestamptz, ends timestamptz);

-- Before/after photos: only with documented patient consent; never shown with guarantees.
create table public.media_before_after (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid references public.clinics(id) on delete cascade, doctor_id uuid references public.doctors(id),
  before_url text not null, after_url text not null, caption jsonb,
  consent_document_url text not null, consent_confirmed_by uuid, approved boolean default false
);

-- ───────────── Verification ─────────────
create table public.verification_requests (
  id uuid primary key default gen_random_uuid(),
  doctor_id uuid references public.doctors(id) on delete cascade, clinic_id uuid references public.clinics(id) on delete cascade,
  submitted_by uuid not null references public.profiles(id),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  admin_note text, decided_by uuid references public.profiles(id), decided_at timestamptz, created_at timestamptz default now()
);
create table public.verification_documents (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.verification_requests(id) on delete cascade,
  kind text not null, storage_path text not null, uploaded_at timestamptz default now()
);

-- ───────────── Bookings, payments, reviews (Phase 2–3) ─────────────
create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.profiles(id), doctor_id uuid not null references public.doctors(id),
  clinic_id uuid references public.clinics(id), service_id uuid references public.services(id),
  starts_at timestamptz not null, mode text not null check (mode in ('clinic','online')),
  status text not null default 'requested' check (status in ('requested','confirmed','completed','cancelled','no_show')),
  patient_note text, video_url text, created_at timestamptz default now(),
  unique (doctor_id, starts_at)
);
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid references public.appointments(id), payer_id uuid references public.profiles(id),
  amount numeric not null, currency text not null, provider text, provider_ref text,
  status text not null default 'pending' check (status in ('pending','paid','failed','refunded')),
  commission numeric default 0, created_at timestamptz default now()
);
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid unique not null references public.appointments(id),
  patient_id uuid not null references public.profiles(id), doctor_id uuid references public.doctors(id), clinic_id uuid references public.clinics(id),
  rating int not null check (rating between 1 and 5), body text,
  status text not null default 'pending' check (status in ('pending','published','hidden')), created_at timestamptz default now()
);
-- Only a patient whose own appointment is COMPLETED may review it.
create or replace function public.can_review(appt uuid) returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.appointments a where a.id = appt and a.patient_id = auth.uid() and a.status = 'completed') $$;

-- ───────────── Monetization ─────────────
create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  doctor_id uuid references public.doctors(id), clinic_id uuid references public.clinics(id),
  plan text not null, starts_at date not null, ends_at date, status text default 'active'
);
create table public.sponsored_listings (   -- always rendered with a visible "Sponsored" label
  id uuid primary key default gen_random_uuid(),
  doctor_id uuid references public.doctors(id), clinic_id uuid references public.clinics(id),
  placement text not null, city_id text references public.cities(id), specialty_id text references public.specialties(id),
  starts_at date, ends_at date, active boolean default true
);
create table public.saved_providers (patient_id uuid references public.profiles(id) on delete cascade, doctor_id uuid references public.doctors(id), clinic_id uuid references public.clinics(id), created_at timestamptz default now());
create table public.notifications (id uuid primary key default gen_random_uuid(), user_id uuid references public.profiles(id) on delete cascade, kind text, payload jsonb, read boolean default false, created_at timestamptz default now());
create table public.audit_log (id bigserial primary key, actor uuid, action text, entity text, entity_id text, data jsonb, at timestamptz default now());

-- ───────────── Row Level Security ─────────────
do $$ declare t text; begin
  foreach t in array array['countries','cities','specialties','languages','exchange_rates','content_pages','profiles','clinics','doctors','clinic_doctors','doctor_specialties','clinic_specialties','doctor_languages','services','availability','time_off','media_before_after','verification_requests','verification_documents','appointments','payments','reviews','subscriptions','sponsored_listings','saved_providers','notifications','audit_log']
  loop execute format('alter table public.%I enable row level security', t);
       execute format('create policy admin_all on public.%I for all using (public.is_admin()) with check (public.is_admin())', t);
  end loop; end $$;

-- Public read of reference data
create policy read_all on public.countries for select using (active);
create policy read_all on public.cities for select using (active);
create policy read_all on public.specialties for select using (true);
create policy read_all on public.languages for select using (active);
create policy read_all on public.exchange_rates for select using (true);
create policy read_pub on public.content_pages for select using (published);

-- Profiles: own row only (role cannot be self-changed)
create policy own_read on public.profiles for select using (id = auth.uid());
create policy own_update on public.profiles for update using (id = auth.uid()) with check (id = auth.uid() and role = (select role from public.profiles where id = auth.uid()));

-- Providers: public sees published; owners manage their own, but cannot set verification/premium themselves
create policy pub_read on public.doctors for select using (status = 'published' or user_id = auth.uid());
create policy own_insert on public.doctors for insert with check (user_id = auth.uid() and verification = 'unverified' and premium = false);
create policy own_update on public.doctors for update using (user_id = auth.uid())
  with check (user_id = auth.uid() and verification = (select d.verification from public.doctors d where d.id = doctors.id) and premium = (select d.premium from public.doctors d where d.id = doctors.id));
create policy pub_read on public.clinics for select using (status = 'published' or owner_id = auth.uid());
create policy own_insert on public.clinics for insert with check (owner_id = auth.uid() and verification = 'unverified' and premium = false);
create policy own_update on public.clinics for update using (owner_id = auth.uid())
  with check (owner_id = auth.uid() and verification = (select c.verification from public.clinics c where c.id = clinics.id) and premium = (select c.premium from public.clinics c where c.id = clinics.id));

create or replace function public.owns_doctor(d uuid) returns boolean language sql stable security definer set search_path = public as $$ select exists(select 1 from public.doctors where id = d and user_id = auth.uid()) $$;
create or replace function public.owns_clinic(c uuid) returns boolean language sql stable security definer set search_path = public as $$ select exists(select 1 from public.clinics where id = c and owner_id = auth.uid()) $$;

create policy pub_read on public.clinic_doctors for select using (true);
create policy own_write on public.clinic_doctors for all using (public.owns_clinic(clinic_id)) with check (public.owns_clinic(clinic_id));
create policy pub_read on public.doctor_specialties for select using (true);
create policy own_write on public.doctor_specialties for all using (public.owns_doctor(doctor_id)) with check (public.owns_doctor(doctor_id));
create policy pub_read on public.clinic_specialties for select using (true);
create policy own_write on public.clinic_specialties for all using (public.owns_clinic(clinic_id)) with check (public.owns_clinic(clinic_id));
create policy pub_read on public.doctor_languages for select using (true);
create policy own_write on public.doctor_languages for all using (public.owns_doctor(doctor_id)) with check (public.owns_doctor(doctor_id));
create policy pub_read on public.services for select using (true);
create policy own_write on public.services for all using (public.owns_doctor(doctor_id) or public.owns_clinic(clinic_id)) with check (public.owns_doctor(doctor_id) or public.owns_clinic(clinic_id));
create policy pub_read on public.availability for select using (true);
create policy own_write on public.availability for all using (public.owns_doctor(doctor_id)) with check (public.owns_doctor(doctor_id));
create policy own_all on public.time_off for all using (public.owns_doctor(doctor_id)) with check (public.owns_doctor(doctor_id));
create policy pub_read on public.media_before_after for select using (approved);
create policy own_insert on public.media_before_after for insert with check ((public.owns_clinic(clinic_id) or public.owns_doctor(doctor_id)) and approved = false);

-- Verification: provider submits & sees own; only admins decide (admin_all above)
create policy own_read on public.verification_requests for select using (submitted_by = auth.uid());
create policy own_insert on public.verification_requests for insert with check (submitted_by = auth.uid() and status = 'pending' and (public.owns_doctor(doctor_id) or public.owns_clinic(clinic_id)));
create policy own_rw on public.verification_documents for all
  using (exists (select 1 from public.verification_requests r where r.id = request_id and r.submitted_by = auth.uid()))
  with check (exists (select 1 from public.verification_requests r where r.id = request_id and r.submitted_by = auth.uid() and r.status = 'pending'));

-- Appointments: patient sees own; doctor sees theirs; patient creates 'requested' only
create policy patient_read on public.appointments for select using (patient_id = auth.uid() or public.owns_doctor(doctor_id) or public.owns_clinic(clinic_id));
create policy patient_create on public.appointments for insert with check (patient_id = auth.uid() and status = 'requested');
create policy provider_update on public.appointments for update using (public.owns_doctor(doctor_id) or public.owns_clinic(clinic_id));
-- Payments are written by the server (service role) after verified provider confirmation only.
create policy payer_read on public.payments for select using (payer_id = auth.uid());

-- Reviews: public reads published; insert only for own completed appointment
create policy pub_read on public.reviews for select using (status = 'published' or patient_id = auth.uid());
create policy verified_insert on public.reviews for insert with check (patient_id = auth.uid() and public.can_review(appointment_id) and status = 'pending');

create policy pub_read on public.sponsored_listings for select using (active);
create policy own_read on public.subscriptions for select using (public.owns_doctor(doctor_id) or public.owns_clinic(clinic_id));
create policy own_all on public.saved_providers for all using (patient_id = auth.uid()) with check (patient_id = auth.uid());
create policy own_all on public.notifications for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Public listing view without private columns (license numbers stay admin-only)
create view public.doctors_public with (security_invoker = true) as
  select id, slug, full_name, title, gender, photo_url, about, country_id, city_id, years_experience, qualifications, experience,
         online, in_clinic, sees_children, verification, premium
  from public.doctors where status = 'published';
revoke select on public.doctors from anon, authenticated;
grant select (id, slug, user_id, full_name, title, gender, photo_url, about, country_id, city_id, years_experience, qualifications, experience,
  online, in_clinic, sees_children, verification, verified_at, premium, status, created_at) on public.doctors to anon, authenticated;

-- Helpful indexes
create index on public.doctors (country_id, city_id) where status = 'published';
create index on public.clinics (country_id, city_id) where status = 'published';
create index on public.appointments (doctor_id, starts_at);
create index on public.reviews (doctor_id) where status = 'published';

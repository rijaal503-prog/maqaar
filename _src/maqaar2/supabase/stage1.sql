-- Maqaar.com · Stage 1 of the clinic platform
-- Organizations (workspaces) · staff & roles · patients · appointments · medical records (EMR)
-- services & packages · invoices, payments, expenses, commissions · inventory.
-- Safe to re-run. Never deletes data.
--
-- Privacy model
--   * Every clinic / practice is an organization; nothing private is visible outside it.
--   * Clinical data (medical history, encounters, notes, prescriptions, photos) → clinical roles only
--     (dermatologist, doctor, nurse). Receptionists, accountants and managers do not see it.
--   * Patients see their own appointments, invoices, prescriptions, shared encounters and shared files.
--   * The Maqaar platform admin manages organizations but has NO access to medical records.

create or replace function public.try_uuid(t text) returns uuid language plpgsql immutable as
$$ begin return t::uuid; exception when others then return null; end $$;

-- ───────── 1. Organizations & members ─────────
create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  kind text not null default 'clinic' check (kind in ('practice','clinic','hospital','beauty_center','laser_center','pharmacy')),
  country_id text references public.countries(id),
  currency text not null default 'USD',
  owner_id uuid not null references public.profiles(id),
  phone text, email text,
  invoice_prefix text not null default 'INV',
  status text not null default 'active' check (status in ('active','suspended')),
  created_at timestamptz default now()
);
create table if not exists public.org_members (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('owner','admin','manager','dermatologist','doctor','nurse','receptionist','pharmacist','accountant','therapist','laser','nutritionist')),
  title text, branch_ids uuid[] not null default '{}',   -- empty = all branches
  doctor_share_percent numeric check (doctor_share_percent between 0 and 100),
  active boolean not null default true,
  created_at timestamptz default now(),
  unique (org_id, user_id)
);
alter table public.clinics add column if not exists org_id uuid references public.organizations(id);
create index if not exists org_members_user on public.org_members (user_id) where active;

-- role helpers (security definer: read membership without recursion)
create or replace function public.org_role(p_org uuid) returns text language sql stable security definer set search_path = public as
$$ select role from public.org_members where org_id = p_org and user_id = auth.uid() and active $$;
create or replace function public.in_org(p_org uuid, p_roles text[] default null) returns boolean language sql stable security definer set search_path = public as
$$ select exists(select 1 from public.org_members m join public.organizations o on o.id = m.org_id
                 where m.org_id = p_org and m.user_id = auth.uid() and m.active and o.status = 'active'
                   and (p_roles is null or m.role = any(p_roles))) $$;
create or replace function public.is_clinical(p_org uuid) returns boolean language sql stable as
$$ select public.in_org(p_org, array['dermatologist','doctor','nurse']) $$;
create or replace function public.is_front(p_org uuid) returns boolean language sql stable as      -- scheduling & demographics
$$ select public.in_org(p_org, array['owner','admin','manager','receptionist','dermatologist','doctor','nurse','therapist','laser','nutritionist']) $$;
create or replace function public.is_mgmt(p_org uuid) returns boolean language sql stable as
$$ select public.in_org(p_org, array['owner','admin','manager']) $$;
create or replace function public.is_fin(p_org uuid) returns boolean language sql stable as
$$ select public.in_org(p_org, array['owner','admin','manager','accountant','receptionist']) $$;
create or replace function public.is_inv(p_org uuid) returns boolean language sql stable as
$$ select public.in_org(p_org, array['owner','admin','manager','pharmacist','accountant']) $$;

alter table public.organizations enable row level security;
alter table public.org_members enable row level security;
drop policy if exists member_read on public.organizations;
create policy member_read on public.organizations for select using (public.in_org(id) or public.is_admin());
drop policy if exists mgmt_update on public.organizations;
create policy mgmt_update on public.organizations for update using (public.in_org(id, array['owner','admin'])) with check (public.in_org(id, array['owner','admin']) and owner_id = (select o.owner_id from public.organizations o where o.id = organizations.id) and status = (select o.status from public.organizations o where o.id = organizations.id));
drop policy if exists platform_admin on public.organizations;
create policy platform_admin on public.organizations for update using (public.is_admin()) with check (public.is_admin());
drop policy if exists member_read on public.org_members;
create policy member_read on public.org_members for select using (user_id = auth.uid() or public.in_org(org_id) or public.is_admin());
drop policy if exists mgmt_write on public.org_members;
create policy mgmt_write on public.org_members for update using (public.is_mgmt(org_id) and role <> 'owner') with check (public.is_mgmt(org_id) and role <> 'owner');
drop policy if exists mgmt_delete on public.org_members;
create policy mgmt_delete on public.org_members for delete using (public.is_mgmt(org_id) and role <> 'owner');

-- create a workspace (the caller becomes owner) – also gets default payment methods
create or replace function public.create_organization(p_name text, p_kind text, p_country text, p_currency text default 'USD') returns uuid
language plpgsql security definer set search_path = public as $$
declare oid uuid;
begin
  if auth.uid() is null then raise exception 'sign in first'; end if;
  insert into organizations (name, kind, country_id, currency, owner_id) values (p_name, coalesce(p_kind,'clinic'), p_country, coalesce(p_currency,'USD'), auth.uid()) returning id into oid;
  insert into org_members (org_id, user_id, role) values (oid, auth.uid(), 'owner');
  insert into payment_methods (org_id, code, label) values (oid,'cash','Cash'),(oid,'evc_plus','EVC Plus'),(oid,'zaad','ZAAD'),(oid,'sahal','Sahal'),(oid,'bank','Bank transfer'),(oid,'online','Online');
  return oid;
end $$;

-- add staff by the email they registered with (management only; the owner role cannot be given)
create or replace function public.add_member(p_org uuid, p_email text, p_role text, p_title text default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare uid uuid; mid uuid;
begin
  if not public.is_mgmt(p_org) then raise exception 'not allowed'; end if;
  if p_role = 'owner' then raise exception 'owner cannot be assigned'; end if;
  if p_role in ('admin') and not public.in_org(p_org, array['owner','admin']) then raise exception 'only owner/admin can add admins'; end if;
  select id into uid from auth.users where lower(email) = lower(trim(p_email));
  if uid is null then raise exception 'No Maqaar account uses this email. Ask the person to sign up first.'; end if;
  insert into org_members (org_id, user_id, role, title) values (p_org, uid, p_role, p_title)
    on conflict (org_id, user_id) do update set role = excluded.role, title = excluded.title, active = true
    returning id into mid;
  insert into audit_log (actor, action, entity, entity_id, data) values (auth.uid(), 'add_member', 'organization', p_org::text, jsonb_build_object('role', p_role));
  return mid;
end $$;

-- ───────── 2. Patients ─────────
create table if not exists public.patients (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid references public.profiles(id),            -- linked Maqaar account (patient portal), optional
  full_name text not null, date_of_birth date, gender text check (gender in ('female','male','other')),
  phone text, email text, address text, emergency_contact text,
  file_number text,
  contact_consent boolean not null default false,        -- reminders / messages allowed
  created_by uuid default auth.uid(), created_at timestamptz default now(),
  unique (org_id, user_id)
);
create index if not exists patients_org on public.patients (org_id, full_name);
create table if not exists public.patient_medical (       -- clinical only
  patient_id uuid primary key references public.patients(id) on delete cascade,
  org_id uuid not null references public.organizations(id) on delete cascade,
  allergies text, current_medications text, medical_history text, skin_history text, skin_type text,
  updated_by uuid default auth.uid(), updated_at timestamptz default now()
);
alter table public.patients enable row level security;
alter table public.patient_medical enable row level security;
create or replace function public.is_my_patient_record(p uuid) returns boolean language sql stable security definer set search_path = public as
$$ select exists(select 1 from public.patients where id = p and user_id = auth.uid()) $$;
create or replace function public.patient_org(p uuid) returns uuid language sql stable security definer set search_path = public as
$$ select org_id from public.patients where id = p $$;
drop policy if exists staff_rw on public.patients;
create policy staff_rw on public.patients for all using (public.is_front(org_id)) with check (public.is_front(org_id));
drop policy if exists self_read on public.patients;
create policy self_read on public.patients for select using (user_id = auth.uid());
drop policy if exists clinical_rw on public.patient_medical;
create policy clinical_rw on public.patient_medical for all using (public.is_clinical(org_id)) with check (public.is_clinical(org_id) and org_id = public.patient_org(patient_id));
drop policy if exists self_read on public.patient_medical;
create policy self_read on public.patient_medical for select using (public.is_my_patient_record(patient_id));

-- ───────── 3. Services & packages ─────────
alter table public.services drop constraint if exists services_kind_check;
alter table public.services add constraint services_kind_check check (kind in ('initial','followup','online','procedure','service','package'));
alter table public.services drop constraint if exists services_check;
alter table public.services add column if not exists org_id uuid references public.organizations(id) on delete cascade;
alter table public.services add column if not exists category text;
alter table public.services add column if not exists description text;
alter table public.services add column if not exists duration_min int not null default 30;
alter table public.services add column if not exists sessions int not null default 1;
alter table public.services add column if not exists active boolean not null default true;
alter table public.services add column if not exists branch_ids uuid[] not null default '{}';
alter table public.services add column if not exists equipment text;
alter table public.services add constraint services_check check (doctor_id is not null or clinic_id is not null or org_id is not null);
drop policy if exists org_write on public.services;
create policy org_write on public.services for all using (org_id is not null and public.is_mgmt(org_id)) with check (org_id is not null and public.is_mgmt(org_id));

create table if not exists public.patient_packages (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  patient_id uuid not null references public.patients(id) on delete cascade,
  service_id uuid references public.services(id),
  name text not null, total_sessions int not null check (total_sessions > 0), used_sessions int not null default 0 check (used_sessions >= 0),
  price numeric not null default 0, expires_on date,
  status text not null default 'active' check (status in ('active','completed','expired','cancelled')),
  created_at timestamptz default now(),
  check (used_sessions <= total_sessions)
);
alter table public.patient_packages enable row level security;
drop policy if exists staff_rw on public.patient_packages;
create policy staff_rw on public.patient_packages for all using (public.is_front(org_id)) with check (public.is_front(org_id) and org_id = public.patient_org(patient_id));
drop policy if exists self_read on public.patient_packages;
create policy self_read on public.patient_packages for select using (public.is_my_patient_record(patient_id));

-- ───────── 4. Appointments (extends the existing table) ─────────
alter table public.appointments drop constraint if exists appointments_status_check;
alter table public.appointments add constraint appointments_status_check check (status in ('requested','pending','confirmed','checked_in','in_consultation','completed','cancelled','no_show'));
alter table public.appointments alter column patient_id drop not null;
alter table public.appointments alter column doctor_id drop not null;
alter table public.appointments alter column status set default 'pending';
alter table public.appointments add column if not exists org_id uuid references public.organizations(id);
alter table public.appointments add column if not exists patient_record_id uuid references public.patients(id);
alter table public.appointments add column if not exists doctor_user_id uuid references public.profiles(id);
alter table public.appointments add column if not exists ends_at timestamptz;
alter table public.appointments add column if not exists source text not null default 'online' check (source in ('online','walk_in','phone','follow_up'));
alter table public.appointments add column if not exists package_id uuid references public.patient_packages(id);
alter table public.appointments add column if not exists staff_note text;
alter table public.appointments add column if not exists cancel_reason text;
alter table public.appointments add column if not exists created_by uuid default auth.uid();
alter table public.appointments add column if not exists updated_at timestamptz default now();
alter table public.appointments drop constraint if exists appointments_doctor_id_starts_at_key;
create unique index if not exists appt_no_double_booking on public.appointments (coalesce(doctor_user_id::text, doctor_id::text), starts_at) where status not in ('cancelled','no_show');
create index if not exists appt_org_time on public.appointments (org_id, starts_at);

drop policy if exists patient_read on public.appointments;
drop policy if exists patient_create on public.appointments;
drop policy if exists provider_update on public.appointments;
drop policy if exists staff_rw on public.appointments;
create policy staff_rw on public.appointments for all using (org_id is not null and public.is_front(org_id)) with check (org_id is not null and public.is_front(org_id));
drop policy if exists self_read on public.appointments;
create policy self_read on public.appointments for select using (patient_id = auth.uid() or public.is_my_patient_record(patient_record_id));

-- every doctor gets a personal practice workspace (unless already in one), every clinic belongs to one
create or replace function public.doctor_org(p_doctor uuid) returns uuid language sql stable security definer set search_path = public as $$
  select m.org_id from public.doctors d join public.org_members m on m.user_id = d.user_id and m.active
  where d.id = p_doctor order by (m.role in ('dermatologist','doctor')) desc, m.created_at limit 1 $$;
create or replace function public.ensure_provider_org() returns trigger language plpgsql security definer set search_path = public as $$
declare oid uuid; uid uuid; nm text; ctry text;
begin
  if tg_table_name = 'doctors' then uid := new.user_id; nm := new.full_name; ctry := new.country_id;
  else uid := new.owner_id; nm := new.name; ctry := new.country_id; end if;
  if uid is null then return new; end if;
  if tg_table_name = 'clinics' then
    if new.org_id is not null then return new; end if;
  end if;
  select org_id into oid from org_members where user_id = uid and active and role in ('owner','admin') order by created_at limit 1;
  if oid is null then
    insert into organizations (name, kind, country_id, owner_id) values (nm, case when tg_table_name = 'doctors' then 'practice' else 'clinic' end, ctry, uid) returning id into oid;
    insert into org_members (org_id, user_id, role) values (oid, uid, 'owner');
    insert into payment_methods (org_id, code, label) values (oid,'cash','Cash'),(oid,'evc_plus','EVC Plus'),(oid,'zaad','ZAAD'),(oid,'sahal','Sahal'),(oid,'bank','Bank transfer'),(oid,'online','Online');
  end if;
  if tg_table_name = 'doctors' then
    -- the doctor also needs a clinical role in their own practice
    insert into org_members (org_id, user_id, role) values (oid, uid, 'owner') on conflict do nothing;
  else
    new.org_id := oid;
  end if;
  return new;
end $$;
drop trigger if exists doctors_org on public.doctors;
create trigger doctors_org after insert on public.doctors for each row execute function public.ensure_provider_org();
drop trigger if exists clinics_org on public.clinics;
create trigger clinics_org before insert on public.clinics for each row execute function public.ensure_provider_org();

-- A practice owner who is also the doctor must be able to write clinical records:
-- owners of a 'practice' count as clinical.
create or replace function public.is_clinical(p_org uuid) returns boolean language sql stable security definer set search_path = public as
$$ select public.in_org(p_org, array['dermatologist','doctor','nurse'])
       or exists(select 1 from public.organizations o join public.org_members m on m.org_id = o.id
                 where o.id = p_org and o.kind = 'practice' and m.user_id = auth.uid() and m.role = 'owner' and m.active and o.status = 'active') $$;

-- online booking by a signed-in patient: links/creates their patient record in the provider's workspace
create or replace function public.book_appointment(p_doctor uuid, p_starts timestamptz, p_mode text, p_note text default null, p_phone text default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare d doctors; oid uuid; pid uuid; aid uuid; dur int := 30; pr profiles; wd int; t time;
begin
  if auth.uid() is null then raise exception 'sign in first'; end if;
  select * into d from doctors where id = p_doctor and status = 'published';
  if d.id is null then raise exception 'doctor not available'; end if;
  if p_starts < now() + interval '30 minutes' then raise exception 'choose a later time'; end if;
  if p_mode not in ('clinic','online') then raise exception 'bad mode'; end if;
  if p_mode = 'online' and not d.online then raise exception 'online consultation not offered'; end if;
  -- must fall inside the doctor's published availability (times are stored in the doctor's local time, East Africa = UTC+3)
  wd := extract(dow from (p_starts at time zone 'Africa/Nairobi'))::int; t := (p_starts at time zone 'Africa/Nairobi')::time;
  if not exists (select 1 from availability a where a.doctor_id = d.id and a.weekday = wd and t >= a.start_time and t + make_interval(mins => dur) <= a.end_time) then
    raise exception 'outside working hours'; end if;
  oid := public.doctor_org(d.id);
  if oid is null then raise exception 'doctor has no workspace'; end if;
  select * into pr from profiles where id = auth.uid();
  select id into pid from patients where org_id = oid and user_id = auth.uid();
  if pid is null then
    insert into patients (org_id, user_id, full_name, phone, email, contact_consent, created_by)
    values (oid, auth.uid(), coalesce(pr.full_name, 'Patient'), p_phone, (select email from auth.users where id = auth.uid()), true, auth.uid()) returning id into pid;
  elsif p_phone is not null then update patients set phone = coalesce(phone, p_phone) where id = pid; end if;
  insert into appointments (org_id, patient_id, patient_record_id, doctor_id, doctor_user_id, clinic_id, starts_at, ends_at, mode, status, source, patient_note, created_by)
  values (oid, auth.uid(), pid, d.id, d.user_id, (select clinic_id from clinic_doctors where doctor_id = d.id limit 1), p_starts, p_starts + make_interval(mins => dur), p_mode, 'pending', 'online', left(p_note, 1000), auth.uid())
  returning id into aid;
  insert into notifications (user_id, kind, payload) values (d.user_id, 'new_booking', jsonb_build_object('appointment', aid, 'starts_at', p_starts));
  return aid;
exception when unique_violation then raise exception 'This time was just taken. Choose another.';
end $$;
-- which slots are taken (no patient data) – for the public booking widget
create or replace function public.busy_slots(p_doctor uuid, p_from timestamptz, p_to timestamptz) returns setof timestamptz
language sql stable security definer set search_path = public as $$
  select a.starts_at from appointments a join doctors d on d.id = p_doctor
  where (a.doctor_id = p_doctor or a.doctor_user_id = d.user_id) and a.starts_at >= p_from and a.starts_at < least(p_to, p_from + interval '31 days') and a.status not in ('cancelled','no_show') $$;
-- patient may cancel their own upcoming appointment
create or replace function public.cancel_my_appointment(p_id uuid, p_reason text default null) returns void language plpgsql security definer set search_path = public as $$
begin
  update appointments set status = 'cancelled', cancel_reason = left(p_reason, 500), updated_at = now()
  where id = p_id and (patient_id = auth.uid() or public.is_my_patient_record(patient_record_id)) and status in ('pending','confirmed') and starts_at > now();
  if not found then raise exception 'cannot cancel'; end if;
end $$;

-- ───────── 5. Medical records (clinical roles only) ─────────
create table if not exists public.encounters (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  patient_id uuid not null references public.patients(id) on delete cascade,
  appointment_id uuid references public.appointments(id),
  doctor_user_id uuid not null default auth.uid() references public.profiles(id),
  encounter_date timestamptz not null default now(),
  chief_complaint text, symptoms text, affected_areas text[] not null default '{}',
  severity text check (severity in ('mild','moderate','severe')),
  examination text, diagnosis text, conditions text[] not null default '{}',
  treatment_plan text, follow_up_date date,
  shared_with_patient boolean not null default true,
  status text not null default 'open' check (status in ('open','signed')),
  signed_at timestamptz, created_at timestamptz default now(), updated_at timestamptz default now()
);
create index if not exists encounters_patient on public.encounters (patient_id, encounter_date desc);
create table if not exists public.clinical_notes (       -- never shown to patients
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  patient_id uuid not null references public.patients(id) on delete cascade,
  encounter_id uuid references public.encounters(id) on delete cascade,
  author_id uuid not null default auth.uid(), body text not null, created_at timestamptz default now()
);
create table if not exists public.prescriptions (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  patient_id uuid not null references public.patients(id) on delete cascade,
  encounter_id uuid references public.encounters(id) on delete set null,
  prescriber_id uuid not null default auth.uid(),
  items jsonb not null default '[]',     -- [{drug, strength, dose, frequency, duration, instructions}]
  notes text, status text not null default 'active' check (status in ('active','cancelled')),
  issued_at timestamptz default now()
);
create table if not exists public.clinical_files (       -- skin photos, lab results, reports
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  patient_id uuid not null references public.patients(id) on delete cascade,
  encounter_id uuid references public.encounters(id) on delete set null,
  kind text not null default 'photo' check (kind in ('photo','lab','report','other')),
  storage_path text not null unique, body_area text, caption text,
  taken_at timestamptz not null default now(),
  shared_with_patient boolean not null default false,
  uploaded_by uuid default auth.uid(), created_at timestamptz default now()
);
do $$ declare t text; begin
  foreach t in array array['encounters','clinical_notes','prescriptions','clinical_files'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists clinical_rw on public.%I', t);
    execute format('create policy clinical_rw on public.%I for all using (public.is_clinical(org_id)) with check (public.is_clinical(org_id) and org_id = public.patient_org(patient_id))', t);
  end loop; end $$;
drop policy if exists self_read on public.encounters;
create policy self_read on public.encounters for select using (shared_with_patient and public.is_my_patient_record(patient_id));
drop policy if exists self_read on public.prescriptions;
create policy self_read on public.prescriptions for select using (status = 'active' and public.is_my_patient_record(patient_id));
drop policy if exists self_read on public.clinical_files;
create policy self_read on public.clinical_files for select using (shared_with_patient and public.is_my_patient_record(patient_id));
-- signed encounters are locked
create or replace function public.lock_signed() returns trigger language plpgsql as $$
begin
  if old.status = 'signed' then raise exception 'This record is signed and cannot be changed. Add a new note instead.'; end if;
  if new.status = 'signed' and old.status <> 'signed' then new.signed_at := now(); end if;
  new.updated_at := now(); return new;
end $$;
drop trigger if exists encounters_lock on public.encounters;
create trigger encounters_lock before update on public.encounters for each row execute function public.lock_signed();

-- ───────── 6. Finance ─────────
create table if not exists public.payment_methods (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  code text not null, label text not null, active boolean not null default true,
  unique (org_id, code)
);
create sequence if not exists public.invoice_no_seq;
create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  branch_id uuid references public.clinics(id),
  patient_id uuid references public.patients(id),
  appointment_id uuid references public.appointments(id),
  number text not null default ('INV-' || lpad(nextval('public.invoice_no_seq')::text, 6, '0')),
  items jsonb not null default '[]',    -- [{description, qty, unit_price, service_id}]
  subtotal numeric not null default 0, discount numeric not null default 0 check (discount >= 0),
  total numeric not null default 0 check (total >= 0), currency text not null default 'USD',
  paid numeric not null default 0,
  status text not null default 'unpaid' check (status in ('unpaid','partial','paid','void','refunded')),
  issued_at timestamptz default now(), due_date date, note text, created_by uuid default auth.uid()
);
create index if not exists invoices_org on public.invoices (org_id, issued_at desc);
alter table public.payments add column if not exists org_id uuid references public.organizations(id);
alter table public.payments add column if not exists invoice_id uuid references public.invoices(id);
alter table public.payments add column if not exists method text;
alter table public.payments add column if not exists kind text not null default 'payment' check (kind in ('payment','refund'));
alter table public.payments add column if not exists received_by uuid;
alter table public.payments add column if not exists note text;
alter table public.payments add column if not exists patient_record_id uuid references public.patients(id);
create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  branch_id uuid references public.clinics(id),
  category text not null, amount numeric not null check (amount > 0), currency text not null default 'USD',
  spent_on date not null default current_date, vendor text, note text,
  created_by uuid default auth.uid(), created_at timestamptz default now()
);
create table if not exists public.commission_rules (     -- platform admin only; nothing hard-coded
  id uuid primary key default gen_random_uuid(),
  applies_to text not null check (applies_to in ('booking','consultation','product')),
  scope text not null check (scope in ('platform','country','service_category','organization','doctor')),
  scope_ref text,                                       -- country id, category, org id or doctor id
  percent numeric not null check (percent between 0 and 100),
  active boolean not null default true, created_at timestamptz default now()
);
create table if not exists public.commissions (          -- ledger: one row per payment that owes Maqaar a commission
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null unique references public.payments(id),
  org_id uuid references public.organizations(id), rule_id uuid references public.commission_rules(id),
  base_amount numeric not null, percent numeric not null, amount numeric not null, currency text not null,
  status text not null default 'due' check (status in ('due','invoiced','paid','waived')),
  created_at timestamptz default now()
);
alter table public.payment_methods enable row level security;
alter table public.invoices enable row level security;
alter table public.expenses enable row level security;
alter table public.commission_rules enable row level security;
alter table public.commissions enable row level security;
drop policy if exists fin_read on public.payment_methods;
create policy fin_read on public.payment_methods for select using (public.in_org(org_id));
drop policy if exists mgmt_write on public.payment_methods;
create policy mgmt_write on public.payment_methods for all using (public.is_mgmt(org_id)) with check (public.is_mgmt(org_id));
drop policy if exists fin_rw on public.invoices;
create policy fin_rw on public.invoices for all using (public.is_fin(org_id)) with check (public.is_fin(org_id) and (patient_id is null or org_id = public.patient_org(patient_id)));
drop policy if exists self_read on public.invoices;
create policy self_read on public.invoices for select using (public.is_my_patient_record(patient_id));
drop policy if exists fin_read on public.payments;
create policy fin_read on public.payments for select using (org_id is not null and public.is_fin(org_id));
drop policy if exists fin_insert on public.payments;
create policy fin_insert on public.payments for insert with check (org_id is not null and public.is_fin(org_id) and received_by = auth.uid() and status = 'paid'
  and (invoice_id is null or exists (select 1 from public.invoices i where i.id = invoice_id and i.org_id = payments.org_id)));
drop policy if exists self_read on public.payments;
create policy self_read on public.payments for select using (public.is_my_patient_record(patient_record_id));
drop policy if exists fin_rw on public.expenses;
create policy fin_rw on public.expenses for all using (public.in_org(org_id, array['owner','admin','manager','accountant'])) with check (public.in_org(org_id, array['owner','admin','manager','accountant']));
drop policy if exists admin_all on public.commission_rules;
create policy admin_all on public.commission_rules for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists admin_all on public.commissions;
create policy admin_all on public.commissions for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists org_read on public.commissions;
create policy org_read on public.commissions for select using (public.in_org(org_id, array['owner','admin','accountant']));
-- payments are an append-only ledger: no edits, no deletes (corrections = refund rows)
grant insert on public.payments to authenticated;
revoke update, delete on public.payments from authenticated;

-- keep invoice.paid / status in step with the payment ledger; record Maqaar's commission on online bookings
create or replace function public.after_payment() returns trigger language plpgsql security definer set search_path = public as $$
declare inv invoices; s numeric; a appointments; r commission_rules; ctry text;
begin
  if new.invoice_id is not null then
    select coalesce(sum(case when kind = 'payment' then amount else -amount end), 0) into s from payments where invoice_id = new.invoice_id and status = 'paid';
    update invoices set paid = s,
      status = case when status = 'void' then 'void' when s <= 0 and new.kind = 'refund' then 'refunded' when s >= total then 'paid' when s > 0 then 'partial' else 'unpaid' end
    where id = new.invoice_id returning * into inv;
  end if;
  if new.kind = 'payment' and new.status = 'paid' then
    select * into a from appointments where id = coalesce(new.appointment_id, inv.appointment_id);
    if a.id is not null and a.source = 'online' then
      select country_id into ctry from organizations where id = new.org_id;
      select * into r from commission_rules where active and applies_to = case when a.mode = 'online' then 'consultation' else 'booking' end
        and ((scope = 'doctor' and scope_ref = a.doctor_id::text) or (scope = 'organization' and scope_ref = new.org_id::text) or (scope = 'country' and scope_ref = ctry) or scope = 'platform')
        order by case scope when 'doctor' then 1 when 'organization' then 2 when 'country' then 4 else 5 end limit 1;
      if r.id is not null then
        insert into commissions (payment_id, org_id, rule_id, base_amount, percent, amount, currency)
        values (new.id, new.org_id, r.id, new.amount, r.percent, round(new.amount * r.percent / 100, 2), new.currency) on conflict (payment_id) do nothing;
      end if;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists payments_after on public.payments;
create trigger payments_after after insert on public.payments for each row execute function public.after_payment();

-- ───────── 7. Inventory ─────────
create table if not exists public.suppliers (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  name text not null, phone text, email text, note text, created_at timestamptz default now()
);
create table if not exists public.inventory_items (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  branch_id uuid references public.clinics(id),
  name text not null,
  category text not null check (category in ('skincare','medicine','cream','serum','sunscreen','equipment','supplies','beauty')),
  sku text, barcode text, unit text not null default 'pcs',
  sale_price numeric, cost_price numeric, reorder_level numeric not null default 0,
  supplier_id uuid references public.suppliers(id), active boolean not null default true, created_at timestamptz default now()
);
create table if not exists public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  item_id uuid not null references public.inventory_items(id) on delete cascade,
  qty numeric not null check (qty <> 0),                 -- + in, − out
  type text not null check (type in ('purchase','sale','use','adjust','expired','return')),
  batch text, expires_on date, unit_cost numeric, unit_price numeric, ref text,
  created_by uuid default auth.uid(), created_at timestamptz default now(),
  check ((type in ('purchase','return') and qty > 0) or (type in ('sale','use','expired') and qty < 0) or type = 'adjust')
);
alter table public.suppliers enable row level security;
alter table public.inventory_items enable row level security;
alter table public.stock_movements enable row level security;
drop policy if exists inv_rw on public.suppliers;
create policy inv_rw on public.suppliers for all using (public.is_inv(org_id)) with check (public.is_inv(org_id));
drop policy if exists inv_rw on public.inventory_items;
create policy inv_rw on public.inventory_items for all using (public.is_inv(org_id)) with check (public.is_inv(org_id));
drop policy if exists front_read on public.inventory_items;
create policy front_read on public.inventory_items for select using (public.is_front(org_id));
drop policy if exists inv_rw on public.stock_movements;
create policy inv_rw on public.stock_movements for all using (public.is_inv(org_id)) with check (public.is_inv(org_id) and exists (select 1 from public.inventory_items i where i.id = item_id and i.org_id = stock_movements.org_id));
drop policy if exists front_sell on public.stock_movements;
create policy front_sell on public.stock_movements for insert with check (type in ('sale','use') and public.is_front(org_id) and exists (select 1 from public.inventory_items i where i.id = item_id and i.org_id = stock_movements.org_id));
create or replace view public.inventory_stock with (security_invoker = true) as
  select i.id as item_id, i.org_id, coalesce(sum(m.qty), 0) as qty,
         min(m.expires_on) filter (where m.expires_on is not null and m.qty > 0) as next_expiry
  from public.inventory_items i left join public.stock_movements m on m.item_id = i.id group by i.id, i.org_id;

-- ───────── 8. Reports (run with the caller's permissions) ─────────
create or replace function public.org_report(p_org uuid, p_from date, p_to date) returns jsonb language sql stable security invoker set search_path = public as $$
  select jsonb_build_object(
    'appointments', (select coalesce(jsonb_object_agg(status, n), '{}') from (select status, count(*) n from appointments where org_id = p_org and starts_at::date between p_from and p_to group by status) x),
    'new_patients', (select count(*) from patients where org_id = p_org and created_at::date between p_from and p_to),
    'total_patients', (select count(*) from patients where org_id = p_org),
    'revenue', (select coalesce(sum(case when kind = 'payment' then amount else -amount end), 0) from payments where org_id = p_org and status = 'paid' and created_at::date between p_from and p_to),
    'revenue_by_method', (select coalesce(jsonb_object_agg(coalesce(method,'other'), s), '{}') from (select method, sum(case when kind = 'payment' then amount else -amount end) s from payments where org_id = p_org and status = 'paid' and created_at::date between p_from and p_to group by method) x),
    'revenue_by_day', (select coalesce(jsonb_agg(jsonb_build_object('day', d, 'amount', s) order by d), '[]') from (select created_at::date d, sum(case when kind = 'payment' then amount else -amount end) s from payments where org_id = p_org and status = 'paid' and created_at::date between p_from and p_to group by 1) x),
    'expenses', (select coalesce(sum(amount), 0) from expenses where org_id = p_org and spent_on between p_from and p_to),
    'unpaid', (select coalesce(sum(total - paid), 0) from invoices where org_id = p_org and status in ('unpaid','partial')),
    'top_services', (select coalesce(jsonb_agg(x), '[]') from (select it->>'description' as name, sum((it->>'qty')::numeric * (it->>'unit_price')::numeric) as amount, sum((it->>'qty')::numeric) as qty
        from invoices i, jsonb_array_elements(i.items) it where i.org_id = p_org and i.status <> 'void' and i.issued_at::date between p_from and p_to group by 1 order by 2 desc limit 8) x),
    'by_doctor', (select coalesce(jsonb_agg(x), '[]') from (select coalesce(p.full_name, '—') as name, count(*) filter (where a.status = 'completed') as completed, count(*) as total
        from appointments a left join profiles p on p.id = a.doctor_user_id where a.org_id = p_org and a.starts_at::date between p_from and p_to group by 1 order by 2 desc) x)
  ) $$;

-- ───────── 9. Audit trail for medical & money changes ─────────
create or replace function public.audit_patient_medical() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into audit_log (actor, action, entity, entity_id, data)
  values (auth.uid(), lower(tg_op), 'patient_medical', coalesce(new.patient_id, old.patient_id)::text, jsonb_build_object('org', coalesce(new.org_id, old.org_id)));
  return coalesce(new, old);
end $$;
create or replace function public.audit_row() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into audit_log (actor, action, entity, entity_id, data)
  values (auth.uid(), lower(tg_op), tg_table_name, coalesce(new.id, old.id)::text, jsonb_build_object('org', coalesce(new.org_id, old.org_id)));
  return coalesce(new, old);
end $$;
do $$ declare t text; begin
  foreach t in array array['patients','patient_medical','encounters','clinical_notes','prescriptions','clinical_files','invoices','payments','expenses','stock_movements','org_members'] loop
    execute format('drop trigger if exists audit on public.%I', t);
    if t = 'patient_medical' then
      execute 'create trigger audit after insert or update or delete on public.patient_medical for each row execute function public.audit_patient_medical()';
    else
      execute format('create trigger audit after insert or update or delete on public.%I for each row execute function public.audit_row()', t);
    end if;
  end loop; end $$;

-- ───────── 10. Privileges ─────────
grant select, insert, update, delete on public.organizations, public.org_members, public.patients, public.patient_medical, public.patient_packages,
  public.encounters, public.clinical_notes, public.prescriptions, public.clinical_files, public.payment_methods, public.invoices, public.expenses,
  public.commission_rules, public.commissions, public.suppliers, public.inventory_items, public.stock_movements to authenticated;
grant select on public.inventory_stock to authenticated;
grant usage, select on sequence public.invoice_no_seq to authenticated;
revoke all on public.organizations, public.org_members, public.patients, public.patient_medical, public.encounters, public.clinical_notes,
  public.prescriptions, public.clinical_files, public.invoices, public.expenses, public.commissions, public.stock_movements from anon;
revoke execute on function public.create_organization(text, text, text, text), public.add_member(uuid, text, text, text), public.book_appointment(uuid, timestamptz, text, text, text),
  public.cancel_my_appointment(uuid, text), public.org_report(uuid, date, date) from anon, public;
grant execute on function public.create_organization(text, text, text, text), public.add_member(uuid, text, text, text), public.book_appointment(uuid, timestamptz, text, text, text),
  public.cancel_my_appointment(uuid, text), public.org_report(uuid, date, date) to authenticated;
grant execute on function public.busy_slots(uuid, timestamptz, timestamptz) to anon, authenticated;

-- ───────── 11. Backfill: existing doctors and clinics get a workspace ─────────
do $$ declare r record; oid uuid; begin
  for r in select d.id, d.user_id, d.full_name, d.country_id from doctors d where d.user_id is not null
           and not exists (select 1 from org_members m where m.user_id = d.user_id) loop
    insert into organizations (name, kind, country_id, owner_id) values (r.full_name, 'practice', r.country_id, r.user_id) returning id into oid;
    insert into org_members (org_id, user_id, role) values (oid, r.user_id, 'owner');
    insert into payment_methods (org_id, code, label) values (oid,'cash','Cash'),(oid,'evc_plus','EVC Plus'),(oid,'zaad','ZAAD'),(oid,'sahal','Sahal'),(oid,'bank','Bank transfer'),(oid,'online','Online');
  end loop;
  for r in select c.id, c.owner_id, c.name, c.country_id from clinics c where c.org_id is null and c.owner_id is not null loop
    select org_id into oid from org_members where user_id = r.owner_id and role in ('owner','admin') order by created_at limit 1;
    if oid is null then
      insert into organizations (name, kind, country_id, owner_id) values (r.name, 'clinic', r.country_id, r.owner_id) returning id into oid;
      insert into org_members (org_id, user_id, role) values (oid, r.owner_id, 'owner');
      insert into payment_methods (org_id, code, label) values (oid,'cash','Cash'),(oid,'evc_plus','EVC Plus'),(oid,'zaad','ZAAD'),(oid,'sahal','Sahal'),(oid,'bank','Bank transfer'),(oid,'online','Online');
    end if;
    update clinics set org_id = oid where id = r.id;
  end loop;
end $$;

-- ───────── 12. Private storage for clinical files: <org_id>/<patient_id>/<file> ─────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('clinical', 'clinical', false, 15728640, array['image/jpeg','image/png','image/webp','application/pdf'])
on conflict (id) do nothing;
drop policy if exists "clinical staff upload" on storage.objects;
create policy "clinical staff upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'clinical' and public.is_clinical(public.try_uuid((storage.foldername(name))[1])));
drop policy if exists "clinical staff or own patient read" on storage.objects;
create policy "clinical staff or own patient read" on storage.objects for select to authenticated
  using (bucket_id = 'clinical' and (public.is_clinical(public.try_uuid((storage.foldername(name))[1]))
    or exists (select 1 from public.clinical_files f where f.storage_path = name and f.shared_with_patient and public.is_my_patient_record(f.patient_id))));

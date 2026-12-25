-- Maqaar.com · Stage 2: reviews, branches, HR, CRM, teledermatology, product orders, sponsored listings & ads, support.
-- Safe to re-run. Never deletes data.

-- ───────── 1. Reviews (only patients with a completed appointment; published after moderation) ─────────
create or replace view public.doctor_ratings with (security_invoker = true) as
  select doctor_id, round(avg(rating)::numeric, 1) as rating, count(*) as reviews from public.reviews where status = 'published' and doctor_id is not null group by doctor_id;
create or replace view public.clinic_ratings with (security_invoker = true) as
  select clinic_id, round(avg(rating)::numeric, 1) as rating, count(*) as reviews from public.reviews where status = 'published' and clinic_id is not null group by clinic_id;
grant select on public.doctor_ratings, public.clinic_ratings to anon, authenticated;
grant select on public.reviews to anon;
-- write a review for one of my completed appointments (doctor / clinic filled in from the appointment)
create or replace function public.submit_review(p_appointment uuid, p_rating int, p_body text) returns uuid
language plpgsql security definer set search_path = public as $$
declare a appointments; rid uuid;
begin
  select * into a from appointments where id = p_appointment and (patient_id = auth.uid() or public.is_my_patient_record(patient_record_id)) and status = 'completed';
  if a.id is null then raise exception 'Only completed appointments can be reviewed.'; end if;
  if p_rating not between 1 and 5 then raise exception 'rating 1-5'; end if;
  insert into reviews (appointment_id, patient_id, doctor_id, clinic_id, rating, body, status)
  values (a.id, auth.uid(), a.doctor_id, a.clinic_id, p_rating, left(nullif(trim(p_body), ''), 2000), 'pending')
  on conflict (appointment_id) do update set rating = excluded.rating, body = excluded.body, status = 'pending'
  returning id into rid;
  return rid;
end $$;
revoke execute on function public.submit_review(uuid, int, text) from anon, public;
grant execute on function public.submit_review(uuid, int, text) to authenticated;
-- providers may read reviews about them (including pending), and reply publicly
alter table public.reviews add column if not exists reply text;
alter table public.reviews add column if not exists replied_at timestamptz;
drop policy if exists provider_read on public.reviews;
create policy provider_read on public.reviews for select using (public.owns_doctor(doctor_id) or public.owns_clinic(clinic_id));
create or replace function public.reply_review(p_review uuid, p_reply text) returns void language plpgsql security definer set search_path = public as $$
begin
  update reviews set reply = left(nullif(trim(p_reply), ''), 1000), replied_at = now()
  where id = p_review and (public.owns_doctor(doctor_id) or public.owns_clinic(clinic_id));
  if not found then raise exception 'not allowed'; end if;
end $$;
revoke execute on function public.reply_review(uuid, text) from anon, public;
grant execute on function public.reply_review(uuid, text) to authenticated;

-- ───────── 2. Branches: a workspace's managers manage its clinics (locations) ─────────
drop policy if exists org_branch_insert on public.clinics;
create policy org_branch_insert on public.clinics for insert with check (org_id is not null and public.is_mgmt(org_id) and verification = 'unverified' and premium = false and status = 'draft');
drop policy if exists org_branch_update on public.clinics;
create policy org_branch_update on public.clinics for update using (org_id is not null and public.is_mgmt(org_id))
  with check (public.is_mgmt(org_id)
    and verification = (select c.verification from public.clinics c where c.id = clinics.id)
    and premium = (select c.premium from public.clinics c where c.id = clinics.id)
    and status = (select c.status from public.clinics c where c.id = clinics.id));
drop policy if exists org_branch_read on public.clinics;
create policy org_branch_read on public.clinics for select using (org_id is not null and public.in_org(org_id));
alter table public.patients add column if not exists branch_id uuid references public.clinics(id);

-- ───────── 3. HR ─────────
create table if not exists public.staff_attendance (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references public.profiles(id),
  day date not null default current_date, check_in timestamptz, check_out timestamptz, note text,
  created_at timestamptz default now(), unique (org_id, user_id, day)
);
create table if not exists public.staff_leave (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references public.profiles(id),
  kind text not null default 'annual' check (kind in ('annual','sick','unpaid','other')),
  starts_on date not null, ends_on date not null, note text,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  decided_by uuid, created_at timestamptz default now(), check (ends_on >= starts_on)
);
create table if not exists public.staff_salaries (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references public.profiles(id),
  month date not null,                                 -- first day of the month
  base numeric not null default 0, commission numeric not null default 0, deductions numeric not null default 0,
  currency text not null default 'USD', paid_on date, method text, note text,
  created_by uuid default auth.uid(), created_at timestamptz default now(), unique (org_id, user_id, month)
);
alter table public.staff_attendance enable row level security;
alter table public.staff_leave enable row level security;
alter table public.staff_salaries enable row level security;
drop policy if exists mgmt_all on public.staff_attendance;
create policy mgmt_all on public.staff_attendance for all using (public.is_mgmt(org_id)) with check (public.is_mgmt(org_id));
drop policy if exists self_rw on public.staff_attendance;
create policy self_rw on public.staff_attendance for all using (user_id = auth.uid() and public.in_org(org_id)) with check (user_id = auth.uid() and public.in_org(org_id) and day = current_date);
drop policy if exists mgmt_all on public.staff_leave;
create policy mgmt_all on public.staff_leave for all using (public.is_mgmt(org_id)) with check (public.is_mgmt(org_id));
drop policy if exists self_read on public.staff_leave;
create policy self_read on public.staff_leave for select using (user_id = auth.uid());
drop policy if exists self_request on public.staff_leave;
create policy self_request on public.staff_leave for insert with check (user_id = auth.uid() and public.in_org(org_id) and status = 'pending');
drop policy if exists pay_all on public.staff_salaries;
create policy pay_all on public.staff_salaries for all using (public.in_org(org_id, array['owner','admin','accountant'])) with check (public.in_org(org_id, array['owner','admin','accountant']));
drop policy if exists self_read on public.staff_salaries;
create policy self_read on public.staff_salaries for select using (user_id = auth.uid());

-- ───────── 4. CRM ─────────
create table if not exists public.patient_messages (     -- communication history (what was sent / said)
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  patient_id uuid not null references public.patients(id) on delete cascade,
  channel text not null check (channel in ('whatsapp','sms','email','call','in_person')),
  purpose text not null default 'general' check (purpose in ('general','reminder','follow_up','birthday','campaign','result')),
  body text, created_by uuid default auth.uid(), created_at timestamptz default now()
);
create table if not exists public.loyalty_points (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  patient_id uuid not null references public.patients(id) on delete cascade,
  points int not null check (points <> 0), reason text, created_by uuid default auth.uid(), created_at timestamptz default now()
);
alter table public.patients add column if not exists referred_by text;
alter table public.patients add column if not exists tags text[] not null default '{}';
alter table public.patient_messages enable row level security;
alter table public.loyalty_points enable row level security;
drop policy if exists front_rw on public.patient_messages;
create policy front_rw on public.patient_messages for all using (public.is_front(org_id)) with check (public.is_front(org_id) and org_id = public.patient_org(patient_id));
drop policy if exists front_rw on public.loyalty_points;
create policy front_rw on public.loyalty_points for all using (public.is_front(org_id)) with check (public.is_front(org_id) and org_id = public.patient_org(patient_id));
drop policy if exists self_read on public.loyalty_points;
create policy self_read on public.loyalty_points for select using (public.is_my_patient_record(patient_id));

-- ───────── 5. Teledermatology: secure messages per appointment + patient photo upload ─────────
create table if not exists public.appointment_messages (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid not null references public.appointments(id) on delete cascade,
  org_id uuid not null references public.organizations(id) on delete cascade,
  sender_id uuid not null default auth.uid(), body text, file_id uuid references public.clinical_files(id),
  created_at timestamptz default now(), check (body is not null or file_id is not null)
);
alter table public.appointment_messages enable row level security;
create or replace function public.my_appointment(p uuid) returns boolean language sql stable security definer set search_path = public as
$$ select exists(select 1 from public.appointments where id = p and (patient_id = auth.uid() or public.is_my_patient_record(patient_record_id))) $$;
create or replace function public.appointment_org(p uuid) returns uuid language sql stable security definer set search_path = public as
$$ select org_id from public.appointments where id = p $$;
drop policy if exists party_read on public.appointment_messages;
create policy party_read on public.appointment_messages for select using (public.my_appointment(appointment_id) or public.in_org(org_id, array['owner','admin','manager','receptionist','dermatologist','doctor','nurse']) or public.is_clinical(org_id));
drop policy if exists party_write on public.appointment_messages;
create policy party_write on public.appointment_messages for insert with check (sender_id = auth.uid() and org_id = public.appointment_org(appointment_id)
  and (public.my_appointment(appointment_id) or public.is_front(org_id)));
grant select, insert on public.appointment_messages to authenticated;
-- patients may add photos for their own consultation (stored in the clinic's private folder)
drop policy if exists patient_add_photo on public.clinical_files;
create policy patient_add_photo on public.clinical_files for insert with check (public.is_my_patient_record(patient_id) and org_id = public.patient_org(patient_id) and kind = 'photo' and shared_with_patient = true and uploaded_by = auth.uid());
-- video link for online consultations (Jitsi; random, unguessable room name)
create or replace function public.ensure_video_link() returns trigger language plpgsql as $$
begin
  if new.mode = 'online' and new.status in ('confirmed','checked_in','in_consultation') and new.video_url is null then
    new.video_url := 'https://meet.jit.si/maqaar-' || replace(gen_random_uuid()::text, '-', '');
  end if;
  return new;
end $$;
drop trigger if exists appt_video on public.appointments;
create trigger appt_video before insert or update on public.appointments for each row execute function public.ensure_video_link();

-- ───────── 6. Product order requests (no online payment yet; the company confirms and delivers) ─────────
create table if not exists public.product_orders (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  product_id uuid not null references public.products(id),
  buyer_id uuid not null default auth.uid() references public.profiles(id),
  qty int not null default 1 check (qty between 1 and 100),
  phone text not null, city_id text references public.cities(id), address text, note text,
  status text not null default 'new' check (status in ('new','confirmed','delivered','cancelled')),
  created_at timestamptz default now(), updated_at timestamptz default now()
);
alter table public.product_orders enable row level security;
drop policy if exists buyer_read on public.product_orders;
create policy buyer_read on public.product_orders for select using (buyer_id = auth.uid());
drop policy if exists buyer_insert on public.product_orders;
create policy buyer_insert on public.product_orders for insert with check (buyer_id = auth.uid() and status = 'new'
  and exists (select 1 from public.products p where p.id = product_id and p.company_id = product_orders.company_id and p.status = 'published' and public.company_live(p.company_id) and not p.prescription_only));
drop policy if exists company_rw on public.product_orders;
create policy company_rw on public.product_orders for select using (public.owns_company(company_id));
drop policy if exists company_update on public.product_orders;
create policy company_update on public.product_orders for update using (public.owns_company(company_id)) with check (public.owns_company(company_id));
drop policy if exists admin_all on public.product_orders;
create policy admin_all on public.product_orders for all using (public.is_admin()) with check (public.is_admin());
grant select, insert, update on public.product_orders to authenticated;

-- ───────── 7. Sponsored listings & ads (always labelled), support tickets ─────────
create table if not exists public.advertisements (
  id uuid primary key default gen_random_uuid(),
  title text not null, body text, image_url text, link_url text not null,
  placement text not null default 'home' check (placement in ('home','products','directory','article')),
  country_id text references public.countries(id),
  starts_on date not null default current_date, ends_on date, active boolean not null default true,
  advertiser text, created_at timestamptz default now()
);
alter table public.advertisements enable row level security;
drop policy if exists pub_read on public.advertisements;
create policy pub_read on public.advertisements for select using (active and starts_on <= current_date and (ends_on is null or ends_on >= current_date));
drop policy if exists admin_all on public.advertisements;
create policy admin_all on public.advertisements for all using (public.is_admin()) with check (public.is_admin());
grant select on public.advertisements to anon, authenticated;
grant insert, update, delete on public.advertisements, public.sponsored_listings to authenticated;
grant select on public.sponsored_listings to anon;

create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles(id),
  subject text not null, body text not null,
  status text not null default 'open' check (status in ('open','answered','closed')),
  reply text, replied_at timestamptz, created_at timestamptz default now()
);
alter table public.support_tickets enable row level security;
drop policy if exists own_rw on public.support_tickets;
create policy own_rw on public.support_tickets for select using (user_id = auth.uid());
drop policy if exists own_insert on public.support_tickets;
create policy own_insert on public.support_tickets for insert with check (user_id = auth.uid() and status = 'open' and reply is null);
drop policy if exists admin_all on public.support_tickets;
create policy admin_all on public.support_tickets for all using (public.is_admin()) with check (public.is_admin());

-- ───────── 8. Privileges & audit ─────────
grant select, insert, update, delete on public.staff_attendance, public.staff_leave, public.staff_salaries, public.patient_messages, public.loyalty_points, public.support_tickets to authenticated;
revoke all on public.staff_attendance, public.staff_leave, public.staff_salaries, public.patient_messages, public.loyalty_points, public.appointment_messages, public.product_orders, public.support_tickets from anon;
do $$ declare t text; begin
  foreach t in array array['staff_salaries','patient_messages','loyalty_points','appointment_messages','product_orders'] loop
    execute format('drop trigger if exists audit on public.%I', t);
  end loop; end $$;
create or replace function public.audit_simple() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into audit_log (actor, action, entity, entity_id) values (auth.uid(), lower(tg_op), tg_table_name, coalesce(new.id, old.id)::text);
  return coalesce(new, old);
end $$;
create trigger audit after insert or update or delete on public.staff_salaries for each row execute function public.audit_simple();
create trigger audit after insert or update or delete on public.patient_messages for each row execute function public.audit_simple();
create trigger audit after insert or update or delete on public.product_orders for each row execute function public.audit_simple();

-- ───────── 9. Patient photo upload into the clinic's private folder: <org>/<patient>/<file> ─────────
drop policy if exists "clinical patient upload" on storage.objects;
create policy "clinical patient upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'clinical' and public.is_my_patient_record(public.try_uuid((storage.foldername(name))[2]))
    and public.try_uuid((storage.foldername(name))[1]) = public.patient_org(public.try_uuid((storage.foldername(name))[2])));

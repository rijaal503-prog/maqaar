-- Maqaar.com · Stage 6: Packages & Experiences marketplace.
-- Businesses (any workspace: clinic, beauty centre, spa, wellness, nutrition, company) create packages; Maqaar approves them;
-- customers book a time slot or buy a gift voucher; the business records payments; Maqaar's commission is taken only on recorded payments.

-- ───────── 0. workspace kinds + commission scope ─────────
do $$ declare c text; begin
  select conname into c from pg_constraint where conrelid = 'public.organizations'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%kind%';
  if c is not null then execute format('alter table public.organizations drop constraint %I', c); end if;
  select conname into c from pg_constraint where conrelid = 'public.commission_rules'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%applies_to%';
  if c is not null then execute format('alter table public.commission_rules drop constraint %I', c); end if;
end $$;
alter table public.organizations add constraint organizations_kind_check check (kind in ('practice','clinic','hospital','beauty_center','laser_center','pharmacy','spa','wellness','nutrition','company'));
alter table public.commission_rules add constraint commission_rules_applies_to_check check (applies_to in ('booking','consultation','product','package'));
-- default package commission: 10% (admins change it in Admin → Commissions, globally or per workspace)
insert into public.commission_rules (applies_to, scope, percent) select 'package', 'platform', 10
  where not exists (select 1 from public.commission_rules where applies_to = 'package' and scope = 'platform');

-- ───────── 1. categories ─────────
create table if not exists public.package_categories (
  id text primary key, name jsonb not null, sort int not null default 100, active boolean not null default true
);
alter table public.package_categories enable row level security;
drop policy if exists pub_read on public.package_categories;
create policy pub_read on public.package_categories for select using (active or public.is_admin());
drop policy if exists admin_all on public.package_categories;
create policy admin_all on public.package_categories for all using (public.is_admin()) with check (public.is_admin());
grant select on public.package_categories to anon, authenticated;
grant insert, update, delete on public.package_categories to authenticated;
insert into public.package_categories (id, name, sort) values
 ('bridal',      '{"en":"Bridal & Wedding","so":"Aroos & Meher"}', 10),
 ('couples',     '{"en":"Couples & Romantic Gifts","so":"Lammaane & Hadiyad jacayl"}', 20),
 ('occasion',    '{"en":"Birthday & Special Occasions","so":"Dhalasho & Munaasabado"}', 30),
 ('facial',      '{"en":"Facial & Skincare","so":"Wejiga & Daryeelka maqaarka"}', 40),
 ('cleansing',   '{"en":"Deep Cleansing","so":"Nadiifin qoto dheer"}', 50),
 ('acne',        '{"en":"Acne Care","so":"Daryeelka finanka"}', 60),
 ('spa',         '{"en":"Spa & Massage","so":"Spa & Duugis"}', 70),
 ('beauty',      '{"en":"Beauty & Wellness","so":"Qurux & Caafimaad"}', 80),
 ('dermatology', '{"en":"Dermatology Treatments","so":"Daaweynta maqaarka"}', 90),
 ('hair',        '{"en":"Hair & Scalp Care","so":"Daryeelka timaha & madaxa"}', 100),
 ('nutrition',   '{"en":"Nutrition & Wellness","so":"Nafaqo & Caafimaad"}', 110)
on conflict (id) do nothing;

-- ───────── 2. packages ─────────
create table if not exists public.packages (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  clinic_id uuid references public.clinics(id) on delete set null,          -- optional public business profile / location
  slug text unique not null check (slug ~ '^[a-z0-9-]{3,80}$'),
  name text not null check (length(name) between 3 and 120),
  category_id text not null references public.package_categories(id),
  short_desc text check (length(short_desc) <= 240), description text check (length(description) <= 6000),
  terms text check (length(terms) <= 3000), cancellation_policy text check (length(cancellation_policy) <= 2000),
  price numeric not null check (price > 0), promo_price numeric check (promo_price > 0),
  currency text not null default 'USD',
  duration_min int not null default 60 check (duration_min between 15 and 720),
  sessions int not null default 1 check (sessions between 1 and 100),
  country_id text references public.countries(id), city_id text references public.cities(id), address text,
  max_bookings int check (max_bookings > 0),
  available_from date, available_to date,
  cover_url text,
  status text not null default 'draft' check (status in ('draft','pending','published','rejected','suspended')),
  admin_note text, is_sample boolean not null default false,
  created_by uuid default auth.uid(), created_at timestamptz default now(), updated_at timestamptz default now(), published_at timestamptz,
  check (promo_price is null or promo_price < price),
  check (available_to is null or available_from is null or available_to >= available_from)
);
create index if not exists packages_pub on public.packages (status, category_id, city_id);
create table if not exists public.package_images (id uuid primary key default gen_random_uuid(), package_id uuid not null references public.packages(id) on delete cascade, url text not null check (url ~ '^https://'), sort int not null default 0);
create table if not exists public.package_services (id uuid primary key default gen_random_uuid(), package_id uuid not null references public.packages(id) on delete cascade, name text not null check (length(name) between 1 and 160), sort int not null default 0);
create table if not exists public.package_availability (
  id uuid primary key default gen_random_uuid(), package_id uuid not null references public.packages(id) on delete cascade,
  weekday int not null check (weekday between 0 and 6), start_time time not null, end_time time not null,
  capacity int not null default 1 check (capacity between 1 and 50), check (end_time > start_time)
);

alter table public.packages enable row level security;
alter table public.package_images enable row level security;
alter table public.package_services enable row level security;
alter table public.package_availability enable row level security;

drop policy if exists pub_read on public.packages;
create policy pub_read on public.packages for select using (status = 'published' or public.in_org(org_id) or public.is_admin());
drop policy if exists mgmt_insert on public.packages;
create policy mgmt_insert on public.packages for insert with check (public.is_mgmt(org_id) and status in ('draft','pending') and not is_sample);
drop policy if exists mgmt_update on public.packages;
create policy mgmt_update on public.packages for update using (public.is_mgmt(org_id) or public.is_admin()) with check (public.is_mgmt(org_id) or public.is_admin());

create or replace function public.pkg_org(p uuid) returns uuid language sql stable security definer set search_path = public as $$ select org_id from packages where id = p $$;
create or replace function public.pkg_visible(p uuid) returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from packages where id = p and (status = 'published' or public.in_org(org_id) or public.is_admin())) $$;
do $$ declare t text; begin foreach t in array array['package_images','package_services','package_availability'] loop
  execute format('drop policy if exists pub_read on public.%I', t);
  execute format('create policy pub_read on public.%I for select using (public.pkg_visible(package_id))', t);
  execute format('drop policy if exists mgmt_write on public.%I', t);
  execute format('create policy mgmt_write on public.%I for all using (public.is_mgmt(public.pkg_org(package_id)) or public.is_admin()) with check (public.is_mgmt(public.pkg_org(package_id)) or public.is_admin())', t);
end loop; end $$;
grant select on public.packages, public.package_images, public.package_services, public.package_availability to anon, authenticated;
grant insert, update, delete on public.packages, public.package_images, public.package_services, public.package_availability to authenticated;

-- status rules: businesses may only save drafts or submit for review; any change to a live package sends it back to review
create or replace function public.trg_package_guard() returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();
  if public.is_admin() then
    if new.status = 'published' and old.status is distinct from 'published' then new.published_at := now(); end if;
    return new;
  end if;
  if old.status = 'suspended' then raise exception 'This package is suspended. Contact Maqaar support.'; end if;
  new.org_id := old.org_id; new.is_sample := old.is_sample; new.admin_note := old.admin_note; new.published_at := old.published_at;
  if new.status not in ('draft','pending') then
    if new.status = 'published' and old.status = 'published' then new.status := 'pending';   -- edited while live → re-review
    elsif new.status = 'published' then new.status := 'pending';
    else raise exception 'not allowed'; end if;
  end if;
  return new;
end $$;
drop trigger if exists package_guard on public.packages;
create trigger package_guard before update on public.packages for each row execute function public.trg_package_guard();

-- edits to images / services / schedule of a live package also go back to review
create or replace function public.trg_package_child() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then update packages set status = 'pending' where id = coalesce(new.package_id, old.package_id) and status = 'published'; end if;
  return coalesce(new, old);
end $$;
do $$ declare t text; begin foreach t in array array['package_images','package_services','package_availability'] loop
  execute format('drop trigger if exists package_child on public.%I', t);
  execute format('create trigger package_child after insert or update or delete on public.%I for each row execute function public.trg_package_child()', t);
end loop; end $$;

-- review queue notifications (admins) and decisions (business owner)
create or replace function public.trg_package_status_notify() returns trigger language plpgsql security definer set search_path = public as $$
declare a uuid;
begin
  if new.status = old.status then return new; end if;
  if new.status = 'pending' then
    for a in select id from profiles where role = 'admin' loop perform notify(a, 'package_pending', jsonb_build_object('package', new.id, 'name', new.name)); end loop;
  elsif new.status in ('published','rejected','suspended') then
    perform notify((select owner_id from organizations where id = new.org_id), 'package_' || new.status, jsonb_build_object('package', new.id, 'name', new.name, 'note', new.admin_note));
  end if;
  return new;
end $$;
drop trigger if exists package_status_notify on public.packages;
create trigger package_status_notify after update on public.packages for each row execute function public.trg_package_status_notify();
create or replace function public.trg_package_insert_notify() returns trigger language plpgsql security definer set search_path = public as $$
declare a uuid;
begin
  if new.status = 'pending' then for a in select id from profiles where role = 'admin' loop perform notify(a, 'package_pending', jsonb_build_object('package', new.id, 'name', new.name)); end loop; end if;
  return new;
end $$;
drop trigger if exists package_insert_notify on public.packages;
create trigger package_insert_notify after insert on public.packages for each row execute function public.trg_package_insert_notify();

-- ───────── 3. promotions (admin-controlled, always labelled) ─────────
create table if not exists public.package_promotions (
  id uuid primary key default gen_random_uuid(), package_id uuid not null references public.packages(id) on delete cascade,
  placement text not null check (placement in ('featured','sponsored','homepage','category_top')),
  starts_on date not null default current_date, ends_on date, price numeric, currency text default 'USD', paid boolean not null default false,
  active boolean not null default true, created_at timestamptz default now()
);
alter table public.package_promotions enable row level security;
drop policy if exists pub_read on public.package_promotions;
create policy pub_read on public.package_promotions for select using ((active and starts_on <= current_date and (ends_on is null or ends_on >= current_date)) or public.is_admin() or public.in_org(public.pkg_org(package_id)));
drop policy if exists admin_all on public.package_promotions;
create policy admin_all on public.package_promotions for all using (public.is_admin()) with check (public.is_admin());
grant select on public.package_promotions to anon, authenticated;
grant insert, update, delete on public.package_promotions to authenticated;

-- ───────── 4. bookings ─────────
create table if not exists public.package_bookings (
  id uuid primary key default gen_random_uuid(),
  package_id uuid not null references public.packages(id), org_id uuid not null references public.organizations(id),
  customer_id uuid not null references public.profiles(id),
  customer_name text not null check (length(customer_name) between 2 and 120), customer_phone text not null check (length(customer_phone) between 6 and 30), customer_email text,
  starts_at timestamptz not null, ends_at timestamptz not null,
  status text not null default 'pending' check (status in ('pending','confirmed','completed','cancelled','refunded')),
  price numeric not null, currency text not null, voucher_id uuid, note text check (length(note) <= 1000),
  cancel_reason text, created_at timestamptz default now(), updated_at timestamptz default now()
);
create index if not exists package_bookings_slot on public.package_bookings (package_id, starts_at) where status in ('pending','confirmed');
alter table public.package_bookings enable row level security;
drop policy if exists read_own on public.package_bookings;
create policy read_own on public.package_bookings for select using (customer_id = auth.uid() or public.is_front(org_id) or public.is_fin(org_id) or public.is_admin());
drop policy if exists front_update on public.package_bookings;
create policy front_update on public.package_bookings for update using (public.is_front(org_id) or public.is_admin()) with check (public.is_front(org_id) or public.is_admin());
grant select, update on public.package_bookings to authenticated;

create or replace function public.trg_pkg_booking_guard() returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();
  -- only these fields may change from the dashboard; "refunded" is set by recording a refund
  new.package_id := old.package_id; new.org_id := old.org_id; new.customer_id := old.customer_id; new.price := old.price; new.currency := old.currency; new.voucher_id := old.voucher_id;
  new.customer_name := old.customer_name; new.customer_phone := old.customer_phone; new.customer_email := old.customer_email; new.starts_at := old.starts_at; new.ends_at := old.ends_at;
  if new.status = 'refunded' and old.status <> 'refunded' and coalesce(current_setting('maqaar.refund', true), '') <> '1' then raise exception 'Record a refund payment to mark a booking refunded'; end if;
  if old.status in ('cancelled','refunded') and new.status <> old.status and coalesce(current_setting('maqaar.refund', true), '') <> '1' then raise exception 'This booking is closed'; end if;
  if new.status = 'cancelled' and old.status <> 'cancelled' and old.voucher_id is not null then
    update gift_vouchers set status = 'active', booking_id = null where id = old.voucher_id and status = 'redeemed';   -- the gift can be used again
  end if;
  if new.status is distinct from old.status and new.status in ('confirmed','cancelled','completed') and auth.uid() is distinct from new.customer_id then
    perform notify(new.customer_id, 'package_booking_' || new.status, jsonb_build_object('booking', new.id, 'starts_at', new.starts_at));
  end if;
  return new;
end $$;
drop trigger if exists pkg_booking_guard on public.package_bookings;
create trigger pkg_booking_guard before update on public.package_bookings for each row execute function public.trg_pkg_booking_guard();

-- ───────── 5. gift vouchers ─────────
create table if not exists public.gift_vouchers (
  id uuid primary key default gen_random_uuid(),
  code text unique not null, package_id uuid not null references public.packages(id), org_id uuid not null references public.organizations(id),
  purchaser_id uuid not null references public.profiles(id),
  recipient_name text not null check (length(recipient_name) between 2 and 120), recipient_contact text not null check (length(recipient_contact) between 5 and 120),
  message text check (length(message) <= 500), deliver_on date not null default current_date,
  amount numeric not null, currency text not null,
  status text not null default 'awaiting_payment' check (status in ('awaiting_payment','active','redeemed','expired','cancelled')),
  expires_on date not null default (current_date + 365), booking_id uuid references public.package_bookings(id), created_at timestamptz default now()
);
alter table public.package_bookings drop constraint if exists package_bookings_voucher_fk;
alter table public.package_bookings add constraint package_bookings_voucher_fk foreign key (voucher_id) references public.gift_vouchers(id);
alter table public.gift_vouchers enable row level security;
drop policy if exists read_own on public.gift_vouchers;
create policy read_own on public.gift_vouchers for select using (purchaser_id = auth.uid() or public.is_front(org_id) or public.is_fin(org_id) or public.is_admin());
drop policy if exists front_cancel on public.gift_vouchers;
create policy front_cancel on public.gift_vouchers for update using (public.is_mgmt(org_id) or public.is_admin()) with check ((public.is_mgmt(org_id) or public.is_admin()) and status in ('cancelled','expired'));
grant select, update on public.gift_vouchers to authenticated;

-- ───────── 6. payments (append-only, recorded by the business) + commissions ─────────
create table if not exists public.package_payments (
  id uuid primary key default gen_random_uuid(), org_id uuid not null references public.organizations(id),
  booking_id uuid references public.package_bookings(id), voucher_id uuid references public.gift_vouchers(id),
  amount numeric not null check (amount > 0), currency text not null, method text not null,
  kind text not null default 'payment' check (kind in ('payment','refund')),
  note text, recorded_by uuid not null default auth.uid(), created_at timestamptz default now(),
  check ((booking_id is null) <> (voucher_id is null))
);
alter table public.package_payments enable row level security;
drop policy if exists fin_read on public.package_payments;
create policy fin_read on public.package_payments for select using (public.is_fin(org_id) or public.is_front(org_id) or public.is_admin()
  or exists (select 1 from public.package_bookings b where b.id = booking_id and b.customer_id = auth.uid())
  or exists (select 1 from public.gift_vouchers v where v.id = voucher_id and v.purchaser_id = auth.uid()));
drop policy if exists fin_insert on public.package_payments;
create policy fin_insert on public.package_payments for insert with check (
  (public.is_fin(org_id) or public.is_front(org_id)) and recorded_by = auth.uid() and
  ((booking_id is not null and exists (select 1 from public.package_bookings b where b.id = booking_id and b.org_id = package_payments.org_id))
   or (voucher_id is not null and exists (select 1 from public.gift_vouchers v where v.id = voucher_id and v.org_id = package_payments.org_id))));
grant select, insert on public.package_payments to authenticated;

create table if not exists public.package_commissions (
  id uuid primary key default gen_random_uuid(), payment_id uuid not null unique references public.package_payments(id),
  org_id uuid not null references public.organizations(id), rule_id uuid references public.commission_rules(id),
  base_amount numeric not null, percent numeric not null, amount numeric not null, currency text not null,
  status text not null default 'due' check (status in ('due','invoiced','paid','waived')), created_at timestamptz default now()
);
alter table public.package_commissions enable row level security;
drop policy if exists org_read on public.package_commissions;
create policy org_read on public.package_commissions for select using (public.is_fin(org_id) or public.is_mgmt(org_id) or public.is_admin());
drop policy if exists admin_update on public.package_commissions;
create policy admin_update on public.package_commissions for update using (public.is_admin()) with check (public.is_admin());
grant select, update on public.package_commissions to authenticated;

create or replace function public.trg_package_payment() returns trigger language plpgsql security definer set search_path = public as $$
declare r commission_rules; paid numeric; b package_bookings; v gift_vouchers;
begin
  if new.booking_id is not null then select * into b from package_bookings where id = new.booking_id; end if;
  if new.voucher_id is not null then select * into v from gift_vouchers where id = new.voucher_id; end if;
  if new.kind = 'payment' then
    if v.id is not null and v.status = 'awaiting_payment' then
      update gift_vouchers set status = 'active' where id = v.id;
      perform notify(v.purchaser_id, 'voucher_active', jsonb_build_object('voucher', v.id, 'code', v.code));
    end if;
    if b.id is not null and b.status = 'pending' then perform set_config('maqaar.refund', '1', true); update package_bookings set status = 'confirmed' where id = b.id; perform set_config('maqaar.refund', '', true); end if;
  else
    -- a refund can never exceed what was paid
    select coalesce(sum(case when kind = 'payment' then amount else -amount end), 0) into paid from package_payments
      where (booking_id = new.booking_id or voucher_id = new.voucher_id) and id <> new.id;
    if new.amount > paid then raise exception 'Refund is larger than the amount paid'; end if;
    perform set_config('maqaar.refund', '1', true);
    if b.id is not null then update package_bookings set status = 'refunded' where id = b.id; end if;
    if v.id is not null and v.status in ('active','awaiting_payment') then update gift_vouchers set status = 'cancelled' where id = v.id; end if;
    perform set_config('maqaar.refund', '', true);
  end if;
  -- commission: workspace rule first, then platform rule; a refund reverses it proportionally
  select * into r from commission_rules where applies_to = 'package' and active and scope = 'organization' and scope_ref = new.org_id::text order by created_at desc limit 1;
  if r.id is null then select * into r from commission_rules where applies_to = 'package' and active and scope = 'platform' order by created_at desc limit 1; end if;
  if r.id is not null and r.percent > 0 then
    insert into package_commissions (payment_id, org_id, rule_id, base_amount, percent, amount, currency)
    values (new.id, new.org_id, r.id, case when new.kind = 'payment' then new.amount else -new.amount end, r.percent,
            round((case when new.kind = 'payment' then new.amount else -new.amount end) * r.percent / 100, 2), new.currency);
  end if;
  perform notify((select owner_id from organizations where id = new.org_id), case when new.kind = 'payment' then 'payment_received' else 'refund_recorded' end, jsonb_build_object('amount', new.amount, 'currency', new.currency));
  return new;
end $$;
drop trigger if exists package_payment on public.package_payments;
create trigger package_payment after insert on public.package_payments for each row execute function public.trg_package_payment();

-- ───────── 7. reviews ─────────
create table if not exists public.package_reviews (
  id uuid primary key default gen_random_uuid(), booking_id uuid unique not null references public.package_bookings(id),
  package_id uuid not null references public.packages(id), customer_id uuid not null default auth.uid() references public.profiles(id),
  rating int not null check (rating between 1 and 5), body text check (length(body) <= 1500), reply text check (length(reply) <= 1500),
  status text not null default 'pending' check (status in ('pending','published','hidden')), created_at timestamptz default now()
);
alter table public.package_reviews enable row level security;
drop policy if exists pub_read on public.package_reviews;
create policy pub_read on public.package_reviews for select using (status = 'published' or customer_id = auth.uid() or public.in_org(public.pkg_org(package_id)) or public.is_admin());
drop policy if exists own_insert on public.package_reviews;
create policy own_insert on public.package_reviews for insert with check (customer_id = auth.uid() and status = 'pending'
  and exists (select 1 from public.package_bookings b where b.id = booking_id and b.customer_id = auth.uid() and b.status = 'completed' and b.package_id = package_reviews.package_id));
drop policy if exists admin_mod on public.package_reviews;
create policy admin_mod on public.package_reviews for update using (public.is_admin()) with check (public.is_admin());
grant select, insert, update on public.package_reviews to authenticated;
grant select on public.package_reviews to anon;
create or replace function public.reply_package_review(p_review uuid, p_reply text) returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_mgmt((select pkg_org(package_id) from package_reviews where id = p_review)) then raise exception 'not allowed'; end if;
  update package_reviews set reply = nullif(left(trim(p_reply), 1500), '') where id = p_review;
end $$;
create or replace function public.trg_pkg_review_notify() returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform notify((select o.owner_id from packages p join organizations o on o.id = p.org_id where p.id = new.package_id), 'new_review', jsonb_build_object('rating', new.rating));
  return new;
end $$;
drop trigger if exists pkg_review_notify on public.package_reviews;
create trigger pkg_review_notify after insert on public.package_reviews for each row execute function public.trg_pkg_review_notify();

-- ───────── 8. public cards view (published packages + business + rating + promotion) ─────────
create or replace view public.package_cards as
select p.id, p.slug, p.name, p.category_id, p.short_desc, p.price, p.promo_price, p.currency, p.duration_min, p.sessions,
       p.country_id, p.city_id, p.address, p.cover_url, p.published_at, p.is_sample, p.org_id,
       coalesce(c.name, o.name) as business_name, c.slug as clinic_slug, coalesce(c.verification, 'unverified') as verification, c.logo_url as business_logo,
       (select round(avg(r.rating)::numeric, 1) from package_reviews r where r.package_id = p.id and r.status = 'published') as rating,
       (select count(*) from package_reviews r where r.package_id = p.id and r.status = 'published') as review_count,
       (select count(*) from package_bookings b where b.package_id = p.id and b.status in ('confirmed','completed')) as bookings,
       (select array_agg(distinct pr.placement) from package_promotions pr where pr.package_id = p.id and pr.active and pr.starts_on <= current_date and (pr.ends_on is null or pr.ends_on >= current_date)) as promos
from packages p join organizations o on o.id = p.org_id left join clinics c on c.id = p.clinic_id and c.status = 'published'
where p.status = 'published' and o.status = 'active';
grant select on public.package_cards to anon, authenticated;

-- ───────── 9. booking, gifts, lookups ─────────
create or replace function public.package_busy(p_package uuid, p_from date, p_to date) returns table (starts_at timestamptz)
language sql stable security definer set search_path = public as $$
  select b.starts_at from package_bookings b
  where b.package_id = p_package and b.status in ('pending','confirmed') and b.starts_at >= (p_from::timestamp at time zone 'Africa/Nairobi') and b.starts_at < ((p_to + 1)::timestamp at time zone 'Africa/Nairobi')
  group by b.starts_at
  having count(*) >= coalesce((select max(a.capacity) from package_availability a where a.package_id = p_package and a.weekday = extract(dow from b.starts_at at time zone 'Africa/Nairobi')), 1)
$$;

create or replace function public.book_package(p_package uuid, p_starts timestamptz, p_name text, p_phone text, p_email text default null, p_note text default null, p_voucher text default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare p packages; loc timestamp; a package_availability; n int; bid uuid; v gift_vouchers; amt numeric;
begin
  if auth.uid() is null then raise exception 'Please sign in to book'; end if;
  select * into p from packages where id = p_package and status = 'published';
  if p.id is null then raise exception 'This package is not available'; end if;
  if p.is_sample then raise exception 'This is a sample package and cannot be booked'; end if;
  if p_starts < now() + interval '30 minutes' then raise exception 'Choose a later time'; end if;
  loc := p_starts at time zone 'Africa/Nairobi';
  if (p.available_from is not null and loc::date < p.available_from) or (p.available_to is not null and loc::date > p.available_to) then raise exception 'This date is outside the package dates'; end if;
  select * into a from package_availability where package_id = p.id and weekday = extract(dow from loc)
    and loc::time >= start_time and loc::time + make_interval(mins => p.duration_min) <= end_time
    and (extract(epoch from (loc::time - start_time))::int / 60) % p.duration_min = 0 limit 1;
  if a.id is null then raise exception 'This time is not available'; end if;
  perform pg_advisory_xact_lock(hashtext(p.id::text || p_starts::text));
  select count(*) into n from package_bookings where package_id = p.id and starts_at = p_starts and status in ('pending','confirmed');
  if n >= a.capacity then raise exception 'This time was just booked. Please choose another.'; end if;
  if p.max_bookings is not null and (select count(*) from package_bookings where package_id = p.id and status in ('pending','confirmed','completed')) >= p.max_bookings then raise exception 'This package is fully booked'; end if;
  amt := coalesce(p.promo_price, p.price);
  if nullif(trim(p_voucher), '') is not null then
    select * into v from gift_vouchers where code = upper(trim(p_voucher)) for update;
    if v.id is null or v.package_id <> p.id then raise exception 'This gift code is not valid for this package'; end if;
    if v.status <> 'active' or v.expires_on < current_date then raise exception 'This gift code is not active'; end if;
    amt := 0;
  end if;
  insert into package_bookings (package_id, org_id, customer_id, customer_name, customer_phone, customer_email, starts_at, ends_at, price, currency, voucher_id, note)
  values (p.id, p.org_id, auth.uid(), trim(p_name), trim(p_phone), nullif(trim(p_email), ''), p_starts, p_starts + make_interval(mins => p.duration_min), amt, p.currency, v.id, left(p_note, 1000))
  returning id into bid;
  if v.id is not null then update gift_vouchers set status = 'redeemed', booking_id = bid where id = v.id; end if;
  perform notify((select owner_id from organizations where id = p.org_id), 'package_booking', jsonb_build_object('booking', bid, 'name', p.name, 'starts_at', p_starts));
  return bid;
end $$;

create or replace function public.cancel_my_package_booking(p_booking uuid, p_reason text default null) returns void language plpgsql security definer set search_path = public as $$
declare b package_bookings;
begin
  select * into b from package_bookings where id = p_booking and customer_id = auth.uid();
  if b.id is null then raise exception 'not found'; end if;
  if b.status not in ('pending','confirmed') or b.starts_at < now() then raise exception 'This booking can no longer be cancelled here'; end if;
  update package_bookings set status = 'cancelled', cancel_reason = left(p_reason, 500) where id = b.id;
  perform notify((select owner_id from organizations where id = b.org_id), 'package_booking_cancelled', jsonb_build_object('booking', b.id, 'starts_at', b.starts_at));
end $$;

create or replace function public.buy_gift(p_package uuid, p_recipient text, p_contact text, p_message text default null, p_deliver date default null) returns text
language plpgsql security definer set search_path = public as $$
declare p packages; c text;
begin
  if auth.uid() is null then raise exception 'Please sign in'; end if;
  select * into p from packages where id = p_package and status = 'published';
  if p.id is null or p.is_sample then raise exception 'This package is not available'; end if;
  loop
    c := 'MQ-' || upper(substr(translate(md5(random()::text || clock_timestamp()::text), '01', ''), 1, 8));
    exit when length(c) = 11 and not exists (select 1 from gift_vouchers where code = c);
  end loop;
  insert into gift_vouchers (code, package_id, org_id, purchaser_id, recipient_name, recipient_contact, message, deliver_on, amount, currency)
  values (c, p.id, p.org_id, auth.uid(), trim(p_recipient), trim(p_contact), left(p_message, 500), coalesce(p_deliver, current_date), coalesce(p.promo_price, p.price), p.currency);
  perform notify((select owner_id from organizations where id = p.org_id), 'voucher_ordered', jsonb_build_object('code', c, 'name', p.name));
  return c;
end $$;

-- recipients open a voucher with its code (no account needed to see it)
create or replace function public.voucher_lookup(p_code text) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('code', v.code, 'status', case when v.status = 'active' and v.expires_on < current_date then 'expired' else v.status end,
    'recipient', v.recipient_name, 'message', v.message, 'expires_on', v.expires_on, 'deliver_on', v.deliver_on,
    'package', p.name, 'slug', p.slug, 'business', (select business_name from package_cards pc where pc.id = p.id))
  from gift_vouchers v join packages p on p.id = v.package_id where v.code = upper(trim(p_code))
$$;

-- business / platform finance
create or replace function public.package_finance(p_org uuid, p_from date, p_to date) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare orgs uuid[];
begin
  if p_org is null then if not public.is_admin() then raise exception 'admin only'; end if; select array_agg(id) into orgs from organizations;
  else if not (public.is_mgmt(p_org) or public.is_fin(p_org) or public.is_admin()) then raise exception 'not allowed'; end if; orgs := array[p_org]; end if;
  return jsonb_build_object(
    'sales', (select coalesce(sum(case when kind = 'payment' then amount else -amount end), 0) from package_payments where org_id = any(orgs) and created_at::date between p_from and p_to),
    'refunds', (select coalesce(sum(amount), 0) from package_payments where org_id = any(orgs) and kind = 'refund' and created_at::date between p_from and p_to),
    'bookings', (select count(*) from package_bookings where org_id = any(orgs) and created_at::date between p_from and p_to),
    'completed', (select count(*) from package_bookings where org_id = any(orgs) and status = 'completed' and created_at::date between p_from and p_to),
    'cancelled', (select count(*) from package_bookings where org_id = any(orgs) and status in ('cancelled','refunded') and created_at::date between p_from and p_to),
    'vouchers', (select count(*) from gift_vouchers where org_id = any(orgs) and status in ('active','redeemed') and created_at::date between p_from and p_to),
    'commission', (select coalesce(sum(amount), 0) from package_commissions where org_id = any(orgs) and status <> 'waived' and created_at::date between p_from and p_to),
    'outstanding', (select coalesce(sum(amount), 0) from package_commissions where org_id = any(orgs) and status in ('due','invoiced')),
    'by_package', (select coalesce(jsonb_agg(x order by x.sales desc), '[]') from (
        select p.name, count(distinct b.id) as bookings, coalesce(sum(case when pp.kind = 'payment' then pp.amount when pp.kind = 'refund' then -pp.amount else 0 end), 0) as sales
        from packages p left join package_bookings b on b.package_id = p.id and b.created_at::date between p_from and p_to
        left join package_payments pp on pp.booking_id = b.id
        where p.org_id = any(orgs) group by p.id, p.name) x),
    'by_org', case when p_org is null then (select coalesce(jsonb_agg(y order by y.sales desc), '[]') from (
        select o.name, coalesce(sum(case when pp.kind = 'payment' then pp.amount else -pp.amount end), 0) as sales,
          coalesce((select sum(amount) from package_commissions pc where pc.org_id = o.id and pc.status <> 'waived' and pc.created_at::date between p_from and p_to), 0) as commission
        from organizations o join package_payments pp on pp.org_id = o.id and pp.created_at::date between p_from and p_to group by o.id, o.name) y) else null end
  );
end $$;

revoke execute on function public.book_package(uuid, timestamptz, text, text, text, text, text), public.cancel_my_package_booking(uuid, text), public.buy_gift(uuid, text, text, text, date),
  public.package_finance(uuid, date, date), public.reply_package_review(uuid, text) from public, anon;
grant execute on function public.book_package(uuid, timestamptz, text, text, text, text, text), public.cancel_my_package_booking(uuid, text), public.buy_gift(uuid, text, text, text, date),
  public.package_finance(uuid, date, date), public.reply_package_review(uuid, text) to authenticated;
grant execute on function public.package_busy(uuid, date, date), public.voucher_lookup(text) to anon, authenticated;
revoke execute on function public.pkg_org(uuid), public.pkg_visible(uuid) from public;
grant execute on function public.pkg_org(uuid), public.pkg_visible(uuid) to anon, authenticated;

drop policy if exists mgmt_delete on public.packages;
create policy mgmt_delete on public.packages for delete using ((public.is_mgmt(org_id) and not exists (select 1 from public.package_bookings b where b.package_id = packages.id)) or public.is_admin());

-- audit trail for money
drop trigger if exists audit_pkg_payments on public.package_payments;
do $$ begin if exists (select 1 from pg_proc where proname = 'audit_simple') then
  execute 'create trigger audit_pkg_payments after insert on public.package_payments for each row execute function public.audit_simple()';
end if; end $$;

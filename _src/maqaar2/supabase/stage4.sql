-- Maqaar.com · Stage 4: profile views, notification centre (triggers + preferences + announcements), provider analytics.

-- ───────── 1. Profile views: one per visitor per profile per day (duplicates ignored) ─────────
create table if not exists public.profile_views (
  id bigserial primary key,
  doctor_id uuid references public.doctors(id) on delete cascade,
  clinic_id uuid references public.clinics(id) on delete cascade,
  visitor text not null, day date not null default (now() at time zone 'Africa/Nairobi')::date,
  check ((doctor_id is null) <> (clinic_id is null))
);
create unique index if not exists profile_views_once on public.profile_views (coalesce(doctor_id, clinic_id), visitor, day);
create index if not exists profile_views_doc on public.profile_views (doctor_id, day);
create index if not exists profile_views_cl on public.profile_views (clinic_id, day);
alter table public.profile_views enable row level security;
drop policy if exists owner_read on public.profile_views;
create policy owner_read on public.profile_views for select using (
  (doctor_id is not null and exists (select 1 from public.doctors d where d.id = doctor_id and d.user_id = auth.uid()))
  or (clinic_id is not null and exists (select 1 from public.clinics c where c.id = clinic_id and (c.owner_id = auth.uid() or (c.org_id is not null and public.is_mgmt(c.org_id)))))
  or public.is_admin());
grant select on public.profile_views to authenticated;

-- the provider's own visits are not counted; only published profiles are counted
create or replace function public.log_view(p_doctor uuid, p_clinic uuid, p_visitor text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_visitor is null or length(p_visitor) < 8 or length(p_visitor) > 64 then return; end if;
  if p_doctor is not null and exists (select 1 from doctors where id = p_doctor and status = 'published' and user_id is distinct from auth.uid()) then
    insert into profile_views (doctor_id, visitor) values (p_doctor, p_visitor) on conflict do nothing;
  elsif p_clinic is not null and exists (select 1 from clinics where id = p_clinic and status = 'published' and owner_id is distinct from auth.uid()) then
    insert into profile_views (clinic_id, visitor) values (p_clinic, p_visitor) on conflict do nothing;
  end if;
end $$;
revoke execute on function public.log_view(uuid, uuid, text) from public;
grant execute on function public.log_view(uuid, uuid, text) to anon, authenticated;

-- ───────── 2. Notification centre ─────────
alter table public.profiles add column if not exists notify_off text[] not null default '{}';   -- kinds the user muted
create index if not exists notifications_user on public.notifications (user_id, created_at desc);

create or replace function public.notify(p_user uuid, p_kind text, p_payload jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_user is null then return; end if;
  if exists (select 1 from profiles where id = p_user and p_kind = any(notify_off)) then return; end if;
  insert into notifications (user_id, kind, payload) values (p_user, p_kind, coalesce(p_payload, '{}'));
end $$;
revoke execute on function public.notify(uuid, text, jsonb) from public, anon, authenticated;

create or replace function public.provider_user(p_doctor uuid, p_clinic uuid) returns uuid language sql stable security definer set search_path = public as $$
  select coalesce((select user_id from doctors where id = p_doctor), (select owner_id from clinics where id = p_clinic))
$$;
revoke execute on function public.provider_user(uuid, uuid) from public, anon, authenticated;

-- appointments: cancellation → doctor; confirmation / cancellation by clinic → patient
create or replace function public.trg_appt_notify() returns trigger language plpgsql security definer set search_path = public as $$
declare doc uuid := coalesce(new.doctor_user_id, (select user_id from doctors where id = new.doctor_id));
begin
  if tg_op = 'INSERT' then
    if new.source is distinct from 'online' and doc is distinct from auth.uid() then   -- online bookings are announced by book_appointment
      perform notify(doc, 'new_booking', jsonb_build_object('appointment', new.id, 'starts_at', new.starts_at));
    end if;
    return new;
  end if;
  if new.status is distinct from old.status then
    if new.status = 'cancelled' then
      if auth.uid() is distinct from doc then perform notify(doc, 'appointment_cancelled', jsonb_build_object('appointment', new.id, 'starts_at', new.starts_at)); end if;
      if auth.uid() is distinct from new.patient_id then perform notify(new.patient_id, 'appointment_cancelled', jsonb_build_object('appointment', new.id, 'starts_at', new.starts_at)); end if;
    elsif new.status = 'confirmed' then
      perform notify(new.patient_id, 'appointment_confirmed', jsonb_build_object('appointment', new.id, 'starts_at', new.starts_at));
    end if;
  end if;
  return new;
end $$;
drop trigger if exists appt_notify on public.appointments;
create trigger appt_notify after insert or update of status on public.appointments for each row execute function public.trg_appt_notify();

-- reviews: new review (awaiting moderation) and published → provider
create or replace function public.trg_review_notify() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' or (new.status = 'published' and old.status is distinct from 'published') then
    perform notify(provider_user(new.doctor_id, new.clinic_id), case when new.status = 'published' then 'review_published' else 'new_review' end, jsonb_build_object('review', new.id, 'rating', new.rating));
  end if;
  return new;
end $$;
drop trigger if exists review_notify on public.reviews;
create trigger review_notify after insert or update of status on public.reviews for each row execute function public.trg_review_notify();

-- payments → workspace owner; commissions → workspace owner (transparent statement)
create or replace function public.trg_payment_notify() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'paid' and new.kind = 'payment' and new.org_id is not null then
    perform notify((select owner_id from organizations where id = new.org_id), 'payment_received', jsonb_build_object('payment', new.id, 'amount', new.amount, 'currency', new.currency));
  end if;
  return new;
end $$;
drop trigger if exists payment_notify on public.payments;
create trigger payment_notify after insert on public.payments for each row execute function public.trg_payment_notify();

create or replace function public.trg_commission_notify() returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform notify((select owner_id from organizations where id = new.org_id), 'commission_recorded', jsonb_build_object('commission', new.id, 'amount', new.amount, 'percent', new.percent, 'currency', new.currency));
  return new;
end $$;
drop trigger if exists commission_notify on public.commissions;
create trigger commission_notify after insert on public.commissions for each row execute function public.trg_commission_notify();

-- verification decisions → provider
create or replace function public.trg_verif_notify() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status is distinct from old.status and new.status in ('approved','rejected') then
    perform notify(provider_user(new.doctor_id, new.clinic_id), 'verification_' || new.status, jsonb_build_object('note', new.admin_note));
  end if;
  return new;
end $$;
drop trigger if exists verif_notify on public.verification_requests;
create trigger verif_notify after update of status on public.verification_requests for each row execute function public.trg_verif_notify();

-- phone / WhatsApp taps → "new patient inquiry", at most one notification per provider per hour
create or replace function public.trg_inquiry_notify() returns trigger language plpgsql security definer set search_path = public as $$
declare u uuid := provider_user(new.doctor_id, new.clinic_id);
begin
  if u is not null and not exists (select 1 from notifications where user_id = u and kind = 'inquiry' and created_at > now() - interval '1 hour') then
    perform notify(u, 'inquiry', jsonb_build_object('via', new.kind));
  end if;
  return new;
end $$;
drop trigger if exists inquiry_notify on public.contact_clicks;
create trigger inquiry_notify after insert on public.contact_clicks for each row execute function public.trg_inquiry_notify();

-- profile-view milestones
create or replace function public.trg_view_milestone() returns trigger language plpgsql security definer set search_path = public as $$
declare n bigint;
begin
  select count(*) into n from profile_views where coalesce(doctor_id, clinic_id) = coalesce(new.doctor_id, new.clinic_id);
  if n in (10, 50, 100, 250, 500, 1000, 2500, 5000, 10000) then
    perform notify(provider_user(new.doctor_id, new.clinic_id), 'views_milestone', jsonb_build_object('views', n));
  end if;
  return new;
end $$;
drop trigger if exists view_milestone on public.profile_views;
create trigger view_milestone after insert on public.profile_views for each row execute function public.trg_view_milestone();

-- platform announcements (admin only)
create or replace function public.announce(p_title text, p_body text, p_role text default null) returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not public.is_admin() then raise exception 'admin only'; end if;
  if coalesce(trim(p_title), '') = '' then raise exception 'title required'; end if;
  insert into notifications (user_id, kind, payload)
    select id, 'announcement', jsonb_build_object('title', left(p_title, 140), 'body', left(coalesce(p_body, ''), 1000)) from profiles
    where (p_role is null or role = p_role) and not ('announcement' = any(notify_off));
  get diagnostics n = row_count;
  insert into audit_log (actor, action, entity, data) values (auth.uid(), 'announce', 'notifications', jsonb_build_object('title', p_title, 'role', p_role, 'sent', n));
  return n;
end $$;
revoke execute on function public.announce(text, text, text) from public, anon;
grant execute on function public.announce(text, text, text) to authenticated;

-- users may only mark their notifications read (not forge new ones)
drop policy if exists own_all on public.notifications;
drop policy if exists own_read on public.notifications;
create policy own_read on public.notifications for select using (user_id = auth.uid());
drop policy if exists own_update on public.notifications;
create policy own_update on public.notifications for update using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists own_delete on public.notifications;
create policy own_delete on public.notifications for delete using (user_id = auth.uid());
revoke insert on public.notifications from anon, authenticated;
grant select, update, delete on public.notifications to authenticated;

-- ───────── 3. Provider analytics (the caller's own profile + workspaces they own) ─────────
create or replace function public.provider_analytics(p_from date, p_to date) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid(); docs uuid[]; cls uuid[]; orgs uuid[];
begin
  if uid is null then raise exception 'sign in'; end if;
  select coalesce(array_agg(id), '{}') into docs from doctors where user_id = uid;
  select coalesce(array_agg(id), '{}') into cls from clinics where owner_id = uid;
  select coalesce(array_agg(id), '{}') into orgs from organizations where owner_id = uid;
  return jsonb_build_object(
    'views', (select count(*) from profile_views where (doctor_id = any(docs) or clinic_id = any(cls)) and day between p_from and p_to),
    'calls', (select count(*) from contact_clicks where (doctor_id = any(docs) or clinic_id = any(cls)) and kind = 'call' and (at at time zone 'Africa/Nairobi')::date between p_from and p_to),
    'whatsapp', (select count(*) from contact_clicks where (doctor_id = any(docs) or clinic_id = any(cls)) and kind = 'whatsapp' and (at at time zone 'Africa/Nairobi')::date between p_from and p_to),
    'appointments', (select coalesce(jsonb_object_agg(status, n), '{}') from (select status, count(*) n from appointments
        where (doctor_id = any(docs) or doctor_user_id = uid or org_id = any(orgs)) and (created_at at time zone 'Africa/Nairobi')::date between p_from and p_to group by status) x),
    'rating', (select jsonb_build_object('avg', round(avg(rating)::numeric, 2), 'count', count(*)) from reviews where (doctor_id = any(docs) or clinic_id = any(cls)) and status = 'published'),
    'gross', (select coalesce(sum(case when kind = 'payment' then amount else -amount end), 0) from payments where org_id = any(orgs) and status = 'paid' and (created_at at time zone 'Africa/Nairobi')::date between p_from and p_to),
    'commission', (select coalesce(sum(amount), 0) from commissions where org_id = any(orgs) and status <> 'waived' and (created_at at time zone 'Africa/Nairobi')::date between p_from and p_to),
    'gross_total', (select coalesce(sum(case when kind = 'payment' then amount else -amount end), 0) from payments where org_id = any(orgs) and status = 'paid'),
    'commission_total', (select coalesce(sum(amount), 0) from commissions where org_id = any(orgs) and status <> 'waived'),
    'currency', (select currency from organizations where id = any(orgs) order by created_at limit 1),
    'daily', (select coalesce(jsonb_agg(jsonb_build_object('day', d, 'views', v, 'calls', c, 'whatsapp', w, 'bookings', b, 'revenue', r) order by d), '[]') from (
        select g::date d,
          (select count(*) from profile_views where (doctor_id = any(docs) or clinic_id = any(cls)) and day = g::date) v,
          (select count(*) from contact_clicks where (doctor_id = any(docs) or clinic_id = any(cls)) and kind = 'call' and (at at time zone 'Africa/Nairobi')::date = g::date) c,
          (select count(*) from contact_clicks where (doctor_id = any(docs) or clinic_id = any(cls)) and kind = 'whatsapp' and (at at time zone 'Africa/Nairobi')::date = g::date) w,
          (select count(*) from appointments where (doctor_id = any(docs) or doctor_user_id = uid or org_id = any(orgs)) and (created_at at time zone 'Africa/Nairobi')::date = g::date) b,
          (select coalesce(sum(case when kind = 'payment' then amount else -amount end), 0) from payments where org_id = any(orgs) and status = 'paid' and (created_at at time zone 'Africa/Nairobi')::date = g::date) r
        from generate_series(p_from, least(p_to, p_from + 366), interval '1 day') g) x)
  );
end $$;
revoke execute on function public.provider_analytics(date, date) from public, anon;
grant execute on function public.provider_analytics(date, date) to authenticated;

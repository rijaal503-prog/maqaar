-- Maqaar.com · Stage 3: doctor contact numbers + contact-click counts for providers.
alter table public.doctors add column if not exists phone text;
alter table public.doctors add column if not exists whatsapp text;
alter table public.clinics add column if not exists whatsapp text;

-- Anyone can record that they tapped "Call" / "WhatsApp" on a public profile; only the provider (or its workspace managers) can read the counts.
create table if not exists public.contact_clicks (
  id bigserial primary key,
  doctor_id uuid references public.doctors(id) on delete cascade,
  clinic_id uuid references public.clinics(id) on delete cascade,
  kind text not null check (kind in ('call','whatsapp')),
  at timestamptz not null default now(),
  check ((doctor_id is null) <> (clinic_id is null))
);
create index if not exists contact_clicks_doc on public.contact_clicks (doctor_id, at);
create index if not exists contact_clicks_cl on public.contact_clicks (clinic_id, at);
alter table public.contact_clicks enable row level security;
drop policy if exists anyone_log on public.contact_clicks;
create policy anyone_log on public.contact_clicks for insert with check (
  at > now() - interval '1 minute' and
  ((doctor_id is not null and exists (select 1 from public.doctors d where d.id = doctor_id and d.status = 'published'))
   or (clinic_id is not null and exists (select 1 from public.clinics c where c.id = clinic_id and c.status = 'published'))));
drop policy if exists owner_read on public.contact_clicks;
create policy owner_read on public.contact_clicks for select using (
  (doctor_id is not null and exists (select 1 from public.doctors d where d.id = doctor_id and d.user_id = auth.uid()))
  or (clinic_id is not null and exists (select 1 from public.clinics c where c.id = clinic_id and (c.owner_id = auth.uid() or (c.org_id is not null and public.is_mgmt(c.org_id)))))
  or public.is_admin());
grant insert on public.contact_clicks to anon, authenticated;
grant select on public.contact_clicks to authenticated;
grant usage on sequence public.contact_clicks_id_seq to anon, authenticated;

-- doctors use column grants (license_number stays private); the contact numbers the doctor enters are public.
grant select (phone, whatsapp) on public.doctors to anon, authenticated;
grant update (phone, whatsapp) on public.doctors to authenticated;
grant insert (phone, whatsapp) on public.doctors to authenticated;

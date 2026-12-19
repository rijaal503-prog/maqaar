-- Accounts: sign-up may request 'doctor' or 'clinic' (no special rights by itself); 'admin' is never self-assigned.
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, role, preferred_lang)
  values (new.id, new.raw_user_meta_data->>'full_name',
          case when new.raw_user_meta_data->>'role' in ('doctor','clinic') then new.raw_user_meta_data->>'role' else 'patient' end,
          coalesce(new.raw_user_meta_data->>'lang','en'));
  return new;
end $$;

-- Providers create drafts; only admins publish or verify.
drop policy if exists own_insert on public.doctors;
create policy own_insert on public.doctors for insert with check (user_id = auth.uid() and verification = 'unverified' and premium = false and status = 'draft');
drop policy if exists own_update on public.doctors;
create policy own_update on public.doctors for update using (user_id = auth.uid())
  with check (user_id = auth.uid()
    and verification = (select d.verification from public.doctors d where d.id = doctors.id)
    and premium = (select d.premium from public.doctors d where d.id = doctors.id)
    and status = (select d.status from public.doctors d where d.id = doctors.id));
drop policy if exists own_insert on public.clinics;
create policy own_insert on public.clinics for insert with check (owner_id = auth.uid() and verification = 'unverified' and premium = false and status = 'draft');
drop policy if exists own_update on public.clinics;
create policy own_update on public.clinics for update using (owner_id = auth.uid())
  with check (owner_id = auth.uid()
    and verification = (select c.verification from public.clinics c where c.id = clinics.id)
    and premium = (select c.premium from public.clinics c where c.id = clinics.id)
    and status = (select c.status from public.clinics c where c.id = clinics.id));
-- Mark a provider "pending" when it submits documents (done by a trusted function, not by the client).
create or replace function public.submit_verification(p_doctor uuid, p_clinic uuid, p_docs jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare rid uuid; d jsonb;
begin
  if p_doctor is not null and not public.owns_doctor(p_doctor) then raise exception 'not owner'; end if;
  if p_clinic is not null and not public.owns_clinic(p_clinic) then raise exception 'not owner'; end if;
  if p_doctor is null and p_clinic is null then raise exception 'nothing to verify'; end if;
  insert into verification_requests (doctor_id, clinic_id, submitted_by) values (p_doctor, p_clinic, auth.uid()) returning id into rid;
  for d in select * from jsonb_array_elements(coalesce(p_docs,'[]'::jsonb)) loop
    if split_part(d->>'path','/',1) <> auth.uid()::text then raise exception 'bad path'; end if;
    insert into verification_documents (request_id, kind, storage_path) values (rid, d->>'kind', d->>'path');
  end loop;
  update doctors set verification = 'pending' where id = p_doctor and verification in ('unverified','rejected');
  update clinics set verification = 'pending' where id = p_clinic and verification in ('unverified','rejected');
  return rid;
end $$;
-- Admin decision in one step: verify + publish, or reject.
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
  else
    update doctors set verification = 'rejected' where id = r.doctor_id;
    update clinics set verification = 'rejected' where id = r.clinic_id;
  end if;
  insert into audit_log (actor, action, entity, entity_id, data) values (auth.uid(), case when p_approve then 'verify' else 'reject' end, 'verification_request', p_request::text, jsonb_build_object('note', p_note));
end $$;
revoke execute on function public.submit_verification(uuid, uuid, jsonb), public.decide_verification(uuid, boolean, text) from anon, public;
grant execute on function public.submit_verification(uuid, uuid, jsonb), public.decide_verification(uuid, boolean, text) to authenticated;

-- Private bucket for licence / registration documents
insert into storage.buckets (id, name, public, file_size_limit) values ('verification', 'verification', false, 10485760) on conflict (id) do nothing;
drop policy if exists "verification own upload" on storage.objects;
create policy "verification own upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'verification' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "verification own or admin read" on storage.objects;
create policy "verification own or admin read" on storage.objects for select to authenticated
  using (bucket_id = 'verification' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

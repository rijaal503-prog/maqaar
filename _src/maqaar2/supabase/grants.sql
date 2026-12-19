-- Table privileges (new Supabase projects don't grant these automatically). RLS still decides which ROWS are visible.
grant usage on schema public to anon, authenticated;
grant select on public.countries, public.cities, public.specialties, public.languages, public.exchange_rates, public.content_pages,
  public.clinics, public.clinic_doctors, public.doctor_specialties, public.clinic_specialties, public.doctor_languages,
  public.services, public.availability, public.media_before_after, public.reviews, public.sponsored_listings, public.doctors_public
  to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on all functions in schema public to anon, authenticated;
-- doctors: every column except license_number (admin-only)
revoke select on public.doctors from anon, authenticated;
grant select (id, slug, user_id, full_name, title, gender, photo_url, about, country_id, city_id, years_experience, qualifications, experience,
  online, in_clinic, sees_children, verification, verified_at, premium, status, created_at) on public.doctors to anon, authenticated;
-- no one but the server writes payments or the audit log
revoke insert, update, delete on public.payments, public.audit_log from authenticated;

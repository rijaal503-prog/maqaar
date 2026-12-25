-- Maqaar.com · Stage 5: clearly-labelled SAMPLE listings (one of each kind) so every page can be seen filled in.
-- Samples: name ends in "(Tusaale)", shown with a "Sample" badge, never verified, no phone numbers, cannot be booked,
-- ordered or reviewed, not in the sitemap, and listed after real providers. Remove all with:  select public.remove_samples();

alter table public.doctors   add column if not exists is_sample boolean not null default false;
alter table public.clinics   add column if not exists is_sample boolean not null default false;
alter table public.companies add column if not exists is_sample boolean not null default false;
alter table public.products  add column if not exists is_sample boolean not null default false;
grant select (is_sample) on public.doctors to anon, authenticated;

alter table public.doctors drop constraint if exists sample_rules;
alter table public.doctors add constraint sample_rules check (not is_sample or (phone is null and whatsapp is null and verification = 'unverified' and premium = false and user_id is null));
alter table public.clinics drop constraint if exists sample_rules;
alter table public.clinics add constraint sample_rules check (not is_sample or (phone is null and whatsapp is null and email is null and verification = 'unverified' and premium = false and owner_id is null));
alter table public.companies drop constraint if exists sample_rules;
alter table public.companies add constraint sample_rules check (not is_sample or (phone is null and email is null and website is null and verification = 'unverified' and premium = false and owner_id is null));

create or replace function public.trg_block_sample() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_table_name = 'appointments' and exists (select 1 from doctors where id = new.doctor_id and is_sample) then raise exception 'This is a sample profile and cannot be booked'; end if;
  if tg_table_name = 'reviews' and (exists (select 1 from doctors where id = new.doctor_id and is_sample) or exists (select 1 from clinics where id = new.clinic_id and is_sample)) then raise exception 'Sample profiles cannot be reviewed'; end if;
  if tg_table_name = 'product_orders' and exists (select 1 from products where id = new.product_id and is_sample) then raise exception 'This is a sample product and cannot be ordered'; end if;
  return new;
end $$;
drop trigger if exists block_sample on public.appointments;
create trigger block_sample before insert on public.appointments for each row execute function public.trg_block_sample();
drop trigger if exists block_sample on public.reviews;
create trigger block_sample before insert on public.reviews for each row execute function public.trg_block_sample();
drop trigger if exists block_sample on public.product_orders;
create trigger block_sample before insert on public.product_orders for each row execute function public.trg_block_sample();

create or replace function public.remove_samples() returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() then raise exception 'admin only'; end if;
  delete from products where is_sample; delete from companies where is_sample;
  delete from clinic_doctors where doctor_id in (select id from doctors where is_sample) or clinic_id in (select id from clinics where is_sample);
  delete from services where doctor_id in (select id from doctors where is_sample) or clinic_id in (select id from clinics where is_sample);
  delete from doctors where is_sample; delete from clinics where is_sample;
end $$;
revoke execute on function public.remove_samples() from public, anon;
grant execute on function public.remove_samples() to authenticated;

-- ───────── sample data ─────────
insert into public.clinics (id, slug, name, about, logo_url, photos, country_id, city_id, address, lat, lng, hours, hair_transplant, status, is_sample) values
('5a000000-0000-4000-8000-000000000c01', 'tusaale-xarunta-maqaarka-muqdisho', 'Xarunta Maqaarka Hodan (Tusaale)',
 '{"en":"Sample listing. A dermatology centre in Hodan, Mogadishu offering acne and eczema care, pigmentation treatment, skin checks for moles, and children''s skin care. This page shows how a real centre''s profile looks on Maqaar.com.","so":"Bog tusaale ah. Xarun maqaarka oo ku taal Hodan, Muqdisho, kana shaqaysa daaweynta finanka iyo cambaarka, midabka maqaarka, baaritaanka barabaraha iyo maqaarka carruurta. Boggan wuxuu muujinayaa sida bogga xarun dhab ah uga muuqdo Maqaar.com."}'::jsonb,
 'https://maqaar.com/samples/clinic-logo.svg', array['https://maqaar.com/samples/clinic-1.svg','https://maqaar.com/samples/clinic-2.svg','https://maqaar.com/samples/clinic-3.svg'],
 'so', 'mogadishu', 'Degmada Hodan, Muqdisho (tusaale)', 2.0310, 45.3020, '"Sabti–Khamiis 08:00–20:00"'::jsonb, false, 'published', true)
on conflict (slug) do nothing;

insert into public.doctors (id, slug, full_name, title, gender, photo_url, about, country_id, city_id, years_experience, qualifications, experience, online, in_clinic, sees_children, status, is_sample) values
('5a000000-0000-4000-8000-000000000d01', 'tusaale-dr-amiina-xasan', 'Dr Amiina Xasan (Tusaale)', 'Consultant Dermatologist', 'f', 'https://maqaar.com/samples/doctor-1.svg',
 '{"en":"Sample profile. Dermatologist with a focus on acne, eczema and pigmentation in darker skin. Sees adults and children, in the clinic and online. This page shows how a real doctor''s profile looks on Maqaar.com.","so":"Bog tusaale ah. Dhakhtar maqaarka ah oo diiradda saara finanka, cambaarka iyo midabka maqaarka madow. Wuxuu arkaa dadka waaweyn iyo carruurta, xarunta iyo online labadaba. Boggan wuxuu muujinayaa sida bogga dhakhtar dhab ah uga muuqdo Maqaar.com."}'::jsonb,
 'so', 'mogadishu', 9, '["MBBS (tusaale)","MD Dermatology (tusaale)"]'::jsonb, '["Xarunta Maqaarka Hodan (tusaale)"]'::jsonb, true, true, true, 'published', true),
('5a000000-0000-4000-8000-000000000d02', 'tusaale-dr-cabdiraxmaan-nuur', 'Dr Cabdiraxmaan Nuur (Tusaale)', 'Dermatologist', 'm', 'https://maqaar.com/samples/doctor-2.svg',
 '{"en":"Sample profile. Dermatologist seeing patients for hair loss, scalp conditions, psoriasis and skin allergies. Offers online follow-up consultations. This page shows how a real doctor''s profile looks on Maqaar.com.","so":"Bog tusaale ah. Dhakhtar maqaarka ah oo daaweeya timo daadashada, cudurrada madaxa, psoriasis iyo xasaasiyadda maqaarka. Wuxuu bixiyaa la-tashi online ah oo dib-u-eegis ah. Boggan wuxuu muujinayaa sida bogga dhakhtar dhab ah uga muuqdo Maqaar.com."}'::jsonb,
 'ke', 'nairobi', 6, '["MBChB (tusaale)","MMed Dermatology (tusaale)"]'::jsonb, '[]'::jsonb, true, true, false, 'published', true)
on conflict (slug) do nothing;

insert into public.clinic_doctors (clinic_id, doctor_id) values ('5a000000-0000-4000-8000-000000000c01', '5a000000-0000-4000-8000-000000000d01') on conflict do nothing;
insert into public.doctor_specialties (doctor_id, specialty_id) values
 ('5a000000-0000-4000-8000-000000000d01','general-dermatology'),('5a000000-0000-4000-8000-000000000d01','acne'),('5a000000-0000-4000-8000-000000000d01','eczema'),('5a000000-0000-4000-8000-000000000d01','pigmentation'),('5a000000-0000-4000-8000-000000000d01','pediatric-dermatology'),
 ('5a000000-0000-4000-8000-000000000d02','general-dermatology'),('5a000000-0000-4000-8000-000000000d02','hair-scalp'),('5a000000-0000-4000-8000-000000000d02','psoriasis'),('5a000000-0000-4000-8000-000000000d02','skin-allergy')
on conflict do nothing;
insert into public.doctor_languages (doctor_id, lang) values
 ('5a000000-0000-4000-8000-000000000d01','so'),('5a000000-0000-4000-8000-000000000d01','en'),('5a000000-0000-4000-8000-000000000d01','ar'),
 ('5a000000-0000-4000-8000-000000000d02','so'),('5a000000-0000-4000-8000-000000000d02','en'),('5a000000-0000-4000-8000-000000000d02','sw')
on conflict do nothing;
insert into public.clinic_specialties (clinic_id, specialty_id) values
 ('5a000000-0000-4000-8000-000000000c01','general-dermatology'),('5a000000-0000-4000-8000-000000000c01','acne'),('5a000000-0000-4000-8000-000000000c01','eczema'),('5a000000-0000-4000-8000-000000000c01','pigmentation'),('5a000000-0000-4000-8000-000000000c01','skin-cancer'),('5a000000-0000-4000-8000-000000000c01','pediatric-dermatology')
on conflict do nothing;

delete from public.services where doctor_id in ('5a000000-0000-4000-8000-000000000d01','5a000000-0000-4000-8000-000000000d02') or clinic_id = '5a000000-0000-4000-8000-000000000c01';
insert into public.services (doctor_id, clinic_id, kind, name, price, currency, price_status) values
 ('5a000000-0000-4000-8000-000000000d01', null, 'initial', 'Initial consultation', 20, 'USD', 'estimated'),
 ('5a000000-0000-4000-8000-000000000d01', null, 'followup', 'Follow-up', 10, 'USD', 'estimated'),
 ('5a000000-0000-4000-8000-000000000d01', null, 'online', 'Online consultation', 15, 'USD', 'estimated'),
 ('5a000000-0000-4000-8000-000000000d02', null, 'initial', 'Initial consultation', 30, 'USD', 'estimated'),
 ('5a000000-0000-4000-8000-000000000d02', null, 'followup', 'Follow-up', 15, 'USD', 'estimated'),
 ('5a000000-0000-4000-8000-000000000d02', null, 'online', 'Online consultation', 20, 'USD', 'estimated'),
 (null, '5a000000-0000-4000-8000-000000000c01', 'initial', 'Consultation', 15, 'USD', 'estimated');

delete from public.availability where doctor_id in ('5a000000-0000-4000-8000-000000000d01','5a000000-0000-4000-8000-000000000d02');
insert into public.availability (doctor_id, weekday, start_time, end_time, mode)
  select '5a000000-0000-4000-8000-000000000d01'::uuid, d, '09:00'::time, '17:00'::time, 'clinic' from unnest(array[6,0,1,2,3,4]) d
  union all select '5a000000-0000-4000-8000-000000000d02'::uuid, d, '10:00'::time, '18:00'::time, 'clinic' from unnest(array[1,2,3,4,5]) d;

insert into public.companies (id, slug, name, kind, about, logo_url, country_id, city_id, address, countries_served, status, is_sample) values
('5a000000-0000-4000-8000-0000000000e1', 'tusaale-derma-care', 'Derma Care (Tusaale)', 'distributor',
 '{"en":"Sample listing. A skincare distributor supplying sunscreens, cleansers and moisturisers to pharmacies and clinics. This page shows how a real company''s profile looks on Maqaar.com.","so":"Bog tusaale ah. Shirkad qaybisa alaabta daryeelka maqaarka, sida kareemada qorraxda, saabuunta wejiga iyo qoyaanka, una gaarsiisa farmashiyeyaasha iyo xarumaha. Boggan wuxuu muujinayaa sida bogga shirkad dhab ah uga muuqdo Maqaar.com."}'::jsonb,
 'https://maqaar.com/samples/company-logo.svg', 'so', 'mogadishu', 'Muqdisho (tusaale)', array['so','ke','et'], 'published', true)
on conflict (slug) do nothing;

insert into public.products (company_id, slug, name, brand, category, skin_types, concerns, description, ingredients, size, price, currency, price_status, image_url, prescription_only, no_mercury_confirmed, status, is_sample) values
('5a000000-0000-4000-8000-0000000000e1', 'tusaale-sunscreen-spf50', 'Mineral Sunscreen SPF 50 (Tusaale)', 'Derma Care', 'sunscreen', array['all','sensitive'], array['pigmentation'],
 '{"en":"Sample product. Broad-spectrum mineral sunscreen. Daily sun protection helps prevent dark spots and melasma from getting worse. Apply generously 15 minutes before going outside and reapply every 2 hours.","so":"Alaab tusaale ah. Kareem qorraxda ka ilaaliya oo macdan ah (broad-spectrum). Ka ilaalinta qorraxda maalin walba waxay ka hortagtaa in barafyada madow iyo melasma ay sii xumaadaan. Si fiican u mari 15 daqiiqo ka hor intaadan bixin, dib u mari 2-dii saacadoodba mar."}'::jsonb,
 'Zinc oxide, titanium dioxide, glycerin', '50 ml', 12, 'USD', 'estimated', 'https://maqaar.com/samples/product-1.svg', false, true, 'published', true),
('5a000000-0000-4000-8000-0000000000e1', 'tusaale-gentle-cleanser', 'Gentle Face Cleanser (Tusaale)', 'Derma Care', 'cleanser', array['dry','sensitive','normal'], array['eczema','acne'],
 '{"en":"Sample product. Soap-free, fragrance-free cleanser for daily use. Harsh soaps can dry and irritate the skin.","so":"Alaab tusaale ah. Nadiifiye aan saabuun iyo udgoon midna lahayn, maalin walba la isticmaali karo. Saabuunta adag waxay qallajin kartaa maqaarka, waxayna keeni kartaa xanuun."}'::jsonb,
 'Water, glycerin, cetearyl alcohol', '200 ml', 8, 'USD', 'estimated', 'https://maqaar.com/samples/product-2.svg', false, true, 'published', true),
('5a000000-0000-4000-8000-0000000000e1', 'tusaale-ceramide-cream', 'Ceramide Moisturising Cream (Tusaale)', 'Derma Care', 'moisturizer', array['dry','sensitive'], array['eczema'],
 '{"en":"Sample product. Thick, fragrance-free moisturiser with ceramides for dry skin. Regular moisturising is a core part of eczema care.","so":"Alaab tusaale ah. Kareem qoyaan oo adag, udgoon ma leh, ceramides ayuu ka kooban yahay, loogu talagalay maqaarka qalalan. Qoyaanka joogtada ah waa qayb muhiim ah oo ka mid ah daaweynta cambaarka."}'::jsonb,
 'Water, ceramides, petrolatum, glycerin', '250 g', 10, 'USD', 'estimated', 'https://maqaar.com/samples/product-3.svg', false, true, 'published', true)
on conflict (slug) do nothing;

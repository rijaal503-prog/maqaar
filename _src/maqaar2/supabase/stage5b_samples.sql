-- Maqaar.com · Stage 5b: four labelled SAMPLE doctors in Mogadishu with seated portrait illustrations (removable with select public.remove_samples();)
update public.doctors set photo_url = 'https://maqaar.com/samples/doctor-1.svg' where id = '5a000000-0000-4000-8000-000000000d01' and is_sample;
update public.doctors set photo_url = 'https://maqaar.com/samples/doctor-2.svg', country_id = 'so', city_id = 'mogadishu' where id = '5a000000-0000-4000-8000-000000000d02' and is_sample;

insert into public.doctors (id, slug, full_name, title, gender, photo_url, about, country_id, city_id, years_experience, qualifications, experience, online, in_clinic, sees_children, status, is_sample) values
('5a000000-0000-4000-8000-000000000d03', 'tusaale-dr-hibo-maxamed', 'Dr Hibo Maxamed (Tusaale)', 'Dermatologist', 'f', 'https://maqaar.com/samples/doctor-3.svg',
 '{"en":"Sample profile. Dermatologist seeing adults and children for eczema, skin allergies and fungal infections. This page shows how a real doctor''s profile looks on Maqaar.com.","so":"Bog tusaale ah. Dhakhtar maqaarka ah oo arka dadka waaweyn iyo carruurta, cambaarka, xasaasiyadda maqaarka iyo fangaska. Boggan wuxuu muujinayaa sida bogga dhakhtar dhab ah uga muuqdo Maqaar.com."}'::jsonb,
 'so', 'mogadishu', 6, '["MBBS (tusaale)","Diploma Dermatology (tusaale)"]'::jsonb, '[]'::jsonb, true, true, true, 'published', true),
('5a000000-0000-4000-8000-000000000d04', 'tusaale-dr-yuusuf-cali', 'Dr Yuusuf Cali (Tusaale)', 'Consultant Dermatologist', 'm', 'https://maqaar.com/samples/doctor-4.svg',
 '{"en":"Sample profile. Dermatologist with a focus on pigmentation, acne scars and laser treatments, led by medical assessment. This page shows how a real doctor''s profile looks on Maqaar.com.","so":"Bog tusaale ah. Dhakhtar maqaarka ah oo diiradda saara midabka maqaarka, nabarrada finanka iyo daaweynta laysarka, iyadoo marka hore la baaro. Boggan wuxuu muujinayaa sida bogga dhakhtar dhab ah uga muuqdo Maqaar.com."}'::jsonb,
 'so', 'mogadishu', 11, '["MBBS (tusaale)","MD Dermatology (tusaale)"]'::jsonb, '[]'::jsonb, false, true, false, 'published', true)
on conflict (slug) do nothing;

insert into public.doctor_specialties (doctor_id, specialty_id) values
 ('5a000000-0000-4000-8000-000000000d03','general-dermatology'),('5a000000-0000-4000-8000-000000000d03','eczema'),('5a000000-0000-4000-8000-000000000d03','skin-allergy'),('5a000000-0000-4000-8000-000000000d03','pediatric-dermatology'),
 ('5a000000-0000-4000-8000-000000000d04','pigmentation'),('5a000000-0000-4000-8000-000000000d04','acne'),('5a000000-0000-4000-8000-000000000d04','laser-treatment')
on conflict do nothing;
insert into public.doctor_languages (doctor_id, lang) values
 ('5a000000-0000-4000-8000-000000000d03','so'),('5a000000-0000-4000-8000-000000000d03','en'),
 ('5a000000-0000-4000-8000-000000000d04','so'),('5a000000-0000-4000-8000-000000000d04','en'),('5a000000-0000-4000-8000-000000000d04','ar')
on conflict do nothing;
delete from public.services where doctor_id in ('5a000000-0000-4000-8000-000000000d03','5a000000-0000-4000-8000-000000000d04');
insert into public.services (doctor_id, kind, name, price, currency, price_status) values
 ('5a000000-0000-4000-8000-000000000d03','initial','Initial consultation',15,'USD','estimated'),('5a000000-0000-4000-8000-000000000d03','online','Online consultation',10,'USD','estimated'),
 ('5a000000-0000-4000-8000-000000000d04','initial','Initial consultation',25,'USD','estimated'),('5a000000-0000-4000-8000-000000000d04','followup','Follow-up',12,'USD','estimated');
delete from public.availability where doctor_id in ('5a000000-0000-4000-8000-000000000d03','5a000000-0000-4000-8000-000000000d04');
insert into public.availability (doctor_id, weekday, start_time, end_time, mode)
  select '5a000000-0000-4000-8000-000000000d03'::uuid, d, '08:00'::time, '14:00'::time, 'clinic' from unnest(array[6,0,1,2,3]) d
  union all select '5a000000-0000-4000-8000-000000000d04'::uuid, d, '15:00'::time, '21:00'::time, 'clinic' from unnest(array[6,0,1,2,3,4]) d;

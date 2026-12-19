-- Maqaar.com reference data (safe to re-run)
insert into public.languages(code,name,dir) values
('en','English','ltr'),
('so','Soomaali','ltr'),
('ar','العربية','rtl'),
('sw','Kiswahili','ltr'),
('am','አማርኛ','ltr'),
('fr','Français','ltr'),
('tr','Türkçe','ltr')
on conflict (code) do update set name=excluded.name, dir=excluded.dir;
insert into public.countries(id,name,currency,sort) values
('so','{"en":"Somalia","so":"Soomaaliya","ar":"الصومال","sw":"Somalia","am":"ሶማሊያ","fr":"Somalie","tr":"Somali"}'::jsonb,'SOS',0),
('ke','{"en":"Kenya","so":"Kenya","ar":"كينيا","sw":"Kenya","am":"ኬንያ","fr":"Kenya","tr":"Kenya"}'::jsonb,'KES',1),
('et','{"en":"Ethiopia","so":"Itoobiya","ar":"إثيوبيا","sw":"Ethiopia","am":"ኢትዮጵያ","fr":"Éthiopie","tr":"Etiyopya"}'::jsonb,'ETB',2),
('tz','{"en":"Tanzania","so":"Tansaaniya","ar":"تنزانيا","sw":"Tanzania","am":"ታንዛኒያ","fr":"Tanzanie","tr":"Tanzanya"}'::jsonb,'TZS',3),
('ug','{"en":"Uganda","so":"Ugaandha","ar":"أوغندا","sw":"Uganda","am":"ዩጋንዳ","fr":"Ouganda","tr":"Uganda"}'::jsonb,'UGX',4),
('rw','{"en":"Rwanda","so":"Ruwanda","ar":"رواندا","sw":"Rwanda","am":"ሩዋንዳ","fr":"Rwanda","tr":"Ruanda"}'::jsonb,'RWF',5),
('bi','{"en":"Burundi","so":"Burundi","ar":"بوروندي","sw":"Burundi","am":"ብሩንዲ","fr":"Burundi","tr":"Burundi"}'::jsonb,'BIF',6),
('ss','{"en":"South Sudan","so":"Koonfur Suudaan","ar":"جنوب السودان","sw":"Sudan Kusini","am":"ደቡብ ሱዳን","fr":"Soudan du Sud","tr":"Güney Sudan"}'::jsonb,'SSP',7),
('dj','{"en":"Djibouti","so":"Jabuuti","ar":"جيبوتي","sw":"Jibuti","am":"ጅቡቲ","fr":"Djibouti","tr":"Cibuti"}'::jsonb,'DJF',8)
on conflict (id) do update set name=excluded.name, currency=excluded.currency;
insert into public.cities(id,country_id,name,lat,lng,seo_page) values
('mogadishu','so','{"en":"Mogadishu","so":"Muqdisho","ar":"مقديشو","am":"ሞቃዲሾ","tr":"Mogadişu"}'::jsonb,2.0469,45.3182,true),
('hargeisa','so','{"en":"Hargeisa","so":"Hargeysa","ar":"هرجيسا"}'::jsonb,9.56,44.065,false),
('garowe','so','{"en":"Garowe","so":"Garoowe"}'::jsonb,8.4054,48.4845,false),
('kismayo','so','{"en":"Kismayo","so":"Kismaayo"}'::jsonb,-0.3582,42.5454,false),
('baidoa','so','{"en":"Baidoa","so":"Baydhabo"}'::jsonb,3.1138,43.6498,false),
('bosaso','so','{"en":"Bosaso","so":"Boosaaso"}'::jsonb,11.2842,49.1816,false),
('nairobi','ke','{"en":"Nairobi","ar":"نيروبي","am":"ናይሮቢ"}'::jsonb,-1.2921,36.8219,true),
('mombasa','ke','{"en":"Mombasa","ar":"مومباسا"}'::jsonb,-4.0435,39.6682,false),
('kisumu','ke','{"en":"Kisumu"}'::jsonb,-0.0917,34.768,false),
('garissa','ke','{"en":"Garissa","so":"Gaarisa"}'::jsonb,-0.4532,39.6461,false),
('addis-ababa','et','{"en":"Addis Ababa","so":"Addis Ababa","ar":"أديس أبابا","am":"አዲስ አበባ","fr":"Addis-Abeba"}'::jsonb,9.03,38.74,true),
('dire-dawa','et','{"en":"Dire Dawa","so":"Dirirdhabe","am":"ድሬዳዋ"}'::jsonb,9.6,41.85,false),
('jigjiga','et','{"en":"Jigjiga","so":"Jigjiga","am":"ጅጅጋ"}'::jsonb,9.35,42.8,false),
('hawassa','et','{"en":"Hawassa","am":"ሀዋሳ"}'::jsonb,7.06,38.48,false),
('dar-es-salaam','tz','{"en":"Dar es Salaam","ar":"دار السلام","am":"ዳሬ ሰላም"}'::jsonb,-6.7924,39.2083,true),
('arusha','tz','{"en":"Arusha"}'::jsonb,-3.3869,36.683,false),
('zanzibar','tz','{"en":"Zanzibar City","ar":"زنجبار","sw":"Unguja"}'::jsonb,-6.1659,39.2026,false),
('dodoma','tz','{"en":"Dodoma"}'::jsonb,-6.163,35.7516,false),
('kampala','ug','{"en":"Kampala","ar":"كمبالا","am":"ካምፓላ"}'::jsonb,0.3476,32.5825,true),
('entebbe','ug','{"en":"Entebbe"}'::jsonb,0.0512,32.4637,false),
('gulu','ug','{"en":"Gulu"}'::jsonb,2.7724,32.2881,false),
('kigali','rw','{"en":"Kigali","ar":"كيغالي"}'::jsonb,-1.9441,30.0619,false),
('huye','rw','{"en":"Huye"}'::jsonb,-2.5967,29.7394,false),
('bujumbura','bi','{"en":"Bujumbura"}'::jsonb,-3.3614,29.3599,false),
('gitega','bi','{"en":"Gitega"}'::jsonb,-3.4271,29.9246,false),
('juba','ss','{"en":"Juba","ar":"جوبا"}'::jsonb,4.8594,31.5713,false),
('djibouti-city','dj','{"en":"Djibouti City","so":"Magaalada Jabuuti","ar":"مدينة جيبوتي","fr":"Djibouti-ville"}'::jsonb,11.5721,43.1456,false)
on conflict (id) do update set name=excluded.name, lat=excluded.lat, lng=excluded.lng, seo_page=excluded.seo_page;
insert into public.specialties(id,name,description,keywords,icon,sort) values
('general-dermatology','{"en":"General Dermatology","so":"Maqaarka guud","ar":"الأمراض الجلدية العامة","sw":"Ngozi kwa ujumla","am":"አጠቃላይ የቆዳ ሕክምና","fr":"Dermatologie générale","tr":"Genel dermatoloji"}'::jsonb,'{"en":"Diagnosis and care for everyday skin, hair and nail problems.","so":"Baaritaan iyo daaweyn dhibaatooyinka maqaarka, timaha iyo ciddiyaha."}'::jsonb,array['skin','rash','maqaar']::text[],'LuStethoscope',0),
('acne','{"en":"Acne Treatment","so":"Daaweynta finanka","ar":"علاج حب الشباب","sw":"Matibabu ya chunusi","am":"የብጉር ሕክምና","fr":"Traitement de l''acné","tr":"Akne tedavisi"}'::jsonb,'{"en":"Treatment plans for acne and acne scars.","so":"Qorshe daaweyn finanka iyo nabarrada uu reebo."}'::jsonb,array['pimples','finan','acne']::text[],'LuSparkles',1),
('eczema','{"en":"Eczema","so":"Eczema (cambaar)","ar":"الإكزيما","sw":"Ukurutu","am":"ኤክዜማ","fr":"Eczéma","tr":"Egzama"}'::jsonb,'{"en":"Care for dry, itchy and inflamed skin.","so":"Daryeelka maqaarka qalalan, cuncunka iyo bararka."}'::jsonb,array['eczema','itch','cuncun']::text[],'LuHand',2),
('psoriasis','{"en":"Psoriasis","so":"Psoriasis","ar":"الصدفية","sw":"Psoriasis","am":"ሶሪያሲስ","fr":"Psoriasis","tr":"Sedef"}'::jsonb,'{"en":"Long-term management of psoriasis.","so":"Maaraynta muddada dheer ee psoriasis."}'::jsonb,array['psoriasis']::text[],'LuLayers',3),
('skin-cancer','{"en":"Skin Cancer Screening","so":"Baaritaanka kansarka maqaarka","ar":"فحص سرطان الجلد","sw":"Uchunguzi wa saratani ya ngozi","am":"የቆዳ ካንሰር ምርመራ","fr":"Dépistage du cancer de la peau","tr":"Cilt kanseri taraması"}'::jsonb,'{"en":"Mole checks and early detection.","so":"Hubinta barafyada iyo ogaanshaha hore."}'::jsonb,array['mole','cancer','kansar']::text[],'LuScanSearch',4),
('cosmetic-dermatology','{"en":"Cosmetic Dermatology","so":"Maqaarka quruxda","ar":"الجلدية التجميلية","sw":"Ngozi ya urembo","am":"የውበት የቆዳ ሕክምና","fr":"Dermatologie esthétique","tr":"Kozmetik dermatoloji"}'::jsonb,'{"en":"Medical aesthetic treatments by qualified doctors.","so":"Daaweyn qurxineed oo ay sameeyaan dhakhaatiir aqoon leh."}'::jsonb,array['botox','filler','beauty','qurux']::text[],'LuFlower2',5),
('hair-transplant','{"en":"Hair Transplant","so":"Beerista timaha","ar":"زراعة الشعر","sw":"Upandikizaji wa nywele","am":"የፀጉር ንቅለ ተከላ","fr":"Greffe de cheveux","tr":"Saç ekimi"}'::jsonb,'{"en":"Hair restoration consultations and procedures.","so":"La-tashi iyo hab-raacyo soo celinta timaha."}'::jsonb,array['hair transplant','baldness','bidaar','fue']::text[],'LuScissors',6),
('laser-treatment','{"en":"Laser Treatment","so":"Daaweynta laysarka","ar":"العلاج بالليزر","sw":"Matibabu ya leza","am":"የሌዘር ሕክምና","fr":"Traitement laser","tr":"Lazer tedavisi"}'::jsonb,'{"en":"Laser for hair removal, scars and pigmentation.","so":"Laysar loogu talagalay timaha, nabarrada iyo midabka."}'::jsonb,array['laser','leyser']::text[],'LuZap',7),
('pediatric-dermatology','{"en":"Pediatric Dermatology","so":"Maqaarka carruurta","ar":"جلدية الأطفال","sw":"Ngozi ya watoto","am":"የሕፃናት የቆዳ ሕክምና","fr":"Dermatologie pédiatrique","tr":"Çocuk dermatolojisi"}'::jsonb,'{"en":"Skin care for babies, children and teenagers.","so":"Daryeelka maqaarka ilmaha, carruurta iyo dhallinyarada."}'::jsonb,array['child','baby','carruur','ilmo']::text[],'LuBaby',8),
('hair-scalp','{"en":"Hair & Scalp","so":"Timaha & madaxa","ar":"الشعر وفروة الرأس","sw":"Nywele na ngozi ya kichwa","am":"ፀጉር እና ራስ ቆዳ","fr":"Cheveux et cuir chevelu","tr":"Saç ve saçlı deri"}'::jsonb,'{"en":"Hair loss, dandruff and scalp conditions.","so":"Timo daadashada, dhoorrada iyo xaaladaha madaxa."}'::jsonb,array['hair loss','dandruff','timo','dhoorre']::text[],'LuWind',9),
('pigmentation','{"en":"Pigmentation","so":"Midabka maqaarka","ar":"التصبغات","sw":"Rangi ya ngozi","am":"የቆዳ ቀለም","fr":"Pigmentation","tr":"Pigmentasyon"}'::jsonb,'{"en":"Melasma, dark spots and vitiligo care.","so":"Daryeelka melasma, barafyada madow iyo baraska."}'::jsonb,array['melasma','dark spots','vitiligo','baras']::text[],'LuPalette',10),
('skin-allergy','{"en":"Skin Allergy","so":"Xasaasiyadda maqaarka","ar":"حساسية الجلد","sw":"Mzio wa ngozi","am":"የቆዳ አለርጂ","fr":"Allergie cutanée","tr":"Cilt alerjisi"}'::jsonb,'{"en":"Allergy testing, hives and contact dermatitis.","so":"Baaritaanka xasaasiyadda iyo finanka xasaasiyadda."}'::jsonb,array['allergy','hives','xasaasiyad']::text[],'LuShieldAlert',11)
on conflict (id) do update set name=excluded.name, description=excluded.description, keywords=excluded.keywords;
insert into public.exchange_rates(currency,per_usd) values
('USD',1),
('EUR',0.92),
('GBP',0.79),
('KES',129),
('SOS',571),
('ETB',125),
('TZS',2650),
('UGX',3700),
('RWF',1400),
('BIF',2950),
('SSP',4500),
('DJF',178)
on conflict (currency) do update set per_usd=excluded.per_usd, updated_at=now();

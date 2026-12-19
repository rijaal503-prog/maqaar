// Countries, cities, specialties and currencies. Admin can extend these (Supabase tables: countries, cities, specialties).
import type { Lang } from '../lib/i18n';
type L = Partial<Record<Lang, string>>;

export interface Country { id: string; flag: string; name: L; currency: string; cities: City[] }
export interface City { id: string; name: L; lat: number; lng: number; seo?: boolean }

const c = (id: string, en: string, lat: number, lng: number, seo = false, extra: L = {}): City => ({ id, name: { en, ...extra }, lat, lng, seo });

export const COUNTRIES: Country[] = [
  { id: 'so', flag: '🇸🇴', currency: 'SOS', name: { en: 'Somalia', so: 'Soomaaliya', ar: 'الصومال', sw: 'Somalia', am: 'ሶማሊያ', fr: 'Somalie', tr: 'Somali' },
    cities: [c('mogadishu', 'Mogadishu', 2.0469, 45.3182, true, { so: 'Muqdisho', ar: 'مقديشو', am: 'ሞቃዲሾ', tr: 'Mogadişu' }), c('hargeisa', 'Hargeisa', 9.56, 44.065, false, { so: 'Hargeysa', ar: 'هرجيسا' }), c('garowe', 'Garowe', 8.4054, 48.4845, false, { so: 'Garoowe' }), c('kismayo', 'Kismayo', -0.3582, 42.5454, false, { so: 'Kismaayo' }), c('baidoa', 'Baidoa', 3.1138, 43.6498, false, { so: 'Baydhabo' }), c('bosaso', 'Bosaso', 11.2842, 49.1816, false, { so: 'Boosaaso' })] },
  { id: 'ke', flag: '🇰🇪', currency: 'KES', name: { en: 'Kenya', so: 'Kenya', ar: 'كينيا', sw: 'Kenya', am: 'ኬንያ', fr: 'Kenya', tr: 'Kenya' },
    cities: [c('nairobi', 'Nairobi', -1.2921, 36.8219, true, { ar: 'نيروبي', am: 'ናይሮቢ' }), c('mombasa', 'Mombasa', -4.0435, 39.6682, false, { ar: 'مومباسا' }), c('kisumu', 'Kisumu', -0.0917, 34.768), c('garissa', 'Garissa', -0.4532, 39.6461, false, { so: 'Gaarisa' })] },
  { id: 'et', flag: '🇪🇹', currency: 'ETB', name: { en: 'Ethiopia', so: 'Itoobiya', ar: 'إثيوبيا', sw: 'Ethiopia', am: 'ኢትዮጵያ', fr: 'Éthiopie', tr: 'Etiyopya' },
    cities: [c('addis-ababa', 'Addis Ababa', 9.03, 38.74, true, { so: 'Addis Ababa', ar: 'أديس أبابا', am: 'አዲስ አበባ', fr: 'Addis-Abeba' }), c('dire-dawa', 'Dire Dawa', 9.6, 41.85, false, { so: 'Dirirdhabe', am: 'ድሬዳዋ' }), c('jigjiga', 'Jigjiga', 9.35, 42.8, false, { so: 'Jigjiga', am: 'ጅጅጋ' }), c('hawassa', 'Hawassa', 7.06, 38.48, false, { am: 'ሀዋሳ' })] },
  { id: 'tz', flag: '🇹🇿', currency: 'TZS', name: { en: 'Tanzania', so: 'Tansaaniya', ar: 'تنزانيا', sw: 'Tanzania', am: 'ታንዛኒያ', fr: 'Tanzanie', tr: 'Tanzanya' },
    cities: [c('dar-es-salaam', 'Dar es Salaam', -6.7924, 39.2083, true, { ar: 'دار السلام', am: 'ዳሬ ሰላም' }), c('arusha', 'Arusha', -3.3869, 36.683), c('zanzibar', 'Zanzibar City', -6.1659, 39.2026, false, { ar: 'زنجبار', sw: 'Unguja' }), c('dodoma', 'Dodoma', -6.163, 35.7516)] },
  { id: 'ug', flag: '🇺🇬', currency: 'UGX', name: { en: 'Uganda', so: 'Ugaandha', ar: 'أوغندا', sw: 'Uganda', am: 'ዩጋንዳ', fr: 'Ouganda', tr: 'Uganda' },
    cities: [c('kampala', 'Kampala', 0.3476, 32.5825, true, { ar: 'كمبالا', am: 'ካምፓላ' }), c('entebbe', 'Entebbe', 0.0512, 32.4637), c('gulu', 'Gulu', 2.7724, 32.2881)] },
  { id: 'rw', flag: '🇷🇼', currency: 'RWF', name: { en: 'Rwanda', so: 'Ruwanda', ar: 'رواندا', sw: 'Rwanda', am: 'ሩዋንዳ', fr: 'Rwanda', tr: 'Ruanda' },
    cities: [c('kigali', 'Kigali', -1.9441, 30.0619, false, { ar: 'كيغالي' }), c('huye', 'Huye', -2.5967, 29.7394)] },
  { id: 'bi', flag: '🇧🇮', currency: 'BIF', name: { en: 'Burundi', so: 'Burundi', ar: 'بوروندي', sw: 'Burundi', am: 'ብሩንዲ', fr: 'Burundi', tr: 'Burundi' },
    cities: [c('bujumbura', 'Bujumbura', -3.3614, 29.3599), c('gitega', 'Gitega', -3.4271, 29.9246)] },
  { id: 'ss', flag: '🇸🇸', currency: 'SSP', name: { en: 'South Sudan', so: 'Koonfur Suudaan', ar: 'جنوب السودان', sw: 'Sudan Kusini', am: 'ደቡብ ሱዳን', fr: 'Soudan du Sud', tr: 'Güney Sudan' },
    cities: [c('juba', 'Juba', 4.8594, 31.5713, false, { ar: 'جوبا' })] },
  { id: 'dj', flag: '🇩🇯', currency: 'DJF', name: { en: 'Djibouti', so: 'Jabuuti', ar: 'جيبوتي', sw: 'Jibuti', am: 'ጅቡቲ', fr: 'Djibouti', tr: 'Cibuti' },
    cities: [c('djibouti-city', 'Djibouti City', 11.5721, 43.1456, false, { so: 'Magaalada Jabuuti', ar: 'مدينة جيبوتي', fr: 'Djibouti-ville' })] },
];

export const cityById = (id: string) => { for (const co of COUNTRIES) { const ci = co.cities.find(x => x.id === id); if (ci) return { country: co, city: ci }; } return null; };
export const countryById = (id: string) => COUNTRIES.find(x => x.id === id);

export interface Specialty { id: string; icon: string; name: L; desc: L; kw: string[] }
// Short neutral descriptions; longer medical content must be written and reviewed per language.
export const SPECIALTIES: Specialty[] = [
  { id: 'general-dermatology', icon: 'LuStethoscope', kw: ['skin', 'rash', 'maqaar'], name: { en: 'General Dermatology', so: 'Maqaarka guud', ar: 'الأمراض الجلدية العامة', sw: 'Ngozi kwa ujumla', am: 'አጠቃላይ የቆዳ ሕክምና', fr: 'Dermatologie générale', tr: 'Genel dermatoloji' }, desc: { en: 'Diagnosis and care for everyday skin, hair and nail problems.', so: 'Baaritaan iyo daaweyn dhibaatooyinka maqaarka, timaha iyo ciddiyaha.' } },
  { id: 'acne', icon: 'LuSparkles', kw: ['pimples', 'finan', 'acne'], name: { en: 'Acne Treatment', so: 'Daaweynta finanka', ar: 'علاج حب الشباب', sw: 'Matibabu ya chunusi', am: 'የብጉር ሕክምና', fr: "Traitement de l'acné", tr: 'Akne tedavisi' }, desc: { en: 'Treatment plans for acne and acne scars.', so: 'Qorshe daaweyn finanka iyo nabarrada uu reebo.' } },
  { id: 'eczema', icon: 'LuHand', kw: ['eczema', 'itch', 'cuncun'], name: { en: 'Eczema', so: 'Eczema (cambaar)', ar: 'الإكزيما', sw: 'Ukurutu', am: 'ኤክዜማ', fr: 'Eczéma', tr: 'Egzama' }, desc: { en: 'Care for dry, itchy and inflamed skin.', so: 'Daryeelka maqaarka qalalan, cuncunka iyo bararka.' } },
  { id: 'psoriasis', icon: 'LuLayers', kw: ['psoriasis'], name: { en: 'Psoriasis', so: 'Psoriasis', ar: 'الصدفية', sw: 'Psoriasis', am: 'ሶሪያሲስ', fr: 'Psoriasis', tr: 'Sedef' }, desc: { en: 'Long-term management of psoriasis.', so: 'Maaraynta muddada dheer ee psoriasis.' } },
  { id: 'skin-cancer', icon: 'LuScanSearch', kw: ['mole', 'cancer', 'kansar'], name: { en: 'Skin Cancer Screening', so: 'Baaritaanka kansarka maqaarka', ar: 'فحص سرطان الجلد', sw: 'Uchunguzi wa saratani ya ngozi', am: 'የቆዳ ካንሰር ምርመራ', fr: 'Dépistage du cancer de la peau', tr: 'Cilt kanseri taraması' }, desc: { en: 'Mole checks and early detection.', so: 'Hubinta barafyada iyo ogaanshaha hore.' } },
  { id: 'cosmetic-dermatology', icon: 'LuFlower2', kw: ['botox', 'filler', 'beauty', 'qurux'], name: { en: 'Cosmetic Dermatology', so: 'Maqaarka quruxda', ar: 'الجلدية التجميلية', sw: 'Ngozi ya urembo', am: 'የውበት የቆዳ ሕክምና', fr: 'Dermatologie esthétique', tr: 'Kozmetik dermatoloji' }, desc: { en: 'Medical aesthetic treatments by qualified doctors.', so: 'Daaweyn qurxineed oo ay sameeyaan dhakhaatiir aqoon leh.' } },
  { id: 'hair-transplant', icon: 'LuScissors', kw: ['hair transplant', 'baldness', 'bidaar', 'fue'], name: { en: 'Hair Transplant', so: 'Beerista timaha', ar: 'زراعة الشعر', sw: 'Upandikizaji wa nywele', am: 'የፀጉር ንቅለ ተከላ', fr: 'Greffe de cheveux', tr: 'Saç ekimi' }, desc: { en: 'Hair restoration consultations and procedures.', so: 'La-tashi iyo hab-raacyo soo celinta timaha.' } },
  { id: 'laser-treatment', icon: 'LuZap', kw: ['laser', 'leyser'], name: { en: 'Laser Treatment', so: 'Daaweynta laysarka', ar: 'العلاج بالليزر', sw: 'Matibabu ya leza', am: 'የሌዘር ሕክምና', fr: 'Traitement laser', tr: 'Lazer tedavisi' }, desc: { en: 'Laser for hair removal, scars and pigmentation.', so: 'Laysar loogu talagalay timaha, nabarrada iyo midabka.' } },
  { id: 'pediatric-dermatology', icon: 'LuBaby', kw: ['child', 'baby', 'carruur', 'ilmo'], name: { en: 'Pediatric Dermatology', so: 'Maqaarka carruurta', ar: 'جلدية الأطفال', sw: 'Ngozi ya watoto', am: 'የሕፃናት የቆዳ ሕክምና', fr: 'Dermatologie pédiatrique', tr: 'Çocuk dermatolojisi' }, desc: { en: 'Skin care for babies, children and teenagers.', so: 'Daryeelka maqaarka ilmaha, carruurta iyo dhallinyarada.' } },
  { id: 'hair-scalp', icon: 'LuWind', kw: ['hair loss', 'dandruff', 'timo', 'dhoorre'], name: { en: 'Hair & Scalp', so: 'Timaha & madaxa', ar: 'الشعر وفروة الرأس', sw: 'Nywele na ngozi ya kichwa', am: 'ፀጉር እና ራስ ቆዳ', fr: 'Cheveux et cuir chevelu', tr: 'Saç ve saçlı deri' }, desc: { en: 'Hair loss, dandruff and scalp conditions.', so: 'Timo daadashada, dhoorrada iyo xaaladaha madaxa.' } },
  { id: 'pigmentation', icon: 'LuPalette', kw: ['melasma', 'dark spots', 'vitiligo', 'baras'], name: { en: 'Pigmentation', so: 'Midabka maqaarka', ar: 'التصبغات', sw: 'Rangi ya ngozi', am: 'የቆዳ ቀለም', fr: 'Pigmentation', tr: 'Pigmentasyon' }, desc: { en: 'Melasma, dark spots and vitiligo care.', so: 'Daryeelka melasma, barafyada madow iyo baraska.' } },
  { id: 'skin-allergy', icon: 'LuShieldAlert', kw: ['allergy', 'hives', 'xasaasiyad'], name: { en: 'Skin Allergy', so: 'Xasaasiyadda maqaarka', ar: 'حساسية الجلد', sw: 'Mzio wa ngozi', am: 'የቆዳ አለርጂ', fr: 'Allergie cutanée', tr: 'Cilt alerjisi' }, desc: { en: 'Allergy testing, hives and contact dermatitis.', so: 'Baaritaanka xasaasiyadda iyo finanka xasaasiyadda.' } },
];
export const specById = (id: string) => SPECIALTIES.find(s => s.id === id);

// Indicative rates per 1 USD. Admin sets these (Supabase table: exchange_rates). Not live market rates.
export const RATES: Record<string, number> = { USD: 1, EUR: 0.92, GBP: 0.79, KES: 129, SOS: 571, ETB: 125, TZS: 2650, UGX: 3700, RWF: 1400, BIF: 2950, SSP: 4500, DJF: 178 };
export const PRICE_CURRENCIES = ['USD', 'EUR', 'GBP', 'KES', 'SOS', 'ETB', 'TZS', 'UGX', 'RWF'];
export const fmtMoney = (usd: number, cur = 'USD') => {
  const v = usd * (RATES[cur] || 1);
  const n = cur === 'USD' || cur === 'EUR' || cur === 'GBP' ? Math.round(v) : Math.round(v / 50) * 50;
  try { return new Intl.NumberFormat('en', { style: 'currency', currency: cur, maximumFractionDigits: 0 }).format(n); } catch { return `${cur} ${n.toLocaleString()}`; }
};

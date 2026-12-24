// Skin-care catalog vocabularies (categories, skin types, company kinds). Products themselves come from Supabase.
import type { Lang } from '../lib/i18n';
type L = Partial<Record<Lang, string>>;

export const CATEGORIES: { id: string; name: L }[] = [
  { id: 'cleanser', name: { en: 'Cleansers', so: 'Nadiifiyeyaal', ar: 'منظفات', sw: 'Visafishaji', am: 'ማጽጃዎች', fr: 'Nettoyants', tr: 'Temizleyiciler' } },
  { id: 'moisturizer', name: { en: 'Moisturizers', so: 'Qoyaan-siiyeyaal', ar: 'مرطبات', sw: 'Vilainishi', am: 'እርጥበት ሰጪዎች', fr: 'Hydratants', tr: 'Nemlendiriciler' } },
  { id: 'sunscreen', name: { en: 'Sunscreen', so: 'Ka-hortagga qorraxda', ar: 'واقي الشمس', sw: 'Kinga ya jua', am: 'የፀሐይ መከላከያ', fr: 'Protection solaire', tr: 'Güneş kremi' } },
  { id: 'serum', name: { en: 'Serums & treatments', so: 'Serum & daaweyn', ar: 'سيروم وعلاجات', sw: 'Seramu na matibabu', am: 'ሴረም', fr: 'Sérums et soins', tr: 'Serumlar' } },
  { id: 'acne-care', name: { en: 'Acne care', so: 'Daryeelka finanka', ar: 'العناية بحب الشباب', sw: 'Huduma ya chunusi', am: 'የብጉር እንክብካቤ', fr: 'Soin anti-acné', tr: 'Akne bakımı' } },
  { id: 'medicated', name: { en: 'Medicated (pharmacy)', so: 'Daawo (farmashiye)', ar: 'علاجية (صيدلية)', sw: 'Dawa (famasia)', am: 'መድኃኒት', fr: 'Médicamenteux (pharmacie)', tr: 'İlaçlı (eczane)' } },
  { id: 'body', name: { en: 'Body care', so: 'Daryeelka jirka', ar: 'العناية بالجسم', sw: 'Huduma ya mwili', am: 'የሰውነት እንክብካቤ', fr: 'Soin du corps', tr: 'Vücut bakımı' } },
  { id: 'hair-scalp', name: { en: 'Hair & scalp', so: 'Timaha & madaxa', ar: 'الشعر وفروة الرأس', sw: 'Nywele na kichwa', am: 'ፀጉር እና ራስ ቆዳ', fr: 'Cheveux et cuir chevelu', tr: 'Saç ve saçlı deri' } },
  { id: 'baby', name: { en: 'Baby & kids', so: 'Ilmaha & carruurta', ar: 'الرضع والأطفال', sw: 'Watoto', am: 'ሕፃናት እና ልጆች', fr: 'Bébé et enfants', tr: 'Bebek ve çocuk' } },
  { id: 'pigmentation-care', name: { en: 'Even tone & dark spots', so: 'Midab siman & barafyada', ar: 'توحيد اللون والبقع', sw: 'Rangi sawa na madoa', am: 'የቀለም እኩልነት', fr: 'Teint et taches', tr: 'Ton eşitleme ve lekeler' } },
  { id: 'devices', name: { en: 'Tools & devices', so: 'Qalab', ar: 'أدوات وأجهزة', sw: 'Vifaa', am: 'መሣሪያዎች', fr: 'Outils et appareils', tr: 'Araçlar ve cihazlar' } },
];
export const SKIN_TYPES: { id: string; name: L }[] = [
  { id: 'all', name: { en: 'All skin types', so: 'Nooc kasta', ar: 'جميع الأنواع', sw: 'Aina zote', am: 'ሁሉም', fr: 'Tous types', tr: 'Tüm ciltler' } },
  { id: 'dry', name: { en: 'Dry', so: 'Qalalan', ar: 'جافة', sw: 'Kavu', am: 'ደረቅ', fr: 'Sèche', tr: 'Kuru' } },
  { id: 'oily', name: { en: 'Oily', so: 'Saliid leh', ar: 'دهنية', sw: 'Mafuta', am: 'ቅባታማ', fr: 'Grasse', tr: 'Yağlı' } },
  { id: 'combination', name: { en: 'Combination', so: 'Isku-dhaf', ar: 'مختلطة', sw: 'Mchanganyiko', am: 'ድብልቅ', fr: 'Mixte', tr: 'Karma' } },
  { id: 'normal', name: { en: 'Normal', so: 'Caadi', ar: 'عادية', sw: 'Kawaida', am: 'መደበኛ', fr: 'Normale', tr: 'Normal' } },
  { id: 'sensitive', name: { en: 'Sensitive', so: 'Xasaasi', ar: 'حساسة', sw: 'Nyeti', am: 'ስሱ', fr: 'Sensible', tr: 'Hassas' } },
];
export const COMPANY_KINDS: { id: string; name: L }[] = [
  { id: 'brand', name: { en: 'Brand', so: 'Summad (brand)', ar: 'علامة تجارية', sw: 'Chapa', am: 'ብራንድ', fr: 'Marque', tr: 'Marka' } },
  { id: 'manufacturer', name: { en: 'Manufacturer', so: 'Warshad', ar: 'مصنّع', sw: 'Mtengenezaji', am: 'አምራች', fr: 'Fabricant', tr: 'Üretici' } },
  { id: 'distributor', name: { en: 'Distributor / importer', so: 'Qaybiye / soo-dejiye', ar: 'موزع / مستورد', sw: 'Msambazaji', am: 'አከፋፋይ', fr: 'Distributeur / importateur', tr: 'Distribütör' } },
  { id: 'pharmacy', name: { en: 'Pharmacy', so: 'Farmashiye', ar: 'صيدلية', sw: 'Famasia', am: 'ፋርማሲ', fr: 'Pharmacie', tr: 'Eczane' } },
  { id: 'retailer', name: { en: 'Shop / retailer', so: 'Dukaan', ar: 'متجر', sw: 'Duka', am: 'ሱቅ', fr: 'Boutique', tr: 'Mağaza' } },
];
export const catName = (id: string) => CATEGORIES.find(c => c.id === id)?.name;
export const skinName = (id: string) => SKIN_TYPES.find(c => c.id === id)?.name;
export const kindName = (id: string) => COMPANY_KINDS.find(c => c.id === id)?.name;

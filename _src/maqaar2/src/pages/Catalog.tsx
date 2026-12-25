import React, { useEffect, useMemo, useState } from 'react';
import { LuPackage, LuBuilding2, LuMapPin, LuGlobe, LuPhone, LuShoppingBag, LuShieldCheck, LuBookOpen, LuStethoscope, LuSearch, LuTriangleAlert } from 'react-icons/lu';
import { t, tx, getLang, type Lang } from '../lib/i18n';
import { href } from '../lib/router';
import { COUNTRIES, SPECIALTIES, specById, countryById, cityById, fmtMoney } from '../data/geo';
import { CATEGORIES, SKIN_TYPES, COMPANY_KINDS, catName, skinName, kindName } from '../data/catalog';
import { rest } from '../lib/supa';
import { snap } from '../lib/data';
import { useAuth } from '../lib/auth';
import AdSlot from '../components/AdSlot';
import { A, Section, Avatar, VerifyBadge, cx, inputCls, SampleBadge, SampleNote } from '../components/ui';
import { useMounted } from '../components/Cards';

type M = Partial<Record<Lang, string>>;
const C = {
  products: { en: 'Skin-care products', so: 'Alaabta daryeelka maqaarka', ar: 'منتجات العناية بالبشرة', sw: 'Bidhaa za ngozi', am: 'የቆዳ እንክብካቤ ምርቶች', fr: 'Produits de soin', tr: 'Cilt bakım ürünleri' },
  productsSub: { en: 'Products from verified companies, brands and pharmacies across East Africa.', so: 'Alaab ka timid shirkado, summado iyo farmashiyo la xaqiijiyay oo Bariga Afrika ah.', ar: 'منتجات من شركات وعلامات وصيدليات موثّقة في شرق أفريقيا.', sw: 'Bidhaa kutoka kampuni, chapa na famasia zilizothibitishwa Afrika Mashariki.', am: 'ከተረጋገጡ ኩባንያዎች፣ ብራንዶች እና ፋርማሲዎች የመጡ ምርቶች።', fr: "Produits d'entreprises, marques et pharmacies vérifiées en Afrique de l'Est.", tr: "Doğu Afrika'daki doğrulanmış şirket, marka ve eczanelerden ürünler." },
  tabProducts: { en: 'Products', so: 'Alaabta', ar: 'المنتجات', sw: 'Bidhaa', am: 'ምርቶች', fr: 'Produits', tr: 'Ürünler' },
  tabCompanies: { en: 'Companies', so: 'Shirkadaha', ar: 'الشركات', sw: 'Kampuni', am: 'ኩባንያዎች', fr: 'Entreprises', tr: 'Şirketler' },
  category: { en: 'Category', so: 'Nooca', ar: 'الفئة', sw: 'Aina', am: 'ምድብ', fr: 'Catégorie', tr: 'Kategori' },
  skinType: { en: 'Skin type', so: 'Nooca maqaarka', ar: 'نوع البشرة', sw: 'Aina ya ngozi', am: 'የቆዳ ዓይነት', fr: 'Type de peau', tr: 'Cilt tipi' },
  concern: { en: 'Skin concern', so: 'Dhibaatada maqaarka', ar: 'مشكلة البشرة', sw: 'Tatizo la ngozi', am: 'የቆዳ ችግር', fr: 'Problème de peau', tr: 'Cilt sorunu' },
  kind: { en: 'Type of company', so: 'Nooca shirkadda', ar: 'نوع الشركة', sw: 'Aina ya kampuni', am: 'የኩባንያ ዓይነት', fr: "Type d'entreprise", tr: 'Şirket türü' },
  any: { en: 'All', so: 'Dhammaan', ar: 'الكل', sw: 'Zote', am: 'ሁሉም', fr: 'Tous', tr: 'Tümü' },
  search: { en: 'Search products or brands', so: 'Raadi alaab ama summad', ar: 'ابحث عن منتج أو علامة', sw: 'Tafuta bidhaa au chapa', am: 'ምርት ወይም ብራንድ ይፈልጉ', fr: 'Rechercher un produit ou une marque', tr: 'Ürün veya marka ara' },
  emptyProducts: { en: 'No products listed yet. Companies add their products after Maqaar verifies them.', so: 'Weli alaab lama soo gelin. Shirkaduhu alaabtooda waxay soo gelinayaan marka Maqaar xaqiijiyo.', ar: 'لا توجد منتجات بعد. تضيف الشركات منتجاتها بعد التحقق منها.', sw: 'Hakuna bidhaa bado. Kampuni huongeza bidhaa baada ya kuthibitishwa.', am: 'እስካሁን ምርት የለም።', fr: 'Aucun produit pour le moment. Les entreprises ajoutent leurs produits après vérification.', tr: 'Henüz ürün yok. Şirketler doğrulandıktan sonra ürün ekler.' },
  emptyCompanies: { en: 'No companies listed yet.', so: 'Weli shirkad lama diiwaangelin.', ar: 'لا توجد شركات بعد.', sw: 'Hakuna kampuni bado.', am: 'እስካሁን ኩባንያ የለም።', fr: 'Aucune entreprise pour le moment.', tr: 'Henüz şirket yok.' },
  listCompany: { en: 'List your company', so: 'Diiwaangeli shirkaddaada', ar: 'سجّل شركتك', sw: 'Sajili kampuni yako', am: 'ኩባንያዎን ያስመዝግቡ', fr: 'Inscrire votre entreprise', tr: 'Şirketinizi ekleyin' },
  forCompanies: { en: 'Sell skin-care products?', so: 'Ma iibisaa alaabta maqaarka?', ar: 'هل تبيع منتجات العناية بالبشرة؟', sw: 'Unauza bidhaa za ngozi?', am: 'የቆዳ ምርቶችን ይሸጣሉ?', fr: 'Vous vendez des produits de soin ?', tr: 'Cilt bakım ürünü mü satıyorsunuz?' },
  forCompaniesDesc: { en: 'Brands, distributors and pharmacies can create a verified company page and list products for free.', so: 'Summadaha, qaybiyeyaasha iyo farmashiyaashu waxay bilaash ku samayn karaan bog shirkad oo la xaqiijiyay, alaabtana way soo gelin karaan.', ar: 'يمكن للعلامات والموزعين والصيدليات إنشاء صفحة موثّقة وإدراج المنتجات مجانًا.', sw: 'Chapa, wasambazaji na famasia wanaweza kuunda ukurasa uliothibitishwa bure.', am: 'ብራንዶች፣ አከፋፋዮች እና ፋርማሲዎች በነፃ ገጽ መፍጠር ይችላሉ።', fr: 'Marques, distributeurs et pharmacies peuvent créer une page vérifiée gratuitement.', tr: 'Markalar, distribütörler ve eczaneler ücretsiz doğrulanmış sayfa oluşturabilir.' },
  whereBuy: { en: 'Where to buy', so: 'Meesha laga iibsado', ar: 'أين تشتري', sw: 'Mahali pa kununua', am: 'የት እንደሚገዛ', fr: 'Où acheter', tr: 'Nereden alınır' },
  shopSoon: { en: 'Online ordering on Maqaar opens in a later phase. For now, contact the company directly.', so: 'Dalbashada online ee Maqaar waji dambe ayay furmaysaa. Hadda si toos ah ula xiriir shirkadda.', ar: 'يفتح الطلب عبر الإنترنت في مرحلة لاحقة. تواصل مع الشركة مباشرة حاليًا.', sw: 'Kuagiza mtandaoni kutafunguliwa baadaye. Wasiliana na kampuni moja kwa moja.', am: 'የመስመር ላይ ትዕዛዝ በኋላ ይከፈታል።', fr: 'La commande en ligne ouvrira plus tard. Contactez directement l’entreprise.', tr: 'Çevrimiçi sipariş ileride açılacak. Şimdilik şirketle iletişime geçin.' },
  ingredients: { en: 'Ingredients', so: 'Waxa ku jira', ar: 'المكونات', sw: 'Viambato', am: 'ንጥረ ነገሮች', fr: 'Ingrédients', tr: 'İçindekiler' },
  size: { en: 'Size', so: 'Cabbirka', ar: 'الحجم', sw: 'Ukubwa', am: 'መጠን', fr: 'Contenance', tr: 'Boyut' },
  rx: { en: 'Prescription medicine – use only as advised by a doctor or pharmacist.', so: 'Daawo warqad dhakhtar u baahan – u isticmaal sida dhakhtar ama farmashiiste kuu sheego oo keliya.', ar: 'دواء بوصفة – يُستخدم فقط حسب إرشاد الطبيب أو الصيدلي.', sw: 'Dawa ya agizo – tumia kwa ushauri wa daktari tu.', am: 'የሐኪም ትዕዛዝ መድኃኒት።', fr: 'Médicament sur ordonnance – à utiliser selon l’avis d’un médecin.', tr: 'Reçeteli ilaç – yalnızca doktor önerisiyle kullanın.' },
  safety: { en: 'Sellers confirm their products contain no mercury and no undeclared steroids. Report a product: info@maqaar.com', so: 'Iibiyeyaashu waxay xaqiijiyaan in alaabtoodu aysan lahayn meerkuri iyo steroids aan la sheegin. Ka warbixi alaab: info@maqaar.com', ar: 'يؤكد البائعون خلو منتجاتهم من الزئبق والستيرويدات غير المعلنة. للإبلاغ: info@maqaar.com', sw: 'Wauzaji wanathibitisha bidhaa hazina zebaki wala steroidi zisizotajwa. Ripoti: info@maqaar.com', am: 'ሻጮች ምርቶቻቸው ሜርኩሪ እንደሌላቸው ያረጋግጣሉ።', fr: 'Les vendeurs confirment l’absence de mercure et de corticoïdes non déclarés. Signaler : info@maqaar.com', tr: 'Satıcılar ürünlerinde cıva ve beyan edilmemiş steroid olmadığını onaylar.' },
  products_of: { en: 'Products', so: 'Alaabta', ar: 'المنتجات', sw: 'Bidhaa', am: 'ምርቶች', fr: 'Produits', tr: 'Ürünler' },
  website: { en: 'Website', so: 'Website', ar: 'الموقع', sw: 'Tovuti', am: 'ድረ-ገጽ', fr: 'Site web', tr: 'Web sitesi' },
  serves: { en: 'Delivers to', so: 'Wuxuu gaarsiiyaa', ar: 'يوصّل إلى', sw: 'Husafirisha hadi', am: 'የሚያደርስበት', fr: 'Livre vers', tr: 'Teslimat' },
  notFound: { en: 'Not found or not published yet.', so: 'Lama helin ama weli lama daabicin.', ar: 'غير موجود أو لم يُنشر بعد.', sw: 'Haipatikani au bado haijachapishwa.', am: 'አልተገኘም።', fr: 'Introuvable ou pas encore publié.', tr: 'Bulunamadı veya henüz yayınlanmadı.' },
  conditions: { en: 'Skin conditions A–Z', so: 'Cudurrada maqaarka A–Z', ar: 'أمراض الجلد من الألف إلى الياء', sw: 'Magonjwa ya ngozi A–Z', am: 'የቆዳ በሽታዎች', fr: 'Maladies de peau A–Z', tr: 'A–Z cilt hastalıkları' },
  conditionsSub: { en: 'Plain-language guides to common skin problems. Every article is reviewed by a doctor before it is published.', so: 'Hagayaal fudud oo ku saabsan dhibaatooyinka maqaarka. Maqaal kasta dhakhtar ayaa dib u eega ka hor inta aan la daabicin.', ar: 'أدلة مبسطة لمشكلات الجلد الشائعة. يراجع طبيب كل مقال قبل نشره.', sw: 'Miongozo rahisi ya matatizo ya ngozi. Kila makala hukaguliwa na daktari.', am: 'ቀላል መመሪያዎች። እያንዳንዱ ጽሑፍ በሐኪም ይገመገማል።', fr: 'Guides simples sur les problèmes de peau. Chaque article est relu par un médecin.', tr: 'Yaygın cilt sorunlarına sade rehberler. Her makale bir doktor tarafından incelenir.' },
  noConditions: { en: 'Articles are being written and reviewed by doctors. Check back soon.', so: 'Maqaallada waa la qorayaa, dhakhaatiirna way dib u eegayaan. Dhowaan soo noqo.', ar: 'تتم كتابة المقالات ومراجعتها من قبل الأطباء. عُد قريبًا.', sw: 'Makala zinaandikwa na kukaguliwa. Rudi hivi karibuni.', am: 'ጽሑፎች በመዘጋጀት ላይ ናቸው።', fr: 'Les articles sont en cours de rédaction et de relecture médicale.', tr: 'Makaleler yazılıyor ve doktorlarca inceleniyor.' },
  reviewed: { en: 'Medically reviewed by', so: 'Waxaa dib u eegay', ar: 'راجعه طبيًا', sw: 'Imekaguliwa na', am: 'የገመገሙት', fr: 'Relu par', tr: 'Tıbbi inceleme:' },
  notTranslated: { en: 'This article is not yet available in your language; showing the reviewed version.', so: 'Maqaalkan weli luqaddaada laguma heli karo; waxaa la muujinayaa nuqulka la eegay.', ar: 'هذا المقال غير متاح بلغتك بعد؛ نعرض النسخة المراجعة.', sw: 'Makala hii bado haipo kwa lugha yako.', am: 'ይህ ጽሑፍ በቋንቋዎ ገና የለም።', fr: "Cet article n'est pas encore disponible dans votre langue.", tr: 'Bu makale henüz dilinizde yok.' },
  seeDoctors: { en: 'Find a dermatologist for this', so: 'Hel dhakhtar arrintan ah', ar: 'ابحث عن طبيب جلدية لهذه الحالة', sw: 'Tafuta daktari wa ngozi', am: 'ሐኪም ያግኙ', fr: 'Trouver un dermatologue', tr: 'Bu konuda dermatolog bul' },
  disclaimer: { en: 'This information does not replace a consultation. See a doctor if symptoms are severe, spreading or not improving.', so: 'Macluumaadkani ma beddelo la-tashi. Dhakhtar u tag haddii calaamaduhu daran yihiin, faafayaan ama aysan soo fiicnaanayn.', ar: 'لا تغني هذه المعلومات عن الاستشارة. راجع طبيبًا إذا كانت الأعراض شديدة أو منتشرة.', sw: 'Taarifa hii haichukui nafasi ya ushauri wa daktari.', am: 'ይህ መረጃ ምክክርን አይተካም።', fr: 'Ces informations ne remplacent pas une consultation.', tr: 'Bu bilgi muayenenin yerini tutmaz.' },
} satisfies Record<string, M>;
export const c = (k: keyof typeof C) => tx(C[k]);

export interface Product { id: string; slug: string; name: string; brand: string | null; category: string; skin_types: string[]; concerns: string[]; description: Record<string, string> | null; ingredients: string | null; size: string | null; price: number | null; currency: string | null; price_status: string; where_to_buy: string | null; image_url: string | null; prescription_only: boolean; is_sample?: boolean; companies?: Company }
export interface Company { id: string; slug: string; name: string; kind: string; about: Record<string, string> | null; logo_url: string | null; country_id: string; city_id: string | null; address: string | null; phone: string | null; email: string | null; website: string | null; countries_served: string[]; verification: string; is_sample?: boolean }
export const P_COLS = 'id,slug,name,brand,category,skin_types,concerns,description,ingredients,size,price,currency,price_status,where_to_buy,image_url,prescription_only,is_sample,companies(id,slug,name,kind,is_sample,logo_url,country_id,city_id,phone,email,website,verification,countries_served,about,address)';
export const C_COLS = 'id,slug,name,kind,is_sample,about,logo_url,country_id,city_id,address,phone,email,website,countries_served,verification';
const pick = (m: Record<string, string> | null | undefined) => (m ? m[getLang()] || m.en || Object.values(m)[0] || '' : '');
const usd = (p: Product) => (p.price == null ? null : p.currency && p.currency !== 'USD' ? null : +p.price);

/** Starts from the build snapshot (complete HTML), then refreshes from Supabase in the browser. */
function useFetch<T>(path: string | null, deps: unknown[] = [], initial: T | null = null) {
  const [data, setData] = useState<T | null>(initial); const [err, setErr] = useState('');
  useEffect(() => { if (!path) return; let ok = true; rest<T>(path).then(d => ok && setData(d)).catch(e => ok && setErr(e.message)); return () => { ok = false; }; }, [path, ...deps]);
  return { data, err };
}
const sel = 'rounded-full border border-brand-200 bg-white px-3 py-2 text-sm';

function ProductThumb({ p, big }: { p: Product; big?: boolean }) {
  return p.image_url
    ? <img src={p.image_url} alt="" loading="lazy" className={cx('w-full rounded-2xl bg-brand-50 object-contain', big ? 'aspect-square' : 'aspect-[4/3]')} />
    : <div className={cx('grid w-full place-items-center rounded-2xl bg-brand-50 text-brand-300', big ? 'aspect-square' : 'aspect-[4/3]')}><LuPackage className={big ? 'size-20' : 'size-10'} aria-hidden /></div>;
}
const Price = ({ p }: { p: Product }) => p.price == null ? null : <span className="font-bold">{usd(p) != null ? fmtMoney(usd(p)!) : `${p.currency} ${(+p.price).toLocaleString()}`}{p.price_status !== 'confirmed' && <span className="ms-1.5 rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-normal text-slate-600">{t('p.estimated')}</span>}</span>;

export function ProductCard({ p }: { p: Product }) {
  const lang = getLang();
  return (
    <A to={href(lang, 'product', p.slug)} className="flex flex-col gap-3 rounded-3xl border border-brand-100 bg-white p-4 transition-shadow hover:shadow-md">
      <ProductThumb p={p} />
      <div className="min-w-0">{p.is_sample && <SampleBadge />}<div className="text-xs text-navy-600">{p.brand || p.companies?.name}</div><div className="font-bold leading-snug text-navy-900">{p.name}</div></div>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 text-sm"><span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs text-brand-700">{tx(catName(p.category))}</span><Price p={p} /></div>
    </A>
  );
}

function CompanyCard({ co }: { co: Company }) {
  const lang = getLang(); const ci = co.city_id ? cityById(co.city_id) : null;
  return (
    <A to={href(lang, 'company', co.slug)} className="flex gap-4 rounded-3xl border border-brand-100 bg-white p-5 hover:border-brand-300">
      {co.logo_url ? <img src={co.logo_url} alt="" className="size-16 shrink-0 rounded-2xl border border-brand-100 object-contain" /> : <Avatar name={co.name} square />}
      <div className="min-w-0"><div className="flex flex-wrap items-center gap-2">{co.is_sample && <SampleBadge />}<VerifyBadge s={co.verification as 'verified'} /></div><div className="font-bold">{co.name}</div><div className="text-sm text-navy-600">{tx(kindName(co.kind))} · {ci ? tx(ci.city.name) + ', ' : ''}{tx(countryById(co.country_id)?.name)}</div></div>
    </A>
  );
}

function ForCompanies() {
  const lang = getLang();
  return (
    <div className="flex flex-col items-start justify-between gap-4 rounded-3xl bg-navy-900 p-6 text-white md:flex-row md:items-center">
      <div><h2 className="text-xl font-bold">{c('forCompanies')}</h2><p className="mt-1 max-w-xl text-sm text-white/80">{c('forCompaniesDesc')}</p></div>
      <A to={href(lang, 'signup', undefined, { as: 'company' })} className="shrink-0 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-brand-700">{c('listCompany')}</A>
    </div>
  );
}

/* ───────── /products ───────── */
export function ProductsPage({ q }: { q: URLSearchParams }) {
  const m = useMounted();
  const [tab, setTab] = useState<'products' | 'companies'>('products');
  const [f, setF] = useState({ q: '', cat: '', skin: '', concern: '', country: '', kind: '' });
  useEffect(() => { if (!m) return; setTab(q.get('tab') === 'companies' ? 'companies' : 'products'); setF(x => ({ ...x, cat: q.get('cat') || '', concern: q.get('concern') || '' })); }, [m, q.toString()]);
  const prods = useFetch<Product[]>(`products?status=eq.published&select=${P_COLS}&order=created_at.desc&limit=500`, [], (snap().p as Product[]) || null);
  const cos = useFetch<Company[]>(`companies?status=eq.published&select=${C_COLS}&order=name.asc&limit=500`, [], (snap().co as Company[]) || null);
  const list = useMemo(() => (prods.data || []).filter(p => p.companies &&
    (!f.cat || p.category === f.cat) && (!f.skin || p.skin_types.includes(f.skin) || p.skin_types.includes('all')) && (!f.concern || p.concerns.includes(f.concern)) &&
    (!f.country || p.companies.country_id === f.country || (p.companies.countries_served || []).includes(f.country)) &&
    (!f.q || `${p.name} ${p.brand || ''} ${p.companies.name}`.toLowerCase().includes(f.q.toLowerCase()))), [prods.data, f]);
  const clist = useMemo(() => (cos.data || []).filter(co => (!f.kind || co.kind === f.kind) && (!f.country || co.country_id === f.country || co.countries_served?.includes(f.country)) && (!f.q || co.name.toLowerCase().includes(f.q.toLowerCase()))), [cos.data, f]);
  const loading = tab === 'products' ? !prods.data && !prods.err : !cos.data && !cos.err;
  return (
    <>
      <div className="border-b border-brand-100 bg-brand-50/60"><div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <h1 className="text-3xl font-extrabold tracking-tight">{c('products')}</h1><p className="mt-2 max-w-3xl text-navy-600">{c('productsSub')}</p>
        <div className="mt-5 inline-flex rounded-full bg-white p-1 text-sm font-semibold shadow-sm" role="tablist">
          {(['products', 'companies'] as const).map(k => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cx('inline-flex items-center gap-1.5 rounded-full px-4 py-2', tab === k ? 'bg-brand-600 text-white' : 'text-navy-800')}>{k === 'products' ? <LuPackage className="size-4" /> : <LuBuilding2 className="size-4" />}{k === 'products' ? c('tabProducts') : c('tabCompanies')}</button>)}
        </div>
      </div></div>
      <Section className="pt-6">
        <div className="mb-6 flex flex-wrap items-center gap-2">
          <label className="relative min-w-56 flex-1"><LuSearch className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-brand-600" aria-hidden /><span className="sr-only">{c('search')}</span>
            <input value={f.q} onChange={e => setF({ ...f, q: e.target.value })} placeholder={c('search')} className={cx(inputCls, 'rounded-full ps-9!')} /></label>
          {tab === 'products' && <>
            <select aria-label={c('category')} className={sel} value={f.cat} onChange={e => setF({ ...f, cat: e.target.value })}><option value="">{c('category')}: {c('any')}</option>{CATEGORIES.map(x => <option key={x.id} value={x.id}>{tx(x.name)}</option>)}</select>
            <select aria-label={c('skinType')} className={sel} value={f.skin} onChange={e => setF({ ...f, skin: e.target.value })}><option value="">{c('skinType')}: {c('any')}</option>{SKIN_TYPES.filter(x => x.id !== 'all').map(x => <option key={x.id} value={x.id}>{tx(x.name)}</option>)}</select>
            <select aria-label={c('concern')} className={sel} value={f.concern} onChange={e => setF({ ...f, concern: e.target.value })}><option value="">{c('concern')}: {c('any')}</option>{SPECIALTIES.map(x => <option key={x.id} value={x.id}>{tx(x.name)}</option>)}</select>
          </>}
          {tab === 'companies' && <select aria-label={c('kind')} className={sel} value={f.kind} onChange={e => setF({ ...f, kind: e.target.value })}><option value="">{c('kind')}: {c('any')}</option>{COMPANY_KINDS.map(x => <option key={x.id} value={x.id}>{tx(x.name)}</option>)}</select>}
          <select aria-label={t('search.country')} className={sel} value={f.country} onChange={e => setF({ ...f, country: e.target.value })}><option value="">{t('search.allCountries')}</option>{COUNTRIES.map(x => <option key={x.id} value={x.id}>{tx(x.name)}</option>)}</select>
        </div>
        {loading && <p className="text-navy-600">…</p>}
        {tab === 'products' && prods.data && (list.length ? <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">{list.map(p => <ProductCard key={p.id} p={p} />)}</div> : <p className="rounded-3xl border border-dashed border-brand-200 p-10 text-center text-navy-800">{prods.data.length ? t('f.none') : c('emptyProducts')}</p>)}
        {tab === 'companies' && cos.data && (clist.length ? <div className="grid gap-4 md:grid-cols-2">{clist.map(co => <CompanyCard key={co.id} co={co} />)}</div> : <p className="rounded-3xl border border-dashed border-brand-200 p-10 text-center text-navy-800">{cos.data.length ? t('f.none') : c('emptyCompanies')}</p>)}
        <p className="mt-6 flex items-start gap-2 text-xs text-navy-600"><LuShieldCheck className="mt-0.5 size-4 shrink-0 text-ok-600" aria-hidden />{c('safety')}</p>
        <div className="mt-6"><AdSlot placement="products" /></div>
        <div className="mt-8"><ForCompanies /></div>
      </Section>
    </>
  );
}

/* ───────── /product/?s= ───────── */
export function ProductPage({ q, id }: { q: URLSearchParams; id?: string }) {
  const lang = getLang(); const m = useMounted(); const slug = id || (m ? q.get('s') : null);
  const init = (snap().p as Product[] | undefined)?.filter(x => x.slug === slug);
  const { data, err } = useFetch<Product[]>(slug ? `products?slug=eq.${encodeURIComponent(slug)}&select=${P_COLS}` : null, [], init?.length ? init : null);
  useEffect(() => { if (data?.[0]) document.title = `${data[0].name} | Maqaar.com`; }, [data]);
  if (!data && !err) return <Section><p className="text-navy-600">…</p></Section>;
  const p = data?.[0]; if (!p || !p.companies) return <Section><p>{c('notFound')}</p><A to={href(lang, 'products')} className="mt-4 inline-block font-semibold text-brand-700">{c('products')}</A></Section>;
  const co = p.companies;
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <nav className="mb-4 text-sm text-navy-600" aria-label="Breadcrumb"><A to={href(lang, 'products')} className="hover:underline">{c('products')}</A> / <A to={href(lang, 'products', undefined, { cat: p.category })} className="hover:underline">{tx(catName(p.category))}</A></nav>
      <div className="grid gap-8 md:grid-cols-[minmax(0,420px)_1fr]">
        <ProductThumb p={p} big />
        <div>
          <A to={href(lang, 'company', co.slug)} className="text-sm font-semibold text-brand-700 hover:underline">{p.brand || co.name}</A>
          {p.is_sample && <SampleNote kind="product" />}
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight">{p.name}</h1>
          <div className="mt-3 flex flex-wrap gap-2 text-xs">
            <span className="rounded-full bg-brand-50 px-2.5 py-1 text-brand-700">{tx(catName(p.category))}</span>
            {p.skin_types.map(s => <span key={s} className="rounded-full border border-brand-100 px-2.5 py-1">{tx(skinName(s))}</span>)}
            {p.concerns.map(s => <A key={s} to={href(lang, 'specialty', s)} className="rounded-full border border-brand-100 px-2.5 py-1 hover:border-brand-300">{tx(specById(s)?.name)}</A>)}
          </div>
          <div className="mt-4 text-xl"><Price p={p} />{p.size && <span className="ms-3 text-sm text-navy-600">{c('size')}: {p.size}</span>}</div>
          {p.prescription_only && <p className="mt-4 flex gap-2 rounded-xl bg-warn-50 p-3 text-sm text-warn-700"><LuTriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />{c('rx')}</p>}
          {pick(p.description) && <p className="mt-5 whitespace-pre-line text-navy-800">{pick(p.description)}</p>}
          {p.ingredients && <details className="mt-5 rounded-2xl border border-brand-100 p-4 text-sm"><summary className="cursor-pointer font-semibold">{c('ingredients')}</summary><p className="mt-2 text-navy-800">{p.ingredients}</p></details>}
          <div className="mt-6 rounded-2xl border border-brand-100 bg-brand-50/50 p-4 text-sm">
            <h2 className="flex items-center gap-2 font-bold"><LuShoppingBag className="size-4 text-brand-600" aria-hidden />{c('whereBuy')}</h2>
            {p.where_to_buy && <p className="mt-1 whitespace-pre-line text-navy-800">{p.where_to_buy}</p>}
            <div className="mt-3 flex flex-wrap gap-3">
              {co.phone && <a href={`tel:${co.phone}`} dir="ltr" className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 font-semibold text-brand-700"><LuPhone className="size-4" />{co.phone}</a>}
              {co.website && <a href={co.website} target="_blank" rel="noopener nofollow" className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 font-semibold text-brand-700"><LuGlobe className="size-4" />{c('website')}</a>}
            </div>
            {!p.prescription_only && !p.is_sample && <OrderForm p={p} />}
            <p className="mt-3 text-xs text-navy-600">{tx({ en: 'You pay the company directly on delivery or as they confirm. Maqaar does not take payment for products yet.', so: 'Lacagta shirkadda ayaad si toos ah u siinaysaa marka alaabta lagu keeno ama sida ay xaqiijiso. Maqaar weli lacagta alaabta ma qaado.' })}</p>
          </div>
          <p className="mt-4 flex items-start gap-2 text-xs text-navy-600"><LuShieldCheck className="mt-0.5 size-4 shrink-0 text-ok-600" aria-hidden />{c('safety')}</p>
        </div>
      </div>
    </div>
  );
}

function OrderForm({ p }: { p: Product }) {
  const lang = getLang(); const auth = useAuth();
  const [open, setOpen] = useState(false); const [f, setF] = useState({ qty: 1, phone: '', city: p.companies?.city_id || '', address: '', note: '' });
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle'); const [e, setE] = useState('');
  if (state === 'done') return <p role="status" className="mt-3 rounded-xl bg-ok-50 p-3 text-ok-600">{tx({ en: 'Order sent. The company will call you to confirm.', so: 'Dalabka waa la diray. Shirkaddu way kuu soo wici doontaa si ay u xaqiijiso.' })}</p>;
  if (!open) return <button onClick={() => setOpen(true)} className="mt-3 inline-flex items-center gap-2 rounded-full bg-brand-600 px-5 py-2.5 font-semibold text-white"><LuShoppingBag className="size-4" />{tx({ en: 'Order this product', so: 'Dalbo alaabtan' })}</button>;
  if (!auth.session) return <p className="mt-3">{tx({ en: 'Log in to order.', so: 'Gal si aad u dalbato.' })} <A to={href(lang, 'login')} className="font-semibold text-brand-700 underline">{t('nav.login')}</A></p>;
  const send = async (ev: React.FormEvent) => { ev.preventDefault(); setState('busy'); setE('');
    try { await rest('product_orders', { method: 'POST', body: JSON.stringify({ company_id: p.companies!.id, product_id: p.id, qty: f.qty, phone: f.phone, city_id: f.city || null, address: f.address || null, note: f.note || null }) }); setState('done'); } catch (x) { setE((x as Error).message); setState('idle'); } };
  return <form onSubmit={send} className="mt-3 grid gap-2 rounded-xl bg-white p-3 sm:grid-cols-2">
    <input type="number" min={1} max={100} aria-label="Qty" className={inputCls} value={f.qty} onChange={ev => setF({ ...f, qty: +ev.target.value })} />
    <input required type="tel" dir="ltr" placeholder={tx({ en: 'Phone', so: 'Telefoon' })} className={inputCls} value={f.phone} onChange={ev => setF({ ...f, phone: ev.target.value })} />
    <select aria-label="City" className={inputCls} value={f.city} onChange={ev => setF({ ...f, city: ev.target.value })}><option value="">{t('search.city')}</option>{COUNTRIES.flatMap(co => co.cities).map(ci => <option key={ci.id} value={ci.id}>{tx(ci.name)}</option>)}</select>
    <input placeholder={tx({ en: 'Delivery address', so: 'Cinwaanka keenista' })} className={inputCls} value={f.address} onChange={ev => setF({ ...f, address: ev.target.value })} />
    <input placeholder={tx({ en: 'Note', so: 'Qoraal' })} className={cx(inputCls, 'sm:col-span-2')} value={f.note} onChange={ev => setF({ ...f, note: ev.target.value })} />
    {e && <p className="text-sm text-rose-700 sm:col-span-2">{e}</p>}
    <button disabled={state === 'busy'} className="rounded-full bg-brand-600 py-2.5 font-semibold text-white sm:col-span-2">{tx({ en: 'Send order', so: 'Dir dalabka' })}</button>
  </form>;
}

/* ───────── /company/?s= ───────── */
export function CompanyPage({ q, id }: { q: URLSearchParams; id?: string }) {
  const lang = getLang(); const m = useMounted(); const slug = id || (m ? q.get('s') : null);
  const init = (snap().co as Company[] | undefined)?.filter(x => x.slug === slug);
  const { data, err } = useFetch<Company[]>(slug ? `companies?slug=eq.${encodeURIComponent(slug)}&select=${C_COLS}` : null, [], init?.length ? init : null);
  const co = data?.[0];
  const initP = co ? (snap().p as Product[] | undefined)?.filter(x => x.companies?.id === co.id) : undefined;
  const prods = useFetch<Product[]>(co ? `products?company_id=eq.${co.id}&status=eq.published&select=${P_COLS}&order=name.asc` : null, [co?.id], initP || null);
  useEffect(() => { if (co) document.title = `${co.name} | Maqaar.com`; }, [co]);
  if (!data && !err) return <Section><p className="text-navy-600">…</p></Section>;
  if (!co) return <Section><p>{c('notFound')}</p></Section>;
  const ci = co.city_id ? cityById(co.city_id) : null;
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <nav className="mb-4 text-sm text-navy-600" aria-label="Breadcrumb"><A to={href(lang, 'products', undefined, { tab: 'companies' })} className="hover:underline">{c('tabCompanies')}</A> / <span className="text-navy-900">{co.name}</span></nav>
      <div className="flex flex-col gap-5 rounded-3xl border border-brand-100 bg-gradient-to-br from-brand-50 to-warm p-6 sm:flex-row">
        {co.logo_url ? <img src={co.logo_url} alt="" className="size-24 shrink-0 rounded-2xl border border-brand-100 bg-white object-contain" /> : <Avatar name={co.name} size="lg" square />}
        <div className="min-w-0 flex-1">
          <VerifyBadge s={co.verification as 'verified'} />
          {co.is_sample && <SampleNote kind="company" />}
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight">{co.name}</h1>
          <p className="text-navy-600">{tx(kindName(co.kind))}</p>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-navy-800">
            <span className="flex items-center gap-1.5"><LuMapPin className="size-4 text-brand-600" aria-hidden />{co.address ? co.address + ' · ' : ''}{ci ? tx(ci.city.name) + ', ' : ''}{tx(countryById(co.country_id)?.name)}</span>
            {co.phone && <a href={`tel:${co.phone}`} dir="ltr" className="flex items-center gap-1.5 hover:text-brand-700"><LuPhone className="size-4 text-brand-600" aria-hidden />{co.phone}</a>}
            {co.website && <a href={co.website} target="_blank" rel="noopener nofollow" className="flex items-center gap-1.5 hover:text-brand-700"><LuGlobe className="size-4 text-brand-600" aria-hidden />{c('website')}</a>}
          </div>
          {co.countries_served?.length > 0 && <p className="mt-2 text-sm text-navy-600">{c('serves')}: {co.countries_served.map(x => tx(countryById(x)?.name)).join(', ')}</p>}
        </div>
      </div>
      {pick(co.about) && <p className="mt-6 max-w-3xl whitespace-pre-line text-navy-800">{pick(co.about)}</p>}
      <h2 className="mt-8 text-xl font-bold">{c('products_of')} {prods.data && <span className="text-navy-600">({prods.data.length})</span>}</h2>
      <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">{prods.data?.map(p => <ProductCard key={p.id} p={{ ...p }} />)}</div>
      {prods.data?.length === 0 && <p className="mt-2 text-navy-600">—</p>}
    </div>
  );
}

/* ───────── /conditions and /condition/?s= ───────── */
interface Cond { id: string; slug: string; name: Record<string, string>; summary: Record<string, string> | null; body: Record<string, string> | null; specialty_id: string | null; reviewed_by: string | null; reviewed_at: string | null }

export function ConditionsPage() {
  const lang = getLang(); const m = useMounted();
  const { data } = useFetch<Cond[]>('conditions?status=eq.published&select=id,slug,name,summary,specialty_id&order=slug.asc', [], (snap().k as Cond[]) || null);
  const sorted = (data || []).slice().sort((a, b) => pick(a.name).localeCompare(pick(b.name), lang));
  return (
    <Section>
      <h1 className="text-3xl font-extrabold tracking-tight">{c('conditions')}</h1>
      <p className="mt-2 max-w-3xl text-navy-600">{c('conditionsSub')}</p>
      {!data && m && <p className="mt-6 text-navy-600">…</p>}
      {data && data.length === 0 && <p className="mt-8 rounded-3xl border border-dashed border-brand-200 p-10 text-center text-navy-800">{c('noConditions')}</p>}
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {sorted.map(x => <A key={x.id} to={href(lang, 'condition', x.slug)} className="flex gap-3 rounded-3xl border border-brand-100 p-5 hover:border-brand-300">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600"><LuBookOpen className="size-5" aria-hidden /></span>
          <span><span className="block font-bold">{pick(x.name)}</span><span className="mt-1 line-clamp-2 block text-sm text-navy-600">{pick(x.summary)}</span></span></A>)}
      </div>
      <p className="mt-8 text-xs text-navy-600">{c('disclaimer')}</p>
    </Section>
  );
}

function Body({ text }: { text: string }) {
  return <div className="space-y-4 text-navy-800">{text.split(/\n{2,}/).map((b, i) => b.startsWith('## ') ? <h2 key={i} className="pt-2 text-xl font-bold text-navy-900">{b.slice(3)}</h2>
    : /^[-•] /m.test(b) ? <ul key={i} className="list-disc space-y-1 ps-5">{b.split('\n').map((l, j) => <li key={j}>{l.replace(/^[-•]\s*/, '')}</li>)}</ul>
    : <p key={i} className="whitespace-pre-line leading-relaxed">{b}</p>)}</div>;
}

export function ConditionPage({ q, id }: { q: URLSearchParams; id?: string }) {
  const lang = getLang(); const m = useMounted(); const slug = id || (m ? q.get('s') : null);
  const init = (snap().k as Cond[] | undefined)?.filter(x => x.slug === slug && x.body);
  const { data, err } = useFetch<Cond[]>(slug ? `conditions?slug=eq.${encodeURIComponent(slug)}&status=eq.published&select=*` : null, [], init?.length ? init : null);
  const x = data?.[0];
  useEffect(() => { if (x) document.title = `${pick(x.name)} | Maqaar.com`; }, [x]);
  if (!data && !err) return <Section><p className="text-navy-600">…</p></Section>;
  if (!x) return <Section><p>{c('notFound')}</p></Section>;
  const hasLang = !!x.body?.[lang];
  return (
    <Section className="max-w-3xl">
      <nav className="mb-4 text-sm text-navy-600" aria-label="Breadcrumb"><A to={href(lang, 'conditions')} className="hover:underline">{c('conditions')}</A></nav>
      <h1 className="text-4xl font-extrabold tracking-tight">{pick(x.name)}</h1>
      {pick(x.summary) && <p className="mt-3 text-lg text-navy-600">{pick(x.summary)}</p>}
      <p className="mt-4 flex items-center gap-2 text-sm text-ok-600"><LuShieldCheck className="size-4" aria-hidden />{c('reviewed')} <b>{x.reviewed_by}</b> · {x.reviewed_at && new Date(x.reviewed_at).toLocaleDateString(lang)}</p>
      {!hasLang && <p className="mt-4 rounded-xl bg-brand-50 p-3 text-sm text-navy-800">{c('notTranslated')}</p>}
      <article className="mt-8"><Body text={pick(x.body)} /></article>
      <div className="mt-10 flex flex-wrap gap-3">
        <A to={x.specialty_id ? href(lang, 'specialty', x.specialty_id) : href(lang, 'doctors')} className="inline-flex items-center gap-2 rounded-full bg-brand-600 px-5 py-2.5 font-semibold text-white"><LuStethoscope className="size-4" aria-hidden />{c('seeDoctors')}</A>
        {x.specialty_id && <A to={href(lang, 'products', undefined, { concern: x.specialty_id })} className="inline-flex items-center gap-2 rounded-full border border-brand-200 px-5 py-2.5 font-semibold"><LuPackage className="size-4" aria-hidden />{c('products')}</A>}
      </div>
      <p className="mt-8 rounded-xl bg-warn-50 p-4 text-sm text-warn-700">{c('disclaimer')} {t('ft.emergency')}</p>
    </Section>
  );
}

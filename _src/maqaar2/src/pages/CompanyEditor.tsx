import React, { useEffect, useState } from 'react';
import { LuImagePlus, LuPlus, LuPencil, LuTrash2, LuCheck, LuClock, LuBadgeCheck, LuCircleAlert, LuUpload, LuPackage } from 'react-icons/lu';
import { t, tx, getLang, type Lang } from '../lib/i18n';
import { href } from '../lib/router';
import { COUNTRIES, SPECIALTIES, countryById } from '../data/geo';
import { CATEGORIES, SKIN_TYPES, COMPANY_KINDS } from '../data/catalog';
import { rest, insert, patch, del, rpc, upload, SUPABASE_URL } from '../lib/supa';
import { A, Field, inputCls, Btn, cx } from '../components/ui';
import { s as as_ } from './Account';

type M = Partial<Record<Lang, string>>;
const E = {
  company: { en: 'Your company', so: 'Shirkaddaada', ar: 'شركتك', sw: 'Kampuni yako', am: 'ኩባንያዎ', fr: 'Votre entreprise', tr: 'Şirketiniz' },
  name: { en: 'Company name', so: 'Magaca shirkadda', ar: 'اسم الشركة', sw: 'Jina la kampuni', am: 'የኩባንያ ስም', fr: "Nom de l'entreprise", tr: 'Şirket adı' },
  logo: { en: 'Logo', so: 'Astaanta (logo)', ar: 'الشعار', sw: 'Nembo', am: 'አርማ', fr: 'Logo', tr: 'Logo' },
  serves: { en: 'Countries you deliver to', so: 'Waddammada aad gaarsiisaan', ar: 'الدول التي توصلون إليها', sw: 'Nchi mnazosafirisha', am: 'የሚያደርሱባቸው ሀገራት', fr: 'Pays livrés', tr: 'Teslimat ülkeleri' },
  email: { en: 'Public email', so: 'Email-ka dadweynaha', ar: 'البريد العام', sw: 'Barua pepe ya umma', am: 'የሕዝብ ኢሜይል', fr: 'E-mail public', tr: 'Genel e-posta' },
  website: { en: 'Website', so: 'Website', ar: 'الموقع', sw: 'Tovuti', am: 'ድረ-ገጽ', fr: 'Site web', tr: 'Web sitesi' },
  products: { en: 'Your products', so: 'Alaabtaada', ar: 'منتجاتك', sw: 'Bidhaa zako', am: 'ምርቶችዎ', fr: 'Vos produits', tr: 'Ürünleriniz' },
  addProduct: { en: 'Add product', so: 'Ku dar alaab', ar: 'أضف منتجًا', sw: 'Ongeza bidhaa', am: 'ምርት ያክሉ', fr: 'Ajouter un produit', tr: 'Ürün ekle' },
  pName: { en: 'Product name', so: 'Magaca alaabta', ar: 'اسم المنتج', sw: 'Jina la bidhaa', am: 'የምርት ስም', fr: 'Nom du produit', tr: 'Ürün adı' },
  brand: { en: 'Brand', so: 'Summadda', ar: 'العلامة', sw: 'Chapa', am: 'ብራንድ', fr: 'Marque', tr: 'Marka' },
  desc: { en: 'Description', so: 'Sharraxaad', ar: 'الوصف', sw: 'Maelezo', am: 'መግለጫ', fr: 'Description', tr: 'Açıklama' },
  ingr: { en: 'Ingredients (as on the pack)', so: 'Waxa ku jira (sida baakadda ku qoran)', ar: 'المكونات (كما على العبوة)', sw: 'Viambato', am: 'ንጥረ ነገሮች', fr: 'Ingrédients (comme sur l’emballage)', tr: 'İçindekiler' },
  size: { en: 'Size (e.g. 50 ml)', so: 'Cabbirka (tusaale 50 ml)', ar: 'الحجم', sw: 'Ukubwa', am: 'መጠን', fr: 'Contenance', tr: 'Boyut' },
  price: { en: 'Price', so: 'Qiimaha', ar: 'السعر', sw: 'Bei', am: 'ዋጋ', fr: 'Prix', tr: 'Fiyat' },
  where: { en: 'Where to buy (shops, delivery, WhatsApp…)', so: 'Meesha laga iibsado (dukaamo, keenis, WhatsApp…)', ar: 'أين تشتري', sw: 'Mahali pa kununua', am: 'የት እንደሚገዛ', fr: 'Où acheter', tr: 'Nereden alınır' },
  image: { en: 'Photo', so: 'Sawir', ar: 'صورة', sw: 'Picha', am: 'ፎቶ', fr: 'Photo', tr: 'Fotoğraf' },
  rx: { en: 'Prescription-only medicine', so: 'Daawo warqad dhakhtar u baahan', ar: 'دواء بوصفة فقط', sw: 'Dawa ya agizo pekee', am: 'የሐኪም ትዕዛዝ ብቻ', fr: 'Sur ordonnance uniquement', tr: 'Yalnızca reçeteli' },
  mercury: { en: 'I confirm this product contains no mercury and no undeclared steroids or hydroquinone, and is legally sold in the countries listed.', so: 'Waxaan xaqiijinayaa in alaabtan aysan lahayn meerkuri, steroids ama hydroquinone aan la sheegin, oo si sharci ah looga iibiyo waddammada aan qoray.', ar: 'أؤكد أن المنتج خالٍ من الزئبق والستيرويدات والهيدروكينون غير المعلنة ويُباع قانونيًا.', sw: 'Nathibitisha bidhaa haina zebaki, steroidi au hydroquinone isiyotajwa, na inauzwa kihalali.', am: 'ሜርኩሪ እንደሌለው አረጋግጣለሁ።', fr: 'Je confirme : sans mercure, sans corticoïdes ni hydroquinone non déclarés, vente légale.', tr: 'Ürünün cıva, beyan edilmemiş steroid veya hidrokinon içermediğini onaylıyorum.' },
  publish: { en: 'Show on Maqaar', so: 'Ku muuji Maqaar', ar: 'اعرض على مقار', sw: 'Onyesha kwenye Maqaar', am: 'በማቃር አሳይ', fr: 'Afficher sur Maqaar', tr: "Maqaar'da göster" },
  draft: { en: 'Draft', so: 'Qabyo', ar: 'مسودة', sw: 'Rasimu', am: 'ረቂቅ', fr: 'Brouillon', tr: 'Taslak' },
  live: { en: 'Visible', so: 'Muuqda', ar: 'ظاهر', sw: 'Inaonekana', am: 'የሚታይ', fr: 'Visible', tr: 'Görünür' },
  hidden: { en: 'Hidden by Maqaar', so: 'Maqaar ayaa qariyay', ar: 'أخفاه مقار', sw: 'Imefichwa', am: 'ተደብቋል', fr: 'Masqué par Maqaar', tr: 'Maqaar tarafından gizlendi' },
  delConfirm: { en: 'Delete this product?', so: 'Ma tirtiraa alaabtan?', ar: 'حذف هذا المنتج؟', sw: 'Futa bidhaa hii?', am: 'ይህን ምርት ልሰርዝ?', fr: 'Supprimer ce produit ?', tr: 'Bu ürün silinsin mi?' },
  cancel: { en: 'Cancel', so: 'Jooji', ar: 'إلغاء', sw: 'Ghairi', am: 'ሰርዝ', fr: 'Annuler', tr: 'İptal' },
  live_note: { en: 'Products appear to the public once your company is verified.', so: 'Alaabtu dadweynaha way u muuqataa marka shirkaddaada la xaqiijiyo.', ar: 'تظهر المنتجات للعامة بعد التحقق من شركتك.', sw: 'Bidhaa zitaonekana baada ya kampuni kuthibitishwa.', am: 'ኩባንያዎ ከተረጋገጠ በኋላ ምርቶች ይታያሉ።', fr: 'Les produits sont visibles une fois l’entreprise vérifiée.', tr: 'Şirketiniz doğrulanınca ürünler görünür.' },
  regDoc: { en: 'Business registration / trade licence', so: 'Diiwaangelinta ganacsiga / shatiga', ar: 'السجل التجاري', sw: 'Usajili wa biashara', am: 'የንግድ ፈቃድ', fr: 'Registre du commerce', tr: 'Ticaret sicili' },
  importDoc: { en: 'Import / pharmacy licence (if any)', so: 'Shatiga soo-dejinta / farmashiyaha (haddii uu jiro)', ar: 'ترخيص الاستيراد / الصيدلية', sw: 'Leseni ya uagizaji / famasia', am: 'የማስመጣት ፈቃድ', fr: "Licence d'importation / pharmacie", tr: 'İthalat / eczane ruhsatı' },
} satisfies Record<string, M>;
const e = (k: keyof typeof E) => tx(E[k]);
const slugify = (x: string) => x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) + '-' + Math.random().toString(36).slice(2, 6);
const chip = (on: boolean) => cx('rounded-full border px-3 py-1.5 text-sm', on ? 'border-brand-500 bg-brand-50 font-semibold text-brand-700' : 'border-brand-200');
const publicUrl = (path: string) => `${SUPABASE_URL}/storage/v1/object/public/media/${path}`;

export async function uploadImage(userId: string, file: File, prefix: string) {
  if (file.size > 5 * 1024 * 1024) throw new Error(`${file.name}: > 5 MB`);
  const ext = (file.type.split('/')[1] || 'jpg').replace('jpeg', 'jpg');
  return publicUrl(await upload('media', `${userId}/${prefix}-${Date.now()}.${ext}`, file));
}

function Msg({ ok, children }: { ok?: boolean; children: React.ReactNode }) {
  return <p role="status" className={cx('rounded-xl p-3 text-sm', ok ? 'bg-ok-50 text-ok-600' : 'bg-rose-50 text-rose-700')}>{children}</p>;
}

interface Co { id?: string; slug?: string; status?: string; verification?: string; name: string; kind: string; about: string; logo_url: string; country_id: string; city_id: string; address: string; phone: string; email: string; website: string; countries_served: string[] }

export default function CompanyEditor({ userId, defaultName }: { userId: string; defaultName: string }) {
  const lang = getLang();
  const [co, setCo] = useState<Co | null>(null);
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState<[boolean, string] | null>(null);
  const load = async () => {
    try {
      const r = await rest<any[]>(`companies?owner_id=eq.${userId}&select=*`);
      const x = r[0];
      setCo(x ? { ...x, about: (x.about?.[lang] || Object.values(x.about || {})[0] || '') as string, logo_url: x.logo_url || '', city_id: x.city_id || '', address: x.address || '', phone: x.phone || '', email: x.email || '', website: x.website || '', countries_served: x.countries_served || [] }
        : { name: defaultName, kind: 'brand', about: '', logo_url: '', country_id: '', city_id: '', address: '', phone: '', email: '', website: '', countries_served: [] });
    } catch (x) { setMsg([false, (x as Error).message]); }
  };
  useEffect(() => { load(); }, [userId]);
  if (!co) return <p className="mt-8 text-navy-600">…</p>;
  const up = (p: Partial<Co>) => setCo({ ...co, ...p });
  const cities = co.country_id ? countryById(co.country_id)?.cities || [] : [];
  const save = async (ev: React.FormEvent) => {
    ev.preventDefault(); setMsg(null);
    if (!co.name.trim() || !co.country_id) return setMsg([false, as_('required')]);
    setBusy(true);
    try {
      const web = co.website.trim() && !/^https?:\/\//.test(co.website.trim()) ? 'https://' + co.website.trim() : co.website.trim();
      const row = { name: co.name.trim(), kind: co.kind, about: { [lang]: co.about.trim() }, logo_url: co.logo_url || null, country_id: co.country_id, city_id: co.city_id || null, address: co.address.trim() || null, phone: co.phone.trim() || null, email: co.email.trim() || null, website: web || null, countries_served: co.countries_served };
      if (co.id) await patch('companies', `id=eq.${co.id}`, row); else await insert('companies', { ...row, owner_id: userId, slug: slugify(co.name) });
      setMsg([true, as_('saved')]); await load();
    } catch (x) { setMsg([false, (x as Error).message]); } finally { setBusy(false); }
  };
  const status = co.status === 'published' && co.verification === 'verified' ? ['ok', as_('live'), LuBadgeCheck] : co.verification === 'pending' ? ['wait', as_('pendingV'), LuClock] : co.verification === 'rejected' ? ['bad', as_('rejected'), LuCircleAlert] : co.id ? ['wait', as_('draft'), LuClock] : null;

  return (
    <div className="mt-8 grid gap-8">
      <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
        <form onSubmit={save} className="grid gap-5 rounded-3xl border border-brand-100 p-5 sm:p-6">
          <h2 className="text-xl font-bold">{e('company')}</h2>
          <div className="flex items-center gap-4">
            {co.logo_url ? <img src={co.logo_url} alt="" className="size-20 rounded-2xl border border-brand-100 object-contain" /> : <div className="grid size-20 place-items-center rounded-2xl bg-brand-50 text-brand-300"><LuImagePlus className="size-8" /></div>}
            <label className="cursor-pointer rounded-full border border-brand-200 px-4 py-2 text-sm font-semibold hover:bg-brand-50">{e('logo')}
              <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={async ev => { const f = ev.target.files?.[0]; if (!f) return; try { up({ logo_url: await uploadImage(userId, f, 'logo') }); } catch (x) { setMsg([false, (x as Error).message]); } }} /></label>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={e('name')}><input required className={inputCls} value={co.name} onChange={ev => up({ name: ev.target.value })} /></Field>
            <Field label={tx({ en: 'Type', so: 'Nooca' })}><select className={inputCls} value={co.kind} onChange={ev => up({ kind: ev.target.value })}>{COMPANY_KINDS.map(k => <option key={k.id} value={k.id}>{tx(k.name)}</option>)}</select></Field>
            <Field label={t('search.country')}><select required className={inputCls} value={co.country_id} onChange={ev => up({ country_id: ev.target.value, city_id: '' })}><option value="">—</option>{COUNTRIES.map(x => <option key={x.id} value={x.id}>{tx(x.name)}</option>)}</select></Field>
            <Field label={t('search.city')}><select className={inputCls} value={co.city_id} onChange={ev => up({ city_id: ev.target.value })}><option value="">—</option>{cities.map(x => <option key={x.id} value={x.id}>{tx(x.name)}</option>)}</select></Field>
            <Field label={t('p.address')}><input className={inputCls} value={co.address} onChange={ev => up({ address: ev.target.value })} /></Field>
            <Field label={tx({ en: 'Phone / WhatsApp', so: 'Telefoon / WhatsApp' })}><input type="tel" dir="ltr" className={inputCls} value={co.phone} onChange={ev => up({ phone: ev.target.value })} /></Field>
            <Field label={e('email')}><input type="email" className={inputCls} value={co.email} onChange={ev => up({ email: ev.target.value })} /></Field>
            <Field label={e('website')}><input className={inputCls} dir="ltr" placeholder="https://" value={co.website} onChange={ev => up({ website: ev.target.value })} /></Field>
          </div>
          <fieldset><legend className="mb-2 text-sm font-medium">{e('serves')}</legend>
            <div className="flex flex-wrap gap-2">{COUNTRIES.map(x => { const on = co.countries_served.includes(x.id); return <button type="button" key={x.id} aria-pressed={on} onClick={() => up({ countries_served: on ? co.countries_served.filter(y => y !== x.id) : [...co.countries_served, x.id] })} className={chip(on)}>{tx(x.name)}</button>; })}</div></fieldset>
          <Field label={as_('fAbout')}><textarea rows={4} className={inputCls} value={co.about} onChange={ev => up({ about: ev.target.value })} /></Field>
          <div className="flex flex-wrap items-center gap-3"><Btn disabled={busy}>{busy ? '…' : as_('save')}</Btn>{msg && <Msg ok={msg[0]}>{msg[1]}</Msg>}</div>
        </form>
        <aside className="grid content-start gap-4">
          {status && <div className={cx('flex gap-3 rounded-2xl p-4 text-sm', status[0] === 'ok' ? 'bg-ok-50 text-ok-600' : status[0] === 'bad' ? 'bg-rose-50 text-rose-700' : 'bg-warn-50 text-warn-700')}>
            {React.createElement(status[2] as typeof LuClock, { className: 'mt-0.5 size-5 shrink-0' })}<span>{status[1] as string}</span></div>}
          {co.status === 'published' && co.slug && <A to={href(lang, 'company', co.slug)} className="text-sm font-semibold text-brand-700 hover:underline">{as_('viewPublic')}</A>}
          {co.id && (co.verification === 'unverified' || co.verification === 'rejected') && <CompanyVerify id={co.id} userId={userId} onDone={load} />}
        </aside>
      </div>
      {co.id && <ProductsManager companyId={co.id} userId={userId} companyName={co.name} />}
      {co.id && <Orders companyId={co.id} />}
    </div>
  );
}

function CompanyVerify({ id, userId, onDone }: { id: string; userId: string; onDone: () => void }) {
  const slots: [string, string][] = [['business_registration', e('regDoc')], ['import_or_pharmacy_licence', e('importDoc')]];
  const [files, setFiles] = useState<Record<string, File | undefined>>({});
  const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const send = async () => {
    setErr(''); setBusy(true);
    try {
      const docs = [];
      for (const [k] of slots) { const fl = files[k]; if (!fl) continue; if (fl.size > 10 * 1024 * 1024) throw new Error(`${fl.name}: > 10 MB`);
        const ext = (fl.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, ''); docs.push({ kind: k, path: await upload('verification', `${userId}/${Date.now()}-${k}.${ext}`, fl) }); }
      await rpc('submit_verification', { p_doctor: null, p_clinic: null, p_docs: docs, p_company: id }); onDone();
    } catch (x) { setErr((x as Error).message); } finally { setBusy(false); }
  };
  return (
    <div className="grid gap-3 rounded-2xl border border-brand-100 p-4">
      <h3 className="font-bold">{as_('sendDocs')}</h3><p className="text-xs text-navy-600">{as_('docsHelp')}</p>
      {slots.map(([k, label]) => <label key={k} className="grid gap-1 text-sm"><span className="font-medium">{label}</span>
        <input type="file" accept="application/pdf,image/*" onChange={ev => setFiles({ ...files, [k]: ev.target.files?.[0] })} className="text-sm file:me-3 file:rounded-full file:border-0 file:bg-brand-50 file:px-3 file:py-1.5 file:font-semibold file:text-brand-700" /></label>)}
      <Btn onClick={send} disabled={busy || !files[slots[0][0]]}><LuUpload className="size-4" />{busy ? '…' : as_('sendDocs')}</Btn>
      {err && <Msg>{err}</Msg>}
    </div>
  );
}

interface Pr { id?: string; slug?: string; status: string; name: string; brand: string; category: string; skin_types: string[]; concerns: string[]; description: string; ingredients: string; size: string; price: string; currency: string; price_status: string; where_to_buy: string; image_url: string; prescription_only: boolean; no_mercury_confirmed: boolean }
const blank = (brand: string): Pr => ({ status: 'draft', name: '', brand, category: 'moisturizer', skin_types: ['all'], concerns: [], description: '', ingredients: '', size: '', price: '', currency: 'USD', price_status: 'confirmed', where_to_buy: '', image_url: '', prescription_only: false, no_mercury_confirmed: false });

function ProductsManager({ companyId, userId, companyName }: { companyId: string; userId: string; companyName: string }) {
  const lang = getLang();
  const [list, setList] = useState<any[] | null>(null);
  const [edit, setEdit] = useState<Pr | null>(null);
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState<[boolean, string] | null>(null);
  const load = async () => { try { setList(await rest<any[]>(`products?company_id=eq.${companyId}&select=*&order=created_at.desc`)); } catch (x) { setMsg([false, (x as Error).message]); } };
  useEffect(() => { load(); }, [companyId]);
  const open = (p?: any) => { setMsg(null); setEdit(p ? { ...blank(''), ...p, brand: p.brand || '', description: (p.description?.[lang] || Object.values(p.description || {})[0] || '') as string, ingredients: p.ingredients || '', size: p.size || '', price: p.price == null ? '' : String(p.price), currency: p.currency || 'USD', where_to_buy: p.where_to_buy || '', image_url: p.image_url || '' } : blank(companyName)); };
  const up = (p: Partial<Pr>) => edit && setEdit({ ...edit, ...p });
  const tog = (k: 'skin_types' | 'concerns', v: string) => edit && up({ [k]: edit[k].includes(v) ? edit[k].filter(x => x !== v) : [...edit[k], v] } as Partial<Pr>);
  const save = async (ev: React.FormEvent) => {
    ev.preventDefault(); if (!edit) return; setMsg(null);
    if (edit.status === 'published' && !edit.no_mercury_confirmed) return setMsg([false, e('mercury')]);
    setBusy(true);
    try {
      const row = { name: edit.name.trim(), brand: edit.brand.trim() || null, category: edit.category, skin_types: edit.skin_types, concerns: edit.concerns, description: { [lang]: edit.description.trim() }, ingredients: edit.ingredients.trim() || null, size: edit.size.trim() || null, price: edit.price === '' ? null : +edit.price, currency: edit.currency, price_status: edit.price_status, where_to_buy: edit.where_to_buy.trim() || null, image_url: edit.image_url || null, prescription_only: edit.prescription_only, no_mercury_confirmed: edit.no_mercury_confirmed, status: edit.status };
      if (edit.id) await patch('products', `id=eq.${edit.id}`, row); else await insert('products', { ...row, company_id: companyId, slug: slugify(edit.name) });
      setEdit(null); setMsg([true, as_('saved')]); await load();
    } catch (x) { setMsg([false, (x as Error).message]); } finally { setBusy(false); }
  };
  const remove = async (id: string) => { if (!window.confirm(e('delConfirm'))) return; try { await del('products', `id=eq.${id}`); await load(); } catch (x) { setMsg([false, (x as Error).message]); } };

  return (
    <section className="rounded-3xl border border-brand-100 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-bold">{e('products')} {list && <span className="text-navy-600">({list.length})</span>}</h2>
        {!edit && <Btn onClick={() => open()}><LuPlus className="size-4" />{e('addProduct')}</Btn>}</div>
      <p className="mt-1 text-sm text-navy-600">{e('live_note')}</p>
      {msg && !edit && <div className="mt-3"><Msg ok={msg[0]}>{msg[1]}</Msg></div>}

      {edit && (
        <form onSubmit={save} className="mt-5 grid gap-4 rounded-2xl bg-brand-50/40 p-4">
          <div className="flex items-center gap-4">
            {edit.image_url ? <img src={edit.image_url} alt="" className="size-24 rounded-2xl border border-brand-100 bg-white object-contain" /> : <div className="grid size-24 place-items-center rounded-2xl bg-white text-brand-300"><LuPackage className="size-10" /></div>}
            <label className="cursor-pointer rounded-full border border-brand-200 bg-white px-4 py-2 text-sm font-semibold hover:bg-brand-50">{e('image')}
              <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={async ev => { const f = ev.target.files?.[0]; if (!f) return; try { up({ image_url: await uploadImage(userId, f, 'product') }); } catch (x) { setMsg([false, (x as Error).message]); } }} /></label>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={e('pName')}><input required className={inputCls} value={edit.name} onChange={ev => up({ name: ev.target.value })} /></Field>
            <Field label={e('brand')}><input className={inputCls} value={edit.brand} onChange={ev => up({ brand: ev.target.value })} /></Field>
            <Field label={tx({ en: 'Category', so: 'Nooca' })}><select className={inputCls} value={edit.category} onChange={ev => up({ category: ev.target.value })}>{CATEGORIES.map(x => <option key={x.id} value={x.id}>{tx(x.name)}</option>)}</select></Field>
            <Field label={e('size')}><input className={inputCls} value={edit.size} onChange={ev => up({ size: ev.target.value })} /></Field>
            <div className="grid grid-cols-[1fr_110px] gap-2"><Field label={e('price')}><input type="number" min={0} step="0.01" className={inputCls} value={edit.price} onChange={ev => up({ price: ev.target.value })} /></Field>
              <Field label="&nbsp;"><select className={inputCls} value={edit.currency} onChange={ev => up({ currency: ev.target.value })}>{['USD', 'KES', 'SOS', 'ETB', 'TZS', 'UGX', 'RWF', 'DJF', 'EUR'].map(x => <option key={x}>{x}</option>)}</select></Field></div>
            <label className="flex items-end gap-2 pb-3 text-sm"><input type="checkbox" className="size-4 accent-brand-600" checked={edit.price_status === 'confirmed'} onChange={ev => up({ price_status: ev.target.checked ? 'confirmed' : 'estimated' })} />{as_('confirmedPrice')}</label>
          </div>
          <fieldset><legend className="mb-2 text-sm font-medium">{tx({ en: 'Skin type', so: 'Nooca maqaarka' })}</legend><div className="flex flex-wrap gap-2">{SKIN_TYPES.map(x => <button type="button" key={x.id} aria-pressed={edit.skin_types.includes(x.id)} onClick={() => tog('skin_types', x.id)} className={chip(edit.skin_types.includes(x.id))}>{edit.skin_types.includes(x.id) && <LuCheck className="me-1 inline size-3.5" />}{tx(x.name)}</button>)}</div></fieldset>
          <fieldset><legend className="mb-2 text-sm font-medium">{tx({ en: 'Helps with', so: 'Waxay ka caawisaa' })}</legend><div className="flex flex-wrap gap-2">{SPECIALTIES.filter(x => !['hair-transplant', 'laser-treatment', 'cosmetic-dermatology', 'general-dermatology'].includes(x.id)).map(x => <button type="button" key={x.id} aria-pressed={edit.concerns.includes(x.id)} onClick={() => tog('concerns', x.id)} className={chip(edit.concerns.includes(x.id))}>{tx(x.name)}</button>)}</div></fieldset>
          <Field label={e('desc')}><textarea rows={3} className={inputCls} value={edit.description} onChange={ev => up({ description: ev.target.value })} /></Field>
          <Field label={e('ingr')}><textarea rows={2} className={inputCls} value={edit.ingredients} onChange={ev => up({ ingredients: ev.target.value })} /></Field>
          <Field label={e('where')}><textarea rows={2} className={inputCls} value={edit.where_to_buy} onChange={ev => up({ where_to_buy: ev.target.value })} /></Field>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-brand-600" checked={edit.prescription_only} onChange={ev => up({ prescription_only: ev.target.checked })} />{e('rx')}</label>
          <label className="flex items-start gap-2 rounded-xl bg-white p-3 text-sm"><input type="checkbox" className="mt-0.5 size-4 shrink-0 accent-brand-600" checked={edit.no_mercury_confirmed} onChange={ev => up({ no_mercury_confirmed: ev.target.checked })} />{e('mercury')}</label>
          <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" className="size-4 accent-brand-600" disabled={edit.status === 'hidden'} checked={edit.status === 'published'} onChange={ev => up({ status: ev.target.checked ? 'published' : 'draft' })} />{e('publish')}</label>
          <div className="flex flex-wrap items-center gap-3"><Btn disabled={busy}>{busy ? '…' : as_('save')}</Btn><Btn type="button" variant="ghost" onClick={() => setEdit(null)}>{e('cancel')}</Btn>{msg && <Msg ok={msg[0]}>{msg[1]}</Msg>}</div>
        </form>
      )}

      <ul className="mt-5 divide-y divide-brand-100">
        {list?.map(p => (
          <li key={p.id} className="flex items-center gap-3 py-3">
            {p.image_url ? <img src={p.image_url} alt="" className="size-12 rounded-xl border border-brand-100 object-contain" /> : <div className="grid size-12 place-items-center rounded-xl bg-brand-50 text-brand-300"><LuPackage className="size-5" /></div>}
            <div className="min-w-0 flex-1"><div className="truncate font-semibold">{p.name}</div><div className="text-xs text-navy-600">{p.size} {p.price != null && `· ${p.currency} ${p.price}`}</div></div>
            <span className={cx('rounded px-1.5 py-0.5 text-[11px] font-semibold', p.status === 'published' ? 'bg-ok-50 text-ok-600' : p.status === 'hidden' ? 'bg-rose-50 text-rose-700' : 'bg-slate-100 text-slate-600')}>{p.status === 'published' ? e('live') : p.status === 'hidden' ? e('hidden') : e('draft')}</span>
            {p.status !== 'hidden' && <button onClick={() => open(p)} className="rounded-full p-2 hover:bg-brand-50" aria-label="Edit"><LuPencil className="size-4" /></button>}
            <button onClick={() => remove(p.id)} className="rounded-full p-2 text-rose-600 hover:bg-rose-50" aria-label="Delete"><LuTrash2 className="size-4" /></button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Orders({ companyId }: { companyId: string }) {
  const [rows, setRows] = useState<any[] | null>(null);
  const load = () => rest<any[]>(`product_orders?company_id=eq.${companyId}&select=*,products:product_id(name)&order=created_at.desc&limit=200`).then(setRows).catch(() => setRows([]));
  useEffect(() => { load(); }, [companyId]);
  const set = async (id: string, status: string) => { await patch('product_orders', `id=eq.${id}`, { status, updated_at: new Date().toISOString() }).catch(() => {}); load(); };
  return <section className="rounded-3xl border border-brand-100 p-5 sm:p-6">
    <h2 className="text-xl font-bold">{tx({ en: 'Orders', so: 'Dalabyada' })} {rows && <span className="text-navy-600">({rows.length})</span>}</h2>
    {rows?.length === 0 && <p className="mt-2 text-sm text-navy-600">—</p>}
    <ul className="mt-3 divide-y divide-brand-100 text-sm">{rows?.map(o => <li key={o.id} className="flex flex-wrap items-center gap-3 py-3">
      <span className="w-32 text-navy-600">{new Date(o.created_at).toLocaleString()}</span>
      <span className="min-w-0 flex-1"><b>{o.products?.name}</b> ×{o.qty}<br /><a href={`tel:${o.phone}`} dir="ltr" className="text-brand-700">{o.phone}</a> {o.address} {o.note && <i className="text-navy-600">“{o.note}”</i>}</span>
      <select aria-label="Status" className="rounded-full border border-brand-200 px-3 py-1" value={o.status} onChange={e => set(o.id, e.target.value)}>{['new', 'confirmed', 'delivered', 'cancelled'].map(s => <option key={s} value={s}>{s}</option>)}</select>
    </li>)}</ul>
  </section>;
}

// Home, structured like a full skin-care service site (rotating banners, benefits, concern tabs, city picker, doctors,
// reviews, learning, booking form, closing benefits) — with Maqaar's own content and only real data.
import React, { useEffect, useState } from 'react';
import { LuSearch, LuBadgeCheck, LuPhone, LuHeartHandshake, LuArrowRight, LuBookOpen, LuSparkles, LuMapPin, LuShieldCheck, LuLanguages, LuVideo, LuStar, LuChevronLeft, LuChevronRight, LuCalendarCheck, LuMessageCircle, LuStethoscope } from 'react-icons/lu';
import { t, tx, getLang } from '../lib/i18n';
import { href, navigate } from '../lib/router';
import { COUNTRIES, SPECIALTIES, cityById } from '../data/geo';
import { allDoctors, countDoctors } from '../lib/data';
import { DoctorMini, useMounted } from '../components/Cards';
import { A, ICONS, cx } from '../components/ui';
import AdSlot from '../components/AdSlot';

const T = (en: string, so: string) => tx({ en, so });
const CITIES = ['mogadishu', 'hargeisa', 'garowe', 'kismayo', 'baidoa', 'nairobi', 'addis-ababa', 'djibouti-city', 'kampala', 'dar-es-salaam'];
const spec = (id: string) => SPECIALTIES.find(s => s.id === id);

/* ───────── 1 · rotating banners ───────── */
const SLIDES: { spec: string; en: [string, string]; so: [string, string]; tone: string }[] = [
  { spec: 'acne', en: ['Acne that won’t go away?', 'Find a skin doctor who treats acne and acne marks.'], so: ['Finan aan ka tegin?', 'Hel dhakhtar maqaar oo daaweeya finanka iyo nabarrada uu reebo.'], tone: 'from-brand-700 to-brand-500' },
  { spec: 'hair-scalp', en: ['Hair falling out?', 'Doctors for hair loss, dandruff and scalp problems.'], so: ['Timahaagu ma daadanayaan?', 'Dhakhaatiir daaweeya timo daadashada, boodhka iyo cudurrada madaxa.'], tone: 'from-navy-900 to-brand-700' },
  { spec: 'pediatric-dermatology', en: ['Rash on your child’s skin?', 'Doctors who see babies and children.'], so: ['Ilmahaaga maqaarka ayaa wax ka galay?', 'Dhakhaatiir arka dhallaanka iyo carruurta.'], tone: 'from-brand-600 to-[#2E8B57]' },
  { spec: 'pigmentation', en: ['Dark spots or melasma?', 'Safe, doctor-led care for pigmentation. No skin-bleaching creams.'], so: ['Barafyo madow ama melasma?', 'Daryeel ammaan ah oo dhakhtar hoggaamiyo. Kareemo maqaarka cadeeya ma jiraan.'], tone: 'from-[#175436] to-navy-800' },
];
function Banners() {
  const lang = getLang(); const m = useMounted(); const [i, setI] = useState(0); const [pause, setPause] = useState(false);
  useEffect(() => { if (!m || pause || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return; const id = setInterval(() => setI(x => (x + 1) % SLIDES.length), 6000); return () => clearInterval(id); }, [m, pause]);
  const s = SLIDES[i]; const I = ICONS[spec(s.spec)?.icon || ''] || LuSparkles; const [h, p] = lang === 'so' ? s.so : s.en;
  return <section aria-roledescription="carousel" aria-label={T('Highlights', 'Muhiimadaha')} onMouseEnter={() => setPause(true)} onMouseLeave={() => setPause(false)} className="mx-auto max-w-6xl px-4 pt-5 sm:px-6">
    <div className={cx('relative overflow-hidden rounded-3xl bg-gradient-to-br p-7 text-white transition-colors sm:p-10', s.tone)}>
      <I className="pointer-events-none absolute -end-6 -bottom-6 size-48 text-white/10 sm:size-64" aria-hidden />
      <div className="relative max-w-xl" aria-live="polite">
        <p className="text-3xl font-extrabold leading-tight sm:text-4xl">{h}</p>
        <p className="mt-3 text-white/85 sm:text-lg">{p}</p>
        <A to={href(lang, 'doctors', undefined, { spec: s.spec })} className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 font-bold text-brand-700 hover:bg-brand-50">{T('Find a doctor', 'Raadi dhakhtar')}<LuArrowRight className="size-4 rtl:rotate-180" aria-hidden /></A>
      </div>
      <div className="relative mt-6 flex items-center gap-2">
        <button onClick={() => setI((i - 1 + SLIDES.length) % SLIDES.length)} aria-label={T('Previous', 'Hore')} className="grid size-9 place-items-center rounded-full bg-white/15 hover:bg-white/25"><LuChevronLeft className="size-5 rtl:rotate-180" /></button>
        {SLIDES.map((_, k) => <button key={k} onClick={() => setI(k)} aria-label={`${k + 1}`} aria-current={k === i} className={cx('h-2 rounded-full transition-all', k === i ? 'w-6 bg-white' : 'w-2 bg-white/40')} />)}
        <button onClick={() => setI((i + 1) % SLIDES.length)} aria-label={T('Next', 'Xiga')} className="grid size-9 place-items-center rounded-full bg-white/15 hover:bg-white/25"><LuChevronRight className="size-5 rtl:rotate-180" /></button>
      </div>
    </div>
  </section>;
}

/* ───────── booking / search form (used twice) ───────── */
function Ask({ big }: { big?: boolean }) {
  const lang = getLang(); const [sp, setSp] = useState(''); const [city, setCity] = useState('');
  const go = (e: React.FormEvent) => { e.preventDefault(); navigate(href(lang, 'doctors', undefined, { spec: sp || undefined, city: city || undefined })); };
  const field = cx('w-full appearance-none rounded-2xl border border-brand-200 bg-white px-4 font-medium text-navy-900 focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100', big ? 'py-4 text-base' : 'py-3 text-sm');
  return <form onSubmit={go} className="grid gap-3 sm:grid-cols-[1.3fr_1fr_auto]">
    <label className="block"><span className="sr-only">{T('Your skin concern', 'Dhibaatada maqaarka')}</span>
      <select className={field} value={sp} onChange={e => setSp(e.target.value)}><option value="">{T('Skin concern (any)', 'Dhibaatada maqaarka (dhammaan)')}</option>{SPECIALTIES.map(s => <option key={s.id} value={s.id}>{tx(s.name)}</option>)}</select></label>
    <label className="block"><span className="sr-only">{T('City', 'Magaalada')}</span>
      <select className={field} value={city} onChange={e => setCity(e.target.value)}><option value="">{T('City (any)', 'Magaalada (dhammaan)')}</option>{COUNTRIES.map(c => <optgroup key={c.id} label={tx(c.name)}>{c.cities.map(ci => <option key={ci.id} value={ci.id}>{tx(ci.name)}</option>)}</optgroup>)}</select></label>
    <button className={cx('inline-flex items-center justify-center gap-2 rounded-2xl bg-brand-600 px-7 font-bold text-white hover:bg-brand-700', big ? 'py-4 text-base' : 'py-3 text-sm')}><LuSearch className="size-5" aria-hidden />{T('Find a doctor', 'Raadi dhakhtar')}</button>
  </form>;
}

/* ───────── 4 · concern tabs ───────── */
const TABS: { key: string; en: string; so: string; ids: string[]; intro: [string, string] }[] = [
  { key: 'skin', en: 'Skin', so: 'Maqaarka', ids: ['general-dermatology', 'acne', 'eczema', 'psoriasis', 'skin-allergy', 'skin-cancer'], intro: ['Rashes, acne, eczema, allergies and mole checks.', 'Finan, cambaar, xasaasiyad iyo baaritaanka barabaraha.'] },
  { key: 'hair', en: 'Hair & scalp', so: 'Timaha & madaxa', ids: ['hair-scalp', 'hair-transplant'], intro: ['Hair loss, dandruff, scalp infections and hair transplant.', 'Timo daadashada, boodhka, caabuqa madaxa iyo beerista timaha.'] },
  { key: 'kids', en: 'Children', so: 'Carruurta', ids: ['pediatric-dermatology', 'eczema', 'skin-allergy'], intro: ['Doctors who see babies and children.', 'Dhakhaatiir arka dhallaanka iyo carruurta.'] },
  { key: 'look', en: 'Appearance', so: 'Muuqaalka', ids: ['pigmentation', 'cosmetic-dermatology', 'laser-treatment'], intro: ['Dark spots, scars and laser care, led by doctors.', 'Barafyo madow, nabarro iyo laysar, oo dhakhaatiir hoggaamiyaan.'] },
];
function ConcernTabs() {
  const lang = getLang(); const [tab, setTab] = useState('skin'); const cur = TABS.find(x => x.key === tab)!;
  return <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
    <h2 className="text-2xl font-bold">{T('What can we help with?', 'Maxaan kaa caawin karnaa?')}</h2>
    <div className="mt-4 flex flex-wrap gap-2" role="tablist">{TABS.map(x => <button key={x.key} role="tab" aria-selected={tab === x.key} onClick={() => setTab(x.key)} className={cx('rounded-full px-4 py-2 text-sm font-semibold', tab === x.key ? 'bg-navy-900 text-white' : 'border border-brand-200 bg-white text-navy-800 hover:border-brand-400')}>{T(x.en, x.so)}</button>)}</div>
    <p className="mt-3 text-navy-600" role="tabpanel">{T(cur.intro[0], cur.intro[1])}</p>
    <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
      {cur.ids.map(id => { const s = spec(id); if (!s) return null; const I = ICONS[s.icon]; const n = countDoctors({ spec: id }); return (
        <A key={id} to={href(lang, 'doctors', undefined, { spec: id })} className="group flex flex-col gap-3 rounded-2xl border border-brand-100 bg-white p-4 hover:border-brand-300 hover:shadow-sm">
          <span className="grid size-11 place-items-center rounded-xl bg-brand-50 text-brand-600 group-hover:bg-brand-600 group-hover:text-white">{I && <I className="size-5" aria-hidden />}</span>
          <span className="font-semibold leading-tight">{tx(s.name)}</span>
          <span className="mt-auto inline-flex items-center gap-1 text-xs text-navy-600">{n > 0 ? `${n} ${t('doctorsIn')}` : T('See doctors', 'Eeg dhakhaatiirta')}<LuArrowRight className="size-3.5 rtl:rotate-180" aria-hidden /></span>
        </A>); })}
    </div>
    <A to={href(lang, 'specialties')} className="mt-4 inline-block text-sm font-semibold text-brand-700 hover:underline">{T('All specialties', 'Dhammaan takhasusyada')}</A>
  </section>;
}

export default function Home() {
  const lang = getLang();
  const docsAll = allDoctors();
  const docs = [...docsAll].sort((a, b) => (+a.sample - +b.sample) || ((b.verified === 'verified' ? 1 : 0) - (a.verified === 'verified' ? 1 : 0)) || ((b.rating || 0) - (a.rating || 0))).slice(0, 8);
  const real = docsAll.filter(d => !d.sample);
  const reviews = real.reduce((s, d) => s + (d.reviewCount || 0), 0);
  const avg = reviews ? (real.reduce((s, d) => s + (d.rating || 0) * (d.reviewCount || 0), 0) / reviews) : 0;
  const BENEFITS: [typeof LuBadgeCheck, string, string][] = [
    [LuBadgeCheck, T('Checked doctors', 'Dhakhaatiir la hubiyay'), T('Licences reviewed before the badge.', 'Shatiga ayaa la eegaa ka hor calaamadda.')],
    [LuPhone, T('Call or WhatsApp', 'Wac ama WhatsApp'), T('Talk to the doctor’s office directly.', 'Si toos ah ula hadal xafiiska dhakhtarka.')],
    [LuCalendarCheck, T('Book online', 'Ballan online ah'), T('Pick a free time, no queue.', 'Dooro waqti bannaan, saf la’aan.')],
    [LuVideo, T('Online consultations', 'La-tashi online ah'), T('Video visits with many doctors.', 'Wicitaan muuqaal ah dhakhaatiir badan.')],
    [LuLanguages, T('In your language', 'Luqaddaada'), T('Somali, English, Arabic, Swahili…', 'Soomaali, Ingiriisi, Carabi, Sawaaxili…')],
    [LuHeartHandshake, T('Free for patients', 'Bilaash bukaanka'), T('Prices shown up front.', 'Qiimaha ayaa horay loo muujiyaa.')],
  ];
  return (
    <>
      {/* 0 · thin info bar */}
      <div className="bg-brand-700 text-white"><div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-5 gap-y-1 px-4 py-2 text-xs sm:justify-between sm:px-6">
        <span>{T('Free for patients · Somalia & East Africa', 'Bilaash bukaanka · Soomaaliya & Bariga Afrika')}</span>
        <a href="mailto:info@maqaar.com" className="hover:underline">info@maqaar.com</a>
      </div></div>

      <Banners />

      {/* 2 · the question + search */}
      <section className="mx-auto max-w-6xl px-4 pt-8 sm:px-6">
        <div className="rounded-3xl border border-brand-100 bg-white p-5 shadow-[0_10px_40px_-18px_rgba(31,107,69,.35)] sm:p-7">
          <h1 className="text-2xl font-extrabold tracking-tight text-navy-900 sm:text-3xl">{t('hero.q')}</h1>
          <p className="mt-1 text-navy-600">{t('hero.qsub')}</p>
          <div className="mt-5"><Ask big /></div>
        </div>
      </section>

      {/* 3 · benefits */}
      <section className="mx-auto max-w-6xl px-4 pt-10 sm:px-6">
        <h2 className="text-2xl font-bold">{T('Skin care you can trust', 'Daryeel maqaar oo lagu kalsoonaan karo')}</h2>
        <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
          {BENEFITS.map(([I, a, b]) => <div key={a} className="rounded-2xl border border-brand-100 bg-white p-4 text-center"><span className="mx-auto grid size-12 place-items-center rounded-full bg-brand-50 text-brand-600"><I className="size-6" aria-hidden /></span><p className="mt-3 text-sm font-bold leading-tight">{a}</p><p className="mt-1 text-xs text-navy-600">{b}</p></div>)}
        </div>
      </section>

      <ConcernTabs />

      {/* 5 · doctors by city */}
      <section className="bg-brand-50/60"><div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3"><h2 className="text-2xl font-bold">{T('Find skin doctors in your city', 'Hel dhakhaatiirta maqaarka ee magaaladaada')}</h2><A to={href(lang, 'doctors')} className="text-sm font-semibold text-brand-700 hover:underline">{t('all')}</A></div>
        <div className="mt-4 flex flex-wrap gap-2">{CITIES.map(id => { const r = cityById(id); if (!r) return null; const n = countDoctors({ city: id }); return <A key={id} to={href(lang, 'city', id)} className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-white px-3.5 py-2 text-sm font-medium hover:border-brand-400 hover:text-brand-700"><LuMapPin className="size-3.5 text-brand-600" aria-hidden />{tx(r.city.name)}{n > 0 && <span className="rounded-full bg-brand-50 px-1.5 text-xs text-brand-700">{n}</span>}</A>; })}</div>
        {docs.length > 0 && <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{docs.map(d => <DoctorMini key={d.id} d={d} />)}</div>}
        <div className="mt-6 flex flex-wrap gap-2"><A to={href(lang, 'clinics')} className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-brand-700 shadow-sm">{t('nav.clinics')}</A><A to={href(lang, 'online')} className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-brand-700 shadow-sm">{T('Online consultations', 'La-tashi online ah')}</A></div>
      </div></section>

      {/* 6 · reviews — only real ones */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid items-center gap-6 rounded-3xl border border-brand-100 bg-white p-7 md:grid-cols-[auto_1fr_auto]">
          <div className="text-center"><p className="text-5xl font-extrabold text-navy-900">{reviews ? avg.toFixed(1) : '—'}</p><p className="mt-1 flex justify-center gap-0.5 text-amber-400" aria-hidden>{[1, 2, 3, 4, 5].map(n => <LuStar key={n} className={cx('size-5', reviews && n <= Math.round(avg) ? 'fill-current' : '')} />)}</p></div>
          <div><h2 className="text-xl font-bold">{T('Real reviews from real patients', 'Faallooyin dhab ah oo bukaanno dhab ah')}</h2>
            <p className="mt-1 text-navy-600">{reviews ? `${reviews} ${T('reviews from patients who booked through Maqaar.', 'faallo oo ka timid bukaanno ballan ku qabsaday Maqaar.')}` : T('Only patients who completed a visit booked on Maqaar can leave a review, so every rating is real. The first reviews will appear here.', 'Kaliya bukaanka dhammeeyay booqasho lagu qabsaday Maqaar ayaa faallo qori kara, sidaa darteed qiimeyn kasta waa dhab. Faallooyinka ugu horreeya halkan ayay ka soo muuqan doonaan.')}</p></div>
          <A to={href(lang, 'reviews')} className="rounded-full border border-brand-200 px-5 py-2.5 text-center text-sm font-semibold text-brand-700 hover:bg-brand-50">{T('How reviews work', 'Sida faallooyinku u shaqeeyaan')}</A>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 sm:px-6"><AdSlot placement="home" /></div>

      {/* 7 · learn + beauty */}
      <section className="mx-auto grid max-w-6xl gap-4 px-4 py-12 sm:px-6 md:grid-cols-2">
        <div className="rounded-3xl border border-brand-100 bg-white p-7">
          <LuBookOpen className="size-8 text-brand-600" aria-hidden />
          <h2 className="mt-4 text-xl font-bold">{t('nav.learn')}</h2>
          <p className="mt-1 text-navy-600">{T('Clear explanations in Somali and English. Every article is checked by a doctor before it is published.', 'Sharraxaad cad oo Soomaali iyo Ingiriisi ah. Maqaal kasta dhakhtar ayaa hubiya ka hor inta aan la daabicin.')}</p>
          <div className="mt-4 flex flex-wrap gap-2">{['acne', 'eczema', 'hair-scalp', 'pigmentation', 'skin-allergy'].map(id => <A key={id} to={href(lang, 'conditions')} className="rounded-full bg-brand-50 px-3 py-1.5 text-sm text-brand-700 hover:bg-brand-100">{tx(spec(id)?.name)}</A>)}</div>
        </div>
        <A to={href(lang, 'packages')} className="rounded-3xl border border-rose-100 bg-rose-50/60 p-7 hover:border-rose-200">
          <LuSparkles className="size-8 text-rose-600" aria-hidden />
          <h2 className="mt-4 text-xl font-bold">{t('nav.beauty')}</h2>
          <p className="mt-1 text-navy-600">{T('Facial, spa, bridal and wellness packages and skin-care products from approved businesses.', 'Xirmooyin wejiga, spa, aroos iyo caafimaad, iyo alaabta daryeelka maqaarka, oo ka yimid ganacsiyo la ansixiyay.')}</p>
          <span className="mt-4 inline-flex items-center gap-1 font-semibold text-rose-700">{T('Explore', 'Eeg')}<LuArrowRight className="size-4 rtl:rotate-180" aria-hidden /></span>
        </A>
      </section>

      {/* 8 · booking form again, before the footer */}
      <section id="book-form" className="mx-auto max-w-6xl scroll-mt-24 px-4 sm:px-6">
        <div className="rounded-3xl bg-navy-900 p-7 text-white sm:p-9">
          <h2 className="text-2xl font-bold">{T('Book a skin doctor', 'Ballan ka qabso dhakhtar maqaar')}</h2>
          <p className="mt-1 text-white/75">{T('Choose your concern and city. You’ll see doctors with their prices and free times.', 'Dooro dhibaatada iyo magaalada. Waxaad arkaysaa dhakhaatiirta, qiimahooda iyo waqtiyadooda bannaan.')}</p>
          <div className="mt-5"><Ask /></div>
        </div>
      </section>

      {/* 9 · for doctors */}
      <section className="mx-auto max-w-6xl px-4 pt-10 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl border border-brand-100 bg-white p-8 md:flex-row md:items-center">
          <div className="flex gap-4"><LuStethoscope className="size-10 shrink-0 text-brand-600" aria-hidden /><div><h2 className="text-2xl font-bold">{t('nav.forDoctors')}</h2><p className="mt-1 max-w-xl text-navy-600">{T('A free page patients can call, WhatsApp and book from, plus your calendar, patients and earnings in one place.', 'Bog bilaash ah oo bukaanku kaa wici karaan, WhatsApp kuu soo diri karaan, ballanna kaa qabsan karaan, iyo kalandar, bukaanno iyo dakhli hal meel ku jira.')}</p></div></div>
          <A to={href(lang, 'signup', undefined, { as: 'doctor' })} className="inline-flex shrink-0 items-center gap-2 rounded-full bg-brand-600 px-6 py-3 font-semibold text-white hover:bg-brand-700">{t('home.prosCta')}<LuArrowRight className="size-4 rtl:rotate-180" aria-hidden /></A>
        </div>
      </section>

      {/* 10 · closing benefits row */}
      <section className="mx-auto mt-10 grid max-w-6xl grid-cols-2 gap-4 px-4 sm:px-6 md:grid-cols-4">
        {([[LuShieldCheck, T('Private & secure', 'Sir & ammaan')], [LuBadgeCheck, T('Verified doctors', 'Dhakhaatiir la xaqiijiyay')], [LuMessageCircle, T('Direct contact', 'Xiriir toos ah')], [LuHeartHandshake, T('Free for patients', 'Bilaash bukaanka')]] as const).map(([I, l]) =>
          <div key={l} className="flex items-center gap-3 text-sm font-semibold text-navy-800"><I className="size-6 text-brand-600" aria-hidden />{l}</div>)}
      </section>

      {/* floating "book" on phones */}
      <a href="#book-form" className="fixed bottom-4 end-4 z-30 inline-flex items-center gap-2 rounded-full bg-brand-600 px-5 py-3 text-sm font-bold text-white shadow-lg lg:hidden"><LuCalendarCheck className="size-4" aria-hidden />{T('Book', 'Qabso')}</a>
    </>
  );
}

// Home: one question ("what's happening with your skin?") → doctors you can call, WhatsApp or book. Beauty & care sits in its own, separate band.
import React, { useState } from 'react';
import { LuSearch, LuBadgeCheck, LuPhone, LuHeartHandshake, LuArrowRight, LuBookOpen, LuSparkles, LuMapPin } from 'react-icons/lu';
import { t, tx, getLang } from '../lib/i18n';
import { href, navigate } from '../lib/router';
import { COUNTRIES, SPECIALTIES, cityById } from '../data/geo';
import { allDoctors } from '../lib/data';
import { DoctorMini } from '../components/Cards';
import { A } from '../components/ui';
import AdSlot from '../components/AdSlot';

const T = (en: string, so: string) => tx({ en, so });
const QUICK = ['acne', 'eczema', 'pigmentation', 'hair-scalp', 'skin-allergy', 'pediatric-dermatology'];
const CITIES = ['mogadishu', 'hargeisa', 'nairobi', 'addis-ababa', 'garowe', 'kismayo', 'djibouti-city', 'kampala'];

function Ask() {
  const lang = getLang(); const [spec, setSpec] = useState(''); const [city, setCity] = useState('');
  const go = (e: React.FormEvent) => { e.preventDefault(); navigate(href(lang, 'doctors', undefined, { spec: spec || undefined, city: city || undefined })); };
  const field = 'w-full appearance-none rounded-2xl border border-brand-200 bg-white px-4 py-4 text-base font-medium text-navy-900 focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100';
  return <form onSubmit={go} className="grid gap-3 rounded-3xl bg-white p-3 shadow-[0_10px_40px_-12px_rgba(31,107,69,.25)] sm:grid-cols-[1.3fr_1fr_auto]">
    <label className="block"><span className="sr-only">{T('Your skin concern', 'Dhibaatada maqaarka')}</span>
      <select className={field} value={spec} onChange={e => setSpec(e.target.value)}><option value="">{T('Skin concern (any)', 'Dhibaatada maqaarka (dhammaan)')}</option>{SPECIALTIES.map(s => <option key={s.id} value={s.id}>{tx(s.name)}</option>)}</select></label>
    <label className="block"><span className="sr-only">{T('City', 'Magaalada')}</span>
      <select className={field} value={city} onChange={e => setCity(e.target.value)}><option value="">{T('City (any)', 'Magaalada (dhammaan)')}</option>{COUNTRIES.map(c => <optgroup key={c.id} label={tx(c.name)}>{c.cities.map(ci => <option key={ci.id} value={ci.id}>{tx(ci.name)}</option>)}</optgroup>)}</select></label>
    <button className="inline-flex items-center justify-center gap-2 rounded-2xl bg-brand-600 px-7 py-4 text-base font-bold text-white hover:bg-brand-700"><LuSearch className="size-5" aria-hidden />{T('Find a doctor', 'Raadi dhakhtar')}</button>
  </form>;
}

export default function Home() {
  const lang = getLang();
  const docs = [...allDoctors()].sort((a, b) => (+a.sample - +b.sample) || ((b.verified === 'verified' ? 1 : 0) - (a.verified === 'verified' ? 1 : 0)) || ((b.rating || 0) - (a.rating || 0))).slice(0, 8);
  return (
    <>
      {/* 1 · one question */}
      <section className="bg-gradient-to-b from-brand-50 via-brand-50/40 to-warm">
        <div className="mx-auto max-w-4xl px-4 pb-12 pt-12 text-center sm:px-6 md:pb-16 md:pt-20">
          <h1 className="text-4xl font-extrabold leading-[1.1] tracking-tight text-navy-900 sm:text-5xl">{t('hero.q')}</h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-navy-600">{t('hero.qsub')}</p>
          <div className="mt-8 text-start"><Ask /></div>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {QUICK.map(id => { const s = SPECIALTIES.find(x => x.id === id); return s ? <A key={id} to={href(lang, 'doctors', undefined, { spec: id })} className="rounded-full border border-brand-200 bg-white px-3.5 py-1.5 text-sm font-medium text-navy-800 hover:border-brand-400 hover:text-brand-700">{tx(s.name)}</A> : null; })}
          </div>
        </div>
      </section>

      {/* 2 · why trust it — promises, not numbers */}
      <section className="mx-auto grid max-w-6xl gap-3 px-4 sm:grid-cols-3 sm:px-6">
        {([[LuBadgeCheck, T('Checked doctors', 'Dhakhaatiir la hubiyay'), T('Licences are reviewed before the “Verified” badge appears.', 'Shatiga ayaa la eegaa ka hor inta aan calaamadda “La xaqiijiyay” la siin.')],
          [LuPhone, T('Call or WhatsApp directly', 'Si toos ah u wac ama WhatsApp u dir'), T('No middleman. Talk to the doctor’s office yourself.', 'Dhexdhexaadiye ma jiro. Adigu la hadal xafiiska dhakhtarka.')],
          [LuHeartHandshake, T('Free for patients', 'Bilaash ayuu u yahay bukaanka'), T('Searching, calling and booking cost you nothing.', 'Raadinta, wicitaanka iyo ballanta waxba kaagama baxaan.')]] as const).map(([I, a, b]) =>
          <div key={a} className="flex gap-3 rounded-2xl border border-brand-100 bg-white p-4"><I className="mt-0.5 size-6 shrink-0 text-brand-600" aria-hidden /><div><p className="font-bold">{a}</p><p className="text-sm text-navy-600">{b}</p></div></div>)}
      </section>

      {/* 3 · doctors */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="mb-4 flex items-end justify-between gap-3"><h2 className="text-2xl font-bold">{T('Skin doctors', 'Dhakhaatiirta maqaarka')}</h2><A to={href(lang, 'doctors')} className="text-sm font-semibold text-brand-700 hover:underline">{t('all')}</A></div>
        {docs.length ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{docs.map(d => <DoctorMini key={d.id} d={d} />)}</div>
          : <p className="rounded-2xl border border-dashed border-brand-200 p-8 text-center text-navy-600">{T('Doctors are joining now.', 'Dhakhaatiirtu hadda ayay ku biirayaan.')}</p>}
        <div className="mt-6 flex flex-wrap items-center gap-2 text-sm"><LuMapPin className="size-4 text-brand-600" aria-hidden />
          {CITIES.map(id => { const r = cityById(id); return r ? <A key={id} to={href(lang, 'city', id)} className="rounded-full px-2.5 py-1 text-navy-800 hover:bg-brand-50 hover:text-brand-700">{tx(r.city.name)}</A> : null; })}
          <A to={href(lang, 'clinics')} className="ms-auto font-semibold text-brand-700 hover:underline">{t('nav.clinics')}</A>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 sm:px-6"><AdSlot placement="home" /></div>

      {/* 4 · two calm doors: learning (green) and beauty (rose, clearly separate from medical care) */}
      <section className="mx-auto grid max-w-6xl gap-4 px-4 py-12 sm:px-6 md:grid-cols-2">
        <A to={href(lang, 'conditions')} className="group rounded-3xl border border-brand-100 bg-white p-7 hover:border-brand-300">
          <LuBookOpen className="size-8 text-brand-600" aria-hidden />
          <h2 className="mt-4 text-xl font-bold">{t('nav.learn')}</h2>
          <p className="mt-1 text-navy-600">{T('Acne, eczema, fungal infections, hair loss and more, explained simply in Somali and English. Every article is checked by a doctor before it is published.', 'Finanka, cambaarka, fangaska, timo daadashada iyo kuwo kale, si fudud loogu sharxay Soomaali iyo Ingiriisi. Maqaal kasta dhakhtar ayaa hubiya ka hor inta aan la daabicin.')}</p>
          <span className="mt-4 inline-flex items-center gap-1 font-semibold text-brand-700">{T('Start reading', 'Bilow akhriska')}<LuArrowRight className="size-4 rtl:rotate-180" aria-hidden /></span>
        </A>
        <A to={href(lang, 'packages')} className="group rounded-3xl border border-rose-100 bg-rose-50/60 p-7 hover:border-rose-200">
          <LuSparkles className="size-8 text-rose-600" aria-hidden />
          <h2 className="mt-4 text-xl font-bold">{t('nav.beauty')}</h2>
          <p className="mt-1 text-navy-600">{T('Facial, spa, bridal and wellness packages and skin-care products from approved businesses.', 'Xirmooyin wejiga, spa, aroos iyo caafimaad, iyo alaabta daryeelka maqaarka, oo ka yimid ganacsiyo la ansixiyay.')}</p>
          <span className="mt-4 inline-flex items-center gap-1 font-semibold text-rose-700">{T('Explore', 'Eeg')}<LuArrowRight className="size-4 rtl:rotate-180" aria-hidden /></span>
        </A>
      </section>

      {/* 5 · for doctors */}
      <section className="mx-auto max-w-6xl px-4 pb-4 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-navy-900 p-8 text-white md:flex-row md:items-center">
          <div><h2 className="text-2xl font-bold">{t('nav.forDoctors')}</h2><p className="mt-2 max-w-xl text-white/80">{T('Get a free page patients can call, WhatsApp and book from, plus your own calendar, patients and earnings in one place.', 'Hel bog bilaash ah oo bukaanku kaa wici karaan, WhatsApp kuu soo diri karaan, ballanna kaa qabsan karaan, iyo kalandar, bukaanno iyo dakhli hal meel ku jira.')}</p></div>
          <A to={href(lang, 'signup', undefined, { as: 'doctor' })} className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white px-6 py-3 font-semibold text-brand-700 hover:bg-brand-50">{t('home.prosCta')}<LuArrowRight className="size-4 rtl:rotate-180" aria-hidden /></A>
        </div>
      </section>
    </>
  );
}

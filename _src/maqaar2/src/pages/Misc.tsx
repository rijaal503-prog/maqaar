import React, { useState } from 'react';
import { LuX } from 'react-icons/lu';
import { t, tx, getLang } from '../lib/i18n';
import { href } from '../lib/router';
import { SPECIALTIES, PRICE_CURRENCIES, specById, fmtMoney } from '../data/geo';
import { allDoctors, countDoctors, doctorById, clinicById } from '../lib/data';
import { useStore, toggleCompare, setCurrency } from '../lib/store';
import { A, ICONS, Section, SampleTag, VerifyBadge, Avatar, Field, inputCls, Btn, cx } from '../components/ui';
import { langNames, placeName, useMounted } from '../components/Cards';

export function Specialties() {
  const lang = getLang();
  return (
    <Section title={t('nav.specialties')}>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {SPECIALTIES.map(s => { const I = ICONS[s.icon]; return (
          <A key={s.id} to={href(lang, 'specialty', s.id)} className="flex gap-4 rounded-3xl border border-brand-100 p-5 hover:border-brand-300">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-600">{I && <I className="size-6" aria-hidden />}</span>
            <span><span className="block font-bold">{tx(s.name)}</span><span className="mt-1 block text-sm text-navy-600">{tx(s.desc)}</span><span className="mt-2 block text-xs font-semibold text-brand-700">{countDoctors({ spec: s.id })} {t('doctorsIn')}</span></span>
          </A>
        ); })}
      </div>
    </Section>
  );
}

export function Compare() {
  const { compare } = useStore(); const m = useMounted(); const lang = getLang();
  const items = m ? compare : [];
  const kind = items[0]?.kind;
  const docs = kind === 'doctor' ? items.map(i => doctorById(i.id)).filter(Boolean) as NonNullable<ReturnType<typeof doctorById>>[] : [];
  const cls = kind === 'clinic' ? items.map(i => clinicById(i.id)).filter(Boolean) as NonNullable<ReturnType<typeof clinicById>>[] : [];
  const cols = docs.length || cls.length;
  const Row = ({ label, cells }: { label: string; cells: React.ReactNode[] }) => (
    <tr className="border-t border-brand-100"><th scope="row" className="w-40 py-3 pe-4 text-start align-top text-sm font-medium text-navy-600">{label}</th>{cells.map((c, i) => <td key={i} className="py-3 pe-4 align-top text-sm">{c}</td>)}</tr>
  );
  return (
    <Section title={t('cmp.title')}>
      {cols === 0 ? <p className="rounded-3xl border border-dashed border-brand-200 p-10 text-center text-navy-800">{t('cmp.empty')} <A to={href(lang, 'doctors')} className="font-semibold text-brand-700 underline">{t('nav.doctors')}</A></p> : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px]">
            <thead><tr><th />{(docs.length ? docs : cls).map(x => (
              <th key={x.id} scope="col" className="pb-4 pe-4 text-start align-top">
                <div className="flex items-start gap-3"><Avatar name={x.name} size="sm" square={!!cls.length} /><div><A to={href(lang, docs.length ? 'doctor' : 'clinic', x.id)} className="font-bold hover:text-brand-700">{x.name}</A><div className="mt-1">{x.sample && <SampleTag />}</div></div>
                  <button onClick={() => toggleCompare({ kind: kind!, id: x.id })} className="ms-auto rounded-full p-1 text-navy-600 hover:bg-brand-50" aria-label={t('cmp.remove')}><LuX className="size-4" /></button></div>
              </th>))}</tr></thead>
            <tbody>
              {docs.length > 0 && <>
                <Row label={t('p.verified')} cells={docs.map(d => <VerifyBadge s={d.verified} />)} />
                <Row label={t('p.location')} cells={docs.map(d => placeName(d.city))} />
                <Row label={t('nav.specialties')} cells={docs.map(d => d.specialties.map(s => tx(specById(s)?.name)).join(', '))} />
                <Row label={t('p.experience')} cells={docs.map(d => `${d.years} ${t('p.years')}`)} />
                <Row label={t('p.languages')} cells={docs.map(d => langNames(d.languages as string[]))} />
                <Row label={t('p.initial')} cells={docs.map(d => <><b>{fmtMoney(d.price.initial)}</b> <span className="text-xs text-navy-600">{d.price.status === 'confirmed' ? t('p.confirmed') : t('p.estimated')}</span></>)} />
                <Row label={t('p.followup')} cells={docs.map(d => d.price.followup ? fmtMoney(d.price.followup) : '—')} />
                <Row label={t('p.online')} cells={docs.map(d => d.online ? (d.price.online ? fmtMoney(d.price.online) : '✓') : '—')} />
                <Row label={t('p.patients')} cells={docs.map(d => d.kids ? t('p.adultsKids') : t('p.adults'))} />
                <Row label={t('nav.reviews')} cells={docs.map(d => d.reviewCount ? `${d.rating} (${d.reviewCount})` : t('p.noReviews'))} />
              </>}
              {cls.length > 0 && <>
                <Row label={t('p.verified')} cells={cls.map(c => <VerifyBadge s={c.verified} />)} />
                <Row label={t('p.address')} cells={cls.map(c => `${c.address}, ${placeName(c.city)}`)} />
                <Row label={t('nav.specialties')} cells={cls.map(c => c.specialties.map(s => tx(specById(s)?.name)).join(', '))} />
                <Row label={t('p.services')} cells={cls.map(c => <ul className="space-y-1">{c.services.map(s => <li key={s.name}>{s.name}: <b>{fmtMoney(s.usd)}</b></li>)}</ul>)} />
                <Row label={t('p.openHours')} cells={cls.map(c => c.hours)} />
                <Row label={t('nav.reviews')} cells={cls.map(c => c.reviewCount ? `${c.rating} (${c.reviewCount})` : t('p.noReviews'))} />
              </>}
            </tbody>
          </table>
        </div>
      )}
    </Section>
  );
}

export function Prices() {
  const { currency } = useStore(); const m = useMounted(); const lang = getLang(); const cur = m ? currency : 'USD';
  const [spec, setSpec] = useState('');
  const docs = allDoctors().filter(d => !spec || d.specialties.includes(spec)).sort((a, b) => a.price.initial - b.price.initial);
  return (
    <Section>
      <h1 className="text-3xl font-extrabold tracking-tight">{t('prices.title')}</h1>
      <p className="mt-2 max-w-3xl text-navy-600">{t('prices.sub')}</p>
      <div className="mt-6 flex flex-wrap items-end gap-4">
        <Field label={t('prices.currency')}><select value={cur} onChange={e => setCurrency(e.target.value)} className={inputCls}>{PRICE_CURRENCIES.map(c => <option key={c}>{c}</option>)}</select></Field>
        <Field label={t('search.specialty')}><select value={spec} onChange={e => setSpec(e.target.value)} className={inputCls}><option value="">{t('search.allSpecialties')}</option>{SPECIALTIES.map(s => <option key={s.id} value={s.id}>{tx(s.name)}</option>)}</select></Field>
      </div>
      <div className="mt-6 overflow-x-auto rounded-2xl border border-brand-100">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="bg-brand-50 text-start text-navy-800"><tr>{[t('prices.provider'), t('p.location'), t('p.initial'), t('p.followup'), t('p.onlinePrice'), ''].map((h, i) => <th key={i} scope="col" className="px-4 py-3 text-start font-semibold">{h}</th>)}</tr></thead>
          <tbody>
            {docs.map(d => (
              <tr key={d.id} className="border-t border-brand-100">
                <td className="px-4 py-3"><A to={href(lang, 'doctor', d.id)} className="font-semibold hover:text-brand-700">{d.name}</A> {d.sample && <SampleTag />}</td>
                <td className="px-4 py-3 text-navy-600">{placeName(d.city)}</td>
                <td className="px-4 py-3 font-semibold">{fmtMoney(d.price.initial, cur)}</td>
                <td className="px-4 py-3">{d.price.followup ? fmtMoney(d.price.followup, cur) : '—'}</td>
                <td className="px-4 py-3">{d.online && d.price.online ? fmtMoney(d.price.online, cur) : '—'}</td>
                <td className="px-4 py-3"><span className={cx('rounded px-1.5 py-0.5 text-[11px]', d.price.status === 'confirmed' ? 'bg-ok-50 text-ok-600' : 'bg-slate-100 text-slate-600')}>{d.price.status === 'confirmed' ? t('p.confirmed') : t('p.estimated')}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-navy-600">{t('prices.rates')}</p>
    </Section>
  );
}

export function Reviews() {
  return (
    <Section>
      <h1 className="text-3xl font-extrabold tracking-tight">{t('rev.title')}</h1>
      <p className="mt-3 max-w-3xl text-navy-800">{t('rev.sub')}</p>
      <div className="mt-8 rounded-3xl border border-dashed border-brand-200 p-10 text-center text-navy-600">{t('p.noReviews')}</div>
    </Section>
  );
}

export function About() {
  return (
    <Section>
      <h1 className="text-3xl font-extrabold tracking-tight">{t('about.title')}</h1>
      <div className="mt-4 max-w-3xl space-y-4 text-lg text-navy-800"><p>{t('about.p1')}</p><p>{t('about.p2')}</p><p className="text-base text-navy-600">{t('ft.emergency')}</p></div>
      <p className="mt-6"><a href="mailto:info@maqaar.com" className="font-semibold text-brand-700 underline">info@maqaar.com</a></p>
    </Section>
  );
}

export function Auth({ mode, as }: { mode: 'login' | 'signup'; as?: string }) {
  const [role, setRole] = useState(as === 'doctor' || as === 'clinic' ? as : 'patient');
  const [sent, setSent] = useState(false);
  return (
    <Section className="max-w-md">
      <h1 className="text-2xl font-extrabold">{mode === 'login' ? t('auth.login') : t('auth.signup')}</h1>
      <p className="mt-3 rounded-xl bg-warn-50 p-3 text-sm text-warn-700">{t('auth.soon')}</p>
      <form className="mt-6 grid gap-4" onSubmit={e => { e.preventDefault(); setSent(true); }}>
        {mode === 'signup' && <>
          <fieldset><legend className="mb-1 text-sm font-medium">{t('auth.iam')}</legend>
            <div className="grid grid-cols-3 gap-2">{(['patient', 'doctor', 'clinic'] as const).map(r => (
              <label key={r} className={cx('cursor-pointer rounded-xl border px-3 py-2 text-center text-sm font-semibold', role === r ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-brand-200')}>
                <input type="radio" name="role" value={r} checked={role === r} onChange={() => setRole(r)} className="sr-only" />{t('auth.' + r)}</label>))}</div></fieldset>
          <Field label={t('auth.name')}><input className={inputCls} autoComplete="name" /></Field>
        </>}
        <Field label={t('auth.email')}><input type="email" className={inputCls} autoComplete="email" /></Field>
        <Field label={t('auth.password')}><input type="password" className={inputCls} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} /></Field>
        <Btn disabled>{t('auth.submit')}</Btn>
        {sent && <p role="status" className="text-sm text-navy-600">{t('auth.soon')}</p>}
      </form>
    </Section>
  );
}


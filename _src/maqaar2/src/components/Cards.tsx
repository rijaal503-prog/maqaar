import React, { useEffect, useState } from 'react';
import { LuMapPin, LuBuilding2, LuHeart, LuGitCompare, LuCheck, LuChevronRight } from 'react-icons/lu';
import { t, tx, getLang, LANGS } from '../lib/i18n';
import { href } from '../lib/router';
import { cityById, specById, fmtMoney } from '../data/geo';
import { clinicById, weekSlots } from '../lib/data';
import { useStore, toggleCompare, toggleSaved } from '../lib/store';
import type { Doctor, Clinic } from '../data/types';
import { A, Avatar, VerifyBadge, OnlineChip, Rating, cx, SampleBadge } from './ui';

export const langNames = (codes: string[]) => codes.map(c => LANGS.find(l => l.code === c)?.name || c).join(', ');
export const placeName = (cityId: string) => { const r = cityById(cityId); return r ? `${tx(r.city.name)}, ${tx(r.country.name)}` : ''; };

export function useMounted() { const [m, set] = useState(false); useEffect(() => set(true), []); return m; }

export function CardActions({ kind, id }: { kind: 'doctor' | 'clinic'; id: string }) {
  const st = useStore(); const m = useMounted();
  const inCmp = m && st.compare.some(x => x.id === id); const saved = m && st.saved.includes(id);
  return (
    <div className="flex gap-1">
      <button onClick={() => toggleSaved(id)} aria-pressed={saved} title={saved ? t('p.saved') : t('p.save')}
        className={cx('rounded-full p-2 transition-colors', saved ? 'text-rose-500' : 'text-navy-600 hover:bg-brand-50')}>
        <LuHeart className={cx('size-5', saved && 'fill-current')} /><span className="sr-only">{saved ? t('p.saved') : t('p.save')}</span>
      </button>
      <button onClick={() => toggleCompare({ kind, id })} aria-pressed={inCmp}
        className={cx('inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors', inCmp ? 'bg-brand-600 text-white' : 'border border-brand-200 text-navy-800 hover:bg-brand-50')}>
        {inCmp ? <LuCheck className="size-4" /> : <LuGitCompare className="size-4" />}{inCmp ? t('p.inCompare') : t('p.compare')}
      </button>
    </div>
  );
}

/** Mini booking grid like the reference: 3 day columns with time pills. Preview only until Phase 3 booking. */
export function MiniSlots({ d, days = 3, perDay = 4 }: { d: Doctor; days?: number; perDay?: number }) {
  const m = useMounted(); const lang = getLang();
  if (!m) return <div className="h-40" />;
  const wk = weekSlots(d).slice(0, days);
  const loc = lang === 'so' ? 'so' : lang;
  return (
    <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${days}, minmax(0,1fr))` }}>
      {wk.map((w, i) => (
        <div key={i} className="text-center">
          <div className="text-xs font-semibold text-navy-900">{w.date.toLocaleDateString(loc, { weekday: 'short' })}</div>
          <div className="mb-2 text-[11px] text-navy-600">{w.date.toLocaleDateString(loc, { day: 'numeric', month: 'short' })}</div>
          <div className="grid gap-1.5">
            {w.slots.length === 0 && <div className="rounded-lg bg-slate-50 py-1.5 text-xs text-slate-400">—</div>}
            {w.slots.slice(0, perDay).map(s => (
              <A key={s} to={href(lang, 'doctor', d.id) + '#book'} className="rounded-lg bg-brand-50 py-1.5 text-xs font-semibold text-brand-700 hover:bg-brand-100">{s}</A>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function DoctorCard({ d, showSlots = true }: { d: Doctor; showSlots?: boolean }) {
  const lang = getLang(); const cl = d.clinicId ? clinicById(d.clinicId) : undefined;
  return (
    <article className="grid gap-5 rounded-3xl border border-brand-100 bg-white p-5 shadow-sm md:grid-cols-[1fr_300px]">
      <div className="flex min-w-0 gap-4">
        <Avatar name={d.name} src={d.photo} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">{d.sample && <SampleBadge />}<VerifyBadge s={d.verified} /></div>
          <h3 className="mt-1 text-lg font-bold text-navy-900"><A to={href(lang, 'doctor', d.id)} className="hover:text-brand-700">{d.name}</A></h3>
          <p className="text-sm text-navy-600">{d.title} · {d.specialties.slice(0, 2).map(s => tx(specById(s)?.name)).join(', ')}</p>
          <div className="mt-2"><Rating value={d.rating} count={d.reviewCount} /></div>
          <ul className="mt-3 grid gap-1.5 text-sm text-navy-800">
            <li className="flex items-start gap-2"><LuMapPin className="mt-0.5 size-4 shrink-0 text-brand-600" aria-hidden />{placeName(d.city)}</li>
            {cl && <li className="flex items-start gap-2"><LuBuilding2 className="mt-0.5 size-4 shrink-0 text-brand-600" aria-hidden /><A to={href(lang, 'clinic', cl.id)} className="hover:underline">{cl.name}</A></li>}
          </ul>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {d.online && <OnlineChip />}
            <span className="text-sm"><span className="text-navy-600">{t('p.from')} </span><b>{fmtMoney(d.price.initial)}</b>
              <span className={cx('ms-1.5 rounded px-1.5 py-0.5 text-[11px] font-medium', d.price.status === 'confirmed' ? 'bg-ok-50 text-ok-600' : 'bg-slate-100 text-slate-600')}>{d.price.status === 'confirmed' ? t('p.confirmed') : t('p.estimated')}</span></span>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <CardActions kind="doctor" id={d.id} />
            <A to={href(lang, 'doctor', d.id)} className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline">{t('p.viewProfile')}<LuChevronRight className="size-4 rtl:rotate-180" aria-hidden /></A>
          </div>
        </div>
      </div>
      {showSlots && <div className="rounded-2xl border border-brand-100 bg-brand-50/40 p-3"><div className="mb-2 text-xs font-semibold text-navy-800">{t('p.nextAvail')}</div><MiniSlots d={d} /></div>}
    </article>
  );
}

export function DoctorMini({ d }: { d: Doctor }) {
  const lang = getLang();
  return (
    <A to={href(lang, 'doctor', d.id)} className="flex h-full flex-col gap-3 rounded-3xl border border-brand-100 bg-white p-5 transition-shadow hover:shadow-md">
      <div className="flex items-center gap-3"><Avatar name={d.name} size="sm" src={d.photo} /><div className="min-w-0"><div className="truncate font-bold text-navy-900">{d.name}</div><div className="truncate text-xs text-navy-600">{tx(specById(d.specialties[0])?.name)}</div></div></div>
      <div className="flex flex-wrap items-center gap-2">{d.sample && <SampleBadge />}<VerifyBadge s={d.verified} />{d.online && <OnlineChip />}</div>
      <div className="mt-auto flex items-center justify-between text-sm"><span className="text-navy-600">{placeName(d.city).split(',')[0]}</span><b>{fmtMoney(d.price.initial)}</b></div>
    </A>
  );
}

export function ClinicCard({ c }: { c: Clinic }) {
  const lang = getLang();
  return (
    <article className="flex flex-col gap-4 rounded-3xl border border-brand-100 bg-white p-5 shadow-sm sm:flex-row">
      <Avatar name={c.name} square src={c.logo} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">{c.sample && <SampleBadge />}<VerifyBadge s={c.verified} /></div>
        <h3 className="mt-1 text-lg font-bold"><A to={href(lang, 'clinic', c.id)} className="hover:text-brand-700">{c.name}</A></h3>
        <p className="mt-1 flex items-start gap-2 text-sm text-navy-800"><LuMapPin className="mt-0.5 size-4 shrink-0 text-brand-600" aria-hidden />{c.address} · {placeName(c.city)}</p>
        <div className="mt-2 flex flex-wrap gap-1.5">{c.specialties.slice(0, 4).map(s => <span key={s} className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs text-brand-700">{tx(specById(s)?.name)}</span>)}</div>
        <div className="mt-2"><Rating value={c.rating} count={c.reviewCount} /></div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <CardActions kind="clinic" id={c.id} />
          <A to={href(lang, 'clinic', c.id)} className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline">{t('p.viewProfile')}<LuChevronRight className="size-4 rtl:rotate-180" aria-hidden /></A>
        </div>
      </div>
    </article>
  );
}

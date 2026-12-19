import React, { useState } from 'react';
import { LuFileText, LuShieldAlert } from 'react-icons/lu';
import { t, tx, getLang, LANGS } from '../lib/i18n';
import { href } from '../lib/router';
import { COUNTRIES } from '../data/geo';
import { allDoctors, allClinics, doctorById, clinicById, IS_SAMPLE, SOURCE } from '../lib/data';
import { count } from '../lib/supa';
import { useEffect } from 'react';
import { VERIFY_QUEUE } from '../data/sample';
import { A, Section, SampleTag, Btn } from '../components/ui';

/**
 * Admin dashboard (Phase 1 preview). Only counts what is actually loaded – no invented numbers.
 * Access control arrives with Supabase auth: this route will require role = 'admin' (see supabase/schema.sql).
 */
export default function Admin() {
  const lang = getLang();
  const [queue, setQueue] = useState(VERIFY_QUEUE);
  const [log, setLog] = useState<string[]>([]);
  const docs = allDoctors(); const clinics = allClinics();
  const [db, setDb] = useState<Record<string, number | null>>({});
  useEffect(() => { Promise.all(['doctors', 'clinics', 'countries', 'cities', 'specialties'].map(async t => [t, await count(t, t === 'doctors' || t === 'clinics' ? 'status=eq.published' : '')] as const)).then(r => setDb(Object.fromEntries(r))); }, []);
  const stats: [string, number | null][] = [
    [t('adm.doctors'), docs.length], [t('adm.clinics'), clinics.length], [t('adm.patients'), null],
    [t('adm.countries'), COUNTRIES.length], [t('adm.appointments'), null], [t('adm.revenue'), null], [t('adm.subs'), null],
  ];
  const act = (id: string, ok: boolean) => {
    const it = queue.find(q => q.id === id); setQueue(q => q.filter(x => x.id !== id));
    const name = it?.kind === 'doctor' ? doctorById(it.refId)?.name : clinicById(it?.refId || '')?.name;
    setLog(l => [`${ok ? '✓ ' + t('adm.approve') : '✕ ' + t('adm.reject')}: ${name}`, ...l]);
  };
  return (
    <Section>
      <div className="flex flex-wrap items-center gap-3"><h1 className="text-3xl font-extrabold tracking-tight">{t('adm.title')}</h1>{IS_SAMPLE && <SampleTag />}</div>
      <p className="mt-2 max-w-3xl text-sm text-navy-600">{t('adm.note')}</p>
      <div className="mt-4 rounded-2xl border border-brand-100 bg-brand-50/50 p-4 text-sm">
        <b>Supabase:</b> <span className={SOURCE === 'supabase' ? 'text-ok-600' : 'text-warn-700'}>{SOURCE === 'supabase' ? '● connected' : SOURCE === 'offline' ? '● offline' : '● …'}</span>
        <span className="ms-3 text-navy-600">{['doctors', 'clinics', 'countries', 'cities', 'specialties'].map(k => `${k}: ${db[k] ?? '—'}`).join(' · ')}</span>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-7">
        {stats.map(([k, v]) => (
          <div key={k} className="rounded-2xl border border-brand-100 p-4">
            <div className="text-xs text-navy-600">{k}</div>
            <div className="mt-1 text-2xl font-extrabold">{v === null ? '—' : v}</div>
            {v === null && <div className="text-[11px] text-navy-600">{tx({ en: 'No data yet', so: 'Weli xog ma jirto', ar: 'لا توجد بيانات بعد', sw: 'Hakuna data bado', fr: 'Pas encore de données', tr: 'Henüz veri yok', am: 'እስካሁን መረጃ የለም' })}</div>}
          </div>
        ))}
      </div>

      <h2 className="mt-10 text-xl font-bold">{t('adm.verify')} <span className="text-navy-600">({queue.length})</span></h2>
      <p className="mt-1 flex items-center gap-2 text-xs text-warn-700"><LuShieldAlert className="size-4" aria-hidden />{t('adm.demo')}</p>
      <div className="mt-4 grid gap-3">
        {queue.length === 0 && <p className="text-sm text-navy-600">{t('adm.none')}</p>}
        {queue.map(q => { const name = q.kind === 'doctor' ? doctorById(q.refId)?.name : clinicById(q.refId)?.name; return (
          <div key={q.id} className="flex flex-col gap-3 rounded-2xl border border-brand-100 p-4 md:flex-row md:items-center">
            <div className="min-w-0 flex-1">
              <A to={href(lang, q.kind, q.refId)} className="font-semibold hover:text-brand-700">{name}</A> <span className="text-xs text-navy-600">· {q.kind === 'doctor' ? t('auth.doctor') : t('auth.clinic')}</span>
              <div className="mt-1 flex flex-wrap gap-2 text-xs">{q.docs.map(d => <span key={d} className="inline-flex items-center gap-1 rounded-lg bg-brand-50 px-2 py-1 text-brand-700"><LuFileText className="size-3.5" aria-hidden />{d}</span>)}</div>
            </div>
            <div className="flex gap-2"><Btn onClick={() => act(q.id, true)}>{t('adm.approve')}</Btn><Btn variant="ghost" onClick={() => act(q.id, false)}>{t('adm.reject')}</Btn></div>
          </div>
        ); })}
        {log.length > 0 && <ul className="text-xs text-navy-600">{log.map((l, i) => <li key={i}>{l}</li>)}</ul>}
      </div>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        <div><h2 className="text-xl font-bold">{t('adm.geo')}</h2>
          <ul className="mt-3 divide-y divide-brand-100 rounded-2xl border border-brand-100 text-sm">
            {COUNTRIES.map(c => <li key={c.id} className="flex justify-between px-4 py-2.5"><span>{tx(c.name)}</span><span className="text-navy-600">{c.cities.length} · {c.currency}</span></li>)}
          </ul></div>
        <div><h2 className="text-xl font-bold">{t('adm.langs')}</h2>
          <ul className="mt-3 divide-y divide-brand-100 rounded-2xl border border-brand-100 text-sm">
            {LANGS.map(l => <li key={l.code} className="flex justify-between px-4 py-2.5"><span>{l.name}</span><span className="text-navy-600">{l.code.toUpperCase()} · {l.dir.toUpperCase()}</span></li>)}
          </ul></div>
      </div>
    </Section>
  );
}

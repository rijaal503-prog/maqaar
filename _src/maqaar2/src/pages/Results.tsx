// Before & after results: shared by doctors with written patient consent, checked by Maqaar before they appear.
import React, { useEffect, useState } from 'react';
import { LuShieldCheck, LuArrowLeftRight } from 'react-icons/lu';
import { tx, getLang } from '../lib/i18n';
import { rest } from '../lib/supa';
import { href } from '../lib/router';
import { SPECIALTIES } from '../data/geo';
import { A, cx } from '../components/ui';

const T = (en: string, so: string) => tx({ en, so });
export interface Result { id: string; specialty_id: string; before_url: string; after_url: string; caption: string | null; weeks: number | null; doctors?: { full_name: string; slug: string } | null; clinics?: { name: string; slug: string } | null }
export const RESULT_COLS = 'id,specialty_id,before_url,after_url,caption,weeks,doctors:doctor_id(full_name,slug),clinics:clinic_id(name,slug)';

export function BeforeAfter({ r }: { r: Result }) {
  const lang = getLang(); const [x, setX] = useState(50);
  const by = r.doctors ? { name: r.doctors.full_name, to: href(lang, 'doctor', r.doctors.slug) } : r.clinics ? { name: r.clinics.name, to: href(lang, 'clinic', r.clinics.slug) } : null;
  return <figure className="overflow-hidden rounded-3xl border border-brand-100 bg-white">
    <div className="relative aspect-square select-none bg-brand-50">
      <img src={r.after_url} alt={T('After', 'Kadib')} loading="lazy" className="absolute inset-0 size-full object-cover" />
      <div className="absolute inset-0 overflow-hidden" style={{ clipPath: `inset(0 ${100 - x}% 0 0)` }}><img src={r.before_url} alt={T('Before', 'Kahor')} loading="lazy" className="size-full object-cover" /></div>
      <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow" style={{ left: `${x}%` }}><span className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white p-1.5 text-brand-700 shadow"><LuArrowLeftRight className="size-4" /></span></div>
      <span className="absolute start-2 top-2 rounded-full bg-navy-900/80 px-2 py-0.5 text-[11px] font-semibold text-white">{T('Before', 'Kahor')}</span>
      <span className="absolute end-2 top-2 rounded-full bg-brand-600/90 px-2 py-0.5 text-[11px] font-semibold text-white">{T('After', 'Kadib')}</span>
      <input type="range" min={0} max={100} value={x} onChange={e => setX(+e.target.value)} aria-label={T('Compare before and after', 'Isbarbardhig kahor iyo kadib')} className="absolute inset-0 size-full cursor-ew-resize opacity-0" />
    </div>
    <figcaption className="p-4 text-sm"><b>{tx(SPECIALTIES.find(s => s.id === r.specialty_id)?.name)}</b>{r.weeks ? ` · ${r.weeks} ${T('weeks', 'toddobaad')}` : ''}
      {r.caption && <p className="mt-1 text-navy-600">{r.caption}</p>}
      {by && <A to={by.to} className="mt-2 inline-block font-semibold text-brand-700 hover:underline">{by.name}</A>}</figcaption>
  </figure>;
}

export function useResults(limit = 60, spec = '') {
  const [r, setR] = useState<Result[] | null>(null);
  useEffect(() => { rest<Result[]>(`results_gallery?status=eq.published&select=${RESULT_COLS}&order=created_at.desc&limit=${limit}${spec ? `&specialty_id=eq.${spec}` : ''}`).then(setR).catch(() => setR([])); }, [limit, spec]);
  return r;
}

export const Disclaimer = () => <p className="flex gap-2 text-xs text-navy-600"><LuShieldCheck className="size-4 shrink-0 text-brand-600" aria-hidden />{T('Shared by doctors with the patient’s written consent and checked by Maqaar. Faces and names are removed. Results differ from person to person; this is not a promise of the same outcome.', 'Dhakhaatiirta ayaa la wadaagay iyagoo haysta ogolaanshaha qoraalka ah ee bukaanka, Maqaar-na wuu hubiyay. Wejiyada iyo magacyada waa laga saaray. Natiijadu qof ilaa qof way kala duwan tahay; tani ballan-qaad ma aha.')}</p>;

export function ResultsPage() {
  const [spec, setSpec] = useState(''); const rows = useResults(120, spec); const lang = getLang();
  return <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
    <h1 className="text-3xl font-extrabold tracking-tight">{T('Before & after results', 'Natiijooyinka kahor & kadib')}</h1>
    <div className="mt-3"><Disclaimer /></div>
    <div className="mt-5 flex flex-wrap gap-2"><button onClick={() => setSpec('')} className={cx('rounded-full px-3 py-1.5 text-sm', !spec ? 'bg-navy-900 text-white' : 'border border-brand-200')}>{T('All', 'Dhammaan')}</button>
      {SPECIALTIES.map(s => <button key={s.id} onClick={() => setSpec(s.id)} className={cx('rounded-full px-3 py-1.5 text-sm', spec === s.id ? 'bg-navy-900 text-white' : 'border border-brand-200')}>{tx(s.name)}</button>)}</div>
    {rows === null ? <p className="mt-6 text-navy-600">…</p> : rows.length === 0 ?
      <div className="mt-6 rounded-3xl border border-dashed border-brand-200 p-10 text-center"><p className="font-semibold">{T('No results shared yet.', 'Weli natiijooyin lama wadaagin.')}</p><p className="mt-1 text-sm text-navy-600">{T('Doctors can share results from their dashboard, with patient consent.', 'Dhakhaatiirtu waxay ka wadaagi karaan dashboard-kooda, bukaanka ogolaanshihiisa.')}</p><A to={href(lang, 'signup', undefined, { as: 'doctor' })} className="mt-4 inline-block rounded-full bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white">{tx({ en: 'Are you a doctor?', so: 'Dhakhtar ma tahay?' })}</A></div>
      : <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{rows.map(r => <BeforeAfter key={r.id} r={r} />)}</div>}
  </div>;
}

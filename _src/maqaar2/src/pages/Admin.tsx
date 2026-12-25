import React, { useEffect, useState } from 'react';
import { LuFileText, LuLock, LuRefreshCw } from 'react-icons/lu';
import { t, tx, getLang, LANGS } from '../lib/i18n';
import { href } from '../lib/router';
import { COUNTRIES, cityById } from '../data/geo';
import { useAuth } from '../lib/auth';
import { rest, rpc, count, signedUrl } from '../lib/supa';
import { loadLive } from '../lib/data';
import { A, Section, Btn, cx } from '../components/ui';
import { ConditionsAdmin, ProductsAdmin } from './AdminCatalog';
import AdminMore from './AdminMore';
import AdminPackages from './AdminPackages';

/** Admin dashboard: real numbers from Supabase only. Access is enforced by the database (is_admin()), not just this screen. */
export default function Admin() {
  const lang = getLang(); const a = useAuth();
  if (!a.ready) return <Section><p>…</p></Section>;
  if (!a.session || a.profile?.role !== 'admin') return (
    <Section className="max-w-md py-20 text-center">
      <LuLock className="mx-auto size-10 text-brand-300" aria-hidden />
      <h1 className="mt-4 text-2xl font-bold">{t('adm.title')}</h1>
      <p className="mt-2 text-navy-600">{tx({ en: 'Admins only.', so: 'Maamulayaasha oo keliya.', ar: 'للمسؤولين فقط.', sw: 'Wasimamizi pekee.', am: 'ለአስተዳዳሪዎች ብቻ።', fr: 'Réservé aux administrateurs.', tr: 'Yalnızca yöneticiler.' })}</p>
      {!a.session && <A to={href(lang, 'login')} className="mt-6 inline-block rounded-full bg-brand-600 px-5 py-2.5 font-semibold text-white">{t('nav.login')}</A>}
    </Section>
  );
  return <AdminInner />;
}

interface Req { id: string; created_at: string; doctor_id: string | null; clinic_id: string | null; company_id: string | null; companies: { name: string; slug: string; city_id: string | null } | null; doctors: { full_name: string; slug: string; city_id: string } | null; clinics: { name: string; slug: string; city_id: string } | null; verification_documents: { kind: string; storage_path: string }[] }

function AdminInner() {
  const lang = getLang();
  const [stats, setStats] = useState<Record<string, number | null>>({});
  const [queue, setQueue] = useState<Req[] | null>(null);
  const [all, setAll] = useState<{ d: any[]; c: any[]; co: any[] }>({ d: [], c: [], co: [] });
  const [err, setErr] = useState(''); const [busy, setBusy] = useState('');
  const load = async () => {
    setErr('');
    try {
      const keys: [string, string, string][] = [['patients', 'profiles', 'role=eq.patient'], ['doctorsAcc', 'profiles', 'role=eq.doctor'], ['clinicsAcc', 'profiles', 'role=eq.clinic'], ['companiesAcc', 'profiles', 'role=eq.company'], ['products', 'products', 'status=eq.published&is_sample=eq.false'], ['doctors', 'doctors', 'status=eq.published&is_sample=eq.false'], ['clinics', 'clinics', 'status=eq.published&is_sample=eq.false'], ['appointments', 'appointments', ''], ['paid', 'payments', 'status=eq.paid'], ['subs', 'subscriptions', 'status=eq.active']];
      const r = await Promise.all(keys.map(async ([k, tb, fl]) => [k, await count(tb, fl)] as const));
      setStats(Object.fromEntries(r));
      setQueue(await rest<Req[]>('verification_requests?status=eq.pending&order=created_at.asc&select=id,created_at,doctor_id,clinic_id,company_id,doctors(full_name,slug,city_id),clinics(name,slug,city_id),companies(name,slug,city_id),verification_documents(kind,storage_path)'));
      const [d, c, co] = await Promise.all([rest<any[]>('doctors?select=id,slug,full_name,city_id,status,verification,created_at&order=created_at.desc&limit=200'), rest<any[]>('clinics?select=id,slug,name,city_id,status,verification,created_at&order=created_at.desc&limit=200'), rest<any[]>('companies?select=id,slug,name,city_id,status,verification,created_at&order=created_at.desc&limit=200')]);
      setAll({ d, c, co });
    } catch (x) { setErr((x as Error).message); }
  };
  useEffect(() => { load(); }, []);
  const decide = async (id: string, ok: boolean) => {
    const note = ok ? null : window.prompt(tx({ en: 'Reason (shown to the provider)', so: 'Sababta (bixiyaha ayaa arkaya)' }));
    if (!ok && note === null) return;
    setBusy(id);
    try { await rpc('decide_verification', { p_request: id, p_approve: ok, p_note: note }); await load(); loadLive(); } catch (x) { setErr((x as Error).message); } finally { setBusy(''); }
  };
  const setStatus = async (kind: string, id: string, status: string) => {
    if (status === 'published' && !window.confirm(tx({ en: 'Publish this profile? It becomes public (shown as not verified until documents are approved).', so: 'Ma daabacaa boggan? Dadweynaha ayuu u muuqanayaa (wuxuu muujinayaa "lama xaqiijin" ilaa dukumentiyada la ansixiyo).' }))) return;
    try { await rest(`${kind === 'doctor' ? 'doctors' : kind === 'clinic' ? 'clinics' : 'companies'}?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }); await load(); loadLive(); } catch (x) { setErr((x as Error).message); }
  };
  const openDoc = async (path: string) => { try { window.open(await signedUrl('verification', path), '_blank', 'noopener'); } catch (x) { setErr((x as Error).message); } };
  const place = (id: string) => { const r = cityById(id); return r ? `${tx(r.city.name)}, ${tx(r.country.name)}` : id; };
  const cards: [string, string][] = [[t('adm.patients'), 'patients'], [tx({ en: 'Doctor accounts', so: 'Akoonnada dhakhaatiirta' }), 'doctorsAcc'], [tx({ en: 'Clinic accounts', so: 'Akoonnada xarumaha caafimaadka' }), 'clinicsAcc'], [tx({ en: 'Company accounts', so: 'Akoonnada shirkadaha' }), 'companiesAcc'], [tx({ en: 'Listed products', so: 'Alaabta la soo bandhigay' }), 'products'], [tx({ en: 'Published doctors', so: 'Dhakhaatiirta la daabacay' }), 'doctors'], [tx({ en: 'Published clinics', so: 'Xarumaha caafimaadka la daabacay' }), 'clinics'], [t('adm.appointments'), 'appointments'], [tx({ en: 'Paid payments', so: 'Lacag-bixinnada la bixiyay' }), 'paid'], [t('adm.subs'), 'subs']];
  const badge = (s: string) => <span className={cx('rounded px-1.5 py-0.5 text-[11px] font-semibold', s === 'verified' || s === 'published' ? 'bg-ok-50 text-ok-600' : s === 'pending' ? 'bg-warn-50 text-warn-700' : s === 'rejected' ? 'bg-rose-50 text-rose-700' : 'bg-slate-100 text-slate-600')}>{s}</span>;

  return (
    <Section>
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl font-extrabold tracking-tight">{t('adm.title')}</h1>
        <Btn variant="ghost" onClick={load}><LuRefreshCw className="size-4" />{tx({ en: 'Refresh', so: 'Cusbooneysii' })}</Btn></div>
      {err && <p className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{err}</p>}
      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        {cards.map(([label, k]) => <div key={k} className="rounded-2xl border border-brand-100 p-4"><div className="text-xs text-navy-600">{label}</div><div className="mt-1 text-2xl font-extrabold">{stats[k] ?? '—'}</div></div>)}
      </div>

      <h2 className="mt-10 text-xl font-bold">{t('adm.verify')} <span className="text-navy-600">({queue?.length ?? '…'})</span></h2>
      <div className="mt-4 grid gap-3">
        {queue?.length === 0 && <p className="text-sm text-navy-600">{t('adm.none')}</p>}
        {queue?.map(q => { const name = q.doctors?.full_name || q.clinics?.name || q.companies?.name; const city = q.doctors?.city_id || q.clinics?.city_id || q.companies?.city_id || ''; return (
          <div key={q.id} className="flex flex-col gap-3 rounded-2xl border border-brand-100 p-4 md:flex-row md:items-center">
            <div className="min-w-0 flex-1">
              <b>{name}</b> <span className="text-xs text-navy-600">· {q.doctor_id ? t('auth.doctor') : q.clinic_id ? t('auth.clinic') : t('auth.company')} · {place(city)} · {new Date(q.created_at).toLocaleDateString(lang)}</span>
              <div className="mt-2 flex flex-wrap gap-2 text-xs">{q.verification_documents.map(d => <button key={d.storage_path} onClick={() => openDoc(d.storage_path)} className="inline-flex items-center gap-1 rounded-lg bg-brand-50 px-2 py-1 font-medium text-brand-700 hover:bg-brand-100"><LuFileText className="size-3.5" aria-hidden />{d.kind}</button>)}
                {q.verification_documents.length === 0 && <span className="text-rose-700">{tx({ en: 'No documents', so: 'Dukumenti ma jiro' })}</span>}</div>
            </div>
            <div className="flex gap-2"><Btn disabled={busy === q.id} onClick={() => decide(q.id, true)}>{t('adm.approve')}</Btn><Btn variant="ghost" disabled={busy === q.id} onClick={() => decide(q.id, false)}>{t('adm.reject')}</Btn></div>
          </div>
        ); })}
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        {([[t('adm.doctors'), all.d, 'doctor', 'full_name'], [t('adm.clinics'), all.c, 'clinic', 'name'], [tx({ en: 'Companies', so: 'Shirkadaha' }), all.co, 'company', 'name']] as const).map(([title, rows, kind, nk]) => (
          <div key={kind}><h2 className="text-xl font-bold">{title} <span className="text-navy-600">({rows.length})</span></h2>
            <ul className="mt-3 divide-y divide-brand-100 rounded-2xl border border-brand-100 text-sm">
              {rows.length === 0 && <li className="px-4 py-3 text-navy-600">—</li>}
              {rows.map((r: any) => <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
                <span>{r.status === 'published' ? <A to={href(lang, kind, r.slug)} className="font-medium hover:text-brand-700">{r[nk]}</A> : <span className="font-medium">{r[nk]}</span>} <span className="text-xs text-navy-600">· {place(r.city_id)}</span></span>
                <span className="flex items-center gap-1">{badge(r.status)}{badge(r.verification)}
                  {r.status !== 'suspended' && <button onClick={() => setStatus(kind, r.id, r.status === 'published' ? 'draft' : 'published')} className="ms-1 rounded-full border border-brand-200 px-2 py-0.5 text-[11px] font-semibold hover:bg-brand-50">{r.status === 'published' ? tx({ en: 'Unpublish', so: 'Qari' }) : tx({ en: 'Publish', so: 'Daabac' })}</button>}</span></li>)}
            </ul></div>
        ))}
      </div>

      <AdminPackages />
      <AdminMore />
      <ProductsAdmin />
      <ConditionsAdmin />

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        <div><h2 className="text-xl font-bold">{t('adm.geo')}</h2>
          <ul className="mt-3 divide-y divide-brand-100 rounded-2xl border border-brand-100 text-sm">{COUNTRIES.map(c => <li key={c.id} className="flex justify-between px-4 py-2.5"><span>{tx(c.name)}</span><span className="text-navy-600">{c.cities.length} · {c.currency}</span></li>)}</ul></div>
        <div><h2 className="text-xl font-bold">{t('adm.langs')}</h2>
          <ul className="mt-3 divide-y divide-brand-100 rounded-2xl border border-brand-100 text-sm">{LANGS.map(l => <li key={l.code} className="flex justify-between px-4 py-2.5"><span>{l.name}</span><span className="text-navy-600">{l.code.toUpperCase()} · {l.dir.toUpperCase()}</span></li>)}</ul></div>
      </div>
    </Section>
  );
}

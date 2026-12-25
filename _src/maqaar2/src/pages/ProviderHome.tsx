// Doctor / clinic home after sign-in: greeting, this week vs last week, profile completeness, today's patients,
// recent activity, how patients see the card, and a share kit (link, WhatsApp, QR code for the office wall).
import React, { useEffect, useMemo, useState } from 'react';
import { LuBadgeCheck, LuClock, LuEye, LuPhone, LuCalendarDays, LuWallet, LuExternalLink, LuCopy, LuCheck, LuDownload, LuMessageCircle, LuArrowUpRight, LuArrowDownRight, LuCircleCheck, LuCircle, LuLayoutDashboard, LuBell } from 'react-icons/lu';
import { tx, getLang } from '../lib/i18n';
import { rest, rpc } from '../lib/supa';
import { href, navigate } from '../lib/router';
import { DOC_COLS, CL_COLS, mapDoctor, mapClinic } from '../lib/data';
import { qrSvg } from '../lib/qr';
import { A, Avatar, cx } from '../components/ui';
import { DoctorCard, ClinicCard } from '../components/Cards';
import { text as nText, target as nTarget, type N } from '../components/Bell';

const T = (en: string, so: string) => tx({ en, so });
const nboNow = () => new Date(Date.now() + 3 * 3600_000);
const ymd = (d: Date) => d.toISOString().slice(0, 10);
const fmt = (n: number, cur: string) => { try { return new Intl.NumberFormat('en', { style: 'currency', currency: cur, maximumFractionDigits: 0 }).format(n); } catch { return `${cur} ${Math.round(n)}`; } };
const hhmm = (s: string) => new Date(s).toLocaleTimeString('en-GB', { timeZone: 'Africa/Nairobi', hour: '2-digit', minute: '2-digit' });
const ago = (s: string) => { const m = Math.round((Date.now() - new Date(s).getTime()) / 60000); return m < 60 ? `${Math.max(1, m)} ${T('min ago', 'daqiiqo kahor')}` : m < 1440 ? `${Math.round(m / 60)} ${T('h ago', 'saac kahor')}` : `${Math.round(m / 1440)} ${T('d ago', 'maalin kahor')}`; };
const card = 'rounded-2xl border border-brand-100 bg-white p-5';

function Delta({ now, prev }: { now: number; prev: number }) {
  if (!prev && !now) return <span className="text-xs text-navy-600">—</span>;
  if (!prev) return <span className="text-xs font-semibold text-brand-700">{T('new', 'cusub')}</span>;
  const p = Math.round(((now - prev) / prev) * 100); const up = p >= 0;
  return <span className={cx('inline-flex items-center gap-0.5 text-xs font-semibold', up ? 'text-brand-700' : 'text-rose-700')}>{up ? <LuArrowUpRight className="size-3.5" /> : <LuArrowDownRight className="size-3.5" />}{Math.abs(p)}% <span className="font-normal text-navy-600">{T('vs last week', 'toddobaadkii hore')}</span></span>;
}
function Spark({ vals }: { vals: number[] }) {
  if (vals.length < 2) return null; const max = Math.max(1, ...vals), W = 120, H = 32;
  const pts = vals.map((v, i) => `${(i / (vals.length - 1)) * W},${H - 2 - (v / max) * (H - 4)}`).join(' ');
  return <svg viewBox={`0 0 ${W} ${H}`} className="h-8 w-28" aria-hidden><polyline points={pts} fill="none" stroke="#2E8B57" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" /></svg>;
}

interface Step { ok: boolean; pts: number; en: string; so: string }
function steps(kind: 'doctor' | 'clinic', r: any): Step[] {
  const about = Object.values(r.about || {}).join(' ').trim().length;
  const ver = r.verification === 'verified' || r.verification === 'pending';
  if (kind === 'doctor') return [
    { ok: !!r.photo_url, pts: 15, en: 'Add a professional photo', so: 'Ku dar sawir xirfadeed' },
    { ok: !!(r.phone || r.whatsapp), pts: 15, en: 'Add your phone / WhatsApp', so: 'Ku dar telefoonka / WhatsApp' },
    { ok: about >= 80, pts: 15, en: 'Write about yourself (80+ characters)', so: 'Wax ka qor naftaada (80+ xaraf)' },
    { ok: (r.doctor_specialties || []).length > 0, pts: 10, en: 'Choose your specialties', so: 'Dooro takhasusyadaada' },
    { ok: (r.qualifications || []).length > 0, pts: 10, en: 'List your qualifications', so: 'Qor shahaadooyinkaaga' },
    { ok: (r.services || []).some((s: any) => s.kind === 'initial'), pts: 10, en: 'Set your consultation price', so: 'Dhig qiimaha la-tashiga' },
    { ok: (r.availability || []).length > 0, pts: 10, en: 'Set your working hours', so: 'Dhig saacadaha shaqada' },
    { ok: (r.doctor_languages || []).length > 0, pts: 5, en: 'Languages you speak', so: 'Luqadaha aad ku hadasho' },
    { ok: ver, pts: 10, en: 'Upload your licence for verification', so: 'Soo geli shatiga si laguu xaqiijiyo' },
  ];
  return [
    { ok: !!r.logo_url, pts: 15, en: 'Add a logo', so: 'Ku dar astaanta' },
    { ok: !!(r.phone || r.whatsapp), pts: 15, en: 'Add your phone / WhatsApp', so: 'Ku dar telefoonka / WhatsApp' },
    { ok: about >= 80, pts: 15, en: 'Describe the centre (80+ characters)', so: 'Sharax xarunta (80+ xaraf)' },
    { ok: !!r.address, pts: 10, en: 'Add your address', so: 'Ku dar cinwaanka' },
    { ok: (r.clinic_specialties || []).length > 0, pts: 10, en: 'Choose your services', so: 'Dooro adeegyada' },
    { ok: (r.photos || []).length > 0, pts: 10, en: 'Add photos of the centre', so: 'Ku dar sawirrada xarunta' },
    { ok: (r.services || []).length > 0, pts: 10, en: 'Set a consultation price', so: 'Dhig qiimaha la-tashiga' },
    { ok: !!r.hours, pts: 5, en: 'Opening hours', so: 'Saacadaha furitaanka' },
    { ok: ver, pts: 10, en: 'Upload documents for verification', so: 'Soo geli dukumentiyada xaqiijinta' },
  ];
}

export default function ProviderHome({ kind, userId }: { kind: 'doctor' | 'clinic'; userId: string }) {
  const lang = getLang();
  const [row, setRow] = useState<any>(undefined); const [org, setOrg] = useState<any>(null);
  const [today, setToday] = useState<any[] | null>(null); const [an, setAn] = useState<any>(null); const [month, setMonth] = useState<number | null>(null);
  const [feed, setFeed] = useState<N[]>([]); const [copied, setCopied] = useState(false);
  useEffect(() => {
    const q = kind === 'doctor' ? `doctors?user_id=eq.${userId}&select=${DOC_COLS},status,user_id` : `clinics?owner_id=eq.${userId}&select=${CL_COLS},status,owner_id`;
    rest<any[]>(q + '&limit=1').then(r => setRow(r[0] || null)).catch(() => setRow(null));
    const d = nboNow(), from14 = ymd(new Date(d.getTime() - 13 * 864e5));
    rpc<any>('provider_analytics', { p_from: from14, p_to: ymd(d) }).then(setAn).catch(() => {});
    rest<N[]>('notifications?select=id,kind,payload,read,created_at&order=created_at.desc&limit=5').then(setFeed).catch(() => {});
    rest<any[]>('org_members?active=eq.true&select=org_id,role,organizations(id,currency)&order=created_at.asc&limit=1').then(r => { const o = r[0]?.organizations; if (!o) { setToday([]); return; } setOrg(o);
      const day = ymd(d); const s = new Date(`${day}T00:00:00+03:00`).toISOString(), e = new Date(`${day}T23:59:59+03:00`).toISOString();
      rest<any[]>(`appointments?org_id=eq.${o.id}&starts_at=gte.${s}&starts_at=lte.${e}&status=not.in.(cancelled,no_show)&select=id,starts_at,status,mode,patients:patient_record_id(full_name)&order=starts_at.asc`).then(setToday).catch(() => setToday([]));
      rpc<any>('org_report', { p_org: o.id, p_from: day.slice(0, 8) + '01', p_to: day }).then(x => setMonth(+x.revenue)).catch(() => {});
    }).catch(() => setToday([]));
  }, [kind, userId]);

  const preview = useMemo(() => row ? (kind === 'doctor' ? mapDoctor(row, {}) : mapClinic(row)) : null, [row]);
  const st = row ? steps(kind, row) : []; const pct = st.reduce((s, x) => s + (x.ok ? x.pts : 0), 0);
  const live = row?.status === 'published';
  const url = row ? `https://maqaar.com${href(lang, kind, row.slug)}` : '';
  const qr = useMemo(() => url ? qrSvg(url) : '', [url]);
  const daily: any[] = an?.daily || []; const sum = (k: string, a: number, b: number) => daily.slice(a, b).reduce((s, x) => s + (+x[k] || 0), 0);
  const w = (k: string | string[]) => { const ks = Array.isArray(k) ? k : [k]; return [ks.reduce((s, x) => s + sum(x, 7, 14), 0), ks.reduce((s, x) => s + sum(x, 0, 7), 0)]; };
  const [v1, v0] = w('views'), [c1, c0] = w(['calls', 'whatsapp']), [b1, b0] = w('bookings');
  const h = nboNow().getUTCHours(); const hello = h < 12 ? T('Good morning', 'Subax wanaagsan') : h < 17 ? T('Good afternoon', 'Galab wanaagsan') : T('Good evening', 'Fiid wanaagsan');
  const name = row ? (kind === 'doctor' ? row.full_name : row.name) : '';
  const cur = org?.currency || 'USD';
  const shareMsg = T(`Book with me on Maqaar.com: ${url}`, `Iiga qabso ballan Maqaar.com: ${url}`);
  const copy = () => { navigator.clipboard?.writeText(url).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); }).catch(() => {}); };
  const dl = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([qr], { type: 'image/svg+xml' })); a.download = `maqaar-${row.slug}-qr.svg`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
  if (row === undefined) return <p className="mt-6 text-navy-600">…</p>;

  return (
    <div className="mt-6 grid gap-4">
      {/* greeting */}
      <section className="flex flex-wrap items-center gap-4 rounded-3xl bg-navy-900 p-5 text-white sm:p-6">
        {row && <Avatar name={name} src={kind === 'doctor' ? row.photo_url : row.logo_url} />}
        <div className="min-w-0 flex-1">
          <p className="text-sm text-white/70">{hello}</p>
          <h2 className="truncate text-2xl font-bold">{name || T('Welcome to Maqaar', 'Ku soo dhawoow Maqaar')}</h2>
          <p className="mt-1 inline-flex items-center gap-1.5 text-sm">{live ? <><LuBadgeCheck className="size-4 text-brand-200" />{T('Your page is live', 'Boggaagu waa muuqdaa')}</> : row ? <><LuClock className="size-4 text-amber-300" />{T('Your page is under review', 'Boggaaga waa la eegayaa')}</> : T('Fill in your profile below to get started.', 'Hoos ka buuxi xogtaada si aad u bilowdo.')}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {live && <A to={href(lang, kind, row.slug)} className="inline-flex items-center gap-1.5 rounded-full border border-white/30 px-4 py-2 text-sm font-semibold hover:bg-white/10"><LuExternalLink className="size-4" />{T('View my page', 'Eeg boggayga')}</A>}
          <A to={href(lang, 'dashboard', 'overview')} className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-semibold text-brand-700"><LuLayoutDashboard className="size-4" />{T('Open dashboard', 'Fur dashboard-ka')}</A>
        </div>
      </section>

      {/* this week */}
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-label={T('Last 7 days', '7-dii maalmood ee la soo dhaafay')}>
        <div className={card}><p className="flex items-center gap-2 text-sm font-semibold"><LuEye className="size-4 text-brand-600" />{T('Profile views · 7 days', 'Booqasho · 7 maalmood')}</p><div className="mt-1 flex items-end justify-between"><span className="text-3xl font-bold tabular-nums">{an ? v1 : '—'}</span><Spark vals={daily.map(x => +x.views)} /></div>{an && <Delta now={v1} prev={v0} />}</div>
        <div className={card}><p className="flex items-center gap-2 text-sm font-semibold"><LuPhone className="size-4 text-brand-600" />{T('Calls & WhatsApp · 7 days', 'Wicitaan & WhatsApp · 7 maalmood')}</p><p className="mt-1 text-3xl font-bold tabular-nums">{an ? c1 : '—'}</p>{an && <Delta now={c1} prev={c0} />}</div>
        <div className={card}><p className="flex items-center gap-2 text-sm font-semibold"><LuCalendarDays className="size-4 text-brand-600" />{T('Booking requests · 7 days', 'Codsiyada ballamaha · 7 maalmood')}</p><p className="mt-1 text-3xl font-bold tabular-nums">{an ? b1 : '—'}</p>{an && <Delta now={b1} prev={b0} />}</div>
        <div className={card}><p className="flex items-center gap-2 text-sm font-semibold"><LuWallet className="size-4 text-brand-600" />{T('Income this month', 'Dakhliga bishan')}</p><p className="mt-1 text-3xl font-bold tabular-nums">{month !== null ? fmt(month, cur) : '—'}</p><A to={href(lang, 'dashboard', 'analytics')} className="text-xs font-semibold text-brand-700 underline">{T('Analytics & earnings', 'Falanqayn & dakhli')}</A></div>
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        {/* completeness */}
        <div className={card}>
          <div className="flex items-center justify-between"><h3 className="font-bold">{T('Profile strength', 'Xoogga boggaaga')}</h3><span className="text-2xl font-bold tabular-nums text-brand-700">{pct}%</span></div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-brand-50" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><div className="h-full rounded-full bg-brand-600 transition-all" style={{ width: `${pct}%` }} /></div>
          {pct >= 100 ? <p className="mt-3 text-sm text-brand-700">{T('Complete. Patients see everything they need.', 'Waa dhammaystiran yahay. Bukaanku waxay arkaan wax kasta oo ay u baahan yihiin.')}</p> :
            <ul className="mt-3 grid gap-1.5 text-sm">{st.map(s => <li key={s.en}><button onClick={() => document.getElementById('editor')?.scrollIntoView({ behavior: 'smooth' })} disabled={s.ok} className={cx('flex w-full items-center gap-2 text-start', s.ok ? 'text-navy-600' : 'font-medium hover:text-brand-700')}>
              {s.ok ? <LuCircleCheck className="size-4 shrink-0 text-brand-600" /> : <LuCircle className="size-4 shrink-0 text-brand-300" />}<span className={cx('flex-1', s.ok && 'line-through')}>{T(s.en, s.so)}</span>{!s.ok && <span className="text-xs text-brand-700">+{s.pts}%</span>}</button></li>)}</ul>}
        </div>
        {/* today */}
        <div className={card}>
          <div className="flex items-center justify-between"><h3 className="font-bold">{T('Today', 'Maanta')}</h3><A to={href(lang, 'dashboard', 'calendar')} className="text-xs font-semibold text-brand-700 underline">{T('Calendar', 'Kalandarka')}</A></div>
          {today === null ? <p className="mt-3 text-sm text-navy-600">…</p> : today.length === 0 ? <p className="mt-3 text-sm text-navy-600">{T('No appointments today. Share your page to get more bookings.', 'Maanta ballan ma jiro. Wadaag boggaaga si aad u hesho ballamo badan.')}</p> :
            <ul className="mt-3 divide-y divide-brand-50 text-sm">{today.slice(0, 6).map(a => <li key={a.id} className="flex items-center gap-3 py-2"><b className="w-12 tabular-nums">{hhmm(a.starts_at)}</b><span className="min-w-0 flex-1 truncate">{a.patients?.full_name || T('Patient', 'Bukaan')}</span>{a.mode === 'online' && <span className="rounded bg-brand-50 px-1.5 text-[10px] text-brand-700">online</span>}</li>)}
              {today.length > 6 && <li className="pt-2 text-xs text-navy-600">+{today.length - 6}</li>}</ul>}
        </div>
        {/* activity */}
        <div className={card}>
          <h3 className="flex items-center gap-2 font-bold"><LuBell className="size-4 text-brand-600" />{T('Recent activity', 'Waxyaabihii u dambeeyay')}</h3>
          {feed.length === 0 ? <p className="mt-3 text-sm text-navy-600">{T('New bookings, calls, reviews and payments will appear here.', 'Ballamaha, wicitaannada, faallooyinka iyo lacagaha cusub halkan ayay ka soo muuqan doonaan.')}</p> :
            <ul className="mt-3 grid gap-2 text-sm">{feed.map(n => { const [a, b] = nText(n); return <li key={n.id}><button onClick={() => navigate(nTarget(n))} className="flex w-full gap-2 text-start hover:text-brand-700"><span className={cx('mt-1.5 size-2 shrink-0 rounded-full', n.read ? 'bg-brand-100' : 'bg-brand-600')} /><span className="min-w-0 flex-1"><span className="font-medium">{a}</span>{b && <span className="text-navy-600"> · {b}</span>}<span className="block text-xs text-navy-600">{ago(n.created_at)}</span></span></button></li>; })}</ul>}
        </div>
      </section>

      {row && preview && <section className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className={card}>
          <h3 className="font-bold">{T('How patients see you', 'Sida bukaanku kuu arkaan')}</h3>
          <p className="mb-3 text-xs text-navy-600">{T('This is your card in search results. Improve it in the form below.', 'Tani waa kaarkaaga natiijooyinka raadinta. Hoos ka hagaaji.')}</p>
          <div inert className="pointer-events-none">{kind === 'doctor' ? <DoctorCard d={preview as any} showSlots={false} /> : <ClinicCard c={preview as any} />}</div>
        </div>
        <div className={card}>
          <h3 className="font-bold">{T('Share your page', 'Wadaag boggaaga')}</h3>
          {!live ? <p className="mt-2 text-sm text-navy-600">{T('Your link and QR code appear here once your page is approved.', 'Link-gaaga iyo QR code-kaagu halkan ayay ka soo muuqan doonaan marka boggaaga la ansixiyo.')}</p> : <>
            <p className="mt-1 text-xs text-navy-600">{T('Print the QR code for your office, or send the link to patients.', 'QR code-ka u daabac xafiiskaaga, ama link-ga u dir bukaannada.')}</p>
            <div className="mx-auto mt-3 w-40 overflow-hidden rounded-xl border border-brand-100" dangerouslySetInnerHTML={{ __html: qr }} role="img" aria-label={`QR: ${url}`} />
            <p className="mt-2 break-all text-center text-xs text-navy-600" dir="ltr">{url.replace('https://', '')}</p>
            <div className="mt-3 grid grid-cols-3 gap-2 text-xs font-semibold">
              <button onClick={copy} className="flex flex-col items-center gap-1 rounded-xl border border-brand-200 py-2 hover:bg-brand-50">{copied ? <LuCheck className="size-4 text-brand-600" /> : <LuCopy className="size-4" />}{copied ? T('Copied', 'La koobiyeeyay') : T('Copy link', 'Koobiyee')}</button>
              <a href={`https://wa.me/?text=${encodeURIComponent(shareMsg)}`} target="_blank" rel="noopener" className="flex flex-col items-center gap-1 rounded-xl border border-brand-200 py-2 hover:bg-brand-50"><LuMessageCircle className="size-4" />WhatsApp</a>
              <button onClick={dl} className="flex flex-col items-center gap-1 rounded-xl border border-brand-200 py-2 hover:bg-brand-50"><LuDownload className="size-4" />QR</button>
            </div></>}
        </div>
      </section>}
    </div>
  );
}

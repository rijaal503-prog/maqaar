import React, { useEffect, useState } from 'react';
import { LuMapPin, LuBuilding2, LuGraduationCap, LuBriefcase, LuGlobe, LuClock, LuPhone, LuInfo, LuVideo, LuChevronLeft, LuChevronRight, LuUser } from 'react-icons/lu';
import { t, tx, getLang } from '../lib/i18n';
import { useAuth } from '../lib/auth';
import { rpc, rest } from '../lib/supa';
import { href } from '../lib/router';
import { specById, fmtMoney } from '../data/geo';
import { clinicById, doctorById, doctorsAtClinic, weekSlots } from '../lib/data';
import { useStore } from '../lib/store';
import type { Doctor, Clinic } from '../data/types';
import { A, Avatar, VerifyBadge, OnlineChip, Rating, cx, SampleBadge, SampleNote } from '../components/ui';
import { CardActions, DoctorCard, langNames, placeName, useMounted } from '../components/Cards';
import NotFound from './NotFound';
import Contact, { MobileContactBar } from '../components/Contact';
import { useViewLog } from '../lib/views';

function MapEmbed({ lat, lng, label }: { lat: number; lng: number; label: string }) {
  const d = 0.008; const bbox = [lng - d, lat - d, lng + d, lat + d].join(',');
  return <iframe title={label} loading="lazy" className="h-56 w-full rounded-2xl border border-brand-100" src={`https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat},${lng}`} />;
}

function Block({ icon: I, title, children }: { icon: typeof LuInfo; title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-brand-100 py-6 first:border-0 first:pt-0">
      <h2 className="mb-3 flex items-center gap-2 text-lg font-bold"><I className="size-5 text-brand-600" aria-hidden />{title}</h2>
      {children}
    </section>
  );
}

function PriceRows({ d, cur }: { d: Doctor; cur: string }) {
  const rows: [string, number | undefined][] = [[t('p.initial'), d.price.initial], [t('p.followup'), d.price.followup], [t('p.onlinePrice'), d.online ? d.price.online : undefined]];
  return (
    <dl className="divide-y divide-brand-100 rounded-2xl border border-brand-100">
      {rows.filter(r => r[1]).map(([k, v]) => (
        <div key={k} className="flex items-center justify-between px-4 py-3 text-sm"><dt>{k}</dt><dd className="font-semibold">{fmtMoney(v!, cur)}{cur !== 'USD' && <span className="ms-2 text-xs font-normal text-navy-600">({fmtMoney(v!)})</span>}</dd></div>
      ))}
      <div className="px-4 py-2 text-xs text-navy-600">{d.price.status === 'confirmed' ? '✓ ' + t('p.confirmed') : t('p.estimated')}{cur !== 'USD' && ' · ' + t('prices.rates')}</div>
    </dl>
  );
}

/** Booking widget in the style of the reference: mode switch, address, day columns with slots. */
function BookingWidget({ d }: { d: Doctor }) {
  const m = useMounted(); const lang = getLang(); const cl = d.clinicId ? clinicById(d.clinicId) : undefined; const auth = useAuth();
  const [mode, setMode] = useState<'clinic' | 'online'>(d.inClinic ? 'clinic' : 'online');
  const [off, setOff] = useState(0); const [pick, setPick] = useState<{ iso: string; label: string } | null>(null);
  const [busy, setBusy] = useState<Set<string>>(new Set()); const [f, setF] = useState({ phone: '', note: '' });
  const [state, setState] = useState<'idle' | 'sending' | 'done'>('idle'); const [err, setErr] = useState('');
  const loc = lang;
  const wk = m ? weekSlots(d, new Date(Date.now() + off * 86400000 * 3)).slice(0, 3) : [];
  const ymdLocal = (x: Date) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
  const isoOf = (day: Date, slot: string) => new Date(`${ymdLocal(day)}T${slot}:00+03:00`).toISOString();
  useEffect(() => { if (!m || !d.uid) return; const from = new Date(); rpc<string[]>('busy_slots', { p_doctor: d.uid, p_from: from.toISOString(), p_to: new Date(from.getTime() + 14 * 86400000).toISOString() }).then(r => setBusy(new Set(r.map(x => new Date(x).toISOString())))).catch(() => {}); }, [m, d.uid, state]);
  const tooSoon = (iso: string) => new Date(iso).getTime() < Date.now() + 30 * 60000;
  const book = async () => {
    if (!pick || !d.uid) return; setState('sending'); setErr('');
    try { await rpc('book_appointment', { p_doctor: d.uid, p_starts: pick.iso, p_mode: mode, p_note: f.note || null, p_phone: f.phone || null }); setState('done'); }
    catch (x) { setErr((x as Error).message); setState('idle'); }
  };
  const T = (en: string, so: string) => tx({ en, so });
  return (
    <div id="book" className="scroll-mt-28 rounded-3xl border border-brand-100 bg-white p-5 shadow-[0_10px_40px_-20px_rgba(31,36,40,0.35)]">
      <h2 className="text-lg font-bold">{t('p.book')}</h2>
      <ol className="mt-3 grid grid-cols-3 gap-1.5 text-[11px] font-semibold" aria-label={T('Booking steps', 'Tallaabooyinka ballanta')}>
        {[T('Pick a time', 'Dooro waqti'), T('Your details', 'Xogtaada'), T('Sent', 'La diray')].map((s, i) => { const step = state === 'done' ? 3 : pick ? 2 : 1; const on = i + 1 <= step;
          return <li key={s} aria-current={i + 1 === step ? 'step' : undefined} className="grid gap-1"><span className={cx('h-1.5 rounded-full', on ? 'bg-brand-600' : 'bg-brand-100')} /><span className={on ? 'text-brand-700' : 'text-navy-600'}>{i + 1}. {s}</span></li>; })}
      </ol>
      {d.online && d.inClinic && (
        <div className="mt-3 grid grid-cols-2 rounded-full bg-brand-50 p-1 text-sm font-semibold" role="tablist">
          {(['clinic', 'online'] as const).map(k => <button key={k} role="tab" aria-selected={mode === k} onClick={() => setMode(k)} className={cx('rounded-full py-2', mode === k ? 'bg-white text-brand-700 shadow-sm' : 'text-navy-600')}>{k === 'clinic' ? t('p.inclinic') : t('p.online')}</button>)}
        </div>
      )}
      <div className="mt-4 flex items-start gap-2 text-sm text-navy-800">
        {mode === 'clinic' ? <><LuMapPin className="mt-0.5 size-4 shrink-0 text-brand-600" aria-hidden /><span>{cl ? <>{cl.name}<br /><span className="text-navy-600">{cl.address}</span></> : placeName(d.city)}</span></>
          : <><LuVideo className="mt-0.5 size-4 shrink-0 text-brand-600" aria-hidden /><span>{t('p.online')}</span></>}
      </div>
      {d.price.initial > 0 && <div className="mt-2 text-sm"><span className="text-navy-600">{t('p.initial')}: </span><b>{fmtMoney(mode === 'online' && d.price.online ? d.price.online : d.price.initial)}</b></div>}
      {state === 'done' ? <div role="status" className="mt-4 rounded-xl bg-ok-50 p-4 text-sm text-ok-600">
          <b>{T('Request sent', 'Codsiga waa la diray')}</b><br />{pick?.label}. {T('The clinic will confirm your appointment. You pay at the clinic.', 'Xaruntu way xaqiijin doontaa ballantaada. Lacagta xarunta ayaad ku bixinaysaa.')}
          <br /><A to={href(lang, 'account')} className="font-semibold underline">{T('My appointments', 'Ballamahayga')}</A></div> : <>
      <div className="mt-4 flex items-start gap-1">
        <button disabled={off === 0} onClick={() => setOff(o => o - 1)} className="mt-3 rounded-full p-1 text-brand-700 disabled:opacity-30" aria-label="Previous days"><LuChevronLeft className="size-5 rtl:rotate-180" /></button>
        <div className="grid flex-1 grid-cols-3 gap-2">
          {!m && <div className="col-span-3 h-48" />}
          {wk.map((w, i) => (
            <div key={i} className="text-center">
              <div className="text-xs font-semibold">{w.date.toLocaleDateString(loc, { weekday: 'short' })}</div>
              <div className="mb-2 text-[11px] text-navy-600">{w.date.toLocaleDateString(loc, { day: 'numeric', month: 'short' })}</div>
              <div className="grid gap-1.5">
                {w.slots.length === 0 && <div className="rounded-lg bg-slate-50 py-2 text-xs text-slate-400">—</div>}
                {w.slots.map(s => { const iso = isoOf(w.date, s); const taken = busy.has(iso) || tooSoon(iso); const on = pick?.iso === iso; return (
                  <button key={s} disabled={taken} onClick={() => setPick({ iso, label: `${w.date.toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: 'short' })} ${s}` })} aria-pressed={on}
                    className={cx('rounded-lg py-2 text-xs font-semibold', taken ? 'cursor-not-allowed bg-slate-50 text-slate-300 line-through' : on ? 'bg-brand-600 text-white' : 'bg-brand-50 text-brand-700 hover:bg-brand-100')}>{s}</button>
                ); })}
              </div>
            </div>
          ))}
        </div>
        <button disabled={off >= 3} onClick={() => setOff(o => o + 1)} className="mt-3 rounded-full p-1 text-brand-700 disabled:opacity-30" aria-label="Next days"><LuChevronRight className="size-5 rtl:rotate-180" /></button>
      </div>
      {pick && <div className="mt-4 grid gap-2 rounded-xl border border-brand-100 p-3 text-sm">
        <b>{pick.label}</b>
        {!auth.session ? <><p className="text-navy-600">{T('Log in or create a free account to send your booking request.', 'Gal ama samee akoon bilaash ah si aad codsiga ballanta u dirto.')}</p>
          <div className="flex gap-2"><A to={href(lang, 'login')} className="rounded-full border border-brand-200 px-4 py-2 font-semibold">{t('nav.login')}</A><A to={href(lang, 'signup')} className="rounded-full bg-brand-600 px-4 py-2 font-semibold text-white">{t('nav.signup')}</A></div></>
          : <>
          <input type="tel" dir="ltr" placeholder={T('Phone number', 'Lambarka telefoonka')} className="rounded-xl border border-brand-200 px-3 py-2" value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} />
          <textarea rows={2} placeholder={T('Reason for visit (optional)', 'Sababta booqashada (ikhtiyaari)')} className="rounded-xl border border-brand-200 px-3 py-2" value={f.note} onChange={e => setF({ ...f, note: e.target.value })} />
          {err && <p className="rounded-lg bg-rose-50 p-2 text-rose-700">{err}</p>}
          <button onClick={book} disabled={state === 'sending'} className="rounded-full bg-brand-600 px-4 py-2.5 font-semibold text-white disabled:opacity-50">{state === 'sending' ? '…' : T('Send booking request', 'Dir codsiga ballanta')}</button>
          <p className="text-xs text-navy-600">{T('The clinic confirms the time. Payment is made at the clinic.', 'Xaruntu waqtiga way xaqiijinaysaa. Lacagta xarunta ayaa lagu bixiyaa.')}</p></>}
      </div>}
      </>}
    </div>
  );
}

export function DoctorProfile({ id }: { id?: string }) {
  const d = id ? doctorById(id) : undefined; const lang = getLang(); const { currency } = useStore(); const m = useMounted();
  useViewLog(d?.uid);
  if (!d) return <NotFound />;
  const cl = d.clinicId ? clinicById(d.clinicId) : undefined;
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <nav className="mb-4 text-sm text-navy-600" aria-label="Breadcrumb"><A to={href(lang, 'doctors')} className="hover:underline">{t('nav.doctors')}</A> / <A to={href(lang, 'city', d.city)} className="hover:underline">{placeName(d.city).split(',')[0]}</A> / <span className="text-navy-900">{d.name}</span></nav>
      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <div>
          <div className="flex flex-col gap-5 rounded-3xl border border-brand-100 bg-gradient-to-br from-brand-50 to-warm p-6 sm:flex-row">
            <Avatar name={d.name} size="lg" src={d.photo} />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">{d.sample && <SampleBadge />}<VerifyBadge s={d.verified} />{d.online && <OnlineChip />}</div>
              <h1 className="mt-2 text-3xl font-extrabold tracking-tight">{d.name}</h1>
              <p className="text-navy-600">{d.title}</p>
              <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-navy-800">
                <span className="flex items-center gap-1.5"><LuMapPin className="size-4 text-brand-600" aria-hidden />{placeName(d.city)}</span>
                <span className="flex items-center gap-1.5"><LuBriefcase className="size-4 text-brand-600" aria-hidden />{d.years} {t('p.years')}</span>
              </div>
              <div className="mt-2"><Rating value={d.rating} count={d.reviewCount} /></div>
              <div className="mt-4"><CardActions kind="doctor" id={d.id} /></div>
            </div>
          </div>

          <div className="mt-8">
            <Block icon={LuInfo} title={t('p.about')}><p className="text-navy-800">{d.about}</p>
              <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                <div><dt className="text-navy-600">{t('p.languages')}</dt><dd className="font-medium">{langNames(d.languages as string[])}</dd></div>
                <div><dt className="text-navy-600">{t('p.patients')}</dt><dd className="font-medium">{d.kids ? t('p.adultsKids') : t('p.adults')}</dd></div>
                <div><dt className="text-navy-600">{t('p.hours')}</dt><dd className="font-medium">{d.hours}</dd></div>
              </dl>
            </Block>
            <Block icon={LuUser} title={t('p.expertise')}>
              <div className="flex flex-wrap gap-2">{d.specialties.map(s => <A key={s} to={href(lang, 'specialty', s)} className="rounded-full bg-brand-50 px-3 py-1 text-sm text-brand-700 hover:bg-brand-100">{tx(specById(s)?.name)}</A>)}</div>
            </Block>
            <Block icon={LuGraduationCap} title={t('p.qualifications')}><ul className="list-disc space-y-1 ps-5 text-navy-800">{d.qualifications.map(q => <li key={q}>{q}</li>)}</ul></Block>
            <Block icon={LuBriefcase} title={t('p.experience')}><ul className="list-disc space-y-1 ps-5 text-navy-800">{d.experience.map(q => <li key={q}>{q}</li>)}</ul></Block>
            <Block icon={LuGlobe} title={t('p.services')}><PriceRows d={d} cur={m ? currency : 'USD'} /></Block>
            {cl && <Block icon={LuBuilding2} title={t('p.clinic')}>
              <A to={href(lang, 'clinic', cl.id)} className="font-semibold text-brand-700 hover:underline">{cl.name}</A>
              <p className="mb-3 text-sm text-navy-600">{cl.address}</p>
              <MapEmbed lat={cl.lat} lng={cl.lng} label={cl.name} />
            </Block>}
            <Block icon={LuInfo} title={t('rev.title')}><Reviews field="doctor_id" id={d.uid} /></Block>
          </div>
        </div>
        <aside className="grid scroll-mt-24 content-start gap-3 lg:sticky lg:top-28 lg:self-start">{d.sample ? <SampleNote kind="doctor" /> : <><Contact phone={d.phone} whatsapp={d.whatsapp} doctor={d.uid} name={d.name} /><BookingWidget d={d} /></>}</aside>
        {!d.sample && <MobileContactBar phone={d.phone} whatsapp={d.whatsapp} doctor={d.uid} name={d.name} bookTarget="book" />}
      </div>
    </div>
  );
}

export function ClinicProfile({ id }: { id?: string }) {
  const c = id ? clinicById(id) : undefined; const lang = getLang(); const { currency } = useStore(); const m = useMounted();
  useViewLog(undefined, c?.uid);
  if (!c) return <NotFound />;
  const team = doctorsAtClinic(c.id); const cur = m ? currency : 'USD';
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <nav className="mb-4 text-sm text-navy-600" aria-label="Breadcrumb"><A to={href(lang, 'clinics')} className="hover:underline">{t('nav.clinics')}</A> / <span className="text-navy-900">{c.name}</span></nav>
      <div className="flex flex-col gap-5 rounded-3xl border border-brand-100 bg-gradient-to-br from-brand-50 to-warm p-6 sm:flex-row">
        <Avatar name={c.name} size="lg" square src={c.logo} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">{c.sample && <SampleBadge />}<VerifyBadge s={c.verified} /></div>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight">{c.name}</h1>
          <p className="mt-1 flex items-center gap-1.5 text-navy-800"><LuMapPin className="size-4 text-brand-600" aria-hidden />{c.address} · {placeName(c.city)}</p>
          <div className="mt-2"><Rating value={c.rating} count={c.reviewCount} /></div>
          <div className="mt-4 flex flex-wrap gap-2"><CardActions kind="clinic" id={c.id} />{team.length > 0 && <a href="#team" className="rounded-full bg-brand-600 px-4 py-1.5 text-xs font-semibold text-white">{t('p.book')}</a>}</div>
        </div>
      </div>
      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_340px]">
        <div>
          {c.photos && c.photos.length > 0 && <div className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-3">{c.photos.map(u => <a key={u} href={u} target="_blank" rel="noopener"><img src={u} alt="" loading="lazy" className="aspect-[4/3] w-full rounded-2xl object-cover" /></a>)}</div>}
          <Block icon={LuInfo} title={t('p.about')}><p className="text-navy-800">{c.about}</p>
            <div className="mt-3 flex flex-wrap gap-2">{c.specialties.map(s => <A key={s} to={href(lang, 'specialty', s)} className="rounded-full bg-brand-50 px-3 py-1 text-sm text-brand-700">{tx(specById(s)?.name)}</A>)}</div></Block>
          <Block icon={LuGlobe} title={t('p.services')}>
            <dl className="divide-y divide-brand-100 rounded-2xl border border-brand-100">
              {c.services.map(s => <div key={s.name} className="flex items-center justify-between gap-3 px-4 py-3 text-sm"><dt>{s.name}</dt><dd className="text-end"><b>{fmtMoney(s.usd, cur)}</b><span className={cx('ms-2 rounded px-1.5 py-0.5 text-[11px]', s.status === 'confirmed' ? 'bg-ok-50 text-ok-600' : 'bg-slate-100 text-slate-600')}>{s.status === 'confirmed' ? t('p.confirmed') : t('p.estimated')}</span></dd></div>)}
            </dl>
          </Block>
          {c.hairTransplant && <Block icon={LuInfo} title={tx(specById('hair-transplant')?.name)}><p className="rounded-xl bg-brand-50 p-4 text-sm text-navy-800">{t('p.consent')}</p></Block>}
          <Block icon={LuInfo} title={t('rev.title')}><Reviews field="clinic_id" id={c.uid} /></Block>
          <div id="team" className="scroll-mt-28"><Block icon={LuUser} title={t('p.team')}>
            <div className="grid gap-4">{team.map(d => <DoctorCard key={d.id} d={d} />)}{team.length === 0 && <p className="text-sm text-navy-600">—</p>}</div>
          </Block></div>
        </div>
        <aside className="grid content-start gap-4 lg:sticky lg:top-28 lg:self-start">
          {c.sample ? <SampleNote kind="clinic" /> : <Contact phone={c.phone} whatsapp={c.whatsapp} clinic={c.uid} name={c.name} />}
          <MapEmbed lat={c.lat} lng={c.lng} label={c.name} />
          <div className="rounded-2xl border border-brand-100 p-4 text-sm">
            <p className="flex items-center gap-2"><LuClock className="size-4 text-brand-600" aria-hidden /><b>{t('p.openHours')}</b></p><p className="ms-6 text-navy-800">{t('p.days')} {c.hours}</p>
            <p className="mt-3 flex items-center gap-2"><LuPhone className="size-4 text-brand-600" aria-hidden /><b>{t('p.contact')}</b></p><p className="ms-6 text-navy-800" dir="ltr">{c.phone}</p>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Reviews({ field, id }: { field: 'doctor_id' | 'clinic_id'; id?: string }) {
  const m = useMounted(); const lang = getLang(); const [rows, setRows] = useState<any[] | null>(null);
  useEffect(() => { if (!m || !id) return; rest<any[]>(`reviews?${field}=eq.${id}&status=eq.published&select=id,rating,body,reply,created_at&order=created_at.desc&limit=30`).then(setRows).catch(() => setRows([])); }, [m, id]);
  if (!rows || rows.length === 0) return <p className="text-sm text-navy-600">{t('p.noReviews')}. {t('rev.sub')}</p>;
  const avg = rows.reduce((s, r) => s + r.rating, 0) / rows.length;
  return <div className="grid gap-3">
    <p className="text-sm"><span className="text-2xl font-extrabold">{avg.toFixed(1)}</span> <span className="text-amber-400">{'★'.repeat(Math.round(avg))}</span> <span className="text-navy-600">· {rows.length} {t('p.reviews')}</span></p>
    {rows.map(r => <div key={r.id} className="rounded-xl border border-brand-100 p-3 text-sm">
      <div className="flex items-center gap-2"><span className="text-amber-400">{'★'.repeat(r.rating)}<span className="text-slate-300">{'★'.repeat(5 - r.rating)}</span></span><span className="text-xs text-ok-600">✓ {tx({ en: 'Verified appointment', so: 'Ballan la xaqiijiyay', ar: 'موعد موثّق', fr: 'Rendez-vous vérifié', sw: 'Miadi iliyothibitishwa', tr: 'Doğrulanmış randevu', am: 'የተረጋገጠ ቀጠሮ' })}</span><span className="ms-auto text-xs text-navy-600">{new Date(r.created_at).toLocaleDateString(lang)}</span></div>
      {r.body && <p className="mt-1 whitespace-pre-line">{r.body}</p>}
      {r.reply && <p className="mt-2 rounded-lg bg-brand-50 p-2 text-xs"><b>{tx({ en: 'Reply', so: 'Jawaab' })}:</b> {r.reply}</p>}
    </div>)}
  </div>;
}

export type { Doctor, Clinic };

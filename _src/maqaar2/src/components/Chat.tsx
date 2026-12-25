// Secure messages for one appointment (patient ⇄ clinic), with optional skin photo from the patient.
import React, { useEffect, useRef, useState } from 'react';
import { LuSend, LuCamera, LuVideo } from 'react-icons/lu';
import { rest, upload, signedUrl } from '../lib/supa';
import { useAuth } from '../lib/auth';
import { L, Modal, dt } from '../dash/core';
import { cx } from './ui';

function FileImg({ id }: { id: string }) {
  const [u, setU] = useState('');
  useEffect(() => { rest<any[]>(`clinical_files?id=eq.${id}&select=storage_path`).then(r => r[0] && signedUrl('clinical', r[0].storage_path)).then(x => x && setU(x)).catch(() => {}); }, [id]);
  return u ? <a href={u} target="_blank" rel="noopener"><img src={u} alt="" className="mt-1 max-h-48 rounded-lg" /></a> : <span className="text-xs">📷</span>;
}

export default function Chat({ appt, onClose, patientSide }: { appt: { id: string; org_id: string; patient_record_id?: string | null; video_url?: string | null; mode?: string; title?: string }; onClose: () => void; patientSide?: boolean }) {
  const me = useAuth().session?.user.id;
  const [rows, setRows] = useState<any[]>([]); const [text, setText] = useState(''); const [e, setE] = useState(''); const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const load = () => rest<any[]>(`appointment_messages?appointment_id=eq.${appt.id}&select=*&order=created_at.asc`).then(setRows).catch(x => setE(x.message));
  useEffect(() => { load(); const t = setInterval(load, 10000); return () => clearInterval(t); }, [appt.id]);
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [rows.length]);
  const send = async (fileId?: string) => {
    if (!text.trim() && !fileId) return; setBusy(true); setE('');
    try { await rest('appointment_messages', { method: 'POST', body: JSON.stringify({ appointment_id: appt.id, org_id: appt.org_id, body: text.trim() || null, file_id: fileId || null }) }); setText(''); load(); } catch (x) { setE((x as Error).message); } finally { setBusy(false); }
  };
  const photo = async (f: File) => {
    if (!appt.patient_record_id) return; if (f.size > 15 * 1024 * 1024) return setE('> 15 MB'); setBusy(true);
    try {
      const ext = (f.type.split('/')[1] || 'jpg').replace('jpeg', 'jpg');
      const path = await upload('clinical', `${appt.org_id}/${appt.patient_record_id}/${Date.now()}.${ext}`, f);
      const r = await rest<any[]>('clinical_files', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ org_id: appt.org_id, patient_id: appt.patient_record_id, kind: 'photo', storage_path: path, caption: L('Sent by patient', 'Bukaanka ayaa soo diray'), shared_with_patient: true, uploaded_by: me }) });
      await send(r[0].id);
    } catch (x) { setE((x as Error).message); } finally { setBusy(false); }
  };
  return (
    <Modal title={appt.title || L('Messages', 'Fariimo')} onClose={onClose}>
      {appt.mode === 'online' && (appt.video_url
        ? <a href={appt.video_url} target="_blank" rel="noopener" className="mb-3 flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-3 font-semibold text-white"><LuVideo className="size-5" />{L('Join video consultation', 'Ku biir la-tashiga muuqaalka')}</a>
        : <p className="mb-3 rounded-xl bg-brand-50 p-3 text-sm">{L('The video link appears here once the clinic confirms the appointment.', 'Linkiga muuqaalka halkan ayuu ka soo muuqanayaa marka xaruntu xaqiijiso ballanta.')}</p>)}
      <div className="max-h-80 min-h-32 space-y-2 overflow-y-auto rounded-xl bg-warm p-3">
        {rows.length === 0 && <p className="text-center text-xs text-navy-600">{L('No messages yet.', 'Weli fariin ma jirto.')}</p>}
        {rows.map(m => <div key={m.id} className={cx('max-w-[85%] rounded-2xl px-3 py-2 text-sm', m.sender_id === me ? 'ms-auto bg-brand-600 text-white' : 'bg-white')}>
          {m.body && <p className="whitespace-pre-line">{m.body}</p>}{m.file_id && <FileImg id={m.file_id} />}
          <p className={cx('mt-0.5 text-[10px]', m.sender_id === me ? 'text-white/70' : 'text-navy-600')}>{dt(m.created_at)}</p></div>)}
        <div ref={end} />
      </div>
      <div className="mt-3 flex gap-2">
        {patientSide && <label className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full border border-brand-200 text-brand-700" title={L('Send a photo of your skin', 'Soo dir sawirka maqaarkaaga')}><LuCamera className="size-4" /><input type="file" accept="image/*" capture="environment" className="sr-only" onChange={ev => ev.target.files?.[0] && photo(ev.target.files[0])} /></label>}
        <input className="min-w-0 flex-1 rounded-full border border-brand-200 px-4 py-2 text-sm" placeholder={L('Write a message', 'Qor fariin')} value={text} onChange={ev => setText(ev.target.value)} onKeyDown={ev => ev.key === 'Enter' && send()} />
        <button disabled={busy} onClick={() => send()} className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-600 text-white disabled:opacity-50" aria-label={L('Send', 'Dir')}><LuSend className="size-4" /></button>
      </div>
      {e && <p className="mt-2 text-sm text-rose-700">{e}</p>}
      <p className="mt-2 text-[11px] text-navy-600">{L('Photos help the doctor prepare, but a photo alone is not a diagnosis. The doctor may ask you to come in person.', 'Sawirradu waxay dhakhtarka ka caawiyaan diyaargarowga, laakiin sawir keligiis ogaansho ma aha. Dhakhtarku wuxuu kaa codsan karaa inaad xarunta timaado.')}</p>
    </Modal>
  );
}

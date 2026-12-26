// "Call" and "WhatsApp" buttons on public profiles. Each tap is counted (anonymously) so the provider can see how many people reached out.
import React from 'react';
import { LuPhone, LuMessageCircle } from 'react-icons/lu';
import { tx } from '../lib/i18n';
import { insert } from '../lib/supa';

const digits = (s: string) => s.replace(/[^\d+]/g, '');
const log = (kind: 'call' | 'whatsapp', doctor?: string, clinic?: string) => { if (doctor || clinic) insert('contact_clicks', { doctor_id: doctor || null, clinic_id: clinic || null, kind }).catch(() => {}); };

export default function Contact({ phone, whatsapp, doctor, clinic, name }: { phone?: string; whatsapp?: string; doctor?: string; clinic?: string; name: string }) {
  if (!phone && !whatsapp) return null;
  const wa = digits(whatsapp || phone || '').replace(/^\+/, '');
  const msg = tx({ en: `Hello ${name}, I found you on Maqaar.com and would like to ask about an appointment.`, so: `Salaan ${name}, waxaan kaa helay Maqaar.com, waxaan rabaa inaan wax ka weydiiyo ballan.` });
  return (
    <div className="grid grid-cols-2 gap-2">
      {phone && <a href={`tel:${digits(phone)}`} onClick={() => log('call', doctor, clinic)} className="flex items-center justify-center gap-2 rounded-xl bg-navy-900 px-3 py-2.5 text-sm font-semibold text-white hover:bg-navy-800"><LuPhone className="size-4" aria-hidden />{tx({ en: 'Call', so: 'Wac', ar: 'اتصال', fr: 'Appeler', sw: 'Piga simu', tr: 'Ara', am: 'ይደውሉ' })}</a>}
      {wa && <a href={`https://wa.me/${wa}?text=${encodeURIComponent(msg)}`} target="_blank" rel="noopener" onClick={() => log('whatsapp', doctor, clinic)} className={'flex items-center justify-center gap-2 rounded-xl bg-[#1F7A4A] px-3 py-2.5 text-sm font-semibold text-white hover:bg-[#175436]' + (phone ? '' : ' col-span-2')}><LuMessageCircle className="size-4" aria-hidden />WhatsApp</a>}
      {phone && <p className="col-span-2 text-center text-xs text-navy-600" dir="ltr">{phone}</p>}
    </div>
  );
}

/** Phone screens: call / WhatsApp / book always within thumb reach at the bottom of a profile */
export function MobileContactBar({ phone, whatsapp, doctor, clinic, name, bookTarget }: { phone?: string; whatsapp?: string; doctor?: string; clinic?: string; name: string; bookTarget?: string }) {
  const wa = digits(whatsapp || phone || '').replace(/^\+/, '');
  if (!phone && !wa && !bookTarget) return null;
  const msg = tx({ en: `Hello ${name}, I found you on Maqaar.com and would like to ask about an appointment.`, so: `Salaan ${name}, waxaan kaa helay Maqaar.com, waxaan rabaa inaan wax ka weydiiyo ballan.` });
  const b = 'flex flex-1 items-center justify-center gap-1.5 rounded-xl py-3 text-sm font-bold';
  return <>
    <div className="h-20 lg:hidden" aria-hidden />
    <div className="fixed inset-x-0 bottom-0 z-40 flex gap-2 border-t border-brand-100 bg-white/95 p-3 backdrop-blur lg:hidden" style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }}>
      {phone && <a href={`tel:${digits(phone)}`} onClick={() => log('call', doctor, clinic)} className={b + ' bg-navy-900 text-white'}><LuPhone className="size-4" aria-hidden />{tx({ en: 'Call', so: 'Wac', ar: 'اتصال', fr: 'Appeler', sw: 'Piga simu', tr: 'Ara', am: 'ይደውሉ' })}</a>}
      {wa && <a href={`https://wa.me/${wa}?text=${encodeURIComponent(msg)}`} target="_blank" rel="noopener" onClick={() => log('whatsapp', doctor, clinic)} className={b + ' bg-[#1F7A4A] text-white'}><LuMessageCircle className="size-4" aria-hidden />WhatsApp</a>}
      {bookTarget && <button onClick={() => document.getElementById(bookTarget)?.scrollIntoView({ behavior: 'smooth', block: 'start' })} className={b + ' border border-brand-200 text-brand-700'}>{tx({ en: 'Book', so: 'Qabso' })}</button>}
    </div>
  </>;
}

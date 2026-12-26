// "Add Maqaar to your phone": uses the browser's install prompt (Android/Chrome) or shows the Share → Add to Home Screen hint (iPhone).
import React, { useEffect, useState } from 'react';
import { LuDownload, LuX, LuShare } from 'react-icons/lu';
import { tx } from '../lib/i18n';

const KEY = 'mq2_install_dismissed';
export default function InstallApp() {
  const [evt, setEvt] = useState<any>(null); const [ios, setIos] = useState(false); const [show, setShow] = useState(false);
  useEffect(() => {
    try { if ('serviceWorker' in navigator) navigator.serviceWorker.register('/app-sw.js').catch(() => {}); } catch { /* */ }
    const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone;
    let dismissed = false; try { dismissed = Date.now() - +(localStorage.getItem(KEY) || 0) < 30 * 864e5; } catch { /* */ }
    if (standalone || dismissed || window.innerWidth > 1024 || /\/(doctor|clinic|package)\//.test(location.pathname)) return;
    let views = 0; try { views = +(sessionStorage.getItem('mq2_pv') || 0) + 1; sessionStorage.setItem('mq2_pv', String(views)); } catch { /* */ }
    const h = (e: Event) => { e.preventDefault(); setEvt(e); if (views >= 2) setShow(true); };
    window.addEventListener('beforeinstallprompt', h);
    if (/iphone|ipad|ipod/i.test(navigator.userAgent) && /safari/i.test(navigator.userAgent) && !/crios|fxios/i.test(navigator.userAgent) && views >= 2) { setIos(true); setShow(true); }
    return () => window.removeEventListener('beforeinstallprompt', h);
  }, []);
  if (!show) return null;
  const close = () => { setShow(false); try { localStorage.setItem(KEY, String(Date.now())); } catch { /* */ } };
  const install = async () => { if (!evt) return; evt.prompt(); try { await evt.userChoice; } catch { /* */ } close(); };
  return (
    <div role="dialog" aria-label={tx({ en: 'Add Maqaar to your phone', so: 'Ku dar Maqaar telefoonkaaga' })} className="fixed inset-x-3 bottom-3 z-50 flex items-center gap-3 rounded-2xl bg-navy-900 p-3 text-white shadow-2xl" style={{ marginBottom: 'env(safe-area-inset-bottom)' }}>
      <img src="/icons/icon-192.png" alt="" className="size-11 rounded-xl" />
      <div className="min-w-0 flex-1 text-sm"><b className="block">{tx({ en: 'Add Maqaar to your phone', so: 'Ku dar Maqaar telefoonkaaga' })}</b>
        <span className="text-white/75">{ios ? <>{tx({ en: 'Tap', so: 'Riix' })} <LuShare className="inline size-4" aria-label="Share" /> {tx({ en: 'then “Add to Home Screen”.', so: 'kadib “Add to Home Screen”.' })}</> : tx({ en: 'Open it like an app, no download store needed.', so: 'U fur sida app, Play Store looma baahna.' })}</span></div>
      {!ios && <button onClick={install} className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-sm font-bold text-brand-700"><LuDownload className="size-4" aria-hidden />{tx({ en: 'Add', so: 'Ku dar' })}</button>}
      <button onClick={close} aria-label={tx({ en: 'Close', so: 'Xir' })} className="rounded-full p-1.5 text-white/70 hover:bg-white/10"><LuX className="size-5" /></button>
    </div>
  );
}

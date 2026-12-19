import React from 'react';
import { hydrateRoot, createRoot } from 'react-dom/client';
import App from './App';
import { useLocation, navigate, BASE } from './lib/router';
import { loadLive, onData } from './lib/data';
import { initAuth } from './lib/auth';
import { detectLang, LANG_CODES } from './lib/i18n';

function Root() {
  const url = useLocation();
  // First render must match the prerendered HTML, which was built without a query string.
  const [ready, setReady] = React.useState(false);
  const [, setVer] = React.useState(0);
  React.useEffect(() => { setReady(true); const off = onData(() => setVer(v => v + 1)); loadLive(); initAuth(); return off; }, []);
  return <App url={ready ? url : url.split('?')[0]} />;
}

// Bare base path (/v2/ or /) → remembered or browser language.
const seg = location.pathname.slice(BASE.length).split('/')[0];
if (!(LANG_CODES as string[]).includes(seg) && location.pathname.replace(/\/$/, '') + '/' === BASE) {
  navigate(BASE + detectLang() + '/' + location.search, true);
}

const el = document.getElementById('root')!;
if (el.hasChildNodes()) hydrateRoot(el, <Root />);
else createRoot(el).render(<Root />);

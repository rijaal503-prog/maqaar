import React from 'react';
import { hydrateRoot, createRoot } from 'react-dom/client';
import App from './App';
import { useLocation, navigate, BASE } from './lib/router';
import { detectLang, LANG_CODES } from './lib/i18n';

function Root() {
  const url = useLocation();
  // First render must match the prerendered HTML, which was built without a query string.
  const [ready, setReady] = React.useState(false);
  React.useEffect(() => setReady(true), []);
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

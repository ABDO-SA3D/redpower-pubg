import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { applyThemeClass, getInitialTheme } from './utils/theme.ts';
import './index.css';

applyThemeClass(getInitialTheme());

// Activate preloaded Google Fonts stylesheet without render-blocking or inline JS handlers
const fontLink = document.getElementById('rp-google-fonts') as HTMLLinkElement | null;
if (fontLink && fontLink.rel !== 'stylesheet') {
  fontLink.rel = 'stylesheet';
}

function mountApp(): void {
  const rootEl = document.getElementById('root');
  if (rootEl) {
    createRoot(rootEl).render(<App />);
  }
}

// Activate preloaded production CSS before React mounts so the inline-styled entrance shell
// stays painted with zero FOUC while keeping CSS out of the render-blocking HTML path.
const appCssLink = document.getElementById('rp-app-css') as HTMLLinkElement | null;
if (!appCssLink || appCssLink.rel === 'stylesheet') {
  mountApp();
} else {
  let mounted = false;
  const finish = () => {
    if (mounted) return;
    mounted = true;
    mountApp();
  };
  appCssLink.addEventListener('load', finish, { once: true });
  appCssLink.addEventListener('error', finish, { once: true });
  appCssLink.rel = 'stylesheet';
  if (appCssLink.sheet) {
    finish();
  } else {
    window.setTimeout(finish, 450);
  }
}

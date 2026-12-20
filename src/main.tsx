import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { applyThemeClass, getInitialTheme } from './utils/theme.ts';
import './index.css';

applyThemeClass(getInitialTheme());

createRoot(document.getElementById('root')!).render(<App />);

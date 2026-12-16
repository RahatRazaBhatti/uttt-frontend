import { createRoot } from 'react-dom/client';
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource/atkinson-hyperlegible/400.css';
import '@fontsource/atkinson-hyperlegible/700.css';
import './styles.css';
import { App } from './App';
import { Backdrop, Confetti, SoundToggle } from './effects';
createRoot(document.getElementById('root')!).render(<><Backdrop /><App /><SoundToggle /><Confetti /></>);
if (import.meta.env.PROD && !import.meta.env.VITE_OFFLINE_ONLY && 'serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});

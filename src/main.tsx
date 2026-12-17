import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { rememberInitialUrl } from './lib/initialUrl';

// запам'ятати адресу відкриття до будь-якої навігації (див. pages/NotFound.tsx)
rememberInitialUrl();

createRoot(document.getElementById('root')!).render(<App />);

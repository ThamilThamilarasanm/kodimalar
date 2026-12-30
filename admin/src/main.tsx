import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';
import './styles.css';
import { applyTokens } from './theme/applyTokens.ts';

applyTokens(document.documentElement);

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);

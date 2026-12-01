import React from 'react';
import { createRoot } from 'react-dom/client';
import SchoolApp from './SchoolApp.jsx';
import './school.css';
if ('serviceWorker' in navigator) window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}));
createRoot(document.getElementById('root')).render(<React.StrictMode><SchoolApp /></React.StrictMode>);

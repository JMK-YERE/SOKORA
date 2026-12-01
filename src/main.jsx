import React from 'react';
import { createRoot } from 'react-dom/client';
import SchoolApp from './SchoolApp.jsx';
import './school.css';
import './school-modules.css';

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((error) => {
      console.warn('ElimuSmartSystem offline cache could not be registered:', error);
    });
  });
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <SchoolApp />
  </React.StrictMode>,
);

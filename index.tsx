
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
// Login is currently DISABLED so you can enter the CRM directly.
// To re-enable it before going live: uncomment the AuthGate import + wrapper below.
// import { AuthGate } from './components/AuthGate';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    {/* To restore login: <AuthGate><App /></AuthGate> */}
    <App />
  </React.StrictMode>
);

import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import Guest from './components/Guest.jsx';
import { backend } from './backend/index.js';
import { tokenFromHash } from './visits.js';
import './styles.css';

// Link de visita: /#visita=<token> (en el #, así el token no queda en los registros del servidor)
const token = backend.configured ? tokenFromHash(location.hash) : null;
window.addEventListener('hashchange', () => { if (tokenFromHash(location.hash) !== token) location.reload(); });

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {token ? <Guest token={token} /> : <App />}
  </React.StrictMode>,
);

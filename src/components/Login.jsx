import { useState } from 'react';
import Logo from './Logo.jsx';
import { backend } from '../backend/index.js';
import CharacterPreview from './CharacterPreview.jsx';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const { error } = await backend.auth.signIn(email.trim(), password);
    setLoading(false);
    if (error) setError(error.code === 'rate_limited' ? 'Demasiados intentos. Esperá unos minutos y probá de nuevo.' : error.message);
  };

  return (
    <div className="center-screen">
      <form className="pixel-box narrow login" onSubmit={submit}>
        <h1 className="title login-logo"><Logo size={72} stacked /></h1>
        <p className="slogan">Un mismo espacio, estés donde estés.</p>
        <div className="login-sprites">
          <CharacterPreview look={{ color: '#e74c3c', hair_color: '#5a3825', skin_tone: '#f1c27d' }} animate />
          <CharacterPreview look={{ color: '#3498db', hair_color: '#d4a017', skin_tone: '#ffdbac', gender: 'female', hair_style: 'long' }} animate dir="left" />
          <CharacterPreview look={{ color: '#2ecc71', hair_color: '#111111', skin_tone: '#8d5524' }} animate dir="right" />
        </div>
        <p className="muted">Iniciá sesión para entrar a la oficina</p>
        {backend.loginHint && <p className="login-hint">{backend.loginHint}</p>}

        <label>
          Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
        </label>
        <label>
          Contraseña
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
        </label>

        {error && <p className="error">{error}</p>}
        <button className="btn primary" disabled={loading}>{loading ? 'Entrando...' : '▶ Entrar'}</button>
      </form>
    </div>
  );
}

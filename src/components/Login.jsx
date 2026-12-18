import { useState } from 'react';
import Logo from './Logo.jsx';
import { backend } from '../backend/index.js';
import CharacterPreview from './CharacterPreview.jsx';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [resetting, setResetting] = useState(false);
  const demo = backend.demo;

  const signIn = async (mail, pass) => {
    setError('');
    setLoading(true);
    const { error } = await backend.auth.signIn(mail, pass);
    setLoading(false);
    if (error) setError(error.code === 'rate_limited' ? 'Demasiados intentos. Esperá unos minutos y probá de nuevo.' : error.message);
  };
  const submit = (e) => {
    e.preventDefault();
    signIn(email.trim(), password);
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
        {demo ? (
          <div className="demo-login">
            <p className="demo-title">Oficina de prueba</p>
            <p className="muted small">Es tuya y vive sólo en este navegador: nadie más la ve ni la cambia. Elegí con quién entrar.</p>
            <div className="demo-people">
              {demo.people.map((p) => (
                <button key={p.email} type="button" className="demo-person" disabled={loading} onClick={() => signIn(p.email, demo.password)}>
                  <CharacterPreview look={p.look} scale={2} />
                  <span>{p.name}</span>
                  {p.admin && <small>admin</small>}
                </button>
              ))}
            </div>
            <p className="muted small">Para verte con alguien más, abrí otra pestaña y entrá con otra persona.</p>
          </div>
        ) : (
          <p className="muted">Iniciá sesión para entrar a la oficina</p>
        )}

        {!demo && (
          <>
            <label>
              Email
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
            </label>
            <label>
              Contraseña
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
            </label>
          </>
        )}

        {error && <p className="error">{error}</p>}
        {!demo && <button className="btn primary" disabled={loading}>{loading ? 'Entrando...' : '▶ Entrar'}</button>}
        {demo && (
          <p className="demo-reset muted small">
            {resetting ? (
              <>¿Borrar todo lo que hiciste en la demo? <button type="button" className="link" onClick={demo.reset}>Sí, empezar de cero</button> · <button type="button" className="link" onClick={() => setResetting(false)}>No</button></>
            ) : (
              <button type="button" className="link" onClick={() => setResetting(true)}>↺ Empezar de cero</button>
            )}
          </p>
        )}
        <p className="app-version muted">v{__APP_VERSION__}</p>
      </form>
    </div>
  );
}

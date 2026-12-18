import { useEffect, useState } from 'react';
import Logo from './Logo.jsx';
import { backend } from '../backend/index.js';
import CharacterPreview from './CharacterPreview.jsx';

// Cuatro cuadraditos: el logo de Microsoft
const MicrosoftLogo = () => (
  <svg className="provider-logo" viewBox="0 0 21 21" aria-hidden="true" shapeRendering="crispEdges">
    <path fill="#f25022" d="M0 0h10v10H0z" /><path fill="#7fba00" d="M11 0h10v10H11z" />
    <path fill="#00a4ef" d="M0 11h10v10H0z" /><path fill="#ffb900" d="M11 11h10v10H11z" />
  </svg>
);

// La G de Google, en píxeles
const GoogleLogo = () => (
  <svg className="provider-logo" viewBox="0 0 10 10" aria-hidden="true" shapeRendering="crispEdges">
    <path fill="#ea4335" d="M3 0h5v1h1v1H7V2H3v1H1V2h1V1h1z" /><path fill="#fbbc05" d="M0 3h2v4H0z" />
    <path fill="#34a853" d="M1 7h2v1h4v1h1v1H3V9H2V8H1z" /><path fill="#4285f4" d="M5 4h5v4H9v1H7V8h1V6H5z" />
  </svg>
);
const LOGOS = { microsoft: MicrosoftLogo, google: GoogleLogo };

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { password: withPassword, providers } = backend.login;
  const [error, setError] = useState(() => backend.login.error || ''); // por qué falló, al volver del proveedor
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
  const signInWith = async (id) => {
    setError('');
    setLoading(true); // si sale bien, la página se va a la pantalla del proveedor
    const { error } = await backend.auth.signInWith(id);
    if (error) { setLoading(false); setError(error.message); }
  };
  useEffect(() => {
    backend.login.error = ''; // ya se mostró
    // Si vuelve con "Atrás", el navegador muestra la página como había quedado: destrabar los botones
    const back = (e) => { if (e.persisted) setLoading(false); };
    window.addEventListener('pageshow', back);
    return () => window.removeEventListener('pageshow', back);
  }, []);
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

        {!demo && providers.length > 0 && (
          <div className="login-providers">
            {providers.map((p) => {
              const ProviderLogo = LOGOS[p.id];
              return (
                <button key={p.id} type="button" className="btn" disabled={loading} onClick={() => signInWith(p.id)}>
                  {ProviderLogo && <ProviderLogo />}Entrar con {p.name}
                </button>
              );
            })}
            {withPassword && <p className="muted small">o con tu email y contraseña</p>}
          </div>
        )}
        {!demo && withPassword && (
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
        {!demo && withPassword && <button className="btn primary" disabled={loading}>{loading ? 'Entrando...' : '▶ Entrar'}</button>}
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

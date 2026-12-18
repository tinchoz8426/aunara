import { useEffect, useState, useCallback } from 'react';
import Logo from './components/Logo.jsx';
import Clock from './components/Clock.jsx';
import Help from './components/Help.jsx';
import { backend } from './backend/index.js';
import Login from './components/Login.jsx';
import Office from './components/Office.jsx';
import AdminPanel from './components/AdminPanel.jsx';
import DeskEditor from './components/DeskEditor.jsx';
import Wardrobe from './components/Wardrobe.jsx';
import PasswordWindow from './components/PasswordWindow.jsx';

export default function App() {
  const [session, setSession] = useState(undefined); // undefined = cargando
  const [profile, setProfile] = useState(null);
  const [profileError, setProfileError] = useState('');
  const [view, setView] = useState('office');
  const [changingPassword, setChangingPassword] = useState(false);

  useEffect(() => {
    if (!backend.configured) return;
    backend.auth.session().then((user) => setSession((s) => (s === undefined ? user : s)));
    return backend.auth.onChange(setSession);
  }, []);

  const userId = session?.id;

  const loadProfile = useCallback(async () => {
    if (!userId) { setProfile(null); return; }
    const { data, error } = await backend.profiles.get(userId);
    if (error) setProfileError(error.message);
    else if (!data) setProfileError('Tu usuario no tiene perfil. Pedile al administrador que te dé de alta.');
    else { setProfileError(''); setProfile(data); }
  }, [userId]);

  useEffect(() => { loadProfile(); }, [loadProfile]);

  const [unread, setUnread] = useState(0); // mensajes sin leer, para verlos desde las otras secciones

  const logout = () => backend.auth.signOut();

  if (!backend.configured) {
    return (
      <div className="center-screen">
        <div className="pixel-box narrow">
          <h1 className="title login-logo"><Logo size={64} stacked /></h1>
          <p>Falta configurar el backend.</p>
          <p className="muted">{backend.setupHint} Después reiniciá <code>npm run dev</code>.</p>
        </div>
      </div>
    );
  }

  if (session === undefined) return <div className="center-screen"><p className="blink">Cargando...</p></div>;
  if (!session) return <Login />;

  if (profileError) {
    return (
      <div className="center-screen">
        <div className="pixel-box narrow">
          <p className="error">{profileError}</p>
          <button className="btn" onClick={logout}>Salir</button>
        </div>
      </div>
    );
  }
  if (!profile) return <div className="center-screen"><p className="blink">Entrando a la oficina...</p></div>;

  const isAdmin = profile.role === 'admin';
  const inOffice = view === 'office' || (view === 'admin' && !isAdmin);

  return (
    <div className="app">
      <header className="topbar">
        <Logo size={28} className="logo" />
        <nav>
          <button className={`btn small ${inOffice ? 'active' : ''}`} onClick={() => setView('office')}>
            Oficina{!inOffice && unread > 0 && <> <span className="unread">{unread > 99 ? '99+' : unread}</span></>}
          </button>
          <button className={`btn small ${view === 'wardrobe' ? 'active' : ''}`} onClick={() => setView('wardrobe')}>
            Mi personaje
          </button>
          <button className={`btn small ${view === 'desk' ? 'active' : ''}`} onClick={() => setView('desk')}>
            Mi escritorio
          </button>
          <button className={`btn small ${view === 'help' ? 'active' : ''}`} onClick={() => setView('help')}>
            Ayuda
          </button>
          {isAdmin && (
            <button className={`btn small ${view === 'admin' ? 'active' : ''}`} onClick={() => setView('admin')}>
              Empleados
            </button>
          )}
        </nav>
        <div className="user">
          {backend.login.password ? (
            <button className="user-name" onClick={() => setChangingPassword(true)} title="Cambiar contraseña">
              {profile.display_name} <span aria-hidden="true">🔑</span>
            </button>
          ) : <span>{profile.display_name}</span>}
          <Clock />
          <span className={`badge ${profile.role}`}>{isAdmin ? 'ADMIN' : 'EMPLEADO'}</span>
          {backend.demo && <span className="badge demo" title="Oficina de prueba: vive sólo en este navegador">DEMO</span>}
          <button className="btn small danger" onClick={logout}>Salir</button>
        </div>
      </header>
      {changingPassword && <PasswordWindow email={session.email} onClose={() => setChangingPassword(false)} />}

      <div className="sections">
      {view === 'admin' && isAdmin && <AdminPanel currentUserId={profile.id} />}
      {view === 'help' && <Help isAdmin={isAdmin} onGoOffice={() => setView('office')} />}
      {view === 'desk' && <DeskEditor profile={profile} />}
      {view === 'wardrobe' && <Wardrobe profile={profile} onSaved={setProfile} />}
      {/* Siempre montada: al pasar a otra sección la oficina sigue conectada por detrás */}
      <Office
        active={inOffice}
        profile={profile}
        onSelfDeleted={logout}
        onOpenOffice={() => setView('office')}
        onOpenWardrobe={() => setView('wardrobe')}
        onOpenDesk={() => setView('desk')}
        onUnread={setUnread}
      />
      </div>
    </div>
  );
}

import { useEffect, useRef, useState, useCallback } from 'react';
import Logo from './components/Logo.jsx';
import Clock from './components/Clock.jsx';
import Help from './components/Help.jsx';
import { supabase, isConfigured } from './supabaseClient.js';
import Login from './components/Login.jsx';
import Office from './components/Office.jsx';
import AdminPanel from './components/AdminPanel.jsx';
import DeskEditor from './components/DeskEditor.jsx';
import Wardrobe from './components/Wardrobe.jsx';

export default function App() {
  const [session, setSession] = useState(undefined); // undefined = cargando
  const [profile, setProfile] = useState(null);
  const [profileError, setProfileError] = useState('');
  const [view, setView] = useState('office');

  useEffect(() => {
    if (!isConfigured) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  const userId = session?.user?.id;

  const loadProfile = useCallback(async () => {
    if (!userId) { setProfile(null); return; }
    const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
    if (error) setProfileError(error.message);
    else if (!data) setProfileError('Tu usuario no tiene perfil. Pedile al administrador que te dé de alta.');
    else { setProfileError(''); setProfile(data); }
  }, [userId]);

  useEffect(() => { loadProfile(); }, [loadProfile]);

  // Al salir de la Oficina se corta la videollamada: preguntar antes
  const inCall = useRef(false);
  const goTo = (next) => {
    if (next !== view && inCall.current && !window.confirm('Si salís de la Oficina se corta la videollamada. ¿Salir igual?')) return;
    setView(next);
  };

  const logout = () => supabase.auth.signOut();

  if (!isConfigured) {
    return (
      <div className="center-screen">
        <div className="pixel-box narrow">
          <h1 className="title login-logo"><Logo size={64} stacked /></h1>
          <p>Falta configurar Supabase.</p>
          <p className="muted">Copiá <code>.env.example</code> a <code>.env</code>, completá la URL y la anon key, y reiniciá <code>npm run dev</code>.</p>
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

  return (
    <div className="app">
      <header className="topbar">
        <Logo size={28} className="logo" />
        <nav>
          <button className={`btn small ${view === 'office' ? 'active' : ''}`} onClick={() => goTo('office')}>
            Oficina
          </button>
          <button className={`btn small ${view === 'wardrobe' ? 'active' : ''}`} onClick={() => goTo('wardrobe')}>
            Mi personaje
          </button>
          <button className={`btn small ${view === 'desk' ? 'active' : ''}`} onClick={() => goTo('desk')}>
            Mi escritorio
          </button>
          <button className={`btn small ${view === 'help' ? 'active' : ''}`} onClick={() => goTo('help')}>
            Ayuda
          </button>
          {isAdmin && (
            <button className={`btn small ${view === 'admin' ? 'active' : ''}`} onClick={() => goTo('admin')}>
              Empleados
            </button>
          )}
        </nav>
        <div className="user">
          <span>{profile.display_name}</span>
          <Clock />
          <span className={`badge ${profile.role}`}>{isAdmin ? 'ADMIN' : 'EMPLEADO'}</span>
          <button className="btn small danger" onClick={logout}>Salir</button>
        </div>
      </header>

      {view === 'admin' && isAdmin && <AdminPanel currentUserId={profile.id} />}
      {view === 'help' && <Help isAdmin={isAdmin} onGoOffice={() => goTo('office')} />}
      {view === 'desk' && <DeskEditor profile={profile} />}
      {view === 'wardrobe' && <Wardrobe profile={profile} onSaved={setProfile} />}
      {(view === 'office' || (view === 'admin' && !isAdmin)) && (
        <Office profile={profile} onSelfDeleted={logout} onOpenWardrobe={() => goTo('wardrobe')} onOpenDesk={() => goTo('desk')} onCallChange={(on) => { inCall.current = on; }} />
      )}
    </div>
  );
}

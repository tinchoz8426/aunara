import { useEffect, useState, useCallback } from 'react';
import { backend } from '../backend/index.js';
import { SHIRT_COLORS, HAIR_COLORS, SKIN_TONES } from '../game/sprites.js';
import CharacterPreview from './CharacterPreview.jsx';
import Swatches from './Swatches.jsx';
import PetSettings from './PetSettings.jsx';
import ThemeSettings from './ThemeSettings.jsx';
import MeetingSettings from './MeetingSettings.jsx';
import TeamsSettings from './TeamsSettings.jsx';
import SetPasswordWindow, { randomPassword } from './SetPasswordWindow.jsx';

// Entrar con Microsoft, Google u otro proveedor, si el backend lo ofrece
const PROVIDERS = backend.login.providers.map((p) => p.name).join(' o ');

const EMPTY = {
  display_name: '',
  email: '',
  password: '',
  role: 'employee',
  gender: 'male',
  color: SHIRT_COLORS[1],
  hair_color: HAIR_COLORS[0],
  skin_tone: SKIN_TONES[1],
};

export default function AdminPanel({ currentUserId }) {
  const [form, setForm] = useState(EMPTY);
  const [noPassword, setNoPassword] = useState(PROVIDERS !== ''); // entra con el proveedor
  const [employees, setEmployees] = useState([]);
  const [msg, setMsg] = useState(null); // { type: 'ok' | 'error', text }
  const [busy, setBusy] = useState(false);
  const [warnings, setWarnings] = useState([]); // problemas de configuración, por ejemplo el registro abierto
  const [passwordFor, setPasswordFor] = useState(null); // empleado al que se le pone contraseña nueva

  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v?.target ? v.target.value : v }));

  const load = useCallback(async () => {
    const { data, error } = await backend.profiles.list();
    if (error) setMsg({ type: 'error', text: error.message });
    else setEmployees([...data].sort((a, b) => String(a.created_at).localeCompare(String(b.created_at))));
  }, []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    let off = false;
    backend.admin.warnings?.().then(({ data }) => { if (!off && data) setWarnings(data); }); // optativo en los backends propios
    return () => { off = true; };
  }, []);

  const create = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const { data: created, error } = await backend.admin.createEmployee({
      ...form,
      // Sin contraseña: se le pone una al azar, larga, que nadie ve. Si un día la necesita, se le pone otra con 🔑
      password: noPassword ? `Aa1!${randomPassword()}-${randomPassword()}` : form.password,
    });
    setBusy(false);
    if (error) {
      setMsg({ type: 'error', text: error.message });
      return;
    }
    setMsg({ type: 'ok', text: `${created.display_name} se sumó a la oficina` });
    setForm({ ...EMPTY, color: SHIRT_COLORS[Math.floor(Math.random() * SHIRT_COLORS.length)] });
    load();
  };

  const remove = async (emp) => {
    if (!window.confirm(`¿Eliminar a ${emp.display_name} (${emp.email})? Esta acción no se puede deshacer.`)) return;
    setMsg(null);
    const { error } = await backend.admin.deleteEmployee(emp.id);
    if (error) {
      setMsg({ type: 'error', text: error.message });
      return;
    }
    setMsg({ type: 'ok', text: `${emp.display_name} fue eliminado` });
    load();
  };

  return (
    <main className="admin-layout">
      {warnings.length > 0 && (
        <div className="pixel-box admin-warning" role="alert">
          {warnings.map((w) => <p key={w}>⚠️ {w}</p>)}
        </div>
      )}
      <form className="pixel-box admin-form" onSubmit={create}>
        <h2>Nuevo empleado</h2>
        <div className="form-grid">
          <div className="preview">
            <CharacterPreview look={{ ...form, hair_style: form.gender === 'female' ? 'long' : 'short' }} animate scale={6} />
          </div>
          <div className="fields">
            <label>
              Nombre
              <input value={form.display_name} onChange={set('display_name')} maxLength={32} required />
            </label>
            <label>
              Email
              <input type="email" value={form.email} onChange={set('email')} required autoComplete="off" />
            </label>
            {PROVIDERS && noPassword && <p className="muted small">Tiene que ser el mismo email de su cuenta de {PROVIDERS}.</p>}
            {PROVIDERS && backend.login.password && (
              <label className="check">
                <input type="checkbox" checked={noPassword} onChange={(e) => setNoPassword(e.target.checked)} /> Entra con {PROVIDERS}, sin contraseña
              </label>
            )}
            {!noPassword && (
              <label>
                Contraseña inicial
                <input type="text" value={form.password} onChange={set('password')} minLength={6} required autoComplete="off" />
              </label>
            )}
            <label>
              Género
              <select value={form.gender} onChange={set('gender')}>
                <option value="male">Hombre</option>
                <option value="female">Mujer</option>
              </select>
            </label>
            <label>
              Rol
              <select value={form.role} onChange={set('role')}>
                <option value="employee">Empleado</option>
                <option value="admin">Administrador</option>
              </select>
            </label>
          </div>
        </div>
        <Swatches label="Remera" options={SHIRT_COLORS} value={form.color} onChange={set('color')} />
        <Swatches label="Pelo" options={HAIR_COLORS} value={form.hair_color} onChange={set('hair_color')} />
        <Swatches label="Piel" options={SKIN_TONES} value={form.skin_tone} onChange={set('skin_tone')} />

        {msg && <p className={msg.type === 'ok' ? 'success' : 'error'}>{msg.text}</p>}
        <button className="btn primary" disabled={busy}>{busy ? 'Creando...' : '+ Crear empleado'}</button>
      </form>

      <div className="admin-side">
      <section className="pixel-box employee-list">
        <h2>Empleados ({employees.length})</h2>
        <table>
          <thead>
            <tr><th></th><th>Nombre</th><th>Email</th><th>Rol</th><th></th></tr>
          </thead>
          <tbody>
            {employees.map((emp) => (
              <tr key={emp.id}>
                <td><CharacterPreview look={emp} scale={2} /></td>
                <td>{emp.display_name}</td>
                <td className="muted">{emp.email}</td>
                <td><span className={`badge ${emp.role}`}>{emp.role === 'admin' ? 'ADMIN' : 'EMPLEADO'}</span></td>
                <td>
                  {emp.id !== currentUserId && (
                    <div className="row-actions">
                      {backend.login.password && <button className="btn small" onClick={() => setPasswordFor(emp)} title="Ponerle una contraseña nueva">🔑 Contraseña</button>}
                      <button className="btn small danger" onClick={() => remove(emp)}>Eliminar</button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <ThemeSettings />
      <PetSettings />
      <MeetingSettings />
      <TeamsSettings />
      </div>
      {passwordFor && <SetPasswordWindow employee={passwordFor} onClose={() => setPasswordFor(null)} />}
    </main>
  );
}

import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../supabaseClient.js';
import { SHIRT_COLORS, HAIR_COLORS, SKIN_TONES, GENDERS } from '../game/sprites.js';
import { KIND_FIELD, KIND_LABEL, requirementText, requirementProgress, unlockKey, DESK_KINDS } from '../cosmetics.js';
import CharacterPreview from './CharacterPreview.jsx';
import Swatches from './Swatches.jsx';

const LOOK_FIELDS = ['gender', 'color', 'hair_color', 'skin_tone', 'hair_style', 'shirt_style', 'accessory'];
const DIRS = ['down', 'left', 'up', 'right'];
const pickLook = (p) => Object.fromEntries(LOOK_FIELDS.map((k) => [k, p[k]]));

export default function Wardrobe({ profile, onSaved }) {
  const [draft, setDraft] = useState(() => pickLook(profile));
  const [catalog, setCatalog] = useState([]);
  const [unlocked, setUnlocked] = useState(new Set());
  const [stats, setStats] = useState(null);
  const [dirIndex, setDirIndex] = useState(0);
  const [msg, setMsg] = useState(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [cat, unl, st] = await Promise.all([
        supabase.from('cosmetics').select('*').order('sort'),
        supabase.rpc('my_unlocked_cosmetics'),
        supabase.from('player_stats').select('*').eq('user_id', profile.id).maybeSingle(),
      ]);
      const err = cat.error || unl.error || st.error;
      if (err) setMsg({ type: 'error', text: err.message });
      setCatalog((cat.data || []).filter((c) => !DESK_KINDS.includes(c.kind)));
      setUnlocked(new Set((unl.data || []).map((u) => unlockKey(u.kind, u.id))));
      setStats(st.data);
      setLoading(false);
    })();
  }, [profile.id]);

  const isAdmin = profile.role === 'admin';
  const canUse = (item) => isAdmin || unlocked.has(unlockKey(item.kind, item.id));
  const dirty = LOOK_FIELDS.some((k) => draft[k] !== profile[k]);
  const set = (k) => (v) => { setDraft((d) => ({ ...d, [k]: v })); setMsg(null); };

  const byKind = useMemo(() => {
    const groups = { hair: [], shirt: [], accessory: [] };
    catalog.forEach((c) => groups[c.kind]?.push(c));
    return groups;
  }, [catalog]);

  const totalUnlocked = catalog.filter(canUse).length;

  const save = async () => {
    setSaving(true);
    setMsg(null);
    const { data, error } = await supabase.from('profiles').update(draft).eq('id', profile.id).select().single();
    setSaving(false);
    if (error) { setMsg({ type: 'error', text: error.message }); return; }
    onSaved(data);
    setMsg({ type: 'ok', text: '¡Listo! Así te ven ahora en la oficina' });
  };

  return (
    <main className="wardrobe-layout">
      <aside className="pixel-box wardrobe-preview">
        <h2>Mi personaje</h2>
        <div className="preview big">
          <CharacterPreview look={draft} dir={DIRS[dirIndex]} animate scale={8} />
        </div>
        <div className="rotate">
          <button className="btn small" onClick={() => setDirIndex((i) => (i + 3) % 4)}>⟲</button>
          <span className="muted small">Girar</span>
          <button className="btn small" onClick={() => setDirIndex((i) => (i + 1) % 4)}>⟳</button>
        </div>

        <div className="field">
          <span>Género</span>
          <div className="segmented">
            {GENDERS.map((g) => (
              <button
                key={g.id}
                type="button"
                className={`btn small ${draft.gender === g.id ? 'active' : ''}`}
                onClick={() => set('gender')(g.id)}
              >
                {g.id === 'male' ? '♂' : '♀'} {g.name}
              </button>
            ))}
          </div>
        </div>
        <Swatches label="Remera" options={SHIRT_COLORS} value={draft.color} onChange={set('color')} />
        <Swatches label="Pelo" options={HAIR_COLORS} value={draft.hair_color} onChange={set('hair_color')} />
        <Swatches label="Piel" options={SKIN_TONES} value={draft.skin_tone} onChange={set('skin_tone')} />

        {msg && <p className={msg.type === 'ok' ? 'success' : 'error'}>{msg.text}</p>}
        <div className="row-buttons">
          <button className="btn" disabled={!dirty || saving} onClick={() => { setDraft(pickLook(profile)); setMsg(null); }}>
            Deshacer
          </button>
          <button className="btn primary" disabled={!dirty || saving} onClick={save}>
            {saving ? 'Guardando...' : 'Guardar'}
          </button>
        </div>

        {stats && (
          <div className="stats">
            <h3>Tus logros</h3>
            <ul>
              <li><span>👣 Pasos</span><b>{stats.steps}</b></li>
              <li><span>☕ Cafés</span><b>{stats.coffees}</b></li>
              <li><span>📅 Días</span><b>{stats.days_active}</b></li>
              <li><span>🪑 Sala de reuniones</span><b>{stats.visited_meeting ? '✔' : '—'}</b></li>
              <li><span>🍳 Cocina</span><b>{stats.visited_kitchen ? '✔' : '—'}</b></li>
            </ul>
            <p className="muted small">Desbloqueados: {totalUnlocked}/{catalog.length}</p>
            <p className="muted small">Tip: para tomar un café, andá a la cafetería, parate frente a una cafetera y apretá E.</p>
          </div>
        )}
      </aside>

      <section className="pixel-box wardrobe-items">
        {loading && <p className="blink">Cargando guardarropa...</p>}
        {isAdmin && !loading && <p className="muted small">Como admin tenés todos los ítems disponibles.</p>}
        {Object.entries(byKind).map(([kind, items]) => (
          <div key={kind} className="item-group">
            <h2>{KIND_LABEL[kind]}</h2>
            <div className="item-grid">
              {items.map((item) => {
                const field = KIND_FIELD[kind];
                const available = canUse(item);
                const selected = draft[field] === item.id;
                const progress = available ? null : requirementProgress(item, stats);
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`item ${selected ? 'selected' : ''} ${available ? '' : 'locked'}`}
                    disabled={!available}
                    onClick={() => set(field)(item.id)}
                    title={available ? item.name : `Bloqueado: ${requirementText(item)}`}
                  >
                    <CharacterPreview look={{ ...draft, [field]: item.id }} scale={3} />
                    <span className="item-name">{item.name}</span>
                    {!available && (
                      <span className="lock">
                        🔒 {requirementText(item)}
                        {progress && (
                          <span className="bar">
                            <span style={{ width: `${(progress.current / progress.target) * 100}%` }} />
                          </span>
                        )}
                        {progress && <span>{progress.current}/{progress.target}</span>}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </section>
    </main>
  );
}

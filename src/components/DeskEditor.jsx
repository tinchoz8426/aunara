// "Mi escritorio": decorarlo con objetos que se desbloquean y mudarse a otro libre.
import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../supabaseClient.js';
import { requirementText, requirementProgress, unlockKey, DESK_KINDS } from '../cosmetics.js';
import { EMPTY_SETUP, fetchDesks } from '../desks.js';
import { DESKS, TILE } from '../game/map.js';
import { drawDeskPreview, loadTileAssets, renderMap } from '../game/tiles.js';
import { drawDeskItem, drawDeskMat } from '../game/deskItems.js';

const SLOTS = { left: 'Izquierda', right: 'Derecha', mat: 'Alfombrilla' };
const OFFICE = { w: 72 * TILE, h: 26 * TILE };

function Pixels({ w, h, scale, draw, deps }) {
  const ref = useRef(null);
  useEffect(() => {
    const c = ref.current.getContext('2d');
    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, w, h);
    draw(c);
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
  return <canvas ref={ref} width={w} height={h} style={{ width: w * scale, maxWidth: '100%', imageRendering: 'pixelated' }} />;
}

export default function DeskEditor({ profile }) {
  const me = profile.id;
  const isAdmin = profile.role === 'admin';
  const [ready, setReady] = useState(false);
  const [desks, setDesks] = useState(null);
  const [people, setPeople] = useState([]);
  const [catalog, setCatalog] = useState([]);
  const [unlocked, setUnlocked] = useState(new Set());
  const [stats, setStats] = useState(null);
  const [saved, setSaved] = useState(EMPTY_SETUP);
  const [draft, setDraft] = useState(EMPTY_SETUP);
  const [slot, setSlot] = useState('left');
  const [target, setTarget] = useState(me); // admin: a quién se le asigna el escritorio
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  const reloadDesks = useCallback(async () => setDesks(await fetchDesks(me)), [me]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [cat, unl, st, ppl, setup] = await Promise.all([
        supabase.from('cosmetics').select('*').in('kind', DESK_KINDS).order('sort'),
        supabase.rpc('my_unlocked_cosmetics'),
        supabase.from('player_stats').select('*').eq('user_id', me).maybeSingle(),
        supabase.from('profiles').select('id, display_name').order('display_name'),
        supabase.from('desk_setups').select('left_item, right_item, mat').eq('user_id', me).maybeSingle(),
        loadTileAssets(),
        reloadDesks(),
      ]);
      if (cancelled) return;
      const err = cat.error || unl.error || st.error || ppl.error || setup.error;
      if (err) setMsg({ type: 'error', text: err.message });
      setCatalog(cat.data || []);
      setUnlocked(new Set((unl.data || []).map((u) => unlockKey(u.kind, u.id))));
      setStats(st.data);
      setPeople(ppl.data || []);
      const s = setup.data ? { left: setup.data.left_item, right: setup.data.right_item, mat: setup.data.mat } : EMPTY_SETUP;
      setSaved(s);
      setDraft(s);
      setReady(true);
    })();
    // Si otro se muda mientras miro el plano, se actualiza
    const ch = supabase.channel('desk-editor')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'desks' }, () => reloadDesks())
      .subscribe();
    return () => { cancelled = true; supabase.removeChannel(ch); };
  }, [me, reloadDesks]);

  const canUse = (item) => isAdmin || unlocked.has(unlockKey(item.kind, item.id));
  const nameOf = (id) => people.find((p) => p.id === id)?.display_name ?? 'Alguien';
  const deskOf = (id) => DESKS.find((d) => desks?.get(d.id)?.owner === id) ?? null;
  const mine = deskOf(me);
  const dirty = Object.keys(SLOTS).some((k) => draft[k] !== saved[k]);

  const save = async () => {
    setBusy(true);
    setMsg(null);
    const { error } = await supabase.rpc('save_desk_setup', { p_left: draft.left, p_right: draft.right, p_mat: draft.mat });
    setBusy(false);
    if (error) { setMsg({ type: 'error', text: error.message }); return; }
    setSaved(draft);
    await reloadDesks();
    setMsg({ type: 'ok', text: '¡Listo! Así lo ven todos en la oficina' });
  };

  const claim = async (desk) => {
    setBusy(true);
    setMsg(null);
    const { error } = await supabase.rpc('claim_desk', { p_desk: desk?.id ?? null, p_user: target });
    setBusy(false);
    await reloadDesks();
    if (error) { setMsg({ type: 'error', text: error.message }); return; }
    const who = target === me ? 'Tu escritorio' : `El escritorio de ${nameOf(target)}`;
    setMsg({ type: 'ok', text: desk ? `${who} ahora está en ${desk.zone}` : `${nameOf(target)} quedó sin escritorio` });
  };

  if (!ready) return <main className="wardrobe-layout"><p className="blink">Cargando tu escritorio...</p></main>;

  const shape = mine ?? DESKS.find((d) => d.open);
  const items = catalog.filter((c) => c.kind === (slot === 'mat' ? 'desk_mat' : 'desk_item'));

  return (
    <main className="wardrobe-layout">
      <aside className="pixel-box wardrobe-preview">
        <h2>Mi escritorio</h2>
        <div className="preview big desk-preview">
          <Pixels
            w={shape.w * TILE + 8}
            h={40}
            scale={shape.w > 3 ? 3 : 5}
            deps={[draft, shape]}
            draw={(c) => drawDeskPreview(c, 4, 18, { ...shape, setup: { ...draft, mine: true } })}
          />
        </div>
        <p className="muted small">{mine ? `Está en ${mine.zone}` : 'Todavía no tenés escritorio: elegí uno libre en el plano'}</p>
        <div className="field">
          <span>¿Dónde va el objeto?</span>
          <div className="segmented">
            {Object.entries(SLOTS).map(([id, label]) => (
              <button key={id} type="button" className={`btn small ${slot === id ? 'active' : ''}`} onClick={() => setSlot(id)}>{label}</button>
            ))}
          </div>
        </div>
        {msg && <p className={msg.type === 'ok' ? 'success' : 'error'} role="status">{msg.text}</p>}
        <div className="row-buttons">
          <button className="btn" disabled={!dirty || busy} onClick={() => { setDraft(saved); setMsg(null); }}>Deshacer</button>
          <button className="btn primary" disabled={!dirty || busy} onClick={save}>{busy ? 'Guardando...' : 'Guardar'}</button>
        </div>
        <p className="muted small">Desbloqueados: {catalog.filter((c) => c.id !== 'none' && canUse(c)).length}/{catalog.filter((c) => c.id !== 'none').length}</p>
      </aside>

      <div>
        <section className="pixel-box item-group">
          <h2>{slot === 'mat' ? 'Alfombrillas' : `Objetos · ${SLOTS[slot].toLowerCase()}`}</h2>
          {isAdmin && <p className="muted small">Como admin tenés todos los objetos disponibles.</p>}
          <div className="item-grid">
            {items.map((item) => {
              const available = canUse(item);
              const progress = available ? null : requirementProgress(item, stats);
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`item ${draft[slot] === item.id ? 'selected' : ''} ${available ? '' : 'locked'}`}
                  disabled={!available}
                  aria-pressed={draft[slot] === item.id}
                  onClick={() => { setDraft((d) => ({ ...d, [slot]: item.id })); setMsg(null); }}
                  title={available ? item.name : `Bloqueado: ${requirementText(item)}`}
                >
                  <Pixels
                    w={item.kind === 'desk_mat' ? 30 : 18}
                    h={18}
                    scale={3}
                    deps={[item.id]}
                    draw={(c) => (item.kind === 'desk_mat' ? drawDeskMat(c, item.id, 2, 4, 26, 10) : drawDeskItem(c, item.id, 9, 16))}
                  />
                  <span className="item-name">{item.name}</span>
                  {!available && (
                    <span className="lock">
                      🔒 {requirementText(item)}
                      {progress && <span className="bar"><span style={{ width: `${(progress.current / progress.target) * 100}%` }} /></span>}
                      {progress && <span>{progress.current}/{progress.target}</span>}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {desks && (
          <section className="pixel-box">
            <h2>{isAdmin ? 'Asignar escritorios' : 'Mudarme'}</h2>
            {isAdmin ? (
              <div className="desk-assign">
                <label>
                  ¿De quién es el escritorio?
                  <select value={target} onChange={(e) => { setTarget(e.target.value); setMsg(null); }}>
                    {people.map((p) => <option key={p.id} value={p.id}>{p.display_name}{p.id === me ? ' (vos)' : ''}{deskOf(p.id) ? '' : ' · sin escritorio'}</option>)}
                  </select>
                </label>
                {deskOf(target) && <button className="btn small" disabled={busy} onClick={() => claim(null)}>Quitarle el escritorio</button>}
              </div>
            ) : (
              <p className="muted small">Tocá uno libre (verde) de los espacios de trabajo. Los de las oficinas los asigna un admin.</p>
            )}
            <div className="desk-map-scroll">
              <div className="desk-map">
                <Pixels w={OFFICE.w} h={OFFICE.h} scale={1} deps={[desks]} draw={(c) => c.drawImage(renderMap(desks), 0, 0)} />
                {DESKS.map((d) => {
                  const owner = desks.get(d.id)?.owner;
                  const can = !owner && (d.open || isAdmin);
                  const cls = owner === target ? 'mine' : owner ? 'taken' : can ? 'free' : 'reserved';
                  const label = owner ? `Escritorio de ${nameOf(owner)}` : can ? `Libre, ${d.zone}` : `Libre, lo asigna un admin (${d.zone})`;
                  return (
                    <button
                      key={d.id}
                      className={`desk-spot ${cls}`}
                      disabled={!can || busy}
                      title={label}
                      aria-label={label}
                      style={{
                        left: `${((d.x * TILE) / OFFICE.w) * 100}%`,
                        top: `${((d.y * TILE - (d.side === 'north' ? 9 : 0)) / OFFICE.h) * 100}%`,
                        width: `${((d.w * TILE) / OFFICE.w) * 100}%`,
                        height: `${(16 / OFFICE.h) * 100}%`,
                      }}
                      onClick={() => claim(d)}
                    />
                  );
                })}
              </div>
            </div>
            <p className="muted small desk-legend">
              <span className="key free" /> libre <span className="key mine" /> {target === me ? 'el tuyo' : `de ${nameOf(target)}`} <span className="key taken" /> ocupado
            </p>
          </section>
        )}
      </div>
    </main>
  );
}

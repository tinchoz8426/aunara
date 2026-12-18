// Lo que anuncian los demás por la Presence del canal "office": id -> último estado de cada uno
import { SHARE_ROOMS } from '../../game/map.js';
import { DUELS } from '../../game/duelGames.js';
import { cleanAvailability } from '../../game/availability.js';
import { cleanWorkplace } from '../../game/workplace.js';
import { cleanFocus } from '../../focus.js';
import { STATIONS, newerRadio } from '../../radio.js';

export function readPresence(state, me) {
  const now = { inCall: new Set(), dueling: new Set(), sharers: new Map(), avails: new Map(), places: new Map(), focuses: new Map() };
  for (const [id, meta] of Object.entries(state)) {
    if (meta?.inCall === true) now.inCall.add(id);
    if (DUELS[meta?.duel]) now.dueling.add(id);
    now.avails.set(id, cleanAvailability(meta?.avail));
    now.places.set(id, cleanWorkplace(meta?.place));
    if (cleanFocus(meta?.focus)) now.focuses.set(id, meta.focus);
    if (id !== me && typeof meta?.sharing === 'string' && SHARE_ROOMS.has(meta.sharing)) now.sharers.set(id, meta.sharing);
  }
  return now;
}

/** Radio: todos se quedan con la estación más nueva. mine: la que tengo yo (o null). */
export function latestRadio(state, me, mine) {
  let latest = mine;
  for (const id of Object.keys(state)) {
    const r = id === me ? null : state[id]?.radio;
    if (r && Object.hasOwn(STATIONS, r.s) && Number.isInteger(r.v) && r.v >= 0 && r.v < 1e9) {
      latest = newerRadio(latest, { s: r.s, v: r.v, by: typeof r.by === 'string' && r.by.length < 64 ? r.by : id });
    }
  }
  return latest;
}

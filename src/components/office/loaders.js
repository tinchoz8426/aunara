// Lo que se lee de la base al entrar, al reconectar y cada vez que cambia una tabla
import { backend } from '../../backend/index.js';
import { DESKS } from '../../game/map.js';
import { fetchBoard } from '../../board.js';
import { fetchNotes } from '../../dailyNotes.js';
import { fetchMyNotes, fetchNoteMarks } from '../../deskNotes.js';
import { fetchDesks } from '../../desks.js';
import { notify } from '../../notifications.js';
import { DEFAULTS, fetchSettings } from '../../settings.js';
import { fetchVisits, isActive } from '../../visits.js';

// alive(): false si ya se salió de la oficina. isSharing(): estoy compartiendo pantalla. onVisits(datos)
export function officeLoaders({ me, gameRef, soundRef, set, alive, isSharing, onVisits }) {
  let firstNotes = true;
  let visitsNow = null;

  const load = {
    // Puertas cerradas ("Ocupado"): se leen de la tabla room_locks
    async locks() {
      const { data, error } = await backend.rooms.locks();
      if (!alive()) return;
      if (error) { console.warn('No se pudieron leer las salas ocupadas (¿falta la migración?):', error.message); return; }
      const m = new Map(data.map((r) => [r.room, { by: r.locked_by }]));
      set.setLocks(m);
      gameRef.current?.setRoomLocks(m);
    },

    // Notitas: las marcas (quién tiene papelitos) las ven todos; el texto, sólo yo
    async deskNotes() {
      const [marks, mine] = await Promise.all([fetchNoteMarks(), fetchMyNotes(me)]);
      if (!alive()) return;
      if (marks) gameRef.current?.setDeskNotes(marks);
      if (!mine) return;
      set.setDeskNotes(mine);
      if (firstNotes && mine.length) set.setNotesNotice(mine.length); // lo ve al entrar
      firstNotes = false;
    },

    // Partes del día
    async notes() {
      const rows = await fetchNotes();
      if (alive() && rows) set.setNotes(rows);
    },

    // Ajustes de los admins: mascotas, ambiente, Teams y enlaces de reunión
    async settings() {
      const s = await fetchSettings();
      if (!alive()) return;
      gameRef.current?.setPets(s ?? DEFAULTS);
      gameRef.current?.setTheme(s?.theme);
      set.setTeamsOn(Boolean(s?.teams));
      set.setMeetings(s?.meetings ?? {});
    },

    async board() {
      const data = await fetchBoard();
      if (alive() && data) set.setBoard(data);
    },

    async visits() {
      const data = await fetchVisits();
      if (!alive() || !data) return;
      // Llegó alguien que invité yo
      const mine = new Set(data.visits.filter((v) => v.host === me && isActive(v)).map((v) => v.id));
      const before = visitsNow && new Set(visitsNow.guests.map((g) => g.user_id));
      const fresh = before ? data.guests.filter((g) => mine.has(g.visit_id) && !before.has(g.user_id)) : [];
      const rang = fresh.length > 0 && soundRef.current.alert('visit');
      for (const g of fresh) {
        const company = data.visits.find((v) => v.id === g.visit_id).name;
        set.setArrived({ id: g.user_id, name: g.name, company });
        notify('👋 Llegó tu visita', { body: isSharing() ? '' : `${g.name} (${company}) está en la recepción`, tag: 'visit', sticky: true, silent: rang });
      }
      visitsNow = data;
      set.setVisits(data);
      onVisits(data);
    },

    // Escritorios propios y su decoración
    async desks() {
      const desks = await fetchDesks(me);
      if (!alive() || !desks) return;
      gameRef.current?.setDesks(desks);
      const mine = [...desks].find(([, d]) => d.mine)?.[0];
      set.setMyDesk(DESKS.find((d) => d.id === mine) ?? null);
    },
  };
  return load;
}

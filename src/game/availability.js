// Estado de disponibilidad. Viaja en la Presence del canal "office" (no usa la base de datos).
export const AVAILABILITY = {
  available: { label: 'Disponible', color: '#4fd66b', ink: '#1e7d38' }, // ink: para texto sobre fondo blanco
  busy: { label: 'Ocupado', color: '#ff5c5c', ink: '#c1121f' },
  away: { label: 'Ausente', color: '#ffc83d', ink: '#946200' },
  lunch: { label: 'Almorzando', color: '#ff9447', ink: '#b34a00' },
};

/** Cualquier valor desconocido cuenta como "disponible". */
export const cleanAvailability = (id) => (Object.hasOwn(AVAILABILITY, id ?? '') ? id : 'available');

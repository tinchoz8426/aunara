// Desde dónde trabaja cada uno. Lo indica la persona (no se usa geolocalización ni la IP)
// y viaja en la Presence del canal "office", sin base de datos.
export const WORKPLACE = {
  office: { label: 'Presencial', plural: 'presenciales', icon: '🏢' },
  remote: { label: 'Remoto', plural: 'remotos', icon: '🏠' },
};

/** 'office' | 'remote' | null (sin indicar). */
export const cleanWorkplace = (id) => (Object.hasOwn(WORKPLACE, id ?? '') ? id : null);

// Vale por el día: mañana se vuelve a preguntar, así no queda un dato viejo
const KEY = 'aunara.workplace';
const today = () => new Date().toLocaleDateString('en-CA');

export function loadWorkplace(userId) {
  try {
    const v = JSON.parse(localStorage.getItem(KEY));
    return v?.user === userId && v.day === today() ? cleanWorkplace(v.place) : null;
  } catch { return null; }
}

export function saveWorkplace(userId, place) {
  localStorage.setItem(KEY, JSON.stringify({ user: userId, day: today(), place }));
}

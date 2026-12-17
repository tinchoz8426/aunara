// Textos y progreso de los requisitos de desbloqueo.
// La validación real se hace en la base de datos (is_cosmetic_unlocked).

// Lo que se usa en "Mi escritorio"; el resto es del personaje
export const DESK_KINDS = ['desk_item', 'desk_mat'];

export const KIND_FIELD = { hair: 'hair_style', shirt: 'shirt_style', accessory: 'accessory' };
export const KIND_LABEL = { hair: 'Peinados', shirt: 'Remeras', accessory: 'Accesorios' };

const ZONE_TEXT = { meeting: 'Visitá la sala de reuniones', kitchen: 'Visitá la cafetería' };

export function requirementText(item) {
  switch (item.requirement) {
    case 'steps': return `Caminá ${item.req_value} pasos`;
    case 'coffee': return `Tomá ${item.req_value} café${item.req_value === 1 ? '' : 's'}`;
    case 'days': return `Entrá ${item.req_value} días distintos`;
    case 'zone': return ZONE_TEXT[item.req_zone] || 'Explorá la oficina';
    default: return 'Disponible';
  }
}

// Devuelve { current, target } o null si no es un requisito numérico
export function requirementProgress(item, stats) {
  if (!stats) return null;
  const current = { steps: stats.steps, coffee: stats.coffees, days: stats.days_active }[item.requirement];
  if (current === undefined) return null;
  return { current: Math.min(current, item.req_value), target: item.req_value };
}

export const unlockKey = (kind, id) => `${kind}:${id}`;

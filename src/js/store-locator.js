// Pure helpers for the store locator (US-04.3): searching, opening status and the route link.
const DAYS = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'];
const DAY_NAMES = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];

// Without capitals and accents, so "Liège" and "liege" are the same.
export const normalize = (text) => String(text ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

// "18:00" -> "18u00", "09:00" -> "9u00"
const formatTime = (time) => {
  const [hour, minutes] = time.split(':');
  return `${Number(hour)}u${minutes}`;
};

const minutesOf = (time) => {
  const [hour, minutes] = time.split(':').map(Number);
  return hour * 60 + minutes;
};

const hoursOn = (store, dayIndex) => {
  const [from, to] = store.hours?.[DAYS[dayIndex]] ?? [];
  return from && to ? { from, to } : null;
};

export function searchStores(stores, query) {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  if (!words.length) return stores;
  return stores.filter((store) => {
    const haystack = normalize(`HUBO ${store.name} ${store.street} ${store.postalCode} ${store.city}`);
    return words.every((word) => haystack.includes(word));
  });
}

export function openStatus(store, date = new Date()) {
  const today = hoursOn(store, date.getDay());
  const now = date.getHours() * 60 + date.getMinutes();
  if (today && now >= minutesOf(today.from) && now < minutesOf(today.to)) {
    return { open: true, label: `Open tot ${formatTime(today.to)}` };
  }
  if (today && now < minutesOf(today.from)) {
    return { open: false, label: `Gesloten, opent om ${formatTime(today.from)}` };
  }
  for (let ahead = 1; ahead <= 7; ahead += 1) {
    const index = (date.getDay() + ahead) % 7;
    const next = hoursOn(store, index);
    if (next) {
      const when = ahead === 1 ? 'morgen' : `op ${DAY_NAMES[index]}`;
      return { open: false, label: `Gesloten, opent ${when} om ${formatTime(next.from)}` };
    }
  }
  return { open: false, label: 'Gesloten' };
}

export function routeUrl(store) {
  return `https://www.google.com/maps/dir/?api=1&destination=${store.lat},${store.lon}`;
}

// One line per day for the opening hours table, starting on Monday.
export function weekHours(store) {
  return [1, 2, 3, 4, 5, 6, 0].map((index) => {
    const hours = hoursOn(store, index);
    return { day: DAY_NAMES[index], index, text: hours ? `${formatTime(hours.from)} - ${formatTime(hours.to)}` : 'Gesloten' };
  });
}

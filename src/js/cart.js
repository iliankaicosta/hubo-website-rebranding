// Winkelmandje en bewaarde keuzes. Gebruikt localStorage als dat kan, anders het geheugen.

const memory = new Map();

const store = {
  get(key) {
    try {
      const v = globalThis.localStorage?.getItem(key);
      if (v !== null && v !== undefined) return v;
    } catch (e) {
      /* opslag niet beschikbaar */
    }
    return memory.get(key) ?? null;
  },
  set(key, value) {
    memory.set(key, value);
    try {
      globalThis.localStorage?.setItem(key, value);
    } catch (e) {
      /* opslag niet beschikbaar */
    }
  },
  remove(key) {
    memory.delete(key);
    try {
      globalThis.localStorage?.removeItem(key);
    } catch (e) {
      /* opslag niet beschikbaar */
    }
  },
};

const CART_KEY = 'hubo.cart';

export function readJSON(key, fallback) {
  try {
    const raw = store.get(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    return fallback;
  }
}

export function writeJSON(key, value) {
  store.set(key, JSON.stringify(value));
}

export function items() {
  return readJSON(CART_KEY, []);
}

export function count() {
  return items().reduce((t, i) => t + i.qty, 0);
}

export function add(productId, qty = 1) {
  const list = items();
  const found = list.find((i) => i.productId === productId);
  if (found) found.qty += qty;
  else list.push({ productId, qty });
  writeJSON(CART_KEY, list);
  announce();
  return list;
}

export function addAll(lines) {
  for (const { productId, qty } of lines) add(productId, qty);
}

export function clear() {
  store.remove(CART_KEY);
  announce();
}

function announce() {
  if (typeof document !== 'undefined') document.dispatchEvent(new CustomEvent('hubo:cart'));
}

export const settings = {
  getStore: () => store.get('hubo.store') || 'antwerpen',
  setStore: (id) => store.set('hubo.store', id),
  getAnswers: () => readJSON('hubo.answers', { width: 3.5, length: 4, color: 'salie', level: 'beginner' }),
  setAnswers: (a) => writeJSON('hubo.answers', a),
};

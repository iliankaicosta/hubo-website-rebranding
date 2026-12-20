// Example stock per store (demo data). The product data holds the stock of the default store (Wilrijk);
// other stores get a steady, made-up number so the same product always shows the same stock in the same store.
import { DEFAULT_STORE_ID } from './my-store.js';

function hash(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function stockAt(baseStock, key, storeId) {
  if (!storeId || storeId === DEFAULT_STORE_ID) return baseStock;
  const n = hash(`${key}|${storeId}`) % 100;
  if (n < 8) return 0;
  return Math.max(1, Math.round(baseStock * (0.3 + (n / 100) * 1.4)));
}

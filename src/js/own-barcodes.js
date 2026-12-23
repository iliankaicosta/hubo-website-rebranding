// Barcodes we do not know, with the product the visitor said it is. Kept on this device: { <barcode>: <product id> }.
import { findProductByBarcode } from './scan-logic.js';

const KEY = 'hubo-barcodes';

function load(storage) {
  try {
    const saved = JSON.parse(storage.getItem(KEY));
    return saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
  } catch {
    return {};
  }
}

// No id forgets the barcode again.
export function rememberBarcode(storage, code, id) {
  try { storage.setItem(KEY, JSON.stringify({ ...load(storage), [code]: id })); } catch { /* storage blocked: asked again next time */ }
}

// Our own list always wins from what the visitor chose.
export function productFor(storage, code, products) {
  const known = findProductByBarcode(code, products);
  if (known) return { product: known, own: false };
  // Buying or renting a tool is the same thing on the shelf.
  const plain = (id) => String(id).replace(/:rent$/, '');
  const id = load(storage)[code];
  const product = products.find((item) => item.id === id) ?? products.find((item) => plain(item.id) === plain(id)) ?? null;
  return { product, own: Boolean(product) };
}

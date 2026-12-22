// The order that was kept when the visitor clicked "Ik ga bestellen"; the thank-you page shows it.
export function savedOrder(storage) {
  const key = Object.keys({ ...storage }).find((k) => k.startsWith('hubo-bestelling:'));
  return key ? JSON.parse(storage.getItem(key)) : null;
}
export const savedTotal = (storage) => `€ ${savedOrder(storage).total.toFixed(2).replace('.', ',')}`;

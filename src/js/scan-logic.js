// Barcode logic for the camera scan trial (US-05.3).
export function isValidEan13(text) {
  if (!/^\d{13}$/.test(text)) return false;
  const sum = [...text].reduce((total, digit, i) => total + digit * (i % 2 ? 3 : 1), 0);
  return sum % 10 === 0;
}

export function findProductByBarcode(text, products) {
  if (!isValidEan13(text)) return null;
  return products.find((product) => product.barcode === text) ?? null;
}

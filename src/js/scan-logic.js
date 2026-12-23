// Barcode numbers: is this a real product code, and which product belongs to it?
const checks = (digits) => [...digits].reverse().reduce((total, digit, i) => total + digit * (i % 2 ? 3 : 1), 0) % 10 === 0;

export const isValidEan13 = (text) => /^\d{13}$/.test(text) && checks(text);

// The number as we keep it, or null. An American code (12 digits) is an EAN-13 with a zero in front.
export function barcodeFrom(text) {
  const digits = String(text ?? '').replace(/\s/g, '');
  if (!/^(\d{8}|\d{12}|\d{13})$/.test(digits) || !checks(digits)) return null;
  return digits.length === 12 ? `0${digits}` : digits;
}

export function findProductByBarcode(text, products) {
  const code = barcodeFrom(text);
  return code ? products.find((product) => product.barcode === code) ?? null : null;
}

// The (demo) order: kept on this device per profile, confirmed on the button, then shown on the thank-you page.
import { getStoredProfileId } from './profile.js';
import { confirmButton } from './confirm-button.js';

export const THANKS_PAGE = 'bedankt.html';
const CONFIRM_MS = 700; // long enough to see the check on the button
const keyOf = (storage) => `hubo-bestelling:${getStoredProfileId(storage) ?? 'gast'}`;
const isLine = (line) => line && ['id', 'name'].every((key) => typeof line[key] === 'string') && Number.isFinite(line.lineTotal) && Number.isFinite(line.quantity);

export function loadOrder(storage) {
  try {
    const order = JSON.parse(storage.getItem(keyOf(storage)));
    return Array.isArray(order.lines) && order.lines.length && order.lines.every(isLine) && Number.isFinite(order.total) ? order : null;
  } catch {
    return null;
  }
}

// What is ordered, as plain data: later changes in the cart do not change it.
export function orderFrom({ materials, tools, loose = [], total, store, plan, example = false }) {
  return {
    lines: [
      ...materials.filter((m) => m.quantity > 0).map(({ id, name, quantity, lineTotal }) => ({ id, name, quantity, lineTotal })),
      ...tools.map(({ tool, rent, days, quantity, lineTotal }) => ({ id: tool.id, name: tool.name, tool: true, quantity, lineTotal, ...(rent ? { days } : {}) })),
      ...loose.map(({ id, name, quantity, lineTotal }) => ({ id, name, quantity, lineTotal })),
    ],
    total,
    storeId: store?.id ?? null,
    project: plan?.project ?? null,
    example,
  };
}

export function placeOrder({ document, storage, order, store, buttons, statuses, navigate }) {
  let kept = true;
  try { storage.setItem(keyOf(storage), JSON.stringify(order)); } catch { kept = false; }
  for (const button of buttons) confirmButton(button, 'Besteld');
  const total = `€ ${order.total.toFixed(2).replace('.', ',')}`;
  for (const status of statuses) status.textContent = `Je bestelling van ${total} staat klaar om af te halen${store ? ` in HUBO ${store.name}` : ' in de winkel'}. Dit is een demo: er wordt niets echt besteld of betaald.`;
  if (!kept) return; // without storage the thank-you page has nothing to show: the message here is the confirmation
  const go = navigate ?? ((url) => document.defaultView.location.assign(url));
  document.defaultView.setTimeout(() => go(THANKS_PAGE), CONFIRM_MS);
}

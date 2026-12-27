// The (demo) order: kept on this device per profile and shown on the thank-you page.
import { getStoredProfileId } from './profile.js';
import { confirmButton } from './confirm-button.js';
import { takeOrder } from './cart-store.js';
import { loadPlan } from './plan-store.js';
import { toolCartId } from './tools-list.js';

export const THANKS_PAGE = 'bedankt.html';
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

// Goes straight to the thank-you page: that page is the confirmation.
export function placeOrder({ document, storage, order, store, buttons, statuses, navigate }) {
  try {
    storage.setItem(keyOf(storage), JSON.stringify(order));
  } catch {
    // Without storage the thank-you page has nothing to show, so the confirmation comes here.
    for (const button of buttons) confirmButton(button, 'Besteld');
    const total = `€ ${order.total.toFixed(2).replace('.', ',')}`;
    for (const status of statuses) status.textContent = `Je bestelling van ${total} staat klaar om af te halen${store ? ` in HUBO ${store.name}` : ' in de winkel'}.`;
    return;
  }
  // From now on it is really in the cart. An example job next to your own plan has no cart of its own.
  if (!order.example || !loadPlan(storage)) takeOrder(storage, [...new Set(order.lines.map(({ id, tool, days }) => (tool ? toolCartId(id, days !== undefined) : id)))]);
  const go = navigate ?? ((url) => document.defaultView.location.assign(url));
  go(THANKS_PAGE);
}

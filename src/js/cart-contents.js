// What is in the order: the materials of the plan and the tools, each with the amount the visitor chose.
import { buildMaterials } from './planner-logic.js';
import { loadCart, saveCart } from './cart-store.js';
import { loadPlan } from './plan-store.js';
import { parseToolCartId, toolCartId, toolsFor } from './tools-list.js';
import { materialAmount, rentDays, toolAmount } from './cart-amounts.js';
import { looseLines, setLoose } from './loose-products.js';

const cents = (amount) => Math.round(amount * 100) / 100;
const sum = (lines) => cents(lines.reduce((total, line) => total + line.lineTotal, 0));

// Every material of the plan; `need` is the plan's number, `quantity` what the visitor orders (0 = taken out).
export function planMaterials(storage, data, plan) {
  const { lines } = buildMaterials(plan.project, plan.width, plan.height, data, plan.level, plan.room);
  return lines.map((line) => {
    const quantity = materialAmount(storage, plan.project, line.id, line.quantity);
    return { ...line, need: line.quantity, quantity, lineTotal: cents(quantity * line.unitPrice) };
  });
}

// The products to take along in the store: the materials of the plan (if there is one) and the loose products.
export function planToOrder(storage, data, plan) {
  const lines = plan ? planMaterials(storage, data, plan).filter((line) => line.quantity > 0) : [];
  for (const loose of looseLines(storage, data)) {
    const same = lines.find((line) => line.id === loose.id);
    if (!same) lines.push(loose);
    else Object.assign(same, { quantity: same.quantity + loose.quantity, lineTotal: cents(same.lineTotal + loose.lineTotal) });
  }
  return { lines, total: sum(lines) };
}

// Takes a loose product out, also from what is already "in je kar" in the store, unless the own plan needs it too.
export function removeLoose(storage, data, id) {
  setLoose(storage, id, 0);
  const { ids, total } = loadCart(storage);
  const { lines } = planToOrder(storage, data, loadPlan(storage));
  if (lines.some((line) => line.id === id)) return;
  // Also when it was not scanned yet: the count "1 van 2 in je kar" has one product less to go.
  saveCart(storage, { ids: ids.filter((x) => x !== id), total: lines.length || total }); // an empty list: the count of an example job stands
}

export const daysText = (days) => (days === 1 ? '1 dag' : `${days} dagen`);

export function cartTools(storage) {
  return loadCart(storage).ids.map(parseToolCartId).filter(Boolean).map(({ tool, rent }) => {
    const id = toolCartId(tool.id, rent);
    if (rent) {
      const days = rentDays(storage, id);
      return { tool, rent, id, quantity: 1, days, lineTotal: cents(days * tool.rent.price) };
    }
    const quantity = toolAmount(storage, id);
    return { tool, rent, id, quantity, lineTotal: cents(quantity * tool.price) };
  });
}

// Only the tools in the cart that this job needs.
export function jobTools(storage, plan) {
  const needed = new Set(toolsFor(plan.project, plan.level || 'Beginner').map((t) => t.id));
  return cartTools(storage).filter(({ tool }) => needed.has(tool.id));
}

export function cartContents(storage, data, plan) {
  const materials = plan ? planMaterials(storage, data, plan) : [];
  const tools = cartTools(storage);
  const bought = tools.filter((t) => !t.rent);
  const rented = tools.filter((t) => t.rent);
  const loose = looseLines(storage, data);
  const totals = { materials: sum(materials), bought: sum(bought), rented: sum(rented), loose: sum(loose) };
  return { materials, tools, bought, rented, loose, totals, total: cents(totals.materials + totals.bought + totals.rented + totals.loose) };
}

// What is in the order: the materials of the plan and the tools, each with the amount the visitor chose.
import { buildMaterials } from './planner-logic.js';
import { loadCart, saveCart } from './cart-store.js';
import { loadPlan, workId } from './plan-store.js';
import { findProfile, getStoredProfileId } from './profile.js';
import { parseToolCartId, RENTAL_DESK, toolCartId, toolsFor } from './tools-list.js';
import { materialAmount, rentDays, toolAmount } from './cart-amounts.js';
import { looseLines, setLoose } from './loose-products.js';

const cents = (amount) => Math.round(amount * 100) / 100;
const sum = (lines) => cents(lines.reduce((total, line) => total + line.lineTotal, 0));

// Every material of the plan; `need` is the plan's number, `quantity` what the visitor orders (0 = taken out).
export function planMaterials(storage, data, plan) {
  const { lines } = buildMaterials(plan.project, plan.width, plan.height, data, plan.level, plan.room, plan);
  return lines.map((line) => {
    const quantity = materialAmount(storage, workId(plan), line.id, line.quantity);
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

// Takes a loose product out, also from what is already "in je mandje" in the store, unless the own plan needs it too.
export function removeLoose(storage, data, id) {
  setLoose(storage, id, 0);
  const { ids, total } = loadCart(storage);
  const { lines } = planToOrder(storage, data, loadPlan(storage));
  if (lines.some((line) => line.id === id)) return;
  // Also when it was not scanned yet: the count "1 van 2 in je mandje" has one product less to go.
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

// The plan for the in-store screens: your own, or else the first example job of the profile (not with loose products).
export function planInStore(storage, data) {
  const saved = loadPlan(storage);
  if (saved) return { plan: saved, isExample: false };
  const first = looseLines(storage, data).length ? null : findProfile(data, getStoredProfileId(storage))?.projects[0];
  const answers = first?.plan ?? first?.draft;
  return { plan: answers ? { project: first.projectId, ...answers } : null, isExample: Boolean(answers) };
}

// Everything to take along in the store: the products and the tools of the order, each with its place and barcode.
// An example job (not saved by the visitor) shows only the tools of that job.
export function storeLines(storage, data) {
  const { plan, isExample } = planInStore(storage, data);
  const { lines, total } = planToOrder(storage, data, plan);
  const tools = (isExample ? jobTools(storage, plan) : cartTools(storage)).map(({ tool, rent, id, quantity, days, lineTotal }) => ({
    id, tool: tool.id, rent, quantity, lineTotal, barcode: tool.barcode, price: tool.price,
    name: rent ? `${tool.name} (huur, ${daysText(days)})` : tool.name,
    ...(rent ? RENTAL_DESK : { aisle: tool.aisle, shelf: tool.shelf }),
  }));
  const products = lines.map((line) => ({ ...line, barcode: data.products.find((p) => p.id === line.id)?.barcode }));
  return { lines: [...products, ...tools], total: cents(total + sum(tools)) };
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

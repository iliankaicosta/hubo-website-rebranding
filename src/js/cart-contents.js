// What is in the order: the materials of the plan and the tools, each with the amount the visitor chose.
import { buildMaterials } from './planner-logic.js';
import { loadCart } from './cart-store.js';
import { parseToolCartId, toolCartId } from './tools-list.js';
import { materialAmount, toolAmount } from './cart-amounts.js';

const cents = (amount) => Math.round(amount * 100) / 100;
const sum = (lines) => cents(lines.reduce((total, line) => total + line.lineTotal, 0));

// Every material of the plan; `need` is the plan's number, `quantity` what the visitor orders (0 = taken out).
export function planMaterials(storage, data, plan) {
  const { lines } = buildMaterials(plan.project, plan.width, plan.height, data, plan.level);
  return lines.map((line) => {
    const quantity = materialAmount(storage, plan.project, line.id, line.quantity);
    return { ...line, need: line.quantity, quantity, lineTotal: cents(quantity * line.unitPrice) };
  });
}

// The materials to take along in the store. Everything taken out? Then the plan itself is the route.
export function planToOrder(storage, data, plan) {
  const lines = planMaterials(storage, data, plan).filter((line) => line.quantity > 0);
  return lines.length ? { lines, total: sum(lines) } : buildMaterials(plan.project, plan.width, plan.height, data, plan.level);
}

export function cartTools(storage) {
  return loadCart(storage).ids.map(parseToolCartId).filter(Boolean).map(({ tool, rent }) => {
    const id = toolCartId(tool.id, rent);
    const quantity = rent ? 1 : toolAmount(storage, id);
    return { tool, rent, id, quantity, lineTotal: cents(quantity * (rent ? tool.rent.price : tool.price)) };
  });
}

export function cartContents(storage, data, plan) {
  const materials = plan ? planMaterials(storage, data, plan) : [];
  const tools = cartTools(storage);
  const bought = tools.filter((t) => !t.rent);
  const rented = tools.filter((t) => t.rent);
  const totals = { materials: sum(materials), bought: sum(bought), rented: sum(rented) };
  return { materials, tools, bought, rented, totals, total: cents(totals.materials + totals.bought + totals.rented) };
}

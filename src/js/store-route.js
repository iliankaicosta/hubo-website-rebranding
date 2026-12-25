// The order in which you walk past your products: one round through the store, aisle by aisle (feedback Ilian, 25 Dec).
import { isAisle, steps } from './store-map.js';

const natural = (a, b) => String(a).localeCompare(String(b), 'nl', { numeric: true });

// What stands in one aisle, one after the other: [{ aisle, lines }].
export function stopsOf(route) {
  const stops = [];
  for (const line of route) {
    if (stops.at(-1)?.aisle === line.aisle) stops.at(-1).lines.push(line);
    else stops.push({ aisle: line.aisle, lines: [line] });
  }
  return stops;
}

// The shortest round from the entrance past every aisle and back, for each aisle from the front or from the back.
// At most ten aisles, so every combination of aisles is tried once.
export function walkingOrder(lines) {
  const known = lines.filter(({ aisle }) => isAisle(aisle));
  const lost = lines.filter(({ aisle }) => !isAisle(aisle));
  const aisles = [...new Set(known.map(({ aisle }) => String(aisle)))].sort(natural);
  if (!aisles.length) return lost;
  const ways = aisles.map((aisle) => {
    const fromBack = known.filter((line) => String(line.aisle) === aisle).sort((a, b) => natural(a.shelf, b.shelf));
    return [fromBack.toReversed(), fromBack];
  });
  // best[visited aisles][last aisle and its way] = { length, before }
  const all = (1 << aisles.length) - 1;
  const best = Array.from({ length: all + 1 }, () => new Map());
  ways.forEach((pair, i) => pair.forEach((way, w) => best[1 << i].set(i * 2 + w, { length: steps(null, way[0]), before: null })));
  for (let seen = 1; seen <= all; seen += 1) {
    for (const [last, { length }] of best[seen]) {
      const end = ways[last >> 1][last & 1].at(-1);
      for (let i = 0; i < aisles.length; i += 1) {
        if (seen & (1 << i)) continue;
        for (const w of [0, 1]) {
          const total = length + steps(end, ways[i][w][0]);
          const known = best[seen | (1 << i)].get(i * 2 + w);
          if (!known || total < known.length - 1e-9) best[seen | (1 << i)].set(i * 2 + w, { length: total, before: last });
        }
      }
    }
  }
  let [key, shortest] = [null, Infinity];
  for (const [last, { length }] of best[all]) {
    const total = length + steps(ways[last >> 1][last & 1].at(-1), null);
    if (total < shortest - 1e-9) [key, shortest] = [last, total];
  }
  const order = [];
  for (let seen = all; key !== null;) {
    order.unshift(key);
    const { before } = best[seen].get(key);
    seen &= ~(1 << (key >> 1));
    key = before;
  }
  // The same round the other way is just as long: begin at the lowest aisle.
  const isBackwards = order.length > 1 && order[0] >> 1 > order.at(-1) >> 1;
  const round = isBackwards ? order.toReversed().map((k) => k ^ 1) : order;
  return [...round.flatMap((k) => ways[k >> 1][k & 1]), ...lost];
}

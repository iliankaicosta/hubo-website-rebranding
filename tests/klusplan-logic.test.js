// Ronde 4, story 2 part A (US-03.5): the material list calculation and the saved plan.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = process.cwd();
const data = JSON.parse(readFileSync(resolve(root, 'src/data/mockdata.json'), 'utf8'));
const load = (file) => import(/* @vite-ignore */ resolve(root, 'src/js', file));

async function materials(project, width, height) {
  const { buildMaterials } = await load('planner-logic.js');
  expect(buildMaterials, 'buildMaterials in planner-logic.js').toBeTypeOf('function');
  return buildMaterials(project, width, height, data);
}
const quantities = (result) => Object.fromEntries(result.lines.map((l) => [l.id, l.quantity]));

describe('material quantities follow the job and the sizes', () => {
  it.each([
    ['a wall of 4 x 3 m', 'muur-schilderen', 400, 300, { p01: 1, p02: 1, p03: 2, p04: 1, p05: 2 }],
    ['a wall of 12 x 5 m needs more paint and primer', 'muur-schilderen', 1200, 500, { p01: 2, p02: 2, p03: 2, p04: 1, p05: 2 }],
    ['a wall of 20 x 6 m also needs a second roll of tape', 'muur-schilderen', 2000, 600, { p01: 3, p02: 3, p03: 2, p04: 2, p05: 2 }],
    ['a floor of 4 x 3 m gets laminate, underlay and skirting', 'laminaat-leggen', 400, 300, { p06: 6, p07: 2, p08: 6 }],
    ['a floor of 5 x 6 m needs more packs', 'laminaat-leggen', 500, 600, { p06: 15, p07: 3, p08: 10 }],
    ['a shelf wall of 0,5 m gets at least one shelf', 'rek-ophangen', 50, 200, { p09: 1, p10: 1 }],
    ['a shelf wall of 2,40 m gets exactly three shelves (no float noise)', 'rek-ophangen', 240, 200, { p09: 3, p10: 1 }],
    ['a tiled wall of 3 x 2,40 m', 'badkamer-betegelen', 300, 240, { p11: 8, p12: 2, p13: 1, p14: 1 }],
    ['a tiled wall of 5 x 2,50 m', 'badkamer-betegelen', 500, 250, { p11: 14, p12: 3, p13: 2, p14: 2 }],
  ])('%s', async (_name, project, width, height, expected) => {
    expect(quantities(await materials(project, width, height))).toEqual(expected);
  });
});

describe('material lines and total (TC-03.5.a, TC-03.5.b)', () => {
  it('every line carries name, price, location and stock of the product', async () => {
    const { lines } = await materials('badkamer-betegelen', 300, 240);
    for (const line of lines) {
      const product = data.products.find((p) => p.id === line.id);
      expect(line).toMatchObject({ name: product.name, unitPrice: product.price, aisle: product.aisle, shelf: product.shelf, stock: product.stock });
    }
  });

  it('a line total is quantity times price, rounded to cents', async () => {
    const { lines } = await materials('laminaat-leggen', 400, 300);
    expect(lines.map((l) => l.lineTotal)).toEqual([119.7, 49, 43.5]);
  });

  it.each([
    ['muur-schilderen', 400, 300, 108.27],
    ['muur-schilderen', 1200, 500, 193.17],
    ['laminaat-leggen', 400, 300, 212.2],
  ])('the total of %s at %i x %i cm is %f', async (project, width, height, total) => {
    expect((await materials(project, width, height)).total).toBe(total);
  });

  it('an unknown project is refused', async () => {
    const { buildMaterials } = await load('planner-logic.js');
    expect(buildMaterials, 'buildMaterials in planner-logic.js').toBeTypeOf('function');
    expect(() => buildMaterials('zwembad', 400, 300, data)).toThrow();
  });
});

describe('the saved plan', () => {
  const plan = { project: 'muur-schilderen', width: 400, height: 300, answer3: 'Een muur met oude verf', answer4: 'Mat', level: 'Beginner' };
  function memory() {
    const map = new Map();
    return {
      map,
      getItem: (k) => (map.has(k) ? map.get(k) : null),
      setItem: (k, v) => void map.set(k, String(v)),
      removeItem: (k) => void map.delete(k),
    };
  }

  it('comes back as it was saved', async () => {
    const { savePlan, loadPlan } = await load('plan-store.js');
    const storage = memory();
    expect(savePlan(storage, plan)).toBe(true);
    expect(loadPlan(storage)).toEqual(plan);
  });

  it('is empty when nothing was saved', async () => {
    const { loadPlan } = await load('plan-store.js');
    expect(loadPlan(memory())).toBeNull();
  });

  it('of Emma is not visible as Karim or as a guest, and is still there for Emma', async () => {
    const { savePlan, loadPlan } = await load('plan-store.js');
    const { setStoredProfileId, PROFILE_KEY } = await load('profile.js');
    const storage = memory();
    setStoredProfileId(storage, 'emma');
    savePlan(storage, plan);
    setStoredProfileId(storage, 'karim');
    expect(loadPlan(storage)).toBeNull();
    storage.removeItem(PROFILE_KEY);
    expect(loadPlan(storage)).toBeNull();
    setStoredProfileId(storage, 'emma');
    expect(loadPlan(storage)).toEqual(plan);
  });

  it('broken stored text counts as no plan', async () => {
    const { savePlan, loadPlan } = await load('plan-store.js');
    const storage = memory();
    savePlan(storage, plan);
    expect(storage.map.size).toBeGreaterThan(0);
    for (const key of storage.map.keys()) storage.map.set(key, '{kapot');
    expect(loadPlan(storage)).toBeNull();
  });

  it.each([
    ['an unknown project', { project: 'zwembad' }],
    ['a width below the minimum', { width: 49 }],
    ['a height above the maximum', { height: 2001 }],
    ['a width that is not a number', { width: 'breed' }],
  ])('a stored plan with %s counts as no plan', async (_name, change) => {
    const { savePlan, loadPlan } = await load('plan-store.js');
    const storage = memory();
    savePlan(storage, plan);
    expect(loadPlan(storage)).toEqual(plan);
    let replaced = 0;
    for (const [key, value] of storage.map) {
      storage.map.set(key, value.replace(/"project":"[^"]*".*/s, (rest) => {
        replaced += 1;
        let out = rest;
        for (const [field, bad] of Object.entries(change)) out = out.replace(new RegExp(`"${field}":("[^"]*"|\\d+)`), `"${field}":${JSON.stringify(bad)}`);
        return out;
      }));
    }
    expect(replaced).toBeGreaterThan(0);
    expect(loadPlan(storage)).toBeNull();
  });

  it('storage that throws gives false on saving and no plan on reading', async () => {
    const { savePlan, loadPlan } = await load('plan-store.js');
    const fail = () => { throw new Error('blocked'); };
    const storage = { getItem: fail, setItem: fail, removeItem: fail };
    expect(savePlan(storage, plan)).toBe(false);
    expect(loadPlan(storage)).toBeNull();
  });
});

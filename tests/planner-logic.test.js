// Tests for US-03.2: pure planner logic (src/js/planner-logic.js), no screen needed.
//
// Conventions (the build must follow these):
// - ES module (package.json has "type": "module") with named exports:
//   validateDimensions, buildPlan, getStepQuestions.
// - validateDimensions(width, height): sizes in cm, valid from 200 to 800 (inclusive).
//   Accepts numbers or strings (as typed by a visitor). Returns
//   { valid: boolean, errors: { width?: string, height?: string } }.
//   Each error is a Dutch sentence that names the field and the allowed range
//   (contains "200" and "800"), or says what is missing when the field is empty.
//   Letters, empty, 0, 5000 and negative numbers are invalid.
// - buildPlan(projectId, widthCm, heightCm, mockdata) returns
//   { projectId, unit, quantity, areaM2 } where unit is one of
//   'liter' (muur-schilderen), 'pak' (laminaat-leggen),
//   'bevestiging' (rek-ophangen), 'm2' (badkamer-betegelen).
//   areaM2 = width * height / 10000. An unknown project throws an Error.
//   Rules (quantity is a whole number, rounded up, so never too little):
//   - muur-schilderen: two coats, 1 liter covers 10 m2   -> 300 x 400 needs >= 2.4, so 3 liter
//   - laminaat-leggen: area + 10% waste, 2.2 m2 per pak   -> 300 x 400 needs >= 6 pakken
//   - badkamer-betegelen: area + 10% waste, in m2        -> 300 x 400 needs >= 13.2, so 14 m2
//   - rek-ophangen: fixings depend on the width only, at least 2 -> a whole number >= 2
// - getStepQuestions(projectId) returns
//   { step3: { title, options: string[] }, step4: { title, options: string[] } }
//   with non-empty Dutch texts, at least 2 options each. Unknown project throws.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const data = JSON.parse(readFileSync(resolve(process.cwd(), 'src/data/mockdata.json'), 'utf8'));
const PROJECTS = ['muur-schilderen', 'laminaat-leggen', 'rek-ophangen', 'badkamer-betegelen'];
const UNIT = {
  'muur-schilderen': 'liter',
  'laminaat-leggen': 'pak',
  'rek-ophangen': 'bevestiging',
  'badkamer-betegelen': 'm2',
};

const logic = () => import(/* @vite-ignore */ resolve(process.cwd(), 'src/js/planner-logic.js'));

describe('US-03.2 validateDimensions', () => {
  it('accepts 300 by 400 cm', async () => {
    const { validateDimensions } = await logic();
    expect(validateDimensions(300, 400).valid).toBe(true);
  });

  it('accepts sizes typed as text', async () => {
    const { validateDimensions } = await logic();
    expect(validateDimensions('300', '400').valid).toBe(true);
  });

  // Changed: feedback demo T2 grens - the limits are now 50 and 2000 cm (0,5 and 20 m).
  it('accepts the limits 50 and 2000 cm', async () => {
    const { validateDimensions } = await logic();
    expect(validateDimensions(50, 2000).valid).toBe(true);
    expect(validateDimensions(1250, 199).valid).toBe(true);
  });

  it('exports MIN_CM 50, MAX_CM 2000, SLIDER_MIN_CM 50 and SLIDER_MAX_CM 800', async () => {
    const l = await logic();
    expect([l.MIN_CM, l.MAX_CM, l.SLIDER_MIN_CM, l.SLIDER_MAX_CM]).toEqual([50, 2000, 50, 800]);
  });

  it('TC-03.2.b: empty sizes are invalid and each field gets a message', async () => {
    const { validateDimensions } = await logic();
    const r = validateDimensions('', '');
    expect(r.valid).toBe(false);
    expect(r.errors.width).toMatch(/\S/);
    expect(r.errors.height).toMatch(/\S/);
  });

  it.each([['abc'], ['0'], ['5000'], ['-300'], ['49'], ['2001']])(
    'rejects width %s with a Dutch message that names the range 0,5 to 20 m',
    async (bad) => {
      const { validateDimensions } = await logic();
      const r = validateDimensions(bad, 400);
      expect(r.valid).toBe(false);
      // Changed: feedback demo T2 grens
      expect(r.errors.width).toMatch(/tussen 0,5 en/);
      expect(r.errors.width).toMatch(/20 m/);
      expect(r.errors.height).toBeUndefined();
    }
  );

  it('rejects an invalid height and leaves the valid width without message', async () => {
    const { validateDimensions } = await logic();
    const r = validateDimensions(300, 5000);
    expect(r.valid).toBe(false);
    expect(r.errors.height).toMatch(/\S/);
    expect(r.errors.width).toBeUndefined();
  });
});

describe('US-03.2 buildPlan (own rule per project)', () => {
  // Changed: feedback demo T2 grens - big rooms (15 x 12 m) give real numbers.
  it.each(PROJECTS)('%s: 1500 x 1200 cm gives a number area and quantity, no NaN', async (id) => {
    const { buildPlan } = await logic();
    const plan = buildPlan(id, 1500, 1200, data);
    expect(plan.areaM2).toBe(180);
    expect(Number.isFinite(plan.quantity)).toBe(true);
    expect(plan.quantity).toBeGreaterThan(0);
  });

  it('TC-03.2.e: 300 x 400 gives each project its own unit', async () => {
    const { buildPlan } = await logic();
    for (const id of PROJECTS) {
      const plan = buildPlan(id, 300, 400, data);
      expect(plan.projectId).toBe(id);
      expect(plan.unit, id).toBe(UNIT[id]);
      expect(plan.quantity, id).toBeGreaterThan(0);
      expect(Number.isInteger(plan.quantity), id).toBe(true);
    }
  });

  it('computes the area in m2', async () => {
    const { buildPlan } = await logic();
    expect(buildPlan('muur-schilderen', 300, 400, data).areaM2).toBeCloseTo(12, 5);
  });

  it('muur-schilderen: liters of paint for two coats', async () => {
    const { buildPlan } = await logic();
    const q = buildPlan('muur-schilderen', 300, 400, data).quantity;
    expect(q).toBeGreaterThanOrEqual(3);
    expect(q).toBeLessThanOrEqual(4);
  });

  it('laminaat-leggen: packs with 10% waste', async () => {
    const { buildPlan } = await logic();
    const q = buildPlan('laminaat-leggen', 300, 400, data).quantity;
    expect(q).toBeGreaterThanOrEqual(6);
    expect(q).toBeLessThanOrEqual(7);
  });

  it('badkamer-betegelen: m2 of tiles with 10% waste', async () => {
    const { buildPlan } = await logic();
    const q = buildPlan('badkamer-betegelen', 300, 400, data).quantity;
    expect(q).toBeGreaterThanOrEqual(14);
    expect(q).toBeLessThanOrEqual(15);
  });

  it('rek-ophangen: at least 2 fixings, more for a wider wall', async () => {
    const { buildPlan } = await logic();
    const narrow = buildPlan('rek-ophangen', 200, 400, data).quantity;
    const wide = buildPlan('rek-ophangen', 800, 400, data).quantity;
    expect(narrow).toBeGreaterThanOrEqual(2);
    expect(wide).toBeGreaterThanOrEqual(narrow);
  });

  it('TC-03.2.e: bigger rooms need more paint, packs and tiles', async () => {
    const { buildPlan } = await logic();
    for (const id of ['muur-schilderen', 'laminaat-leggen', 'badkamer-betegelen']) {
      const small = buildPlan(id, 300, 400, data).quantity;
      const big = buildPlan(id, 600, 800, data).quantity;
      expect(big, id).toBeGreaterThan(small);
    }
  });

  it('throws for an unknown project', async () => {
    const { buildPlan } = await logic();
    expect(() => buildPlan('bestaat-niet', 300, 400, data)).toThrow();
  });
});

describe('US-03.2 getStepQuestions', () => {
  it.each(PROJECTS)('%s has a title and at least 2 options for step 3 and step 4', async (id) => {
    const { getStepQuestions } = await logic();
    const q = getStepQuestions(id);
    for (const step of [q.step3, q.step4]) {
      expect(step.title).toMatch(/\S/);
      expect(step.options.length).toBeGreaterThanOrEqual(2);
      step.options.forEach((o) => expect(o).toMatch(/\S/));
    }
  });

  it('TC-03.2.d: every project asks different questions in step 3 and 4', async () => {
    const { getStepQuestions } = await logic();
    const signatures = PROJECTS.map((id) => {
      const q = getStepQuestions(id);
      return JSON.stringify([q.step3, q.step4]);
    });
    expect(new Set(signatures).size).toBe(PROJECTS.length);
    const titles3 = PROJECTS.map((id) => getStepQuestions(id).step3.title);
    expect(new Set(titles3).size).toBe(PROJECTS.length);
  });

  it('throws for an unknown project', async () => {
    const { getStepQuestions } = await logic();
    expect(() => getStepQuestions('bestaat-niet')).toThrow();
  });
});

describe('review US-03.9: name of the second size per job', () => {
  it.each([
    ['muur-schilderen', 'hoogte'],
    ['badkamer-betegelen', 'hoogte'],
    ['rek-ophangen', 'hoogte'],
    ['laminaat-leggen', 'lengte'],
  ])('%s asks for the %s', async (project, word) => {
    const { secondSizeName, validateDimensions } = await import('../src/js/planner-logic.js');
    expect(secondSizeName(project)).toBe(word);
    const { errors } = validateDimensions('300', '', project);
    expect(Object.values(errors).join(' ').toLowerCase()).toContain(word);
  });
});


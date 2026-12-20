// Feedback 20 dec (1): every tool shows what it costs to buy; big tools also what it costs to rent, per how long.
import { describe, it, expect } from 'vitest';
import { toolsFor, findTool } from '../src/js/tools-list.js';

const JOBS = ['muur-schilderen', 'laminaat-leggen', 'badkamer-betegelen', 'rek-ophangen'];
const all = JOBS.flatMap((job) => ['Beginner', 'Gemiddeld', 'Gevorderd'].flatMap((level) => toolsFor(job, level)));

describe('tool prices (example prices)', () => {
  it('every tool has a buy price above zero', () => {
    expect(all.length).toBeGreaterThan(20);
    for (const t of all) expect(t.price, t.id).toBeGreaterThan(0);
  });
  it('a big tool has a rent price per period, a small tool has none', () => {
    for (const t of all) {
      if (t.big) {
        expect(t.rent?.price, t.id).toBeGreaterThan(0);
        expect(['dag', 'halve dag', 'weekend', 'week']).toContain(t.rent.per);
        expect(t.rent.price, `${t.id} rent cheaper than buying`).toBeLessThan(t.price);
      } else {
        expect(t.rent, t.id).toBeUndefined();
      }
    }
  });
  it('findTool returns the price too', () => {
    expect(findTool('verfroller').price).toBeGreaterThan(0);
    expect(findTool('schuurmachine').rent).toMatchObject({ per: 'dag' });
  });
});

import { describe, it, expect } from 'vitest';
import { STORES, PRODUCTS, ADVISERS, searchProducts, buildPlan } from '../src/js/data.js';

describe('mock data', () => {
  it('has stores, products and advisers', () => {
    expect(STORES.length).toBeGreaterThanOrEqual(3);
    expect(PRODUCTS.length).toBeGreaterThanOrEqual(12);
    expect(ADVISERS.length).toBeGreaterThanOrEqual(3);
  });

  it('gives every product a price and stock per store', () => {
    for (const p of PRODUCTS) {
      expect(p.price).toBeGreaterThan(0);
      for (const s of STORES) expect(typeof p.stock[s.id]).toBe('number');
    }
  });
});

describe('searchProducts', () => {
  it('finds products by part of the name', () => {
    const hits = searchProducts('verf');
    expect(hits.length).toBeGreaterThan(0);
    expect(hits.every((p) => /verf/i.test(p.name + p.category))).toBe(true);
  });

  it('returns an empty list for an unknown word', () => {
    expect(searchProducts('zzzzqqq')).toEqual([]);
  });

  it('filters on stock in the chosen store', () => {
    const store = STORES[0].id;
    const hits = searchProducts('', { onlyInStock: true, storeId: store });
    expect(hits.length).toBeGreaterThan(0);
    expect(hits.every((p) => p.stock[store] > 0)).toBe(true);
  });

  it('filters on maximum price', () => {
    const hits = searchProducts('', { maxPrice: 10 });
    expect(hits.every((p) => p.price <= 10)).toBe(true);
  });
});

describe('buildPlan', () => {
  const small = buildPlan({ width: 3, length: 3, color: 'wit', level: 'beginner' }, STORES[0].id);
  const large = buildPlan({ width: 5, length: 5, color: 'wit', level: 'beginner' }, STORES[0].id);

  it('contains materials, steps and a price', () => {
    expect(small.materials.length).toBeGreaterThan(3);
    expect(small.steps.length).toBeGreaterThan(3);
    expect(small.total).toBeGreaterThan(0);
  });

  it('needs more paint for a bigger room', () => {
    const paint = (plan) => plan.materials.find((m) => m.productId === 'verf-muur').qty;
    expect(paint(large)).toBeGreaterThan(paint(small));
  });

  it('adds up the total from the lines', () => {
    const sum = small.materials.reduce((t, m) => t + m.lineTotal, 0);
    expect(small.total).toBeCloseTo(sum, 2);
  });

  it('shows a project benefit that is lower than the total', () => {
    expect(small.benefit).toBeGreaterThan(0);
    expect(small.priceAfterBenefit).toBeLessThan(small.total);
  });

  it('flags a line without stock', () => {
    const plan = buildPlan({ width: 3, length: 3, color: 'wit', level: 'beginner' }, STORES[0].id);
    for (const m of plan.materials) expect(m.inStock).toBe(m.stock >= m.qty);
  });
});

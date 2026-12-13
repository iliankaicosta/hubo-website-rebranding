// Tests for US-03.1: mockdata (src/data/mockdata.json).
//
// Data conventions:
// - Top-level keys: projects, products, stores, advisors.
// - product: id, name, barcode (EAN-13 string of 13 digits), price (number > 0),
//   aisle, shelf, stock (integer >= 0).
// - project: id, name, materials = list of { productId, quantity > 0 }.
// - store: id, name, address, openingHours.
// - advisor: id, name, expertise, storeId (must refer to an existing store).
// - ids are unique within each list.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const file = resolve(__dirname, '../src/data/mockdata.json');

function load() {
  return JSON.parse(readFileSync(file, 'utf-8'));
}

const filled = (v) => typeof v === 'string' ? v.trim() !== '' : v !== undefined && v !== null;

describe('US-03.1 mockdata', () => {
  it('is valid JSON with the four top-level lists', () => {
    const data = load();
    for (const key of ['projects', 'products', 'stores', 'advisors']) {
      expect(Array.isArray(data[key]), key).toBe(true);
    }
  });

  it('TC-03.1.a: every product has name, barcode, price, aisle, shelf and stock', () => {
    const { products } = load();
    expect(products.length).toBeGreaterThan(0);
    for (const p of products) {
      expect(filled(p.id), 'id').toBe(true);
      expect(filled(p.name), `name of ${p.id}`).toBe(true);
      expect(p.barcode, `barcode of ${p.id}`).toMatch(/^\d{13}$/);
      expect(typeof p.price, `price of ${p.id}`).toBe('number');
      expect(p.price, `price of ${p.id}`).toBeGreaterThan(0);
      expect(filled(p.aisle), `aisle of ${p.id}`).toBe(true);
      expect(filled(p.shelf), `shelf of ${p.id}`).toBe(true);
      expect(Number.isInteger(p.stock), `stock of ${p.id}`).toBe(true);
      expect(p.stock, `stock of ${p.id}`).toBeGreaterThanOrEqual(0);
    }
  });

  it('TC-03.1.b: every project material points to an existing product', () => {
    const { projects, products } = load();
    const productIds = new Set(products.map((p) => p.id));
    expect(projects.length).toBeGreaterThan(0);
    for (const project of projects) {
      expect(filled(project.id), 'project id').toBe(true);
      expect(filled(project.name), `name of ${project.id}`).toBe(true);
      expect(Array.isArray(project.materials), `materials of ${project.id}`).toBe(true);
      expect(project.materials.length, `materials of ${project.id}`).toBeGreaterThan(0);
      for (const m of project.materials) {
        expect(productIds.has(m.productId), `${project.id} -> ${m.productId}`).toBe(true);
        expect(m.quantity, `quantity in ${project.id}`).toBeGreaterThan(0);
      }
    }
  });

  it('TC-03.1.c: has at least 4 projects, 12 products, 2 stores and 3 advisors', () => {
    const data = load();
    expect(data.projects.length).toBeGreaterThanOrEqual(4);
    expect(data.products.length).toBeGreaterThanOrEqual(12);
    expect(data.stores.length).toBeGreaterThanOrEqual(2);
    expect(data.advisors.length).toBeGreaterThanOrEqual(3);
  });

  it('TC-03.1.d: every barcode is unique', () => {
    const { products } = load();
    const barcodes = products.map((p) => p.barcode);
    expect(barcodes.length).toBeGreaterThan(0);
    expect(new Set(barcodes).size).toBe(barcodes.length);
  });

  it('has unique ids within projects, products, stores and advisors', () => {
    const data = load();
    for (const key of ['projects', 'products', 'stores', 'advisors']) {
      const ids = data[key].map((x) => x.id);
      expect(ids.length, key).toBeGreaterThan(0);
      expect(new Set(ids).size, `ids in ${key}`).toBe(ids.length);
    }
  });

  it('gives every store a name, address and opening hours', () => {
    const { stores } = load();
    expect(stores.length).toBeGreaterThan(0);
    for (const s of stores) {
      expect(filled(s.name), `name of ${s.id}`).toBe(true);
      expect(filled(s.address), `address of ${s.id}`).toBe(true);
      expect(filled(s.openingHours), `openingHours of ${s.id}`).toBe(true);
    }
  });

  it('gives every advisor a name, expertise and an existing store', () => {
    const { advisors, stores } = load();
    const storeIds = new Set(stores.map((s) => s.id));
    expect(advisors.length).toBeGreaterThan(0);
    for (const a of advisors) {
      expect(filled(a.name), `name of ${a.id}`).toBe(true);
      expect(filled(a.expertise), `expertise of ${a.id}`).toBe(true);
      expect(storeIds.has(a.storeId), `${a.id} -> ${a.storeId}`).toBe(true);
    }
  });
});

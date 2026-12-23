// US-02.8: product photos on the products page, the material list and the store route.
import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const read = (f) => readFileSync(resolve(process.cwd(), 'src', f), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));
const source = (f) => read(f);

describe('US-02.8 product photos', () => {
  it.each(data.products.map((p) => p.id))('TC-02.8.a: %s has a photo file', (id) => {
    expect(existsSync(resolve(process.cwd(), `src/assets/images/products/${id}.jpg`))).toBe(true);
  });

  it('TC-02.8.b: every product card shows its own photo, as decoration next to the name', async () => {
    const d = new JSDOM(read('producten.html')).window.document;
    const { initProductenPage } = await import(/* @vite-ignore */ resolve(process.cwd(), 'src/js/producten-page.js'));
    await initProductenPage({ document: d, data });
    for (const p of data.products) {
      const img = d.querySelector(`.product-card[data-product="${p.id}"] img.product-photo`);
      expect(img?.getAttribute('src')).toBe(`assets/images/products/${p.id}.jpg`);
      expect(img.getAttribute('alt')).toBe('');
      expect(img.getAttribute('loading')).toBe('lazy');
    }
  });

  it('TC-02.8.c: the material list renders the photo of each line', () => {
    expect(source('js/klusplan.js')).toContain('productPhoto(document, line.id)');
  });

  it('TC-02.8.d: the store route renders the photo of the next product and of each line', () => {
    // The photos on the rendered route: tools-in-store.test.js (a tool has its own photo).
    expect(source('js/in-de-winkel.js')).toContain('productPhoto(document, item.id)');
    expect(source('js/in-de-winkel.js').match(/photoOf\((line|item)\)/g)).toEqual(expect.arrayContaining(['photoOf(line)', 'photoOf(item)']));
  });

  // Changed 22 Dec (feedback, point 10): the photo sources stand in the footer only, see one-disclaimer.test.js.
});

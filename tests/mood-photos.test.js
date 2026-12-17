// US-02.9: mood photos on the home job tiles and on Inspiratie.
import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const read = (f) => readFileSync(resolve(process.cwd(), 'src', f), 'utf8');
const page = (f) => new JSDOM(read(f)).window.document;
const data = JSON.parse(read('data/mockdata.json'));
const ids = data.projects.map((p) => p.id);
const exists = (src) => existsSync(resolve(process.cwd(), 'src', src));

describe('US-02.9 mood photos', () => {
  it.each(ids)('TC-02.9.a: the home tile for %s shows its photo as decoration', (id) => {
    const img = page('index.html').querySelector(`.home-jobs-grid a[data-job="${id}"] img.job-photo`);
    const src = `assets/images/photos/klus-${id}.jpg`;
    expect(img?.getAttribute('src')).toBe(src);
    expect(img.getAttribute('alt')).toBe('');
    expect(img.getAttribute('loading')).toBe('lazy');
    expect(exists(src)).toBe(true);
  });

  it.each(ids)('TC-02.9.b: the Inspiratie card for %s shows an example photo next to the 3D room', async (id) => {
    const d = page('inspiratie.html');
    const { initInspiratiePage } = await import(/* @vite-ignore */ resolve(process.cwd(), 'src/js/inspiratie-page.js'));
    await initInspiratiePage({ document: d, data });
    const visuals = d.querySelector(`.inspire-card[data-project="${id}"] .inspire-visuals`);
    const img = visuals?.querySelector('img.inspire-photo');
    const src = `assets/images/photos/klaar-${id}.jpg`;
    expect(img?.getAttribute('src')).toBe(src);
    expect(img.getAttribute('alt')).not.toBe('');
    expect(img.getAttribute('loading')).toBe('lazy');
    expect(visuals.querySelector('.inspire-image')).not.toBeNull();
    expect(exists(src)).toBe(true);
  });

  it('TC-02.9.c: Inspiratie credits Unsplash', () => {
    expect(page('inspiratie.html').querySelector('.photo-credit')?.textContent).toMatch(/Unsplash/);
  });
});

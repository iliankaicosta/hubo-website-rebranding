// Feedback 20 dec (3): the default store is HUBO Wilrijk everywhere; choosing a store updates the whole site.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';
import { resolveMyStore, setMyStore, getMyStore, DEFAULT_STORE_ID } from '../src/js/my-store.js';
import { initFooterStore } from '../src/js/footer-store.js';

const read = (f) => readFileSync(resolve(process.cwd(), 'src', f), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));
const stores = JSON.parse(read('data/stores.json'));

function memory() {
  const m = new Map();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) };
}

describe('the default store', () => {
  it('is Wilrijk, also for a profile whose advisor works in another store', () => {
    expect(DEFAULT_STORE_ID).toBe('wilrijk');
    const storage = memory();
    storage.setItem('hubo-profile', 'emma');
    expect(resolveMyStore(storage, data, stores).id).toBe('wilrijk');
    expect(resolveMyStore(memory(), data, stores).id).toBe('wilrijk');
  });
  it('gives way to a chosen store', () => {
    const storage = memory();
    setMyStore(storage, 'mechelen');
    expect(getMyStore(storage)).toBe('mechelen');
    expect(resolveMyStore(storage, data, stores).id).toBe('mechelen');
  });
  it('setMyStore announces the change on the document', () => {
    const w = new JSDOM('<body></body>').window;
    let heard = 0;
    w.document.addEventListener('hubo-store-changed', () => { heard += 1; });
    setMyStore(memory(), 'mechelen', w.document);
    expect(heard).toBe(1);
  });
});

describe('the footer follows the chosen store', () => {
  const page = () => new JSDOM('<body><footer><p class="footer-store"></p></footer></body>').window;
  it('shows Wilrijk at first and the new store after a change event', () => {
    const w = page();
    const storage = memory();
    initFooterStore(w.document, storage, data, stores);
    expect(w.document.querySelector('.footer-store').textContent).toContain('HUBO Wilrijk');
    setMyStore(storage, 'mechelen', w.document);
    expect(w.document.querySelector('.footer-store').textContent).toContain('HUBO Mechelen');
  });
  it('does not pile up listeners when started again', () => {
    const w = page();
    const storage = memory();
    initFooterStore(w.document, storage, data, stores);
    initFooterStore(w.document, storage, data, stores);
    setMyStore(storage, 'mechelen', w.document);
    expect(w.document.querySelector('.footer-store').textContent.match(/Mijn winkel/g)).toHaveLength(1);
  });
});

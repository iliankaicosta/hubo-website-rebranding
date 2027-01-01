// Feedback Ilian, 1 Jan, points 7 to 10: the advisor speaks herself, her button stands under what she says,
// the tray also leads to the products in the store, and on Home you plan an appointment with one expert.
import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';
import { initKlusplan } from '../src/js/klusplan.js';
import { initPlanner } from '../src/js/planner.js';
import * as homeExperts from '../src/js/home-experts.js';
import { setMyStore } from '../src/js/my-store.js';

const read = (file) => readFileSync(resolve(process.cwd(), 'src', file), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));
const stores = JSON.parse(read('data/stores.json'));
const css = read('css/styles.css');
const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const plan = { project: 'muur-schilderen', width: 400, height: 300, answer3: 'Een gladde, gepleisterde muur', answer4: 'Mat', level: 'Beginner' };

async function klusplan(search = '') {
  const w = new JSDOM(read('klusplan.html'), { url: `http://localhost/klusplan.html${search}` }).window;
  if (search) w.localStorage.setItem('hubo-profile', 'karim');
  w.localStorage.setItem('hubo-plan:gast', JSON.stringify(plan));
  await initKlusplan({ document: w.document, data, storage: w.localStorage, search, stores });
  return (sel) => w.document.querySelector(sel);
}

describe('Mijn klusplan', () => {
  it('Sofie speaks for herself', async () => {
    const $ = await klusplan();
    expect(flat($('.plan-side .advisor-bubble').textContent)).toMatch(/^Hoi, ik ben Sofie\./);
    expect(flat($('.plan-side .advisor-bubble').textContent)).not.toMatch(/zegt/);
  });
  it('"Vraag advies" stands right under her words', async () => {
    const $ = await klusplan();
    const ask = [...$('.plan-side').querySelectorAll('button')].filter((b) => flat(b.textContent) === 'Vraag advies');
    expect(ask).toHaveLength(1);
    expect($('.plan-side .planner-advisor').nextElementSibling).toBe(ask[0]);
    expect($('.plan-side .plan-actions').contains(ask[0])).toBe(false);
  });
  it('the tray leads to the products in the store, next to ordering', async () => {
    const $ = await klusplan();
    const [route, order] = $('.plan-tray .plan-tray-actions').children;
    expect(route.getAttribute('href')).toBe('in-de-winkel.html#route');
    expect(flat(route.textContent)).toBe('Vind je producten in de winkel');
    expect(route.classList.contains('btn-solid')).toBe(false); // the second button next to the main one
    expect(order.classList.contains('plan-order')).toBe(true);
    expect(css).toMatch(/@media \(min-width: 48em\) \{\s*\.plan-app \.plan-tray-route \{ display: none/); // the route is for in the store, on a phone
  });
  it('an example job has no route of its own', async () => {
    const $ = await klusplan('?voorbeeld=badkamer-betegelen');
    expect($('.plan-tray-actions .plan-order')).not.toBe(null);
    expect($('.plan-tray-route')).toBe(null);
  });
});

describe('the klusplanner', () => {
  it('the advisor speaks for herself in every step', () => {
    const w = new JSDOM(read('klusplanner.html'), { url: 'http://localhost/klusplanner.html?project=muur-schilderen' }).window;
    initPlanner({ document: w.document, data, search: '?project=muur-schilderen' });
    for (let step = 1; step <= 4; step += 1) {
      const words = flat(w.document.querySelector('.advisor-bubble').textContent);
      expect(words, `step ${step}`).not.toMatch(/Sofie (zegt|vraagt|hier)/);
      expect(words, `step ${step}`).toMatch(/\b(ik|me|mij|mijn)\b/i);
      [...w.document.querySelectorAll('.planner-main button')].find((b) => flat(b.textContent) === 'Volgende')?.click();
    }
  });
});

describe('Home: an appointment with one expert', () => {
  const opened = (w) => vi.waitFor(() => {
    const dialog = w.document.querySelector('.appointment[role="dialog"]');
    expect(dialog).not.toBe(null);
    return flat(dialog.textContent);
  });
  async function home({ store } = {}) {
    const w = new JSDOM(read('index.html'), { url: 'http://localhost/', runScripts: 'outside-only' }).window;
    if (store) setMyStore(w.localStorage, store);
    w.__import = async (file) => (file === './home-experts.js' ? homeExperts : {});
    w.fetch = async (url) => ({ ok: true, json: async () => (url.includes('stores') ? stores : data) });
    w.eval(read('js/main.js').replace(/\bimport\(/g, '__import('));
    await new Promise((done) => w.document.addEventListener('DOMContentLoaded', done));
    return w;
  }
  it.each(['Sofie', 'Joren', 'Amina'])('%s has a button that opens the appointment with them', async (name) => {
    const w = await home();
    const card = [...w.document.querySelectorAll('.home-experts li')].find((li) => li.querySelector('strong').textContent === name);
    const ask = card.querySelector('.expert-ask');
    expect(flat(ask.textContent)).toBe(`Maak een afspraak met ${name}`);
    expect(ask.getAttribute('href')).toBe('winkel.html'); // still leads somewhere without the script
    ask.click();
    expect(await opened(w)).toContain(name);
    expect(await opened(w)).toContain('HUBO Wilrijk');
  });
  it('takes the store you chose', async () => {
    const other = stores.find((s) => s.id !== 'wilrijk');
    const w = await home({ store: other.id });
    w.document.querySelector('.expert-ask').click();
    expect(await opened(w)).toContain(`HUBO ${other.name}`);
  });
});

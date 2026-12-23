// Feedback 23 Dec: every help button on "Mijn klusplan" opens the appointment window at once, not the store page.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';
import { initKlusplan } from '../src/js/klusplan.js';
import { setMyStore } from '../src/js/my-store.js';

const read = (file) => readFileSync(resolve(process.cwd(), 'src', file), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));
const stores = JSON.parse(read('data/stores.json'));
const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const LABELS = ['Vraag hulp van een expert', 'Vraag advies', 'Plan een afspraak'];

// Karim's bathroom job is stuck, so all three buttons are on the page.
const JOB = 'badkamer-betegelen';
async function open({ chosen, list = stores } = {}) {
  const w = new JSDOM(read('klusplan.html'), { url: `http://localhost/klusplan.html?voorbeeld=${JOB}` }).window;
  w.localStorage.setItem('hubo-profile', 'karim');
  if (chosen) setMyStore(w.localStorage, chosen);
  await initKlusplan({ document: w.document, data, stores: list, storage: w.localStorage, search: `?voorbeeld=${JOB}` });
  const { advisorId } = data.projects.find((p) => p.id === JOB);
  return { w, advisor: data.advisors.find((a) => a.id === advisorId) };
}
const button = (w, text) => [...w.document.querySelectorAll('main button, .appointment button')].find((b) => flat(b.textContent) === text);

describe('an appointment from Mijn klusplan', () => {
  it.each(LABELS)('"%s" opens the window with the advisor of this job', async (label) => {
    const { w, advisor } = await open();
    const opener = button(w, label);
    expect(opener, label).toBeTruthy();
    expect(opener.getAttribute('aria-haspopup')).toBe('dialog');
    opener.focus();
    opener.click();
    const dialog = w.document.querySelector('.appointment[role="dialog"]');
    expect(flat(dialog.querySelector('h2').textContent)).toBe(`Afspraak met ${advisor.name}`);
    button(w, 'Annuleren').click();
    expect(w.document.querySelector('.appointment')).toBeNull();
    expect(w.document.activeElement).toBe(opener);
  });

  it('can be finished without leaving the page', async () => {
    const { w, advisor } = await open();
    button(w, 'Plan een afspraak').click();
    button(w, 'Volgende').click();
    button(w, 'Bevestig afspraak').click();
    const text = flat(w.document.querySelector('.appointment').textContent);
    expect(text).toContain('Je afspraak staat klaar');
    expect(text).toContain(advisor.name);
  });

  // Decision Ilian, 23 Dec: the appointment is in the store the visitor chose, not in the store of the advisor.
  const windowText = (w) => flat(w.document.querySelector('.appointment').textContent);
  it('is in the chosen store, in the first and the last step', async () => {
    const { w } = await open({ chosen: 'aalst' });
    button(w, 'Plan een afspraak').click();
    expect(windowText(w)).toContain('HUBO Aalst');
    button(w, 'Volgende').click();
    button(w, 'Bevestig afspraak').click();
    expect(windowText(w)).toContain('in HUBO Aalst.');
  });
  it('follows a store that is chosen while the page is open', async () => {
    const { w } = await open({ chosen: 'aalst' });
    setMyStore(w.localStorage, 'aalter', w.document);
    button(w, 'Vraag advies').click();
    expect(windowText(w)).toContain('HUBO Aalter');
  });
  it('is in Wilrijk without a choice, and in the store of the advisor when the list of stores is missing', async () => {
    const { w } = await open();
    button(w, 'Plan een afspraak').click();
    expect(windowText(w)).toContain('HUBO Wilrijk');
    const { w: bare, advisor } = await open({ list: [] });
    button(bare, 'Plan een afspraak').click();
    expect(windowText(bare)).toContain(data.stores.find((s) => s.id === advisor.storeId).name);
  });

  it('no help button on the page goes to the store page any more', async () => {
    const { w } = await open();
    expect([...w.document.querySelectorAll('main a[href="winkel.html"]')].map((a) => flat(a.textContent))).toEqual([]);
  });
});

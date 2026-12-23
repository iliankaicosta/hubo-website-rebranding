// Ronde 5, story 1 (US-04.1): the page "Winkels en advies" with store, advisors, appointment and professionals.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const src = resolve(process.cwd(), 'src');
const read = (file) => readFileSync(resolve(src, file), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));
const stores = JSON.parse(read('data/stores.json'));
const load = (file) => import(/* @vite-ignore */ resolve(src, 'js', file));

const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const $ = (w, sel) => w.document.querySelector(sel);
const $$ = (w, sel) => [...w.document.querySelectorAll(sel)];
const windowFor = () => new JSDOM(read('winkel.html'), { url: 'http://localhost/winkel.html' }).window;

async function open({ profile, storage } = {}) {
  const w = windowFor();
  if (profile) w.localStorage.setItem('hubo-profile', profile);
  (await load('profile-menu.js')).initProfileMenu(w.document, w.localStorage, data);
  const { initWinkelPage } = await load('winkel-page.js');
  await initWinkelPage({ document: w.document, data, storage: storage ?? w.localStorage, stores, partners: [] });
  return w;
}

// Changed 22 Dec (round 3, B3): the list starts short, so look the store up first.
const chooseStore = (w, id) => {
  const input = $(w, '#store-search');
  input.value = stores.find((s) => s.id === id).name;
  input.dispatchEvent(new w.Event('input', { bubbles: true }));
  $(w, `main ul.store-list button[data-store="${id}"]`).click();
};
const chosenStore = (w) => $(w, 'main ul.store-list button[aria-pressed="true"]')?.dataset.store;
const storeCard = (w) => flat($(w, 'main .store-card')?.textContent);
const advisorCards = (w) => $$(w, 'main .advisor-card');
const advisorCard = (w, id) => $(w, `main .advisor-card[data-advisor="${id}"]`);
const bookButton = (w, id) =>
  [...advisorCard(w, id).querySelectorAll('button')].find((b) => flat(b.textContent) === 'Maak een afspraak');
// Closed means: not in the DOM, or hidden.
const dialog = (w) => {
  const el = $(w, '.appointment');
  return el && !el.closest('[hidden]') ? el : null;
};
const click = (w, text) => {
  const button = [...dialog(w).querySelectorAll('button')].find((b) => !b.closest('[hidden]') && flat(b.textContent) === text);
  expect(button, `button "${text}"`).toBeTruthy();
  button.click();
};
const radios = (w, name) => [...dialog(w).querySelectorAll(`input[type="radio"][name="${name}"]`)];
const labelOf = (input) => flat(input.labels[0]?.textContent);
const book = (w, id) => {
  const button = bookButton(w, id);
  button.focus();
  button.click();
  expect(dialog(w), 'appointment dialog').not.toBeNull();
  return button;
};
const confirm = (w, consent) => {
  click(w, 'Volgende');
  if (consent) radios(w, 'delen').find((r) => labelOf(r) === consent).click();
  click(w, 'Bevestig afspraak');
  return flat(dialog(w).textContent);
};

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe('the page winkel.html', () => {
  it('has one heading "Praat met jouw winkel" and no "komt binnenkort"', () => {
    const w = windowFor();
    expect($$(w, 'h1').map((h) => flat(h.textContent))).toEqual(['Praat met jouw winkel']);
    expect($(w, 'main').textContent).not.toMatch(/komt binnenkort/i);
  });

  it('loads its script as a module for main[data-page="winkel"]', () => {
    const w = windowFor();
    expect($(w, 'main#inhoud[data-page="winkel"]')).not.toBeNull();
    expect($(w, 'script[type="module"][src="js/winkel-page.js"]')).not.toBeNull();
  });

  it('the script starts by itself with data/mockdata.json', async () => {
    const w = windowFor();
    const files = { 'data/mockdata.json': data, 'data/stores.json': stores, 'data/partners.json': [] };
    const fetchMock = vi.fn(async (url) => ({ ok: true, json: async () => files[url] }));
    vi.stubGlobal('window', w);
    vi.stubGlobal('document', w.document);
    vi.stubGlobal('localStorage', w.localStorage);
    vi.stubGlobal('fetch', fetchMock);
    vi.resetModules();
    await load('winkel-page.js');
    await vi.waitFor(() => expect(advisorCards(w)).toHaveLength(3));
    expect(fetchMock).toHaveBeenCalledWith('data/mockdata.json');
  });

  it('shows no HUBO Vision block and no "nu open"', async () => {
    const w = await open();
    expect($(w, 'main').textContent).not.toMatch(/HUBO Vision|nu open/i);
    expect(advisorCards(w)).toHaveLength(3);
  });
});

describe('the store choice', () => {
  it('lists your store and the closest ones as choice buttons', async () => {
    const w = await open();
    expect($$(w, 'main ul.store-list button')).toHaveLength(4);
  });

  it.each(data.stores)('TC-04.1.a: choosing $name shows its address and opening hours', async (store) => {
    const w = await open();
    const real = stores.find((s) => s.id === store.id);
    const other = data.stores.find((s) => s.id !== store.id);
    chooseStore(w, other.id);
    chooseStore(w, store.id);
    for (const text of [real.street, real.postalCode, real.city]) expect(storeCard(w)).toContain(text);
    expect(storeCard(w)).toContain(real.hours.za[1].replace(':', 'u'));
    expect(storeCard(w)).not.toContain(stores.find((s) => s.id === other.id).street);
  });

  it.each([
    [undefined, 'wilrijk'],
    ['emma', 'wilrijk'],
    ['jeroen', 'wilrijk'],
    ['karim', 'wilrijk'],
  ])('with profile %s the default store %s is chosen at the start (decision Ilian 20 dec)', async (profile, id) => {
    const w = await open({ profile });
    expect(chosenStore(w)).toBe(id);
    expect(storeCard(w)).toContain(stores.find((s) => s.id === id).street);
  });
});

describe('the advisors', () => {
  it.each(data.advisors)('TC-04.1.b: $name has a photo with alt text, expertise and an appointment button', async (advisor) => {
    const w = await open();
    const card = advisorCard(w, advisor.id);
    const img = card?.querySelector('img');
    expect(img?.getAttribute('src')).toBe(advisor.image.src);
    expect(img?.getAttribute('alt')).toBe(advisor.image.alt);
    expect(flat(card.textContent)).toContain(advisor.name);
    expect(flat(card.textContent)).toContain(advisor.expertise);
    expect(bookButton(w, advisor.id)).toBeTruthy();
  });

  it.each([
    ['emma', 'a1'],
    ['jeroen', 'a2'],
    ['karim', 'a3'],
  ])('TC-04.1.d: with profile %s only advisor %s is recommended, and stands first', async (profile, id) => {
    const w = await open({ profile });
    expect(advisorCards(w)).toHaveLength(3);
    expect(advisorCards(w)[0].dataset.advisor).toBe(id);
    const recommended = advisorCards(w).filter((c) => c.textContent.includes('Aanbevolen voor jouw klus'));
    expect(recommended.map((c) => c.dataset.advisor)).toEqual([id]);
  });

  it('without a profile no advisor is recommended', async () => {
    const w = await open();
    expect(advisorCards(w)).toHaveLength(3);
    expect($(w, 'main').textContent).not.toContain('Aanbevolen voor jouw klus');
  });

  it('switching profile in the header moves the recommendation along; the store stays the default', async () => {
    const w = await open({ profile: 'emma' });
    $(w, 'header button[data-profile="karim"]').click();
    expect(advisorCards(w)[0].dataset.advisor).toBe('a3');
    expect(advisorCards(w)[0].textContent).toContain('Aanbevolen voor jouw klus');
    expect(chosenStore(w)).toBe('wilrijk');
  });
});

describe('making an appointment', () => {
  it('no appointment window is open at the start', async () => {
    const w = await open();
    expect(advisorCards(w)).toHaveLength(3);
    expect(dialog(w)).toBeNull();
  });

  it('opens a labelled modal dialog with the focus inside it', async () => {
    const w = await open();
    book(w, 'a1');
    const el = dialog(w);
    expect(el.getAttribute('role')).toBe('dialog');
    expect(el.getAttribute('aria-modal')).toBe('true');
    const label = w.document.getElementById(el.getAttribute('aria-labelledby'));
    expect(flat(label?.textContent)).not.toBe('');
    expect(el.contains(w.document.activeElement)).toBe(true);
  });

  // Changed 23 Dec (decision Ilian): the appointment is in your own store, not in the store of the advisor.
  it('the appointment is in the store you chose, whoever the advisor is', async () => {
    const w = await open();
    w.localStorage.setItem('hubo-winkel:gast', 'aalst');
    for (const id of ['a1', 'a3']) {
      book(w, id);
      expect(flat(dialog(w).textContent)).toContain('HUBO Aalst');
      click(w, 'Annuleren');
    }
  });

  it('step 1 offers days and hours, with the first of each already chosen', async () => {
    const w = await open();
    book(w, 'a1');
    for (const name of ['dag', 'uur']) {
      const options = radios(w, name);
      expect(options.length, name).toBeGreaterThan(1);
      expect(options.map((r) => r.checked), name).toEqual(options.map((_, i) => i === 0));
    }
  });

  it.each([
    ['2026-12-23', '25 december', new Date(2026, 11, 23, 12)],
    ['2026-12-30', '1 januari', new Date(2026, 11, 30, 12)],
  ])('on %s it offers three days, and never %s', async (_today, holiday, today) => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(today);
    const w = await open();
    book(w, 'a1');
    const days = radios(w, 'dag').map(labelOf);
    expect(new Set(days).size).toBe(3);
    expect(days.filter((day) => new RegExp(`\\b${holiday}\\b`).test(day))).toEqual([]);
  });

  // Added 23 Dec: some stores only open at 13:00 on Monday; a store without known hours keeps the usual days.
  it('only offers days on which the chosen store is open at every hour in the list', async () => {
    const { appointmentDays } = await load('appointment.js');
    const KEYS = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'];
    for (const store of stores) {
      const days = appointmentDays(store, new Date(2026, 11, 23, 12));
      expect(days, store.id).toHaveLength(3);
      for (const day of days) {
        const [from, to] = store.hours?.[KEYS[day.getDay()]] ?? [];
        if (from) expect(from <= '10:00' && to > '16:30', `${store.id} ${day}`).toBe(true);
      }
    }
  });
  it('skips Monday in Izegem, which opens at 13:00 then', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 23, 12));
    const w = await open();
    w.localStorage.setItem('hubo-winkel:gast', 'izegem');
    book(w, 'a1');
    expect(radios(w, 'dag').map(labelOf)).toEqual(['donderdag 24 december', 'zaterdag 26 december', 'dinsdag 29 december']);
  });

  it('step 2 asks about sharing the plan, with "Nee, alleen de afspraak" as the default', async () => {
    const w = await open();
    book(w, 'a1');
    click(w, 'Volgende');
    const options = radios(w, 'delen');
    expect(options.map(labelOf).sort()).toEqual(['Ja, deel mijn plan', 'Nee, alleen de afspraak']);
    expect(labelOf(options.find((r) => r.checked))).toBe('Nee, alleen de afspraak');
  });

  it('"Terug" goes back to choosing a day and hour', async () => {
    const w = await open();
    book(w, 'a1');
    click(w, 'Volgende');
    click(w, 'Terug');
    const next = [...dialog(w).querySelectorAll('button')].filter((b) => !b.closest('[hidden]') && flat(b.textContent) === 'Volgende');
    expect(next).toHaveLength(1);
  });

  it('TC-04.1.c: confirming shows a confirmation with the chosen day, hour and advisor', async () => {
    const w = await open();
    book(w, 'a1');
    const day = radios(w, 'dag')[1];
    const hour = radios(w, 'uur')[1];
    day.click();
    hour.click();
    const chosen = [labelOf(day), labelOf(hour)];
    const text = confirm(w);
    expect(text).toMatch(/afspraak staat klaar/i);
    for (const part of [...chosen, 'Sofie']) expect(text).toContain(part);
  });

  it('TC-04.1.e: with "Nee, alleen de afspraak" the confirmation says the plan is not shared', async () => {
    const w = await open();
    book(w, 'a1');
    const text = confirm(w, 'Nee, alleen de afspraak');
    expect(text).toContain('Je klusplan is niet gedeeld');
    expect(text).not.toContain('Je klusplan is gedeeld');
  });

  it('with "Ja, deel mijn plan" the confirmation says the plan is shared', async () => {
    const w = await open();
    book(w, 'a1');
    const text = confirm(w, 'Ja, deel mijn plan');
    expect(text).toContain('Je klusplan is gedeeld');
    expect(text).not.toContain('niet gedeeld');
  });

  it('"Sluiten" closes the window after the confirmation', async () => {
    const w = await open();
    book(w, 'a1');
    confirm(w);
    click(w, 'Sluiten');
    expect(dialog(w)).toBeNull();
  });

  it('TC-04.1.f: Escape closes the window and puts the focus back on the button that opened it', async () => {
    const w = await open();
    const button = book(w, 'a2');
    w.document.activeElement.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    expect(dialog(w)).toBeNull();
    expect(w.document.activeElement).toBe(button);
  });

  // Changed: US-01.9, a click on the background now closes the window, so here the focus is lost without a click.
  it('Escape also closes the window when the focus is on the page', async () => {
    const w = await open();
    const button = book(w, 'a2');
    w.document.activeElement.blur();
    expect(w.document.activeElement).toBe(w.document.body);
    w.document.body.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    expect(dialog(w)).toBeNull();
    expect(w.document.activeElement).toBe(button);
  });

  it('nothing is written to storage, also not after confirming with sharing', async () => {
    const storage = { getItem: () => null, setItem: vi.fn(), removeItem: vi.fn() };
    const w = await open({ storage });
    book(w, 'a1');
    confirm(w, 'Ja, deel mijn plan');
    expect(storage.setItem).not.toHaveBeenCalled();
    expect(storage.removeItem).not.toHaveBeenCalled();
  });
});

describe('the layout', () => {
  it('puts the advisors in columns from 48em', () => {
    const css = read('css/styles.css');
    const blocks = css.split(/@media/).filter((b) => /^\s*\(min-width:\s*48em\)/.test(b));
    expect(blocks.some((b) => /\.advisor-grid[^{}]*\{[^}]*grid-template-columns/.test(b))).toBe(true);
  });
});

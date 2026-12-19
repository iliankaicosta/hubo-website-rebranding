// Ronde 6 (T5), US-01.9: pop-ups close on a click outside the panel.
// Agreed interface: src/js/dismiss-outside.js exports closeOnOutsideClick({ panel, opener, onClose }) -> stop().
// While a pop-up is open, an element with class "popup-scrim" is in the document; it is removed when it closes.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const root = process.cwd();
const htmlOf = (file) => readFileSync(resolve(root, 'src', file), 'utf8');
const data = JSON.parse(htmlOf('data/mockdata.json'));
const load = (file) => import(/* @vite-ignore */ resolve(root, 'src/js', file));
const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const $ = (w, sel) => w.document.querySelector(sel);
const $$ = (w, sel) => [...w.document.querySelectorAll(sel)];
const escape = (w) => w.document.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

describe('TC-01.9.a/b: closeOnOutsideClick (the shared helper)', () => {
  function setup() {
    const w = new JSDOM('<body><button id="o">open</button><div id="p"><button id="in">in</button></div><p id="out">out</p></body>').window;
    let closed = 0;
    return { w, count: () => closed, onClose: () => { closed += 1; }, panel: w.document.getElementById('p'), opener: w.document.getElementById('o') };
  }
  it('calls onClose for a click outside the panel', async () => {
    const { closeOnOutsideClick } = await load('dismiss-outside.js');
    const s = setup();
    closeOnOutsideClick({ panel: s.panel, opener: s.opener, onClose: s.onClose });
    s.w.document.getElementById('out').click();
    expect(s.count()).toBe(1);
  });
  it('ignores clicks inside the panel and on the opener', async () => {
    const { closeOnOutsideClick } = await load('dismiss-outside.js');
    const s = setup();
    closeOnOutsideClick({ panel: s.panel, opener: s.opener, onClose: s.onClose });
    s.w.document.getElementById('in').click();
    s.panel.click();
    s.opener.click();
    expect(s.count()).toBe(0);
  });
  it('stops listening after the returned stop function is called', async () => {
    const { closeOnOutsideClick } = await load('dismiss-outside.js');
    const s = setup();
    const stop = closeOnOutsideClick({ panel: s.panel, opener: s.opener, onClose: s.onClose });
    expect(typeof stop).toBe('function');
    stop();
    s.w.document.getElementById('out').click();
    expect(s.count()).toBe(0);
  });
});

describe('the advisor pop-up', () => {
  async function open() {
    const search = '?project=muur-schilderen';
    const w = new JSDOM(htmlOf('klusplanner.html'), { url: 'http://localhost/klusplanner.html' + search }).window;
    (await load('planner.js')).initPlanner({ document: w.document, data, search });
    $(w, 'button.advisor-fab').click();
    return w;
  }
  it('TC-01.9.a: has a scrim, and closes on a click on the scrim or elsewhere outside', async () => {
    const w = await open();
    expect($(w, 'div.advisor-popup')).not.toBeNull();
    expect($(w, '.popup-scrim'), '.popup-scrim').not.toBeNull();
    $(w, '.popup-scrim').click();
    expect($(w, 'div.advisor-popup')).toBeNull();
    expect($(w, '.popup-scrim')).toBeNull();
    $(w, 'button.advisor-fab').click();
    w.document.querySelector('main').click();
    expect($(w, 'div.advisor-popup')).toBeNull();
  });
  it('TC-01.9.b: stays open for a click inside it', async () => {
    const w = await open();
    $(w, 'div.advisor-popup').click();
    $(w, 'div.advisor-popup .advisor-popup-text').click();
    expect($(w, 'div.advisor-popup')).not.toBeNull();
  });
  it('TC-01.9.b: the fab still toggles it (one click closes, not close-and-reopen)', async () => {
    const w = await open();
    $(w, 'button.advisor-fab').click();
    expect($(w, 'div.advisor-popup')).toBeNull();
  });
  it('TC-01.9.c: Escape closes it and puts the focus on the fab', async () => {
    const w = await open();
    escape(w);
    expect($(w, 'div.advisor-popup')).toBeNull();
    expect(w.document.activeElement).toBe($(w, 'button.advisor-fab'));
  });
});

describe('the store panel in the header', () => {
  async function open() {
    const w = new JSDOM(htmlOf('index.html'), { url: 'http://localhost/index.html' }).window;
    (await load('store-menu.js')).initStoreMenu(w.document, w.localStorage, data);
    $(w, '.store-toggle').click();
    return w;
  }
  it('TC-01.9.a: has a scrim, and closes on a click on the scrim or elsewhere outside', async () => {
    const w = await open();
    expect($(w, '#store-panel').classList.contains('is-open')).toBe(true);
    expect($(w, '.popup-scrim'), '.popup-scrim').not.toBeNull();
    $(w, '.popup-scrim').click();
    expect($(w, '#store-panel').classList.contains('is-open')).toBe(false);
    expect($(w, '.popup-scrim')).toBeNull();
    $(w, '.store-toggle').click();
    w.document.querySelector('main').click();
    expect($(w, '#store-panel').classList.contains('is-open')).toBe(false);
  });
  it('TC-01.9.b: stays open for a click inside it on text (not a link) and on the opener it toggles once', async () => {
    const w = await open();
    $(w, '#store-panel .store-title').click();
    expect($(w, '#store-panel').classList.contains('is-open')).toBe(true);
    $(w, '.store-toggle').click();
    expect($(w, '#store-panel').classList.contains('is-open')).toBe(false);
  });
  it('TC-01.9.c: Escape closes it and puts the focus on the opener', async () => {
    const w = await open();
    escape(w);
    expect($(w, '#store-panel').classList.contains('is-open')).toBe(false);
    expect(w.document.activeElement).toBe($(w, '.store-toggle'));
  });
});

describe('the appointment dialog', () => {
  async function open() {
    const w = new JSDOM(htmlOf('winkel.html'), { url: 'http://localhost/winkel.html' }).window;
    const { initWinkelPage } = await load('winkel-page.js');
    await initWinkelPage({ document: w.document, data, storage: w.localStorage, stores: [], partners: [] });
    const opener = $$(w, 'button').find((b) => flat(b.textContent) === 'Maak een afspraak');
    opener.click();
    return { w, opener };
  }
  it('TC-01.9.a: has a scrim, and closes on a click on the scrim or elsewhere outside', async () => {
    const { w, opener } = await open();
    expect($(w, '.appointment')).not.toBeNull();
    expect($(w, '.popup-scrim'), '.popup-scrim').not.toBeNull();
    $(w, '.popup-scrim').click();
    expect($(w, '.appointment')).toBeNull();
    expect($(w, '.popup-scrim')).toBeNull();
    expect(w.document.activeElement).toBe(opener);
    opener.click();
    w.document.body.click();
    expect($(w, '.appointment')).toBeNull();
  });
  it('TC-01.9.b: stays open for a click inside the dialog', async () => {
    const { w } = await open();
    $(w, '.appointment').click();
    $(w, '.appointment legend').click();
    expect($(w, '.appointment')).not.toBeNull();
  });
  it('TC-01.9.c: Escape closes it and puts the focus on the opener', async () => {
    const { w, opener } = await open();
    escape(w);
    expect($(w, '.appointment')).toBeNull();
    expect(w.document.activeElement).toBe(opener);
  });
});

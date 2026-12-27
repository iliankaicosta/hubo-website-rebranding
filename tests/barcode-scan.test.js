// 23 Dec: the real barcode scanner in the store (camera in the browser, Apple's reader in the iPhone app).
import { describe, it, expect, vi, afterEach } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const src = resolve(process.cwd(), 'src');
const read = (file) => readFileSync(resolve(src, file), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));
const load = (file) => import(/* @vite-ignore */ resolve(src, 'js', file));
const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const code = (id) => data.products.find((p) => p.id === id).barcode;
const name = (id) => data.products.find((p) => p.id === id).name;
const REAL = '4006381333931'; // a real product that is not in our list
const later = (ms = 0) => new Promise((done) => setTimeout(done, ms));

afterEach(() => vi.resetModules());

describe('barcode numbers', () => {
  it('reads EAN-13, EAN-8 and UPC-A, also typed with spaces', async () => {
    const { barcodeFrom } = await load('scan-logic.js');
    expect(barcodeFrom('5400900000110')).toBe('5400900000110');
    expect(barcodeFrom(' 5 400900 000110 ')).toBe('5400900000110');
    expect(barcodeFrom('96385074')).toBe('96385074');
    expect(barcodeFrom('036000291452')).toBe('0036000291452'); // American codes are EAN-13 with a zero in front
    for (const wrong of ['5400900000111', '96385075', '036000291453', '123', 'https://hubo.be', '', null]) expect(barcodeFrom(wrong), String(wrong)).toBeNull();
  });
});

// A window with a camera and a reader that sees these codes one after another.
function browser(seen, { fail, readyState = 4 } = {}) {
  const w = new JSDOM('<video></video>', { url: 'https://localhost/' }).window;
  const track = { stop: vi.fn(), getCapabilities: () => ({}), applyConstraints: vi.fn(async () => {}) };
  const video = w.document.querySelector('video');
  video.play = async () => {};
  Object.defineProperty(video, 'readyState', { get: () => readyState });
  Object.defineProperty(video, 'srcObject', { writable: true, value: null });
  Object.defineProperty(w.navigator, 'mediaDevices', { value: { getUserMedia: vi.fn(async () => {
    if (fail) throw Object.assign(new Error(fail), { name: fail });
    return { getTracks: () => [track], getVideoTracks: () => [track] };
  }) } });
  const codes = [...seen];
  w.BarcodeDetector = class {
    static async getSupportedFormats() { return ['ean_13', 'ean_8']; }
    async detect() { const next = codes.length > 1 ? codes.shift() : codes[0]; return next ? [{ rawValue: next }] : []; }
  };
  return { w, video, track };
}
const start = async (w, video) => {
  const { openReader } = await load('barcode-reader.js');
  const on = { onCode: vi.fn(), onCancel: vi.fn(), onProblem: vi.fn(), onReady: vi.fn() };
  return { ...on, stop: openReader(w, { video, interval: 1, ...on }) };
};

describe('the reader', () => {
  it('gives a code once and turns the camera off', async () => {
    const { w, video, track } = browser([code('p07')]);
    const { onCode, onReady } = await start(w, video);
    await vi.waitFor(() => expect(onCode).toHaveBeenCalledWith(code('p07')));
    await later(10);
    expect(onCode).toHaveBeenCalledTimes(1);
    expect(onReady).toHaveBeenCalledTimes(1);
    expect(track.stop).toHaveBeenCalled();
  });

  it('only trusts a code it sees twice in a row, and skips what is not a product code', async () => {
    const { w, video } = browser(['https://hubo.be', '96385074', code('p07')]);
    const { onCode } = await start(w, video);
    await vi.waitFor(() => expect(onCode).toHaveBeenCalled());
    expect(onCode.mock.calls).toEqual([[code('p07')]]);
  });

  it('stopping turns the camera off, also while it is still starting', async () => {
    const { w, video, track } = browser([]);
    const { stop, onCode, onProblem } = await start(w, video);
    stop();
    await vi.waitFor(() => expect(track.stop).toHaveBeenCalled());
    expect(onCode).not.toHaveBeenCalled();
    expect(onProblem).not.toHaveBeenCalled();
  });

  it('turns the camera off when you lock the phone or switch to another app', async () => {
    const { w, video, track } = browser([]);
    const { onReady, onCancel } = await start(w, video);
    await vi.waitFor(() => expect(onReady).toHaveBeenCalled());
    Object.defineProperty(w.document, 'hidden', { value: true });
    w.document.dispatchEvent(new w.Event('visibilitychange'));
    expect(track.stop).toHaveBeenCalled();
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it.each([['NotAllowedError', /sta ze toe/i], ['NotFoundError', /geen camera/i], ['OverconstrainedError', /lukt niet/i]])('explains %s', async (fail, message) => {
    const { w, video } = browser([], { fail });
    const { onProblem } = await start(w, video);
    await vi.waitFor(() => expect(onProblem).toHaveBeenCalledWith(expect.stringMatching(message)));
  });

  it('explains it when there is no camera at all', async () => {
    const w = new JSDOM('<video></video>').window;
    const { onProblem } = await start(w, w.document.querySelector('video'));
    await vi.waitFor(() => expect(onProblem).toHaveBeenCalledWith(expect.stringMatching(/geen camera/i)));
  });

  it("uses Apple's reader in the iPhone app", async () => {
    for (const [answer, check] of [
      [async () => code('p06'), (on) => expect(on.onCode).toHaveBeenCalledWith(code('p06'))],
      [async () => null, (on) => expect(on.onCancel).toHaveBeenCalled()],
      [async () => { throw new Error('Geen toestemming voor de camera.'); }, (on) => expect(on.onProblem).toHaveBeenCalledWith('Geen toestemming voor de camera.')],
    ]) {
      const { w, video } = browser([]);
      w.webkit = { messageHandlers: { huboBarcode: { postMessage: vi.fn(answer) } } };
      const on = await start(w, video);
      await vi.waitFor(() => check(on));
      expect(w.navigator.mediaDevices.getUserMedia).not.toHaveBeenCalled();
    }
  });

  it('brings its own reader for Safari, from our own site', () => {
    for (const file of ['ponyfill.js', 'zxing-exported.js', 'zxing_reader.wasm', 'LICENSE']) expect(existsSync(resolve(src, 'vendor/barcode', file)), file).toBe(true);
    expect(read('js/barcode-reader.js')).toMatch(/zxing_reader\.wasm/);
  });
});

// The store page with Jeroen's laminate job (p06, p07 and p08) and a reader we answer by hand.
async function store({ hash = '#route', storage } = {}) {
  const w = new JSDOM(read('in-de-winkel.html'), { url: `http://localhost/in-de-winkel.html${hash}` }).window;
  for (const [key, value] of Object.entries(storage ?? { 'hubo-profile': 'jeroen' })) w.localStorage.setItem(key, value);
  const stop = vi.fn();
  const reader = vi.fn(() => stop);
  const { initInStorePage } = await load('in-de-winkel.js');
  await initInStorePage({ document: w.document, data, storage: w.localStorage, reader });
  const all = (sel) => [...w.document.querySelectorAll(`main ${sel}`)].filter((el) => !el.closest('[hidden]'));
  const button = (text) => all('button').find((b) => flat(b.textContent) === text);
  return { w, reader, stop, all, button, text: (sel) => flat(all(sel)[0]?.textContent), sees: (barcode) => reader.mock.lastCall[1].onCode(barcode) };
}
const nextId = (s) => data.products.find((p) => s.text('.route-next').includes(p.name)).id;

describe('scanning in the store', () => {
  it('starts the camera with "Scan dit product" and with the tile "Scan een product"', async () => {
    const s = await store();
    expect(s.reader).not.toHaveBeenCalled();
    s.button('Scan dit product').click();
    expect(s.reader).toHaveBeenCalledTimes(1);
    expect(s.reader.mock.lastCall[1].video.tagName).toBe('VIDEO');
    expect((await store({ hash: '#scan' })).reader).toHaveBeenCalledTimes(1);
  });

  it('stops the camera on "Annuleer", on another screen and when the page goes away', async () => {
    const s = await store();
    s.button('Scan dit product').click();
    s.button('Annuleer').click();
    expect(s.stop).toHaveBeenCalledTimes(1);
    s.button('Scan dit product').click();
    s.w.location.hash = '';
    s.w.dispatchEvent(new s.w.Event('hashchange'));
    expect(s.stop).toHaveBeenCalledTimes(2);
    const t = await store({ hash: '#scan' });
    t.w.dispatchEvent(new t.w.Event('pagehide'));
    expect(t.stop).toHaveBeenCalledTimes(1);
  });

  it('a product further down the list is right too, and the current one stays next', async () => {
    const s = await store();
    const now = nextId(s);
    const other = ['p06', 'p07', 'p08'].filter((id) => id !== now).at(-1);
    s.button('Scan dit product').click();
    s.sees(code(other));
    expect(s.text('.route-added')).toContain(name(other));
    expect(JSON.parse(s.w.localStorage.getItem('hubo-kar:jeroen')).ids).toEqual([other]);
    expect(nextId(s)).toBe(now);
  });

  it('says so when the product is already in the cart', async () => {
    const s = await store();
    const now = nextId(s);
    for (let i = 0; i < 2; i += 1) {
      s.button('Scan dit product').click();
      s.sees(code(now));
    }
    expect(s.text('.scan-result[data-result="double"]')).toContain('Al in je mandje');
    expect(s.button('Ja, in mijn kar')).toBeUndefined();
  });

  it('a HUBO product that is not on the list is named, with its price', async () => {
    const s = await store();
    s.button('Scan dit product').click();
    s.sees(code('p01'));
    expect(s.text('.scan-result[data-result="wrong"]')).toContain(name('p01'));
    expect(s.text('.scan-result')).toContain('€ 54,95');
  });

  it('asks which product an unknown barcode is, and knows it the next time', async () => {
    const s = await store();
    const now = nextId(s);
    s.button('Scan dit product').click();
    s.sees(REAL);
    expect(s.text('.scan-result[data-result="unknown"]')).toContain(REAL);
    expect(s.button('Ja, in mijn kar')).toBeUndefined();
    const choices = s.all('[data-scan="choose"]').map((b) => flat(b.textContent));
    expect(choices).toHaveLength(3);
    s.all('[data-scan="choose"]').find((b) => flat(b.textContent) === name(now)).click();
    expect(s.text('.route-added')).toContain(name(now));
    expect(JSON.parse(s.w.localStorage.getItem('hubo-kar:jeroen')).ids).toEqual([now]);

    const again = await store({ hash: '#scan', storage: { ...s.w.localStorage } });
    again.sees(REAL);
    expect(again.text('.scan-result[data-result="double"]')).toContain(name(now));
    again.button('Dit is een ander product').click();
    expect(again.text('.scan-result[data-result="unknown"]')).toContain(REAL);
    expect(again.all('[data-scan="choose"]')).toHaveLength(3);
  });

  it('a wrong choice of your own can be put right at once', async () => {
    const s = await store();
    s.button('Scan dit product').click();
    s.sees(REAL);
    s.all('[data-scan="choose"]')[0].click();
    s.button('Dit is een ander product').click();
    expect(s.text('.scan-result[data-result="unknown"]')).toContain(REAL);
    expect(JSON.parse(s.w.localStorage.getItem('hubo-kar:jeroen')).ids).toEqual([]);
  });

  it('a barcode from our own list is never replaced by an own choice', async () => {
    const { productFor, rememberBarcode } = await load('own-barcodes.js');
    const { w } = await store();
    rememberBarcode(w.localStorage, code('p01'), 'p06');
    expect(productFor(w.localStorage, code('p01'), data.products)).toMatchObject({ product: { id: 'p01' }, own: false });
    w.localStorage.setItem('hubo-barcodes', '{broken');
    expect(productFor(w.localStorage, REAL, data.products).product).toBeNull();
  });

  it('takes the number typed by hand, and explains a wrong one', async () => {
    const s = await store({ hash: '#scan' });
    const input = s.w.document.querySelector('.scan-type input');
    const send = () => s.w.document.querySelector('.scan-type').dispatchEvent(new s.w.Event('submit', { bubbles: true, cancelable: true }));
    expect(input.inputMode ?? input.getAttribute('inputmode')).toBe('numeric');
    input.value = '5400900000111';
    send();
    expect(s.text('.scan-panel [role="status"]')).toMatch(/klopt niet/i);
    input.value = '5 400900 006969';
    send();
    expect(s.text('.route-added')).toContain(name('p06'));
    expect(s.stop).toHaveBeenCalled();
  });

  it('without a camera it says why', async () => {
    const s = await store({ hash: '#scan' });
    s.reader.mock.lastCall[1].onProblem('Er is geen camera gevonden.');
    expect(s.text('.scan-panel [role="status"]')).toBe('Er is geen camera gevonden.');
  });

  it('closing the reader without a barcode keeps the other ways at hand, with a button to scan again', async () => {
    const s = await store({ hash: '#scan' });
    expect(s.button('Scan opnieuw')).toBeUndefined();
    s.reader.mock.lastCall[1].onCancel();
    expect(s.text('.scan-panel [role="status"]')).toContain('De camera is uit.');
    s.button('Scan opnieuw').click();
    expect(s.reader).toHaveBeenCalledTimes(2);
    s.button('Annuleer').click();
    expect(s.text('.route-next')).not.toBe('');
  });

  it('after a visit to another page the panel says the camera is off', async () => {
    const s = await store({ hash: '#scan' });
    s.w.dispatchEvent(new s.w.Event('pagehide'));
    expect(s.stop).toHaveBeenCalledTimes(1);
    expect(s.text('.scan-panel [role="status"]')).toContain('De camera is uit.');
    expect(s.button('Scan opnieuw')).toBeDefined();
  });

  it('hides what is hidden, also a button with its own display', () => {
    expect(read('css/styles.css')).toMatch(/\.scan-panel \[hidden\] \{ display: none; \}/);
  });

  it('typing the number turns the camera off, so the screen does not change under your fingers', async () => {
    const s = await store({ hash: '#scan' });
    const input = s.w.document.querySelector('.scan-type input');
    input.focus();
    expect(s.stop).toHaveBeenCalledTimes(1);
    expect(s.w.document.activeElement).toBe(input);
    expect(s.button('Scan opnieuw')).toBeDefined();
  });

  it('ties the message about a wrong number to the field', async () => {
    const s = await store({ hash: '#scan' });
    const input = s.w.document.querySelector('.scan-type input');
    input.value = '12';
    s.w.document.querySelector('.scan-type').dispatchEvent(new s.w.Event('submit', { bubbles: true, cancelable: true }));
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(flat(s.w.document.getElementById(input.getAttribute('aria-describedby')).textContent)).toMatch(/klopt niet/);
  });

  it('shows one clear button at a time, and nothing of the route', async () => {
    const s = await store({ hash: '#scan' });
    const main = () => s.all('button.btn-primary').filter((b) => !b.closest('details:not([open])')).map((b) => flat(b.textContent));
    expect(main()).toEqual([]); // the camera is on: just aim
    s.reader.mock.lastCall[1].onProblem('Er is geen camera gevonden.');
    expect(main()).toEqual(['Scan opnieuw']);
    expect(s.w.document.querySelector('.scan-other').open).toBe(false);
    expect(s.text('.scan-other summary')).toBe('Typ het nummer');
    expect(s.all('.route-list, .store-map, .route-next')).toEqual([]);
    expect(s.text('.scan-target')).toContain(name(s.w.document.querySelector('.scan-target img').src.match(/p\d\d/)[0]));
  });

  it('after a wrong product the main button is to scan again', async () => {
    const s = await store({ hash: '#scan' });
    s.sees(code('p01'));
    expect(s.button('Scan opnieuw').className).toBe('btn-primary');
  });

  it('the example switch stays where you put it', async () => {
    const s = await store({ hash: '#scan' });
    s.all('[data-scan="wrong"]')[0].click();
    s.button('Voorbeeldscan').click();
    expect(s.text('.scan-result h2')).toBe('Klopt niet');
    s.button('Scan opnieuw').click();
    expect(s.all('[data-scan="wrong"]')[0].checked).toBe(true);
  });

  it('draws only a frame with a barcode, without photo or number', async () => {
    const s = await store({ hash: '#scan' });
    const view = s.w.document.querySelector('.scan-viewfinder');
    expect(view.querySelector('img')).toBeNull();
    expect(flat(view.textContent)).toBe('');
    expect(view.querySelector('.scan-frame .scan-bars')).not.toBeNull();
  });
});

describe('taking a scan back (review 25 Dec)', () => {
  const skip = (s) => s.button('Volgend product').click();
  const saved = (s) => JSON.parse(s.w.localStorage.getItem('hubo-kar:jeroen'));
  const order = async () => {
    const s = await store();
    return s.all('.route-list li').map((li) => ['p06', 'p07', 'p08'].find((id) => li.textContent.includes(name(id))));
  };
  const scanIt = (s, id) => {
    s.button('Scan dit product').click();
    s.sees(code(id));
  };

  it('after skipping, you go back to the product you were looking for', async () => {
    const [first, , third] = await order();
    const s = await store();
    skip(s);
    skip(s);
    scanIt(s, first);
    s.button('Haal er weer uit').click();
    expect(s.text('.route-next')).toContain(name(third));
    expect(saved(s).ids).toEqual([]);
  });

  it('can also be done later, by scanning the product again', async () => {
    const [first] = await order();
    const s = await store();
    scanIt(s, first);
    scanIt(s, first);
    expect(s.text('.scan-result h2')).toBe('Al in je mandje');
    s.button('Haal er weer uit').click();
    expect(saved(s).ids).toEqual([]);
    expect(s.text('.route-next')).toContain(name(first));
  });

  it('a barcode you linked wrongly takes the wrong product out, also later', async () => {
    const s = await store();
    s.button('Scan dit product').click();
    s.sees(REAL);
    s.all('[data-scan="choose"]')[0].click();
    s.button('Scan dit product').click();
    s.sees(REAL);
    s.button('Dit is een ander product').click();
    expect(s.text('.scan-result[data-result="unknown"]')).toContain(REAL);
    expect(saved(s).ids).toEqual([]);
  });

  it('looks at your list as it is now, also when you changed it in another tab', async () => {
    const s = await store();
    const { saveCart, loadCart } = await load('cart-store.js');
    saveCart(s.w.localStorage, { ids: ['tool:hobbymes'], total: 0 });
    s.w.dispatchEvent(new s.w.Event('hashchange'));
    s.button('Scan dit product').click();
    saveCart(s.w.localStorage, { ids: [], total: 0 });
    s.sees((await load('tools-list.js')).findTool('hobbymes').barcode);
    expect(s.text('.scan-result[data-result="wrong"]')).toContain('Hobbymes');
    expect(loadCart(s.w.localStorage).ids).toEqual([]);
  });

  it('shows the keyboard focus on the blue blocks', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/css/styles.css'), 'utf8');
    expect(css).toMatch(/\.route-added button:focus-visible, \.cart-live a:focus-visible \{ outline-color: var\(--color-white\); \}/);
  });
});

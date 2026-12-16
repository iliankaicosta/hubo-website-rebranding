// Ronde 4: camera barcode trial (US-05.3).
//
// Conventions (the build must follow these):
// - js/scan-logic.js exports isValidEan13(text) and findProductByBarcode(text, products) -> product | null.
// - js/scan-proef.js exports initScanProef({ document, data, mediaDevices, BarcodeDetector }).
//   A missing camera is mediaDevices: undefined; a missing reader is BarcodeDetector: null.
// - BarcodeDetector has the browser API: new BarcodeDetector(opts).detect(source) -> Promise<[{ rawValue }]>.
//   The photo input passes the chosen File to detect() (the browser API accepts a Blob).
// - Messages and results appear in one [role="status"] region that exists from the start.
import { describe, it, expect, vi } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const root = process.cwd();
const src = resolve(root, 'src');
const data = JSON.parse(readFileSync(resolve(src, 'data/mockdata.json'), 'utf8'));
const load = (file) => import(/* @vite-ignore */ resolve(src, 'js', file));
const html = () => readFileSync(resolve(src, 'scan-proef.html'), 'utf8');

// TC-05.3.a names 5412345678901, which is a typo: its check digit is wrong.
// We use a real barcode from mockdata.json instead.
const KNOWN = '5400900000110';
const UNKNOWN = '4006381333931'; // valid EAN-13, not in mockdata
const PRODUCT = 'Muurverf mat wit 10 L';

function detectorFor(...values) {
  const detect = vi.fn(async () => values.map((rawValue) => ({ rawValue, format: 'ean_13' })));
  class Detector {
    detect(source) {
      return detect(source);
    }
  }
  return { Detector, detect };
}
function camera() {
  const tracks = [{ stop: vi.fn() }, { stop: vi.fn() }];
  const stream = { getTracks: () => tracks, getVideoTracks: () => tracks };
  return { tracks, mediaDevices: { getUserMedia: vi.fn(async () => stream) } };
}
const failing = (name) => ({
  getUserMedia: vi.fn(async () => {
    throw Object.assign(new Error(name), { name });
  }),
});

async function open(options = {}) {
  // Spread, not default parameters: an explicit `mediaDevices: undefined` must mean "no camera".
  const { mediaDevices, BarcodeDetector } = { mediaDevices: camera().mediaDevices, BarcodeDetector: detectorFor().Detector, ...options };
  const w = new JSDOM(html(), { url: 'https://localhost/scan-proef.html' }).window;
  // jsdom has no media playback.
  w.HTMLMediaElement.prototype.play = async () => {};
  w.HTMLMediaElement.prototype.pause = () => {};
  Object.defineProperty(w.HTMLMediaElement.prototype, 'readyState', { get: () => 4 });
  const { initScanProef } = await load('scan-proef.js');
  initScanProef({ document: w.document, data, mediaDevices, BarcodeDetector });
  return w;
}
const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const btn = (w, name) => {
  const b = [...w.document.querySelectorAll('button')].find((x) => flat(x.textContent) === name);
  expect(b, `button "${name}"`).toBeTruthy();
  return b;
};
const status = (w) => {
  const region = w.document.querySelector('main [role="status"]');
  expect(region, '[role="status"]').not.toBeNull();
  expect(region.closest('[hidden]')).toBeNull();
  return flat(region.textContent);
};
const says = (w, pattern) => vi.waitFor(() => expect(status(w)).toMatch(pattern));
function expectAlternatives(w) {
  expect(btn(w, 'Voorbeeldscan').closest('[hidden]')).toBeNull();
  expect(btn(w, 'Voorbeeldscan').disabled).toBe(false);
  const input = w.document.querySelector('input[type="file"]');
  expect(input, 'photo input').not.toBeNull();
  expect(input.closest('[hidden]')).toBeNull();
}
function choosePhoto(w) {
  const input = w.document.querySelector('input[type="file"]');
  const file = new w.File(['x'], 'barcode.jpg', { type: 'image/jpeg' });
  Object.defineProperty(input, 'files', { configurable: true, value: [file] });
  input.dispatchEvent(new w.Event('change', { bubbles: true }));
  return file;
}

describe('scan logic', () => {
  it('accepts an EAN-13 with a correct check digit', async () => {
    const { isValidEan13 } = await load('scan-logic.js');
    expect(isValidEan13(KNOWN)).toBe(true);
    expect(isValidEan13(UNKNOWN)).toBe(true);
  });

  it('rejects an EAN-13 with a wrong check digit, a wrong length or letters', async () => {
    const { isValidEan13 } = await load('scan-logic.js');
    for (const text of ['5400900000111', '540090000011', '54009000001100', '54009000001a0', '']) {
      expect(isValidEan13(text), text).toBe(false);
    }
  });

  it('finds the mock product that belongs to a barcode (TC-05.3.a)', async () => {
    const { findProductByBarcode } = await load('scan-logic.js');
    expect(findProductByBarcode(KNOWN, data.products)?.name).toBe(PRODUCT);
  });

  it('finds nothing for an unknown barcode (TC-05.3.c)', async () => {
    const { findProductByBarcode } = await load('scan-logic.js');
    expect(findProductByBarcode(UNKNOWN, data.products)).toBeNull();
  });

  it('finds nothing for a barcode with a wrong check digit, even if it is in the list', async () => {
    const { findProductByBarcode } = await load('scan-logic.js');
    expect(findProductByBarcode('5400900000111', [{ name: 'Fout', barcode: '5400900000111' }])).toBeNull();
  });
});

describe('the trial page', () => {
  it('is a Dutch page with the house style', () => {
    const doc = new JSDOM(html()).window.document;
    expect(doc.documentElement.lang).toBe('nl');
    expect(doc.querySelector('link[rel="stylesheet"][href="css/styles.css"]')).not.toBeNull();
  });

  it('loads the scan script', () => {
    const doc = new JSDOM(html()).window.document;
    expect(doc.querySelector('script[type="module"][src="js/scan-proef.js"]')).not.toBeNull();
  });

  it('is not linked from any other page', () => {
    html();
    for (const file of readdirSync(src).filter((f) => f.endsWith('.html') && f !== 'scan-proef.html')) {
      expect(readFileSync(resolve(src, file), 'utf8'), file).not.toContain('scan-proef');
    }
  });

  it('does not ask for the camera before the visitor clicks', async () => {
    const { mediaDevices } = camera();
    const w = await open({ mediaDevices });
    btn(w, 'Start camera');
    expect(mediaDevices.getUserMedia).not.toHaveBeenCalled();
  });

  it('asks for the camera, without sound, when the visitor clicks "Start camera"', async () => {
    const { mediaDevices } = camera();
    const w = await open({ mediaDevices });
    btn(w, 'Start camera').click();
    await vi.waitFor(() => expect(mediaDevices.getUserMedia).toHaveBeenCalledTimes(1));
    const [constraints] = mediaDevices.getUserMedia.mock.calls[0];
    expect(constraints.video).toBeTruthy();
    expect(constraints.audio).toBeFalsy();
  });
});

describe('scanning with the camera', () => {
  it('shows the name of the product whose barcode is read', async () => {
    const w = await open({ BarcodeDetector: detectorFor(KNOWN).Detector });
    btn(w, 'Start camera').click();
    await says(w, new RegExp(PRODUCT));
  });

  it('shows a product name as text, never as HTML', async () => {
    const original = data.products[0].name;
    data.products[0].name = '<img src=x> Verf';
    try {
      const w = await open({ BarcodeDetector: detectorFor(KNOWN).Detector });
      btn(w, 'Start camera').click();
      await says(w, /<img src=x> Verf/);
      expect(w.document.querySelector('[role="status"] img')).toBeNull();
    } finally {
      data.products[0].name = original;
    }
  });

  it('says "Product niet gevonden" for a valid barcode we do not know (TC-05.3.c)', async () => {
    const w = await open({ BarcodeDetector: detectorFor(UNKNOWN).Detector });
    btn(w, 'Start camera').click();
    await says(w, /Product niet gevonden/);
  });

  it('turns the camera off after a barcode is read', async () => {
    const { mediaDevices, tracks } = camera();
    const w = await open({ mediaDevices, BarcodeDetector: detectorFor(KNOWN).Detector });
    btn(w, 'Start camera').click();
    await vi.waitFor(() => tracks.forEach((t) => expect(t.stop).toHaveBeenCalled()));
  });

  it('turns the camera off when the visitor clicks "Stop"', async () => {
    const { mediaDevices, tracks } = camera();
    const { Detector, detect } = detectorFor();
    const w = await open({ mediaDevices, BarcodeDetector: Detector });
    btn(w, 'Start camera').click();
    await vi.waitFor(() => expect(detect).toHaveBeenCalled());
    tracks.forEach((t) => expect(t.stop).not.toHaveBeenCalled());
    btn(w, 'Stop').click();
    tracks.forEach((t) => expect(t.stop).toHaveBeenCalled());
  });
});

describe('when scanning is not possible', () => {
  it('explains that there is no camera and offers the alternatives (TC-05.3.b)', async () => {
    const w = await open({ mediaDevices: undefined });
    btn(w, 'Start camera').click();
    await says(w, /geen camera/i);
    expectAlternatives(w);
  });

  it('explains it too when the device reports no camera', async () => {
    const w = await open({ mediaDevices: failing('NotFoundError') });
    btn(w, 'Start camera').click();
    await says(w, /geen camera/i);
    expectAlternatives(w);
  });

  it('explains that permission was denied and offers the alternatives', async () => {
    const w = await open({ mediaDevices: failing('NotAllowedError') });
    btn(w, 'Start camera').click();
    await says(w, /geen toestemming/i);
    expectAlternatives(w);
  });

  it('explains that this browser cannot read barcodes, without asking for the camera', async () => {
    const { mediaDevices } = camera();
    const w = await open({ mediaDevices, BarcodeDetector: null });
    btn(w, 'Start camera').click();
    await says(w, /browser.*(geen|niet).*barcode/i);
    expect(mediaDevices.getUserMedia).not.toHaveBeenCalled();
    expectAlternatives(w);
  });
});

describe('the alternatives', () => {
  it('"Voorbeeldscan" shows a product from the mockdata without camera or reader', async () => {
    const w = await open({ mediaDevices: undefined, BarcodeDetector: null });
    btn(w, 'Voorbeeldscan').click();
    await vi.waitFor(() => expect(data.products.some((p) => status(w).includes(p.name))).toBe(true));
  });

  it('offers a labelled photo input for images', async () => {
    const w = await open();
    const input = w.document.querySelector('input[type="file"]');
    expect(input, 'photo input').not.toBeNull();
    expect(input.getAttribute('accept')).toBe('image/*');
    expect(flat([...input.labels].map((l) => l.textContent).join(' '))).toMatch(/foto/i);
  });

  it('reads the barcode from a chosen photo with the same reader', async () => {
    const { Detector, detect } = detectorFor(KNOWN);
    const w = await open({ mediaDevices: undefined, BarcodeDetector: Detector });
    const file = choosePhoto(w);
    await says(w, new RegExp(PRODUCT));
    expect(detect).toHaveBeenCalledWith(file);
  });

  it('explains that a photo cannot be read when this browser has no reader', async () => {
    const w = await open({ BarcodeDetector: null });
    choosePhoto(w);
    await says(w, /browser.*(geen|niet).*barcode/i);
  });
});

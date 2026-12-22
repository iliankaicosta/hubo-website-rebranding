// Camera barcode trial (US-05.3).
import { findProductByBarcode, isValidEan13 } from './scan-logic.js';
import { showPage } from './show-page.js';

const ALTERNATIVES = 'Kies een foto of probeer de voorbeeldscan.';
const NO_READER = `Deze browser kan geen barcodes lezen. Probeer de voorbeeldscan.`;
const SCAN_INTERVAL_MS = 250;

export function initScanProef({ document, data, mediaDevices, BarcodeDetector }) {
  const main = document.getElementById('inhoud');
  const video = main.querySelector('video');
  const start = main.querySelector('[data-scan="start"]');
  const stop = main.querySelector('[data-scan="stop"]');
  const photo = main.querySelector('input[type="file"]');
  const status = main.querySelector('[role="status"]');
  // Every start or stop begins a new session, so late answers of an older one are ignored.
  let session = 0;
  let stream = null;

  const say = (text) => { status.textContent = text; };
  const newReader = () => new BarcodeDetector({ formats: ['ean_13'] });
  const firstEan = (codes) => codes.map((code) => code.rawValue).find(isValidEan13);
  const show = (barcode) => {
    const product = findProductByBarcode(barcode, data.products);
    say(product ? `Gevonden: ${product.name}` : 'Product niet gevonden');
  };

  function stopCamera() {
    session += 1;
    stream?.getTracks().forEach((track) => track.stop());
    stream = null;
    video.srcObject = null;
    video.hidden = stop.hidden = true;
    start.disabled = false;
  }

  async function scan() {
    if (!BarcodeDetector) return say(NO_READER);
    if (!mediaDevices?.getUserMedia) return say(`Er is geen camera beschikbaar. ${ALTERNATIVES}`);
    stopCamera();
    const current = session;
    start.disabled = true;
    say('Camera start...');
    try {
      const opened = await mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      if (current !== session) return opened.getTracks().forEach((track) => track.stop());
      stream = opened;
      video.srcObject = stream;
      video.hidden = stop.hidden = false;
      await video.play();
      say('Richt de camera op de barcode.');
      const reader = newReader();
      while (current === session) {
        const barcode = video.readyState >= 2 ? firstEan(await reader.detect(video)) : null;
        if (current !== session) return;
        if (barcode) {
          stopCamera();
          return show(barcode);
        }
        await new Promise((done) => setTimeout(done, SCAN_INTERVAL_MS));
      }
    } catch (error) {
      if (current !== session) return;
      stopCamera();
      if (error.name === 'NotAllowedError') say(`Je gaf geen toestemming voor de camera. ${ALTERNATIVES}`);
      else if (error.name === 'NotFoundError') say(`Er is geen camera gevonden: geen camera op dit toestel. ${ALTERNATIVES}`);
      else say(`Scannen met de camera lukt niet. ${ALTERNATIVES}`);
    }
  }

  async function readPhoto() {
    const file = photo.files[0];
    if (!file) return;
    stopCamera();
    if (!BarcodeDetector) return say(NO_READER);
    const current = session;
    try {
      const barcode = firstEan(await newReader().detect(file));
      if (current !== session) return;
      if (barcode) show(barcode);
      else say('Geen barcode gevonden op deze foto. Probeer een scherpere foto.');
    } catch {
      if (current === session) say('Deze foto kan niet gelezen worden. Probeer een andere foto of de voorbeeldscan.');
    }
  }

  start.addEventListener('click', scan);
  stop.addEventListener('click', () => {
    stopCamera();
    say('Camera gestopt.');
  });
  photo.addEventListener('change', readPhoto);
  main.querySelector('[data-scan="example"]').addEventListener('click', () => {
    stopCamera();
    show(data.products.find((product) => isValidEan13(product.barcode))?.barcode);
  });
  document.defaultView?.addEventListener('pagehide', stopCamera);
}

if (typeof document !== 'undefined' && typeof fetch === 'function' && document.querySelector('main#inhoud[data-page="scan-proef"]')) {
  fetch('data/mockdata.json')
    .then((response) => {
      if (!response.ok) throw new Error(response.status);
      return response.json();
    })
    .then((data) => initScanProef({
      document,
      data,
      mediaDevices: navigator.mediaDevices,
      BarcodeDetector: window.BarcodeDetector ?? null,
    }))
    .catch(() => {
      document.querySelector('main#inhoud [role="status"]').textContent = 'De proef kan nu niet laden. Probeer het later opnieuw.';
    })
    .finally(() => showPage(document));
}

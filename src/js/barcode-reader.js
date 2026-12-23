// Reads a barcode: with Apple's reader in the iPhone app (ios/HuboScan), else with the camera in the browser.
import { barcodeFrom } from './scan-logic.js';

const FORMATS = ['ean_13', 'ean_8', 'upc_a'];

const problemText = (error) => ({
  NotAllowedError: 'De camera mag nog niet aan. Sta ze toe in je browser en scan opnieuw.',
  NotFoundError: 'Er is geen camera gevonden.',
})[error?.name] ?? 'Scannen met de camera lukt niet.';

// The reader of the browser itself, or ours (1 MB, only fetched when needed): Safari has none.
export async function findDetector(win) {
  try {
    const formats = await win.BarcodeDetector.getSupportedFormats();
    if (formats.includes('ean_13')) return new win.BarcodeDetector({ formats: FORMATS.filter((format) => formats.includes(format)) });
  } catch { /* no reader in this browser */ }
  const { BarcodeDetector, prepareZXingModule } = await import('../vendor/barcode/ponyfill.js');
  prepareZXingModule({ overrides: { locateFile: () => new URL('../vendor/barcode/zxing_reader.wasm', import.meta.url).href } });
  return new BarcodeDetector({ formats: FORMATS });
}

// Calls one of onCode(code), onCancel() or onProblem(text), once. Returns a function that stops the reader.
export function openReader(win, { video, onCode, onCancel, onProblem, onReady = () => {}, interval = 100 }) {
  let open = true;
  let stream = null;
  const leave = () => { if (win.document.hidden) end(onCancel); }; // phone locked or another app: the picture would freeze
  function stop() {
    open = false;
    win.document.removeEventListener('visibilitychange', leave);
    stream?.getTracks().forEach((track) => track.stop());
    stream = null;
    if (video.srcObject) video.srcObject = null;
  }
  const end = (tell, ...values) => {
    if (!open) return;
    stop();
    tell(...values);
  };

  const app = win.webkit?.messageHandlers?.huboBarcode;
  if (app) {
    app.postMessage(null).then(
      (text) => { const code = barcodeFrom(text); if (code) end(onCode, code); else end(onCancel); },
      (error) => end(onProblem, error?.message || problemText()),
    );
    return stop;
  }

  async function camera() {
    if (!win.navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error(), { name: 'NotFoundError' });
    const opened = await win.navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false,
    });
    stream = opened;
    if (!open) return stop();
    // An iPhone is not sharp close by: with 2x zoom you can keep some distance.
    const [track] = opened.getVideoTracks();
    if (track.getCapabilities?.().zoom?.max >= 2) await track.applyConstraints({ advanced: [{ zoom: 2 }] }).catch(() => {});
    if (!open) return;
    video.srcObject = opened;
    await video.play();
    const detector = await findDetector(win);
    if (!open) return;
    onReady();
    let before = null;
    while (open) {
      const seen = video.readyState >= 2 ? (await detector.detect(video)).map((found) => barcodeFrom(found.rawValue)).find(Boolean) ?? null : null;
      if (seen && seen === before) return end(onCode, seen); // twice the same: no misreading
      before = seen;
      await new Promise((done) => setTimeout(done, interval));
    }
  }
  win.document.addEventListener('visibilitychange', leave);
  camera().catch((error) => end(onProblem, problemText(error)));
  return stop;
}

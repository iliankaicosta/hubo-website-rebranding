// Decision Ilian, 23 Dec: inside the iPhone app "Scan mijn kamer" is a real scan; in a browser it stays the demo.
import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';
import { initPlanner } from '../src/js/planner.js';
import { L_SCAN } from './l-scan.js';

const read = (file) => readFileSync(resolve(process.cwd(), 'src', file), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));
const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const lRoom = { width: 5, length: 4, wall: 5, height: 2.5, area: 17, rectangle: false };
const withSofa = { ...L_SCAN, objects: [{ kind: 'sofa', form: '', x: 1.5, y: 2, turn: 0, width: 1.9, depth: 0.9, height: 0.8, bottom: 0 }] };
const button = (w, name) => [...w.document.querySelectorAll('button')].find((b) => flat(b.textContent) === name);

async function scan(answer, project = 'muur-schilderen') {
  const search = `?project=${project}`;
  const w = new JSDOM(read('klusplanner.html'), { url: `http://localhost/klusplanner.html${search}` }).window;
  const postMessage = vi.fn(answer);
  w.webkit = { messageHandlers: { huboScan: { postMessage } } };
  initPlanner({ document: w.document, data, search });
  button(w, 'Volgende').click();
  button(w, 'Scan mijn kamer').click();
  const during = { disabled: w.document.querySelector('.room-scan').disabled, demo: w.document.querySelector('figure.room-panel').hasAttribute('data-scanning') };
  await new Promise((r) => setTimeout(r, 0));
  const value = (id) => w.document.getElementById(id)?.value;
  return { w, postMessage, during, value, status: flat(w.document.querySelector('.room-status').textContent), scanButton: w.document.querySelector('.room-scan') };
}

describe('"Scan mijn kamer" in the app', () => {
  it('asks the app for a real scan and does not play the demo', async () => {
    const { postMessage, during } = await scan(async () => null);
    expect(postMessage).toHaveBeenCalledTimes(1);
    expect(during).toEqual({ disabled: true, demo: false });
  });
  it('a wall job gets the longest wall and the height', async () => {
    const { value, scanButton } = await scan(async () => ({ ...lRoom, width: 5.4, wall: 5.034 }));
    expect([value('breedte'), value('hoogte')]).toEqual(['5,03', '2,50']);
    expect(scanButton.disabled).toBe(false);
    expect(flat(scanButton.textContent)).toBe('Scan opnieuw');
  });
  it('a floor job gets the width and the length', async () => {
    const { value, status } = await scan(async () => ({ ...lRoom, area: 20, rectangle: true }), 'laminaat-leggen');
    expect([value('breedte'), value('lengte')]).toEqual(['5,00', '4,00']);
    expect(status).toBe('Klaar: 5,00 × 4,00 m. Meet zelf nog even na.');
  });
  it('tells about the real floor and the furniture it found', async () => {
    const { status, w } = await scan(async () => withSofa, 'laminaat-leggen');
    expect(status).toBe('Klaar: 5,00 × 4,00 m. Je vloer meet 17,0 m². 1 meubel gevonden. Meet zelf nog even na.');
    expect(flat(w.document.querySelector('.room-area').textContent)).toBe('17,0 m²');
    expect(flat(w.document.querySelector('.room-description').textContent)).toContain('Dat is 17,0 m².');
  });
  it('keeps the shape with the work and the furniture with the profile', async () => {
    const { w } = await scan(async () => withSofa, 'laminaat-leggen');
    button(w, 'Volgende').click();
    const draft = JSON.parse(w.localStorage.getItem('hubo-draft:gast'));
    expect(draft.room.corners).toHaveLength(6);
    const [sofa] = JSON.parse(w.localStorage.getItem('hubo-meubels:gast'));
    expect(sofa).toMatchObject({ id: 'zetel', scan: draft.room.id, w: 1.9 });
  });
  it('a second scan shows only its own furniture; the first stays with its own project (Ilian, 25 Dec)', async () => {
    const { w } = await scan(async () => withSofa, 'laminaat-leggen');
    await new Promise((r) => setTimeout(r, 2)); // another moment, so another scan
    button(w, 'Scan opnieuw').click();
    await new Promise((r) => setTimeout(r, 0));
    button(w, 'Volgende').click();
    const { room } = JSON.parse(w.localStorage.getItem('hubo-draft:gast'));
    const kept = JSON.parse(w.localStorage.getItem('hubo-meubels:gast'));
    expect(kept.filter((piece) => piece.scan === room.id)).toHaveLength(1);
    expect(JSON.parse(w.localStorage.getItem('hubo-werk:gast'))).toHaveLength(2);
  });
  it('scanning again keeps the furniture of the scan that saved work still uses', async () => {
    const { w } = await scan(async () => withSofa, 'laminaat-leggen');
    button(w, 'Volgende').click(); // saves the draft with the first scan
    const first = JSON.parse(w.localStorage.getItem('hubo-draft:gast')).room.id;
    button(w, 'Terug').click();
    await new Promise((r) => setTimeout(r, 2));
    w.document.querySelector('.room-scan').click();
    await new Promise((r) => setTimeout(r, 0));
    const scans = JSON.parse(w.localStorage.getItem('hubo-meubels:gast')).map((piece) => piece.scan);
    expect(scans).toHaveLength(2);
    expect(scans).toContain(first);
  });
  it('stopping the scan changes nothing', async () => {
    const { value, status, scanButton } = await scan(async () => null);
    expect([value('breedte'), value('hoogte')]).toEqual(['4,00', '3,00']);
    expect(status).toBe('');
    expect(scanButton.disabled).toBe(false);
  });
  it('a scan that fails changes nothing and says so', async () => {
    const { value, status, scanButton } = await scan(async () => { throw new Error('x'); });
    expect([value('breedte'), value('hoogte')]).toEqual(['4,00', '3,00']);
    expect(status).toBe('Scannen lukt nu niet. Vul je maten zelf in.');
    expect(scanButton.disabled).toBe(false);
  });

  // Feedback Ilian, 24 Dec: check and correct the bare room after a scan, and again later.
  describe('the step after the scan', () => {
    const editor = (w) => w.document.querySelector('.room-editor');
    const inEditor = (w, name) => [...editor(w).querySelectorAll('button')].find((b) => flat(b.textContent) === name);
    const type = (w, label, value) => {
      const input = [...editor(w).querySelectorAll('label')].find((l) => flat(l.textContent).startsWith(label)).control;
      input.value = value;
      input.dispatchEvent(new w.Event('change', { bubbles: true }));
    };
    const choose = (w, part) => {
      const select = editor(w).querySelector('select');
      select.value = part;
      select.dispatchEvent(new w.Event('change', { bubbles: true }));
    };
    it('opens by itself, and a corrected wall changes the sizes and keeps the furniture', async () => {
      const { w, value } = await scan(async () => withSofa, 'laminaat-leggen');
      expect(editor(w)).toBeTruthy();
      choose(w, 'wall-0');
      type(w, 'Breedte', '6');
      inEditor(w, 'Klaar').click();
      expect([value('breedte'), value('lengte')]).toEqual(['6,00', '4,00']);
      button(w, 'Volgende').click();
      const draft = JSON.parse(w.localStorage.getItem('hubo-draft:gast'));
      const pieces = JSON.parse(w.localStorage.getItem('hubo-meubels:gast'));
      expect(pieces).toHaveLength(1);
      expect(pieces[0]).toMatchObject({ id: 'zetel', scan: draft.room.id });
    });
    it('opens again later, also in another step, and starts from the corrected room', async () => {
      const { w } = await scan(async () => withSofa, 'laminaat-leggen');
      inEditor(w, 'Klaar').click();
      expect(editor(w)).toBeNull();
      button(w, 'Volgende').click();
      const again = w.document.querySelector('.room-edit');
      expect(again.hidden).toBe(false);
      again.click();
      type(w, 'Hoogte', '2,8');
      inEditor(w, 'Klaar').click();
      expect(JSON.parse(w.localStorage.getItem('hubo-draft:gast')).room.height).toBe(2.8);
      expect(w.location.hash).toBe('#stap-3');
      again.click();
      expect(editor(w).querySelector('.editor-row input').value).toBe('2,80');
    });
    it('says it when the walls did not meet', async () => {
      const { w } = await scan(async () => ({ ...L_SCAN, doubt: true, guessed: [3] }));
      expect(flat(editor(w).querySelector('.editor-note').textContent)).toMatch(/sloten niet overal/);
      expect(editor(w).querySelector('select').value).toBe('wall-3');
    });
    it('your own furniture moves along with its wall', async () => {
      const { w } = await scan(async () => withSofa, 'laminaat-leggen');
      const own = { uid: 'k', id: 'hangkast', wall: 'w0', along: 1, x: 1, z: -2 };
      w.localStorage.setItem('hubo-meubels:gast', JSON.stringify([...JSON.parse(w.localStorage.getItem('hubo-meubels:gast')), own]));
      choose(w, 'wall-1');
      type(w, 'Breedte', '9'); // now this wall is the longest, and comes first
      inEditor(w, 'Klaar').click();
      const pieces = JSON.parse(w.localStorage.getItem('hubo-meubels:gast'));
      expect(pieces.map(({ id }) => id).sort()).toEqual(['hangkast', 'zetel']);
      expect(pieces.find(({ uid }) => uid === 'k').wall).not.toBe('w0');
    });
    it('without a scanned room there is nothing to correct', async () => {
      const { w } = await scan(async () => null);
      expect(editor(w)).toBeNull();
      expect(w.document.querySelector('.room-edit').hidden).toBe(true);
    });
  });
});

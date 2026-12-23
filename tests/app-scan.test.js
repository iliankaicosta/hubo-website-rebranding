// Decision Ilian, 23 Dec: inside the iPhone app "Scan mijn kamer" is a real scan; in a browser it stays the demo.
import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';
import { initPlanner } from '../src/js/planner.js';

const read = (file) => readFileSync(resolve(process.cwd(), 'src', file), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));
const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const lRoom = { width: 5, length: 4, wall: 5, height: 2.5, area: 17, rectangle: false };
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
  it('says so when the floor is not a rectangle: the planner still counts the full rectangle', async () => {
    const { status } = await scan(async () => lRoom, 'laminaat-leggen');
    expect(status).toContain('Je vloer is geen rechthoek en meet 17,0 m². We rekenen nu met 20,0 m².');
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
});

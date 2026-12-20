// Feedback 20 dec: while the 3D room loads, the old CSS room flashed for a moment. Now the stage shows a
// loading state as soon as the 3D room is wanted, and three.js starts downloading with the page.
import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const read = (f) => readFileSync(resolve(process.cwd(), 'src', f), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));

// A window that says it can do WebGL, so the planner wants the 3D room.
async function planner(search = '?project=muur-schilderen') {
  const w = new JSDOM(read('klusplanner.html'), { url: `http://localhost/klusplanner.html${search}` }).window;
  w.document.body.classList.add('planner-app');
  w.WebGLRenderingContext = function WebGLRenderingContext() {};
  w.HTMLCanvasElement.prototype.getContext = () => ({});
  const { initPlanner } = await import(/* @vite-ignore */ resolve(process.cwd(), 'src/js/planner.js'));
  initPlanner({ document: w.document, data, search });
  return w;
}
const stage = (w) => w.document.querySelector('.room-stage');

describe('no flash of the old room', () => {
  it('the stage shows the loading state right away when the 3D room is wanted', async () => {
    const w = await planner();
    expect(stage(w).getAttribute('data-view')).toBe('loading');
  });
  it('with ?kamer=css there is no loading state: the CSS room shows at once', async () => {
    const w = await planner('?project=muur-schilderen&kamer=css');
    expect(stage(w).hasAttribute('data-view')).toBe(false);
  });
  it('when the 3D room cannot load, the CSS room comes back (no endless loading)', async () => {
    const w = await planner();
    // three.js cannot be loaded in this test environment, so loading fails.
    await vi.waitFor(() => expect(stage(w).hasAttribute('data-view')).toBe(false), { timeout: 3000 });
  });
  it('the stylesheet hides the CSS room while loading and shows a calm loading message', () => {
    const css = read('css/styles.css').replace(/\/\*[\s\S]*?\*\//g, '');
    expect(css).toMatch(/\.room-stage\[data-view="loading"\][^{]*\.room-world[^{]*\{[^}]*display:\s*none/);
    expect(css).toMatch(/\.room-stage\[data-view="loading"\]::after\s*\{[^}]*content:/);
  });
  it('the planner page starts downloading three.js with the page', () => {
    const html = read('klusplanner.html');
    expect(html).toMatch(/<link rel="modulepreload" href="vendor\/three\/three\.module\.js">/);
    expect(html).toMatch(/<link rel="modulepreload" href="vendor\/three\/three\.core\.js">/);
  });
  it('the import map comes before the preloads in the head (Safari refuses a map after modules started loading)', () => {
    const html = read('klusplanner.html');
    const head = html.slice(0, html.indexOf('</head>'));
    const map = head.indexOf('<script type="importmap">');
    expect(map).toBeGreaterThan(-1);
    expect(map).toBeLessThan(head.indexOf('rel="modulepreload"'));
    expect(html.match(/type="importmap"/g)).toHaveLength(1);
  });
  it('screen readers hear that the room is busy loading; that ends when loading fails', async () => {
    const w = await planner();
    expect(stage(w).getAttribute('aria-busy')).toBe('true');
    await vi.waitFor(() => expect(stage(w).hasAttribute('aria-busy')).toBe(false), { timeout: 3000 });
  });
});

// Ilian, 20 dec: when the 3D room keeps loading for more than 10 seconds, show the old room after all.
describe('falling back after 10 seconds', () => {
  async function setupAttach() {
    const { window: w } = new JSDOM('<!doctype html><body></body>', { url: 'http://localhost/' });
    w.WebGLRenderingContext = function WebGLRenderingContext() {};
    w.HTMLCanvasElement.prototype.getContext = () => ({});
    const stageEl = w.document.createElement('div');
    w.document.body.append(stageEl); // a stage in the page, as in the planner
    const roomPanel = { stage: stageEl, attachView: vi.fn(() => stageEl.setAttribute('data-view', 'webgl')) };
    const host = w.document.createElement('div');
    const mod = await import(/* @vite-ignore */ resolve(process.cwd(), 'src/js/planner.js'));
    return { w, stageEl, roomPanel, host, ...mod };
  }
  const later = (ms) => new Promise((r) => setTimeout(r, ms));

  it('waits 10 seconds by default', async () => {
    const { LOAD_TIMEOUT_MS } = await setupAttach();
    expect(LOAD_TIMEOUT_MS).toBe(10000);
  });
  it('shows the old room when loading takes longer than the limit', async () => {
    const { w, stageEl, roomPanel, host, attachWebglRoom } = await setupAttach();
    attachWebglRoom(w, '', roomPanel, host, { load: () => new Promise(() => {}), timeout: 20 });
    expect(stageEl.getAttribute('data-view')).toBe('loading');
    await later(60);
    expect(stageEl.hasAttribute('data-view')).toBe(false);
    expect(stageEl.hasAttribute('aria-busy')).toBe(false);
  });
  it('still switches to the 3D room when it arrives after the limit', async () => {
    const { w, stageEl, roomPanel, host, attachWebglRoom } = await setupAttach();
    const load = () => later(80).then(() => ({ createWebglRoom: () => ({ render() {}, dispose() {} }) }));
    attachWebglRoom(w, '', roomPanel, host, { load, timeout: 20 });
    await later(140);
    expect(roomPanel.attachView).toHaveBeenCalled();
    expect(stageEl.getAttribute('data-view')).toBe('webgl');
  });
  it('a quick 3D room is not undone by the limit', async () => {
    const { w, stageEl, roomPanel, host, attachWebglRoom } = await setupAttach();
    const load = () => Promise.resolve({ createWebglRoom: () => ({ render() {}, dispose() {} }) });
    attachWebglRoom(w, '', roomPanel, host, { load, timeout: 20 });
    await later(60);
    expect(stageEl.getAttribute('data-view')).toBe('webgl');
  });
});

describe('a late room for a page that was replaced', () => {
  it('is not started, so it cannot clean up the room of the new start', async () => {
    const { window: w } = new JSDOM('<!doctype html><body></body>', { url: 'http://localhost/' });
    w.WebGLRenderingContext = function WebGLRenderingContext() {};
    w.HTMLCanvasElement.prototype.getContext = () => ({});
    const stageEl = w.document.createElement('div');
    const roomPanel = { stage: stageEl, attachView: vi.fn() };
    const create = vi.fn(() => ({ render() {}, dispose() {} }));
    const { attachWebglRoom } = await import(/* @vite-ignore */ resolve(process.cwd(), 'src/js/planner.js'));
    attachWebglRoom(w, '', roomPanel, w.document.createElement('div'), { load: () => Promise.resolve({ createWebglRoom: create }), timeout: 1000 });
    await new Promise((r) => setTimeout(r, 20));
    expect(create).not.toHaveBeenCalled();
    expect(roomPanel.attachView).not.toHaveBeenCalled();
  });
});

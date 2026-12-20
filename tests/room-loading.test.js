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

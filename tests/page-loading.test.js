// Feedback 22 dec (evening): going to another page first showed a half page (a high header with the profile panel
// open, no content, the footer in the middle). A page now shows its content when it is complete, and gets
// everything it needs at once.
import { describe, it, expect, vi } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { JSDOM } from 'jsdom';
import { showPage } from '../src/js/show-page.js';
import { warmPages } from '../src/js/warm-pages.js';

const src = resolve(process.cwd(), 'src');
const read = (f) => readFileSync(resolve(src, f), 'utf8');
const css = read('css/styles.css').replace(/\/\*[\s\S]*?\*\//g, '');
const pages = readdirSync(src).filter((f) => f.endsWith('.html'));

// A script with everything it imports, as the browser finds it step by step.
function graph(file, seen = new Set()) {
  if (seen.has(file)) return seen;
  seen.add(file);
  for (const [, from] of read(file).matchAll(/^(?:import|export)[^;]*?from '(\.[^']+)'/gm)) graph(join(dirname(file), from), seen);
  return seen;
}
const headerParts = [...read('js/main.js').matchAll(/import\('\.\/([^']+)'\)/g)].map((m) => `js/${m[1]}`).filter((f) => !['js/warm-pages.js', 'js/home-experts.js'].includes(f)); // only when asked for

describe.each(pages)('%s', (page) => {
  const html = read(page);
  const head = html.slice(0, html.indexOf('</head>'));
  const own = html.match(/<script type="module" src="([^"]+)"/)?.[1];
  it('asks for all its scripts at once', () => {
    const needed = new Set([...headerParts, ...(own ? [own] : [])].flatMap((f) => [...graph(f)]));
    const asked = [...head.matchAll(/<link rel="modulepreload" href="(js\/[^"]+)"/g)].map((m) => m[1]).filter((f) => f !== 'js/room-webgl.js');
    expect([...needed].filter((f) => !asked.includes(f)), 'missing').toEqual([]);
    expect(asked.filter((f) => !needed.has(f)), 'not needed').toEqual([]);
  });
  it('asks for its data at once', () => {
    for (const file of ['mockdata', 'stores']) expect(head).toContain(`<link rel="preload" href="data/${file}.json" as="fetch" crossorigin>`);
  });
  it('waits with its content until it is complete, but never longer than 4 seconds', () => {
    expect(head).toContain("document.documentElement.classList.add('js', 'loading');");
    expect(head).toMatch(/setTimeout\(\(\) => document\.documentElement\.classList\.remove\('loading'\), 4000\)/);
    expect(read(own ?? 'js/main.js')).toMatch(/\.finally\(\(\) => showPage\(document\)\)/);
  });
});

describe('while a page loads', () => {
  it('showPage shows the content', () => {
    const { document } = new JSDOM('<html class="js loading">').window;
    showPage(document);
    expect(document.documentElement.className).toBe('js');
  });
  it('the content and the footer are see-through, so the page can already set the focus', () => {
    expect(css).toMatch(/\.loading :is\(main, \.site-footer\) \{ opacity: 0; \}/);
  });
  it('the header has its final shape at once: the buttons are there and the panel is closed', () => {
    expect(css).toMatch(/\.js \.profile-menu:not\(\.is-ready, \.is-failed\) \.profile-panel, \.js \.store-menu:not\(\.is-ready, \.is-failed\) \.store-panel \{ display: none; \}/);
    for (const rule of css.match(/[^{}]*\{[^{}]*\}/g).filter((r) => /not\(\.is-ready\)/.test(r) && /display: none/.test(r))) {
      expect(rule).toMatch(/html:not\(\.js\)/);
    }
  });
});

describe('the next page', () => {
  const setup = (connection) => {
    const w = new JSDOM('<nav><a href="./">Home</a><a href="producten.html">P</a><a href="producten.html#p03">P3</a><a href="https://elders.be/x.html">x</a></nav>', { url: 'http://localhost/index.html' }).window;
    if (connection) Object.defineProperty(w.navigator, 'connection', { value: connection });
    const get = vi.fn(async (url) => ({ ok: true, text: async () => (url.endsWith('producten.html') ? '<link rel="modulepreload" href="js/producten-page.js"><link rel="modulepreload" href="vendor/three/three.module.js">' : '') }));
    return { w, get };
  };
  it('is fetched ahead with its scripts, each once, without the heavy 3D library and nothing of other sites', async () => {
    const { w, get } = setup();
    await warmPages(w.document, get);
    expect(get.mock.calls.map(([url]) => url)).toEqual(['http://localhost/producten.html', 'http://localhost/js/producten-page.js']);
  });
  it('is not fetched ahead for someone who saves data', async () => {
    const { w, get } = setup({ saveData: true });
    await warmPages(w.document, get);
    expect(get).not.toHaveBeenCalled();
  });
});

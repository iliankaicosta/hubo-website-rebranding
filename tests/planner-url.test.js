// Changed: feedback demo T2 meters - typed sizes, field values and units are now meters with a comma (cm -> m, '400' -> '4,0'); assertions kept.
// US-03.9 part 1: step in the URL (#stap-N), ?klus= card, container option of initPlanner.
//
// Conventions (the build must follow these):
// - initPlanner({ document, data, search, container }): container is optional (default main#inhoud).
// - The current step lives in window.location.hash as "#stap-N" (N 1..4). No hash: step 1, the hash
//   stays empty until Volgende/Terug is used. Volgende/Terug set the hash and render synchronously.
// - A hashchange (back button) renders the step from the hash and keeps the answers.
// - A requested step is only opened when all earlier steps are valid, otherwise the first invalid
//   step is shown. Unknown or broken hashes fall back to step 1 without an error.
// - Focus goes to the h2 on every step change.
// - ?klus=<text> shows a card "Jouw klus" with that text (as text, not HTML) on every step.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const root = process.cwd();
const html = readFileSync(resolve(root, 'src/klusplanner.html'), 'utf8');
const data = JSON.parse(readFileSync(resolve(root, 'src/data/mockdata.json'), 'utf8'));

async function open(search = '', hash = '', extra = {}) {
  const dom = new JSDOM(html, { url: 'http://localhost/klusplanner.html' + search + hash });
  const { initPlanner } = await import(/* @vite-ignore */ resolve(root, 'src/js/planner.js'));
  initPlanner({ document: dom.window.document, data, search, ...extra });
  return dom.window;
}

const $ = (w, sel) => w.document.querySelector(sel);
const text = (w) => w.document.body.textContent.replace(/\s+/g, ' ');
const button = (w, name) => [...w.document.querySelectorAll('button')].find((b) => b.textContent.trim() === name);
// Changed: feedback demo T2 - the question heading is the focusable h2 (the step overview above it has its own h2).
const title = (w) => $(w, 'main h2[tabindex="-1"], .planner h2[tabindex="-1"]');
const field = (w, part) => {
  // Changed: US-03.9 deel 3: the second size is called 'Hoogte' for muur-schilderen and rek-ophangen.
  const parts = part === 'lengte' ? ['lengte', 'hoogte'] : [part];
  const label = [...w.document.querySelectorAll('label')].find((l) => parts.some((x) => l.textContent.toLowerCase().includes(x)));
  return label.control;
};
function type(w, part, value) {
  const el = field(w, part);
  el.value = value;
  el.dispatchEvent(new w.Event('input', { bubbles: true }));
}
const hashTo = (w, hash) =>
  new Promise((done) => {
    w.addEventListener('hashchange', () => done(), { once: true });
    w.location.hash = hash;
  });
const tick = () => new Promise((r) => setTimeout(r, 20));

async function toStep3() {
  const w = await open('?project=muur-schilderen');
  button(w, 'Volgende').click();
  type(w, 'breedte', '3,0');
  type(w, 'lengte', '4,0');
  button(w, 'Volgende').click();
  await tick(); // let the hashchange from our own hash updates settle
  return w;
}

describe('US-03.9 step in the URL', () => {
  it('without a hash it starts at step 1 and leaves the hash empty', async () => {
    const w = await open('?project=muur-schilderen');
    expect(text(w)).toMatch(/stap 1 van 4/i);
    expect(w.location.hash).toBe('');
  });

  it('Volgende sets the hash to #stap-2 and Terug sets it to #stap-1', async () => {
    const w = await open('?project=muur-schilderen');
    button(w, 'Volgende').click();
    expect(w.location.hash).toBe('#stap-2');
    button(w, 'Terug').click();
    expect(w.location.hash).toBe('#stap-1');
    await tick();
    expect(text(w)).toMatch(/stap 1 van 4/i);
  });

  it('TC-03.9.b: the back button (hashchange) from step 3 goes to step 2 and keeps the sizes', async () => {
    const w = await toStep3();
    expect(w.location.hash).toBe('#stap-3');
    expect(text(w)).toMatch(/stap 3 van 4/i);
    await hashTo(w, '#stap-2');
    expect(text(w)).toMatch(/stap 2 van 4/i);
    expect(field(w, 'breedte').value).toBe('3,0');
    expect(field(w, 'lengte').value).toBe('4,0');
  });

  it('keeps the chosen answer when going back and forward again via the URL', async () => {
    const w = await toStep3();
    const radio = $(w, 'input[type="radio"]');
    radio.checked = true;
    radio.dispatchEvent(new w.Event('change', { bubbles: true }));
    await hashTo(w, '#stap-2');
    expect(text(w)).toMatch(/stap 2 van 4/i);
    await hashTo(w, '#stap-3');
    expect(text(w)).toMatch(/stap 3 van 4/i);
    expect($(w, 'input[type="radio"]:checked')).not.toBeNull();
  });

  it('moves focus to the step title after a hashchange', async () => {
    const w = await toStep3();
    await hashTo(w, '#stap-2');
    expect(text(w)).toMatch(/stap 2 van 4/i);
    expect(w.document.activeElement).toBe(title(w));
  });

  it('a step later than allowed shows the first invalid step: #stap-3 without sizes opens step 2', async () => {
    const w = await open('?project=muur-schilderen', '#stap-3');
    expect(text(w)).toMatch(/stap 2 van 4/i);
  });

  it('#stap-4 without a project opens step 1', async () => {
    const w = await open('', '#stap-4');
    expect(text(w)).toMatch(/stap 1 van 4/i);
  });

  it('a hashchange to a step that is not valid yet opens the first invalid step', async () => {
    const w = await open('?project=muur-schilderen');
    await hashTo(w, '#stap-3');
    expect(text(w)).toMatch(/stap 2 van 4/i);
  });

  it.each(['#stap-9', '#foo', '#stap-0', '#stap-', '#stap-abc'])('a broken hash %s falls back to step 1 without an error', async (hash) => {
    const w = await open('?project=muur-schilderen', hash);
    expect(text(w)).toMatch(/stap 1 van 4/i);
    const w2 = await toStep3();
    await hashTo(w2, hash);
    expect(text(w2)).toMatch(/stap 1 van 4/i);
  });
});

describe('US-03.9 "Jouw klus" card from ?klus=', () => {
  it('shows the text as a card "Jouw klus" on every step', async () => {
    const w = await open('?project=muur-schilderen&klus=' + encodeURIComponent('slaapkamer een nieuwe kleur'));
    expect(text(w)).toMatch(/Jouw klus/);
    expect(text(w)).toContain('slaapkamer een nieuwe kleur');
    button(w, 'Volgende').click();
    expect(text(w)).toMatch(/Jouw klus/);
    expect(text(w)).toContain('slaapkamer een nieuwe kleur');
  });

  it('shows no card when the text is empty or missing', async () => {
    for (const search of ['', '?klus=', '?klus=%20%20']) {
      const w = await open(search);
      expect(text(w)).not.toMatch(/Jouw klus/);
    }
  });

  it('shows the text as plain text, not as HTML', async () => {
    const w = await open('?klus=' + encodeURIComponent('<b id="x">vet</b>'));
    expect($(w, '#x')).toBeNull();
    expect(text(w)).toContain('<b id="x">vet</b>');
  });
});

describe('US-03.9 container option', () => {
  it('renders the planner inside the given container and not in main#inhoud', async () => {
    const dom = new JSDOM('<main id="inhoud"><section id="host"></section></main>', { url: 'http://localhost/' });
    const { initPlanner } = await import(/* @vite-ignore */ resolve(root, 'src/js/planner.js'));
    const host = dom.window.document.getElementById('host');
    initPlanner({ document: dom.window.document, data, search: '', container: host });
    expect(host.querySelector('.planner')).not.toBeNull();
    expect(dom.window.document.querySelectorAll('.planner').length).toBe(1);
    expect(host.textContent).toMatch(/stap 1 van 4/i);
  });
});

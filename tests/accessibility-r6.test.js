// Ronde 6, blok G: toegankelijkheid (US-01.5, TC-01.5.a-f) plus open reviewpunten van ronde 6.
// Pages are rendered in jsdom (static HTML plus the content the scripts build) and checked as a visitor would experience them.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const root = process.cwd();
const src = resolve(root, 'src');
const read = (f) => readFileSync(resolve(src, f), 'utf8');
const load = (f) => import(/* @vite-ignore */ resolve(src, 'js', f));
const data = JSON.parse(read('data/mockdata.json'));
const htmlFiles = readdirSync(src).filter((f) => f.endsWith('.html'));
const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const cssAll = read('css/styles.css').replace(/\/\*[\s\S]*?\*\//g, '');
afterEach(() => vi.resetModules());

// ---------- rendered pages ----------
const url = (file, extra = '') => `http://localhost/${file}${extra}`;
const win = (file, extra = '') => new JSDOM(read(file), { url: url(file, extra) }).window;
const emmaPlan = { project: 'muur-schilderen', width: 400, height: 300, answer3: 'Een muur met oude verf', answer4: 'Mat', level: 'Gemiddeld' };

async function planner(search, steps = 0) {
  const w = win('klusplanner.html', search);
  (await load('planner.js')).initPlanner({ document: w.document, data, search });
  for (let i = 0; i < steps; i += 1) {
    [...w.document.querySelectorAll('button')].find((b) => flat(b.textContent) === 'Volgende')?.click();
  }
  return w;
}
const rendered = {
  'index.html': async () => win('index.html'),
  'klusplanner.html (start)': async () => planner(''),
  'klusplanner.html (stap 1 met niveau)': async () => {
    const w = await planner('?project=muur-schilderen');
    w.document.querySelector('input[name="niveau"]')?.click();
    return w;
  },
  'klusplanner.html (stap 2, verf)': async () => planner('?project=muur-schilderen', 1),
  'klusplan.html (met plan)': async () => {
    const w = win('klusplan.html');
    (await load('plan-store.js')).savePlan(w.localStorage, emmaPlan);
    await (await load('klusplan.js')).initKlusplan({ document: w.document, data, storage: w.localStorage });
    return w;
  },
  'in-de-winkel.html (expert)': async () => inStore(''),
  'in-de-winkel.html (route)': async () => inStore('#route'),
  'in-de-winkel.html (scan)': async () => inStore('#scan'),
  'mijn-projecten.html': async () => {
    const w = win('mijn-projecten.html');
    w.localStorage.setItem('hubo-profile', 'emma');
    await (await load('projects-page.js')).initProjectsPage({ document: w.document, data, storage: w.localStorage });
    return w;
  },
  'winkel.html': async () => {
    const w = win('winkel.html');
    await (await load('winkel-page.js')).initWinkelPage({ document: w.document, data, storage: w.localStorage });
    return w;
  },
  'inspiratie.html': async () => {
    const w = win('inspiratie.html');
    await (await load('inspiratie-page.js')).initInspiratiePage({ document: w.document, data });
    return w;
  },
  'producten.html': async () => {
    const w = win('producten.html');
    await (await load('producten-page.js')).initProductenPage({ document: w.document, data });
    return w;
  },
  'scan-proef.html': async () => win('scan-proef.html'),
};
async function inStore(hash) {
  const w = win('in-de-winkel.html', hash);
  w.localStorage.setItem('hubo-profile', 'jeroen');
  await (await load('in-de-winkel.js')).initInStorePage({ document: w.document, data, storage: w.localStorage });
  return w;
}

// ---------- accessibility helpers ----------
const hiddenHere = (el) => Boolean(el.closest('[hidden]'));
function nameOf(el) {
  const d = el.ownerDocument;
  const label = el.getAttribute('aria-label');
  if (label?.trim()) return label.trim();
  const by = el.getAttribute('aria-labelledby');
  if (by) {
    const text = by.split(/\s+/).map((id) => d.getElementById(id)?.textContent ?? '').join(' ');
    if (flat(text)) return flat(text);
  }
  if (el.id) {
    const lab = [...d.querySelectorAll('label')].find((l) => l.htmlFor === el.id);
    if (lab && flat(lab.textContent)) return flat(lab.textContent);
  }
  const wrapping = el.closest('label');
  if (wrapping && flat(wrapping.textContent)) return flat(wrapping.textContent);
  const alts = [...el.querySelectorAll('img[alt]')].map((i) => i.getAttribute('alt')).join(' ');
  const text = flat(`${el.textContent} ${alts}`);
  if (text) return text;
  return el.getAttribute('title')?.trim() ?? '';
}
const headingLevels = (d) => [...d.querySelectorAll('h1, h2, h3, h4, h5, h6')].map((h) => Number(h.tagName[1]));

describe('TC-01.5.a: structure of every page (static HTML)', () => {
  it.each(htmlFiles)('%s has lang nl, exactly one h1, a nav, a main and a footer', (file) => {
    const d = win(file).document;
    expect(d.documentElement.getAttribute('lang')).toBe('nl');
    expect(d.querySelectorAll('h1'), 'number of h1').toHaveLength(1);
    expect(d.querySelector('nav')).not.toBeNull();
    expect(d.querySelectorAll('main')).toHaveLength(1);
    expect(d.querySelector('footer')).not.toBeNull();
    expect(d.querySelector('a[href="#inhoud"]'), 'skip link').not.toBeNull();
  });
});

describe.each(Object.entries(rendered))('TC-01.5.a-c after rendering: %s', (_name, start) => {
  it('has exactly one h1, a nav, a main and a footer', async () => {
    const d = (await start()).document;
    expect(d.querySelectorAll('h1'), 'number of h1').toHaveLength(1);
    expect(d.querySelector('nav')).not.toBeNull();
    expect(d.querySelectorAll('main')).toHaveLength(1);
    expect(d.querySelector('footer')).not.toBeNull();
  });

  it('never skips a heading level (TC-01.5.b)', async () => {
    const levels = headingLevels((await start()).document);
    expect(levels[0]).toBe(1);
    levels.forEach((level, i) => {
      if (i) expect(level, `heading ${i + 1} (h${level}) after h${levels[i - 1]}`).toBeLessThanOrEqual(levels[i - 1] + 1);
    });
  });

  it('gives every image an alt and every field a label (TC-01.5.c)', async () => {
    const d = (await start()).document;
    for (const img of d.querySelectorAll('img')) expect(img.hasAttribute('alt'), `alt of ${img.getAttribute('src')}`).toBe(true);
    for (const field of d.querySelectorAll('input:not([type="hidden"]), select, textarea')) {
      expect(nameOf(field), `label of <${field.localName} ${field.name || field.id || field.type}>`).not.toBe('');
    }
  });

  it('gives every button, link and radio an accessible name', async () => {
    const d = (await start()).document;
    for (const el of d.querySelectorAll('button, a[href], [role="button"], [role="radio"], [role="switch"]')) {
      if (hiddenHere(el)) continue;
      expect(nameOf(el), `name of <${el.localName} class="${el.className}" href="${el.getAttribute('href') ?? ''}">`).not.toBe('');
    }
  });
});

describe('level choice and level comparison on planner step 1', () => {
  it('shows three level radios in a fieldset with a legend, and a comparison list whose items are named', async () => {
    const w = await rendered['klusplanner.html (stap 1 met niveau)']();
    const radios = [...w.document.querySelectorAll('input[name="niveau"]')];
    expect(radios).toHaveLength(3);
    expect(radios[0].closest('fieldset')?.querySelector('legend')).not.toBeNull();
    const items = [...w.document.querySelectorAll('.level-compare li')];
    expect(items).toHaveLength(3);
    items.forEach((li) => expect(flat(li.querySelector('strong')?.textContent)).not.toBe(''));
  });
});

// ---------- TC-01.5.e: touch targets on a phone ----------
function blocks(css) {
  const out = [];
  let i = 0;
  while (i < css.length) {
    const openAt = css.indexOf('{', i);
    if (openAt < 0) break;
    let depth = 1;
    let j = openAt + 1;
    for (; j < css.length && depth; j += 1) depth += css[j] === '{' ? 1 : css[j] === '}' ? -1 : 0;
    out.push({ head: css.slice(i, openAt).trim(), body: css.slice(openAt + 1, j - 1) });
    i = j;
  }
  return out;
}
const topBlocks = blocks(cssAll);
const toPx = (v) => (/^-?[\d.]+px$/.test(v ?? '') ? parseFloat(v) : /^-?[\d.]+rem$/.test(v ?? '') ? parseFloat(v) * 16 : null);
function applies(head, width) {
  const conds = [...head.matchAll(/\((min|max)-width:\s*([\d.]+)(em|px)\)/g)];
  if (/prefers-reduced-motion:\s*reduce/.test(head) || /hover:\s*hover/.test(head) || /print/.test(head)) return false;
  if (!conds.length && !/prefers-reduced-motion:\s*no-preference/.test(head)) return false;
  return conds.every(([, kind, n, unit]) => {
    const px = Number(n) * (unit === 'em' ? 16 : 1);
    return kind === 'min' ? width >= px : width <= px;
  });
}
const specificity = (s) => {
  const c = (re) => (s.match(re) ?? []).length;
  return c(/#[\w-]+/g) * 10000 + c(/\.[\w-]+|\[[^\]]*\]|:(?!:)[\w-]+/g) * 100 + c(/(^|[\s>+~])[a-z][\w-]*/g);
};
function styleOf(el, width = 390) {
  const found = [];
  const walk = (list) => {
    for (const b of list) {
      if (b.head.startsWith('@media')) {
        if (applies(b.head, width)) walk(blocks(b.body));
      } else if (!b.head.startsWith('@')) {
        const hits = b.head.split(',').filter((s) => { try { return el.matches(s.trim()); } catch { return false; } });
        if (!hits.length) continue;
        const spec = Math.max(...hits.map((s) => specificity(s.trim())));
        for (const decl of b.body.split(';')) {
          const at = decl.indexOf(':');
          if (at < 0) continue;
          const raw = decl.slice(at + 1).trim();
          found.push({ prop: decl.slice(0, at).trim(), value: raw.replace(/\s*!important$/, ''), rank: (/!important$/.test(raw) ? 1e6 : 0) + spec });
        }
      }
    }
  };
  walk(topBlocks);
  found.sort((a, b) => a.rank - b.rank);
  return Object.fromEntries(found.map((d) => [d.prop, d.value]));
}
const size = (style, a, b) => {
  const values = [toPx(style[a]), toPx(style[b])].filter((v) => v !== null);
  return values.length ? Math.max(...values) : null;
};
function expectTouchTarget(el, label) {
  expect(el, `${label} exists`).toBeTruthy();
  const style = styleOf(el);
  const h = size(style, 'height', 'min-height');
  const w = size(style, 'width', 'min-width');
  expect.soft(h, `${label} height on 390px (${h})`).toBeGreaterThanOrEqual(44);
  if (w === null) expect.soft(flat(el.textContent) || el.getAttribute('aria-label'), `${label} has no width: only allowed for text buttons`).toBeTruthy();
  else expect.soft(w, `${label} width on 390px (${w})`).toBeGreaterThanOrEqual(44);
}
const q = (w, sel) => w.document.querySelector(sel);

describe('TC-01.5.e: touch targets of at least 44x44 px on a phone', () => {
  it('advisor button, "Alle kleuren", colour dots, save button, turn buttons and level choices on the planner', async () => {
    const w = await rendered['klusplanner.html (stap 2, verf)']();
    expectTouchTarget(q(w, '.advisor-fab'), '.advisor-fab');
    expectTouchTarget(q(w, '.paint-more'), '.paint-more');
    const dots = [...w.document.querySelectorAll('button[data-paint]')];
    expect(dots.length).toBeGreaterThanOrEqual(5);
    dots.forEach((d) => expectTouchTarget(d, `button[data-paint="${d.dataset.paint}"]`));
    expectTouchTarget(q(w, '.planner-save'), '.planner-save');
    const turns = [...w.document.querySelectorAll('.room-turns button')];
    expect(turns.length).toBeGreaterThan(0);
    turns.forEach((t, i) => expectTouchTarget(t, `.room-turns button #${i + 1}`));
  });

  it('level choices on step 1', async () => {
    const w = await rendered['klusplanner.html (stap 1 met niveau)']();
    const choices = [...w.document.querySelectorAll('input[name="niveau"]')].map((r) => r.closest('.choice'));
    expect(choices).toHaveLength(3);
    choices.forEach((c, i) => expectTouchTarget(c, `level choice ${i + 1}`));
  });

  it('cart button and the links in the store panel', () => {
    const w = win('index.html');
    expectTouchTarget(q(w, '.store-toggle'), '.store-toggle');
    const links = [...w.document.querySelectorAll('#store-panel .store-link')];
    expect(links).toHaveLength(3);
    links.forEach((l) => expectTouchTarget(l, `.store-link ${l.getAttribute('href')}`));
  });

  it('the scanner buttons on the in-store route', async () => {
    const w = await rendered['in-de-winkel.html (scan)']();
    const buttons = [...w.document.querySelectorAll('[data-scan]')];
    expect(buttons.length).toBeGreaterThanOrEqual(3);
    buttons.forEach((b) => expectTouchTarget(b, `[data-scan="${b.dataset.scan}"]`));
    const route = await rendered['in-de-winkel.html (route)']();
    expectTouchTarget(q(route, '[data-scan="open"]'), '[data-scan="open"]');
  });

  it('the buttons in the colour dialog', async () => {
    const w = await planner('?project=muur-schilderen', 1);
    q(w, '.paint-more').click();
    const buttons = [...w.document.querySelectorAll('.paint-dialog button')];
    expect(buttons.length).toBeGreaterThanOrEqual(25);
    buttons.forEach((b) => expectTouchTarget(b, `.paint-dialog button "${flat(b.textContent)}"`));
  });
});

// ---------- TC-01.5.f: reduced motion ----------
describe('TC-01.5.f: reduced motion', () => {
  const reduceCss = topBlocks.filter((b) => /prefers-reduced-motion:\s*reduce/.test(b.head)).map((b) => b.body).join('\n');
  const reduceRules = blocks(reduceCss);
  const turnedOff = (selectorPart, prop) => reduceRules.some((r) => r.head.split(',').some((s) => s.trim() === selectorPart) && new RegExp(`${prop}\\s*:\\s*(none|auto)`).test(r.body));

  it('switches off every transition, animation and smooth scroll for everything', () => {
    expect(turnedOff('*', 'transition')).toBe(true);
    expect(turnedOff('*', 'animation')).toBe(true);
    expect(turnedOff('*', 'scroll-behavior')).toBe(true);
    expect(reduceCss).toMatch(/\*\s*\{[^}]*transition:\s*none\s*!important/);
    expect(reduceCss).toMatch(/\*\s*\{[^}]*animation:\s*none\s*!important/);
  });

  it('also switches off the motion of the new parts: level bar, advisor, colour dialog, savings bar, route progress, store panel', () => {
    const all = [...cssAll.matchAll(/([^{}@]+)\{([^{}]*)\}/g)];
    const moving = all.filter(([, sel, body]) => /(^|[\s,.])(\.level-bar|\.advisor-(popup|fab)|\.paint-(dialog|backdrop)|\.savings-bar|\.route-(progress|bar)|\.store-(panel|menu|toggle))/.test(sel) && /\b(transition|animation|scroll-behavior)\s*:/.test(body));
    // Every such rule must sit under no-preference, or be covered by the blanket switch-off above.
    const covered = /\*\s*\{[^}]*transition:\s*none\s*!important/.test(reduceCss) && /\*\s*\{[^}]*animation:\s*none\s*!important/.test(reduceCss);
    expect(covered || moving.length === 0, 'blanket rule under prefers-reduced-motion: reduce').toBe(true);
  });

  it('no script scrolls smoothly without asking for reduced motion', () => {
    for (const f of readdirSync(resolve(src, 'js')).filter((n) => n.endsWith('.js'))) {
      const code = read(`js/${f}`);
      if (/behavior:\s*['"]smooth['"]/.test(code)) expect(code, `${f} checks reduced motion`).toMatch(/prefers-reduced-motion/);
    }
  });
});

// ---------- TC-01.5.d: contrast ----------
function tokens() {
  const rootCss = /:root\s*\{([^}]*)\}/.exec(cssAll)[1];
  const map = Object.fromEntries([...rootCss.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map(([, k, v]) => [k, v.trim()]));
  const resolveToken = (name) => {
    const v = map[name];
    const ref = /^var\((--[\w-]+)\)$/.exec(v ?? '');
    return ref ? resolveToken(ref[1]) : v;
  };
  return resolveToken;
}
const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};
function declOf(selector, prop) {
  const hits = [...cssAll.matchAll(/([^{}@]+)\{([^{}]*)\}/g)].filter(([, sel]) => sel.split(',').some((s) => s.trim() === selector));
  const values = hits.flatMap(([, , body]) => [...body.matchAll(new RegExp(`(?:^|;|\\s)${prop}\\s*:\\s*([^;]+)`, 'g'))].map((m) => m[1].trim()));
  return values.at(-1) ?? '';
}
const tokenIn = (value) => /var\((--[\w-]+)\)/.exec(value)?.[1];

describe('TC-01.5.d: contrast of the new text and background pairs (at least 4.5)', () => {
  const token = tokens();
  const hex = (name) => token(name);
  it.each([
    ['.plan-savings', '.plan-savings', 'color', 'background'],
    ['.savings-badge', '.savings-badge', 'color', 'background'],
    ['.store-link-scan', '.store-link-scan', 'color', 'background-color'],
    ['.advisor-fab-label', '.advisor-fab-label', 'color', 'background'],
  ])('%s: white text on blue', (_n, selector, fg, bg) => {
    const fgToken = tokenIn(declOf(selector, fg));
    const bgToken = tokenIn(declOf(selector, bg));
    expect(fgToken, `${selector} ${fg}`).toBe('--color-white');
    expect(bgToken, `${selector} ${bg}`).toBe('--color-blue');
    expect(ratio(hex(fgToken), hex(bgToken))).toBeGreaterThanOrEqual(4.5);
  });

  it('.savings-note has white text on the blue block', () => {
    const own = declOf('.savings-note', 'color');
    const inherited = declOf('.plan-savings p', 'color');
    const fg = tokenIn(own || inherited);
    expect(fg).toBe('--color-white');
    expect(ratio(hex(fg), hex('--color-blue'))).toBeGreaterThanOrEqual(4.5);
  });

  it('the current level in the comparison: blue text on light blue (--color-blue-10)', () => {
    expect(tokenIn(declOf('.level-compare li.is-current', 'background'))).toBe('--color-blue-10');
    expect(tokenIn(declOf('.level-compare strong', 'color'))).toBe('--color-blue');
    expect(ratio(hex('--color-blue'), hex('--color-blue-10'))).toBeGreaterThanOrEqual(4.5);
    expect(ratio(hex('--color-black'), hex('--color-blue-10'))).toBeGreaterThanOrEqual(4.5);
  });

  it('the border of the product filters stands out from white (at least 3, WCAG 1.4.11)', () => {
    const border = declOf('.site-app .product-filters button', 'border');
    const name = tokenIn(border);
    expect(name, 'filter border uses a token').toBeTruthy();
    expect(ratio(hex(name), hex('--color-white')), `border ${name} on white`).toBeGreaterThanOrEqual(3);
  });
});

// ---------- In de winkel: focus, live regions, screen reader text ----------
function mockdata() {
  const copy = structuredClone(data);
  const aisles = { p06: '5', p07: '2', p08: '9' };
  for (const p of copy.products) if (aisles[p.id]) p.aisle = aisles[p.id];
  return copy;
}
async function route(hash = '#route', products = mockdata()) {
  const w = win('in-de-winkel.html', hash);
  w.localStorage.setItem('hubo-profile', 'jeroen');
  await (await load('in-de-winkel.js')).initInStorePage({ document: w.document, data: products, storage: w.localStorage });
  return w;
}
const scanBtn = (w, a) => w.document.querySelector(`main [data-scan="${a}"]`);

describe('In de winkel: focus and screen reader support', () => {
  it('after "Ja, in mijn kar" the focus goes to "Scan dit product", not to "Volgend product"', async () => {
    const w = await route();
    scanBtn(w, 'open').click();
    scanBtn(w, 'right').click();
    scanBtn(w, 'confirm').click();
    const active = w.document.activeElement;
    expect(active.dataset.scan, `focus is on "${flat(active.textContent)}"`).toBe('open');
  });

  it('the route progress is announced politely ("2 van 5 in je kar")', async () => {
    const w = await route();
    const progress = w.document.querySelector('.route-progress');
    expect(progress.getAttribute('role') === 'status' || progress.getAttribute('aria-live') === 'polite' || progress.closest('[role="status"], [aria-live="polite"]') !== null).toBe(true);
    expect(flat(progress.textContent)).toMatch(/^\d+ van \d+ in je kar$/);
  });

  it('the scan result is a status message', async () => {
    const w = await route();
    scanBtn(w, 'open').click();
    scanBtn(w, 'right').click();
    const result = w.document.querySelector('.scan-result');
    expect(result.getAttribute('role') === 'status' || result.getAttribute('aria-live') === 'polite' || result.closest('[role="status"]') !== null).toBe(true);
  });

  it('done products and the current product are recognisable without colour', async () => {
    const w = await route();
    scanBtn(w, 'open').click();
    scanBtn(w, 'right').click();
    scanBtn(w, 'confirm').click();
    const items = [...w.document.querySelectorAll('.route-list li')];
    const done = items.filter((li) => li.classList.contains('is-done'));
    expect(done.length).toBeGreaterThanOrEqual(1);
    done.forEach((li) => expect(flat(li.textContent)).toMatch(/gehad|gepakt|in je kar/));
    const now = items.filter((li) => li.getAttribute('aria-current') === 'step');
    expect(now).toHaveLength(1);
  });
});

// ---------- Cart badge in the header ----------
describe('Cart badge in the header', () => {
  const mem = () => {
    const m = new Map();
    return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
  };
  async function header(storage = mem()) {
    storage.setItem('hubo-profile', 'jeroen');
    const { saveCart } = await load('cart-store.js');
    saveCart(storage, { ids: ['p07', 'p06'], total: 3 });
    const w = win('index.html');
    (await load('profile-menu.js')).initProfileMenu(w.document, storage, data);
    (await load('store-menu.js')).initStoreMenu(w.document, storage);
    return { w, storage, saveCart };
  }
  const count = (w) => {
    const n = w.document.querySelector('.store-toggle .store-count');
    return n && !n.hidden ? flat(n.textContent) : null;
  };

  it('is updated after switching profile', async () => {
    const { w, saveCart } = await header();
    expect(count(w)).toBe('2');
    w.document.querySelector('button[data-profile="karim"]').click();
    expect(count(w), 'karim has no cart').toBeNull();
    saveCart(w.localStorage ?? { setItem() {} }, { ids: [], total: 0 });
  });

  it('shows the cart of the new profile after switching', async () => {
    const storage = mem();
    const { w, saveCart } = await header(storage);
    storage.setItem('hubo-profile', 'karim');
    saveCart(storage, { ids: ['p01'], total: 4 });
    storage.setItem('hubo-profile', 'jeroen');
    w.document.querySelector('button[data-profile="karim"]').click();
    expect(count(w)).toBe('1');
  });

  it('is updated when another tab changes the stored cart (storage event)', async () => {
    const { w, storage, saveCart } = await header();
    saveCart(storage, { ids: ['p07', 'p06', 'p08'], total: 3 });
    w.dispatchEvent(new w.StorageEvent('storage', { key: 'hubo-kar:jeroen' }));
    expect(count(w)).toBe('3');
  });

  it('names the number of products in the label for screen readers', async () => {
    const { w } = await header();
    const label = w.document.querySelector('.store-toggle').getAttribute('aria-label');
    expect(label).toMatch(/\b2\b/);
    expect(label.toLowerCase()).toMatch(/kar|winkel/);
  });
});

// ---------- Colour dialog: focus trap and no background scroll ----------
describe('Colour dialog', () => {
  const key = (w, name, extra = {}) => w.document.activeElement.dispatchEvent(new w.KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...extra }));
  async function opened() {
    const w = await planner('?project=muur-schilderen', 1);
    q(w, '.paint-more').click();
    return w;
  }
  it('Tab on the last element jumps to the first', async () => {
    const w = await opened();
    const buttons = [...w.document.querySelectorAll('.paint-dialog button')];
    buttons.at(-1).focus();
    key(w, 'Tab');
    expect(w.document.activeElement).toBe(buttons[0]);
  });
  it('Shift+Tab on the first element jumps to the last', async () => {
    const w = await opened();
    const buttons = [...w.document.querySelectorAll('.paint-dialog button')];
    buttons[0].focus();
    key(w, 'Tab', { shiftKey: true });
    expect(w.document.activeElement).toBe(buttons.at(-1));
  });
  it('the page behind cannot scroll while the dialog is open (body.has-dialog), and can again after closing', async () => {
    const w = await opened();
    expect(w.document.body.classList.contains('has-dialog')).toBe(true);
    expect(cssAll).toMatch(/body\.has-dialog\s*\{[^}]*overflow:\s*hidden/);
    [...w.document.querySelectorAll('.paint-dialog button')].find((b) => flat(b.textContent) === 'Sluiten').click();
    expect(w.document.body.classList.contains('has-dialog')).toBe(false);
  });
});

// ---------- planner: time to minutes ----------
describe('Level time in minutes', () => {
  it('levelPlan gives a numeric minutes value per level, longest for Beginner and shortest for Gevorderd', async () => {
    const { levelPlan } = await load('planner-logic.js');
    for (const project of data.projects) {
      const m = ['Beginner', 'Gemiddeld', 'Gevorderd'].map((level) => levelPlan(project.id, level).minutes);
      m.forEach((v) => expect(Number.isFinite(v), `${project.id} minutes`).toBe(true));
      expect(m[0], `${project.id} Beginner > Gemiddeld`).toBeGreaterThan(m[1]);
      expect(m[1], `${project.id} Gemiddeld > Gevorderd`).toBeGreaterThan(m[2]);
    }
  });

  it('the level bars follow the minutes: Beginner full, the others shorter', async () => {
    const w = await rendered['klusplanner.html (stap 1 met niveau)']();
    const bars = [...w.document.querySelectorAll('.level-compare .level-bar')].map((b) => parseInt(b.style.getPropertyValue('--bar'), 10));
    expect(bars).toHaveLength(3);
    expect(bars[0]).toBe(100);
    expect(bars[0]).toBeGreaterThan(bars[1]);
    expect(bars[1]).toBeGreaterThan(bars[2]);
  });
});

// ---------- Home: Unsplash credit ----------
describe('Home: photo credit (ronde 6 story 5: "Unsplash ook op de home")', () => {
  it('has a small line "Sfeerfoto\'s: Unsplash" (only the mood photos are known to come from there) with a safe link to unsplash.com', () => {
    const d = win('index.html').document;
    const credit = d.querySelector('.photo-credit');
    expect(credit, '.photo-credit on the home').not.toBeNull();
    expect(flat(credit.textContent)).toMatch(/Sfeerfoto's: Unsplash/);
    const link = credit.querySelector('a[href^="https://unsplash.com"]');
    expect(link, 'link to unsplash.com').not.toBeNull();
    expect(link.getAttribute('rel')).toMatch(/noopener/);
  });
});

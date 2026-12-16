// US-02.3 (rest): Sofie next to the text box in the hero, and a greeting by name.
//
// Conventions (the build must follow these):
// - index.html: section.hero > div.hero-grid with div.hero-text (baseline, greeting, h1, sub, form,
//   hero-actions) followed by figure.hero-advisor (img + figcaption). All static HTML.
// - p.hero-greeting[data-greeting][hidden] sits before the h1. initProfileMenu fills every
//   [data-greeting] with "Dag <name>" and unhides it when a profile is stored.
// - initHeroPlanner sets `hidden` on figure.hero-advisor when the planner starts.
// - main.js fetches data/mockdata.json once and shares it between profile menu and hero planner.
// - The skip link "Naar de inhoud" is already tested for every page (online-navigation.test.js, TC-01.4.f).
import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const src = resolve(process.cwd(), 'src');
const read = (file) => readFileSync(resolve(src, file), 'utf8');
const html = read('index.html');
const mainJs = read('js/main.js');
const data = JSON.parse(read('data/mockdata.json'));
const sofie = data.advisors.find((a) => a.name === 'Sofie');
const mod = (f) => import(/* @vite-ignore */ resolve(src, 'js', f));

const page = () => new JSDOM(html, { url: 'http://localhost/', runScripts: 'outside-only' });
const doc = () => page().window.document;
const memoryStorage = (init = {}) => {
  const m = new Map(Object.entries(init));
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
};

describe('US-02.3 Sofie in the hero', () => {
  it('the hero has a text column followed by Sofie', () => {
    const grid = doc().querySelector('section.hero div.hero-grid');
    expect(grid).not.toBeNull();
    expect([...grid.children].map((e) => e.matches('div.hero-text') ? 'text' : e.matches('figure.hero-advisor') ? 'advisor' : e.tagName))
      .toEqual(['text', 'advisor']);
  });

  it('the text column holds the baseline, title, subtitle, form and store link in that order', () => {
    const col = doc().querySelector('.hero-grid > .hero-text');
    expect(col).not.toBeNull();
    const parts = [...col.querySelectorAll('.hero-baseline, h1, .hero-sub, form.hero-planner, .hero-actions')];
    expect(parts.map((e) => e.matches('h1') ? 'h1' : e.classList[0]))
      .toEqual(['hero-baseline', 'h1', 'hero-sub', 'hero-planner', 'hero-actions']);
  });

  it('a visitor sees the illustration of Sofie with her alt text', () => {
    const img = doc().querySelector('section.hero figure.hero-advisor img');
    expect(img).not.toBeNull();
    expect(img.getAttribute('src')).toBe('assets/images/advisor-sofie.svg');
    expect(img.getAttribute('alt')).toBe(sofie.image.alt);
  });

  it('the caption names Sofie and her department', () => {
    const caption = doc().querySelector('figure.hero-advisor figcaption');
    expect(caption).not.toBeNull();
    expect(caption.textContent).toContain('Sofie');
    expect(caption.textContent).toContain('verfafdeling');
  });

  it('the placeholder image is gone from the home page', () => {
    expect(html).not.toContain('hero-placeholder.svg');
  });

  it('the home page does not promise "Gratis, in 2 minuten"', () => {
    expect(doc().body.textContent.replace(/\s+/g, ' ')).not.toMatch(/Gratis,? in 2 minuten/i);
  });
});

describe('US-02.3 hero layout', () => {
  const rules = () => {
    const d = new JSDOM(`<style>${read('css/styles.css')}</style>`).window.document;
    const out = [];
    const walk = (list, media) => {
      for (const r of list) {
        if (r.media) walk(r.cssRules, r.media.mediaText);
        else if (r.selectorText) out.push({ sel: r.selectorText, style: r.style, media });
      }
    };
    walk(d.querySelector('style').sheet.cssRules, null);
    return out;
  };
  const tracks = (value) => {
    const expanded = value.replace(/repeat\(\s*(\d+)\s*,\s*((?:[^()]|\([^()]*\))+)\)/g, (_, n, t) => Array(+n).fill(t.trim()).join(' '));
    let flat = expanded;
    while (/\([^()]*\)/.test(flat)) flat = flat.replace(/\([^()]*\)/g, '');
    return flat.trim().split(/\s+/).filter(Boolean).length;
  };
  const gridRules = () => rules().filter((r) => r.sel.split(',').some((s) => s.trim() === '.hero-grid'));

  it('on a phone the text box and Sofie are stacked in one column', () => {
    const base = gridRules().filter((r) => !r.media);
    expect(base.length, 'base rule for .hero-grid').toBeGreaterThan(0);
    for (const r of base) {
      const cols = r.style.getPropertyValue('grid-template-columns');
      if (cols && cols !== 'none') expect(tracks(cols)).toBe(1);
      expect(r.style.getPropertyValue('display')).not.toMatch(/flex/);
    }
  });

  it('on a wider screen Sofie stands in a second column next to the text box', () => {
    const wide = gridRules().filter((r) => r.media && /min-width/.test(r.media));
    const all = gridRules().filter((r) => !r.media || /min-width/.test(r.media));
    expect(wide.some((r) => tracks(r.style.getPropertyValue('grid-template-columns') || '') === 2), 'two tracks in a min-width query').toBe(true);
    expect(all.some((r) => r.style.getPropertyValue('display') === 'grid'), 'display: grid').toBe(true);
  });

  it.each(['hero-advisor', 'hero-greeting'])('the styling of .%s does not make it visible while it has `hidden`', (cls) => {
    const all = rules();
    expect(doc().querySelector('.' + cls), `.${cls} exists`).not.toBeNull();
    const guard = all.some((r) => !r.media && r.style.getPropertyValue('display') === 'none'
      && r.sel.split(',').some((s) => [`[hidden]`, `.${cls}[hidden]`, `.hero [hidden]`].includes(s.trim())));
    const overriding = all.filter((r) => {
      const display = r.style.getPropertyValue('display');
      return display && display !== 'none'
        && r.sel.split(',').some((s) => new RegExp(`\\.${cls}(?![\\w-])[^\\s>+~]*$`).test(s.trim()) && !s.includes(':not([hidden])'));
    });
    if (!guard) expect(overriding.map((r) => r.sel)).toEqual([]);
  });
});

describe('US-02.3 Sofie makes way for the planner', () => {
  async function init(initData = data) {
    const w = page().window;
    const { initHeroPlanner } = await mod('hero-planner.js');
    initHeroPlanner({ document: w.document, data: initData });
    return w;
  }
  const submit = (w) => w.document.querySelector('form.hero-planner')
    .dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));

  it('before the visitor starts, Sofie is visible', async () => {
    const w = await init();
    const figure = w.document.querySelector('figure.hero-advisor');
    expect(figure).not.toBeNull();
    expect(figure.hidden).toBe(false);
  });

  it('once the planner starts in the hero, Sofie in the hero is hidden (the planner shows its own advisor)', async () => {
    const w = await init();
    submit(w);
    expect(w.document.querySelector('.hero .planner')).not.toBeNull();
    const figure = w.document.querySelector('figure.hero-advisor');
    expect(figure).not.toBeNull();
    expect(figure.hasAttribute('hidden')).toBe(true);
  });

  it('without JavaScript Sofie is there and the form is still a GET to klusplanner.html', () => {
    const d = new JSDOM(html).window.document;
    const form = d.querySelector('section.hero form.hero-planner');
    expect(d.querySelector('figure.hero-advisor:not([hidden])')).not.toBeNull();
    expect(form.getAttribute('action')).toBe('klusplanner.html');
    expect(form.getAttribute('method').toLowerCase()).toBe('get');
    expect(form.querySelector('textarea[name="klus"]')).not.toBeNull();
  });
});

describe('US-02.3 greeting by name', () => {
  async function open(stored, initData = data) {
    const d = doc();
    const { initProfileMenu } = await mod('profile-menu.js');
    initProfileMenu(d, memoryStorage(stored ? { 'hubo-profile': stored } : {}), initData);
    return d;
  }
  const greeting = (d) => {
    const p = d.querySelector('.hero-text p.hero-greeting[data-greeting]');
    expect(p, 'p.hero-greeting[data-greeting]').not.toBeNull();
    return p;
  };

  it('the greeting sits above the title and is hidden in the static page', () => {
    const d = doc();
    const p = greeting(d);
    expect(p.hidden).toBe(true);
    expect(p.compareDocumentPosition(d.querySelector('h1')) & 4).toBeTruthy();
  });

  it('with profile Emma the home says "Dag Emma"', async () => {
    const p = greeting(await open('emma'));
    expect(p.hidden).toBe(false);
    expect(p.textContent.trim()).toBe('Dag Emma');
  });

  it.each([null, 'piet'])('without a valid profile (stored: %s) no greeting or name is shown', async (stored) => {
    const p = greeting(await open(stored));
    expect(p.hidden).toBe(true);
    expect(p.textContent).not.toMatch(/Emma|Jeroen|Karim|piet/);
  });

  it('choosing another profile changes the name in the greeting right away', async () => {
    const d = await open(null);
    d.querySelector('button[data-profile="emma"]').click();
    expect(greeting(d).hidden).toBe(false);
    expect(greeting(d).textContent.trim()).toBe('Dag Emma');
    d.querySelector('button[data-profile="karim"]').click();
    expect(greeting(d).textContent.trim()).toBe('Dag Karim');
  });

  it('a name is shown as plain text, never as HTML', async () => {
    const custom = { ...data, profiles: data.profiles.map((p) => (p.id === 'emma' ? { ...p, name: '<b>Emma</b>' } : p)) };
    const p = greeting(await open('emma', custom));
    expect(p.textContent.trim()).toBe('Dag <b>Emma</b>');
    expect(p.children).toHaveLength(0);
  });
});

describe('US-02.3 review points', () => {
  it('the text box accepts at most 500 characters', () => {
    expect(doc().querySelector('textarea#hero-klus').getAttribute('maxlength')).toBe('500');
  });

  it('the home page downloads mockdata.json once, for both the profile menu and the planner', async () => {
    const w = page().window;
    const initProfileMenu = vi.fn();
    const initHeroPlanner = vi.fn();
    w.__import = async () => ({ initProfileMenu, initHeroPlanner });
    w.fetch = vi.fn(async () => ({ ok: true, json: async () => data }));
    // jsdom fires DOMContentLoaded by itself after parsing; dispatching it here would start main.js twice.
    w.eval(mainJs.replace(/\bimport\(/g, '__import('));
    await vi.waitFor(() => {
      expect(initProfileMenu).toHaveBeenCalledTimes(1);
      expect(initHeroPlanner).toHaveBeenCalledTimes(1);
    });
    expect(initProfileMenu.mock.calls[0][2]).toBe(data);
    expect(initHeroPlanner.mock.calls[0][0].data).toBe(data);
    expect(w.fetch).toHaveBeenCalledTimes(1);
    expect(w.fetch).toHaveBeenCalledWith('data/mockdata.json');
  });
});

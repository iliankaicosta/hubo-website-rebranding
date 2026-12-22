// Tests for US-03.7: example projects and profiles (Emma, Jeroen, Karim).
//
// Contract the build must follow:
// - src/data/mockdata.json: top-level `profiles` [{id,name,advisorId,projects:[{projectId,status}]}],
//   every project has `advisorId`, every advisor has `role` and `image: {src, alt}` (SVG in src/assets/images/).
// - src/js/profile.js exports PROFILE_KEY ('hubo-profile'), getStoredProfileId(storage),
//   setStoredProfileId(storage, id), findProfile(data, id), countByStatus(profile, status).
// - src/js/profile-menu.js exports initProfileMenu(document, storage, data). Main.js calls it.
// - Header of every page contains <div class="profile-menu"> with:
//     <button type="button" class="profile-toggle" aria-expanded="false" aria-controls="..."> (label text:
//       "Niet ingelogd" or the profile name),
//     a panel (id = aria-controls) with a link "Mijn projecten" and an element [role="group"] with
//       aria-label "Wissel profiel" holding three <button type="button" data-profile="emma|jeroen|karim">
//       (text Emma, Jeroen, Karim), plus text saying the login is simulated ("nagebootst").
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const root = process.cwd();
const src = resolve(root, 'src');
const htmlFiles = readdirSync(src).filter((f) => f.endsWith('.html'));
const data = JSON.parse(readFileSync(resolve(src, 'data/mockdata.json'), 'utf8'));
const profiles = data.profiles ?? [];
const byId = (id) => profiles.find((p) => p.id === id);
const memoryStorage = (init = {}) => {
  const m = new Map(Object.entries(init));
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), _m: m };
};
const load = (file) => new JSDOM(readFileSync(resolve(src, file), 'utf8'), { url: 'http://localhost/' + file });
const mod = (f) => import(/* @vite-ignore */ resolve(src, 'js', f));

async function open(storage, file = 'index.html') {
  const dom = new JSDOM(readFileSync(resolve(src, file), 'utf8'), { url: 'http://localhost/' + file });
  const { initProfileMenu } = await mod('profile-menu.js');
  initProfileMenu(dom.window.document, storage, data);
  return dom.window.document;
}

describe('US-03.7 dataset', () => {
  it('has exactly three profiles: emma, jeroen, karim with unique ids', () => {
    expect(profiles.map((p) => p.id).sort()).toEqual(['emma', 'jeroen', 'karim']);
    expect(profiles.map((p) => p.name)).toEqual(expect.arrayContaining(['Emma', 'Jeroen', 'Karim']));
  });

  it('every profile points to an existing advisor and existing projects with a valid status', () => {
    for (const p of profiles) {
      expect(data.advisors.some((a) => a.id === p.advisorId), `${p.id} advisor`).toBe(true);
      for (const pr of p.projects) {
        expect(data.projects.some((x) => x.id === pr.projectId), `${p.id} ${pr.projectId}`).toBe(true);
        expect(['lopend', 'vastgelopen', 'afgerond']).toContain(pr.status);
      }
    }
  });

  it('gives each persona the advisor Sofie, Joren and Amina', () => {
    const name = (id) => data.advisors.find((a) => a.id === byId(id)?.advisorId)?.name;
    expect([name('emma'), name('jeroen'), name('karim')]).toEqual(['Sofie', 'Joren', 'Amina']);
  });

  it('every advisor has a role and an illustrated image that exists', () => {
    for (const a of data.advisors) {
      expect(a.role, `${a.name} role`).toMatch(/\S/);
      expect(existsSync(resolve(src, a.image?.src ?? 'missing')), `${a.name} file`).toBe(true);
      expect(a.image.src).toMatch(/^assets\/images\/photos\/advisor-.+\.jpg$/); // TC-02.10.b
      expect(a.image.alt.length).toBeGreaterThanOrEqual(15);
      expect(a.image.alt).toContain(a.name);
      expect(a.image.alt.toLowerCase()).toContain('foto');
    }
  });
});

describe('US-03.7 profile logic', () => {
  it('TC-03.7.a: Emma has 1 running project (and 1 finished)', async () => {
    const { findProfile, countByStatus } = await mod('profile.js');
    const emma = findProfile(data, 'emma');
    expect(countByStatus(emma, 'lopend')).toBe(1);
    expect(countByStatus(emma, 'afgerond')).toBe(1);
  });

  it('Jeroen has 2 running and 0 finished, Karim 1 and 1', async () => {
    const { findProfile, countByStatus } = await mod('profile.js');
    expect([countByStatus(findProfile(data, 'jeroen'), 'lopend'), countByStatus(findProfile(data, 'jeroen'), 'afgerond')]).toEqual([2, 0]);
    // Karim's bathroom job is stuck (US-03.22): 0 running, 1 stuck, 1 finished.
    expect([countByStatus(findProfile(data, 'karim'), 'lopend'), countByStatus(findProfile(data, 'karim'), 'vastgelopen'), countByStatus(findProfile(data, 'karim'), 'afgerond')]).toEqual([0, 1, 1]);
  });

  it('keeps the exact projects per persona', () => {
    const list = (id) => byId(id)?.projects.map((p) => `${p.projectId}:${p.status}`);
    expect(list('emma')).toEqual(expect.arrayContaining(['muur-schilderen:lopend', 'rek-ophangen:afgerond']));
    expect(list('jeroen')).toEqual(expect.arrayContaining(['laminaat-leggen:lopend', 'muur-schilderen:lopend']));
    expect(list('karim')).toEqual(expect.arrayContaining(['badkamer-betegelen:vastgelopen', 'muur-schilderen:afgerond']));
  });

  it('TC-03.7.c: the advisor of the main (first running) project fits the job', async () => {
    const { findProfile } = await mod('profile.js');
    const expected = { emma: 'Sofie', jeroen: 'Joren', karim: 'Amina' };
    for (const id of Object.keys(expected)) {
      const main = findProfile(data, id).projects.find((p) => p.status !== 'afgerond');
      const project = data.projects.find((p) => p.id === main.projectId);
      const advisor = data.advisors.find((a) => a.id === project.advisorId);
      expect(advisor?.name, id).toBe(expected[id]);
    }
  });

  it('findProfile returns null for an unknown id', async () => {
    const { findProfile } = await mod('profile.js');
    expect(findProfile(data, 'piet')).toBeNull();
  });

  it('stores a valid profile and rejects an unknown one', async () => {
    const { PROFILE_KEY, getStoredProfileId, setStoredProfileId } = await mod('profile.js');
    expect(PROFILE_KEY).toBe('hubo-profile');
    const s = memoryStorage();
    expect(getStoredProfileId(s)).toBeNull();
    expect(setStoredProfileId(s, 'jeroen')).toBe(true);
    expect(getStoredProfileId(s)).toBe('jeroen');
    expect(setStoredProfileId(s, 'piet')).toBe(false);
    expect(getStoredProfileId(s)).toBe('jeroen');
  });

  it('returns null for an unknown stored value or a storage that throws', async () => {
    const { getStoredProfileId } = await mod('profile.js');
    expect(getStoredProfileId(memoryStorage({ 'hubo-profile': 'piet' }))).toBeNull();
    expect(getStoredProfileId(memoryStorage({ 'hubo-profile': '{kapot' }))).toBeNull();
    expect(getStoredProfileId({ getItem: () => { throw new Error('blocked'); } })).toBeNull();
  });
});

describe('US-03.7 profile menu in the header', () => {
  it.each(htmlFiles)('%s has a profile menu in the header with the demo group', (file) => {
    const menu = load(file).window.document.querySelector('header.site-header .profile-menu');
    expect(menu).not.toBeNull();
    const toggle = menu.querySelector('button.profile-toggle');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(menu.querySelector('#' + toggle.getAttribute('aria-controls'))).not.toBeNull();
    expect(toggle.textContent).toContain('Niet ingelogd');
    const link = [...menu.querySelectorAll('a')].find((a) => a.textContent.trim() === 'Mijn projecten');
    expect(link).toBeTruthy();
    const group = menu.querySelector('[role="group"]');
    expect(group.getAttribute('aria-label')).toBe('Wissel profiel');
    const buttons = [...group.querySelectorAll('button[type="button"][data-profile]')];
    expect(buttons.map((b) => [b.dataset.profile, b.textContent.trim()])).toEqual([['emma', 'Emma'], ['jeroen', 'Jeroen'], ['karim', 'Karim']]);
    expect(menu.textContent).toMatch(/nagebootst/i);
  });

  it('has the same header on every page (apart from aria-current)', () => {
    const shape = (f) => {
      const h = load(f).window.document.querySelector('header.site-header');
      h.querySelectorAll('[aria-current]').forEach((e) => e.removeAttribute('aria-current'));
      return h.outerHTML;
    };
    for (const f of htmlFiles) expect(shape(f), f).toBe(shape(htmlFiles[0]));
  });

  it('opens and closes the menu with the toggle button (aria-expanded)', async () => {
    const d = await open(memoryStorage());
    const toggle = d.querySelector('.profile-toggle');
    toggle.click();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    toggle.click();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
  });

  it('TC-03.7.b: choosing Jeroen shows his name, saves it and keeps it after reload', async () => {
    const { findProfile, countByStatus, getStoredProfileId } = await mod('profile.js');
    const storage = memoryStorage();
    const d = await open(storage);
    d.querySelector('.profile-toggle').click();
    d.querySelector('button[data-profile="jeroen"]').click();
    expect(storage._m.get('hubo-profile')).toBe('jeroen');
    expect(d.querySelector('.profile-toggle').textContent).toContain('Jeroen');
    expect(d.querySelector('.profile-toggle').textContent).not.toContain('Niet ingelogd');

    const after = await open(storage, 'winkel.html'); // a new page load
    expect(after.querySelector('.profile-toggle').textContent).toContain('Jeroen');
    expect(countByStatus(findProfile(data, getStoredProfileId(storage)), 'lopend')).toBe(2);
  });

  it('falls back to not logged in when the stored profile is unknown', async () => {
    const d = await open(memoryStorage({ 'hubo-profile': 'piet' }));
    expect(d.querySelector('.profile-toggle').textContent).toContain('Niet ingelogd');
  });

  it('profile buttons are real buttons reachable by keyboard (no negative tabindex)', async () => {
    const d = await open(memoryStorage());
    const buttons = [...d.querySelectorAll('.profile-menu [role="group"] button')];
    expect(buttons).toHaveLength(3);
    for (const b of buttons) {
      expect(b.tagName).toBe('BUTTON');
      expect(b.getAttribute('tabindex')).not.toBe('-1');
      expect(b.textContent.trim()).toMatch(/\S/);
    }
  });
});

describe('US-03.7 review: visible label for the profile group', () => {
  it.each(htmlFiles)('%s shows "Wissel profiel" as visible text that labels the group', (file) => {
    const doc = load(file).window.document;
    const group = doc.querySelector('.profile-menu [role="group"]');
    const labelId = group.getAttribute('aria-labelledby');
    expect(labelId, 'aria-labelledby').toBeTruthy();
    const label = doc.getElementById(labelId);
    expect(label).not.toBeNull();
    expect(label.textContent.trim()).toBe('Wissel profiel');
    expect(label.hasAttribute('hidden')).toBe(false);
    expect(label.closest('.profile-panel')).not.toBeNull();
  });
});

describe('US-03.7 review: storage errors and keyboard', () => {
  const throwingStorage = () => ({ getItem: () => null, setItem: () => { throw new Error('quota'); } });

  it('shows the chosen name even when saving fails, without an error', async () => {
    const { setStoredProfileId } = await mod('profile.js');
    const storage = throwingStorage();
    expect(setStoredProfileId(storage, 'karim')).toBe(false);
    const dom = new JSDOM(readFileSync(resolve(src, 'index.html'), 'utf8'), { url: 'http://localhost/index.html' });
    const errors = [];
    dom.window.addEventListener('error', (e) => errors.push(e.message));
    const { initProfileMenu } = await mod('profile-menu.js');
    initProfileMenu(dom.window.document, storage, data);
    const d = dom.window.document;
    d.querySelector('.profile-toggle').click();
    d.querySelector('button[data-profile="karim"]').click();
    expect(errors).toEqual([]);
    expect(d.querySelector('.profile-toggle').textContent).toContain('Karim');
    expect(d.querySelector('button[data-profile="karim"]').getAttribute('aria-pressed')).toBe('true');
  });

  it('closes the open panel with Escape and puts the focus back on the toggle', async () => {
    const d = await open(memoryStorage());
    const toggle = d.querySelector('.profile-toggle');
    toggle.click();
    const inside = d.querySelector('button[data-profile="emma"]');
    inside.focus();
    inside.dispatchEvent(new d.defaultView.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(d.getElementById(toggle.getAttribute('aria-controls')).classList.contains('is-open')).toBe(false);
    expect(d.activeElement).toBe(toggle);
  });

  it('closes the open panel with a click outside the menu', async () => {
    const d = await open(memoryStorage());
    const toggle = d.querySelector('.profile-toggle');
    toggle.click();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    d.querySelector('main').click();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(d.getElementById(toggle.getAttribute('aria-controls')).classList.contains('is-open')).toBe(false);
  });

  it('keeps the panel open after a click inside the panel', async () => {
    const d = await open(memoryStorage());
    const toggle = d.querySelector('.profile-toggle');
    toggle.click();
    d.querySelector('.profile-note').click();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
  });
});

describe('US-03.7 review: no dead button when the script does not load', () => {
  const css = readFileSync(resolve(src, 'css/styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const rules = [...css.matchAll(/([^{}@]+)\{([^{}]*)\}/g)].map(([, sel, body]) => ({ sel: sel.trim(), body }));
  const hides = (r) => /display\s*:\s*none/.test(r.body);

  it('marks the menu as ready only after initProfileMenu has run', async () => {
    const dom = load('index.html');
    const d = dom.window.document;
    expect(d.querySelector('.profile-menu').classList.contains('is-ready')).toBe(false);
    const { initProfileMenu } = await mod('profile-menu.js');
    initProfileMenu(d, memoryStorage(), data);
    expect(d.querySelector('.profile-menu').classList.contains('is-ready')).toBe(true);
  });

  // Changed 22 Dec (evening): with JavaScript the button is there from the start, so the header does not jump.
  // Without JavaScript, or when the menu cannot start, there is no button.
  it('hides the toggle in the CSS without JavaScript and when the menu cannot start', () => {
    const rule = rules.find((r) => hides(r) && r.sel.includes('html:not(.js) .profile-menu:not(.is-ready)') && r.sel.includes('.profile-menu.is-failed') && r.sel.includes('.profile-toggle'));
    expect(rule).toBeTruthy();
    expect(readFileSync(resolve(src, 'js/main.js'), 'utf8')).toMatch(/profile-menu'\)\?\.classList\.add\('is-failed'\)/);
  });

  it('only collapses the panel under .is-ready', () => {
    const collapsing = rules.filter((r) => hides(r) && r.sel.includes('.profile-panel'));
    expect(collapsing.length).toBeGreaterThan(0);
    for (const r of collapsing) expect(r.sel, r.sel).toContain('.is-ready');
  });
});

describe('US-03.7 review: example projects show honest placeholders', () => {
  it('every project with a placeholder image says "Plaatshouder" and promises no photo', () => {
    const placeholders = data.projects.filter((p) => /placeholder/i.test(p.image?.src ?? ''));
    // Since 21 dec (Ilian: no template visuals) every project has a photo; the rule stays for any new placeholder.
    for (const p of placeholders) {
      expect(p.image.alt, p.id).toMatch(/^Plaatshouder/);
      expect(p.image.alt.toLowerCase(), p.id).not.toMatch(/foto/);
    }
  });
});

describe('US-03.7 review: advisor illustrations follow the brand', () => {
  const files = readdirSync(resolve(src, 'assets/images')).filter((f) => /^advisor-.*\.svg$/.test(f));
  const allowed = ['#263573', '#e61f3b', '#ffffff', '#fff', '#e9ebf3', '#d3d7e7', '#e8b999', '#f1c9ab'];

  it('has an illustration for each advisor', () => {
    expect(files.length).toBeGreaterThanOrEqual(3);
  });

  describe.each(files)('%s', (file) => {
    const svg = readFileSync(resolve(src, 'assets/images', file), 'utf8');
    it('has no editor metadata, comments or XML declaration', () => {
      expect(svg).not.toMatch(/<\?xml/i);
      expect(svg).not.toMatch(/data-name=/i);
      expect(svg).not.toMatch(/<metadata/i);
      expect(svg).not.toMatch(/<!--/);
      expect(svg).not.toMatch(/sodipodi|inkscape/i);
    });
    it('uses only brand colors and the approved skin tones', () => {
      const colors = [...svg.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
      expect(colors.length).toBeGreaterThan(0);
      for (const c of colors) expect(allowed, c).toContain(c);
    });
  });
});

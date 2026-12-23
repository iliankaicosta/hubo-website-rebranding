// Ronde 6, story US-03.22: project cards with photo, status, progress, cost and leftover material.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const src = resolve(process.cwd(), 'src');
const htmlOf = (file) => readFileSync(resolve(src, file), 'utf8');
const realData = JSON.parse(htmlOf('data/mockdata.json'));
const load = (file) => import(/* @vite-ignore */ resolve(src, 'js', file));

// Own fixture, so these tests do not depend on the demo texts. Emma is the active profile.
const wallPlan = { width: 450, height: 260, answer3: 'Een muur met oude verf', answer4: 'Zijdeglans', level: 'Beginner' };
const floorPlan = { width: 500, height: 400, answer3: 'Kale betonvloer', answer4: 'Recht, evenwijdig aan de muur', level: 'Gemiddeld' };
const rackPlan = { width: 120, height: 200, answer3: 'Gipsplaten muur', answer4: 'Lichte spullen, zoals boeken', level: 'Beginner' };
const bathDraft = { width: 300, height: 250, answer3: 'Alleen de wand', level: 'Gevorderd', step: 2 };
const emma = [
  { projectId: 'muur-schilderen', status: 'lopend', title: 'Slaapkamermuur', plan: wallPlan, progress: 60, cost: 370.9, photo: 'assets/images/projects/slaapkamer.jpg', leftover: ['1 liter witte muurverf', '2 rollen afplaktape'] },
  { projectId: 'rek-ophangen', status: 'afgerond', title: 'Wandrek in de hal', statusLabel: 'Afgerond op 14 oktober', plan: rackPlan, progress: 100 },
  { projectId: 'laminaat-leggen', status: 'vastgelopen', title: 'Living: laminaat', plan: floorPlan, progress: 35, stuckReason: 'De vloer blijkt niet vlak.' },
  { projectId: 'badkamer-betegelen', status: 'lopend', title: 'Badkamerwand', draft: bathDraft, progress: 10 },
];
const fixture = { ...realData, profiles: realData.profiles.map((p) => ({ ...p, projects: p.id === 'emma' ? emma : [] })) };

const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const $ = (w, sel) => w.document.querySelector(sel);
const $$ = (w, sel) => [...w.document.querySelectorAll(sel)];
const euro = (n) => `€ ${n.toFixed(2).replace('.', ',')}`;

async function open({ w = new JSDOM(htmlOf('mijn-projecten.html'), { url: 'http://localhost/mijn-projecten.html' }).window, profile = 'emma', data = fixture } = {}) {
  if (profile) w.localStorage.setItem('hubo-profile', profile);
  const { initProjectsPage } = await load('projects-page.js');
  await initProjectsPage({ document: w.document, data, storage: w.localStorage });
  return w;
}
const reopen = (w) => open({ w, profile: null });
const card = (w, id) => {
  const el = $(w, `main#inhoud article.project-card[data-project="${id}"]`);
  expect(el, `card ${id}`).not.toBeNull();
  return el;
};
const inSection = (w, section) => $$(w, `main#inhoud section.${section} article.project-card`).map((c) => c.dataset.project);
const button = (el, text) => [...el.querySelectorAll('button')].find((b) => flat(b.textContent).toLowerCase().includes(text.toLowerCase()));

afterEach(() => vi.resetModules());

describe('TC-03.22.a: a project card shows photo, status, progress, cost and leftover', () => {
  it('shows a photo of the room', async () => {
    const c = card(await open(), 'muur-schilderen');
    const img = c.querySelector('img.project-photo');
    expect(img?.getAttribute('src')).toBe('assets/images/projects/slaapkamer.jpg');
    expect(img.getAttribute('alt')).toMatch(/\S/);
    // Changed 21 Dec (optimalisaties, ronde 1): the footer says it once.
    expect(flat(c.textContent)).not.toContain('Voorbeeldfoto');
  });

  it('without its own photo the card still shows the existing placeholder image', async () => {
    const c = card(await open(), 'badkamer-betegelen');
    const img = c.querySelector('img.project-photo');
    expect(img?.getAttribute('src')).toBe(realData.projects.find((p) => p.id === 'badkamer-betegelen').image.src);
    // Changed 21 Dec (optimalisaties, ronde 1): the footer says it once.
    expect(flat(c.textContent)).not.toContain('Voorbeeldfoto');
  });

  it.each([
    ['muur-schilderen', 'Bezig', 'bezig'],
    ['laminaat-leggen', 'Vastgelopen', 'vastgelopen'],
    ['rek-ophangen', 'Afgerond', 'afgerond'],
  ])('%s has the status chip "%s" and data-status "%s"', async (id, label, key) => {
    const c = card(await open(), id);
    expect(flat(c.querySelector('.project-status')?.textContent)).toContain(label);
    expect(c.dataset.status).toBe(key);
  });

  it('a finished project can still show its date next to the chip', async () => {
    const c = card(await open(), 'rek-ophangen');
    expect(flat(c.textContent)).toContain('Afgerond op 14 oktober');
  });

  it('shows the progress as a percentage and as a progress bar', async () => {
    const c = card(await open(), 'muur-schilderen');
    expect(flat(c.querySelector('.project-progress-value')?.textContent)).toBe('60%');
    const bar = c.querySelector('[role="progressbar"]');
    expect(bar?.getAttribute('aria-valuenow')).toBe('60');
    expect(bar.getAttribute('aria-valuemin')).toBe('0');
    expect(bar.getAttribute('aria-valuemax')).toBe('100');
    expect(bar.getAttribute('aria-label') ?? bar.getAttribute('aria-labelledby')).toBeTruthy();
  });

  it('shows the total cost from the data field "cost"', async () => {
    const c = card(await open(), 'muur-schilderen');
    expect(flat(c.querySelector('.project-cost')?.textContent)).toContain('€ 370,90');
  });

  it('calculates the total cost from the plan and level when there is no "cost" field', async () => {
    const { buildMaterials } = await load('planner-logic.js');
    const total = buildMaterials('laminaat-leggen', floorPlan.width, floorPlan.height, realData, floorPlan.level).total;
    const c = card(await open(), 'laminaat-leggen');
    expect(flat(c.querySelector('.project-cost')?.textContent)).toContain(euro(total));
  });

  it('says "Nog niet berekend" for a project that only has a draft', async () => {
    const c = card(await open(), 'badkamer-betegelen');
    expect(flat(c.querySelector('.project-cost')?.textContent)).toContain('Nog niet berekend');
  });

  it('lists the leftover material from the data field "leftover"', async () => {
    const c = card(await open(), 'muur-schilderen');
    const text = flat(c.querySelector('.project-leftover')?.textContent);
    expect(text).toContain('1 liter witte muurverf');
    expect(text).toContain('2 rollen afplaktape');
  });

  it('says "Niets over" for a finished project without leftover and "Nog niet bekend" for a running one', async () => {
    const w = await open();
    expect(flat(card(w, 'rek-ophangen').querySelector('.project-leftover')?.textContent)).toContain('Niets over');
    expect(flat(card(w, 'laminaat-leggen').querySelector('.project-leftover')?.textContent)).toContain('Nog niet bekend');
  });

  it('shows text from the data as plain text', async () => {
    const evil = '<img src="x" class="injected">';
    const data = { ...fixture, profiles: fixture.profiles.map((p) => ({ ...p, projects: p.projects.map((x) => ({ ...x, leftover: [evil], stuckReason: evil })) })) };
    const w = await open({ data });
    expect($(w, 'main .injected')).toBeNull();
  });
});

describe('TC-03.22.b: marking a project as finished', () => {
  it('"Markeer als afgerond" moves a running project to Afgeronde projecten at 100%', async () => {
    const w = await open();
    expect(inSection(w, 'projects-done')).toEqual(['rek-ophangen']);
    button(card(w, 'muur-schilderen'), 'Markeer als afgerond').click();
    expect(inSection(w, 'projects-done').sort()).toEqual(['muur-schilderen', 'rek-ophangen']);
    expect(inSection(w, 'projects-running')).not.toContain('muur-schilderen');
    const c = card(w, 'muur-schilderen');
    expect(c.dataset.status).toBe('afgerond');
    expect(flat(c.querySelector('.project-status')?.textContent)).toContain('Afgerond');
    expect(flat(c.querySelector('.project-progress-value')?.textContent)).toBe('100%');
    expect(c.querySelector('[role="progressbar"]')?.getAttribute('aria-valuenow')).toBe('100');
  });

  it('the button is only there for a running (Bezig) project', async () => {
    const w = await open();
    expect(card(w, 'rek-ophangen').querySelector('button.project-finish')).toBeNull();
    expect(card(w, 'muur-schilderen').querySelector('button.project-finish')).not.toBeNull();
  });

  it('stays finished after starting the page again, stored per profile under "hubo-projecten:<profile>"', async () => {
    const w = await open();
    button(card(w, 'muur-schilderen'), 'Markeer als afgerond').click();
    expect(w.localStorage.getItem('hubo-projecten:emma')).not.toBeNull();
    expect(w.localStorage.getItem('hubo-projecten:karim')).toBeNull();
    await reopen(w);
    expect(inSection(w, 'projects-done')).toContain('muur-schilderen');
    expect($$(w, 'article.project-card[data-project="muur-schilderen"]')).toHaveLength(1);
  });

  it('a finished project can be reopened with "Heropen" and is Bezig again', async () => {
    const w = await open();
    button(card(w, 'rek-ophangen'), 'Heropen').click();
    expect(inSection(w, 'projects-running')).toContain('rek-ophangen');
    expect(inSection(w, 'projects-done')).not.toContain('rek-ophangen');
    expect(card(w, 'rek-ophangen').dataset.status).toBe('bezig');
    await reopen(w);
    expect(inSection(w, 'projects-running')).toContain('rek-ophangen');
  });
});

describe('TC-03.22.c: marking a project as stuck', () => {
  async function getStuck(w, id, reason) {
    button(card(w, id), 'Meld vastgelopen').click();
    const c = card(w, id);
    const input = c.querySelector('input[type="text"], input:not([type]), textarea');
    expect(input, 'reason field').not.toBeNull();
    const labelled = input.getAttribute('aria-label') || (input.id && $(w, `label[for="${input.id}"]`)) || input.closest('label');
    expect(labelled, 'the reason field has a label').toBeTruthy();
    input.value = reason;
    input.dispatchEvent(new w.Event('input', { bubbles: true }));
    button(c, 'Bevestig').click();
  }

  it('asks for a short reason, then shows status Vastgelopen, the reason and a link to an expert', async () => {
    const w = await open();
    await getStuck(w, 'muur-schilderen', 'De verf blijft druipen.');
    const c = card(w, 'muur-schilderen');
    expect(c.dataset.status).toBe('vastgelopen');
    expect(flat(c.querySelector('.project-status')?.textContent)).toContain('Vastgelopen');
    expect(flat(c.querySelector('.project-stuck-reason')?.textContent)).toContain('De verf blijft druipen.');
    const help = c.querySelector('a.project-help');
    expect(flat(help?.textContent)).toBe('Vraag hulp van een expert');
    expect(help.getAttribute('href')).toBe('winkel.html?klus=muur-schilderen');
  });

  it('a stuck project from the data shows its reason and the help link at once', async () => {
    const c = card(await open(), 'laminaat-leggen');
    expect(flat(c.querySelector('.project-stuck-reason')?.textContent)).toContain('De vloer blijkt niet vlak.');
    expect(c.querySelector('a.project-help')?.getAttribute('href')).toBe('winkel.html?klus=laminaat-leggen');
  });

  it('a project that is not stuck shows no reason and no help link', async () => {
    const c = card(await open(), 'muur-schilderen');
    expect(c.querySelector('.project-stuck-reason')).toBeNull();
    expect(c.querySelector('a.project-help')).toBeNull();
  });

  it('"Toch weer verder" puts a stuck project back to Bezig', async () => {
    const w = await open();
    button(card(w, 'laminaat-leggen'), 'Toch weer verder').click();
    const c = card(w, 'laminaat-leggen');
    expect(c.dataset.status).toBe('bezig');
    expect(c.querySelector('a.project-help')).toBeNull();
  });

  it('keeps the stuck status and reason after starting the page again, per profile', async () => {
    const w = await open();
    await getStuck(w, 'muur-schilderen', 'Ik weet niet welke pluggen ik nodig heb.');
    expect(w.localStorage.getItem('hubo-projecten:emma')).not.toBeNull();
    await reopen(w);
    const c = card(w, 'muur-schilderen');
    expect(c.dataset.status).toBe('vastgelopen');
    expect(flat(c.querySelector('.project-stuck-reason')?.textContent)).toContain('Ik weet niet welke pluggen ik nodig heb.');
  });
});

describe('TC-03.22.d: the example profiles in mockdata.json cover all three statuses', () => {
  const all = realData.profiles.flatMap((p) => p.projects);

  it.each(['lopend', 'afgerond', 'vastgelopen'])('there is a project with status "%s"', (status) => {
    expect(all.some((p) => p.status === status)).toBe(true);
  });

  it('a stuck project has a reason in "stuckReason"', () => {
    for (const p of all.filter((x) => x.status === 'vastgelopen')) expect(p.stuckReason).toMatch(/\S/);
  });

  it('every project has "progress" between 0 and 100', () => {
    for (const p of all) {
      expect(Number.isInteger(p.progress), p.title).toBe(true);
      expect(p.progress).toBeGreaterThanOrEqual(0);
      expect(p.progress).toBeLessThanOrEqual(100);
    }
  });

  it('at least three projects have a "photo" under assets/images/projects/ and a "leftover" list with text', () => {
    const withBoth = all.filter((p) => /^assets\/images\/projects\/.+\.(jpe?g|png|webp|svg)$/.test(p.photo ?? '') && Array.isArray(p.leftover) && p.leftover.every((t) => typeof t === 'string' && t.trim()));
    expect(withBoth.length).toBeGreaterThanOrEqual(3);
  });

  it('every photo that is named exists as a file', async () => {
    const { existsSync } = await import('node:fs');
    for (const p of all.filter((x) => x.photo)) expect(existsSync(resolve(src, p.photo)), p.photo).toBe(true);
  });
});

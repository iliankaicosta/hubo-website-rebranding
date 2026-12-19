// Ronde 4, story 3 (US-03.8): the page "Mijn projecten", resuming the planner and example plans.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const root = process.cwd();
const src = resolve(root, 'src');
const htmlOf = (file) => readFileSync(resolve(src, file), 'utf8');
const data = JSON.parse(htmlOf('data/mockdata.json'));
const load = (file) => import(/* @vite-ignore */ resolve(src, 'js', file));

// Own fixture, so the page behaviour does not depend on the exact demo texts.
const wall = { width: 450, height: 260, answer3: 'Een muur met oude verf', answer4: 'Zijdeglans', level: 'Beginner' };
const floor = { width: 500, height: 400, answer3: 'Tegels', answer4: 'Recht, evenwijdig aan de muur', level: 'Gemiddeld' };
const tiles = { width: 300, height: 250, answer3: 'Alleen de wand', answer4: 'Grijs', level: 'Gevorderd' };
const doneWall = { width: 600, height: 280, answer3: 'Een ruwe of beschadigde muur', answer4: 'Mat', level: 'Gevorderd' };
const running = (projectId, title, rest) => ({ projectId, title, status: 'lopend', ...rest });
const done = (projectId, title, statusLabel, plan) => ({ projectId, title, status: 'afgerond', statusLabel, plan });
const projectsOf = {
  emma: [running('muur-schilderen', 'Slaapkamermuur schilderen', { draft: { ...wall, step: 3 } })],
  jeroen: [
    running('laminaat-leggen', 'Living: laminaat', { plan: floor }),
    running('muur-schilderen', 'Gang schilderen', { draft: { ...wall, step: 2 } }),
  ],
  karim: [
    running('badkamer-betegelen', 'Badkamerwand betegelen', { plan: tiles }),
    done('muur-schilderen', 'Muur in de hal', 'Afgerond op 2 november', doneWall),
  ],
};
const fixture = { ...data, profiles: data.profiles.map((p) => ({ ...p, projects: projectsOf[p.id] })) };

const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const $ = (w, sel) => w.document.querySelector(sel);
const $$ = (w, sel) => [...w.document.querySelectorAll(sel)];
const windowFor = (file, suffix = '') => new JSDOM(htmlOf(file), { url: `http://localhost/${file}${suffix}` }).window;

async function open({ profile, draft, plan, data: d = fixture, menu = false } = {}) {
  const w = windowFor('mijn-projecten.html');
  if (profile) w.localStorage.setItem('hubo-profile', profile);
  const store = await load('plan-store.js');
  if (draft) store.saveDraft(w.localStorage, draft);
  if (plan) store.savePlan(w.localStorage, plan);
  if (menu) (await load('profile-menu.js')).initProfileMenu(w.document, w.localStorage, d);
  const { initProjectsPage } = await load('projects-page.js');
  await initProjectsPage({ document: w.document, data: d, storage: w.localStorage });
  return w;
}
const ids = (w, section) => $$(w, `main#inhoud section.${section} article.project-card`).map((c) => c.dataset.project);
const card = (w, id) => {
  const el = $(w, `main#inhoud article.project-card[data-project="${id}"]`);
  expect(el, `card ${id}`).not.toBeNull();
  const links = [...el.querySelectorAll('a:not(.project-help):not(.project-photo-link)')];
  return {
    text: flat(el.textContent),
    status: flat(el.querySelector('.project-step')?.textContent),
    links: links.map((a) => [flat(a.textContent), a.getAttribute('href')]),
  };
};

describe('the page mijn-projecten.html', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it('has one heading "Mijn projecten", the site header and footer, and loads its script as a module', () => {
    const w = windowFor('mijn-projecten.html');
    expect($$(w, 'h1').map((h) => flat(h.textContent))).toEqual(['Mijn projecten']);
    expect($(w, 'header.site-header')).not.toBeNull();
    expect($(w, 'footer.site-footer')).not.toBeNull();
    expect($(w, 'script[type="module"][src="js/projects-page.js"]')).not.toBeNull();
  });

  it('the script starts by itself with data/mockdata.json', async () => {
    const w = windowFor('mijn-projecten.html');
    w.localStorage.setItem('hubo-profile', 'karim');
    const fetchMock = vi.fn(async () => ({ ok: true, json: async () => fixture }));
    vi.stubGlobal('window', w);
    vi.stubGlobal('document', w.document);
    vi.stubGlobal('localStorage', w.localStorage);
    vi.stubGlobal('fetch', fetchMock);
    vi.resetModules();
    await load('projects-page.js');
    await vi.waitFor(() => expect($$(w, 'article.project-card')).toHaveLength(2));
    expect(fetchMock).toHaveBeenCalledWith('data/mockdata.json');
  });
});

describe('the link "Mijn projecten" in the profile menu', () => {
  it.each(readdirSync(src).filter((f) => f.endsWith('.html')))('%s points it to the overview', (file) => {
    const link = $$(windowFor(file), '.profile-menu a').find((a) => flat(a.textContent) === 'Mijn projecten');
    expect(link?.getAttribute('href')).toBe('mijn-projecten.html');
  });
});

describe('the projects of a profile', () => {
  it('TC-03.8.a: Karim sees 1 running and 1 finished project, from the real mockdata', async () => {
    const w = await open({ profile: 'karim', data });
    expect(ids(w, 'projects-running')).toEqual(['badkamer-betegelen']);
    expect(ids(w, 'projects-done')).toEqual(['muur-schilderen']);
  });

  it('Emma\'s wall in the real mockdata is a planner that stopped at step 3', async () => {
    const w = await open({ profile: 'emma', data });
    expect(card(w, 'muur-schilderen').links).toEqual([['Hervat', 'klusplanner.html?hervat=muur-schilderen#stap-3']]);
  });

  it.each(['emma', 'jeroen', 'karim'])('every project of %s in the real mockdata has a title, a status and a link', async (profile) => {
    const w = await open({ profile, data });
    const cards = $$(w, 'main#inhoud article.project-card');
    expect(cards).toHaveLength(data.profiles.find((p) => p.id === profile).projects.length);
    for (const project of data.profiles.find((p) => p.id === profile).projects) {
      expect(project.title).toMatch(/\S/);
      const shown = card(w, project.projectId);
      expect(shown.text).toContain(project.title);
      expect(shown.status).toMatch(/\S/);
      expect(shown.links).toHaveLength(1);
    }
  });

  it('the two groups have the headings "Lopende klussen" and "Afgeronde projecten"', async () => {
    const w = await open({ profile: 'karim' });
    expect(flat($(w, 'section.projects-running h2')?.textContent)).toBe('Lopende klussen');
    expect(flat($(w, 'section.projects-done h2')?.textContent)).toBe('Afgeronde projecten');
  });

  it('a card shows the title of the job', async () => {
    const w = await open({ profile: 'karim' });
    expect(card(w, 'badkamer-betegelen').text).toContain('Badkamerwand betegelen');
  });

  it('a planner in progress shows its step and a link "Hervat" to that step', async () => {
    const w = await open({ profile: 'jeroen' });
    const c = card(w, 'muur-schilderen');
    expect(c.status).toBe('Planner bezig: stap 2 van 4');
    expect(c.links).toEqual([['Hervat', 'klusplanner.html?hervat=muur-schilderen#stap-2']]);
  });

  it('a running job with a plan says "Plan klaar" and links to that klusplan', async () => {
    const w = await open({ profile: 'jeroen' });
    const c = card(w, 'laminaat-leggen');
    expect(c.status).toBe('Plan klaar');
    expect(c.links).toEqual([['Bekijk mijn klusplan', 'klusplan.html?voorbeeld=laminaat-leggen']]);
  });

  it('a finished job shows when it was finished and links to "Bekijk plan opnieuw"', async () => {
    const w = await open({ profile: 'karim' });
    const c = card(w, 'muur-schilderen');
    expect(c.status).toBe('Afgerond op 2 november');
    expect(c.links).toEqual([['Bekijk plan opnieuw', 'klusplan.html?voorbeeld=muur-schilderen']]);
  });

  it('without finished jobs the page says "Nog geen afgeronde projecten"', async () => {
    const w = await open({ profile: 'jeroen' });
    expect(ids(w, 'projects-done')).toEqual([]);
    expect(flat($(w, 'section.projects-done')?.textContent)).toContain('Nog geen afgeronde projecten');
  });

  it('"+ Nieuw project" opens the planner', async () => {
    const w = await open({ profile: 'emma' });
    const link = $$(w, 'main#inhoud a').find((a) => flat(a.textContent).startsWith('+ Nieuw project'));
    expect(link?.getAttribute('href')).toBe('klusplanner.html');
  });

  it('a title with markup is shown as plain text', async () => {
    const evil = '<img src="x" class="injected">';
    const d = { ...fixture, profiles: fixture.profiles.map((p) => ({ ...p, projects: p.projects.map((x) => ({ ...x, title: evil })) })) };
    const w = await open({ profile: 'emma', data: d });
    expect(card(w, 'muur-schilderen').text).toContain(evil);
    expect($(w, 'main .injected')).toBeNull();
  });

  it('starting the page twice shows everything once', async () => {
    const w = await open({ profile: 'karim' });
    const { initProjectsPage } = await load('projects-page.js');
    await initProjectsPage({ document: w.document, data: fixture, storage: w.localStorage });
    expect($$(w, 'main#inhoud h1')).toHaveLength(1);
    expect($$(w, 'main#inhoud article.project-card')).toHaveLength(2);
  });

  it('switching profile in the header shows the jobs of the other profile', async () => {
    const w = await open({ profile: 'emma', menu: true });
    $(w, 'header button[data-profile="jeroen"]').click();
    await vi.waitFor(() => expect(ids(w, 'projects-running').sort()).toEqual(['laminaat-leggen', 'muur-schilderen']));
    expect(flat($(w, 'main#inhoud').textContent)).not.toContain('Slaapkamermuur schilderen');
  });
});

describe('Mijn projecten without a profile', () => {
  it('invites the visitor to choose Emma, Jeroen or Karim', async () => {
    const w = await open();
    expect(flat($(w, 'main#inhoud').textContent)).toMatch(/kies.*profiel/i);
    expect($$(w, 'main#inhoud button[data-profile]').map((b) => b.dataset.profile)).toEqual(['emma', 'jeroen', 'karim']);
    expect($$(w, 'main#inhoud article.project-card')).toHaveLength(0);
  });

  it('choosing a profile on the page remembers it and shows its jobs', async () => {
    const w = await open();
    $(w, 'main#inhoud button[data-profile="karim"]').click();
    await vi.waitFor(() => expect(ids(w, 'projects-done')).toEqual(['muur-schilderen']));
    expect(w.localStorage.getItem('hubo-profile')).toBe('karim');
  });

  it('a guest still sees the planner they started', async () => {
    const w = await open({ draft: { project: 'laminaat-leggen', ...floor, step: 2 } });
    expect(card(w, 'laminaat-leggen').links).toEqual([['Hervat', 'klusplanner.html?hervat=laminaat-leggen#stap-2']]);
  });

  it('a guest still sees the klusplan they made', async () => {
    const w = await open({ plan: { project: 'badkamer-betegelen', ...tiles } });
    expect(card(w, 'badkamer-betegelen').links).toEqual([['Bekijk mijn klusplan', 'klusplan.html']]);
  });
});

describe('own work on Mijn projecten', () => {
  it('an own draft shows as a running job with "Hervat"', async () => {
    const w = await open({ profile: 'emma', draft: { project: 'laminaat-leggen', ...floor, step: 4 } });
    expect(ids(w, 'projects-running')).toContain('laminaat-leggen');
    expect(card(w, 'laminaat-leggen').status).toBe('Planner bezig: stap 4 van 4');
  });

  it('an own saved plan shows as "Plan klaar" and links to the own klusplan', async () => {
    const w = await open({ profile: 'emma', plan: { project: 'badkamer-betegelen', ...tiles } });
    expect(ids(w, 'projects-running')).toContain('badkamer-betegelen');
    const c = card(w, 'badkamer-betegelen');
    expect(c.status).toBe('Plan klaar');
    expect(c.links).toEqual([['Bekijk mijn klusplan', 'klusplan.html']]);
  });

  it('own work replaces the example card of the same job', async () => {
    const w = await open({ profile: 'emma', draft: { project: 'muur-schilderen', ...wall, step: 4 } });
    expect($$(w, 'article.project-card[data-project="muur-schilderen"]')).toHaveLength(1);
    expect(card(w, 'muur-schilderen').status).toBe('Planner bezig: stap 4 van 4');
  });
});

describe('the saved planner draft', () => {
  const draft = { project: 'muur-schilderen', ...wall, step: 3 };
  async function store() {
    return { w: windowFor('klusplanner.html'), ...(await load('plan-store.js')) };
  }

  it('comes back as it was saved and is gone after clearing', async () => {
    const { w, saveDraft, loadDraft, clearDraft } = await store();
    saveDraft(w.localStorage, draft);
    expect(loadDraft(w.localStorage)).toEqual(draft);
    clearDraft(w.localStorage);
    expect(loadDraft(w.localStorage)).toBeNull();
  });

  it('belongs to the profile that made it', async () => {
    const { w, saveDraft, loadDraft } = await store();
    w.localStorage.setItem('hubo-profile', 'emma');
    saveDraft(w.localStorage, draft);
    w.localStorage.setItem('hubo-profile', 'karim');
    expect(loadDraft(w.localStorage)).toBeNull();
    w.localStorage.setItem('hubo-profile', 'emma');
    expect(loadDraft(w.localStorage)).toEqual(draft);
  });

  it.each([
    ['an unknown project', { ...draft, project: 'dakkapel' }],
    ['a step outside 1 to 4', { ...draft, step: 7 }],
    ['an impossible size', { ...draft, width: -3 }],
  ])('is ignored with %s', async (_what, broken) => {
    const { w, saveDraft, loadDraft } = await store();
    saveDraft(w.localStorage, draft);
    expect(loadDraft(w.localStorage)).toEqual(draft);
    saveDraft(w.localStorage, broken);
    expect(loadDraft(w.localStorage)).toBeNull();
  });
});

async function planner(suffix, { profile, draft } = {}) {
  const w = windowFor('klusplanner.html', suffix);
  if (profile) w.localStorage.setItem('hubo-profile', profile);
  if (draft) (await load('plan-store.js')).saveDraft(w.localStorage, draft);
  const { initPlanner } = await load('planner.js');
  initPlanner({ document: w.document, data: fixture, search: w.location.search });
  return w;
}
const click = (w, label) => $$(w, 'button, a').find((b) => flat(b.textContent) === label).click();
const checked = (w, name) => $(w, `input[name="${name}"]:checked`)?.value;

describe('the planner keeps a draft', () => {
  it('nothing is saved while the visitor is still on step 1', async () => {
    const w = await planner('?project=muur-schilderen');
    const { loadDraft } = await load('plan-store.js');
    expect(loadDraft(w.localStorage)).toBeNull();
  });

  it('going to step 2 and then 3 saves the step, sizes and project', async () => {
    const w = await planner('?project=muur-schilderen');
    const { loadDraft } = await load('plan-store.js');
    click(w, 'Volgende');
    expect(loadDraft(w.localStorage)).toMatchObject({ project: 'muur-schilderen', width: 400, height: 300, step: 2 });
    const width = $(w, '#breedte');
    width.value = '5,25';
    width.dispatchEvent(new w.Event('input', { bubbles: true }));
    click(w, 'Volgende');
    expect(loadDraft(w.localStorage)).toMatchObject({ project: 'muur-schilderen', width: 525, height: 300, step: 3 });
  });

  it('"Bekijk mijn klusplan" clears the draft', async () => {
    const w = await planner('?project=muur-schilderen');
    const { loadDraft } = await load('plan-store.js');
    click(w, 'Volgende');
    click(w, 'Volgende');
    $(w, 'input[name="antwoord3"]').click();
    click(w, 'Volgende');
    expect(loadDraft(w.localStorage)).toMatchObject({ step: 4 });
    w.document.addEventListener('click', (e) => e.preventDefault());
    click(w, 'Bekijk mijn klusplan');
    expect(loadDraft(w.localStorage)).toBeNull();
  });
});

describe('resuming the planner', () => {
  it('TC-03.8.b: clicking "Hervat" lands on the step where the visitor stopped', async () => {
    const own = { project: 'laminaat-leggen', ...floor, step: 3 };
    const overview = await open({ profile: 'emma', draft: own });
    const [[, href]] = card(overview, 'laminaat-leggen').links;
    const url = new URL(href, 'http://localhost/');
    const w = await planner(url.search + url.hash, { profile: 'emma', draft: own });
    expect(w.location.hash).toBe('#stap-3');
    expect(flat($(w, '.planner-main h2')?.textContent)).toBe('Wat ligt er nu op de vloer?');
    expect(checked(w, 'antwoord3')).toBe('Tegels');
  });

  it('an example draft opens with its saved answer on step 3', async () => {
    const w = await planner('?hervat=muur-schilderen#stap-3', { profile: 'emma' });
    expect(w.location.hash).toBe('#stap-3');
    expect(checked(w, 'antwoord3')).toBe('Een muur met oude verf');
  });

  it('the saved sizes are filled in', async () => {
    const w = await planner('?hervat=muur-schilderen#stap-2', { profile: 'emma' });
    expect($(w, '#breedte')?.value).toBe('4,50');
    expect($(w, '#hoogte')?.value).toBe('2,60');
  });

  it('own work for that job wins from the example', async () => {
    const own = { project: 'muur-schilderen', ...wall, width: 725, step: 2 };
    const w = await planner('?hervat=muur-schilderen#stap-2', { profile: 'emma', draft: own });
    expect($(w, '#breedte')?.value).toBe('7,25');
  });

  it('own work for another job is not mixed in', async () => {
    const own = { project: 'laminaat-leggen', ...floor, step: 2 };
    const w = await planner('?hervat=muur-schilderen#stap-2', { profile: 'emma', draft: own });
    expect($(w, '#breedte')?.value).toBe('4,50');
  });

  it('an example plan opens in the planner with all its answers', async () => {
    const w = await planner('?hervat=badkamer-betegelen#stap-4', { profile: 'karim' });
    expect(w.location.hash).toBe('#stap-4');
    expect(checked(w, 'antwoord4')).toBe('Grijs');
  });

  it('an unknown job gives a fresh planner on step 1', async () => {
    const w = await planner('?hervat=dakkapel#stap-3', { profile: 'emma' });
    expect(w.location.hash).toBe('#stap-1');
    expect($(w, '#project')?.value).toBe('');
  });
});

describe('an example klusplan', () => {
  const own = { project: 'laminaat-leggen', ...floor };
  async function klusplan(search) {
    const w = windowFor('klusplan.html', search);
    w.localStorage.setItem('hubo-profile', 'karim');
    const store = await load('plan-store.js');
    store.savePlan(w.localStorage, own);
    const { initKlusplan } = await load('klusplan.js');
    await initKlusplan({ document: w.document, data: fixture, storage: w.localStorage, search });
    return { w, saved: store.loadPlan(w.localStorage), h1: flat($(w, 'main#inhoud h1')?.textContent).toLowerCase() };
  }

  it('shows the plan of the chosen job of the active profile', async () => {
    const { w, h1 } = await klusplan('?voorbeeld=muur-schilderen');
    expect(h1).toContain('muur schilderen');
    expect(flat($(w, 'main#inhoud .plan-chips')?.textContent)).toContain('Een ruwe of beschadigde muur');
  });

  it('does not overwrite the klusplan the visitor saved', async () => {
    const { h1, saved } = await klusplan('?voorbeeld=badkamer-betegelen');
    expect(h1).toContain('betegelen');
    expect(saved).toEqual(own);
  });

  it('"Wijzig mijn antwoorden" opens the planner with that job', async () => {
    const { w } = await klusplan('?voorbeeld=muur-schilderen');
    const link = $$(w, 'main#inhoud a').find((a) => flat(a.textContent) === 'Wijzig mijn antwoorden');
    expect(link?.getAttribute('href')).toBe('klusplanner.html?hervat=muur-schilderen');
  });

  it('an unknown example shows the saved klusplan as usual', async () => {
    const { h1 } = await klusplan('?voorbeeld=dakkapel');
    expect(h1).toContain('laminaat');
  });
});

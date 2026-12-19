// Ronde 6, story US-02.13: warm, visual advisor tips.
// Agreed interface (not built yet):
//   planner-logic.js exports advisorTipCards(projectId, { level, color, width, height }, mockdata)
//     -> array of { type, icon, title, text }; type in voorbereiding | tijdens | wachttijd | veiligheid | opruimen.
//   The existing advisorTips() (strings) stays as it is (tests/advisor-help.test.js uses it).
//   planner.js fills ul.advisor-tips with li.advisor-tip[data-type] containing
//   span.advisor-tip-icon[aria-hidden="true"], .advisor-tip-title and the text.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const root = process.cwd();
const data = JSON.parse(readFileSync(resolve(root, 'src/data/mockdata.json'), 'utf8'));
const load = (file) => import(/* @vite-ignore */ resolve(root, 'src/js', file));
const TYPES = ['voorbereiding', 'tijdens', 'wachttijd', 'veiligheid', 'opruimen'];
const LEVELS = ['Beginner', 'Gemiddeld', 'Gevorderd'];
const base = { color: 'wit', width: 400, height: 300 };
const projectIds = data.projects.map((p) => p.id);

describe('TC-02.13.a: tip cards from the advisor logic', () => {
  it('gives objects with a known type, an icon, a title and a text, for every job and level', async () => {
    const { advisorTipCards } = await load('planner-logic.js');
    for (const id of projectIds) for (const level of LEVELS) {
      const tips = advisorTipCards(id, { ...base, level }, data);
      expect(tips.length, `${id} ${level}`).toBeGreaterThanOrEqual(3);
      for (const t of tips) {
        expect(TYPES, `${id} ${level}`).toContain(t.type);
        expect(t.icon && t.title && t.text, `${id} ${level}`).toBeTruthy();
      }
    }
  });
  it('has at least one "wachttijd" tip per job and level', async () => {
    const { advisorTipCards } = await load('planner-logic.js');
    for (const id of projectIds) for (const level of LEVELS) {
      const tips = advisorTipCards(id, { ...base, level }, data);
      expect(tips.some((t) => t.type === 'wachttijd'), `${id} ${level}`).toBe(true);
    }
  });
  it('suggests something fun to do while the paint dries', async () => {
    const { advisorTipCards } = await load('planner-logic.js');
    const wait = advisorTipCards('muur-schilderen', { ...base, level: 'Beginner' }, data).find((t) => t.type === 'wachttijd');
    expect(wait.text).toMatch(/koffie|serie|aflevering|volgende muur/i);
  });
  it('differs per job and per level', async () => {
    const { advisorTipCards } = await load('planner-logic.js');
    const sig = (id, level) => JSON.stringify(advisorTipCards(id, { ...base, level }, data));
    expect(new Set(projectIds.map((id) => sig(id, 'Beginner'))).size).toBe(projectIds.length);
    for (const id of projectIds) expect(new Set(LEVELS.map((l) => sig(id, l))).size, id).toBe(3);
  });
  it('throws for an unknown job', async () => {
    const { advisorTipCards } = await load('planner-logic.js');
    expect(() => advisorTipCards('onbekend', base, data)).toThrow();
  });
});

describe('TC-02.13.c: short tips', () => {
  it('keeps every text at 160 characters or fewer', async () => {
    const { advisorTipCards } = await load('planner-logic.js');
    for (const id of projectIds) for (const level of LEVELS) {
      for (const t of advisorTipCards(id, { ...base, level }, data)) expect(t.text.length, `${id} ${level} ${t.type}`).toBeLessThanOrEqual(160);
    }
  });
});

describe('TC-02.13.b: cards in the pop-up', () => {
  async function opened(project = 'muur-schilderen') {
    const search = '?project=' + project;
    const w = new JSDOM(readFileSync(resolve(root, 'src/klusplanner.html'), 'utf8'), { url: 'http://localhost/klusplanner.html' + search }).window;
    const { initPlanner } = await load('planner.js');
    initPlanner({ document: w.document, data, search });
    w.document.querySelector('button.advisor-fab').click();
    return w;
  }
  it('shows li.advisor-tip cards with a type, an aria-hidden icon and a title', async () => {
    const w = await opened();
    const cards = [...w.document.querySelectorAll('.advisor-popup li.advisor-tip')];
    expect(cards.length).toBeGreaterThanOrEqual(3);
    for (const c of cards) {
      expect(TYPES).toContain(c.dataset.type);
      expect(c.querySelector('.advisor-tip-icon')?.getAttribute('aria-hidden')).toBe('true');
      expect(c.querySelector('.advisor-tip-title')?.textContent.trim().length).toBeGreaterThan(0);
    }
  });
  it('includes a "wachttijd" card for every job', async () => {
    for (const id of projectIds) {
      const w = await opened(id);
      expect(w.document.querySelector('.advisor-popup li.advisor-tip[data-type="wachttijd"]'), id).not.toBeNull();
    }
  });
});

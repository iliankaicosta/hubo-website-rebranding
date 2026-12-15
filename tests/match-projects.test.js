// Tests for US-02.4: keyword recognition (src/js/match-projects.js), pure function.
//
// Contract:
// - matchProjects(text, projects) -> { projects, best, room }
// - projects: ALL given projects, sorted by number of keyword hits (descending),
//   ties keep the original order.
// - best: first project when it has at least 1 hit, otherwise null.
// - room: 'slaapkamer' | 'living' | 'badkamer' | null (synonyms: slaapkamer(s),
//   living/woonkamer/leefruimte -> 'living', badkamer).
// - Case, accents and simple plurals do not matter. ''/null/undefined never throw.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const data = JSON.parse(readFileSync(resolve(process.cwd(), 'src/data/mockdata.json'), 'utf8'));
const ids = (list) => list.map((p) => p.id);

const mod = () => import(/* @vite-ignore */ resolve(process.cwd(), 'src/js/match-projects.js'));
const run = async (text, projects = data.projects) => (await mod()).matchProjects(text, projects);

const testProjects = () => [
  { id: 'a', keywords: ['alpha', 'apple'] },
  { id: 'b', keywords: ['beta', 'banaan'] },
  { id: 'c', keywords: ['gamma', 'cherry'] },
];

describe('US-02.4 matchProjects with the mockdata', () => {
  it('TC-02.4.a: a bedroom colour wish puts muur schilderen first with room slaapkamer', async () => {
    const r = await run('ik wil mijn slaapkamer een nieuwe kleur geven');
    expect(r.best.id).toBe('muur-schilderen');
    expect(r.projects[0].id).toBe('muur-schilderen');
    expect(r.room).toBe('slaapkamer');
  });

  it('TC-02.4.b: new laminate in the living puts laminaat leggen first with room living', async () => {
    const r = await run('nieuw laminaat in mijn living');
    expect(r.best.id).toBe('laminaat-leggen');
    expect(r.projects[0].id).toBe('laminaat-leggen');
    expect(r.room).toBe('living');
  });

  it('TC-02.4.c: text without hits gives no best project, all 4 projects and no room', async () => {
    const r = await run('xyzzy qwerty');
    expect(r.best).toBeNull();
    expect(r.projects).toHaveLength(4);
    expect(ids(r.projects).sort()).toEqual(ids(data.projects).sort());
    expect(r.room).toBeNull();
  });

  it('puts muur schilderen first for "ik wil mijn muur verven"', async () => {
    const r = await run('ik wil mijn muur verven');
    expect(r.projects[0].id).toBe('muur-schilderen');
    expect(r.best.id).toBe('muur-schilderen');
  });

  it('puts badkamer betegelen first for "badkamer betegelen" with room badkamer', async () => {
    const r = await run('badkamer betegelen');
    expect(r.projects[0].id).toBe('badkamer-betegelen');
    expect(r.room).toBe('badkamer');
  });

  it('always returns all projects, also when there is a match', async () => {
    const r = await run('nieuw laminaat in mijn living');
    expect(r.projects).toHaveLength(4);
    expect(new Set(ids(r.projects)).size).toBe(4);
  });

  it('recognises woonkamer and leefruimte as living', async () => {
    expect((await run('laminaat in de woonkamer')).room).toBe('living');
    expect((await run('laminaat in de leefruimte')).room).toBe('living');
  });

  it('recognises the plural slaapkamers as slaapkamer', async () => {
    expect((await run('alle slaapkamers verven')).room).toBe('slaapkamer');
  });

  it('ignores capital letters', async () => {
    const r = await run('MIJN SLAAPKAMER VERVEN');
    expect(r.best.id).toBe('muur-schilderen');
    expect(r.room).toBe('slaapkamer');
  });

  it('ignores accents, e.g. "Slaapkamér"', async () => {
    const r = await run('Slaapkamér verven');
    expect(r.room).toBe('slaapkamer');
    expect(r.best.id).toBe('muur-schilderen');
  });

  it('gives no error and no match for empty text', async () => {
    for (const text of ['', null, undefined]) {
      const r = await run(text);
      expect(r.best).toBeNull();
      expect(r.projects).toHaveLength(4);
      expect(r.room).toBeNull();
    }
  });
});

describe('US-02.4 matchProjects only uses the given projects', () => {
  it('sorts the given projects by number of hits, most hits first', async () => {
    const r = await run('beta banaan alpha', testProjects());
    expect(ids(r.projects)).toEqual(['b', 'a', 'c']);
    expect(r.best.id).toBe('b');
  });

  it('keeps the original order when hits are equal', async () => {
    const r = await run('gamma beta alpha', testProjects());
    expect(ids(r.projects)).toEqual(['a', 'b', 'c']);
  });

  it('keeps the original order and has no best when nothing matches', async () => {
    const r = await run('niets', testProjects());
    expect(ids(r.projects)).toEqual(['a', 'b', 'c']);
    expect(r.best).toBeNull();
  });

  it('does not change the list that was passed in', async () => {
    const list = testProjects();
    await run('cherry', list);
    expect(ids(list)).toEqual(['a', 'b', 'c']);
  });

  it('does not return projects that were not given', async () => {
    const r = await run('muur verven laminaat', testProjects());
    expect(ids(r.projects).sort()).toEqual(['a', 'b', 'c']);
  });
});

describe('US-02.4 mockdata keywords and rooms', () => {
  const ROOMS = ['slaapkamer', 'living', 'badkamer'];

  it('every project has at least 2 non-empty keywords', () => {
    for (const p of data.projects) {
      expect(Array.isArray(p.keywords), `keywords of ${p.id}`).toBe(true);
      expect(p.keywords.length, `keywords of ${p.id}`).toBeGreaterThanOrEqual(2);
      for (const k of p.keywords) {
        expect(typeof k, `keyword of ${p.id}`).toBe('string');
        expect(k.trim(), `keyword of ${p.id}`).not.toBe('');
      }
    }
  });

  it('every project has at least 1 room from slaapkamer, living or badkamer', () => {
    for (const p of data.projects) {
      expect(Array.isArray(p.rooms), `rooms of ${p.id}`).toBe(true);
      expect(p.rooms.length, `rooms of ${p.id}`).toBeGreaterThanOrEqual(1);
      for (const r of p.rooms) expect(ROOMS, `room of ${p.id}`).toContain(r);
    }
  });
});

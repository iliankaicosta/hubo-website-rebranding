// Found while walking the demo route (22 Dec): the same thing stood in the material and again in the tools.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';
import { buildMaterials } from '../src/js/planner-logic.js';
import { toolsFor, findTool } from '../src/js/tools-list.js';
import { missingEssentials } from '../src/js/owned-tools.js';
import { cartTools } from '../src/js/cart-contents.js';

const data = JSON.parse(readFileSync(resolve(process.cwd(), 'src/data/mockdata.json'), 'utf8'));
const LEVELS = ['Beginner', 'Gemiddeld', 'Gevorderd'];
const SAME = { verfroller: 'p03', afplaktape: 'p04', afdekfolie: 'p05', tegelkruisjes: 'p14' };
const cases = data.projects.flatMap((job) => LEVELS.map((level) => [job.id, level]));
const firstWord = (name) => name.toLowerCase().split(' ')[0];
const storage = () => new JSDOM('', { url: 'http://localhost/' }).window.localStorage;

describe('material and tools never list the same thing', () => {
  it.each(cases)('%s, %s', (project, level) => {
    // Without the level: a Gevorderd plan leaves some material out on purpose, so the tools should not ask for it either.
    const material = buildMaterials(project, 400, 300, data).lines;
    const words = material.map((line) => firstWord(line.name));
    const ids = material.map((line) => line.id);
    const double = toolsFor(project, level).filter((t) => words.includes(firstWord(t.name)) || ids.includes(SAME[t.id]));
    expect(double.map((t) => t.name)).toEqual([]);
  });
  it('the check before ordering does not ask for what is already in the material', () => {
    const missing = missingEssentials(storage(), { project: 'muur-schilderen', level: 'Beginner' }).map((t) => t.id);
    expect(missing).toEqual(['hoekkwast', 'verfbak', 'schuurblok', 'vulmes']);
  });
  it('a cart from before still shows and counts them', () => {
    const s = storage();
    s.setItem('hubo-kar:gast', JSON.stringify({ ids: ['tool:afdekfolie'], total: 0 }));
    expect(findTool('afdekfolie').name).toBe('Afdekfolie');
    expect(cartTools(s).map((t) => t.lineTotal)).toEqual([2.99]);
  });
});

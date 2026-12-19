// US-03.18: the room shows a wall shelf when the job is "Een wandrek ophangen".
// Contract: div.room-shelf inside .room-face[data-face="back"] (plank + two brackets), only for rek-ophangen.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const read = (f) => readFileSync(resolve(process.cwd(), 'src', f), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));
const load = (f) => import(/* @vite-ignore */ resolve(process.cwd(), 'src/js', f));

async function open(project) {
  const search = '?project=' + project;
  const w = new JSDOM(read('klusplanner.html'), { url: `http://localhost/klusplanner.html${search}` }).window;
  w.document.body.classList.add('planner-app');
  (await load('planner.js')).initPlanner({ document: w.document, data, search });
  return w;
}
const shelf = (w) => w.document.querySelector('.room-face[data-face="back"] .room-shelf');

describe('US-03.18 wall shelf in the room', () => {
  it('TC-03.18.a: the shelf job shows a shelf with a plank and two brackets on the back wall', async () => {
    const w = await open('rek-ophangen');
    const s = shelf(w);
    expect(s, '.room-shelf on the back wall').not.toBeNull();
    expect(s.querySelectorAll('.shelf-plank').length).toBe(1);
    expect(s.querySelectorAll('.shelf-bracket').length).toBe(2);
  });

  it('TC-03.18.b: another job shows no shelf', async () => {
    const w = await open('muur-schilderen');
    expect(w.document.querySelector('.room-shelf')).toBeNull();
  });

  it('switching job adds or removes the shelf at once', async () => {
    const w = await open('muur-schilderen');
    const sel = w.document.querySelector('select#project');
    sel.value = 'rek-ophangen';
    sel.dispatchEvent(new w.Event('change', { bubbles: true }));
    expect(shelf(w)).not.toBeNull();
    sel.value = 'muur-schilderen';
    sel.dispatchEvent(new w.Event('change', { bubbles: true }));
    expect(w.document.querySelector('.room-shelf')).toBeNull();
  });

  it('the styles define .room-shelf with root colour variables, no hex', () => {
    const css = read('css/styles.css').replace(/\/\*[\s\S]*?\*\//g, '');
    const rules = [...css.matchAll(/([^{}]*\.room-shelf[^{}]*|[^{}]*\.shelf-(?:plank|bracket)[^{}]*)\{([^}]*)\}/g)];
    expect(rules.length, 'rules for .room-shelf').toBeGreaterThan(0);
    const body = rules.map((r) => r[2]).join(';');
    expect(body).toMatch(/var\(--/);
    expect(body).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });
});

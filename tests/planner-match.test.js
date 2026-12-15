// US-03.9 part 2 / US-02.4 criterion 3: recognition of the visitor's own text in step 1.
//
// Conventions (the build must follow these):
// - Step 1 runs state.description (?klus=) through matchProjects(description, data.projects).
// Changed: feedback demo T2 - the hint is a checklist (dl.match-hint, rows div.match-row > dt + dd): "Klus" -> name,
//   and "Ruimte" -> room (only when recognised). No running text, no "Of misschien" line (the other
//   projects are in the select, best first), no project image in step 1.
// - The select#project (label "Mijn project") stays. With a best match and no earlier choice
//   (no ?project=), that project is preselected and a visible .match-hint says
//   "Dit bedoel je denk ik: <name>." (+ "Ruimte: <room>." when a room is recognised) and
//   "Of misschien: <other names>.". Options after the placeholder are ordered best first.
// - No match or no text: nothing preselected, no hint, original order.
// - Step 1 always has a link "Een adviseur helpt me" (winkel.html); with a match it is preceded by "Klopt niet?".
// - An explicit choice (?project= or an earlier pick) is never overwritten by the recognition.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const root = process.cwd();
const html = readFileSync(resolve(root, 'src/klusplanner.html'), 'utf8');
const data = JSON.parse(readFileSync(resolve(root, 'src/data/mockdata.json'), 'utf8'));
const names = Object.fromEntries(data.projects.map((p) => [p.id, p.name]));

async function open(search = '') {
  const dom = new JSDOM(html, { url: 'http://localhost/klusplanner.html' + search });
  const { initPlanner } = await import(/* @vite-ignore */ resolve(root, 'src/js/planner.js'));
  initPlanner({ document: dom.window.document, data, search });
  return dom.window;
}

const klus = (t) => '?klus=' + encodeURIComponent(t);
const $ = (w, sel) => w.document.querySelector(sel);
const text = (w) => w.document.body.textContent.replace(/\s+/g, ' ');
const hint = (w) => ($(w, '.match-hint')?.textContent ?? '').replace(/\s+/g, ' ');
// Changed: feedback demo T2 - rows of the checklist as [term, answer].
const rows = (w) => [...w.document.querySelectorAll('.match-hint .match-row')].map((r) => [r.querySelector('dt')?.textContent.trim(), r.querySelector('dd')?.textContent.trim()]);
const select = (w) => $(w, 'select#project');
const optionIds = (w) => [...select(w).options].map((o) => o.value).filter(Boolean);
const button = (w, name) => [...w.document.querySelectorAll('button')].find((b) => b.textContent.trim() === name);
const helpLink = (w) => [...w.document.querySelectorAll('a')].find((a) => a.textContent.includes('Een adviseur helpt me'));

describe('US-03.9 recognition in step 1', () => {
  it('TC-02.4.a: a bedroom wish preselects "muur schilderen" and shows the room slaapkamer', async () => {
    const w = await open(klus('ik wil mijn slaapkamer een nieuwe kleur geven'));
    expect(select(w).value).toBe('muur-schilderen');
    expect(rows(w)).toEqual([['Klus', names['muur-schilderen']], ['Ruimte', 'slaapkamer']]);
  });

  it('TC-02.4.b: a living room wish preselects "laminaat leggen" and shows the room living', async () => {
    const w = await open(klus('nieuw laminaat in mijn living'));
    expect(select(w).value).toBe('laminaat-leggen');
    expect(rows(w)).toEqual([['Klus', names['laminaat-leggen']], ['Ruimte', 'living']]);
  });

  it('TC-02.4.c: nonsense preselects nothing and still offers the adviser link', async () => {
    const w = await open(klus('xyzzy'));
    expect(select(w).value).toBe('');
    expect(text(w)).not.toContain('Dit bedoel je denk ik');
    expect(helpLink(w)).toBeTruthy();
    expect(helpLink(w).getAttribute('href')).toBe('winkel.html');
  });

  it('Changed: feedback demo T2 - no running text: no "Of misschien" line; the alternatives are in the select', async () => {
    const w = await open(klus('nieuw laminaat in mijn living'));
    expect(text(w)).not.toContain('Of misschien');
    expect(hint(w)).not.toContain('Of misschien');
    expect($(w, '.match-hint').tagName).toBe('DL');
    expect(optionIds(w).length).toBe(data.projects.length);
  });

  it('Changed: feedback demo T2 - step 1 shows no project image, only the description and the level and time', async () => {
    const w = await open(klus('nieuw laminaat in mijn living'));
    expect($(w, '.project-summary img')).toBeNull();
    expect(text(w)).toContain(data.projects.find((p) => p.id === 'laminaat-leggen').description);
    // Changed: feedback demo T2 niveau - the line now says 'Niveau van deze klus'.
    expect(text(w)).toMatch(/Niveau van deze klus: .*Geschatte tijd:/);
  });

  it('puts the best project first in the select, then the others', async () => {
    const w = await open(klus('nieuw laminaat in mijn living'));
    const ids = optionIds(w);
    expect(ids[0]).toBe('laminaat-leggen');
    expect([...ids].sort()).toEqual(data.projects.map((p) => p.id).sort());
  });

  it('shows no room line when no room is recognised', async () => {
    const w = await open(klus('ik wil een rek ophangen'));
    expect(select(w).value).toBe('rek-ophangen');
    expect(rows(w)).toEqual([['Klus', names['rek-ophangen']]]);
  });

  it('with a match the adviser link is preceded by "Klopt niet?"', async () => {
    const w = await open(klus('nieuw laminaat in mijn living'));
    expect(text(w)).toContain('Klopt niet?');
    expect(helpLink(w)).toBeTruthy();
    expect(helpLink(w).getAttribute('href')).toBe('winkel.html');
  });

  it('without a match there is no "Klopt niet?", only the adviser link', async () => {
    const w = await open(klus('xyzzy'));
    expect(text(w)).not.toContain('Klopt niet?');
    expect(helpLink(w)).toBeTruthy();
  });

  it('without any text nothing is preselected, no hint, original order, adviser link present', async () => {
    const w = await open('');
    expect(select(w).value).toBe('');
    expect($(w, '.match-hint')).toBeNull();
    expect(text(w)).not.toContain('Dit bedoel je denk ik');
    expect(optionIds(w)).toEqual(data.projects.map((p) => p.id));
    expect(helpLink(w)).toBeTruthy();
  });

  it('without a match all projects stay neutral in their original order', async () => {
    const w = await open(klus('xyzzy'));
    expect(optionIds(w)).toEqual(data.projects.map((p) => p.id));
  });

  it('Volgende with the preselected project goes to step 2 without an error', async () => {
    const w = await open(klus('nieuw laminaat in mijn living'));
    button(w, 'Volgende').click();
    expect(text(w)).toMatch(/stap 2 van 4/i);
    expect($(w, '.form-alert').textContent).toBe('');
  });

  it('?project= wins over the recognition', async () => {
    const w = await open('?project=rek-ophangen&klus=' + encodeURIComponent('nieuw laminaat in mijn living'));
    expect(select(w).value).toBe('rek-ophangen');
    expect(text(w)).not.toContain('Dit bedoel je denk ik');
  });

  it('an earlier explicit choice is not overwritten when coming back to step 1', async () => {
    const w = await open(klus('nieuw laminaat in mijn living'));
    select(w).value = 'badkamer-betegelen';
    select(w).dispatchEvent(new w.Event('change', { bubbles: true }));
    button(w, 'Volgende').click();
    expect(text(w)).toMatch(/stap 2 van 4/i);
    button(w, 'Terug').click();
    expect(text(w)).toMatch(/stap 1 van 4/i);
    expect(select(w).value).toBe('badkamer-betegelen');
  });

  it('shows the visitor text as plain text, without HTML injection', async () => {
    const w = await open(klus('<img src=x onerror=alert(1)>'));
    expect($(w, '.planner img[src="x"]')).toBeNull();
    expect(text(w)).toContain('<img src=x onerror=alert(1)>');
    expect(select(w).value).toBe('');
    expect(helpLink(w)).toBeTruthy();
  });
});

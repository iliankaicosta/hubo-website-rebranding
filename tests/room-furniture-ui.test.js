// Plan 3D room, step 3: the furniture panel, in the right-hand planner panel (feedback 20 dec, so it never
// covers the room). Add standard pieces by group, see what is in the room, and move the chosen piece with
// buttons that fit how it is placed (also for the keyboard). No prices: HUBO does not sell furniture.
import { describe, it, expect, vi } from 'vitest';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const root = process.cwd();
const ROOM = { width: 4, height: 2.6, depth: 3.4 };

async function setup() {
  const { window } = new JSDOM('<!doctype html><body></body>');
  const { createFurniturePanel } = await import(/* @vite-ignore */ resolve(root, 'src/js/room-furniture-ui.js'));
  const logic = await import(/* @vite-ignore */ resolve(root, 'src/js/room-furniture.js'));
  const names = ['onAdd', 'onSelect', 'onNudge', 'onRaise', 'onShift', 'onTurn', 'onNextWall', 'onRemove'];
  const calls = Object.fromEntries(names.map((n) => [n, vi.fn()]));
  const panel = createFurniturePanel(window.document, calls);
  window.document.body.append(panel.element);
  return { window, panel, calls, logic, doc: window.document };
}
const button = (doc, name) => [...doc.querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') || b.textContent).includes(name));
const buttonLabels = (doc) => [...doc.querySelectorAll('.furniture-actions button')].map((b) => b.textContent);

describe('opening the panel', () => {
  it('has a button that opens and closes the furniture part', async () => {
    const { doc } = await setup();
    const toggle = button(doc, 'Meubels');
    const body = doc.getElementById(toggle.getAttribute('aria-controls'));
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(body.hidden).toBe(true);
    toggle.click();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(body.hidden).toBe(false);
  });
});

describe('the catalogue', () => {
  it('shows the pieces in groups and adds one on a click', async () => {
    const { doc, calls, logic } = await setup();
    const titles = [...doc.querySelectorAll('.furniture-group-title')].map((t) => t.textContent);
    expect(titles).toEqual(['Kasten', 'Wonen', 'Slapen', 'Keuken', 'Badkamer', 'Decoratie']);
    for (const piece of logic.CATALOG) expect(button(doc, `Voeg ${piece.name.toLowerCase()} toe`)).toBeTruthy();
    button(doc, 'Voeg fotokader toe').click();
    expect(calls.onAdd).toHaveBeenCalledWith('kader');
  });
  it('button labels read as one sentence: no capital in the middle', async () => {
    const { doc, panel, logic } = await setup();
    expect(button(doc, 'Voeg tv aan de muur toe')).toBeTruthy();
    panel.update(logic.addPiece([], 'tafel', ROOM), null);
    expect(button(doc, 'Kies tafel met stoelen')).toBeTruthy();
  });
  it('the group titles are headings, so screen readers can jump to them', async () => {
    const { doc } = await setup();
    expect([...doc.querySelectorAll('h3.furniture-group-title')].map((h) => h.textContent)).toEqual(['Kasten', 'Wonen', 'Slapen', 'Keuken', 'Badkamer', 'Decoratie']);
  });
  it('shows no prices and no total', async () => {
    const { panel, doc, logic } = await setup();
    panel.update(logic.addPiece([], 'onderkast', ROOM), null);
    expect(doc.body.textContent).not.toMatch(/€|euro|totaal/i);
  });
});

describe('what is in the room', () => {
  it('says so when the room has no furniture yet', async () => {
    const { panel, doc } = await setup();
    panel.update([], null);
    expect(doc.body.textContent).toContain('Nog geen meubels');
  });
  it('lists the pieces; choosing one selects it', async () => {
    const { panel, doc, calls, logic } = await setup();
    const layout = logic.addPiece(logic.addPiece([], 'onderkast', ROOM), 'tapijt', ROOM);
    panel.update(layout, null);
    expect(doc.querySelectorAll('.furniture-placed li')).toHaveLength(2);
    button(doc, 'Kies tapijt').click();
    expect(calls.onSelect).toHaveBeenCalledWith(layout[1].uid);
  });
  it('without a chosen piece there are no move buttons', async () => {
    const { panel, doc, logic } = await setup();
    panel.update(logic.addPiece([], 'onderkast', ROOM), null);
    expect(button(doc, 'Schuif naar links')).toBeUndefined();
  });
});

describe('buttons that fit how a piece is placed', () => {
  it('a cabinet against a wall: left, right, other wall, remove', async () => {
    const { panel, doc, calls, logic } = await setup();
    const layout = logic.addPiece([], 'onderkast', ROOM);
    const { uid } = layout[0];
    panel.update(layout, uid);
    expect(button(doc, 'Kies onderkast').getAttribute('aria-pressed')).toBe('true');
    expect(buttonLabels(doc)).toEqual(['Schuif naar links', 'Schuif naar rechts', 'Hoger', 'Lager', 'Andere muur', 'Verwijder']);
    button(doc, 'Schuif naar links').click();
    expect(calls.onNudge).toHaveBeenCalledWith(uid, -1);
    button(doc, 'Andere muur').click();
    expect(calls.onNextWall).toHaveBeenCalledWith(uid);
    button(doc, 'Verwijder').click();
    expect(calls.onRemove).toHaveBeenCalledWith(uid);
  });
  it('a frame on the wall: also higher and lower', async () => {
    const { panel, doc, calls, logic } = await setup();
    const layout = logic.addPiece([], 'kader', ROOM);
    const { uid } = layout[0];
    panel.update(layout, uid);
    expect(buttonLabels(doc)).toEqual(['Schuif naar links', 'Schuif naar rechts', 'Hoger', 'Lager', 'Andere muur', 'Verwijder']);
    button(doc, 'Hoger').click();
    expect(calls.onRaise).toHaveBeenCalledWith(uid, 1);
    button(doc, 'Lager').click();
    expect(calls.onRaise).toHaveBeenCalledWith(uid, -1);
  });
  it('a table on the floor: left, right, to the back, to the front, turn, remove', async () => {
    const { panel, doc, calls, logic } = await setup();
    const layout = logic.addPiece([], 'tafel', ROOM);
    const { uid } = layout[0];
    panel.update(layout, uid);
    expect(buttonLabels(doc)).toEqual(['Schuif naar links', 'Schuif naar rechts', 'Hoger', 'Lager', 'Naar achter', 'Naar voor', 'Draai', 'Verwijder']);
    button(doc, 'Naar achter').click();
    expect(calls.onShift).toHaveBeenCalledWith(uid, -1);
    button(doc, 'Naar voor').click();
    expect(calls.onShift).toHaveBeenCalledWith(uid, 1);
    button(doc, 'Draai').click();
    expect(calls.onTurn).toHaveBeenCalledWith(uid);
  });
});

describe('messages', () => {
  it('tells what happened in a live region, e.g. when a piece does not fit', async () => {
    const { panel, doc } = await setup();
    panel.update([], null, 'Er is geen plaats meer voor de hoge kast.');
    expect(doc.querySelector('[role="status"]').textContent).toBe('Er is geen plaats meer voor de hoge kast.');
  });
});

// Feedback 20 dec: "Meubels in je kamer" sits far down; a clear button in the room itself leads there.
describe('a clear way in from the room', () => {
  it('a "Richt je kamer in" button with a sofa icon calls its handler', async () => {
    const { window } = new JSDOM('<!doctype html><body></body>');
    const { createFurnishButton } = await import(/* @vite-ignore */ resolve(root, 'src/js/room-furniture-ui.js'));
    const onClick = vi.fn();
    const button = createFurnishButton(window.document, onClick);
    expect(button.tagName).toBe('BUTTON');
    expect(button.textContent.trim()).toBe('Richt je kamer in');
    expect(button.querySelector('svg').getAttribute('aria-hidden')).toBe('true');
    button.click();
    expect(onClick).toHaveBeenCalled();
  });
  it('expand() opens the furniture part and puts the focus on the first piece to add', async () => {
    const { panel, doc } = await setup();
    panel.expand();
    expect(button(doc, 'Meubels').getAttribute('aria-expanded')).toBe('true');
    expect(doc.activeElement.getAttribute('aria-label')).toBe('Voeg onderkast toe');
  });
});

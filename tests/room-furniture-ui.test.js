// Plan 3D room, step 3: the furniture panel. Add pieces from a small catalogue, see what is in the room with
// the total price, and move, change wall or remove the chosen piece with buttons (also for the keyboard).
import { describe, it, expect, vi } from 'vitest';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const root = process.cwd();
const ROOM = { width: 4, height: 2.6, depth: 3.4 };

async function setup() {
  const { window } = new JSDOM('<!doctype html><body></body>');
  const { createFurniturePanel } = await import(/* @vite-ignore */ resolve(root, 'src/js/room-furniture-ui.js'));
  const logic = await import(/* @vite-ignore */ resolve(root, 'src/js/room-furniture.js'));
  const calls = { onAdd: vi.fn(), onSelect: vi.fn(), onNudge: vi.fn(), onNextWall: vi.fn(), onRemove: vi.fn() };
  const panel = createFurniturePanel(window.document, calls);
  window.document.body.append(panel.element);
  return { window, panel, calls, logic, doc: window.document };
}
const button = (doc, name) => [...doc.querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') || b.textContent).includes(name));

describe('opening the panel', () => {
  it('has a "Meubels" button that opens and closes the panel', async () => {
    const { doc } = await setup();
    const toggle = button(doc, 'Meubels');
    const body = doc.getElementById(toggle.getAttribute('aria-controls'));
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(body.hidden).toBe(true);
    toggle.click();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(body.hidden).toBe(false);
    toggle.click();
    expect(body.hidden).toBe(true);
  });
});

describe('the catalogue', () => {
  it('shows each piece with its price and adds it on a click', async () => {
    const { doc, calls, logic } = await setup();
    for (const piece of logic.CATALOG) {
      const add = button(doc, `Voeg ${piece.name} toe`);
      expect(add).toBeTruthy();
      expect(add.textContent).toContain(String(piece.price));
    }
    button(doc, 'Voeg Hangkast 60 cm toe').click();
    expect(calls.onAdd).toHaveBeenCalledWith('hangkast');
  });
});

describe('what is in the room', () => {
  it('says so when the room has no furniture yet', async () => {
    const { panel, doc } = await setup();
    panel.update([], null);
    expect(doc.body.textContent).toContain('Nog geen meubels');
  });
  it('lists the pieces and the total in example prices', async () => {
    const { panel, doc, logic } = await setup();
    const layout = logic.addPiece(logic.addPiece([], 'onderkast', ROOM), 'wastafelkast', ROOM);
    panel.update(layout, null);
    const items = doc.querySelectorAll('.furniture-placed li');
    expect(items).toHaveLength(2);
    expect(doc.querySelector('.furniture-total').textContent).toContain(String(logic.totalPrice(layout)));
    expect(doc.querySelector('.furniture-total').textContent.toLowerCase()).toContain('voorbeeldprijzen');
  });
  it('choosing a piece in the list selects it', async () => {
    const { panel, doc, calls, logic } = await setup();
    const layout = logic.addPiece([], 'onderkast', ROOM);
    panel.update(layout, null);
    button(doc, 'Kies Onderkast 60 cm').click();
    expect(calls.onSelect).toHaveBeenCalledWith(layout[0].uid);
  });
  it('the chosen piece gets buttons to move it, change wall and remove it', async () => {
    const { panel, doc, calls, logic } = await setup();
    const layout = logic.addPiece([], 'onderkast', ROOM);
    const { uid } = layout[0];
    panel.update(layout, uid);
    expect(button(doc, 'Kies Onderkast 60 cm').getAttribute('aria-pressed')).toBe('true');
    button(doc, 'Schuif naar links').click();
    expect(calls.onNudge).toHaveBeenCalledWith(uid, -1);
    button(doc, 'Schuif naar rechts').click();
    expect(calls.onNudge).toHaveBeenCalledWith(uid, 1);
    button(doc, 'Andere muur').click();
    expect(calls.onNextWall).toHaveBeenCalledWith(uid);
    button(doc, 'Verwijder').click();
    expect(calls.onRemove).toHaveBeenCalledWith(uid);
  });
  it('without a chosen piece there are no move buttons', async () => {
    const { panel, doc, logic } = await setup();
    panel.update(logic.addPiece([], 'onderkast', ROOM), null);
    expect(button(doc, 'Schuif naar links')).toBeUndefined();
  });
});

describe('messages', () => {
  it('tells what happened in a live region, e.g. when a piece does not fit', async () => {
    const { panel, doc } = await setup();
    panel.update([], null, 'Er is geen plaats meer voor de hoge kast.');
    const status = doc.querySelector('[role="status"]');
    expect(status.textContent).toBe('Er is geen plaats meer voor de hoge kast.');
  });
});

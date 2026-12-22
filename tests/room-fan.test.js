// Feedback 20 dec: when you pick a piece in the room, options fan out around it: choose the wall, the size and
// the colour, turn it or remove it. Built from plain buttons, so it also works with the keyboard.
import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const root = process.cwd();
const ROOM = { width: 4, height: 2.6, depth: 3.4 };

async function setup(id) {
  const { window } = new JSDOM('<!doctype html><body></body>');
  const { createPieceFan } = await import(/* @vite-ignore */ resolve(root, 'src/js/room-fan.js'));
  const logic = await import(/* @vite-ignore */ resolve(root, 'src/js/room-furniture.js'));
  const names = ['onWall', 'onSize', 'onColor', 'onTurn', 'onRemove', 'onClose', 'onToggle'];
  const calls = Object.fromEntries(names.map((n) => [n, vi.fn()]));
  const fan = createPieceFan(window.document, calls);
  window.document.body.append(fan.element);
  const item = id ? logic.addPiece([], id, ROOM)[0] : null;
  if (item) fan.show(item);
  return { window, fan, calls, item, logic, doc: window.document };
}
const mains = (doc) => [...doc.querySelectorAll('.fan-main')].map((b) => b.textContent);
const press = (doc, name) => [...doc.querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') || b.textContent) === name).click();
const options = (doc) => [...doc.querySelectorAll('.fan-options button')];

describe('showing the fan', () => {
  it('is hidden until a piece is chosen', async () => {
    const { fan } = await setup();
    expect(fan.element.hidden).toBe(true);
  });
  it('is a toolbar named after the piece', async () => {
    const { fan } = await setup('tv');
    expect(fan.element.hidden).toBe(false);
    expect(fan.element.getAttribute('role')).toBe('toolbar');
    expect(fan.element.getAttribute('aria-label')).toBe('Opties voor tv aan de muur');
  });
  it('a cabinet: wall, size, colour, remove and close', async () => {
    const { doc } = await setup('onderkast');
    expect(mains(doc)).toEqual(['Muur', 'Grootte', 'Kleur', 'Weg', 'Sluit']);
  });
  it('the tv has no colour', async () => {
    const { doc } = await setup('tv');
    expect(mains(doc)).toEqual(['Muur', 'Grootte', 'Weg', 'Sluit']);
  });
  it('a table on the floor: size, colour, turn, remove and close (no wall)', async () => {
    const { doc } = await setup('tafel');
    expect(mains(doc)).toEqual(['Grootte', 'Kleur', 'Draai', 'Weg', 'Sluit']);
  });
  it('can be hidden again', async () => {
    const { fan } = await setup('tv');
    fan.hide();
    expect(fan.element.hidden).toBe(true);
  });
});

describe('choosing', () => {
  it('the wall: four walls, the current one pressed', async () => {
    const { doc, calls, item } = await setup('tv');
    press(doc, 'Muur');
    expect(doc.querySelector('.fan-main[aria-expanded="true"]').textContent).toBe('Muur');
    expect(options(doc).map((b) => b.textContent)).toEqual(['Achtermuur', 'Linkermuur', 'Rechtermuur', 'Voormuur']);
    expect(options(doc).find((b) => b.getAttribute('aria-pressed') === 'true').textContent).toBe('Achtermuur');
    press(doc, 'Rechtermuur');
    expect(calls.onWall).toHaveBeenCalledWith(item.uid, 'right');
  });
  it('the size', async () => {
    const { doc, calls, item } = await setup('tv');
    press(doc, 'Grootte');
    expect(options(doc).map((b) => b.textContent)).toEqual(['43"', '55"', '65"']);
    press(doc, '65"');
    expect(calls.onSize).toHaveBeenCalledWith(item.uid, 2);
  });
  it('the colour, as named swatches', async () => {
    const { doc, calls, item } = await setup('zetel');
    press(doc, 'Kleur');
    expect(options(doc).map((b) => b.getAttribute('aria-label'))).toEqual(['Grijs', 'Beige', 'Blauw', 'Groen']);
    press(doc, 'Blauw');
    expect(calls.onColor).toHaveBeenCalledWith(item.uid, 'blauw');
  });
  it('turn, remove and close', async () => {
    const { doc, calls, item } = await setup('tafel');
    press(doc, 'Draai');
    expect(calls.onTurn).toHaveBeenCalledWith(item.uid);
    press(doc, 'Weg: haal dit meubel uit je kamer');
    expect(calls.onRemove).toHaveBeenCalledWith(item.uid);
    press(doc, 'Sluit');
    expect(calls.onClose).toHaveBeenCalled();
  });
  it('Escape closes it', async () => {
    const { fan, calls, window } = await setup('tafel');
    fan.element.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(calls.onClose).toHaveBeenCalled();
  });
});

describe('placing it next to the piece', () => {
  it('moves to the given point on the stage', async () => {
    const { fan } = await setup('tv');
    fan.place(120, 80);
    expect(fan.element.style.left).toBe('120px');
    expect(fan.element.style.top).toBe('80px');
  });
});

describe('keyboard focus and room for the row', () => {
  it('after a choice the chosen option keeps the focus (the fan is rebuilt)', async () => {
    const { doc, fan, item } = await setup('tv');
    press(doc, 'Grootte');
    const option = options(doc).find((b) => b.textContent === '65"');
    option.focus();
    fan.show({ ...item, size: 2 });
    expect(doc.activeElement.textContent).toBe('65"');
    expect(doc.activeElement.getAttribute('aria-pressed')).toBe('true');
  });
  it('tells whether a row of options is open, so the room can make space above the piece', async () => {
    const { doc, fan } = await setup('tv');
    expect(fan.hasRow()).toBe(false);
    press(doc, 'Muur');
    expect(fan.hasRow()).toBe(true);
  });
});

describe('opening a row', () => {
  it('lets the room know, so it can place the fan again', async () => {
    const { doc, calls } = await setup('tv');
    press(doc, 'Grootte');
    expect(calls.onToggle).toHaveBeenCalled();
  });
});

// Feedback 22 dec: the fan was in the way while moving a piece, above all on a phone.
describe('out of the way', () => {
  it('on a small room the options are a bar at the bottom, not a fan over the piece', async () => {
    const { fan } = await setup('tv');
    const { barFits } = await import(/* @vite-ignore */ resolve(root, 'src/js/room-fan.js'));
    expect(barFits(375, 325)).toBe(true); // phone upright
    expect(barFits(812, 200)).toBe(true); // phone on its side
    expect(barFits(430, 373)).toBe(true); // large phone
    expect(barFits(900, 800)).toBe(false); // laptop
    expect(barFits(530, 768)).toBe(false); // small laptop: other buttons float along the bottom there
    fan.place(120, 80, 900);
    fan.dock(true);
    expect(fan.element.hasAttribute('data-docked')).toBe(true);
    expect(fan.element.style.left).toBe('');
    expect(fan.element.style.top).toBe('');
    fan.dock(false);
    expect(fan.element.hasAttribute('data-docked')).toBe(false);
  });
  it('disappears while you drag the piece and comes back after that', async () => {
    const { fan } = await setup('tv');
    fan.setMoving(true);
    expect(fan.element.hasAttribute('data-moving')).toBe(true);
    fan.setMoving(false);
    expect(fan.element.hasAttribute('data-moving')).toBe(false);
  });
  it('is not built again (and does not fan out again) when the piece only moved', async () => {
    const { fan, doc, item } = await setup('tv');
    const button = doc.querySelector('.fan-main');
    expect(fan.element.hasAttribute('data-opening')).toBe(true);
    fan.show({ ...item, along: item.along + 0.5 });
    expect(doc.querySelector('.fan-main')).toBe(button);
    fan.show({ ...item, size: 2 });
    expect(fan.element.hasAttribute('data-opening')).toBe(false);
  });
  it('the stylesheet hides it while dragging and lays out the bar', () => {
    const css = readFileSync(resolve(root, 'src/css/styles.css'), 'utf8');
    expect(css).toMatch(/\.piece-fan\[data-moving\]\s*\{[^}]*visibility:\s*hidden/);
    expect(css).toMatch(/\.piece-fan\[data-docked\]\s*\{[^}]*bottom:\s*8px/);
  });
});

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
  const names = ['onWall', 'onSize', 'onColor', 'onTurn', 'onRemove', 'onClose', 'onToggle', 'onRaise', 'onMeasure'];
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
    expect(mains(doc)).toEqual(['Muur', 'Grootte', 'Kleur', 'Tillen', 'Weg', 'Sluit']);
  });
  it('the tv has a colour too', async () => {
    const { doc } = await setup('tv');
    expect(mains(doc)).toEqual(['Muur', 'Grootte', 'Kleur', 'Tillen', 'Weg', 'Sluit']);
  });
  it('a table on the floor: size, colour, turn, remove and close (no wall)', async () => {
    const { doc } = await setup('tafel');
    expect(mains(doc)).toEqual(['Grootte', 'Kleur', 'Tillen', 'Draai', 'Weg', 'Sluit']);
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

// Feedback Ilian, 26 Dec: any size, any colour, and up and down for every piece.
describe('your own size, colour and height', () => {
  const field = (doc, name) => [...doc.querySelectorAll('.fan-options label')].find((l) => l.textContent.startsWith(name)).control;
  it('width, depth and height as a number in cm', async () => {
    const { doc, calls, item, window, fan } = await setup('zetel');
    press(doc, 'Grootte');
    expect(['Breedte', 'Diepte', 'Hoogte'].map((name) => field(doc, name).value)).toEqual(['200', '90', '85']);
    const input = field(doc, 'Breedte');
    input.value = '213';
    calls.onMeasure.mockReturnValue(true);
    input.dispatchEvent(new window.Event('change'));
    expect(calls.onMeasure).toHaveBeenCalledWith(item.uid, { w: 2.13 });
    fan.show({ ...item, w: 2.13, d: 0.9, h: 0.85 });
    expect(field(doc, 'Breedte')).toBe(input); // the same field: a wheel you are pulling is not taken away
    expect(input.value).toBe('213');
    expect(options(doc).filter((b) => b.getAttribute('aria-pressed') === 'true')).toEqual([]);
  });
  it('a size that does not fit, or no number: the field goes back and says so', async () => {
    const { doc, calls, window } = await setup('zetel');
    press(doc, 'Grootte');
    const input = field(doc, 'Breedte');
    calls.onMeasure.mockReturnValue(false);
    input.value = '900';
    input.dispatchEvent(new window.Event('change'));
    expect(input.value).toBe('200');
    expect(doc.querySelector('.fan-note').textContent).toMatch(/past hier niet/);
    input.value = 'breed';
    input.dispatchEvent(new window.Event('change'));
    expect(input.value).toBe('200');
    expect(doc.querySelector('.fan-note').textContent).toMatch(/getal/);
  });
  it('a rug has no height to set, and does not go up', async () => {
    const { doc } = await setup('tapijt');
    expect(mains(doc)).not.toContain('Tillen');
    press(doc, 'Grootte');
    expect([...doc.querySelectorAll('.fan-options label')].map((l) => l.textContent)).toEqual(['Breedte in centimeter', 'Diepte in centimeter']);
  });
  it('any colour with your own colour, and the colour the scan saw first', async () => {
    const { doc, calls, item, window, fan } = await setup('zetel');
    fan.hide();
    fan.show({ ...item, color: '#1f2023', seen: '#1f2023' });
    press(doc, 'Kleur');
    expect(options(doc)[0].getAttribute('aria-label')).toBe('Zoals in je kamer');
    expect(options(doc)[0].getAttribute('aria-pressed')).toBe('true');
    const own = doc.querySelector('.fan-options input[type="color"]');
    expect(own.getAttribute('aria-label')).toBe('Eigen kleur');
    expect(own.value).toBe('#1f2023');
    own.value = '#a1b2c3';
    own.dispatchEvent(new window.Event('input'));
    expect(calls.onColor).toHaveBeenCalledWith(item.uid, '#a1b2c3');
    fan.show({ ...item, color: '#a1b2c3', seen: '#1f2023' });
    expect(doc.querySelector('.fan-options input[type="color"]')).toBe(own);
    expect(own.parentElement.hasAttribute('data-chosen')).toBe(true);
    expect(options(doc)[0].getAttribute('aria-pressed')).toBe('false');
  });
  it('higher and lower for every piece', async () => {
    const { doc, calls, item } = await setup('hogekast');
    press(doc, 'Tillen');
    press(doc, 'Hoger');
    press(doc, 'Lager');
    expect(calls.onRaise.mock.calls).toEqual([[item.uid, 1], [item.uid, -1]]);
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

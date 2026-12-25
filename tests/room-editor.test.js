// Feedback Ilian, 24 Dec: the step after a scan, with the bare room in 3D and every size to correct.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { JSDOM } from 'jsdom';
import { openRoomEditor } from '../src/js/room-editor.js';
import { editableRoom, wallLengths, slopeOf, setWall } from '../src/js/room-edit.js';
import { roomFromScan } from '../src/js/room-scanned.js';
import { L_SCAN } from './l-scan.js';
import { ATTIC_SCAN } from './attic-scan.js';

let doc, onDone, onClose;
const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const $ = (selector) => doc.querySelector(`.room-editor ${selector}`);
const button = (name) => [...doc.querySelectorAll('.room-editor button')].find((b) => [b.getAttribute('aria-label'), flat(b.textContent)].includes(name) && !b.closest('[hidden]'));
const field = (label) => [...doc.querySelectorAll('.room-editor label')].find((l) => flat(l.textContent).startsWith(label))?.control;
const pick = (value) => { const select = $('select'); select.value = value; select.dispatchEvent(new doc.defaultView.Event('change', { bubbles: true })); };
const type = (label, value) => { const input = field(label); input.value = value; input.dispatchEvent(new doc.defaultView.Event('change', { bubbles: true })); };

const step = (label, key) => field(label).dispatchEvent(new doc.defaultView.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
function open(options = {}) {
  const { room } = roomFromScan(ATTIC_SCAN, 's1');
  openRoomEditor(doc, { room: editableRoom(room, { width: 500, second: 400, isFloor: true }), onDone, onClose, ...options });
}
beforeEach(() => {
  doc = new JSDOM('<!DOCTYPE html><body><button id="from">x</button></body>', { pretendToBeVisual: true }).window.document;
  onDone = vi.fn();
  onClose = vi.fn();
});

describe('correcting the room after a scan', () => {
  it('shows the bare room with every wall, corner and slope, and no furniture', () => {
    open();
    expect(doc.querySelectorAll('.room-editor [data-part^="wall-"]').length).toBeGreaterThanOrEqual(4);
    expect(doc.querySelectorAll('.room-editor circle[data-part^="corner-"]')).toHaveLength(4);
    expect($('[data-part="slope-0"]')).toBeTruthy();
    expect($('[data-part="loft-0"]')).toBeTruthy();
    expect($('svg').getAttribute('aria-label')).toContain('Je kamer');
    expect(flat($('h2').textContent)).toBe('Klopt je kamer?');
  });
  it('a wall in meters, with a typed size and with the steps', () => {
    open();
    pick('wall-0');
    expect(field('Breedte').value).toBe('5,00');
    type('Breedte', '5,40');
    step('Breedte', 'ArrowUp');
    button('Klaar').click();
    expect(wallLengths(onDone.mock.calls[0][0])[0]).toBeCloseTo(5.45, 3);
    expect(doc.querySelector('.room-editor')).toBeNull();
  });
  it('a corner in degrees and to all sides', () => {
    open();
    pick('corner-1');
    expect(field('Hoek').value).toBe('90');
    step('Hoek', 'ArrowUp');
    expect(field('Hoek').value).toBe('91');
    button('Hoek naar links').click();
    button('Klaar').click();
    expect(onDone.mock.calls[0][0].corners[1][0]).toBeCloseTo(2.45, 2);
  });
  it('a slope in degrees', () => {
    open();
    pick('slope-0');
    expect(field('Helling').value).toBe('45');
    type('Helling', '40');
    button('Klaar').click();
    expect(slopeOf(onDone.mock.calls[0][0], 0).degrees).toBeCloseTo(40, 1);
  });
  it('a size that cannot exist is refused, with a reason, and nothing changes', () => {
    open();
    pick('wall-0');
    type('Breedte', '99');
    expect(field('Breedte').value).toBe('5,00');
    expect(flat($('[role="status"]').textContent)).toMatch(/past niet/);
    type('Breedte', 'abc');
    expect(field('Breedte').value).toBe('5,00');
  });
  it('steps can be undone', () => {
    open();
    expect(button('Maak ongedaan').disabled).toBe(true);
    pick('wall-0');
    type('Breedte', '6');
    button('Maak ongedaan').click();
    expect(field('Breedte').value).toBe('5,00');
  });
  it('adds and removes a corner, a bend, a door and a roof window', () => {
    open();
    pick('wall-2');
    button('Hoek toevoegen').click();
    expect(doc.querySelectorAll('circle[data-part^="corner-"]')).toHaveLength(5);
    expect($('select').value).toBe('corner-3');
    button('Hoek weghalen').click();
    expect(doc.querySelectorAll('circle[data-part^="corner-"]')).toHaveLength(4);
    pick('slope-0');
    button('Knik toevoegen').click();
    expect($('[data-part="slope-2"]')).toBeTruthy();
    button('Dakraam toevoegen').click();
    expect($('select').value).toBe('skylight-1');
    button('Weghalen').click();
    pick('wall-1');
    button('Deur toevoegen').click();
    expect($('select').value).toMatch(/^opening-/);
    button('Klaar').click();
    const room = onDone.mock.calls[0][0];
    expect([room.corners.length, room.openings.length, room.skylights.length]).toEqual([4, 2, 1]);
  });
  it('a tap in the drawing chooses that part', () => {
    open();
    const target = $('circle[data-part="corner-2"]');
    const at = (name) => target.dispatchEvent(Object.assign(new doc.defaultView.MouseEvent(name, { bubbles: true, clientX: 10, clientY: 10 }), { pointerId: 1 }));
    at('pointerdown');
    at('pointerup');
    expect($('select').value).toBe('corner-2');
  });
  it('tells which walls the scan did not see', () => {
    open({ doubt: true, guessed: [2] });
    expect(flat($('.editor-note').textContent)).toMatch(/sloten niet overal/);
    expect(doc.querySelectorAll('[data-guessed]').length).toBeGreaterThan(0);
    expect($('select').value).toBe('wall-2');
  });
  it('closing without changes just closes; with changes it asks first', () => {
    open();
    button('Sluiten').click();
    expect(onClose).toHaveBeenCalledTimes(1);
    open();
    pick('wall-0');
    type('Breedte', '6');
    button('Sluiten').click();
    expect(onClose).toHaveBeenCalledTimes(1);
    button('Verder aanpassen').click();
    expect(field('Breedte').value).toBe('6,00');
    button('Sluiten').click();
    button('Gooi weg').click();
    expect(onClose).toHaveBeenCalledTimes(2);
    expect(onDone).not.toHaveBeenCalled();
  });
  it('typing a size and stepping right after it counts both', () => {
    open();
    pick('wall-0');
    const tape = field('Breedte').closest('.editor-row').querySelector('.size-tape');
    type('Breedte', '5,40');
    expect(tape.isConnected).toBe(true); // a new one would swallow the tap
    step('Breedte', 'ArrowUp');
    expect(field('Breedte').value).toBe('5,45');
  });
  it('while it asks to throw changes away, nothing else can be used, and Escape means going on', () => {
    open();
    pick('wall-0');
    type('Breedte', '6');
    button('Sluiten').click();
    expect($('.editor-panel').hasAttribute('inert') && $('.editor-foot').hasAttribute('inert') && $('.editor-stage').hasAttribute('inert')).toBe(true);
    const dialog = doc.querySelector('.room-editor');
    dialog.dispatchEvent(new doc.defaultView.Event('cancel', { cancelable: true }));
    expect($('.editor-ask').hidden).toBe(true);
    expect($('.editor-panel').hasAttribute('inert')).toBe(false);
  });
  it('a browser that closes the window anyway does not throw changes away', () => {
    open();
    pick('wall-0');
    type('Breedte', '6');
    const dialog = doc.querySelector('.room-editor');
    dialog.removeAttribute('open');
    dialog.dispatchEvent(new doc.defaultView.Event('close'));
    expect(dialog.hasAttribute('open')).toBe(true);
    expect($('.editor-ask').hidden).toBe(false);
    expect(onClose).not.toHaveBeenCalled();
  });
  it('both halves of a wall that was not seen stay marked', () => {
    open({ doubt: true, guessed: [2] });
    button('Hoek toevoegen').click();
    expect([...$('select').options].filter((o) => o.textContent.includes('niet gezien')).map((o) => o.value)).toEqual(['wall-2', 'wall-3']);
  });
  // Feedback Ilian, 25 Dec: the width and the height of every surface, with a small version of the tape of step "Maten".
  it('every wall, slope, door and window has a width and a height, and so has the floor', () => {
    open();
    const values = [...$('select').options].map((o) => o.value);
    for (const value of values.filter((v) => /^(wall|slope|opening|skylight)-/.test(v))) {
      pick(value);
      expect([value, Boolean(field('Breedte')), Boolean(field('Hoogte'))]).toEqual([value, true, true]);
    }
    pick('height');
    expect(['Hoogste punt', 'Breedte', 'Diepte'].map((name) => Boolean(field(name)))).toEqual([true, true, true]);
  });
  it('the width of the room is the width of its floor', () => {
    open();
    type('Breedte', '6');
    button('Klaar').click();
    expect(onDone.mock.calls[0][0].width).toBe(6);
  });
  it('every size has its own small tape, and there are no loose plus and minus buttons', () => {
    open();
    pick('wall-0');
    const rows = [...doc.querySelectorAll('.editor-row')];
    expect(rows).toHaveLength(2);
    expect(rows.every((row) => row.querySelectorAll('.size-tape.is-small').length === 1 && !row.querySelector('button'))).toBe(true);
    expect(doc.querySelectorAll('.room-editor .tape-hint')).toHaveLength(0);
  });
  it('one pull on the tape is one step back', () => {
    open();
    pick('wall-0');
    const tape = field('Breedte').closest('.editor-row').querySelector('.size-tape');
    const at = (type, clientX) => tape.dispatchEvent(Object.assign(new doc.defaultView.MouseEvent(type, { bubbles: true, clientX, button: 0 }), { pointerId: 1 }));
    at('pointerdown', 200);
    for (const x of [185, 170, 155, 140]) at('pointermove', x);
    at('pointerup', 140);
    expect(field('Breedte').value).not.toBe('5,00');
    button('Maak ongedaan').click();
    expect(field('Breedte').value).toBe('5,00');
    expect(button('Maak ongedaan').disabled).toBe(true);
  });
  const hand = (label) => {
    const tape = field(label).closest('.editor-row').querySelector('.size-tape');
    const at = (type, clientX) => tape.dispatchEvent(Object.assign(new doc.defaultView.MouseEvent(type, { bubbles: true, clientX, button: 0 }), { pointerId: 1 }));
    return { down: () => at('pointerdown', 0), move: (x) => at('pointermove', x), up: (x) => at('pointerup', x), cancel: (x) => at('pointercancel', x) };
  };
  const openL = () => {
    const { room } = roomFromScan(L_SCAN, 's1');
    const first = editableRoom(room, { width: 500, second: 400, isFloor: true });
    open({ room: first });
    return first;
  };
  it.each([['height', 'Hoogte', 340], ['height', 'Breedte', 700], ['wall-0', 'Breedte', 400]])('pulling too far and back leaves doors and windows alone (%s, %s)', (part, label, far) => {
    const first = openL();
    pick(part);
    const h = hand(label);
    h.down();
    h.move(far);
    expect(button('Maak ongedaan').disabled).toBe(false);
    h.move(0);
    h.up(0);
    button('Klaar').click();
    expect(onDone.mock.calls[0][0]).toEqual(first);
  });
  it('a pull that turns out to be scrolling leaves nothing behind, not even a step back', () => {
    const first = openL();
    const h = hand('Hoogte');
    h.down();
    h.move(340);
    h.cancel(340);
    expect(button('Maak ongedaan').disabled).toBe(true);
    button('Klaar').click();
    expect(onDone.mock.calls[0][0]).toEqual(first);
  });
});

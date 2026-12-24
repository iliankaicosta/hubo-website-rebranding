// Feedback Ilian, 24 Dec: the step after a scan, with the bare room in 3D and every size to correct.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { JSDOM } from 'jsdom';
import { openRoomEditor } from '../src/js/room-editor.js';
import { editableRoom, wallLengths, slopeOf, setWall } from '../src/js/room-edit.js';
import { roomFromScan } from '../src/js/room-scanned.js';
import { ATTIC_SCAN } from './attic-scan.js';

let doc, onDone, onClose;
const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const $ = (selector) => doc.querySelector(`.room-editor ${selector}`);
const button = (name) => [...doc.querySelectorAll('.room-editor button')].find((b) => [b.getAttribute('aria-label'), flat(b.textContent)].includes(name) && !b.closest('[hidden]'));
const field = (label) => [...doc.querySelectorAll('.room-editor label')].find((l) => flat(l.textContent).startsWith(label))?.control;
const pick = (value) => { const select = $('select'); select.value = value; select.dispatchEvent(new doc.defaultView.Event('change', { bubbles: true })); };
const type = (label, value) => { const input = field(label); input.value = value; input.dispatchEvent(new doc.defaultView.Event('change', { bubbles: true })); };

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
    expect(field('Lengte').value).toBe('5,00');
    type('Lengte', '5,40');
    button('Lengte 5 cm meer').click();
    button('Klaar').click();
    expect(wallLengths(onDone.mock.calls[0][0])[0]).toBeCloseTo(5.45, 3);
    expect(doc.querySelector('.room-editor')).toBeNull();
  });
  it('a corner in degrees and to all sides', () => {
    open();
    pick('corner-1');
    expect(field('Hoek').value).toBe('90');
    button('Hoek 1 graad meer').click();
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
    type('Lengte', '99');
    expect(field('Lengte').value).toBe('5,00');
    expect(flat($('[role="status"]').textContent)).toMatch(/past niet/);
    type('Lengte', 'abc');
    expect(field('Lengte').value).toBe('5,00');
  });
  it('steps can be undone', () => {
    open();
    expect(button('Maak ongedaan').disabled).toBe(true);
    pick('wall-0');
    type('Lengte', '6');
    button('Maak ongedaan').click();
    expect(field('Lengte').value).toBe('5,00');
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
    type('Lengte', '6');
    button('Sluiten').click();
    expect(onClose).toHaveBeenCalledTimes(1);
    button('Verder aanpassen').click();
    expect(field('Lengte').value).toBe('6,00');
    button('Sluiten').click();
    button('Gooi weg').click();
    expect(onClose).toHaveBeenCalledTimes(2);
    expect(onDone).not.toHaveBeenCalled();
  });
  it('typing a size and tapping plus right after it counts both', () => {
    open();
    pick('wall-0');
    const plus = button('Lengte 5 cm meer');
    type('Lengte', '5,40');
    expect(plus.isConnected).toBe(true); // a new button would swallow the tap
    plus.click();
    expect(field('Lengte').value).toBe('5,45');
  });
  it('while it asks to throw changes away, nothing else can be used, and Escape means going on', () => {
    open();
    pick('wall-0');
    type('Lengte', '6');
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
    type('Lengte', '6');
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
});

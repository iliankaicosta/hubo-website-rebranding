// Trial page (feedback Ilian, 25 Dec): aim at the corners of your room and get a rough floor plan. Not in the planner yet.
import { describe, it, expect, vi } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';
import { initCornerTrial } from '../src/js/hoeken-proef.js';
import { ARM, phoneHeight } from '../src/js/corner-aim.js';

const src = resolve(process.cwd(), 'src');
const read = (f) => readFileSync(resolve(src, f), 'utf8');
const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const rad = Math.PI / 180;
const ROOM = [[-2, -1.5], [2, -1.5], [2, 1.5], [-2, 1.5]];
const later = () => new Promise((done) => setTimeout(done, 0));

function open({ camera = 'ok', permission = 'granted', sensor = true } = {}) {
  const w = new JSDOM(read('hoeken-proef.html'), { url: 'https://localhost/hoeken-proef.html' }).window;
  w.HTMLMediaElement.prototype.play = async () => {};
  const track = { stop: vi.fn() };
  const getUserMedia = vi.fn(async () => {
    if (camera !== 'ok') throw Object.assign(new Error(camera), { name: camera });
    return { getTracks: () => [track] };
  });
  const requestPermission = vi.fn(async () => permission);
  w.DeviceOrientationEvent = sensor ? class { static requestPermission = requestPermission; } : undefined;
  let now = 0;
  initCornerTrial({ document: w.document, mediaDevices: { getUserMedia }, clock: () => now, patience: 5 });
  const all = (sel) => [...w.document.querySelectorAll(`main ${sel}`)].filter((el) => !el.closest('[hidden]'));
  const button = (text) => all('button').find((b) => flat(b.textContent) === text);
  const turnTo = ([x, z]) => {
    const height = phoneHeight(175);
    look({ alpha: (Math.atan2(-x, -z) / rad + 360) % 360, beta: 90 - Math.atan2(height, Math.hypot(x, z) - ARM) / rad, gamma: 0 });
  };
  const look = (angles) => {
    now += 1000;
    w.dispatchEvent(Object.assign(new w.Event('deviceorientation'), angles));
    now += 200;
  };
  const aim = (spot) => { turnTo(spot); button('Zet hoek').click(); };
  return { w, all, button, aim, turnTo, look, track, getUserMedia, requestPermission, text: (sel) => flat(all(sel)[0]?.textContent) };
}
async function started(options) {
  const s = open(options);
  s.button('Start de proef').click();
  await later();
  if (options?.camera === undefined && options?.permission === undefined) s.turnTo(ROOM[0]);
  return s;
}
async function finished() {
  const s = await started();
  ROOM.forEach(s.aim);
  s.button('Klaar').click();
  return s;
}

describe('the trial page', () => {
  it('stands on its own: no other page leads to it, and search engines leave it out', () => {
    for (const file of readdirSync(src).filter((f) => f.endsWith('.html') && f !== 'hoeken-proef.html')) expect(read(file), file).not.toContain('hoeken-proef');
    expect(read('hoeken-proef.html')).toContain('<meta name="robots" content="noindex">');
  });

  it('says in three steps what to do, and asks for nothing before you start', () => {
    const s = open();
    expect(s.all('ol li')).toHaveLength(3);
    expect(s.all('.btn-primary')).toHaveLength(1);
    expect(s.getUserMedia).not.toHaveBeenCalled();
    expect(s.requestPermission).not.toHaveBeenCalled();
  });

  it('asks for the motion sensor at the tap itself, as an iPhone wants, and then for the back camera', async () => {
    const s = open();
    s.button('Start de proef').click();
    expect(s.requestPermission).toHaveBeenCalledTimes(1);
    await later();
    expect(s.getUserMedia.mock.calls[0][0]).toEqual({ video: { facingMode: 'environment' }, audio: false });
    expect(s.all('.corner-view video')).toHaveLength(1);
    expect(s.w.document.activeElement).toBe(s.button('Zet hoek'));
  });

  it('shows how far away you aim, or that you must aim lower', async () => {
    const s = await started();
    expect(s.text('.corner-far')).toBe('± 2,5 m');
    s.look({ alpha: 0, beta: 90, gamma: 0 });
    expect(s.text('.corner-far')).toBe('Richt lager');
    s.button('Zet hoek').click();
    expect(s.text('[role="status"]')).toBe('Richt op de vloer, daar waar twee muren samenkomen.');
    expect(s.text('.corner-count')).toBe('Hoek 1');
  });

  it('counts the corners, can take one back, and is ready from three', async () => {
    const s = await started();
    s.aim(ROOM[0]);
    s.aim(ROOM[1]);
    expect(s.text('.corner-count')).toBe('Hoek 3');
    expect(s.button('Klaar').disabled).toBe(true);
    s.aim(ROOM[2]);
    expect(s.button('Klaar').disabled).toBe(false);
    s.button('Vorige weg').click();
    expect(s.text('.corner-count')).toBe('Hoek 3');
    expect(s.button('Klaar').disabled).toBe(true);
  });

  it('gives the floor plan with every wall and the surface, and turns the camera off', async () => {
    const s = await finished();
    expect(s.track.stop).toHaveBeenCalled();
    expect(s.all('.corner-walls li').map((li) => flat(li.textContent))).toEqual(['Muur 1 ± 4,00 m', 'Muur 2 ± 3,00 m', 'Muur 3 ± 4,00 m', 'Muur 4 ± 3,00 m']);
    expect(s.text('.corner-area')).toBe('Vloer: ongeveer 12,0 m²');
    expect(s.all('.corner-plan svg polygon.plan-room')).toHaveLength(1);
    expect(s.w.document.activeElement.textContent).toBe('Jouw ruwe plattegrond');
  });

  it('one measured wall corrects the others', async () => {
    const s = await finished();
    const [wall, size] = [s.all('.corner-fix select')[0], s.all('.corner-fix input')[0]];
    wall.value = '1';
    size.value = '3,30';
    s.button('Reken om').click();
    expect(s.all('.corner-walls li').map((li) => flat(li.textContent))[0]).toBe('Muur 1 ± 4,40 m');
    size.value = 'abc';
    s.button('Reken om').click();
    expect(s.text('[role="status"]')).toBe('Vul de lengte in meter in, bijvoorbeeld 3,45.');
  });

  it('says so when the walls cross', async () => {
    const s = await started();
    [ROOM[0], ROOM[2], ROOM[1], ROOM[3]].forEach(s.aim);
    s.button('Klaar').click();
    expect(s.text('[role="status"]')).toContain('Je muren kruisen elkaar');
  });

  it('gives the numbers to share, without a picture or a place', async () => {
    const s = await finished();
    const share = vi.fn(async () => {});
    s.w.navigator.share = share;
    s.button('Deel de meting').click();
    const sent = JSON.parse(share.mock.calls[0][0].text);
    expect(s.text('.corner-share')).toBe('Je deelt alleen je lengte, de hoeken en de muren. Geen beeld en geen plaats.');
    expect(Object.keys(sent)).toEqual(['body', 'spots', 'walls']);
    expect(sent.spots).toHaveLength(4);
    expect(sent.walls).toEqual([4, 3, 4, 3]);
  });

  it('shares what was measured, and next to it the wall you corrected', async () => {
    const s = await finished();
    s.w.navigator.share = vi.fn(async () => {});
    s.all('.corner-fix input')[0].value = '4,40';
    s.button('Reken om').click();
    s.button('Deel de meting').click();
    const sent = JSON.parse(s.w.navigator.share.mock.calls[0][0].text);
    expect(sent.walls).toEqual([4, 3, 4, 3]);
    expect(sent.real).toEqual({ wall: 1, meters: 4.4 });
    expect(s.all('.btn-primary').map((b) => b.textContent)).toEqual(['Deel de meting']);
  });

  it('starts over when you went to another app, because the sensor may then count from another point', async () => {
    const s = await started();
    s.aim(ROOM[0]);
    Object.defineProperty(s.w.document, 'hidden', { configurable: true, value: true });
    s.w.document.dispatchEvent(new s.w.Event('visibilitychange'));
    expect(s.track.stop).toHaveBeenCalled();
    expect(s.text('[role="status"]')).toContain('Begin opnieuw');
  });

  it('reads your height at the start, also in meters', async () => {
    const s = open();
    s.all('#corner-body')[0].value = '1.80';
    s.button('Start de proef').click();
    await later();
    ROOM.forEach(s.aim); // aimed as someone of 175 cm
    s.button('Klaar').click();
    expect(s.text('.corner-walls li')).toBe('Muur 1 ± 4,10 m');
  });

  it('the example stops a camera that is still opening', async () => {
    const s = open();
    s.button('Start de proef').click();
    s.button('Toon een voorbeeld').click();
    await later();
    expect(s.text('.corner-example')).toContain('voorbeeld');
    expect(s.all('.corner-view')).toHaveLength(0);
  });

  it('starts again with "Opnieuw"', async () => {
    const s = await finished();
    s.button('Opnieuw').click();
    expect(s.button('Start de proef')).toBeDefined();
    expect(s.all('.corner-plan')).toHaveLength(0);
  });

  it.each([
    [{ permission: 'denied' }, 'Zonder de bewegingssensor weten we niet waar je kijkt.'],
    [{ camera: 'NotAllowedError' }, 'Je gaf geen toestemming voor de camera.'],
    [{ sensor: false }, 'Dit toestel heeft geen bewegingssensor.'],
  ])('explains what is missing: %o', async (options, message) => {
    const s = open(options);
    s.button('Start de proef').click();
    await new Promise((done) => setTimeout(done, 20));
    expect(s.text('[role="status"]')).toContain(message);
    expect(s.w.document.activeElement).toBe(s.all('[role="status"]')[0]);
    expect(s.button('Start de proef')).toBeDefined();
  });

  it('says so when the sensor stays silent, as on a computer', async () => {
    const s = open();
    s.button('Start de proef').click();
    await new Promise((done) => setTimeout(done, 20));
    expect(s.text('[role="status"]')).toContain('Dit toestel heeft geen bewegingssensor.');
    expect(s.track.stop).toHaveBeenCalled();
  });

  it('the example shows the result without a camera', () => {
    const s = open();
    s.button('Toon een voorbeeld').click();
    expect(s.all('.corner-walls li')).toHaveLength(6);
    expect(s.text('.corner-example')).toContain('voorbeeld');
  });
});

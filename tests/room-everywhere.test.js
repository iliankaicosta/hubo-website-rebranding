// Feedback 20 dec: the realistic 3D room must be everywhere the room is drawn: also on "Mijn klusplan" and on "Inspiratie".
import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const root = process.cwd();
const read = (f) => readFileSync(resolve(root, 'src', f), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));
const load = (file) => import(/* @vite-ignore */ resolve(root, 'src/js', file));
const $ = (w, sel) => w.document.querySelector(sel);
const $$ = (w, sel) => [...w.document.querySelectorAll(sel)];
const plan = { project: 'muur-schilderen', width: 400, height: 300, answer3: 'Een muur met oude verf', answer4: 'Mat', level: 'Beginner' };

// A window that says it can do WebGL, and a fake room module that records what it is asked.
function fakeRooms() {
  const rooms = [];
  const createWebglRoom = vi.fn((stage) => {
    const room = { stage, render: vi.fn(), dispose: vi.fn() };
    rooms.push(room);
    return room;
  });
  // The room module arrives a little later, as a real download does.
  return { rooms, createWebglRoom, roomLoader: () => new Promise((r) => setTimeout(() => r({ createWebglRoom }), 5)) };
}
function webglWindow(file, url) {
  const w = new JSDOM(read(file), { url }).window;
  w.WebGLRenderingContext = function WebGLRenderingContext() {};
  w.HTMLCanvasElement.prototype.getContext = () => ({});
  return w;
}
const settle = () => new Promise((r) => setTimeout(r, 20));

async function openPlan({ search = '', webgl = true } = {}) {
  const w = webgl ? webglWindow('klusplan.html', `http://localhost/klusplan.html${search}`) : new JSDOM(read('klusplan.html'), { url: 'http://localhost/klusplan.html' }).window;
  (await load('plan-store.js')).savePlan(w.localStorage, plan);
  const fake = fakeRooms();
  await (await load('klusplan.js')).initKlusplan({ document: w.document, data, storage: w.localStorage, search, roomLoader: fake.roomLoader });
  return { w, fake };
}

describe('Mijn klusplan shows the realistic room', () => {
  it('starts in a loading state, then the 3D room takes over the stage', async () => {
    const { w, fake } = await openPlan();
    expect($(w, '.plan-visual .room-stage').getAttribute('data-view')).toBe('loading');
    await settle();
    expect($(w, '.plan-visual .room-stage').getAttribute('data-view')).toBe('webgl');
    expect(fake.createWebglRoom).toHaveBeenCalledTimes(1);
    expect(fake.rooms[0].render).toHaveBeenCalled();
    expect(fake.rooms[0].render.mock.calls.at(-1)[0]).toMatchObject({ projectId: 'muur-schilderen' });
  });
  it('the angle buttons turn the 3D room; "Boven" looks from above, the others do not', async () => {
    const { w, fake } = await openPlan();
    await settle();
    const click = (id) => $(w, `.plan-angles button[data-angle="${id}"]`).click();
    click('boven');
    expect(fake.rooms[0].render.mock.calls.at(-1)[0].top).toBe(true);
    click('recht');
    const last = fake.rooms[0].render.mock.calls.at(-1)[0];
    expect(last.top).toBe(false);
    expect(last.yaw).toBe(0);
  });
  it('?kamer=css keeps the CSS room', async () => {
    const { w, fake } = await openPlan({ search: '?kamer=css' });
    await settle();
    expect($(w, '.plan-visual .room-stage').hasAttribute('data-view')).toBe(false);
    expect(fake.createWebglRoom).not.toHaveBeenCalled();
  });
  it('without WebGL the CSS room stays', async () => {
    const { w, fake } = await openPlan({ webgl: false });
    await settle();
    expect($(w, '.plan-visual .room-stage').hasAttribute('data-view')).toBe(false);
    expect(fake.createWebglRoom).not.toHaveBeenCalled();
  });
  it('the page can load three.js: import map before modules; only Mijn klusplan preloads it', () => {
    for (const file of ['klusplan.html', 'inspiratie.html']) {
      const head = read(file).slice(0, read(file).indexOf('</head>'));
      expect(head, file).toContain('<script type="importmap">');
    }
    const head = read('klusplan.html');
    expect(head.indexOf('<script type="importmap">')).toBeLessThan(head.indexOf('rel="modulepreload"'));
    expect(head).toContain('href="js/room-webgl.js"');
    // Changed 22 Dec (C5): on Inspiratie the room only loads after a click.
    expect(read('inspiratie.html')).not.toMatch(/modulepreload"[^>]*(three|room-webgl)/);
  });
});

async function openInspiratie() {
  const w = webglWindow('inspiratie.html', 'http://localhost/inspiratie.html');
  const fake = fakeRooms();
  await (await load('inspiratie-page.js')).initInspiratiePage({ document: w.document, data, roomLoader: fake.roomLoader });
  return { w, fake };
}

describe('Inspiratie shows the realistic room after a click', () => {
  it('loads no room until the visitor asks for it', async () => {
    const { fake } = await openInspiratie();
    await settle();
    expect(fake.createWebglRoom).not.toHaveBeenCalled();
  });
  it('one room at a time: closing the window cleans the room up', async () => {
    const { w, fake } = await openInspiratie();
    for (const [i, button] of $$(w, '.inspire-room-open').entries()) {
      button.click();
      await settle();
      expect(fake.createWebglRoom).toHaveBeenCalledTimes(i + 1);
      expect($(w, 'dialog .room-stage').getAttribute('data-view')).toBe('webgl');
      expect(fake.rooms[i].dispose).not.toHaveBeenCalled();
      $(w, '.dialog-close').click();
      expect(fake.rooms[i].dispose).toHaveBeenCalledTimes(1);
    }
  });
  it('closing before the room has arrived draws nothing', async () => {
    const { w, fake } = await openInspiratie();
    $(w, '.inspire-room-open').click();
    $(w, '.dialog-close').click();
    await settle();
    expect(fake.createWebglRoom).not.toHaveBeenCalled();
  });
  it('quick taps on the buttons of the room count (zooming)', async () => {
    const { w } = await openInspiratie();
    $(w, '.inspire-room-open').click();
    expect($(w, 'dialog .inspire-image').hasAttribute('data-repeat')).toBe(true);
  });
});

describe('attachWebglRoom without a furniture panel', () => {
  it('does not fail when the room cannot load and there is no panel host', async () => {
    const { attachWebglRoom } = await load('room-attach.js');
    const w = webglWindow('klusplan.html', 'http://localhost/klusplan.html');
    const stage = w.document.createElement('div');
    w.document.body.append(stage);
    const panel = { stage, attachView: vi.fn() };
    attachWebglRoom(w, '', panel, null, { load: () => Promise.reject(new Error('no three')), timeout: 1000, exclusive: false });
    await settle();
    expect(stage.hasAttribute('data-view')).toBe(false);
  });
});

describe('review points: the page keeps scrolling, no empty image role, a repeatable Boven', () => {
  it('the room on klusplan lets the page scroll (data-page-scroll)', async () => {
    const { w } = await openPlan();
    expect($(w, '.plan-visual .room-stage').hasAttribute('data-page-scroll')).toBe(true);
    const css = read('css/styles.css').replace(/\/\*[\s\S]*?\*\//g, '');
    expect(css).toMatch(/\.room-stage\[data-page-scroll\][^{]*\.room-webgl[^{]*\{[^}]*touch-action:\s*pan-y/);
  });
  it('every click on Boven sends a new request, so it works again after tilting away', async () => {
    const { w, fake } = await openPlan();
    await settle();
    const seqs = [];
    const click = () => { $(w, '.plan-angles button[data-angle="boven"]').click(); seqs.push(fake.rooms[0].render.mock.calls.at(-1)[0].topSeq); };
    click();
    click();
    expect(seqs[1]).toBeGreaterThan(seqs[0]);
  });
});

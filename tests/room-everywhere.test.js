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
  it('the page can load three.js: import map before modules, and a preload', () => {
    for (const file of ['klusplan.html', 'inspiratie.html']) {
      const head = read(file).slice(0, read(file).indexOf('</head>'));
      expect(head, file).toContain('<script type="importmap">');
      expect(head.indexOf('<script type="importmap">'), file).toBeLessThan(head.indexOf('rel="modulepreload"'));
      expect(head, file).toContain('href="js/room-webgl.js"');
    }
  });
});

describe('Inspiratie shows the realistic room in every card', () => {
  it('one 3D room per card, and the rooms do not clean each other up', async () => {
    const w = webglWindow('inspiratie.html', 'http://localhost/inspiratie.html');
    const fake = fakeRooms();
    await (await load('inspiratie-page.js')).initInspiratiePage({ document: w.document, data, roomLoader: fake.roomLoader });
    await settle();
    expect($$(w, '.inspire-card')).toHaveLength(4);
    expect(fake.createWebglRoom).toHaveBeenCalledTimes(4);
    for (const room of fake.rooms) expect(room.dispose).not.toHaveBeenCalled();
    expect($$(w, '.inspire-image .room-stage[data-view="webgl"]')).toHaveLength(4);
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
  it('rooms on klusplan and inspiratie let the page scroll (data-page-scroll), the planner room does not', async () => {
    const { w } = await openPlan();
    expect($(w, '.plan-visual .room-stage').hasAttribute('data-page-scroll')).toBe(true);
    const w2 = webglWindow('inspiratie.html', 'http://localhost/inspiratie.html');
    await (await load('inspiratie-page.js')).initInspiratiePage({ document: w2.document, data, roomLoader: fakeRooms().roomLoader });
    expect($$(w2, '.inspire-image .room-stage').every((s) => s.hasAttribute('data-page-scroll'))).toBe(true);
    const css = read('css/styles.css').replace(/\/\*[\s\S]*?\*\//g, '');
    expect(css).toMatch(/\.room-stage\[data-page-scroll\][^{]*\.room-webgl[^{]*\{[^}]*touch-action:\s*pan-y/);
  });
  it('the room on inspiratie is not wrapped in role="img" (it holds buttons)', async () => {
    const w = webglWindow('inspiratie.html', 'http://localhost/inspiratie.html');
    await (await load('inspiratie-page.js')).initInspiratiePage({ document: w.document, data, roomLoader: fakeRooms().roomLoader });
    for (const box of $$(w, '.inspire-image')) {
      expect(box.getAttribute('role')).not.toBe('img');
      expect(box.getAttribute('aria-label')).toBeTruthy();
    }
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
  it('inspiratie starts a room only when its card comes into view, when the browser can tell', async () => {
    const w = webglWindow('inspiratie.html', 'http://localhost/inspiratie.html');
    const observed = [];
    w.IntersectionObserver = class { constructor(cb) { this.cb = cb; } observe(node) { observed.push({ node, cb: this.cb }); } unobserve() {} disconnect() {} };
    const fake = fakeRooms();
    await (await load('inspiratie-page.js')).initInspiratiePage({ document: w.document, data, roomLoader: fake.roomLoader });
    await settle();
    expect(fake.createWebglRoom).not.toHaveBeenCalled();
    expect(observed).toHaveLength(4);
    observed[0].cb([{ isIntersecting: true, target: observed[0].node }]);
    await settle();
    expect(fake.createWebglRoom).toHaveBeenCalledTimes(1);
  });
});

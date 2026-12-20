// Feedback 20 dec: the furniture in the room is kept per profile (with a guest slot), like the cart.
import { describe, it, expect } from 'vitest';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const root = process.cwd();
const ROOM = { width: 4, height: 2.6, depth: 3.4 };
const load = async () => ({
  store: await import(/* @vite-ignore */ resolve(root, 'src/js/furniture-store.js')),
  logic: await import(/* @vite-ignore */ resolve(root, 'src/js/room-furniture.js')),
  profile: await import(/* @vite-ignore */ resolve(root, 'src/js/profile.js')),
});
const storage = () => new JSDOM('', { url: 'http://localhost/' }).window.localStorage;

describe('keeping the furniture', () => {
  it('gives back what was saved', async () => {
    const { store, logic } = await load();
    const s = storage();
    const layout = logic.addPiece(logic.addPiece([], 'tv', ROOM), 'tapijt', ROOM);
    expect(store.saveFurniture(s, layout)).toBe(true);
    expect(store.loadFurniture(s)).toEqual(layout);
  });
  it('starts empty', async () => {
    const { store } = await load();
    expect(store.loadFurniture(storage())).toEqual([]);
  });
  it('keeps the furniture of each profile apart', async () => {
    const { store, logic, profile } = await load();
    const s = storage();
    store.saveFurniture(s, logic.addPiece([], 'plant', ROOM));
    profile.setStoredProfileId(s, 'emma');
    expect(store.loadFurniture(s)).toEqual([]);
    store.saveFurniture(s, logic.addPiece([], 'zetel', ROOM));
    expect(store.loadFurniture(s)[0].id).toBe('zetel');
  });
  it('leaves out pieces it does not know or that are broken', async () => {
    const { store } = await load();
    const s = storage();
    s.setItem('hubo-meubels:gast', JSON.stringify([
      { uid: 'a-1', id: 'ruimteschip', x: 0, z: 0, rot: 0 },
      { uid: 'b-1', id: 'plant', x: 'veel', z: 0, rot: 0 },
      { uid: 'c-1', id: 'plant', x: 0.5, z: 0.5, rot: 0, size: 1, color: 'wit' },
    ]));
    expect(store.loadFurniture(s).map((item) => item.uid)).toEqual(['c-1']);
  });
  it('broken data or blocked storage gives an empty room, never an error', async () => {
    const { store } = await load();
    const s = storage();
    s.setItem('hubo-meubels:gast', '{kapot');
    expect(store.loadFurniture(s)).toEqual([]);
    const blocked = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
    expect(store.loadFurniture(blocked)).toEqual([]);
    expect(store.saveFurniture(blocked, [])).toBe(false);
  });
});

describe('switching profile keeps the 3D room on', () => {
  it('the address after a switch keeps ?kamer=3d, so the new profile sees its own furniture', async () => {
    const { resumeQuery } = await import(/* @vite-ignore */ resolve(root, 'src/js/planner.js'));
    expect(resumeQuery('laminaat-leggen', '?project=x&kamer=3d')).toBe('?hervat=laminaat-leggen&kamer=3d');
    expect(resumeQuery(null, '?kamer=3d')).toBe('?kamer=3d');
    expect(resumeQuery('laminaat-leggen', '?project=x')).toBe('?hervat=laminaat-leggen');
    expect(resumeQuery(null, '')).toBe('');
    expect(resumeQuery('laminaat-leggen', '?kamer=css')).toBe('?hervat=laminaat-leggen&kamer=css');
  });
});

describe('stricter checks on kept furniture', () => {
  it('a size must be a whole number, and a uid appears only once', async () => {
    const { store } = await load();
    const s = storage();
    s.setItem('hubo-meubels:gast', JSON.stringify([
      { uid: 'p-1', id: 'plant', x: 0.5, z: 0.5, rot: 0, size: 'length' },
      { uid: 'p-2', id: 'plant', x: 0.5, z: 0.5, rot: 0, size: 1 },
      { uid: 'p-2', id: 'plant', x: -0.5, z: 0.5, rot: 0, size: 1 },
    ]));
    expect(store.loadFurniture(s).map((item) => item.x)).toEqual([0.5]);
  });
});

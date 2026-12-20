// Feedback 20 dec: after a profile switch the planner starts again with a new 3D room. The old one must be
// cleaned up (its WebGL connection, listeners and drawing loop), so only one 3D room is ever active.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { resolve } from 'node:path';

const load = () => import(/* @vite-ignore */ resolve(process.cwd(), 'src/js/room-lifecycle.js'));

// Each test starts with a fresh module, so no room is left over from the test before.
beforeEach(() => vi.resetModules());

describe('only one 3D room stays active', () => {
  it('keepOnly(null) cleans up the active room, e.g. when the new start shows the CSS room', async () => {
    const { keepOnly } = await load();
    const room = { dispose: vi.fn() };
    keepOnly(room);
    keepOnly(null);
    expect(room.dispose).toHaveBeenCalledTimes(1);
  });
  it('a new room cleans up the room before it', async () => {
    const { keepOnly } = await load();
    const first = { dispose: vi.fn() };
    const second = { dispose: vi.fn() };
    keepOnly(first);
    expect(first.dispose).not.toHaveBeenCalled();
    keepOnly(second);
    expect(first.dispose).toHaveBeenCalledTimes(1);
    expect(second.dispose).not.toHaveBeenCalled();
  });
  it('cleaning up twice or a room without dispose does no harm', async () => {
    const { keepOnly } = await load();
    const room = { dispose: vi.fn() };
    keepOnly(room);
    keepOnly(room);
    expect(room.dispose).not.toHaveBeenCalled();
    keepOnly({});
    expect(room.dispose).toHaveBeenCalledTimes(1);
    expect(() => keepOnly({ dispose: vi.fn() })).not.toThrow();
  });
  it('the WebGL room can clean itself up', async () => {
    const { readFileSync } = await import('node:fs');
    const js = readFileSync(resolve(process.cwd(), 'src/js/room-webgl.js'), 'utf8');
    expect(js).toMatch(/return \{[^}]*dispose[^}]*\}/);
    expect(js).toMatch(/forceContextLoss\(\)/);
  });
});

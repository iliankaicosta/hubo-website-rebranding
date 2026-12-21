// Feedback 21 dec (2): every tool has its own picture, on the klusplan and on the cart page.
import { describe, it, expect } from 'vitest';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

const root = process.cwd();
const load = (file) => import(/* @vite-ignore */ resolve(root, 'src/js', file));
const projects = ['muur-schilderen', 'laminaat-leggen', 'badkamer-betegelen', 'rek-ophangen'];

describe('tool photos', () => {
  it('every tool of every job points to a picture that exists', async () => {
    const { toolsFor } = await load('tools-list.js');
    const { toolPhotoSrc } = await load('product-photo.js');
    for (const project of projects) {
      for (const level of ['Beginner', 'Gemiddeld', 'Gevorderd']) {
        for (const t of toolsFor(project, level)) {
          expect(existsSync(resolve(root, 'src', toolPhotoSrc(t.id))), t.id).toBe(true);
        }
      }
    }
  });
});

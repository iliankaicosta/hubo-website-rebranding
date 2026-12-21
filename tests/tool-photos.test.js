// Feedback 21 dec (2): every tool has its own picture, on the klusplan and on the cart page.
import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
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

describe('no template visuals (feedback 21 dec)', () => {
  it('every job shows a real photo, described without the word placeholder', () => {
    const data = JSON.parse(readFileSync(resolve(root, 'src/data/mockdata.json'), 'utf8'));
    expect(JSON.stringify(data)).not.toMatch(/placeholder|plaatshouder/i);
    for (const project of data.projects) {
      expect(project.image.src, project.id).toMatch(/^assets\/images\/(photos|projects)\/.+\.jpg$/);
      expect(existsSync(resolve(root, 'src', project.image.src))).toBe(true);
    }
  });
});

describe('photo credit', () => {
  it('the pages with tool photos say where they come from', () => {
    for (const file of ['js/klusplan.js', 'js/winkelmandje.js']) {
      expect(readFileSync(resolve(root, 'src', file), 'utf8'), file).toContain('TOOL_PHOTO_CREDIT');
    }
  });
});

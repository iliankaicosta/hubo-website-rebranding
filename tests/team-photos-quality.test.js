// US-02.10: the expert photos are sharp enough for high-density screens.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

// Reads width and height from the start-of-frame marker of a JPEG file.
function jpegSize(file) {
  const b = readFileSync(resolve(process.cwd(), 'src/assets/images/photos', file));
  let i = 2;
  while (i < b.length) {
    const marker = b[i + 1];
    if (marker >= 0xc0 && marker <= 0xc3) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
    i += 2 + b.readUInt16BE(i + 2);
  }
  return null;
}

describe('US-02.10 photo quality', () => {
  it('TC-02.10.c: the poster is 1600 x 1467 and the page reserves that shape', () => {
    expect(jpegSize('team-poster.jpg')).toEqual([1600, 1467]);
    const img = new JSDOM(readFileSync(resolve(process.cwd(), 'src/index.html'), 'utf8')).window.document.querySelector('.hero-poster img');
    expect([img.getAttribute('width'), img.getAttribute('height')]).toEqual(['1600', '1467']);
  });

  it.each(['sofie', 'joren', 'amina'])('TC-02.10.c: the portrait of %s is 640 x 640', (name) => {
    expect(jpegSize(`advisor-${name}.jpg`)).toEqual([640, 640]);
  });
});

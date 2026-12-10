import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { logoHTML } from '../src/js/layout.js';

describe('logo', () => {
  const doc = new DOMParser().parseFromString(`<body>${logoHTML()}</body>`, 'text/html');

  it('is built from the real logo files, not from text', () => {
    expect(doc.querySelectorAll('img.logo-letter')).toHaveLength(3);
    expect(doc.querySelectorAll('img.logo-u')).toHaveLength(1);
    expect(doc.querySelector('.logo-word')).toBeNull();
  });

  it('is hidden from screen readers but still named HUBO', () => {
    expect(doc.querySelector('.logo-mark').getAttribute('aria-hidden')).toBe('true');
    expect(doc.querySelector('.sr-only').textContent).toBe('HUBO');
  });

  it('points to image files that exist', () => {
    const files = [...doc.querySelectorAll('img')].map((i) => i.getAttribute('src'));
    for (const f of new Set(files)) expect(existsSync(resolve(process.cwd(), 'src', f)), f).toBe(true);
  });

  it('has the brand files in the brand folder as reference', () => {
    expect(existsSync(resolve(process.cwd(), 'brand/hubo-logo-v3.png'))).toBe(true);
  });

  it('stylesheet animates the U and falls back to the final state', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/css/styles.css'), 'utf8');
    expect(css).toMatch(/@keyframes u-drop/);
    expect(css).not.toMatch(/\.logo-u\s*\{[^}]*rotate\(12deg\)/);
  });
});

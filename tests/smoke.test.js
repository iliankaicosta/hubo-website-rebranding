import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const html = readFileSync(resolve(process.cwd(), 'src/index.html'), 'utf8');
const page = new DOMParser().parseFromString(html, 'text/html');

describe('index.html baseline', () => {
  it('has a page title with HUBO', () => {
    expect(page.title).toMatch(/^HUBO/);
  });

  it('has exactly one main heading', () => {
    expect(page.querySelectorAll('h1')).toHaveLength(1);
  });

  it('is responsive (has a viewport meta tag)', () => {
    expect(page.querySelector('meta[name="viewport"]')).not.toBeNull();
  });

  it('loads the shared stylesheet', () => {
    expect(page.querySelector('link[rel="stylesheet"][href="css/styles.css"]')).not.toBeNull();
  });
});

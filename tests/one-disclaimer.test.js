// Feedback 22 dec, point 10: the school project note and the photo sources stand in the footer only.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const src = resolve(process.cwd(), 'src');
const read = (f) => readFileSync(resolve(src, f), 'utf8');
const pages = readdirSync(src).filter((f) => f.endsWith('.html'));
const scripts = readdirSync(resolve(src, 'js')).filter((f) => f.endsWith('.js'));

describe('the disclaimer stands in the footer only (feedback 22 dec, 10)', () => {
  it.each(pages)('%s: the footer tells it all, the page itself nothing', (page) => {
    const doc = new JSDOM(read(page)).window.document;
    const note = doc.querySelector('.site-footer .footer-note').textContent;
    expect(note).toMatch(/schoolproject/);
    expect(note).toMatch(/niets echt besteld/);
    expect(note).toMatch(/hubo\.be en Unsplash/);
    expect(doc.querySelector('main').textContent).not.toMatch(/schoolproject|unsplash|hubo\.be|sfeerfoto|productfoto/i);
  });

  it.each(scripts)('%s puts no such text on a page', (file) => {
    const code = read(`js/${file}`).replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, '');
    expect(code).not.toMatch(/schoolproject|unsplash|dit is een (demo|concept|voorbeeld)|\(concept\)|photo-credit|planner-note/i);
  });
});

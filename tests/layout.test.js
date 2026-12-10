import { describe, it, expect } from 'vitest';
import { renderNav, renderFooter } from '../src/js/layout.js';

describe('navigation', () => {
  const doc = new DOMParser().parseFromString(`<body>${renderNav('producten', 3)}</body>`, 'text/html');

  it('shows the five menu items', () => {
    const labels = [...doc.querySelectorAll('nav a.menu-link')].map((a) => a.textContent.trim());
    expect(labels).toEqual(['Home', 'Mijn project', 'Inspiratie en uitleg', 'Producten', 'Winkels en advies']);
  });

  it('marks the current page', () => {
    const current = doc.querySelectorAll('[aria-current="page"]');
    expect(current).toHaveLength(1);
    expect(current[0].textContent.trim()).toBe('Producten');
  });

  it('has a "Start een project" button that stays visible', () => {
    const btn = doc.querySelector('a.btn-start');
    expect(btn.textContent.trim()).toBe('Start een project');
    expect(btn.getAttribute('href')).toBe('planner.html');
  });

  it('shows the cart with the number of items', () => {
    expect(doc.querySelector('.cart-count').textContent).toBe('3');
  });

  it('has a skip link and a search form with a label', () => {
    expect(doc.querySelector('a.skip-link')).not.toBeNull();
    expect(doc.querySelector('form[role="search"] label')).not.toBeNull();
  });
});

describe('header', () => {
  const doc = new DOMParser().parseFromString(`<body>${renderNav('home', 0)}</body>`, 'text/html');
  it('has a light/dark switch with an accessible name', () => {
    const b = doc.querySelector('button[data-theme-toggle]');
    expect(b).not.toBeNull();
    expect(b.getAttribute('aria-label')).toMatch(/licht|donker/i);
  });
});

describe('footer', () => {
  it('links to the store mode on the phone', () => {
    const doc = new DOMParser().parseFromString(`<body>${renderFooter()}</body>`, 'text/html');
    expect(doc.querySelector('a[href="winkelmodus.html"]')).not.toBeNull();
  });
});

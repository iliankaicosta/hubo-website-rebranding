import { describe, it, expect, beforeEach } from 'vitest';
import { applyTheme, loadTheme, nextTheme } from '../src/js/theme.js';

beforeEach(() => {
  document.documentElement.removeAttribute('data-theme');
});

describe('theme', () => {
  it('flips between dark and light', () => {
    expect(nextTheme('dark')).toBe('light');
    expect(nextTheme('light')).toBe('dark');
    expect(nextTheme('rubbish')).toBe('light');
  });
  it('sets the theme on the page', () => {
    applyTheme('light', document);
    expect(document.documentElement.dataset.theme).toBe('light');
  });
  it('ignores unknown themes and starts dark', () => {
    applyTheme('purple', document);
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(loadTheme(document)).toBe('dark');
  });
});

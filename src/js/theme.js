// Donker/licht schakelaar. De keuze wordt onthouden als de browser opslag toelaat.
const KEY = 'hubo-theme';
const THEMES = ['dark', 'light'];
const LOGO = { dark: 'assets/images/logo-letters.png', light: 'assets/images/logo-letters-navy.png' };

export const nextTheme = (t) => (t === 'light' ? 'dark' : 'light');

export function applyTheme(theme, doc = document) {
  const t = THEMES.includes(theme) ? theme : 'dark';
  doc.documentElement.dataset.theme = t;
  // Het logo in de header heeft witte letters; op licht gebruiken we de marineblauwe variant.
  doc.querySelectorAll('.site-header img.logo-letter').forEach((img) => img.setAttribute('src', LOGO[t]));
  doc.querySelectorAll('[data-theme-toggle]').forEach((b) => {
    b.setAttribute('aria-pressed', String(t === 'light'));
    b.setAttribute('aria-label', t === 'light' ? 'Schakel naar donker thema' : 'Schakel naar licht thema');
  });
  return t;
}

export function loadTheme(doc = document) {
  let saved = null;
  try {
    saved = globalThis.localStorage?.getItem(KEY);
  } catch {
    /* opslag niet beschikbaar */
  }
  return applyTheme(saved || doc.documentElement.dataset.theme || 'dark', doc);
}

export function toggleTheme(doc = document) {
  const t = applyTheme(nextTheme(doc.documentElement.dataset.theme || 'dark'), doc);
  try {
    globalThis.localStorage?.setItem(KEY, t);
  } catch {
    /* opslag niet beschikbaar */
  }
  return t;
}

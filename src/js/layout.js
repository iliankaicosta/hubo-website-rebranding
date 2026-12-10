import { count, items, clear } from './cart.js';
import { getProduct, eur } from './data.js';
import { loadTheme, toggleTheme } from './theme.js';

const MENU = [
  { key: 'home', label: 'Home', href: 'index.html' },
  { key: 'project', label: 'Mijn project', href: 'klusplan.html' },
  { key: 'inspiratie', label: 'Inspiratie en uitleg', href: 'index.html#projecten' },
  { key: 'producten', label: 'Producten', href: 'zoeken.html' },
  { key: 'winkels', label: 'Winkels en advies', href: 'winkel.html' },
];

export function logoHTML() {
  return '<span class="logo-mark" aria-hidden="true">'
    + '<img class="logo-letter l-h" src="assets/images/logo-letters.png" alt="" width="1400" height="539">'
    + '<img class="logo-letter l-b" src="assets/images/logo-letters.png" alt="" width="1400" height="539">'
    + '<img class="logo-letter l-o" src="assets/images/logo-letters.png" alt="" width="1400" height="539">'
    + '<img class="logo-u" src="assets/images/logo-u.png" alt="" width="1400" height="539">'
    + '</span><span class="sr-only">HUBO</span>';
}

export function renderNav(current = '', cartCount = 0) {
  const links = MENU.map(
    (m) =>
      `<li><a class="menu-link" href="${m.href}"${m.key === current ? ' aria-current="page"' : ''}>${m.label}</a></li>`,
  ).join('');
  return `
<a class="skip-link" href="#main">Ga naar de inhoud</a>
<div class="header-inner">
  <a class="logo" href="index.html" aria-label="HUBO, naar de startpagina">${logoHTML()}</a>
  <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="hoofdmenu">Menu</button>
  <nav id="hoofdmenu" class="main-nav" aria-label="Hoofdmenu"><ul>${links}</ul></nav>
  <form class="header-search" role="search" action="zoeken.html" method="get">
    <label class="sr-only" for="header-q">Wat zoek je?</label>
    <input id="header-q" name="q" type="search" placeholder="Wat zoek je? Bv. schroeven voor gipsplaat" autocomplete="off">
    <button class="btn btn-small" type="submit">Zoek</button>
  </form>
  <a class="btn btn-start" href="planner.html">Start een project</a>
  <button class="cart-btn" type="button" data-open-cart aria-label="Mandje, ${cartCount} producten">
    <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22"><path d="M3 4h2l2.2 10.2a1 1 0 0 0 1 .8h8.6a1 1 0 0 0 1-.8L19.5 8H6.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="9" cy="19" r="1.5" fill="currentColor"/><circle cx="17" cy="19" r="1.5" fill="currentColor"/></svg>
    <span class="cart-count">${cartCount}</span>
  </button>
  <button class="theme-btn" type="button" data-theme-toggle aria-pressed="false" aria-label="Schakel naar licht thema">
    <svg class="i-sun" aria-hidden="true" viewBox="0 0 24 24" width="20" height="20"><circle cx="12" cy="12" r="4" fill="currentColor"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
    <svg class="i-moon" aria-hidden="true" viewBox="0 0 24 24" width="20" height="20"><path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z" fill="currentColor"/></svg>
  </button>
</div>`;
}

export function renderFooter() {
  return `
<div class="footer-inner">
  <div>
    <p class="footer-brand"><a class="logo" href="index.html" aria-label="HUBO, naar de startpagina">${logoHTML()}</a></p>
    <p>Doe-het-zelf, maar niet alleen.</p>
  </div>
  <div>
    <h2 class="footer-title">Hulp</h2>
    <ul>
      <li><a href="planner.html">Start een project</a></li>
      <li><a href="winkel.html">Winkels en advies</a></li>
      <li><a href="winkelmodus.html">Winkelmodus op je gsm</a></li>
    </ul>
  </div>
  <div>
    <h2 class="footer-title">Toegankelijk</h2>
    <button class="btn btn-ghost btn-small" type="button" data-toggle-motion aria-pressed="false">Animaties uitzetten</button>
  </div>
</div>
<p class="footer-note">Prototype met voorbeelddata van Studio Yonnin (bachelorproef Cross Media Management). Winkels, producten en prijzen zijn verzonnen.</p>`;
}

function cartDialogHTML() {
  const list = items();
  if (!list.length) return '<p>Je mandje is leeg.</p>';
  let total = 0;
  const rows = list
    .map(({ productId, qty }) => {
      const p = getProduct(productId);
      if (!p) return '';
      const line = p.price * qty;
      total += line;
      return `<li><span>${qty} × ${p.name}</span><strong>${eur(line)}</strong></li>`;
    })
    .join('');
  return `<ul class="cart-list">${rows}</ul><p class="cart-total">Totaal <strong>${eur(total)}</strong></p>
<p class="muted">Afrekenen is in dit prototype nog niet uitgewerkt.</p>`;
}

export function mountLayout(doc = document) {
  const header = doc.querySelector('[data-site-header]');
  const footer = doc.querySelector('[data-site-footer]');
  if (header) {
    header.classList.add('site-header');
    header.innerHTML = renderNav(header.dataset.current || '', count());
  }
  if (footer) {
    footer.classList.add('site-footer');
    footer.innerHTML = renderFooter();
  }

  loadTheme(doc);

  let dialog = doc.getElementById('cart-dialog');
  if (!dialog) {
    dialog = doc.createElement('dialog');
    dialog.id = 'cart-dialog';
    dialog.setAttribute('aria-labelledby', 'cart-title');
    doc.body.appendChild(dialog);
  }
  const renderDialog = () => {
    dialog.innerHTML = `<h2 id="cart-title">Mijn mandje</h2><div>${cartDialogHTML()}</div>
<div class="dialog-actions"><button class="btn btn-ghost" type="button" data-clear-cart>Leeg mandje</button><button class="btn" type="button" data-close-cart>Sluiten</button></div>`;
  };
  renderDialog();

  const refresh = () => {
    const n = count();
    doc.querySelectorAll('.cart-count').forEach((el) => {
      el.textContent = String(n);
    });
    doc.querySelectorAll('[data-open-cart]').forEach((el) => el.setAttribute('aria-label', `Mandje, ${n} producten`));
    renderDialog();
  };
  doc.addEventListener('hubo:cart', refresh);

  doc.addEventListener('click', (e) => {
    const t = e.target.closest('button');
    if (!t) return;
    if (t.matches('[data-open-cart]')) {
      renderDialog();
      dialog.showModal?.();
    } else if (t.matches('[data-close-cart]')) dialog.close?.();
    else if (t.matches('[data-clear-cart]')) clear();
    else if (t.matches('[data-theme-toggle]')) toggleTheme(doc);
    else if (t.matches('.menu-toggle')) {
      const open = t.getAttribute('aria-expanded') !== 'true';
      t.setAttribute('aria-expanded', String(open));
      doc.querySelector('.main-nav')?.classList.toggle('open', open);
    } else if (t.matches('[data-toggle-motion]')) {
      const off = doc.documentElement.dataset.motion !== 'off';
      doc.documentElement.dataset.motion = off ? 'off' : 'on';
      t.setAttribute('aria-pressed', String(off));
      t.textContent = off ? 'Animaties weer aanzetten' : 'Animaties uitzetten';
    }
  });

  if (globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    doc.documentElement.dataset.motion = 'off';
    doc.querySelector('[data-toggle-motion]')?.setAttribute('aria-pressed', 'true');
  }
}

if (typeof document !== 'undefined' && document.querySelector('[data-site-header]')) {
  mountLayout(document);
}

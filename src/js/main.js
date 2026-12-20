// HUBO site scripts
// Stays a classic script (no static imports); the profile menu is loaded as a module on demand.
async function initProfile() {
  try {
    const { initProfileMenu } = await import('./profile-menu.js');
    let storage = { getItem: () => null, setItem: () => {} };
    try { storage = window.localStorage; } catch { /* storage blocked: the profile is not remembered */ }
    initProfileMenu(document, storage, await loadData());
  } catch {
    /* the header still works without the profile menu */
  }
}

let dataPromise;
function loadData() {
  dataPromise ??= fetchData();
  return dataPromise;
}

async function fetchData() {
  try {
    const response = await fetch('data/mockdata.json');
    if (!response.ok) throw new Error(response.status);
    return await response.json();
  } catch {
    return { profiles: [] }; // the menu still works with the button labels
  }
}

async function initStore() {
  try {
    const { initStoreMenu } = await import('./store-menu.js');
    if (typeof initStoreMenu !== 'function') return;
    let storage = { getItem: () => null };
    try { storage = window.localStorage; } catch { /* storage blocked: no cart counter */ }
    // The list of stores is extra: without it the panel does not name a store.
    const stores = await fetch('data/stores.json').then((r) => (r.ok ? r.json() : [])).catch(() => []);
    initStoreMenu(document, storage, await loadData(), stores);
  } catch {
    /* the header still works without the cart menu */
  }
}

async function initFooter() {
  try {
    const { initFooterStore } = await import('./footer-store.js');
    if (typeof initFooterStore !== 'function') return;
    let storage = { getItem: () => null };
    try { storage = window.localStorage; } catch { /* storage blocked: no chosen store */ }
    const response = await fetch('data/stores.json');
    if (!response.ok) throw new Error(response.status);
    const data = await loadData();
    const stores = await response.json();
    initFooterStore(document, storage, data, stores);
    // A profile switch changes whose store this is (the profile button saves the profile first).
    document.addEventListener('click', (e) => { if (e.target.closest?.('button[data-profile]')) initFooterStore(document, storage, data, stores); });
  } catch {
    /* the footer keeps its link to the store page */
  }
}

document.addEventListener('DOMContentLoaded', () => {
  initProfile();
  initStore();
  initFooter();
  const search = document.querySelector('form.search');
  if (search) {
    search.addEventListener('submit', (event) => {
      event.preventDefault();
      const status = search.querySelector('[role="status"]');
      const hasText = search.querySelector('input[type="search"]').value.trim() !== '';
      status.textContent = hasText ? 'Zoeken is nog een voorbeeld. Er worden nog geen resultaten getoond.' : '';
    });
  }

  const toggle = document.querySelector('.menu-toggle');
  const menu = toggle && document.getElementById(toggle.getAttribute('aria-controls'));
  if (!menu) return;
  // On phones the header has no room for the project button, so the menu offers it (hidden on desktop by CSS).
  const start = document.querySelector('.site-header .btn-start');
  if (start) {
    const link = Object.assign(document.createElement('a'), { textContent: start.textContent.trim() });
    link.setAttribute('href', start.getAttribute('href'));
    const item = Object.assign(document.createElement('li'), { className: 'menu-start' });
    item.append(link);
    menu.append(item);
  }
  toggle.addEventListener('click', () => {
    const open = menu.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', String(open));
  });
});

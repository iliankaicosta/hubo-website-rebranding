// HUBO site scripts
// Stays a classic script (no static imports); the profile menu is loaded as a module on demand.
async function initProfile() {
  try {
    const { initProfileMenu } = await import('./profile-menu.js');
    let storage = { getItem: () => null, setItem: () => {} };
    try { storage = window.localStorage; } catch { /* storage blocked: the profile is not remembered */ }
    initProfileMenu(document, storage, await loadData());
  } catch {
    document.querySelector('.profile-menu')?.classList.add('is-failed'); // the header still works without the menu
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
    document.querySelector('.store-menu')?.classList.add('is-failed'); // the header still works without the menu
  }
}

// True when the search bar works; the results come from site-search.js.
async function initSearch(form) {
  try {
    const { initSiteSearch } = await import('./site-search.js');
    if (typeof initSiteSearch !== 'function') return false;
    const data = await loadData();
    if (!data.products) return false;
    const stores = await fetch('data/stores.json').then((r) => (r.ok ? r.json() : [])).catch(() => []);
    initSiteSearch({ document, data, stores, form });
    return true;
  } catch {
    return false;
  }
}

function startSearch(search) {
  const ready = initSearch(search);
  search.addEventListener('submit', async (event) => {
    event.preventDefault();
    search.dataset.asked = '';
    if (await ready) return;
    const hasText = search.querySelector('input[type="search"]').value.trim() !== '';
    search.querySelector('[role="status"]').textContent = hasText ? 'Zoeken lukt nu niet. Probeer het later opnieuw.' : '';
  });
}

// The search button in the header, on every page.
async function initHeader() {
  try {
    const { initHeaderSearch } = await import('./header-search.js');
    const form = initHeaderSearch(document);
    if (form) startSearch(form);
  } catch {
    document.querySelector('.search-toggle')?.remove(); // no button that does nothing
  }
}

// Dims the page behind the open menu and closes it like the other panels; without it the button still works.
async function initMenu() {
  try {
    const { initMenuPanel } = await import('./menu-panel.js');
    initMenuPanel(document);
  } catch {
    /* the menu still opens and closes with its button */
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

// "Maak een afspraak" with one of the experts on the home page: the window is loaded when somebody asks for it.
// The buttons are links to the store page, so they still lead somewhere when that fails.
function initExperts() {
  document.querySelector('.home-experts')?.addEventListener('click', async (event) => {
    const link = event.target.closest('.expert-ask');
    if (!link) return;
    event.preventDefault();
    try {
      const { askExpert } = await import('./home-experts.js');
      let storage = { getItem: () => null };
      try { storage = window.localStorage; } catch { /* storage blocked: the appointment is in Wilrijk */ }
      const stores = await fetch('data/stores.json').then((r) => (r.ok ? r.json() : [])).catch(() => []);
      askExpert({ document, data: await loadData(), storage, stores, link });
    } catch {
      window.location.href = link.href;
    }
  });
}

async function showHome() {
  const { showPage } = await import('./show-page.js');
  await profileReady.finally(() => showPage(document));
}

async function warmNextPages() {
  try {
    const { warmPages } = await import('./warm-pages.js');
    await warmPages(document);
  } catch {
    /* the next page loads the normal way */
  }
}

let profileReady;
document.addEventListener('DOMContentLoaded', () => {
  profileReady = initProfile();
  // The home page has no script of its own: it is complete when the greeting is there.
  if (document.body.classList.contains('home-app')) {
    showHome().catch(() => {});
    initExperts();
  }
  window.addEventListener('load', () => setTimeout(warmNextPages, 1500));
  initStore();
  initFooter();
  const search = document.querySelector('form.search');
  if (search) startSearch(search);
  initHeader();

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
  initMenu();
});

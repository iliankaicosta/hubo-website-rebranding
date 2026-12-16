// HUBO site scripts
// Stays a classic script (no static imports); the profile menu and hero planner are loaded as modules on demand.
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

async function initHero() {
  try {
    const { initHeroPlanner } = await import('./hero-planner.js');
    initHeroPlanner({ document, data: await loadData() });
  } catch {
    /* the hero form still works as a plain GET to the klusplanner page */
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

document.addEventListener('DOMContentLoaded', () => {
  initProfile();
  initHero();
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

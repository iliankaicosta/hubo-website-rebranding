// Cart button in the header: opens a small panel with links to the in-store screens.
export function initStoreMenu(document) {
  const toggle = document.querySelector('.store-toggle');
  const panel = toggle && document.getElementById(toggle.getAttribute('aria-controls'));
  if (!panel) return;
  const menu = toggle.closest('.store-menu');
  menu.classList.add('is-ready');

  const setOpen = (open) => {
    panel.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
  };
  const profileToggle = document.querySelector('.profile-toggle');
  toggle.addEventListener('click', () => {
    const open = !panel.classList.contains('is-open');
    // Only one header panel at a time.
    if (open && profileToggle?.getAttribute('aria-expanded') === 'true') profileToggle.click();
    setOpen(open);
  });
  // The profile button opens its own panel; close this one when that happens.
  profileToggle?.addEventListener('click', () => {
    if (profileToggle.getAttribute('aria-expanded') === 'true') setOpen(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !panel.classList.contains('is-open')) return;
    setOpen(false);
    toggle.focus();
  });
  document.addEventListener('click', (e) => {
    // Also after a tap on a link: on the in-store page only the hash changes, so the page would stay covered.
    if (!menu.contains(e.target) || e.target.closest?.('a')) setOpen(false);
  });
}

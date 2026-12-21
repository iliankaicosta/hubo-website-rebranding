// Profile menu in the header: toggle the panel and switch between the demo profiles.
import { growFrom } from './grow-from.js';
import { findProfile, getStoredProfileId, setStoredProfileId } from './profile.js';

const LOGGED_OUT = 'Niet ingelogd (demo)';

export function initProfileMenu(document, storage, data) {
  const toggle = document.querySelector('.profile-toggle');
  const panel = toggle && document.getElementById(toggle.getAttribute('aria-controls'));
  if (!panel) return;

  const label = (id) => findProfile(data, id)?.name
    ?? panel.querySelector(`button[data-profile="${id}"]`)?.textContent.trim()
    ?? LOGGED_OUT;
  // The demo job of the profile, unless the visitor typed something of their own.
  let prefilled = '';
  const prefill = (id) => {
    const klus = findProfile(data, id)?.klus ?? '';
    document.querySelectorAll('[data-klus-prefill]').forEach((field) => {
      if (field.value === '' || field.value === prefilled) field.value = klus;
    });
    prefilled = klus;
  };
  const show = (id) => {
    prefill(id);
    toggle.textContent = id ? label(id) : LOGGED_OUT;
    panel.querySelectorAll('button[data-profile]').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.profile === id));
    });
    document.querySelectorAll('[data-greeting]').forEach((el) => {
      el.textContent = id ? `Dag ${label(id)}` : '';
      el.hidden = !id;
    });
  };

  show(getStoredProfileId(storage));
  toggle.closest('.profile-menu').classList.add('is-ready');

  const setOpen = (open) => {
    if (open) panel.classList.add('has-opened'); // from now on it may animate; not while the page loads
    panel.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    if (open) growFrom(panel, toggle);
  };
  toggle.addEventListener('click', () => setOpen(!panel.classList.contains('is-open')));
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !panel.classList.contains('is-open')) return;
    setOpen(false);
    toggle.focus();
  });
  document.addEventListener('click', (e) => {
    if (!toggle.closest('.profile-menu').contains(e.target)) setOpen(false);
  });
  panel.querySelectorAll('button[data-profile]').forEach((b) => {
    b.addEventListener('click', () => {
      setStoredProfileId(storage, b.dataset.profile);
      show(b.dataset.profile);
    });
  });
}

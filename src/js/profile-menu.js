// Profile menu in the header: toggle the panel and switch between the demo profiles.
import { findProfile, getStoredProfileId, setStoredProfileId } from './profile.js';

const LOGGED_OUT = 'Niet ingelogd (demo)';

export function initProfileMenu(document, storage, data) {
  const toggle = document.querySelector('.profile-toggle');
  const panel = toggle && document.getElementById(toggle.getAttribute('aria-controls'));
  if (!panel) return;

  const label = (id) => findProfile(data, id)?.name
    ?? panel.querySelector(`button[data-profile="${id}"]`)?.textContent.trim()
    ?? LOGGED_OUT;
  const show = (id) => {
    toggle.textContent = id ? label(id) : LOGGED_OUT;
    panel.querySelectorAll('button[data-profile]').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.profile === id));
    });
  };

  show(getStoredProfileId(storage));

  toggle.addEventListener('click', () => {
    const open = panel.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', String(open));
  });
  panel.querySelectorAll('button[data-profile]').forEach((b) => {
    b.addEventListener('click', () => {
      if (setStoredProfileId(storage, b.dataset.profile)) show(b.dataset.profile);
    });
  });
}

// The menu on phones and tablets. main.js opens and closes it, so it also works without this module;
// this gives it the same behaviour as the other panels under the header.
import { growFrom } from './grow-from.js';
import { holdPanel } from './dismiss-outside.js';

export function initMenuPanel(document) {
  const toggle = document.querySelector('.menu-toggle');
  const menu = toggle && document.getElementById(toggle.getAttribute('aria-controls'));
  if (!menu) return;
  let release = null;
  const setOpen = (open) => {
    menu.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    if (open === Boolean(release)) return;
    if (open) {
      growFrom(menu, toggle);
      release = holdPanel({ panel: menu, opener: toggle, onClose: () => setOpen(false) });
    } else {
      release();
      release = null;
    }
  };
  toggle.addEventListener('click', () => setOpen(!release));
  if (menu.classList.contains('is-open')) setOpen(true); // opened before this module was loaded
  // On a wide screen the menu is a row in the header: nothing to dim there.
  document.defaultView.matchMedia?.('(min-width: 64em)').addEventListener('change', () => setOpen(false));
}

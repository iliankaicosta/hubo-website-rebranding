// Shared helpers for pop-ups: close on a click outside the panel, with a dimmed scrim behind it (US-01.9).

// Calls onClose for a click outside `panel`. Clicks inside the panel or on the `opener` are left to their own handlers.
// Returns a function that stops listening.
export function closeOnOutsideClick({ panel, opener = null, onClose }) {
  const document = panel.ownerDocument;
  const onClick = (event) => {
    // The path is fixed when the click starts, so a button that rebuilt its panel is still seen as inside it.
    const path = event.composedPath();
    if (path.includes(panel) || (opener && path.includes(opener))) return;
    onClose();
  };
  document.addEventListener('click', onClick);
  return () => document.removeEventListener('click', onClick);
}

// The panels under the header (menu, search, cart, profile) all behave the same: the page behind is dimmed and the panel closes
// on a click outside it, Escape, a tap on a link in it, or when the keyboard leaves it. Returns a function that stops all this.
export function holdPanel({ panel, opener, onClose }) {
  const document = panel.ownerDocument;
  const removeScrim = showScrim(document);
  const stopOutside = closeOnOutsideClick({ panel, opener, onClose });
  const onEscape = (event) => {
    if (event.key !== 'Escape') return;
    onClose();
    opener.focus();
  };
  // A link can lead to a place on this same page, which would stay covered.
  const onLink = (event) => { if (event.target.closest?.('a')) onClose(); };
  const onLeave = ({ relatedTarget }) => { if (relatedTarget && relatedTarget !== opener && !panel.contains(relatedTarget)) onClose(); };
  document.addEventListener('keydown', onEscape);
  panel.addEventListener('click', onLink);
  panel.addEventListener('focusout', onLeave);
  return () => {
    removeScrim();
    stopOutside();
    document.removeEventListener('keydown', onEscape);
    panel.removeEventListener('click', onLink);
    panel.removeEventListener('focusout', onLeave);
  };
}

// Adds a dimmed layer behind a pop-up. Returns a function that removes it again.
export function showScrim(document) {
  const scrim = document.createElement('div');
  scrim.className = 'popup-scrim';
  scrim.setAttribute('aria-hidden', 'true');
  document.body.append(scrim);
  return () => scrim.remove();
}

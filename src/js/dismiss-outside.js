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

// Adds a dimmed layer behind a pop-up. Returns a function that removes it again.
export function showScrim(document) {
  const scrim = document.createElement('div');
  scrim.className = 'popup-scrim';
  scrim.setAttribute('aria-hidden', 'true');
  document.body.append(scrim);
  return () => scrim.remove();
}

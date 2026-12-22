// Opens a <dialog> with the same behaviour everywhere: Escape, a click beside it and the close button close it.
// Returns the function that closes it. `focus` is what a screen reader starts with.
export function openDialog({ document, dialog, focus, onClose = () => {} }) {
  let closed = false;
  function close() {
    if (closed) return;
    closed = true;
    if (dialog.open) dialog.close?.();
    dialog.remove();
    onClose();
  }
  const cross = Object.assign(document.createElement('button'), { type: 'button', className: 'dialog-close', textContent: '×' });
  cross.setAttribute('aria-label', 'Sluiten');
  cross.addEventListener('click', close);
  dialog.classList.add('site-dialog');
  dialog.prepend(cross);
  dialog.addEventListener('close', close); // Escape
  // The second tap of a double tap never counts, here or on the button that opened this: it could order by accident.
  // Touch screens do not always number their taps, so a real tap right after opening is ignored too.
  const openedAt = Date.now();
  dialog.addEventListener('click', (event) => {
    const isStepUp = event.target.closest?.('[data-repeat]'); // tapping this quickly is meant
    if ((event.detail > 1 && !isStepUp) || (event.isTrusted && Date.now() - openedAt < 400)) {
      event.stopImmediatePropagation();
      event.preventDefault();
    }
  }, true);
  // A click beside it closes it; the empty edge inside has the same target, so the position decides.
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    const inside = event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom;
    if (!inside) close();
  });
  document.body.append(dialog);
  if (dialog.showModal) dialog.showModal();
  else dialog.setAttribute('open', '');
  focus?.focus();
  return close;
}

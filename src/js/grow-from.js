// Lets a panel grow out of the button that opened it: the transform origin becomes the middle of the button.
// Call it right after the panel is shown, so the panel has a position to measure.
export function growFrom(panel, button) {
  const b = button.getBoundingClientRect();
  const p = panel.getBoundingClientRect();
  if (!b.width || !p.width) return;
  panel.style.transformOrigin = `${b.left + b.width / 2 - p.left}px ${b.top + b.height / 2 - p.top}px`;
}

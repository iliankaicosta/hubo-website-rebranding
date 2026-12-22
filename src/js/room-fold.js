// On a phone the room makes way for the questions (feedback 22 dec): it shrinks along with the scroll until only
// a small room is left. The picture is scaled, not drawn again at another size, so it cannot flicker. The buttons
// of the room come back at the very top of the page. The stylesheet turns --scrolled into the height.
const FOLD_AT = 24; // px scrolled: from here the buttons are out of the way
const OPEN_AT = 4; // px: this close to the top they come back

export function foldRoom({ win, stage, room, signal }) {
  const page = win.document.documentElement;
  const update = () => {
    const scrolled = Math.max(0, page.scrollTop); // iOS bounces past the top
    stage.style.setProperty('--scrolled', `${scrolled}px`);
    if (scrolled > FOLD_AT) stage.setAttribute('data-folded', '');
    else if (scrolled <= OPEN_AT) stage.removeAttribute('data-folded');
    const full = room.offsetHeight;
    const left = stage.getBoundingClientRect().height;
    room.style.scale = full > 0 && left < full ? (left / full).toFixed(4) : '';
  };
  win.addEventListener('scroll', update, { passive: true, signal });
  win.addEventListener('resize', update, { signal });
  // Tab reaches the buttons too: then the room opens again.
  stage.addEventListener('focusin', () => {
    if (!stage.hasAttribute('data-folded')) return;
    page.scrollTop = 0;
    update();
  }, { signal });
  update();
}

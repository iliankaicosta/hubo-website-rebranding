// On a phone everything around the room makes way for the questions (feedback 22 dec): scroll, and the buttons, the
// colours and the white space above and under the room go. The room itself keeps its size. The buttons come back
// at the very top of the page. The stylesheet turns --scrolled, --room-top and --room-crop into the layout.
const FOLD_AT = 24; // px scrolled: from here the buttons are out of the way
const OPEN_AT = 4; // px: this close to the top they come back
const AIR = 8; // px that stay free above and under the room

// The corners of the room on the screen (1 = top, -1 = bottom) as pixels from the top of a stage of this height.
export function spanOnStage(ys, height) {
  const px = (y) => Math.min(height, Math.max(0, Math.round(((1 - y) / 2) * height)));
  return { top: px(Math.max(...ys)), bottom: px(Math.min(...ys)) };
}

export function foldRoom({ win, stage, room, signal }) {
  const page = win.document.documentElement;
  const update = () => {
    const scrolled = Math.max(0, page.scrollTop); // iOS bounces past the top
    stage.style.setProperty('--scrolled', `${scrolled}px`);
    if (scrolled > FOLD_AT) stage.setAttribute('data-folded', '');
    else if (scrolled <= OPEN_AT) stage.removeAttribute('data-folded');
  };
  // The 3D room tells where it is drawn; without 3D nothing is cut off.
  stage.addEventListener('room-span', ({ detail }) => {
    const top = Math.max(0, detail.top - AIR);
    const bottom = Math.min(room.offsetHeight, detail.bottom + AIR);
    if (bottom <= top) return;
    stage.style.setProperty('--room-top', `${top}px`);
    stage.style.setProperty('--room-crop', `${bottom - top}px`);
  }, { signal });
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

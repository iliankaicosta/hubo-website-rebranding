// On a phone everything around the room makes way for the questions (feedback 22 dec): the buttons, the colours and
// the white space scroll away with the page, and only the picture of the room stays. The browser does all the
// scrolling (position: sticky in the stylesheet): a script that follows the scroll always lags a little behind.
const FADE_FROM = 6; // px scrolled: the buttons that slide over the room fade between here ...
const FADE_TO = 58; // ... and here
const AIR = 8; // px that stay free above and under the room
const LOW_SCREEN = 620; // px: a small iPhone (SE)

// The corners of the room on the screen (1 = top, -1 = bottom) as pixels from the top of a stage of this height.
export function spanOnStage(ys, height) {
  const px = (y) => Math.min(height, Math.max(0, Math.round(((1 - y) / 2) * height)));
  return { top: px(Math.max(...ys)), bottom: px(Math.min(...ys)) };
}

// The height of the screen with the bar of the browser in view. That bar folds away while you scroll; without this
// the room would grow at that moment. On a phone it is only measured again when the width changes (turned).
function holdScreen(win, signal) {
  const { documentElement: page, body } = win.document;
  let width = 0;
  const measure = () => {
    if (win.innerWidth === width && win.matchMedia?.('(pointer: coarse)').matches) return;
    width = win.innerWidth;
    const probe = win.document.createElement('div');
    probe.style.cssText = 'position: fixed; visibility: hidden; height: 100svh;';
    body.append(probe);
    const height = probe.offsetHeight;
    probe.remove();
    if (!height) return;
    page.style.setProperty('--screen', `${height}px`);
    page.toggleAttribute('data-low', height <= LOW_SCREEN);
  };
  win.addEventListener('resize', measure, { signal });
  measure();
}

export function foldRoom({ win, stage, room, signal }) {
  const page = win.document.documentElement;
  holdScreen(win, signal);
  let shown = null;
  const update = () => {
    const left = Math.min(1, Math.max(0, (FADE_TO - page.scrollTop) / (FADE_TO - FADE_FROM)));
    if (left === shown) return;
    shown = left;
    stage.style.setProperty('--tools', String(Number(left.toFixed(3))));
    stage.toggleAttribute('data-folded', left === 0);
  };
  // The 3D room tells where it is drawn; without 3D nothing is cut off.
  stage.addEventListener('room-span', ({ detail }) => {
    stage.style.setProperty('--room-top', `${Math.max(0, detail.top - AIR)}px`);
    stage.style.setProperty('--room-spare', `${Math.max(0, detail.height - detail.bottom - AIR)}px`);
  }, { signal });
  win.addEventListener('scroll', update, { passive: true, signal });
  // Tab reaches the buttons that are gone too: then the page goes back to the top. The room itself is still there.
  stage.addEventListener('focusin', (event) => {
    if (!stage.hasAttribute('data-folded') || room.contains(event.target)) return;
    if (event.target.closest('.paint-colors')) return; // that row is no part of the picture: it may still be in view
    page.scrollTop = 0;
    update();
  }, { signal });
  update();
}

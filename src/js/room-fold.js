// On a phone everything around the room makes way for the questions (feedback 22 dec): the buttons, the colours and
// the white space scroll away with the page, and only the picture of the room stays. The browser does all the
// scrolling (position: sticky in the stylesheet): a script that follows the scroll always lags a little behind.
const FADE_FROM = 2; // px scrolled: all buttons of the room fade together between here ...
const FADE_TO = 24; // ... and here, before they slide over the room
const AIR = 8; // px that stay free above and under the room
const LOW_SCREEN = 620; // px: a small iPhone (SE)

// The corners of the room on the screen (1 = top, -1 = bottom) as pixels from the top of a stage of this height.
export function spanOnStage(ys, height) {
  const px = (y) => Math.min(height, Math.max(0, Math.round(((1 - y) / 2) * height)));
  return { top: px(Math.max(...ys)), bottom: px(Math.min(...ys)) };
}

// The height of the screen with the bar of the browser in view. That bar folds away while you scroll; without this
// the room would grow at that moment. Some browsers fold their own bars and then report another 100svh, so the
// smallest height seen at this width counts, also on the next page. A phone only measures again when it is turned.
// Much lower than now was no bar but another window (split screen): then the height of now counts.
const KEY = 'hubo-screen';
const MOST_BARS = 150; // px
function smallest(win, width, height) {
  let seen = {};
  try {
    seen = JSON.parse(win.sessionStorage.getItem(KEY)) || {};
    const before = seen[width] || height;
    seen[width] = height - before > MOST_BARS ? height : Math.min(height, before);
    win.sessionStorage.setItem(KEY, JSON.stringify(seen));
  } catch { /* no storage: the height of now */ }
  return seen[width] || height;
}
function holdScreen(win, signal) {
  const { documentElement: page, body } = win.document;
  let width = 0;
  const measure = () => {
    const touch = Boolean(win.matchMedia?.('(pointer: coarse)').matches);
    if (win.innerWidth === width && touch) return;
    width = win.innerWidth;
    const probe = win.document.createElement('div');
    probe.style.cssText = 'position: fixed; visibility: hidden; height: 100svh;';
    body.append(probe);
    const now = probe.offsetHeight;
    probe.remove();
    if (!now) return;
    const height = touch ? smallest(win, width, now) : now;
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
  // Safari on an iPhone only passes touches on to the pinned (sticky) room after scrolling when the page itself listens
  // for them too; a listener on the room alone is not enough. It does nothing and never holds up the scrolling.
  win.addEventListener('touchstart', () => {}, { passive: true, signal });
  // Tab reaches the buttons that are gone too: then the page goes back to the top. The room itself is still there.
  stage.addEventListener('focusin', (event) => {
    if (!stage.hasAttribute('data-folded') || room.contains(event.target)) return;
    if (event.target.closest('.paint-colors')) return; // that row is no part of the picture: it may still be in view
    page.scrollTop = 0;
    update();
  }, { signal });
  update();
}

// Shows the realistic 3D room on a room panel, on every page that draws the room (planner, klusplan, inspiratie).
import { keepOnly } from './room-lifecycle.js';
import { wantsWebglRoom } from './room-scene.js';

// After this long the old room shows after all while the 3D room keeps loading (Ilian, 20 dec).
export const LOAD_TIMEOUT_MS = 10000;

// The realistic room, drawn with three.js: on by default; ?kamer=css keeps the CSS room.
// Without WebGL, with reduced motion or when loading fails, the CSS room simply stays.
// The furniture part goes into panelHost, a fixed place in the right-hand panel.
// pageScroll: on a page that scrolls (klusplan) a swipe or the wheel over the room scrolls the page.
// photo: the room of a photo (photo-rooms.js) instead of the plain room. onShown: called when the 3D room really shows.
// load and timeout can be swapped in tests. exclusive: only one room is active; a page with several
// rooms at once passes false, so they do not clean each other up. panelHost may be null (no furniture part).
export function attachWebglRoom(win, search, roomPanel, panelHost, { load = () => import('./room-webgl.js'), timeout = LOAD_TIMEOUT_MS, exclusive = true, pageScroll = false, photo = null, onShown = () => {} } = {}) {
  // First clean up the room of the previous start (a profile switch), also when this start shows the CSS room
  // or fails, so there are never two WebGL connections at once.
  if (exclusive) keepOnly(null);
  const hasWebgl = () => Boolean(win.WebGLRenderingContext && win.document.createElement('canvas').getContext?.('webgl2'));
  const reducedMotion = Boolean(win.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  if (!wantsWebglRoom({ search, hasWebgl, reducedMotion })) return;
  if (pageScroll) roomPanel.stage.setAttribute('data-page-scroll', '');
  // Hide the CSS room at once and show a loading state, so the old design never flashes (feedback 20 dec).
  roomPanel.stage.setAttribute('data-view', 'loading');
  roomPanel.stage.setAttribute('aria-busy', 'true');
  // Still loading after the limit: show the old room meanwhile; the 3D room takes over when it arrives.
  const timer = win.setTimeout(() => {
    if (roomPanel.stage.getAttribute('data-view') !== 'loading') return;
    roomPanel.stage.removeAttribute('data-view');
    roomPanel.stage.removeAttribute('aria-busy');
  }, timeout);
  load()
    .then(({ createWebglRoom }) => {
      win.clearTimeout(timer);
      // A page that was replaced meanwhile (a profile switch) gets no room: it would clean up the new one.
      if (!roomPanel.stage.isConnected) return;
      const room = createWebglRoom(roomPanel.stage, { panelHost, tools: roomPanel.tools, ...(photo && { photo }) });
      if (exclusive) keepOnly(room); // remembered, so the next start can clean it up
      roomPanel.attachView(room);
      roomPanel.stage.removeAttribute('aria-busy');
      onShown();
    })
    .catch(() => {
      win.clearTimeout(timer);
      // Back to the CSS room: remove what the WebGL room added and give the stage its own label again.
      const { stage, tools } = roomPanel;
      for (const part of new Set([stage, tools])) part?.querySelectorAll('.room-webgl, .room-axes, .room-furnish').forEach((node) => node.remove());
      if (panelHost) {
        panelHost.replaceChildren();
        panelHost.hidden = true;
      }
      stage.removeAttribute('data-view');
      stage.removeAttribute('aria-busy');
      stage.setAttribute('aria-label', 'Draai de kamer met de pijltoetsen of sleep');
    });
}

// The store on "Vind je producten": the flat map of store-map.js at once, and the moving 3D store as soon as it is loaded.
// Without WebGL, or when loading fails, the flat map stays. It keeps one 3D store for the whole visit.
import { isAisle, renderStoreMap } from './store-map.js';

const LOOKS = [['way', 'De weg'], ['shelf', 'Het rek'], ['store', 'Hele winkel']];

const canDraw3d = (document) => Boolean(document.defaultView?.WebGLRenderingContext && document.createElement('canvas').getContext?.('webgl2'));
const place = (stop) => stop && [stop.id, stop.aisle, stop.shelf];

export function createStoreView(document, { load = () => import('./store-webgl.js'), hasWebgl = () => canDraw3d(document), photoOf = () => '' } = {}) {
  const node = Object.assign(document.createElement('div'), { className: 'store-view' });
  const map = document.createElement('div');
  const host = Object.assign(document.createElement('div'), { className: 'store-scene' });
  host.setAttribute('aria-hidden', 'true'); // the drawing of the flat map says the same in words
  const looks = Object.assign(document.createElement('div'), { className: 'store-looks', hidden: true });
  looks.setAttribute('role', 'group');
  looks.setAttribute('aria-label', 'Wat zie je op de kaart');
  node.append(map, host, looks);
  let state = null;
  let shown = '';
  let scene = null;
  let loading = false;

  // null: you moved the picture yourself
  const mark = (look) => looks.querySelectorAll('button').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.look === look)));
  for (const [look, text] of LOOKS) {
    const button = Object.assign(document.createElement('button'), { type: 'button', textContent: text });
    button.dataset.look = look;
    button.addEventListener('click', () => {
      mark(look);
      scene.look(look);
    });
    looks.append(button);
  }

  function showScene() {
    looks.hidden = !isAisle(state.stops[state.current]?.aisle);
    mark('way');
    scene.show(state);
  }

  // The phone took the 3D picture away (or gave it back): meanwhile the flat map shows.
  function onLost(isLost) {
    if (isLost) delete node.dataset.view;
    else node.dataset.view = '3d';
    looks.hidden = isLost || !isAisle(state.stops[state.current]?.aisle);
  }

  async function start() {
    loading = true;
    try {
      const { createStoreScene } = await load();
      scene = createStoreScene({ host, photoOf, onMove: () => mark(null), onLost });
      node.dataset.view = '3d';
      showScene();
    } catch {
      scene = null;
      delete node.dataset.view;
      looks.hidden = true;
      host.replaceChildren();
    }
  }

  // The same as renderStoreMap. Shown again on the same place (after "Annuleer"), the picture stays as it was.
  function show(next) {
    state = next;
    map.replaceChildren(renderStoreMap(document, state));
    const key = JSON.stringify([state.stops.map(place), place(state.stops[state.current]), place(state.from), state.stops.map((stop) => Boolean(stop.taken))]);
    if (key === shown) return;
    shown = key;
    if (scene) showScene();
    else if (!loading && hasWebgl()) start();
  }

  return { node, show };
}

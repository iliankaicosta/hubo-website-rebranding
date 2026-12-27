// Small inline icons for action buttons (tools, route). They use currentColor, so the CSS decides the colour.
const SVG_NS = 'http://www.w3.org/2000/svg';
const PATHS = {
  check: ['M5 12.5l4.5 4.5L19 7.5'],
  cross: ['M6 6l12 12M18 6L6 18'],
  plus: ['M12 5v14M5 12h14'],
  less: ['M12 5v14', 'M6 13l6 6 6-6'],
  more: ['M12 19V5', 'M6 11l6-6 6 6'],
  cart: ['M3 4h2.5l2.2 10.5h9.6L19.5 8H6.4', 'M9.5 19.5h.01M16.5 19.5h.01'],
  route: ['M5 19a2 2 0 1 0 0-.01', 'M5 17V9a4 4 0 0 1 4-4h6', 'M12.5 2.5L15.5 5l-3 3', 'M19 5h.01'],
};

export function actionIcon(document, name) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  for (const [key, value] of Object.entries({ viewBox: '0 0 24 24', width: '24', height: '24', fill: 'none', stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', focusable: 'false', 'aria-hidden': 'true' })) svg.setAttribute(key, value);
  for (const d of PATHS[name] ?? PATHS.check) {
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', d);
    svg.append(path);
  }
  return svg;
}

// Two icons on top of each other; the CSS fades to the second one while the button is pressed (aria-pressed).
export function swapIcon(document, from, to) {
  const box = document.createElement('span');
  box.className = 'icon-swap';
  box.append(actionIcon(document, from), actionIcon(document, to));
  return box;
}

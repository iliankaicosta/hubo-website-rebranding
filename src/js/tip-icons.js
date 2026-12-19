// Small inline icons for the advisor tip cards (US-02.13). They use currentColor, so the CSS decides the colour.
const SVG_NS = 'http://www.w3.org/2000/svg';
const PATHS = {
  clipboard: ['M9 4h6v3H9z', 'M7 5.5H5.5v15h13v-15H17', 'M9 12h6M9 16h4'],
  hand: ['M7 12V6.5a1.5 1.5 0 0 1 3 0V11', 'M10 11V5a1.5 1.5 0 0 1 3 0v6', 'M13 11V6.5a1.5 1.5 0 0 1 3 0V13', 'M7 12l-1.5-1.5a1.5 1.5 0 0 0-2.2 2L7 18a5 5 0 0 0 4 2h2a5 5 0 0 0 5-5v-2'],
  coffee: ['M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z', 'M16 10h1.5a2.5 2.5 0 0 1 0 5H16', 'M8 3v3M12 3v3'],
  shield: ['M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z', 'M9 12l2.2 2.2L15.5 10'],
  broom: ['M14 3l-3.5 8', 'M6.5 11h8l3 9.5h-14z', 'M9 15.5l-.5 5M12 15.5v5'],
};

export function tipIcon(document, name) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  for (const [key, value] of Object.entries({ viewBox: '0 0 24 24', width: '24', height: '24', fill: 'none', stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', focusable: 'false' })) svg.setAttribute(key, value);
  for (const d of PATHS[name] ?? PATHS.clipboard) {
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', d);
    svg.append(path);
  }
  const span = document.createElement('span');
  span.className = 'advisor-tip-icon';
  span.setAttribute('aria-hidden', 'true');
  span.append(svg);
  return span;
}

// Live drawing of the wall or floor next to the size fields (US-03.3, US-03.11).
import { parseMeters, formatMeters, secondSizeName } from './planner-logic.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

export function createRoomPanel(document) {
  const element = document.createElement('figure');
  element.className = 'room-panel';

  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('class', 'room-drawing');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-labelledby', 'room-description');
  const rect = document.createElementNS(SVG_NS, 'rect');
  rect.setAttribute('data-room-surface', '');

  const part = (tag, className) => Object.assign(document.createElement(tag), { className });
  const caption = part('figcaption', 'room-caption');
  // The description already names sizes and area, so the visible caption is hidden from screen readers.
  caption.setAttribute('aria-hidden', 'true');
  const size = part('span', 'room-size');
  const area = part('strong', 'room-area');
  caption.append(size, area);
  const description = Object.assign(part('p', 'room-description visually-hidden'), { id: 'room-description' });

  const stage = part('div', 'room-stage');
  stage.append(svg);
  element.append(stage, caption, description);

  // Invalid input leaves the last valid drawing of this surface in place.
  function update(widthText, secondText, projectId) {
    const second = secondSizeName(projectId);
    const isWall = second === 'hoogte';
    const surface = isWall ? 'muur' : 'vloer';
    const width = parseMeters(widthText);
    const height = parseMeters(secondText);
    if (width === null || height === null) {
      if (svg.getAttribute('data-surface') === surface && rect.isConnected) return;
      svg.setAttribute('data-surface', surface);
      rect.remove();
      size.textContent = '';
      area.textContent = '';
      description.textContent = `Vul geldige maten in om je ${surface} te zien.`;
      return;
    }
    svg.setAttribute('data-surface', surface);
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    rect.setAttribute('width', String(width));
    rect.setAttribute('height', String(height));
    svg.append(rect);
    const areaText = `${((width * height) / 10000).toFixed(1).replace('.', ',')} m²`;
    size.textContent = `${formatMeters(width)} × ${formatMeters(height)} m`;
    area.textContent = areaText;
    description.textContent = `Je ${surface} is ${formatMeters(width)} m breed en ${formatMeters(height)} m ${isWall ? 'hoog' : 'lang'}. Dat is ${areaText}.`;
  }

  return { element, update };
}

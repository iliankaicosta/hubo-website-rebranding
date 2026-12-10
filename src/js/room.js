import { COLORS } from './data.js';

// Tekent een eenvoudige kamer in perspectief. Grootte en kleur van de muren volgen de keuzes.
export function roomSVG({ width = 3.5, length = 4, color = 'salie' } = {}) {
  const w = Math.min(Math.max(Number(width) || 3.5, 2), 8);
  const l = Math.min(Math.max(Number(length) || 4, 2), 8);
  const hex = (COLORS.find((c) => c.id === color) || COLORS[0]).hex;
  const backW = 120 + (w - 2) * 14;
  const depth = 30 + (l - 2) * 8;
  const y1 = 62;
  const y2 = y1 + 112;
  const bx1 = 200 - backW / 2;
  const bx2 = 200 + backW / 2;
  const fx1 = bx1 - depth;
  const fx2 = bx2 + depth;
  const fy1 = y1 - depth * 0.55;
  const fy2 = y2 + depth * 0.55;
  const label = `Kamer van ${w.toFixed(1).replace('.', ',')} bij ${l.toFixed(1).replace('.', ',')} meter met ${(COLORS.find((c) => c.id === color) || COLORS[0]).name.toLowerCase()} muren`;
  return `<svg viewBox="0 0 400 260" role="img" aria-label="${label}">
  <polygon class="floor" points="${bx1},${y2} ${bx2},${y2} ${fx2},${fy2} ${fx1},${fy2}" style="fill:var(--color-line)"/>
  <polygon class="wall" points="${bx1},${y1} ${bx2},${y1} ${bx2},${y2} ${bx1},${y2}" style="fill:${hex}"/>
  <polygon class="wall" points="${fx1},${fy1} ${bx1},${y1} ${bx1},${y2} ${fx1},${fy2}" style="fill:${hex}"/>
  <polygon points="${fx1},${fy1} ${bx1},${y1} ${bx1},${y2} ${fx1},${fy2}" fill-opacity="0.14" style="fill:var(--color-text)"/>
  <polygon class="wall" points="${bx2},${y1} ${fx2},${fy1} ${fx2},${fy2} ${bx2},${y2}" style="fill:${hex}"/>
  <polygon points="${bx2},${y1} ${fx2},${fy1} ${fx2},${fy2} ${bx2},${y2}" fill-opacity="0.07" style="fill:var(--color-text)"/>
  <rect x="${200 - 28}" y="${y1 + 20}" width="56" height="48" rx="3" style="fill:var(--color-surface);stroke:var(--color-primary);stroke-width:4"/>
  <line x1="200" y1="${y1 + 20}" x2="200" y2="${y1 + 68}" style="stroke:var(--color-primary);stroke-width:3"/>
  <rect x="${bx1 + 12}" y="${y2 - 34}" width="${Math.min(backW * 0.45, 80)}" height="34" rx="4" style="fill:var(--color-primary)"/>
  <rect x="${bx1 + 12}" y="${y2 - 46}" width="${Math.min(backW * 0.45, 80)}" height="14" rx="4" style="fill:var(--color-surface);stroke:var(--color-line);stroke-width:2"/>
  <line x1="${bx1}" y1="${y2}" x2="${bx2}" y2="${y2}" style="stroke:var(--color-surface);stroke-width:5"/>
  <text x="200" y="250" text-anchor="middle" font-size="15" font-weight="700" style="fill:var(--color-text)">${w.toFixed(1).replace('.', ',')} × ${l.toFixed(1).replace('.', ',')} m</text>
</svg>`;
}

// Paint colours to choose from (US-03.12). The colour values themselves are tokens in styles.css.
export const PAINT_COLORS = [
  ['nachtblauw', 'Nachtblauw'],
  ['salie', 'Salie'],
  ['terracotta', 'Terracotta'],
  ['oker', 'Oker'],
  ['poederroze', 'Poederroze'],
];
export const DEFAULT_PAINT_COLOR = 'nachtblauw';
export const isPaintColor = (value) => PAINT_COLORS.some(([id]) => id === value);

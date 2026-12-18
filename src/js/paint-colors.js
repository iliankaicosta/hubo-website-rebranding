// Paint colours to choose from (US-03.12). The five quick choices also have tokens in styles.css.
export const PAINT_COLORS = [
  ['nachtblauw', 'Nachtblauw'],
  ['salie', 'Salie'],
  ['terracotta', 'Terracotta'],
  ['oker', 'Oker'],
  ['poederroze', 'Poederroze'],
];
export const DEFAULT_PAINT_COLOR = 'nachtblauw';

// Example colours for the "Alle kleuren" dialog, in families: white/grey, blue, green, yellow, red/pink, earth.
const c = (id, name, code, hex) => ({ id, name, code, hex });
export const PAINT_PALETTE = [
  c('wit', 'Wit', 'HB 1001', '#f7f5f0'),
  c('gebroken-wit', 'Gebroken wit', 'HB 1015', '#ece7dc'),
  c('lichtgrijs', 'Lichtgrijs', 'HB 1102', '#d6d8da'),
  c('steengrijs', 'Steengrijs', 'HB 1140', '#9ea3a6'),
  c('antraciet', 'Antraciet', 'HB 1190', '#3e4348'),
  c('nachtblauw', 'Nachtblauw', 'HB 2210', '#263573'),
  c('hemelblauw', 'Hemelblauw', 'HB 2105', '#a9c7e4'),
  c('duifblauw', 'Duifblauw', 'HB 2132', '#7f9bb5'),
  c('petrol', 'Petrol', 'HB 2260', '#1f5a6b'),
  c('zeegroen', 'Zeegroen', 'HB 2318', '#8fbdb4'),
  c('salie', 'Salie', 'HB 3120', '#8fa88b'),
  c('mosgroen', 'Mosgroen', 'HB 3155', '#6b7f4f'),
  c('olijf', 'Olijfgroen', 'HB 3180', '#5a6338'),
  c('mintgroen', 'Mintgroen', 'HB 3105', '#c5dccb'),
  c('flessengroen', 'Flessengroen', 'HB 3240', '#2f4d3a'),
  c('vanille', 'Vanille', 'HB 4102', '#f1e4b8'),
  c('zonnegeel', 'Zonnegeel', 'HB 4130', '#f0c93e'),
  c('oker', 'Oker', 'HB 4165', '#d9a441'),
  c('mosterd', 'Mosterdgeel', 'HB 4190', '#bd8b2a'),
  c('terracotta', 'Terracotta', 'HB 5140', '#c4704f'),
  c('baksteenrood', 'Baksteenrood', 'HB 5170', '#9c4a3a'),
  c('wijnrood', 'Wijnrood', 'HB 5210', '#6e2a37'),
  c('poederroze', 'Poederroze', 'HB 5105', '#e3b3ab'),
  c('oudroze', 'Oudroze', 'HB 5125', '#c98f93'),
  c('zand', 'Zand', 'HB 6105', '#d8c3a5'),
  c('taupe', 'Taupe', 'HB 6140', '#a08c7a'),
  c('kastanje', 'Kastanjebruin', 'HB 6180', '#7a5237'),
  c('espresso', 'Espressobruin', 'HB 6220', '#4a3427'),
];
export const paintHex = (id) => PAINT_PALETTE.find((p) => p.id === id)?.hex ?? null;
export const isPaintColor = (value) => paintHex(value) !== null;

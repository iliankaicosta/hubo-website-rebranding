// Voorbeelddata voor het prototype. Alle winkels, producten, prijzen en personen zijn verzonnen.

export const STORES = [
  { id: 'antwerpen', name: 'HUBO Antwerpen Zuid', city: 'Antwerpen', address: 'Voorbeeldstraat 12', hours: 'ma-za 9u-18u, zo 10u-13u', x: 52, y: 22 },
  { id: 'stekene', name: 'HUBO Stekene', city: 'Stekene', address: 'Voorbeeldlaan 4', hours: 'ma-za 8u30-18u', x: 62, y: 12 },
  { id: 'gent', name: 'HUBO Gent Centrum', city: 'Gent', address: 'Voorbeeldplein 7', hours: 'ma-za 9u-18u30', x: 30, y: 38 },
];

export const DEFAULT_STORE = 'antwerpen';

export const CATEGORIES = [
  { id: 'verf', name: 'Verf en behang', query: 'verf' },
  { id: 'gereedschap', name: 'Gereedschap', query: 'gereedschap' },
  { id: 'bevestiging', name: 'Schroeven en bevestiging', query: 'schroeven' },
  { id: 'tuin', name: 'Tuin en terras', query: 'tuin' },
  { id: 'elektriciteit', name: 'Elektriciteit en verlichting', query: 'elektriciteit' },
  { id: 'sanitair', name: 'Sanitair en badkamer', query: 'sanitair' },
];

// stock: aantal stuks per winkel; aisle: gang en rek in de winkel
export const PRODUCTS = [
  { id: 'verf-muur', name: 'Muurverf mat 2,5 L', category: 'Verf', price: 24.95, size: '2,5 L', aisle: 'Gang 4, rek B', stock: { antwerpen: 42, stekene: 18, gent: 0 } },
  { id: 'voorstrijk', name: 'Voorstrijk muren 1 L', category: 'Verf', price: 11.5, size: '1 L', aisle: 'Gang 4, rek B', stock: { antwerpen: 20, stekene: 9, gent: 14 } },
  { id: 'roller', name: 'Verfroller 18 cm', category: 'Verfgereedschap', price: 6.95, size: '18 cm', aisle: 'Gang 4, rek D', stock: { antwerpen: 35, stekene: 22, gent: 30 } },
  { id: 'kwast', name: 'Hoekkwast 50 mm', category: 'Verfgereedschap', price: 4.5, size: '50 mm', aisle: 'Gang 4, rek D', stock: { antwerpen: 50, stekene: 11, gent: 25 } },
  { id: 'verfbak', name: 'Verfbak met rooster', category: 'Verfgereedschap', price: 3.95, size: '18 cm', aisle: 'Gang 4, rek D', stock: { antwerpen: 28, stekene: 0, gent: 16 } },
  { id: 'tape', name: 'Afplaktape 50 m', category: 'Verfgereedschap', price: 5.25, size: '50 m', aisle: 'Gang 4, rek E', stock: { antwerpen: 60, stekene: 30, gent: 41 } },
  { id: 'folie', name: 'Afdekfolie 4 × 5 m', category: 'Verfgereedschap', price: 3.5, size: '4 × 5 m', aisle: 'Gang 4, rek E', stock: { antwerpen: 44, stekene: 19, gent: 3 } },
  { id: 'schuurpapier', name: 'Schuurpapier set (10 stuks)', category: 'Verfgereedschap', price: 7.9, size: 'Korrel 80-180', aisle: 'Gang 5, rek A', stock: { antwerpen: 24, stekene: 12, gent: 18 } },
  { id: 'plamuur', name: 'Vulmiddel muren 400 g', category: 'Verfgereedschap', price: 6.2, size: '400 g', aisle: 'Gang 4, rek C', stock: { antwerpen: 17, stekene: 8, gent: 0 } },
  { id: 'gipsschroef', name: 'Gipsplaatschroeven 3,5 × 35 mm (200 st.)', category: 'Schroeven en bevestiging', price: 8.95, size: '3,5 × 35 mm', aisle: 'Gang 7, rek A', stock: { antwerpen: 80, stekene: 33, gent: 54 } },
  { id: 'houtschroef', name: 'Houtschroeven 4 × 40 mm (150 st.)', category: 'Schroeven en bevestiging', price: 9.5, size: '4 × 40 mm', aisle: 'Gang 7, rek A', stock: { antwerpen: 61, stekene: 40, gent: 22 } },
  { id: 'plug', name: 'Universele pluggen 6 mm (100 st.)', category: 'Schroeven en bevestiging', price: 5.95, size: '6 mm', aisle: 'Gang 7, rek B', stock: { antwerpen: 90, stekene: 0, gent: 70 } },
  { id: 'boor', name: 'Klopboormachine 800 W', category: 'Gereedschap', price: 79, size: '800 W', aisle: 'Gang 9, rek C', stock: { antwerpen: 9, stekene: 4, gent: 6 } },
  { id: 'boorset', name: 'Borenset beton, hout en metaal (19 st.)', category: 'Gereedschap', price: 24.9, size: '19 stuks', aisle: 'Gang 9, rek C', stock: { antwerpen: 12, stekene: 7, gent: 0 } },
  { id: 'waterpas', name: 'Waterpas 60 cm', category: 'Gereedschap', price: 14.95, size: '60 cm', aisle: 'Gang 9, rek A', stock: { antwerpen: 15, stekene: 10, gent: 8 } },
  { id: 'hamer', name: 'Klauwhamer 450 g', category: 'Gereedschap', price: 12.5, size: '450 g', aisle: 'Gang 9, rek A', stock: { antwerpen: 18, stekene: 6, gent: 11 } },
  { id: 'terrastegel', name: 'Terrastegel 60 × 60 cm grijs', category: 'Tuin en terras', price: 11.9, size: '60 × 60 cm', aisle: 'Buitenterrein, zone 2', stock: { antwerpen: 160, stekene: 90, gent: 0 } },
];

export const ADVISERS = [
  { id: 'a1', name: 'Marie Peeters', expertise: 'Verf, behang en muurafwerking', store: 'antwerpen', initials: 'MP' },
  { id: 'a2', name: 'Jonas De Smet', expertise: 'Gereedschap en klussen met hout', store: 'stekene', initials: 'JD' },
  { id: 'a3', name: 'Sofie Claes', expertise: 'Badkamer, sanitair en tegels', store: 'gent', initials: 'SC' },
];

export const PROS = [
  { id: 'p1', name: 'Schildersbedrijf Van Damme', type: 'Lokale vakman', area: 'Stekene en omgeving', detail: 'Schilderwerk binnen en buiten' },
  { id: 'p2', name: 'Klus & Co Antwerpen', type: 'Lokale vakman', area: 'Antwerpen', detail: 'Plamuren, behangen en afwerking' },
  { id: 'p3', name: 'Tegelhandel Vermeulen', type: 'Gespecialiseerde handelaar', area: 'Gent', detail: 'Tegels, voegen en natuursteen' },
];

export const PROJECTS = [
  { id: 'slaapkamer-verven', title: 'Slaapkamer verven', blurb: 'Van afplakken tot tweede laag, met alles wat je nodig hebt.', level: 'Beginner', time: '1 weekend', ready: true },
  { id: 'terras', title: 'Terras aanleggen', blurb: 'Tegels, zand en waterpas: stap voor stap.', level: 'Gevorderd', time: '2 weekends', ready: false },
  { id: 'badkamer', title: 'Badkamer opfrissen', blurb: 'Nieuwe voegen, kranen en een frisse kleur.', level: 'Gevorderd', time: '3 dagen', ready: false },
  { id: 'tuinhuis', title: 'Tuinhuis bouwen', blurb: 'Een plan met zaagwerk en een duidelijke materiaallijst.', level: 'Ervaren', time: '3 weekends', ready: false },
];

export const COLORS = [
  { id: 'wit', name: 'Warm wit', hex: '#f4f1ea' },
  { id: 'zachtgrijs', name: 'Zachtgrijs', hex: '#cfd3d6' },
  { id: 'salie', name: 'Salie', hex: '#a9b8a0' },
  { id: 'nachtblauw', name: 'Nachtblauw', hex: '#2c3e5c' },
  { id: 'terracotta', name: 'Terracotta', hex: '#c8745a' },
];

export const LEVELS = [
  { id: 'beginner', name: 'Beginner', hint: 'Ik doe dit voor het eerst' },
  { id: 'gevorderd', name: 'Gevorderd', hint: 'Ik heb al eens geverfd' },
  { id: 'expert', name: 'Ervaren', hint: 'Ik weet wat ik doe' },
];

const STOPWORDS = new Set(['voor', 'de', 'het', 'een', 'en', 'mijn', 'ik', 'zoek', 'wil', 'met', 'van', 'op']);
const DARK = new Set(['nachtblauw', 'terracotta']);

export function getProduct(id) {
  return PRODUCTS.find((p) => p.id === id);
}

export function getStore(id) {
  return STORES.find((s) => s.id === id) || STORES[0];
}

export function searchProducts(query = '', options = {}) {
  const { onlyInStock = false, storeId = DEFAULT_STORE, maxPrice = Infinity, size = '' } = options;
  const terms = String(query)
    .toLowerCase()
    .split(/\s+/)
    .filter((t) => t && !STOPWORDS.has(t));
  const hits = PRODUCTS.filter((p) => {
    const hay = `${p.name} ${p.category}`.toLowerCase();
    if (!terms.every((t) => hay.includes(t))) return false;
    if (onlyInStock && !(p.stock[storeId] > 0)) return false;
    if (p.price > maxPrice) return false;
    if (size && !p.size.toLowerCase().includes(size.toLowerCase())) return false;
    return true;
  });
  const nameHits = (p) => terms.filter((t) => p.name.toLowerCase().includes(t)).length;
  return hits.sort((a, b) => nameHits(b) - nameHits(a) || a.price - b.price);
}

const round2 = (n) => Math.round(n * 100) / 100;

export function buildPlan({ width = 3, length = 3, color = 'wit', level = 'beginner' } = {}, storeId = DEFAULT_STORE) {
  const w = Math.min(Math.max(Number(width) || 3, 2), 8);
  const l = Math.min(Math.max(Number(length) || 3, 2), 8);
  const wallArea = Math.max(2 * (w + l) * 2.5 - 4, 8); // 2,5 m hoog, min. een deur en raam
  const floorArea = w * l;
  const liters = (wallArea * 2) / 12; // twee lagen, 12 m² per liter
  const needsPrimer = DARK.has(color) || level === 'beginner';

  const lines = [
    { productId: 'verf-muur', qty: Math.ceil(liters / 2.5) },
    ...(needsPrimer ? [{ productId: 'voorstrijk', qty: Math.ceil(wallArea / 40) }] : []),
    { productId: 'roller', qty: 1 },
    { productId: 'kwast', qty: 1 },
    { productId: 'verfbak', qty: 1 },
    { productId: 'tape', qty: Math.ceil(floorArea / 15) },
    { productId: 'folie', qty: Math.ceil(floorArea / 14) },
    { productId: 'schuurpapier', qty: 1 },
    { productId: 'plamuur', qty: 1 },
  ];

  const materials = lines.map(({ productId, qty }) => {
    const p = getProduct(productId);
    const stock = p.stock[storeId] ?? 0;
    return {
      productId,
      name: p.name,
      qty,
      unitPrice: p.price,
      lineTotal: round2(p.price * qty),
      stock,
      inStock: stock >= qty,
      aisle: p.aisle,
    };
  });

  const total = round2(materials.reduce((t, m) => t + m.lineTotal, 0));
  const benefit = round2(total * 0.1);
  const scale = Math.max(wallArea / 26, 0.7);
  const min = (base) => Math.round((base * scale) / 5) * 5;

  const steps = [
    { title: 'Kamer leegmaken en afdekken', minutes: min(30), caption: 'Schuif de meubels naar het midden en leg de folie over de vloer.' },
    { title: 'Gaten vullen en schuren', minutes: min(60), caption: 'Vul gaatjes met vulmiddel, laat drogen en schuur glad.' },
    { title: 'Afplakken', minutes: min(30), caption: 'Plak plinten, ramen en stopcontacten netjes af.' },
    ...(needsPrimer ? [{ title: 'Voorstrijken', minutes: min(45), caption: 'Een voorstrijk zorgt dat de kleur egaal wordt.' }] : []),
    { title: 'Eerste laag verven', minutes: min(90), caption: 'Begin bij de randen met de kwast, rol daarna de vlakken.' },
    { title: 'Tweede laag verven', minutes: min(90), caption: 'Wacht tot de eerste laag droog is en verf nog een keer.' },
    { title: 'Afwerken en opruimen', minutes: min(30), caption: 'Haal de tape weg zolang de verf nog iets nat is.' },
  ];

  const advice =
    level === 'beginner'
      ? 'Eerste keer? Boek een gratis adviesgesprek, dan lopen we je plan samen na.'
      : level === 'gevorderd'
        ? 'Twijfel je over de kleur? Neem een staal mee in de winkel.'
        : 'Je kent het klusje. Wil je toch een tweede paar ogen? Vraag een adviseur.';

  return {
    id: `plan-${w}x${l}-${color}`,
    title: 'Slaapkamer verven',
    width: w,
    length: l,
    color,
    level,
    area: round2(wallArea),
    materials,
    steps,
    minutes: steps.reduce((t, s) => t + s.minutes, 0),
    total,
    benefit,
    priceAfterBenefit: round2(total - benefit),
    advice,
  };
}

export const eur = (n) => new Intl.NumberFormat('nl-BE', { style: 'currency', currency: 'EUR' }).format(n);

// A name for a scanned project (feedback Ilian, 25 Dec), from the furniture that the scan found. Pure logic, no DOM.
const HAS = {
  sleep: ['bed', 'matras'], cook: ['fornuis', 'oven', 'koelkast', 'vaatwasser'], sit: ['zetel', 'hoekzetel', 'fauteuil', 'tv', 'haard'],
  wash: ['bad'], toilet: ['toilet'], basin: ['lavabo'], laundry: ['wasmachine'], work: ['bureaustoel'], eat: ['eettafel', 'rondetafel'],
};
// The first one that fits; a basin on its own can be in a kitchen or a bathroom.
const NAMES = [
  ['Slaapkamer', (has) => has.sleep],
  ['Leefkeuken', (has) => has.cook && has.sit],
  ['Keuken', (has) => has.cook],
  ['Badkamer', (has) => has.wash || (has.toilet && has.basin)],
  ['Toilet', (has) => has.toilet],
  ['Woonkamer', (has) => has.sit],
  ['Bureau', (has) => has.work],
  ['Wasplaats', (has) => has.laundry],
  ['Eetkamer', (has) => has.eat],
  ['Badkamer', (has) => has.basin],
];

// taken: the names of your other projects.
export function suggestName(pieces, room, taken = []) {
  const has = Object.fromEntries(Object.entries(HAS).map(([key, ids]) => [key, pieces.some(({ id }) => ids.includes(id))]));
  const found = NAMES.find(([, fits]) => fits(has))?.[0];
  const attic = Boolean(room?.roof?.length);
  const name = found ? `${found}${attic ? ' op zolder' : ''}` : attic ? 'Zolderkamer' : 'Kamer';
  const used = new Set(taken.filter(Boolean).map((title) => title.toLowerCase()));
  let count = 1;
  const numbered = () => (count === 1 ? name : `${name} ${count}`);
  while (used.has(numbered().toLowerCase())) count += 1;
  return numbered();
}

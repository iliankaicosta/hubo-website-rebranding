// Advice per trade in the stores (US-04.4): what you can ask in the store you chose, and who to ask for.

export const TRADES = {
  verf: { label: 'Verf', help: 'Kleur kiezen, ondergrond voorbereiden, hoeveel verf je nodig hebt' },
  vloeren: { label: 'Vloeren', help: 'Laminaat en parket, ondervloer, plinten' },
  tegels: { label: 'Tegels', help: 'Tegels kiezen, lijm en voegen, waterdicht afwerken' },
  hout: { label: 'Hout', help: 'Hout op maat, planken en kasten, een rek ophangen' },
  elektriciteit: { label: 'Elektriciteit', help: 'Schakelaars, stopcontacten, verlichting' },
  sanitair: { label: 'Sanitair', help: 'Kranen, afvoer, lekken' },
  tuin: { label: 'Tuin', help: 'Terras, afsluiting, planten' },
  gereedschap: { label: 'Gereedschap', help: 'Kopen of huren, het juiste toestel voor je klus' },
};

// The trades you get advice on in this store; the trade of your own job stands first.
// Our own advisors, who know the trades of all jobs, are available in every store (example data, decision Ilian 23 Dec);
// the storeIds in specialists.json only decide about the other trades.
export function adviceIn(specialists, advisors, store, jobTrade) {
  const list = specialists
    .map(({ trade, storeIds }) => ({ trade, ...TRADES[trade], advisor: advisors.find((a) => a.trades.includes(trade)) ?? null, here: storeIds.includes(store.id) }))
    .filter((t) => t.advisor || t.here);
  return [...list.filter((t) => t.trade === jobTrade), ...list.filter((t) => t.trade !== jobTrade)];
}

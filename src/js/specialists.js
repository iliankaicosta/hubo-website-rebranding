// Advice per trade in the stores (US-04.4, round 3 A4): what you can ask and which store is the closest one with that advice.
import { distanceKm, nearest } from './store-locator.js';

export const TRADES = {
  verf: { label: 'Verf', help: 'Kleur kiezen, ondergrond voorbereiden, hoeveel verf je nodig hebt' },
  vloeren: { label: 'Vloeren', help: 'Laminaat en parket, ondervloer, plinten' },
  tegels: { label: 'Tegels', help: 'Tegels kiezen, lijm en voegen, waterdicht afwerken' },
  hout: { label: 'Hout', help: 'Hout op maat, planken en kasten, afwerken' },
  elektriciteit: { label: 'Elektriciteit', help: 'Schakelaars, stopcontacten, verlichting' },
  sanitair: { label: 'Sanitair', help: 'Kranen, afvoer, lekken' },
  tuin: { label: 'Tuin', help: 'Terras, afsluiting, planten' },
  gereedschap: { label: 'Gereedschap', help: 'Kopen of huren, het juiste toestel voor je klus' },
};

// One entry per trade; the trade of your own job stands first.
export function adviceNear(specialists, stores, home, recommendedTrade) {
  const list = specialists.map(({ trade, storeIds }) => {
    const store = nearest(stores.filter((s) => storeIds.includes(s.id)), home);
    return { trade, ...TRADES[trade], store, km: store ? distanceKm(home, store) : null };
  });
  return [...list.filter((t) => t.trade === recommendedTrade), ...list.filter((t) => t.trade !== recommendedTrade)];
}

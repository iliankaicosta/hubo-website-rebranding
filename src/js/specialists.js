// Specialists per store (US-04.4): filter and order the example specialists. This file has no imports.
export const TRADES = {
  verf: 'Verf',
  vloeren: 'Vloeren',
  tegels: 'Tegels',
  hout: 'Hout',
  elektriciteit: 'Elektriciteit',
  sanitair: 'Sanitair',
  tuin: 'Tuin',
  gereedschap: 'Gereedschap',
};

// An empty or missing option means "no filter".
export function filterSpecialists(list, { trade, storeId } = {}) {
  return list.filter((s) => (!trade || s.trade === trade) && (!storeId || s.storeIds.includes(storeId)));
}

// New array: store and trade matches first, then the other matches of the store or trade, then the rest. Stable.
export function orderSpecialists(list, { recommendedTrade, storeId } = {}) {
  const score = (s) => (s.storeIds.includes(storeId) ? 1 : 0) + (s.trade === recommendedTrade ? 1 : 0);
  return list.map((s, index) => ({ s, index })).sort((a, b) => score(b.s) - score(a.s) || a.index - b.index).map(({ s }) => s);
}

// "Wim Claes" gives "WC".
export const initials = (name) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join('');

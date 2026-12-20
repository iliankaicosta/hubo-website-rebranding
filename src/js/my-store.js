// "Mijn winkel" (US-04.6): the store a visitor chose, kept per profile (guest: "gast").
import { findProfile, getStoredProfileId } from './profile.js';

// Without a choice every visitor starts in HUBO Wilrijk (decision Ilian, 20 dec 2026).
export const DEFAULT_STORE_ID = 'wilrijk';
export const STORE_CHANGED = 'hubo-store-changed';

const keyOf = (storage) => `hubo-winkel:${getStoredProfileId(storage) ?? 'gast'}`;

export function getMyStore(storage) {
  try {
    return storage.getItem(keyOf(storage)) || null;
  } catch {
    return null;
  }
}

// Pass the document so the rest of the page (footer, plan, cart) can follow the new store.
export function setMyStore(storage, storeId, document = null) {
  if (typeof storeId !== 'string' || !storeId) return false;
  try {
    storage.setItem(keyOf(storage), storeId);
    document?.dispatchEvent(new document.defaultView.CustomEvent(STORE_CHANGED, { detail: { storeId } }));
    return true;
  } catch {
    return false;
  }
}

// The chosen store; without a choice Wilrijk; if that is unknown, the store of the advisor recommended for this profile; else null.
export function resolveMyStore(storage, data, stores) {
  const known = (id) => stores.find((s) => s.id === id) ?? null;
  const advisorId = findProfile(data, getStoredProfileId(storage))?.advisorId;
  const advisor = data?.advisors?.find((a) => a.id === advisorId);
  return known(getMyStore(storage)) ?? known(DEFAULT_STORE_ID) ?? known(advisor?.storeId);
}

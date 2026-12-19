// "Mijn winkel" (US-04.6): the store a visitor chose, kept per profile (guest: "gast").
import { findProfile, getStoredProfileId } from './profile.js';

const keyOf = (storage) => `hubo-winkel:${getStoredProfileId(storage) ?? 'gast'}`;

export function getMyStore(storage) {
  try {
    return storage.getItem(keyOf(storage)) || null;
  } catch {
    return null;
  }
}

export function setMyStore(storage, storeId) {
  if (typeof storeId !== 'string' || !storeId) return false;
  try {
    storage.setItem(keyOf(storage), storeId);
    return true;
  } catch {
    return false;
  }
}

// The chosen store; without a choice the store of the advisor recommended for this profile; else null.
export function resolveMyStore(storage, data, stores) {
  const known = (id) => stores.find((s) => s.id === id) ?? null;
  const advisorId = findProfile(data, getStoredProfileId(storage))?.advisorId;
  const advisor = data?.advisors?.find((a) => a.id === advisorId);
  return known(getMyStore(storage)) ?? known(advisor?.storeId);
}

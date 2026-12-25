// Demo profiles (US-03.7): the "login" is simulated and only remembers a persona in storage.
export const PROFILE_KEY = 'hubo-profile';
const PROFILE_IDS = ['emma', 'jeroen', 'karim'];

export function getStoredProfileId(storage) {
  try {
    const id = storage.getItem(PROFILE_KEY);
    return PROFILE_IDS.includes(id) ? id : null;
  } catch {
    return null;
  }
}

const listIn = (storage, key) => {
  try {
    const list = JSON.parse(storage.getItem(key));
    return Array.isArray(list) ? list.filter((item) => item && typeof item === 'object') : [];
  } catch {
    return [];
  }
};
// Rooms you scanned before you chose a profile go along to the first one you choose (review 25 Dec): there is no way
// back to the guest. They are copied, so nothing is lost when the storage is full.
function takeGuestScans(storage, id) {
  const slot = (key) => { try { return [JSON.parse(storage.getItem(key))]; } catch { return []; } };
  const scans = [...listIn(storage, 'hubo-werk:gast'), ...slot('hubo-draft:gast'), ...slot('hubo-plan:gast')].filter((work) => work?.room?.id);
  if (!scans.length) return;
  const works = listIn(storage, `hubo-werk:${id}`);
  for (const scan of scans) if (!works.some((work) => work.room?.id === scan.room.id || (scan.id && work.id === scan.id))) works.unshift(scan);
  const rooms = scans.map(({ room }) => room.id);
  const pieces = listIn(storage, `hubo-meubels:${id}`);
  const theirs = listIn(storage, 'hubo-meubels:gast').filter((piece) => rooms.includes(piece.scan ?? piece.room) && !pieces.some(({ uid }) => uid === piece.uid));
  storage.setItem(`hubo-werk:${id}`, JSON.stringify(works));
  storage.setItem(`hubo-meubels:${id}`, JSON.stringify([...pieces, ...theirs]));
}

export function setStoredProfileId(storage, id) {
  if (!PROFILE_IDS.includes(id)) return false;
  if (!getStoredProfileId(storage)) {
    try { takeGuestScans(storage, id); } catch { /* storage full or blocked: the scans stay with the guest */ }
  }
  try {
    storage.setItem(PROFILE_KEY, id);
    return true;
  } catch {
    return false;
  }
}

export function findProfile(data, id) {
  return data?.profiles?.find((p) => p.id === id) ?? null;
}

export function countByStatus(profile, status) {
  return profile ? profile.projects.filter((p) => p.status === status).length : 0;
}

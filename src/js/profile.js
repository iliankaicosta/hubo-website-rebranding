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

export function setStoredProfileId(storage, id) {
  if (!PROFILE_IDS.includes(id)) return false;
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

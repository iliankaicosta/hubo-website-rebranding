// US-02.4: match a free-text wish to projects and rooms (pure function, no DOM).

// Room synonyms (normalised) -> room id.
const ROOM_SYNONYMS = {
  slaapkamer: 'slaapkamer',
  living: 'living',
  woonkamer: 'living',
  leefruimte: 'living',
  badkamer: 'badkamer',
};

// Lowercase, strip accents (NFD) and split into word tokens.
function tokenize(text) {
  if (typeof text !== 'string') return [];
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

// Simple plural handling: drop a trailing "en" or "s" from longer words.
function stem(word) {
  if (word.length > 4 && word.endsWith('en')) return word.slice(0, -2);
  if (word.length > 3 && word.endsWith('s')) return word.slice(0, -1);
  return word;
}

function findRoom(stems) {
  for (const s of stems) {
    if (ROOM_SYNONYMS[s]) return ROOM_SYNONYMS[s];
  }
  return null;
}

/**
 * @param {string|null|undefined} text free-text wish of the visitor
 * @param {Array<{keywords?: string[]}>} projects
 * @returns {{projects: Array, best: object|null, room: string|null}}
 */
export function matchProjects(text, projects) {
  const stems = new Set(tokenize(text).map(stem));

  const scored = projects.map((project, index) => {
    const hits = (project.keywords || []).filter((keyword) =>
      tokenize(keyword).map(stem).some((s) => stems.has(s))
    ).length;
    return { project, index, hits };
  });

  // Most hits first; equal hits keep their original order.
  scored.sort((a, b) => b.hits - a.hits || a.index - b.index);

  return {
    projects: scored.map((s) => s.project),
    best: scored.length > 0 && scored[0].hits > 0 ? scored[0].project : null,
    room: findRoom(stems),
  };
}

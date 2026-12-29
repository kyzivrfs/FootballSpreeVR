export const PLAYER_PROFILE_KEY = 'football-spree-vr-profile-v1';

export function sanitisePlayerName(value) {
  const clean = String(value ?? '')
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .replace(/[^\p{L}\p{N} _.-]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 16);
  return clean || 'Player';
}

export function createDefaultPlayerProfile() {
  return {
    name: 'Player',
    stats: { goals: 0, saves: 0, shots: 0, onTarget: 0, games: 0 }
  };
}

function safeCount(value) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, Math.min(999999, Math.floor(number))) : 0;
}

export function normalisePlayerProfile(value) {
  const defaults = createDefaultPlayerProfile();
  const source = value && typeof value === 'object' ? value : {};
  const stats = source.stats && typeof source.stats === 'object' ? source.stats : {};
  return {
    name: sanitisePlayerName(source.name),
    stats: {
      goals: safeCount(stats.goals),
      saves: safeCount(stats.saves),
      shots: safeCount(stats.shots),
      onTarget: safeCount(stats.onTarget),
      games: safeCount(stats.games)
    }
  };
}

export function loadPlayerProfile(storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem(PLAYER_PROFILE_KEY);
    return raw ? normalisePlayerProfile(JSON.parse(raw)) : createDefaultPlayerProfile();
  } catch {
    return createDefaultPlayerProfile();
  }
}

export function savePlayerProfile(profile, storage = globalThis.localStorage) {
  try {
    storage?.setItem(PLAYER_PROFILE_KEY, JSON.stringify(normalisePlayerProfile(profile)));
    return Boolean(storage);
  } catch {
    return false;
  }
}

export function getPlayerAccuracy(profile) {
  const clean = normalisePlayerProfile(profile);
  return clean.stats.shots ? clean.stats.onTarget / clean.stats.shots : 0;
}

export function getPlayerRating(profile) {
  const clean = normalisePlayerProfile(profile);
  const { goals, saves, shots } = clean.stats;
  const accuracy = getPlayerAccuracy(clean);
  const rating = 60
    + Math.min(15, goals * 0.55)
    + Math.min(12, saves * 0.5)
    + accuracy * 12
    + Math.min(3, shots / 20);
  return Math.max(60, Math.min(99, Math.round(rating)));
}

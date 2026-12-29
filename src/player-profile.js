export const PLAYER_PROFILE_KEY = 'football-spree-vr-profile-v1';

export function sanitisePlayerName(value) {
  const clean = String(value ?? '')
    .replace(/[\\u0000-\\u001f\\u007f]/g, '')
    .replace(/[^\\p{L}\\p{N} _.-]/gu, '')
    .replace(/\\s+/g, ' ')
    .trim()
    .slice(0, 16);
  return clean || 'Player';
}

export function createDefaultPlayerProfile() {
  return {
    name: 'Player',
    stats: { goals: 0, saves: 0, shots: 0, onTarget: 0, games: 0 },
    settings: { bootStyle: 0, shotPower: 1, spinAssist: true, comfortVignette: true, keeperSkill: 1 }
  };
}

function safeCount(value) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, Math.min(999999, Math.floor(number))) : 0;
}

export function normalisePlayerProfile(value) {
  const source = value && typeof value === 'object' ? value : {};
  const stats = source.stats && typeof source.stats === 'object' ? source.stats : {};
  const settings = source.settings && typeof source.settings === 'object' ? source.settings : {};
  const finite = (value, fallback, min, max) => {
    const number = Number(value);
    return Number.isFinite(number) ? Math.max(min, Math.min(max, number)) : fallback;
  };
  return {
    name: sanitisePlayerName(source.name),
    stats: {
      goals: safeCount(stats.goals),
      saves: safeCount(stats.saves),
      shots: safeCount(stats.shots),
      onTarget: safeCount(stats.onTarget),
      games: safeCount(stats.games)
    },
    settings: {
      bootStyle: Math.round(finite(settings.bootStyle, 0, 0, 4)),
      shotPower: finite(settings.shotPower, 1, 0.5, 2.5),
      spinAssist: settings.spinAssist !== false,
      comfortVignette: settings.comfortVignette !== false,
      keeperSkill: Math.round(finite(settings.keeperSkill, 1, 0, 2))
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
  return clean.stats.shots ? Math.min(1, clean.stats.onTarget / clean.stats.shots) : 0;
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

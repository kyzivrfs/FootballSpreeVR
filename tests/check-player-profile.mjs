import assert from 'node:assert/strict';
import {
  PLAYER_PROFILE_KEY,
  createDefaultPlayerProfile,
  getPlayerAccuracy,
  getPlayerRating,
  loadPlayerProfile,
  normalisePlayerProfile,
  sanitisePlayerName,
  savePlayerProfile
} from '../src/player-profile.js';

const memory = new Map();
const storage = {
  getItem: key => memory.get(key) ?? null,
  setItem: (key, value) => memory.set(key, value)
};

assert.deepEqual(createDefaultPlayerProfile().stats, {
  goals: 0, saves: 0, shots: 0, onTarget: 0, games: 0
});
assert.equal(sanitisePlayerName('  Alex   10  '), 'Alex 10');
assert.equal(sanitisePlayerName(''), 'Player');
assert.equal(sanitisePlayerName('A'.repeat(30)).length, 16);

const profile = normalisePlayerProfile({
  name: 'Keeper One',
  stats: { goals: 8, saves: 12, shots: 20, onTarget: 16, games: 4 }
});
assert.equal(getPlayerAccuracy(profile), 0.8);
assert.ok(getPlayerRating(profile) >= 60 && getPlayerRating(profile) <= 99);
assert.equal(savePlayerProfile(profile, storage), true);
assert.equal(memory.has(PLAYER_PROFILE_KEY), true);
assert.deepEqual(loadPlayerProfile(storage), profile);

memory.set(PLAYER_PROFILE_KEY, '{bad json');
assert.deepEqual(loadPlayerProfile(storage), createDefaultPlayerProfile());
assert.equal(getPlayerRating({ stats: { goals: 999999, saves: 999999, shots: 1, onTarget: 100 } }), 99);

console.log('Player profile tests passed.');

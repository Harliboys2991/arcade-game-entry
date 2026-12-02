// Neon Reef — tuning constants. One place for every number the game
// balances on, so a wave can be retuned without touching the logic.
export const CONFIG = {
  width: 1280,
  height: 720,
  hudHeight: 64,
  playerRadius: 18,
  playerSpeed: 340,
  playerAccel: 2600,
  playerFriction: 4.2,
  dashSpeed: 780,
  dashTime: 0.16,
  dashCooldown: 1.1,
  dashInvuln: 0.35,
  hitInvuln: 1.6,
  startLives: 3,
  pearlRadius: 15,
  pearlBase: 10,
  dangerBonus: 3,
  goldenValue: 500,
  urchinRadius: 20,
  urchinBaseSpeed: 55,
  comboStep: 25,
  comboMax: 8,
  comboWindow: 4.0,
  waveQuotaBase: 8,
  waveQuotaStep: 2,
  urchinBaseCount: 5,
  urchinWaveStep: 2,
  pearlTarget: 7,
  colors: {
    deep: '#06121f',
    lagoon: '#0a2e3d',
    reef: '#0e4a56',
    foam: '#7ef0e0',
    pearl: '#8ff7ff',
    gold: '#ffd75e',
    danger: '#ff5d6c',
    coral: '#ff8a5c',
    ink: '#eafcff',
    dim: '#9fd8d2',
  },
};

// Pearls needed to clear a wave: the quota grows, so later waves last
// longer and the reef gets busier.
export function waveQuota(wave) {
  return CONFIG.waveQuotaBase + (wave - 1) * CONFIG.waveQuotaStep;
}

// How many urchins drift in a wave. Every fifth wave is a SURGE: more
// urchins, faster, and one golden pearl worth a fortune.
export function urchinCount(wave) {
  const surge = wave % 5 === 0;
  return CONFIG.urchinBaseCount + (wave - 1) * CONFIG.urchinWaveStep + (surge ? 4 : 0);
}

export function urchinSpeed(wave) {
  return CONFIG.urchinBaseSpeed + wave * 9;
}

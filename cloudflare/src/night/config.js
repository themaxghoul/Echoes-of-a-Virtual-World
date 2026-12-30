/** Tuning knobs for the day/night survival loop.
 * Change these values rather than rewriting the cycle.
 * Local Wrangler may override day/night length with EOV_DAY_MS / EOV_NIGHT_MS.
 */
export const NIGHT = {
  dayMs: 8 * 60 * 1000,
  nightMs: 3.5 * 60 * 1000,
  creatureCount: 3,
  creatureSpeed: 1.6,
  creatureDamage: 1,
  attackRange: 1.15,
  attackEveryMs: 1200,
  lightRadius: 4.2,
  playerMaxHealth: 100,
  playerHitDamage: 12,
  recoverHealth: 100,
  explorationChance: 0.15,
  scoreMin: 0.15,
  scoreMax: 3,
  successDelta: 0.4,
  failDelta: 0.25,
  logLimit: 24,
  wallCost: { wood: 2, stone: 1 },
  lightCost: { wood: 3, stone: 0 },
  wallHp: 6,
  lightHp: 4,
  campHp: 10,
  repairWood: 1,
};

export function cycleDurations(env = {}) {
  const dayMs = Number(env.EOV_DAY_MS);
  const nightMs = Number(env.EOV_NIGHT_MS);
  return {
    dayMs: Number.isFinite(dayMs) && dayMs >= 5000 ? dayMs : NIGHT.dayMs,
    nightMs: Number.isFinite(nightMs) && nightMs >= 5000 ? nightMs : NIGHT.nightMs,
  };
}

import { NIGHT } from "./config.js";
import { STRATEGIES } from "./strategies.js";

export function emptyMemory() {
  const scores = {};
  for (const strategy of STRATEGIES)
    scores[strategy.id] = {
      score: 1,
      attempts: 0,
      successes: 0,
      failures: 0,
    };
  return { scores, nights: 0, lastReport: null, log: [] };
}

export function recordOutcome(memory, strategyId, outcome) {
  const next = structuredClone(memory);
  const row = next.scores[strategyId] || {
    score: 1,
    attempts: 0,
    successes: 0,
    failures: 0,
  };
  row.attempts += 1;
  const success = Boolean(
    outcome.shelterDamage > 0 || outcome.playersCaught > 0,
  );
  if (success) {
    row.successes += 1;
    row.score = Math.min(NIGHT.scoreMax, row.score + NIGHT.successDelta);
  } else {
    row.failures += 1;
    row.score = Math.max(NIGHT.scoreMin, row.score - NIGHT.failDelta);
  }
  next.scores[strategyId] = row;
  next.nights += 1;
  next.lastReport = outcome.report;
  next.log = [...(next.log || []), outcome.telemetry].slice(-NIGHT.logLimit);
  return next;
}

export function chooseStrategy(memory, random = Math.random) {
  if (random() < NIGHT.explorationChance) {
    const pick = STRATEGIES[Math.floor(random() * STRATEGIES.length)];
    return { strategy: pick, explored: true };
  }
  const weights = STRATEGIES.map((s) => Math.max(NIGHT.scoreMin, memory.scores[s.id]?.score || 1));
  const total = weights.reduce((a, b) => a + b, 0);
  let roll = random() * total;
  for (let i = 0; i < STRATEGIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return { strategy: STRATEGIES[i], explored: false };
  }
  return { strategy: STRATEGIES[STRATEGIES.length - 1], explored: false };
}

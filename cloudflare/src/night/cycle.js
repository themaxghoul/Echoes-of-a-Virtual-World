import { NIGHT, cycleDurations } from "./config.js";
import { chooseStrategy, emptyMemory, recordOutcome } from "./memory.js";
import { strategyById } from "./strategies.js";

const SIDES = [
  { id: "east", dx: 1, dy: 0 },
  { id: "west", dx: -1, dy: 0 },
  { id: "south", dx: 0, dy: 1 },
  { id: "north", dx: 0, dy: -1 },
];

export class NightCycle {
  constructor(game, env = {}) {
    this.game = game;
    this.db = game.storage;
    this.durations = cycleDurations(env);
    this.db.exec(
      "CREATE TABLE IF NOT EXISTS night_state(id INTEGER PRIMARY KEY, data TEXT)",
    );
    const row = this.db.exec("SELECT data FROM night_state WHERE id=1")[0];
    this.state = row
      ? JSON.parse(row.data)
      : {
          epoch: Date.now(),
          nightIndex: 0,
          phase: "day",
          strategyId: null,
          explored: false,
          creatures: [],
          memory: emptyMemory(),
          dawn: null,
          lastTick: Date.now(),
        };
    if (!this.state.memory) this.state.memory = emptyMemory();
    this.save();
  }
  save() {
    this.db.exec(
      "INSERT INTO night_state(id,data) VALUES(1,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data",
      JSON.stringify(this.state),
    );
  }
  clock(now = Date.now()) {
    const span = this.durations.dayMs + this.durations.nightMs;
    const elapsed = Math.max(0, now - this.state.epoch);
    const into = elapsed % span;
    const nightIndex = Math.floor(elapsed / span);
    const phase = into < this.durations.dayMs ? "day" : "night";
    const remainingMs =
      phase === "day"
        ? this.durations.dayMs - into
        : span - into;
    return { phase, nightIndex, remainingMs, into, span };
  }
  publicState(now = Date.now()) {
    const clock = this.clock(now);
    const strategy = this.state.strategyId
      ? strategyById(this.state.strategyId)
      : null;
    return {
      phase: clock.phase,
      remainingMs: clock.remainingMs,
      nightIndex: clock.nightIndex,
      strategy: clock.phase === "night" && strategy
        ? { id: strategy.id, name: strategy.name, summary: strategy.summary }
        : null,
      creatures: clock.phase === "night" ? this.state.creatures : [],
      dawn: this.state.dawn,
      warning: this.warning(),
    };
  }
  inspect() {
    return {
      memory: this.state.memory,
      dawn: this.state.dawn,
      clock: this.clock(),
      strategies: this.state.memory.scores,
    };
  }
  warning() {
    const report = this.state.memory.lastReport;
    if (!report) return "Build walls and a light before night. Stay near the glow.";
    return report.warning;
  }
  lit(x, y) {
    if (Math.abs(x) < 10 && Math.abs(y) < 10) return true;
    return this.game.buildings.some(
      (b) =>
        b.kind === "light" &&
        (b.hp ?? NIGHT.lightHp) > 0 &&
        Math.hypot(b.x + 0.5 - x, b.y + 0.5 - y) <= NIGHT.lightRadius,
    );
  }
  heart() {
    const shelters = this.game.buildings.filter((b) =>
      ["camp", "wall", "light"].includes(b.kind),
    );
    if (!shelters.length) return { x: 12, y: 0 };
    return {
      x: shelters.reduce((s, b) => s + b.x, 0) / shelters.length,
      y: shelters.reduce((s, b) => s + b.y, 0) / shelters.length,
    };
  }
  weakSide() {
    const heart = this.heart();
    return SIDES.map((side) => {
      const guards = this.game.buildings.filter((b) => {
        if (!["wall", "camp", "light"].includes(b.kind) || (b.hp ?? 1) <= 0)
          return false;
        const dx = b.x - heart.x,
          dy = b.y - heart.y;
        return dx * side.dx + dy * side.dy > 0.2;
      }).length;
      return { ...side, guards };
    }).sort((a, b) => a.guards - b.guards)[0];
  }
  view() {
    const heart = this.heart();
    const players = [...this.game.online]
      .map((id) => this.game.players.get(id))
      .filter(Boolean)
      .map((p) => ({
        id: p.id,
        name: p.name,
        x: p.x,
        y: p.y,
        lit: this.lit(p.x, p.y),
        knockedOut: Boolean(p.knockedOut),
        health: p.health ?? NIGHT.playerMaxHealth,
      }));
    const darkTiles = [];
    for (let y = Math.floor(heart.y) - 6; y <= heart.y + 6; y++)
      for (let x = Math.floor(heart.x) - 6; x <= heart.x + 6; x++)
        if (!this.lit(x + 0.5, y + 0.5)) darkTiles.push({ x, y });
    return {
      heart,
      players,
      buildings: this.game.buildings,
      darkTiles,
      weakSide: this.weakSide(),
    };
  }
  ensurePlayer(p) {
    if (p.health == null) p.health = NIGHT.playerMaxHealth;
    if (p.knockedOut == null) p.knockedOut = false;
  }
  beginNight(nightIndex) {
    const pick = chooseStrategy(this.state.memory);
    this.state.nightIndex = nightIndex;
    this.state.phase = "night";
    this.state.strategyId = pick.strategy.id;
    this.state.explored = pick.explored;
    this.state.dawn = null;
    const heart = this.heart();
    this.state.creatures = Array.from({ length: NIGHT.creatureCount }, (_, slot) => ({
      id: `shade-${nightIndex}-${slot}`,
      slot,
      x: heart.x + Math.cos((slot / NIGHT.creatureCount) * Math.PI * 2) * 8,
      y: heart.y + Math.sin((slot / NIGHT.creatureCount) * Math.PI * 2) * 8,
      lastAttack: 0,
    }));
    this.state.outcome = {
      shelterDamage: 0,
      playersCaught: 0,
      wallsBroken: 0,
      lightsBroken: 0,
      survivors: [],
      knockedOut: [],
    };
    this.save();
  }
  finishNight() {
    const outcome = this.state.outcome || {
      shelterDamage: 0,
      playersCaught: 0,
      wallsBroken: 0,
      lightsBroken: 0,
      survivors: [],
      knockedOut: [],
    };
    const strategy = strategyById(this.state.strategyId);
    const survivors = [...this.game.players.values()]
      .filter((p) => p.joined && !p.knockedOut)
      .map((p) => p.name);
    const knockedOut = [...this.game.players.values()]
      .filter((p) => p.joined && p.knockedOut)
      .map((p) => p.name);
    const warning =
      outcome.playersCaught || outcome.shelterDamage
        ? `Last night the shades used “${strategy.name}”. ${outcome.shelterDamage} shelter damage, ${outcome.playersCaught} settlers caught. Reinforce the weak side and keep a light burning.`
        : `Last night the shades tried “${strategy.name}” and failed. They will try something else if this defense keeps working.`;
    const report = {
      nightIndex: this.state.nightIndex,
      strategyId: strategy.id,
      strategyName: strategy.name,
      explored: this.state.explored,
      shelterDamage: outcome.shelterDamage,
      playersCaught: outcome.playersCaught,
      wallsBroken: outcome.wallsBroken,
      lightsBroken: outcome.lightsBroken,
      survivors,
      knockedOut,
      warning,
    };
    this.state.memory = recordOutcome(this.state.memory, strategy.id, {
      shelterDamage: outcome.shelterDamage,
      playersCaught: outcome.playersCaught,
      report,
      telemetry: {
        nightIndex: this.state.nightIndex,
        strategyId: strategy.id,
        explored: this.state.explored,
        shelterDamage: outcome.shelterDamage,
        playersCaught: outcome.playersCaught,
        defenses: this.game.buildings
          .filter((b) => ["camp", "wall", "light"].includes(b.kind))
          .map((b) => ({ kind: b.kind, x: b.x, y: b.y, hp: b.hp })),
        scores: this.state.memory.scores,
      },
    });
    this.state.dawn = report;
    this.state.creatures = [];
    this.state.phase = "day";
    this.state.strategyId = null;
    for (const p of this.game.players.values()) {
      this.ensurePlayer(p);
      if (p.knockedOut) {
        p.knockedOut = false;
        p.health = NIGHT.recoverHealth;
        this.game.save(p);
      } else if (p.health < NIGHT.playerMaxHealth) {
        p.health = NIGHT.playerMaxHealth;
        this.game.save(p);
      }
    }
    this.save();
  }
  sync(now = Date.now()) {
    const clock = this.clock(now);
    if (clock.phase === "night" && this.state.phase !== "night")
      this.beginNight(clock.nightIndex);
    if (clock.phase === "day" && this.state.phase === "night") this.finishNight();
    this.state.phase = clock.phase;
    return clock;
  }
  hurtBuilding(building, amount) {
    if (!building) return;
    const max =
      building.kind === "camp"
        ? NIGHT.campHp
        : building.kind === "light"
          ? NIGHT.lightHp
          : NIGHT.wallHp;
    if (building.hp == null) building.hp = max;
    const before = building.hp;
    building.hp = Math.max(0, building.hp - amount);
    this.state.outcome.shelterDamage += before - building.hp;
    if (before > 0 && building.hp === 0) {
      if (building.kind === "wall") this.state.outcome.wallsBroken += 1;
      if (building.kind === "light") this.state.outcome.lightsBroken += 1;
    }
    this.game.storage.exec(
      "UPDATE buildings SET data=? WHERE id=?",
      JSON.stringify(building),
      building.id,
    );
  }
  catchPlayer(player) {
    this.ensurePlayer(player);
    if (player.knockedOut) return;
    player.health = Math.max(0, player.health - NIGHT.playerHitDamage);
    if (player.health <= 0) {
      player.knockedOut = true;
      player.health = 0;
      this.state.outcome.playersCaught += 1;
    }
    this.game.save(player);
  }
  tick(dt, now = Date.now()) {
    for (const p of this.game.players.values()) this.ensurePlayer(p);
    const clock = this.sync(now);
    if (clock.phase !== "night") {
      this.state.lastTick = now;
      return;
    }
    const view = this.view();
    const strategy = strategyById(this.state.strategyId);
    for (const creature of this.state.creatures) {
      const goal = strategy.decide(view, creature);
      const dx = goal.x - creature.x,
        dy = goal.y - creature.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (!(goal.lurk && dist < 0.6)) {
        creature.x += (dx / dist) * NIGHT.creatureSpeed * dt;
        creature.y += (dy / dist) * NIGHT.creatureSpeed * dt;
      }
      if (now - creature.lastAttack < NIGHT.attackEveryMs) continue;
      const building = this.game.buildings.find(
        (b) =>
          ["wall", "camp", "light"].includes(b.kind) &&
          (b.hp ?? 1) > 0 &&
          Math.hypot(b.x + 0.5 - creature.x, b.y + 0.5 - creature.y) <=
            NIGHT.attackRange,
      );
      if (building && (strategy.id !== "lurk_darkness" || building.kind === "light")) {
        this.hurtBuilding(building, NIGHT.creatureDamage);
        creature.lastAttack = now;
        continue;
      }
      const prey = view.players.find(
        (p) =>
          !p.knockedOut &&
          !p.lit &&
          Math.hypot(p.x - creature.x, p.y - creature.y) <= NIGHT.attackRange,
      );
      if (prey) {
        this.catchPlayer(this.game.players.get(prey.id));
        creature.lastAttack = now;
      }
    }
    this.state.lastTick = now;
    this.save();
  }
}

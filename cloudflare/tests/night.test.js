import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import assert from "node:assert/strict";
import { Kernel } from "../src/kernel.js";
import {
  chooseStrategy,
  emptyMemory,
  recordOutcome,
} from "../src/night/memory.js";
import { STRATEGIES } from "../src/night/strategies.js";

function storage() {
  const db = new DatabaseSync(":memory:");
  return {
    db,
    exec(query, ...args) {
      const statement = db.prepare(query);
      return statement.columns().length
        ? statement.all(...args)
        : (statement.run(...args), []);
    },
    transactionSync(fn) {
      db.exec("BEGIN");
      try {
        const result = fn();
        db.exec("COMMIT");
        return result;
      } catch (e) {
        db.exec("ROLLBACK");
        throw e;
      }
    },
  };
}

async function settler(k, name) {
  const session = await k.register(name, "a-long-test-password");
  const id = await k.authenticate(session.token);
  k.join(id);
  return id;
}

test("successful night attacks raise a strategy score and failures lower it", () => {
  let memory = emptyMemory();
  memory = recordOutcome(memory, "rush_weakest_wall", {
    shelterDamage: 3,
    playersCaught: 0,
    report: { warning: "hit" },
    telemetry: { strategyId: "rush_weakest_wall" },
  });
  assert.equal(memory.scores.rush_weakest_wall.score, 1.4);
  memory = recordOutcome(memory, "rush_weakest_wall", {
    shelterDamage: 0,
    playersCaught: 0,
    report: { warning: "miss" },
    telemetry: { strategyId: "rush_weakest_wall" },
  });
  assert.equal(memory.scores.rush_weakest_wall.score, 1.15);
});

test("strategy choice prefers higher scores but sometimes explores", () => {
  const memory = emptyMemory();
  memory.scores.rush_weakest_wall.score = 3;
  memory.scores.lurk_darkness.score = 0.15;
  memory.scores.flank_unguarded.score = 0.15;
  let exploitCalls = 0;
  const exploit = chooseStrategy(memory, () => {
    exploitCalls += 1;
    return exploitCalls === 1 ? 0.99 : 0.1;
  });
  assert.equal(exploit.explored, false);
  assert.equal(exploit.strategy.id, "rush_weakest_wall");
  let calls = 0;
  const explore = chooseStrategy(memory, () => {
    calls += 1;
    return calls === 1 ? 0.01 : 0.5;
  });
  assert.equal(explore.explored, true);
  assert.ok(STRATEGIES.some((s) => s.id === explore.strategy.id));
});

test("day and night phases follow the world clock and persist night memory", async () => {
  const s = storage();
  const k = new Kernel(s, { EOV_DAY_MS: 8000, EOV_NIGHT_MS: 8000 });
  const id = await settler(k, "NightAda");
  k.night.state.epoch = Date.now() - 1000;
  k.night.durations = { dayMs: 8000, nightMs: 8000 };
  assert.equal(k.snapshot(id).night.phase, "day");
  k.players.get(id).x = 12;
  k.players.get(id).y = 0;
  k.command(id, { type: "build_wall", request_id: "wall-1" });
  k.players.get(id).x = 13;
  k.command(id, { type: "build_light", request_id: "light-1" });
  k.night.state.epoch = Date.now() - 9000;
  k.night.sync();
  assert.equal(k.night.state.phase, "night");
  assert.ok(k.night.state.strategyId);
  assert.equal(k.snapshot(id).night.creatures.length, 3);
  k.night.state.epoch = Date.now() - 17000;
  k.night.sync();
  assert.equal(k.snapshot(id).night.phase, "day");
  assert.ok(k.night.inspect().memory.nights >= 1);
  const restarted = new Kernel(s, { EOV_DAY_MS: 8000, EOV_NIGHT_MS: 8000 });
  assert.ok(restarted.night.inspect().memory.nights >= 1);
  assert.ok(restarted.snapshot(id).night.dawn);
});

test("the commons stays lit so a new settler can recover there", async () => {
  const k = new Kernel(storage(), { EOV_DAY_MS: 8000, EOV_NIGHT_MS: 8000 });
  const id = await settler(k, "HomeHal");
  assert.equal(k.snapshot(id).self.lit, true);
});

test("light protects a settler who stays in the glow", async () => {
  const k = new Kernel(storage(), { EOV_DAY_MS: 8000, EOV_NIGHT_MS: 8000 });
  const id = await settler(k, "GlowGus");
  k.online.add(id);
  const p = k.players.get(id);
  p.x = 12;
  p.y = 1;
  k.command(id, { type: "build_light", request_id: "glow-light" });
  p.x = 12.4;
  p.y = 1.1;
  k.night.state.epoch = Date.now() - 9000;
  k.night.sync();
  for (const creature of k.night.state.creatures) {
    creature.x = p.x;
    creature.y = p.y;
  }
  for (let i = 0; i < 20; i++) k.night.tick(0.1, Date.now());
  assert.equal(p.knockedOut, false);
  assert.equal(p.health, 100);
});

test("walls and lights can be built and repaired during the day", async () => {
  const k = new Kernel(storage(), { EOV_DAY_MS: 60000, EOV_NIGHT_MS: 60000 });
  const id = await settler(k, "BuildBea");
  const p = k.players.get(id);
  p.x = 12;
  p.y = 2;
  const wall = k.command(id, { type: "build_wall", request_id: "w1" });
  assert.match(wall.reply, /wall/);
  const built = k.buildings.find((b) => b.kind === "wall");
  built.hp = 2;
  p.x = built.x - 0.2;
  p.y = built.y;
  const repaired = k.command(id, { type: "repair", request_id: "r1" });
  assert.match(repaired.reply, /Repaired/);
  assert.ok(built.hp > 2);
});

# Night system

The official browser world now uses one loop: **build by day, survive the night, and the night learns you.**

## What players do

1. Join and walk beyond the protected commons.
2. Gather wood and stone.
3. Build a camp, walls, and a light.
4. Talk to Mira, Oren, or Sol. They warn about last night.
5. At night, shades attack with one strategy. The commons stays lit. Outside it, light protects settlers and walls slow the shades.
6. At dawn, a short report says what happened.
7. Leave and return: the same world, shelter, and night memory remain.

A first session is tuned so a new player can gather, build, and face a first night in about 10–15 minutes. Default timing is 8 minutes of day and 3.5 minutes of night.

## How the night learns

Each world stores a shared night memory:

- every strategy starts with score `1`
- if a night damages a shelter or catches a player, that strategy’s score goes up
- if the night fails, the score goes down
- the next night picks a strategy weighted by those scores
- there is a small chance to explore a random strategy anyway

This is cheap counting, not machine learning. It persists in the Cloudflare Durable Object.

Inspect it while logged in: `GET /api/night`. The browser also has a **Night memory** panel.

## Tuning knobs

Edit `cloudflare/src/night/config.js`:

- `dayMs` / `nightMs` — length of day and night
- `creatureCount`, `creatureSpeed`, `attackEveryMs`
- `lightRadius`
- `playerHitDamage`, `recoverHealth`
- `explorationChance`
- `successDelta` / `failDelta`
- wall, light, camp costs and hit points

Local or test runs may override length with `EOV_DAY_MS` and `EOV_NIGHT_MS`.

## How to add a strategy

1. Open `cloudflare/src/night/strategies.js`.
2. Add one object to `STRATEGIES` with `id`, `name`, `summary`, and `decide(view, creature)`.
3. `decide` returns a target `{ x, y, buildingId?, playerId?, lurk? }`.
4. Add a scoring test in `cloudflare/tests/night.test.js`.
5. Do not rewrite the cycle, memory, or client unless the new strategy needs a new visible cue.

The cycle already logs the chosen strategy, outcomes, and defenses.

## Next improvements, in order

1. Let shades signal each other mid-night when a wall falls or a light goes out.
2. Generate small strategy variants from telemetry, such as “rush the dark side after a failed light hunt.”
3. Give Mira, Oren, and Sol daytime jobs that repair walls or carry fuel for lights.
4. Show last night’s path on the dawn report so players can see where the defense failed.
5. Add a second creature type that only appears after the memory has seen three nights.

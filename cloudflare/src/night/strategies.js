/** Night strategies are data plus a small decide() function.
 * Add a new strategy by exporting another object and listing it in STRATEGIES.
 */
function nearest(items, x, y) {
  return items
    .slice()
    .sort(
      (a, b) =>
        Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y),
    )[0];
}

function weakest(buildings, kinds) {
  return buildings
    .filter((b) => kinds.includes(b.kind) && (b.hp ?? 1) > 0)
    .sort((a, b) => (a.hp ?? 1) - (b.hp ?? 1) || a.x - b.x)[0];
}

export const STRATEGIES = [
  {
    id: "rush_weakest_wall",
    name: "Rush the weakest wall",
    summary: "Charge the most damaged wall or shelter and break through.",
    decide(view, creature) {
      const wall = weakest(view.buildings, ["wall", "camp", "light"]);
      if (wall) return { x: wall.x + 0.5, y: wall.y + 0.5, buildingId: wall.id };
      const player = nearest(view.players, creature.x, creature.y);
      return player
        ? { x: player.x, y: player.y, playerId: player.id }
        : { x: creature.x, y: creature.y };
    },
  },
  {
    id: "lurk_darkness",
    name: "Lurk in darkness",
    summary: "Wait outside the light, then strike anyone who leaves it.",
    decide(view, creature) {
      const exposed = view.players.filter((p) => !p.lit && !p.knockedOut);
      const prey = nearest(exposed, creature.x, creature.y);
      if (prey) return { x: prey.x, y: prey.y, playerId: prey.id };
      const dark = view.darkTiles[creature.slot % Math.max(1, view.darkTiles.length)];
      if (dark) return { x: dark.x + 0.5, y: dark.y + 0.5, lurk: true };
      const player = nearest(view.players, creature.x, creature.y);
      return player
        ? { x: player.x, y: player.y, playerId: player.id }
        : { x: creature.x, y: creature.y };
    },
  },
  {
    id: "flank_unguarded",
    name: "Flank the least-guarded side",
    summary: "Circle toward the side with the fewest walls and lights.",
    decide(view, creature) {
      const side = view.weakSide;
      const targetX = view.heart.x + side.dx * 2.2;
      const targetY = view.heart.y + side.dy * 2.2;
      const guard = view.buildings.find(
        (b) =>
          ["wall", "camp", "light"].includes(b.kind) &&
          Math.hypot(b.x + 0.5 - targetX, b.y + 0.5 - targetY) < 1.6 &&
          (b.hp ?? 1) > 0,
      );
      if (guard) return { x: guard.x + 0.5, y: guard.y + 0.5, buildingId: guard.id };
      const player = nearest(
        view.players.filter((p) => !p.knockedOut),
        targetX,
        targetY,
      );
      return player
        ? { x: player.x, y: player.y, playerId: player.id }
        : { x: targetX, y: targetY };
    },
  },
];

export function strategyById(id) {
  return STRATEGIES.find((s) => s.id === id) || STRATEGIES[0];
}

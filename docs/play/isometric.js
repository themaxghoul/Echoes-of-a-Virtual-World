import { groundColor, modelFor, drawModel } from "./models.js";
import { colors, canvasLoop, interpolate } from "./graphics.js";
export function mount(container, { tile }) {
  let state,
    camera,
    people = new Map();
  canvasLoop(container, (ctx, w, h, dt) => {
    ctx.fillStyle = "#182b1f";
    ctx.fillRect(0, 0, w, h);
    if (!state) return;
    camera = interpolate(camera, state.self, dt);
    const sx = 30,
      sy = 15,
      project = (x, y) => ({
        x: w / 2 + (x - camera.x - y + camera.y) * sx,
        y: h / 2 + (x - camera.x + y - camera.y) * sy,
      });
    const diamond = (x, y, color) => {
      const p = project(x, y);
      if (p.x < -70 || p.x > w + 70 || p.y < -90 || p.y > h + 70) return;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + sx, p.y + sy);
      ctx.lineTo(p.x, p.y + sy * 2);
      ctx.lineTo(p.x - sx, p.y + sy);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#13271919";
      ctx.stroke();
    };
    const range = Math.min(40, Math.ceil(w / 60 + h / 30));
    for (let y = Math.floor(camera.y) - range; y <= camera.y + range; y++)
      for (let x = Math.floor(camera.x) - range; x <= camera.x + range; x++) {
        const terrain = tile(x, y);
        diamond(
          x,
          y,
          Math.abs(x) >= state.world.radius || Math.abs(y) >= state.world.radius
            ? "#162019"
            : groundColor(terrain, x, y, state.world.seed),
        );
      }
    const objects = [];
    for (let y = Math.floor(camera.y) - 22; y < camera.y + 22; y++)
      for (let x = Math.floor(camera.x) - 22; x < camera.x + 22; x++) {
        if (tile(x, y) === "forest" && (x * 17 + y * 13) % 5 === 0)
          objects.push({ x: x + 0.5, y: y + 0.5, kind: "tree" });
      }
    objects.push(
      ...state.buildings,
      ...(state.night?.creatures || []).map((c) => ({ ...c, kind: "shade" })),
      ...state.npcs.map((n) => ({ ...n, kind: "npc" })),
      ...state.players.map((p) => ({ ...p, kind: "player" })),
      { ...state.self, kind: "self" },
    );
    objects.sort((a, b) => a.x + a.y - b.x - b.y);
    for (const item of objects) {
      let world = item;
      if (["self", "player", "npc"].includes(item.kind)) {
        world = interpolate(people.get(item.id), item, dt);
        people.set(item.id, world);
      }
      const p = project(world.x, world.y);
      if (p.x < -90 || p.x > w + 90 || p.y < -90 || p.y > h + 120) continue;
      if (
        item.kind === "tree" ||
        item.schematic ||
        ["self", "player", "npc"].includes(item.kind)
      ) {
        drawModel(ctx, modelFor(item, state.world.seed), world, (x, y, z) => {
          const projected = project(x, y);
          return {
            ...projected,
            y: projected.y - z * 30,
            depth: -x - y - z * 0.01,
          };
        });
        if (item.kind === "tree") continue;
      } else if (item.kind === "shade") {
        ctx.fillStyle = "#1a1024";
        ctx.beginPath();
        ctx.arc(p.x, p.y - 10, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#c9b6ff";
        ctx.fillRect(p.x - 4, p.y - 14, 3, 3);
        ctx.fillRect(p.x + 2, p.y - 14, 3, 3);
      } else if (item.kind === "wall") {
        ctx.fillStyle = item.hp === 0 ? "#4a4038" : "#8d7358";
        ctx.fillRect(p.x - 14, p.y - 18, 28, 22);
      } else if (item.kind === "light") {
        ctx.fillStyle = item.hp === 0 ? "#5a5344" : "#f0d27a";
        ctx.beginPath();
        ctx.arc(p.x, p.y - 12, 8, 0, Math.PI * 2);
        ctx.fill();
      } else if (["camp", "farm", "lab"].includes(item.kind)) {
        ctx.fillStyle =
          item.kind === "lab"
            ? "#b5c1bd"
            : item.kind === "farm"
              ? "#bba365"
              : "#b99b79";
        ctx.fillRect(p.x - 15, p.y - 22, 30, 27);
        ctx.fillStyle = item.kind === "lab" ? "#728f9a" : "#685446";
        ctx.beginPath();
        ctx.moveTo(p.x - 20, p.y - 22);
        ctx.lineTo(p.x, p.y - 39);
        ctx.lineTo(p.x + 20, p.y - 22);
        ctx.fill();
        ctx.fillStyle = "#344235";
        ctx.fillRect(p.x - 4, p.y - 9, 8, 14);
      }
      ctx.textAlign = "center";
      ctx.font = "10px sans-serif";
      ctx.fillStyle = "#f2f2df";
      ctx.shadowColor = "#102018";
      ctx.shadowBlur = 4;
      ctx.fillText(item.name || item.kind, p.x, p.y - 44);
      ctx.shadowBlur = 0;
    }
    if (state.night?.phase === "night") {
      ctx.fillStyle = "rgba(4, 8, 18, 0.45)";
      ctx.fillRect(0, 0, w, h);
      for (const light of state.buildings.filter(
        (b) => b.kind === "light" && (b.hp ?? 1) > 0,
      )) {
        const glow = project(light.x + 0.5, light.y + 0.5);
        const gradient = ctx.createRadialGradient(
          glow.x,
          glow.y,
          8,
          glow.x,
          glow.y,
          90,
        );
        gradient.addColorStop(0, "rgba(255, 214, 120, 0.28)");
        gradient.addColorStop(1, "rgba(255, 214, 120, 0)");
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(glow.x, glow.y, 90, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (people.size > 200) people = new Map();
  });
  // Screen-aligned movement transformed into world axes; normalized server-side.
  return {
    update(s) {
      state = s;
    },
    direction(x, y) {
      return { dx: (x + y) / Math.SQRT2, dy: (y - x) / Math.SQRT2 };
    },
  };
}

// Aurelia Vale world data: one hand-placed valley, 3400 x 2500 world units.
// Every landmark, road, river bend and quest stop is named so the map, the
// route line and the quest tracker all speak the same language.

export const WORLD = { w: 3400, h: 2500 };

export const LANDMARKS = [
  { id: "harbor",     name: "Lantern Harbor",    x: 420,  y: 2050, kind: "harbor",     color: "#ffb454" },
  { id: "market",     name: "Ember Market",      x: 1050, y: 1650, kind: "market",     color: "#ff7a59" },
  { id: "windmill",   name: "Windmill Hill",     x: 760,  y: 900,  kind: "windmill",   color: "#ffe08a" },
  { id: "lighthouse", name: "Tidewatch Light",   x: 300,  y: 420,  kind: "lighthouse", color: "#ffd166" },
  { id: "castle",     name: "Vale Keep",         x: 1750, y: 620,  kind: "castle",     color: "#c9b8ff" },
  { id: "observatory",name: "Starfall Observatory", x: 2750, y: 480, kind: "observatory", color: "#8be9fd" },
  { id: "falls",      name: "Mistral Falls",     x: 2350, y: 1150, kind: "falls",      color: "#7ce7ff" },
  { id: "grove",      name: "Elder Grove",       x: 1500, y: 1350, kind: "grove",      color: "#7be495" },
  { id: "forge",      name: "Cinder Forge",      x: 2900, y: 1650, kind: "forge",      color: "#ff9e64" },
  { id: "shrine",     name: "Sun Shrine",        x: 2050, y: 2050, kind: "shrine",     color: "#fff3b0" },
  { id: "village",    name: "Willow Village",    x: 1250, y: 2100, kind: "village",    color: "#a7f3d0" },
  { id: "dock",       name: "South Dock",        x: 3050, y: 2220, kind: "dock",       color: "#fda4af" },
];

// Roads connect the landmarks; the golden route the player follows is the
// shortest path over this graph, so a delivery always has a real route.
export const ROADS = [
  ["harbor", "market"], ["harbor", "village"], ["market", "windmill"],
  ["market", "grove"], ["market", "village"], ["windmill", "lighthouse"],
  ["windmill", "castle"], ["grove", "castle"], ["grove", "falls"],
  ["grove", "shrine"], ["castle", "observatory"], ["castle", "falls"],
  ["falls", "forge"], ["falls", "observatory"], ["shrine", "forge"],
  ["shrine", "village"], ["forge", "dock"], ["shrine", "dock"],
  ["village", "dock"], ["lighthouse", "castle"],
];

export const landmarkById = (id) => LANDMARKS.find((l) => l.id === id);

// Dijkstra over the road graph; returns landmark ids from `from` to `to`.
export function findRoute(from, to) {
  const dist = new Map([[from, 0]]);
  const prev = new Map();
  const queue = [from];
  while (queue.length) {
    queue.sort((a, b) => (dist.get(a) ?? 1e9) - (dist.get(b) ?? 1e9));
    const cur = queue.shift();
    if (cur === to) break;
    for (const [a, b] of ROADS) {
      const next = a === cur ? b : b === cur ? a : null;
      if (!next) continue;
      const la = landmarkById(cur), lb = landmarkById(next);
      const d = (dist.get(cur) ?? 0) + Math.hypot(la.x - lb.x, la.y - lb.y);
      if (d < (dist.get(next) ?? 1e9)) { dist.set(next, d); prev.set(next, cur); queue.push(next); }
    }
  }
  const path = [to];
  while (path[0] !== from && prev.has(path[0])) path.unshift(prev.get(path[0]));
  return path;
}

export function nearestLandmark(x, y) {
  let best = LANDMARKS[0], bd = 1e18;
  for (const l of LANDMARKS) {
    const d = (l.x - x) ** 2 + (l.y - y) ** 2;
    if (d < bd) { bd = d; best = l; }
  }
  return best;
}

// The river: a smooth spine down the east side, crossed by two bridges.
export const RIVER = [
  [2450, -80], [2380, 350], [2480, 750], [2350, 1150], [2420, 1550],
  [2550, 1950], [2620, 2580],
];
export const BRIDGES = [
  { x: 2400, y: 1150, angle: 0.12 },
  { x: 2520, y: 1980, angle: -0.2 },
];

export function distanceToRiver(x, y) {
  let best = 1e18;
  for (let i = 0; i < RIVER.length - 1; i++) {
    const [ax, ay] = RIVER[i], [bx, by] = RIVER[i + 1];
    const dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    best = Math.min(best, Math.hypot(x - (ax + dx * t), y - (ay + dy * t)));
  }
  return best;
}

export function onBridge(x, y) {
  return BRIDGES.some((b) => Math.hypot(x - b.x, y - b.y) < 95);
}

// Deterministic scatter (seeded) so screenshots and replays match.
export function mulberry(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function scatterWorld(seed = 7) {
  const rnd = mulberry(seed);
  const trees = [], rocks = [], flowers = [], houses = [], lamps = [];
  for (let i = 0; i < 560; i++) {
    const x = 60 + rnd() * (WORLD.w - 120), y = 60 + rnd() * (WORLD.h - 120);
    if (distanceToRiver(x, y) < 85) continue;
    if (LANDMARKS.some((l) => Math.hypot(l.x - x, l.y - y) < 150)) continue;
    const groveBias = Math.hypot(1500 - x, 1350 - y) < 520;
    if (groveBias || rnd() < 0.55) trees.push({ x, y, s: 0.55 + rnd() * 0.75, hue: rnd() });
  }
  for (let i = 0; i < 130; i++) {
    const x = 60 + rnd() * (WORLD.w - 120), y = 60 + rnd() * (WORLD.h - 120);
    if (distanceToRiver(x, y) < 70) continue;
    rocks.push({ x, y, s: 0.35 + rnd() * 0.7, rot: rnd() * 6.28 });
  }
  for (let i = 0; i < 1400; i++) {
    const x = 40 + rnd() * (WORLD.w - 80), y = 40 + rnd() * (WORLD.h - 80);
    if (distanceToRiver(x, y) < 65) continue;
    flowers.push({ x, y, c: ["#ffd166", "#ff8fab", "#c9b8ff", "#ffffff"][i % 4] });
  }
  for (const l of LANDMARKS) {
    const n = l.kind === "village" || l.kind === "market" ? 9 : 4;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rnd() * 0.5;
      const r = 95 + rnd() * 85;
      houses.push({ x: l.x + Math.cos(a) * r, y: l.y + Math.sin(a) * r * 0.8,
        w: 44 + rnd() * 30, h: 34 + rnd() * 22, roof: ["#b85450", "#7c5cbf", "#2a9d8f", "#e07a5f", "#4361ee"][i % 5] });
    }
    for (let i = 0; i < 5; i++) {
      const a = rnd() * Math.PI * 2;
      lamps.push({ x: l.x + Math.cos(a) * (60 + rnd() * 130), y: l.y + Math.sin(a) * (60 + rnd() * 110) });
    }
  }
  return { trees, rocks, flowers, houses, lamps };
}

// The courier's day: eight deliveries that cross the whole valley, on foot
// and by cart, ending at the Sun Shrine at dusk.
export const QUESTS = [
  { from: "harbor", to: "market", item: "crate of lantern oil", giver: "Mira the harbormaster", reward: 40,
    line: "The market stalls go dark without this oil. Follow the gold route, courier." },
  { from: "market", to: "windmill", item: "sack of ember spice", giver: "Old Fenwick", reward: 55,
    line: "Mind the hill wind — it steals hats and spice alike." },
  { from: "windmill", to: "lighthouse", item: "brass lens gear", giver: "Wren the miller", reward: 70,
    line: "Tidewatch Light has been dark three nights. Hurry, but enjoy the coast." },
  { from: "lighthouse", to: "castle", item: "sealed tide chart", giver: "Keeper Ansel", reward: 90,
    line: "The Keep pays well for charts that are still true." },
  { from: "castle", to: "observatory", item: "star-silver astrolabe", giver: "Castellan Rho", reward: 120,
    line: "Carry it gently. It points at stars that have not risen yet." },
  { from: "observatory", to: "falls", item: "vial of comet water", giver: "Astronomer Sable", reward: 110,
    line: "Pour it at Mistral Falls and the mist will remember the sky." },
  { from: "falls", to: "forge", item: "mist-cooled star iron", giver: "the Falls hermit", reward: 140,
    line: "Cross the bridge, not the river. The river keeps what it catches." },
  { from: "forge", to: "shrine", item: "Dawn Bell", giver: "Smith Petra", reward: 200,
    line: "Ring it at the Sun Shrine before dusk, and the whole vale will hear." },
];

export const NPCS = [
  { name: "Mira", home: "harbor", color: "#ffb454" },
  { name: "Old Fenwick", home: "market", color: "#ff7a59" },
  { name: "Wren", home: "windmill", color: "#ffe08a" },
  { name: "Keeper Ansel", home: "lighthouse", color: "#ffd166" },
  { name: "Castellan Rho", home: "castle", color: "#c9b8ff" },
  { name: "Astronomer Sable", home: "observatory", color: "#8be9fd" },
  { name: "Smith Petra", home: "forge", color: "#ff9e64" },
  { name: "Sister Alba", home: "shrine", color: "#fff3b0" },
  { name: "Bram", home: "village", color: "#a7f3d0" },
  { name: "Noor", home: "grove", color: "#7be495" },
];

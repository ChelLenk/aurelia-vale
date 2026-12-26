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
  { id: "ferry",      name: "Saltmarsh Ferry",   x: 430,  y: 1420, kind: "dock",       color: "#67e8f9" },
  { id: "pinewatch",  name: "Pinewatch Camp",    x: 1180, y: 430,  kind: "grove",      color: "#86efac" },
  { id: "snowgate",   name: "Snowgate Pass",     x: 1780, y: 260,  kind: "castle",     color: "#e0e7ff" },
  { id: "gullspire",  name: "Gullspire Roost",   x: 3140, y: 820,  kind: "lighthouse", color: "#fde68a" },
  { id: "honeywick",  name: "Honeywick",         x: 1620, y: 1820, kind: "village",    color: "#fbbf24" },
  { id: "emberwick",  name: "Emberwick",         x: 2680, y: 1960, kind: "forge",      color: "#fb923c" },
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
  ["ferry", "harbor"], ["ferry", "windmill"], ["ferry", "market"],
  ["pinewatch", "windmill"], ["pinewatch", "castle"], ["pinewatch", "lighthouse"],
  ["snowgate", "castle"], ["snowgate", "observatory"],
  ["gullspire", "observatory"], ["gullspire", "falls"], ["gullspire", "forge"],
  ["honeywick", "grove"], ["honeywick", "village"], ["honeywick", "shrine"],
  ["emberwick", "shrine"], ["emberwick", "forge"], ["emberwick", "dock"],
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

function distanceToRoad(x, y) {
  let best = 1e18;
  for (const [a, b] of ROADS) {
    const la = landmarkById(a), lb = landmarkById(b);
    const dx = lb.x - la.x, dy = lb.y - la.y;
    const t = Math.max(0, Math.min(1, ((x - la.x) * dx + (y - la.y) * dy) / (dx * dx + dy * dy)));
    best = Math.min(best, Math.hypot(x - (la.x + dx * t), y - (la.y + dy * t)));
  }
  return best;
}

export function scatterWorld(seed = 7) {
  const rnd = mulberry(seed);
  const trees = [], rocks = [], flowers = [], houses = [], lamps = [];
  const bushes = [], grass = [], crates = [], fences = [], hay = [], mushrooms = [];
  for (let i = 0; i < 980; i++) {
    const x = 60 + rnd() * (WORLD.w - 120), y = 60 + rnd() * (WORLD.h - 120);
    if (distanceToRiver(x, y) < 85) continue;
    if (distanceToRoad(x, y) < 62) continue;
    if (LANDMARKS.some((l) => Math.hypot(l.x - x, l.y - y) < 190)) continue;
    const groveBias = Math.hypot(1500 - x, 1350 - y) < 560;
    const northPines = y < 620 && x > 900;
    if (groveBias || northPines || rnd() < 0.62) trees.push({ x, y, s: 0.5 + rnd() * 0.72, hue: rnd() });
  }
  for (let i = 0; i < 240; i++) {
    const x = 60 + rnd() * (WORLD.w - 120), y = 60 + rnd() * (WORLD.h - 120);
    if (distanceToRiver(x, y) < 70) continue;
    rocks.push({ x, y, s: 0.35 + rnd() * 0.85, rot: rnd() * 6.28 });
  }
  for (let i = 0; i < 3000; i++) {
    const x = 40 + rnd() * (WORLD.w - 80), y = 40 + rnd() * (WORLD.h - 80);
    if (distanceToRiver(x, y) < 65) continue;
    flowers.push({ x, y, c: ["#ffd166", "#ff8fab", "#c9b8ff", "#ffffff", "#ff7a59"][i % 5] });
  }
  for (let i = 0; i < 420; i++) {
    const x = 50 + rnd() * (WORLD.w - 100), y = 50 + rnd() * (WORLD.h - 100);
    if (distanceToRiver(x, y) < 75) continue;
    if (distanceToRoad(x, y) < 48) continue;
    if (LANDMARKS.some((l) => Math.hypot(l.x - x, l.y - y) < 120)) continue;
    bushes.push({ x, y, s: 0.6 + rnd() * 0.9, hue: rnd() });
  }
  for (let i = 0; i < 2600; i++) {
    const x = 40 + rnd() * (WORLD.w - 80), y = 40 + rnd() * (WORLD.h - 80);
    if (distanceToRiver(x, y) < 60) continue;
    grass.push({ x, y, s: 0.7 + rnd() * 0.9, lean: rnd() - 0.5 });
  }
  for (let i = 0; i < 44; i++) {
    const x = 700 + rnd() * 1900, y = 1500 + rnd() * 900;
    if (distanceToRiver(x, y) < 110) continue;
    if (LANDMARKS.some((l) => Math.hypot(l.x - x, l.y - y) < 190)) continue;
    hay.push({ x, y, s: 0.6 + rnd() * 0.45 });
  }
  for (let i = 0; i < 130; i++) {
    const a = rnd() * Math.PI * 2, r = rnd() * 480;
    mushrooms.push({ x: 1500 + Math.cos(a) * r, y: 1350 + Math.sin(a) * r * 0.8, s: 0.7 + rnd() * 0.8 });
  }
  for (const l of LANDMARKS) {
    const n = l.kind === "village" || l.kind === "market" ? 9 : 4;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rnd() * 0.5;
      const r = 95 + rnd() * 85;
      houses.push({ x: l.x + Math.cos(a) * r, y: l.y + Math.sin(a) * r * 0.8,
        w: 44 + rnd() * 30, h: 34 + rnd() * 22, roof: ["#b85450", "#7c5cbf", "#2a9d8f", "#e07a5f", "#4361ee"][i % 5] });
    }
    for (let i = 0; i < 7; i++) {
      const a = rnd() * Math.PI * 2;
      lamps.push({ x: l.x + Math.cos(a) * (60 + rnd() * 150), y: l.y + Math.sin(a) * (60 + rnd() * 125) });
    }
    // crates, barrels and sacks stacked around every plaza edge
    for (let i = 0; i < 8; i++) {
      const a = rnd() * Math.PI * 2;
      crates.push({ x: l.x + Math.cos(a) * (105 + rnd() * 80), y: l.y + Math.sin(a) * (80 + rnd() * 70),
        kind: i % 3, rot: rnd() * 0.8 - 0.4 });
    }
    // short fence runs guarding gardens and fields near the settled places
    if (["village", "market", "windmill", "harbor", "shrine"].includes(l.kind)) {
      for (let i = 0; i < 4; i++) {
        const a = rnd() * Math.PI * 2, fx = l.x + Math.cos(a) * (230 + rnd() * 160);
        const fy = l.y + Math.sin(a) * (190 + rnd() * 130), fa = rnd() * Math.PI;
        fences.push({ x: fx, y: fy, dx: Math.cos(fa) * 150, dy: Math.sin(fa) * 150 });
      }
    }
  }
  return { trees, rocks, flowers, houses, lamps, bushes, grass, crates, fences, hay, mushrooms };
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
  { name: "Fenna", home: "ferry", color: "#67e8f9" },
  { name: "Bram the younger", home: "pinewatch", color: "#86efac" },
  { name: "Yara", home: "snowgate", color: "#e0e7ff" },
  { name: "Gull", home: "gullspire", color: "#fde68a" },
  { name: "Maud", home: "honeywick", color: "#fbbf24" },
  { name: "Cinder Tom", home: "emberwick", color: "#fb923c" },
  { name: "Ivy", home: "village", color: "#a7f3d0" },
  { name: "Pell", home: "market", color: "#ff7a59" },
  { name: "Sorin", home: "dock", color: "#fda4af" },
  { name: "Tilda", home: "falls", color: "#7ce7ff" },
];

// Sixteen townsfolk side errands beside the eight main deliveries: talk to
// someone (F) to take one on, carry it across the vale, arrive to complete it.
export const SIDE_ERRANDS = [
  { from: "ferry", to: "harbor", item: "tide table", reward: 25 },
  { from: "harbor", to: "ferry", item: "coil of sailcloth", reward: 25 },
  { from: "pinewatch", to: "castle", item: "pine resin cakes", reward: 30 },
  { from: "snowgate", to: "observatory", item: "frost lens", reward: 35 },
  { from: "gullspire", to: "falls", item: "gull-feather quills", reward: 30 },
  { from: "honeywick", to: "market", item: "jars of honey", reward: 28 },
  { from: "emberwick", to: "forge", item: "charcoal sacks", reward: 28 },
  { from: "market", to: "honeywick", item: "empty honey jars", reward: 22 },
  { from: "village", to: "grove", item: "seedling basket", reward: 24 },
  { from: "grove", to: "pinewatch", item: "elder bark tea", reward: 32 },
  { from: "windmill", to: "ferry", item: "flour for the ferry crew", reward: 26 },
  { from: "lighthouse", to: "gullspire", item: "lamp wicks", reward: 34 },
  { from: "falls", to: "emberwick", item: "mist water skins", reward: 30 },
  { from: "shrine", to: "honeywick", item: "beeswax candles", reward: 26 },
  { from: "dock", to: "emberwick", item: "iron rivets", reward: 30 },
  { from: "observatory", to: "snowgate", item: "star charts", reward: 36 },
];

// Eighteen glowing waystones, one watching over each landmark's road:
// pass close to light one and earn gold — discovery that rewards detours.
export const WAYSTONES = LANDMARKS.map((l, i) => ({
  id: `waystone-${l.id}`,
  x: l.x + Math.cos(i * 2.399) * 265,
  y: l.y + Math.sin(i * 2.399) * 205,
  color: l.color,
}));

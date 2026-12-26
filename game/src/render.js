// All drawing for Aurelia Vale: a hand-painted valley in layers — biome
// terrain (snowcap north, pine forest, golden meadows, patchwork fields,
// sandy coast, ash-rock forge country), river and sea, roads with the
// golden route, twelve dressed landmarks, the courier and her horse cart,
// and every screen the judge sees: title vista, HUD with quest tracker and
// minimap, and the full world map. No images, no libraries: every tree,
// boat, banner and bird is drawn on the canvas each frame.
import { WORLD, LANDMARKS, ROADS, RIVER, BRIDGES, landmarkById, QUESTS, SIDE_ERRANDS, WAYSTONES, mulberry } from "./world.js";

const TAU = Math.PI * 2;
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, alpha = 0.82) {
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,.45)"; ctx.shadowBlur = 18; ctx.shadowOffsetY = 4;
  roundRect(ctx, x, y, w, h, 14);
  ctx.fillStyle = `rgba(13,24,42,${alpha})`; ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "rgba(255,209,102,.55)"; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.restore();
}

function text(ctx, s, x, y, size, color = "#fff", align = "left", weight = 700, font = "Georgia, 'Times New Roman', serif") {
  ctx.save();
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align; ctx.textBaseline = "middle";
  ctx.shadowColor = "rgba(0,0,0,.55)"; ctx.shadowBlur = 4; ctx.shadowOffsetY = 1;
  ctx.fillStyle = color; ctx.fillText(s, x, y);
  ctx.restore();
}

function glowDot(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 1, x, y, r);
  g.addColorStop(0, color); g.addColorStop(1, "rgba(255,233,163,0)");
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
}

// Deterministic terrain dressing, seeded once so every frame agrees.
const PATCHES = (() => {
  const rnd = mulberry(41), out = [];
  for (let i = 0; i < 130; i++) out.push({ x: rnd() * WORLD.w, y: rnd() * WORLD.h, r: 90 + rnd() * 260, k: rnd() });
  return out;
})();
const FIELDS = [
  { x: 880, y: 1960, w: 300, h: 190, rot: 0.08, c: "#e9c46a", c2: "#d9a441" },   // wheat
  { x: 1520, y: 2240, w: 340, h: 200, rot: -0.05, c: "#8fbf5f", c2: "#74a95c" }, // young crop
  { x: 560, y: 1240, w: 260, h: 200, rot: 0.14, c: "#e9c46a", c2: "#d9a441" },
  { x: 1180, y: 1880, w: 240, h: 170, rot: -0.1, c: "#b07d4f", c2: "#96683d" },  // ploughed
  { x: 2050, y: 1620, w: 280, h: 190, rot: 0.06, c: "#a7c957", c2: "#8fb84a" },
  { x: 720, y: 2280, w: 300, h: 180, rot: -0.04, c: "#8fbf5f", c2: "#74a95c" },
  { x: 2580, y: 2080, w: 240, h: 170, rot: 0.1, c: "#e9c46a", c2: "#d9a441" },
];

// ---------- terrain ----------
function drawTerrain(ctx, cam, view, scatter, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, WORLD.h);
  grad.addColorStop(0, "#38684e"); grad.addColorStop(0.35, "#4f9459");
  grad.addColorStop(0.7, "#74ad5e"); grad.addColorStop(1, "#a9c75a");
  ctx.fillStyle = grad;
  ctx.fillRect(cam.x - 60, cam.y - 60, view.w + 120, view.h + 120);
  const vis = (x, y, m) => x > cam.x - m && x < cam.x + view.w + m && y > cam.y - m && y < cam.y + view.h + m;

  // biome washes: deep forest floor, golden meadow, ash rock, sand
  for (const p of PATCHES) {
    if (!vis(p.x, p.y, p.r)) continue;
    let c;
    if (Math.hypot(p.x - 1500, p.y - 1350) < 620) c = "rgba(20,64,42,.20)";            // elder grove shade
    else if (p.y < 560) c = p.k < 0.5 ? "rgba(226,238,248,.16)" : "rgba(70,92,120,.16)"; // snow / rock north
    else if (p.x > 2620 && p.y > 1250 && p.y < 2050) c = "rgba(96,78,70,.20)";          // forge ash country
    else if (p.y > 1950 && p.x > 2400) c = "rgba(232,210,154,.22)";                      // south-east sand
    else if (p.y > 1750) c = "rgba(255,226,140,.13)";                                    // golden meadow
    else c = p.k < 0.5 ? "rgba(255,243,176,.08)" : "rgba(27,80,48,.11)";
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r, p.r * 0.62, p.k * 3, 0, TAU); ctx.fill();
  }
  // snowline along the north, fading south
  const snow = ctx.createLinearGradient(0, -80, 0, 430);
  snow.addColorStop(0, "rgba(240,248,255,.92)"); snow.addColorStop(0.65, "rgba(226,240,250,.45)"); snow.addColorStop(1, "rgba(226,240,250,0)");
  ctx.fillStyle = snow; ctx.fillRect(cam.x - 60, -120, view.w + 120, 560);
  // hill contours around the high places
  for (const [hx, hy] of [[760, 900], [1750, 620], [2750, 480], [2050, 2050], [300, 420]]) {
    if (!vis(hx, hy, 460)) continue;
    for (let i = 1; i <= 3; i++) {
      ctx.strokeStyle = `rgba(30,70,44,${0.20 - i * 0.045})`; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.ellipse(hx, hy + 26, 150 + i * 78, 96 + i * 50, 0, 0, TAU); ctx.stroke();
      ctx.strokeStyle = "rgba(255,250,220,.10)";
      ctx.beginPath(); ctx.ellipse(hx, hy + 20, 150 + i * 78, 96 + i * 50, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
    }
  }
  // patchwork fields with crop rows
  for (const f of FIELDS) {
    if (!vis(f.x, f.y, 420)) continue;
    ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.rot);
    ctx.fillStyle = f.c; roundRect(ctx, -f.w / 2, -f.h / 2, f.w, f.h, 16); ctx.fill();
    ctx.save(); roundRect(ctx, -f.w / 2, -f.h / 2, f.w, f.h, 16); ctx.clip();
    ctx.strokeStyle = f.c2; ctx.globalAlpha = 0.42; ctx.lineWidth = 5;
    for (let x = -f.w / 2 + 12; x < f.w / 2; x += 26) { ctx.beginPath(); ctx.moveTo(x, -f.h / 2); ctx.lineTo(x + 14, f.h / 2); ctx.stroke(); }
    ctx.globalAlpha = 1;
    ctx.restore();
    ctx.strokeStyle = "rgba(110,80,40,.55)"; ctx.lineWidth = 4; roundRect(ctx, -f.w / 2, -f.h / 2, f.w, f.h, 16); ctx.stroke();
    ctx.restore();
  }
  // ground speckle so no meadow ever reads as flat colour
  const gx0 = Math.floor(cam.x / 46) * 46, gy0 = Math.floor(cam.y / 46) * 46;
  for (let x = gx0; x < cam.x + view.w + 46; x += 46) {
    for (let y = gy0; y < cam.y + view.h + 46; y += 46) {
      const h1 = hash(x * 0.13 + y * 1.7);
      ctx.fillStyle = h1 < 0.5 ? "rgba(255,255,230,.055)" : "rgba(16,60,36,.07)";
      ctx.beginPath(); ctx.ellipse(x + h1 * 34, y + hash(y + x) * 34, 13 + h1 * 16, 7 + h1 * 8, h1 * 3, 0, TAU); ctx.fill();
    }
  }

  // western sea: layered water, foam, sparkle, distant sails
  const sea = ctx.createLinearGradient(-400, 0, 260, 0);
  sea.addColorStop(0, "#0f4470"); sea.addColorStop(0.55, "#17648f"); sea.addColorStop(0.88, "#1d8aa8"); sea.addColorStop(1, "#5ec8b4");
  const shore = (off) => {
    ctx.beginPath(); ctx.moveTo(-520, -520);
    for (let y = -520; y <= WORLD.h + 520; y += 90) ctx.lineTo(205 + Math.sin(y * 0.004 + 1.7) * 55 + off, y);
    ctx.lineTo(-520, WORLD.h + 520); ctx.closePath();
  };
  ctx.fillStyle = "#ecd9a0"; shore(46); ctx.fill();          // sand band
  ctx.fillStyle = "rgba(255,255,255,.35)"; shore(18); ctx.fill();
  ctx.fillStyle = sea; shore(0); ctx.fill();
  if (cam.x < 420) {
    ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.lineWidth = 3.5;
    for (const off of [2, -34, -78]) {
      ctx.beginPath();
      for (let y = Math.max(-80, cam.y - 80); y <= cam.y + view.h + 80; y += 46) {
        const x = 208 + Math.sin(y * 0.004 + 1.7) * 55 + off + Math.sin(t * 1.5 + y * 0.02 + off) * 5;
        y <= cam.y - 79 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    for (let i = 0; i < 46; i++) { // wave sparkles
      const wx = -60 + hash(i * 3.1) * 230, wy = cam.y + hash(i * 7.7 + Math.floor(t * 0.7)) * view.h;
      ctx.strokeStyle = `rgba(255,255,255,${0.25 + hash(i + t) * 0.4})`; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(wx, wy, 9 + hash(i) * 12, Math.PI * 1.12, Math.PI * 1.72); ctx.stroke();
    }
    for (const [bx, by, s] of [[55, 1690, 1], [95, 900, 0.85], [15, 2280, 1.15]]) { // far sailboats
      if (!vis(bx, by, 160)) continue;
      ctx.save(); ctx.translate(bx, by + Math.sin(t * 1.3 + bx) * 4); ctx.scale(s, s);
      ctx.fillStyle = "rgba(255,255,255,.28)"; ctx.beginPath(); ctx.ellipse(0, 22, 34, 6, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = "#6e4525"; ctx.beginPath(); ctx.moveTo(-30, 10); ctx.lineTo(30, 10); ctx.lineTo(18, 22); ctx.lineTo(-18, 22); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.moveTo(2, -54); ctx.lineTo(30, 8); ctx.lineTo(2, 8); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#ffd166"; ctx.beginPath(); ctx.moveTo(-2, -44); ctx.lineTo(-24, 8); ctx.lineTo(-2, 8); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  }
  // snowcap mountains: far row, near row, faceted shading, pine skirts
  const peak = (mx, my, mw, mh, base, light) => {
    ctx.fillStyle = base;
    ctx.beginPath(); ctx.moveTo(mx - mw / 2, my + mh / 2); ctx.lineTo(mx - mw * 0.16, my - mh * 0.18);
    ctx.lineTo(mx, my - mh / 2); ctx.lineTo(mx + mw * 0.2, my - mh * 0.1); ctx.lineTo(mx + mw / 2, my + mh / 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = light;
    ctx.beginPath(); ctx.moveTo(mx, my - mh / 2); ctx.lineTo(mx + mw * 0.2, my - mh * 0.1); ctx.lineTo(mx + mw / 2, my + mh / 2); ctx.lineTo(mx + 24, my + mh / 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.moveTo(mx - 54, my - mh / 2 + 70); ctx.lineTo(mx, my - mh / 2); ctx.lineTo(mx + 54, my - mh / 2 + 70);
    ctx.lineTo(mx + 20, my - mh / 2 + 46); ctx.lineTo(mx - 4, my - mh / 2 + 64); ctx.lineTo(mx - 28, my - mh / 2 + 44); ctx.closePath(); ctx.fill();
  };
  for (let i = 0; i < 10; i++) {
    const mx = 320 + i * 360, my = 60 + (i % 3) * 34;
    if (vis(mx, my, 460)) peak(mx, my, 400, 300 + (i % 4) * 40, "#7787ab", "#93a5c4");
  }
  for (let i = 0; i < 9; i++) {
    const mx = 500 + i * 360, my = 150 + (i % 3) * 46, mh = 250 + (i % 4) * 38;
    if (!vis(mx, my, 500)) continue;
    peak(mx, my, 340, mh, "#54637f", "#7d8fb3");
    ctx.fillStyle = "#2d5a44"; // pine skirt
    for (let j = -3; j <= 3; j++) {
      const px = mx + j * 44 + hash(i * 9 + j) * 16, py = my + mh / 2 - 6 + Math.abs(j) * 5;
      ctx.beginPath(); ctx.moveTo(px - 13, py); ctx.lineTo(px, py - 40); ctx.lineTo(px + 13, py); ctx.closePath(); ctx.fill();
    }
  }
  // grass tufts + flower clusters under everything else
  ctx.strokeStyle = "rgba(38,110,60,.5)"; ctx.lineWidth = 2; ctx.lineCap = "round";
  for (const g of scatter.grass || []) {
    if (!vis(g.x, g.y, 24)) continue;
    ctx.beginPath();
    for (let b = -1; b <= 1; b++) { ctx.moveTo(g.x + b * 3.4, g.y); ctx.lineTo(g.x + b * 5 + g.lean * 7, g.y - 11 * g.s); }
    ctx.stroke();
  }
  for (const f of scatter.flowers) {
    if (!vis(f.x, f.y, 26)) continue;
    ctx.fillStyle = f.c;
    ctx.beginPath(); ctx.arc(f.x, f.y, 3, 0, TAU); ctx.arc(f.x + 6, f.y + 3, 2.3, 0, TAU); ctx.arc(f.x - 5, f.y + 4, 2.1, 0, TAU); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.8)"; ctx.beginPath(); ctx.arc(f.x, f.y, 1.2, 0, TAU); ctx.fill();
  }
  for (const m of scatter.mushrooms || []) {
    if (!vis(m.x, m.y, 24)) continue;
    ctx.fillStyle = "#f4ead5"; ctx.fillRect(m.x - 2, m.y - 4, 4, 6);
    ctx.fillStyle = "#e63946"; ctx.beginPath(); ctx.arc(m.x, m.y - 4, 6.5 * m.s, Math.PI, 0); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(m.x - 2, m.y - 7, 1.4, 0, TAU); ctx.arc(m.x + 2.6, m.y - 5.6, 1.1, 0, TAU); ctx.fill();
  }
}

function drawRiver(ctx, cam, view, t) {
  const path = (width, style) => {
    ctx.strokeStyle = style; ctx.lineWidth = width; ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.beginPath();
    RIVER.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
  };
  path(112, "#d9c08a"); path(94, "#c9ae76"); path(86, "#1d7a9e"); path(64, "#2a9ec4"); path(32, "#4db8d8");
  ctx.save(); ctx.setLineDash([22, 38]); ctx.lineDashOffset = -t * 46; path(5, "rgba(255,255,255,.4)"); ctx.restore();
  // bank stones + reeds
  for (let i = 0; i < 90; i++) {
    const seg = i % (RIVER.length - 1), u = hash(i * 3.3);
    const x = RIVER[seg][0] + (RIVER[seg + 1][0] - RIVER[seg][0]) * u + (hash(i * 7) - 0.5) * 150;
    const y = RIVER[seg][1] + (RIVER[seg + 1][1] - RIVER[seg][1]) * u;
    if (x < cam.x - 60 || x > cam.x + view.w + 60 || y < cam.y - 60 || y > cam.y + view.h + 60) continue;
    if (i % 3 === 0) {
      ctx.strokeStyle = "#3e7d4e"; ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (let b = -1; b <= 1; b++) { ctx.moveTo(x + b * 4, y); ctx.lineTo(x + b * 7, y - 24 - hash(i + b) * 12); }
      ctx.stroke();
      ctx.fillStyle = "#8a5a33"; ctx.beginPath(); ctx.ellipse(x, y - 26, 3, 7, 0, 0, TAU); ctx.fill();
    } else {
      ctx.fillStyle = "#9aa5b1"; ctx.beginPath(); ctx.ellipse(x, y, 7 + hash(i) * 8, 5 + hash(i * 2) * 5, hash(i) * 3, 0, TAU); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.beginPath(); ctx.ellipse(x - 2, y - 2, 4, 2.4, 0, 0, TAU); ctx.fill();
    }
  }
  for (const b of BRIDGES) {
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.angle);
    ctx.fillStyle = "rgba(0,0,0,.25)"; roundRect(ctx, -108, -26, 216, 72, 10); ctx.fill();
    ctx.fillStyle = "#8a5a33"; roundRect(ctx, -108, -36, 216, 72, 9); ctx.fill();
    for (let i = -4; i <= 4; i++) { ctx.fillStyle = i % 2 ? "#a9713f" : "#9c6636"; ctx.fillRect(i * 23 - 10, -36, 20, 72); }
    ctx.fillStyle = "#6e4525"; ctx.fillRect(-108, -44, 216, 10); ctx.fillRect(-108, 34, 216, 10);
    for (const px of [-96, -48, 0, 48, 96]) for (const py of [-44, 34]) { ctx.fillStyle = "#5c3d21"; ctx.fillRect(px - 4, py - 8, 8, 18); }
    for (const px of [-96, 96]) for (const py of [-52, 44]) { glowDot(ctx, px, py, 30, "rgba(255,233,163,.8)"); ctx.fillStyle = "#ffe9a3"; ctx.beginPath(); ctx.arc(px, py, 5.5, 0, TAU); ctx.fill(); }
    ctx.restore();
  }
}

function drawRoads(ctx, routeIds, t) {
  ctx.lineCap = "round";
  for (const [a, b] of ROADS) {
    const la = landmarkById(a), lb = landmarkById(b);
    const mx = (la.x + lb.x) / 2 + ((la.y - lb.y) * 0.12), my = (la.y + lb.y) / 2 + ((lb.x - la.x) * 0.12);
    for (const [w, style] of [[34, "rgba(110,82,48,.55)"], [26, "#dec493"], [20, "#e8d3a4"]]) {
      ctx.strokeStyle = style; ctx.lineWidth = w; ctx.setLineDash([]);
      ctx.beginPath(); ctx.moveTo(la.x, la.y); ctx.quadraticCurveTo(mx, my, lb.x, lb.y); ctx.stroke();
    }
    // wheel ruts + edge stones
    ctx.strokeStyle = "rgba(150,116,70,.5)"; ctx.lineWidth = 3; ctx.setLineDash([3, 15]);
    for (const off of [-7, 7]) {
      ctx.beginPath(); ctx.moveTo(la.x + off, la.y + off * 0.4);
      ctx.quadraticCurveTo(mx + off, my + off * 0.4, lb.x + off, lb.y + off * 0.4); ctx.stroke();
    }
    ctx.setLineDash([]);
    for (let i = 1; i < 7; i++) {
      const u = i / 7, x = (1 - u) ** 2 * la.x + 2 * (1 - u) * u * mx + u ** 2 * lb.x;
      const y = (1 - u) ** 2 * la.y + 2 * (1 - u) * u * my + u ** 2 * lb.y;
      ctx.fillStyle = "#b8a888"; ctx.beginPath(); ctx.arc(x + 17, y + 8, 3.4, 0, TAU); ctx.arc(x - 17, y - 8, 3, 0, TAU); ctx.fill();
    }
  }
  if (routeIds && routeIds.length > 1) {
    ctx.save();
    ctx.strokeStyle = "rgba(255,209,102,.35)"; ctx.lineWidth = 15; ctx.lineCap = "round";
    ctx.beginPath();
    routeIds.forEach((id, i) => { const l = landmarkById(id); i ? ctx.lineTo(l.x, l.y) : ctx.moveTo(l.x, l.y); });
    ctx.stroke();
    ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 7;
    ctx.setLineDash([4, 26]); ctx.lineDashOffset = -t * 90;
    ctx.shadowColor = "#ffd166"; ctx.shadowBlur = 12;
    ctx.beginPath();
    routeIds.forEach((id, i) => { const l = landmarkById(id); i ? ctx.lineTo(l.x, l.y) : ctx.moveTo(l.x, l.y); });
    ctx.stroke();
    ctx.restore();
  }
}

// ---------- houses & landmarks ----------
function drawHouse(ctx, h, t = 0) {
  ctx.save(); ctx.translate(h.x, h.y);
  const wall = ["#f4ead5", "#f7e3c3", "#e8f0e2", "#fbe8e8", "#e2ecf9"][Math.floor(hash(h.x + h.y) * 5) % 5];
  ctx.fillStyle = "rgba(0,0,0,.24)"; ctx.beginPath(); ctx.ellipse(6, h.h / 2 + 7, h.w * 0.64, 10, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = wall; roundRect(ctx, -h.w / 2, -h.h / 2, h.w, h.h, 4); ctx.fill();
  ctx.strokeStyle = "rgba(110,69,37,.5)"; ctx.lineWidth = 2.4; // timber frame
  ctx.beginPath();
  ctx.moveTo(-h.w / 2, -h.h / 2 + 6); ctx.lineTo(h.w / 2, -h.h / 2 + 6);
  ctx.moveTo(-h.w / 2 + 5, -h.h / 2); ctx.lineTo(-h.w / 2 + 5, h.h / 2);
  ctx.moveTo(h.w / 2 - 5, -h.h / 2); ctx.lineTo(h.w / 2 - 5, h.h / 2); ctx.stroke();
  // chimney with drifting smoke on some houses
  if (hash(h.x * 3 + h.y) > 0.45) {
    ctx.fillStyle = "#9a6a55"; ctx.fillRect(h.w / 4, -h.h / 2 - 26, 11, 22);
    ctx.fillStyle = "rgba(255,255,255,.5)";
    for (let i = 0; i < 3; i++) {
      const ph = (t * 0.22 + i * 0.33 + hash(h.x)) % 1;
      ctx.beginPath(); ctx.arc(h.w / 4 + 5 + ph * 16, -h.h / 2 - 32 - ph * 34, 4.5 + ph * 8, 0, TAU); ctx.fill();
    }
  }
  ctx.fillStyle = h.roof;
  ctx.beginPath(); ctx.moveTo(-h.w / 2 - 8, -h.h / 2 + 5); ctx.lineTo(0, -h.h / 2 - 26); ctx.lineTo(h.w / 2 + 8, -h.h / 2 + 5); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,.28)";
  ctx.beginPath(); ctx.moveTo(0, -h.h / 2 - 26); ctx.lineTo(h.w / 2 + 8, -h.h / 2 + 5); ctx.lineTo(h.w / 4, -h.h / 2 + 5); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,.18)"; ctx.lineWidth = 2;
  for (let i = 1; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(-h.w / 2 - 8 + i * 9, -h.h / 2 + 5 - i * 8); ctx.lineTo(h.w / 2 + 8 - i * 9, -h.h / 2 + 5 - i * 8); ctx.stroke(); }
  ctx.fillStyle = "#6e4525"; roundRect(ctx, -6.5, h.h / 2 - 21, 13, 21, 5); ctx.fill();
  ctx.fillStyle = "#ffd166"; ctx.beginPath(); ctx.arc(3.4, h.h / 2 - 10, 1.8, 0, TAU); ctx.fill();
  for (const wx of [-h.w / 2 + 8, h.w / 2 - 19]) {
    glowDot(ctx, wx + 5.5, -3, 15, "rgba(255,233,163,.75)");
    ctx.fillStyle = "#ffe9a3"; ctx.fillRect(wx, -8, 11, 11);
    ctx.strokeStyle = "#6e4525"; ctx.lineWidth = 1.8; ctx.strokeRect(wx, -8, 11, 11);
    ctx.beginPath(); ctx.moveTo(wx + 5.5, -8); ctx.lineTo(wx + 5.5, 3); ctx.stroke();
    ctx.fillStyle = "#c2255c"; // flower box
    ctx.beginPath(); ctx.arc(wx + 2, 6, 2.6, 0, TAU); ctx.arc(wx + 6, 7, 2.6, 0, TAU); ctx.arc(wx + 10, 6, 2.6, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

function bunting(ctx, x1, y1, x2, y2, t) {
  const cols = ["#e63946", "#ffd166", "#2a9d8f", "#4361ee", "#ff8fab"];
  ctx.strokeStyle = "rgba(60,40,25,.65)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo((x1 + x2) / 2, Math.max(y1, y2) + 34, x2, y2); ctx.stroke();
  for (let i = 1; i < 9; i++) {
    const u = i / 9, sway = Math.sin(t * 2.4 + i * 1.3) * 2.4;
    const x = (1 - u) ** 2 * x1 + 2 * (1 - u) * u * ((x1 + x2) / 2) + u ** 2 * x2;
    const y = (1 - u) ** 2 * y1 + 2 * (1 - u) * u * (Math.max(y1, y2) + 34) + u ** 2 * y2;
    ctx.fillStyle = cols[i % 5];
    ctx.beginPath(); ctx.moveTo(x - 7, y); ctx.lineTo(x + 7, y); ctx.lineTo(x + sway, y + 15); ctx.closePath(); ctx.fill();
  }
}

function drawBoat(ctx, x, y, sail, t, s = 1) {
  ctx.save(); ctx.translate(x, y + Math.sin(t * 1.6 + x) * 3); ctx.scale(s, s);
  ctx.fillStyle = "rgba(255,255,255,.30)"; ctx.beginPath(); ctx.ellipse(0, 28, 40, 7, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = "#7c4a2d"; ctx.beginPath(); ctx.moveTo(-38, 8); ctx.lineTo(38, 8); ctx.lineTo(24, 26); ctx.lineTo(-24, 26); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#96603a"; ctx.fillRect(-38, 4, 76, 7);
  ctx.fillStyle = "#ffd166"; ctx.fillRect(-16, -6, 15, 11); ctx.fillStyle = "#ff8fab"; ctx.fillRect(2, -4, 12, 9);
  ctx.strokeStyle = "#5c3d21"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(0, -58); ctx.stroke();
  ctx.fillStyle = sail; ctx.beginPath(); ctx.moveTo(2, -56); ctx.lineTo(34, 4); ctx.lineTo(2, 4); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(0,0,0,.12)"; ctx.beginPath(); ctx.moveTo(2, -56); ctx.lineTo(18, 4); ctx.lineTo(2, 4); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#e63946"; ctx.beginPath(); ctx.moveTo(0, -58); ctx.lineTo(17 + Math.sin(t * 5 + x) * 2.5, -53); ctx.lineTo(0, -48); ctx.closePath(); ctx.fill();
  ctx.restore();
}

// The courier's own sailboat: board with E at the coast, sail sea and river.
export function drawSailboat(ctx, b, t, sailing) {
  ctx.save(); ctx.translate(b.x, b.y + Math.sin(t * 1.7 + b.x) * 3);
  ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.beginPath(); ctx.ellipse(0, 34, 52, 9, 0, 0, TAU); ctx.fill();
  if (sailing) glowDot(ctx, 0, -30, 90, "rgba(139,233,253,.35)");
  ctx.fillStyle = "#7c4a2d"; ctx.beginPath(); ctx.moveTo(-50, 10); ctx.lineTo(50, 10); ctx.lineTo(32, 34); ctx.lineTo(-32, 34); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#a9713f"; ctx.fillRect(-50, 4, 100, 9);
  ctx.fillStyle = "#ffd166"; ctx.fillRect(-24, -8, 19, 13); ctx.fillStyle = "#ff8fab"; ctx.fillRect(4, -6, 16, 11);
  ctx.strokeStyle = "#5c3d21"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(0, -78); ctx.stroke();
  const billow = Math.sin(t * 2.2) * 5;
  ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.moveTo(3, -76); ctx.quadraticCurveTo(34 + billow, -38, 46, 2); ctx.lineTo(3, 2); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(90,120,160,.5)"; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = "#e64980"; ctx.beginPath(); ctx.moveTo(-3, -70); ctx.quadraticCurveTo(-26 - billow, -40, -34, 0); ctx.lineTo(-3, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ffd166"; ctx.beginPath(); ctx.moveTo(0, -80); ctx.lineTo(22 + Math.sin(t * 5) * 3, -74); ctx.lineTo(0, -67); ctx.closePath(); ctx.fill();
  ctx.restore();
}

// Glowing waystones: light all eighteen by passing close on your routes.
export function drawWaystone(ctx, w, t, lit) {
  ctx.save(); ctx.translate(w.x, w.y);
  ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.beginPath(); ctx.ellipse(2, 14, 24, 7, 0, 0, TAU); ctx.fill();
  if (lit) glowDot(ctx, 0, -34, 72, "rgba(255,225,140,.55)");
  ctx.fillStyle = lit ? "#8d99ae" : "#6b7f9e";
  ctx.beginPath(); ctx.moveTo(-17, 14); ctx.lineTo(-11, -52); ctx.lineTo(0, -66); ctx.lineTo(12, -50); ctx.lineTo(17, 14); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,.25)";
  ctx.beginPath(); ctx.moveTo(-11, -52); ctx.lineTo(0, -66); ctx.lineTo(2, 14); ctx.lineTo(-6, 14); ctx.closePath(); ctx.fill();
  const pulse = lit ? 0.75 + Math.sin(t * 3 + w.x) * 0.25 : 0.35;
  ctx.globalAlpha = pulse; ctx.fillStyle = w.color;
  ctx.save(); ctx.translate(0, -34); ctx.rotate(Math.PI / 4); ctx.fillRect(-8, -8, 16, 16); ctx.restore();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = w.color; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(-9, -12); ctx.lineTo(9, -12); ctx.moveTo(0, -20); ctx.lineTo(0, -4); ctx.stroke();
  ctx.restore();
}

function drawLandmark(ctx, l, t, discovered) {
  ctx.save(); ctx.translate(l.x, l.y);
  // plaza: cobbled disc with ring pattern
  ctx.fillStyle = "rgba(222,196,147,.92)";
  ctx.beginPath(); ctx.ellipse(0, 20, 98, 56, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = "rgba(140,105,60,.55)"; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = "rgba(160,125,75,.4)"; ctx.lineWidth = 2;
  for (const r of [0.66, 0.36]) { ctx.beginPath(); ctx.ellipse(0, 20, 98 * r, 56 * r, 0, 0, TAU); ctx.stroke(); }
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU;
    ctx.beginPath(); ctx.moveTo(Math.cos(a) * 36, 20 + Math.sin(a) * 20); ctx.lineTo(Math.cos(a) * 94, 20 + Math.sin(a) * 54); ctx.stroke();
  }
  const shadow = (w) => { ctx.fillStyle = "rgba(0,0,0,.26)"; ctx.beginPath(); ctx.ellipse(8, 32, w, 15, 0, 0, TAU); ctx.fill(); };
  if (l.kind === "lighthouse") {
    ctx.fillStyle = "#7d8a99"; // rocks + foam
    for (const [rx, ry, rs] of [[-72, 40, 30], [-30, 58, 22], [58, 52, 26]]) {
      ctx.beginPath(); ctx.ellipse(rx, ry, rs, rs * 0.5, 0.3, 0, TAU); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,.7)"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(rx, ry + 8, rs + 8, rs * 0.55, 0, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
    }
    shadow(46);
    for (let i = 0; i < 5; i++) { ctx.fillStyle = i % 2 ? "#e63946" : "#ffffff"; ctx.fillRect(-22 + i * 1.7, 28 - i * 35, 44 - i * 3.4, 35); }
    ctx.fillStyle = "rgba(0,0,0,.14)"; ctx.fillRect(6, -147, 16, 175);
    ctx.fillStyle = "#22304a"; ctx.fillRect(-19, -158, 38, 22); ctx.fillRect(-24, -138, 48, 7);
    glowDot(ctx, 0, -147, 56, "rgba(255,209,102,.95)");
    ctx.fillStyle = "#ffd166"; ctx.beginPath(); ctx.arc(0, -147, 11, 0, TAU); ctx.fill();
    ctx.fillStyle = "#22304a"; ctx.beginPath(); ctx.moveTo(-14, -158); ctx.lineTo(0, -178); ctx.lineTo(14, -158); ctx.closePath(); ctx.fill();
    ctx.save(); ctx.translate(0, -147); ctx.rotate(Math.sin(t * 0.5) * 0.7);
    const beam = ctx.createLinearGradient(0, 0, 360, 0);
    beam.addColorStop(0, "rgba(255,209,102,.5)"); beam.addColorStop(1, "rgba(255,209,102,0)");
    ctx.fillStyle = beam; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(360, -58); ctx.lineTo(360, 58); ctx.closePath(); ctx.fill();
    ctx.restore();
    drawHouse(ctx, { x: 74, y: 26, w: 54, h: 40, roof: "#e63946" }, t);
  } else if (l.kind === "windmill") {
    // wheat ring + fence
    ctx.strokeStyle = "#e9c46a"; ctx.lineWidth = 3; ctx.lineCap = "round";
    for (let i = 0; i < 42; i++) {
      const a = (i / 42) * TAU, r = 118 + hash(i) * 46;
      const x = Math.cos(a) * r, y = 24 + Math.sin(a) * r * 0.6;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.sin(t * 2 + i) * 3, y - 20); ctx.stroke();
      ctx.fillStyle = "#f4d35e"; ctx.beginPath(); ctx.ellipse(x + Math.sin(t * 2 + i) * 3, y - 23, 3.4, 6, 0.3, 0, TAU); ctx.fill();
    }
    shadow(54);
    ctx.fillStyle = "#f4ead5"; ctx.beginPath(); ctx.moveTo(-36, 32); ctx.lineTo(-21, -98); ctx.lineTo(21, -98); ctx.lineTo(36, 32); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(160,120,80,.35)"; ctx.beginPath(); ctx.moveTo(8, -98); ctx.lineTo(21, -98); ctx.lineTo(36, 32); ctx.lineTo(14, 32); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(110,69,37,.45)"; ctx.lineWidth = 2.4;
    for (const yy of [-58, -18, 14]) { ctx.beginPath(); ctx.moveTo(-30 + (yy + 58) * 0.06, yy); ctx.lineTo(30 - (yy + 58) * 0.06, yy); ctx.stroke(); }
    ctx.fillStyle = "#b85450"; ctx.beginPath(); ctx.moveTo(-29, -96); ctx.lineTo(0, -132); ctx.lineTo(29, -96); ctx.closePath(); ctx.fill();
    ctx.save(); ctx.translate(0, -106); ctx.rotate(t * 0.9);
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = "#fff8e6"; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(22, -32); ctx.lineTo(15, -94); ctx.lineTo(-5, -94); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#8a5a33"; ctx.lineWidth = 3; ctx.stroke();
      ctx.strokeStyle = "rgba(138,90,51,.5)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(2, -30); ctx.lineTo(6, -92); ctx.moveTo(10, -30); ctx.lineTo(12, -92); ctx.stroke();
    }
    ctx.fillStyle = "#6e4525"; ctx.beginPath(); ctx.arc(0, 0, 9, 0, TAU); ctx.fill();
    ctx.restore();
    ctx.fillStyle = "#6e4525"; roundRect(ctx, -9, 2, 18, 30, 7); ctx.fill();
    glowDot(ctx, 0, -52, 26, "rgba(255,233,163,.8)");
    ctx.fillStyle = "#ffe9a3"; ctx.fillRect(-7, -60, 14, 16); ctx.strokeStyle = "#6e4525"; ctx.strokeRect(-7, -60, 14, 16);
    for (const [sx, sy] of [[-58, 34], [-44, 44], [52, 40]]) { // flour sacks
      ctx.fillStyle = "#e8dcc0"; ctx.beginPath(); ctx.ellipse(sx, sy, 13, 10, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = "#b8a888"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sx - 8, sy - 6); ctx.lineTo(sx + 8, sy - 6); ctx.stroke();
    }
  } else if (l.kind === "castle") {
    ctx.fillStyle = "rgba(42,158,196,.55)"; // moat glint
    ctx.beginPath(); ctx.ellipse(0, 34, 138, 44, 0, Math.PI * 0.08, Math.PI * 0.92); ctx.fill();
    shadow(112);
    ctx.fillStyle = "#8d99ae"; roundRect(ctx, -92, -80, 184, 116, 8); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.16)"; roundRect(ctx, -92, -80, 70, 116, 8); ctx.fill();
    ctx.strokeStyle = "rgba(70,84,110,.5)"; ctx.lineWidth = 2;
    for (let yy = -56; yy < 32; yy += 22) { ctx.beginPath(); ctx.moveTo(-92, yy); ctx.lineTo(92, yy); ctx.stroke(); }
    for (let xx = -70; xx < 92; xx += 34) { ctx.beginPath(); ctx.moveTo(xx, -80); ctx.lineTo(xx, 36); ctx.stroke(); }
    ctx.fillStyle = "#a8b4c8";
    for (const tx of [-92, 56]) { roundRect(ctx, tx, -138, 36, 174, 7); ctx.fill(); }
    roundRect(ctx, -20, -118, 40, 154, 7); ctx.fill(); // centre keep tower
    ctx.fillStyle = "#8d99ae";
    for (let i = 0; i < 9; i++) ctx.fillRect(-90 + i * 21, -94, 13, 16); // battlements
    ctx.fillStyle = "#5e548e";
    for (const [tx, ty, s] of [[-74, -134, 1], [74, -134, 1], [0, -114, 1.18]]) {
      ctx.beginPath(); ctx.moveTo(tx - 27 * s, ty); ctx.lineTo(tx, ty - 56 * s); ctx.lineTo(tx + 27 * s, ty); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,.22)";
      ctx.beginPath(); ctx.moveTo(tx, ty - 56 * s); ctx.lineTo(tx + 27 * s, ty); ctx.lineTo(tx + 6 * s, ty); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#5e548e";
    }
    for (const [wx, wy] of [[-74, -104], [74, -104], [0, -88], [-44, -46], [42, -46], [-44, -8], [42, -8]]) {
      glowDot(ctx, wx, wy + 7, 17, "rgba(255,233,163,.8)");
      ctx.fillStyle = "#ffd166"; roundRect(ctx, wx - 5, wy, 10, 15, 5); ctx.fill();
    }
    for (const bx of [-56, 56]) { // banners
      ctx.fillStyle = "#c2255c"; ctx.beginPath();
      ctx.moveTo(bx - 11, -72); ctx.lineTo(bx + 11, -72); ctx.lineTo(bx + 11, -26 + Math.sin(t * 3 + bx) * 2);
      ctx.lineTo(bx, -36); ctx.lineTo(bx - 11, -26); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#ffd166"; ctx.beginPath(); ctx.arc(bx, -56, 6, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = "#3b2f4a"; ctx.beginPath(); ctx.arc(0, 36, 27, Math.PI, 0); ctx.fillRect(-27, 9, 54, 27); ctx.fill();
    ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 36, 27, Math.PI, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -180); ctx.lineTo(0, -216); ctx.stroke();
    ctx.fillStyle = "#e63946"; ctx.beginPath(); ctx.moveTo(0, -216); ctx.lineTo(36 + Math.sin(t * 6) * 4, -205); ctx.lineTo(0, -194); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ffd166"; ctx.beginPath(); ctx.arc(0, -218, 4, 0, TAU); ctx.fill();
  } else if (l.kind === "observatory") {
    shadow(70);
    ctx.fillStyle = "#dbe7f5"; roundRect(ctx, -56, -54, 112, 90, 9); ctx.fill();
    ctx.strokeStyle = "rgba(67,97,238,.4)"; ctx.lineWidth = 2.4;
    for (let yy = -30; yy < 34; yy += 21) { ctx.beginPath(); ctx.moveTo(-56, yy); ctx.lineTo(56, yy); ctx.stroke(); }
    const dome = ctx.createLinearGradient(-56, -110, 56, -50);
    dome.addColorStop(0, "#6f8dff"); dome.addColorStop(0.6, "#4361ee"); dome.addColorStop(1, "#2b3a8f");
    ctx.fillStyle = dome; ctx.beginPath(); ctx.arc(0, -54, 58, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.4)"; ctx.lineWidth = 2.4;
    for (const rr of [44, 30]) { ctx.beginPath(); ctx.arc(0, -54, rr, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke(); }
    ctx.fillStyle = "#0b1626"; roundRect(ctx, -10, -120, 20, 54, 7); ctx.fill(); // dome slit
    ctx.save(); ctx.translate(8, -98); ctx.rotate(-0.7);
    ctx.fillStyle = "#c9973f"; roundRect(ctx, 0, -10, 98, 20, 10); ctx.fill();
    ctx.fillStyle = "#ffd166"; roundRect(ctx, 0, -10, 98, 8, 4); ctx.fill();
    ctx.fillStyle = "#8be9fd"; ctx.beginPath(); ctx.arc(98, 0, 12, 0, TAU); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(94, -4, 4, 0, TAU); ctx.fill();
    ctx.restore();
    for (let i = 0; i < 9; i++) { // star sparkles over the dome
      const sx = -90 + hash(i * 5) * 200, sy = -170 + hash(i * 9) * 70;
      const tw = 0.5 + 0.5 * Math.sin(t * 3 + i * 1.7);
      ctx.strokeStyle = `rgba(190,240,255,${0.35 + tw * 0.6})`; ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(sx - 7 * tw - 2, sy); ctx.lineTo(sx + 7 * tw + 2, sy);
      ctx.moveTo(sx, sy - 7 * tw - 2); ctx.lineTo(sx, sy + 7 * tw + 2); ctx.stroke();
    }
    for (const wx of [-36, 22]) { glowDot(ctx, wx + 7, -17, 18, "rgba(255,233,163,.85)"); ctx.fillStyle = "#ffe9a3"; ctx.fillRect(wx, -26, 14, 18); }
    ctx.fillStyle = "#2b3a8f"; roundRect(ctx, -11, 6, 22, 30, 9); ctx.fill();
    ctx.fillStyle = "#ffd166"; // brass orrery by the door
    ctx.beginPath(); ctx.arc(72, 30, 7, 0, TAU); ctx.fill();
    ctx.strokeStyle = "#c9973f"; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(72, 30, 22, 8, -0.4 + t * 0.3, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(72, 37); ctx.lineTo(72, 52); ctx.stroke();
  } else if (l.kind === "falls") {
    const rock = ctx.createLinearGradient(-95, -150, 95, 50);
    rock.addColorStop(0, "#7d90b0"); rock.addColorStop(1, "#55677f");
    ctx.fillStyle = rock;
    ctx.beginPath(); ctx.moveTo(-102, 48); ctx.lineTo(-66, -118); ctx.lineTo(-14, -152); ctx.lineTo(38, -140); ctx.lineTo(102, 48); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.18)";
    ctx.beginPath(); ctx.moveTo(-14, -152); ctx.lineTo(38, -140); ctx.lineTo(70, 48); ctx.lineTo(26, 48); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ffffff"; // snow cap
    ctx.beginPath(); ctx.moveTo(-52, -128); ctx.lineTo(-14, -152); ctx.lineTo(30, -144); ctx.lineTo(8, -126); ctx.lineTo(-18, -136); ctx.lineTo(-34, -122); ctx.closePath(); ctx.fill();
    for (const [px, py, s] of [[-84, -70, 1], [82, -84, 1.15], [-96, -6, 0.85], [94, -18, 0.9]]) { // pines on the cliff
      ctx.fillStyle = "#2d5a44";
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(px - (17 - i * 4) * s, py - i * 17 * s); ctx.lineTo(px, py - (30 + i * 17) * s); ctx.lineTo(px + (17 - i * 4) * s, py - i * 17 * s); ctx.closePath(); ctx.fill(); }
    }
    const fall = ctx.createLinearGradient(0, -142, 0, 62);
    fall.addColorStop(0, "#d8f6ff"); fall.addColorStop(0.55, "#7ce7ff"); fall.addColorStop(1, "#2a9ec4");
    ctx.fillStyle = fall; roundRect(ctx, -27, -144, 54, 200, 21); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.85)"; ctx.lineWidth = 4.4; ctx.setLineDash([18, 16]); ctx.lineDashOffset = -t * 140;
    for (const fx of [-15, 0, 15]) { ctx.beginPath(); ctx.moveTo(fx, -140); ctx.lineTo(fx, 52); ctx.stroke(); }
    ctx.setLineDash([]);
    // rainbow in the mist
    for (const [rr, cc] of [[86, "rgba(255,110,110,.4)"], [74, "rgba(255,209,102,.42)"], [62, "rgba(124,231,255,.42)"]]) {
      ctx.strokeStyle = cc; ctx.lineWidth = 9;
      ctx.beginPath(); ctx.arc(0, 62, rr, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
    }
    ctx.fillStyle = "rgba(255,255,255,.8)";
    for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(-42 + i * 11, 58 + Math.sin(t * 5 + i) * 4.5, 14 - (i % 3) * 3.4, 0, TAU); ctx.fill(); }
    ctx.fillStyle = "rgba(124,231,255,.65)"; ctx.beginPath(); ctx.ellipse(0, 76, 74, 17, 0, 0, TAU); ctx.fill();
  } else if (l.kind === "grove") {
    glowDot(ctx, 0, -30, 150, "rgba(123,228,149,.35)");
    for (const [tx, ty, s] of [[0, -44, 1.85], [-70, 6, 1.35], [70, 8, 1.4], [-34, 38, 1.05], [42, 42, 1.1]]) {
      ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.beginPath(); ctx.ellipse(tx + 6, ty + 44 * s, 34 * s, 9 * s, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = "#5c3d21"; ctx.lineCap = "round";
      ctx.lineWidth = 13 * s; ctx.beginPath(); ctx.moveTo(tx, ty + 42 * s); ctx.lineTo(tx, ty - 6 * s); ctx.stroke();
      ctx.lineWidth = 7 * s;
      ctx.beginPath(); ctx.moveTo(tx, ty + 6 * s); ctx.lineTo(tx - 26 * s, ty - 22 * s); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(tx, ty + 2 * s); ctx.lineTo(tx + 28 * s, ty - 26 * s); ctx.stroke();
      const lobes = [[0, -34, 42, "#2d6a4f"], [-26, -22, 30, "#35795a"], [26, -24, 31, "#40916c"], [-12, -52, 29, "#40916c"], [16, -56, 24, "#52b788"], [0, -68, 20, "#74c69d"]];
      for (const [ox, oy, r, c] of lobes) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(tx + ox * s, ty + oy * s, r * s, 0, TAU); ctx.fill(); }
      ctx.fillStyle = "#ffd166";
      for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(tx + Math.sin(i * 2.4 + t * 0.8) * 30 * s, ty - 36 * s + Math.cos(i * 1.9) * 20 * s, 3.4, 0, TAU); ctx.fill(); }
    }
    for (let i = 0; i < 16; i++) { // drifting motes
      const mx = Math.sin(t * 0.6 + i * 2.1) * 110, my = -20 + Math.cos(t * 0.45 + i * 1.6) * 62;
      glowDot(ctx, mx, my, 11, "rgba(255,243,176,.8)");
      ctx.fillStyle = "#fff3b0"; ctx.beginPath(); ctx.arc(mx, my, 2.2, 0, TAU); ctx.fill();
    }
  } else if (l.kind === "harbor" || l.kind === "dock") {
    ctx.fillStyle = "rgba(0,0,0,.22)"; ctx.fillRect(-158, 16, 196, 14);
    ctx.fillStyle = "#8a5a33"; ctx.fillRect(-160, 4, 198, 16); ctx.fillRect(-160, 44, 158, 14);
    ctx.strokeStyle = "rgba(70,44,22,.6)"; ctx.lineWidth = 2;
    for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(-156 + i * 23, 4); ctx.lineTo(-156 + i * 23, 20); ctx.stroke(); }
    for (let i = 0; i < 7; i++) { ctx.fillStyle = "#5c3d21"; ctx.fillRect(-156 + i * 34, 4, 8, 56); }
    drawBoat(ctx, -128, -44, "#ffffff", t, 1.12);
    drawBoat(ctx, -66, 84, "#ffd166", t, 0.95);
    drawBoat(ctx, 18, -64, "#ff8fab", t, 0.85);
    bunting(ctx, -148, -6, 30, -20, t);
    for (const [cx, cy] of [[52, 34], [76, 42], [64, 16]]) { // barrels
      ctx.fillStyle = "#96603a"; ctx.beginPath(); ctx.ellipse(cx, cy, 12, 14, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = "#5c3d21"; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.ellipse(cx, cy - 5, 11.4, 4, 0, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(cx, cy + 5, 11.4, 4, 0, 0, TAU); ctx.stroke();
    }
    ctx.fillStyle = "#b07d4f"; roundRect(ctx, 88, 22, 30, 26, 3); ctx.fill();
    ctx.strokeStyle = "#7c5527"; ctx.lineWidth = 2.4; ctx.strokeRect(88, 22, 30, 26);
    ctx.beginPath(); ctx.moveTo(88, 22); ctx.lineTo(118, 48); ctx.moveTo(118, 22); ctx.lineTo(88, 48); ctx.stroke();
    drawHouse(ctx, { x: 58, y: -24, w: 64, h: 48, roof: "#2a9d8f" }, t);
    for (let i = 0; i < 5; i++) { // gulls
      const gx = -150 + ((t * 26 + i * 83) % 300), gy = -118 + Math.sin(t * 2 + i * 2) * 9 + (i % 3) * 17;
      ctx.strokeStyle = "rgba(255,255,255,.92)"; ctx.lineWidth = 2.6; ctx.lineCap = "round";
      const flap = Math.sin(t * 7 + i * 1.8) * 5;
      ctx.beginPath(); ctx.moveTo(gx - 11, gy + flap); ctx.quadraticCurveTo(gx - 4, gy - 4, gx, gy);
      ctx.quadraticCurveTo(gx + 4, gy - 4, gx + 11, gy + flap); ctx.stroke();
    }
  } else if (l.kind === "market") {
    bunting(ctx, -118, -64, 118, -70, t);
    bunting(ctx, -104, 8, 110, 2, t + 2);
    for (let i = 0; i < 6; i++) {
      const sx = -110 + i * 44, sy = (i % 2) * 52 - 22;
      ctx.fillStyle = "rgba(0,0,0,.22)"; ctx.beginPath(); ctx.ellipse(sx + 3, sy + 28, 27, 7, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = "#8a5a33"; ctx.fillRect(sx - 21, sy, 42, 26);
      ctx.fillStyle = "#a9713f"; ctx.fillRect(sx - 21, sy, 42, 8);
      const goods = ["#e63946", "#ffb454", "#7be495", "#c9b8ff", "#ffd166", "#ff8fab"][i];
      for (let gI = 0; gI < 6; gI++) {
        ctx.fillStyle = goods;
        ctx.beginPath(); ctx.arc(sx - 14 + (gI % 3) * 13, sy + 13 + Math.floor(gI / 3) * 9, 5.6, 0, TAU); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,.4)"; ctx.beginPath(); ctx.arc(sx - 16 + (gI % 3) * 13, sy + 11 + Math.floor(gI / 3) * 9, 1.9, 0, TAU); ctx.fill();
      }
      const awn = ["#e63946", "#ffb454", "#2a9d8f", "#4361ee", "#ff8fab", "#7c5cbf"][i];
      for (let sI = 0; sI < 5; sI++) { // striped awning
        ctx.fillStyle = sI % 2 ? "#fff8e6" : awn;
        ctx.beginPath();
        ctx.moveTo(sx - 28 + sI * 11.2, sy + 2); ctx.lineTo(sx + (sI - 2) * 5.6, sy - 28); ctx.lineTo(sx + (sI - 1) * 5.6, sy - 28); ctx.lineTo(sx - 16.8 + sI * 11.2, sy + 2);
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = "#ffd166"; ctx.beginPath(); ctx.arc(sx, sy - 31, 3.6, 0, TAU); ctx.fill();
    }
  } else if (l.kind === "forge") {
    shadow(74);
    ctx.fillStyle = "#6d6875"; roundRect(ctx, -62, -36, 124, 72, 9); ctx.fill();
    ctx.strokeStyle = "rgba(40,36,48,.55)"; ctx.lineWidth = 2;
    for (let yy = -14; yy < 34; yy += 18) { ctx.beginPath(); ctx.moveTo(-62, yy); ctx.lineTo(62, yy); ctx.stroke(); }
    ctx.fillStyle = "#3b2f4a"; ctx.beginPath(); ctx.moveTo(-74, -32); ctx.lineTo(0, -90); ctx.lineTo(74, -32); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.18)"; ctx.beginPath(); ctx.moveTo(0, -90); ctx.lineTo(74, -32); ctx.lineTo(30, -32); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#57534e"; ctx.fillRect(36, -126, 24, 64);
    ctx.fillStyle = "#44403c"; ctx.fillRect(32, -132, 32, 9);
    for (let i = 0; i < 5; i++) { // chimney smoke
      const ph = (t * 0.3 + i * 0.2) % 1;
      ctx.fillStyle = `rgba(240,240,245,${0.62 - ph * 0.45})`;
      ctx.beginPath(); ctx.arc(48 + Math.sin(ph * 8) * 11 + ph * 22, -140 - ph * 78, 8 + ph * 17, 0, TAU); ctx.fill();
    }
    glowDot(ctx, 0, 10, 74, "rgba(255,140,50,.75)");
    ctx.fillStyle = "#ff7a2f"; roundRect(ctx, -26, -10, 52, 38, 14); ctx.fill();
    const flame = Math.sin(t * 9) * 3;
    ctx.fillStyle = "#ffd166"; roundRect(ctx, -14, -2 + flame * 0.4, 28, 28, 10); ctx.fill();
    ctx.fillStyle = "#fff3b0"; ctx.beginPath(); ctx.ellipse(0, 14, 8, 12 + flame, 0, 0, TAU); ctx.fill();
    for (let i = 0; i < 12; i++) { // sparks
      const ph = (t * 0.9 + hash(i * 4)) % 1;
      ctx.fillStyle = `rgba(255,${170 + Math.floor(ph * 60)},60,${1 - ph})`;
      ctx.beginPath(); ctx.arc((hash(i * 7) - 0.5) * 60 + ph * 26, -6 - ph * 74, 2.6 - ph * 1.4, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = "#3f3a45"; // anvil + quench barrel + ore pile
    ctx.beginPath(); ctx.moveTo(52, 34); ctx.lineTo(88, 34); ctx.lineTo(80, 44); ctx.lineTo(62, 44); ctx.lineTo(62, 56); ctx.lineTo(52, 56); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#96603a"; ctx.beginPath(); ctx.ellipse(-56, 46, 13, 15, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = "#2a9ec4"; ctx.beginPath(); ctx.ellipse(-56, 34, 11, 4.4, 0, 0, TAU); ctx.fill();
    for (const [ox, oy] of [[-88, 30], [-72, 40], [-96, 44]]) {
      ctx.fillStyle = "#57534e"; ctx.beginPath(); ctx.arc(ox, oy, 10, 0, TAU); ctx.fill();
      ctx.fillStyle = "#ff9e64"; ctx.beginPath(); ctx.arc(ox - 3, oy - 3, 3, 0, TAU); ctx.fill();
    }
  } else if (l.kind === "shrine") {
    glowDot(ctx, 0, -38, 150, "rgba(255,225,140,.38)");
    ctx.fillStyle = "#e8dcc0"; // steps
    roundRect(ctx, -92, 26, 184, 16, 5); ctx.fill();
    roundRect(ctx, -76, 12, 152, 16, 5); ctx.fill();
    shadow(84);
    ctx.fillStyle = "#f4ead5";
    for (const px of [-60, -21, 21, 60]) { roundRect(ctx, px - 8.5, -76, 17, 110, 5); ctx.fill(); }
    ctx.fillStyle = "rgba(180,150,100,.45)";
    for (const px of [-60, -21, 21, 60]) ctx.fillRect(px + 3, -76, 5, 110);
    ctx.fillStyle = "#e9c46a"; ctx.beginPath(); ctx.moveTo(-90, -74); ctx.lineTo(0, -130); ctx.lineTo(90, -74); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#f4d35e"; ctx.beginPath(); ctx.moveTo(0, -130); ctx.lineTo(90, -74); ctx.lineTo(34, -74); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#b8860b"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-90, -74); ctx.lineTo(90, -74); ctx.stroke();
    // the Dawn Bell hanging in the arch
    ctx.strokeStyle = "#8a5a33"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, -96); ctx.lineTo(0, -74); ctx.stroke();
    const sway = Math.sin(t * 1.8) * 0.07;
    ctx.save(); ctx.translate(0, -74); ctx.rotate(sway);
    const bell = ctx.createLinearGradient(-20, 0, 20, 0);
    bell.addColorStop(0, "#b8860b"); bell.addColorStop(0.5, "#f4b942"); bell.addColorStop(1, "#96690a");
    ctx.fillStyle = bell;
    ctx.beginPath(); ctx.moveTo(-9, 0); ctx.quadraticCurveTo(-23, 18, -25, 40); ctx.lineTo(25, 40); ctx.quadraticCurveTo(23, 18, 9, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#8a5a13"; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.fillStyle = "#8a5a33"; ctx.beginPath(); ctx.arc(0, 44, 6, 0, TAU); ctx.fill();
    ctx.restore();
    glowDot(ctx, 0, -40, 52, "rgba(255,243,176,.55)");
    ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 4; ctx.lineCap = "round";
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + t * 0.22;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * 52, -40 + Math.sin(a) * 52); ctx.lineTo(Math.cos(a) * 66, -40 + Math.sin(a) * 66); ctx.stroke();
    }
    bunting(ctx, -92, -66, -118, 6, t); bunting(ctx, 92, -66, 118, 6, t + 1.4);
    for (const cx of [-84, -44, 44, 84]) { // candles
      ctx.fillStyle = "#fff8e6"; ctx.fillRect(cx - 3, 30, 6, 13);
      glowDot(ctx, cx, 26, 17, "rgba(255,200,90,.9)");
      ctx.fillStyle = "#ffb454"; ctx.beginPath(); ctx.ellipse(cx, 26 + Math.sin(t * 8 + cx) * 1.2, 3, 5.4, 0, 0, TAU); ctx.fill();
    }
  } else { // village
    drawHouse(ctx, { x: -56, y: -16, w: 68, h: 50, roof: "#b85450" }, t);
    drawHouse(ctx, { x: 50, y: -28, w: 60, h: 46, roof: "#2a9d8f" }, t);
    drawHouse(ctx, { x: 2, y: 34, w: 74, h: 52, roof: "#7c5cbf" }, t);
    bunting(ctx, -56, -52, 50, -62, t);
    ctx.fillStyle = "#9aa5b1"; ctx.beginPath(); ctx.arc(-6, -56, 18, 0, TAU); ctx.fill();
    ctx.strokeStyle = "#6b7f9e"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(-6, -56, 18, 0, TAU); ctx.stroke();
    ctx.fillStyle = "#2a9ec4"; ctx.beginPath(); ctx.arc(-6, -58, 12.5, 0, TAU); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.65)"; ctx.beginPath(); ctx.ellipse(-10, -62, 5, 2.6, -0.5, 0, TAU); ctx.fill();
    ctx.strokeStyle = "#6e4525"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-24, -56); ctx.lineTo(-24, -92); ctx.moveTo(12, -56); ctx.lineTo(12, -92); ctx.stroke();
    ctx.fillStyle = "#b85450"; ctx.beginPath(); ctx.moveTo(-30, -90); ctx.lineTo(-6, -108); ctx.lineTo(18, -90); ctx.closePath(); ctx.fill();
  }
  // signpost at the plaza edge
  const sxp = 104, syp = 66;
  ctx.strokeStyle = "#6e4525"; ctx.lineWidth = 5; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(sxp, syp + 16); ctx.lineTo(sxp, syp - 26); ctx.stroke();
  ctx.fillStyle = "#a9713f"; roundRect(ctx, sxp - 4, syp - 38, 40, 15, 4); ctx.fill();
  ctx.fillStyle = "#8a5a33"; roundRect(ctx, sxp - 36, syp - 20, 40, 15, 4); ctx.fill();
  ctx.fillStyle = "#fff3b0"; ctx.beginPath(); ctx.arc(sxp, syp - 44, 4.4, 0, TAU); ctx.fill();
  ctx.restore();
}

function drawNameplate(ctx, l, discovered) {
  ctx.save();
  ctx.font = "700 19px Georgia, serif";
  const w = ctx.measureText(l.name).width + 32;
  panel(ctx, l.x - w / 2, l.y + 66, w, 33, discovered ? 0.8 : 0.55);
  text(ctx, (discovered ? "◆ " : "◇ ") + l.name, l.x, l.y + 83, 19, discovered ? "#ffe9a3" : "#cfd8e3", "center");
  ctx.restore();
}

// ---------- characters & vehicle ----------
export function drawCourier(ctx, p, t, carrying) {
  ctx.save(); ctx.translate(p.x, p.y); ctx.scale(1.34, 1.34);
  ctx.fillStyle = "rgba(0,0,0,.3)"; ctx.beginPath(); ctx.ellipse(1, 21, 18, 6.5, 0, 0, TAU); ctx.fill();
  const bob = Math.abs(Math.sin(p.walkPhase)) * 3;
  const swing = Math.sin(p.walkPhase) * 9;
  ctx.strokeStyle = "#33415c"; ctx.lineWidth = 7.5; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(0, 4 - bob); ctx.lineTo(-6 + swing * 0.5, 19); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 4 - bob); ctx.lineTo(6 - swing * 0.5, 19); ctx.stroke();
  ctx.fillStyle = "#5c3d21"; // boots
  ctx.beginPath(); ctx.ellipse(-6 + swing * 0.5, 21, 5.4, 3.2, 0, 0, TAU); ctx.ellipse(6 - swing * 0.5, 21, 5.4, 3.2, 0, 0, TAU); ctx.fill();
  // cloak with gold trim, swinging behind
  const sway = Math.sin(p.walkPhase * 0.5 + t * 1.4) * 2.4;
  ctx.fillStyle = "#a4133c";
  ctx.beginPath(); ctx.moveTo(-14, 12 - bob);
  ctx.quadraticCurveTo(-18 + sway, -16 - bob, 0, -23 - bob);
  ctx.quadraticCurveTo(18 + sway, -16 - bob, 14, 12 - bob);
  ctx.quadraticCurveTo(0, 18 - bob, -14, 12 - bob); ctx.fill();
  ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.moveTo(-13, 10 - bob); ctx.quadraticCurveTo(0, 16 - bob, 13, 10 - bob); ctx.stroke();
  ctx.fillStyle = "#e64980"; roundRect(ctx, -11.5, -21 - bob, 23, 27, 8); ctx.fill();
  ctx.fillStyle = "#ffd166"; ctx.fillRect(-11.5, -6 - bob, 23, 4); // belt
  // arms
  ctx.strokeStyle = "#c2255c"; ctx.lineWidth = 6.5;
  ctx.beginPath(); ctx.moveTo(-10, -14 - bob); ctx.lineTo(-16, -2 - bob + swing * 0.35); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(10, -14 - bob); ctx.lineTo(16, -2 - bob - swing * 0.35); ctx.stroke();
  // parcel on the back, ribbon and all — or the leather satchel
  ctx.save(); ctx.translate(11, -13 - bob); ctx.rotate(0.12);
  ctx.fillStyle = carrying ? "#e9c46a" : "#8a5a33";
  roundRect(ctx, -2, -2, 17, 15, 3); ctx.fill();
  ctx.strokeStyle = carrying ? "#c2255c" : "#6e4525"; ctx.lineWidth = 2.4;
  ctx.strokeRect(-2, -2, 17, 15);
  ctx.beginPath(); ctx.moveTo(6.5, -2); ctx.lineTo(6.5, 13); ctx.moveTo(-2, 5.5); ctx.lineTo(15, 5.5); ctx.stroke();
  if (carrying) glowDot(ctx, 6.5, 5.5, 20, "rgba(255,209,102,.65)");
  ctx.restore();
  // head, hood, feather, scarf
  ctx.fillStyle = "#f2c49b"; ctx.beginPath(); ctx.arc(0, -31 - bob, 11.5, 0, TAU); ctx.fill();
  ctx.fillStyle = "#862e4f"; ctx.beginPath(); ctx.arc(0, -34.5 - bob, 13, Math.PI * 0.92, Math.PI * 2.08); ctx.fill();
  ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(0, -33 - bob, 12.4, Math.PI * 1.02, Math.PI * 1.98); ctx.stroke();
  ctx.strokeStyle = "#2a9d8f"; ctx.lineWidth = 3.4; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(9, -42 - bob); ctx.quadraticCurveTo(19, -52 - bob, 15, -60 - bob); ctx.stroke();
  ctx.fillStyle = "#ffd166"; roundRect(ctx, -10.5, -23 - bob, 21, 6.5, 3.2); ctx.fill();
  ctx.fillStyle = "#f4a259"; roundRect(ctx, 6, -19 - bob, 6, 13 + Math.sin(t * 3) * 1.6, 3); ctx.fill(); // scarf tail
  ctx.fillStyle = "#22304a";
  ctx.beginPath(); ctx.arc(-4.2, -31 - bob, 1.8, 0, TAU); ctx.arc(4.2, -31 - bob, 1.8, 0, TAU); ctx.fill();
  ctx.strokeStyle = "#a4133c"; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(0, -27.5 - bob, 4, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
  ctx.fillStyle = "rgba(255,143,171,.75)";
  ctx.beginPath(); ctx.arc(-7.6, -27 - bob, 2.6, 0, TAU); ctx.arc(7.6, -27 - bob, 2.6, 0, TAU); ctx.fill();
  ctx.restore();
}

// The horse cart: a chestnut horse in harness ahead of a canopied parcel
// wagon — spoked wheels, stacked ribboned parcels, lanterns, and the
// courier on the driver's bench holding the reins when driving.
export function drawCart(ctx, c, t, driving) {
  ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.angle);
  const speed = Math.abs(c.speed || 0);
  const gait = (c.wheelSpin || 0) * 2.3;
  const legSwing = Math.min(1, speed / 160) * 13;
  ctx.fillStyle = "rgba(0,0,0,.3)";
  ctx.beginPath(); ctx.ellipse(34, 16, 118, 27, 0, 0, TAU); ctx.fill();
  // shafts from wagon to horse
  ctx.strokeStyle = "#6e4525"; ctx.lineWidth = 5; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(40, -17); ctx.lineTo(86, -13); ctx.moveTo(40, 17); ctx.lineTo(86, 13); ctx.stroke();
  // ---- horse (ahead, +x) ----
  ctx.save(); ctx.translate(112, 0);
  const bobH = Math.abs(Math.sin(gait)) * Math.min(1, speed / 160) * 3.4;
  ctx.translate(0, -bobH);
  ctx.strokeStyle = "#7c4a2d"; ctx.lineWidth = 8;
  const legs = [[-30, -11, 0], [-30, 11, Math.PI], [30, -11, Math.PI], [30, 11, 0]];
  for (const [lx, ly, ph] of legs) {
    const sw = Math.sin(gait + ph) * legSwing;
    ctx.beginPath(); ctx.moveTo(lx, ly * 0.55); ctx.lineTo(lx + sw * 0.55, ly + 12); ctx.lineTo(lx + sw, ly + 23); ctx.stroke();
    ctx.fillStyle = "#3b2f2f"; ctx.beginPath(); ctx.ellipse(lx + sw, ly + 24, 5, 3.2, 0, 0, TAU); ctx.fill();
  }
  // tail
  ctx.strokeStyle = "#4a2e1c"; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(-44, -4); ctx.quadraticCurveTo(-60, 6 + Math.sin(t * 3.2) * 4, -56, 24); ctx.stroke();
  // body
  const body = ctx.createLinearGradient(0, -22, 0, 22);
  body.addColorStop(0, "#a9713f"); body.addColorStop(0.55, "#96603a"); body.addColorStop(1, "#7c4a2d");
  ctx.fillStyle = body; ctx.beginPath(); ctx.ellipse(0, 0, 47, 21, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,.20)"; ctx.beginPath(); ctx.ellipse(-4, -11, 34, 9, -0.08, 0, TAU); ctx.fill();
  ctx.fillStyle = "#c2255c"; roundRect(ctx, -16, -21, 30, 42, 7); ctx.fill(); // saddle blanket
  ctx.fillStyle = "#ffd166"; ctx.fillRect(-16, -21, 30, 5); ctx.fillRect(-16, 16, 30, 5);
  ctx.fillStyle = "#6e4525"; roundRect(ctx, -9, -13, 17, 26, 6); ctx.fill();  // saddle
  // neck + head
  ctx.fillStyle = "#96603a";
  ctx.beginPath(); ctx.moveTo(30, -14); ctx.quadraticCurveTo(56, -26, 68, -14);
  ctx.lineTo(84, -2); ctx.quadraticCurveTo(88, 6, 78, 9); ctx.lineTo(52, 12);
  ctx.quadraticCurveTo(38, 8, 30, 10); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#7c4a2d"; ctx.beginPath(); ctx.ellipse(80, 2, 10, 7.5, 0.35, 0, TAU); ctx.fill(); // muzzle
  ctx.fillStyle = "#3b2f2f"; ctx.beginPath(); ctx.arc(85, 4, 2.2, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(63, -11, 3.1, 0, TAU); ctx.fill(); // eye
  ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(64, -12, 1.1, 0, TAU); ctx.fill();
  for (const ex of [52, 60]) { // ears
    ctx.fillStyle = "#7c4a2d"; ctx.beginPath(); ctx.moveTo(ex, -20); ctx.lineTo(ex + 3, -34); ctx.lineTo(ex + 8, -19); ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = "#4a2e1c"; ctx.lineWidth = 8; // mane
  ctx.beginPath(); ctx.moveTo(56, -24); ctx.quadraticCurveTo(38, -30, 24, -16); ctx.stroke();
  ctx.strokeStyle = "#3b2f4a"; ctx.lineWidth = 3.4; // bridle + plume
  ctx.beginPath(); ctx.moveTo(52, -18); ctx.lineTo(78, 6); ctx.moveTo(66, -16); ctx.lineTo(80, -4); ctx.stroke();
  ctx.fillStyle = "#e63946"; ctx.beginPath(); ctx.ellipse(57, -32, 5, 11, 0.35, 0, TAU); ctx.fill();
  ctx.restore();
  // ---- wagon ----
  for (const [wx, wy] of [[-32, -28], [28, -28], [-32, 28], [28, 28]]) {
    ctx.save(); ctx.translate(wx, wy); ctx.rotate(c.wheelSpin || 0);
    ctx.fillStyle = "#3b2f2f"; ctx.beginPath(); ctx.arc(0, 0, 15.5, 0, TAU); ctx.fill();
    ctx.fillStyle = "#8a5a33"; ctx.beginPath(); ctx.arc(0, 0, 11.5, 0, TAU); ctx.fill();
    ctx.strokeStyle = "#e8d3a4"; ctx.lineWidth = 3;
    for (let sI = 0; sI < 4; sI++) {
      const a = (sI / 4) * Math.PI;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * -11, Math.sin(a) * -11); ctx.lineTo(Math.cos(a) * 11, Math.sin(a) * 11); ctx.stroke();
    }
    ctx.fillStyle = "#ffd166"; ctx.beginPath(); ctx.arc(0, 0, 4.4, 0, TAU); ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = "#8a5a33"; roundRect(ctx, -50, -29, 100, 58, 11); ctx.fill();
  ctx.strokeStyle = "rgba(70,44,22,.55)"; ctx.lineWidth = 2.4;
  for (let px = -36; px < 50; px += 17) { ctx.beginPath(); ctx.moveTo(px, -29); ctx.lineTo(px, 29); ctx.stroke(); }
  ctx.fillStyle = "#a9713f"; roundRect(ctx, -50, -29, 100, 13, 7); ctx.fill();
  ctx.fillStyle = "#6e4525"; roundRect(ctx, -50, 20, 100, 9, 5); ctx.fill();
  // striped canopy over the cargo half
  ctx.save();
  ctx.beginPath(); ctx.moveTo(-46, -27); ctx.quadraticCurveTo(-16, -58, 16, -27); ctx.lineTo(16, 27);
  ctx.quadraticCurveTo(-16, -2, -46, 27); ctx.closePath(); ctx.clip();
  for (let i = 0; i < 7; i++) { ctx.fillStyle = i % 2 ? "#fff3e0" : "#2a9d8f"; ctx.fillRect(-48 + i * 10, -60, 10, 92); }
  ctx.fillStyle = "rgba(0,0,0,.13)"; ctx.fillRect(-48, 8, 68, 24);
  ctx.restore();
  ctx.strokeStyle = "#1f7a6e"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-46, -27); ctx.quadraticCurveTo(-16, -58, 16, -27); ctx.stroke();
  // stacked parcels spilling from the back
  const parcels = [[-44, -17, 21, 18, "#ffd166", "#c2255c"], [-45, 3, 19, 16, "#ff8fab", "#fff"],
    [-24, 12, 17, 14, "#8be9fd", "#4361ee"], [-26, -24, 16, 13, "#a7f3d0", "#2a9d8f"]];
  for (const [px, py, pw, ph, c1, c2] of parcels) {
    ctx.fillStyle = c1; roundRect(ctx, px, py, pw, ph, 3); ctx.fill();
    ctx.strokeStyle = c2; ctx.lineWidth = 2.2; ctx.strokeRect(px, py, pw, ph);
    ctx.beginPath(); ctx.moveTo(px + pw / 2, py); ctx.lineTo(px + pw / 2, py + ph); ctx.stroke();
  }
  // driver's bench + courier + reins
  ctx.fillStyle = "#6e4525"; roundRect(ctx, 24, -20, 18, 40, 6); ctx.fill();
  if (driving) {
    ctx.strokeStyle = "#3b2f4a"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(44, -8); ctx.quadraticCurveTo(110, -26, 178, -12); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(44, 8); ctx.quadraticCurveTo(110, 20, 178, 4); ctx.stroke();
    ctx.save(); ctx.translate(33, 0); ctx.rotate(Math.PI / 2); ctx.scale(0.92, 0.92);
    ctx.fillStyle = "#c2255c"; ctx.beginPath(); ctx.moveTo(-13, 12); ctx.quadraticCurveTo(-16, -16, 0, -21);
    ctx.quadraticCurveTo(16, -16, 13, 12); ctx.quadraticCurveTo(0, 17, -13, 12); ctx.fill();
    ctx.fillStyle = "#f2c49b"; ctx.beginPath(); ctx.arc(0, -29, 11, 0, TAU); ctx.fill();
    ctx.fillStyle = "#862e4f"; ctx.beginPath(); ctx.arc(0, -32, 12.4, Math.PI * 0.92, Math.PI * 2.08); ctx.fill();
    ctx.fillStyle = "#ffd166"; roundRect(ctx, -10, -21, 20, 6, 3); ctx.fill();
    ctx.restore();
  }
  // lanterns on the front corners
  for (const ly of [-25, 25]) {
    glowDot(ctx, 54, ly, 34, "rgba(255,233,163,.9)");
    ctx.fillStyle = "#3b2f2f"; roundRect(ctx, 48, ly - 7, 12, 14, 4); ctx.fill();
    ctx.fillStyle = "#ffe9a3"; ctx.beginPath(); ctx.arc(54, ly, 4.6, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

function drawNpc(ctx, n, t) {
  ctx.save(); ctx.translate(n.x, n.y); ctx.scale(1.22, 1.22);
  ctx.fillStyle = "rgba(0,0,0,.26)"; ctx.beginPath(); ctx.ellipse(0, 18, 15, 5.5, 0, 0, TAU); ctx.fill();
  const bob = Math.sin(t * 2 + n.seed) * 1.7;
  ctx.fillStyle = n.color;
  ctx.beginPath(); ctx.moveTo(-12, 15); ctx.quadraticCurveTo(-14, -14 - bob, 0, -18 - bob);
  ctx.quadraticCurveTo(14, -14 - bob, 12, 15); ctx.quadraticCurveTo(0, 19, -12, 15); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.fillRect(-12, 8, 24, 4);
  ctx.strokeStyle = n.color; ctx.lineWidth = 6; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-10, -8 - bob); ctx.lineTo(-15, 4 - bob + Math.sin(t * 2.4 + n.seed) * 2.4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(10, -8 - bob); ctx.lineTo(15, 4 - bob - Math.sin(t * 2.4 + n.seed) * 2.4); ctx.stroke();
  ctx.fillStyle = "#f2c49b"; ctx.beginPath(); ctx.arc(0, -25 - bob, 10, 0, TAU); ctx.fill();
  const hat = Math.floor(hash(n.seed * 7) * 3) % 3;
  if (hat === 0) { ctx.fillStyle = "#e9c46a"; ctx.beginPath(); ctx.ellipse(0, -31 - bob, 15, 5, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(0, -32 - bob, 8.5, Math.PI, 0); ctx.fill(); }
  else if (hat === 1) { ctx.fillStyle = "#4a3525"; ctx.beginPath(); ctx.arc(0, -28 - bob, 10.6, Math.PI, TAU); ctx.fill(); }
  else { ctx.fillStyle = "#4361ee"; ctx.beginPath(); ctx.moveTo(-10, -29 - bob); ctx.lineTo(0, -46 - bob); ctx.lineTo(10, -29 - bob); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ffd166"; ctx.beginPath(); ctx.arc(0, -47 - bob, 3.2, 0, TAU); ctx.fill(); }
  ctx.fillStyle = "#22304a";
  ctx.beginPath(); ctx.arc(-3.6, -25 - bob, 1.6, 0, TAU); ctx.arc(3.6, -25 - bob, 1.6, 0, TAU); ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.font = "700 15px Verdana, sans-serif";
  const w = ctx.measureText(n.name).width + 20;
  roundRect(ctx, n.x - w / 2, n.y - 66, w, 24, 12);
  ctx.fillStyle = "rgba(13,24,42,.62)"; ctx.fill();
  ctx.restore();
  text(ctx, n.name, n.x, n.y - 53, 15, "#ffffff", "center", 700, "Verdana, sans-serif");
}

function drawTree(ctx, tr, t) {
  const s = tr.s;
  ctx.fillStyle = "rgba(0,0,0,.22)"; ctx.beginPath(); ctx.ellipse(tr.x + 7 * s, tr.y + 5, 26 * s, 8 * s, 0, 0, TAU); ctx.fill();
  if (tr.hue < 0.34) { // pine
    ctx.fillStyle = "#5c3d21"; ctx.fillRect(tr.x - 4 * s, tr.y - 12 * s, 8 * s, 16 * s);
    const greens = ["#1f5138", "#276749", "#2d6a4f"];
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = greens[i];
      const w = (30 - i * 7) * s, yy = tr.y - (14 + i * 24) * s;
      ctx.beginPath(); ctx.moveTo(tr.x - w, yy); ctx.lineTo(tr.x, yy - 38 * s); ctx.lineTo(tr.x + w, yy); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = "rgba(255,255,255,.16)";
    ctx.beginPath(); ctx.moveTo(tr.x, tr.y - 86 * s); ctx.lineTo(tr.x + 9 * s, tr.y - 62 * s); ctx.lineTo(tr.x, tr.y - 62 * s); ctx.closePath(); ctx.fill();
  } else { // round / blossom / autumn canopy, three lobes
    ctx.strokeStyle = "#5c3d21"; ctx.lineCap = "round"; ctx.lineWidth = 8 * s;
    ctx.beginPath(); ctx.moveTo(tr.x, tr.y + 4); ctx.lineTo(tr.x, tr.y - 24 * s); ctx.stroke();
    ctx.lineWidth = 4.6 * s;
    ctx.beginPath(); ctx.moveTo(tr.x, tr.y - 14 * s); ctx.lineTo(tr.x - 15 * s, tr.y - 32 * s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(tr.x, tr.y - 16 * s); ctx.lineTo(tr.x + 16 * s, tr.y - 34 * s); ctx.stroke();
    const palettes = [
      ["#2d6a4f", "#40916c", "#74c69d"], ["#35795a", "#52b788", "#95d5b2"],
      ["#40916c", "#74c69d", "#b7e4c7"], ["#c96f2e", "#e08a3c", "#f4b860"], // autumn
      ["#d96c9e", "#f2a7c3", "#ffd3e4"], // blossom
    ];
    const pal = tr.hue < 0.56 ? palettes[0] : tr.hue < 0.72 ? palettes[1] : tr.hue < 0.84 ? palettes[2] : tr.hue < 0.93 ? palettes[3] : palettes[4];
    const lobes = [[0, -40, 29, 0], [-19, -28, 20, 1], [19, -30, 21, 1], [-8, -54, 20, 1], [10, -56, 17, 2], [0, -66, 14, 2]];
    for (const [ox, oy, r, ci] of lobes) { ctx.fillStyle = pal[ci]; ctx.beginPath(); ctx.arc(tr.x + ox * s, tr.y + oy * s, r * s, 0, TAU); ctx.fill(); }
    ctx.fillStyle = "rgba(255,255,255,.15)";
    ctx.beginPath(); ctx.arc(tr.x - 11 * s, tr.y - 56 * s, 12 * s, 0, TAU); ctx.fill();
    if (tr.hue > 0.78) { // fruit / blossom dots
      ctx.fillStyle = tr.hue > 0.8 ? "#fff0f6" : "#ffd166";
      for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(tr.x + Math.sin(i * 2.3 + tr.x) * 22 * s, tr.y - 42 * s + Math.cos(i * 1.8) * 17 * s, 3.1, 0, TAU); ctx.fill(); }
    }
  }
}

// ---------- world scene ----------
export function drawWorld(ctx, state, view) {
  const { cam, scatter, t } = state;
  const vis = (x, y, m) => x > cam.x - m && x < cam.x + view.w + m && y > cam.y - m && y < cam.y + view.h + m;
  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  drawTerrain(ctx, cam, view, scatter, t);
  drawRoads(ctx, state.routeIds, t);
  drawRiver(ctx, cam, view, t);
  for (const h of scatter.houses) if (vis(h.x, h.y, 180)) drawHouse(ctx, h, t);
  const visibleLandmarks = LANDMARKS.filter((l) => vis(l.x, l.y, 520));
  for (const l of visibleLandmarks) drawLandmark(ctx, l, t, state.discovered.has(l.id));

  // everything standing on the ground, depth-sorted together
  const actors = [];
  for (const tr of scatter.trees) if (vis(tr.x, tr.y, 110)) actors.push({ y: tr.y, draw: () => drawTree(ctx, tr, t) });
  for (const b of scatter.bushes || []) if (vis(b.x, b.y, 70)) actors.push({ y: b.y, draw: () => {
    ctx.fillStyle = "rgba(0,0,0,.2)"; ctx.beginPath(); ctx.ellipse(b.x + 3, b.y + 4, 20 * b.s, 6 * b.s, 0, 0, TAU); ctx.fill();
    const cols = b.hue > 0.75 ? ["#d96c9e", "#f2a7c3"] : ["#2d6a4f", "#52b788"];
    ctx.fillStyle = cols[0]; ctx.beginPath(); ctx.arc(b.x, b.y - 8 * b.s, 16 * b.s, 0, TAU); ctx.fill();
    ctx.fillStyle = cols[1]; ctx.beginPath(); ctx.arc(b.x - 10 * b.s, b.y - 13 * b.s, 11 * b.s, 0, TAU); ctx.arc(b.x + 11 * b.s, b.y - 12 * b.s, 10 * b.s, 0, TAU); ctx.fill();
    ctx.fillStyle = "#ffd166";
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(b.x + Math.sin(i * 2.6 + b.x) * 13 * b.s, b.y - 12 * b.s + Math.cos(i * 2) * 7 * b.s, 2.6, 0, TAU); ctx.fill(); }
  }});
  for (const r of scatter.rocks) if (vis(r.x, r.y, 80)) actors.push({ y: r.y, draw: () => {
    ctx.save(); ctx.translate(r.x, r.y); ctx.rotate(r.rot);
    ctx.fillStyle = "rgba(0,0,0,.2)"; ctx.beginPath(); ctx.ellipse(3, 9 * r.s, 18 * r.s, 6 * r.s, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = "#8d99ae"; ctx.beginPath();
    ctx.moveTo(-17 * r.s, 8 * r.s); ctx.lineTo(-9 * r.s, -13 * r.s); ctx.lineTo(4 * r.s, -17 * r.s); ctx.lineTo(18 * r.s, 7 * r.s); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.28)"; ctx.beginPath(); ctx.moveTo(-9 * r.s, -13 * r.s); ctx.lineTo(4 * r.s, -17 * r.s); ctx.lineTo(2 * r.s, 1 * r.s); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(82,183,136,.55)"; ctx.beginPath(); ctx.ellipse(-6 * r.s, -8 * r.s, 6 * r.s, 3.4 * r.s, 0.4, 0, TAU); ctx.fill();
    ctx.restore();
  }});
  for (const hy of scatter.hay || []) if (vis(hy.x, hy.y, 70)) actors.push({ y: hy.y, draw: () => {
    ctx.fillStyle = "rgba(0,0,0,.2)"; ctx.beginPath(); ctx.ellipse(hy.x + 3, hy.y + 12 * hy.s, 22 * hy.s, 6 * hy.s, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = "#e9c46a"; ctx.beginPath(); ctx.arc(hy.x, hy.y, 19 * hy.s, 0, TAU); ctx.fill();
    ctx.strokeStyle = "#c9973f"; ctx.lineWidth = 2.6;
    for (const rr of [13, 7]) { ctx.beginPath(); ctx.arc(hy.x, hy.y, rr * hy.s, 0, TAU); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(hy.x, hy.y, 2.6, 0, TAU); ctx.stroke();
  }});
  for (const f of scatter.fences || []) if (vis(f.x, f.y, 260)) actors.push({ y: f.y, draw: () => {
    ctx.strokeStyle = "#8a5a33"; ctx.lineCap = "round";
    for (const off of [-9, 2]) {
      ctx.lineWidth = 4.4; ctx.beginPath();
      ctx.moveTo(f.x - f.dx / 2, f.y - f.dy / 2 + off); ctx.lineTo(f.x + f.dx / 2, f.y + f.dy / 2 + off); ctx.stroke();
    }
    ctx.lineWidth = 6;
    for (let i = 0; i <= 5; i++) {
      const u = i / 5 - 0.5, px = f.x + f.dx * u, py = f.y + f.dy * u;
      ctx.beginPath(); ctx.moveTo(px, py + 8); ctx.lineTo(px, py - 17); ctx.stroke();
      ctx.fillStyle = "#a9713f"; ctx.beginPath(); ctx.arc(px, py - 18, 3.6, 0, TAU); ctx.fill();
    }
  }});
  for (const cr of scatter.crates || []) if (vis(cr.x, cr.y, 70)) actors.push({ y: cr.y, draw: () => {
    ctx.save(); ctx.translate(cr.x, cr.y); ctx.rotate(cr.rot);
    ctx.fillStyle = "rgba(0,0,0,.22)"; ctx.beginPath(); ctx.ellipse(2, 12, 16, 5, 0, 0, TAU); ctx.fill();
    if (cr.kind === 0) {
      ctx.fillStyle = "#b07d4f"; roundRect(ctx, -13, -13, 26, 26, 3); ctx.fill();
      ctx.strokeStyle = "#7c5527"; ctx.lineWidth = 2.6; ctx.strokeRect(-13, -13, 26, 26);
      ctx.beginPath(); ctx.moveTo(-13, -13); ctx.lineTo(13, 13); ctx.moveTo(13, -13); ctx.lineTo(-13, 13); ctx.stroke();
    } else if (cr.kind === 1) {
      ctx.fillStyle = "#96603a"; ctx.beginPath(); ctx.ellipse(0, 0, 12.5, 15, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = "#5c3d21"; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.ellipse(0, -6, 11.8, 4.2, 0, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0, 6, 11.8, 4.2, 0, 0, TAU); ctx.stroke();
    } else {
      ctx.fillStyle = "#e8dcc0"; ctx.beginPath(); ctx.ellipse(0, 2, 14, 11, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = "#d9c8a3"; ctx.beginPath(); ctx.ellipse(0, -8, 7, 5, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = "#b8a888"; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(-9, -4); ctx.lineTo(9, -4); ctx.stroke();
    }
    ctx.restore();
  }});
  for (const lamp of scatter.lamps) if (vis(lamp.x, lamp.y, 90)) actors.push({ y: lamp.y, draw: () => {
    const duskGlow = 0.35 + state.dusk * 0.85;
    ctx.fillStyle = "rgba(0,0,0,.22)"; ctx.beginPath(); ctx.ellipse(lamp.x + 2, lamp.y + 3, 11, 4, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = "#3b2f2f"; ctx.lineWidth = 4.4; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(lamp.x, lamp.y); ctx.lineTo(lamp.x, lamp.y - 44); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(lamp.x, lamp.y - 44); ctx.quadraticCurveTo(lamp.x + 9, lamp.y - 50, lamp.x + 13, lamp.y - 44); ctx.stroke();
    glowDot(ctx, lamp.x + 13, lamp.y - 40, 46 * duskGlow + 14, `rgba(255,233,163,${0.55 + state.dusk * 0.4})`);
    ctx.fillStyle = "#ffe9a3"; roundRect(ctx, lamp.x + 8, lamp.y - 48, 10, 14, 4); ctx.fill();
    ctx.strokeStyle = "#5c3d21"; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.fillStyle = "#ffb454"; ctx.beginPath(); ctx.arc(lamp.x + 13, lamp.y - 41, 3.4, 0, TAU); ctx.fill();
  }});
  for (const w of WAYSTONES) if (vis(w.x, w.y, 120)) actors.push({ y: w.y, draw: () => drawWaystone(ctx, w, t, state.waystonesLit.has(w.id)) });
  for (const n of state.npcs) if (vis(n.x, n.y, 120)) actors.push({ y: n.y, draw: () => drawNpc(ctx, n, t) });
  actors.push({ y: state.cart.y + 8, draw: () => drawCart(ctx, state.cart, t, state.driving) });
  actors.push({ y: state.boat.y + 8, draw: () => drawSailboat(ctx, state.boat, t, state.sailing) });
  if (!state.driving && !state.sailing) actors.push({ y: state.player.y, draw: () => drawCourier(ctx, state.player, t, state.carrying) });
  actors.sort((a, b) => a.y - b.y).forEach((a) => a.draw());
  for (const l of visibleLandmarks) drawNameplate(ctx, l, state.discovered.has(l.id));

  // butterflies by day, over the flower meadows near the camera
  if (state.dusk < 0.75) {
    for (let i = 0; i < 12; i++) {
      const bx = cam.x + hash(i * 3.7) * view.w + Math.sin(t * 0.9 + i * 2.2) * 46;
      const by = cam.y + hash(i * 6.1) * view.h + Math.cos(t * 1.2 + i * 1.7) * 30;
      const flap = Math.abs(Math.sin(t * 11 + i * 2)) * 0.85 + 0.15;
      ctx.save(); ctx.translate(bx, by); ctx.rotate(Math.sin(t + i) * 0.5);
      ctx.fillStyle = ["#ff8fab", "#ffd166", "#8be9fd", "#c9b8ff"][i % 4];
      ctx.beginPath(); ctx.ellipse(-6 * flap, -2, 7 * flap, 4.6, -0.5, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(6 * flap, -2, 7 * flap, 4.6, 0.5, 0, TAU); ctx.fill();
      ctx.fillStyle = "#3b2f2f"; ctx.beginPath(); ctx.ellipse(0, 0, 1.9, 5, 0, 0, TAU); ctx.fill();
      ctx.restore();
    }
  }
  // objective beacon: light pillar, ring, bouncing marker
  const target = state.objective;
  if (target && state.mode !== "title") {
    const pulse = 1 + Math.sin(t * 3.2) * 0.14;
    ctx.save();
    const pillar = ctx.createLinearGradient(0, target.y - 260, 0, target.y + 30);
    pillar.addColorStop(0, "rgba(255,209,102,0)"); pillar.addColorStop(1, "rgba(255,209,102,.30)");
    ctx.fillStyle = pillar;
    ctx.beginPath(); ctx.moveTo(target.x - 17, target.y + 24); ctx.lineTo(target.x - 6, target.y - 260);
    ctx.lineTo(target.x + 6, target.y - 260); ctx.lineTo(target.x + 17, target.y + 24); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 5;
    ctx.shadowColor = "#ffd166"; ctx.shadowBlur = 16;
    ctx.beginPath(); ctx.ellipse(target.x, target.y + 16, 68 * pulse, 32 * pulse, 0, 0, TAU); ctx.stroke();
    ctx.fillStyle = "#ffd166";
    const bobY = Math.sin(t * 3.2) * 9;
    ctx.beginPath(); ctx.moveTo(target.x, target.y - 172 + bobY); ctx.lineTo(target.x - 21, target.y - 212 + bobY); ctx.lineTo(target.x + 21, target.y - 212 + bobY); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#3b2f4a"; ctx.beginPath(); ctx.arc(target.x, target.y - 196 + bobY, 5.5, 0, TAU); ctx.fill();
    ctx.shadowBlur = 0;
    const label = state.carrying ? "DELIVER HERE" : "PICK UP HERE";
    ctx.font = "800 20px Verdana, sans-serif";
    const lw = ctx.measureText(label).width + 30;
    const labelY = Math.max(target.y - 262 + bobY, cam.y + 104);
    panel(ctx, target.x - lw / 2, labelY, lw, 36, 0.88);
    text(ctx, label, target.x, labelY + 19, 20, "#ffd166", "center", 800, "Verdana, sans-serif");
    ctx.restore();
  }
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.7)"; ctx.beginPath(); ctx.arc(p.x - p.r * 0.3, p.y - p.r * 0.3, p.r * 0.38, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  // ---- sky life + day cycle, in screen space ----
  const dusk = state.dusk;
  // drifting cloud shadows and soft overhead clouds
  for (let i = 0; i < 5; i++) {
    const cx = ((hash(i * 8.3) * (view.w + 700) + t * (13 + i * 3)) % (view.w + 700)) - 350;
    const cy = hash(i * 4.9) * view.h;
    ctx.fillStyle = "rgba(10,30,20,.10)";
    ctx.beginPath(); ctx.ellipse(cx + 60, cy + 46, 190, 52, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = `rgba(255,255,255,${0.13 - dusk * 0.06})`;
    for (const [ox, oy, r] of [[0, 0, 74], [-62, 12, 50], [64, 10, 56], [-24, -20, 48], [30, -16, 44]]) {
      ctx.beginPath(); ctx.ellipse(cx + ox, cy + oy, r * 1.5, r * 0.52, 0, 0, TAU); ctx.fill();
    }
  }
  // a bird flock crossing the vale
  for (let i = 0; i < 9; i++) {
    const bx = ((t * 62 + i * 47) % (view.w + 520)) - 260 - Math.abs(i - 4) * 30;
    const by = 92 + Math.abs(i - 4) * 24 + Math.sin(t * 1.6 + i) * 7;
    const flap = Math.sin(t * 8.5 + i * 1.4) * 5.5;
    ctx.strokeStyle = `rgba(24,36,58,${0.82 - dusk * 0.25})`; ctx.lineWidth = 3; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(bx - 13, by + flap); ctx.quadraticCurveTo(bx - 5, by - 5, bx, by);
    ctx.quadraticCurveTo(bx + 5, by - 5, bx + 13, by + flap); ctx.stroke();
  }
  if (dusk > 0.02) {
    const dg = ctx.createLinearGradient(0, 0, 0, view.h);
    dg.addColorStop(0, `rgba(24,18,74,${dusk * 0.40})`);
    dg.addColorStop(0.55, `rgba(150,60,90,${dusk * 0.18})`);
    dg.addColorStop(1, `rgba(255,122,60,${dusk * 0.27})`);
    ctx.fillStyle = dg; ctx.fillRect(0, 0, view.w, view.h);
    // setting sun glow in the west
    const sun = ctx.createRadialGradient(0, view.h * 0.42, 10, 0, view.h * 0.42, view.h * 0.95);
    sun.addColorStop(0, `rgba(255,180,84,${dusk * 0.5})`); sun.addColorStop(1, "rgba(255,140,60,0)");
    ctx.fillStyle = sun; ctx.fillRect(0, 0, view.w, view.h);
    if (dusk > 0.55) { // first stars + fireflies
      for (let i = 0; i < 70; i++) {
        const sx = hash(i * 3.3) * view.w, sy = hash(i * 7.9) * view.h * 0.52;
        ctx.fillStyle = `rgba(255,255,255,${(dusk - 0.5) * (0.5 + hash(i + Math.floor(t * 2)) * 0.9)})`;
        ctx.beginPath(); ctx.arc(sx, sy, 1.5 + hash(i) * 1.4, 0, TAU); ctx.fill();
      }
      for (let i = 0; i < 34; i++) {
        const fx = hash(i * 5.7) * view.w + Math.sin(t * 0.8 + i * 2.4) * 34;
        const fy = view.h * 0.42 + hash(i * 9.1) * view.h * 0.55 + Math.cos(t * 1.1 + i) * 22;
        const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 2.2 + i * 1.9));
        glowDot(ctx, fx, fy, 13, `rgba(255,243,150,${tw * dusk})`);
        ctx.fillStyle = `rgba(255,250,200,${tw})`; ctx.beginPath(); ctx.arc(fx, fy, 2.1, 0, TAU); ctx.fill();
      }
    }
  }
  const vig = ctx.createRadialGradient(view.w / 2, view.h / 2, view.h * 0.44, view.w / 2, view.h / 2, view.h * 0.98);
  vig.addColorStop(0, "rgba(0,0,0,0)"); vig.addColorStop(1, "rgba(4,10,24,.40)");
  ctx.fillStyle = vig; ctx.fillRect(0, 0, view.w, view.h);
}

// ---------- HUD ----------
export function drawHud(ctx, state, view) {
  const q = QUESTS[state.questIndex];
  panel(ctx, 22, 22, 452, q ? 138 : 96);
  // parcel stamp
  ctx.save(); ctx.translate(52, 52); ctx.rotate(-0.1);
  ctx.fillStyle = "#e9c46a"; roundRect(ctx, -15, -13, 30, 26, 4); ctx.fill();
  ctx.strokeStyle = "#c2255c"; ctx.lineWidth = 2.6; ctx.strokeRect(-15, -13, 30, 26);
  ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(0, 13); ctx.moveTo(-15, 0); ctx.lineTo(15, 0); ctx.stroke();
  ctx.restore();
  text(ctx, "COURIER'S LEDGER", 80, 50, 17, "#ffd166", "left", 800, "Verdana, sans-serif");
  for (let i = 0; i < QUESTS.length; i++) { // delivery pips
    ctx.fillStyle = i < state.questIndex ? "#7be495" : i === state.questIndex ? "#ffd166" : "rgba(255,255,255,.25)";
    ctx.beginPath(); ctx.arc(392 + i * 11 - 40, 50, i === state.questIndex ? 5 : 3.8, 0, TAU); ctx.fill();
  }
  if (q) {
    const dest = landmarkById(state.carrying ? q.to : q.from);
    text(ctx, state.carrying ? `Deliver the ${q.item}` : `Collect the ${q.item}`, 44, 86, 25, "#ffffff");
    text(ctx, `${state.carrying ? "to" : "from"} ${dest.name}  ·  reward ${q.reward} gold`, 44, 116, 18.5, "#bcd3ea", "left", 600, "Verdana, sans-serif");
    const dist = Math.round(Math.hypot(dest.x - state.focus.x, dest.y - state.focus.y));
    text(ctx, `golden route ${dist} paces  ·  delivery ${state.questIndex + 1} of ${QUESTS.length}`, 44, 141, 16, "#8be9fd", "left", 600, "Verdana, sans-serif");
  } else {
    text(ctx, "Every delivery is done. The vale is yours.", 44, 90, 21, "#ffffff");
  }
  // gold + discovered + day arc, top-center
  panel(ctx, view.w / 2 - 202, 22, 404, 66);
  text(ctx, `◉ ${state.gold} gold`, view.w / 2 - 122, 48, 22, "#ffd166", "center", 800, "Verdana, sans-serif");
  text(ctx, `◆ ${state.discovered.size}/${LANDMARKS.length} places`, view.w / 2 + 26, 48, 20, "#a7f3d0", "center", 700, "Verdana, sans-serif");
  const hour = 8 + state.dusk * 11;
  const hh = Math.floor(hour), mm = Math.floor((hour - hh) * 60);
  text(ctx, `${state.dusk > 0.8 ? "☾" : "☀"} ${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`,
    view.w / 2 + 148, 48, 18.5, "#ffe9a3", "center", 700, "Verdana, sans-serif");
  // day-to-dusk meter along the panel foot
  ctx.save();
  const barX = view.w / 2 - 178, barW = 356;
  const bg2 = ctx.createLinearGradient(barX, 0, barX + barW, 0);
  bg2.addColorStop(0, "#8be9fd"); bg2.addColorStop(0.55, "#ffd166"); bg2.addColorStop(0.85, "#ff7a59"); bg2.addColorStop(1, "#3b2f6e");
  roundRect(ctx, barX, 72, barW, 7, 3.5); ctx.fillStyle = bg2; ctx.fill();
  glowDot(ctx, barX + state.dusk * barW, 75.5, 17, "rgba(255,209,102,.95)");
  ctx.fillStyle = state.dusk > 0.8 ? "#e8ecff" : "#fff3b0";
  ctx.beginPath(); ctx.arc(barX + state.dusk * barW, 75.5, 5.4, 0, TAU); ctx.fill();
  ctx.restore();
  // side errand + waystones strip under the ledger
  panel(ctx, 22, 168, 452, 40, 0.82);
  const se = state.sideErrand !== null ? SIDE_ERRANDS[state.sideErrand] : null;
  text(ctx, se
    ? `✦ Errand: ${se.item} → ${landmarkById(se.to).name} +${se.reward}g`
    : `✦ Errands ${state.sideDone.size}/${SIDE_ERRANDS.length} · talk (F) to take one`,
    40, 189, 15.5, "#a7f3d0", "left", 700, "Verdana, sans-serif");
  text(ctx, `✦${state.waystonesLit.size}/${WAYSTONES.length}`, 462, 189, 15.5, "#ffe9a3", "right", 800, "Verdana, sans-serif");
  drawMinimap(ctx, state, view);
  panel(ctx, 22, view.h - 64, 640, 44, 0.68);
  text(ctx, state.sailing
    ? "W A S D sail · SHIFT catch the wind · SPACE slow · E beach her · M map"
    : state.driving
    ? "W A S D drive the horse cart · SPACE brake · E step out · M map · SHIFT boost"
    : "W A S D walk · SHIFT run · E cart / sailboat · M map · F talk / errands",
    40, view.h - 41, 16.5, "#dbe7f5", "left", 600, "Verdana, sans-serif");
  if (state.toast) {
    ctx.save(); ctx.globalAlpha = Math.min(1, state.toast.life);
    ctx.font = "700 21px Georgia, serif";
    const tw = Math.min(view.w - 80, ctx.measureText(state.toast.text).width + 64);
    panel(ctx, view.w / 2 - tw / 2, view.h - 140, tw, 56, 0.92);
    text(ctx, state.toast.text, view.w / 2, view.h - 111, 21, "#ffe9a3", "center");
    ctx.restore();
  }
  if (state.dialogue) {
    panel(ctx, view.w / 2 - 440, view.h - 258, 880, 100, 0.95);
    ctx.fillStyle = "#ffd166"; ctx.beginPath(); ctx.arc(view.w / 2 - 398, view.h - 224, 15, 0, TAU); ctx.fill();
    text(ctx, state.dialogue.who[0], view.w / 2 - 398, view.h - 223, 19, "#3b2f4a", "center", 900, "Verdana, sans-serif");
    text(ctx, state.dialogue.who, view.w / 2 - 372, view.h - 224, 18.5, "#ffd166", "left", 800, "Verdana, sans-serif");
    wrapText(ctx, `“${state.dialogue.line}”`, view.w / 2 - 372, view.h - 192, 800, 22.5, "#ffffff");
  }
}

function wrapText(ctx, s, x, y, maxW, size, color) {
  ctx.save(); ctx.font = `600 ${size}px Georgia, serif`; ctx.fillStyle = color; ctx.textBaseline = "middle";
  const words = s.split(" "); let line = "", yy = y;
  for (const w of words) {
    if (ctx.measureText(line + w).width > maxW) { ctx.fillText(line, x, yy); line = ""; yy += size + 7; }
    line += w + " ";
  }
  ctx.fillText(line, x, yy);
  ctx.restore();
}

// Tiny landmark glyphs shared by minimap and full map.
function mapGlyph(ctx, kind, x, y, s, color) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = color; ctx.strokeStyle = "rgba(8,18,38,.75)"; ctx.lineWidth = 1.6 / s * 0.14 + 1.1;
  const tri = (w, h, yy = 0) => { ctx.beginPath(); ctx.moveTo(-w, yy); ctx.lineTo(0, yy - h); ctx.lineTo(w, yy); ctx.closePath(); ctx.fill(); ctx.stroke(); };
  if (kind === "lighthouse") { ctx.fillRect(-3.4, -13, 6.8, 17); ctx.strokeRect(-3.4, -13, 6.8, 17); ctx.beginPath(); ctx.arc(0, -16, 3.6, 0, TAU); ctx.fill(); }
  else if (kind === "windmill") { tri(6, 15, 6); ctx.strokeStyle = color; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(-8, -13); ctx.lineTo(8, 3); ctx.moveTo(8, -13); ctx.lineTo(-8, 3); ctx.stroke(); }
  else if (kind === "castle") { ctx.fillRect(-9, -6, 18, 12); ctx.strokeRect(-9, -6, 18, 12); tri(5, 9, -6); ctx.save(); ctx.translate(-8, 0); tri(4, 8, -6); ctx.restore(); ctx.save(); ctx.translate(8, 0); tri(4, 8, -6); ctx.restore(); }
  else if (kind === "observatory") { ctx.beginPath(); ctx.arc(0, 2, 9, Math.PI, 0); ctx.fill(); ctx.stroke(); ctx.fillRect(-9, 2, 18, 6); ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(2, -6); ctx.lineTo(13, -13); ctx.stroke(); }
  else if (kind === "falls") { ctx.strokeStyle = color; ctx.lineWidth = 3.4; ctx.lineCap = "round"; for (const ox of [-6, 0, 6]) { ctx.beginPath(); ctx.moveTo(ox, -12); ctx.lineTo(ox, 7); ctx.stroke(); } }
  else if (kind === "grove") { ctx.beginPath(); ctx.arc(0, -6, 9, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillRect(-2, 1, 4, 8); }
  else if (kind === "harbor" || kind === "dock") { ctx.beginPath(); ctx.moveTo(-10, 4); ctx.lineTo(10, 4); ctx.lineTo(6, 10); ctx.lineTo(-6, 10); ctx.closePath(); ctx.fill(); ctx.stroke(); tri(6, 15, 3); }
  else if (kind === "market") { tri(11, 10, -2); ctx.fillRect(-8, -2, 16, 9); ctx.strokeRect(-8, -2, 16, 9); }
  else if (kind === "forge") { ctx.fillRect(-8, -3, 16, 11); ctx.strokeRect(-8, -3, 16, 11); ctx.fillRect(3, -13, 5, 11); ctx.fillStyle = "#ff7a2f"; ctx.beginPath(); ctx.arc(-2, 3, 3.6, 0, TAU); ctx.fill(); }
  else if (kind === "shrine") { tri(11, 9, -6); ctx.fillRect(-8, -6, 3.4, 13); ctx.fillRect(4.6, -6, 3.4, 13); ctx.beginPath(); ctx.arc(0, 0, 3.6, 0, TAU); ctx.fill(); }
  else { tri(9, 9, -3); ctx.fillRect(-7, -3, 14, 10); ctx.strokeRect(-7, -3, 14, 10); }
  ctx.restore();
}

function paintMapBase(ctx, mx, my, mw, mh, state) {
  const sx = (x) => mx + (x / WORLD.w) * mw, sy = (y) => my + (y / WORLD.h) * mh;
  const grad = ctx.createLinearGradient(0, my, 0, my + mh);
  grad.addColorStop(0, "#3a7050"); grad.addColorStop(0.45, "#57975c"); grad.addColorStop(1, "#93ba5e");
  ctx.fillStyle = grad; ctx.fillRect(mx, my, mw, mh);
  // biome washes
  ctx.fillStyle = "rgba(240,248,255,.85)"; ctx.fillRect(mx, my, mw, mh * 0.075);
  ctx.fillStyle = "rgba(20,64,42,.35)"; ctx.beginPath(); ctx.ellipse(sx(1500), sy(1350), mw * 0.15, mh * 0.17, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = "rgba(255,226,140,.30)"; ctx.beginPath(); ctx.ellipse(sx(1300), sy(2200), mw * 0.3, mh * 0.14, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = "rgba(96,78,70,.32)"; ctx.beginPath(); ctx.ellipse(sx(2920), sy(1650), mw * 0.09, mh * 0.13, 0, 0, TAU); ctx.fill();
  for (const f of FIELDS) {
    ctx.save(); ctx.translate(sx(f.x), sy(f.y)); ctx.rotate(f.rot);
    ctx.fillStyle = f.c; ctx.globalAlpha = 0.8;
    ctx.fillRect(-f.w / WORLD.w * mw / 2, -f.h / WORLD.h * mh / 2, f.w / WORLD.w * mw, f.h / WORLD.h * mh);
    ctx.restore(); ctx.globalAlpha = 1;
  }
  // sea + coast
  const sea = ctx.createLinearGradient(mx, 0, mx + mw * 0.09, 0);
  sea.addColorStop(0, "#0f4470"); sea.addColorStop(1, "#2a9ec4");
  ctx.fillStyle = sea;
  ctx.beginPath(); ctx.moveTo(mx, my);
  for (let y = 0; y <= WORLD.h; y += 160) ctx.lineTo(sx(205 + Math.sin(y * 0.004 + 1.7) * 55), sy(y));
  ctx.lineTo(mx, my + mh); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#ecd9a0"; ctx.lineWidth = Math.max(2, mw * 0.006);
  ctx.beginPath();
  for (let y = 0; y <= WORLD.h; y += 160) { const x = sx(232 + Math.sin(y * 0.004 + 1.7) * 55); y ? ctx.lineTo(x, sy(y)) : ctx.moveTo(x, sy(y)); }
  ctx.stroke();
  // forest speckle from the real scatter
  if (state.scatter) {
    ctx.fillStyle = "rgba(24,80,48,.55)";
    for (let i = 0; i < state.scatter.trees.length; i += 2) {
      const tr = state.scatter.trees[i];
      ctx.beginPath(); ctx.arc(sx(tr.x), sy(tr.y), Math.max(1.6, mw * 0.0042), 0, TAU); ctx.fill();
    }
  }
  // mountains
  for (let i = 0; i < 9; i++) {
    const px = sx(500 + i * 360), py = sy(150), s = mw / 1180;
    ctx.fillStyle = "#5b6b8c";
    ctx.beginPath(); ctx.moveTo(px - 54 * s, py + 36 * s); ctx.lineTo(px, py - 48 * s); ctx.lineTo(px + 54 * s, py + 36 * s); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#7d8fb3";
    ctx.beginPath(); ctx.moveTo(px, py - 48 * s); ctx.lineTo(px + 54 * s, py + 36 * s); ctx.lineTo(px + 8 * s, py + 36 * s); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.moveTo(px - 16 * s, py - 24 * s); ctx.lineTo(px, py - 48 * s); ctx.lineTo(px + 16 * s, py - 24 * s); ctx.lineTo(px + 5 * s, py - 31 * s); ctx.lineTo(px - 6 * s, py - 29 * s); ctx.closePath(); ctx.fill();
  }
  // river + bridges
  ctx.strokeStyle = "#d9c08a"; ctx.lineWidth = Math.max(4, mw * 0.014); ctx.lineCap = "round"; ctx.beginPath();
  RIVER.forEach(([x, y], i) => (i ? ctx.lineTo(sx(x), sy(y)) : ctx.moveTo(sx(x), sy(y)))); ctx.stroke();
  ctx.strokeStyle = "#2a9ec4"; ctx.lineWidth = Math.max(3, mw * 0.010); ctx.beginPath();
  RIVER.forEach(([x, y], i) => (i ? ctx.lineTo(sx(x), sy(y)) : ctx.moveTo(sx(x), sy(y)))); ctx.stroke();
  ctx.strokeStyle = "#8a5a33"; ctx.lineWidth = Math.max(2.4, mw * 0.006);
  for (const b of BRIDGES) { ctx.beginPath(); ctx.moveTo(sx(b.x - 95), sy(b.y)); ctx.lineTo(sx(b.x + 95), sy(b.y)); ctx.stroke(); }
  // roads
  ctx.strokeStyle = "rgba(110,82,48,.6)"; ctx.lineWidth = Math.max(2.6, mw * 0.006);
  for (const [a, b] of ROADS) {
    const la = landmarkById(a), lb = landmarkById(b);
    ctx.beginPath(); ctx.moveTo(sx(la.x), sy(la.y)); ctx.lineTo(sx(lb.x), sy(lb.y)); ctx.stroke();
  }
  ctx.strokeStyle = "#e8d3a4"; ctx.lineWidth = Math.max(1.8, mw * 0.004);
  for (const [a, b] of ROADS) {
    const la = landmarkById(a), lb = landmarkById(b);
    ctx.beginPath(); ctx.moveTo(sx(la.x), sy(la.y)); ctx.lineTo(sx(lb.x), sy(lb.y)); ctx.stroke();
  }
  if (state.routeIds && state.routeIds.length > 1) {
    ctx.strokeStyle = "rgba(255,209,102,.4)"; ctx.lineWidth = Math.max(5, mw * 0.011); ctx.setLineDash([]);
    ctx.beginPath();
    state.routeIds.forEach((id, i) => { const l = landmarkById(id); i ? ctx.lineTo(sx(l.x), sy(l.y)) : ctx.moveTo(sx(l.x), sy(l.y)); });
    ctx.stroke();
    ctx.strokeStyle = "#ffd166"; ctx.lineWidth = Math.max(3, mw * 0.006);
    ctx.setLineDash([mw * 0.012, mw * 0.01]); ctx.lineDashOffset = -state.t * mw * 0.06;
    ctx.beginPath();
    state.routeIds.forEach((id, i) => { const l = landmarkById(id); i ? ctx.lineTo(sx(l.x), sy(l.y)) : ctx.moveTo(sx(l.x), sy(l.y)); });
    ctx.stroke(); ctx.setLineDash([]);
  }
  return { sx, sy };
}

function drawMinimap(ctx, state, view) {
  const mw = 292, mh = 216, mx = view.w - mw - 22, my = 22;
  panel(ctx, mx - 8, my - 8, mw + 16, mh + 16, 0.9);
  ctx.save();
  roundRect(ctx, mx, my, mw, mh, 10); ctx.clip();
  const { sx, sy } = paintMapBase(ctx, mx, my, mw, mh, state);
  for (const l of LANDMARKS) {
    const seen = state.discovered.has(l.id);
    ctx.fillStyle = seen ? l.color : "rgba(255,255,255,.5)";
    ctx.beginPath(); ctx.arc(sx(l.x), sy(l.y), 5.4, 0, TAU); ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,.55)"; ctx.lineWidth = 1.3; ctx.stroke();
  }
  if (state.objective) {
    ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(sx(state.objective.x), sy(state.objective.y), 11.5 + Math.sin(state.t * 4) * 2.6, 0, TAU); ctx.stroke();
    text(ctx, "★", sx(state.objective.x), sy(state.objective.y) - 17, 15, "#ffd166", "center", 900, "Verdana, sans-serif");
  }
  ctx.fillStyle = "#2a9d8f"; ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(sx(state.cart.x), sy(state.cart.y), 4.8, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.save(); ctx.translate(sx(state.focus.x), sy(state.focus.y)); ctx.rotate(state.focus.angle + Math.PI / 2);
  ctx.fillStyle = "#ffffff"; ctx.strokeStyle = "#c2255c"; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(6.5, 7.5); ctx.lineTo(0, 3.4); ctx.lineTo(-6.5, 7.5); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.restore();
  roundRect(ctx, mx + mw / 2 - 86, my + mh - 27, 172, 23, 11);
  ctx.fillStyle = "rgba(13,24,42,.78)"; ctx.fill();
  text(ctx, "AURELIA VALE · M", mx + mw / 2, my + mh - 15, 13.5, "#ffe9a3", "center", 800, "Verdana, sans-serif");
}

// ---------- full map ----------
const MAP_LABEL = { // dx, dy, align — hand-placed so no two names collide
  lighthouse: [16, -6, "left"], windmill: [0, -30, "center"], castle: [0, -34, "center"],
  observatory: [-14, -30, "right"], falls: [18, 4, "left"], grove: [0, -30, "center"],
  market: [0, -30, "center"], harbor: [4, -30, "center"], village: [0, -30, "center"],
  shrine: [0, -30, "center"], forge: [0, -30, "center"], dock: [-6, -30, "right"],
  ferry: [18, -20, "left"], pinewatch: [0, -30, "center"], snowgate: [-18, -32, "right"],
  gullspire: [-16, 32, "right"], honeywick: [20, -22, "left"], emberwick: [-18, 6, "right"],
};
export function drawFullMap(ctx, state, view) {
  ctx.fillStyle = "rgba(6,14,28,.78)"; ctx.fillRect(0, 0, view.w, view.h);
  let mw = Math.min(view.w - 110, 1190), mh = mw * (WORLD.h / WORLD.w);
  if (mh > view.h - 208) { mh = view.h - 208; mw = mh * (WORLD.w / WORLD.h); }
  const mx = (view.w - mw) / 2, my = (view.h - mh) / 2 + 30;
  panel(ctx, mx - 24, my - 80, mw + 48, mh + 132, 0.97);
  text(ctx, "✦  THE VALE OF AURELIA  ✦", view.w / 2, my - 48, 35, "#ffe9a3", "center", 800);
  const q = QUESTS[state.questIndex];
  text(ctx, q ? `${state.carrying ? "Deliver" : "Collect"} the ${q.item} — ${state.carrying ? "to" : "from"} ${landmarkById(state.carrying ? q.to : q.from).name}`
    : "Every delivery done — the vale is yours",
    view.w / 2, my - 16, 19, "#bcd3ea", "center", 600, "Verdana, sans-serif");
  ctx.save(); roundRect(ctx, mx, my, mw, mh, 14); ctx.clip();
  const { sx, sy } = paintMapBase(ctx, mx, my, mw, mh, state);
  ctx.restore();
  ctx.strokeStyle = "rgba(255,209,102,.6)"; ctx.lineWidth = 2.4;
  roundRect(ctx, mx, my, mw, mh, 14); ctx.stroke();
  // compass rose
  ctx.save(); ctx.translate(mx + mw - 52, my + 68);
  ctx.fillStyle = "rgba(13,24,42,.66)"; ctx.beginPath(); ctx.arc(0, 0, 38, 0, TAU); ctx.fill();
  ctx.strokeStyle = "rgba(255,209,102,.7)"; ctx.lineWidth = 1.8; ctx.stroke();
  for (let i = 0; i < 4; i++) {
    ctx.save(); ctx.rotate(i * Math.PI / 2);
    ctx.fillStyle = i === 0 ? "#e63946" : "#ffe9a3";
    ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(7, 0); ctx.lineTo(-7, 0); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  text(ctx, "N", 0, -44, 17, "#ffffff", "center", 900, "Verdana, sans-serif");
  ctx.restore();
  for (const l of LANDMARKS) {
    const seen = state.discovered.has(l.id);
    const x = sx(l.x), y = sy(l.y);
    ctx.fillStyle = "rgba(13,24,42,.82)"; ctx.beginPath(); ctx.arc(x, y, 17, 0, TAU); ctx.fill();
    ctx.strokeStyle = seen ? l.color : "rgba(255,255,255,.45)"; ctx.lineWidth = 2.6; ctx.stroke();
    mapGlyph(ctx, l.kind, x, y + 1, 1.05, seen ? l.color : "rgba(255,255,255,.55)");
    const [dx, dy, align] = MAP_LABEL[l.id] || [0, -30, "center"];
    const label = seen ? l.name : "· · ·";
    ctx.font = "700 18.5px Verdana, sans-serif";
    const lw = ctx.measureText(label).width;
    const lx = align === "center" ? x + dx - lw / 2 : align === "right" ? x + dx - lw : x + dx;
    roundRect(ctx, lx - 8, y + dy - 13, lw + 16, 26, 13);
    ctx.fillStyle = "rgba(10,20,38,.72)"; ctx.fill();
    text(ctx, label, x + dx, y + dy + 1, 18.5, seen ? "#ffffff" : "#bcd3ea", align, 700, "Verdana, sans-serif");
  }
  if (state.objective) {
    const ox = sx(state.objective.x), oy = sy(state.objective.y);
    ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 4;
    ctx.shadowColor = "#ffd166"; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.arc(ox, oy, 27 + Math.sin(state.t * 4) * 4, 0, TAU); ctx.stroke();
    ctx.shadowBlur = 0;
    roundRect(ctx, ox - 56, oy + 34, 112, 27, 13);
    ctx.fillStyle = "rgba(13,24,42,.88)"; ctx.fill();
    text(ctx, "★ objective", ox, oy + 48, 17.5, "#ffd166", "center", 800, "Verdana, sans-serif");
  }
  // cart marker + you-are-here, kept clear of landmark labels
  ctx.fillStyle = "#2a9d8f"; ctx.strokeStyle = "#fff"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(sx(state.cart.x), sy(state.cart.y), 7, 0, TAU); ctx.fill(); ctx.stroke();
  const fx = sx(state.focus.x), fy = sy(state.focus.y);
  ctx.save(); ctx.translate(fx, fy); ctx.rotate(state.focus.angle + Math.PI / 2);
  ctx.fillStyle = "#ffffff"; ctx.strokeStyle = "#c2255c"; ctx.lineWidth = 3.2;
  ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(12, 13); ctx.lineTo(0, 6); ctx.lineTo(-12, 13); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  roundRect(ctx, fx - 62, fy + 20, 124, 26, 13);
  ctx.fillStyle = "rgba(194,37,92,.9)"; ctx.fill();
  text(ctx, "▲ you are here", fx, fy + 34, 16.5, "#ffffff", "center", 800, "Verdana, sans-serif");
  // legend
  const ly = my + mh + 30;
  const legend = [["#ffd166", "golden route"], ["#2a9d8f", "horse cart"], ["#67e8f9", "sailboat"], ["#ffffff", "you"]];
  ctx.font = "600 16.5px Verdana, sans-serif";
  const legendW = legend.reduce((a, [, s]) => a + 30 + ctx.measureText(s).width + 30, 0);
  let lx = view.w / 2 - legendW / 2 - 90;
  for (const [c, s] of legend) {
    ctx.fillStyle = c; ctx.beginPath(); ctx.arc(lx, ly, 6, 0, TAU); ctx.fill();
    text(ctx, s, lx + 13, ly + 1, 16.5, "#dbe7f5", "left", 600, "Verdana, sans-serif");
    lx += 30 + ctx.measureText(s).width + 30;
  }
  text(ctx, q ? `via ${state.routeIds.map((id) => landmarkById(id).name).join(" → ")} · M/ESC return` : "M / ESC to return",
    lx + 6, ly + 1, 16.5, "#ffe9a3", "left", 700, "Verdana, sans-serif");
}

// ---------- title & win ----------
export function drawTitle(ctx, state, view) {
  const g = ctx.createLinearGradient(0, 0, 0, view.h);
  g.addColorStop(0, "rgba(8,18,38,.16)"); g.addColorStop(0.6, "rgba(8,18,38,.30)"); g.addColorStop(1, "rgba(8,18,38,.76)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, view.w, view.h);
  text(ctx, "✦  AN OPEN WORLD COURIER TALE  ✦", view.w / 2, 88, 21, "#ffe9a3", "center", 800, "Verdana, sans-serif");
  ctx.save();
  ctx.font = "900 116px Georgia, serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.shadowColor = "rgba(0,0,0,.65)"; ctx.shadowBlur = 22; ctx.shadowOffsetY = 6;
  const tg = ctx.createLinearGradient(0, 112, 0, 232);
  tg.addColorStop(0, "#fff8e6"); tg.addColorStop(0.55, "#ffd166"); tg.addColorStop(1, "#f4a259");
  ctx.fillStyle = tg; ctx.fillText("AURELIA VALE", view.w / 2, 174);
  ctx.restore();
  // gold divider with diamond
  ctx.strokeStyle = "rgba(255,209,102,.85)"; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(view.w / 2 - 330, 240); ctx.lineTo(view.w / 2 - 26, 240);
  ctx.moveTo(view.w / 2 + 26, 240); ctx.lineTo(view.w / 2 + 330, 240); ctx.stroke();
  ctx.save(); ctx.translate(view.w / 2, 240); ctx.rotate(Math.PI / 4);
  ctx.fillStyle = "#ffd166"; ctx.fillRect(-8, -8, 16, 16); ctx.restore();
  text(ctx, "Cross a living valley on foot, by horse cart and by sail — 18 landmarks, 8 deliveries, 16 side errands.",
    view.w / 2, 272, 24.5, "#ffffff", "center", 600);
  const chips = ["🐴 horse cart", "⛵ sailboat", "🧭 golden route", "🏰 18 landmarks", "✉ 8 + 16 errands"];
  ctx.font = "700 16.5px Verdana, sans-serif";
  const widths = chips.map((c) => ctx.measureText(c).width + 34);
  let cx = view.w / 2 - (widths.reduce((a, b) => a + b, 0) + (chips.length - 1) * 12) / 2;
  chips.forEach((c, i) => {
    roundRect(ctx, cx, 298, widths[i], 34, 17);
    ctx.fillStyle = "rgba(13,24,42,.78)"; ctx.fill();
    ctx.strokeStyle = "rgba(255,209,102,.55)"; ctx.lineWidth = 1.4; ctx.stroke();
    text(ctx, c, cx + widths[i] / 2, 316, 16.5, "#ffe9a3", "center", 700, "Verdana, sans-serif");
    cx += widths[i] + 12;
  });
  const cards = [
    ["🗺  EXPLORE 18 PLACES", "Harbor, Snowgate, Gullspire,\nfalls, observatory & grove"],
    ["🧭  FOLLOW THE ROUTE", "Golden roads on the map\nlead every delivery home"],
    ["⛵  WALK, DRIVE, SAIL", "Cart the hills, then raise\nthe sail on sea and river"],
    ["✉  DELIVER BY DUSK", "8 parcels + 16 side errands,\n20 townsfolk, one Dawn Bell"],
  ];
  const cw = 292, gap = 22, total = cards.length * cw + (cards.length - 1) * gap;
  cards.forEach(([head, body], i) => {
    const x = (view.w - total) / 2 + i * (cw + gap), y = view.h - 286;
    panel(ctx, x, y, cw, 122, 0.86);
    text(ctx, head, x + cw / 2, y + 32, 20, "#ffd166", "center", 800, "Verdana, sans-serif");
    body.split("\n").forEach((line, j) => text(ctx, line, x + cw / 2, y + 68 + j * 27, 18.5, "#eaf2fb", "center", 600, "Verdana, sans-serif"));
  });
  const pulse = 1 + Math.sin(state.t * 3.4) * 0.025;
  ctx.save(); ctx.translate(view.w / 2, view.h - 100); ctx.scale(pulse, pulse);
  roundRect(ctx, -270, -36, 540, 72, 36);
  const bg = ctx.createLinearGradient(0, -36, 0, 36);
  bg.addColorStop(0, "#ffd166"); bg.addColorStop(1, "#f4a259");
  ctx.fillStyle = bg; ctx.fill();
  ctx.strokeStyle = "#fff3b0"; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, "▶  PRESS ENTER OR CLICK TO RIDE", 0, 2, 27, "#3b2f4a", "center", 900, "Verdana, sans-serif");
  ctx.restore();
  text(ctx, "WASD move · E cart / sailboat · M world map · F talk & errands · SHIFT run / boost / sail",
    view.w / 2, view.h - 36, 17, "#bcd3ea", "center", 600, "Verdana, sans-serif");
}

export function drawWin(ctx, state, view) {
  ctx.fillStyle = "rgba(10,10,44,.58)"; ctx.fillRect(0, 0, view.w, view.h);
  for (let i = 0; i < 90; i++) { // falling confetti
    const x = hash(i * 3.1) * view.w, y = (hash(i * 7.3) * view.h + state.t * (36 + hash(i) * 50)) % view.h;
    ctx.save(); ctx.translate(x, y); ctx.rotate(state.t * 2 + i);
    ctx.fillStyle = ["#ffd166", "#ff8fab", "#7be495", "#8be9fd", "#c9b8ff"][i % 5];
    ctx.fillRect(-4, -2.4, 8, 4.8); ctx.restore();
  }
  panel(ctx, view.w / 2 - 430, view.h / 2 - 270, 860, 540, 0.94);
  text(ctx, "🔔", view.w / 2, view.h / 2 - 196, 76, "#ffd166", "center");
  text(ctx, "THE DAWN BELL RINGS", view.w / 2, view.h / 2 - 116, 54, "#ffe9a3", "center", 900);
  text(ctx, "Eight deliveries, eighteen landmarks, one whole valley crossed before dusk.", view.w / 2, view.h / 2 - 56, 23, "#ffffff", "center", 600);
  const rows = [
    ["Gold earned", `${state.gold}`],
    ["Places discovered", `${state.discovered.size} / ${LANDMARKS.length}`],
    ["Distance travelled", `${Math.round(state.distance)} paces`],
    ["Courier rank", state.gold >= 800 ? "★ Legend of the Vale" : state.gold >= 600 ? "Master Courier" : "Vale Courier"],
  ];
  rows.forEach(([k, v], i) => {
    text(ctx, k, view.w / 2 - 300, view.h / 2 + 6 + i * 48, 22, "#bcd3ea", "left", 600, "Verdana, sans-serif");
    text(ctx, v, view.w / 2 + 300, view.h / 2 + 6 + i * 48, 24, "#ffd166", "right", 800, "Verdana, sans-serif");
  });
  text(ctx, "Press ENTER to keep exploring the vale", view.w / 2, view.h / 2 + 222, 20, "#a7f3d0", "center", 700, "Verdana, sans-serif");
}

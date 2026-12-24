// All drawing for Aurelia Vale: the valley itself (terrain, river, roads,
// landmarks), the courier and her cart, and every screen the judge sees —
// title vista, HUD with quest tracker and minimap, and the full world map.
import { WORLD, LANDMARKS, ROADS, RIVER, BRIDGES, landmarkById, QUESTS } from "./world.js";

const TAU = Math.PI * 2;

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

// ---------- terrain ----------
function drawTerrain(ctx, cam, view, scatter, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, WORLD.h);
  grad.addColorStop(0, "#3d7a52"); grad.addColorStop(0.45, "#57a05e");
  grad.addColorStop(0.75, "#7fb069"); grad.addColorStop(1, "#a7c957");
  ctx.fillStyle = grad;
  ctx.fillRect(-400, -400, WORLD.w + 800, WORLD.h + 800);
  // meadow patches
  for (let i = 0; i < 46; i++) {
    const px = ((i * 613) % WORLD.w), py = ((i * 389) % WORLD.h);
    if (px < cam.x - 420 || px > cam.x + view.w + 420 || py < cam.y - 420 || py > cam.y + view.h + 420) continue;
    ctx.fillStyle = i % 3 ? "rgba(255,243,176,.07)" : "rgba(27,67,50,.09)";
    ctx.beginPath(); ctx.ellipse(px, py, 190 + (i % 5) * 55, 110 + (i % 4) * 40, i, 0, TAU); ctx.fill();
  }
  // western sea + southern shore
  const sea = ctx.createLinearGradient(-400, 0, 240, 0);
  sea.addColorStop(0, "#14507e"); sea.addColorStop(0.8, "#1d7a9e"); sea.addColorStop(1, "#57c4ad");
  ctx.fillStyle = sea;
  ctx.beginPath();
  ctx.moveTo(-500, -500); ctx.lineTo(230, -500);
  for (let y = -500; y <= WORLD.h + 500; y += 120) ctx.lineTo(205 + Math.sin(y * 0.004 + 1.7) * 55, y);
  ctx.lineTo(-500, WORLD.h + 500); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,.5)"; ctx.lineWidth = 3;
  ctx.beginPath();
  for (let y = -400; y <= WORLD.h + 400; y += 60) {
    const x = 212 + Math.sin(y * 0.004 + 1.7) * 55 + Math.sin(t * 1.4 + y * 0.02) * 4;
    y === -400 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.stroke();
  // snowcap mountains along the north edge
  for (let i = 0; i < 9; i++) {
    const mx = 500 + i * 360, my = 130 + (i % 3) * 46, mw = 330, mh = 240 + (i % 4) * 36;
    if (mx < cam.x - 500 || mx > cam.x + view.w + 500 || my > cam.y + view.h + 400) continue;
    ctx.fillStyle = "#5b6b8c";
    ctx.beginPath(); ctx.moveTo(mx - mw / 2, my + mh / 2); ctx.lineTo(mx, my - mh / 2); ctx.lineTo(mx + mw / 2, my + mh / 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#7d8fb3";
    ctx.beginPath(); ctx.moveTo(mx, my - mh / 2); ctx.lineTo(mx + mw / 2, my + mh / 2); ctx.lineTo(mx + 30, my + mh / 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.moveTo(mx - 52, my - mh / 2 + 66); ctx.lineTo(mx, my - mh / 2); ctx.lineTo(mx + 52, my - mh / 2 + 66);
    ctx.lineTo(mx + 18, my - mh / 2 + 44); ctx.lineTo(mx - 6, my - mh / 2 + 62); ctx.lineTo(mx - 26, my - mh / 2 + 42); ctx.closePath(); ctx.fill();
  }
  // flowers under everything else
  for (const f of scatter.flowers) {
    if (f.x < cam.x - 30 || f.x > cam.x + view.w + 30 || f.y < cam.y - 30 || f.y > cam.y + view.h + 30) continue;
    ctx.fillStyle = f.c; ctx.beginPath(); ctx.arc(f.x, f.y, 2.6, 0, TAU); ctx.fill();
  }
}

function drawRiver(ctx, t) {
  const path = (width, style) => {
    ctx.strokeStyle = style; ctx.lineWidth = width; ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.beginPath();
    RIVER.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
  };
  path(118, "#d9c08a");       // sandy banks
  path(96, "#1d7a9e");
  path(72, "#2a9ec4");
  ctx.save();
  ctx.setLineDash([26, 34]); ctx.lineDashOffset = -t * 46;
  path(7, "rgba(255,255,255,.55)");
  ctx.restore();
  for (const b of BRIDGES) {
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.angle);
    ctx.fillStyle = "#8a5a33"; roundRect(ctx, -105, -34, 210, 68, 8); ctx.fill();
    ctx.fillStyle = "#a9713f";
    for (let i = -4; i <= 4; i++) ctx.fillRect(i * 23 - 9, -34, 18, 68);
    ctx.fillStyle = "#6e4525"; ctx.fillRect(-105, -40, 210, 9); ctx.fillRect(-105, 31, 210, 9);
    ctx.restore();
  }
}

function drawRoads(ctx, routeIds, t) {
  ctx.lineCap = "round";
  for (const [a, b] of ROADS) {
    const la = landmarkById(a), lb = landmarkById(b);
    const mx = (la.x + lb.x) / 2 + ((la.y - lb.y) * 0.12), my = (la.y + lb.y) / 2 + ((lb.x - la.x) * 0.12);
    for (const [w, style] of [[30, "rgba(120,90,55,.55)"], [22, "#d9bd8a"], [3, "rgba(255,255,255,.35)"]]) {
      ctx.strokeStyle = style; ctx.lineWidth = w;
      if (w === 3) ctx.setLineDash([16, 22]); else ctx.setLineDash([]);
      ctx.beginPath(); ctx.moveTo(la.x, la.y); ctx.quadraticCurveTo(mx, my, lb.x, lb.y); ctx.stroke();
    }
  }
  ctx.setLineDash([]);
  if (routeIds && routeIds.length > 1) {
    ctx.save();
    ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 7; ctx.lineCap = "round";
    ctx.setLineDash([4, 26]); ctx.lineDashOffset = -t * 90;
    ctx.shadowColor = "#ffd166"; ctx.shadowBlur = 10;
    ctx.beginPath();
    routeIds.forEach((id, i) => { const l = landmarkById(id); i ? ctx.lineTo(l.x, l.y) : ctx.moveTo(l.x, l.y); });
    ctx.stroke();
    ctx.restore();
  }
}

// ---------- landmarks ----------
function drawHouse(ctx, h) {
  ctx.save(); ctx.translate(h.x, h.y);
  ctx.fillStyle = "rgba(0,0,0,.22)"; ctx.beginPath(); ctx.ellipse(4, h.h / 2 + 6, h.w * 0.62, 10, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = "#f4ead5"; roundRect(ctx, -h.w / 2, -h.h / 2, h.w, h.h, 4); ctx.fill();
  ctx.fillStyle = h.roof;
  ctx.beginPath(); ctx.moveTo(-h.w / 2 - 7, -h.h / 2 + 4); ctx.lineTo(0, -h.h / 2 - 24); ctx.lineTo(h.w / 2 + 7, -h.h / 2 + 4); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#6e4525"; ctx.fillRect(-6, h.h / 2 - 20, 12, 20);
  ctx.fillStyle = "#ffe9a3"; ctx.fillRect(-h.w / 2 + 8, -8, 10, 10); ctx.fillRect(h.w / 2 - 18, -8, 10, 10);
  ctx.restore();
}

function drawLandmark(ctx, l, t, discovered) {
  ctx.save(); ctx.translate(l.x, l.y);
  // plaza
  ctx.fillStyle = "rgba(217,192,138,.85)";
  ctx.beginPath(); ctx.ellipse(0, 18, 92, 52, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = "rgba(140,105,60,.6)"; ctx.lineWidth = 3; ctx.stroke();
  const shadow = (w) => { ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.beginPath(); ctx.ellipse(6, 30, w, 14, 0, 0, TAU); ctx.fill(); };
  if (l.kind === "lighthouse") {
    shadow(46);
    for (let i = 0; i < 5; i++) { ctx.fillStyle = i % 2 ? "#e63946" : "#ffffff"; ctx.fillRect(-21 + i * 1.6, 26 - i * 34, 42 - i * 3.2, 34); }
    ctx.fillStyle = "#22304a"; ctx.fillRect(-17, -152, 34, 20);
    ctx.fillStyle = "#ffd166"; ctx.beginPath(); ctx.arc(0, -142, 10, 0, TAU); ctx.fill();
    ctx.save(); ctx.rotate(Math.sin(t * 0.5) * 0.7);
    const beam = ctx.createLinearGradient(0, -142, 330, -142);
    beam.addColorStop(0, "rgba(255,209,102,.5)"); beam.addColorStop(1, "rgba(255,209,102,0)");
    ctx.fillStyle = beam; ctx.beginPath(); ctx.moveTo(0, -142); ctx.lineTo(330, -196); ctx.lineTo(330, -88); ctx.closePath(); ctx.fill();
    ctx.restore();
  } else if (l.kind === "windmill") {
    shadow(52);
    ctx.fillStyle = "#f4ead5"; ctx.beginPath(); ctx.moveTo(-34, 30); ctx.lineTo(-20, -96); ctx.lineTo(20, -96); ctx.lineTo(34, 30); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#b85450"; ctx.beginPath(); ctx.moveTo(-27, -94); ctx.lineTo(0, -128); ctx.lineTo(27, -94); ctx.closePath(); ctx.fill();
    ctx.save(); ctx.translate(0, -104); ctx.rotate(t * 0.9);
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = "#fff8e6"; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(20, -30); ctx.lineTo(14, -88); ctx.lineTo(-4, -88); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#8a5a33"; ctx.lineWidth = 3; ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = "#6e4525"; ctx.fillRect(-8, 2, 16, 28);
  } else if (l.kind === "castle") {
    shadow(105);
    ctx.fillStyle = "#8d99ae"; roundRect(ctx, -86, -78, 172, 112, 8); ctx.fill();
    ctx.fillStyle = "#a8b4c8";
    for (const tx of [-86, 52]) { roundRect(ctx, tx, -132, 34, 166, 6); ctx.fill(); }
    ctx.fillStyle = "#5e548e";
    for (const tx of [-69, 69]) { ctx.beginPath(); ctx.moveTo(tx - 26, -128); ctx.lineTo(tx, -182); ctx.lineTo(tx + 26, -128); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = "#ffd166";
    for (const [wx, wy] of [[-69, -100], [69, -100], [-38, -44], [30, -44], [0, -64]]) ctx.fillRect(wx - 5, wy, 10, 15);
    ctx.fillStyle = "#3b2f4a"; ctx.beginPath(); ctx.arc(0, 34, 26, Math.PI, 0); ctx.fillRect(-26, 8, 52, 26); ctx.fill();
    ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, -182); ctx.lineTo(0, -214); ctx.stroke();
    ctx.fillStyle = "#e63946"; ctx.beginPath(); ctx.moveTo(0, -214); ctx.lineTo(34 + Math.sin(t * 6) * 4, -204); ctx.lineTo(0, -194); ctx.closePath(); ctx.fill();
  } else if (l.kind === "observatory") {
    shadow(66);
    ctx.fillStyle = "#dbe7f5"; roundRect(ctx, -52, -52, 104, 86, 8); ctx.fill();
    ctx.fillStyle = "#4361ee"; ctx.beginPath(); ctx.arc(0, -52, 56, Math.PI, 0); ctx.fill();
    ctx.fillStyle = "#0b1626"; roundRect(ctx, -9, -118, 18, 52, 6); ctx.fill();
    ctx.save(); ctx.translate(6, -96); ctx.rotate(-0.7);
    ctx.fillStyle = "#ffd166"; roundRect(ctx, 0, -9, 92, 18, 9); ctx.fill();
    ctx.fillStyle = "#8be9fd"; ctx.beginPath(); ctx.arc(92, 0, 11, 0, TAU); ctx.fill();
    ctx.restore();
    ctx.fillStyle = "#ffe9a3"; ctx.fillRect(-34, -26, 14, 18); ctx.fillRect(20, -26, 14, 18);
  } else if (l.kind === "falls") {
    ctx.fillStyle = "#6b7f9e";
    ctx.beginPath(); ctx.moveTo(-95, 44); ctx.lineTo(-60, -120); ctx.lineTo(30, -150); ctx.lineTo(95, 44); ctx.closePath(); ctx.fill();
    const fall = ctx.createLinearGradient(0, -140, 0, 60);
    fall.addColorStop(0, "#bdefff"); fall.addColorStop(1, "#2a9ec4");
    ctx.fillStyle = fall; roundRect(ctx, -26, -142, 52, 196, 20); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.8)"; ctx.lineWidth = 4; ctx.setLineDash([18, 16]); ctx.lineDashOffset = -t * 130;
    for (const fx of [-14, 0, 14]) { ctx.beginPath(); ctx.moveTo(fx, -138); ctx.lineTo(fx, 50); ctx.stroke(); }
    ctx.setLineDash([]);
    ctx.fillStyle = "rgba(255,255,255,.75)";
    for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(-34 + i * 12, 56 + Math.sin(t * 5 + i) * 4, 13 - (i % 3) * 3, 0, TAU); ctx.fill(); }
  } else if (l.kind === "grove") {
    for (const [tx, ty, s] of [[0, -40, 1.7], [-62, 8, 1.25], [62, 10, 1.3], [-30, 34, 1.0], [38, 38, 1.05]]) {
      ctx.fillStyle = "#5c3d21"; ctx.fillRect(tx - 7 * s, ty, 14 * s, 42 * s);
      ctx.fillStyle = "#2d6a4f"; ctx.beginPath(); ctx.arc(tx, ty - 26 * s, 40 * s, 0, TAU); ctx.fill();
      ctx.fillStyle = "#40916c"; ctx.beginPath(); ctx.arc(tx - 16 * s, ty - 44 * s, 27 * s, 0, TAU); ctx.fill();
      ctx.fillStyle = "#74c69d"; ctx.beginPath(); ctx.arc(tx + 14 * s, ty - 52 * s, 20 * s, 0, TAU); ctx.fill();
      ctx.fillStyle = "#ffd166";
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(tx + Math.sin(i * 2.4 + t) * 26 * s, ty - 30 * s + Math.cos(i * 1.9) * 18 * s, 3.4, 0, TAU); ctx.fill(); }
    }
  } else if (l.kind === "harbor" || l.kind === "dock") {
    ctx.fillStyle = "#8a5a33"; ctx.fillRect(-150, 6, 190, 16); ctx.fillRect(-150, 44, 150, 14);
    for (let i = 0; i < 6; i++) ctx.fillRect(-146 + i * 34, 6, 7, 52);
    for (const [bx, by, sail] of [[-118, -34, "#ffffff"], [-58, 74, "#ffd166"], [30, -52, "#ff8fab"]]) {
      ctx.save(); ctx.translate(bx, by + Math.sin(t * 1.6 + bx) * 3);
      ctx.fillStyle = "#7c4a2d"; ctx.beginPath(); ctx.moveTo(-34, 8); ctx.lineTo(34, 8); ctx.lineTo(22, 24); ctx.lineTo(-22, 24); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#5c3d21"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(0, -52); ctx.stroke();
      ctx.fillStyle = sail; ctx.beginPath(); ctx.moveTo(2, -50); ctx.lineTo(30, 4); ctx.lineTo(2, 4); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    drawHouse(ctx, { x: 52, y: -18, w: 62, h: 46, roof: "#2a9d8f" });
  } else if (l.kind === "market") {
    for (let i = 0; i < 5; i++) {
      const sx = -96 + i * 48, sy = (i % 2) * 44 - 16;
      ctx.fillStyle = "#8a5a33"; ctx.fillRect(sx - 20, sy, 40, 24);
      ctx.fillStyle = ["#e63946", "#ffb454", "#2a9d8f", "#4361ee", "#ff8fab"][i];
      ctx.beginPath(); ctx.moveTo(sx - 27, sy + 2); ctx.lineTo(sx, sy - 26); ctx.lineTo(sx + 27, sy + 2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,.85)";
      ctx.beginPath(); ctx.moveTo(sx - 9, sy - 15); ctx.lineTo(sx, sy - 26); ctx.lineTo(sx + 9, sy - 15); ctx.lineTo(sx, sy - 8); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#ffd166"; ctx.beginPath(); ctx.arc(sx - 10, sy + 10, 5, 0, TAU); ctx.arc(sx + 4, sy + 12, 5, 0, TAU); ctx.fill();
    }
  } else if (l.kind === "forge") {
    shadow(70);
    ctx.fillStyle = "#6d6875"; roundRect(ctx, -58, -34, 116, 68, 8); ctx.fill();
    ctx.fillStyle = "#3b2f4a"; ctx.beginPath(); ctx.moveTo(-68, -30); ctx.lineTo(0, -84); ctx.lineTo(68, -30); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#57534e"; ctx.fillRect(34, -118, 22, 58);
    ctx.fillStyle = "rgba(255,255,255,.65)";
    for (let i = 0; i < 4; i++) { const ph = (t * 0.35 + i * 0.25) % 1; ctx.beginPath(); ctx.arc(45 + Math.sin(ph * 9) * 9, -126 - ph * 64, 8 + ph * 15, 0, TAU); ctx.fill(); }
    ctx.fillStyle = "#ff7a2f"; roundRect(ctx, -24, -8, 48, 34, 12); ctx.fill();
    ctx.fillStyle = "#ffd166"; roundRect(ctx, -13, 0, 26, 24, 9); ctx.fill();
  } else if (l.kind === "shrine") {
    shadow(80);
    ctx.fillStyle = "#f4ead5";
    for (const px of [-58, -20, 20, 58]) roundRect(ctx, px - 8, -72, 16, 104, 5), ctx.fill();
    ctx.fillStyle = "#e9c46a"; ctx.beginPath(); ctx.moveTo(-84, -70); ctx.lineTo(0, -122); ctx.lineTo(84, -70); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#fff3b0"; ctx.beginPath(); ctx.arc(0, -34, 24 + Math.sin(t * 2.4) * 2.5, 0, TAU); ctx.fill();
    ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 4;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + t * 0.25;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * 32, -34 + Math.sin(a) * 32); ctx.lineTo(Math.cos(a) * 44, -34 + Math.sin(a) * 44); ctx.stroke();
    }
  } else { // village
    drawHouse(ctx, { x: -52, y: -14, w: 66, h: 48, roof: "#b85450" });
    drawHouse(ctx, { x: 46, y: -26, w: 58, h: 44, roof: "#2a9d8f" });
    drawHouse(ctx, { x: 2, y: 30, w: 72, h: 50, roof: "#7c5cbf" });
    ctx.fillStyle = "#9aa5b1"; ctx.beginPath(); ctx.arc(-4, -52, 17, 0, TAU); ctx.fill();
    ctx.fillStyle = "#2a9ec4"; ctx.beginPath(); ctx.arc(-4, -54, 12, 0, TAU); ctx.fill();
  }
  ctx.restore();
  // nameplate
  ctx.save();
  ctx.font = "700 19px Georgia, serif";
  const w = ctx.measureText(l.name).width + 30;
  panel(ctx, l.x - w / 2, l.y + 62, w, 32, discovered ? 0.78 : 0.55);
  text(ctx, (discovered ? "◆ " : "◇ ") + l.name, l.x, l.y + 79, 19, discovered ? "#ffe9a3" : "#cfd8e3", "center");
  ctx.restore();
}

// ---------- characters & vehicle ----------
export function drawCourier(ctx, p, t, carrying) {
  ctx.save(); ctx.translate(p.x, p.y);
  ctx.fillStyle = "rgba(0,0,0,.28)"; ctx.beginPath(); ctx.ellipse(0, 20, 17, 6, 0, 0, TAU); ctx.fill();
  const bob = Math.abs(Math.sin(p.walkPhase)) * 3;
  const swing = Math.sin(p.walkPhase) * 9;
  ctx.strokeStyle = "#33415c"; ctx.lineWidth = 7; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(0, 4 - bob); ctx.lineTo(-6 + swing * 0.5, 20); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 4 - bob); ctx.lineTo(6 - swing * 0.5, 20); ctx.stroke();
  // cloak
  ctx.fillStyle = "#c2255c";
  ctx.beginPath(); ctx.moveTo(-13, 10 - bob); ctx.quadraticCurveTo(-16, -18 - bob, 0, -22 - bob);
  ctx.quadraticCurveTo(16, -18 - bob, 13, 10 - bob); ctx.quadraticCurveTo(0, 16 - bob, -13, 10 - bob); ctx.fill();
  ctx.fillStyle = "#e64980"; roundRect(ctx, -11, -20 - bob, 22, 26, 8); ctx.fill();
  // satchel / parcel
  ctx.fillStyle = carrying ? "#ffd166" : "#8a5a33";
  roundRect(ctx, 8, -12 - bob, 15, 13, 3); ctx.fill();
  ctx.strokeStyle = "#6e4525"; ctx.lineWidth = 2; ctx.strokeRect(8, -12 - bob, 15, 13);
  // head + hood + scarf
  ctx.fillStyle = "#f2c49b"; ctx.beginPath(); ctx.arc(0, -30 - bob, 11, 0, TAU); ctx.fill();
  ctx.fillStyle = "#862e4f"; ctx.beginPath(); ctx.arc(0, -33 - bob, 12.5, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  ctx.fillStyle = "#ffd166"; roundRect(ctx, -10, -22 - bob, 20, 6, 3); ctx.fill();
  ctx.fillStyle = "#22304a";
  ctx.beginPath(); ctx.arc(-4, -30 - bob, 1.7, 0, TAU); ctx.arc(4, -30 - bob, 1.7, 0, TAU); ctx.fill();
  ctx.restore();
}

export function drawCart(ctx, c, t, driving) {
  ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.angle);
  ctx.fillStyle = "rgba(0,0,0,.3)"; ctx.beginPath(); ctx.ellipse(2, 10, 52, 24, 0, 0, TAU); ctx.fill();
  // wheels
  for (const [wx, wy] of [[-30, -24], [30, -24], [-30, 24], [30, 24]]) {
    ctx.save(); ctx.translate(wx, wy); ctx.rotate(c.wheelSpin || 0);
    ctx.fillStyle = "#3b2f2f"; ctx.beginPath(); ctx.arc(0, 0, 13, 0, TAU); ctx.fill();
    ctx.strokeStyle = "#d9bd8a"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-11, 0); ctx.lineTo(11, 0); ctx.moveTo(0, -11); ctx.lineTo(0, 11); ctx.stroke();
    ctx.restore();
  }
  // bed + canopy + cargo
  ctx.fillStyle = "#8a5a33"; roundRect(ctx, -46, -26, 92, 52, 10); ctx.fill();
  ctx.fillStyle = "#a9713f"; roundRect(ctx, -46, -26, 92, 14, 7); ctx.fill();
  ctx.fillStyle = "#2a9d8f";
  ctx.beginPath(); ctx.moveTo(-38, -24); ctx.quadraticCurveTo(-6, -52, 30, -24); ctx.lineTo(30, 24);
  ctx.quadraticCurveTo(-6, 2, -38, 24); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,.35)";
  ctx.beginPath(); ctx.moveTo(-38, -24); ctx.quadraticCurveTo(-6, -52, 30, -24); ctx.lineTo(18, -24);
  ctx.quadraticCurveTo(-8, -42, -26, -24); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ffd166"; roundRect(ctx, -42, -14, 20, 18, 3); ctx.fill();
  ctx.fillStyle = "#ff8fab"; roundRect(ctx, -42, 6, 18, 15, 3); ctx.fill();
  // lanterns
  for (const ly of [-20, 20]) {
    ctx.fillStyle = "#ffe9a3"; ctx.beginPath(); ctx.arc(48, ly, 6, 0, TAU); ctx.fill();
    ctx.strokeStyle = "#6e4525"; ctx.lineWidth = 2; ctx.stroke();
  }
  if (driving) {
    ctx.fillStyle = "#f2c49b"; ctx.beginPath(); ctx.arc(34, 0, 9, 0, TAU); ctx.fill();
    ctx.fillStyle = "#862e4f"; ctx.beginPath(); ctx.arc(34, -3, 10, Math.PI, TAU); ctx.fill();
  }
  ctx.restore();
}

function drawNpc(ctx, n, t) {
  ctx.save(); ctx.translate(n.x, n.y);
  ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.beginPath(); ctx.ellipse(0, 17, 14, 5, 0, 0, TAU); ctx.fill();
  const bob = Math.sin(t * 2 + n.seed) * 1.6;
  ctx.fillStyle = n.color;
  ctx.beginPath(); ctx.moveTo(-11, 14); ctx.quadraticCurveTo(-13, -14 - bob, 0, -17 - bob);
  ctx.quadraticCurveTo(13, -14 - bob, 11, 14); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#f2c49b"; ctx.beginPath(); ctx.arc(0, -24 - bob, 9.5, 0, TAU); ctx.fill();
  ctx.fillStyle = "#4a3525"; ctx.beginPath(); ctx.arc(0, -27 - bob, 10, Math.PI, TAU); ctx.fill();
  ctx.restore();
  text(ctx, n.name, n.x, n.y - 46, 15, "#ffffff", "center", 700, "Verdana, sans-serif");
}

// ---------- world scene ----------
export function drawWorld(ctx, state, view) {
  const { cam, scatter, t } = state;
  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  drawTerrain(ctx, cam, view, scatter, t);
  drawRoads(ctx, state.routeIds, t);
  drawRiver(ctx, t);
  for (const h of scatter.houses) {
    if (h.x < cam.x - 160 || h.x > cam.x + view.w + 160 || h.y < cam.y - 200 || h.y > cam.y + view.h + 160) continue;
    drawHouse(ctx, h);
  }
  for (const l of LANDMARKS) {
    if (l.x < cam.x - 460 || l.x > cam.x + view.w + 460 || l.y < cam.y - 520 || l.y > cam.y + view.h + 320) continue;
    drawLandmark(ctx, l, t, state.discovered.has(l.id));
  }
  // trees & rocks, depth-sorted with actors
  const actors = [];
  for (const tr of scatter.trees) {
    if (tr.x < cam.x - 90 || tr.x > cam.x + view.w + 90 || tr.y < cam.y - 140 || tr.y > cam.y + view.h + 90) continue;
    actors.push({ y: tr.y, draw: () => {
      ctx.fillStyle = "rgba(0,0,0,.2)"; ctx.beginPath(); ctx.ellipse(tr.x + 4, tr.y + 4, 22 * tr.s, 7 * tr.s, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = "#5c3d21"; ctx.fillRect(tr.x - 4 * tr.s, tr.y - 16 * tr.s, 8 * tr.s, 20 * tr.s);
      const greens = ["#40916c", "#52b788", "#2d6a4f", "#74c69d"];
      ctx.fillStyle = greens[Math.floor(tr.hue * 4) % 4];
      ctx.beginPath(); ctx.arc(tr.x, tr.y - 34 * tr.s, 27 * tr.s, 0, TAU); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,.14)";
      ctx.beginPath(); ctx.arc(tr.x - 9 * tr.s, tr.y - 44 * tr.s, 15 * tr.s, 0, TAU); ctx.fill();
      if (tr.hue > 0.82) { ctx.fillStyle = "#ff8fab"; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(tr.x + Math.sin(i * 2.1) * 16 * tr.s, tr.y - 34 * tr.s + Math.cos(i * 1.7) * 12 * tr.s, 3.2, 0, TAU); ctx.fill(); } }
    }});
  }
  for (const r of scatter.rocks) {
    if (r.x < cam.x - 80 || r.x > cam.x + view.w + 80 || r.y < cam.y - 80 || r.y > cam.y + view.h + 80) continue;
    actors.push({ y: r.y, draw: () => {
      ctx.save(); ctx.translate(r.x, r.y); ctx.rotate(r.rot);
      ctx.fillStyle = "#8d99ae"; ctx.beginPath();
      ctx.moveTo(-16 * r.s, 8 * r.s); ctx.lineTo(-8 * r.s, -12 * r.s); ctx.lineTo(10 * r.s, -14 * r.s); ctx.lineTo(17 * r.s, 7 * r.s); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,.25)"; ctx.beginPath(); ctx.moveTo(-8 * r.s, -12 * r.s); ctx.lineTo(10 * r.s, -14 * r.s); ctx.lineTo(4 * r.s, 2 * r.s); ctx.closePath(); ctx.fill();
      ctx.restore();
    }});
  }
  for (const lamp of scatter.lamps) {
    if (lamp.x < cam.x - 60 || lamp.x > cam.x + view.w + 60 || lamp.y < cam.y - 120 || lamp.y > cam.y + view.h + 60) continue;
    actors.push({ y: lamp.y, draw: () => {
      ctx.strokeStyle = "#3b2f2f"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(lamp.x, lamp.y); ctx.lineTo(lamp.x, lamp.y - 40); ctx.stroke();
      const glow = ctx.createRadialGradient(lamp.x, lamp.y - 46, 2, lamp.x, lamp.y - 46, 42);
      glow.addColorStop(0, "rgba(255,233,163,.85)"); glow.addColorStop(1, "rgba(255,233,163,0)");
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(lamp.x, lamp.y - 46, 42, 0, TAU); ctx.fill();
      ctx.fillStyle = "#ffe9a3"; ctx.beginPath(); ctx.arc(lamp.x, lamp.y - 46, 6, 0, TAU); ctx.fill();
    }});
  }
  for (const n of state.npcs) actors.push({ y: n.y, draw: () => drawNpc(ctx, n, t) });
  actors.push({ y: state.cart.y + 6, draw: () => drawCart(ctx, state.cart, t, state.driving) });
  if (!state.driving) actors.push({ y: state.player.y, draw: () => drawCourier(ctx, state.player, t, state.carrying) });
  actors.sort((a, b) => a.y - b.y).forEach((a) => a.draw());

  // objective beacon
  const target = state.objective;
  if (target) {
    const pulse = 1 + Math.sin(t * 3.2) * 0.14;
    ctx.save();
    ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 5;
    ctx.shadowColor = "#ffd166"; ctx.shadowBlur = 16;
    ctx.beginPath(); ctx.ellipse(target.x, target.y + 14, 64 * pulse, 30 * pulse, 0, 0, TAU); ctx.stroke();
    ctx.fillStyle = "#ffd166";
    const bobY = Math.sin(t * 3.2) * 9;
    ctx.beginPath(); ctx.moveTo(target.x, target.y - 168 + bobY); ctx.lineTo(target.x - 20, target.y - 206 + bobY); ctx.lineTo(target.x + 20, target.y - 206 + bobY); ctx.closePath(); ctx.fill();
    text(ctx, state.carrying ? "DELIVER HERE" : "PICK UP HERE", target.x, target.y - 232 + bobY, 21, "#ffd166", "center", 800, "Verdana, sans-serif");
    ctx.restore();
  }
  // particles
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  // day-cycle tint + vignette
  const dusk = state.dusk; // 0 noon .. 1 dusk
  if (dusk > 0.02) {
    ctx.fillStyle = `rgba(255,122,60,${dusk * 0.10})`; ctx.fillRect(0, 0, view.w, view.h);
    ctx.fillStyle = `rgba(20,16,64,${dusk * 0.15})`; ctx.fillRect(0, 0, view.w, view.h);
  }
  const vig = ctx.createRadialGradient(view.w / 2, view.h / 2, view.h * 0.42, view.w / 2, view.h / 2, view.h * 0.95);
  vig.addColorStop(0, "rgba(0,0,0,0)"); vig.addColorStop(1, "rgba(4,10,24,.42)");
  ctx.fillStyle = vig; ctx.fillRect(0, 0, view.w, view.h);
}

// ---------- HUD ----------
export function drawHud(ctx, state, view) {
  const q = QUESTS[state.questIndex];
  // quest tracker, top-left
  panel(ctx, 22, 22, 430, q ? 132 : 92);
  text(ctx, "✉  COURIER'S LEDGER", 44, 50, 17, "#ffd166", "left", 800, "Verdana, sans-serif");
  if (q) {
    const dest = landmarkById(state.carrying ? q.to : q.from);
    text(ctx, state.carrying ? `Deliver the ${q.item}` : `Collect the ${q.item}`, 44, 82, 24, "#ffffff");
    text(ctx, `${state.carrying ? "to" : "from"} ${dest.name}  ·  reward ${q.reward} gold`, 44, 112, 18, "#bcd3ea", "left", 600, "Verdana, sans-serif");
    const dist = Math.round(Math.hypot(dest.x - state.focus.x, dest.y - state.focus.y));
    text(ctx, `route ${dist} paces  ·  delivery ${state.questIndex + 1} of ${QUESTS.length}`, 44, 136, 16, "#8be9fd", "left", 600, "Verdana, sans-serif");
  } else {
    text(ctx, "Every delivery is done. The vale is yours.", 44, 86, 21, "#ffffff");
  }
  // gold + discovered, top-center
  panel(ctx, view.w / 2 - 170, 22, 340, 52);
  text(ctx, `◉ ${state.gold} gold`, view.w / 2 - 86, 49, 22, "#ffd166", "center", 800, "Verdana, sans-serif");
  text(ctx, `◆ ${state.discovered.size}/${LANDMARKS.length} places`, view.w / 2 + 86, 49, 20, "#a7f3d0", "center", 700, "Verdana, sans-serif");
  // clock
  const hour = 8 + state.dusk * 11;
  const hh = Math.floor(hour), mm = Math.floor((hour - hh) * 60);
  text(ctx, `☀ ${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`, view.w - 330, 49, 20, "#ffe9a3", "right", 700, "Verdana, sans-serif");
  drawMinimap(ctx, state, view);
  // controls strip, bottom-left
  panel(ctx, 22, view.h - 64, 560, 44, 0.66);
  text(ctx, state.driving
    ? "W A S D drive · SPACE brake · E step out · M map · SHIFT boost"
    : "W A S D walk · SHIFT run · E ride the cart · M map · F talk",
    40, view.h - 41, 16.5, "#dbe7f5", "left", 600, "Verdana, sans-serif");
  if (state.toast) {
    ctx.save(); ctx.globalAlpha = Math.min(1, state.toast.life);
    panel(ctx, view.w / 2 - 320, view.h - 138, 640, 56, 0.9);
    text(ctx, state.toast.text, view.w / 2, view.h - 109, 21, "#ffe9a3", "center");
    ctx.restore();
  }
  if (state.dialogue) {
    panel(ctx, view.w / 2 - 430, view.h - 252, 860, 96, 0.94);
    text(ctx, state.dialogue.who, view.w / 2 - 396, view.h - 222, 18, "#ffd166", "left", 800, "Verdana, sans-serif");
    wrapText(ctx, `“${state.dialogue.line}”`, view.w / 2 - 396, view.h - 192, 790, 22, "#ffffff");
  }
}

function wrapText(ctx, s, x, y, maxW, size, color) {
  ctx.save(); ctx.font = `600 ${size}px Georgia, serif`; ctx.fillStyle = color; ctx.textBaseline = "middle";
  const words = s.split(" "); let line = "", yy = y;
  for (const w of words) {
    if (ctx.measureText(line + w).width > maxW) { ctx.fillText(line, x, yy); line = ""; yy += size + 6; }
    line += w + " ";
  }
  ctx.fillText(line, x, yy);
  ctx.restore();
}

function drawMinimap(ctx, state, view) {
  const mw = 284, mh = 210, mx = view.w - mw - 22, my = 22;
  panel(ctx, mx - 8, my - 8, mw + 16, mh + 16, 0.88);
  const sx = (x) => mx + (x / WORLD.w) * mw, sy = (y) => my + (y / WORLD.h) * mh;
  ctx.save();
  roundRect(ctx, mx, my, mw, mh, 10); ctx.clip();
  ctx.fillStyle = "#2d6a4f"; ctx.fillRect(mx, my, mw, mh);
  ctx.fillStyle = "#1d7a9e"; ctx.fillRect(mx, my, mw * 0.075, mh);
  ctx.strokeStyle = "#2a9ec4"; ctx.lineWidth = 5; ctx.beginPath();
  RIVER.forEach(([x, y], i) => (i ? ctx.lineTo(sx(x), sy(y)) : ctx.moveTo(sx(x), sy(y)))); ctx.stroke();
  ctx.strokeStyle = "rgba(217,189,138,.9)"; ctx.lineWidth = 2.4;
  for (const [a, b] of ROADS) {
    const la = landmarkById(a), lb = landmarkById(b);
    ctx.beginPath(); ctx.moveTo(sx(la.x), sy(la.y)); ctx.lineTo(sx(lb.x), sy(lb.y)); ctx.stroke();
  }
  if (state.routeIds && state.routeIds.length > 1) {
    ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 3.4; ctx.setLineDash([5, 5]);
    ctx.beginPath();
    state.routeIds.forEach((id, i) => { const l = landmarkById(id); i ? ctx.lineTo(sx(l.x), sy(l.y)) : ctx.moveTo(sx(l.x), sy(l.y)); });
    ctx.stroke(); ctx.setLineDash([]);
  }
  for (const l of LANDMARKS) {
    ctx.fillStyle = state.discovered.has(l.id) ? l.color : "rgba(255,255,255,.45)";
    ctx.beginPath(); ctx.arc(sx(l.x), sy(l.y), 4.6, 0, TAU); ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,.5)"; ctx.lineWidth = 1.2; ctx.stroke();
  }
  if (state.objective) {
    ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(sx(state.objective.x), sy(state.objective.y), 10 + Math.sin(state.t * 4) * 2.4, 0, TAU); ctx.stroke();
  }
  // cart + player arrows
  ctx.fillStyle = "#2a9d8f"; ctx.beginPath(); ctx.arc(sx(state.cart.x), sy(state.cart.y), 4.4, 0, TAU); ctx.fill();
  ctx.save(); ctx.translate(sx(state.focus.x), sy(state.focus.y)); ctx.rotate(state.focus.angle + Math.PI / 2);
  ctx.fillStyle = "#ffffff"; ctx.strokeStyle = "#c2255c"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(6, 7); ctx.lineTo(0, 3); ctx.lineTo(-6, 7); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.restore();
  text(ctx, "AURELIA VALE · M", mx + mw / 2, my + mh - 13, 13.5, "#ffe9a3", "center", 800, "Verdana, sans-serif");
}

// ---------- full map ----------
export function drawFullMap(ctx, state, view) {
  ctx.fillStyle = "rgba(6,14,28,.72)"; ctx.fillRect(0, 0, view.w, view.h);
  let mw = Math.min(view.w - 120, 1180), mh = mw * (WORLD.h / WORLD.w);
  if (mh > view.h - 196) { mh = view.h - 196; mw = mh * (WORLD.w / WORLD.h); }
  const mx = (view.w - mw) / 2, my = (view.h - mh) / 2 + 26;
  const sx = (x) => mx + (x / WORLD.w) * mw, sy = (y) => my + (y / WORLD.h) * mh;
  panel(ctx, mx - 22, my - 74, mw + 44, mh + 118, 0.96);
  text(ctx, "🗺  THE VALE OF AURELIA", view.w / 2, my - 44, 34, "#ffe9a3", "center", 800);
  ctx.save(); roundRect(ctx, mx, my, mw, mh, 14); ctx.clip();
  const grad = ctx.createLinearGradient(0, my, 0, my + mh);
  grad.addColorStop(0, "#2d6a4f"); grad.addColorStop(1, "#74a95c");
  ctx.fillStyle = grad; ctx.fillRect(mx, my, mw, mh);
  ctx.fillStyle = "#1d7a9e"; ctx.fillRect(mx, my, mw * 0.07, mh);
  ctx.fillStyle = "#5b6b8c";
  for (let i = 0; i < 9; i++) {
    const px = sx(500 + i * 360), py = sy(150);
    ctx.beginPath(); ctx.moveTo(px - 52, py + 34); ctx.lineTo(px, py - 44); ctx.lineTo(px + 52, py + 34); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.moveTo(px - 15, py - 22); ctx.lineTo(px, py - 44); ctx.lineTo(px + 15, py - 22); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#5b6b8c";
  }
  ctx.strokeStyle = "#2a9ec4"; ctx.lineWidth = 13; ctx.lineCap = "round"; ctx.beginPath();
  RIVER.forEach(([x, y], i) => (i ? ctx.lineTo(sx(x), sy(y)) : ctx.moveTo(sx(x), sy(y)))); ctx.stroke();
  ctx.strokeStyle = "#d9bd8a"; ctx.lineWidth = 5;
  for (const [a, b] of ROADS) {
    const la = landmarkById(a), lb = landmarkById(b);
    ctx.beginPath(); ctx.moveTo(sx(la.x), sy(la.y)); ctx.lineTo(sx(lb.x), sy(lb.y)); ctx.stroke();
  }
  if (state.routeIds && state.routeIds.length > 1) {
    ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 6; ctx.setLineDash([12, 10]); ctx.lineDashOffset = -state.t * 60;
    ctx.beginPath();
    state.routeIds.forEach((id, i) => { const l = landmarkById(id); i ? ctx.lineTo(sx(l.x), sy(l.y)) : ctx.moveTo(sx(l.x), sy(l.y)); });
    ctx.stroke(); ctx.setLineDash([]);
  }
  ctx.restore();
  for (const l of LANDMARKS) {
    const seen = state.discovered.has(l.id);
    ctx.fillStyle = seen ? l.color : "rgba(255,255,255,.5)";
    ctx.beginPath(); ctx.arc(sx(l.x), sy(l.y), 9, 0, TAU); ctx.fill();
    ctx.strokeStyle = "#0b1626"; ctx.lineWidth = 2.4; ctx.stroke();
    text(ctx, seen ? l.name : "· · ·", sx(l.x), sy(l.y) - 24, 19, seen ? "#ffffff" : "#bcd3ea", "center", 700, "Verdana, sans-serif");
  }
  if (state.objective) {
    ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(sx(state.objective.x), sy(state.objective.y), 22 + Math.sin(state.t * 4) * 4, 0, TAU); ctx.stroke();
    text(ctx, "★ objective", sx(state.objective.x), sy(state.objective.y) + 40, 19, "#ffd166", "center", 800, "Verdana, sans-serif");
  }
  ctx.save(); ctx.translate(sx(state.focus.x), sy(state.focus.y)); ctx.rotate(state.focus.angle + Math.PI / 2);
  ctx.fillStyle = "#ffffff"; ctx.strokeStyle = "#c2255c"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(11, 12); ctx.lineTo(0, 5); ctx.lineTo(-11, 12); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  text(ctx, "you are here", sx(state.focus.x), sy(state.focus.y) + 34, 17, "#ffffff", "center", 700, "Verdana, sans-serif");
  const q = QUESTS[state.questIndex];
  text(ctx, q
    ? `Golden route: ${state.routeIds.map((id) => landmarkById(id).name).join("  →  ")}   ·   press M or ESC to return`
    : "Press M or ESC to return to the vale",
    view.w / 2, my + mh + 30, 19, "#ffe9a3", "center", 600, "Verdana, sans-serif");
}

// ---------- title & win ----------
export function drawTitle(ctx, state, view) {
  const g = ctx.createLinearGradient(0, 0, 0, view.h);
  g.addColorStop(0, "rgba(8,18,38,.18)"); g.addColorStop(0.62, "rgba(8,18,38,.34)"); g.addColorStop(1, "rgba(8,18,38,.78)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, view.w, view.h);
  text(ctx, "✦  AN OPEN WORLD COURIER TALE  ✦", view.w / 2, 96, 21, "#ffe9a3", "center", 800, "Verdana, sans-serif");
  ctx.save();
  ctx.font = "900 118px Georgia, serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.shadowColor = "rgba(0,0,0,.65)"; ctx.shadowBlur = 22; ctx.shadowOffsetY = 6;
  const tg = ctx.createLinearGradient(0, 120, 0, 240);
  tg.addColorStop(0, "#fff8e6"); tg.addColorStop(0.55, "#ffd166"); tg.addColorStop(1, "#f4a259");
  ctx.fillStyle = tg; ctx.fillText("AURELIA VALE", view.w / 2, 182);
  ctx.restore();
  text(ctx, "Cross a living valley on foot and by cart — 12 landmarks, one river, eight deliveries before dusk.",
    view.w / 2, 262, 25, "#ffffff", "center", 600);
  const cards = [
    ["🗺  EXPLORE", "A 3400-pace valley: harbor,\ncastle, falls & observatory"],
    ["🧭  FOLLOW THE ROUTE", "Golden roads on the map\nlead every delivery home"],
    ["🛒  WALK OR DRIVE", "Stroll the grove, then take\nthe cart and boost the hills"],
    ["✉  DELIVER BY DUSK", "Eight parcels, eight stories,\none Dawn Bell to ring"],
  ];
  const cw = 292, gap = 22, total = cards.length * cw + (cards.length - 1) * gap;
  cards.forEach(([head, body], i) => {
    const x = (view.w - total) / 2 + i * (cw + gap), y = view.h - 292;
    panel(ctx, x, y, cw, 128, 0.84);
    text(ctx, head, x + cw / 2, y + 34, 20, "#ffd166", "center", 800, "Verdana, sans-serif");
    body.split("\n").forEach((line, j) => text(ctx, line, x + cw / 2, y + 72 + j * 27, 18.5, "#eaf2fb", "center", 600, "Verdana, sans-serif"));
  });
  const pulse = 1 + Math.sin(state.t * 3.4) * 0.025;
  ctx.save(); ctx.translate(view.w / 2, view.h - 104); ctx.scale(pulse, pulse);
  roundRect(ctx, -270, -36, 540, 72, 36);
  const bg = ctx.createLinearGradient(0, -36, 0, 36);
  bg.addColorStop(0, "#ffd166"); bg.addColorStop(1, "#f4a259");
  ctx.fillStyle = bg; ctx.fill();
  ctx.strokeStyle = "#fff3b0"; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, "▶  PRESS ENTER OR CLICK TO RIDE", 0, 2, 27, "#3b2f4a", "center", 900, "Verdana, sans-serif");
  ctx.restore();
  text(ctx, "WASD move · E enter cart · M world map · F talk · SHIFT run / boost",
    view.w / 2, view.h - 38, 17, "#bcd3ea", "center", 600, "Verdana, sans-serif");
}

export function drawWin(ctx, state, view) {
  ctx.fillStyle = "rgba(10,10,44,.58)"; ctx.fillRect(0, 0, view.w, view.h);
  panel(ctx, view.w / 2 - 430, view.h / 2 - 270, 860, 540, 0.94);
  text(ctx, "🔔", view.w / 2, view.h / 2 - 196, 76, "#ffd166", "center");
  text(ctx, "THE DAWN BELL RINGS", view.w / 2, view.h / 2 - 116, 54, "#ffe9a3", "center", 900);
  text(ctx, "Eight deliveries, twelve landmarks, one whole valley crossed before dusk.", view.w / 2, view.h / 2 - 56, 23, "#ffffff", "center", 600);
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

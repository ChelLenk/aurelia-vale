// Aurelia Vale — an open world courier game.
// Walk the valley on foot or take the cart, follow the golden route over
// real roads between twelve named landmarks, collect each parcel from its
// giver and deliver it before dusk. Press M any time for the world map.
import { WORLD, LANDMARKS, QUESTS, SIDE_ERRANDS, WAYSTONES, NPCS, landmarkById, findRoute, nearestLandmark, scatterWorld, distanceToRiver, onBridge } from "./world.js";
import { drawWorld, drawHud, drawFullMap, drawTitle, drawWin } from "./render.js";
import { initAudio, sfx } from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const statusEl = document.getElementById("status");
const view = { w: 1280, h: 800 };
function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  view.w = window.innerWidth; view.h = window.innerHeight;
  canvas.width = Math.round(view.w * dpr); canvas.height = Math.round(view.h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener("resize", resize); resize();

const scatter = scatterWorld(7);
const harbor = landmarkById("harbor");
const state = {
  mode: "title", // title | play | map | win
  t: 0, dusk: 0.08, gold: 0, distance: 0,
  questIndex: 0, carrying: false,
  discovered: new Set(["harbor"]),
  player: { x: harbor.x + 60, y: harbor.y + 40, angle: 0, walkPhase: 0, vx: 0, vy: 0 },
  cart: { x: harbor.x + 150, y: harbor.y + 90, angle: -0.4, speed: 0, wheelSpin: 0 },
  boat: { x: 215, y: 1480, angle: -1.2, speed: 0 },
  driving: false, sailing: false,
  sideErrand: null, sideDone: new Set(), waystonesLit: new Set(),
  cam: { x: 0, y: 0 },
  particles: [], toast: null, dialogue: null,
  npcs: NPCS.map((n, i) => {
    const home = landmarkById(n.home);
    return { ...n, x: home.x + Math.cos(i * 2.4) * 58, y: home.y + 34 + Math.sin(i * 2.4) * 26,
      seed: i * 1.7, wander: Math.random() * 6.28 };
  }),
  scatter,
  get focus() { return this.sailing ? this.boat : this.driving ? this.cart : this.player; },
  get objective() {
    const q = QUESTS[this.questIndex];
    return q ? landmarkById(this.carrying ? q.to : q.from) : null;
  },
  get routeIds() {
    const q = QUESTS[this.questIndex];
    if (!q) return [];
    const from = this.carrying ? q.from : nearestLandmark(this.focus.x, this.focus.y).id;
    return findRoute(from, this.carrying ? q.to : q.from);
  },
};

function toast(text) { state.toast = { text, life: 3.4 }; statusEl.textContent = text; }
function burst(x, y, color, n = 26) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, sp = 40 + Math.random() * 150;
    state.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60,
      r: 2.5 + Math.random() * 4, color, life: 1 });
  }
}

// ---------- input ----------
const keys = new Set();
window.addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
  keys.add(k);
  initAudio();
  if (state.mode === "title" && (k === "enter" || k === " ")) startGame();
  else if (state.mode === "win" && k === "enter") { state.mode = "play"; }
  else if (k === "m" && (state.mode === "play" || state.mode === "map")) state.mode = state.mode === "map" ? "play" : "map";
  else if (k === "escape" && state.mode === "map") state.mode = "play";
  else if (k === "e" && state.mode === "play") toggleVehicle();
  else if (k === "f" && state.mode === "play") talkToNearest();
});
window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
canvas.addEventListener("pointerdown", () => {
  initAudio();
  if (state.mode === "title") startGame();
});

function startGame() {
  state.mode = "play";
  const q = QUESTS[0];
  state.dialogue = { who: q.giver, line: q.line, life: 6 };
  toast(`✉ Collect the ${q.item} at ${landmarkById(q.from).name}`);
}

function onWater(x, y) { return x < 315 || distanceToRiver(x, y) < 78; }
function toggleVehicle() {
  if (state.sailing) {
    state.sailing = false;
    state.player.x = Math.min(WORLD.w - 46, state.boat.x + 85);
    state.player.y = state.boat.y;
    toast("You beach the sailboat and step ashore.");
    return;
  }
  if (!state.driving && Math.hypot(state.player.x - state.boat.x, state.player.y - state.boat.y) < 150) {
    state.sailing = true;
    toast("⛵ You raise the sail. W A S D steers, SHIFT catches the wind, E beaches her.");
    sfx.talk();
    return;
  }
  toggleCart();
}
function toggleCart() {
  if (state.driving) {
    state.driving = false;
    state.player.x = state.cart.x + Math.cos(state.cart.angle + Math.PI / 2) * 52;
    state.player.y = state.cart.y + Math.sin(state.cart.angle + Math.PI / 2) * 52;
    toast("You step down from the cart. The valley is quieter on foot.");
  } else if (Math.hypot(state.player.x - state.cart.x, state.player.y - state.cart.y) < 95) {
    state.driving = true;
    toast("🛒 You take the reins. SHIFT boosts, SPACE brakes.");
    sfx.talk();
  } else {
    toast("The cart is too far — walk to it first (teal mark on the minimap).");
  }
}

function talkToNearest() {
  let best = null, bd = 130;
  for (const n of state.npcs) {
    const d = Math.hypot(n.x - state.focus.x, n.y - state.focus.y);
    if (d < bd) { bd = d; best = n; }
  }
  if (!best) { toast("No one close enough to talk to."); return; }
  const lines = {
    harbor: "Ships come in with the lantern tide. So do couriers, apparently.",
    market: "Ember spice, fresh gossip, fair prices — pick two.",
    windmill: "The wind up here writes letters. I just mill the flour.",
    lighthouse: "Three dark nights, then you. The coast thanks you.",
    castle: "The Keep watches the whole vale. Mind you wave back.",
    observatory: "That star was not there yesterday. I have named it after you.",
    falls: "Mistral Falls sings in B-flat. The hermit hums along.",
    forge: "Star iron, mist-cooled. Petra's hammer does the rest.",
    shrine: "Ring the Dawn Bell and even the river listens.",
    village: "Willow Village: nine houses, one well, endless tea.",
    grove: "The elder trees remember every courier. Walk gently.",
    dock: "South Dock, last stop before the wide water.",
    ferry: "The ferry crosses at dawn, but your sailboat answers to the wind.",
    pinewatch: "Pinewatch keeps the north road. Resin cakes keep us.",
    snowgate: "Snowgate Pass: mind the drifts, courier.",
    gullspire: "The gulls nest high and gossip higher.",
    honeywick: "Honeywick honey, sweetest in the vale.",
    emberwick: "Emberwick charcoal burns clean and long.",
  };
  // townsfolk side errands: take one on by talking, complete it by arriving
  if (!state.sideErrand) {
    const idx = SIDE_ERRANDS.findIndex((e, i) => e.from === best.home && !state.sideDone.has(i));
    if (idx >= 0) {
      state.sideErrand = idx;
      const e = SIDE_ERRANDS[idx];
      state.dialogue = { who: best.name, life: 6,
        line: `Side errand: carry the ${e.item} to ${landmarkById(e.to).name} for ${e.reward} gold? You already have it — go!` };
      sfx.pickup();
      return;
    }
  }
  state.dialogue = { who: best.name, line: lines[best.home] || "Fine day for a delivery.", life: 5 };
  sfx.talk();
}

// ---------- simulation ----------
function blockedByRiver(x, y) {
  return distanceToRiver(x, y) < 52 && !onBridge(x, y) && x > 300;
}

function update(dt) {
  state.t += dt;
  if (state.mode === "play") state.dusk = Math.min(1, state.dusk + dt / 720);
  if (state.toast) { state.toast.life -= dt; if (state.toast.life <= 0) state.toast = null; }
  if (state.dialogue) { state.dialogue.life -= dt; if (state.dialogue.life <= 0) state.dialogue = null; }
  for (const p of state.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 190 * dt; p.life -= dt * 0.9;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const n of state.npcs) {
    n.wander += dt * 0.24;
    const home = landmarkById(n.home);
    n.x += Math.cos(n.wander + n.seed) * 13 * dt;
    n.y += Math.sin(n.wander * 0.8 + n.seed) * 10 * dt;
    const d = Math.hypot(n.x - home.x, n.y - (home.y + 30));
    if (d > 105) { n.x += (home.x - n.x) * dt * 0.6; n.y += (home.y + 30 - n.y) * dt * 0.6; }
  }
  if (state.mode !== "play") { updateCamera(dt); return; }

  const run = keys.has("shift");
  if (state.sailing) {
    const b = state.boat;
    if (keys.has("w") || keys.has("arrowup")) b.speed += (run ? 320 : 210) * dt;
    if (keys.has("s") || keys.has("arrowdown")) b.speed -= 170 * dt;
    if (keys.has(" ")) b.speed *= Math.pow(0.02, dt);
    b.speed *= Math.pow(0.5, dt);
    b.speed = Math.max(-120, Math.min(run ? 460 : 330, b.speed));
    const steer = (keys.has("a") || keys.has("arrowleft") ? -1 : 0) + (keys.has("d") || keys.has("arrowright") ? 1 : 0);
    b.angle += steer * dt * 1.7 * Math.sign(b.speed || 1) * Math.min(1, Math.abs(b.speed) / 120);
    const nx = b.x + Math.cos(b.angle) * b.speed * dt;
    const ny = b.y + Math.sin(b.angle) * b.speed * dt;
    if (onWater(nx, ny)) { state.distance += Math.hypot(nx - b.x, ny - b.y); b.x = nx; b.y = ny; }
    else { b.speed *= 0.35; if (!state.toast) toast("Shallow water — steer for the sea or the river channel."); }
    b.x = Math.max(45, Math.min(WORLD.w - 45, b.x));
    b.y = Math.max(55, Math.min(WORLD.h - 45, b.y));
    if (Math.abs(b.speed) > 150 && Math.random() < 0.6) {
      state.particles.push({ x: b.x - Math.cos(b.angle) * 52, y: b.y - Math.sin(b.angle) * 52,
        vx: -Math.cos(b.angle) * 45, vy: -Math.sin(b.angle) * 45, r: 3.6, color: "#dff6ff", life: 0.8 });
    }
    state.player.x = b.x; state.player.y = b.y;
  } else if (state.driving) {
    const c = state.cart;
    const accel = run ? 340 : 230;
    if (keys.has("w") || keys.has("arrowup")) c.speed += accel * dt;
    if (keys.has("s") || keys.has("arrowdown")) c.speed -= accel * 0.75 * dt;
    if (keys.has(" ")) c.speed *= Math.pow(0.02, dt);
    c.speed *= Math.pow(0.45, dt);
    c.speed = Math.max(-150, Math.min(run ? 470 : 340, c.speed));
    const steer = (keys.has("a") || keys.has("arrowleft") ? -1 : 0) + (keys.has("d") || keys.has("arrowright") ? 1 : 0);
    c.angle += steer * dt * 1.9 * Math.sign(c.speed || 1) * Math.min(1, Math.abs(c.speed) / 130);
    const nx = c.x + Math.cos(c.angle) * c.speed * dt;
    const ny = c.y + Math.sin(c.angle) * c.speed * dt;
    if (!blockedByRiver(nx, ny)) { state.distance += Math.hypot(nx - c.x, ny - c.y); c.x = nx; c.y = ny; }
    else { c.speed *= 0.4; sfx.splash(); toast("The river is too deep for the cart — use a bridge."); }
    c.x = Math.max(60, Math.min(WORLD.w - 60, c.x));
    c.y = Math.max(70, Math.min(WORLD.h - 60, c.y));
    c.wheelSpin += (c.speed * dt) / 13;
    if (Math.abs(c.speed) > 240 && Math.random() < 0.5) {
      state.particles.push({ x: c.x - Math.cos(c.angle) * 48, y: c.y - Math.sin(c.angle) * 48,
        vx: -Math.cos(c.angle) * 60, vy: -Math.sin(c.angle) * 60 - 26, r: 4, color: "#e9d8a6", life: 0.7 });
    }
    sfx.setRumble(Math.abs(c.speed) / 470);
    state.player.x = c.x; state.player.y = c.y;
  } else {
    sfx.setRumble(0);
    const p = state.player;
    let dx = (keys.has("d") || keys.has("arrowright") ? 1 : 0) - (keys.has("a") || keys.has("arrowleft") ? 1 : 0);
    let dy = (keys.has("s") || keys.has("arrowdown") ? 1 : 0) - (keys.has("w") || keys.has("arrowup") ? 1 : 0);
    const len = Math.hypot(dx, dy) || 1;
    const speed = run ? 305 : 195;
    dx = (dx / len) * speed; dy = (dy / len) * speed;
    const moving = dx !== 0 || dy !== 0;
    if (moving) {
      p.angle = Math.atan2(dy, dx);
      p.walkPhase += dt * (run ? 13 : 9.5);
      const nx = p.x + dx * dt, ny = p.y + dy * dt;
      if (!blockedByRiver(nx, ny)) { state.distance += Math.hypot(nx - p.x, ny - p.y); p.x = nx; p.y = ny; }
      else if (!state.toast) { sfx.splash(); toast("Too deep to wade — the bridges are marked on your map."); }
      p.x = Math.max(46, Math.min(WORLD.w - 46, p.x));
      p.y = Math.max(56, Math.min(WORLD.h - 46, p.y));
    }
  }

  // discover landmarks
  for (const l of LANDMARKS) {
    if (!state.discovered.has(l.id) && Math.hypot(l.x - state.focus.x, l.y - state.focus.y) < 240) {
      state.discovered.add(l.id);
      state.gold += 15;
      toast(`◆ Discovered ${l.name}  ·  +15 gold`);
      burst(l.x, l.y - 60, l.color, 30);
      sfx.discover();
    }
  }
  // light waystones by passing close — detours pay
  for (const w of WAYSTONES) {
    if (!state.waystonesLit.has(w.id) && Math.hypot(w.x - state.focus.x, w.y - state.focus.y) < 78) {
      state.waystonesLit.add(w.id);
      state.gold += 10;
      toast(`✦ Waystone lit ${state.waystonesLit.size}/${WAYSTONES.length}  ·  +10 gold`);
      burst(w.x, w.y - 46, w.color, 24);
      sfx.discover();
    }
  }
  // side errand completion on arrival
  if (state.sideErrand !== null) {
    const e = SIDE_ERRANDS[state.sideErrand];
    const dest = landmarkById(e.to);
    if (Math.hypot(dest.x - state.focus.x, dest.y - state.focus.y) < 115) {
      state.sideDone.add(state.sideErrand);
      state.sideErrand = null;
      state.gold += e.reward;
      toast(`✓ Side errand done: ${e.item} to ${dest.name}  ·  +${e.reward} gold (${state.sideDone.size}/${SIDE_ERRANDS.length})`);
      burst(dest.x, dest.y - 50, "#a7f3d0", 36);
      sfx.deliver();
    }
  }
  // quest pickup / delivery
  const q = QUESTS[state.questIndex];
  if (q) {
    const target = landmarkById(state.carrying ? q.to : q.from);
    if (Math.hypot(target.x - state.focus.x, target.y - state.focus.y) < 105) {
      if (!state.carrying) {
        state.carrying = true;
        state.dialogue = { who: q.giver, line: q.line, life: 6 };
        toast(`✉ Picked up the ${q.item} — deliver it to ${landmarkById(q.to).name}`);
        burst(target.x, target.y - 40, "#ffd166", 34);
        sfx.pickup();
      } else {
        state.carrying = false;
        state.gold += q.reward;
        burst(target.x, target.y - 60, "#ffd166", 52);
        burst(target.x, target.y - 60, "#a7f3d0", 30);
        state.questIndex += 1;
        const next = QUESTS[state.questIndex];
        if (next) {
          toast(`✓ Delivered to ${target.name}  ·  +${q.reward} gold — next: collect at ${landmarkById(next.from).name}`);
          sfx.deliver();
        } else {
          state.dusk = Math.max(state.dusk, 0.92);
          state.mode = "win";
          sfx.bell();
        }
      }
    }
  }
  updateCamera(dt);
}

function updateCamera(dt) {
  const focus = state.mode === "title"
    ? { x: 1250 + Math.sin(state.t * 0.07) * 420, y: 1250 + Math.cos(state.t * 0.05) * 260 }
    : state.focus;
  const tx = Math.max(-160, Math.min(WORLD.w - view.w + 160, focus.x - view.w / 2));
  const ty = Math.max(-160, Math.min(WORLD.h - view.h + 160, focus.y - view.h / 2));
  const k = state.mode === "title" ? 1 : Math.min(1, dt * 4.2);
  state.cam.x += (tx - state.cam.x) * k;
  state.cam.y += (ty - state.cam.y) * k;
}

// ---------- screenshot staging (?shot=cover|play|map|dusk) ----------
// Deterministic scenes so the entry's screenshots are real renders of this
// exact code, staged at the moments that show the game best.
function stageShot(name) {
  state.t = 12.4;
  if (name === "cover") {
    // Title vista: sea and sailboats west, Ember Market's striped stalls
    // mid-frame, courier beside the horse cart on the harbor road.
    state.mode = "title"; state.dusk = 0.3;
    state.cam.x = 40; state.cam.y = 1300;
    state.player.x = 468; state.player.y = 1704; state.player.walkPhase = 1.6;
    state.cart.x = 706; state.cart.y = 1752; state.cart.angle = -0.2;
    state.boat.x = 200; state.boat.y = 1620; state.boat.angle = -0.9;
    LANDMARKS.slice(0, 12).forEach((l) => state.discovered.add(l.id));
  } else if (name === "play") {
    // Driving the astrolabe east: Vale Keep behind, Starfall Observatory
    // and the river ahead, golden route under the wheels.
    state.mode = "play"; state.dusk = 0.18; state.gold = 355;
    state.questIndex = 4; state.carrying = true;
    state.driving = true;
    state.cart.x = 2160; state.cart.y = 612; state.cart.angle = -0.1; state.cart.speed = 305;
    state.cart.wheelSpin = 2.4;
    state.player.x = state.cart.x; state.player.y = state.cart.y;
    ["harbor", "market", "windmill", "lighthouse", "castle", "village", "grove", "ferry", "pinewatch", "honeywick"].forEach((id) => state.discovered.add(id));
    state.sideErrand = 2; // pine resin cakes to Vale Keep, shown in the ledger
    WAYSTONES.slice(0, 7).forEach((w) => state.waystonesLit.add(w.id));
    state.dialogue = { who: "Castellan Rho", line: "Carry it gently. It points at stars that have not risen yet.", life: 99 };
    state.cam.x = state.cart.x - view.w / 2 + 116; state.cam.y = state.cart.y - view.h / 2 + 34;
  } else if (name === "map") {
    state.mode = "map"; state.dusk = 0.3; state.gold = 470;
    state.questIndex = 4; state.carrying = true;
    state.player.x = 1980; state.player.y = 838; state.player.angle = -0.35;
    state.cart.x = 1896; state.cart.y = 902; state.cart.angle = -0.35;
    LANDMARKS.forEach((l) => { if (l.id !== "dock") state.discovered.add(l.id); });
    state.cam.x = 1300; state.cam.y = 700;
  } else if (name === "dusk") {
    state.mode = "play"; state.dusk = 0.94; state.gold = 825;
    state.questIndex = 7; state.carrying = true;
    const shrine = landmarkById("shrine");
    state.player.x = shrine.x - 152; state.player.y = shrine.y + 112; state.player.angle = -0.5;
    state.player.walkPhase = 2.2;
    state.cart.x = shrine.x - 336; state.cart.y = shrine.y + 252; state.cart.angle = 0.1;
    LANDMARKS.forEach((l) => state.discovered.add(l.id));
    SIDE_ERRANDS.slice(0, 12).forEach((_, i) => state.sideDone.add(i));
    WAYSTONES.forEach((w) => state.waystonesLit.add(w.id));
    const alba = state.npcs.find((n) => n.name === "Sister Alba");
    if (alba) { alba.x = shrine.x + 104; alba.y = shrine.y + 78; }
    state.toast = { text: "🔔 The Dawn Bell is almost home — ring it at the Sun Shrine", life: 99 };
    burst(shrine.x, shrine.y - 90, "#ffd166", 44);
    burst(state.player.x, state.player.y - 30, "#fff3b0", 18);
    state.cam.x = shrine.x - view.w / 2 - 44; state.cam.y = shrine.y - view.h / 2 + 40;
  }
}
const shot = new URLSearchParams(location.search).get("shot");
if (shot) stageShot(shot);

// ---------- main loop ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) update(dt);
  else state.t += dt; // staged scene: camera and actors stay where stageShot put them
  drawWorld(ctx, state, view);
  if (state.mode === "title") drawTitle(ctx, state, view);
  else if (state.mode === "map") drawFullMap(ctx, state, view);
  else { drawHud(ctx, state, view); if (state.mode === "win") drawWin(ctx, state, view); }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

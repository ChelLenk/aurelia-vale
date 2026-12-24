// Tiny WebAudio synth: no audio files, everything is oscillators.
// A soft pentatonic pluck for pickups, a bell for deliveries, hooves-and-
// wheels rumble while driving, and a gentle wind bed under it all.
let ctx = null, master = null, rumble = null;

export function initAudio() {
  if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    // wind bed: filtered noise, very quiet
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const filter = ctx.createBiquadFilter(); filter.type = "lowpass"; filter.frequency.value = 420;
    const gain = ctx.createGain(); gain.gain.value = 0.035;
    src.connect(filter).connect(gain).connect(master); src.start();
    // cart rumble, gain follows speed
    const rsrc = ctx.createBufferSource(); rsrc.buffer = buf; rsrc.loop = true; rsrc.playbackRate.value = 0.4;
    const rfilter = ctx.createBiquadFilter(); rfilter.type = "lowpass"; rfilter.frequency.value = 180;
    rumble = ctx.createGain(); rumble.gain.value = 0;
    rsrc.connect(rfilter).connect(rumble).connect(master); rsrc.start();
  } catch { ctx = null; }
}

function tone(freq, dur, type = "sine", vol = 0.22, when = 0, slide = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

export const sfx = {
  pickup() { [523, 659, 784].forEach((f, i) => tone(f, 0.32, "triangle", 0.2, i * 0.07)); },
  deliver() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.7, "sine", 0.22, i * 0.1)); tone(392, 1.1, "sine", 0.14, 0.05); },
  discover() { tone(880, 0.4, "triangle", 0.16); tone(1318, 0.55, "triangle", 0.14, 0.12); },
  bell() { [659, 988, 1318, 1976].forEach((f, i) => tone(f, 2.2, "sine", 0.2 - i * 0.035, i * 0.16)); },
  talk() { tone(440 + Math.random() * 160, 0.14, "triangle", 0.1); },
  splash() { tone(300, 0.25, "sine", 0.12, 0, -160); },
  setRumble(speed01) { if (rumble) rumble.gain.value = Math.min(0.16, speed01 * 0.16); },
};

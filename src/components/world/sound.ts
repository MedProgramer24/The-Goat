/**
 * Synthesised ambience (Web Audio): no audio files, nothing to license or
 * download. Off by default; the context is only created from the sound
 * toggle's click, so nothing can ever autoplay.
 *
 * - crowd: band-passed noise with a slow swell, louder toward the pitch
 * - room tone: low-passed noise inside a dressing room
 * - latch: a short filtered click when a door opens
 */
type Graph = {
  ctx: AudioContext;
  master: GainNode;
  crowd: GainNode;
  room: GainNode;
  noise: AudioBuffer;
};

let graph: Graph | null = null;
let on = false;
let lastDepth = -1;
let lastInRoom: boolean | null = null;

function noiseBuffer(ctx: AudioContext) {
  const len = ctx.sampleRate * 3;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  // Pink-ish noise (Paul Kellet's economy filter).
  let b0 = 0,
    b1 = 0,
    b2 = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    b0 = 0.99765 * b0 + w * 0.099046;
    b1 = 0.963 * b1 + w * 0.2965164;
    b2 = 0.57 * b2 + w * 1.0526913;
    data[i] = (b0 + b1 + b2 + w * 0.1848) * 0.11;
  }
  return buf;
}

function build(): Graph {
  const Ctx =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new Ctx();
  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);
  const noise = noiseBuffer(ctx);

  const loop = () => {
    const src = ctx.createBufferSource();
    src.buffer = noise;
    src.loop = true;
    src.start();
    return src;
  };

  // Crowd murmur: two band-passes, gently swelling.
  const crowd = ctx.createGain();
  crowd.gain.value = 0;
  const band = ctx.createBiquadFilter();
  band.type = "bandpass";
  band.frequency.value = 620;
  band.Q.value = 0.7;
  const swell = ctx.createGain();
  swell.gain.value = 0.8;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.09;
  const lfoDepth = ctx.createGain();
  lfoDepth.gain.value = 0.25;
  lfo.connect(lfoDepth).connect(swell.gain);
  lfo.start();
  loop().connect(band).connect(swell).connect(crowd).connect(master);

  // Room tone.
  const room = ctx.createGain();
  room.gain.value = 0;
  const low = ctx.createBiquadFilter();
  low.type = "lowpass";
  low.frequency.value = 160;
  loop().connect(low).connect(room).connect(master);

  return { ctx, master, crowd, room, noise };
}

export function soundEnabled() {
  return on;
}

/** Called from the sound toggle's click handler (a user gesture). */
export async function setSound(next: boolean) {
  on = next;
  if (next && !graph) {
    try {
      graph = build();
    } catch {
      on = false;
      return false;
    }
  }
  if (!graph) return on;
  const t = graph.ctx.currentTime;
  if (next) {
    await graph.ctx.resume();
    graph.master.gain.setTargetAtTime(0.9, t, 0.4);
  } else {
    graph.master.gain.setTargetAtTime(0, t, 0.15);
  }
  return on;
}

/** Ambience follows the walk: depth 0 (dressing rooms) → 1 (pitch). Cheap to call per frame. */
export function setAmbience(depth: number, inRoom: boolean) {
  if (!graph || !on) return;
  if (Math.abs(depth - lastDepth) < 0.01 && inRoom === lastInRoom) return;
  lastDepth = depth;
  lastInRoom = inRoom;
  const t = graph.ctx.currentTime;
  graph.crowd.gain.setTargetAtTime(inRoom ? 0.05 : 0.04 + depth * depth * 0.5, t, 0.5);
  graph.room.gain.setTargetAtTime(inRoom ? 0.35 : 0.06, t, 0.6);
}

export function playLatch() {
  if (!graph || !on) return;
  const { ctx, master, noise } = graph;
  const t = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = noise;
  const hp = ctx.createBiquadFilter();
  hp.type = "bandpass";
  hp.frequency.value = 2400;
  hp.Q.value = 3;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.9, t + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
  src.connect(hp).connect(g).connect(master);
  src.start(t, Math.random() * 2, 0.12);
  // Low thump of the door against its frame.
  const osc = ctx.createOscillator();
  osc.frequency.setValueAtTime(140, t + 0.02);
  osc.frequency.exponentialRampToValueAtTime(60, t + 0.2);
  const og = ctx.createGain();
  og.gain.setValueAtTime(0.0001, t + 0.02);
  og.gain.exponentialRampToValueAtTime(0.5, t + 0.03);
  og.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
  osc.connect(og).connect(master);
  osc.start(t + 0.02);
  osc.stop(t + 0.3);
}

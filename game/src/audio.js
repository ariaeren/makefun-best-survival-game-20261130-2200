// Sound, made on the spot from oscillators and noise: wind over the moor, a bite, a gather, a fire
// taking wood. No files to fetch, nothing to load, and nothing plays until the player touches the
// page (browsers insist), so a silent first frame is expected.

let audio = null;

function ensureAudio() {
  if (audio !== null) return audio;
  const Ctor = window.AudioContext ?? window.webkitAudioContext;
  if (Ctor === undefined) return null;
  const context = new Ctor();
  const master = context.createGain();
  master.gain.value = 0.18;
  master.connect(context.destination);
  audio = { context, master, ready: true };
  return audio;
}

function noiseBuffer(context, seconds) {
  const length = Math.floor(context.sampleRate * seconds);
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let index = 0; index < length; index += 1) {
    data[index] = (Math.random() * 2 - 1) * (1 - index / length);
  }
  return buffer;
}

/** One of the moor's small sounds: gather, craft, bite, fire, swing, death. */
export function playSound(kind) {
  const engine = ensureAudio();
  if (engine === null) return;
  const { context, master } = engine;
  if (context.state === 'suspended') return;
  const now = context.currentTime;

  if (kind === 'gather') {
    const source = context.createBufferSource();
    source.buffer = noiseBuffer(context, 0.16);
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1800;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.5, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    source.connect(filter).connect(gain).connect(master);
    source.start(now);
    return;
  }

  if (kind === 'bite') {
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.22);
    gain.gain.setValueAtTime(0.7, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(gain).connect(master);
    osc.start(now);
    osc.stop(now + 0.28);
    return;
  }

  if (kind === 'fire' || kind === 'craft') {
    const source = context.createBufferSource();
    source.buffer = noiseBuffer(context, 0.34);
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.exponentialRampToValueAtTime(260, now + 0.3);
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.55, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    source.connect(filter).connect(gain).connect(master);
    source.start(now);
    return;
  }

  if (kind === 'swing') {
    const source = context.createBufferSource();
    source.buffer = noiseBuffer(context, 0.2);
    const filter = context.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 900;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.34, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    source.connect(filter).connect(gain).connect(master);
    source.start(now);
  }
}

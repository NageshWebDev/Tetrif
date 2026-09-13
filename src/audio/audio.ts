/**
 * TETRIF AudioManager — original Web Audio synth SFX.
 * Fire-and-forget; never blocks gameplay. One shared AudioContext.
 */

export type SoundKind =
  | 'select'
  | 'place'
  | 'gravity'
  | 'slide'
  | 'clear'
  | 'cascade'
  | 'refill'
  | 'gameOver'
  | 'highScore'
  | 'locked'
  | 'explode'
  | 'powerReady'
  | 'perfectClear';

export type GravityFlipDir = 'up' | 'down';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let muted = false;
/** Linear master volume 0–1 (comfortable default ~70%). */
let volume = 0.7;

/** Suppress quieter SFX briefly after a major clear. */
let majorClearUntil = 0;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : volume;
    master.connect(ctx.destination);
  }
  return ctx;
}

function masterGain(): GainNode | null {
  getCtx();
  return master;
}

function applyMasterGain(): void {
  if (!master) return;
  master.gain.value = muted ? 0 : Math.max(0, Math.min(1, volume));
}

export function setMuted(value: boolean): void {
  muted = value;
  applyMasterGain();
}

export function isMuted(): boolean {
  return muted;
}

export function setVolume(value: number): void {
  volume = Math.max(0, Math.min(1, value));
  applyMasterGain();
}

export function getVolume(): number {
  return volume;
}

export function unlockAudio(): void {
  const c = getCtx();
  if (c?.state === 'suspended') void c.resume();
}

function canPlay(): boolean {
  if (muted || volume <= 0.001) return false;
  if (typeof document !== 'undefined' && document.hidden) return false;
  return true;
}

function schedule(fn: () => void, delayMs: number): void {
  if (delayMs <= 0) {
    fn();
    return;
  }
  window.setTimeout(() => {
    if (!canPlay()) return;
    fn();
  }, delayMs);
}

/** Soft attack/release to avoid clicks. */
function tone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  gain = 0.08,
  when = 0,
): void {
  if (!canPlay()) return;
  const c = getCtx();
  const m = masterGain();
  if (!c || !m) return;
  if (c.state === 'suspended') void c.resume();

  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  const now = c.currentTime + when;
  const attack = Math.min(0.012, duration * 0.15);
  const release = Math.max(0.02, duration * 0.35);
  const peak = Math.max(0.0001, gain);
  g.gain.setValueAtTime(0.0001, now);
  g.gain.exponentialRampToValueAtTime(peak, now + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(g);
  g.connect(m);
  osc.start(now);
  osc.stop(now + duration + release * 0.25);
}

function noiseBurst(duration: number, gain = 0.04): void {
  if (!canPlay()) return;
  const c = getCtx();
  const m = masterGain();
  if (!c || !m) return;
  if (c.state === 'suspended') void c.resume();

  const len = Math.floor(c.sampleRate * duration);
  const buffer = c.createBuffer(1, len, c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  }
  const src = c.createBufferSource();
  src.buffer = buffer;
  const filter = c.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 900;
  filter.Q.value = 0.7;
  const g = c.createGain();
  const now = c.currentTime;
  g.gain.setValueAtTime(0.0001, now);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0001, gain), now + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  src.connect(filter);
  filter.connect(g);
  g.connect(m);
  src.start(now);
  src.stop(now + duration + 0.02);
}

function markMajorClear(): void {
  majorClearUntil = performance.now() + 120;
}

function chainPitchMult(chainDepth: number): number {
  // chainDepth 0 = first clear; escalate on cascades
  const step = Math.min(5, Math.max(0, chainDepth));
  return Math.min(1.22, 1 + step * 0.06);
}

/** Subtle piece lock — skipped when a major clear is dominating. */
export function playPieceLock(): void {
  if (performance.now() < majorClearUntil) return;
  tone(190, 0.055, 'square', 0.028);
  tone(310, 0.04, 'sine', 0.018);
}

/**
 * Line clear / cascade. `rows` 1–4+, `chainDepth` 0 = first clear in sequence.
 */
export function playLineClear(rows: number, chainDepth = 0): void {
  const intensity = Math.max(1, Math.min(4, Math.floor(rows)));
  const pitch = chainPitchMult(chainDepth);
  const isCascade = chainDepth > 0;

  if (intensity >= 4 || chainDepth >= 2) markMajorClear();

  if (!isCascade && intensity === 1) {
    tone(520 * pitch, 0.11, 'triangle', 0.055);
    schedule(() => tone(720 * pitch, 0.1, 'sine', 0.04), 40);
    return;
  }

  if (!isCascade && intensity === 2) {
    tone(480 * pitch, 0.1, 'triangle', 0.058);
    schedule(() => tone(640 * pitch, 0.12, 'triangle', 0.052), 45);
    return;
  }

  if (!isCascade && intensity === 3) {
    tone(440 * pitch, 0.09, 'triangle', 0.06);
    schedule(() => tone(554 * pitch, 0.1, 'triangle', 0.055), 40);
    schedule(() => tone(740 * pitch, 0.14, 'sine', 0.05), 80);
    return;
  }

  if (!isCascade && intensity >= 4) {
    // TETRIF stinger — brief futuristic chord
    tone(392 * pitch, 0.22, 'triangle', 0.055);
    tone(494 * pitch, 0.24, 'sine', 0.05);
    tone(587 * pitch, 0.26, 'triangle', 0.045);
    schedule(() => tone(784 * pitch, 0.2, 'sine', 0.048), 70);
    schedule(() => tone(988 * pitch, 0.18, 'sine', 0.035), 130);
    return;
  }

  // Cascade family — rising pitch with depth
  const base = 500 + intensity * 20;
  tone(base * pitch, 0.09, 'triangle', 0.055 + intensity * 0.004);
  schedule(
    () => tone((base + 220) * pitch, 0.13, 'sine', 0.05 + intensity * 0.004),
    42,
  );
  if (chainDepth >= 2) {
    schedule(() => tone((base + 380) * pitch, 0.1, 'sine', 0.04), 85);
  }
}

export function playPowerReady(): void {
  tone(660, 0.08, 'sine', 0.045);
  schedule(() => tone(880, 0.14, 'triangle', 0.05), 55);
  schedule(() => tone(990, 0.1, 'sine', 0.035), 110);
}

/** Perfect clear — celebratory ascending sting. */
export function playPerfectClear(): void {
  markMajorClear();
  tone(523, 0.14, 'triangle', 0.058);
  tone(659, 0.16, 'sine', 0.052);
  schedule(() => tone(784, 0.18, 'triangle', 0.055), 70);
  schedule(() => tone(988, 0.2, 'sine', 0.05), 140);
  schedule(() => tone(1175, 0.22, 'sine', 0.045), 210);
  schedule(() => tone(1319, 0.16, 'triangle', 0.038), 290);
}

/** Directional whoosh: up = ascending, down = descending. */
export function playGravityFlip(toDir: GravityFlipDir, accent = false): void {
  const gain = accent ? 0.045 : 0.038;
  if (toDir === 'up') {
    tone(160, 0.08, 'sawtooth', gain * 0.7);
    schedule(() => tone(280, 0.1, 'sawtooth', gain), 40);
    schedule(() => tone(420, 0.12, 'sine', gain * 0.85), 90);
    schedule(() => tone(560, 0.1, 'sine', gain * 0.55), 150);
  } else {
    tone(520, 0.08, 'sawtooth', gain * 0.7);
    schedule(() => tone(360, 0.1, 'sawtooth', gain), 40);
    schedule(() => tone(220, 0.12, 'sine', gain * 0.85), 90);
    schedule(() => tone(140, 0.12, 'sine', gain * 0.5), 150);
  }
}

export function playBomb(): void {
  markMajorClear();
  tone(70, 0.14, 'sawtooth', 0.06);
  tone(110, 0.1, 'square', 0.04);
  noiseBurst(0.12, 0.055);
  schedule(() => tone(55, 0.16, 'sine', 0.04), 35);
  schedule(() => tone(180, 0.07, 'triangle', 0.03), 90);
}

/** Legacy entry point — maps to richer helpers where possible. */
export function playSound(kind: SoundKind, intensity = 1): void {
  const i = Math.max(1, Math.min(4, intensity));
  switch (kind) {
    case 'select':
      tone(520, 0.06, 'triangle', 0.035);
      break;
    case 'place':
    case 'locked':
      playPieceLock();
      break;
    case 'gravity':
      playGravityFlip('down');
      break;
    case 'slide':
      tone(140, 0.14, 'sawtooth', 0.02);
      break;
    case 'clear':
      playLineClear(i, 0);
      break;
    case 'cascade':
      playLineClear(i, Math.max(1, i - 1));
      break;
    case 'powerReady':
      playPowerReady();
      break;
    case 'refill':
      tone(360, 0.08, 'sine', 0.035);
      schedule(() => tone(480, 0.1, 'sine', 0.03), 60);
      break;
    case 'gameOver':
      tone(220, 0.2, 'triangle', 0.05);
      schedule(() => tone(160, 0.28, 'sine', 0.04), 100);
      break;
    case 'highScore':
      tone(523, 0.1, 'sine', 0.045);
      schedule(() => tone(659, 0.1, 'sine', 0.045), 80);
      schedule(() => tone(784, 0.18, 'sine', 0.05), 160);
      break;
    case 'explode':
      playBomb();
      break;
    case 'perfectClear':
      playPerfectClear();
      break;
  }
}

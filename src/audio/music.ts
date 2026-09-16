/**
 * Looping BGM via HTMLAudioElement — independent of Web Audio SFX.
 */

export type MusicMode = 'fluid' | 'solid';
export type MusicStatus = 'play' | 'pause' | 'stop';

const TRACKS: Record<MusicMode, string> = {
  fluid: '/music/alex-morgan-neon-snap.mp3',
  solid: '/music/sub8ion-hidden-dimension.mp3',
};

let el: HTMLAudioElement | null = null;
let currentMode: MusicMode | null = null;
let volume = 0.45;
let muted = false;
let status: MusicStatus = 'stop';

function applyVolume(): void {
  if (!el) return;
  el.volume = muted ? 0 : Math.max(0, Math.min(1, volume));
}

function ensureEl(): HTMLAudioElement | null {
  if (typeof window === 'undefined') return null;
  if (!el) {
    el = new Audio();
    el.loop = true;
    el.preload = 'auto';
    applyVolume();
  }
  return el;
}

function loadTrack(mode: MusicMode): HTMLAudioElement | null {
  const a = ensureEl();
  if (!a) return null;
  if (currentMode === mode && a.src) {
    applyVolume();
    return a;
  }
  currentMode = mode;
  a.loop = true;
  a.src = TRACKS[mode];
  a.currentTime = 0;
  applyVolume();
  return a;
}

/** Prime the element during a user gesture so later play() is allowed. */
export function unlockMusic(mode: MusicMode): void {
  const a = loadTrack(mode);
  if (!a) return;
  if (status === 'play') {
    void a.play().catch(() => {});
    return;
  }
  const wasMuted = a.muted;
  a.muted = true;
  const playing = a.play();
  if (!playing) {
    a.muted = wasMuted;
    return;
  }
  void playing
    .then(() => {
      if (status !== 'play') a.pause();
      a.muted = wasMuted;
      applyVolume();
    })
    .catch(() => {
      a.muted = wasMuted;
    });
}

export function syncMusic(opts: {
  status: MusicStatus;
  mode: MusicMode;
  volume: number;
  muted: boolean;
}): void {
  volume = Math.max(0, Math.min(1, opts.volume));
  muted = opts.muted;
  status = opts.status;

  if (opts.status === 'stop') {
    if (el) {
      el.pause();
      try {
        el.currentTime = 0;
      } catch {
        /* ignore */
      }
      applyVolume();
    }
    currentMode = null;
    return;
  }

  if (opts.status === 'pause' && !el) {
    return;
  }

  const a = loadTrack(opts.mode);
  if (!a) return;
  applyVolume();

  if (opts.status === 'pause') {
    a.pause();
    return;
  }

  const playing = a.play();
  if (playing) {
    void playing.catch(() => {
      /* wait for unlockMusic / a later gesture */
    });
  }
}

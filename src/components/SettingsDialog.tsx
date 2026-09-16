import { createPortal } from 'react-dom';
import type { ReactNode } from 'react';
import { Droplets, Grid3X3, Music, Volume2, Zap } from 'lucide-react';
import {
  BOARD_PRESET_IDS,
  BOARD_PRESETS,
  DEFAULT_BOARD_PRESET,
  type BoardPresetId,
} from '../game';
import { unlockAudio } from '../audio/audio';
import { unlockMusic } from '../audio/music';
import { useGameStore } from '../store/gameStore';
import './Overlay.css';
import './SettingsDialog.css';

function SettingRow({
  icon,
  label,
  hint,
  children,
  wide = false,
}: {
  icon: ReactNode;
  label: string;
  hint: string;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <div className={`gg-setting-row${wide ? ' gg-setting-row-wide' : ''}`}>
      <div className="gg-setting-row-text">
        <div className="gg-setting-row-label">
          {icon}
          {label}
        </div>
        <p className="gg-setting-row-hint">{hint}</p>
      </div>
      <div className="gg-setting-row-control">{children}</div>
    </div>
  );
}

function presetHint(id: BoardPresetId): string {
  const p = BOARD_PRESETS[id];
  return `${p.shortSide}×${p.longSide} portrait`;
}

/** Shared game option toggles used inside the settings dialog. */
export function GameSettingsForm() {
  const boardPreset = useGameStore((s) => s.boardPreset);
  const fluidMode = useGameStore((s) => s.fluidMode);
  const blitzMode = useGameStore((s) => s.blitzMode);
  const muted = useGameStore((s) => s.muted);
  const sfxVolume = useGameStore((s) => s.sfxVolume);
  const musicVolume = useGameStore((s) => s.musicVolume);
  const setBoardPreset = useGameStore((s) => s.setBoardPreset);
  const toggleFluidMode = useGameStore((s) => s.toggleFluidMode);
  const toggleBlitzMode = useGameStore((s) => s.toggleBlitzMode);
  const toggleMute = useGameStore((s) => s.toggleMute);
  const setSfxVolume = useGameStore((s) => s.setSfxVolume);
  const setMusicVolume = useGameStore((s) => s.setMusicVolume);

  return (
    <div className={`gg-settings-form${blitzMode ? ' blitz' : ''}`}>
      <div className="gg-setting-block">
        <div className="gg-setting-row-label">
          <Grid3X3 size={12} strokeWidth={2.4} aria-hidden />
          Board
        </div>
        <div className="gg-setting-grids" role="group" aria-label="Board preset">
          {BOARD_PRESET_IDS.map((id) => {
            const recommended = id === DEFAULT_BOARD_PRESET;
            const p = BOARD_PRESETS[id];
            return (
              <button
                key={id}
                type="button"
                className={`gg-setting-chip${boardPreset === id ? ' active' : ''}${recommended ? ' recommended' : ''}`}
                onClick={() => setBoardPreset(id)}
                aria-pressed={boardPreset === id}
                title={recommended ? `${p.label} (recommended)` : p.label}
              >
                {p.label}
              </button>
            );
          })}
        </div>
        <p className="gg-setting-row-hint">
          {presetHint(boardPreset)} · Classic recommended · own high score each
        </p>
      </div>

      <div className="gg-setting-toggles">
        <SettingRow
          icon={<Zap size={12} strokeWidth={2.4} aria-hidden />}
          label="Mode"
          hint={blitzMode ? 'Faster fall speed' : 'Standard fall speed'}
        >
          <button
            type="button"
            className={`gg-setting-toggle${blitzMode ? ' on' : ''}`}
            onClick={toggleBlitzMode}
            aria-pressed={blitzMode}
          >
            {blitzMode ? 'Blitz' : 'Normal'}
          </button>
        </SettingRow>

        <SettingRow
          icon={<Droplets size={12} strokeWidth={2.4} aria-hidden />}
          label="Blocks"
          hint={
            fluidMode
              ? 'Fluid packs toward gravity on every lock and on a gravity flip'
              : 'Solid stays put on lock until a line clears — gravity flips still settle the board'
          }
        >
          <button
            type="button"
            className={`gg-setting-toggle${fluidMode ? ' on' : ''}`}
            onClick={toggleFluidMode}
            aria-pressed={fluidMode}
          >
            {fluidMode ? 'Fluid' : 'Solid'}
          </button>
        </SettingRow>

        <SettingRow
          icon={<Volume2 size={12} strokeWidth={2.4} aria-hidden />}
          label="SFX"
          hint={muted ? 'Muted — visuals still show feedback' : 'Game sounds'}
          wide
        >
          <div className="gg-setting-sfx">
            <button
              type="button"
              className={`gg-setting-toggle${muted ? '' : ' on'}`}
              onClick={() => {
                unlockAudio();
                toggleMute();
              }}
              aria-pressed={!muted}
            >
              {muted ? 'Off' : 'On'}
            </button>
            <input
              type="range"
              className="gg-setting-volume"
              min={0}
              max={100}
              step={1}
              value={Math.round(sfxVolume * 100)}
              disabled={muted}
              aria-label="SFX volume"
              onPointerDown={() => unlockAudio()}
              onChange={(e) => {
                unlockAudio();
                setSfxVolume(Number(e.target.value) / 100);
              }}
            />
            <span className={`gg-setting-volume-pct${muted ? ' muted' : ''}`} aria-hidden>
              {Math.round(sfxVolume * 100)}%
            </span>
          </div>
        </SettingRow>

        <SettingRow
          icon={<Music size={12} strokeWidth={2.4} aria-hidden />}
          label="Music"
          hint={muted ? 'Muted with SFX' : 'Background loop'}
          wide
        >
          <div className="gg-setting-sfx">
            <input
              type="range"
              className="gg-setting-volume"
              min={0}
              max={100}
              step={1}
              value={Math.round(musicVolume * 100)}
              disabled={muted}
              aria-label="Music volume"
              onPointerDown={() => {
                unlockAudio();
                unlockMusic(fluidMode ? 'fluid' : 'solid');
              }}
              onChange={(e) => {
                unlockAudio();
                unlockMusic(fluidMode ? 'fluid' : 'solid');
                setMusicVolume(Number(e.target.value) / 100);
              }}
            />
            <span className={`gg-setting-volume-pct${muted ? ' muted' : ''}`} aria-hidden>
              {Math.round(musicVolume * 100)}%
            </span>
          </div>
        </SettingRow>
      </div>
    </div>
  );
}

export function SettingsDialog() {
  const settingsOpen = useGameStore((s) => s.settingsOpen);
  const closeSettings = useGameStore((s) => s.closeSettings);
  const phase = useGameStore((s) => s.phase);
  const appScreen = useGameStore((s) => s.appScreen);

  if (!settingsOpen) return null;

  const canResume = appScreen === 'game' && phase === 'paused';

  return createPortal(
    <div
      className="gg-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gg-settings-title"
      onClick={() => closeSettings(false)}
    >
      <div
        className="gg-overlay-card gg-settings-card"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="gg-settings-header">
          <div>
            <div className="gg-overlay-brand">TETRIF</div>
            <h2 id="gg-settings-title" className="gg-settings-title">
              Options
            </h2>
          </div>
          <p className="gg-settings-sub">
            {appScreen === 'landing' ? 'Tune your run' : 'Paused while you edit'}
          </p>
        </header>

        <GameSettingsForm />

        <div className="gg-settings-actions">
          {canResume ? (
            <>
              <button
                type="button"
                className="gg-overlay-btn"
                onClick={() => closeSettings(true)}
              >
                DONE
              </button>
              <button
                type="button"
                className="gg-overlay-btn ghost"
                onClick={() => closeSettings(false)}
              >
                PAUSE
              </button>
            </>
          ) : (
            <button
              type="button"
              className="gg-overlay-btn"
              onClick={() => closeSettings(false)}
            >
              CLOSE
            </button>
          )}
        </div>
        <div className="gg-overlay-hint">ESC</div>
      </div>
    </div>,
    document.body,
  );
}

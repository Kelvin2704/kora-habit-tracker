import { Platform } from 'react-native';
import { NotificationSoundId } from '../types/habit';

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  const win = window as unknown as {
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
  };
  const Ctor = win.AudioContext || win.webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctor();
  }
  const ctx = sharedAudioCtx;
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

interface SoundNoteSpec {
  freq: number;
  offset: number;
  peak: number;
  decay: number;
  wave?: OscillatorType;
  overtoneRatio?: number;
}

export interface KoraSoundPreset {
  id: NotificationSoundId;
  syllableCount: 3 | 4;
  notes: SoundNoteSpec[];
}

export const KORA_SOUND_PRESETS: KoraSoundPreset[] = [
  {
    id: 'kalimba',
    syllableCount: 3,
    notes: [
      { freq: 587.33, offset: 0, peak: 0.13, decay: 0.56, wave: 'sine', overtoneRatio: 2 },
      { freq: 739.99, offset: 0.13, peak: 0.12, decay: 0.58, wave: 'sine', overtoneRatio: 2 },
      { freq: 880.0, offset: 0.27, peak: 0.12, decay: 0.92, wave: 'sine', overtoneRatio: 2 },
    ],
  },
  {
    id: 'dewdrop',
    syllableCount: 4,
    notes: [
      { freq: 783.99, offset: 0, peak: 0.11, decay: 0.42, wave: 'sine', overtoneRatio: 3 },
      { freq: 987.77, offset: 0.09, peak: 0.1, decay: 0.44, wave: 'sine', overtoneRatio: 3 },
      { freq: 1174.66, offset: 0.19, peak: 0.1, decay: 0.48, wave: 'sine', overtoneRatio: 3 },
      { freq: 1567.98, offset: 0.31, peak: 0.09, decay: 0.85, wave: 'sine', overtoneRatio: 2 },
    ],
  },
  {
    id: 'windchime',
    syllableCount: 4,
    notes: [
      { freq: 659.25, offset: 0, peak: 0.12, decay: 0.62, wave: 'sine', overtoneRatio: 2 },
      { freq: 830.61, offset: 0.14, peak: 0.11, decay: 0.62, wave: 'sine', overtoneRatio: 2 },
      { freq: 987.77, offset: 0.28, peak: 0.11, decay: 0.66, wave: 'sine', overtoneRatio: 2 },
      { freq: 739.99, offset: 0.44, peak: 0.1, decay: 0.95, wave: 'sine', overtoneRatio: 2 },
    ],
  },
  {
    id: 'marimba',
    syllableCount: 4,
    notes: [
      { freq: 523.25, offset: 0, peak: 0.13, decay: 0.46, wave: 'triangle', overtoneRatio: 2 },
      { freq: 659.25, offset: 0.1, peak: 0.12, decay: 0.48, wave: 'triangle', overtoneRatio: 2 },
      { freq: 783.99, offset: 0.21, peak: 0.12, decay: 0.52, wave: 'sine', overtoneRatio: 2 },
      { freq: 1174.66, offset: 0.33, peak: 0.11, decay: 0.9, wave: 'sine', overtoneRatio: 2 },
    ],
  },
];

/**
 * Plays Kora's gentle 3- or 4-note signature notification chime.
 * Used strictly for reminder notifications and explicit Settings sound previews,
 * never during in-app habit taps.
 */
export function playKoraNotificationSound(
  soundId: NotificationSoundId = 'windchime'
): boolean {
  try {
    const ctx = getAudioContext();
    if (!ctx) return false;

    const preset =
      KORA_SOUND_PRESETS.find((p) => p.id === soundId) ?? KORA_SOUND_PRESETS[2];
    const now = ctx.currentTime;

    preset.notes.forEach(({ freq, offset, peak, decay, wave = 'sine', overtoneRatio = 2 }) => {
      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const gain = ctx.createGain();
      const overtoneGain = ctx.createGain();

      osc.type = wave;
      osc.frequency.setValueAtTime(freq, now + offset);

      overtone.type = 'sine';
      overtone.frequency.setValueAtTime(freq * overtoneRatio, now + offset);

      gain.gain.setValueAtTime(0.0001, now + offset);
      gain.gain.exponentialRampToValueAtTime(peak, now + offset + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + decay);

      overtoneGain.gain.setValueAtTime(0.0001, now + offset);
      overtoneGain.gain.exponentialRampToValueAtTime(peak * 0.14, now + offset + 0.014);
      overtoneGain.gain.exponentialRampToValueAtTime(0.0001, now + offset + decay * 0.42);

      osc.connect(gain);
      overtone.connect(overtoneGain);
      overtoneGain.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + offset);
      overtone.start(now + offset);
      osc.stop(now + offset + decay + 0.05);
      overtone.stop(now + offset + decay + 0.05);
    });

    return true;
  } catch {
    return false;
  }
}

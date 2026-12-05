import { getAudioContext } from "./audio";

/** A single tone in the simple synthesizer. */
interface Tone {
  frequency: number;
  delayMs: number;
  durationMs: number;
}

// Two soft tones a fourth apart: short, bright, and over quickly.
const EAT_TONES: readonly Tone[] = [
  { frequency: 660, delayMs: 0, durationMs: 90 },
  { frequency: 880, delayMs: 45, durationMs: 120 },
];

// A rising C-major arpeggio as a quiet success sound.
const RECORD_TONES: readonly Tone[] = [
  { frequency: 523.25, delayMs: 0, durationMs: 130 },
  { frequency: 659.25, delayMs: 100, durationMs: 130 },
  { frequency: 783.99, delayMs: 200, durationMs: 220 },
];

const BASE_GAIN = 0.05;

function playTones(tones: readonly Tone[], volume: number): void {
  if (volume <= 0) {
    return;
  }

  const context = getAudioContext();
  if (context === null) {
    return;
  }

  const peakGain = BASE_GAIN * volume;
  const now = context.currentTime;
  for (const tone of tones) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const start = now + tone.delayMs / 1000;
    const end = start + tone.durationMs / 1000;

    oscillator.type = "triangle";
    oscillator.frequency.value = tone.frequency;

    // Soft fade-in and fade-out avoid clicks and keep the sound gentle.
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peakGain, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);

    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(start);
    oscillator.stop(end + 0.02);
  }
}

export function playEatSound(volume: number): void {
  playTones(EAT_TONES, volume);
}

export function playRecordSound(volume: number): void {
  playTones(RECORD_TONES, volume);
}

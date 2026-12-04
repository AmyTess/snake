import { getAudioContext } from "./audio";

/** Im Menü klingt die Musik lauter als während des Spiels. */
export type MusicLevel = "menu" | "game";

interface MusicEvent {
  step: number;
  note: NoteName;
  lengthSteps: number;
}

const BPM = 116;
/** Ein Schritt ist eine Achtelnote. */
const STEP_SECONDS = 60 / BPM / 2;
const LOOP_STEPS = 32;
const LOOP_SECONDS = LOOP_STEPS * STEP_SECONDS;
const SCHEDULE_AHEAD_SECONDS = 1;
const SCHEDULER_INTERVAL_MS = 100;
const FADE_SECONDS = 0.4;
const SILENT_GAIN = 0.0001;

// Titel deutlich hörbar, im Spiel nur als leise Untermalung.
const MENU_GAIN = 0.5;
const GAME_GAIN = 0.12;
const MELODY_GAIN = 0.08;
const BASS_GAIN = 0.1;

const NOTE_FREQUENCIES = {
  A2: 110,
  C3: 130.81,
  F2: 87.31,
  G2: 98,
  G4: 392,
  A4: 440,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  G5: 783.99,
  A5: 880,
};

type NoteName = keyof typeof NOTE_FREQUENCIES;

// Vier Takte über Am–F–C–G. Die Melodie steigt im ersten Takt, fällt zurück
// und endet mit einem G5, das beim Wiederholen zurück nach A4 zieht.
const MELODY: readonly MusicEvent[] = [
  { step: 0, note: "A4", lengthSteps: 2 },
  { step: 2, note: "C5", lengthSteps: 1 },
  { step: 3, note: "E5", lengthSteps: 1 },
  { step: 4, note: "A5", lengthSteps: 2 },
  { step: 6, note: "G5", lengthSteps: 1 },
  { step: 7, note: "E5", lengthSteps: 1 },
  { step: 8, note: "F5", lengthSteps: 2 },
  { step: 10, note: "A5", lengthSteps: 1 },
  { step: 11, note: "G5", lengthSteps: 1 },
  { step: 12, note: "F5", lengthSteps: 1 },
  { step: 13, note: "E5", lengthSteps: 1 },
  { step: 14, note: "C5", lengthSteps: 2 },
  { step: 16, note: "E5", lengthSteps: 1 },
  { step: 17, note: "G5", lengthSteps: 1 },
  { step: 18, note: "E5", lengthSteps: 2 },
  { step: 20, note: "C5", lengthSteps: 1 },
  { step: 21, note: "D5", lengthSteps: 1 },
  { step: 22, note: "E5", lengthSteps: 2 },
  { step: 24, note: "D5", lengthSteps: 1 },
  { step: 25, note: "B4", lengthSteps: 1 },
  { step: 26, note: "G4", lengthSteps: 2 },
  { step: 28, note: "B4", lengthSteps: 1 },
  { step: 29, note: "D5", lengthSteps: 1 },
  { step: 30, note: "G5", lengthSteps: 2 },
];

// Ein Bass pro Takt hält die Harmonien zusammen.
const BASS: readonly MusicEvent[] = [
  { step: 0, note: "A2", lengthSteps: 8 },
  { step: 8, note: "F2", lengthSteps: 8 },
  { step: 16, note: "C3", lengthSteps: 8 },
  { step: 24, note: "G2", lengthSteps: 8 },
];

let musicGain: GainNode | null = null;
let schedulerId: ReturnType<typeof setInterval> | null = null;
let loopStartTime = 0;
let level: MusicLevel = "menu";
const activeOscillators: OscillatorNode[] = [];

function targetGain(): number {
  return level === "menu" ? MENU_GAIN : GAME_GAIN;
}

/**
 * Hält den aktuellen Pegel an, bevor eine neue Rampe beginnt. Firefox kennt
 * `cancelAndHoldAtTime` nicht; dort wird der bisherige Wert explizit gesetzt.
 */
function holdCurrentGain(gain: AudioParam, time: number): void {
  if (typeof gain.cancelAndHoldAtTime === "function") {
    gain.cancelAndHoldAtTime(time);
    return;
  }

  const currentValue = gain.value;
  gain.cancelScheduledValues(time);
  gain.setValueAtTime(currentValue, time);
}

function scheduleNote(
  context: AudioContext,
  destination: GainNode,
  frequency: number,
  start: number,
  durationSeconds: number,
  type: OscillatorType,
  volume: number,
): void {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const end = start + durationSeconds;

  oscillator.type = type;
  oscillator.frequency.value = frequency;

  gain.gain.setValueAtTime(SILENT_GAIN, start);
  gain.gain.linearRampToValueAtTime(volume, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(SILENT_GAIN, end);

  oscillator.connect(gain);
  gain.connect(destination);
  oscillator.start(start);
  oscillator.stop(end + 0.03);

  activeOscillators.push(oscillator);
  oscillator.onended = () => {
    const index = activeOscillators.indexOf(oscillator);
    if (index >= 0) {
      activeOscillators.splice(index, 1);
    }
  };
}

function scheduleLoop(
  context: AudioContext,
  destination: GainNode,
  startTime: number,
): void {
  for (const event of MELODY) {
    scheduleNote(
      context,
      destination,
      NOTE_FREQUENCIES[event.note],
      startTime + event.step * STEP_SECONDS,
      event.lengthSteps * STEP_SECONDS,
      "triangle",
      MELODY_GAIN,
    );
  }

  for (const event of BASS) {
    scheduleNote(
      context,
      destination,
      NOTE_FREQUENCIES[event.note],
      startTime + event.step * STEP_SECONDS,
      event.lengthSteps * STEP_SECONDS,
      "sine",
      BASS_GAIN,
    );
  }
}

/** Plant rechtzeitig den nächsten Durchlauf der Schleife ein. */
function fillSchedule(): void {
  const context = getAudioContext();
  if (context === null || musicGain === null) {
    return;
  }

  const horizon = context.currentTime + SCHEDULE_AHEAD_SECONDS;
  while (loopStartTime < horizon) {
    // Nach einem Tab-Wechsel nicht viele verpasste Noten auf einmal abspielen.
    if (loopStartTime < context.currentTime) {
      loopStartTime = context.currentTime + 0.05;
    }

    scheduleLoop(context, musicGain, loopStartTime);
    loopStartTime += LOOP_SECONDS;
  }
}

export function startMusic(): void {
  if (schedulerId !== null) {
    return;
  }

  const context = getAudioContext();
  if (context === null) {
    return;
  }

  // Jeder Lauf bekommt einen eigenen Master-Gain. Ein alter, noch ausblendender
  // Lauf kann so nicht in die neue Musik hineinklingen.
  const gain = context.createGain();
  const now = context.currentTime;
  gain.gain.setValueAtTime(SILENT_GAIN, now);
  gain.gain.linearRampToValueAtTime(targetGain(), now + FADE_SECONDS);
  gain.connect(context.destination);
  musicGain = gain;

  loopStartTime = now + 0.05;
  fillSchedule();
  schedulerId = setInterval(fillSchedule, SCHEDULER_INTERVAL_MS);
}

export function setMusicLevel(newLevel: MusicLevel): void {
  if (newLevel === level) {
    return;
  }
  level = newLevel;

  if (musicGain === null || schedulerId === null) {
    return;
  }

  const context = getAudioContext();
  if (context === null) {
    return;
  }

  const now = context.currentTime;
  holdCurrentGain(musicGain.gain, now);
  musicGain.gain.linearRampToValueAtTime(targetGain(), now + FADE_SECONDS);
}

export function stopMusic(): void {
  if (schedulerId !== null) {
    clearInterval(schedulerId);
    schedulerId = null;
  }

  const gain = musicGain;
  musicGain = null;
  if (gain === null) {
    return;
  }

  const context = getAudioContext();
  if (context === null) {
    return;
  }

  const now = context.currentTime;
  holdCurrentGain(gain.gain, now);
  gain.gain.linearRampToValueAtTime(SILENT_GAIN, now + FADE_SECONDS);

  for (const oscillator of activeOscillators) {
    oscillator.stop(now + FADE_SECONDS);
  }
  activeOscillators.length = 0;

  // Erst nach dem Ausblenden trennen, damit keine hörbare Kante entsteht.
  setTimeout(() => gain.disconnect(), (FADE_SECONDS + 0.05) * 1000);
}

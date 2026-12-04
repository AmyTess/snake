/** Ein Ton im einfachen Synthesizer. */
interface Tone {
  frequency: number;
  delayMs: number;
  durationMs: number;
}

// Zwei weiche Töne im Abstand einer Quarte: kurz, hell und schnell vorbei.
const EAT_TONES: readonly Tone[] = [
  { frequency: 660, delayMs: 0, durationMs: 90 },
  { frequency: 880, delayMs: 45, durationMs: 120 },
];

// Aufsteigendes C-Dur-Arpeggio als leiser Erfolgsklang.
const RECORD_TONES: readonly Tone[] = [
  { frequency: 523.25, delayMs: 0, durationMs: 130 },
  { frequency: 659.25, delayMs: 100, durationMs: 130 },
  { frequency: 783.99, delayMs: 200, durationMs: 220 },
];

// Der AudioContext wird erst beim ersten Ton erzeugt. So startet die Seite
// ohne Audio und Browser können den Ton an eine echte Nutzeraktion knüpfen.
let audioContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  try {
    audioContext ??= new AudioContext();
    if (audioContext.state === "suspended") {
      void audioContext.resume();
    }
    return audioContext;
  } catch {
    // Ohne Web Audio bleibt das Spiel einfach stumm.
    return null;
  }
}

function playTones(tones: readonly Tone[]): void {
  const context = getAudioContext();
  if (context === null) {
    return;
  }

  const now = context.currentTime;
  for (const tone of tones) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const start = now + tone.delayMs / 1000;
    const end = start + tone.durationMs / 1000;

    oscillator.type = "triangle";
    oscillator.frequency.value = tone.frequency;

    // Leises Ein- und Ausblenden vermeidet harte Klicks und klingt weicher.
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(0.05, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);

    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(start);
    oscillator.stop(end + 0.02);
  }
}

/**
 * Gibt den AudioContext frei, wenn der Spieler den Ton aktiviert. Muss aus
 * einer Nutzeraktion heraus aufgerufen werden, damit Browser den Ton erlauben.
 */
export function unlockSound(): void {
  getAudioContext();
}

export function playEatSound(): void {
  playTones(EAT_TONES);
}

export function playRecordSound(): void {
  playTones(RECORD_TONES);
}

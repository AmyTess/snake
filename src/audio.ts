// Ein gemeinsamer AudioContext für Soundeffekte und Musik. Er wird erst beim
// ersten Ton erzeugt, damit Browser den Ton an eine echte Nutzeraktion knüpfen
// können.
let audioContext: AudioContext | null = null;

export function getAudioContext(): AudioContext | null {
  try {
    audioContext ??= new AudioContext();
    if (audioContext.state === "suspended") {
      void audioContext.resume().catch(() => {});
    }
    return audioContext;
  } catch {
    // Ohne Web Audio bleibt das Spiel einfach stumm.
    return null;
  }
}

/**
 * Erzeugt den AudioContext aus einer Nutzeraktion heraus, ohne einen Ton zu
 * spielen. So erlauben Browser später auch die Musik.
 */
export function unlockAudio(): void {
  getAudioContext();
}

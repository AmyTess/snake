// One shared AudioContext for sound effects and music. It is created lazily on
// the first sound so browsers can tie audio to a real user action.
let audioContext: AudioContext | null = null;

export function getAudioContext(): AudioContext | null {
  try {
    audioContext ??= new AudioContext();
    if (audioContext.state === "suspended") {
      void audioContext.resume().catch(() => {});
    }
    return audioContext;
  } catch {
    // Without Web Audio the game simply stays silent.
    return null;
  }
}

/**
 * Create the AudioContext from a user action without playing a tone. This lets
 * browsers allow music playback later as well.
 */
export function unlockAudio(): void {
  getAudioContext();
}

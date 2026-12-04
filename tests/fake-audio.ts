export interface FakeTone {
  type: string;
  frequency: number;
  startAt: number;
  stopAt: number;
}

export interface GainCall {
  kind: "set" | "linear" | "exponential" | "hold" | "cancel";
  value: number;
  time: number;
}

export interface FakeGain {
  isMaster: boolean;
  disconnectCalls: number;
  gain: {
    value: number;
    setValueAtTime(value: number, time: number): void;
    linearRampToValueAtTime(value: number, time: number): void;
    exponentialRampToValueAtTime(value: number, time: number): void;
    cancelScheduledValues(time: number): void;
    cancelAndHoldAtTime?(time: number): void;
  };
  calls: GainCall[];
  connect(destination: unknown): void;
  disconnect(): void;
}

interface FakeAudioOptions {
  /** Auf `false` setzen, um Browser ohne `cancelAndHoldAtTime` nachzubilden. */
  cancelAndHold?: boolean;
}

/**
 * Minimaler AudioContext für Tests. Er schreibt geplante Töne und
 * Lautstärkeverläufe mit, ohne echte Audioausgabe zu erzeugen.
 */
export function createFakeAudio(
  initialTime = 10,
  options: FakeAudioOptions = {},
) {
  const tones: FakeTone[] = [];
  const gains: FakeGain[] = [];
  const clock = { time: initialTime };
  const destinationNode = { isDestination: true };
  let contextCount = 0;

  class FakeAudioContext {
    state: AudioContextState = "running";
    destination = destinationNode;

    constructor() {
      contextCount += 1;
    }

    get currentTime(): number {
      return clock.time;
    }

    createOscillator() {
      const tone: FakeTone = {
        type: "",
        frequency: 0,
        startAt: 0,
        stopAt: 0,
      };

      return {
        get type(): string {
          return tone.type;
        },
        set type(value: string) {
          tone.type = value;
        },
        frequency: {
          get value(): number {
            return tone.frequency;
          },
          set value(value: number) {
            tone.frequency = value;
          },
        },
        onended: null as (() => void) | null,
        connect() {},
        start(at: number) {
          tone.startAt = at;
          tones.push(tone);
        },
        stop(at?: number) {
          tone.stopAt = at ?? clock.time;
        },
      };
    }

    createGain(): FakeGain {
      const calls: GainCall[] = [];
      const gain: FakeGain["gain"] = {
        value: 1,
        setValueAtTime(value: number, time: number) {
          calls.push({ kind: "set", value, time });
        },
        linearRampToValueAtTime(value: number, time: number) {
          calls.push({ kind: "linear", value, time });
        },
        exponentialRampToValueAtTime(value: number, time: number) {
          calls.push({ kind: "exponential", value, time });
        },
        cancelScheduledValues(time: number) {
          calls.push({ kind: "cancel", value: 0, time });
        },
      };

      if (options.cancelAndHold !== false) {
        gain.cancelAndHoldAtTime = (time: number) => {
          calls.push({ kind: "hold", value: 0, time });
        };
      }

      const node: FakeGain = {
        isMaster: false,
        disconnectCalls: 0,
        gain,
        calls,
        connect(target: unknown) {
          if (target === destinationNode) {
            node.isMaster = true;
          }
        },
        disconnect() {
          node.disconnectCalls += 1;
        },
      };

      gains.push(node);
      return node;
    }

    resume() {
      this.state = "running";
      return Promise.resolve();
    }
  }

  return {
    FakeAudioContext,
    tones,
    gains,
    clock,
    contextCount: () => contextCount,
  };
}

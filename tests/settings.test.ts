import { describe, expect, it } from "vitest";
import { isTempo, loadTempo, saveTempo } from "../src/settings";
import type { StorageLike } from "../src/storage";

interface FakeStorage extends StorageLike {
  values: Map<string, string>;
  setItemCalls: number;
}

function createStorage(initial: Record<string, string> = {}): FakeStorage {
  const values = new Map(Object.entries(initial));
  const storage: FakeStorage = {
    values,
    setItemCalls: 0,
    getItem(key: string): string | null {
      return values.get(key) ?? null;
    },
    setItem(key: string, value: string): void {
      storage.setItemCalls += 1;
      values.set(key, value);
    },
  };

  return storage;
}

describe("loadTempo", () => {
  it("liefert ohne gespeicherten Wert das normale Tempo", () => {
    expect(loadTempo(createStorage())).toBe("normal");
  });

  it("liest ein gültiges Tempo", () => {
    expect(loadTempo(createStorage({ "snake.tempo": "slow" }))).toBe("slow");
    expect(loadTempo(createStorage({ "snake.tempo": "fast" }))).toBe("fast");
  });

  it("fällt bei kaputten Werten auf normal zurück", () => {
    expect(loadTempo(createStorage({ "snake.tempo": "turbo" }))).toBe("normal");
    expect(loadTempo(createStorage({ "snake.tempo": "" }))).toBe("normal");
  });

  it("liefert normal, wenn getItem wirft", () => {
    const storage: StorageLike = {
      getItem(): string | null {
        throw new Error("Storage gesperrt");
      },
      setItem(): void {},
    };

    expect(loadTempo(storage)).toBe("normal");
  });
});

describe("saveTempo", () => {
  it("schreibt das Tempo und lädt es danach wieder", () => {
    const storage = createStorage();

    saveTempo(storage, "fast");

    expect(storage.values.get("snake.tempo")).toBe("fast");
    expect(loadTempo(storage)).toBe("fast");
  });

  it("wirft nicht, wenn setItem wirft", () => {
    const storage: StorageLike = {
      getItem(): string | null {
        return null;
      },
      setItem(): void {
        throw new Error("Storage gesperrt");
      },
    };

    expect(() => saveTempo(storage, "slow")).not.toThrow();
  });
});

describe("isTempo", () => {
  it("erkennt nur die erlaubten Tempi", () => {
    expect(isTempo("slow")).toBe(true);
    expect(isTempo("normal")).toBe(true);
    expect(isTempo("fast")).toBe(true);
    expect(isTempo("turbo")).toBe(false);
    expect(isTempo("")).toBe(false);
  });
});

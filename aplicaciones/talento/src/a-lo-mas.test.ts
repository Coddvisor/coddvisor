// EX-12 (R40): lo que ayuda no frena la página. Da lo que llega a tiempo y null si no.
import { afterEach, assert, beforeEach, describe, it, vi } from "vitest";
import { aLoMas } from "./a-lo-mas.ts";

describe("EX-12: esperar a lo más un rato", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("EX-12: da lo que llega, y null si falla o si no responde nunca", async () => {
    assert.strictEqual(await aLoMas(Promise.resolve(7), 100), 7);
    assert.isNull(await aLoMas(Promise.reject(new Error("no")), 100));
    const callada = aLoMas(new Promise(() => {}), 100);
    await vi.advanceTimersByTimeAsync(100);
    assert.isNull(await callada);
  });
});

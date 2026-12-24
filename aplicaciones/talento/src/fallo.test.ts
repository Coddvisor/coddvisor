// RF-NEG-15 y EX-19: quien quiere dar un acceso con una app de códigos que
// todavía espera lee desde cuándo podrá, con la fecha completa o «hoy», en la
// hora del local. Si el servidor no manda la fecha, la frase se entiende igual.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { textoDelFallo } from "./fallo.ts";

const clave = "identidad.errores.app_en_espera";

describe("RF-NEG-15: la app de códigos que espera", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date("2026-12-21T15:00:00Z"), toFake: ["Date"] });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("RF-NEG-15, EX-19: otro día, dice el día completo y la hora del local", () => {
    const dice = textoDelFallo({ clave, detalle: ["2026-12-23T15:00:00Z"] });
    expect(dice).toContain("desde el 23/12/2026 a las 10:00");
  });

  it("RF-NEG-15, EX-19: el mismo día, dice «hoy»", () => {
    const dice = textoDelFallo({ clave, detalle: ["2026-12-21T22:00:00Z"] });
    expect(dice).toContain("hoy desde las 17:00");
    expect(dice).not.toContain("21/12/2026");
  });

  it("RF-NEG-15, EX-04: sin la fecha, la frase no deja un hueco", () => {
    expect(textoDelFallo({ clave })).not.toMatch(/[{}]|undefined/);
  });
});

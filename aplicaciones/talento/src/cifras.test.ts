// RF-TAL-24: las barras de las visitas dicen su día o su hora en palabras, un día sin visitas muestra cero,
// y las horas que todavía no llegan no se cuentan como cero.
import { describe, expect, it } from "vitest";
import { barrasDe, sumaDe } from "./cifras.ts";

const punto = (inicio: string, visitas: number) => ({
  inicio,
  visitas,
  postulaciones: 2,
  respondidasATiempo: 1,
});

describe("RF-TAL-24: las barras de las cifras", () => {
  it("RF-TAL-24: por semana, la última es hoy, la anterior ayer, y un día sin visitas dice cero", () => {
    const serie = [punto("2026-12-22", 1), punto("2026-12-23", 0), punto("2026-12-24", 1200)];
    const { barras, actual } = barrasDe(serie, "semana");
    expect(barras.map((b) => b.texto)).toEqual([
      "22/12/2026: 1 visita",
      "Ayer: 0 visitas",
      "Hoy: 1,200 visitas",
    ]);
    expect(actual).toBe("2026-12-24");
    expect(sumaDe(serie, "visitas")).toBe(1201);
    expect(sumaDe(serie, "respondidasATiempo")).toBe(3);
  });

  it("RF-TAL-24: por día se ven las horas que ya llegaron, en la hora del país y no en la de quien mira", () => {
    const serie = Array.from({ length: 24 }, (_, h) =>
      punto(`2026-12-24T${String(h).padStart(2, "0")}:00`, h),
    );
    // Las 20:30 UTC son las 15:30 en Lima.
    const { barras, actual } = barrasDe(serie, "dia", new Date("2026-12-24T20:30:00Z"));
    expect(barras).toHaveLength(16);
    expect(actual).toBe("2026-12-24T15:00");
    expect(barras.at(-1)?.texto).toBe("15:00: 15 visitas");
  });

  it("RF-TAL-24: sin nada que mostrar no falla", () => {
    expect(barrasDe([], "mes")).toEqual({ barras: [], actual: undefined });
  });
});

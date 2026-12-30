// RF-TAL-58: el saludo sale de la hora del negocio, no de la del celular, y de las horas de su país.
import { afterEach, describe, expect, it, vi } from "vitest";
import { primerNombre, saludo } from "./saludo.ts";

const PERU = { dia: 5, tarde: 12, noche: 19 };
/** Un instante, dicho con la hora que marca Lima (UTC−5). */
const enLima = (hora: string) => new Date(`2026-12-28T${hora}:00-05:00`);
const dice = (hora: string, nombre: string | null = "Rosa Quispe") =>
  saludo({ nombre, zona: "America/Lima", ahora: enLima(hora), horas: PERU });

describe("RF-TAL-58: el saludo del Inicio del negocio", () => {
  // El celular en otra zona: Madrid ya va seis horas adelante.
  afterEach(() => vi.unstubAllEnvs());

  it.each(["America/Lima", "Europe/Madrid", "Asia/Tokyo"])(
    "RF-TAL-58: a las 4:59, 5:00, 12:00 y 19:00 del negocio, con el celular en %s",
    (delCelular) => {
      vi.stubEnv("TZ", delCelular);
      expect(dice("04:59")).toBe("Buenas noches, Rosa");
      expect(dice("05:00")).toBe("Buenos días, Rosa");
      expect(dice("11:59")).toBe("Buenos días, Rosa");
      expect(dice("12:00")).toBe("Buenas tardes, Rosa");
      expect(dice("18:59")).toBe("Buenas tardes, Rosa");
      expect(dice("19:00")).toBe("Buenas noches, Rosa");
      expect(dice("00:00")).toBe("Buenas noches, Rosa");
    },
  );

  it("RF-TAL-58: sin nombre no queda una coma suelta", () => {
    for (const nombre of [null, "", "   "]) expect(dice("09:00", nombre)).toBe("Buenos días");
  });

  it("RF-TAL-58: un país que no dice sus horas saluda sin la hora", () => {
    const sinHoras = { zona: "America/Lima", ahora: enLima("09:00"), horas: undefined };
    expect(saludo({ ...sinHoras, nombre: "Rosa Quispe" })).toBe("Hola, Rosa");
    expect(saludo({ ...sinHoras, nombre: null })).toBe("Hola");
  });

  it("RF-TAL-58: el primer nombre es la primera palabra, también con espacios de más o pegados", () => {
    expect(primerNombre("  Rosa   Quispe Mamani")).toBe("Rosa");
    expect(primerNombre("Rosa\u00a0Quispe")).toBe("Rosa");
    expect(primerNombre("José-Luis Díaz")).toBe("José-Luis");
    expect(primerNombre(" ")).toBeNull();
  });
});

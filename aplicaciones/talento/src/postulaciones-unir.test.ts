// Lo cargado con «Ver más» en Postulantes no se pierde al responder a alguien (R12, decisión 8).
import { describe, expect, it } from "vitest";
import { unirPaginas } from "./postulaciones.ts";

const f = (id: string, dia: number) => ({ id, enviadaEn: `2026-12-0${dia}T10:00:00Z` });
const ids = (filas: readonly { id: string }[]) => filas.map((x) => x.id);

describe("RF-TAL-21: leer otra vez la primera página conserva el resto y el orden", () => {
  it("RF-TAL-21: lo de «Ver más» sigue detrás de lo recién leído", () => {
    const antes = [f("a", 9), f("b", 8), f("c", 7), f("d", 6)];
    expect(ids(unirPaginas([f("a", 9), f("b", 8)], antes))).toEqual(["a", "b", "c", "d"]);
  });

  it("RF-TAL-21: una que entró nueva va primero, y la que empujó no se repite ni se pierde", () => {
    const antes = [f("b", 8), f("c", 7), f("d", 6)];
    expect(ids(unirPaginas([f("a", 9), f("b", 8)], antes))).toEqual(["a", "b", "c", "d"]);
  });

  it("RF-TAL-21: la que ya no está en lo recién leído sale", () => {
    const antes = [f("a", 9), f("x", 8), f("b", 7), f("c", 6)];
    expect(ids(unirPaginas([f("a", 9), f("b", 7)], antes))).toEqual(["a", "b", "c"]);
  });

  it("RF-TAL-21: sin «Ver más», queda lo recién leído", () => {
    expect(unirPaginas([], [f("a", 9)])).toEqual([]);
    expect(ids(unirPaginas([f("b", 8)], [f("a", 9)]))).toEqual(["b"]);
  });
});

// La lista de quienes postulan, leída otra vez (RF-TAL-21), y su fila con lo que dice la ficha (RF-TAL-14).
import type { PostulacionEnLista } from "@coddvisor/empleo/contratos";
import { describe, expect, it } from "vitest";
import { filaAnotada, leerHasta } from "./postulaciones.ts";

/** Un servidor con estas filas, de a dos por página; el cursor es la última que se vio. */
function servidor(filas: readonly string[], falla = false) {
  const pagina = (desde: number) => {
    const estas = filas.slice(desde, desde + 2);
    return { filas: estas, siguiente: desde + 2 < filas.length ? (estas.at(-1) ?? null) : null };
  };
  return {
    primera: pagina(0),
    pedirla: async (cursor: string) => (falla ? null : pagina(filas.indexOf(cursor) + 1)),
  };
}

describe("RF-TAL-21: la lista se lee otra vez hasta donde estaba cargada", () => {
  it("RF-TAL-21: sin «Ver más», queda la primera página: la que ya no está no se conserva", async () => {
    const s = servidor(["a", "b"]);
    expect(await leerHasta(s.primera, 2, s.pedirla)).toEqual({
      filas: ["a", "b"],
      siguiente: null,
    });
  });

  it("RF-TAL-21: con «Ver más», trae las que había, sin las que se fueron ni un hueco", async () => {
    // Había cuatro (a, b, c, d); llegaron tres nuevas y se fue b.
    const s = servidor(["n1", "n2", "n3", "a", "c", "d"]);
    expect(await leerHasta(s.primera, 4, s.pedirla)).toEqual({
      filas: ["n1", "n2", "n3", "a"],
      siguiente: "a",
    });
  });

  it("RF-TAL-21: si una página no llega, queda lo leído con el cursor para seguir", async () => {
    const s = servidor(["a", "b", "c", "d"], true);
    expect(await leerHasta(s.primera, 4, s.pedirla)).toEqual({
      filas: ["a", "b"],
      siguiente: "b",
    });
  });
});

describe("RF-TAL-14: la fila dice lo mismo que su ficha", () => {
  const fila = (cambios: Partial<PostulacionEnLista>): PostulacionEnLista => ({
    id: "p",
    opcionId: "o",
    situacion: "me_interesa",
    motivo: null,
    enviadaEn: "2026-12-01T10:00:00Z",
    vistaPrimeraEn: null,
    respondidaEn: null,
    version: 1,
    entrevistaSituacion: null,
    entrevistaEn: null,
    ...cambios,
  });
  const anotado = { id: "p", situacion: "me_interesa", abiertaEn: "2026-12-03T10:00:00Z" } as const;

  it("RF-TAL-14: sin entrevista vigente, «cancelada» y «realizada» siguen en la fila", () => {
    for (const s of ["cancelada", "realizada"] as const)
      expect(
        filaAnotada(fila({ entrevistaSituacion: s }), { ...anotado, entrevista: null }),
      ).toMatchObject({ entrevistaSituacion: s });
  });

  it("RF-TAL-14: la que estaba en pie y ya no está vigente se canceló", () => {
    const antes = fila({ entrevistaSituacion: "aceptada" });
    expect(filaAnotada(antes, { ...anotado, entrevista: null })).toMatchObject({
      entrevistaSituacion: "cancelada",
    });
    // Si no se supo en qué va, la fila no cambia.
    expect(filaAnotada(antes, { ...anotado, entrevista: undefined })).toMatchObject({
      entrevistaSituacion: "aceptada",
    });
  });

  it("RF-TAL-10: la primera vez que se abrió no se cambia, y las demás filas tampoco", () => {
    const vista = fila({ vistaPrimeraEn: "2026-12-02T10:00:00Z" });
    expect(filaAnotada(vista, { ...anotado, entrevista: null }).vistaPrimeraEn).toBe(
      "2026-12-02T10:00:00Z",
    );
    expect(filaAnotada(fila({}), { ...anotado, entrevista: null }).vistaPrimeraEn).toBe(
      anotado.abiertaEn,
    );
    const otra = fila({ id: "q" });
    expect(filaAnotada(otra, { ...anotado, entrevista: null })).toBe(otra);
  });
});

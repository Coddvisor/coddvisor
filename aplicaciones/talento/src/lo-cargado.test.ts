// RF-TAL-07: lo cargado con «Ver más» se recuerda al volver, sin mostrar arriba lo que ya no está. La vuelta
// entera, en el navegador, está en pruebas-e2e/ver-mas.e2e.ts.
import type { ListaPublica } from "@coddvisor/empleo/contratos";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const lista = (ids: number[], siguiente: string | null = "s") =>
  ({ avisos: ids.map((n) => ({ id: String(n) })), siguiente }) as unknown as ListaPublica;
const ids = (l: ListaPublica) => l.avisos.map((a) => Number(a.id));

let ahora = 1_000_000;
beforeEach(() => {
  vi.resetModules();
  ahora = 1_000_000;
  vi.spyOn(Date, "now").mockImplementation(() => ahora);
});
afterEach(() => {
  vi.restoreAllMocks();
});

/** Con dos páginas de tres ya cargadas. */
async function conDosPaginas() {
  const m = await import("./lo-cargado.ts");
  m.recordarLista(lista([9, 8, 7, 6, 5, 4], "tercera"));
  return m;
}

describe("RF-TAL-07: lo cargado con «Ver más»", () => {
  it("RF-TAL-07: con la primera página igual, vuelve todo y el cursor de donde iba", async () => {
    const { listaConLoCargado } = await conDosPaginas();
    const l = listaConLoCargado(lista([9, 8, 7]));
    expect(ids(l)).toEqual([9, 8, 7, 6, 5, 4]);
    expect(l.siguiente).toBe("tercera");
  });

  it("RF-TAL-07: lo publicado desde entonces va arriba, sin repetir nada", async () => {
    const { listaConLoCargado } = await conDosPaginas();
    expect(ids(listaConLoCargado(lista([11, 10, 9])))).toEqual([11, 10, 9, 8, 7, 6, 5, 4]);
  });

  it("RF-TAL-07: si un aviso de la primera página ya no está, la lista empieza de nuevo", async () => {
    const { listaConLoCargado } = await conDosPaginas();
    expect(ids(listaConLoCargado(lista([9, 7, 6])))).toEqual([9, 7, 6]);
    expect(ids(listaConLoCargado(lista([3, 2, 1])))).toEqual([3, 2, 1]);
    expect(ids(listaConLoCargado(lista([9, 8], null)))).toEqual([9, 8]);
  });

  it("RF-TAL-07: pasados cinco minutos, empieza de nuevo; cada vuelta cuenta desde cero", async () => {
    const { listaConLoCargado } = await conDosPaginas();
    ahora += 4 * 60_000;
    expect(ids(listaConLoCargado(lista([9, 8, 7])))).toHaveLength(6);
    ahora += 4 * 60_000;
    expect(ids(listaConLoCargado(lista([9, 8, 7])))).toHaveLength(6);
    ahora += 5 * 60_000;
    expect(ids(listaConLoCargado(lista([9, 8, 7])))).toHaveLength(3);
  });
});

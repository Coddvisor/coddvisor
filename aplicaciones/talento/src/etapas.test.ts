// La lista por etapa de Postulantes (RF-TAL-49): lo que mandó el servidor, con «Ver más», leído otra vez y con lo que
// ya sabe la ficha abierta. La etapa la dice siempre el servidor.
import type { EtapaDePostulacion, PostulacionEnLista } from "@coddvisor/empleo/contratos";
import { ETAPAS_DE_POSTULACION } from "@coddvisor/empleo/contratos/valores";
import { existe } from "@coddvisor/textos/pruebas";
import { describe, expect, it } from "vitest";
import {
  cambioDeEtapa,
  conLoAnotado,
  conOtraPagina,
  cuantasSon,
  etapasALaVista,
  filasCargadas,
  type LoAnotado,
  leerHastaDondeEstaba,
  NOMBRE_DE_LA_ETAPA,
  nadiePostulo,
} from "./etapas.ts";
import { gruposDe, type ListaPorEtapa } from "./postulantes-del-aviso.ts";

const fila = (id: string, cambios: Partial<PostulacionEnLista> = {}): PostulacionEnLista => ({
  id,
  opcionId: "o",
  situacion: "enviada",
  motivo: null,
  enviadaEn: "2026-12-01T10:00:00Z",
  vistaPrimeraEn: null,
  respondidaEn: null,
  version: 1,
  entrevistaSituacion: null,
  entrevistaEn: null,
  nombre: null,
  sePuedeResponder: false,
  ...cambios,
});

/** Una lista con estas filas cargadas en cada etapa; de cada una, cuántas hay de verdad. */
function lista(
  cargadas: Partial<Record<EtapaDePostulacion, readonly PostulacionEnLista[]>>,
  cuantas: Partial<Record<EtapaDePostulacion, number>> = {},
): ListaPorEtapa {
  const etapas = ETAPAS_DE_POSTULACION.map((etapa) => {
    const postulaciones = [...(cargadas[etapa] ?? [])];
    const n = cuantas[etapa] ?? postulaciones.length;
    const siguiente = n > postulaciones.length ? (postulaciones.at(-1)?.id ?? null) : null;
    return { etapa, cuantas: n, postulaciones, siguiente };
  });
  return { etapas: gruposDe({ etapas }), todas: null };
}
const ids = (l: ListaPorEtapa, etapa: EtapaDePostulacion) =>
  l.etapas?.find((e) => e.etapa === etapa)?.filas.map((f) => f.id);

describe("RF-TAL-49: las etapas de Postulantes", () => {
  it("RF-TAL-49: cada etapa del catálogo tiene su nombre, y Cerradas solo se muestra si hay alguien", () => {
    for (const e of ETAPAS_DE_POSTULACION) expect(existe(NOMBRE_DE_LA_ETAPA[e]), e).toBe(true);
    const a_la_vista = (l: ListaPorEtapa) => etapasALaVista(l.etapas ?? []).map((e) => e.etapa);
    expect(a_la_vista(lista({}))).toEqual(ETAPAS_DE_POSTULACION.filter((e) => e !== "cerradas"));
    expect(a_la_vista(lista({ cerradas: [fila("a")] }))).toEqual([...ETAPAS_DE_POSTULACION]);
  });

  it("RF-TAL-49: el total cuenta a todas, no solo a las cargadas; sin etapas, no se sabe", () => {
    const l = lista({ nuevos: [fila("a")], esta_vez_no: [fila("b")] }, { nuevos: 60 });
    expect(cuantasSon(l)).toBe(61);
    expect(nadiePostulo(l)).toBe(false);
    expect(nadiePostulo(lista({}))).toBe(true);
    // Un servidor de antes de R41: solo la lista de siempre.
    const deAntes: ListaPorEtapa = {
      etapas: null,
      todas: { filas: [fila("a")], siguiente: null },
    };
    expect(cuantasSon(deAntes)).toBeNull();
    expect(nadiePostulo(deAntes)).toBe(false);
    expect(nadiePostulo({ etapas: null, todas: { filas: [], siguiente: null } })).toBe(true);
  });

  it("RF-TAL-49: «Ver más» suma solo en su etapa, y una que ya estaba no sale dos veces", () => {
    const l = lista({ nuevos: [fila("a"), fila("b")], me_interesan: [fila("c")] }, { nuevos: 4 });
    const con = conOtraPagina(l, "nuevos", { filas: [fila("b"), fila("d")], siguiente: null });
    expect(ids(con, "nuevos")).toEqual(["a", "b", "d"]);
    expect(ids(con, "me_interesan")).toEqual(["c"]);
    expect(filasCargadas(con)).toHaveLength(4);
  });

  it("RF-TAL-10, RF-TAL-49: abrir una pone su nombre en la fila y no la cambia de etapa", () => {
    const l = lista({ nuevos: [fila("a"), fila("b")] });
    const abierta = {
      id: "a",
      situacion: "enviada",
      abiertaEn: "2026-12-03T10:00:00Z",
      entrevista: null,
      nombre: "Carlos Mendoza",
      distrito: "Los Olivos, Lima",
      experiencia: "De 1 a 3 años",
      pasos: [{ toque: "me_interesa", requiereMotivo: false }],
    } satisfies LoAnotado;
    const con = conLoAnotado(l, abierta);
    expect(con.etapas?.[0]?.filas).toMatchObject([
      {
        id: "a",
        nombre: "Carlos Mendoza",
        distrito: "Los Olivos, Lima",
        experiencia: "De 1 a 3 años",
        sePuedeResponder: true,
        pasos: [{ toque: "me_interesa" }],
      },
      { id: "b", nombre: null, sePuedeResponder: false },
    ]);
    expect(cambioDeEtapa(l, abierta)).toBe(false);
    // Lo que sí la cambia se vuelve a pedir: la web no adivina la etapa.
    const respondida: LoAnotado = { ...abierta, situacion: "me_interesa" };
    expect(cambioDeEtapa(l, respondida)).toBe(true);
    expect(ids(conLoAnotado(l, respondida), "nuevos")).toEqual(["a", "b"]);
    expect(cambioDeEtapa(l, { ...respondida, id: "otra" })).toBe(false);
    const conEntrevista = lista({ me_interesan: [fila("a", { situacion: "me_interesa" })] });
    const entrevista = { situacion: "propuesta", iniciaEn: "2026-12-09T10:00:00Z" };
    expect(cambioDeEtapa(conEntrevista, { ...respondida, entrevista })).toBe(true);
  });

  it("RF-TAL-49, RF-TAL-21: leída otra vez, cada etapa llega hasta donde estaba, con su propio cursor", async () => {
    const antes = lista({ nuevos: [fila("a"), fila("b"), fila("c")], esta_vez_no: [fila("x")] });
    // «a» pasó a Me interesan: Nuevos trae solo su primera página.
    const nueva = lista({ nuevos: [fila("b")], me_interesan: [fila("a")] }, { nuevos: 4 });
    const pedidos: string[] = [];
    const l = await leerHastaDondeEstaba(nueva, antes, async (p, cursor) => {
      pedidos.push(`${p} ${cursor}`);
      return cursor === "b"
        ? { filas: [fila("c")], siguiente: "c" }
        : { filas: [fila("d")], siguiente: null };
    });
    expect(pedidos).toEqual(["nuevos b", "nuevos c"]);
    expect(ids(l, "nuevos")).toEqual(["b", "c", "d"]);
    expect(ids(l, "me_interesan")).toEqual(["a"]);
    expect(l.etapas?.[0]?.cuantas).toBe(4);
  });
});

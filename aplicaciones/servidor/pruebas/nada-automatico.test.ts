// RF-TAL-21, por las rutas del servidor: nada automático ordena, filtra ni
// esconde a quien postula (principio 2 de RF-TAL.md). El negocio ve a quienes
// postularon de la más reciente a la más antigua, todas con los mismos datos y
// sin puntaje; solo sale de la lista quien retiró su postulación.
import type { BaseDeEmpleo } from "@coddvisor/empleo/servidor";
import { trabajosDeEmpleo } from "@coddvisor/empleo/servidor";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { consultaFalsaDelRuc } from "@coddvisor/pais-pe";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  avisoVisible,
  escenarioEnPGlite,
  leer,
  type Negocio,
  negocio,
  personaConPerfil,
  postulada,
  responder,
} from "./postulaciones-apoyo.ts";

let google: GoogleFalso;
let e: Awaited<ReturnType<typeof escenarioEnPGlite>>;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await google.cerrar();
});
beforeEach(async () => {
  e = await escenarioEnPGlite(google);
});

type Lista = { postulaciones: Record<string, unknown>[]; siguiente: string | null };

/** La lista que el negocio pide para su aviso. */
async function listaDelAviso(g: Negocio, aviso: string): Promise<Lista> {
  const r = await g.n.pedir(`/api/talento/negocio/avisos/${aviso}/postulaciones`);
  expect(r.status, await r.clone().text()).toBe(200);
  return (await r.json()) as Lista;
}

/**
 * Una vuelta del trabajo que vacía lo que venció (RF-TAL-20), con el manejador
 * de verdad y el rol de los trabajos, sobre la misma base de la prueba.
 */
async function correrAnonimizar(): Promise<string> {
  const pg = e.s.pg;
  const base: BaseDeEmpleo = {
    async enTransaccion(fn) {
      await pg.exec("reset role");
      try {
        return await pg.transaction(async (tx) => {
          await tx.exec("set local role coddvisor_trabajos");
          return fn({
            consultar: async (q, p = []) => (await tx.query(q, [...p])).rows as never[],
          });
        });
      } finally {
        await pg.exec("set role coddvisor_autenticacion");
      }
    },
  };
  const trabajo = trabajosDeEmpleo({
    base,
    consultas: { PE: consultaFalsaDelRuc() },
    cola: { async encolar() {} },
  }).find((x) => x.nombre === "anonimizar_vencidos");
  if (!trabajo) throw new Error("el trabajo anonimizar_vencidos no existe");
  return trabajo.manejar({}, "x");
}

describe("RF-TAL-21: nada automático ordena, filtra ni esconde a quien postula", () => {
  it("RF-TAL-21: con tres postulaciones, el negocio ve las tres, de la más reciente a la más antigua", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    const primera = await postulada(e, await personaConPerfil(e), aviso);
    const segunda = await postulada(e, await personaConPerfil(e), aviso);
    const tercera = await postulada(e, await personaConPerfil(e), aviso);

    const lista = await listaDelAviso(g, aviso);
    expect(lista.postulaciones.map((p) => p.id)).toEqual([tercera, segunda, primera]);
    expect(lista.siguiente).toBeNull();
    const fechas = lista.postulaciones.map((p) => Date.parse(String(p.enviadaEn)));
    expect(fechas).toEqual([...fechas].sort((a, b) => b - a));
  });

  it("RF-TAL-21: la que no responde lo que el aviso pide como el negocio querría sale igual que las demás", async () => {
    const g = await negocio(e);
    // El aviso pide experiencia en cocina.
    const aviso = await avisoVisible(e, g, { pideExperiencia: true });
    const conExperiencia = await postulada(e, await personaConPerfil(e), aviso);
    // Quien no tiene experiencia ni el oficio del aviso postula después.
    const sinExperiencia = await postulada(
      e,
      await personaConPerfil(e, { experiencia: "", oficios: ["limpieza"] }),
      aviso,
    );
    const otraConExperiencia = await postulada(e, await personaConPerfil(e), aviso);

    const { postulaciones } = await listaDelAviso(g, aviso);
    // Su lugar es el que le da la hora en que postuló, ni más arriba ni más abajo.
    expect(postulaciones.map((p) => p.id)).toEqual([
      otraConExperiencia,
      sinExperiencia,
      conExperiencia,
    ]);
    // Trae lo mismo que las demás: los mismos datos, la misma situación y
    // nada que la puntúe o la marque.
    const suya = postulaciones.find((p) => p.id === sinExperiencia);
    const otra = postulaciones.find((p) => p.id === conExperiencia);
    expect(Object.keys(suya ?? {}).sort()).toEqual(Object.keys(otra ?? {}).sort());
    for (const p of postulaciones) expect(p.situacion).toBe("enviada");
  });

  it("RF-TAL-21: con perfiles a toques distintos (lleno, vacío y sin experiencia), el mismo orden y los mismos datos, sin marcas ni avance (RF-TAL-53)", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g, { pideExperiencia: true });
    const lleno = {
      pais: "PE",
      oficios: ["cocina"],
      estudios: "secundaria_completa",
      aniosDeExperiencia: "mas_5_anos",
      trabajosAnteriores: [{ oficio: "cocina", negocio: "restaurante", tiempo: "mas_3_anos" }],
      horarios: ["mananas"],
      sabeHacer: ["usar_freidora_o_plancha", "carne_de_sanidad"],
      puedeEmpezarYa: true,
    };
    const primera = await postulada(e, await personaConPerfil(e, lleno), aviso);
    const segunda = await postulada(e, await personaConPerfil(e, { oficios: [] }), aviso);
    const tercera = await postulada(
      e,
      await personaConPerfil(e, { pais: "PE", aniosDeExperiencia: "sin_experiencia" }),
      aviso,
    );
    const { postulaciones } = await listaDelAviso(g, aviso);
    expect(postulaciones.map((p) => p.id)).toEqual([tercera, segunda, primera]);
    const [claves, ...otras] = postulaciones.map((p) => Object.keys(p).sort());
    for (const c of otras) expect(c).toEqual(claves);
    // Nadie las abrió: el campo de la experiencia va vacío en las tres, y nada más la nombra (RF-TAL-10).
    expect(postulaciones.map((p) => p.experiencia)).toEqual([null, null, null]);
    expect(JSON.stringify(postulaciones.map(({ experiencia: _, ...p }) => p))).not.toMatch(
      /secundaria|freidora|sanidad|experiencia|puede(Empezar|Trabajar)|avance/i,
    );
    // Abiertas, la lista dice los años de cada una, y su orden sigue siendo el de llegada.
    for (const id of [primera, segunda, tercera]) expect((await leer(g, id)).status).toBe(200);
    const abiertas = (await listaDelAviso(g, aviso)).postulaciones;
    expect(abiertas.map((p) => [p.id, p.experiencia])).toEqual([
      [tercera, "Sin experiencia"],
      [segunda, null],
      [primera, expect.stringMatching(/5 años/)],
    ]);
  });

  it("RF-TAL-21: la que la persona retiró ya no está, y las demás siguen en su orden", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    const primera = await postulada(e, await personaConPerfil(e), aviso);
    const quienRetira = await personaConPerfil(e);
    const retirada = await postulada(e, quienRetira, aviso);
    const tercera = await postulada(e, await personaConPerfil(e), aviso);

    const r = await quienRetira.n.pedir(`/api/talento/mis-postulaciones/${retirada}/retirar`, {
      method: "POST",
      body: JSON.stringify({ opId: crypto.randomUUID(), desde: "enviada" }),
    });
    expect(r.status, await r.clone().text()).toBe(200);

    const { postulaciones } = await listaDelAviso(g, aviso);
    expect(postulaciones.map((p) => p.id)).toEqual([tercera, primera]);
  });

  it("RF-TAL-21: agrupadas por etapa, cada una está en una sola, la más reciente primero, y juntas son las mismas de la lista", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g, { pideExperiencia: true });
    // Una sí y una no tienen lo que el aviso pide: su etapa no depende de eso.
    const ids: string[] = [];
    for (let i = 0; i < 6; i++)
      ids.push(
        await postulada(
          e,
          await personaConPerfil(e, i % 2 ? { experiencia: "", oficios: ["limpieza"] } : {}),
          aviso,
        ),
      );
    // El negocio responde a dos, una de cada clase: solo eso las cambia de etapa.
    for (const id of [ids[0] ?? "", ids[3] ?? ""]) {
      const leida = (await (await leer(g, id)).json()) as { version: number };
      expect((await responder(g, id, "me_interesa", leida.version)).status).toBe(200);
    }

    const r = await g.n.pedir(`/api/talento/negocio/avisos/${aviso}/postulaciones?por=etapa`);
    expect(r.status, await r.clone().text()).toBe(200);
    const { etapas } = (await r.json()) as {
      etapas: { etapa: string; cuantas: number; postulaciones: { id: string }[] }[];
    };
    const de = (etapa: string) =>
      etapas.find((x) => x.etapa === etapa)?.postulaciones.map((p) => p.id);
    expect(de("nuevos")).toEqual([ids[5], ids[4], ids[2], ids[1]]);
    expect(de("me_interesan")).toEqual([ids[3], ids[0]]);

    const todas = (await listaDelAviso(g, aviso)).postulaciones.map((p) => String(p.id));
    const agrupadas = etapas.flatMap((x) => x.postulaciones.map((p) => p.id));
    expect(agrupadas).toHaveLength(todas.length);
    expect([...agrupadas].sort()).toEqual([...todas].sort());
    expect(etapas.reduce((n, x) => n + x.cuantas, 0)).toBe(todas.length);
  });

  it("RF-TAL-21: la postulación vaciada por plazo (RF-TAL-20) sale de la lista, queda eliminada y no se borra; las de otro aviso siguen en su orden", async () => {
    const g = await negocio(e);
    const terminado = await avisoVisible(e, g);
    const vigente = await avisoVisible(e, g);
    const a = await postulada(e, await personaConPerfil(e), terminado);
    const b = await postulada(e, await personaConPerfil(e), terminado);
    const c = await postulada(e, await personaConPerfil(e), vigente);
    const d = await postulada(e, await personaConPerfil(e), vigente);
    // Antes de que el trabajo corra, el negocio las ve todas.
    expect((await listaDelAviso(g, terminado)).postulaciones.map((p) => p.id)).toEqual([b, a]);

    // El aviso terminó 30 días después de pasado el plazo de la política para
    // vaciar sus postulaciones: el plazo se lee de la política, no se escribe aquí.
    const [plazo] = await e.dueno<{ dias: number }>(
      "select empleo.politica_de_hoy('PE', 'talento.dias_para_anonimizar_postulacion') as dias",
    );
    const dias = plazo?.dias ?? 0;
    expect(dias).toBeGreaterThan(0);
    await e.dueno(
      `update empleo.aviso_publicado set publicado_en = now() - make_interval(days => $2 + 70),
         vence_en = now() - make_interval(days => $2 + 30) where id = $1`,
      [terminado, dias],
    );
    expect(await correrAnonimizar()).toMatch(/^vueltas \d+: 2 postulaciones, /);

    // Sale de la lista de su aviso, porque ya no hay nada que mostrar, y no se
    // borra: queda vacía y eliminada (RF-TAL-20), como al olvidar.
    expect((await listaDelAviso(g, terminado)).postulaciones).toEqual([]);
    const filas = await e.dueno<{ id: string; estado: string; situacion: string; copia: unknown }>(
      "select id, estado, situacion, copia from empleo.postulacion where id = any($1::uuid[])",
      [[a, b]],
    );
    expect(filas).toHaveLength(2);
    for (const f of filas)
      expect(f).toMatchObject({ estado: "eliminado", situacion: "olvidada", copia: null });

    // Lo del otro aviso no cambia: las mismas dos, de la más reciente a la más antigua.
    expect((await listaDelAviso(g, vigente)).postulaciones.map((p) => p.id)).toEqual([d, c]);
  });
});

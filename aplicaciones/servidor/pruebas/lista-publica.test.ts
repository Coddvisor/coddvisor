// RF-TAL-07, la lista pública acotada por los días más largos (R10, T20;
// plan, decisión 8). Lo vencido sigue `visible` en la tabla: sin tope por
// fecha, una página que no se llena leía hasta el final del índice. Ahora la
// consulta lee solo lo publicado dentro de los días más largos de cualquier
// plan, y un aviso con esos días sigue en la lista hasta su último día.
import { CONSULTA_DE_LA_LISTA_PUBLICA } from "@coddvisor/empleo/servidor";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { Navegador } from "./apoyo.ts";
import { avisoVisible, type Escenario, escenarioEnPGlite, negocio } from "./postulaciones-apoyo.ts";

let google: GoogleFalso;
let e: Escenario;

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

const COLUMNAS =
  "pais_codigo, distrito, oficio_codigo, puesto, tareas, requiere_experiencia, nombre_publico, tiene_ruc_activo_y_habido, numero_de_version, situacion, estado";

/**
 * Copia el aviso publicado `modelo` tantas veces como pide, con su fecha de
 * publicación y de vencimiento contadas desde ahora (en minutos, para que
 * cada copia tenga su lugar en el índice). Devuelve los ids, del más nuevo al
 * más viejo.
 */
async function copias(
  modelo: string,
  cuantas: number,
  { publicadoHace, venceEn }: { publicadoHace: string; venceEn: string },
): Promise<string[]> {
  const filas = await e.dueno<{ id: string }>(
    `insert into empleo.aviso_publicado (id, ${COLUMNAS}, publicado_en, vence_en)
     select nucleo.uuid_nuevo(), ${COLUMNAS},
            now() - $2::interval - n * interval '1 minute', now() + $3::interval - n * interval '1 minute'
       from empleo.aviso_publicado, generate_series(1, $4::int) n
      where id = $1
     returning id`,
    [modelo, publicadoHace, venceEn, cuantas],
  );
  return filas.map((f) => f.id);
}

/** Lo que pide la lista pública, sin cuenta. */
async function lista(): Promise<{ avisos: { id: string }[]; siguiente: string | null }> {
  const r = await new Navegador(e.app).pedir("/api/talento/publico/avisos");
  expect(r.status, await r.clone().text()).toBe(200);
  return (await r.json()) as { avisos: { id: string }[]; siguiente: string | null };
}

interface Nodo {
  "Relation Name"?: string;
  "Actual Rows"?: number;
  "Actual Loops"?: number;
  "Rows Removed by Filter"?: number;
  Plans?: Nodo[];
}

/** Cuántas filas de empleo.aviso_publicado leyó el plan: las que devolvió y las que descartó. */
function filasLeidas(nodo: Nodo): number {
  const propias =
    nodo["Relation Name"] === "aviso_publicado"
      ? ((nodo["Actual Rows"] ?? 0) + (nodo["Rows Removed by Filter"] ?? 0)) *
        (nodo["Actual Loops"] ?? 1)
      : 0;
  return propias + (nodo.Plans ?? []).reduce((suma, hijo) => suma + filasLeidas(hijo), 0);
}

describe("RF-TAL-07: la lista pública se acota por los días más largos", () => {
  it("RF-TAL-07: con 20 000 avisos vencidos y 3 a la vista, la última página lee solo los publicados dentro de los días más largos", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    // Dos a la vista, publicados ayer, y 20 000 vencidos hace dos meses que
    // siguen `visible` en la tabla.
    const visibles = await copias(aviso, 2, { publicadoHace: "1 day", venceEn: "29 days" });
    await copias(aviso, 20_000, { publicadoHace: "90 days", venceEn: "-60 days" });
    await e.dueno("analyze empleo.aviso_publicado");

    // La única página (la última) trae los tres.
    const { avisos, siguiente } = await lista();
    expect(avisos.map((a) => a.id)).toEqual([aviso, ...visibles]);
    expect(siguiente).toBeNull();

    // Y para llenarla lee los tres, no los 20 003 del índice. Con tan pocos
    // a la vista, PostgreSQL podría traerlos por el índice de vencimiento y
    // ordenarlos aparte; con cien mil a la vista, recorre el índice de la lista,
    // que ya viene en orden. Se le pide ese camino, el de la base real.
    await e.dueno("set enable_sort = off");
    const [plan] = await e.dueno<{ "QUERY PLAN": { Plan: Nodo }[] }>(
      `explain (analyze, format json) ${CONSULTA_DE_LA_LISTA_PUBLICA}`,
      [null, null, 21],
    );
    await e.dueno("reset enable_sort");
    const leidas = filasLeidas(plan?.["QUERY PLAN"][0]?.Plan ?? {});
    expect(leidas, "filas de aviso_publicado que leyó la página").toBeGreaterThanOrEqual(3);
    expect(leidas, "filas de aviso_publicado que leyó la página").toBeLessThan(100);
  });

  it("RF-TAL-07: un aviso publicado con los días más largos sigue en la lista hasta su último día", async () => {
    // Un plan con 60 días: los más largos de todos.
    await e.dueno(
      "update configuracion.derecho set valor = 60 where plan_codigo = 'varias_sedes' and clave = 'talento.dias_publicado'",
    );
    const [{ dias } = { dias: 0 }] = await e.dueno<{ dias: number }>(
      "select empleo.dias_de_publicacion_mas_largos() as dias",
    );
    expect(dias).toBe(60);

    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    // Publicado hace 59 días y 23 horas: es su último día y sigue a la vista.
    const [ultimoDia] = await copias(aviso, 1, {
      publicadoHace: "59 days 23 hours",
      venceEn: "1 hour",
    });
    // Publicado hace 61 días: ya venció.
    const [vencido] = await copias(aviso, 1, { publicadoHace: "61 days", venceEn: "-1 day" });

    const ids = (await lista()).avisos.map((a) => a.id);
    expect(ids).toContain(ultimoDia);
    expect(ids).not.toContain(vencido);
  });
  it("RF-TAL-07: sin el derecho de los días publicados, la base lo dice en vez de vaciar la lista en silencio", async () => {
    await e.dueno(
      "update configuracion.derecho set clave = 'talento.dias_de_publicacion' where clave = 'talento.dias_publicado'",
    );
    await expect(e.dueno("select empleo.dias_de_publicacion_mas_largos()")).rejects.toMatchObject({
      code: "CV041",
    });
  });
});

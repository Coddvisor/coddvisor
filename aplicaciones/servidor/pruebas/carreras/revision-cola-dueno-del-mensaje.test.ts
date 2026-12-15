// Revisión adversaria de la cola (R9, RNF-PRO-05): quién es dueño de un mensaje
// tomado. Cuando una corrida pasa la visibilidad (180 s) y otro trabajador toma
// el mismo mensaje, el primero, al volver, no puede terminarlo, reintentarlo ni
// abandonarlo: cola.terminar, cola.reintentar y cola.abandonar reciben el
// intento que entregó cola.tomar, y si el mensaje ya está en otro intento
// lanzan P0002 y no cambian nada (#452). El trabajador lo trata como «ya no es
// mío», no como falla, y sigue (#459). Antes de eso el hallazgo del
// revisor-concurrencia (14-dic-2026) estaba abierto y estas pruebas iban con
// «fails»; hoy afirman el comportamiento nuevo.
//
// Queda una sola con «fails»: la que dice que el tercer intento, que sigue
// corriendo, debería poder terminar aunque otra lectura lo haya abandonado.
// Su explicación y la decisión de la fundadora están en su comentario.
//
// Pasar 180 s se simula moviendo vt del mensaje a ahora (como superusuario):
// es lo único que la cola mira para volver a entregarlo. Todo lo demás corre
// como en producción. Cada paso espera al anterior: el orden no depende de la suerte.
import { CLAVE_DE_ANONIMIZAR } from "@coddvisor/empleo/servidor";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import type postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  iniciarTrabajador,
  type ResumenDeCorrida,
  type Trabajador,
  VISIBILIDAD_EN_SEGUNDOS,
} from "../../src/trabajos.ts";
import { negocio } from "../postulaciones-apoyo.ts";
import { conectar } from "./supabase.ts";
import { type TalentoEnSupabase, talentoEnSupabase } from "./talento-en-supabase.ts";

let google: GoogleFalso;
let t: TalentoEnSupabase;
let url: string;
let sql: postgres.Sql;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  t = await talentoEnSupabase(google);
  await t.b.dueno.unsafe(
    "create role prueba_trabajos login password 'prueba' nosuperuser nobypassrls inherit; grant coddvisor_trabajos to prueba_trabajos",
  );
  url = `postgres://prueba_trabajos:prueba@${t.b.base}`;
  sql = await conectar(url);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await sql?.end();
  await t?.cerrar();
  await google?.cerrar();
});

/** Una llamada a la cola, en su transacción, como el trabajador. */
const enLaCola = <T>(q: string, p: unknown[] = []) =>
  sql.begin(async (tx) => {
    await tx.unsafe("set local role coddvisor_trabajos");
    return (await tx.unsafe(q, p as never[])) as unknown as T[];
  }) as Promise<T[]>;

const tomar = async () =>
  (
    await enLaCola<{ id: string; intento: number }>(
      "select id::text as id, intento from cola.tomar(1, $1)",
      [VISIBILIDAD_EN_SEGUNDOS],
    )
  )[0];

/** Pasan los 180 s de visibilidad de ese mensaje. */
const pasaLaVisibilidad = (id: string) =>
  t.dueno("update pgmq.q_trabajos set vt = clock_timestamp() where msg_id = $1::bigint", [id]);

const conClave = async (clave: string) =>
  (
    await t.dueno<{ n: number }>(
      "select count(*)::int as n from pgmq.q_trabajos where message ->> 'clave' = $1",
      [clave],
    )
  )[0]?.n;

/** La llamada tardía se rechaza con P0002 y no cambia nada. */
const sinDueno = (llamada: Promise<unknown>) =>
  expect(llamada).rejects.toMatchObject({ code: "P0002" });

const limpiarLaCola = () => t.dueno("delete from pgmq.q_trabajos");

describe("RNF-PRO-05: el que perdió su mensaje por la visibilidad no decide por el que lo tiene", () => {
  it("RNF-PRO-05: un reintentar tardío se rechaza y no deja a la vista el mensaje que otro está corriendo", async () => {
    await limpiarLaCola();
    const clave = crypto.randomUUID();
    await enLaCola("select cola.encolar('revisar_ruc', $1::jsonb, $2)", [
      { negocio: clave },
      clave,
    ]);
    const a = await tomar();
    expect(a?.intento).toBe(1);
    await pasaLaVisibilidad(a?.id ?? "");
    // B lo toma: es suyo por 180 s.
    const b = await tomar();
    expect(b?.id).toBe(a?.id);
    expect(b?.intento).toBe(2);
    // A falla y quiere devolverlo a la cola, sin espera: ya no es suyo.
    await sinDueno(enLaCola("select cola.reintentar($1::bigint, $2::int, 0)", [a?.id, a?.intento]));
    // Mientras B corre, nadie más puede tomarlo: sigue oculto, en el intento de B.
    expect(await tomar()).toBeUndefined();
    const [fila] = await t.dueno<{ intento: number }>(
      "select read_ct::int as intento from pgmq.q_trabajos where msg_id = $1::bigint",
      [a?.id],
    );
    expect(fila?.intento).toBe(2);
  });

  it("RNF-PRO-05: un terminar tardío se rechaza: no borra el mensaje que otro corre ni deja correr otro de la misma clave", async () => {
    await limpiarLaCola();
    await enLaCola("select cola.encolar('anonimizar_vencidos', '{}'::jsonb, $1)", [
      CLAVE_DE_ANONIMIZAR,
    ]);
    const a = await tomar();
    await pasaLaVisibilidad(a?.id ?? "");
    const b = await tomar();
    expect(b?.id).toBe(a?.id);
    // A termina y quiere encolar su continuación con la misma clave: ya no es suyo.
    await sinDueno(
      enLaCola("select cola.terminar($1::bigint, $2::int, $3::jsonb)", [
        a?.id,
        a?.intento,
        [
          {
            nombre: "anonimizar_vencidos",
            datos: { desde: crypto.randomUUID() },
            clave: CLAVE_DE_ANONIMIZAR,
          },
        ],
      ]),
    );
    // B sigue corriendo anonimizar: no se entrega otro, y el mensaje de B sigue ahí, uno solo.
    expect(await tomar()).toBeUndefined();
    expect(await conClave(CLAVE_DE_ANONIMIZAR)).toBe(1);
  });

  // SIGUE ABIERTA (decide la fundadora). Es el único hueco que queda: el tercer
  // intento corre más de 180 s y otra lectura lo toma como cuarta, que cola.tomar
  // abandona (archiva). Su terminar llega con el intento 3 y el mensaje ya está
  // archivado: P0002, y la continuación que traía no se encola (el reloj la
  // vuelve a encolar en su siguiente tic). Arreglarlo cambia el contrato de
  // cola.tomar (no abandonar un mensaje cuyo intento anterior sigue vivo) y
  // necesita decidir cómo sabe la cola que sigue vivo. Hoy no pasa en
  // producción: el motor del plan gratis corta una corrida a los 150 s y haría
  // falta que tres corridas seguidas se pasaran de 180 s. Cuando se decida, esta
  // prueba pasa y se le quita la marca.
  it.fails("RNF-PRO-05: la cuarta lectura no abandona el tercer intento que sigue corriendo; su terminar entra", async () => {
    await limpiarLaCola();
    await enLaCola("select cola.encolar('anonimizar_vencidos', '{}'::jsonb, $1)", [
      CLAVE_DE_ANONIMIZAR,
    ]);
    let m = await tomar();
    for (let i = 0; i < 2; i++) {
      await pasaLaVisibilidad(m?.id ?? "");
      m = await tomar();
    }
    expect(m?.intento).toBe(3);
    // El tercer intento tarda más que la visibilidad; otro trabajador mira la cola.
    await pasaLaVisibilidad(m?.id ?? "");
    expect(await tomar()).toBeUndefined();
    // El tercer intento termina bien y encola su continuación: debería entrar.
    const siguiente = {
      nombre: "anonimizar_vencidos",
      datos: { desde: crypto.randomUUID() },
      clave: CLAVE_DE_ANONIMIZAR,
    };
    await expect(
      enLaCola("select cola.terminar($1::bigint, $2::int, $3::jsonb)", [
        m?.id,
        m?.intento,
        [siguiente],
      ]),
    ).resolves.toBeDefined();
    expect(await conClave(CLAVE_DE_ANONIMIZAR)).toBe(1);
  });
});

describe("RNF-PRO-05: el trabajador cuando su corrida pasa la visibilidad", () => {
  /** Una puerta por llamada a la consulta del RUC: la prueba decide cuándo responde. */
  interface Llamada {
    soltar(): void;
  }
  const llamadas: Llamada[] = [];
  let avisar: (() => void) | undefined;
  const llegaUna = () =>
    new Promise<void>((r) => {
      avisar = r;
    });
  const consultas = {
    PE: {
      async consultar() {
        let soltar!: () => void;
        const puerta = new Promise<void>((r) => {
          soltar = r;
        });
        llamadas.push({ soltar });
        avisar?.();
        await puerta;
        return { situacion: "activo_y_habido" as const, personaNatural: false };
      },
    },
  };
  let a: Trabajador;
  let b: Trabajador;
  const fallasDeA: unknown[] = [];
  const fallasDeB: unknown[] = [];
  beforeAll(async () => {
    a = await iniciarTrabajador({
      url,
      consultas,
      esperaEntreReintentos: 0,
      alFallar: (e) => fallasDeA.push(e),
    });
    b = await iniciarTrabajador({
      url,
      consultas,
      esperaEntreReintentos: 0,
      alFallar: (e) => fallasDeB.push(e),
    });
  });
  afterAll(async () => {
    await a?.cerrar();
    await b?.cerrar();
  });

  it("RF-TAL-04: A pasa la visibilidad y B toma revisar_ruc; A termina primero: el mensaje de B sigue en la cola, A no lo cuenta como terminado ni como falla, y B lo termina", async () => {
    await limpiarLaCola();
    const g = await negocio(t);
    await a.cola.encolar("revisar_ruc", { negocio: g.negocioId }, { unoPorClave: g.negocioId });
    const [m] = await t.dueno<{ id: string }>(
      "select msg_id::text as id from pgmq.q_trabajos where message ->> 'clave' = $1",
      [g.negocioId],
    );
    // A toma el mensaje y espera la consulta.
    let llego = llegaUna();
    const corridaA: Promise<ResumenDeCorrida> = a.correr();
    await llego;
    // Pasan 180 s: B toma el mismo mensaje y también espera la consulta.
    await pasaLaVisibilidad(m?.id ?? "");
    llego = llegaUna();
    const corridaB: Promise<ResumenDeCorrida> = b.correr();
    await llego;
    expect(llamadas.length).toBe(2);
    // A responde y quiere terminar: el mensaje ya es de B (intento 2), se rechaza.
    llamadas[0]?.soltar();
    expect(await corridaA).toEqual({ tomados: 1, terminados: 0, reintentados: 0, abandonados: 0 });
    const mientrasBCorre = await conClave(g.negocioId);
    // B responde y termina.
    llamadas[1]?.soltar();
    const rb = await corridaB;
    expect({
      mientrasBCorre,
      b: rb,
      alFinal: await conClave(g.negocioId),
      fallasDeA: fallasDeA.length,
      fallasDeB: fallasDeB.length,
    }).toEqual({
      mientrasBCorre: 1,
      b: { tomados: 1, terminados: 1, reintentados: 0, abandonados: 0 },
      alFinal: 0,
      fallasDeA: 0,
      fallasDeB: 0,
    });
  });
});

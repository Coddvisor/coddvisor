// RF-TAL-04: la lista de negocios del panel del equipo con la cola cambiando a
// la vez, en la imagen de Supabase (PostgreSQL 17). Salió de la revisión
// adversaria de R13, solicitud 3 (plan: arquitectura/talento/rondas/r13-el-panel-del-equipo).
//
// empleo.negocios_del_equipo es volatile: en READ COMMITTED cada sentencia toma
// su propia foto. Si el grupo 0 (lo que espera) y el grupo 1 (el resto) se leen
// con sentencias distintas, un caso que se resuelve, o nace, entre las dos hace
// que una sola página traiga al mismo negocio dos veces, o no lo traiga. Por eso
// los dos grupos salen de una sola sentencia. La ventana existe con cualquier
// tamaño y en cualquier máquina; la prueba no la mide: deja la escritura hecha
// y sin confirmar, detiene la lectura en la primera fila de la cola que mira
// (pausa.ts) y la confirma mientras está detenida. Cada caso afirma lo que
// había al empezar la llamada: si la escritura cayera fuera de ella, lo dice.

import { createHash } from "node:crypto";
import { MIRAR_RAZONES_SOCIALES } from "@coddvisor/base/pruebas";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { entornoDePrueba } from "../apoyo.ts";
import { pausarAlLeerLaCola, prepararPausaEnLaCola } from "./pausa.ts";
import { type BaseDeSupabase, baseDeSupabase } from "./supabase.ts";

const entorno = entornoDePrueba();
const LLAVE = entorno.PORTERO_LLAVE;
const resumen = (t: string) => createHash("sha256").update(t).digest("hex");
let b: BaseDeSupabase;
let app: () => postgres.Sql;

interface Persona {
  cuenta: string;
  sesion: string;
}
interface NegocioDelPanel {
  id: string;
  esperaRevision: boolean;
  situacionDelRuc: string | null;
}
interface Pagina<T> {
  filas: T[];
  cursor: string | null;
}

async function cuenta(): Promise<string> {
  const id = crypto.randomUUID();
  const correo = `persona-${id}@example.com`;
  await b.dueno.unsafe(
    "insert into control.alta_permitida (id, correo, vigente_desde) values (nucleo.uuid_nuevo(), $1, now() - interval '1 minute')",
    [correo],
  );
  await b.dueno.unsafe(
    "insert into control.cuenta (id, nombre, correo, tiene_correo_verificado) values ($1, 'Persona de Prueba', $2, true)",
    [id, correo],
  );
  return id;
}

/** Una persona del equipo de Talento con ese rol y su segundo paso de esta sesión. */
async function delEquipo(rol: string): Promise<Persona> {
  const c = await cuenta();
  const sesion = crypto.randomUUID();
  await b.dueno.unsafe(
    "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen) values (gen_random_uuid(), $1, $2, now() - interval '1 hour', 'talento', 'piso')",
    [c, rol],
  );
  await b.dueno.unsafe(
    "insert into control.sesion (id, cuenta_id, token_resumido, vence_en, entro_con) values ($1, $2, $3, now() + interval '1 hour', 'google')",
    [sesion, c, resumen(sesion)],
  );
  await b.dueno.unsafe(
    "insert into control.segundo_paso_dado (id, cuenta_id, sesion_id, vence_en) values (gen_random_uuid(), $1, $2, now() + interval '1 hour')",
    [c, sesion],
  );
  return { cuenta: c, sesion };
}

const OPCIONES = JSON.stringify([
  { sueldo: "1300.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
]);

/** Un negocio que consultó su RUC, con un aviso en borrador; si «publicar», su primer aviso espera al equipo. */
async function negocio(
  publicar: boolean,
): Promise<{ negocio: string; duena: string; aviso: string }> {
  const duena = await cuenta();
  const s = app();
  const [abierto] = await s.begin(async (tx) => {
    await tx`select portero.abrir_persona(${LLAVE}, ${duena})`;
    return tx<{ n: string }[]>`
      select identidad.abrir_negocio(${crypto.randomUUID()}, 'N', 'ruc-' || gen_random_uuid(), 'XA', 'L', 'D', 'Distrito', 'XA-01', 'UTC') as n`;
  });
  const n = abierto?.n as string;
  const [local] = await b.dueno<{ id: string }[]>`
    select id from nucleo.establecimiento where tenant_id = ${n}`;
  const aviso = crypto.randomUUID();
  await s.begin(async (tx) => {
    await tx`select portero.abrir_negocio(${LLAVE}, ${duena}, ${n})`;
    await tx`select empleo.anotar_verificacion((select e.identificador_tributario from nucleo.empresa e where e.tenant_id = nucleo.tenant_actual()), 'activo_y_habido', false, 'prueba', now())`;
    await tx`select empleo.guardar_aviso(${crypto.randomUUID()}, ${aviso}, ${local?.id as string}, 'cocina', 'Ayudante', 'Tareas', false,
      ${OPCIONES}::text::jsonb, null)`;
    if (publicar)
      await tx`select empleo.publicar_aviso(${crypto.randomUUID()}, ${aviso}, 'borrador')`;
  });
  await s.end();
  return { negocio: n, duena, aviso };
}

/** Una llamada a negocios_del_equipo como el servidor: su transacción, lock_timeout 3s. */
function leerNegocios(s: postgres.Sql, quien: Persona, cursor: string | null, limite: number) {
  return s.begin(async (tx) => {
    await tx.unsafe("set local lock_timeout = '3s'");
    await tx`select portero.abrir_equipo(${LLAVE}, ${quien.cuenta}, ${quien.sesion})`;
    const [r] = await tx<{ p: Pagina<NegocioDelPanel> }[]>`
      select empleo.negocios_del_equipo(${cursor}, ${limite}) as p`;
    return r?.p as Pagina<NegocioDelPanel>;
  });
}

beforeAll(async () => {
  b = await baseDeSupabase(entorno);
  await b.dueno.unsafe(`
    insert into nucleo.moneda (codigo, simbolo, decimales) values ('XAA', 'A', 2) on conflict do nothing;
    insert into nucleo.parametro_legal (pais_codigo, clave, vigente_desde, tipo, valor, moneda_codigo, norma_fuente) values
      ('XA', 'laboral.sueldo_minimo.mensual', '2000-01-01', 'importe', '1000', 'XAA', 'norma de prueba'),
      ('XA', 'laboral.sueldo_minimo.por_unidad.mes', '2000-01-01', 'fraccion', '1/1', null, 'norma de prueba');
  `);
  const url = `postgres://prueba_servidor:prueba@${b.base}`;
  app = () => postgres(url, { prepare: false, max: 1, onnotice: () => {} });
  await prepararPausaEnLaCola(b.dueno);
}, 300_000);

afterAll(async () => {
  await b?.dueno.end();
  await b?.contenedor.stop();
});

/** Una escritura ya hecha en su transacción, abierta: solo falta confirmarla. */
async function escrituraAbierta(
  hacer: (tx: postgres.ReservedSql) => Promise<void>,
): Promise<() => Promise<void>> {
  const s = app();
  const tx = await s.reserve();
  await tx`begin`;
  await hacer(tx);
  return async () => {
    await tx`commit`;
    tx.release();
    await s.end();
  };
}

/**
 * Corre una lectura de negocios y confirma, en medio, una escritura que ya
 * estaba hecha. La lectura se detiene en la primera fila de la cola que mira,
 * con la foto de su sentencia ya tomada; se confirma y recién entonces sigue.
 * Así la escritura cae dentro de la llamada siempre. Con una sentencia por
 * grupo, la segunda tomaría otra foto, ya con la escritura.
 */
async function leerMientras(quien: Persona, confirmar: () => Promise<void>) {
  const s = app();
  const [yo] = await s<{ pid: number }[]>`select pg_backend_pid() as pid`;
  const pausa = await pausarAlLeerLaCola(b.dueno, yo?.pid as number);
  const lectura = leerNegocios(s, quien, null, 100);
  try {
    await pausa.llego();
    await confirmar();
  } finally {
    await pausa.soltar();
  }
  const p = await lectura;
  await s.end();
  return p;
}

describe("RF-TAL-04: la lista de negocios, en una sola llamada, mientras cambia la cola", () => {
  it("RF-TAL-04: un caso que se resuelve durante la llamada no hace salir al negocio dos veces en la misma página", async () => {
    const espera = await negocio(true);
    // Otro, más nuevo, también en espera: la lista lo mira primero y la pausa
    // cae sin que haya mirado todavía al que se prueba.
    await negocio(true);
    const revisa = await delEquipo("revisor");
    const decide = await delEquipo("revisor");
    const [c] = await b.dueno<{ id: string }[]>`
      select id from control.revision_del_equipo where negocio_id = ${espera.negocio} and situacion = 'pendiente'`;
    const caso = c?.id as string;

    await b.dueno.unsafe(MIRAR_RAZONES_SOCIALES);
    // Otra persona del equipo resuelve el caso mientras la lista se arma.
    const confirmar = await escrituraAbierta(async (tx) => {
      await tx`select portero.abrir_equipo(${LLAVE}, ${decide.cuenta}, ${decide.sesion})`;
      await tx`select empleo.resolver_revision(${caso}, ${true}, ${null})`;
    });
    const p = await leerMientras(revisa, confirmar);
    expect(p.cursor).toBeNull();
    const deEste = p.filas.filter((n) => n.id === espera.negocio);
    // Una sola vez y como estaba al empezar: en espera. Con una sentencia por
    // grupo salía dos veces, con true y con false.
    expect(deEste.map((n) => n.esperaRevision)).toEqual([true]);
  });

  it("RF-TAL-04: un caso que nace durante la llamada no deja al negocio fuera de la lista completa", async () => {
    const nuevo = await negocio(false);
    // Uno más nuevo en espera, como en la prueba de arriba. Sin él, además, la
    // cola podría no tener ninguna fila donde detenerse.
    await negocio(true);
    const revisa = await delEquipo("revisor");

    // El negocio publica su primer aviso mientras la lista se arma.
    const confirmar = await escrituraAbierta(async (tx) => {
      await tx`select portero.abrir_negocio(${LLAVE}, ${nuevo.duena}, ${nuevo.negocio})`;
      await tx`select empleo.publicar_aviso(${crypto.randomUUID()}, ${nuevo.aviso}, 'borrador')`;
    });
    const p = await leerMientras(revisa, confirmar);
    const [pendiente] = await b.dueno<{ n: number }[]>`
      select count(*)::int as n from control.revision_del_equipo where negocio_id = ${nuevo.negocio} and situacion = 'pendiente'`;
    expect(pendiente?.n).toBe(1);
    expect(p.cursor).toBeNull();
    // Consultó su RUC antes y después: la lista entera, de una sola página, lo
    // trae una vez, como estaba al empezar: sin nada en espera.
    const deEste = p.filas.filter((n) => n.id === nuevo.negocio);
    expect(deEste.map((n) => n.esperaRevision)).toEqual([false]);
  });
});

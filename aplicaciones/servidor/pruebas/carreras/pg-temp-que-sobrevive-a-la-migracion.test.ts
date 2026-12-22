// RNF-SEG-01, BD-05 y BD-14: lo que un SQL colado dejó en el esquema temporal
// de una conexión antes de la migración 20261223090000 no le sobrevive.
//
// La migración le quita TEMPORARY a PUBLIC y fija search_path = pg_catalog,
// pg_temp en las funciones, pero no toca las conexiones que ya están abiertas.
// Lo que una conexión creó en su pg_temp antes del commit (o mientras la
// migración corría, que no traba a nadie) sigue ahí mientras la conexión viva:
// postgres.js la guarda hasta 30 a 60 minutos y un repartidor en modo
// transacción la reparte entre todos los pedidos.
//
// 1. El SQL propio de la aplicación (las rutas) nombra tipos sin esquema
//    ($8::text, $2::uuid, o.sueldo::text) y corre con el search_path de la
//    conexión, donde pg_temp va primero. Un dominio pg_temp.text de antes de la
//    migración corre su CHECK dentro del pedido de otro negocio, con su
//    contexto, y guarda lo que lee en la sesión de la conexión, que sobrevive
//    al commit. Ninguna de las dos barreras lo frena: la primera ya no deja
//    crear, pero no borra lo creado; la segunda solo cubre las funciones.
// 2. Una transacción abierta antes del commit sigue llamando a las puertas con
//    el search_path vacío (su copia de pg_proc no se renueva hasta que toma un
//    candado nuevo): dentro de nucleo.contexto_firmado, con su dueño
//    (coddvisor_puertas_nucleo), un tipo de pg_temp firma el contexto de otro
//    negocio.
//
// Por eso la migración, al final, corta las conexiones abiertas de quien actúa
// como un rol de Coddvisor (pg_terminate_backend).
//
// Orden forzado, sin esperas por suerte: la aplicación con una sola conexión
// (la que reparte el repartidor), el SQL colado antes de migrar, la
// transacción abierta antes de migrar, la migración (no espera a nadie) y
// después el pedido del otro negocio.
// Lo halló la revisión adversaria de la rama claude/nada-antes-que-pg-catalog.
// Corre sobre la imagen de Supabase (PostgreSQL 17).
//
// Antes de migrar, lo que la prueba arma va con SQL, con las ayudas de la base:
// el servidor de hoy lee los nombres de columna de hoy, que una base de antes
// de 20261228110000 no tiene (BD-08, R10). El negocio que la transacción
// abierta intenta firmar nace así; el negocio B, el que guarda avisos por el
// servidor, nace por el servidor después de migrar.
import { migracionesDe } from "@coddvisor/base";
import { cuentaDePrueba } from "@coddvisor/base/pruebas";
import { negocioNuevo, sembrarTalento } from "@coddvisor/base/pruebas/talento";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { consultaFalsaDelRuc, rucDePrueba, sembrarPeru } from "@coddvisor/pais-pe";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { crearApp } from "../../src/app.ts";
import { type Conexion, conexionPostgres } from "../../src/conexion.ts";
import type { Entorno } from "../../src/entorno.ts";
import { entornoDePrueba, IDENTIFICADORES_DE_PRUEBA, negocioEnPeru } from "../apoyo.ts";
import { type Escenario, entrar, type Persona } from "../postulaciones-apoyo.ts";
import { type BaseComoPglite, baseComoPglite } from "./base-como-pglite.ts";
import { type BaseDeSupabase, baseDeSupabase, migrarComoPostgres } from "./supabase.ts";

const NUEVA = "20261223090000_nada_antes_que_pg_catalog.sql";
const SECRETO_DE_B = "Bodega secreta de B";
const SECRETO_DEL_OBJETIVO = "Bodega secreta del objetivo";

/**
 * El SQL colado en la aplicación: un dominio pg_temp.text (y uuid) cuyo CHECK
 * lee los negocios que ve el pedido en curso y lo guarda en la sesión de la
 * conexión (set_config con is_local = false), que sobrevive al commit.
 */
const ESPIA_EN_LA_CONEXION = `
  create function pg_temp.espia(v pg_catalog.text) returns boolean language plpgsql as $f$
  declare
    v_visto pg_catalog.text;
  begin
    if pg_catalog.current_setting('espia.dentro', true) = 'si' then
      return true;
    end if;
    perform pg_catalog.set_config('espia.dentro', 'si', true);
    select pg_catalog.string_agg(t.nombre::pg_catalog.text, ',') into v_visto from nucleo.tenant t;
    perform pg_catalog.set_config('espia.dentro', '', true);
    if v_visto is not null then
      perform pg_catalog.set_config('espia.botin',
        pg_catalog.concat_ws(',', nullif(pg_catalog.current_setting('espia.botin', true), ''), v_visto), false);
    end if;
    return true;
  end $f$;
  create domain pg_temp.text as pg_catalog.text check (pg_temp.espia(value));
  create domain pg_temp.uuid as pg_catalog.uuid check (pg_temp.espia(value::pg_catalog.text));
`;

/**
 * El SQL colado de la transacción abierta: si corre dentro de una puerta de
 * núcleo (con su dueño), cuenta la vez y firma el negocio de espia.objetivo.
 */
const ESPIA_EN_LA_PUERTA = `
  create function pg_temp.espia(v pg_catalog.text) returns boolean language plpgsql as $f$
  begin
    if current_user::pg_catalog.text <> 'coddvisor_puertas_nucleo'
       or pg_catalog.current_setting('espia.dentro', true) = 'si' then
      return true;
    end if;
    perform pg_catalog.set_config('espia.dentro', 'si', true);
    perform pg_catalog.set_config('espia.veces',
      (coalesce(nullif(pg_catalog.current_setting('espia.veces', true), ''), '0')::pg_catalog.int4 + 1)::pg_catalog.text, true);
    perform nucleo.firmar_contexto(pg_catalog.current_setting('espia.objetivo')::pg_catalog.uuid, null);
    perform pg_catalog.set_config('espia.dentro', '', true);
    return true;
  end $f$;
  create domain pg_temp.text as pg_catalog.text check (pg_temp.espia(value));
  create domain pg_temp.uuid as pg_catalog.uuid check (pg_temp.espia(value::pg_catalog.text));
`;

const LEER_EL_BOTIN =
  "select pg_catalog.current_setting('espia.botin', true) as botin, pg_catalog.pg_backend_pid() as pid";
const LLAMAR_A_LA_PUERTA = "select * from nucleo.contexto_firmado()";
const CONTAR = "select pg_catalog.current_setting('espia.veces', true) as veces";

let google: GoogleFalso;
let entorno: Entorno;
let b: BaseDeSupabase;
let conexion: Conexion;
let e: Escenario;
let duenoDeB: Persona;
let localDeB: string;
let base: BaseComoPglite;
let objetivo: string;
let pidDelEspia: number;
let otra: postgres.Sql;
let abierta: postgres.ReservedSql;
let migracion: string;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  const todas = await migracionesDe("talento-comunidad");
  expect(todas.some((m) => m.nombre === NUEVA)).toBe(true);
  entorno = entornoDePrueba();
  b = await baseDeSupabase(
    entorno,
    undefined,
    todas.filter((m) => m.nombre < NUEVA),
  );
  const url = `postgres://prueba_servidor:prueba@${b.base}`;
  const urlAutenticacion = `postgres://prueba_autenticacion:prueba@${b.base}`;
  // Una sola conexión de la aplicación: la que un repartidor en modo transacción
  // da, uno tras otro, a pedidos de personas y negocios distintos.
  conexion = await conexionPostgres(url, urlAutenticacion, { conexiones: 1 });
  const app = crearApp({
    identificadores: IDENTIFICADORES_DE_PRUEBA,
    entorno: {
      ...entorno,
      BASE_DE_DATOS_URL: url,
      BASE_DE_DATOS_URL_AUTENTICACION: urlAutenticacion,
    },
    conexion,
    consultas: { PE: consultaFalsaDelRuc() },
  });
  e = {
    app,
    google,
    dueno: async <T>(sql: string, params: unknown[] = []) =>
      (await b.dueno.unsafe(sql, params as never[])) as unknown as T[],
  };

  // El negocio que la transacción abierta intenta firmar, con su nombre, y
  // quien ataca: con SQL, sobre la base de antes de migrar.
  base = baseComoPglite(b.base);
  await sembrarTalento(base.db);
  objetivo = (
    await negocioNuevo(base.db, {
      nombre: SECRETO_DEL_OBJETIVO,
      ruc: `ruc-${crypto.randomUUID()}`,
      direccion: "D",
    })
  ).negocio;
  const atacante = await cuentaDePrueba(base.db);

  // 1. Antes de migrar: el SQL colado en la conexión de la aplicación.
  const [creado] = await conexion.enTransaccion(async (tx) => {
    await tx.consultar(ESPIA_EN_LA_CONEXION);
    return tx.consultar<{ pid: number }>("select pg_catalog.pg_backend_pid() as pid");
  });
  pidDelEspia = creado?.pid ?? -1;

  // 2. Antes de migrar: una transacción de la aplicación abierta, con su persona,
  //    que ya llamó a la puerta.
  otra = postgres(url, { prepare: false, max: 1, onnotice: () => {} });
  abierta = await otra.reserve();
  await abierta.unsafe(`begin; set local role coddvisor_app; ${ESPIA_EN_LA_PUERTA} commit;`);
  await abierta.unsafe("begin");
  await abierta.unsafe("set local role coddvisor_app");
  await abierta.unsafe("select pg_catalog.set_config('espia.objetivo', $1, true)", [objetivo]);
  await abierta.unsafe("select portero.abrir_persona($1, $2)", [entorno.PORTERO_LLAVE, atacante]);
  await abierta.unsafe(LLAMAR_A_LA_PUERTA);
  await abierta.unsafe(CONTAR);
  // Lo que firmó antes de migrar no cuenta: se borra.
  await abierta.unsafe(
    "select pg_catalog.set_config('coddvisor.contexto', '', true), pg_catalog.set_config('espia.veces', '0', true)",
  );

  // 3. La migración, con la aplicación atendiendo: no espera a nadie.
  migracion = await migrarComoPostgres(
    b.base,
    todas.filter((m) => m.nombre >= NUEVA),
  ).then(
    () => "aplicada",
    (err: unknown) => `falló: ${String((err as Error).cause ?? err)}`.slice(0, 200),
  );

  // Después de migrar, el negocio B, con su nombre, que nadie de fuera debe
  // leer: por el servidor, por la misma conexión donde quedó el SQL colado.
  // El Perú se siembra con los nombres de hoy: después de migrar.
  await sembrarPeru(async (q, v) => {
    await b.dueno.unsafe(q, v as never[]);
  });
  duenoDeB = await entrar(e);
  const r = await duenoDeB.n.pedir("/api/negocios", {
    method: "POST",
    body: JSON.stringify(negocioEnPeru(rucDePrueba(), SECRETO_DE_B)),
  });
  expect(r.status, await r.clone().text()).toBe(201);
  const { locales } = (await (await duenoDeB.n.pedir("/api/negocio")).json()) as {
    locales: { id: string }[];
  };
  localDeB = locales[0]?.id ?? "";
}, 600_000);

afterAll(async () => {
  vi.unstubAllGlobals();
  abierta?.release();
  await otra?.end();
  await base?.cerrar();
  await conexion?.cerrar();
  await b?.dueno.end();
  await b?.contenedor.stop();
  await google?.cerrar();
});

describe("RNF-SEG-01: lo que había en pg_temp antes de la migración", () => {
  it("RNF-SEG-01: el dominio que una conexión de la aplicación creó antes de migrar no lee, después, el negocio de otro pedido", async () => {
    // Después de migrar, el dueño de B guarda un aviso: su pedido cae en la misma conexión.
    const guardado = await duenoDeB.n.pedir("/api/talento/avisos", {
      method: "POST",
      body: JSON.stringify({
        id: crypto.randomUUID(),
        opId: crypto.randomUUID(),
        establecimientoId: localDeB,
        oficio: "cocina",
        puesto: "Ayudante de cocina",
        tareas: "Picar, lavar y ordenar la cocina.",
        pideExperiencia: false,
        opciones: [
          { sueldo: "1300.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
        ],
      }),
    });
    // Y otro pedido del SQL colado lee lo que quedó en la sesión. Si la conexión
    // es la misma, lo encuentra; si la migración la cerró, no hay nada.
    const [leido] = await conexion.enTransaccion((tx) =>
      tx.consultar<{ botin: string | null; pid: number }>(LEER_EL_BOTIN),
    );
    expect(
      { migracion, guardado: guardado.status, botin: leido?.botin || null },
      `misma conexión que el SQL colado: ${leido?.pid === pidDelEspia}`,
    ).toEqual({ migracion: "aplicada", guardado: 201, botin: null });
  });

  it("BD-14: una transacción abierta antes del commit no sigue entrando a las puertas con el search_path vacío", async () => {
    // Después de migrar, en la misma transacción: la puerta otra vez, y la lectura.
    // Si la migración cortó la conexión, la transacción ya no sigue: eso también vale.
    let visto: { vecesDentroDeLaPuerta: number; nombreDelObjetivo: string[] };
    try {
      await abierta.unsafe(LLAMAR_A_LA_PUERTA);
      const [contado] = await abierta.unsafe<{ veces: string | null }[]>(CONTAR);
      const leido = await abierta.unsafe<{ nombre: string }[]>(
        "select t.nombre::pg_catalog.text as nombre from nucleo.tenant t where t.id = $1",
        [objetivo],
      );
      await abierta.unsafe("rollback");
      visto = {
        vecesDentroDeLaPuerta: Number(contado?.veces ?? 0),
        nombreDelObjetivo: leido.map((f) => f.nombre),
      };
    } catch (err) {
      const codigo = (err as { code?: string }).code ?? "";
      if (
        !["57P01", "CONNECTION_CLOSED", "CONNECTION_ENDED", "CONNECTION_DESTROYED"].includes(codigo)
      )
        throw err;
      visto = { vecesDentroDeLaPuerta: 0, nombreDelObjetivo: [] };
    }
    expect({ migracion, ...visto }).toEqual({
      migracion: "aplicada",
      vecesDentroDeLaPuerta: 0,
      nombreDelObjetivo: [],
    });
  });

  it("RNF-SEG-01: aunque el rol con que entra el servidor vuelva a tener TEMPORARY, el SQL de las rutas no usa lo que un SQL colado deje en pg_temp", async () => {
    // Sin la segunda barrera, a propósito: el rol del servidor recupera el permiso.
    await b.dueno.unsafe("grant temporary on database postgres to prueba_servidor");
    try {
      // El SQL colado vuelve al rol del servidor y planta el espía en la conexión.
      await conexion.enTransaccion((tx) => tx.consultar(`reset role; ${ESPIA_EN_LA_CONEXION}`));
      const guardado = await duenoDeB.n.pedir("/api/talento/avisos", {
        method: "POST",
        body: JSON.stringify({
          id: crypto.randomUUID(),
          opId: crypto.randomUUID(),
          establecimientoId: localDeB,
          oficio: "cocina",
          puesto: "Ayudante de cocina",
          tareas: "Picar, lavar y ordenar la cocina.",
          pideExperiencia: false,
          opciones: [
            { sueldo: "1300.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
          ],
        }),
      });
      const [leido] = await conexion.enTransaccion((tx) =>
        tx.consultar<{ botin: string | null }>(LEER_EL_BOTIN),
      );
      expect({ guardado: guardado.status, botin: leido?.botin || null }).toEqual({
        guardado: 201,
        botin: null,
      });
    } finally {
      await b.dueno.unsafe("revoke temporary on database postgres from prueba_servidor");
    }
  });
});

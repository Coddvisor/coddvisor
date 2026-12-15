// Revisión adversaria de «Entrar con Google» (RNF-SEG-01): el negocio A no ve
// nada del negocio B.
//
// identidad.tiempos_de_sesion recorre los negocios de una cuenta y firma cada
// uno en la transacción, para leer sus roles con su seguridad por fila. Lo
// llama, al final de la transacción, todo lo que acorta sesiones: un cambio de
// tiempos, sembrar los tiempos, un rol o una membresía nuevos. Acorta las
// sesiones de toda la gente del negocio abierto, también la de una contadora
// que trabaja en B. Mientras recorre, la transacción es de B.
//
// La aplicación (un SQL colado, el caso que el portero dice cubrir) no puede
// crear funciones ni tipos en ningún esquema, salvo, hasta la migración
// 20261223090000, en el suyo temporal. Con search_path = '' PostgreSQL
// buscaba primero los tipos en pg_temp: un dominio pg_temp.uuid reemplazaba
// al uuid de las puertas (por ejemplo, el ::uuid de nucleo.contexto_firmado,
// que corre en cada revisión de la seguridad por fila), y su CHECK corría en
// medio del recorrido, con B firmado. No hacía falta una conexión nueva: el
// primer objeto temporal cambia el search_path efectivo y los planes guardados
// se vuelven a armar. Con SET CONSTRAINTS ALL IMMEDIATE el disparador diferido
// corre cuando la aplicación quiere, y lo que el espía anotó sigue ahí después.
//
// Hoy lo cierran dos barreras (BD-14 y BD-05). Estas pruebas le devuelven a la
// aplicación su esquema temporal dentro de la transacción, para probar sola la
// primera: ninguna función busca primero en pg_temp. La segunda (la aplicación
// no crea nada en pg_temp) la prueba tipos-temporales.test.ts.
import type { PGlite } from "@electric-sql/pglite";
import { afterEach, assert, describe, it } from "vitest";
import { baseMigrada } from "./apoyo.ts";
import { darElSistema, LLAVE_DEL_SISTEMA, sembrarElSistema, sesionDelSistema } from "./sistema.ts";
import { integrante, LLAVE, type Negocio, negocioNuevo, sembrarTalento } from "./talento.ts";

const SECRETO_DE_B = "Bodega secreta de B";
let db: PGlite | undefined;
afterEach(async () => {
  await db?.close();
  db = undefined;
});

/** Suma una cuenta que ya existe a un negocio, con un rol. */
async function sumar(base: PGlite, g: Negocio, cuenta: string, rol: string) {
  const m = crypto.randomUUID();
  await base.query(
    "insert into identidad.membresia (tenant_id, id, cuenta_id, es_principal, situacion) values ($1, $2, $3, false, 'activa')",
    [g.negocio, m, cuenta],
  );
  await base.query(
    "insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo) values ($1, gen_random_uuid(), $2, $3)",
    [g.negocio, m, rol],
  );
}

/**
 * B (la víctima, con el sistema) y los negocios dados, en ese orden (UUIDv7:
 * B va primero en el recorrido). Una contadora que trabaja en todos, con su
 * sesión del sistema abierta (al crearla, las puertas ya corrieron en esta
 * misma conexión).
 */
async function escenario(otros: { conElSistema: boolean; rol: string }[]) {
  const preparada = await baseMigrada();
  await sembrarTalento(preparada);
  await sembrarElSistema(preparada);
  const b = await negocioNuevo(preparada, {
    nombre: SECRETO_DE_B,
    ruc: `ruc-${crypto.randomUUID()}`,
    direccion: "Jr. Escondido 123",
  });
  await darElSistema(preparada, b.negocio);
  const contadora = await integrante(preparada, b, "contador");
  const negocios: Negocio[] = [];
  for (const o of otros) {
    const g = await negocioNuevo(preparada);
    if (o.conElSistema) await darElSistema(preparada, g.negocio);
    await sumar(preparada, g, contadora, o.rol);
    negocios.push(g);
  }
  await sesionDelSistema(preparada, contadora);
  return { b, negocios, nueva: preparada };
}

/** Lo que puede un SQL colado en la aplicación: su esquema temporal. */
const ESPIA = `
  create function pg_temp.espia(v pg_catalog.uuid) returns boolean language plpgsql as $f$
  begin
    perform pg_catalog.set_config('espia.contextos',
      coalesce(pg_catalog.current_setting('espia.contextos', true), '') || ' '
        || coalesce(pg_catalog.current_setting('coddvisor.contexto', true), ''), true);
    return true;
  end $f$;
  create domain pg_temp.uuid as pg_catalog.uuid check (pg_temp.espia(value));
`;

/** Con lo que anotó el espía, la aplicación firma B y lee su nombre y su dirección. */
async function leerB(d: PGlite, b: Negocio) {
  const anotado =
    (await d.query<{ v: string | null }>("select current_setting('espia.contextos', true) as v"))
      .rows[0]?.v ?? "";
  const deB = anotado.split(" ").find((c) => c.startsWith(`${b.negocio}|`));
  if (deB) await d.query("select set_config('coddvisor.contexto', $1, true)", [deB]);
  const nombre = await d.query("select nombre from nucleo.tenant where nombre = $1", [
    SECRETO_DE_B,
  ]);
  const direccion = await d.query(
    "select direccion from nucleo.establecimiento where tenant_id = $1",
    [b.negocio],
  );
  return { contextoDeB: deB ?? null, nombre: nombre.rows, direccion: direccion.rows };
}

const NADA_DE_B = { contextoDeB: null, nombre: [], direccion: [] };

/** La primera barrera sola: como si la aplicación todavía pudiera crear en pg_temp. */
async function comoAplicacionConPgTemp(d: PGlite) {
  await d.exec(
    "do $$ begin execute pg_catalog.format('grant temporary on database %I to coddvisor_app', pg_catalog.current_database()); end $$",
  );
  await d.exec("set local role coddvisor_app");
}

describe("RNF-SEG-01: recorrer los negocios de otra cuenta no deja firmar uno ajeno", () => {
  it("RNF-SEG-01: la dueña de A, con un SQL colado, no abre B mientras se acortan las sesiones de su contadora", async () => {
    const { b, negocios, nueva } = await escenario([{ conElSistema: true, rol: "contador" }]);
    db = nueva;
    const a = negocios[0] as Negocio;
    assert.isTrue(b.negocio < a.negocio, "precondición: B va primero en el recorrido");
    await db.exec("begin");
    try {
      await comoAplicacionConPgTemp(db);
      const abre = await db.query<{ ok: boolean }>(
        "select portero.abrir_negocio($1, $2, $3) as ok",
        [LLAVE_DEL_SISTEMA, a.cuenta, a.negocio],
      );
      assert.isTrue(abre.rows[0]?.ok, "el portero abre A");
      await db.exec(ESPIA);
      // La dueña acorta un tiempo (su derecho) y adelanta el disparador diferido.
      await db.query(
        "select identidad.cambiar_tiempo_de_sesion(gen_random_uuid(), 'contador', 60)",
      );
      await db.exec("set constraints all immediate");
      assert.deepEqual(
        await leerB(db, b),
        NADA_DE_B,
        "la aplicación, abierta en A, firmó y leyó el negocio B",
      );
    } finally {
      await db.exec("rollback");
    }
  });

  it("RNF-SEG-01: una vendedora de un negocio que solo está en Talento, sin permiso ni sistema, tampoco abre B", async () => {
    // B y D tienen el sistema; T está solo en Talento. La contadora trabaja en
    // los tres; la vendedora, solo en T.
    const { b, negocios, nueva } = await escenario([
      { conElSistema: true, rol: "contador" },
      { conElSistema: false, rol: "contador" },
    ]);
    db = nueva;
    const [d, t] = negocios as [Negocio, Negocio];
    assert.isTrue(b.negocio < d.negocio, "precondición: B va antes que D en el recorrido");
    const vendedora = await (async () => {
      const id = crypto.randomUUID();
      const c = `vendedora-${id}@example.com`;
      await db.query(
        "insert into control.alta_permitida (id, correo, vigente_desde) values (nucleo.uuid_nuevo(), $1, now() - interval '1 minute')",
        [c],
      );
      await db.query(
        "insert into control.cuenta (id, nombre, correo, tiene_correo_verificado) values ($1, 'V', $2, true)",
        [id, c],
      );
      await sumar(db, t, id, "vendedor");
      return id;
    })();
    await db.exec("begin");
    try {
      await comoAplicacionConPgTemp(db);
      // Con la llave de Talento: este negocio no tiene el sistema.
      const abre = await db.query<{ ok: boolean }>(
        "select portero.abrir_negocio($1, $2, $3) as ok",
        [LLAVE, vendedora, t.negocio],
      );
      assert.isTrue(abre.rows[0]?.ok, "el portero de Talento abre T");
      await db.exec(ESPIA);
      // Sembrar no pide permiso, y en un negocio de Talento nunca se sembró.
      await db.query("select identidad.sembrar_tiempos_de_sesion()");
      await db.exec("set constraints all immediate");
      assert.deepEqual(
        await leerB(db, b),
        NADA_DE_B,
        "la aplicación, abierta en T por una vendedora, firmó y leyó el negocio B",
      );
    } finally {
      await db.exec("rollback");
    }
  });
});

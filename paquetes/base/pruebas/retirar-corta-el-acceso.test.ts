// R28, T1 (RF-TAL-17 y RF-TAL-10): retirar un aviso por un reporte corta el
// acceso del negocio a las postulaciones que ese aviso recibió, para siempre.
// Corre sobre PGlite, una conexión: las carreras de verdad están en
// aplicaciones/servidor/pruebas/carreras/retirar-a-la-vez.test.ts.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { aplicarMigraciones, migracionesDe } from "../publico.ts";
import {
  baseMigrada,
  baseVacia,
  codigoDeError,
  crearMigrador,
  enTransaccion,
  MIGRADOR,
} from "./apoyo.ts";
import {
  avisoVisible,
  type Caso,
  type Equipo,
  enEquipo,
  enNegocio,
  enPersona,
  equipo,
  leer,
  negocioNuevo,
  opcionDe,
  personaConPerfil,
  postulacionCon,
  postularComo,
  reportado,
  retirarAviso,
  sembrarTalento,
  volverAPublicar,
} from "./talento.ts";

const ESTA = "20270107090000_retirar_y_bloquear_cortan_el_acceso.sql";
/** El equipo retiró el aviso: sus postulaciones ya no se abren. */
const RETIRADO = "CV174";
/** El equipo retiró el aviso: la conversación quedó cerrada para la persona. */
const CONVERSACION_CERRADA = "CV175";

let db: PGlite;
let t: Equipo;

beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  t = await equipo(db);
}, 180_000);
afterAll(async () => {
  await db.close();
});

const op = () => crypto.randomUUID();

/** Lo que responde cada puerta con que el negocio lee, responde o escribe en una postulación. */
const puertasDelNegocio = (c: Caso) =>
  enNegocio(db, c.g, async () => ({
    leer: await codigoDeError(
      db,
      "select * from empleo.leer_postulaciones($1, array[$2]::uuid[])",
      [op(), c.id],
    ),
    responder: await codigoDeError(
      db,
      "select empleo.responder($1, $2, 'para_la_proxima', null, 1)",
      [op(), c.id],
    ),
    escribir: await codigoDeError(
      db,
      "select empleo.escribir_mensaje_del_negocio($1, $2, 'escríbame a este número')",
      [op(), c.id],
    ),
    mensajes: await codigoDeError(db, "select * from empleo.mensajes_del_negocio($1, null, null)", [
      c.id,
    ]),
    seguimiento: await codigoDeError(db, "select empleo.seguimiento_de_postulacion($1)", [c.id]),
  }));

const TODAS_CORTADAS = {
  leer: RETIRADO,
  responder: RETIRADO,
  escribir: RETIRADO,
  mensajes: RETIRADO,
  seguimiento: RETIRADO,
};

/** Los ids que trae la lista del aviso al negocio. */
const lista = (c: Pick<Caso, "g" | "aviso">) =>
  enNegocio(db, c.g, async () =>
    (
      await db.query<{ id: string }>(
        "select id from empleo.postulaciones_del_aviso($1, null, 50)",
        [c.aviso],
      )
    ).rows.map((f) => f.id),
  );

const escribeLaPersona = (c: Caso) =>
  enPersona(db, c.cuenta, () =>
    codigoDeError(db, "select empleo.escribir_mi_mensaje($1, $2, 'Hola')", [op(), c.id]),
  );

/** Una postulación que leyó el aviso visible antes de que el retiro confirme y entra después. */
async function entraDespuesDelRetiro(aviso: string, version: number, opcion: string) {
  const cuenta = await personaConPerfil(db);
  const id = crypto.randomUUID();
  await db.query(
    `insert into empleo.postulacion (id, cuenta_id, aviso_publicado_id, opcion_publicada_id,
         numero_de_version_del_aviso, consentimiento_version, copia, celular_enviado, tiene_la_edad_minima,
         situacion, enviada_en, vence_en)
       values ($1, $2, $3, $4, $5, 1, '{"nombre":"Persona de prueba"}', '987654321', true, 'enviada',
               clock_timestamp(), now() + interval '10 days')`,
    [id, cuenta, aviso, opcion, version],
  );
  return { cuenta, id };
}

describe("RF-TAL-17: retirar un aviso corta el acceso a sus postulaciones", () => {
  it("RF-TAL-17: retirado el aviso, el negocio no lee, no responde, no escribe ni ve la conversación ni el seguimiento de una postulación en Me interesa", async () => {
    const c = await postulacionCon(db, t);
    assert.deepEqual(await lista(c), [c.id], "control: antes del retiro está en la lista");
    await retirarAviso(db, t, c.aviso);
    assert.deepEqual(await puertasDelNegocio(c), TODAS_CORTADAS);
    assert.deepEqual(await lista(c), []);
  });

  it("RF-TAL-17: repetir el op_id de una lectura de antes del retiro no vuelve a entregar la copia", async () => {
    const c = await postulacionCon(db, t, null);
    const repetido = op();
    const pedir = () =>
      enNegocio(db, c.g, () =>
        codigoDeError(db, "select * from empleo.leer_postulaciones($1, array[$2]::uuid[])", [
          repetido,
          c.id,
        ]),
      );
    assert.isNull(await pedir());
    await retirarAviso(db, t, c.aviso);
    assert.strictEqual(await pedir(), RETIRADO);
  });

  it("RF-TAL-17: pedir una retirada junto con otra a la vista no entrega ninguna", async () => {
    const c = await postulacionCon(db, t);
    const otroAviso = await avisoVisible(db, c.g, t);
    const otra = await postularComo(db, await personaConPerfil(db), otroAviso);
    await retirarAviso(db, t, c.aviso);
    const juntas = await enNegocio(db, c.g, () =>
      codigoDeError(db, "select * from empleo.leer_postulaciones($1, array[$2, $3]::uuid[])", [
        op(),
        c.id,
        otra,
      ]),
    );
    assert.strictEqual(juntas, RETIRADO);
    // El retiro de un aviso no toca los demás del negocio.
    assert.lengthOf(await enNegocio(db, c.g, () => leer(db, [otra])), 1);
  });

  it("RF-TAL-17: la persona tampoco escribe en la conversación de un aviso retirado", async () => {
    const c = await postulacionCon(db, t);
    assert.isNull(await escribeLaPersona(c), "control: antes del retiro escribe");
    await retirarAviso(db, t, c.aviso);
    assert.strictEqual(await escribeLaPersona(c), CONVERSACION_CERRADA);
  });

  it("RF-TAL-17: vuelto a publicar y aprobado, lo de antes sigue cerrado y una postulación nueva se lee", async () => {
    const c = await postulacionCon(db, t);
    await retirarAviso(db, t, c.aviso);
    await volverAPublicar(db, c.g, t, c.aviso);
    const nueva = await postularComo(db, await personaConPerfil(db), c.aviso);
    assert.deepEqual(await puertasDelNegocio(c), TODAS_CORTADAS);
    assert.strictEqual(await escribeLaPersona(c), CONVERSACION_CERRADA);
    assert.deepEqual(await lista(c), [nueva]);
    assert.lengthOf(await enNegocio(db, c.g, () => leer(db, [nueva])), 1);
    // Un segundo retiro corta también lo que llegó entre los dos.
    await retirarAviso(db, t, c.aviso);
    assert.deepEqual(await lista(c), []);
    assert.deepEqual(await puertasDelNegocio(c), TODAS_CORTADAS);
  });

  it("RF-TAL-17: retirado un aviso que se renovó, también se corta lo enviado a la versión de antes", async () => {
    const c = await postulacionCon(db, t);
    const antes = (await opcionDe(db, c.aviso)).version;
    // El negocio renueva sin que haya un retiro: la que ya recibió sigue abierta.
    await enNegocio(db, c.g, () =>
      db.query("select empleo.publicar_aviso($1, $2, 'publicado')", [op(), c.aviso]),
    );
    assert.isAbove(
      (await opcionDe(db, c.aviso)).version,
      antes,
      "control: renovar sube la versión",
    );
    assert.deepEqual(await lista(c), [c.id], "control: renovar no corta nada");
    await retirarAviso(db, t, c.aviso);
    assert.deepEqual(await puertasDelNegocio(c), TODAS_CORTADAS);
    assert.deepEqual(await lista(c), []);
    assert.strictEqual(await escribeLaPersona(c), CONVERSACION_CERRADA);
  });

  it("RF-TAL-17: un reporte pendiente o desestimado no corta nada", async () => {
    const c = await postulacionCon(db, t);
    const caso = await reportado(db, c.aviso);
    assert.lengthOf(await enNegocio(db, c.g, () => leer(db, [c.id])), 1);
    await enEquipo(db, t, () =>
      db.query("select empleo.resolver_revision($1, true, null)", [caso]),
    );
    assert.lengthOf(await enNegocio(db, c.g, () => leer(db, [c.id])), 1);
    assert.deepEqual(await lista(c), [c.id]);
    assert.isNull(await escribeLaPersona(c));
  });

  it("RF-TAL-17: una postulación que entra mientras el retiro está en curso queda cortada", async () => {
    const c = await postulacionCon(db, t);
    const { opcion, version } = await opcionDe(db, c.aviso);
    await retirarAviso(db, t, c.aviso);
    const tarde = await entraDespuesDelRetiro(c.aviso, version, opcion);
    assert.deepEqual(await puertasDelNegocio({ ...c, ...tarde }), TODAS_CORTADAS);
    assert.deepEqual(await lista(c), []);
  });

  it("RF-TAL-17: olvidar a la persona de un aviso retirado sigue pasando", async () => {
    const c = await postulacionCon(db, t);
    await retirarAviso(db, t, c.aviso);
    await enPersona(db, c.cuenta, () => db.query("select empleo.olvidar_persona($1)", [op()]));
    const f = await db.query<{ situacion: string; copia: unknown }>(
      "select situacion, copia from empleo.postulacion where id = $1",
      [c.id],
    );
    assert.deepEqual(f.rows, [{ situacion: "olvidada", copia: null }]);
  });
});

describe("RF-TAL-17: el caso guarda la versión que se retiró", () => {
  it("RF-TAL-17: retirar guarda la versión que tenía la cara pública; desestimar, ninguna", async () => {
    const c = await postulacionCon(db, t);
    const { version } = await opcionDe(db, c.aviso);
    const versionDe = async (caso: string) =>
      (
        await db.query<{ n: number | null }>(
          "select numero_de_version_retirada as n from control.revision_del_equipo where id = $1",
          [caso],
        )
      ).rows[0]?.n;
    assert.strictEqual(await versionDe(await retirarAviso(db, t, c.aviso)), version);
    const otro = await avisoVisible(db, c.g, t);
    const caso = await reportado(db, otro);
    await enEquipo(db, t, () =>
      db.query("select empleo.resolver_revision($1, true, null)", [caso]),
    );
    assert.isNull(await versionDe(caso));
  });

  it("RF-TAL-17: la tabla rechaza un caso retirado sin versión y uno no retirado con versión", async () => {
    const c = await postulacionCon(db, t);
    const retirado = await retirarAviso(db, t, c.aviso);
    const otro = await reportado(db, await avisoVisible(db, c.g, t));
    await enTransaccion(db, async () => {
      assert.strictEqual(
        await codigoDeError(
          db,
          "update control.revision_del_equipo set numero_de_version_retirada = null where id = $1",
          [retirado],
        ),
        "23514",
      );
      assert.strictEqual(
        await codigoDeError(
          db,
          "update control.revision_del_equipo set numero_de_version_retirada = 1 where id = $1",
          [otro],
        ),
        "23514",
      );
    });
  });

  it("RF-TAL-17: la migración rellena los casos ya retirados con la versión que estaba a la vista, aunque los reportes fueran de una anterior", async () => {
    const todas = await migracionesDe("talento-comunidad");
    const vieja = await baseVacia();
    try {
      await crearMigrador(vieja);
      const aplicar = (cuales: typeof todas) =>
        aplicarMigraciones((sql) => vieja.exec(sql), cuales, MIGRADOR);
      await aplicar(todas.filter((m) => m.nombre < ESTA));
      await sembrarTalento(vieja);
      const te = await equipo(vieja);
      const g = await negocioNuevo(vieja);
      const aviso = await avisoVisible(vieja, g, te);
      const caso = await reportado(vieja, aviso);
      // El negocio renueva después del reporte: la versión a la vista sube.
      await enNegocio(vieja, g, () =>
        vieja.query(
          "select empleo.publicar_aviso($1, $2, (select a.situacion from empleo.aviso a where a.id = $2))",
          [op(), aviso],
        ),
      );
      const { version } = await opcionDe(vieja, aviso);
      assert.isAbove(version, 1, "control: renovar no subió la versión");
      const cuenta = await personaConPerfil(vieja);
      const id = await postularComo(vieja, cuenta, aviso);
      await enEquipo(vieja, te, () =>
        vieja.query("select empleo.resolver_revision($1, false, 'no_es_un_trabajo')", [caso]),
      );
      await aplicar(todas.filter((m) => m.nombre >= ESTA));
      const f = await vieja.query<{ n: number }>(
        "select numero_de_version_retirada as n from control.revision_del_equipo where id = $1",
        [caso],
      );
      assert.strictEqual(f.rows[0]?.n, version);
      const lectura = await enNegocio(vieja, g, () =>
        codigoDeError(vieja, "select * from empleo.leer_postulaciones($1, array[$2]::uuid[])", [
          op(),
          id,
        ]),
      );
      assert.strictEqual(lectura, RETIRADO);
    } finally {
      await vieja.close();
    }
  }, 180_000);
});

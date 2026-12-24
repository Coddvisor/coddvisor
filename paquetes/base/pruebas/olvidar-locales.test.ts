// R21 de Talento, solicitud 3 (RF-TAL-16, RF-TAL-32): la única persona de un
// negocio, que ya pidió que la olviden, borra además la dirección de sus
// locales. Aquí van los casos de la base; lo que pasa a la vez va en las
// carreras del servidor, y que no quede rastro, en olvidar-locales-sin-rastro.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, cuentaDePrueba } from "./apoyo.ts";
import {
  type Equipo,
  enNegocio,
  enPersona,
  equipo,
  integrante,
  type Negocio,
  negocioNuevo,
  resumen,
  sembrarTalento,
} from "./talento.ts";

let db: PGlite;
let t: Equipo;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  t = await equipo(db);
});
afterAll(async () => {
  await db.close();
});

/** La dueña pide que la olviden: lo que hace falta antes de borrar la dirección. */
const olvidarPersona = (cuenta: string) =>
  enPersona(db, cuenta, () => db.query("select empleo.olvidar_persona(gen_random_uuid())"));

const OLVIDAR = "select identidad.olvidar_locales($1) as n";
/** Borra los locales por la puerta, con el negocio abierto. Devuelve cuántos olvidó. */
const olvidarLocales = (g: Negocio, op: string = crypto.randomUUID(), cuenta = g.cuenta) =>
  enNegocio(db, g, async () => (await db.query<{ n: number }>(OLVIDAR, [op])).rows[0]?.n, cuenta);
/** El código con que la puerta lo rechaza, o null si no lo rechaza. */
const rechazo = (g: Negocio, cuenta = g.cuenta) =>
  enNegocio(db, g, () => codigoDeError(db, OLVIDAR, [crypto.randomUUID()]), cuenta);

interface DatosDelLocal {
  nombre: string;
  direccion: string;
  distrito: string;
  division: string | null;
}
const AGREGAR = "select identidad.agregar_local($1, $2, $3, $4, $5, 'UTC') as id";
/** Suma un local por su puerta. Devuelve su id. */
const sumarLocal = (g: Negocio, d: DatosDelLocal, op: string = crypto.randomUUID()) =>
  enNegocio(
    db,
    g,
    async () =>
      (await db.query<{ id: string }>(AGREGAR, [op, d.nombre, d.direccion, d.distrito, d.division]))
        .rows[0]?.id as string,
  );
const SEGUNDO: DatosDelLocal = {
  nombre: "Bodega de Rosa",
  direccion: "Jr. Las Flores 123",
  distrito: "Comas",
  division: "XA-02",
};

const locales = async (g: Negocio) =>
  (
    await db.query<Record<string, unknown>>(
      `select nombre, direccion, distrito, division_territorial as division, estado,
              olvidado_en is not null as olvidado
         from nucleo.establecimiento where tenant_id = $1 order by creado_en, id`,
      [g.negocio],
    )
  ).rows;
const VACIO = {
  nombre: null,
  direccion: null,
  distrito: null,
  division: null,
  estado: "eliminado",
  olvidado: true,
};

describe("RF-TAL-16: la única persona de un negocio borra la dirección de sus locales", () => {
  it("RF-TAL-16: la calle, el distrito, su código y el nombre de cada local quedan vacíos, y el local, eliminado y con su fecha", async () => {
    const g = await negocioNuevo(db);
    const otro = await sumarLocal(g, SEGUNDO);
    // Uno desactivado también guarda la dirección.
    await db.query("update nucleo.establecimiento set estado = 'inactivo' where id = $1", [otro]);
    const ajeno = await negocioNuevo(db);
    const antes = await locales(ajeno);
    await olvidarPersona(g.cuenta);
    assert.strictEqual(await olvidarLocales(g), 2);
    assert.deepStrictEqual(await locales(g), [VACIO, VACIO]);
    assert.deepStrictEqual(await locales(ajeno), antes, "tocó el local de otro negocio");
  });

  it("RF-TAL-16: la membresía, la cuenta y el negocio siguen, y el negocio sigue suyo", async () => {
    const g = await negocioNuevo(db);
    await olvidarPersona(g.cuenta);
    await olvidarLocales(g);
    const r = await db.query(
      `select (select situacion || '|' || estado || '|' || es_principal from identidad.membresia where tenant_id = $1) as membresia,
              (select nombre || '|' || estado from control.cuenta where id = $2) as cuenta,
              (select nombre || '|' || estado from nucleo.tenant where id = $1) as negocio,
              (select count(*)::int from nucleo.empresa where tenant_id = $1 and estado = 'activo') as empresas`,
      [g.negocio, g.cuenta],
    );
    assert.deepStrictEqual(r.rows, [
      {
        membresia: "activa|activo|true",
        cuenta: "Persona de Prueba|activo",
        negocio: "N|activo",
        empresas: 1,
      },
    ]);
    await enNegocio(db, g, async () => null);
  });

  it("RF-TAL-16: con otra persona activa o suspendida se rechaza y los locales siguen igual; una de baja no cuenta", async () => {
    const g = await negocioNuevo(db);
    const otra = await integrante(db, g, "encargado");
    await olvidarPersona(g.cuenta);
    const antes = await locales(g);
    const conSituacion = (s: string) =>
      db.query(
        "update identidad.membresia set situacion = $3 where tenant_id = $1 and cuenta_id = $2",
        [g.negocio, otra, s],
      );
    for (const s of ["activa", "suspendida"]) {
      await conSituacion(s);
      assert.strictEqual(await rechazo(g), "CV195", s);
      assert.deepStrictEqual(await locales(g), antes, s);
    }
    await conSituacion("de_baja");
    assert.strictEqual(await olvidarLocales(g), 1);
    assert.deepStrictEqual(await locales(g), [VACIO]);
  });

  it("RF-TAL-16: sin el permiso de administrar no se borra, aunque quien pide no sea la única", async () => {
    const g = await negocioNuevo(db);
    const vendedora = await integrante(db, g, "vendedor");
    assert.strictEqual(await rechazo(g, vendedora), "CV044");
  });

  it("RF-TAL-16: las invitaciones pendientes se cancelan, sin su correo", async () => {
    const g = await negocioNuevo(db);
    await db.query(
      "insert into configuracion.plan_del_negocio (tenant_id, id, plan_codigo, vigente_desde) values ($1, gen_random_uuid(), 'contrata_seguido', now() - interval '1 minute')",
      [g.negocio],
    );
    const sesion = crypto.randomUUID();
    await db.query(
      "insert into control.sesion (id, cuenta_id, token_resumido, vence_en) values ($1, $2, $3, now() + interval '1 hour')",
      [sesion, g.cuenta, resumen(sesion)],
    );
    await db.query(
      "insert into control.segundo_paso_dado (id, cuenta_id, sesion_id, vence_en) values (gen_random_uuid(), $1, $2, now() + interval '1 hour')",
      [g.cuenta, sesion],
    );
    const correo = `invitada-${crypto.randomUUID()}@example.com`;
    const invitacion = (
      await enNegocio(db, g, () =>
        db.query<{ id: string; token: string }>(
          "select id, token from identidad.invitar(gen_random_uuid(), $1, $2, 'vendedor', $3)",
          [sesion, correo, g.local],
        ),
      )
    ).rows[0];
    assert.isDefined(invitacion);
    await olvidarPersona(g.cuenta);
    await olvidarLocales(g);
    const r = await db.query(
      `select i.situacion, i.correo,
              (select a.correo || '|' || a.estado from control.alta_permitida a where a.invitacion_id = i.id) like 'cancelada:%|inactivo' as alta_vacia
         from identidad.invitacion i where i.tenant_id = $1`,
      [g.negocio],
    );
    assert.deepStrictEqual(r.rows, [{ situacion: "cancelada", correo: null, alta_vacia: true }]);
    const invitada = await cuentaDePrueba(db, correo);
    assert.strictEqual(
      await enPersona(db, invitada, () =>
        codigoDeError(db, "select identidad.aceptar_invitacion($1, $2)", [
          g.negocio,
          resumen(invitacion?.token ?? ""),
        ]),
      ),
      "CV085",
      "el enlace de la invitación todavía sirve",
    );
  });

  it("RF-TAL-16: el mismo op_id dos veces da lo mismo, y con otra operación se rechaza", async () => {
    const g = await negocioNuevo(db);
    await sumarLocal(g, SEGUNDO);
    await olvidarPersona(g.cuenta);
    const op = crypto.randomUUID();
    assert.strictEqual(await olvidarLocales(g, op), 2);
    const despues = await db.query(
      "select * from nucleo.establecimiento where tenant_id = $1 order by id",
      [g.negocio],
    );
    assert.strictEqual(await olvidarLocales(g, op), 2);
    // Con otro op_id ya no queda ninguno: nada cambia.
    assert.strictEqual(await olvidarLocales(g), 0);
    const otraVez = await db.query(
      "select * from nucleo.establecimiento where tenant_id = $1 order by id",
      [g.negocio],
    );
    assert.deepStrictEqual(otraVez.rows, despues.rows);
    assert.strictEqual(
      await enNegocio(db, g, () => codigoDeError(db, AGREGAR, [op, "N", "D", "X", null])),
      "CV051",
    );
  });

  it("RF-TAL-16: ninguna huella guardada coincide con la de un pedido que lleve el nombre, la calle, el distrito o su código", async () => {
    const g = await negocioNuevo(db);
    const op = crypto.randomUUID();
    const local = await sumarLocal(g, SEGUNDO, op);
    const huella = async (pedido: unknown) =>
      (
        await db.query<{ h: string }>("select identidad.huella($1::jsonb) as h", [
          JSON.stringify(pedido),
        ])
      ).rows[0]?.h;
    const huellas = async () =>
      (
        await db.query<{ huella: string }>(
          "select huella from identidad.operacion where tenant_id = $1",
          [g.negocio],
        )
      ).rows.map((f) => f.huella);
    const pedido = { ...SEGUNDO, zona: "UTC" };
    assert.include(await huellas(), await huella(pedido), "la prueba no arma la huella del pedido");
    await olvidarPersona(g.cuenta);
    await olvidarLocales(g);
    const quedan = await huellas();
    const claves = Object.keys(SEGUNDO) as (keyof DatosDelLocal)[];
    for (let m = 1; m < 1 << claves.length; m++) {
      const elegidas = claves.filter((_, i) => m & (1 << i));
      const parte = Object.fromEntries(elegidas.map((k) => [k, SEGUNDO[k]]));
      const conNulos = Object.fromEntries(
        claves.map((k) => [k, elegidas.includes(k) ? SEGUNDO[k] : null]),
      );
      for (const p of [parte, { ...parte, zona: "UTC" }, { ...conNulos, zona: "UTC" }])
        assert.notInclude(quedan, await huella(p), JSON.stringify(p));
    }
    // Repetir el pedido viejo ya no suma el local ni dice si la dirección era esa.
    assert.strictEqual(
      await enNegocio(db, g, () =>
        codigoDeError(db, AGREGAR, [
          op,
          SEGUNDO.nombre,
          SEGUNDO.direccion,
          SEGUNDO.distrito,
          SEGUNDO.division,
        ]),
      ),
      "CV051",
    );
    assert.isString(local);
  });

  it("RF-TAL-16: el núcleo vacía un solo local, sin contexto, se repite sin daño y vuelve al contexto de quien llamó", async () => {
    const g = await negocioNuevo(db);
    const segundo = await sumarLocal(g, SEGUNDO);
    const nucleo = async (local: string) =>
      (
        await db.query<{ olvidado: boolean }>(
          "select identidad.olvidar_local_de($1, $2) as olvidado",
          [g.negocio, local],
        )
      ).rows[0]?.olvidado;
    await db.exec("begin");
    try {
      // Como lo llama volver a olvidar (T51): con el rol de las puertas de empleo y sin nadie abierto.
      await db.exec("set local role coddvisor_puertas_empleo");
      assert.isTrue(await nucleo(segundo));
      assert.isFalse(await nucleo(segundo), "olvidó dos veces el mismo local");
      const c = await db.query("select tenant, cuenta from nucleo.contexto_firmado()");
      assert.deepStrictEqual(c.rows, [{ tenant: null, cuenta: null }]);
      assert.strictEqual(
        await codigoDeError(db, "select identidad.olvidar_local_de($1, $2)", [
          g.negocio,
          crypto.randomUUID(),
        ]),
        "CV043",
      );
      await db.exec("commit");
    } catch (e) {
      await db.exec("rollback");
      throw e;
    }
    const [primero, vaciado] = await locales(g);
    assert.strictEqual(primero?.estado, "activo", "vació también el otro local");
    assert.deepStrictEqual(vaciado, VACIO);
    // La aplicación no lo ejecuta: entra solo por la puerta.
    assert.strictEqual(
      await enNegocio(db, g, () =>
        codigoDeError(db, "select identidad.olvidar_local_de($1, $2)", [g.negocio, g.local]),
      ),
      "42501",
    );
  });
});

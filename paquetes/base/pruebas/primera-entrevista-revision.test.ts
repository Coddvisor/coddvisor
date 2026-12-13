// Revisión adversaria de R15, la primera entrevista por llamada (RF-TAL-14 y
// RF-TAL-25). Cada prueba es un hallazgo de los revisores: falló con la
// migración 20261222090000_primera_entrevista_por_llamada.sql como estaba y
// pasa con su arreglo. Cerrado por defecto: lo que no es una persona jurídica
// con su RUC activo y habido cuenta como persona natural.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError } from "./apoyo.ts";
import {
  type Caso,
  direccionVerificada,
  type Equipo,
  enDias,
  enEquipo,
  enNegocio,
  equipo,
  type Negocio,
  negocioNuevo,
  postulacionCon,
  rucConsultado,
  sembrarTalento,
} from "./talento.ts";

let db: PGlite;
let t: Equipo;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  t = await equipo(db);
}, 600_000);
afterAll(async () => {
  await db.close();
});

/** Lo que anotaría la ruta de publicar con lo que responde la consulta del país. */
const anotar = (g: Negocio, situacion: string, natural: boolean) =>
  enNegocio(db, g, () =>
    db.query(
      "select empleo.anotar_verificacion((select e.identificador_tributario from nucleo.empresa e where e.tenant_id = nucleo.tenant_actual()), $1, $2, 'consulta', clock_timestamp())",
      [situacion, natural],
    ),
  );

const intentar = (c: Caso, modalidad: "en_local" | "por_llamada" = "en_local") =>
  enNegocio(db, c.g, () =>
    codigoDeError(db, "select empleo.proponer_entrevista($1, $2, $3::date, '10:00'::time, $4)", [
      crypto.randomUUID(),
      c.id,
      enDias(1),
      modalidad,
    ]),
  );

const verificar = (g: Negocio, local: string = g.local) =>
  enEquipo(db, t, () =>
    codigoDeError(db, "select empleo.verificar_direccion_del_local($1, $2, true)", [
      g.negocio,
      local,
    ]),
  );

const seguimiento = (c: Caso) =>
  enNegocio(
    db,
    c.g,
    async () =>
      (
        await db.query<{ s: { enLocal: { permitido: boolean; motivo: string | null } } }>(
          "select empleo.seguimiento_de_postulacion($1) as s",
          [c.id],
        )
      ).rows[0]?.s,
  );

const casoDelPrimerAviso = async (g: Negocio) =>
  (
    await db.query<{ id: string }>(
      "select id from control.revision_del_equipo where negocio_id = $1 and motivo_de_entrada = 'primer_aviso'",
      [g.negocio],
    )
  ).rows[0]?.id as string;

const leerCaso = async (g: Negocio) => {
  const rev = await casoDelPrimerAviso(g);
  return enEquipo(
    db,
    t,
    async () =>
      (
        await db.query<{ c: { direccionDelLocal: Record<string, unknown> | null } }>(
          "select empleo.leer_caso($1) as c",
          [rev],
        )
      ).rows[0]?.c,
  );
};

describe("Revisión de R15: cerrado por defecto en la base (RF-TAL-14)", () => {
  it("RF-TAL-14: un RUC que no existe (persona_natural = false) cuenta como persona natural", async () => {
    const c = await postulacionCon(db, t);
    // consultaFalsaDelRuc respondía así a un RUC 10 con un número mal escrito.
    await anotar(c.g, "no_existe", false);
    const s = await seguimiento(c);
    assert.deepEqual(
      { motivo: s?.enLocal.motivo, verificar: await verificar(c.g) },
      { motivo: "persona_natural", verificar: "CV144" },
    );
    assert.isNull((await leerCaso(c.g))?.direccionDelLocal);
  });

  it("RF-TAL-25: un RUC 10 mal escrito no deja verificar la dirección de su local (CV144)", async () => {
    const g = await negocioNuevo(db, { nombre: "N", ruc: "10123456780", direccion: "Mi casa" });
    await enNegocio(db, g, () =>
      db.query(
        "select empleo.anotar_verificacion('10123456780', 'no_existe', false, 'consulta', now())",
      ),
    );
    assert.strictEqual(await verificar(g), "CV144");
  });

  it("RF-TAL-14: un RUC no habido o de baja tampoco abre la primera en el local, aunque tuviera la marca", async () => {
    for (const situacion of ["no_habido", "de_baja"]) {
      const c = await postulacionCon(db, t);
      await direccionVerificada(db, c.g, t);
      await anotar(c.g, situacion, false);
      // Proponer ya no llega: un RUC no habido o de baja saca el aviso de la vista.
      assert.strictEqual((await seguimiento(c))?.enLocal.motivo, "persona_natural", situacion);
      assert.strictEqual(await verificar(c.g), "CV144", situacion);
    }
  });
});

describe("Revisión de R15: sospechas baratas de cerrar (RF-TAL-14)", () => {
  it("RF-TAL-14: un local que no está activo no recibe la primera entrevista, aunque tenga la marca", async () => {
    const c = await postulacionCon(db, t);
    await direccionVerificada(db, c.g, t);
    await db.query(
      "update nucleo.establecimiento set estado = 'inactivo' where tenant_id = $1 and id = $2",
      [c.g.negocio, c.g.local],
    );
    assert.deepEqual((await seguimiento(c))?.enLocal, {
      permitido: false,
      motivo: "direccion_sin_verificar",
    });
  });

  it("RF-TAL-14: una marca anterior a una consulta que dijo persona natural no vuelve a valer", async () => {
    const c = await postulacionCon(db, t);
    await direccionVerificada(db, c.g, t);
    await rucConsultado(db, c.g, true);
    await rucConsultado(db, c.g, false);
    assert.strictEqual(await intentar(c), "CV143");
    // Con una marca nueva, posterior a la consulta, sí.
    await direccionVerificada(db, c.g, t);
    assert.isNull(await intentar(c));
  });
});

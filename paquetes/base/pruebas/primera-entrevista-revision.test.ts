// Revisión adversaria de R15, la primera entrevista por llamada (RF-TAL-14 y
// RF-TAL-25). Cada prueba es un hallazgo de los revisores: falló con la
// migración 20261222090000_primera_entrevista_por_llamada.sql como estaba y
// pasa con su arreglo. Cerrado por defecto: lo que no es una persona jurídica
// con su RUC activo y habido cuenta como persona natural.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError } from "./apoyo.ts";
import {
  aceptar,
  type Caso,
  direccionVerificada,
  type Equipo,
  enDias,
  enEquipo,
  enNegocio,
  enPersona,
  equipo,
  huellaDeHoy,
  type Negocio,
  negocioNuevo,
  postulacionCon,
  proponer,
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

const verificar = async (g: Negocio, local: string = g.local, huella?: string) => {
  const vista = huella ?? (await huellaDeHoy(db, g, local));
  return enEquipo(db, t, () =>
    codigoDeError(db, "select empleo.verificar_direccion_del_local($1, $2, true, $3)", [
      g.negocio,
      local,
      vista,
    ]),
  );
};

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

/** Lo que ve la persona de su entrevista. */
const miEntrevista = (c: Caso) =>
  enPersona(
    db,
    c.cuenta,
    async () =>
      (
        await db.query<{ e: Record<string, unknown> | null }>(
          "select empleo.mi_entrevista($1) as e",
          [c.id],
        )
      ).rows[0]?.e ?? null,
  );

/** La primera entrevista, en el local verificado. */
const primeraEnElLocal = async (c: Caso) => {
  await direccionVerificada(db, c.g, t);
  return enNegocio(db, c.g, () =>
    proponer(db, c.id, enDias(1), "10:00", crypto.randomUUID(), "en_local"),
  );
};

describe("Revisión de R15: la dirección que recibe la persona es la que se verificó (RF-TAL-14)", () => {
  it("RF-TAL-14: el negocio no muda la dirección después de proponer la primera en el local: aceptar falla (CV143)", async () => {
    const c = await postulacionCon(db, t);
    const e = await primeraEnElLocal(c);
    // Con la entrevista ya propuesta, el negocio (coddvisor_app, su negocio
    // abierto) cambia la dirección del local por una que nadie verificó.
    await enNegocio(db, c.g, () =>
      db.query(
        "update nucleo.establecimiento set direccion = 'Casa sin verificar 123' where tenant_id = $1 and id = $2",
        [c.g.negocio, c.g.local],
      ),
    );
    const v = (
      await db.query<{ v: number }>("select version as v from empleo.entrevista where id = $1", [e])
    ).rows[0]?.v;
    const codigo = await enPersona(db, c.cuenta, () =>
      codigoDeError(db, "select empleo.aceptar_entrevista($1, $2, $3)", [
        crypto.randomUUID(),
        e,
        v,
      ]),
    );
    assert.strictEqual(codigo, "CV143");
    const vista = await miEntrevista(c);
    assert.isNull(vista?.direccion ?? null);
    assert.strictEqual(vista?.direccionPorRevisar, true);
    const s = await enNegocio(
      db,
      c.g,
      async () =>
        (
          await db.query<{ s: { entrevista: Record<string, unknown> } }>(
            "select empleo.seguimiento_de_postulacion($1) as s",
            [c.id],
          )
        ).rows[0]?.s,
    );
    assert.strictEqual(s?.entrevista.direccionPorRevisar, true);
  });

  it("RF-TAL-14: si la dirección cambia después de aceptar la primera en el local, la persona no recibe una dirección que nadie verificó", async () => {
    const c = await postulacionCon(db, t);
    const e = await primeraEnElLocal(c);
    await enPersona(db, c.cuenta, () => aceptar(db, e));
    const antes = await miEntrevista(c);
    assert.strictEqual(antes?.direccion, "D");
    assert.strictEqual(antes?.direccionPorRevisar, false);
    await db.query(
      "update nucleo.establecimiento set direccion = 'Una casa sin revisar 123' where tenant_id = $1 and id = $2",
      [c.g.negocio, c.g.local],
    );
    const vista = await miEntrevista(c);
    assert.isNull(vista?.direccion ?? null);
    assert.strictEqual(vista?.direccionPorRevisar, true);
  });

  it("RF-TAL-14: cambiar el aviso de local no lleva la primera entrevista en el local a una dirección sin verificar", async () => {
    const c = await postulacionCon(db, t);
    const e = await primeraEnElLocal(c);
    await enPersona(db, c.cuenta, () => aceptar(db, e));
    // Por las puertas del negocio: suma un local (sin verificar), cierra el
    // aviso, lo guarda en el local nuevo y lo vuelve a publicar.
    const casa = "Calle de mi casa 123";
    await enNegocio(db, c.g, async () => {
      const otro = (
        await db.query<{ id: string }>(
          "select identidad.agregar_local($1, 'Casa', $2, 'Distrito', 'XA-01', 'UTC') as id",
          [crypto.randomUUID(), casa],
        )
      ).rows[0]?.id;
      await db.query("select empleo.cerrar_aviso($1, $2)", [crypto.randomUUID(), c.aviso]);
      const v = (
        await db.query<{ v: number }>("select version as v from empleo.aviso where id = $1", [
          c.aviso,
        ])
      ).rows[0]?.v;
      await db.query(
        "select empleo.guardar_aviso($1, $2, $3, 'cocina', 'Ayudante de cocina', 'Tareas', false, $4::jsonb, $5)",
        [
          crypto.randomUUID(),
          c.aviso,
          otro,
          JSON.stringify([
            { sueldo: "1300.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
          ]),
          v,
        ],
      );
      await db.query("select empleo.publicar_aviso($1, $2, 'borrador')", [
        crypto.randomUUID(),
        c.aviso,
      ]);
    });
    const mia = await miEntrevista(c);
    assert.strictEqual(mia?.modalidad, "en_local");
    assert.notStrictEqual(mia?.direccion, casa);
  });

  it("RF-TAL-14: desde la segunda entrevista, en el local de una persona jurídica, nada cambia", async () => {
    const c = await postulacionCon(db, t);
    const primera = await enNegocio(db, c.g, () => proponer(db, c.id, enDias(1)));
    await enPersona(db, c.cuenta, () => aceptar(db, primera));
    await db.query(
      "update empleo.entrevista set inicia_en = now() - interval '1 hour' where id = $1",
      [primera],
    );
    const segunda = await enNegocio(db, c.g, () =>
      proponer(db, c.id, enDias(2), "10:00", crypto.randomUUID(), "en_local"),
    );
    await enPersona(db, c.cuenta, () => aceptar(db, segunda));
    const vista = await miEntrevista(c);
    assert.strictEqual(vista?.direccion, "D");
    assert.strictEqual(vista?.direccionPorRevisar, false);
  });
});

describe("Revisión de R15: el equipo verifica la dirección que vio (RF-TAL-25)", () => {
  it("RF-TAL-25: el caso trae la huella de la dirección, y con ella se verifica", async () => {
    const c = await postulacionCon(db, t);
    const caso = (await leerCaso(c.g))?.direccionDelLocal as { direccion: string; huella: string };
    assert.strictEqual(caso.direccion, "D");
    assert.match(caso.huella, /^[0-9a-f]{64}$/);
    assert.isNull(await verificar(c.g, c.g.local, caso.huella));
    assert.isNull(await intentar(c));
  });

  it("RF-TAL-25: si la dirección cambia entre que el equipo lee el caso y verifica, no se verifica (CV145)", async () => {
    const c = await postulacionCon(db, t);
    const vista = ((await leerCaso(c.g))?.direccionDelLocal as { huella: string }).huella;
    // Entre que el equipo lee el caso y pulsa «verificar», el negocio cambia la dirección.
    await enNegocio(db, c.g, () =>
      db.query(
        "update nucleo.establecimiento set direccion = 'Casa sin verificar 456' where tenant_id = $1 and id = $2",
        [c.g.negocio, c.g.local],
      ),
    );
    assert.strictEqual(await verificar(c.g, c.g.local, vista), "CV145");
    assert.strictEqual(await intentar(c), "CV143");
  });

  it("RF-TAL-25: revocar no pide la huella: quitar la marca siempre se puede", async () => {
    const c = await postulacionCon(db, t);
    await direccionVerificada(db, c.g, t);
    const codigo = await enEquipo(db, t, () =>
      codigoDeError(db, "select empleo.verificar_direccion_del_local($1, $2, false, null)", [
        c.g.negocio,
        c.g.local,
      ]),
    );
    assert.isNull(codigo);
    assert.strictEqual(await intentar(c), "CV143");
  });
});

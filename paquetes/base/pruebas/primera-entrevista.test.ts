// La primera entrevista por llamada (RF-TAL-14, decisión de la fundadora del
// 12-dic-2026). La primera entrevista de una postulación es por llamada o
// videollamada; en el local solo si el negocio es persona jurídica (la última
// consulta de su RUC lo dice) y el equipo de Coddvisor verificó la dirección de
// ese local, tal como está hoy. Desde la segunda (ya hubo una realizada), sin
// cambios. El equipo verifica o revoca la dirección con su segundo paso
// (RF-TAL-25), nunca la de una persona natural.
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
  equipoSinAbrir,
  huellaDeHoy,
  type Negocio,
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
});
afterAll(async () => {
  await db.close();
});

const intentar = (c: Caso, modalidad: "en_local" | "por_llamada", fecha = enDias(1)) =>
  enNegocio(db, c.g, () =>
    codigoDeError(db, "select empleo.proponer_entrevista($1, $2, $3::date, '10:00'::time, $4)", [
      crypto.randomUUID(),
      c.id,
      fecha,
      modalidad,
    ]),
  );

const verificar = async (g: Negocio, local: string, verificada: boolean, quien: Equipo = t) => {
  const huella = await huellaDeHoy(db, g, local);
  return enEquipo(db, quien, () =>
    codigoDeError(db, "select empleo.verificar_direccion_del_local($1, $2, $3, $4)", [
      g.negocio,
      local,
      verificada,
      huella,
    ]),
  );
};

const marcas = async (g: Negocio) =>
  (
    await db.query<{ n: number }>(
      "select count(*)::int as n from control.direccion_verificada where negocio_id = $1",
      [g.negocio],
    )
  ).rows[0]?.n;

/** Otro local del mismo negocio, escrito directo (sin puertas). */
async function otroLocal(g: Negocio): Promise<string> {
  const id = crypto.randomUUID();
  await db.query(
    `insert into nucleo.establecimiento (tenant_id, id, empresa_id, nombre, direccion, distrito, division_territorial, zona_horaria)
     select tenant_id, $2, empresa_id, 'Otro local', 'Otra calle', distrito, division_territorial, zona_horaria
       from nucleo.establecimiento where tenant_id = $1 and id = $3`,
    [g.negocio, id, g.local],
  );
  return id;
}

/** La entrevista ya aceptada pasa a tener su hora en el pasado: se hizo. */
const yaPaso = (e: string) =>
  db.query("update empleo.entrevista set inicia_en = now() - interval '1 hour' where id = $1", [e]);

const seguimiento = (c: Caso) =>
  enNegocio(
    db,
    c.g,
    async () =>
      (
        await db.query<{ s: Record<string, unknown> }>(
          "select empleo.seguimiento_de_postulacion($1) as s",
          [c.id],
        )
      ).rows[0]?.s as Record<string, unknown>,
  );

describe("RF-TAL-14: la primera entrevista es por llamada", () => {
  it("RF-TAL-14: con un RUC de persona natural, la primera no es en el local (CV170) y por llamada sí", async () => {
    const c = await postulacionCon(db, t);
    await rucConsultado(db, c.g, true);
    assert.strictEqual(await intentar(c, "en_local"), "CV170");
    assert.isNull(await intentar(c, "por_llamada"));
  });

  it("RF-TAL-14: persona jurídica sin la dirección verificada no la propone en el local (CV171)", async () => {
    const c = await postulacionCon(db, t);
    assert.strictEqual(await intentar(c, "en_local"), "CV171");
  });

  it("RF-TAL-14: persona jurídica con la dirección de su local verificada sí la propone en el local", async () => {
    const c = await postulacionCon(db, t);
    await direccionVerificada(db, c.g, t);
    assert.isNull(await intentar(c, "en_local"));
  });

  it("RF-TAL-14: la marca de otro local o de otro negocio no sirve (CV171)", async () => {
    const c = await postulacionCon(db, t);
    const otro = await otroLocal(c.g);
    await direccionVerificada(db, c.g, t, otro);
    const ajeno = await postulacionCon(db, t);
    await direccionVerificada(db, ajeno.g, t);
    assert.strictEqual(await intentar(c, "en_local"), "CV171");
  });

  it("RF-TAL-14: una marca revocada no sirve: manda la última (CV171)", async () => {
    const c = await postulacionCon(db, t);
    await direccionVerificada(db, c.g, t);
    await direccionVerificada(db, c.g, t, c.g.local, false);
    assert.strictEqual(await intentar(c, "en_local"), "CV171");
    await direccionVerificada(db, c.g, t);
    assert.isNull(await intentar(c, "en_local"));
  });

  it("RF-TAL-14: si la dirección del local cambió después de verificarla, la marca deja de valer (CV171)", async () => {
    const c = await postulacionCon(db, t);
    await direccionVerificada(db, c.g, t);
    await db.query(
      "update nucleo.establecimiento set direccion = direccion || ' 2' where tenant_id = $1 and id = $2",
      [c.g.negocio, c.g.local],
    );
    assert.strictEqual(await intentar(c, "en_local"), "CV171");
  });

  it("RF-TAL-14: escribir la misma dirección con otras mayúsculas o espacios no cambia su huella", async () => {
    const c = await postulacionCon(db, t);
    await direccionVerificada(db, c.g, t);
    await db.query(
      "update nucleo.establecimiento set direccion = '  ' || upper(direccion) || '  ' where tenant_id = $1 and id = $2",
      [c.g.negocio, c.g.local],
    );
    assert.isNull(await intentar(c, "en_local"));
  });

  it("RF-TAL-14: manda la última consulta del RUC: si ahora dice persona natural, la marca no basta (CV170)", async () => {
    const c = await postulacionCon(db, t);
    await direccionVerificada(db, c.g, t);
    await rucConsultado(db, c.g, true);
    assert.strictEqual(await intentar(c, "en_local"), "CV170");
  });

  it("RF-TAL-14: desde la segunda entrevista (ya hubo una realizada), en el local como antes", async () => {
    const c = await postulacionCon(db, t);
    await rucConsultado(db, c.g, true);
    const primera = await enNegocio(db, c.g, () =>
      proponer(db, c.id, enDias(1), "10:00", crypto.randomUUID(), "por_llamada"),
    );
    await enPersona(db, c.cuenta, () => aceptar(db, primera));
    await yaPaso(primera);
    assert.isNull(await intentar(c, "en_local", enDias(2)));
  });

  it("RF-TAL-14: una primera cancelada no cuenta: la siguiente sigue siendo la primera (CV170)", async () => {
    const c = await postulacionCon(db, t);
    await rucConsultado(db, c.g, true);
    const primera = await enNegocio(db, c.g, () =>
      proponer(db, c.id, enDias(1), "10:00", crypto.randomUUID(), "por_llamada"),
    );
    const v = (
      await db.query<{ v: number }>("select version as v from empleo.entrevista where id = $1", [
        primera,
      ])
    ).rows[0]?.v;
    await enNegocio(db, c.g, () =>
      db.query("select empleo.cancelar_entrevista_del_negocio($1, $2, $3)", [
        crypto.randomUUID(),
        primera,
        v,
      ]),
    );
    assert.strictEqual(await intentar(c, "en_local", enDias(2)), "CV170");
  });

  it("RF-TAL-14: el seguimiento dice si es la primera y si puede ser en el local, sin la dirección", async () => {
    const c = await postulacionCon(db, t);
    const antes = await seguimiento(c);
    assert.strictEqual(antes.primeraEntrevista, true);
    assert.deepEqual(antes.enLocal, { permitido: false, motivo: "direccion_sin_verificar" });
    await direccionVerificada(db, c.g, t);
    const despues = await seguimiento(c);
    assert.deepEqual(despues.enLocal, { permitido: true, motivo: null });
    const direccion = (
      await db.query<{ d: string }>(
        "select direccion as d from nucleo.establecimiento where tenant_id = $1 and id = $2",
        [c.g.negocio, c.g.local],
      )
    ).rows[0]?.d as string;
    assert.notInclude(JSON.stringify(despues), `"${direccion}"`);
    assert.notProperty(despues, "direccion");

    await rucConsultado(db, c.g, true);
    assert.deepEqual((await seguimiento(c)).enLocal, {
      permitido: false,
      motivo: "persona_natural",
    });

    const e = await enNegocio(db, c.g, () =>
      proponer(db, c.id, enDias(1), "10:00", crypto.randomUUID(), "por_llamada"),
    );
    await enPersona(db, c.cuenta, () => aceptar(db, e));
    await yaPaso(e);
    const segunda = await seguimiento(c);
    assert.strictEqual(segunda.primeraEntrevista, false);
    assert.deepEqual(segunda.enLocal, { permitido: true, motivo: null });
  });
});

describe("RF-TAL-25: el equipo verifica la dirección del local", () => {
  it("RF-TAL-14: sin el código y con una entrada de hace 13 horas no verifica (CV052); recién entrada, sí", async () => {
    const c = await postulacionCon(db, t);
    assert.strictEqual(await verificar(c.g, c.g.local, true, await equipoSinAbrir(db)), "CV052");
    assert.strictEqual(await marcas(c.g), 0);
    const conGoogle = await equipo(db, "revisor", false);
    assert.notStrictEqual(await verificar(c.g, c.g.local, true, conGoogle), "CV052");
    assert.strictEqual(await marcas(c.g), 1);
  });

  it("RF-TAL-25: un local que no es de ese negocio no existe (CV042)", async () => {
    const c = await postulacionCon(db, t);
    const otro = await postulacionCon(db, t);
    assert.strictEqual(await verificar(c.g, otro.g.local, true), "CV042");
  });

  it("RF-TAL-25: nunca verifica la dirección de una persona natural (CV172)", async () => {
    const c = await postulacionCon(db, t);
    await rucConsultado(db, c.g, true);
    assert.strictEqual(await verificar(c.g, c.g.local, true), "CV172");
    assert.strictEqual(await marcas(c.g), 0);
  });

  it("RF-TAL-25: repetir lo mismo no anexa; revocar sí, con quién y cuándo", async () => {
    const c = await postulacionCon(db, t);
    const primera = await direccionVerificada(db, c.g, t);
    const otra = await direccionVerificada(db, c.g, t);
    assert.strictEqual(new Date(otra as string).getTime(), new Date(primera as string).getTime());
    assert.strictEqual(await marcas(c.g), 1);
    await direccionVerificada(db, c.g, t, c.g.local, false);
    await direccionVerificada(db, c.g, t, c.g.local, false);
    assert.strictEqual(await marcas(c.g), 2);
    const ultima = (
      await db.query<{ esta_verificada: boolean; verificada_por: string; fuente: string }>(
        "select esta_verificada, verificada_por, fuente from control.direccion_verificada where negocio_id = $1 order by verificada_en desc limit 1",
        [c.g.negocio],
      )
    ).rows[0];
    assert.deepEqual(ultima, {
      esta_verificada: false,
      verificada_por: t.cuenta,
      fuente: "equipo",
    });
    // Solo se anexa: no se cambia ni se borra.
    await db.exec("begin");
    const cambiar = await codigoDeError(
      db,
      "update control.direccion_verificada set esta_verificada = true where negocio_id = $1",
      [c.g.negocio],
    );
    const borrar = await codigoDeError(
      db,
      "delete from control.direccion_verificada where negocio_id = $1",
      [c.g.negocio],
    );
    await db.exec("rollback");
    assert.strictEqual(cambiar, "CV002");
    assert.strictEqual(borrar, "CV033");
  });

  it("RF-TAL-25: el caso del primer aviso de una persona jurídica trae la dirección y su marca; el de una persona natural, nunca", async () => {
    const leerCaso = async (g: Negocio) => {
      const rev = (
        await db.query<{ id: string }>(
          "select id from control.revision_del_equipo where negocio_id = $1 and motivo_de_entrada = 'primer_aviso'",
          [g.negocio],
        )
      ).rows[0]?.id;
      return enEquipo(
        db,
        t,
        async () =>
          (
            await db.query<{ c: Record<string, unknown> }>("select empleo.leer_caso($1) as c", [
              rev,
            ])
          ).rows[0]?.c as Record<string, unknown>,
      );
    };
    const juridica = await postulacionCon(db, t);
    const sinMarca = await leerCaso(juridica.g);
    assert.deepInclude(sinMarca.direccionDelLocal as object, {
      negocio: juridica.g.negocio,
      local: juridica.g.local,
      direccion: "D",
      verificada: false,
      verificadaEn: null,
    });
    const en = await direccionVerificada(db, juridica.g, t);
    const conMarca = (await leerCaso(juridica.g)).direccionDelLocal as Record<string, unknown>;
    assert.strictEqual(conMarca.verificada, true);
    assert.strictEqual(
      new Date(conMarca.verificadaEn as string).getTime(),
      new Date(en as string).getTime(),
    );

    const natural = await postulacionCon(db, t);
    await rucConsultado(db, natural.g, true);
    const caso = await leerCaso(natural.g);
    assert.isNull(caso.direccionDelLocal);
    assert.notInclude(JSON.stringify(caso), '"D"');
  });
});

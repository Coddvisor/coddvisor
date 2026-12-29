// R21 de Talento, solicitud 11 (RF-TAL-14, decisión 27): al restaurar una copia,
// la dirección que el equipo había dejado de dar por verificada vuelve a quedar
// sin verificar. Quién la quitó se perdió con la copia: la marca lo dice con su
// fuente, y solo así nace sin decir quién.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, enTransaccion } from "./apoyo.ts";
import { conSuNucleo } from "./restaurar.ts";
import {
  direccionVerificada,
  type Equipo,
  enNegocio,
  enPersona,
  equipo,
  huellaDeHoy,
  type Negocio,
  negocioNuevo,
  resumen,
  rucConsultado,
  sembrarTalento,
} from "./talento.ts";

let db: PGlite;
let t: Equipo;
let g: Negocio;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  t = await equipo(db);
  g = await conVerificada();
});
afterAll(async () => {
  await db.close();
});

/** Un negocio con la dirección de su local verificada por el equipo. */
async function conVerificada(): Promise<Negocio> {
  const nuevo = await negocioNuevo(db);
  await rucConsultado(db, nuevo, false);
  await direccionVerificada(db, nuevo, t);
  return nuevo;
}

/** Anota que a ese local se le quitó la marca, como lo trae la lista de afuera. */
const anotar = (fila: string, tipo = "direccion", como = "revocada", dia = "2026-12-01") =>
  db.query(
    "insert into control.acceso_retirado (id, tipo, resumen, como_quedo, fecha_de_retiro) values (nucleo.uuid_nuevo(), $1, $2, $3, $4)",
    [tipo, resumen(fila), como, dia],
  );

/** Anexa una marca a mano con el rol de las puertas. Devuelve el código del error, o null. */
async function marcar(fuente: string, verificada: boolean, quien: string | null) {
  const huella = await huellaDeHoy(db, g);
  await db.exec("set local role coddvisor_puertas_empleo");
  const codigo = await codigoDeError(
    db,
    `insert into control.direccion_verificada (id, negocio_id, establecimiento_id, huella_de_la_direccion, esta_verificada, fuente, verificada_por, verificada_en)
       values (nucleo.uuid_nuevo(), $1, $2, $3, $4, $5, $6, clock_timestamp())`,
    [g.negocio, g.local, huella, verificada, fuente, quien],
  );
  await db.exec("reset role");
  return codigo;
}

/** Las marcas de un local, de la primera a la última. */
const marcas = async (x: Negocio) =>
  (
    await db.query<{ v: string }>(
      `select concat_ws(' ', fuente, case when esta_verificada then 'sí' else 'no' end,
                case when verificada_por is null then 'sin quién' else 'con quién' end, estado) as v
         from control.direccion_verificada where establecimiento_id = $1 order by verificada_en, id`,
      [x.local],
    )
  ).rows.map((f) => f.v);
const DEL_EQUIPO = "equipo sí con quién activo";
const QUITADA = "al_restaurar no sin quién activo";

/** Por qué no puede ser en ese local la primera entrevista, o null si puede. */
const motivo = (x: Negocio) =>
  enTransaccion(db, async () => {
    await db.query("select nucleo.firmar_contexto($1, null)", [x.negocio]);
    return (
      await db.query<{ v: string | null }>("select empleo.motivo_sin_en_local($1, $2) as v", [
        x.negocio,
        x.local,
      ])
    ).rows[0]?.v;
  });
const quitar = (x: Negocio) =>
  conSuNucleo<boolean>(db, "empleo.quitar_la_verificacion_de($1, $2)", [x.negocio, x.local]);

describe("RF-TAL-14: una marca de la dirección nace sin quién solo al restaurar una copia", () => {
  it("RF-TAL-14: con su fuente y la entrada de ese local, sí", async () => {
    await enTransaccion(db, async () => {
      await anotar(g.local);
      assert.isNull(await marcar("al_restaurar", false, null));
    });
  });

  it("RF-TAL-14: sin la entrada de ese local, no", async () => {
    await enTransaccion(db, async () => {
      assert.strictEqual(await marcar("al_restaurar", false, null), "23502", "sin ninguna");
      await anotar(crypto.randomUUID());
      assert.strictEqual(await marcar("al_restaurar", false, null), "23502", "con la de otro");
      await anotar(g.local, "aviso", "retirado");
      assert.strictEqual(await marcar("al_restaurar", false, null), "23502", "de otro tipo");
    });
  });

  it("RF-TAL-14: con la fuente del equipo sigue diciendo quién, aunque el local tenga su entrada", async () => {
    await enTransaccion(db, async () => {
      await anotar(g.local);
      for (const verificada of [true, false])
        assert.strictEqual(await marcar("equipo", verificada, null), "23502");
      assert.isNull(await marcar("equipo", false, t.cuenta));
    });
  });

  it("RF-TAL-14: la de restaurar nunca verifica ni dice quién, y no hay otra fuente", async () => {
    await enTransaccion(db, async () => {
      await anotar(g.local);
      assert.strictEqual(await marcar("al_restaurar", true, null), "23514", "verifica");
      assert.strictEqual(await marcar("al_restaurar", false, t.cuenta), "23514", "dice quién");
      assert.strictEqual(await marcar("otra", false, t.cuenta), "23514", "otra fuente");
    });
  });
});

describe("RF-TAL-14, RF-TAL-16: el núcleo que quita la verificación de una dirección", () => {
  it("RF-TAL-14: anexa una marca que dice que no, con la misma huella, y repetirlo no anexa otra", async () => {
    const x = await conVerificada();
    assert.isNull(await motivo(x), "control de la prueba: no estaba verificada");
    await anotar(x.local);
    assert.isTrue(await quitar(x));
    assert.deepStrictEqual(await marcas(x), [DEL_EQUIPO, QUITADA]);
    assert.strictEqual(await motivo(x), "direccion_sin_verificar");
    const { rows } = await db.query(
      "select count(distinct huella_de_la_direccion)::int as huellas from control.direccion_verificada where establecimiento_id = $1",
      [x.local],
    );
    assert.deepStrictEqual(rows, [{ huellas: 1 }]);
    assert.isFalse(await quitar(x));
    assert.deepStrictEqual(await marcas(x), [DEL_EQUIPO, QUITADA]);
    // El equipo la puede volver a verificar.
    await direccionVerificada(db, x, t);
    assert.isNull(await motivo(x));
  });

  it("RF-TAL-14: también si se verificó el mismo día de la entrada: manda la hora en que se quita", async () => {
    const x = await conVerificada();
    const { rows } = await db.query<{ hoy: string }>(
      "select ((now() at time zone 'UTC')::date)::text as hoy",
    );
    await anotar(x.local, "direccion", "revocada", rows[0]?.hoy);
    assert.isTrue(await quitar(x));
    assert.strictEqual(await motivo(x), "direccion_sin_verificar");
  });

  it("RF-TAL-14: si la última ya decía que no, o nunca se marcó, no anexa nada", async () => {
    const quitada = await conVerificada();
    await direccionVerificada(db, quitada, t, quitada.local, false);
    const antes = await marcas(quitada);
    const nunca = await negocioNuevo(db);
    for (const x of [quitada, nunca]) {
      await anotar(x.local);
      assert.isFalse(await quitar(x));
    }
    assert.deepStrictEqual(await marcas(quitada), antes);
    assert.deepStrictEqual(await marcas(nunca), []);
  });

  it("RNF-SEG-01: con el local de otro negocio no hace nada, y sin decir cuál lo rechaza", async () => {
    const x = await conVerificada();
    await anotar(x.local);
    assert.isFalse(await quitar({ ...x, negocio: g.negocio }));
    assert.deepStrictEqual(await marcas(x), [DEL_EQUIPO]);
    const nulo = await quitar({ ...x, local: null as unknown as string }).catch(
      (e: { code?: string }) => e.code,
    );
    assert.strictEqual(nulo, "22004");
  });
});

describe("RF-TAL-25, RF-TAL-16: lo que ya se vaciaba de una marca sigue igual", () => {
  it("RF-TAL-25: quién la puso se vacía pasados los años, y no antes", async () => {
    await enTransaccion(db, async () => {
      const vieja = (
        await db.query<{ id: string }>(
          `insert into control.direccion_verificada (id, negocio_id, establecimiento_id, huella_de_la_direccion, esta_verificada, fuente, verificada_por, verificada_en)
             values (nucleo.uuid_nuevo(), $1, $2, $3, true, 'equipo', $4, now() - interval '3 years') returning id`,
          [g.negocio, g.local, await huellaDeHoy(db, g), t.cuenta],
        )
      ).rows[0]?.id;
      const vaciar = "update control.direccion_verificada set verificada_por = null where id = $1";
      assert.isNull(await codigoDeError(db, vaciar, [vieja]));
      const deHoy = await db.query<{ id: string }>(
        "select id from control.direccion_verificada where establecimiento_id = $1 and id <> $2",
        [g.local, vieja],
      );
      assert.strictEqual(await codigoDeError(db, vaciar, [deHoy.rows[0]?.id]), "CV002");
    });
  });

  it("RF-TAL-16: la huella de un local olvidado se vacía, también la de una marca quitada al restaurar", async () => {
    const x = await conVerificada();
    await anotar(x.local);
    assert.isTrue(await quitar(x));
    await enPersona(db, x.cuenta, () =>
      db.query("select empleo.olvidar_persona(gen_random_uuid())"),
    );
    await enNegocio(db, x, () => db.query("select identidad.olvidar_locales(gen_random_uuid())"));
    assert.deepStrictEqual(await marcas(x), [
      "equipo sí con quién eliminado",
      "al_restaurar no sin quién eliminado",
    ]);
    const { rows } = await db.query(
      "select 1 from control.direccion_verificada where establecimiento_id = $1 and huella_de_la_direccion is not null",
      [x.local],
    );
    assert.lengthOf(rows, 0);
  });
});

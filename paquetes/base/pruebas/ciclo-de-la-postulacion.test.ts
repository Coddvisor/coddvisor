// R28 de Talento, T3 (RF-TAL-12): la base cuida el ciclo entero de la
// postulación. postulaciones-estados-imposibles.test.ts (R8) prueba los pasos
// de una situación a otra; aquí va lo que faltaba: cómo nace, que nadie cambie
// solo el motivo, y que un motivo acompañe solo a Esta vez no y se conserve al
// retirarse o al olvidar. Casi todo escribe directo en la tabla, como el dueño
// de la base: lo que la tabla rechaza así, lo rechaza de cualquier puerta.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, enTransaccion, MIGRADOR } from "./apoyo.ts";
import {
  type Equipo,
  enNegocio,
  enPersona,
  equipo,
  postulacionCon,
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

/** Las situaciones de las que se puede olvidar, con el motivo que cada una lleva. */
const HACIA_OLVIDADA = [
  "enviada",
  "me_interesa",
  "para_la_proxima",
  "esta_vez_no",
  "retirada",
  "aviso_cerrado",
  "aviso_vencido",
] as const;

const cambiar = (id: string, cambio: string) =>
  codigoDeError(db, `update empleo.postulacion set ${cambio} where id = $1`, [id]);

const fila = async (id: string) =>
  (
    await db.query<{ situacion: string; motivo_codigo: string | null }>(
      "select situacion, motivo_codigo from empleo.postulacion where id = $1",
      [id],
    )
  ).rows[0];

/** Lleva una postulación recién enviada a esa situación, por los pasos del catálogo. */
async function llevarA(situacion: string): Promise<string> {
  const { id } = await postulacionCon(db, t, null);
  if (situacion === "enviada") return id;
  const cambio =
    situacion === "esta_vez_no"
      ? "situacion = 'esta_vez_no', motivo_codigo = 'otra_persona'"
      : situacion === "retirada"
        ? "situacion = 'retirada', copia = null, celular_enviado = null"
        : `situacion = '${situacion}'`;
  assert.isNull(await cambiarYa(id, cambio), `no se pudo llevar a ${situacion}`);
  return id;
}

/** Como cambiar, pero fuera de una transacción ajena: queda hecho. */
async function cambiarYa(id: string, cambio: string): Promise<string | null> {
  await db.exec("begin");
  const codigo = await cambiar(id, cambio);
  await db.exec("commit");
  return codigo;
}

/** Copia una postulación con otra situación y otro motivo, sin cuenta para no repetir la de la persona. */
const nacer = (molde: string, situacion: string, motivo: string | null) =>
  codigoDeError(
    db,
    `insert into empleo.postulacion (id, cuenta_id, aviso_publicado_id, opcion_publicada_id,
         numero_de_version_del_aviso, consentimiento_version, tiene_la_edad_minima, situacion,
         motivo_codigo, enviada_en, vence_en)
       select gen_random_uuid(), null, p.aviso_publicado_id, p.opcion_publicada_id,
              p.numero_de_version_del_aviso, p.consentimiento_version, true, $2, $3, p.enviada_en, p.vence_en
         from empleo.postulacion p where p.id = $1`,
    [molde, situacion, motivo],
  );

describe("RF-TAL-12: una postulación nace enviada y sin motivo", () => {
  it("RF-TAL-12: nacer respondida, retirada o cerrada se rechaza; nacer enviada pasa", async () => {
    const { id } = await postulacionCon(db, t, null);
    await enTransaccion(db, async () => {
      for (const situacion of HACIA_OLVIDADA.filter((s) => s !== "enviada"))
        assert.strictEqual(
          await nacer(id, situacion, situacion === "esta_vez_no" ? "otra_persona" : null),
          "23514",
          `la tabla dejó nacer una postulación en ${situacion}`,
        );
      assert.isNull(await nacer(id, "enviada", null), "la tabla no dejó nacer una enviada");
    });
  });

  it("RF-TAL-12: nacer enviada con un motivo se rechaza", async () => {
    const { id } = await postulacionCon(db, t, null);
    await enTransaccion(db, async () => {
      assert.strictEqual(await nacer(id, "enviada", "otra_persona"), "23514");
    });
  });
});

describe("RF-TAL-12: el motivo acompaña solo a Esta vez no", () => {
  it("RF-TAL-12: poner un motivo sin cambiar de situación se rechaza en cada situación", async () => {
    for (const situacion of HACIA_OLVIDADA) {
      const id = await llevarA(situacion);
      await enTransaccion(db, async () => {
        const codigo = await cambiar(id, "motivo_codigo = 'experiencia'");
        assert.strictEqual(codigo, "23514", `la tabla aceptó un motivo nuevo en ${situacion}`);
      });
    }
  });

  it("RF-TAL-12: quitarle o cambiarle el motivo a una Esta vez no ya respondida se rechaza", async () => {
    const { id } = await postulacionCon(db, t, "esta_vez_no");
    await enTransaccion(db, async () => {
      assert.strictEqual(await cambiar(id, "motivo_codigo = null"), "23514");
      assert.strictEqual(await cambiar(id, "motivo_codigo = 'experiencia'"), "23514");
      assert.strictEqual(
        await cambiar(id, "situacion = 'esta_vez_no', motivo_codigo = 'experiencia'"),
        "23514",
        "repetir la situación dejó cambiar el motivo",
      );
    });
  });

  it("RF-TAL-12: un paso que no pide motivo no lo trae ni lo cambia", async () => {
    const enviada = await llevarA("enviada");
    const no = await llevarA("esta_vez_no");
    await enTransaccion(db, async () => {
      for (const situacion of ["me_interesa", "para_la_proxima", "aviso_cerrado", "aviso_vencido"])
        assert.strictEqual(
          await cambiar(enviada, `situacion = '${situacion}', motivo_codigo = 'otra_persona'`),
          "23514",
          `la tabla aceptó ${situacion} con un motivo`,
        );
      const retirar = "situacion = 'retirada', copia = null, celular_enviado = null";
      assert.strictEqual(
        await cambiar(enviada, `${retirar}, motivo_codigo = 'otra_persona'`),
        "23514",
      );
      assert.strictEqual(
        await cambiar(no, `${retirar}, motivo_codigo = null`),
        "23514",
        "retirarse borró el motivo que la persona ya había leído",
      );
      assert.strictEqual(await cambiar(no, `${retirar}, motivo_codigo = 'experiencia'`), "23514");
      // El mismo paso, sin tocar el motivo, pasa y lo conserva.
      assert.isNull(await cambiar(no, retirar));
      assert.deepStrictEqual(await fila(no), {
        situacion: "retirada",
        motivo_codigo: "otra_persona",
      });
    });
  });

  it("RF-TAL-12: Esta vez no desde Me interesa pasa con su motivo y sin él no", async () => {
    const id = await llevarA("me_interesa");
    await enTransaccion(db, async () => {
      assert.strictEqual(await cambiar(id, "situacion = 'esta_vez_no'"), "23514");
      assert.isNull(await cambiar(id, "situacion = 'esta_vez_no', motivo_codigo = 'otra_persona'"));
    });
  });
});

describe("RF-TAL-12: la regla no frena lo que ya pasa hoy", () => {
  it("RF-TAL-16: olvidar pasa desde cada situación, conserva el motivo y se puede repetir", async () => {
    for (const situacion of HACIA_OLVIDADA) {
      const id = await llevarA(situacion);
      const motivo = (await fila(id))?.motivo_codigo ?? null;
      assert.strictEqual(motivo, situacion === "esta_vez_no" ? "otra_persona" : null);
      await enTransaccion(db, async () => {
        const vaciar = "select empleo.vaciar_postulacion($1)";
        assert.isNull(await codigoDeError(db, vaciar, [id]), `no se olvidó desde ${situacion}`);
        assert.deepStrictEqual(await fila(id), { situacion: "olvidada", motivo_codigo: motivo });
        assert.isNull(await codigoDeError(db, vaciar, [id]), "volver a olvidar se rechazó");
        assert.deepStrictEqual(await fila(id), { situacion: "olvidada", motivo_codigo: motivo });
      });
    }
  });

  it("RF-TAL-16: la persona que recibió Esta vez no se olvida por su puerta", async () => {
    const { cuenta, id } = await postulacionCon(db, t, "esta_vez_no");
    await enPersona(db, cuenta, () =>
      db.query("select empleo.olvidar_persona($1)", [crypto.randomUUID()]),
    );
    assert.deepStrictEqual(await fila(id), {
      situacion: "olvidada",
      motivo_codigo: "otra_persona",
    });
  });

  it("RF-TAL-12: anotar otra cosa, o volver a escribir lo mismo, pasa en cada situación", async () => {
    for (const situacion of HACIA_OLVIDADA) {
      const id = await llevarA(situacion);
      await enTransaccion(db, async () => {
        assert.isNull(await cambiar(id, "vista_primera_en = now()"));
        assert.isNull(
          await cambiar(id, "situacion = situacion, motivo_codigo = motivo_codigo"),
          `escribir lo mismo se rechazó en ${situacion}`,
        );
      });
    }
  });

  it("RF-TAL-12: una fila de antes con un motivo que no le toca igual se puede retirar y olvidar", async () => {
    const id = await llevarA("me_interesa");
    await enTransaccion(db, async () => {
      // Como si un error de antes de esta regla la hubiera dejado así.
      await db.exec("alter table empleo.postulacion disable trigger pasos_del_catalogo");
      await db.query("update empleo.postulacion set motivo_codigo = 'otra_persona' where id = $1", [
        id,
      ]);
      await db.exec("alter table empleo.postulacion enable always trigger pasos_del_catalogo");
      assert.isNull(
        await cambiar(id, "situacion = 'retirada', copia = null, celular_enviado = null"),
      );
      assert.isNull(await codigoDeError(db, "select empleo.vaciar_postulacion($1)", [id]));
    });
  });
});

describe("RF-TAL-12: la regla vale venga de donde venga", () => {
  it("RF-TAL-12: una puerta del negocio con un error no pasa una retirada a Me interesa ni le pone un motivo", async () => {
    const { g, id } = await postulacionCon(db, t, null);
    const conInteres = await postulacionCon(db, t);
    await cambiarYa(id, "situacion = 'retirada', copia = null, celular_enviado = null");
    // Una puerta como las de verdad, que corre una sentencia de más.
    await db.exec(`set role ${MIGRADOR}`);
    try {
      await db.exec(`
        create function empleo.prueba_del_ciclo(p_sql text, p_id uuid) returns integer
        language plpgsql security definer set search_path = pg_catalog, pg_temp as $$
        declare
          v_n integer;
        begin
          perform nucleo.abrir_puerta('empleo.prueba_del_ciclo');
          execute p_sql using p_id;
          get diagnostics v_n = row_count;
          perform nucleo.cerrar_puerta();
          return v_n;
        end $$`);
      await db.query("select nucleo.preparar_puerta('empleo.prueba_del_ciclo(text,uuid)')");
    } finally {
      await db.exec("reset role");
    }
    await db.exec("grant execute on function empleo.prueba_del_ciclo(text,uuid) to coddvisor_app");
    const porLaPuerta = (sql: string, de: string) =>
      codigoDeError(db, "select empleo.prueba_del_ciclo($1, $2)", [sql, de]);

    await enNegocio(db, g, async () => {
      // La puerta alcanza la fila: el rechazo es del ciclo, no de los permisos.
      assert.isNull(
        await porLaPuerta(
          "update empleo.postulacion set vista_primera_en = now() where id = $1",
          id,
        ),
      );
      assert.strictEqual(
        await porLaPuerta(
          "update empleo.postulacion set situacion = 'me_interesa' where id = $1",
          id,
        ),
        "23514",
      );
    });
    await enNegocio(db, conInteres.g, async () => {
      assert.strictEqual(
        await porLaPuerta(
          "update empleo.postulacion set motivo_codigo = 'otra_persona' where id = $1",
          conInteres.id,
        ),
        "23514",
      );
    });
    assert.strictEqual((await fila(id))?.situacion, "retirada");
    assert.isNull((await fila(conInteres.id))?.motivo_codigo);
  });

  it("RF-TAL-12: restaurar una copia de respaldo mete lo ya respondido, y ni así se cambia un paso", async () => {
    const { id } = await postulacionCon(db, t, "esta_vez_no");
    await enTransaccion(db, async () => {
      // Así carga los datos sistema/herramientas/copias/restaurar.mjs.
      await db.exec("set local session_replication_role = replica");
      const molde = "gen_random_uuid()";
      const copiar = await codigoDeError(
        db,
        `insert into empleo.postulacion
           select (jsonb_populate_record(p, jsonb_build_object('id', ${molde}, 'cuenta_id', null))).*
             from empleo.postulacion p where p.id = $1`,
        [id],
      );
      assert.isNull(copiar, "una copia con una Esta vez no ya no se puede restaurar");
      assert.strictEqual(await cambiar(id, "motivo_codigo = null"), "23514");
      assert.strictEqual(await cambiar(id, "situacion = 'enviada'"), "23514");
    });
  });
});

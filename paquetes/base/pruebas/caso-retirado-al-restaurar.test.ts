// R21 de Talento, solicitud 11 (RF-TAL-17, decisión 26): al restaurar una copia,
// un aviso que el equipo ya había retirado se vuelve a retirar sin que nadie del
// equipo lo decida otra vez. Quién lo decidió se perdió con la copia: el caso lo
// dice con un motivo propio, y solo así se resuelve sin decir quién.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, enTransaccion } from "./apoyo.ts";
import {
  avisoVisible,
  type Equipo,
  enEquipo,
  equipo,
  type Negocio,
  negocioNuevo,
  reportado,
  resumen,
  sembrarTalento,
} from "./talento.ts";

const AL_RESTAURAR = "retirado_al_restaurar";

let db: PGlite;
let t: Equipo;
let g: Negocio;
/** Un aviso a la vista, con un reporte por decidir. */
let aviso: string;
let reporte: string;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  t = await equipo(db);
  g = await negocioNuevo(db);
  aviso = await avisoVisible(db, g, t);
  reporte = await reportado(db, aviso);
});
afterAll(async () => {
  await db.close();
});

/** Anota que el aviso se retiró, como lo trae la lista de afuera. */
const anotar = (fila: string, tipo = "aviso", como = "retirado") =>
  db.query(
    "insert into control.acceso_retirado (id, tipo, resumen, como_quedo, fecha_de_retiro) values (nucleo.uuid_nuevo(), $1, $2, $3, '2026-12-01')",
    [tipo, resumen(fila), como],
  );

/** Cambia el caso con el rol de las puertas, que es quien los resuelve. Devuelve el código del error, o null. */
const cambiar = async (caso: string, cambio: string, params: unknown[] = []) => {
  await db.exec("set local role coddvisor_puertas_empleo");
  const codigo = await codigoDeError(
    db,
    `update control.revision_del_equipo set ${cambio} where id = $1`,
    [caso, ...params],
  );
  await db.exec("reset role");
  return codigo;
};
const SIN_QUIEN = "situacion = 'rechazada', resuelto_en = now(), resuelto_por = null";
const comoVuelta = (motivo = AL_RESTAURAR) => `${SIN_QUIEN}, motivo_codigo = '${motivo}'`;

/** Un caso suelto de ese aviso, puesto a mano: por decidir, o rechazado hace tres años por alguien del equipo. */
const casoDe = async (de: string, hace: "ahora" | "tres años" = "ahora"): Promise<string> => {
  const { rows } = await db.query<{ id: string }>(
    `insert into control.revision_del_equipo (id, negocio_id, aviso_id, motivo_de_entrada, situacion, motivo_codigo, resuelto_por, resuelto_en)
       values (nucleo.uuid_nuevo(), $1, $2, 'primer_aviso', $3, $4, $5, case when $3 = 'rechazada' then now() - interval '3 years' end)
       returning id`,
    [
      g.negocio,
      de,
      ...(hace === "ahora" ? ["pendiente", null, null] : ["rechazada", "discrimina", t.cuenta]),
    ],
  );
  return rows[0]?.id as string;
};

describe("RF-TAL-17: un caso se resuelve sin decir quién solo al restaurar una copia", () => {
  it("RF-TAL-17: con el motivo propio y la entrada de ese aviso, uno por decidir se rechaza sin quién", async () => {
    await enTransaccion(db, async () => {
      const caso = await casoDe(aviso);
      await anotar(aviso);
      assert.isNull(await cambiar(caso, comoVuelta()));
    });
  });

  it("RF-TAL-17: y un reporte por decidir se retira sin quién, con la cara pública ya cerrada", async () => {
    await enTransaccion(db, async () => {
      await anotar(aviso);
      await db.query(
        "update empleo.aviso_publicado set situacion = 'cerrado', corregir_hasta = null where id = $1",
        [aviso],
      );
      const { rows } = await db.query<{ n: number }>(
        "select numero_de_version as n from empleo.aviso_publicado where id = $1",
        [aviso],
      );
      const retiro = `situacion = 'retirada_por_el_equipo', resuelto_en = now(), motivo_codigo = '${AL_RESTAURAR}', numero_de_version_retirada = ${rows[0]?.n}`;
      assert.isNull(await cambiar(reporte, retiro));
    });
  });

  it("RF-TAL-17: sin la entrada de ese aviso no se resuelve sin quién", async () => {
    await enTransaccion(db, async () => {
      const caso = await casoDe(aviso);
      assert.strictEqual(await cambiar(caso, comoVuelta()), "23514", "sin ninguna entrada");
      await anotar(crypto.randomUUID());
      assert.strictEqual(await cambiar(caso, comoVuelta()), "23514", "con la de otro aviso");
      await anotar(aviso, "direccion", "revocada");
      assert.strictEqual(await cambiar(caso, comoVuelta()), "23514", "con una de otro tipo");
    });
  });

  it("RF-TAL-17: con cualquier otro motivo sigue diciendo quién, aunque el aviso tenga su entrada", async () => {
    await enTransaccion(db, async () => {
      const caso = await casoDe(aviso);
      await anotar(aviso);
      const { rows } = await db.query<{ codigo: string }>(
        "select codigo from empleo.motivo_del_equipo where codigo <> $1",
        [AL_RESTAURAR],
      );
      assert.isNotEmpty(rows);
      for (const { codigo } of rows)
        assert.strictEqual(await cambiar(caso, comoVuelta(codigo)), "23514", codigo);
      assert.strictEqual(
        await cambiar(caso, "situacion = 'aprobada', resuelto_en = now()"),
        "23514",
        "aprobar sin quién",
      );
    });
  });

  it("RF-TAL-17: con ese motivo no dice quién: nadie lo decidió otra vez", async () => {
    await enTransaccion(db, async () => {
      const caso = await casoDe(aviso);
      await anotar(aviso);
      assert.strictEqual(
        await cambiar(
          caso,
          `situacion = 'rechazada', resuelto_en = now(), motivo_codigo = '${AL_RESTAURAR}', resuelto_por = $2`,
          [t.cuenta],
        ),
        "23514",
      );
    });
  });

  it("RF-TAL-17: un caso no nace con ese motivo, ni diciendo quién ni sin decirlo", async () => {
    await enTransaccion(db, async () => {
      await anotar(aviso);
      for (const quien of [null, t.cuenta])
        assert.strictEqual(
          await codigoDeError(
            db,
            `insert into control.revision_del_equipo (id, negocio_id, aviso_id, motivo_de_entrada, situacion, motivo_codigo, resuelto_por, resuelto_en)
               values (nucleo.uuid_nuevo(), $1, $2, 'primer_aviso', 'rechazada', '${AL_RESTAURAR}', $3, now())`,
            [g.negocio, aviso, quien],
          ),
          "23514",
          quien ? "diciendo quién" : "sin decirlo",
        );
    });
  });

  it("RF-TAL-17: uno que ya se resolvió no toma ese motivo, tampoco si los años le vaciaron quién", async () => {
    await enTransaccion(db, async () => {
      const caso = await casoDe(aviso, "tres años");
      await anotar(aviso);
      const tomarlo = `motivo_codigo = '${AL_RESTAURAR}'`;
      assert.strictEqual(await cambiar(caso, tomarlo), "CV002", "con quién");
      assert.strictEqual(
        await cambiar(caso, `${tomarlo}, resuelto_por = null`),
        "CV002",
        "y vaciándolo a la vez",
      );
      // El vaciado por los años sigue igual: no cambia qué se decidió ni cuándo.
      assert.isNull(await cambiar(caso, "resuelto_por = null"));
      assert.strictEqual(await cambiar(caso, tomarlo), "CV002", "vaciado por los años");
      assert.strictEqual(
        await cambiar(caso, `${tomarlo}, situacion = 'pendiente'`),
        "CV002",
        "volviendo a quedar por decidir",
      );
    });
  });

  it("RF-TAL-17: uno resuelto con ese motivo no lo deja, ni pasa a decir quién ni a otra situación", async () => {
    await enTransaccion(db, async () => {
      const caso = await casoDe(aviso);
      await anotar(aviso);
      assert.isNull(await cambiar(caso, comoVuelta()));
      for (const [cambio, params] of [
        ["motivo_codigo = 'discrimina'", []],
        ["motivo_codigo = null, situacion = 'pendiente', resuelto_en = null", []],
        ["resuelto_por = $2", [t.cuenta]],
        ["motivo_codigo = 'discrimina', resuelto_por = $2", [t.cuenta]],
      ] as const)
        assert.strictEqual(await cambiar(caso, cambio, [...params]), "CV002", cambio);
    });
  });

  it("RF-TAL-17: ni pasa a otra decisión con el mismo motivo: solo se llega desde «por decidir»", async () => {
    await enTransaccion(db, async () => {
      const caso = await casoDe(aviso);
      await anotar(aviso);
      assert.isNull(await cambiar(caso, comoVuelta()));
      // Sin nada más que lo frene: ningún reporte por decidir y la cara pública cerrada.
      assert.isNull(
        await cambiar(
          reporte,
          "situacion = 'desestimada', resuelto_en = now(), resuelto_por = $2",
          [t.cuenta],
        ),
      );
      await db.query(
        "update empleo.aviso_publicado set situacion = 'cerrado', corregir_hasta = null where id = $1",
        [aviso],
      );
      const otraDecision = (quien: string) =>
        `motivo_de_entrada = 'reporte', situacion = 'retirada_por_el_equipo', ${quien}
           numero_de_version_retirada = (select p.numero_de_version from empleo.aviso_publicado p where p.id = aviso_id)`;
      assert.strictEqual(await cambiar(caso, otraDecision("")), "23514");
      // Control: a uno por decidir sí lo deja, con la misma cara y la misma versión.
      const { rows } = await db.query<{ id: string }>(
        `insert into control.revision_del_equipo (id, negocio_id, aviso_id, motivo_de_entrada)
           values (nucleo.uuid_nuevo(), $1, $2, 'reporte') returning id`,
        [g.negocio, aviso],
      );
      assert.isNull(
        await cambiar(
          rows[0]?.id as string,
          otraDecision(`resuelto_en = now(), motivo_codigo = '${AL_RESTAURAR}',`),
        ),
      );
    });
  });

  it("RF-TAL-17: uno ya resuelto no vuelve a quedar por decidir, para tomar después ese motivo", async () => {
    await enTransaccion(db, async () => {
      const caso = await casoDe(aviso, "tres años");
      await anotar(aviso);
      const aPendiente = "situacion = 'pendiente', motivo_codigo = null, resuelto_en = null";
      assert.strictEqual(await cambiar(caso, `${aPendiente}, resuelto_por = null`), "CV002");
      assert.isNull(await cambiar(caso, "resuelto_por = null"));
      assert.strictEqual(await cambiar(caso, aPendiente), "CV002", "vaciado por los años");
    });
  });

  it("RF-TAL-25: vaciar quién pasados los años sigue igual, y antes de los años sigue sin poderse", async () => {
    await enTransaccion(db, async () => {
      const deHoy = (
        await db.query<{ id: string }>(
          "select id from control.revision_del_equipo where aviso_id = $1 and situacion = 'aprobada'",
          [aviso],
        )
      ).rows[0]?.id as string;
      await anotar(aviso);
      assert.strictEqual(await cambiar(deHoy, "resuelto_por = null"), "CV002");
      assert.isNull(await cambiar(await casoDe(aviso, "tres años"), "resuelto_por = null"));
    });
  });
});

describe("RF-TAL-17: el equipo no elige el motivo de restaurar", () => {
  it("RF-TAL-17: está en la lista, inactivo, y ninguno de los que el equipo elige es él", async () => {
    const { rows } = await db.query(
      "select estado, clave_de_texto from empleo.motivo_del_equipo where codigo = $1",
      [AL_RESTAURAR],
    );
    assert.deepStrictEqual(rows, [
      { estado: "inactivo", clave_de_texto: `talento.motivos_del_equipo.${AL_RESTAURAR}` },
    ]);
  });

  it("RF-TAL-17: ni al rechazar un aviso que espera ni al retirar uno reportado, aunque ya tenga su entrada", async () => {
    const otro = await avisoVisible(db, g, t);
    const casos = [await reportado(db, otro), await casoDe(otro)];
    await anotar(otro);
    for (const caso of casos) {
      const codigo = await enEquipo(db, t, () =>
        codigoDeError(db, "select empleo.resolver_revision($1, false, $2)", [caso, AL_RESTAURAR]),
      );
      assert.strictEqual(codigo, "22023");
    }
  });
});

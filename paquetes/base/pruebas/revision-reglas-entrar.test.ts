// Revisión de las reglas del proyecto sobre «Entrar con Google», solicitud 1.
// Dos faltas que ningún verificador ve: una frontera escrita en SQL (05, regla
// 4) y un mensaje que le dice a la dueña algo falso (EX-04).
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada } from "./apoyo.ts";
import { darElSistema, LLAVE_DEL_SISTEMA, sembrarElSistema } from "./sistema.ts";
import { negocioNuevo, sembrarTalento } from "./talento.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  await sembrarElSistema(db);
}, 120_000);
afterAll(async () => {
  await db?.close();
});

/** Los esquemas de los módulos de la tabla de 05-modulos.md, «Qué depende de qué», y los suyos. */
const DE_UN_MODULO = [
  "identidad",
  "portero",
  "configuracion",
  "terceros",
  "catalogo",
  "contabilidad",
  "inventario",
  "tesoreria",
  "ventas",
  "compras",
  "comunidad",
  "empleo",
  "constancia",
];

describe("RNF-SEG-01 (05, regla 4): el núcleo no conoce a los módulos", () => {
  it("RNF-SEG-01: ninguna función del esquema nucleo llama a una función o lee una tabla de un módulo", async () => {
    const r = await db.query<{ funcion: string; cuerpo: string }>(
      `select p.oid::regprocedure::text as funcion, p.prosrc as cuerpo
         from pg_proc p join pg_namespace n on n.oid = p.pronamespace
        where n.nspname = 'nucleo'`,
    );
    const patron = new RegExp(`\\b(${DE_UN_MODULO.join("|")})\\.[a-z_]+`, "g");
    const faltas = r.rows.flatMap((f) => {
      const sinComentarios = f.cuerpo
        .split("\n")
        .map((l) => l.replace(/--.*$/, ""))
        .join("\n")
        // Los textos de los mensajes no son llamadas.
        .replace(/'(?:[^']|'')*'/g, "''");
      const usos = [...new Set(sinComentarios.match(patron) ?? [])];
      return usos.length > 0 ? [`${f.funcion} usa ${usos.join(", ")}`] : [];
    });
    assert.deepEqual(faltas, []);
  });
});

describe("RF-NEG-13: el máximo de cada rol es de Coddvisor, no una copia en cada negocio", () => {
  it("RF-NEG-13: si una migración baja el máximo del dueño, el negocio que nunca eligió nada lo sigue", async () => {
    const g = await negocioNuevo(db);
    await darElSistema(db, g.negocio);
    // Otro negocio igual, al que nadie entró todavía desde el sistema.
    const otro = await negocioNuevo(db);
    await darElSistema(db, otro.negocio);
    // Lo que hace el servidor del sistema al entrar al negocio (darLoDeFabrica):
    // copia lo de fábrica de cada rol en el negocio.
    await db.exec("begin");
    await db.exec("set local role coddvisor_app");
    await db.query("select portero.abrir_negocio($1, $2, $3)", [
      LLAVE_DEL_SISTEMA,
      g.cuenta,
      g.negocio,
    ]);
    await db.query("select identidad.sembrar_tiempos_de_sesion()");
    await db.exec("commit");
    const minutos = async (cuenta: string) =>
      (
        await db.query<{ m: number }>(
          "select minutos_sin_uso as m from identidad.tiempos_de_sesion($1, 'sistema')",
          [cuenta],
        )
      ).rows[0]?.m ?? Number.POSITIVE_INFINITY;
    // Lo que haría una migración, como dice el comentario de
    // identidad.sesion_de_rol: el máximo del dueño baja de 12 horas a 4.
    await db.query(
      "update identidad.sesion_de_rol set minutos_sin_uso = 240 where rol_codigo = 'dueno'",
    );
    try {
      // Sin la copia, el negocio sigue al catálogo.
      assert.equal(await minutos(otro.cuenta), 240);
      // Ninguno de los dos eligió nada. El que tiene la copia sigue con las 12
      // horas de antes, que ganan sobre el máximo nuevo.
      assert.isAtMost(await minutos(g.cuenta), 240);
    } finally {
      await db.query(
        "update identidad.sesion_de_rol set minutos_sin_uso = 720 where rol_codigo = 'dueno'",
      );
    }
  });
});

describe("EX-04: cada error dice qué pasó", () => {
  it("EX-04: la dueña de un negocio cuyo acceso al sistema terminó no lee que ya no trabaja en ningún negocio", async () => {
    const g = await negocioNuevo(db);
    // Tuvo el sistema y se le terminó ayer. Sigue siendo la dueña, con su
    // membresía activa.
    await darElSistema(db, g.negocio, {
      desde: "now() - interval '30 days'",
      hasta: "now() - interval '1 day'",
    });
    const membresia = await db.query<{ activa: boolean }>(
      `select bool_or(m.estado = 'activo' and m.situacion_de_la_membresia = 'activa') as activa
         from control.membresia_de_cuenta m where m.cuenta_id = $1 and m.negocio_id = $2`,
      [g.cuenta, g.negocio],
    );
    assert.isTrue(membresia.rows[0]?.activa, "la dueña sigue en su negocio");
    const r = await db.query<{ entrada: string }>(
      "select identidad.entrada_al_sistema($1, 'sistema') as entrada",
      [g.cuenta],
    );
    // «sin_negocio» se muestra con identidad.entrar.errores.sin_negocio: «Su
    // cuenta ya no trabaja en ningún negocio de Coddvisor. Si es un error,
    // hable con el dueño de su negocio.» Es falso para ella, y le pide hablar
    // consigo misma.
    assert.notEqual(r.rows[0]?.entrada, "sin_negocio");
  });
});

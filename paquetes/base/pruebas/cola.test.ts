// R9, T10 (RF-TAL-04, RF-TAL-20): la cola de los trabajos, en la base. pg-boss
// se va y los trabajos de Talento (revisar_ruc, anonimizar_vencidos) se
// encolan en pgmq, detrás del esquema `cola`, que es solo de funciones
// (plan de R9, decisiones 4 y 5). Esta prueba fija su contrato:
//
// - cola.encolar(nombre, datos, clave) devuelve el id del mensaje, o null si
//   la clave ya espera o corre (unoPorClave, que pgmq no trae).
// - cola.tomar(cantidad, segundos) entrega hasta `cantidad` mensajes listos y
//   los oculta `segundos`. Cada uno dice en qué intento va.
// - cola.terminar(id, intento, siguientes) borra el mensaje y encola lo que pidió el
//   trabajo, en la misma transacción: todo o nada.
// - cola.reintentar(id, intento, segundos) lo devuelve a la cola, con el mismo id.
// - cola.abandonar(id, intento) lo saca de la cola sin terminarlo.
// - terminar, reintentar y abandonar llevan el intento que entregó tomar: si el
//   mensaje ya va en otro, quien llama lo perdió y fallan con P0002.
// - Un mensaje que ya se tomó 3 veces no se entrega una cuarta: se abandona.
// - cola.hay_pendientes() dice si hay algo listo para tomar ahora.
// - Solo coddvisor_trabajos llama a cola.*. Toca pgmq como hoy toca pg-boss
//   (cambio del 14-dic-2026); la aplicación no llega a ninguno de los dos.
//
// Corre con PGlite. Cada prueba se deshace al terminar.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, comoRol, enTransaccion } from "./apoyo.ts";

interface Tomado {
  readonly id: string;
  readonly nombre: string;
  readonly datos: Record<string, string>;
  readonly intento: number;
}

describe("RF-TAL-04, RF-TAL-20: la cola de los trabajos, en la base", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await baseMigrada();
  });
  afterAll(async () => {
    await db.close();
  });

  /** Corre fn como coddvisor_trabajos, el rol del proceso de los trabajos, y deshace todo al final. */
  async function comoTrabajos<T>(fn: () => Promise<T>): Promise<T> {
    return enTransaccion(db, async () => {
      await db.exec("set local role coddvisor_trabajos");
      return fn();
    });
  }

  async function encolar(
    nombre: string,
    datos: Record<string, string>,
    clave: string | null = null,
  ): Promise<string | null> {
    const r = await db.query<{ id: string | null }>(
      "select cola.encolar($1, $2::jsonb, $3)::text as id",
      [nombre, JSON.stringify(datos), clave],
    );
    return r.rows[0]?.id ?? null;
  }

  async function tomar(cantidad: number, segundos: number): Promise<Tomado[]> {
    const r = await db.query<Tomado>(
      "select id::text as id, nombre, datos, intento from cola.tomar($1, $2) order by id",
      [cantidad, segundos],
    );
    return r.rows;
  }

  async function hayPendientes(): Promise<boolean> {
    const r = await db.query<{ hay: boolean }>("select cola.hay_pendientes() as hay");
    return r.rows[0]?.hay === true;
  }

  it("RF-TAL-04: lo encolado se toma con su nombre, sus datos y su primer intento", async () => {
    await comoTrabajos(async () => {
      const id = await encolar("revisar_ruc", { empresa: "e-1" });
      assert.isNotNull(id);
      const tomados = await tomar(10, 180);
      assert.deepEqual(tomados, [
        { id: id as string, nombre: "revisar_ruc", datos: { empresa: "e-1" }, intento: 1 },
      ]);
    });
  });

  it("RF-TAL-04: lo tomado no se entrega otra vez mientras corre", async () => {
    await comoTrabajos(async () => {
      await encolar("revisar_ruc", { empresa: "e-1" });
      assert.lengthOf(await tomar(10, 180), 1);
      assert.lengthOf(
        await tomar(10, 180),
        0,
        "un mensaje que corre quedó a la vista de otro trabajador",
      );
    });
  });

  it("RF-TAL-04: una clave no se encola dos veces mientras espera", async () => {
    await comoTrabajos(async () => {
      assert.isNotNull(await encolar("revisar_ruc", { empresa: "e-1" }, "revisar_ruc:e-1"));
      assert.isNull(await encolar("revisar_ruc", { empresa: "e-1" }, "revisar_ruc:e-1"));
      assert.lengthOf(await tomar(10, 180), 1);
    });
  });

  it("RF-TAL-20: una clave no se encola dos veces mientras corre", async () => {
    await comoTrabajos(async () => {
      await encolar("anonimizar_vencidos", {}, "anonimizar_vencidos");
      assert.lengthOf(await tomar(10, 180), 1);
      assert.isNull(await encolar("anonimizar_vencidos", {}, "anonimizar_vencidos"));
    });
  });

  it("RF-TAL-04: sin clave, o con claves distintas, se encola cada vez", async () => {
    await comoTrabajos(async () => {
      assert.isNotNull(await encolar("revisar_ruc", { empresa: "e-1" }));
      assert.isNotNull(await encolar("revisar_ruc", { empresa: "e-1" }));
      assert.isNotNull(await encolar("revisar_ruc", { empresa: "e-2" }, "revisar_ruc:e-2"));
      assert.isNotNull(await encolar("revisar_ruc", { empresa: "e-3" }, "revisar_ruc:e-3"));
      assert.lengthOf(await tomar(10, 180), 4);
    });
  });

  it("RF-TAL-20: terminar borra el mensaje y encola lo que sigue, y la clave queda libre", async () => {
    await comoTrabajos(async () => {
      const id = await encolar("anonimizar_vencidos", {}, "anonimizar_vencidos");
      await tomar(10, 180);
      const siguientes = [
        { nombre: "anonimizar_vencidos", datos: { vuelta: "2" }, clave: "anonimizar_vencidos" },
      ];
      await db.query("select cola.terminar($1::bigint, 1, $2::jsonb)", [
        id,
        JSON.stringify(siguientes),
      ]);
      const tomados = await tomar(10, 180);
      assert.lengthOf(tomados, 1);
      assert.notEqual(tomados[0]?.id, id, "terminar dejó el mensaje que ya corrió");
      assert.deepEqual(tomados[0]?.datos, { vuelta: "2" });
    });
  });

  it("RF-TAL-20: terminar sin siguientes solo borra, y la clave se puede volver a encolar", async () => {
    await comoTrabajos(async () => {
      const id = await encolar("revisar_ruc", { empresa: "e-1" }, "revisar_ruc:e-1");
      await tomar(10, 180);
      await db.query("select cola.terminar($1::bigint, 1)", [id]);
      assert.isFalse(await hayPendientes());
      assert.isNotNull(await encolar("revisar_ruc", { empresa: "e-1" }, "revisar_ruc:e-1"));
    });
  });

  it("RF-TAL-20: si lo que sigue no se puede encolar, terminar no borra nada: todo o nada", async () => {
    await comoTrabajos(async () => {
      const id = await encolar("anonimizar_vencidos", {}, "anonimizar_vencidos");
      await tomar(10, 0);
      // Un siguiente sin nombre no se puede encolar.
      const malo = [{ datos: { vuelta: "2" } }];
      assert.isNotNull(
        await codigoDeError(db, "select cola.terminar($1::bigint, 1, $2::jsonb)", [
          id,
          JSON.stringify(malo),
        ]),
      );
      const tomados = await tomar(10, 180);
      assert.deepEqual(
        tomados.map((t) => t.id),
        [id as string],
        "terminar borró el mensaje aunque no pudo encolar lo que seguía",
      );
    });
  });

  it("RF-TAL-04: el reintento lleva el mismo id y cuenta un intento más", async () => {
    await comoTrabajos(async () => {
      const id = await encolar("revisar_ruc", { empresa: "e-1" });
      await tomar(10, 180);
      await db.query("select cola.reintentar($1::bigint, 1, 0)", [id]);
      const tomados = await tomar(10, 180);
      assert.deepEqual(
        tomados.map((t) => [t.id, t.intento]),
        [[id as string, 2]],
      );
    });
  });

  it("RF-TAL-04: el reintento espera los segundos que se le piden", async () => {
    await comoTrabajos(async () => {
      const id = await encolar("revisar_ruc", { empresa: "e-1" });
      await tomar(10, 180);
      await db.query("select cola.reintentar($1::bigint, 1, 600)", [id]);
      assert.lengthOf(await tomar(10, 180), 0, "el reintento volvió antes de su espera");
      assert.isFalse(await hayPendientes());
    });
  });

  it("RF-TAL-04, RF-TAL-20: un mensaje que ya se tomó 3 veces no se entrega una cuarta: se abandona", async () => {
    await comoTrabajos(async () => {
      const id = await encolar("revisar_ruc", { empresa: "e-1" }, "revisar_ruc:e-1");
      // Tres corridas que se pierden: la visibilidad vence sin terminar ni reintentar.
      for (const intento of [1, 2, 3]) {
        const tomados = await tomar(10, 0);
        assert.deepEqual(
          tomados.map((t) => [t.id, t.intento]),
          [[id as string, intento]],
        );
      }
      assert.lengthOf(await tomar(10, 180), 0, "se entregó una cuarta vez");
      assert.isFalse(await hayPendientes());
      // Abandonado, ya no ocupa su clave.
      assert.isNotNull(await encolar("revisar_ruc", { empresa: "e-1" }, "revisar_ruc:e-1"));
    });
  });

  // El tercer intento que sigue corriendo cuando otra lectura lo toma como
  // cuarta (15-dic-2026): la cola lo abandona, pero el tercero, que no murió,
  // termina bien y su continuación no se puede perder. Vale una sola vez y
  // solo para ese caso: el mensaje abandonado por la cuarta lectura.
  const SIGUIENTE = JSON.stringify([
    { nombre: "revisar_ruc", datos: { empresa: "e-1" }, clave: "revisar_ruc:e-1" },
  ]);

  async function tresTomasYUnaCuarta(): Promise<string> {
    const id = (await encolar("revisar_ruc", { empresa: "e-1" }, "revisar_ruc:e-1")) as string;
    for (const _ of [1, 2, 3]) await tomar(10, 0);
    assert.lengthOf(await tomar(10, 180), 0, "la cuarta lectura entregó el mensaje");
    return id;
  }

  it("RF-TAL-04, RF-TAL-20: el tercer intento que sigue vivo termina aunque la cuarta lectura ya abandonó su mensaje: su continuación entra, una sola vez", async () => {
    await comoTrabajos(async () => {
      const id = await tresTomasYUnaCuarta();
      assert.isFalse(await hayPendientes());
      await db.query("select cola.terminar($1::bigint, 3, $2::jsonb)", [id, SIGUIENTE]);
      assert.isTrue(await hayPendientes(), "la continuación del tercer intento no entró");
      assert.isNull(
        await encolar("revisar_ruc", { empresa: "e-1" }, "revisar_ruc:e-1"),
        "la continuación quedó con su clave",
      );
      // Repetir el cierre no duplica nada.
      assert.equal(
        await codigoDeError(db, "select cola.terminar($1::bigint, 3, $2::jsonb)", [id, SIGUIENTE]),
        "P0002",
      );
    });
  });

  it("RF-TAL-04, RF-TAL-20: lo abandonado por la cuarta lectura solo lo cierra el tercer intento, y solo terminando", async () => {
    await comoTrabajos(async () => {
      const id = await tresTomasYUnaCuarta();
      for (const sql of [
        "select cola.terminar($1::bigint, 2)",
        "select cola.terminar($1::bigint, 4)",
        "select cola.reintentar($1::bigint, 3, 0)",
        "select cola.abandonar($1::bigint, 3)",
      ]) {
        assert.equal(await codigoDeError(db, sql, [id]), "P0002", sql);
      }
      assert.isFalse(await hayPendientes());
    });
  });

  it("RF-TAL-04, RF-TAL-20: lo abandonado por quien lo corría no lo cierra nadie después", async () => {
    await comoTrabajos(async () => {
      const id = (await encolar("revisar_ruc", { empresa: "e-1" }, "revisar_ruc:e-1")) as string;
      for (const _ of [1, 2, 3]) await tomar(10, 0);
      await db.query("select cola.abandonar($1::bigint, 3)", [id]);
      assert.equal(
        await codigoDeError(db, "select cola.terminar($1::bigint, 3, $2::jsonb)", [id, SIGUIENTE]),
        "P0002",
      );
    });
  });

  // La revisión de concurrencia del 14-dic-2026: quien perdió su mensaje (su
  // visibilidad venció y otro lo tomó) no lo termina, ni lo reintenta, ni lo
  // abandona: lo corre otro.
  it("RF-TAL-04, RF-TAL-20: quien ya no tiene el mensaje no lo termina, ni lo reintenta, ni lo abandona", async () => {
    await comoTrabajos(async () => {
      const id = await encolar("revisar_ruc", { empresa: "e-1" }, "revisar_ruc:e-1");
      await tomar(10, 0);
      assert.deepEqual(
        (await tomar(10, 180)).map((t) => [t.id, t.intento]),
        [[id as string, 2]],
      );
      for (const sql of [
        "select cola.terminar($1::bigint, 1)",
        "select cola.reintentar($1::bigint, 1, 0)",
        "select cola.abandonar($1::bigint, 1)",
      ]) {
        assert.equal(await codigoDeError(db, sql, [id]), "P0002", sql);
      }
      // Quien lo tiene, sí.
      assert.isNull(await encolar("revisar_ruc", { empresa: "e-1" }, "revisar_ruc:e-1"));
      await db.query("select cola.terminar($1::bigint, 2)", [id]);
      assert.isNotNull(await encolar("revisar_ruc", { empresa: "e-1" }, "revisar_ruc:e-1"));
    });
  });

  it("RF-TAL-04: abandonar saca el mensaje de la cola y libera su clave", async () => {
    await comoTrabajos(async () => {
      const id = await encolar("revisar_ruc", { empresa: "e-1" }, "revisar_ruc:e-1");
      await tomar(10, 180);
      await db.query("select cola.abandonar($1::bigint, 1)", [id]);
      assert.isFalse(await hayPendientes());
      assert.lengthOf(await tomar(10, 0), 0);
      assert.isNotNull(await encolar("revisar_ruc", { empresa: "e-1" }, "revisar_ruc:e-1"));
    });
  });

  it("RF-TAL-04: hay_pendientes dice si hay algo listo para tomar", async () => {
    await comoTrabajos(async () => {
      assert.isFalse(await hayPendientes(), "la cola empieza vacía");
      await encolar("revisar_ruc", { empresa: "e-1" });
      assert.isTrue(await hayPendientes());
      await tomar(10, 180);
      assert.isFalse(await hayPendientes(), "lo que corre no está pendiente");
    });
  });

  it("RF-TAL-04, RF-TAL-20: tomar entrega como mucho la cantidad pedida", async () => {
    await comoTrabajos(async () => {
      for (const e of ["e-1", "e-2", "e-3"]) await encolar("revisar_ruc", { empresa: e });
      assert.lengthOf(await tomar(2, 180), 2);
      assert.lengthOf(await tomar(2, 180), 1);
    });
  });

  it("RF-TAL-04, RF-TAL-20: solo coddvisor_trabajos llama a la cola", async () => {
    await enTransaccion(db, async () => {
      await comoRol(db, "coddvisor_app");
      for (const sql of [
        "select cola.encolar('revisar_ruc', '{}'::jsonb, null)",
        "select * from cola.tomar(1, 180)",
        "select cola.terminar(1, 1)",
        "select cola.reintentar(1, 1, 0)",
        "select cola.abandonar(1, 1)",
        "select cola.hay_pendientes()",
      ]) {
        assert.equal(await codigoDeError(db, sql), "42501", `coddvisor_app pudo: ${sql}`);
      }
    });
  });

  // La revisión de la base del 14-dic-2026: planear encola un revisar_ruc por
  // negocio dentro de un terminar; sin índice, cada clave recorre la cola entera.
  it("RF-TAL-04: buscar la clave de cola.encolar usa un índice, no recorre la cola entera", async () => {
    await enTransaccion(db, async () => {
      await db.exec("set local enable_seqscan = off");
      const r = await db.query<{ "QUERY PLAN": string }>(
        "explain select 1 from pgmq.q_trabajos q where q.message ->> 'clave' = 'negocio-1'",
      );
      const plan = r.rows.map((f) => f["QUERY PLAN"]).join("\n");
      assert.notMatch(plan, /Seq Scan/, plan);
    });
  });

  // Cambio del 14-dic-2026 (T12): el rol de los trabajos toca pgmq, como hoy
  // toca el esquema de pg-boss; las funciones cola.* corren con sus permisos.
  // La aplicación sigue sin llegar a pgmq.
  it("RF-TAL-04, RF-TAL-20: la aplicación no lee ni escribe pgmq", async () => {
    await enTransaccion(db, async () => {
      await comoRol(db, "coddvisor_app");
      for (const sql of [
        "select * from pgmq.q_trabajos",
        "select pgmq.send('trabajos', '{}'::jsonb)",
        "select * from pgmq.read('trabajos', 180, 1)",
      ]) {
        assert.equal(await codigoDeError(db, sql), "42501", `coddvisor_app pudo: ${sql}`);
      }
    });
  });
});

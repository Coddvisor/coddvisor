// R30, T1 (RF-TAL-39): los dos números de cada aviso, cuántas personas esperan
// su primera respuesta y cuántas escribieron lo último. Son la lista de quienes
// postulan, contada: nunca dicen algo que la lista no diga. Todo se llama con el
// rol de la aplicación y el negocio abierto por el portero, como el servidor.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, comoRol, cuentaDePrueba, enTransaccion } from "./apoyo.ts";
import {
  avisoVisible,
  bloquear,
  type Equipo,
  enNegocio,
  enPersona,
  equipo,
  integrante,
  leer,
  type Negocio,
  negocioNuevo,
  personaConPerfil,
  postularComo,
  responder,
  retirarAviso,
  sembrarTalento,
  volverAPublicar,
} from "./talento.ts";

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
const CONTAR = "select * from empleo.lo_que_espera_al_negocio($1::uuid[])";

interface Numeros {
  aviso_id: string;
  esperan_respuesta: number;
  le_escribieron: number;
  postularon: number;
}
/**
 * Los números de cada aviso. Cada vez que se piden, los que esperan se comparan con empleo.esperan_respuesta, la
 * consulta que cierra al cerrar un aviso (R8): desde R51 se cuentan aparte, en un solo recorrido, y no pueden diferir.
 */
async function numeros(g: Negocio, avisos: string[], cuenta = g.cuenta) {
  const filas = await enNegocio(
    db,
    g,
    async () => (await db.query<Numeros>(CONTAR, [avisos])).rows,
    cuenta,
  );
  for (const f of filas) {
    const { rows } = await db.query<{ n: number }>(
      "select count(*)::int as n from empleo.esperan_respuesta($1, $2, now()) e where e.la_ve",
      [g.negocio, f.aviso_id],
    );
    assert.strictEqual(f.esperan_respuesta, rows[0]?.n, "no es lo que cierra empleo.cerrar_aviso");
  }
  return filas;
}

/** Los dos números de un aviso, como [esperan, escribieron]; undefined si no llega su fila. */
async function de(g: Negocio, aviso: string, cuenta = g.cuenta) {
  const [f] = await numeros(g, [aviso], cuenta);
  return f && [f.esperan_respuesta, f.le_escribieron];
}

/** Lo que dice la lista de quienes postulan: cuántas se leen «enviada» hoy. */
const enviadasDeLaLista = (g: Negocio, aviso: string) =>
  enNegocio(
    db,
    g,
    async () =>
      (
        await db.query<{ s: string }>(
          "select situacion_a_la_vista as s from empleo.postulaciones_del_aviso($1, null, 50)",
          [aviso],
        )
      ).rows.filter((f) => f.s === "enviada").length,
  );

/** Un negocio con un aviso y tantas personas que postularon a él. */
async function conPostulaciones(cuantas: number) {
  const g = await negocioNuevo(db);
  const aviso = await avisoVisible(db, g, t);
  const personas: { cuenta: string; id: string }[] = [];
  for (let i = 0; i < cuantas; i++) {
    const cuenta = await personaConPerfil(db);
    personas.push({ cuenta, id: await postularComo(db, cuenta, aviso) });
  }
  return { g, aviso, personas };
}
type ConPostulaciones = Awaited<ReturnType<typeof conPostulaciones>>;
const persona = (c: ConPostulaciones, i: number) => {
  const p = c.personas[i];
  assert.isDefined(p);
  return p as { cuenta: string; id: string };
};

const daElToque = (g: Negocio, id: string, toque: string) =>
  enNegocio(db, g, async () => {
    await leer(db, [id]);
    await responder(db, id, toque);
  });
const escribeLaPersona = (p: { cuenta: string; id: string }) =>
  enPersona(db, p.cuenta, () =>
    db.query("select empleo.escribir_mi_mensaje($1, $2, 'Buenas tardes')", [op(), p.id]),
  );
const escribeElNegocio = (g: Negocio, id: string) =>
  enNegocio(db, g, () =>
    db.query("select empleo.escribir_mensaje_del_negocio($1, $2, 'Hola')", [op(), id]),
  );

describe("RF-TAL-39: cuántas personas esperan su respuesta", () => {
  it("RF-TAL-39: tres sin respuesta dan 3 y no baja el cupo de lecturas ni se anota una vista", async () => {
    const c = await conPostulaciones(3);
    const huella = async () =>
      (
        await db.query(
          `select (select count(*)::int from control.postulacion_vista where negocio_id = $1) as vistas,
                  (select count(*)::int from empleo.operacion where tenant_id = $1) as operaciones,
                  (select count(*)::int from empleo.postulacion p
                    where p.aviso_publicado_id = $2 and p.vista_primera_en is not null) as abiertas`,
          [c.g.negocio, c.aviso],
        )
      ).rows[0];
    const antes = await huella();
    assert.deepEqual(await de(c.g, c.aviso), [3, 0]);
    assert.deepEqual(await huella(), antes);
  });

  it("RF-TAL-39: al responder una, quedan 2; Para la próxima también es una respuesta", async () => {
    const c = await conPostulaciones(3);
    await daElToque(c.g, persona(c, 0).id, "me_interesa");
    assert.deepEqual(await de(c.g, c.aviso), [2, 0]);
    await daElToque(c.g, persona(c, 1).id, "para_la_proxima");
    assert.deepEqual(await de(c.g, c.aviso), [1, 0]);
  });

  it("RF-TAL-39: leerla no la responde: sigue esperando", async () => {
    const c = await conPostulaciones(1);
    await enNegocio(db, c.g, () => leer(db, [persona(c, 0).id]));
    assert.deepEqual(await de(c.g, c.aviso), [1, 0]);
  });

  it("RF-TAL-39: la que pasó sus días sin respuesta sigue esperando", async () => {
    const c = await conPostulaciones(1);
    await db.query(
      "update empleo.postulacion set vence_en = now() - interval '1 day', enviada_en = now() - interval '11 days' where id = $1",
      [persona(c, 0).id],
    );
    assert.deepEqual(await de(c.g, c.aviso), [1, 0]);
  });

  it("RF-TAL-39 y RF-TAL-23: vencido el aviso, nadie espera: el negocio ya no puede responder", async () => {
    const c = await conPostulaciones(2);
    await db.query(
      "update empleo.aviso_publicado set publicado_en = now() - interval '40 days', vence_en = now() - interval '1 minute' where id = $1",
      [c.aviso],
    );
    assert.strictEqual(await enviadasDeLaLista(c.g, c.aviso), 0, "control: la lista las cierra");
    assert.deepEqual(await de(c.g, c.aviso), [0, 0]);
  });

  it("RF-TAL-39 y RF-TAL-23: con el aviso en corrección siguen esperando; pasado el plazo sin volver a publicarlo, no", async () => {
    const c = await conPostulaciones(2);
    const corregirHasta = (cuando: string) =>
      db.query(
        `update empleo.aviso_publicado set situacion = 'cerrado', publicado_en = now() - interval '2 days',
           corregir_hasta = now() + $2::interval where id = $1`,
        [c.aviso, cuando],
      );
    await corregirHasta("1 day");
    assert.strictEqual(await enviadasDeLaLista(c.g, c.aviso), 2, "control: todavía se responden");
    assert.deepEqual(await de(c.g, c.aviso), [2, 0]);
    await corregirHasta("-1 minute");
    assert.strictEqual(await enviadasDeLaLista(c.g, c.aviso), 0, "control: la lista las cierra");
    assert.deepEqual(await de(c.g, c.aviso), [0, 0]);
  });

  it("RF-TAL-39: contar no revisa una por una las ya respondidas: responder no vuelve más lento Mis avisos", async () => {
    const c = await conPostulaciones(4);
    for (const i of [0, 1, 2]) await daElToque(c.g, persona(c, i).id, "para_la_proxima");
    // Cuántas veces se preguntó, en esta misma transacción, si el negocio ve una postulación.
    await db.exec("set track_functions = 'pl'");
    const llamadas = async () =>
      (
        await db.query<{ n: number | null }>(
          "select pg_stat_get_xact_function_calls('empleo.la_ve_el_negocio(uuid, empleo.postulacion)'::regprocedure)::int as n",
        )
      ).rows[0]?.n ?? 0;
    await enNegocio(db, c.g, async () => {
      assert.deepEqual((await db.query<Numeros>(CONTAR, [[c.aviso]])).rows, [
        { aviso_id: c.aviso, esperan_respuesta: 1, le_escribieron: 0, postularon: 4 },
      ]);
      // Desde R51, ni la que espera: todas se revisan en un solo recorrido.
      assert.strictEqual(await llamadas(), 0);
      await db.query("select id from empleo.postulaciones_del_aviso($1, null, 50)", [c.aviso]);
      assert.strictEqual(await llamadas(), 4, "control: el contador sí mide");
    });
    await db.exec("reset track_functions");
  });

  it("RF-TAL-39 y RF-TAL-16: retirar la postulación y olvidar a la persona dejan de contar", async () => {
    const c = await conPostulaciones(3);
    const [a, b] = [persona(c, 0), persona(c, 1)];
    await enPersona(db, a.cuenta, () =>
      db.query("select empleo.retirar_postulacion($1, $2, 'enviada')", [op(), a.id]),
    );
    assert.deepEqual(await de(c.g, c.aviso), [2, 0]);
    await enPersona(db, b.cuenta, () => db.query("select empleo.olvidar_persona($1)", [op()]));
    assert.deepEqual(await de(c.g, c.aviso), [1, 0]);
  });
});

describe("RF-TAL-39: cuántas personas le escribieron", () => {
  it("RF-TAL-39: cuenta mientras el último mensaje es de la persona, y una conversación es una", async () => {
    const c = await conPostulaciones(1);
    const p = persona(c, 0);
    await daElToque(c.g, p.id, "me_interesa");
    assert.deepEqual(await de(c.g, c.aviso), [0, 0], "sin mensajes, nada");
    await escribeLaPersona(p);
    await escribeLaPersona(p);
    assert.deepEqual(await de(c.g, c.aviso), [0, 1]);
    await escribeElNegocio(c.g, p.id);
    assert.deepEqual(await de(c.g, c.aviso), [0, 0]);
    await escribeLaPersona(p);
    assert.deepEqual(await de(c.g, c.aviso), [0, 1]);
  });

  it("RF-TAL-39 y RF-TAL-13: cerrada la conversación con otra respuesta, deja de contar", async () => {
    const c = await conPostulaciones(1);
    const p = persona(c, 0);
    await daElToque(c.g, p.id, "me_interesa");
    await escribeLaPersona(p);
    await daElToque(c.g, p.id, "para_la_proxima");
    assert.deepEqual(await de(c.g, c.aviso), [0, 0]);
  });

  it("RF-TAL-39 y RF-TAL-13: que la persona silencie no cambia los números: no se delata", async () => {
    const c = await conPostulaciones(1);
    const p = persona(c, 0);
    await daElToque(c.g, p.id, "me_interesa");
    await escribeLaPersona(p);
    const antes = await de(c.g, c.aviso);
    await enPersona(db, p.cuenta, () =>
      db.query("select empleo.silenciar_conversacion($1, $2, true)", [op(), p.id]),
    );
    assert.deepEqual(await de(c.g, c.aviso), antes);
  });

  it("RF-TAL-39 y RF-TAL-16: olvidar a quien escribió deja de contar", async () => {
    const c = await conPostulaciones(1);
    const p = persona(c, 0);
    await daElToque(c.g, p.id, "me_interesa");
    await escribeLaPersona(p);
    await enPersona(db, p.cuenta, () => db.query("select empleo.olvidar_persona($1)", [op()]));
    assert.deepEqual(await de(c.g, c.aviso), [0, 0]);
  });
});

describe("RF-TAL-39: el número es la lista, contada", () => {
  it("RF-TAL-39 y RF-TAL-13: quien bloquea al negocio sale del número y de la lista a la vez, igual que quien se retira", async () => {
    const deja = async (salir: (p: { cuenta: string; id: string }) => Promise<unknown>) => {
      const c = await conPostulaciones(3);
      const escribio = persona(c, 1);
      await daElToque(c.g, escribio.id, "me_interesa");
      await escribeLaPersona(escribio);
      assert.deepEqual(await de(c.g, c.aviso), [2, 1], "control");
      await salir(persona(c, 0));
      await salir(escribio);
      const quedan = await de(c.g, c.aviso);
      assert.strictEqual(quedan?.[0], await enviadasDeLaLista(c.g, c.aviso));
      return quedan;
    };
    const conBloqueo = await deja((p) => bloquear(db, p.cuenta, p.id));
    const conRetiro = await deja(async (p) => {
      const s = await db.query<{ s: string }>(
        "select situacion as s from empleo.postulacion where id = $1",
        [p.id],
      );
      await enPersona(db, p.cuenta, () =>
        db.query("select empleo.retirar_postulacion($1, $2, $3)", [op(), p.id, s.rows[0]?.s]),
      );
    });
    assert.deepEqual(conBloqueo, [1, 0]);
    assert.deepEqual(conBloqueo, conRetiro, "un bloqueo se distingue de un retiro");
  });

  it("RF-TAL-39 y RF-TAL-13: bloquear desde un aviso baja también el número del otro aviso del mismo negocio", async () => {
    const g = await negocioNuevo(db);
    const uno = await avisoVisible(db, g, t);
    const dos = await avisoVisible(db, g, t);
    const cuenta = await personaConPerfil(db);
    const id = await postularComo(db, cuenta, uno);
    await postularComo(db, cuenta, dos);
    assert.deepEqual(
      [await de(g, uno), await de(g, dos)],
      [
        [1, 0],
        [1, 0],
      ],
    );
    await bloquear(db, cuenta, id);
    assert.deepEqual(
      [await de(g, uno), await de(g, dos)],
      [
        [0, 0],
        [0, 0],
      ],
    );
  });

  it("RF-TAL-39 y RF-TAL-17: un aviso retirado por el equipo no suma; vuelto a publicar, solo cuenta lo nuevo", async () => {
    const c = await conPostulaciones(2);
    await daElToque(c.g, persona(c, 0).id, "me_interesa");
    await escribeLaPersona(persona(c, 0));
    assert.deepEqual(await de(c.g, c.aviso), [1, 1], "control");
    await retirarAviso(db, t, c.aviso);
    assert.deepEqual(await de(c.g, c.aviso), [0, 0]);
    await volverAPublicar(db, c.g, t, c.aviso);
    assert.deepEqual(await de(c.g, c.aviso), [0, 0]);
    await postularComo(db, await personaConPerfil(db), c.aviso);
    assert.deepEqual(await de(c.g, c.aviso), [1, 0]);
    assert.strictEqual(await enviadasDeLaLista(c.g, c.aviso), 1);
  });

  it("RF-TAL-39 y RF-TAL-23: Mis avisos y la confirmación de cerrar dicen el mismo número; cerrado con termino, nadie espera", async () => {
    const c = await conPostulaciones(4);
    await daElToque(c.g, persona(c, 0).id, "me_interesa");
    await escribeLaPersona(persona(c, 0));
    await bloquear(db, persona(c, 1).cuenta, persona(c, 1).id);
    const vista = await enNegocio(db, c.g, async () => {
      const r = await db.query<{ v: { avisadas: number; situacion: string } }>(
        "select empleo.vista_del_cierre($1) as v",
        [c.aviso],
      );
      return r.rows[0]?.v;
    });
    assert.strictEqual(vista?.avisadas, 2);
    assert.deepEqual(await de(c.g, c.aviso), [2, 1]);
    await enNegocio(db, c.g, () =>
      db.query("select empleo.cerrar_aviso($1, $2, 'termino', $3)", [
        op(),
        c.aviso,
        vista?.situacion,
      ]),
    );
    // Me interesa sigue con el aviso cerrado (R8): ese mensaje todavía espera al negocio.
    assert.deepEqual(await de(c.g, c.aviso), [0, 1]);
  });

  it("RF-TAL-39: un aviso sin nadie llega con ceros", async () => {
    const c = await conPostulaciones(0);
    assert.deepEqual(await de(c.g, c.aviso), [0, 0]);
  });
});

// R43, T3: el total de la columna «Postulantes». Se cuenta de un solo golpe, sin preguntar por cada postulación
// (la prueba de arriba lo cuida), así que aquí se compara con la lista de verdad en cada forma de salir de ella.
describe("RF-TAL-39: cuántas personas postularon es lo que muestra la lista", () => {
  /** El total que dice la puerta y el que da la lista, contada entera. */
  const totales = async (g: Negocio, aviso: string) => {
    const [f] = await numeros(g, [aviso]);
    const lista = await enNegocio(
      db,
      g,
      async () =>
        (await db.query("select id from empleo.postulaciones_del_aviso($1, null, 50)", [aviso]))
          .rows.length,
    );
    return [f?.postularon, lista];
  };

  it("RF-TAL-39: cuenta a quien ya recibió respuesta, y a nadie dos veces", async () => {
    const c = await conPostulaciones(4);
    await daElToque(c.g, persona(c, 0).id, "me_interesa");
    await escribeLaPersona(persona(c, 0));
    await daElToque(c.g, persona(c, 1).id, "para_la_proxima");
    assert.deepEqual(await totales(c.g, c.aviso), [4, 4]);
  });

  it("RF-TAL-39: un retiro, un bloqueo y un olvido bajan el total a la vez que la lista", async () => {
    const c = await conPostulaciones(4);
    await enPersona(db, persona(c, 0).cuenta, () =>
      db.query("select empleo.retirar_postulacion($1, $2, 'enviada')", [op(), persona(c, 0).id]),
    );
    assert.deepEqual(await totales(c.g, c.aviso), [3, 3], "retiro");
    await bloquear(db, persona(c, 1).cuenta, persona(c, 1).id);
    assert.deepEqual(await totales(c.g, c.aviso), [2, 2], "bloqueo");
    await enPersona(db, persona(c, 2).cuenta, () =>
      db.query("select empleo.olvidar_persona($1)", [op()]),
    );
    assert.deepEqual(await totales(c.g, c.aviso), [1, 1], "olvido");
  });

  it("RF-TAL-39 y RF-TAL-17: lo que retiró el equipo no suma; vuelto a publicar, solo lo nuevo", async () => {
    const c = await conPostulaciones(2);
    await retirarAviso(db, t, c.aviso);
    assert.deepEqual(await totales(c.g, c.aviso), [0, 0]);
    await volverAPublicar(db, c.g, t, c.aviso);
    await postularComo(db, await personaConPerfil(db), c.aviso);
    assert.deepEqual(await totales(c.g, c.aviso), [1, 1]);
  });

  it("RF-TAL-39: quien quita de su lista un aviso ya cerrado, y una fila desactivada, dejan de contar; desbloquear devuelve", async () => {
    const c = await conPostulaciones(4);
    await db.query("update empleo.postulacion set estado = 'inactivo' where id = $1", [
      persona(c, 0).id,
    ]);
    assert.deepEqual(await totales(c.g, c.aviso), [3, 3], "inactiva");
    await bloquear(db, persona(c, 1).cuenta, persona(c, 1).id);
    assert.deepEqual(await totales(c.g, c.aviso), [2, 2], "bloqueo");
    await db.query("update empleo.bloqueo set estado = 'inactivo' where cuenta_id = $1", [
      persona(c, 1).cuenta,
    ]);
    assert.deepEqual(await totales(c.g, c.aviso), [3, 3], "desbloqueo");
    await enNegocio(db, c.g, () =>
      db.query("select empleo.cerrar_aviso($1, $2, 'termino', 'publicado')", [op(), c.aviso]),
    );
    assert.deepEqual(await totales(c.g, c.aviso), [3, 3], "cerrado");
    // Lo que ya se lee cerrado no se retira: sale de su lista, con quitada_en.
    await enPersona(db, persona(c, 2).cuenta, () =>
      db.query("select empleo.retirar_postulacion($1, $2, 'aviso_cerrado')", [
        op(),
        persona(c, 2).id,
      ]),
    );
    const { rows } = await db.query<{ q: boolean }>(
      "select quitada_en is not null as q from empleo.postulacion where id = $1",
      [persona(c, 2).id],
    );
    assert.isTrue(rows[0]?.q, "control: la quitó de su lista");
    assert.deepEqual(await totales(c.g, c.aviso), [2, 2], "quitada");
  });

  it("RF-TAL-39: cerrado o vencido, quienes postularon siguen contando: la lista los sigue mostrando", async () => {
    const c = await conPostulaciones(2);
    await db.query(
      `update empleo.aviso_publicado set publicado_en = now() - interval '40 days', vence_en = now() - interval '1 day'
         where id = $1`,
      [c.aviso],
    );
    assert.deepEqual(await totales(c.g, c.aviso), [2, 2]);
  });
});

describe("RF-TAL-39 y RF-TAL-18: quién ve los números", () => {
  const conRol = async (g: Negocio, rol: string, local: string | null) => {
    const cuenta = await cuentaDePrueba(db);
    const m = crypto.randomUUID();
    await db.query(
      "insert into identidad.membresia (tenant_id, id, cuenta_id) values ($1, $2, $3)",
      [g.negocio, m, cuenta],
    );
    await db.query(
      "insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo, establecimiento_id) values ($1, gen_random_uuid(), $2, $3, $4)",
      [g.negocio, m, rol, local],
    );
    return cuenta;
  };

  it("RF-TAL-39: la encargada de un local ve los de su local y no los de otro, ni pasando su aviso", async () => {
    const c = await conPostulaciones(2);
    const otro = crypto.randomUUID();
    await db.query(
      `insert into nucleo.establecimiento (tenant_id, id, empresa_id, nombre, direccion, distrito, zona_horaria)
         select tenant_id, $2, empresa_id, 'Segundo local', 'Calle 2', 'Distrito 2', 'UTC'
         from nucleo.establecimiento where tenant_id = $1 and id = $3`,
      [c.g.negocio, otro, c.g.local],
    );
    const avisoDelOtro = await avisoVisible(db, { ...c.g, local: otro }, t);
    await postularComo(db, await personaConPerfil(db), avisoDelOtro);
    const encargada = await conRol(c.g, "encargado", otro);
    assert.deepEqual(await numeros(c.g, [c.aviso, avisoDelOtro], encargada), [
      { aviso_id: avisoDelOtro, esperan_respuesta: 1, le_escribieron: 0, postularon: 1 },
    ]);
    assert.lengthOf(await numeros(c.g, [c.aviso, avisoDelOtro]), 2, "la dueña ve los dos");
  });

  it("RF-TAL-39: quien solo publica no recibe ningún número, y el vendedor tampoco", async () => {
    const c = await conPostulaciones(1);
    // Ningún rol de fábrica publica sin revisar: este es de la prueba.
    await db.exec(`insert into identidad.rol (codigo, clave_de_texto, orden) values ('solo_publica', 'prueba', 90) on conflict do nothing;
      insert into identidad.permiso_de_rol (rol_codigo, permiso_codigo) values ('solo_publica', 'talento.publicar_avisos') on conflict do nothing;`);
    assert.deepEqual(await numeros(c.g, [c.aviso], await conRol(c.g, "solo_publica", null)), []);
    assert.deepEqual(await numeros(c.g, [c.aviso], await integrante(db, c.g, "vendedor")), []);
  });

  it("RF-TAL-39 y RF-TAL-18: a quien suspenden o le quitan su rol, los números no le llegan más", async () => {
    const c = await conPostulaciones(1);
    // La suspenden con el negocio ya abierto: el permiso se mira al contar, no solo al entrar.
    const alCortar = async (cortar: string) => {
      const cuenta = await conRol(c.g, "encargado", c.g.local);
      assert.deepEqual(await de(c.g, c.aviso, cuenta), [1, 0], "control");
      return enNegocio(
        db,
        c.g,
        async () => {
          await db.exec("reset role");
          await db.query(cortar, [c.g.negocio, cuenta]);
          await comoRol(db, "coddvisor_app");
          return (await db.query(CONTAR, [[c.aviso]])).rows;
        },
        cuenta,
      );
    };
    assert.deepEqual(
      await alCortar(
        "update identidad.membresia set situacion = 'suspendida' where tenant_id = $1 and cuenta_id = $2",
      ),
      [],
    );
    assert.deepEqual(
      await alCortar(
        `update identidad.asignacion set estado = 'inactivo' where tenant_id = $1
           and membresia_id = (select id from identidad.membresia where tenant_id = $1 and cuenta_id = $2)`,
      ),
      [],
    );
  });

  it("RF-TAL-39 y RNF-SEG-01: el aviso de otro negocio, uno que no existe y uno vacío no devuelven nada", async () => {
    const c = await conPostulaciones(1);
    const ajeno = await conPostulaciones(1);
    assert.deepEqual(await numeros(c.g, [ajeno.aviso, crypto.randomUUID()]), []);
    assert.deepEqual(await numeros(c.g, []), []);
    const nulo = await enNegocio(db, c.g, async () => (await db.query(CONTAR, [null])).rows);
    assert.deepEqual(nulo, []);
  });

  it("RF-TAL-39: un aviso pedido dos veces llega una sola vez; más de 200 distintos se rechazan", async () => {
    const c = await conPostulaciones(1);
    assert.lengthOf(await numeros(c.g, [c.aviso, c.aviso]), 1);
    const muchos = Array.from({ length: 200 }, op);
    await enNegocio(db, c.g, async () => {
      assert.isNull(await codigoDeError(db, CONTAR, [muchos]));
      assert.strictEqual(await codigoDeError(db, CONTAR, [[...muchos, op()]]), "22023");
    });
  });

  it("RF-TAL-39: sin un negocio abierto no cuenta, y no deja la puerta abierta al salir", async () => {
    const c = await conPostulaciones(1);
    const sinNegocio = await enTransaccion(db, async () => {
      await comoRol(db, "coddvisor_app");
      return codigoDeError(db, CONTAR, [[c.aviso]]);
    });
    assert.strictEqual(sinNegocio, "CV042");
    const despues = await enNegocio(db, c.g, async () => {
      await db.query(CONTAR, [[c.aviso]]);
      const leidas = (await db.query("select 1 from empleo.postulacion")).rows.length;
      const [p] = (
        await db.query<{ puerta: string | null }>(
          "select current_setting('coddvisor.puerta', true) as puerta",
        )
      ).rows;
      return { leidas, puerta: p?.puerta };
    });
    assert.deepEqual(despues, { leidas: 0, puerta: "" }, "la puerta sigue abierta al salir");
  });
});

// RF-TAL-65 (R58, T1 a T5): cómo responde el negocio. Qué cuenta y qué no, desde cuántas personas, en qué ventana y
// cuándo es «Responde rápido». El trabajo corre como la cola; lo del negocio y lo de la persona, por sus puertas.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { aplicarMigraciones, migracionesDe } from "../publico.ts";
import {
  baseMigrada,
  baseVacia,
  codigoDeError,
  crearMigrador,
  enTransaccion,
  MIGRADOR,
} from "./apoyo.ts";
import {
  alasHoras,
  atrasar,
  conHistoria,
  daElToque,
  deAyer,
  guardada,
  medir,
  postulante,
  unaVuelta,
} from "./respuesta.ts";
import { conPlan } from "./salida.ts";
import {
  avisoVisible,
  bloquear,
  type Equipo,
  enNegocio,
  enPersona,
  equipo,
  leer,
  type Negocio,
  negocioNuevo,
  responder,
  retirarAviso,
  retirarse,
  rucConsultado,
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
const conAviso = async (): Promise<[Negocio, string]> => {
  const g = await negocioNuevo(db);
  await conPlan(db, g);
  return [g, await avisoVisible(db, g, t)];
};
const cerrar = (g: Negocio, aviso: string) =>
  enNegocio(db, g, () =>
    db.query("select empleo.cerrar_aviso($1, $2, 'termino', 'publicado')", [op(), aviso]),
  );
const POLITICA = `insert into empleo.politica (id, pais_codigo, clave, vigente_desde, valor, fuente)
       values (gen_random_uuid(), 'XA', $1, $2::date, $3, 'prueba')`;

describe("RF-TAL-65: los cinco datos con fecha", () => {
  it("RF-TAL-65: de fábrica son 5 personas, 90 y 365 días, 80% y 3 días", async () => {
    const r = await db.query<{ clave: string; valor: number }>(
      "select clave, valor from empleo.politica where clave like 'talento.respuesta_%' order by clave",
    );
    assert.deepStrictEqual(Object.fromEntries(r.rows.map((f) => [f.clave, f.valor])), {
      "talento.respuesta_dias_largos": 365,
      "talento.respuesta_dias_recientes": 90,
      "talento.respuesta_personas_minimas": 5,
      "talento.respuesta_rapida_dias": 3,
      "talento.respuesta_rapida_porcentaje": 80,
    });
  });

  it("RF-TAL-65: un porcentaje de 101 o un mínimo de 0 no se guarda", async () => {
    for (const [clave, valor] of [
      ["talento.respuesta_rapida_porcentaje", 101],
      ["talento.respuesta_rapida_porcentaje", 0],
      ["talento.respuesta_personas_minimas", 0],
      ["talento.respuesta_dias_recientes", 0],
      ["talento.respuesta_dias_largos", 0],
      ["talento.respuesta_rapida_dias", 0],
    ] as const)
      assert.strictEqual(
        await enTransaccion(db, () => codigoDeError(db, POLITICA, [clave, "2030-01-01", valor])),
        "23514",
        clave,
      );
  });

  it("RF-TAL-65 y RF-TAL-20: la ventana larga termina antes de que se vacíe lo que cuenta", async () => {
    const r = await db.query<{ larga: number; reciente: number; vaciado: number }>(
      `select empleo.politica_de_hoy('PE', 'talento.respuesta_dias_largos') as larga,
              empleo.politica_de_hoy('PE', 'talento.respuesta_dias_recientes') as reciente,
              empleo.politica_de_hoy('PE', 'talento.dias_para_anonimizar_postulacion') as vaciado`,
    );
    const { larga, reciente, vaciado } = r.rows[0] as (typeof r.rows)[number];
    assert.isBelow(larga, vaciado);
    assert.isBelow(reciente, larga);
  });
});

describe("RF-TAL-65 y RF-TAL-20: la ventana y el vaciado", () => {
  it("RF-TAL-65: una ventana larga que llega al plazo de vaciado no se guarda", async () => {
    for (const [valor, error] of [
      [729, null],
      [730, "23514"],
      [3650, "23514"],
    ] as const)
      assert.strictEqual(
        await enTransaccion(db, () =>
          codigoDeError(db, POLITICA, ["talento.respuesta_dias_largos", "2030-01-01", valor]),
        ),
        error,
        String(valor),
      );
  });
});

describe("RF-TAL-65: la cifra", () => {
  it("RF-TAL-65: 14 de 15 respondidas a los 2 días dan 93%, 2 días y rápida", async () => {
    const [g, aviso] = await conAviso();
    await conHistoria(db, g, aviso, { respondidas: 14, sinRespuesta: 1 });
    assert.deepStrictEqual(await medir(db, g), [93, 2, true]);
  }, 60_000);

  it("RF-TAL-65: 5 respondidas y 35 que terminaron con el aviso cerrado dan 12%", async () => {
    const [g, aviso] = await conAviso();
    const ids: string[] = [];
    for (let i = 0; i < 40; i++) ids.push((await postulante(db, aviso)).id);
    for (const id of ids.slice(0, 5)) await daElToque(db, g, id);
    await cerrar(g, aviso);
    for (const id of ids) await atrasar(db, id, 20 * 24);
    assert.strictEqual((await medir(db, g))?.[0], 12);
  }, 120_000);

  it("RF-TAL-65: mientras no se cumplen sus días, ninguna cuenta, tampoco la respondida", async () => {
    const [g, aviso] = await conAviso();
    await conHistoria(db, g, aviso, { respondidas: 6, sinRespuesta: 6, haceDias: 8 });
    assert.isUndefined(await medir(db, g));
  }, 60_000);

  it("RF-TAL-65: nadie respondido da 0%, sin días y sin etiqueta", async () => {
    const [g, aviso] = await conAviso();
    await conHistoria(db, g, aviso, { sinRespuesta: 5 });
    assert.deepStrictEqual(await medir(db, g), [0, null, false]);
  });

  it("RF-TAL-65: un minuto antes de cumplirse los días cuenta; un minuto después, no", async () => {
    const [g, aviso] = await conAviso();
    const e = await conHistoria(db, g, aviso, { respondidas: 5 });
    await alasHoras(db, e[0]?.id as string, 240, -1);
    assert.strictEqual((await medir(db, g))?.[0], 100);
    await alasHoras(db, e[0]?.id as string, 240, 1);
    assert.strictEqual((await medir(db, g))?.[0], 80);
  });

  it("RF-TAL-65: con Me interesa y después Esta vez no, vale la fecha de la primera", async () => {
    const [g, aviso] = await conAviso();
    for (let i = 0; i < 5; i++) {
      const e = await postulante(db, aviso);
      await daElToque(db, g, e.id, "me_interesa");
      await alasHoras(db, e.id, 24);
      await daElToque(db, g, e.id, "para_la_proxima");
      await db.query(
        `update empleo.postulacion_evento v set ocurrido_en = p.enviada_en + interval '9 days'
           from empleo.postulacion p where p.id = v.postulacion_id and v.postulacion_id = $1 and v.hacia = 'para_la_proxima'`,
        [e.id],
      );
      await atrasar(db, e.id, 20 * 24);
    }
    assert.deepStrictEqual(await medir(db, g), [100, 1, true]);
  });

  it("RF-TAL-65: Esta vez no también es una respuesta", async () => {
    const [g, aviso] = await conAviso();
    for (let i = 0; i < 5; i++) {
      const e = await postulante(db, aviso);
      await enNegocio(db, g, async () => {
        await leer(db, [e.id]);
        await responder(db, e.id, "esta_vez_no", "otra_persona");
      });
      await atrasar(db, e.id, 20 * 24);
    }
    assert.strictEqual((await medir(db, g))?.[0], 100);
  });

  it("RF-TAL-65: rápida desde 80% y hasta 3 días; con 79% o con 4 días, no", async () => {
    const [g, aviso] = await conAviso();
    const e = await conHistoria(db, g, aviso, { respondidas: 4, horas: 72, sinRespuesta: 1 });
    assert.deepStrictEqual(await medir(db, g), [80, 3, true]);
    for (const x of e.slice(0, 4)) await alasHoras(db, x.id, 96);
    assert.deepStrictEqual(await medir(db, g), [80, 4, false]);
    for (const x of e.slice(0, 4)) await alasHoras(db, x.id, 24);
    await conHistoria(db, g, aviso, { respondidas: 7, horas: 24, sinRespuesta: 2 });
    // 11 de 14 son 78,5.
    assert.deepStrictEqual(await medir(db, g), [78, 1, false]);
  }, 60_000);
});

describe("RF-TAL-65: quién no cuenta", () => {
  /** Cinco sin respuesta de base; una más que sale como se le diga. Devuelve el total que quedó contado. */
  async function conUnaQueSale(
    salir: (g: Negocio, aviso: string, e: { cuenta: string; id: string }) => Promise<unknown>,
  ) {
    const [g, aviso] = await conAviso();
    await conHistoria(db, g, aviso, { respondidas: 5 });
    const e = await postulante(db, aviso);
    await salir(g, aviso, e);
    return { g, cifra: async () => (await medir(db, g))?.[0], e };
  }

  for (const [como, seVa] of [
    ["retirarse", retirarse],
    ["bloquear", bloquear],
  ] as const) {
    it(`RF-TAL-65: ${como} sin respuesta y antes de sus días no cuenta`, async () => {
      const c = await conUnaQueSale(async (_g, _a, e) => {
        await seVa(db, e.cuenta, e.id);
        await atrasar(db, e.id, 20 * 24);
      });
      assert.strictEqual(await c.cifra(), 100);
    });

    it(`RF-TAL-65: ${como} después de cumplidos sus días cuenta como sin respuesta`, async () => {
      const c = await conUnaQueSale(async (_g, _a, e) => {
        await atrasar(db, e.id, 11 * 24);
        await seVa(db, e.cuenta, e.id);
      });
      assert.strictEqual(await c.cifra(), 83);
    });

    it(`RF-TAL-65: ${como} después de recibir respuesta sigue contando como respondida`, async () => {
      const [g, aviso] = await conAviso();
      await conHistoria(db, g, aviso, { respondidas: 4 });
      const e = await postulante(db, aviso);
      await daElToque(db, g, e.id);
      await seVa(db, e.cuenta, e.id);
      await atrasar(db, e.id, 20 * 24);
      assert.strictEqual((await medir(db, g))?.[0], 100);
    });

    it(`RF-TAL-65: ${como} después de que el aviso se cerró cuenta como sin respuesta`, async () => {
      const c = await conUnaQueSale(async (g, aviso, e) => {
        await cerrar(g, aviso);
        await seVa(db, e.cuenta, e.id);
        await atrasar(db, e.id, 20 * 24);
      });
      assert.strictEqual(await c.cifra(), 83);
    });
  }

  // Revisión adversaria del 30-dic-2026: bloquear no dejaba escrito que el aviso ya había terminado.
  for (const [como, terminar] of [
    ["venció", "publicado_en = now() - interval '40 days', vence_en = now() - interval '2 days'"],
    [
      "pasó su plazo para corregir",
      "publicado_en = now() - interval '20 days', corregir_hasta = now() - interval '2 days'",
    ],
  ] as const)
    it(`RF-TAL-65 y RF-TAL-13: si el aviso ${como} y se renueva, retirarse y bloquear dan la misma cifra`, async () => {
      const cifras: unknown[] = [];
      for (const seVa of [retirarse, bloquear]) {
        const [g, aviso] = await conAviso();
        await conHistoria(db, g, aviso, { respondidas: 5 });
        const e = await postulante(db, aviso);
        await atrasar(db, e.id, 5 * 24);
        if (como !== "venció")
          await enNegocio(db, g, () =>
            db.query("select empleo.cerrar_aviso($1, $2, 'corregir', 'publicado')", [op(), aviso]),
          );
        else await db.query(`update empleo.aviso set ${terminar} where id = $1`, [aviso]);
        await db.query(`update empleo.aviso_publicado set ${terminar} where id = $1`, [aviso]);
        await seVa(db, e.cuenta, e.id);
        await enNegocio(db, g, () =>
          db.query(
            "select empleo.publicar_aviso($1, $2, (select situacion from empleo.aviso where id = $2))",
            [op(), aviso],
          ),
        );
        await atrasar(db, e.id, 15 * 24);
        cifras.push((await medir(db, g))?.[0]);
      }
      assert.deepStrictEqual(cifras, [83, 83]);
    }, 60_000);

  it("RF-TAL-65: un paso de antes de enviarla, de una vez anterior, no vale como respuesta", async () => {
    const [g, aviso] = await conAviso();
    const [e] = await conHistoria(db, g, aviso, { respondidas: 5 });
    await alasHoras(db, e?.id as string, -48);
    assert.strictEqual((await medir(db, g))?.[0], 80);
  });

  it("RF-TAL-65: a quien pidió que la olviden no se la cuenta, ni respondida", async () => {
    const [g, aviso] = await conAviso();
    const e = await conHistoria(db, g, aviso, { respondidas: 5 });
    assert.strictEqual((await medir(db, g))?.[0], 100);
    await enPersona(db, e[0]?.cuenta as string, () =>
      db.query("select empleo.olvidar_persona($1)", [op()]),
    );
    // Quedan 4: ya no hay cifra, y la guardada se vacía.
    assert.isUndefined(await medir(db, g));
    assert.deepInclude(await guardada(db, g), { porcentaje: null, dias: null, es_rapida: false });
  });

  it("RF-TAL-65: una persona del propio negocio no cuenta, tampoco suspendida", async () => {
    const [g, aviso] = await conAviso();
    await conHistoria(db, g, aviso, { sinRespuesta: 5 });
    const suyas = await conHistoria(db, g, aviso, { respondidas: 2 });
    assert.strictEqual((await medir(db, g))?.[0], 28);
    for (const [i, situacion] of ["activa", "suspendida"].entries())
      await db.query(
        `insert into control.membresia_de_cuenta (negocio_id, membresia_id, cuenta_id, situacion_de_la_membresia, estado_de_la_membresia)
           values ($1, gen_random_uuid(), $2, $3, 'activo')`,
        [g.negocio, suyas[i]?.cuenta, situacion],
      );
    assert.strictEqual((await medir(db, g))?.[0], 0);
  });

  it("RF-TAL-65 y RF-TAL-17: lo que el equipo retiró antes de sus días no cuenta; lo que ya se había cumplido, sí", async () => {
    const [g, aviso] = await conAviso();
    await conHistoria(db, g, aviso, { respondidas: 5 });
    const [cumplida] = await conHistoria(db, g, aviso, { sinRespuesta: 1 });
    const enEspera = await postulante(db, aviso);
    await retirarAviso(db, t, aviso);
    // El retiro queda a mitad de los días de la que esperaba.
    await atrasar(db, enEspera.id, 5 * 24);
    await db.query(
      "update empleo.postulacion set vence_en = date_trunc('day', now() at time zone 'UTC') at time zone 'UTC' - interval '1 minute' where id = $1",
      [enEspera.id],
    );
    await db.exec("alter table control.revision_del_equipo disable trigger all");
    await db.query(
      "update control.revision_del_equipo set resuelto_en = now() - interval '3 days' where aviso_id = $1 and situacion = 'retirada_por_el_equipo'",
      [aviso],
    );
    await db.exec("alter table control.revision_del_equipo enable trigger all");
    assert.isDefined(cumplida);
    // 5 de 6: la cumplida cuenta y la que esperaba no.
    assert.strictEqual((await medir(db, g))?.[0], 83);
  });

  it("RF-TAL-65 y RF-TAL-17: lo enviado después de que el aviso retirado volvió sí cuenta", async () => {
    const [g, aviso] = await conAviso();
    await conHistoria(db, g, aviso, { respondidas: 5 });
    await retirarAviso(db, t, aviso);
    await volverAPublicar(db, g, t, aviso);
    const e = await postulante(db, aviso);
    await atrasar(db, e.id, 20 * 24);
    // El retiro, de antes de sus días, es de la versión anterior.
    await db.exec("alter table control.revision_del_equipo disable trigger all");
    await db.query(
      "update control.revision_del_equipo set resuelto_en = now() - interval '18 days' where aviso_id = $1 and situacion = 'retirada_por_el_equipo'",
      [aviso],
    );
    await db.exec("alter table control.revision_del_equipo enable trigger all");
    assert.strictEqual((await medir(db, g))?.[0], 83);
  });

  it("RF-TAL-65 y RF-TAL-04: con el aviso pausado por el RUC, la respuesta a tiempo cuenta", async () => {
    const [g, aviso] = await conAviso();
    const e = [];
    for (let i = 0; i < 5; i++) e.push(await postulante(db, aviso));
    await enNegocio(db, g, () =>
      db.query(
        "select empleo.anotar_verificacion((select x.identificador_tributario from nucleo.empresa x where x.tenant_id = nucleo.tenant_actual()), 'no_habido', false, 'prueba', clock_timestamp())",
      ),
    );
    for (const x of e) {
      await daElToque(db, g, x.id);
      await atrasar(db, x.id, 20 * 24);
    }
    assert.strictEqual((await medir(db, g))?.[0], 100);
  });
});

describe("RF-TAL-65: el mínimo y las dos ventanas", () => {
  it("RF-TAL-65: 4 personas con 9 postulaciones no dan cifra; con una quinta, sí", async () => {
    const [g, uno] = await conAviso();
    const dos = await avisoVisible(db, g, t);
    const tres = await avisoVisible(db, g, t);
    const personas = await conHistoria(db, g, uno, { respondidas: 4 });
    for (const [i, aviso] of [dos, dos, dos, dos, tres].entries()) {
      const e = await postulante(db, aviso, personas[i % 4]?.cuenta);
      await atrasar(db, e.id, 20 * 24);
    }
    assert.isUndefined(await medir(db, g));
    await conHistoria(db, g, uno, { respondidas: 1 });
    // El porcentaje es sobre postulaciones: 5 de 10.
    assert.strictEqual((await medir(db, g))?.[0], 50);
  }, 60_000);

  it("RF-TAL-65: con menos de 5 en los últimos 90 días mira 365, y con 5 ya no mira lo viejo", async () => {
    const [g, aviso] = await conAviso();
    await conHistoria(db, g, aviso, { sinRespuesta: 3, haceDias: 200 });
    await conHistoria(db, g, aviso, { respondidas: 4 });
    assert.strictEqual((await medir(db, g))?.[0], 57);
    await conHistoria(db, g, aviso, { respondidas: 1 });
    assert.strictEqual((await medir(db, g))?.[0], 100);
  }, 60_000);

  it("RF-TAL-65: lo de hace más de 365 días no cuenta", async () => {
    const [g, aviso] = await conAviso();
    await conHistoria(db, g, aviso, { sinRespuesta: 5, haceDias: 400 });
    assert.isUndefined(await medir(db, g));
  });

  it("RF-TAL-65: un mínimo que cambia desde mañana no cambia la cifra de hoy; uno de hoy, sí", async () => {
    const [g, aviso] = await conAviso();
    await conHistoria(db, g, aviso, { respondidas: 5 });
    await conPoliticaDePrueba(async () => {
      await db.query(POLITICA, ["talento.respuesta_personas_minimas", "2999-01-01", 6]);
      assert.strictEqual((await medir(db, g))?.[0], 100);
    });
    const hoy = (await db.query<{ d: string }>("select current_date::text as d")).rows[0]?.d;
    await conPoliticaDePrueba(async () => {
      await db.query(POLITICA, ["talento.respuesta_personas_minimas", hoy, 6]);
      assert.isUndefined(await medir(db, g));
    });
  });

  /** Prueba con una política que después se apaga: el trabajo abre su propia transacción. */
  async function conPoliticaDePrueba(fn: () => Promise<void>) {
    try {
      await fn();
    } finally {
      await db.query("update empleo.politica set estado = 'eliminado' where fuente = 'prueba'");
    }
  }
});

describe("RF-TAL-65: el trabajo", () => {
  it("RF-TAL-65: repetido el mismo día no cambia nada, y al día siguiente sí", async () => {
    const [g, aviso] = await conAviso();
    await conHistoria(db, g, aviso, { respondidas: 5 });
    await medir(db, g);
    const fila = async () =>
      (
        await db.query("select * from control.respuesta_del_negocio where negocio_id = $1", [
          g.negocio,
        ])
      ).rows;
    const antes = await fila();
    assert.lengthOf(antes, 1);
    await conHistoria(db, g, aviso, { sinRespuesta: 5 });
    await unaVuelta(db);
    assert.deepStrictEqual(await fila(), antes);
    await deAyer(db, g);
    await unaVuelta(db);
    assert.strictEqual((await guardada(db, g))?.porcentaje, 50);
  }, 60_000);

  it("RF-TAL-65: por tandas, desde su cursor, llega a todos los negocios y termina", async () => {
    const negocios: Negocio[] = [];
    for (let i = 0; i < 3; i++) {
      const [g, aviso] = await conAviso();
      await conHistoria(db, g, aviso, { respondidas: 5 });
      negocios.push(g);
    }
    let cursor: string | null = null;
    let vueltas = 0;
    do {
      ({ cursor } = await unaVuelta(db, 2, cursor));
      vueltas += 1;
      assert.isBelow(vueltas, 200, "no termina");
    } while (cursor);
    for (const g of negocios) assert.strictEqual((await guardada(db, g))?.porcentaje, 100);
  }, 60_000);

  it("RF-TAL-65: un negocio que nunca llegó al mínimo no deja una fila", async () => {
    const [g, aviso] = await conAviso();
    await conHistoria(db, g, aviso, { respondidas: 2 });
    await unaVuelta(db);
    assert.isUndefined(await guardada(db, g));
  });

  it("RF-TAL-65: solo corre como trabajo y sin negocio abierto", async () => {
    assert.strictEqual(
      await enTransaccion(db, () =>
        codigoDeError(db, "select empleo.trabajo_medir_respuestas(10, null)"),
      ),
      "CV083",
    );
    const [g] = await conAviso();
    assert.strictEqual(
      await enNegocio(db, g, () =>
        codigoDeError(db, "select empleo.trabajo_medir_respuestas(10, null)"),
      ),
      "42501",
    );
  });

  it("RF-TAL-65 y BD-05: la aplicación no lee la tabla", async () => {
    const [g] = await conAviso();
    assert.strictEqual(
      await enNegocio(db, g, () =>
        codigoDeError(db, "select * from control.respuesta_del_negocio"),
      ),
      "42501",
    );
  });

  it("RF-TAL-65 y RF-TAL-16: al borrar la dirección del negocio su cifra se vacía y lo de antes no vuelve a contar", async () => {
    const [g, aviso] = await conAviso();
    await conHistoria(db, g, aviso, { respondidas: 5 });
    assert.strictEqual((await medir(db, g))?.[0], 100);
    await rucConsultado(db, g, true);
    await enPersona(db, g.cuenta, () => db.query("select empleo.olvidar_persona($1)", [op()]));
    await enNegocio(db, g, () => db.query("select identidad.olvidar_locales($1)", [op()]));
    assert.deepInclude(await guardada(db, g), { porcentaje: null, dias: null, es_rapida: false });
    assert.isUndefined(await medir(db, g));
  });

  it("RF-TAL-16: borrar la dirección no deja en esa fila la cuenta que pidió que la olviden", async () => {
    const [g] = await conAviso();
    await enPersona(db, g.cuenta, () => db.query("select empleo.olvidar_persona($1)", [op()]));
    await enNegocio(db, g, () => db.query("select identidad.olvidar_locales($1)", [op()]));
    const r = await db.query(
      "select creado_por, actualizado_por from control.respuesta_del_negocio where negocio_id = $1",
      [g.negocio],
    );
    assert.deepStrictEqual(r.rows, [{ creado_por: null, actualizado_por: null }]);
  });
});

describe("RF-TAL-65 y RF-TAL-16: al migrar", () => {
  it("RF-TAL-16: una dirección borrada antes de que existiera la cifra tampoco vuelve a contar", async () => {
    const todas = await migracionesDe("talento-comunidad");
    const desde = todas.findIndex((m) => m.nombre.endsWith("_con_que_se_mide_la_respuesta.sql"));
    assert.isAbove(desde, 0);
    const vieja = await baseVacia();
    try {
      await crearMigrador(vieja);
      await aplicarMigraciones((q) => vieja.exec(q), todas.slice(0, desde), MIGRADOR);
      await sembrarTalento(vieja);
      const equipoViejo = await equipo(vieja);
      const g = await negocioNuevo(vieja);
      await conPlan(vieja, g);
      const aviso = await avisoVisible(vieja, g, equipoViejo);
      await conHistoria(vieja, g, aviso, { respondidas: 5 });
      await enPersona(vieja, g.cuenta, () =>
        vieja.query("select empleo.olvidar_persona($1)", [op()]),
      );
      await enNegocio(vieja, g, () => vieja.query("select identidad.olvidar_locales($1)", [op()]));
      await aplicarMigraciones((q) => vieja.exec(q), todas.slice(desde), MIGRADOR);
      await unaVuelta(vieja);
      assert.isNull((await guardada(vieja, g))?.porcentaje);
    } finally {
      await vieja.close();
    }
  }, 180_000);
});

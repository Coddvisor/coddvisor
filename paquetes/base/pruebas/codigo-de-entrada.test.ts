// R47 de Talento, T7 a T12 (RF-TAL-55, RNF-PRI-06): entrar con el correo y un
// código, en la base. La tabla guarda huellas y nunca el correo, el código ni la
// dirección de internet; las puertas piden, comprueban y resuelven un código, y lo
// que ya no hace falta se vacía. Los números salen de identidad.regla. Las carreras
// de verdad están en aplicaciones/servidor/pruebas/carreras/codigos-a-la-vez.test.ts.
import { createHash, createHmac } from "node:crypto";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, cuentaDePrueba, enTransaccion } from "./apoyo.ts";
import { enPersona, negocioNuevo, personaConPerfil, sembrarTalento } from "./talento.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
});
afterAll(async () => {
  await db.close();
});

const sha = (t: string) => createHash("sha256").update(t).digest("hex");
const correoNuevo = () => `rosa-${crypto.randomUUID()}@example.com`;
const conexionNueva = () => sha(crypto.randomUUID());
const LLAVE_DEL_CODIGO = crypto.randomUUID();
/** El resumen de un código como lo hace el servidor: con su llave y el id de la fila. */
const resumenDe = (id: string, codigo: string) =>
  createHmac("sha256", LLAVE_DEL_CODIGO).update(`${id}|${codigo}`).digest("hex");
const BIEN = "482913";
const MAL = "111111";

/** Una sola fila, como el dueño de la base. */
const una = async <T>(sql: string, p: unknown[] = []) => (await db.query<T>(sql, p)).rows[0] as T;

/** Las columnas de la tabla, con su comentario. */
const columnas = async () =>
  (
    await db.query<{ c: string; dice: string }>(
      `select a.attname as c, coalesce(col_description(a.attrelid, a.attnum), '') as dice
         from pg_attribute a where a.attrelid = 'control.codigo_de_entrada'::regclass
          and a.attnum > 0 and not a.attisdropped order by a.attname`,
    )
  ).rows;

describe("RF-TAL-55, RNF-PRI-06: lo que guarda un código", () => {
  it("RF-TAL-55: no tiene dónde guardar el correo, el código ni la dirección", async () => {
    assert.deepEqual(
      (await columnas()).map((x) => x.c),
      [
        "acertado_en",
        "acertado_vence_en",
        "actualizado_en",
        "actualizado_por",
        "creado_en",
        "creado_por",
        "entrada_op_id",
        "envio",
        "estado",
        "huella_de_la_conexion",
        "huella_del_correo",
        "id",
        "intentos_fallidos",
        "op_id",
        "para",
        "pedido_en",
        "resumen_del_codigo",
        "sesion_id",
        "situacion",
        "ultimo_error_op_id",
        "vaciado_en",
        "vence_en",
        "version",
      ],
    );
    // Donde va una huella no entra otra cosa.
    const id = crypto.randomUUID();
    const valores = {
      correo: sha("correo"),
      conexion: sha("conexion"),
      codigo: resumenDe(id, BIEN),
    };
    const anotar = (v: typeof valores) =>
      codigoDeError(
        db,
        `insert into control.codigo_de_entrada (id, op_id, huella_del_correo, huella_de_la_conexion, resumen_del_codigo, pedido_en, vence_en)
          values ($1, gen_random_uuid(), $2, $3, $4, now(), now() + interval '10 minutes')`,
        [id, v.correo, v.conexion, v.codigo],
      );
    await enTransaccion(db, async () => {
      assert.equal(await anotar({ ...valores, correo: "rosa@example.com" }), "23514");
      assert.equal(await anotar({ ...valores, conexion: "190.12.34.56" }), "23514");
      assert.equal(await anotar({ ...valores, codigo: BIEN }), "23514");
      assert.isNull(await anotar(valores));
    });
  });

  it("RNF-PRI-06: las dos huellas y el resumen están marcados", async () => {
    const marcas = Object.fromEntries((await columnas()).map((x) => [x.c, x.dice]));
    assert.match(marcas.huella_del_correo ?? "", /^\[personal\]/);
    assert.match(marcas.huella_de_la_conexion ?? "", /^\[personal\]/);
    assert.match(marcas.resumen_del_codigo ?? "", /^\[sensible\]/);
  });

  it("RF-TAL-55: la aplicación no la lee ni la escribe, y Better Auth y los trabajos tampoco", async () => {
    for (const rol of ["coddvisor_app", "coddvisor_autenticacion", "coddvisor_trabajos"])
      await enTransaccion(db, async () => {
        await db.exec(`set local role ${rol}`);
        for (const sql of [
          "select 1 from control.codigo_de_entrada",
          "insert into control.codigo_de_entrada (id) values (gen_random_uuid())",
          "update control.codigo_de_entrada set estado = 'eliminado'",
        ])
          assert.equal(await codigoDeError(db, sql), "42501", `${rol}: ${sql}`);
      });
  });

  it("RF-TAL-55: sus números son datos de identidad.regla", async () => {
    const r = await db.query<{ clave: string; valor: number }>(
      "select clave, valor from identidad.regla where clave like '%codigo%' or clave = 'identidad.minutos_para_decir_el_nombre' order by clave",
    );
    assert.deepEqual(Object.fromEntries(r.rows.map((x) => [x.clave, x.valor])), {
      "identidad.cifras_del_codigo": 6,
      "identidad.codigos_por_conexion_al_dia": 500,
      "identidad.codigos_por_conexion_por_hora": 100,
      "identidad.codigos_por_correo_al_dia": 10,
      "identidad.codigos_por_correo_por_hora": 5,
      "identidad.dias_para_vaciar_un_codigo": 30,
      "identidad.intentos_del_codigo": 5,
      "identidad.minutos_del_codigo": 10,
      "identidad.minutos_para_decir_el_nombre": 10,
      "identidad.segundos_entre_codigos": 60,
    });
  });
});

// --- Las puertas, llamadas como las llama el servidor: con el rol de Better Auth ---

/** Corre fn con el rol de Better Auth, y confirma. */
async function comoElServidor<T>(fn: () => Promise<T>): Promise<T> {
  await db.exec("begin");
  try {
    await db.exec("set local role coddvisor_autenticacion");
    const v = await fn();
    await db.exec("commit");
    return v;
  } catch (e) {
    await db.exec("rollback");
    throw e;
  }
}

interface Pedido {
  resultado: "pedido" | "espera" | "tope";
  id: string;
  repetido?: boolean;
  situacion?: string;
  envio?: string;
  segundos: number;
}
interface QuePido {
  correo?: string;
  conexion?: string;
  anterior?: string | null;
  op?: string;
  codigo?: string;
}

/** Pide un código como el servidor. Sin decir nada más: un correo y una conexión nuevos. */
function pedir(p: QuePido = {}): Promise<Pedido> {
  const id = crypto.randomUUID();
  return comoElServidor(
    async () =>
      (
        await una<{ r: Pedido }>(
          "select identidad.pedir_codigo($1, $2, 'entrar', $3, $4, $5, $6) as r",
          [
            p.op ?? crypto.randomUUID(),
            id,
            p.correo ?? correoNuevo(),
            p.conexion ?? conexionNueva(),
            resumenDe(id, p.codigo ?? BIEN),
            p.anterior ?? null,
          ],
        )
      ).r,
  );
}
const anotarEnvio = (id: string, salio: boolean) =>
  comoElServidor(() => db.query("select identidad.anotar_envio_del_codigo($1, $2)", [id, salio]));

/** Cómo está un código. */
const codigo = (id: string) =>
  una<Record<string, string | number | null>>(
    "select * from control.codigo_de_entrada where id = $1",
    [id],
  );
const cuantos = async () =>
  (await una<{ n: number }>("select count(*)::int as n from control.codigo_de_entrada")).n;

/** Cambia a mano lo que la base no deja cambiar: solo para que en la prueba pase el tiempo. */
async function aMano(id: string, cambio: string): Promise<void> {
  await db.exec("alter table control.codigo_de_entrada disable trigger solo_avanza");
  await db.query(`update control.codigo_de_entrada set ${cambio} where id = $1`, [id]);
  await db.exec("alter table control.codigo_de_entrada enable always trigger solo_avanza");
}
/** Hace como si ese código se hubiera pedido (y acertado) hace tanto más. */
const pasaron = (id: string, cuanto: string) =>
  aMano(
    id,
    `pedido_en = pedido_en - interval '${cuanto}', vence_en = vence_en - interval '${cuanto}',
     acertado_en = acertado_en - interval '${cuanto}', acertado_vence_en = acertado_vence_en - interval '${cuanto}'`,
  );
/** Corre fn con una regla en otro número, y la deja como estaba. */
async function conRegla<T>(clave: string, valor: number, fn: () => Promise<T>): Promise<T> {
  const antes = (
    await una<{ valor: number }>("select valor from identidad.regla where clave = $1", [clave])
  ).valor;
  await db.query("update identidad.regla set valor = $2 where clave = $1", [clave, valor]);
  try {
    return await fn();
  } finally {
    await db.query("update identidad.regla set valor = $2 where clave = $1", [clave, antes]);
  }
}

describe("RF-TAL-55: pedir un código", () => {
  it("RF-TAL-55: queda pendiente, vence a los 10 minutos y dice que se puede pedir otro en 60 segundos", async () => {
    const correo = correoNuevo();
    const r = await pedir({ correo });
    assert.include(r, {
      resultado: "pedido",
      repetido: false,
      situacion: "pendiente",
      segundos: 60,
    });
    const f = await una<{ minutos: number; quien: string | null }>(
      "select extract(epoch from vence_en - pedido_en)::int / 60 as minutos, creado_por as quien from control.codigo_de_entrada where id = $1",
      [r.id],
    );
    assert.deepEqual(f, { minutos: 10, quien: null });
    assert.notInclude(JSON.stringify(await codigo(r.id)), correo);
    assert.notInclude(JSON.stringify(await codigo(r.id)), BIEN);
  });

  it("RF-TAL-55: dos toques son un solo código; el mismo op_id con otro correo, CV051", async () => {
    const op = crypto.randomUUID();
    const correo = correoNuevo();
    const uno = await pedir({ op, correo });
    const dos = await pedir({ op, correo: ` ${correo.toUpperCase()} ` });
    assert.deepEqual(
      { ...dos, repetido: null, segundos: null },
      { ...uno, repetido: null, segundos: null },
    );
    assert.isTrue(dos.repetido);
    await pedir({ op }).then(
      () => assert.fail("aceptó otro correo con el mismo op_id"),
      (e: { code?: string }) => assert.equal(e.code, "CV051"),
    );
  });

  it("RF-TAL-55: pedir otro en el mismo navegador espera un minuto y después anula el anterior", async () => {
    const correo = correoNuevo();
    const uno = await pedir({ correo });
    const muyPronto = await pedir({ correo, anterior: uno.id });
    assert.equal(muyPronto.resultado, "espera");
    assert.isAtLeast(muyPronto.segundos, 1);
    assert.isAtMost(muyPronto.segundos, 60);
    assert.equal((await codigo(uno.id)).situacion, "pendiente");
    await pasaron(uno.id, "61 seconds");
    const dos = await pedir({ correo, anterior: uno.id });
    assert.equal(dos.resultado, "pedido");
    assert.equal((await codigo(uno.id)).situacion, "reemplazado");
    assert.equal((await codigo(dos.id)).situacion, "pendiente");
  });

  it("RF-TAL-55: quien corrige su correo no espera, y el código del correo mal escrito se anula", async () => {
    const mal = await pedir();
    const bien = await pedir({ anterior: mal.id });
    assert.equal(bien.resultado, "pedido");
    assert.equal((await codigo(mal.id)).situacion, "reemplazado");
  });

  it("RF-TAL-55: dos pestañas del mismo navegador que piden otro a la vez: sale uno solo", async () => {
    const correo = correoNuevo();
    const viejo = await pedir({ correo });
    await pasaron(viejo.id, "2 minutes");
    assert.equal((await pedir({ correo, anterior: viejo.id })).resultado, "pedido");
    // La segunda pestaña todavía trae el código viejo.
    const segunda = await pedir({ correo, anterior: viejo.id });
    assert.equal(segunda.resultado, "espera");
    assert.isAtMost(segunda.segundos, 60);
  });

  it("RF-TAL-55: otro navegador que pide para el mismo correo no anula el código de nadie", async () => {
    const correo = correoNuevo();
    const deRosa = await pedir({ correo });
    assert.equal((await pedir({ correo })).resultado, "pedido");
    assert.equal((await codigo(deRosa.id)).situacion, "pendiente");
  });
});

describe("RF-TAL-55: los topes de códigos", () => {
  /** Pide n códigos seguidos con lo mismo, como n navegadores distintos. Devuelve sus ids. */
  async function llenar(n: number, p: QuePido, hace?: string): Promise<string[]> {
    const ids: string[] = [];
    for (let i = 0; i < n; i++) {
      const r = await pedir(p);
      assert.equal(r.resultado, "pedido", `el código ${i + 1} de ${n}`);
      ids.push(r.id);
      if (hace) await pasaron(r.id, hace);
    }
    return ids;
  }
  /** Espera ese tope con cuánto falta, y que no se haya escrito nada. */
  async function topa(p: QuePido, desde: number, hasta: number): Promise<void> {
    const antes = await cuantos();
    const r = await pedir(p);
    assert.equal(r.resultado, "tope");
    assert.isAtLeast(r.segundos, desde);
    assert.isAtMost(r.segundos, hasta);
    assert.equal(await cuantos(), antes, "lo rechazado escribió");
  }

  it("RF-TAL-55: por correo, 5 por hora: el sexto no sale, dice cuánto falta y otro correo sigue pudiendo", async () => {
    const correo = correoNuevo();
    const [primero = ""] = await llenar(5, { correo });
    await pasaron(primero, "20 minutes");
    await topa({ correo }, 40 * 60 - 60, 40 * 60);
    assert.equal((await pedir()).resultado, "pedido");
    // Al cumplirse la hora del primero, se libera su lugar.
    await pasaron(primero, "41 minutes");
    assert.equal((await pedir({ correo })).resultado, "pedido");
  });

  it("RF-TAL-55: por correo, 10 al día", async () => {
    const correo = correoNuevo();
    await llenar(5, { correo }, "5 hours");
    await llenar(5, { correo }, "3 hours");
    await topa({ correo }, 19 * 3600 - 60, 19 * 3600);
  });

  it("RF-TAL-55: por conexión, por hora y por día, con los números de identidad.regla", async () => {
    const conexion = conexionNueva();
    await conRegla("identidad.codigos_por_conexion_por_hora", 3, async () => {
      await llenar(3, { conexion });
      await topa({ conexion }, 3600 - 60, 3600);
      assert.equal((await pedir()).resultado, "pedido", "otra conexión sigue pudiendo");
    });
    const otra = conexionNueva();
    await conRegla("identidad.codigos_por_conexion_al_dia", 3, async () => {
      await llenar(3, { conexion: otra }, "2 hours");
      await topa({ conexion: otra }, 22 * 3600 - 60, 22 * 3600);
    });
    // De fábrica caben los de una conexión compartida.
    assert.equal((await pedir({ conexion })).resultado, "pedido");
  });

  it("RF-TAL-55: cambiar el número cambia el tope", async () => {
    const correo = correoNuevo();
    await llenar(2, { correo });
    await conRegla("identidad.codigos_por_correo_por_hora", 2, () => topa({ correo }, 3500, 3600));
    assert.equal((await pedir({ correo })).resultado, "pedido");
  });

  it("RF-TAL-55: lo rechazado no escribe ni anula el código que ya tenía", async () => {
    const correo = correoNuevo();
    const ids = await llenar(5, { correo });
    const mio = ids[4] as string;
    await pasaron(mio, "2 minutes");
    await topa({ correo, anterior: mio }, 1, 3600);
    assert.equal((await codigo(mio)).situacion, "pendiente");
  });

  it("RF-TAL-55: lo que no salió gasta el de la conexión y no el del correo, y no hace esperar", async () => {
    const correo = correoNuevo();
    const conexion = conexionNueva();
    await conRegla("identidad.codigos_por_correo_por_hora", 1, () =>
      conRegla("identidad.codigos_por_conexion_por_hora", 2, async () => {
        const uno = await pedir({ correo, conexion });
        await anotarEnvio(uno.id, false);
        assert.equal((await codigo(uno.id)).envio, "no_salio");
        const dos = await pedir({ correo, conexion, anterior: uno.id });
        assert.equal(dos.resultado, "pedido", "ni la espera ni el tope del correo lo frenan");
        await anotarEnvio(dos.id, false);
        await topa({ correo, conexion, anterior: dos.id }, 3500, 3600);
      }),
    );
  });

  it("RF-TAL-55: uno del que no se sabe si salió cuenta, y uno que salió no pasa a no haber salido", async () => {
    const correo = correoNuevo();
    await conRegla("identidad.codigos_por_correo_por_hora", 1, async () => {
      const { id } = await pedir({ correo });
      assert.equal((await codigo(id)).envio, "sin_saber");
      await topa({ correo }, 3500, 3600);
      await anotarEnvio(id, true);
      await anotarEnvio(id, false);
      assert.equal((await codigo(id)).envio, "salio");
      await topa({ correo }, 3500, 3600);
    });
  });

  it("RF-TAL-55: la aplicación no pide códigos ni dice si salieron", async () => {
    await enTransaccion(db, async () => {
      await db.exec("set local role coddvisor_app");
      for (const sql of [
        "select identidad.pedir_codigo(gen_random_uuid(), gen_random_uuid(), 'entrar', 'a@example.com', repeat('a', 64), repeat('b', 64), null)",
        "select identidad.anotar_envio_del_codigo(gen_random_uuid(), true)",
        "select identidad.huella_del_correo('a@example.com')",
      ])
        assert.equal(await codigoDeError(db, sql), "42501", sql);
    });
  });
});

interface Respuesta {
  resultado: string;
  quedan?: number;
  segundos?: number;
  cuentaId?: string;
}
/** Comprueba un código como el servidor: con lo que escribió la persona. */
const comprobar = (id: string, escrito: string, op = crypto.randomUUID(), para = "entrar") =>
  comoElServidor(
    async () =>
      (
        await una<{ r: Respuesta }>("select identidad.comprobar_codigo($1, $2, $3, $4) as r", [
          id,
          op,
          para,
          resumenDe(id, escrito),
        ])
      ).r,
  );

describe("RF-TAL-55: comprobar un código", () => {
  it("RF-TAL-55: el correcto queda acertado, con 10 minutos para seguir, y no se estira al repetirlo", async () => {
    const { id } = await pedir();
    assert.deepEqual(await comprobar(id, BIEN), { resultado: "acertado", segundos: 600 });
    assert.equal((await codigo(id)).situacion, "acertado");
    const vence = String((await codigo(id)).acertado_vence_en);
    assert.equal((await comprobar(id, BIEN)).resultado, "acertado");
    assert.equal(String((await codigo(id)).acertado_vence_en), vence);
  });

  it("RF-TAL-55: el que no coincide dice cuántos quedan, y con 5 se agota: ni el correcto lo abre", async () => {
    const { id } = await pedir();
    for (const quedan of [4, 3, 2, 1])
      assert.deepEqual(await comprobar(id, MAL), { resultado: "no_coincide", quedan });
    assert.deepEqual(await comprobar(id, MAL), { resultado: "agotado" });
    assert.deepEqual(await comprobar(id, BIEN), { resultado: "agotado" });
    assert.equal((await codigo(id)).intentos_fallidos, 5);
  });

  it("RF-TAL-55: cuántos intentos deja es un dato", async () => {
    const { id } = await pedir();
    await conRegla("identidad.intentos_del_codigo", 2, async () => {
      assert.deepEqual(await comprobar(id, MAL), { resultado: "no_coincide", quedan: 1 });
      assert.deepEqual(await comprobar(id, MAL), { resultado: "agotado" });
    });
  });

  it("RF-TAL-55: repetir el mismo intento gasta uno, y con una sola operación no se prueban varios códigos", async () => {
    const { id } = await pedir();
    const op = crypto.randomUUID();
    assert.deepEqual(await comprobar(id, MAL, op), { resultado: "no_coincide", quedan: 4 });
    assert.deepEqual(await comprobar(id, MAL, op), { resultado: "no_coincide", quedan: 4 });
    // La misma operación con el código correcto tampoco lo abre: no lo mira.
    assert.deepEqual(await comprobar(id, BIEN, op), { resultado: "no_coincide", quedan: 4 });
    assert.equal((await codigo(id)).intentos_fallidos, 1);
    assert.equal((await comprobar(id, BIEN)).resultado, "acertado");
  });

  it("RF-TAL-55: uno vencido no abre, ni recién acertado pasados sus 10 minutos", async () => {
    const { id } = await pedir();
    await pasaron(id, "10 minutes");
    assert.deepEqual(await comprobar(id, BIEN), { resultado: "vencido" });
    const otro = await pedir();
    await comprobar(otro.id, BIEN);
    await pasaron(otro.id, "10 minutes");
    assert.deepEqual(await comprobar(otro.id, BIEN), { resultado: "vencido" });
  });

  it("RF-TAL-55: uno reemplazado no abre, y el nuevo sí", async () => {
    const correo = correoNuevo();
    const uno = await pedir({ correo });
    await pasaron(uno.id, "2 minutes");
    const dos = await pedir({ correo, anterior: uno.id });
    assert.deepEqual(await comprobar(uno.id, BIEN), { resultado: "reemplazado" });
    assert.equal((await comprobar(dos.id, BIEN)).resultado, "acertado");
  });

  it("RF-TAL-55: un código pedido para otra cosa no entra, ni gasta un intento", async () => {
    const { id } = await pedir();
    assert.deepEqual(await comprobar(id, BIEN, crypto.randomUUID(), "probar_quien_es"), {
      resultado: "no_vale",
    });
    // Y al revés: uno que se pidió para otra cosa no sirve para entrar.
    await db.exec(
      "alter table control.codigo_de_entrada drop constraint codigo_de_entrada_para_valido",
    );
    try {
      await aMano(id, "para = 'probar_quien_es'");
      assert.deepEqual(await comprobar(id, BIEN), { resultado: "no_vale" });
      assert.equal((await codigo(id)).intentos_fallidos, 0);
    } finally {
      await aMano(id, "para = 'entrar'");
      await db.exec(
        "alter table control.codigo_de_entrada add constraint codigo_de_entrada_para_valido check (para in ('entrar'))",
      );
    }
  });

  it("RF-TAL-55: uno que no existe no vale, y la base no deja que uno vuelva atrás", async () => {
    assert.deepEqual(await comprobar(crypto.randomUUID(), BIEN), { resultado: "no_vale" });
    const { id } = await pedir();
    await comprobar(id, MAL);
    await comprobar(id, BIEN);
    await enTransaccion(db, async () => {
      for (const cambio of [
        "situacion = 'pendiente'",
        "intentos_fallidos = 0",
        "vence_en = vence_en + interval '1 hour'",
        "acertado_vence_en = acertado_vence_en + interval '1 hour'",
        "huella_del_correo = repeat('a', 64)",
      ])
        assert.equal(
          await codigoDeError(db, `update control.codigo_de_entrada set ${cambio} where id = $1`, [
            id,
          ]),
          "CV002",
          cambio,
        );
    });
  });
});

/** Una cuenta de ese correo, con su alta, como la deja Better Auth. */
const cuentaDeCorreo = (correo: string) => cuentaDePrueba(db, correo);
const invitar = (correo: string, hasta: string | null = null) =>
  db.query(
    "insert into control.alta_permitida (id, correo, vigente_desde, vigente_hasta) values (nucleo.uuid_nuevo(), $1, now() - interval '1 day', now() + $2::interval)",
    [correo, hasta],
  );
const cuentasDe = async (correo: string) =>
  (
    await una<{ n: number }>("select count(*)::int as n from control.cuenta where correo = $1", [
      correo,
    ])
  ).n;

const resolver = async (id: string, op: string, correo: string, nombre = false) =>
  (
    await una<{ r: Respuesta }>("select identidad.resolver_codigo($1, $2, $3, $4) as r", [
      id,
      op,
      correo,
      nombre,
    ])
  ).r;
/** Crea la sesión de esa cuenta y la anota en el código, como el servidor, en la transacción abierta. */
async function abrirSesion(id: string, op: string, cuenta: string, entroCon = "codigo") {
  const sesion = crypto.randomUUID();
  await db.query(
    "insert into control.sesion (id, cuenta_id, token_resumido, vence_en, entro_con) values ($1, $2, $3, now() + interval '7 days', $4)",
    [sesion, cuenta, sha(sesion), entroCon],
  );
  await db.query("select identidad.anotar_sesion_del_codigo($1, $2, $3)", [id, op, sesion]);
  return sesion;
}
/** Lo que hace la ruta de comprobar, entera y en una transacción: comprobar, resolver y abrir la sesión. */
const entrar = (id: string, correo: string, op = crypto.randomUUID(), escrito = BIEN) =>
  comoElServidor(async () => {
    const c = (
      await una<{ r: Respuesta }>("select identidad.comprobar_codigo($1, $2, 'entrar', $3) as r", [
        id,
        op,
        resumenDe(id, escrito),
      ])
    ).r;
    if (c.resultado !== "acertado") return c.resultado;
    const r = await resolver(id, op, correo);
    if (r.resultado === "entra") await abrirSesion(id, op, r.cuentaId as string);
    return r.resultado;
  });
/** Lo que hace la ruta del nombre: resolver, crear la cuenta si nace, y abrir la sesión. */
const decirElNombre = (id: string, correo: string, op = crypto.randomUUID()) =>
  comoElServidor(async () => {
    const r = await resolver(id, op, correo, true);
    let cuenta = r.cuentaId;
    if (r.resultado === "nace") {
      cuenta = crypto.randomUUID();
      await db.query(
        "insert into control.cuenta (id, nombre, correo, tiene_correo_verificado) values ($1, 'Rosa Quispe', $2, true)",
        [cuenta, correo],
      );
    }
    if (cuenta) await abrirSesion(id, op, cuenta);
    return r.resultado;
  });
const sesionesVivas = async (correo: string) =>
  (
    await db.query<{ id: string }>(
      `select s.id from control.sesion s join control.cuenta c on c.id = s.cuenta_id
        where c.correo = $1 and s.estado = 'activo'`,
      [correo],
    )
  ).rows.map((f) => f.id);

describe("RF-TAL-55, RF-TAL-01: del código acertado a la sesión", () => {
  it("RF-TAL-55: quien ya tiene cuenta entra a la misma, sin que se le pregunte el nombre", async () => {
    const correo = correoNuevo();
    await cuentaDeCorreo(correo);
    const { id } = await pedir({ correo });
    // Con mayúsculas y espacios es el mismo correo.
    assert.equal(await entrar(id, ` ${correo.toUpperCase()}`), "entra");
    assert.lengthOf(await sesionesVivas(correo), 1);
    assert.equal(await cuentasDe(correo), 1);
    assert.equal(await entrar(id, correo), "usado");
    assert.lengthOf(await sesionesVivas(correo), 1);
  });

  it("RF-TAL-55: sin decir el nombre no nace nada, y al decirlo nace la cuenta una sola vez", async () => {
    const correo = correoNuevo();
    await invitar(correo);
    const { id } = await pedir({ correo });
    assert.equal(await entrar(id, correo), "falta_nombre");
    assert.equal(await cuentasDe(correo), 0);
    assert.equal((await codigo(id)).situacion, "acertado");
    assert.equal(await decirElNombre(id, correo), "nace");
    assert.equal(await cuentasDe(correo), 1);
    assert.lengthOf(await sesionesVivas(correo), 1);
    assert.equal(await decirElNombre(id, correo), "usado");
    assert.equal(await cuentasDe(correo), 1);
  });

  it("RF-TAL-55: pasados los 10 minutos para decir el nombre, pide otro código", async () => {
    const correo = correoNuevo();
    await invitar(correo);
    const { id } = await pedir({ correo });
    await entrar(id, correo);
    await pasaron(id, "10 minutes");
    assert.equal(await decirElNombre(id, correo), "vencido");
    assert.equal(await cuentasDe(correo), 0);
  });

  it("RF-TAL-55: con la cuenta suspendida no abre", async () => {
    const correo = correoNuevo();
    const cuenta = await cuentaDeCorreo(correo);
    await db.query("update control.cuenta set situacion = 'suspendida' where id = $1", [cuenta]);
    const { id } = await pedir({ correo });
    assert.equal(await entrar(id, correo), "suspendida");
    assert.lengthOf(await sesionesVivas(correo), 0);
    assert.equal((await codigo(id)).situacion, "usado");
  });

  it("RF-TAL-55: sin invitación se sabe antes del nombre", async () => {
    const correo = correoNuevo();
    const { id } = await pedir({ correo });
    assert.equal(await entrar(id, correo), "sin_invitacion");
    assert.equal(await cuentasDe(correo), 0);
  });

  it("RF-TAL-55: si la invitación venció mientras tanto, no nace nada", async () => {
    const correo = correoNuevo();
    await invitar(correo, "1 hour");
    const { id } = await pedir({ correo });
    assert.equal(await entrar(id, correo), "falta_nombre");
    await db.query("update control.alta_permitida set vigente_hasta = now() where correo = $1", [
      correo,
    ]);
    assert.equal(await decirElNombre(id, correo), "sin_invitacion");
    assert.equal(await cuentasDe(correo), 0);
  });

  it("RF-TAL-55: si mientras decía su nombre entró con Google, entra a esa cuenta y no nace otra", async () => {
    const correo = correoNuevo();
    await invitar(correo);
    const { id } = await pedir({ correo });
    assert.equal(await entrar(id, correo), "falta_nombre");
    await cuentaDeCorreo(correo);
    assert.equal(await decirElNombre(id, correo), "entra");
    assert.equal(await cuentasDe(correo), 1);
  });

  it("RF-TAL-55: repetir la misma operación deja una sola sesión viva, entrando y al nacer", async () => {
    const correo = correoNuevo();
    await cuentaDeCorreo(correo);
    const { id } = await pedir({ correo });
    const op = crypto.randomUUID();
    assert.equal(await entrar(id, correo, op), "entra");
    const [primera] = await sesionesVivas(correo);
    assert.equal(await entrar(id, correo, op), "entra");
    const despues = await sesionesVivas(correo);
    assert.lengthOf(despues, 1);
    assert.notEqual(despues[0], primera);
    // Con otro código escrito, la misma operación no abre nada.
    assert.equal(await entrar(id, correo, op, MAL), "usado");
    assert.deepEqual(await sesionesVivas(correo), despues);

    const nuevo = correoNuevo();
    await invitar(nuevo);
    const otro = await pedir({ correo: nuevo });
    await entrar(otro.id, nuevo);
    const opDelNombre = crypto.randomUUID();
    assert.equal(await decirElNombre(otro.id, nuevo, opDelNombre), "nace");
    assert.equal(await decirElNombre(otro.id, nuevo, opDelNombre), "entra");
    assert.lengthOf(await sesionesVivas(nuevo), 1);
    assert.equal(await cuentasDe(nuevo), 1);
  });

  it("RF-TAL-55: si se corta al crear la sesión, el código sigue sirviendo", async () => {
    const correo = correoNuevo();
    await cuentaDeCorreo(correo);
    const { id } = await pedir({ correo });
    await comoElServidor(async () => {
      const op = crypto.randomUUID();
      await db.query("select identidad.comprobar_codigo($1, $2, 'entrar', $3)", [
        id,
        op,
        resumenDe(id, BIEN),
      ]);
      await resolver(id, op, correo);
      throw new Error("se cortó");
    }).then(
      () => assert.fail("no se cortó"),
      (e: Error) => assert.equal(e.message, "se cortó"),
    );
    assert.equal((await codigo(id)).situacion, "pendiente");
    assert.equal(await entrar(id, correo), "entra");
  });

  it("RF-TAL-55: sin acertarlo no se resuelve, y con otro correo tampoco", async () => {
    const correo = correoNuevo();
    await cuentaDeCorreo(correo);
    const { id } = await pedir({ correo });
    const op = crypto.randomUUID();
    assert.deepEqual(await comoElServidor(() => resolver(id, op, correo, true)), {
      resultado: "no_vale",
    });
    await comprobar(id, BIEN);
    const ajeno = correoNuevo();
    await cuentaDeCorreo(ajeno);
    assert.equal(await decirElNombre(id, ajeno), "no_vale");
    assert.lengthOf(await sesionesVivas(ajeno), 0);
    assert.equal((await codigo(id)).situacion, "acertado");
  });

  it("RF-TAL-55: un código solo anota la sesión que nació con él, de su cuenta y una sola", async () => {
    const correo = correoNuevo();
    const cuenta = await cuentaDeCorreo(correo);
    const ajena = await cuentaDeCorreo(correoNuevo());
    const casos: [string, string][] = [
      [ajena, "codigo"],
      [cuenta, "google"],
    ];
    for (const [de, entroCon] of casos) {
      const { id } = await pedir({ correo });
      const op = crypto.randomUUID();
      await comoElServidor(async () => {
        await db.query("select identidad.comprobar_codigo($1, $2, 'entrar', $3)", [
          id,
          op,
          resumenDe(id, BIEN),
        ]);
        await resolver(id, op, correo);
        await abrirSesion(id, op, de, entroCon);
      }).then(
        () => assert.fail("anotó una sesión que no es la suya"),
        (e: { code?: string }) => assert.equal(e.code, "CV380"),
      );
    }
    const { id } = await pedir({ correo });
    const op = crypto.randomUUID();
    assert.equal(await entrar(id, correo, op), "entra");
    await comoElServidor(() => abrirSesion(id, op, cuenta)).then(
      () => assert.fail("anotó dos sesiones"),
      (e: { code?: string }) => assert.equal(e.code, "CV380"),
    );
    assert.lengthOf(await sesionesVivas(correo), 1);
  });

  it("RF-TAL-55: la aplicación no comprueba, no resuelve ni anota sesiones", async () => {
    await enTransaccion(db, async () => {
      await db.exec("set local role coddvisor_app");
      for (const sql of [
        "select identidad.comprobar_codigo(gen_random_uuid(), gen_random_uuid(), 'entrar', repeat('a', 64))",
        "select identidad.resolver_codigo(gen_random_uuid(), gen_random_uuid(), 'a@example.com', true)",
        "select identidad.anotar_sesion_del_codigo(gen_random_uuid(), gen_random_uuid(), gen_random_uuid())",
      ])
        assert.equal(await codigoDeError(db, sql), "42501", sql);
    });
  });
});

describe("RF-TAL-55, RF-TAL-16: una persona olvidada no deja huella en ningún código", () => {
  const personales = (id: string) =>
    una<Record<string, unknown>>(
      `select huella_del_correo as correo, huella_de_la_conexion as conexion, resumen_del_codigo as codigo,
              sesion_id as sesion, estado from control.codigo_de_entrada where id = $1`,
      [id],
    );
  const VACIO = { correo: null, conexion: null, codigo: null, sesion: null, estado: "eliminado" };
  /** Una persona con su perfil, un código con el que entró y otro que todavía sirve. */
  async function personaConCodigos() {
    const cuenta = await personaConPerfil(db);
    const { correo } = await una<{ correo: string }>(
      "select correo from control.cuenta where id = $1",
      [cuenta],
    );
    const usado = await pedir({ correo });
    assert.equal(await entrar(usado.id, correo), "entra");
    const pendiente = await pedir({ correo });
    return { cuenta, correo, ids: [usado.id, pendiente.id] };
  }
  /** Que ninguna fila guarde la huella de ese correo. */
  const conSuHuella = async (correo: string) =>
    (
      await una<{ n: number }>(
        "select count(*)::int as n from control.codigo_de_entrada where huella_del_correo = identidad.huella_del_correo($1)",
        [correo],
      )
    ).n;

  it("RF-TAL-55: pedido por ella: se vacían todos, y el que servía ya no abre; los de otros siguen", async () => {
    const p = await personaConCodigos();
    const ajeno = await pedir();
    await enPersona(db, p.cuenta, () =>
      db.query("select empleo.olvidar_persona(gen_random_uuid())"),
    );
    for (const id of p.ids) assert.deepEqual(await personales(id), VACIO);
    assert.equal(await conSuHuella(p.correo), 0);
    assert.deepEqual(await comprobar(p.ids[1] as string, BIEN), { resultado: "no_vale" });
    assert.equal((await personales(ajeno.id)).estado, "activo");
  });

  it("RF-TAL-55: por el trabajo que olvida solo, igual", async () => {
    const p = await personaConCodigos();
    // Dos años sin entrar.
    await db.exec("alter table control.cuenta disable trigger sello");
    await db.exec("alter table control.sesion disable trigger sello");
    await db.query(
      "update control.cuenta set creado_en = now() - interval '731 days' where id = $1",
      [p.cuenta],
    );
    await db.query(
      "update control.sesion set creado_en = now() - interval '731 days', actualizado_en = now() - interval '731 days' where cuenta_id = $1",
      [p.cuenta],
    );
    await db.exec("alter table control.cuenta enable trigger sello");
    await db.exec("alter table control.sesion enable trigger sello");
    await db.exec("begin; set local role coddvisor_trabajos;");
    await db.query("select empleo.trabajo_anonimizar_vencidos(500, null)");
    await db.exec("commit");
    assert.equal(
      (await una<{ estado: string }>("select estado from control.cuenta where id = $1", [p.cuenta]))
        .estado,
      "eliminado",
      "control de la prueba: el trabajo no la olvidó",
    );
    for (const id of p.ids) assert.deepEqual(await personales(id), VACIO);
  });

  it("RF-TAL-55: también si es integrante de un negocio y su cuenta conserva el correo", async () => {
    const g = await negocioNuevo(db);
    const { correo } = await una<{ correo: string }>(
      "select correo from control.cuenta where id = $1",
      [g.cuenta],
    );
    const { id } = await pedir({ correo });
    await enPersona(db, g.cuenta, () =>
      db.query("select empleo.olvidar_persona(gen_random_uuid())"),
    );
    assert.equal(
      (await una<{ correo: string }>("select correo from control.cuenta where id = $1", [g.cuenta]))
        .correo,
      correo,
    );
    assert.deepEqual(await personales(id), VACIO);
  });

  it("RF-TAL-55: uno vaciado no vuelve a tener datos", async () => {
    const p = await personaConCodigos();
    await enPersona(db, p.cuenta, () =>
      db.query("select empleo.olvidar_persona(gen_random_uuid())"),
    );
    await enTransaccion(db, async () => {
      assert.equal(
        await codigoDeError(
          db,
          "update control.codigo_de_entrada set huella_del_correo = repeat('a', 64) where id = $1",
          [p.ids[0]],
        ),
        "CV004",
      );
    });
  });
});

describe("RF-TAL-55, RNF-PRI-06: vaciar los códigos viejos", () => {
  async function limpiar(lote = 1000): Promise<number> {
    await db.exec("begin; set local role coddvisor_trabajos;");
    try {
      const r = await una<{ n: number }>("select identidad.limpiar_codigos($1) as n", [lote]);
      await db.exec("commit");
      return r.n;
    } catch (e) {
      await db.exec("rollback");
      throw e;
    }
  }
  /** Limpia hasta que no quede nada, y dice en cuántas vueltas. */
  async function limpiarTodo(lote?: number): Promise<number> {
    for (let vueltas = 0; vueltas < 50; vueltas++) if ((await limpiar(lote)) === 0) return vueltas;
    return assert.fail("la limpieza no termina");
  }
  const estado = (id: string) =>
    una<{ correo: boolean; conexion: boolean; codigo: boolean; estado: string }>(
      `select huella_del_correo is not null as correo, huella_de_la_conexion is not null as conexion,
              resumen_del_codigo is not null as codigo, estado from control.codigo_de_entrada where id = $1`,
      [id],
    );

  it("RF-TAL-55: la huella de la conexión, pasado un día; antes no", async () => {
    const hoy = await pedir();
    await pasaron(hoy.id, "23 hours 59 minutes");
    const ayer = await pedir();
    await pasaron(ayer.id, "24 hours");
    await limpiarTodo();
    assert.deepEqual(await estado(hoy.id), {
      correo: true,
      conexion: true,
      codigo: true,
      estado: "activo",
    });
    assert.deepEqual(await estado(ayer.id), {
      correo: true,
      conexion: false,
      codigo: true,
      estado: "activo",
    });
  });

  it("RNF-PRI-06: el código entero, a los 30 días; antes no; y el plazo es un dato", async () => {
    const correo = correoNuevo();
    await cuentaDePrueba(db, correo);
    const usado = await pedir({ correo });
    assert.equal(await entrar(usado.id, correo), "entra");
    await pasaron(usado.id, "30 days");
    const casi = await pedir();
    await pasaron(casi.id, "29 days 23 hours");
    await limpiarTodo();
    const vacio = { correo: false, conexion: false, codigo: false, estado: "eliminado" };
    assert.deepEqual(await estado(usado.id), vacio);
    assert.include(await codigo(usado.id), { situacion: "usado", sesion_id: null });
    assert.include(await estado(casi.id), { correo: true, codigo: true, estado: "activo" });
    await conRegla("identidad.dias_para_vaciar_un_codigo", 7, () => limpiarTodo());
    assert.deepEqual(await estado(casi.id), vacio);
  });

  it("RF-TAL-55: correrla dos veces deja lo mismo, y va por lotes", async () => {
    for (let i = 0; i < 5; i++) await pasaron((await pedir()).id, "31 days");
    assert.isAtLeast(await limpiarTodo(2), 3);
    const foto = () => db.query("select * from control.codigo_de_entrada order by id");
    const antes = (await foto()).rows;
    assert.equal(await limpiar(), 0);
    assert.deepEqual((await foto()).rows, antes);
  });

  it("RF-TAL-55: solo la llaman los trabajos, con un lote de 1 a 1000", async () => {
    for (const lote of [0, 1001])
      await limpiar(lote).then(
        () => assert.fail(`aceptó un lote de ${lote}`),
        (e: { code?: string }) => assert.equal(e.code, "22023"),
      );
    for (const rol of ["coddvisor_app", "coddvisor_autenticacion"])
      await enTransaccion(db, async () => {
        await db.exec(`set local role ${rol}`);
        assert.equal(await codigoDeError(db, "select identidad.limpiar_codigos(10)"), "42501", rol);
      });
  });
});

describe("RF-TAL-55: lo que leen el servidor y la vigía", () => {
  it("RF-TAL-55: el servidor lee los números de identidad.regla, y cambiar uno cambia lo que lee", async () => {
    const leer = () =>
      comoElServidor(
        async () => (await una<{ r: unknown }>("select identidad.numeros_del_codigo() as r")).r,
      );
    assert.deepEqual(await leer(), {
      cifras: 6,
      minutos: 10,
      segundosEntreCodigos: 60,
      intentos: 5,
    });
    await conRegla("identidad.minutos_del_codigo", 15, async () =>
      assert.deepInclude(await leer(), { minutos: 15 }),
    );
  });

  it("RF-TAL-55: la vigía cuenta los pedidos, los que salieron, los acertados y los vencidos, sin decir de quién", async () => {
    type Cuenta = Record<"pedidos" | "salieron" | "acertados" | "vencidos", number>;
    const contar = async (horas = 24): Promise<Cuenta> => {
      await db.exec("begin; set local role coddvisor_trabajos");
      try {
        return (await una<{ r: Cuenta }>("select identidad.contar_codigos($1) as r", [horas])).r;
      } finally {
        await db.exec("rollback");
      }
    };
    const antes = await contar();
    const [acertado, vencido, noSalio, viejo] = [
      await pedir(),
      await pedir(),
      await pedir(),
      await pedir(),
    ];
    for (const c of [acertado, vencido, viejo]) await anotarEnvio(c.id, true);
    await anotarEnvio(noSalio.id, false);
    await comprobar(acertado.id, BIEN);
    await pasaron(vencido.id, "11 minutes");
    await pasaron(viejo.id, "25 hours");
    const despues = await contar();
    assert.deepEqual(Object.keys(despues).sort(), ["acertados", "pedidos", "salieron", "vencidos"]);
    assert.deepEqual(
      {
        pedidos: despues.pedidos - antes.pedidos,
        salieron: despues.salieron - antes.salieron,
        acertados: despues.acertados - antes.acertados,
        vencidos: despues.vencidos - antes.vencidos,
      },
      { pedidos: 3, salieron: 2, acertados: 1, vencidos: 1 },
    );
    for (const horas of [0, 30 * 24 + 1])
      await contar(horas).then(
        () => assert.fail(`aceptó ${horas} horas`),
        (e: { code?: string }) => assert.equal(e.code, "22023"),
      );
  });

  it("RF-TAL-55: cada una la ejecuta solo quien la usa", async () => {
    for (const [rol, sql] of [
      ["coddvisor_app", "select identidad.numeros_del_codigo()"],
      ["coddvisor_trabajos", "select identidad.numeros_del_codigo()"],
      ["coddvisor_app", "select identidad.contar_codigos(24)"],
      ["coddvisor_autenticacion", "select identidad.contar_codigos(24)"],
    ] as const)
      await enTransaccion(db, async () => {
        await db.exec(`set local role ${rol}`);
        assert.equal(await codigoDeError(db, sql), "42501", `${rol}: ${sql}`);
      });
  });
});

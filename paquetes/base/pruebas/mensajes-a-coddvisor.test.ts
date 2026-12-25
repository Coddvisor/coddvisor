// RF-TAL-47: escribirle a Coddvisor (R39). Quien entró elige un asunto de la lista y escribe; el mensaje llega al
// equipo, que lo lee y lo marca como respondido. Se vacía a su plazo y al olvidar a la persona.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, cuentaDePrueba, enTransaccion } from "./apoyo.ts";
import {
  type Equipo,
  enEquipo,
  enNegocio,
  enPersona,
  equipo,
  equipoSinAbrir,
  LLAVE,
  type Negocio,
  negocioNuevo,
  sembrarTalento,
} from "./talento.ts";

let db: PGlite;
let revisa: Equipo;
let otra: Equipo;
let cifras: Equipo;
let sinPaso: Equipo;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  revisa = await equipo(db);
  otra = await equipo(db);
  cifras = await equipo(db, "solo_cifras");
  sinPaso = await equipoSinAbrir(db);
});
afterAll(async () => {
  await db.close();
});

const ENVIAR = "select empleo.escribir_a_coddvisor($1, $2, $3, $4)";
const TEXTO = "No puedo guardar mi perfil desde ayer.";
const argumentos = (
  { op = crypto.randomUUID(), pais = "XA", asunto = "algo_no_funciona", texto = TEXTO } = {} as {
    op?: string;
    pais?: string;
    asunto?: string;
    texto?: string;
  },
) => [op, pais, asunto, texto];
/** Envía con la cuenta abierta por el portero: el código de error, o null. */
const enviar = (cuenta: string, que: Parameters<typeof argumentos>[0] = {}) =>
  enPersona(db, cuenta, () => codigoDeError(db, ENVIAR, argumentos(que)));
const filasDe = async (cuenta: string) =>
  (
    await db.query<{ id: string; situacion: string }>(
      "select id, situacion from control.mensaje_a_coddvisor where cuenta_id = $1 order by enviado_en, id",
      [cuenta],
    )
  ).rows;
const enviado = async (cuenta: string, que: Parameters<typeof argumentos>[0] = {}) => {
  assert.isNull(await enviar(cuenta, que));
  return (await filasDe(cuenta)).at(-1)?.id as string;
};
const cola = (t: Equipo) =>
  enEquipo(
    db,
    t,
    async () =>
      (
        await db.query<Record<string, unknown> & { mensaje_id: string }>(
          "select * from empleo.mensajes_del_equipo(100)",
        )
      ).rows,
  );
type Leido = Record<string, unknown>;
const leer = (t: Equipo, id: string) =>
  enEquipo(
    db,
    t,
    async () =>
      (await db.query<{ m: Leido }>("select empleo.leer_mensaje_a_coddvisor($1) as m", [id]))
        .rows[0]?.m as Leido,
  );
const responder = (t: Equipo, id: string) =>
  enEquipo(db, t, () => codigoDeError(db, "select empleo.responder_mensaje_a_coddvisor($1)", [id]));
const anotado = async (id: string) =>
  (
    await db.query<{ cuenta_id: string; puerta: string }>(
      "select cuenta_id, puerta from control.lectura_del_equipo where mensaje_id = $1 order by id",
      [id],
    )
  ).rows;
const vuelta = async () => {
  await db.exec("set local role coddvisor_trabajos");
  const r = await db.query<{ v: { mensajes: number } }>(
    "select empleo.trabajo_anonimizar_vencidos(100, null, false) as v",
  );
  await db.exec("reset role");
  return r.rows[0]?.v.mensajes;
};
const comoEsta = async (id: string) =>
  (
    await db.query<Record<string, unknown>>(
      "select situacion, estado, cuenta_id, texto, vaciado_en is not null as vaciado from control.mensaje_a_coddvisor where id = $1",
      [id],
    )
  ).rows[0];

describe("RF-TAL-47: escribirle a Coddvisor", () => {
  it("RF-TAL-47: lo que envía aparece en la cola, con su asunto y sin decir quién ni qué", async () => {
    const quien = await cuentaDePrueba(db);
    const id = await enviado(quien);
    const fila = (await cola(revisa)).find((m) => m.mensaje_id === id);
    assert.sameMembers(Object.keys(fila ?? {}), ["mensaje_id", "asunto", "enviado_en"]);
    assert.strictEqual(fila?.asunto, "algo_no_funciona");
  });

  it("RF-TAL-47: quien revisa lee el mensaje, el nombre, el correo y su negocio, y su lectura queda anotada", async () => {
    const g = await negocioNuevo(db, { nombre: "Bodega que Escribe", ruc: "1", direccion: "D" });
    const id = await enviado(g.cuenta);
    const c = (
      await db.query<{ nombre: string; correo: string }>(
        "select nombre, correo from control.cuenta where id = $1",
        [g.cuenta],
      )
    ).rows[0];
    const m = await leer(revisa, id);
    assert.strictEqual(m.texto, TEXTO);
    assert.strictEqual(m.nombre, c?.nombre);
    assert.strictEqual(m.correo, c?.correo);
    assert.deepStrictEqual(m.negocios, ["Bodega que Escribe"]);
    assert.deepStrictEqual(await anotado(id), [{ cuenta_id: revisa.cuenta, puerta: "mensaje" }]);
  });

  it("RF-TAL-47: sin una cuenta abierta no se envía", async () => {
    await enTransaccion(db, async () => {
      await db.exec("set local role coddvisor_app");
      assert.strictEqual(await codigoDeError(db, ENVIAR, argumentos()), "CV058");
    });
  });

  it("RF-TAL-47: vacío, muy corto, muy largo, un asunto ajeno o un país sin Talento se rechazan", async () => {
    const quien = await cuentaDePrueba(db);
    const enBlanco = ["\u00a0", "\u200b", "\u3000", "\u3164", "\f\v"].map((c) => c.repeat(6));
    for (const texto of ["", "    ", "hola", "  hola  ", "a".repeat(1001), ...enBlanco])
      assert.strictEqual(await enviar(quien, { texto }), "22023", JSON.stringify(texto));
    assert.strictEqual(await enviar(quien, { asunto: "otra_cosa" }), "22023");
    assert.strictEqual(await enviar(quien, { pais: "ZZ" }), "CV040");
    assert.deepStrictEqual(await filasDe(quien), []);
    assert.isNull(await enviar(quien, { texto: "a".repeat(1000) }));
    assert.isNull(await enviar(quien, { texto: "Hola!" }));
  });

  it("RF-TAL-47: repetir el mismo envío guarda uno; con otros datos se rechaza", async () => {
    const quien = await cuentaDePrueba(db);
    const op = crypto.randomUUID();
    assert.isNull(await enviar(quien, { op }));
    assert.isNull(await enviar(quien, { op }));
    assert.lengthOf(await filasDe(quien), 1);
    assert.strictEqual(await enviar(quien, { op, texto: "Otro mensaje distinto" }), "CV051");
    // El número de otra persona no choca ni dice que existe.
    const ajena = await cuentaDePrueba(db);
    assert.isNull(await enviar(ajena, { op }));
  });

  it("RF-TAL-47: el sexto del día se rechaza y se libera a la medianoche de Lima; repetir uno no gasta", async () => {
    const quien = await cuentaDePrueba(db);
    const op = crypto.randomUUID();
    assert.isNull(await enviar(quien, { op }));
    for (let i = 0; i < 4; i++) assert.isNull(await enviar(quien));
    assert.isNull(await enviar(quien, { op }), "repetir gastó el tope");
    const detalle = await enPersona(db, quien, async () => {
      await db.exec("savepoint s");
      try {
        await db.query(ENVIAR, argumentos());
        return null;
      } catch (e) {
        await db.exec("rollback to savepoint s");
        return e as { code: string; detail: string };
      }
    });
    assert.strictEqual(detalle?.code, "CV340");
    const manana = await db.query<{ v: string }>(
      `select to_char((((now() at time zone 'America/Lima')::date + 1)::timestamp at time zone 'America/Lima') at time zone 'UTC',
                      'YYYY-MM-DD"T"HH24:MI:SS"Z"') as v`,
    );
    assert.strictEqual(detalle?.detail, manana.rows[0]?.v);
    // Lo de ayer en Lima ya no cuenta. Se confirma, para que el envío lo vea.
    await db.exec(`
      begin;
      alter table control.mensaje_a_coddvisor disable trigger solo_responde_o_vacia;
      update control.mensaje_a_coddvisor
         set enviado_en = (now() at time zone 'America/Lima')::date::timestamp at time zone 'America/Lima' - interval '1 second'
       where cuenta_id = '${quien}';
      alter table control.mensaje_a_coddvisor enable always trigger solo_responde_o_vacia;
      commit;`);
    assert.isNull(await enviar(quien));
  });

  it("RF-TAL-47: cambiar de país no salta el tope: cuenta también lo de hoy en el país desde donde salió", async () => {
    // XM lleva doce horas de su día; en XN acaba de empezar.
    for (const [pais, hora] of [
      ["XM", 12],
      ["XN", 0],
    ] as const)
      await db.query(
        `insert into nucleo.parametro_legal (pais_codigo, clave, vigente_desde, tipo, valor, moneda_codigo, norma_fuente)
         select $1, 'pais.zona_horaria', '2000-01-01', 'texto', z.name, null, 'zona de prueba'
           from pg_timezone_names z
          where z.name like 'Etc/GMT%' and extract(hour from now() at time zone z.name) = $2 limit 1`,
        [pais, hora],
      );
    const quien = await cuentaDePrueba(db);
    for (let i = 0; i < 5; i++) assert.isNull(await enviar(quien, { pais: "XM" }));
    await db.exec(`
      begin;
      alter table control.mensaje_a_coddvisor disable trigger solo_responde_o_vacia;
      update control.mensaje_a_coddvisor set enviado_en = now() - interval '2 hours' where cuenta_id = '${quien}';
      alter table control.mensaje_a_coddvisor enable always trigger solo_responde_o_vacia;
      commit;`);
    assert.strictEqual(await enviar(quien, { pais: "XM" }), "CV340");
    assert.strictEqual(await enviar(quien, { pais: "XN" }), "CV340");
  });

  it("RF-TAL-47, RF-TAL-16: repetir un envío que ya se vació no vuelve a guardar el texto", async () => {
    // Un integrante de un negocio conserva su cuenta al olvidarse: puede volver a pedirlo.
    const g = await negocioNuevo(db);
    const op = crypto.randomUUID();
    assert.isNull(await enviar(g.cuenta, { op }));
    await enPersona(db, g.cuenta, () =>
      db.query("select empleo.olvidar_persona(gen_random_uuid())"),
    );
    assert.isNull(await enviar(g.cuenta, { op }));
    assert.deepStrictEqual(await filasDe(g.cuenta), []);
  });

  it("RF-TAL-47: la política no acepta un largo que la tabla rechaza ni un plazo sin límite", async () => {
    await enTransaccion(db, async () => {
      for (const clave of [
        "talento.letras_maximas_del_mensaje",
        "talento.dias_de_mensajes_respondidos",
      ])
        for (const valor of [0, 10001])
          assert.strictEqual(
            await codigoDeError(
              db,
              "insert into empleo.politica (id, pais_codigo, clave, vigente_desde, valor, fuente) values (gen_random_uuid(), 'XA', $1, '2026-12-02', $2, 'prueba')",
              [clave, valor],
            ),
            "23514",
            `${clave} ${valor}`,
          );
    });
  });

  it("RF-TAL-47, BD-18: el equipo no ve el nombre de un negocio eliminado", async () => {
    const g = await negocioNuevo(db, { nombre: "Bodega Eliminada", ruc: "2", direccion: "D" });
    const id = await enviado(g.cuenta);
    await db.query("update nucleo.tenant set estado = 'eliminado' where id = $1", [g.negocio]);
    assert.deepStrictEqual((await leer(revisa, id)).negocios, []);
  });

  it("RF-TAL-47: marcar lo saca de la cola y queda anotado; otra persona ve que ya se respondió", async () => {
    const id = await enviado(await cuentaDePrueba(db));
    assert.isNull(await responder(revisa, id));
    assert.isUndefined((await cola(revisa)).find((m) => m.mensaje_id === id));
    assert.isNull(await responder(revisa, id), "repetirlo la misma persona da lo mismo");
    assert.strictEqual(await responder(otra, id), "CV054");
    assert.deepStrictEqual(await anotado(id), [
      { cuenta_id: revisa.cuenta, puerta: "mensaje_respondido" },
    ]);
  });

  it("RF-TAL-47, RF-TAL-25: solo cifras, sin el código y con una entrada vieja, un negocio o una persona no reciben nada", async () => {
    const id = await enviado(await cuentaDePrueba(db));
    const puertas = [
      ["select * from empleo.mensajes_del_equipo(10)", []],
      ["select empleo.leer_mensaje_a_coddvisor($1)", [id]],
      ["select empleo.responder_mensaje_a_coddvisor($1)", [id]],
    ] as const;
    const g: Negocio = await negocioNuevo(db);
    const quien = await cuentaDePrueba(db);
    for (const [sql, params] of puertas) {
      const error = () => codigoDeError(db, sql, [...params]);
      assert.strictEqual(await enEquipo(db, cifras, error), "CV052", sql);
      assert.strictEqual(await enEquipo(db, sinPaso, error), "CV052", sql);
      assert.strictEqual(await enNegocio(db, g, error), "CV052", sql);
      assert.strictEqual(await enPersona(db, quien, error), "CV052", sql);
    }
    assert.deepStrictEqual(await anotado(id), []);
    // La aplicación no lee la tabla directo.
    assert.strictEqual(
      await enPersona(db, quien, () =>
        codigoDeError(db, "select * from control.mensaje_a_coddvisor"),
      ),
      "42501",
    );
  });

  it("RF-TAL-47: recién entrada con Google y sin el código, ve que llegó; abrirlo y marcarlo piden el código y no se anota nada", async () => {
    const id = await enviado(await cuentaDePrueba(db));
    for (const rol of ["revisor", "administrador"]) {
      const sinCodigo = await equipo(db, rol, false);
      assert.isDefined(
        (await cola(sinCodigo)).find((m) => m.mensaje_id === id),
        rol,
      );
      for (const puerta of ["leer_mensaje_a_coddvisor", "responder_mensaje_a_coddvisor"])
        assert.strictEqual(
          await enEquipo(db, sinCodigo, () =>
            codigoDeError(db, `select empleo.${puerta}($1)`, [id]),
          ),
          "CV052",
          `${rol}: ${puerta}`,
        );
      // Tampoco por la ayuda que da el nombre y el correo, aunque otra puerta de empleo la llame.
      await enTransaccion(db, async () => {
        await db.query("select portero.abrir_equipo($1, $2, $3)", [
          LLAVE,
          sinCodigo.cuenta,
          sinCodigo.sesion,
        ]);
        await db.exec("set local role coddvisor_puertas_empleo");
        assert.strictEqual(
          await codigoDeError(db, "select * from identidad.contacto_para_responder($1)", [
            sinCodigo.cuenta,
          ]),
          "CV052",
        );
      });
    }
    assert.deepStrictEqual(await anotado(id), []);
    assert.isNull(await responder(await equipo(db, "administrador"), id), "con el código, sí");
  });

  it("RF-TAL-47: el mensaje no cambia, no se borra y no guarda la cuenta en sus sellos", async () => {
    const quien = await cuentaDePrueba(db);
    const id = await enviado(quien);
    const sello = await db.query<{ c: string | null; a: string | null }>(
      "select creado_por as c, actualizado_por as a from control.mensaje_a_coddvisor where id = $1",
      [id],
    );
    assert.deepStrictEqual(sello.rows, [{ c: null, a: null }]);
    await enTransaccion(db, async () => {
      for (const sql of [
        "update control.mensaje_a_coddvisor set texto = 'Otra cosa' where id = $1",
        "update control.mensaje_a_coddvisor set cuenta_id = null where id = $1",
        "update control.mensaje_a_coddvisor set situacion = 'cerrado' where id = $1",
      ])
        assert.isNotNull(await codigoDeError(db, sql, [id]), sql);
      assert.isNotNull(
        await codigoDeError(db, "delete from control.mensaje_a_coddvisor where id = $1", [id]),
      );
    });
  });

  it("RF-TAL-47, RF-TAL-16: olvidar a la persona vacía sus mensajes, también los pendientes, y otra vez sobre una copia", async () => {
    const quien = await cuentaDePrueba(db);
    const respondido = await enviado(quien);
    assert.isNull(await responder(revisa, respondido));
    const pendiente = await enviado(quien, { texto: "Otro mensaje sin responder" });
    await enPersona(db, quien, () => db.query("select empleo.olvidar_persona(gen_random_uuid())"));
    const vacio = { estado: "eliminado", cuenta_id: null, texto: null, vaciado: true };
    assert.deepEqual(await comoEsta(respondido), { ...vacio, situacion: "respondido" });
    assert.deepEqual(await comoEsta(pendiente), { ...vacio, situacion: "cerrado" });
    assert.isUndefined((await cola(revisa)).find((m) => m.mensaje_id === pendiente));
    assert.strictEqual(await responder(revisa, pendiente), "CV043");
    // La copia restaurada: el mismo núcleo de olvidar, sobre una cuenta que volvió con su mensaje.
    const vuelve = await cuentaDePrueba(db);
    const suyo = await enviado(vuelve);
    await db.query("select empleo.olvidar_persona_de($1, false)", [vuelve]);
    assert.deepEqual(await comoEsta(suyo), { ...vacio, situacion: "cerrado" });
  });

  it("RF-TAL-47, RF-TAL-20: se vacía a los 180 días de respondido y al año sin responder; uno reciente no cambia", async () => {
    const [a, b, c, d] = await Promise.all([1, 2, 3, 4].map(() => cuentaDePrueba(db)));
    const viejo = await enviado(a as string);
    const reciente = await enviado(b as string);
    for (const id of [viejo, reciente]) assert.isNull(await responder(revisa, id));
    const olvidado = await enviado(c as string);
    const espera = await enviado(d as string);
    await enTransaccion(db, async () => {
      await db.exec(
        "alter table control.mensaje_a_coddvisor disable trigger solo_responde_o_vacia",
      );
      const hace = (id: string, columna: string, dias: number) =>
        db.query(
          `update control.mensaje_a_coddvisor set ${columna} = now() - make_interval(days => $2) where id = $1`,
          [id, dias],
        );
      await hace(viejo, "respondido_en", 181);
      await hace(reciente, "respondido_en", 179);
      await hace(olvidado, "enviado_en", 366);
      await hace(espera, "enviado_en", 364);
      await db.exec(
        "alter table control.mensaje_a_coddvisor enable always trigger solo_responde_o_vacia",
      );
      assert.strictEqual(await vuelta(), 2);
      assert.strictEqual(await vuelta(), 0, "correrlo dos veces vació algo más");
      assert.deepInclude(await comoEsta(viejo), {
        situacion: "respondido",
        texto: null,
        cuenta_id: null,
      });
      assert.deepInclude(await comoEsta(olvidado), {
        situacion: "cerrado",
        texto: null,
        cuenta_id: null,
      });
      assert.deepInclude(await comoEsta(reciente), { texto: TEXTO, vaciado: false });
      assert.deepInclude(await comoEsta(espera), { situacion: "pendiente", texto: TEXTO });
    });
  });

  it("RF-TAL-47: lo anotado nombra el mensaje, y su mensaje no cambia al vaciar quién", async () => {
    const administra = await equipo(db, "administrador");
    const id = await enviado(await cuentaDePrueba(db));
    assert.strictEqual((await leer(administra, id)).texto, TEXTO);
    await leer(revisa, id);
    const filas = await enEquipo(
      db,
      administra,
      async () =>
        (
          await db.query<{ p: { filas: { mensajeId: string | null; puerta: string }[] } }>(
            "select empleo.lo_anotado(null, 100) as p",
          )
        ).rows[0]?.p.filas,
    );
    assert.strictEqual(filas?.find((f) => f.mensajeId === id)?.puerta, "mensaje");
    await enTransaccion(db, async () => {
      assert.strictEqual(
        await codigoDeError(
          db,
          "update control.lectura_del_equipo set mensaje_id = null, cuenta_id = null where mensaje_id = $1",
          [id],
        ),
        "CV002",
      );
    });
  });
});

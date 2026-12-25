// Olvidarme (RF-TAL-16): vacía lo de la persona en cada tabla del banco de
// postulantes, también sus operaciones guardadas y las vistas del negocio, y
// su nombre, su correo y su identificador de Google si no es integrante de
// ningún negocio. No toca los libros, se puede repetir y deja su
// identificador resumido en control.olvido.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { aplicarMigraciones, migracionesDe } from "../publico.ts";
import { revisarCatalogo, TABLAS_DE_CONTROL_QUE_SOLO_SE_ANEXAN } from "../verificador.ts";
import { baseMigrada, baseVacia, codigoDeError, crearMigrador, MIGRADOR } from "./apoyo.ts";
import {
  aceptar,
  avisoVisible,
  type Equipo,
  enNegocio,
  enPersona,
  equipo,
  guardarPerfil,
  leer,
  negocioNuevo,
  personaConPerfil,
  postulacionCon,
  postularComo,
  proponer,
  resumen,
  sembrarTalento,
} from "./talento.ts";
import { negocioEn, paisNuevo, sembrarVersion } from "./terminos-apoyo.ts";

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

/** Una persona con su proveedor, su sesión, dos postulaciones leídas y respondidas. */
async function personaConTodo() {
  const cuenta = await personaConPerfil(db);
  await db.query(
    "insert into control.proveedor_cuenta (id, cuenta_id, proveedor, id_en_proveedor) values (gen_random_uuid(), $1, 'google', $2)",
    [cuenta, `sub-${cuenta}`],
  );
  await db.query(
    "insert into control.sesion (id, cuenta_id, token_resumido, vence_en) values (gen_random_uuid(), $1, $2, now() + interval '1 hour')",
    [cuenta, resumen(cuenta)],
  );
  const negocios = [];
  const ids: string[] = [];
  for (let i = 0; i < 2; i++) {
    const g = await negocioNuevo(db);
    const aviso = await avisoVisible(db, g, t);
    const id = await postularComo(db, cuenta, aviso);
    await enNegocio(db, g, async () => {
      const v = (await leer(db, [id]))[0]?.version;
      await db.query("select empleo.responder($1, $2, 'me_interesa', null, $3)", [
        crypto.randomUUID(),
        id,
        v,
      ]);
    });
    negocios.push(g);
    ids.push(id);
  }
  return { cuenta, negocios, ids };
}

const olvidar = (cuenta: string) =>
  enPersona(db, cuenta, () => db.query("select empleo.olvidar_persona(gen_random_uuid())"));

/** Lo que queda de la persona en cada tabla de la clase persona, por su cuenta. */
async function restosPorCuenta(cuenta: string): Promise<Record<string, number>> {
  const tablas = (
    await db.query<{ t: string }>(
      "select format('%I.%I', esquema, tabla) as t from nucleo.tabla_registrada where clase = 'persona' order by 1",
    )
  ).rows.map((f) => f.t);
  assert.isNotEmpty(tablas);
  const restos: Record<string, number> = {};
  for (const tabla of tablas) {
    const r = await db.query<{ n: number }>(
      `select count(*)::int as n from ${tabla} where cuenta_id = $1`,
      [cuenta],
    );
    restos[tabla] = r.rows[0]?.n ?? -1;
  }
  return restos;
}

const fotoDeLaPersona = async (cuenta: string, ids: string[]) =>
  (
    await db.query(
      `select (select json_agg(json_build_object('copia', copia, 'celular', celular_enviado, 'cuenta', cuenta_id,
                'situacion', situacion) order by id) from empleo.postulacion where id = any($2::uuid[])) as postulaciones,
              (select json_agg(json_build_object('nombre', nombre, 'correo', correo, 'imagen', imagen, 'estado', estado))
                 from control.cuenta where id = $1) as cuenta,
              (select count(*) from control.olvido where resumen = $3) as olvidos,
              (select count(*) from control.postulacion_vista where postulacion_id = any($2::uuid[])) as vistas`,
      [cuenta, ids, resumen(cuenta)],
    )
  ).rows[0];

describe("RF-TAL-16: olvidarme", () => {
  it("RF-TAL-16, RF-TAL-34: lo que aceptó queda sin su cuenta y eliminado; lo que aceptó por su negocio no se toca", async () => {
    const pais = paisNuevo();
    const suya = await sembrarVersion(db, { parte: "persona", pais, numero: 1, desde: "-1 day" });
    const delNegocio = await sembrarVersion(db, {
      parte: "negocio",
      pais,
      numero: 1,
      desde: "-1 day",
    });
    const g = await negocioEn(db, pais);
    await enPersona(db, g.cuenta, () => guardarPerfil(db));
    await enPersona(db, g.cuenta, () =>
      db.query("select empleo.aceptar_terminos_de_persona(gen_random_uuid(), $1, 1)", [pais]),
    );
    await enNegocio(db, g, () =>
      db.query("select empleo.aceptar_terminos_del_negocio(gen_random_uuid(), $1, 1)", [pais]),
    );
    const otra = await personaConPerfil(db);
    await enPersona(db, otra, () =>
      db.query("select empleo.aceptar_terminos_de_persona(gen_random_uuid(), $1, 1)", [pais]),
    );
    await olvidar(g.cuenta);
    const aceptadas = await db.query(
      `select cuenta_id as cuenta, estado, olvidado_en is not null as olvidada
         from empleo.terminos_aceptados where terminos_version_id = $1 order by estado`,
      [suya],
    );
    assert.deepStrictEqual(aceptadas.rows, [
      { cuenta: otra, estado: "activo", olvidada: false },
      { cuenta: null, estado: "eliminado", olvidada: true },
    ]);
    const libro = await db.query(
      `select creado_por as quien, estado from empleo.terminos_aceptados_por_negocio
        where terminos_version_id = $1`,
      [delNegocio],
    );
    assert.deepStrictEqual(libro.rows, [{ quien: g.cuenta, estado: "activo" }]);
  });

  it("RF-TAL-16: olvidada la persona, su postulación queda eliminada, como sus mensajes y entrevistas, y el aviso deja de contarla", async () => {
    const { cuenta, ids } = await personaConTodo();
    await olvidar(cuenta);
    const estados = async (tabla: string) =>
      (
        await db.query<{ estado: string }>(
          `select distinct estado from empleo.${tabla} where ${tabla === "postulacion" ? "id" : "postulacion_id"} = any($1::uuid[])`,
          [ids],
        )
      ).rows.map((f) => f.estado);
    assert.deepStrictEqual(await estados("postulacion"), ["eliminado"]);
    for (const tabla of ["mensaje", "entrevista"]) {
      const e = await estados(tabla);
      assert.isTrue(
        e.every((x) => x === "eliminado"),
        `${tabla}: ${e.join(", ")}`,
      );
    }
    // Lo que cuenta en los reportes es lo activo (02, «Nada se borra»).
    const activas = await db.query<{ n: number }>(
      "select count(*)::int as n from empleo.postulacion where id = any($1::uuid[]) and estado = 'activo'",
      [ids],
    );
    assert.strictEqual(activas.rows[0]?.n, 0);
  });

  it("RF-TAL-16: cada tabla del banco de postulantes queda sin un dato suyo, también las operaciones guardadas y las vistas", async () => {
    const { cuenta, negocios, ids } = await personaConTodo();
    await olvidar(cuenta);
    const restos = await restosPorCuenta(cuenta);
    for (const [tabla, n] of Object.entries(restos)) assert.strictEqual(n, 0, tabla);
    const p = await db.query<{
      copia: unknown;
      celular_enviado: string | null;
      situacion: string;
      olvidado: boolean;
    }>(
      "select copia, celular_enviado, situacion, olvidado_en is not null as olvidado from empleo.postulacion where id = any($1::uuid[])",
      [ids],
    );
    for (const f of p.rows)
      assert.deepStrictEqual(f, {
        copia: null,
        celular_enviado: null,
        situacion: "olvidada",
        olvidado: true,
      });
    const perfil = await db.query<Record<string, unknown>>(
      "select nombre, fecha_nacimiento, distrito, celular, presentacion, experiencia, oficios from empleo.perfil_postulante where olvidado_en is not null and cuenta_id is null order by olvidado_en desc limit 1",
    );
    for (const [columna, valor] of Object.entries(perfil.rows[0] ?? { falta: "el perfil" }))
      assert.isNull(valor, columna);
    const vistas = await db.query<{ n: number }>(
      "select count(*)::int as n from control.postulacion_vista where postulacion_id = any($1::uuid[])",
      [ids],
    );
    assert.strictEqual(vistas.rows[0]?.n, 0);
    // El negocio ya no la ve.
    const g = negocios[0];
    if (!g) throw new Error("falta el negocio");
    const r = await enNegocio(db, g, () =>
      codigoDeError(db, "select * from empleo.leer_postulaciones(gen_random_uuid(), $1::uuid[])", [
        [ids[0]],
      ]),
    );
    assert.strictEqual(r, "CV064");
  });

  it("RF-TAL-16: sin membresías, se vacían su nombre, su correo y su identificador de Google, y se cierran sus sesiones", async () => {
    const { cuenta } = await personaConTodo();
    await olvidar(cuenta);
    const c = (
      await db.query<{ nombre: string; correo: string; imagen: string | null; estado: string }>(
        "select nombre, correo, imagen, estado from control.cuenta where id = $1",
        [cuenta],
      )
    ).rows[0];
    assert.strictEqual(c?.nombre, "");
    assert.notInclude(c?.correo ?? "", "@example.com");
    assert.isNull(c?.imagen);
    assert.strictEqual(c?.estado, "eliminado");
    const proveedor = await db.query<{ id: string }>(
      "select id_en_proveedor as id from control.proveedor_cuenta where cuenta_id = $1",
      [cuenta],
    );
    assert.match(proveedor.rows[0]?.id ?? "", /^olvidado:/);
    const sesiones = await db.query<{ n: number }>(
      "select count(*)::int as n from control.sesion where cuenta_id = $1 and estado = 'activo'",
      [cuenta],
    );
    assert.strictEqual(sesiones.rows[0]?.n, 0);
    assert.strictEqual(
      await enPersona(db, cuenta, async () => null).catch(() => "no abre"),
      "no abre",
      "el portero abre una cuenta olvidada",
    );
  });

  it("RF-TAL-16: los libros siguen iguales", async () => {
    const { cuenta } = await personaConTodo();
    const libros = async () =>
      (
        await db.query<{ versiones: number; usadas: number; registro: number }>(
          `select (select count(*)::int from empleo.aviso_version) as versiones,
                  (select count(*)::int from empleo.publicacion_usada) as usadas,
                  (select count(*)::int from nucleo.tabla_registrada) as registro`,
        )
      ).rows[0];
    const antes = await libros();
    await olvidar(cuenta);
    assert.deepStrictEqual(await libros(), antes);
  });

  it("RF-TAL-16: las lecturas que el negocio gastó siguen contadas", async () => {
    const { cuenta, negocios } = await personaConTodo();
    const g = negocios[0];
    if (!g) throw new Error("falta el negocio");
    const gastadas = async () =>
      (
        await db.query<{ n: number }>(
          "select count(*)::int as n from control.postulacion_vista where negocio_id = $1 and usa_cupo",
          [g.negocio],
        )
      ).rows[0]?.n;
    const antes = await gastadas();
    await olvidar(cuenta);
    assert.strictEqual(await gastadas(), antes);
  });

  it("RF-TAL-16: una cuenta integrante de un negocio olvida lo de Talento, y su cuenta y su membresía siguen", async () => {
    const g = await negocioNuevo(db);
    const otro = await negocioNuevo(db);
    const aviso = await avisoVisible(db, otro, t);
    await enPersona(db, g.cuenta, () => guardarPerfil(db));
    const id = await postularComo(db, g.cuenta, aviso);
    await olvidar(g.cuenta);
    for (const [tabla, n] of Object.entries(await restosPorCuenta(g.cuenta)))
      assert.strictEqual(n, 0, tabla);
    const c = await db.query<{ nombre: string; estado: string }>(
      "select nombre, estado from control.cuenta where id = $1",
      [g.cuenta],
    );
    assert.deepStrictEqual(c.rows[0], { nombre: "Persona de Prueba", estado: "activo" });
    const m = await db.query<{ situacion: string; estado: string }>(
      "select situacion, estado from identidad.membresia where cuenta_id = $1",
      [g.cuenta],
    );
    assert.deepStrictEqual(m.rows, [{ situacion: "activa", estado: "activo" }]);
    // Y sigue entrando a su negocio.
    await enNegocio(db, g, async () => null);
    assert.strictEqual(
      (
        await db.query<{ s: string }>(
          "select situacion as s from empleo.postulacion where id = $1",
          [id],
        )
      ).rows[0]?.s,
      "olvidada",
    );
  });

  it("RF-TAL-16: olvidar dos veces da lo mismo que una, y su identificador resumido queda una vez en la lista", async () => {
    const { cuenta, ids } = await personaConTodo();
    await enPersona(db, cuenta, async () => {
      await db.query("select empleo.olvidar_persona(gen_random_uuid())");
      await db.query("select empleo.olvidar_persona(gen_random_uuid())");
    });
    const una = await fotoDeLaPersona(cuenta, ids);
    assert.strictEqual(Number((una as { olvidos: number }).olvidos), 1);

    // Una integrante puede volver a pedirlo en otra transacción.
    const g = await negocioNuevo(db);
    await enPersona(db, g.cuenta, () => guardarPerfil(db));
    await olvidar(g.cuenta);
    const primera = await fotoDeLaPersona(g.cuenta, []);
    await olvidar(g.cuenta);
    assert.deepStrictEqual(await fotoDeLaPersona(g.cuenta, []), primera);
    assert.strictEqual(Number((primera as { olvidos: number }).olvidos), 1);
  });

  it("RF-TAL-16: sin una cuenta abierta por el portero no se olvida a nadie (CV058)", async () => {
    await db.exec("begin");
    try {
      await db.exec("set local role coddvisor_app");
      assert.strictEqual(
        await codigoDeError(db, "select empleo.olvidar_persona(gen_random_uuid())"),
        "CV058",
      );
      assert.strictEqual(
        await codigoDeError(db, "select identidad.olvidar_cuenta(gen_random_uuid())"),
        "42501",
      );
    } finally {
      await db.exec("rollback");
    }
  });

  it("RF-TAL-13: los mensajes de la persona olvidada quedan vacíos, también los que le escribió el negocio", async () => {
    const c = await postulacionCon(db, t);
    await enNegocio(db, c.g, () =>
      db.query("select empleo.escribir_mensaje_del_negocio($1, $2, 'Hola, ¿puede venir?')", [
        crypto.randomUUID(),
        c.id,
      ]),
    );
    await enPersona(db, c.cuenta, () =>
      db.query("select empleo.escribir_mi_mensaje($1, $2, 'Sí, mi número es 987654321')", [
        crypto.randomUUID(),
        c.id,
      ]),
    );
    await olvidar(c.cuenta);
    const m = await db.query<{
      texto: string | null;
      cuenta_id: string | null;
      olvidado: boolean;
      estado: string;
    }>(
      "select texto, cuenta_id, olvidado_en is not null as olvidado, estado from empleo.mensaje where postulacion_id = $1",
      [c.id],
    );
    assert.strictEqual(m.rows.length, 2);
    for (const f of m.rows)
      assert.deepStrictEqual(f, {
        texto: null,
        cuenta_id: null,
        olvidado: true,
        estado: "eliminado",
      });
  });

  it("RF-TAL-16: su cuenta no queda en la entrevista ni en los mensajes", async () => {
    const c = await postulacionCon(db, t);
    const e = await enNegocio(db, c.g, () => proponer(db, c.id));
    await enPersona(db, c.cuenta, () => aceptar(db, e));
    await enPersona(db, c.cuenta, () =>
      db.query("select empleo.escribir_mi_mensaje($1, $2, 'Gracias')", [crypto.randomUUID(), c.id]),
    );
    await olvidar(c.cuenta);
    for (const [tabla, n] of Object.entries(await restosPorCuenta(c.cuenta)))
      assert.strictEqual(n, 0, tabla);
    const x = await db.query<{
      cuenta_id: string | null;
      situacion: string;
      olvidado: boolean;
      estado: string;
    }>(
      "select cuenta_id, situacion, olvidado_en is not null as olvidado, estado from empleo.entrevista where id = $1",
      [e],
    );
    assert.deepStrictEqual(x.rows[0], {
      cuenta_id: null,
      situacion: "olvidada",
      olvidado: true,
      estado: "eliminado",
    });
    const contacto = await enNegocio(db, c.g, () =>
      codigoDeError(db, "select empleo.contacto_de_postulacion($1, $2)", [
        crypto.randomUUID(),
        c.id,
      ]),
    );
    assert.strictEqual(contacto, "CV064");
  });

  it("RF-TAL-16: tampoco queda la huella del texto que el negocio guardó para repetir su mensaje", async () => {
    const c = await postulacionCon(db, t);
    const texto = "La esperamos el lunes en el local";
    const op = crypto.randomUUID();
    await enNegocio(db, c.g, () =>
      db.query("select empleo.escribir_mensaje_del_negocio($1, $2, $3)", [op, c.id, texto]),
    );
    await olvidar(c.cuenta);
    const h = await db.query<{ huella: string | null; resultado: unknown }>(
      "select huella, resultado from empleo.operacion where tenant_id = $1 and op_id = $2",
      [c.g.negocio, op],
    );
    assert.deepStrictEqual(h.rows, [{ huella: null, resultado: null }]);
    // Repetir el op_id ya no dice si el texto era ese.
    const repetir = await enNegocio(db, c.g, () =>
      codigoDeError(db, "select empleo.escribir_mensaje_del_negocio($1, $2, $3)", [
        op,
        c.id,
        texto,
      ]),
    );
    assert.strictEqual(repetir, "CV051");
  });
});

// R21 de Talento, T29 (fila 20 del plan): la lista para volver a olvidar dice
// si cada entrada es de una cuenta o de un local, y solo se anexa.
describe("RF-TAL-16: la lista de olvidados dice qué se olvidó y solo se anexa", () => {
  /** El código de error de una sentencia como dueño de la base, en una transacción que se deshace. */
  async function intentar(sql: string, params: unknown[] = []): Promise<string | null> {
    await db.exec("begin");
    try {
      return await codigoDeError(db, sql, params);
    } finally {
      await db.exec("rollback");
    }
  }
  const ANOTAR = "insert into control.olvido (id, tipo, resumen, estado) values ($1, $2, $3, $4)";
  const fila = (tipo: string | null, estado = "activo") => {
    const id = crypto.randomUUID();
    return [id, tipo, resumen(id), estado];
  };

  it("RF-TAL-16: una persona olvidada queda en la lista con tipo «cuenta»", async () => {
    const { cuenta } = await personaConTodo();
    await olvidar(cuenta);
    const r = await db.query("select tipo, estado from control.olvido where resumen = $1", [
      resumen(cuenta),
    ]);
    assert.deepStrictEqual(r.rows, [{ tipo: "cuenta", estado: "activo" }]);
  });

  it("RF-TAL-16, RF-TAL-55: la misma orden vacía sus códigos para entrar y la anota como «cuenta»", async () => {
    const { cuenta } = await personaConTodo();
    const codigo = crypto.randomUUID();
    await db.query(
      "select identidad.pedir_codigo(gen_random_uuid(), $1, 'entrar', (select correo from control.cuenta where id = $2), $3, $4, null)",
      [codigo, cuenta, "a".repeat(64), "b".repeat(64)],
    );
    await olvidar(cuenta);
    const r = await db.query(
      `select o.tipo, c.huella_del_correo as huella, c.estado
         from control.olvido o, control.codigo_de_entrada c where o.resumen = $1 and c.id = $2`,
      [resumen(cuenta), codigo],
    );
    assert.deepStrictEqual(r.rows, [{ tipo: "cuenta", huella: null, estado: "eliminado" }]);
  });

  it("RF-TAL-16: una fila sin tipo, con otro tipo o que no está activa se rechaza", async () => {
    for (const tipo of ["cuenta", "local"])
      assert.isNull(await intentar(ANOTAR, fila(tipo)), `la lista rechazó «${tipo}»`);
    assert.strictEqual(await intentar(ANOTAR, fila(null)), "23502");
    const id = crypto.randomUUID();
    assert.strictEqual(
      await intentar("insert into control.olvido (id, resumen) values ($1, $2)", [id, resumen(id)]),
      "23502",
      "el tipo tiene un valor por omisión",
    );
    assert.strictEqual(await intentar(ANOTAR, fila("negocio")), "23514");
    for (const estado of ["inactivo", "eliminado"])
      assert.strictEqual(await intentar(ANOTAR, fila("cuenta", estado)), "23514", estado);
  });

  it("RF-TAL-16: nada cambia, borra ni vacía la lista, tampoco con los disparadores apagados", async () => {
    const { cuenta } = await personaConTodo();
    await olvidar(cuenta);
    for (const sql of [
      "update control.olvido set tipo = 'local'",
      "update control.olvido set olvidado_en = now()",
      "delete from control.olvido",
      "truncate control.olvido",
    ]) {
      assert.strictEqual(await intentar(sql), "CV002", sql);
      await db.exec("begin");
      try {
        await db.exec("set local session_replication_role = replica");
        assert.strictEqual(await codigoDeError(db, sql), "CV002", `${sql}, en modo réplica`);
      } finally {
        await db.exec("rollback");
      }
    }
  });

  it("BD-16: el verificador exige sus candados siempre encendidos", async () => {
    assert.include(TABLAS_DE_CONTROL_QUE_SOLO_SE_ANEXAN, "control.olvido");
    const faltas = async () =>
      (
        await revisarCatalogo(
          async <T>(sql: string) => (await db.query<T>(sql)).rows,
          "talento-comunidad",
        )
      ).filter((f) => f.startsWith("control.olvido:"));
    assert.deepStrictEqual(await faltas(), []);
    await db.exec("begin");
    try {
      await db.exec("alter table control.olvido enable trigger inmutable_al_vaciar");
      assert.deepStrictEqual(await faltas(), [
        "control.olvido: le falta el candado inmutable_al_vaciar siempre encendido",
      ]);
    } finally {
      await db.exec("rollback");
    }
  });

  it("RF-TAL-16: lo que ya estaba en la lista queda como «cuenta»", async () => {
    const ESTA = "20270123090000_la_lista_de_olvidados_dice_que_es.sql";
    const todas = await migracionesDe("talento-comunidad");
    assert.isTrue(
      todas.some((m) => m.nombre === ESTA),
      `no está ${ESTA}`,
    );
    const vieja = await baseVacia();
    try {
      await crearMigrador(vieja);
      const aplicar = (cuales: (nombre: string) => boolean) =>
        aplicarMigraciones(
          (sql) => vieja.exec(sql),
          todas.filter((m) => cuales(m.nombre)),
          MIGRADOR,
        );
      await aplicar((n) => n < ESTA);
      const id = crypto.randomUUID();
      await vieja.query(
        "insert into control.olvido (id, resumen, olvidado_en) values ($1, $2, '2026-12-01')",
        [id, resumen(id)],
      );
      const antes = (await vieja.query("select * from control.olvido")).rows;
      await aplicar((n) => n === ESTA);
      const despues = (await vieja.query("select * from control.olvido")).rows;
      assert.deepStrictEqual(
        despues,
        antes.map((f) => ({ ...(f as object), tipo: "cuenta" })),
      );
    } finally {
      await vieja.close();
    }
  }, 120_000);
});

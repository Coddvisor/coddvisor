// R28, T5 (RF-TAL-13 y RF-TAL-17): la revisión de todas las puertas. Las
// funciones no se copian de una lista de memoria: salen del catálogo de la
// base. Toda función de empleo que la aplicación puede llamar con un id, y toda
// la que lee postulaciones, mensajes o entrevistas aunque no reciba ninguno
// (una cuenta o una lista del negocio entero delataría un bloqueo), tiene que
// estar aquí, probada con un retiro y con un bloqueo, o dicha como de otro
// lado con su porqué. Una puerta nueva que nadie revisó hace fallar la prueba.
//
// Bloquear se ve igual que retirarse (RF-TAL-13; arreglo del 23-dic-2026): cada
// puerta se compara con dos personas del mismo aviso, una que se retiró y otra
// que bloqueó, antes y después de que el equipo retire el aviso.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, enTransaccion } from "./apoyo.ts";
import {
  aceptar,
  bloquear,
  type Caso,
  type Equipo,
  enDias,
  enNegocio,
  enPersona,
  equipo,
  leer,
  personaConPerfil,
  postulacionCon,
  postularComo,
  proponer,
  responder,
  retirarAviso,
  retirarse,
  sembrarTalento,
} from "./talento.ts";

interface CasoConEntrevista extends Caso {
  /** La entrevista aceptada; null en la puerta que propone, que no puede tener otra vigente. */
  entrevista: string | null;
}
/** Todo lo que un error de la base le dice a quien llamó. */
interface Fallo {
  codigo: string;
  mensaje: string;
  detalle: string | undefined;
}
interface Puerta {
  /** Lo que responde a quien la llama con el negocio abierto, o null si funcionó. */
  llamar: (c: CasoConEntrevista, opId?: string) => Promise<Fallo | null>;
  sinEntrevista?: true;
}

let db: PGlite;
let t: Equipo;
const op = () => crypto.randomUUID();
/** Lo que falla al llamar una puerta, entero: el código, el mensaje y el detalle. */
async function fallo(sql: string, valores: unknown[]): Promise<Fallo | null> {
  await db.exec("savepoint puerta");
  try {
    await db.query(sql, valores);
    await db.exec("release savepoint puerta");
    return null;
  } catch (e) {
    await db.exec("rollback to savepoint puerta");
    const { code, message, detail } = e as { code?: string; message: string; detail?: string };
    if (typeof code !== "string") throw e;
    return { codigo: code, mensaje: message, detalle: detail };
  }
}

const RETIRADO = "CV174";
/** Como si la postulación no existiera: lo que se responde de quien se retiró y de quien bloqueó. */
const NO_EXISTE = "CV064";

/** Cada puerta del negocio que recibe una postulación, una lista o una entrevista. */
const PUERTAS: Record<string, Puerta> = {
  leer_postulaciones: {
    llamar: (c, opId = op()) =>
      fallo("select * from empleo.leer_postulaciones($1, array[$2]::uuid[])", [opId, c.id]),
  },
  responder: {
    llamar: async (c, opId = op()) => {
      // La versión se lee por fuera de la puerta: aquí importa quién la deja pasar.
      const v = await db.query<{ v: number }>(
        "select version as v from empleo.seguimiento_de_prueba where id = $1",
        [c.id],
      );
      return fallo("select empleo.responder($1, $2, 'para_la_proxima', null, $3, $4, $5)", [
        opId,
        c.id,
        v.rows[0]?.v,
        c.entrevista,
        // Aceptada una vez: su versión es la segunda.
        2,
      ]);
    },
  },
  seguimiento_de_postulacion: {
    llamar: (c) => fallo("select empleo.seguimiento_de_postulacion($1)", [c.id]),
  },
  mensajes_del_negocio: {
    llamar: (c) => fallo("select * from empleo.mensajes_del_negocio($1, null, null)", [c.id]),
  },
  escribir_mensaje_del_negocio: {
    llamar: (c, opId = op()) =>
      fallo("select empleo.escribir_mensaje_del_negocio($1, $2, 'Hola')", [opId, c.id]),
  },
  proponer_entrevista: {
    llamar: (c, opId = op()) =>
      fallo("select empleo.proponer_entrevista($1, $2, $3::date, '10:00', 'por_llamada')", [
        opId,
        c.id,
        enDias(1),
      ]),
    sinEntrevista: true,
  },
  cancelar_entrevista_del_negocio: {
    llamar: (c, opId = op()) =>
      fallo("select empleo.cancelar_entrevista_del_negocio($1, $2, $3)", [
        opId,
        c.entrevista,
        // Aceptada una vez: su versión es la segunda.
        2,
      ]),
  },
  celular_de_postulacion: {
    llamar: (c, opId = op()) => fallo("select empleo.celular_de_postulacion($1, $2)", [opId, c.id]),
  },
  contacto_de_postulacion: {
    llamar: (c, opId = op()) =>
      fallo("select empleo.contacto_de_postulacion($1, $2)", [opId, c.id]),
  },
};

/** Las que no le entregan nada de una postulación al negocio. */
const DE_OTRO_LADO: Record<string, string> = {
  aceptar_terminos_de_persona: "la persona, sobre lo suyo",
  aceptar_terminos_del_negocio: "el negocio, sobre los términos: no entrega postulaciones",
  aceptar_entrevista: "la persona, sobre lo suyo",
  bloquear_negocio: "la persona, sobre lo suyo",
  cancelar_mi_entrevista: "la persona, sobre lo suyo",
  escribir_mi_mensaje: "la persona, sobre lo suyo",
  guardar_perfil: "la persona, sobre lo suyo",
  mi_entrevista: "la persona, sobre lo suyo",
  mi_postulacion: "la persona, sobre lo suyo",
  mi_lado: "la persona, sobre lo suyo: solo cuenta",
  al_aceptar:
    "la persona, sobre lo suyo: solo cuenta, y solo con una invitación vigente a su correo",
  mis_mensajes: "la persona, sobre lo suyo",
  mis_noticias: "la persona, sobre lo suyo; con un negocio abierto, CV058",
  mis_pendientes: "la persona, sobre lo suyo; con un negocio abierto, CV058",
  mis_postulaciones: "la persona, sobre lo suyo",
  olvidar_persona: "la persona, sobre lo suyo",
  postular: "la persona, sobre lo suyo",
  reportar_desde_postulacion: "la persona, sobre lo suyo",
  uso_del_local:
    "el negocio, sobre su local: solo cuenta, sin ids; que deja de contar a quien bloqueó y lo que el equipo retiró lo prueba olvidar-locales.test.ts",
  respuesta_del_aviso:
    "cualquiera, sobre un aviso a la vista: solo la cifra del negocio, sin ids; que retirarse y bloquear pesan igual lo prueba respuesta-del-negocio.test.ts",
  retirar_postulacion: "la persona, sobre lo suyo",
  silenciar_conversacion: "la persona, sobre lo suyo",
  reportar_aviso: "cualquiera, sobre un aviso público",
  cerrar_aviso: "el negocio, sobre su aviso: no entrega postulaciones",
  guardar_aviso: "el negocio, sobre su aviso: no entrega postulaciones",
  publicar_aviso: "el negocio, sobre su aviso: no entrega postulaciones",
  corregir_identificador_tributario: "la dueña, sobre su RUC: no entrega postulaciones",
  guardar_ficha: "quien administra, sobre su ficha: no entrega postulaciones",
  cancelar_cambio_de_ficha: "quien administra, sobre su ficha: no entrega postulaciones",
  leer_cambio_de_ficha: "el equipo de Coddvisor, sobre la ficha de un negocio",
  resolver_cambio_de_ficha: "el equipo de Coddvisor, sobre la ficha de un negocio",
  revisar_permiso: "revisa un permiso: no entrega filas",
  cifras_de_talento: "el equipo de Coddvisor",
  escribir_a_coddvisor: "la persona, sobre lo suyo",
  leer_caso: "el equipo de Coddvisor",
  leer_mensaje_a_coddvisor: "el equipo de Coddvisor",
  responder_mensaje_a_coddvisor: "el equipo de Coddvisor",
  resolver_revision: "el equipo de Coddvisor",
  verificar_direccion_del_local: "el equipo de Coddvisor",
  vista_del_cierre:
    "el negocio, sobre su aviso: da un número que no cuenta lo bloqueado ni lo retirado (cerrar-un-aviso.test.ts)",
};
/** Reciben un aviso y entregan sus postulaciones: no rechazan, las quitan de la lista. Con su llamada. */
const LISTAS: Readonly<Record<string, string>> = {
  postulaciones_del_aviso: "select id from empleo.postulaciones_del_aviso($1, null, 50)",
  // Cada etapa con sus primeras y cuántas son (R41, RF-TAL-49).
  postulantes_por_etapa: "select id from empleo.postulantes_por_etapa($1, 50)",
};
/** Cuentan postulaciones del negocio: no rechazan, dejan de contarlas. Con la prueba que lo comprueba. */
const CUENTAN: Readonly<Record<string, string>> = {
  lo_que_espera_al_negocio: "Mis avisos (R30, RF-TAL-39): lo-que-espera-al-negocio.test.ts",
  pendientes_del_negocio: "Inicio (R51, RF-TAL-58): pendientes-del-negocio.test.ts",
  proxima_entrevista_del_negocio: "Inicio (R51, RF-TAL-58): proxima-entrevista.test.ts",
};

/** Las funciones que la aplicación puede llamar con un id, o que leen lo de una postulación, como están en la base. */
const porRevisar = async () =>
  (
    await db.query<{ nombre: string }>(
      `select distinct p.proname as nombre from pg_catalog.pg_proc p
        where pg_catalog.has_function_privilege('coddvisor_app', p.oid, 'execute')
          and ((p.pronamespace = 'empleo'::regnamespace
                and p.proargtypes::oid[] && array['uuid'::regtype, 'uuid[]'::regtype]::oid[])
               or p.prosrc ~ 'empleo\\.(postulacion|postulacion_evento|mensaje|entrevista|cuentas_de_avisos)\\M')
        order by 1`,
    )
  ).rows.map((f) => f.nombre);

const sinRevisar = async () =>
  (await porRevisar()).filter(
    (n) => !(n in PUERTAS) && !(n in DE_OTRO_LADO) && !(n in LISTAS) && !(n in CUENTAN),
  );

/** Una postulación en Me interesa, con su entrevista aceptada si la puerta la necesita. */
async function caso(p?: Puerta): Promise<CasoConEntrevista> {
  return conEntrevista(await postulacionCon(db, t), p);
}
async function conEntrevista(c: Caso, p?: Puerta): Promise<CasoConEntrevista> {
  if (p?.sinEntrevista) return { ...c, entrevista: null };
  const entrevista = await enNegocio(db, c.g, () => proponer(db, c.id));
  await enPersona(db, c.cuenta, () => aceptar(db, entrevista));
  return { ...c, entrevista };
}
const responde = (p: Puerta, c: CasoConEntrevista, opId?: string) =>
  enNegocio(db, c.g, () => p.llamar(c, opId));
const llama = async (p: Puerta, c: CasoConEntrevista) => (await responde(p, c))?.codigo ?? null;

/** Otra persona en el mismo aviso, ya abierta por el negocio y respondida con el mismo toque. */
async function otraEnElAviso(c: Caso, toque: string | null = "me_interesa"): Promise<Caso> {
  const cuenta = await personaConPerfil(db);
  const id = await postularComo(db, cuenta, c.aviso);
  await enNegocio(db, c.g, async () => {
    await leer(db, [id]);
    if (toque) await responder(db, id, toque, toque === "esta_vez_no" ? "otra_persona" : null);
  });
  return { ...c, cuenta, id };
}
const lista = (llamada: string, c: Caso) =>
  enNegocio(db, c.g, async () =>
    (await db.query<{ id: string }>(llamada, [c.aviso])).rows.map((f) => f.id),
  );

beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  t = await equipo(db);
  // Solo de esta prueba: la versión de una postulación, sin pasar por una puerta.
  await db.exec(`create view empleo.seguimiento_de_prueba as select id, version from empleo.postulacion;
    grant select on empleo.seguimiento_de_prueba to coddvisor_app;`);
}, 180_000);
afterAll(async () => {
  await db.close();
});

describe("RF-TAL-13 y RF-TAL-17: toda puerta del negocio frena con un retiro y con un bloqueo", () => {
  it("RF-TAL-13 y RF-TAL-17: toda función que la aplicación llama con un id, o que lee postulaciones, está revisada, y ninguna revisada sobra", async () => {
    const enLaBase = await porRevisar();
    assert.deepEqual(await sinRevisar(), []);
    assert.deepEqual(
      [
        ...Object.keys(PUERTAS),
        ...Object.keys(DE_OTRO_LADO),
        ...Object.keys(LISTAS),
        ...Object.keys(CUENTAN),
      ].filter((n) => !enLaBase.includes(n)),
      [],
    );
  });

  it("RF-TAL-13 y RF-TAL-17: una puerta nueva que nadie revisó sale a la vista", async () => {
    await enTransaccion(db, async () => {
      await db.exec(`create function empleo.puerta_nueva(p_postulacion uuid) returns jsonb language sql security definer
          set search_path = pg_catalog, pg_temp
          as $$ select p.copia from empleo.postulacion p where p.id = p_postulacion $$;
        grant execute on function empleo.puerta_nueva(uuid) to coddvisor_app;`);
      assert.deepEqual(await sinRevisar(), ["puerta_nueva"]);
      await db.exec("drop function empleo.puerta_nueva(uuid)");
      // Una cuenta del negocio entero no recibe ningún id: también tiene que verse.
      await db.exec(`create function empleo.cuenta_nueva() returns bigint language sql security definer
          set search_path = pg_catalog, pg_temp
          as $$ select count(*) from empleo.postulacion $$;
        grant execute on function empleo.cuenta_nueva() to coddvisor_app;`);
      assert.deepEqual(await sinRevisar(), ["cuenta_nueva"]);
      await db.exec("drop function empleo.cuenta_nueva()");
    });
  });

  it("RF-TAL-10: sin pasar por una puerta, el negocio no lee ninguna fila de una postulación", async () => {
    const c = await caso();
    const filas = await enNegocio(db, c.g, async () => {
      const n: Record<string, number> = {};
      for (const tabla of ["postulacion", "mensaje", "entrevista", "postulacion_evento", "bloqueo"])
        n[tabla] = (await db.query(`select 1 from empleo.${tabla}`)).rows.length;
      return n;
    });
    assert.deepEqual(filas, {
      postulacion: 0,
      mensaje: 0,
      entrevista: 0,
      postulacion_evento: 0,
      bloqueo: 0,
    });
  });

  for (const [nombre, p] of Object.entries(PUERTAS)) {
    it(`RF-TAL-13 y RF-TAL-17: ${nombre} frena con el retiro, con el bloqueo y con los dos`, async () => {
      assert.isNull(await llama(p, await caso(p)), "control: sin nada que la corte, funciona");

      const retirado = await caso(p);
      await retirarAviso(db, t, retirado.aviso);
      assert.strictEqual(await llama(p, retirado), RETIRADO, "con el aviso retirado");

      const bloqueado = await caso(p);
      await bloquear(db, bloqueado.cuenta, bloqueado.id);
      assert.strictEqual(await llama(p, bloqueado), NO_EXISTE, "con el negocio bloqueado");

      // Los dos a la vez, en cualquier orden: manda el bloqueo, dicho como un retiro de la
      // persona. Hasta el 23-dic-2026 mandaba CV174, para no delatar el bloqueo con un código
      // propio (CV080). Pero quien se retiró seguía en CV064, y ese cambio lo delataba.
      const primeroElBloqueo = await caso(p);
      await bloquear(db, primeroElBloqueo.cuenta, primeroElBloqueo.id);
      await retirarAviso(db, t, primeroElBloqueo.aviso);
      assert.strictEqual(await llama(p, primeroElBloqueo), NO_EXISTE, "bloqueado y retirado");

      const primeroElRetiro = await caso(p);
      await retirarAviso(db, t, primeroElRetiro.aviso);
      await bloquear(db, primeroElRetiro.cuenta, primeroElRetiro.id);
      assert.strictEqual(await llama(p, primeroElRetiro), NO_EXISTE, "retirado y bloqueado");
    });

    it(`RF-TAL-13: ${nombre} responde lo mismo de quien se retiró y de quien bloqueó, antes y después de que el equipo retire el aviso`, async () => {
      const seRetiro = await caso(p);
      const bloqueo = await conEntrevista(await otraEnElAviso(seRetiro), p);
      // Lo que el negocio guardó de antes: un pedido que sí se hizo, con su op_id.
      const guardado = { seRetiro: op(), bloqueo: op() };
      assert.isNull(await responde(p, seRetiro, guardado.seRetiro), "control");
      assert.isNull(await responde(p, bloqueo, guardado.bloqueo), "control");
      await retirarse(db, seRetiro.cuenta, seRetiro.id);
      await bloquear(db, bloqueo.cuenta, bloqueo.id);

      const comparar = async (cuando: string) => {
        const nuevo = await responde(p, seRetiro);
        assert.strictEqual(nuevo?.codigo, NO_EXISTE, cuando);
        assert.deepEqual(await responde(p, bloqueo), nuevo, `${cuando}, un pedido nuevo`);
        // El mensaje de un op_id repetido nombra ese op_id: es lo único que puede variar.
        const repetido = async (c: CasoConEntrevista, opId: string) => {
          const f = await responde(p, c, opId);
          return f && { ...f, mensaje: f.mensaje.replace(opId, "op") };
        };
        assert.deepEqual(
          await repetido(bloqueo, guardado.bloqueo),
          await repetido(seRetiro, guardado.seRetiro),
          `${cuando}, un pedido repetido`,
        );
      };
      await comparar("con el aviso a la vista");
      await retirarAviso(db, t, seRetiro.aviso);
      await comparar("con el aviso retirado por el equipo");
    });

    // Sin entrevista no hay nada que cancelar.
    for (const toque of [null, "para_la_proxima", "esta_vez_no"])
      it.skipIf(nombre === "cancelar_entrevista_del_negocio")(
        `RF-TAL-13: ${nombre} tampoco los distingue desde ${toque ?? "enviada"}`,
        async () => {
          const seRetiro = { ...(await postulacionCon(db, t, toque)), entrevista: null };
          const bloqueo = { ...(await otraEnElAviso(seRetiro, toque)), entrevista: null };
          await retirarse(db, seRetiro.cuenta, seRetiro.id);
          await bloquear(db, bloqueo.cuenta, bloqueo.id);
          assert.strictEqual(await llama(p, seRetiro), NO_EXISTE);
          assert.deepEqual(await responde(p, bloqueo), await responde(p, seRetiro));
          await retirarAviso(db, t, seRetiro.aviso);
          assert.strictEqual(await llama(p, seRetiro), NO_EXISTE);
          assert.deepEqual(await responde(p, bloqueo), await responde(p, seRetiro));
        },
      );
  }

  it("RF-TAL-13 y RF-TAL-17: leer varias a la vez responde lo mismo con quien se retiró que con quien bloqueó", async () => {
    const seRetiro = await caso();
    const bloqueo = await otraEnElAviso(seRetiro);
    const sigue = await otraEnElAviso(seRetiro);
    await retirarse(db, seRetiro.cuenta, seRetiro.id);
    await bloquear(db, bloqueo.cuenta, bloqueo.id);
    const juntas = (id: string) =>
      enNegocio(db, seRetiro.g, () =>
        fallo("select * from empleo.leer_postulaciones($1, $2::uuid[])", [op(), [id, sigue.id]]),
      );
    assert.strictEqual((await juntas(seRetiro.id))?.codigo, NO_EXISTE);
    assert.deepEqual(await juntas(bloqueo.id), await juntas(seRetiro.id));
    // Con el aviso retirado, la que sigue se dice retirada, vaya con quien vaya.
    await retirarAviso(db, t, seRetiro.aviso);
    assert.strictEqual((await juntas(seRetiro.id))?.codigo, RETIRADO);
    assert.deepEqual(await juntas(bloqueo.id), await juntas(seRetiro.id));
  });

  for (const [nombre, llamada] of Object.entries(LISTAS))
    it(`RF-TAL-13 y RF-TAL-17: ${nombre} quita la postulación con el retiro y con el bloqueo`, async () => {
      const libre = await caso();
      assert.deepEqual(await lista(llamada, libre), [libre.id], "control");
      const retirado = await caso();
      await retirarAviso(db, t, retirado.aviso);
      assert.deepEqual(await lista(llamada, retirado), []);
      const bloqueado = await caso();
      await bloquear(db, bloqueado.cuenta, bloqueado.id);
      assert.deepEqual(await lista(llamada, bloqueado), []);
    });

  it("RF-TAL-39, RF-TAL-13 y RF-TAL-17: la cuenta del aviso deja de contar la conversación con el retiro y con el bloqueo", async () => {
    const cuenta = (c: Caso) =>
      enNegocio(db, c.g, async () => {
        const r = await db.query<{ n: number }>(
          "select le_escribieron as n from empleo.lo_que_espera_al_negocio(array[$1]::uuid[])",
          [c.aviso],
        );
        return r.rows[0]?.n;
      });
    const conMensaje = async () => {
      const c = await caso();
      await enPersona(db, c.cuenta, () =>
        db.query("select empleo.escribir_mi_mensaje($1, $2, 'Hola')", [op(), c.id]),
      );
      return c;
    };
    assert.strictEqual(await cuenta(await conMensaje()), 1, "control");
    const retirado = await conMensaje();
    await retirarAviso(db, t, retirado.aviso);
    assert.strictEqual(await cuenta(retirado), 0);
    const bloqueado = await conMensaje();
    await bloquear(db, bloqueado.cuenta, bloqueado.id);
    assert.strictEqual(await cuenta(bloqueado), 0);
  });
});

// R28, T5 (RF-TAL-13 y RF-TAL-17): la revisión de todas las puertas. Las
// funciones no se copian de una lista de memoria: salen del catálogo de la
// base. Toda función de empleo que la aplicación puede llamar con un id, y toda
// la que lee postulaciones, mensajes o entrevistas aunque no reciba ninguno
// (una cuenta o una lista del negocio entero delataría un bloqueo), tiene que
// estar aquí, probada con un retiro y con un bloqueo, o dicha como de otro
// lado con su porqué. Una puerta nueva que nadie revisó hace fallar la prueba.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, enTransaccion } from "./apoyo.ts";
import {
  aceptar,
  bloquear,
  type Caso,
  type Equipo,
  enDias,
  enNegocio,
  enPersona,
  equipo,
  postulacionCon,
  proponer,
  retirarAviso,
  sembrarTalento,
} from "./talento.ts";

interface CasoConEntrevista extends Caso {
  /** La entrevista aceptada; null en la puerta que propone, que no puede tener otra vigente. */
  entrevista: string | null;
}
interface Puerta {
  /** Lo que responde a quien la llama con el negocio abierto: el código, o null si funcionó. */
  llamar: (c: CasoConEntrevista) => Promise<string | null>;
  /** Con la persona que bloqueó al negocio. */
  conBloqueo: string;
  sinEntrevista?: true;
}

let db: PGlite;
let t: Equipo;
const op = () => crypto.randomUUID();
const codigo = (sql: string, valores: unknown[]) => codigoDeError(db, sql, valores);

const RETIRADO = "CV174";
/** Las que muestran: responden como si la postulación no existiera. */
const NO_EXISTE = "CV064";
/** Las que escriben: dicen lo mismo que antes de R28 (aclaración 5). */
const NO_RECIBE = "CV080";

/** Cada puerta del negocio que recibe una postulación, una lista o una entrevista. */
const PUERTAS: Record<string, Puerta> = {
  leer_postulaciones: {
    llamar: (c) =>
      codigo("select * from empleo.leer_postulaciones($1, array[$2]::uuid[])", [op(), c.id]),
    conBloqueo: NO_EXISTE,
  },
  responder: {
    llamar: async (c) => {
      // La versión se lee por fuera de la puerta: aquí importa quién la deja pasar.
      const v = await db.query<{ v: number }>(
        "select version as v from empleo.seguimiento_de_prueba where id = $1",
        [c.id],
      );
      return codigo("select empleo.responder($1, $2, 'para_la_proxima', null, $3, $4, $5)", [
        op(),
        c.id,
        v.rows[0]?.v,
        c.entrevista,
        // Aceptada una vez: su versión es la segunda.
        2,
      ]);
    },
    conBloqueo: NO_EXISTE,
  },
  seguimiento_de_postulacion: {
    llamar: (c) => codigo("select empleo.seguimiento_de_postulacion($1)", [c.id]),
    conBloqueo: NO_EXISTE,
  },
  mensajes_del_negocio: {
    llamar: (c) => codigo("select * from empleo.mensajes_del_negocio($1, null, null)", [c.id]),
    conBloqueo: NO_EXISTE,
  },
  escribir_mensaje_del_negocio: {
    llamar: (c) =>
      codigo("select empleo.escribir_mensaje_del_negocio($1, $2, 'Hola')", [op(), c.id]),
    conBloqueo: NO_RECIBE,
  },
  proponer_entrevista: {
    llamar: (c) =>
      codigo("select empleo.proponer_entrevista($1, $2, $3::date, '10:00', 'por_llamada')", [
        op(),
        c.id,
        enDias(1),
      ]),
    conBloqueo: NO_RECIBE,
    sinEntrevista: true,
  },
  cancelar_entrevista_del_negocio: {
    llamar: (c) =>
      codigo("select empleo.cancelar_entrevista_del_negocio($1, $2, $3)", [
        op(),
        c.entrevista,
        // Aceptada una vez: su versión es la segunda.
        2,
      ]),
    conBloqueo: "CV076",
  },
  celular_de_postulacion: {
    llamar: (c) => codigo("select empleo.celular_de_postulacion($1, $2)", [op(), c.id]),
    conBloqueo: "CV079",
  },
  contacto_de_postulacion: {
    llamar: (c) => codigo("select empleo.contacto_de_postulacion($1, $2)", [op(), c.id]),
    conBloqueo: "CV079",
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
  mis_mensajes: "la persona, sobre lo suyo",
  mis_postulaciones: "la persona, sobre lo suyo",
  olvidar_persona: "la persona, sobre lo suyo",
  postular: "la persona, sobre lo suyo",
  reportar_desde_postulacion: "la persona, sobre lo suyo",
  uso_del_local:
    "el negocio, sobre su local: solo cuenta, sin ids; que deja de contar a quien bloqueó y lo que el equipo retiró lo prueba olvidar-locales.test.ts",
  retirar_postulacion: "la persona, sobre lo suyo",
  silenciar_conversacion: "la persona, sobre lo suyo",
  reportar_aviso: "cualquiera, sobre un aviso público",
  cerrar_aviso: "el negocio, sobre su aviso: no entrega postulaciones",
  guardar_aviso: "el negocio, sobre su aviso: no entrega postulaciones",
  publicar_aviso: "el negocio, sobre su aviso: no entrega postulaciones",
  corregir_identificador_tributario: "la dueña, sobre su RUC: no entrega postulaciones",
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
/** Recibe avisos y cuenta sus postulaciones: no rechaza, deja de contarlas (R30, RF-TAL-39). */
const CUENTA = "lo_que_espera_al_negocio";

/** Las funciones que la aplicación puede llamar con un id, o que leen lo de una postulación, como están en la base. */
const porRevisar = async () =>
  (
    await db.query<{ nombre: string }>(
      `select distinct p.proname as nombre from pg_catalog.pg_proc p
        where pg_catalog.has_function_privilege('coddvisor_app', p.oid, 'execute')
          and ((p.pronamespace = 'empleo'::regnamespace
                and p.proargtypes::oid[] && array['uuid'::regtype, 'uuid[]'::regtype]::oid[])
               or p.prosrc ~ 'empleo\\.(postulacion|postulacion_evento|mensaje|entrevista)\\M')
        order by 1`,
    )
  ).rows.map((f) => f.nombre);

const sinRevisar = async () =>
  (await porRevisar()).filter(
    (n) => !(n in PUERTAS) && !(n in DE_OTRO_LADO) && !(n in LISTAS) && n !== CUENTA,
  );

/** Una postulación en Me interesa, con su entrevista aceptada si la puerta la necesita. */
async function caso(p?: Puerta): Promise<CasoConEntrevista> {
  const c = await postulacionCon(db, t);
  if (p?.sinEntrevista) return { ...c, entrevista: null };
  const entrevista = await enNegocio(db, c.g, () => proponer(db, c.id));
  await enPersona(db, c.cuenta, () => aceptar(db, entrevista));
  return { ...c, entrevista };
}
const llama = (p: Puerta, c: CasoConEntrevista) => enNegocio(db, c.g, () => p.llamar(c));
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
        CUENTA,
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
      assert.strictEqual(await llama(p, bloqueado), p.conBloqueo, "con el negocio bloqueado");

      // Los dos a la vez, en cualquier orden: manda el retiro, y nunca se delata el bloqueo.
      const primeroElBloqueo = await caso(p);
      await bloquear(db, primeroElBloqueo.cuenta, primeroElBloqueo.id);
      await retirarAviso(db, t, primeroElBloqueo.aviso);
      assert.strictEqual(await llama(p, primeroElBloqueo), RETIRADO, "bloqueado y retirado");

      const primeroElRetiro = await caso(p);
      await retirarAviso(db, t, primeroElRetiro.aviso);
      await bloquear(db, primeroElRetiro.cuenta, primeroElRetiro.id);
      assert.strictEqual(await llama(p, primeroElRetiro), RETIRADO, "retirado y bloqueado");
    });
  }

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

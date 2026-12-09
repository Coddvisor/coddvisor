// R11 de Talento: la puerta del negocio solo abre lo suyo (RF-TAL-10,
// RNF-SEG-01, BD-14). Una puerta del negocio que abre la puerta firmada y
// olvida su filtro recibe de la base solo lo de su negocio; la persona que la
// usa actúa como el negocio, no como persona; la puerta vale para el negocio
// con que se abrió; y la aplicación nunca ve más por una puerta abierta.
//
// Las puertas de prueba son como las de verdad: coddvisor_puertas_empleo es su
// dueño (nucleo.preparar_puerta) y la aplicación las llama con el contexto que
// abre el portero. Ninguna filtra por negocio: lo que reciben es lo que deja
// la base.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, MIGRADOR } from "./apoyo.ts";
import {
  comoNegocio,
  type DosNegocios,
  dosNegocios,
  hastaLaEntrevista,
  type Postulante,
  postulante,
} from "./salida.ts";
import {
  type Equipo,
  enNegocio,
  enPersona,
  equipo,
  postularComo,
  sembrarTalento,
} from "./talento.ts";

// Hasta que la migración de R11 cierre el hueco, estas pruebas fallan como se
// espera (tarea T1). La tarea T5 cambia it.fails por it.
const hastaR11 = it.fails;

let db: PGlite;
let t: Equipo;
let r: DosNegocios;
/** Integrante de A que también postuló a B y conversa con B. */
let rosa: { p: Postulante; id: string; mensaje: string };
/** Postuló a A y después se olvidó su cuenta. */
let olvidada: string;

/** Las seis tablas de la persona que usan las puertas del negocio. */
const DEL_NEGOCIO = [
  "postulacion",
  "mensaje",
  "entrevista",
  "postulacion_evento",
  "celular_visto",
  "bloqueo",
] as const;
/** Las tablas de la persona que ninguna puerta del negocio usa. */
const SOLO_DE_LA_PERSONA = ["perfil_postulante", "silencio", "operacion_de_persona"] as const;

/** Crea una puerta de prueba como quien migra, con su dueño de área, y se la da a la aplicación. */
async function puertaDePrueba(ddl: string, firma: string): Promise<void> {
  await db.exec(`set role ${MIGRADOR}`);
  try {
    await db.exec(ddl);
    await db.query("select nucleo.preparar_puerta($1::regprocedure)", [firma]);
  } finally {
    await db.exec("reset role");
  }
  await db.exec(`grant execute on function ${firma} to coddvisor_app`);
}

beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  t = await equipo(db);
  r = await dosNegocios(db, t);

  // A también ve un celular, y su postulante silencia la conversación.
  await enNegocio(db, r.a, () =>
    db.query("select empleo.contacto_de_postulacion(gen_random_uuid(), $1)", [r.conEntrevista.id]),
  );
  await enPersona(db, r.conEntrevista.p.cuenta, () =>
    db.query("select empleo.silenciar_conversacion(gen_random_uuid(), $1, true)", [
      r.conEntrevista.id,
    ]),
  );
  // Alguien postula a A y lo bloquea.
  const bloquea = await postulante(db);
  const aA = await postularComo(db, bloquea.cuenta, r.avisoA);
  await enPersona(db, bloquea.cuenta, () =>
    db.query("select empleo.bloquear_negocio(gen_random_uuid(), $1)", [aA]),
  );
  // Alguien postula a A y después pide que lo olviden.
  const seOlvida = await postulante(db);
  olvidada = await postularComo(db, seOlvida.cuenta, r.avisoA);
  await enPersona(db, seOlvida.cuenta, () =>
    db.query("select empleo.olvidar_persona(gen_random_uuid())"),
  );
  // Rosa es integrante de A y postuló a B, con quien conversa.
  const pRosa = await postulante(db);
  const membresia = crypto.randomUUID();
  await db.query(
    "insert into identidad.membresia (tenant_id, id, cuenta_id, principal, situacion) values ($1, $2, $3, false, 'activa')",
    [r.a.negocio, membresia, pRosa.cuenta],
  );
  await db.query(
    "insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo) values ($1, gen_random_uuid(), $2, 'encargado')",
    [r.a.negocio, membresia],
  );
  rosa = { p: pRosa, ...(await hastaLaEntrevista(db, r.b, r.avisoB, pRosa)) };

  // Abre la puerta del negocio y lee una tabla entera, sin filtro.
  await puertaDePrueba(
    `create function empleo.prueba_ver(p_tabla text) returns setof uuid language plpgsql security definer
     set search_path = '' as $$
     begin
       perform nucleo.abrir_puerta('empleo.prueba_ver');
       return query execute pg_catalog.format('select id from empleo.%I', p_tabla);
       perform nucleo.cerrar_puerta();
     end $$`,
    "empleo.prueba_ver(text)",
  );
}, 180_000);
afterAll(async () => {
  await db.close();
});

/** Lo que es de un negocio en una tabla de la persona, leído sin la seguridad por fila. */
async function delNegocio(tabla: string, negocio: string): Promise<string[]> {
  const sql =
    tabla === "bloqueo"
      ? "select b.id from empleo.bloqueo b where b.negocio_id = $1"
      : tabla === "postulacion"
        ? `select p.id from empleo.postulacion p
             join control.aviso_publicado_de d on d.aviso_publicado_id = p.aviso_publicado_id
            where d.negocio_id = $1`
        : `select h.id from empleo.${tabla} h
             join empleo.postulacion p on p.id = h.postulacion_id
             join control.aviso_publicado_de d on d.aviso_publicado_id = p.aviso_publicado_id
            where d.negocio_id = $1`;
  return (await db.query<{ id: string }>(sql, [negocio])).rows.map((x) => x.id).sort();
}

async function ids(sql: string, params: unknown[] = []): Promise<string[]> {
  return (await db.query<{ id: string }>(sql, params)).rows.map((x) => x.id).sort();
}

/** Lo que recibe la puerta de prueba de una tabla, con el negocio abierto por la cuenta dada. */
function loQueVe(tabla: string, cuenta = r.a.cuenta): Promise<string[]> {
  return comoNegocio(db, { ...r.a, cuenta }, () =>
    ids("select x as id from empleo.prueba_ver($1) x", [tabla]),
  );
}

describe("RF-TAL-10: la puerta de un negocio que olvida su filtro recibe solo lo de ese negocio", () => {
  for (const tabla of DEL_NEGOCIO) {
    hastaR11(`RF-TAL-10: de empleo.${tabla}, la puerta de A recibe solo lo de A`, async () => {
      const deA = await delNegocio(tabla, r.a.negocio);
      const deB = await delNegocio(tabla, r.b.negocio);
      assert.isNotEmpty(deA, `A no tiene filas en ${tabla}: la prueba no prueba nada`);
      assert.isNotEmpty(deB, `B no tiene filas en ${tabla}: la prueba no prueba nada`);
      assert.deepEqual(await loQueVe(tabla), deA);
    });
  }

  it("RF-TAL-10: una postulación olvidada de A sigue a la vista de A, sin su cuenta", async () => {
    const vistas = await loQueVe("postulacion");
    assert.include(vistas, olvidada);
    const fila = await db.query<{ cuenta_id: string | null }>(
      "select cuenta_id from empleo.postulacion where id = $1",
      [olvidada],
    );
    assert.isNull(fila.rows[0]?.cuenta_id);
  });

  for (const tabla of SOLO_DE_LA_PERSONA) {
    hastaR11(`RNF-SEG-01: de empleo.${tabla}, la puerta de A no recibe nada`, async () => {
      const todas = await ids(`select id from empleo.${tabla}`);
      assert.isNotEmpty(todas, `no hay filas en ${tabla}: la prueba no prueba nada`);
      assert.deepEqual(await loQueVe(tabla), []);
    });
  }

  hastaR11(
    "RNF-SEG-01: la puerta de A ve el bloqueo de una persona a A, y no su bloqueo a B",
    async () => {
      const vistos = await loQueVe("bloqueo");
      assert.deepEqual(vistos, await delNegocio("bloqueo", r.a.negocio));
      for (const id of await delNegocio("bloqueo", r.b.negocio)) assert.notInclude(vistos, id);
    },
  );
});

describe("RF-TAL-10: dentro del negocio, solo el negocio", () => {
  hastaR11(
    "RF-TAL-10: Rosa, integrante de A que postuló a B, no ve por la puerta de A su postulación a B ni su conversación con B",
    async () => {
      const postulaciones = await loQueVe("postulacion", rosa.p.cuenta);
      assert.notInclude(postulaciones, rosa.id);
      assert.deepEqual(postulaciones, await delNegocio("postulacion", r.a.negocio));
      const suyos = await ids("select id from empleo.mensaje where postulacion_id = $1", [rosa.id]);
      assert.isNotEmpty(suyos);
      const mensajes = await loQueVe("mensaje", rosa.p.cuenta);
      for (const id of suyos) assert.notInclude(mensajes, id);
    },
  );
});

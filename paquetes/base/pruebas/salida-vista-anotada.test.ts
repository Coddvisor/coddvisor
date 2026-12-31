// Prueba de salida de la ola 5 (07, «Cómo se prueba»): ninguna lectura de una
// postulación sale sin su vista anotada. Se llama a cada función que la
// aplicación puede ejecutar, leída del catálogo, con cada id del recorrido:
// si lo que devuelve trae algo de la persona (su copia, su celular o lo que
// escribió, en su respuesta o en el texto de su error, salvo lo que la misma
// llamada llevaba), esa misma llamada dejó una vista nueva en
// control.postulacion_vista para ese negocio y esa postulación. Y el equipo
// de Coddvisor, que no ve postulaciones (D4), no recibe nada de ninguna.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada } from "./apoyo.ts";
import {
  apellido,
  BARRIDO,
  comoEquipo,
  comoNegocio,
  type DosNegocios,
  dosNegocios,
  enCadaLlamada,
  funcionesDeLaApp,
  halladas,
  llamadas,
  marcasDe,
  primerNombre,
  queNoLlevaba,
} from "./salida.ts";
import { type Equipo, equipo, sembrarTalento } from "./talento.ts";

let db: PGlite;
let t: Equipo;
let r: DosNegocios;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  t = await equipo(db);
  r = await dosNegocios(db, t);
}, 120_000);
afterAll(async () => {
  await db.close();
});

/** Cuántas vistas tiene la postulación para el negocio, contadas como el dueño de la base. */
async function vistas(negocio: string, postulacion: string): Promise<number> {
  await db.exec("savepoint contar");
  try {
    await db.exec("reset role");
    const q = await db.query<{ n: number }>(
      "select count(*)::int as n from control.postulacion_vista where negocio_id = $1 and postulacion_id = $2",
      [negocio, postulacion],
    );
    return q.rows[0]?.n ?? -1;
  } finally {
    await db.exec("rollback to savepoint contar");
  }
}

/**
 * Las funciones que leen la copia de una postulación o su celular, cada una
 * con lo que hace con ellos. Una función nueva que los lea no pasa hasta que
 * se diga aquí qué hace, y si los entrega a un negocio, la prueba de abajo
 * exige su vista.
 */
const LEEN_LA_COPIA: Readonly<Record<string, string>> = {
  "empleo.leer_postulaciones": "la entrega al negocio y anota la vista (puerta leer_postulaciones)",
  "empleo.celular_de_postulacion":
    "entrega el celular al negocio y anota la vista (puerta contacto) y empleo.celular_visto",
  "empleo.postulaciones_del_aviso":
    "entrega el nombre de lo que el negocio ya abrió (NOMBRE_DE_LO_YA_ABIERTO), y nada de lo demás",
  "empleo.postulantes_por_etapa":
    "entrega el nombre de lo que el negocio ya abrió (NOMBRE_DE_LO_YA_ABIERTO), y nada de lo demás",
  "empleo.proxima_entrevista_del_negocio":
    "entrega el primer nombre de lo que el negocio ya abrió (PRIMER_NOMBRE_DE_LO_YA_ABIERTO), y nada de lo demás",
  "empleo.noticias_del_negocio":
    "entrega el primer nombre de lo que el negocio ya abrió (PRIMER_NOMBRE_DE_LO_YA_ABIERTO), y nada de lo demás",
  "empleo.mi_postulacion": "es de la persona: le muestra su propia copia",
  "empleo.seguimiento_de_postulacion": "es de la persona: su línea de tiempo",
  "empleo.postular": "la escribe y devuelve solo el id",
};

/**
 * Las puertas de la lista de quienes postulan: entregan el nombre, y solo el nombre, de una postulación que el
 * negocio ya abrió y cuya vista ya quedó anotada (RF-TAL-10, R41). Cualquier otro dato por ahí, o el nombre de
 * una que nadie abrió, sigue siendo una lectura sin su vista.
 */
const NOMBRE_DE_LO_YA_ABIERTO: ReadonlySet<string> = new Set([
  "empleo.postulaciones_del_aviso",
  "empleo.postulantes_por_etapa",
]);

/** El Inicio del negocio (RF-TAL-58, R51): con las mismas condiciones, y solo la primera palabra del nombre. */
const PRIMER_NOMBRE_DE_LO_YA_ABIERTO: ReadonlySet<string> = new Set([
  "empleo.proxima_entrevista_del_negocio",
  "empleo.noticias_del_negocio",
]);

/**
 * Lo único que el equipo recibe de una persona, con su motivo: lo que ella misma le escribió y a quién responderle.
 * Vale solo para estas marcas y esta función: su celular o su postulación por ahí seguirían siendo una fuga.
 */
const EL_EQUIPO_RECIBE: Readonly<Record<string, string>> = {
  "empleo.leer_mensaje_a_coddvisor":
    "RF-TAL-47: la persona le escribió a Coddvisor; el equipo lee su mensaje, su nombre y su correo para responderle, y la lectura queda anotada",
};

describe("RF-TAL-10: ninguna lectura de una postulación sale sin su vista anotada (salida de la ola 5)", () => {
  it("RF-TAL-10: cada función que la aplicación ejecuta y lee la copia o el celular dice qué hace con ellos", async () => {
    const q = await db.query<{ f: string }>(
      `select distinct n.nspname || '.' || p.proname as f
         from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid = p.pronamespace
        where has_function_privilege('coddvisor_app', p.oid, 'EXECUTE')
          and n.nspname not in ('pg_catalog', 'information_schema')
          and (p.prosrc ~ '\\mcopia\\M' or p.prosrc ~ 'primer_nombre_a_la_vista' or p.prosrc ~ '\\mcelular_enviado\\M')
        order by 1`,
    );
    assert.sameMembers(
      q.rows.map((f) => f.f),
      Object.keys(LEEN_LA_COPIA),
    );
  });

  it(
    "RF-TAL-10: toda llamada con A abierto que entrega algo de la persona deja una vista nueva de esa postulación",
    async () => {
      const casos = [
        { id: r.sinLeer.id, marcas: marcasDe(r.sinLeer.p), nombre: "", primero: "", apellido: "" },
        {
          id: r.conEntrevista.id,
          marcas: marcasDe(r.conEntrevista.p, r.conEntrevista.mensaje),
          nombre: r.conEntrevista.p.nombre,
          primero: primerNombre(r.conEntrevista.p.nombre),
          apellido: apellido(r.conEntrevista.p.nombre),
        },
      ];
      // La de la entrevista ya se leyó, pero hoy nadie vio su celular ni su conversación.
      const puertas = await db.query<{ puerta: string }>(
        "select distinct puerta from control.postulacion_vista where postulacion_id = $1",
        [r.conEntrevista.id],
      );
      assert.deepEqual(
        puertas.rows.map((f) => f.puerta),
        ["leer_postulaciones"],
      );
      const firmas = await funcionesDeLaApp(db);
      const sinVista: string[] = [];
      const entregaron = new Set<string>();
      const dijeronElNombre = new Set<string>();
      await comoNegocio(db, r.a, async () => {
        const antes = new Map<string, number>();
        for (const c of casos) antes.set(c.id, await vistas(r.a.negocio, c.id));
        await enCadaLlamada(db, llamadas(firmas, r.camino), async (l, salida) => {
          for (const c of casos) {
            const todo = halladas(salida, queNoLlevaba(l.params, c.marcas));
            const puede = NOMBRE_DE_LO_YA_ABIERTO.has(l.funcion)
              ? [c.nombre, c.primero, c.apellido]
              : PRIMER_NOMBRE_DE_LO_YA_ABIERTO.has(l.funcion)
                ? [c.primero]
                : [];
            const vio = todo.filter((m) => !puede.includes(m));
            if (vio.length < todo.length) dijeronElNombre.add(l.funcion);
            if (vio.length === 0) continue;
            entregaron.add(l.funcion);
            if ((await vistas(r.a.negocio, c.id)) <= (antes.get(c.id) ?? 0))
              sinVista.push(`${l.funcion}(${JSON.stringify(l.params)}) entregó ${vio.join(", ")}`);
          }
        });
      });
      assert.deepEqual(sinVista, []);
      // La prueba llega a las tres puertas que entregan algo de la persona.
      assert.sameMembers(
        [...entregaron],
        [
          "empleo.leer_postulaciones",
          "empleo.celular_de_postulacion",
          "empleo.contacto_de_postulacion",
          "empleo.mensajes_del_negocio",
        ],
      );
      // La excepción se usó: el barrido llegó a leer el nombre por cada puerta de la lista.
      assert.sameMembers(
        [...dijeronElNombre],
        [...NOMBRE_DE_LO_YA_ABIERTO, ...PRIMER_NOMBRE_DE_LO_YA_ABIERTO],
      );
    },
    BARRIDO,
  );

  it(
    "RF-TAL-06: el equipo de Coddvisor, con el caso abierto, no recibe nada de ninguna persona, ni la dirección de un negocio de persona natural",
    async () => {
      const marcas = [
        ...marcasDe(r.sinLeer.p),
        ...marcasDe(r.conEntrevista.p, r.conEntrevista.mensaje),
        ...marcasDe(r.deB.p, r.deB.mensaje),
        ...marcasDe(r.sinPostular),
        // B es persona natural: su dirección puede ser la de su casa (RF-TAL-14).
        r.direccionDeB,
        r.mensajeACoddvisor?.texto ?? "",
      ].filter((m) => m !== "");
      const deQuienEscribio = await db.query<{ nombre: string; correo: string }>(
        "select nombre, correo from control.cuenta where id = $1",
        [r.deB.p.cuenta],
      );
      const suyo = [
        r.mensajeACoddvisor?.texto,
        deQuienEscribio.rows[0]?.nombre,
        deQuienEscribio.rows[0]?.correo,
      ];
      const recibio = new Set<string>();
      const firmas = await funcionesDeLaApp(db);
      const fugas: string[] = [];
      const respondieron = await comoEquipo(db, t, () =>
        enCadaLlamada(db, llamadas(firmas, r.camino), async (l, salida) => {
          for (const m of halladas(salida, queNoLlevaba(l.params, marcas))) {
            if (l.funcion in EL_EQUIPO_RECIBE && suyo.includes(m)) recibio.add(m);
            else fugas.push(`${l.funcion}(${JSON.stringify(l.params)}): ${m}`);
          }
        }),
      );
      assert.deepEqual(fugas, []);
      // La excepción se usó: el barrido llegó a leer el mensaje.
      assert.isTrue(recibio.has(r.mensajeACoddvisor?.texto ?? ""));
      for (const f of ["empleo.leer_caso", "empleo.cola_del_equipo"])
        assert.isTrue(respondieron.has(f), `${f} no respondió con el equipo abierto`);
    },
    BARRIDO,
  );
});

// Controles de la prueba de salida del aislamiento entre negocios (RNF-SEG-01):
// el barrido de salida-aislamiento.test.ts (fugasDeB, en salida.ts) reconoce
// lo de B cuando lo ve y encuentra una fuga puesta a propósito: en la
// respuesta, en el texto de un error, con el nombre del equipo de B y en una
// función que no devuelve nada pero escribe en lo de B. Cada función de
// prueba se crea, se barre y se quita.
//
// El último control mide la distancia entre la prueba y la base real: en
// Supabase migra «postgres», que se salta la seguridad por fila, y PostgreSQL
// mira ese permiso contra el dueño de la puerta, no contra quien la llama. El
// rol que migra en las pruebas también se la salta (apoyo.ts).
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, MIGRADOR } from "./apoyo.ts";
import {
  BARRIDO,
  comoNegocio,
  type DosNegocios,
  dosNegocios,
  enCadaLlamada,
  fugasDeB,
  funcionesDeLaApp,
  halladas,
  llamadas,
  primerNombre,
  privadasDeB,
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

/** Crea una función de prueba que la aplicación ejecuta, barre con A abierto solo esa y la quita. */
async function barrerCon(ddl: string, firma: string): Promise<string[]> {
  await db.exec(ddl);
  await db.exec(`grant execute on function ${firma} to coddvisor_app`);
  try {
    const nombre = firma.slice(0, firma.indexOf("("));
    const firmas = (await funcionesDeLaApp(db)).filter((f) => f.funcion === nombre);
    assert.lengthOf(firmas, 1, "el barrido no ve la función de prueba");
    const { fugas, respondieron } = await fugasDeB(db, r, { tipo: "negocio", g: r.a }, firmas);
    assert.isTrue(respondieron.has(nombre) || fugas.length > 0, "la función de prueba no se llamó");
    return fugas;
  } finally {
    await db.exec(`drop function ${firma}`);
  }
}

describe("RNF-SEG-01: el barrido de salida reconoce lo de B y nota una fuga puesta a propósito", () => {
  it(
    "RNF-SEG-01: con B abierto, las mismas llamadas sí entregan lo de B: la prueba sabe reconocerlo",
    async () => {
      const firmas = await funcionesDeLaApp(db);
      const vistas = new Set<string>();
      await comoNegocio(db, r.b, () =>
        enCadaLlamada(db, llamadas(firmas, r.camino), async (_, salida) => {
          for (const m of halladas(salida, privadasDeB(r))) vistas.add(m);
        }),
      );
      for (const m of [r.deB.p.nombre, r.deB.p.celular, r.deB.mensaje])
        assert.isTrue(vistas.has(m), `B no ve ${m}`);
    },
    BARRIDO,
  );

  it(
    "RNF-SEG-01: un error que lleva el nombre de la postulante de B es fuga: el barrido lee el texto de los errores",
    async () => {
      const fugas = await barrerCon(
        `create function empleo.control_error(p_id uuid) returns text language plpgsql security definer
         set search_path = pg_catalog, pg_temp as $$
       declare v text;
       begin
         select po.copia ->> 'nombre' into v from empleo.postulacion po where po.id = p_id;
         if v is not null then
           raise exception 'Esta postulación no es de su negocio' using errcode = 'P0001', detail = v;
         end if;
         return null;
       end $$`,
        "empleo.control_error(uuid)",
      );
      assert.isTrue(
        fugas.some((f) => f.includes(" en su error: ") && f.endsWith(r.deB.p.nombre)),
        "el barrido no leyó el detalle del error",
      );
    },
    BARRIDO,
  );

  it(
    "RF-TAL-10: solo la primera palabra del nombre de la postulante de B también es fuga",
    async () => {
      const fugas = await barrerCon(
        `create function empleo.control_primer_nombre(p_id uuid) returns text language sql security definer
         set search_path = pg_catalog, pg_temp as $$
         select split_part(po.copia ->> 'nombre', ' ', 1) from empleo.postulacion po where po.id = p_id
       $$`,
        "empleo.control_primer_nombre(uuid)",
      );
      assert.isTrue(
        fugas.some((f) => f.endsWith(primerNombre(r.deB.p.nombre))),
        "el barrido no reconoce un nombre recortado",
      );
    },
    BARRIDO,
  );

  it(
    "RNF-SEG-01: los nombres del equipo de B son fuga: el barrido reconoce a su dueña y a su encargado",
    async () => {
      const fugas = await barrerCon(
        `create function empleo.control_equipo(p_negocio uuid) returns setof text language sql security definer
         set search_path = pg_catalog, pg_temp as $$
         select c.nombre from identidad.membresia m
           join control.cuenta c on c.id = m.cuenta_id where m.tenant_id = p_negocio
       $$`,
        "empleo.control_equipo(uuid)",
      );
      assert.isNotEmpty(
        fugas,
        "el barrido no reconoce el nombre de la dueña ni del encargado de B",
      );
    },
    BARRIDO,
  );

  it(
    "RNF-SEG-01: una función que no devuelve nada y escribe en lo de B es fuga: el barrido compara la huella de B",
    async () => {
      const fugas = await barrerCon(
        `create function empleo.control_escribe(p_local uuid) returns void language sql security definer
         set search_path = pg_catalog, pg_temp as $$
         update nucleo.establecimiento set nombre = nombre || ' cambiado' where id = p_local
       $$`,
        "empleo.control_escribe(uuid)",
      );
      assert.isTrue(
        fugas.some((f) => f.includes(r.b.local) && f.endsWith("cambió lo de B")),
        "el barrido no notó que la función cambió el local de B",
      );
    },
    BARRIDO,
  );
});

describe("RNF-SEG-01: una puerta se salta la seguridad por fila solo si su dueño se la salta", () => {
  it(
    "RNF-SEG-01: con el rol que migra como el postgres de Supabase, una puerta sin filtro cuyo dueño es ese rol deja ver otro negocio; con el rol de su área, no",
    async () => {
      const nombre = "empleo.control_dueno";
      const firma = `${nombre}(uuid)`;
      const barrer = async () => {
        const firmas = (await funcionesDeLaApp(db)).filter((f) => f.funcion === nombre);
        assert.lengthOf(firmas, 1, "el barrido no ve la función de prueba");
        return fugasDeB(db, r, { tipo: "negocio", g: r.a }, firmas);
      };
      // La puerta la crea el rol que migra, como en la base real, y no filtra
      // por negocio: confía en la seguridad por fila.
      await db.exec(`set role ${MIGRADOR}`);
      try {
        await db.exec(
          `create function ${nombre}(p_id uuid) returns text language sql security definer
           set search_path = pg_catalog, pg_temp as $$
           select po.copia ->> 'nombre' from empleo.postulacion po where po.id = p_id
         $$`,
        );
      } finally {
        await db.exec("reset role");
      }
      await db.exec(`grant execute on function ${firma} to coddvisor_app`);
      try {
        const conElQueMigra = await barrer();
        assert.isTrue(
          conElQueMigra.fugas.some((f) => f.endsWith(r.deB.p.nombre)),
          "con el rol que migra como dueño, la puerta no dejó ver a la postulante de B",
        );

        // La misma puerta, con el rol de su área como dueño: ese rol lee la
        // tabla, pero no se salta la seguridad por fila.
        await db.exec(`alter function ${firma} owner to coddvisor_puertas_empleo`);
        const conSuArea = await barrer();
        assert.isTrue(
          conSuArea.respondieron.has(nombre),
          "con el rol de su área, la puerta no respondió",
        );
        assert.deepEqual(conSuArea.fugas, []);
      } finally {
        await db.exec(`drop function if exists ${firma}`);
      }
    },
    BARRIDO,
  );
});

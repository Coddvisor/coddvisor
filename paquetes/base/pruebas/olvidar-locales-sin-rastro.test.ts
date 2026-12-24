// R21 de Talento, T43 (RF-TAL-16): después de borrar la dirección, ni el
// nombre, ni la calle, ni el distrito de un local quedan en ninguna columna de
// la base, salvo donde la decisión 17 dice que quedan. Lee el catálogo: una
// columna nueva queda revisada sin tocar este archivo.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada } from "./apoyo.ts";
import { columnas, dondeAparece } from "./salida.ts";
import {
  aceptar,
  avisoVisible,
  direccionVerificada,
  type Equipo,
  enDias,
  enNegocio,
  enPersona,
  equipo,
  leer,
  type Negocio,
  negocioNuevo,
  personaConPerfil,
  postularComo,
  proponer,
  responder,
  sembrarTalento,
} from "./talento.ts";

const LOCAL = {
  nombre: "Bodega Zorzalina",
  direccion: "Jirón Tordillera 4471",
  distrito: "Quilcapampa",
  division: "XA-Q7",
};
/** Las mismas palabras como las guardaría una columna que las limpia: en minúsculas o para un enlace. */
const VALORES = [LOCAL.nombre, LOCAL.direccion, LOCAL.distrito, LOCAL.division].flatMap((v) => [
  v,
  v.toLowerCase(),
  v
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replaceAll(" ", "-"),
]);

/**
 * Lo único que queda, con su motivo (decisión 17): el distrito de cada aviso,
 * que lee solo quien postuló, en su postulación.
 */
const QUEDAN = [`empleo.aviso_publicado.distrito: ${LOCAL.distrito}`];

let db: PGlite;
let g: Negocio;
let antes: string[];
let despues: string[];

const rastro = async () => [
  ...new Set(await dondeAparece(db, await columnas(db), [...new Set(VALORES)])),
];

beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  const t: Equipo = await equipo(db);
  g = await negocioNuevo(db);
  // El único local del negocio pasa a ser el de los datos únicos, sumado por su puerta.
  const nuevo = await enNegocio(
    db,
    g,
    async () =>
      (
        await db.query<{ id: string }>(
          "select identidad.agregar_local(gen_random_uuid(), $1, $2, $3, $4, 'UTC') as id",
          [LOCAL.nombre, LOCAL.direccion, LOCAL.distrito, LOCAL.division],
        )
      ).rows[0]?.id as string,
  );
  g = { ...g, local: nuevo };
  const aviso = await avisoVisible(db, g, t);
  await direccionVerificada(db, g, t);
  const persona = await personaConPerfil(db);
  const postulacion = await postularComo(db, persona, aviso);
  const cita = await enNegocio(db, g, async () => {
    await leer(db, [postulacion]);
    await responder(db, postulacion, "me_interesa");
    return proponer(db, postulacion, enDias(1), "10:00", undefined, "en_local");
  });
  await enPersona(db, persona, () => aceptar(db, cita));
  antes = await rastro();

  await enPersona(db, g.cuenta, () => db.query("select empleo.olvidar_persona(gen_random_uuid())"));
  await enNegocio(db, g, () => db.query("select identidad.olvidar_locales(gen_random_uuid())"));
  despues = await rastro();
}, 120_000);
afterAll(async () => {
  await db?.close();
});

describe("RF-TAL-16: borrar la dirección no deja rastro", () => {
  it("RF-TAL-16: antes de borrar, la búsqueda halla el local y las palabras del enlace", () => {
    for (const columna of [
      `nucleo.establecimiento.nombre: ${LOCAL.nombre}`,
      `nucleo.establecimiento.direccion: ${LOCAL.direccion}`,
      `nucleo.establecimiento.distrito: ${LOCAL.distrito}`,
      `nucleo.establecimiento.division_territorial: ${LOCAL.division}`,
      `empleo.direccion_de_aviso.palabras: ${LOCAL.distrito.toLowerCase()}`,
    ])
      assert.include(antes, columna);
  });

  it("RF-TAL-16: después, solo queda el distrito de los avisos, para quien postuló", () => {
    assert.deepStrictEqual(despues, QUEDAN);
  });

  it("RF-TAL-16: ninguna huella guardada sale de un pedido con esos datos", async () => {
    const { nombre, direccion, distrito, division } = LOCAL;
    const r = await db.query<{ n: number }>(
      `select count(*)::int as n from identidad.operacion o
        where o.tenant_id = $1 and o.huella = identidad.huella(jsonb_build_object('nombre', $2::text, 'direccion', $3::text,
              'distrito', $4::text, 'division', $5::text, 'zona', 'UTC'))`,
      [g.negocio, nombre, direccion, distrito, division],
    );
    assert.strictEqual(r.rows[0]?.n, 0);
    const marcas = await db.query<{ n: number }>(
      `select count(*)::int as n from control.direccion_verificada d
        where d.huella_de_la_direccion = empleo.huella_de_la_direccion($1, $2, $3)`,
      [direccion, distrito, division],
    );
    assert.strictEqual(marcas.rows[0]?.n, 0);
  });

  it("RF-TAL-16, BD-17: la base no guarda un resumen del nombre, la calle ni el distrito de los locales", async () => {
    await db.exec("analyze nucleo.establecimiento");
    const r = await db.query<{ columna: string }>(
      `select attname as columna from pg_catalog.pg_stats
        where schemaname = 'nucleo' and tablename = 'establecimiento'
          and attname in ('nombre', 'direccion', 'distrito', 'division_territorial')`,
    );
    assert.deepStrictEqual(r.rows, []);
  });
});

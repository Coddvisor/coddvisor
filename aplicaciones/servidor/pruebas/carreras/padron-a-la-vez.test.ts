// R9, T30 (RF-TAL-04): la carga del padrón mientras se publica, y dos cargas a
// la vez, sobre PostgreSQL de verdad (la imagen de Supabase) y con la carga
// por su propio rol de entrada. Quien consulta lee el padrón anterior o el
// nuevo, nunca a medias; de dos cargas, la segunda se niega.
import { Readable } from "node:stream";
import { sembrarPeru } from "@coddvisor/pais-pe";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  type BaseDelPadron,
  baseDelPadronEnPostgres,
  cargarPadron,
} from "../../src/cargar-padron.ts";
import { type Conexion, conexionPostgres } from "../../src/conexion.ts";
import { consultasPorPais } from "../../src/consultas.ts";
import { entornoDePrueba } from "../apoyo.ts";
import { CONOCIDO, type Fila, haceDias, rucInventado, zipDe } from "../padron-apoyo.ts";
import { type BaseDeSupabase, baseDeSupabase } from "./supabase.ts";

let b: BaseDeSupabase;
let app: Conexion;
let carga: BaseDelPadron & { cerrar(): Promise<void> };
let otraCarga: BaseDelPadron & { cerrar(): Promise<void> };

/** Dos tramos y varios bloques, para que la carga suba listas de verdad. */
const RUCS = [
  rucInventado("20", 10000001),
  rucInventado("20", 10100001),
  rucInventado("10", 45000001),
];
const activos: Fila[] = [[CONOCIDO], ...RUCS.map((r): Fila => [r])];
const deBaja: Fila[] = [[CONOCIDO], ...RUCS.map((r): Fila => [r, "BAJA DE OFICIO", "-"])];

beforeAll(async () => {
  b = await baseDeSupabase(entornoDePrueba());
  await sembrarPeru(async (q, v) => {
    await b.dueno.unsafe(q, v as never[]);
  });
  await b.dueno.unsafe(
    "create role prueba_padron login password 'prueba' nosuperuser nobypassrls noinherit; grant coddvisor_padron to prueba_padron",
  );
  app = await conexionPostgres(
    `postgres://prueba_servidor:prueba@${b.base}`,
    `postgres://prueba_autenticacion:prueba@${b.base}`,
  );
  carga = baseDelPadronEnPostgres(`postgres://prueba_padron:prueba@${b.base}`);
  otraCarga = baseDelPadronEnPostgres(`postgres://prueba_padron:prueba@${b.base}`);
}, 300_000);

afterAll(async () => {
  await carga?.cerrar();
  await otraCarga?.cerrar();
  await app?.cerrar();
  await b?.dueno.end();
  await b?.contenedor.stop();
});

const cargar = (filas: readonly Fila[], base: BaseDelPadron = carga) =>
  cargarPadron({
    zip: Readable.from([zipDe(filas)]),
    fechaDelPadron: haceDias(0),
    base,
    conocidos: [CONOCIDO],
  });

/** Lo que responde la consulta que usa quien publica, por cada RUC. */
const lecturas = () =>
  Promise.all(
    RUCS.map(async (r) => (await consultasPorPais(app).PE?.consultar(r))?.situacion ?? null),
  );

/** La carga que se detiene con los bloques ya subidos y sin terminar. */
function detenida(base: BaseDelPadron) {
  let llego = () => {};
  let seguir = () => {};
  const enPausa = new Promise<void>((r) => {
    llego = r;
  });
  const suelta = new Promise<void>((r) => {
    seguir = r;
  });
  const pausada: BaseDelPadron = {
    enTransaccion: (fn) =>
      base.enTransaccion((preguntar) =>
        fn(async (sql, params) => {
          if (sql.includes("padron_anotar_carga")) {
            llego();
            await suelta;
          }
          return preguntar(sql, params);
        }),
      ),
  };
  return { base: pausada, enPausa, seguir: () => seguir() };
}

describe("RF-TAL-04: la carga del padrón a la vez que otras cosas", () => {
  it("sin ninguna carga, la consulta no responde", async () => {
    expect(await lecturas()).toEqual([null, null, null]);
  });

  it("quien publica mientras se carga lee el padrón anterior entero, y después el nuevo", async () => {
    expect(await cargar(activos)).toMatchObject({ resultado: "cargado", filas: 4 });
    const d = detenida(carga);
    const enCurso = cargar(deBaja, d.base);
    await d.enPausa;
    try {
      expect(await lecturas()).toEqual(["activo_y_habido", "activo_y_habido", "activo_y_habido"]);
    } finally {
      d.seguir();
    }
    expect(await enCurso).toMatchObject({ resultado: "cargado" });
    expect(await lecturas()).toEqual(["de_baja", "de_baja", "de_baja"]);
  });

  it("de dos cargas a la vez, la segunda se niega y la primera termina", async () => {
    const d = detenida(carga);
    const primera = cargar(activos, d.base);
    await d.enPausa;
    try {
      await expect(cargar(deBaja, otraCarga)).rejects.toMatchObject({ code: "CV180" });
    } finally {
      d.seguir();
    }
    expect(await primera).toMatchObject({ resultado: "cargado" });
    expect(await lecturas()).toEqual(["activo_y_habido", "activo_y_habido", "activo_y_habido"]);
    // Ya sin nadie cargando, la segunda entra.
    expect(await cargar(deBaja, otraCarga)).toMatchObject({ resultado: "cargado" });
  });
});

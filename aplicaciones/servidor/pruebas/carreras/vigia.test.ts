// R9, T31 (RF-TAL-04, RF-TAL-20): la vigía de cada día, sobre la imagen de
// Supabase y con el rol de los trabajos. Dice qué está mal, solo en palabras y
// números: su registro es público.
import { Readable } from "node:stream";
import { sembrarPeru } from "@coddvisor/pais-pe";
import postgres from "postgres";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { baseDelPadronEnPostgres, cargarPadron } from "../../src/cargar-padron.ts";
import { baseDeTrabajos } from "../../src/trabajos.ts";
import { revisarConLaVigia, TAMANO_MAXIMO_DE_LA_BASE } from "../../src/vigia.ts";
import { entornoDePrueba } from "../apoyo.ts";
import { CONOCIDO, haceDias, zipDe } from "../padron-apoyo.ts";
import { type BaseDeSupabase, baseDeSupabase } from "./supabase.ts";

/** El RUC de la SUNAT, el que la carga y la vigía dan por siempre presente. */
const SUNAT = "20131312955";

let b: BaseDeSupabase;
let trabajos: postgres.Sql;

beforeAll(async () => {
  b = await baseDeSupabase(entornoDePrueba());
  await sembrarPeru(async (q, v) => {
    await b.dueno.unsafe(q, v as never[]);
  });
  await b.dueno.unsafe(
    "create role prueba_padron login password 'prueba' noinherit; grant coddvisor_padron to prueba_padron",
  );
  await b.dueno.unsafe(
    "create role prueba_trabajos login password 'prueba' noinherit; grant coddvisor_trabajos to prueba_trabajos",
  );
  trabajos = postgres(`postgres://prueba_trabajos:prueba@${b.base}`, { prepare: false, max: 1 });
}, 300_000);

afterAll(async () => {
  await trabajos?.end();
  await b?.dueno.end();
  await b?.contenedor.stop();
});

beforeEach(async () => {
  await b.dueno.unsafe("delete from pgmq.q_trabajos");
  await b.dueno.unsafe("delete from pgmq.a_trabajos");
});

const revisar = (tamanoMaximo?: number) =>
  revisarConLaVigia(baseDeTrabajos(trabajos), tamanoMaximo);

async function cargar(dias: number): Promise<void> {
  const base = baseDelPadronEnPostgres(`postgres://prueba_padron:prueba@${b.base}`);
  try {
    await cargarPadron({
      zip: Readable.from([zipDe([[SUNAT], [CONOCIDO]])]),
      fechaDelPadron: haceDias(dias),
      base,
    });
  } finally {
    await base.cerrar();
  }
}

/** Un mensaje en la cola, listo desde hace tantas horas. */
async function pendiente(horas: number): Promise<void> {
  await b.dueno.unsafe(
    `select pgmq.send('trabajos', '{"nombre":"anonimizar_vencidos","datos":{}}'::jsonb)`,
  );
  await b.dueno.unsafe("update pgmq.q_trabajos set vt = now() - make_interval(hours => $1)", [
    horas,
  ]);
}

describe("la vigía de cada día", () => {
  it("RF-TAL-04: sin un padrón vigente, lo dice", async () => {
    expect(await revisar()).toEqual([
      "No hay un padrón vigente: publicar responde que no está disponible.",
    ]);
  });

  it("RF-TAL-04: con el padrón cargado y la cola al día, no dice nada", async () => {
    await cargar(0);
    await pendiente(0);
    expect(await revisar()).toEqual([]);
    expect(TAMANO_MAXIMO_DE_LA_BASE).toBe(6 * 1024 ** 3);
  });

  it("RF-TAL-20: un trabajo listo hace más de dos horas, lo dice", async () => {
    await pendiente(3);
    expect(await revisar()).toEqual([
      "Trabajos que esperan hace más de 2 horas, sin que nadie los tome: 1.",
    ]);
  });

  it("RF-TAL-20: un vaciado abandonado en los últimos dos días, lo dice", async () => {
    await pendiente(0);
    await b.dueno.unsafe("select pgmq.archive('trabajos', msg_id) from pgmq.q_trabajos");
    expect(await revisar()).toEqual([
      "Vaciados de lo vencido abandonados en los últimos 2 días: 1.",
    ]);
  });

  it("la base que pasa del tope, lo dice", async () => {
    const [aviso] = await revisar(1);
    expect(aviso).toMatch(/^La base pesa \d+ MB y el tope es 0 MB\.$/);
  });
});

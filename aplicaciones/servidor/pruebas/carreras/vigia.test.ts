// R9, T31 (RF-TAL-04, RF-TAL-20): la vigía de cada día, sobre la imagen de
// Supabase y con el rol de los trabajos. Dice qué está mal, solo en palabras y
// números: su registro es público.
import { createHash } from "node:crypto";
import { Readable } from "node:stream";
import { sembrarPeru } from "@coddvisor/pais-pe";
import postgres from "postgres";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { baseDelPadronEnPostgres, cargarPadron } from "../../src/cargar-padron.ts";
import { baseDeTrabajos } from "../../src/trabajos.ts";
import {
  contarLosCodigos,
  loMaloDeLosCodigos,
  loQueDiceDeLosCodigos,
  revisarConLaVigia,
  TAMANO_MAXIMO_DE_LA_BASE,
} from "../../src/vigia.ts";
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
async function pendiente(horas: number, nombre = "anonimizar_vencidos"): Promise<void> {
  await b.dueno.unsafe(
    "select pgmq.send('trabajos', jsonb_build_object('nombre', $1::text, 'datos', '{}'::jsonb))",
    [nombre],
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

  it("RF-TAL-65: una medida de cómo responden los negocios abandonada, lo dice", async () => {
    await pendiente(0, "medir_respuestas");
    await b.dueno.unsafe("select pgmq.archive('trabajos', msg_id) from pgmq.q_trabajos");
    expect(await revisar()).toEqual([
      "Medidas de cómo responden los negocios abandonadas en los últimos 2 días: 1.",
    ]);
  });

  it("RF-TAL-55, RNF-PRI-06: también si se abandonó el de los códigos para entrar", async () => {
    await b.dueno.unsafe(
      "select pgmq.send('trabajos', jsonb_build_object('nombre', 'limpiar_codigos'))",
    );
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

describe("la vigía cuenta los códigos para entrar", () => {
  const huella = (algo: string) => createHash("sha256").update(algo).digest("hex");
  /** Un código pedido como lo pide el servidor, y si su correo salió. */
  async function codigo(salio: boolean | null): Promise<string> {
    const id = crypto.randomUUID();
    const correo = `rosa-${id}@example.com`;
    await b.dueno`select identidad.pedir_codigo(${crypto.randomUUID()}, ${id}, 'entrar', ${correo}, ${huella(id)}, ${huella(`${id}|1`)}, null)`;
    if (salio !== null) await b.dueno`select identidad.anotar_envio_del_codigo(${id}, ${salio})`;
    return id;
  }
  const contar = () => contarLosCodigos(baseDeTrabajos(trabajos));

  it("RF-TAL-55: sin pedidos no avisa; avisa cuando ninguno sale, y calla en cuanto sale uno", async () => {
    expect(await contar()).toEqual({ pedidos: 0, salieron: 0, acertados: 0, vencidos: 0 });
    expect(loMaloDeLosCodigos(await contar())).toEqual([]);
    await codigo(false);
    await codigo(null);
    expect(loMaloDeLosCodigos(await contar())).toEqual([
      "Se pidieron 2 códigos para entrar en 24 horas y no salió ninguno: revise la cuenta de correo de los códigos.",
    ]);
    const id = await codigo(true);
    expect(loMaloDeLosCodigos(await contar())).toEqual([]);
    await b.dueno`select identidad.comprobar_codigo(${id}, ${crypto.randomUUID()}, 'entrar', ${huella(`${id}|1`)})`;
    expect(await contar()).toEqual({ pedidos: 3, salieron: 1, acertados: 1, vencidos: 0 });
  });

  it("RF-TAL-55: no dice de quién: solo palabras y cuentas", async () => {
    const dice = loQueDiceDeLosCodigos(await contar());
    expect(dice).toBe(
      "Códigos para entrar en 24 horas: 3 pedidos, 1 enviados, 1 acertados y 0 vencidos.",
    );
    expect(dice).not.toMatch(/@|[0-9a-f]{12}/);
  });
});

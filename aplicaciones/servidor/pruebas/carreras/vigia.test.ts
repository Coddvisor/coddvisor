// R9, T31 (RF-TAL-04, RF-TAL-20): la vigía de cada día, sobre la imagen de
// Supabase y con el rol de los trabajos. Dice qué está mal, solo en palabras y
// números: su registro es público.
import { createHash } from "node:crypto";
import { Readable } from "node:stream";
import { sembrarPeru } from "@coddvisor/pais-pe";
import postgres from "postgres";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { baseDelPadronEnPostgres, cargarPadron } from "../../src/cargar-padron.ts";
import { baseDeTrabajos, programadosDeTalento } from "../../src/trabajos.ts";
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
async function pendiente(horas: number): Promise<void> {
  await b.dueno.unsafe(
    `select pgmq.send('trabajos', '{"nombre":"anonimizar_vencidos","datos":{}}'::jsonb)`,
  );
  await b.dueno.unsafe("update pgmq.q_trabajos set vt = now() - make_interval(hours => $1)", [
    horas,
  ]);
}

/** Un trabajo que se abandonó hace tantos días. */
async function abandonado(nombre: string, dias = 0): Promise<void> {
  await b.dueno`select pgmq.send('trabajos', jsonb_build_object('nombre', ${nombre}::text))`;
  await b.dueno`select pgmq.archive('trabajos', msg_id) from pgmq.q_trabajos where message ->> 'nombre' = ${nombre}`;
  await b.dueno`update pgmq.a_trabajos set archived_at = now() - make_interval(days => ${dias}) where message ->> 'nombre' = ${nombre}`;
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

  // La lista sale del reloj: un trabajo nuevo queda vigilado sin que nadie se acuerde de sumarlo.
  it.each(programadosDeTalento().map((p) => p.nombre))(
    "RF-TAL-20, RF-TAL-52, RF-TAL-55, RNF-PRI-06: si se abandona «%s», lo dice por su nombre",
    async (nombre) => {
      await abandonado(nombre);
      expect(await revisar()).toEqual([
        `Trabajos del reloj abandonados en los últimos 2 días: ${nombre} (1).`,
      ]);
    },
  );

  it("RF-TAL-20, RF-TAL-52: varios van en un solo aviso, cada uno con cuántas veces", async () => {
    await abandonado("anonimizar_vencidos");
    await abandonado("enviar_correos");
    await b.dueno`insert into pgmq.a_trabajos (msg_id, read_ct, enqueued_at, vt, message)
      select -msg_id, read_ct, enqueued_at, vt, message from pgmq.a_trabajos where message ->> 'nombre' = 'enviar_correos'`;
    expect(await revisar()).toEqual([
      "Trabajos del reloj abandonados en los últimos 2 días: anonimizar_vencidos (1), enviar_correos (2).",
    ]);
  });

  it("RF-TAL-20: no avisa por uno de hace más de dos días, ni por uno que no es del reloj", async () => {
    await abandonado("cuidar_el_equipo", 3);
    await abandonado("revisar_ruc");
    expect(await revisar()).toEqual([]);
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

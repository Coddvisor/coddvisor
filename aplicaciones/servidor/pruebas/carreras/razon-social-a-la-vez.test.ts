// RF-TAL-04 (R29 de Talento, T8): la dueña corrige su RUC mientras corre la
// carga del padrón. La razón social leída era del RUC anterior: no queda en el
// negocio, llegue antes o después. Sobre la imagen de Supabase (PostgreSQL 17).
import { Readable } from "node:stream";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { rucDePrueba } from "@coddvisor/pais-pe";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  type BaseDelPadron,
  baseDelPadronEnPostgres,
  cargarPadron,
} from "../../src/cargar-padron.ts";
import { CONOCIDO, haceDias, zipDe } from "../padron-apoyo.ts";
import { type Negocio, negocio } from "../postulaciones-apoyo.ts";
import { type TalentoEnSupabase, talentoEnSupabase } from "./talento-en-supabase.ts";

let google: GoogleFalso;
let t: TalentoEnSupabase;
let carga: BaseDelPadron & { cerrar(): Promise<void> };
let dia = 7;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  t = await talentoEnSupabase(google);
  await t.dueno(
    "create role prueba_padron login password 'prueba' nosuperuser nobypassrls noinherit",
  );
  await t.dueno("grant coddvisor_padron to prueba_padron");
  carga = baseDelPadronEnPostgres(`postgres://prueba_padron:prueba@${t.b.base}`);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await carga?.cerrar();
  await t?.cerrar();
  await google?.cerrar();
});

/** Un negocio de empresa con su RUC consultado y sin avisos enviados. */
async function consultado(): Promise<Negocio> {
  const g = await negocio(t);
  await t.dueno(
    `insert into control.verificacion_negocio (id, negocio_id, situacion, es_persona_natural, fuente)
       values (nucleo.uuid_nuevo(), $1, 'activo_y_habido', false, 'prueba')`,
    [g.negocioId],
  );
  return g;
}

/** Carga el padrón y corre `en` justo antes, o justo después, de escribir la razón social. */
async function cargarCon(g: Negocio, cuando: "antes" | "después", en: () => Promise<unknown>) {
  dia -= 1;
  let pendiente: Promise<unknown> = Promise.resolve();
  const base: BaseDelPadron = {
    enTransaccion: (fn) =>
      carga.enTransaccion((preguntar) =>
        fn(async (sql, params) => {
          const escribe = sql.includes("padron_anotar_razones_sociales");
          if (escribe && cuando === "antes") await en();
          const r = await preguntar(sql, params);
          if (escribe && cuando === "después") {
            pendiente = en();
            await t.esperarEsperas(1);
          }
          return r;
        }),
      ),
  };
  await cargarPadron({
    zip: Readable.from([zipDe([[CONOCIDO], [g.ruc ?? ""]])]),
    fechaDelPadron: haceDias(dia),
    base,
    conocidos: [CONOCIDO],
  });
  await pendiente;
}

const corregir = async (g: Negocio, ruc: string) => {
  const r = await g.n.pedir("/api/negocio/identificador", {
    method: "POST",
    body: JSON.stringify({
      opId: crypto.randomUUID(),
      visto: g.ruc,
      identificadorTributario: ruc,
    }),
  });
  expect(r.status, await r.clone().text()).toBe(200);
};

describe("RF-TAL-04: una corrección a la vez que la carga gana", () => {
  it.each(["antes", "después"] as const)(
    "RF-TAL-04: corregido justo %s de que la carga escriba, la razón social del RUC anterior no queda",
    async (cuando) => {
      const g = await consultado();
      const nuevo = rucDePrueba();

      await cargarCon(g, cuando, () => corregir(g, nuevo));

      const [fila] = await t.dueno(
        `select identificador_tributario as ruc, razon_social as razon, razon_social_mirada_en as mirada
           from nucleo.empresa where tenant_id = $1`,
        [g.negocioId],
      );
      expect(fila).toEqual({ ruc: nuevo, razon: null, mirada: null });
    },
  );
});

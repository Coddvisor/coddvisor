// RF-NEG-04: «En ningún momento existe un negocio sin dueño principal. La base
// de datos lo impide.» Dos transacciones a la vez, cada una válida sola:
// una vuelve a activar el negocio y la otra suspende a su dueño principal. La
// revisión del final de cada una no puede dejar el negocio activo sin dueño
// (revisión adversaria de R1). La espera se mira en pg_locks, nunca por tiempo.
// Corre sobre la imagen de Supabase (PostgreSQL 17), la de la base real.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { crearApp } from "../../src/app.ts";
import { type Conexion, conexionPostgres } from "../../src/conexion.ts";
import {
  entornoDePrueba,
  IDENTIFICADORES_DE_PRUEBA,
  Navegador,
  negocioDePrueba,
  perfil,
  permitirAlta,
} from "../apoyo.ts";
import { type BaseDeSupabase, baseDeSupabase } from "./supabase.ts";

let b: BaseDeSupabase;
let conexion: Conexion;
let google: GoogleFalso;
let app: ReturnType<typeof crearApp>;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  const entorno = entornoDePrueba();
  b = await baseDeSupabase(entorno);
  const url = `postgres://prueba_servidor:prueba@${b.base}`;
  const urlAutenticacion = `postgres://prueba_autenticacion:prueba@${b.base}`;
  conexion = await conexionPostgres(url, urlAutenticacion);
  app = crearApp({
    identificadores: IDENTIFICADORES_DE_PRUEBA,
    entorno: {
      ...entorno,
      BASE_DE_DATOS_URL: url,
      BASE_DE_DATOS_URL_AUTENTICACION: urlAutenticacion,
    },
    conexion,
  });
});

afterAll(async () => {
  vi.unstubAllGlobals();
  await conexion?.cerrar();
  await b?.dueno.end();
  await b?.contenedor.stop();
  await google?.cerrar();
});

async function negocioNuevo(): Promise<string> {
  const p = perfil();
  await permitirAlta((q, v) => b.dueno.unsafe(q, v as never[]), p.email);
  const n = new Navegador(app);
  await n.entrar(google, p);
  const r = await n.pedir("/api/negocios", {
    method: "POST",
    body: JSON.stringify(negocioDePrueba()),
  });
  expect(r.status).toBe(201);
  return ((await r.json()) as { negocioId: string }).negocioId;
}

describe("RF-NEG-04: nunca un negocio sin dueño principal, también a la vez", () => {
  it("RF-NEG-04: un negocio que vuelve a activo sin dueño principal se rechaza", async () => {
    const negocio = await negocioNuevo();
    await b.dueno`update nucleo.tenant set estado = 'inactivo' where id = ${negocio}`;
    await b.dueno`update identidad.membresia set situacion = 'suspendida'
                  where tenant_id = ${negocio} and es_principal`;
    let codigo: string | null = null;
    try {
      await b.dueno`update nucleo.tenant set estado = 'activo' where id = ${negocio}`;
    } catch (e) {
      codigo = (e as { code?: string }).code ?? null;
    }
    const [f] = await b.dueno<{ activo: boolean; quedan: boolean }[]>`
      select t.estado = 'activo' as activo, identidad.quedan_duenos(t.id) as quedan
      from nucleo.tenant t where t.id = ${negocio}`;
    expect({ codigo, ...f }).toEqual({ codigo: "CV034", activo: false, quedan: false });
  });

  it("RF-NEG-04: a la vez, volver a activo y suspender al principal no deja el negocio sin dueño", async () => {
    const negocio = await negocioNuevo();
    await b.dueno`update nucleo.tenant set estado = 'inactivo' where id = ${negocio}`;
    const t1 = await b.dueno.reserve();
    const t2 = await b.dueno.reserve();
    try {
      // T2 suspende al principal y se revisa ya, sin confirmar: para ella el
      // negocio sigue inactivo, así que pasa.
      await t2`begin`;
      await t2`update identidad.membresia set situacion = 'suspendida'
               where tenant_id = ${negocio} and es_principal`;
      await t2`set constraints all immediate`;
      // T1 vuelve a activar el negocio y confirma. Debe esperar a T2.
      const [{ pid } = { pid: 0 }] = await t1<{ pid: number }[]>`select pg_backend_pid() as pid`;
      let termino = false;
      const uno = (async () => {
        await t1`begin`;
        try {
          await t1`update nucleo.tenant set estado = 'activo' where id = ${negocio}`;
          await t1`set constraints all immediate`;
          await t1`commit`;
        } catch {
          await t1`rollback`.catch(() => {});
        } finally {
          termino = true;
        }
      })();
      for (;;) {
        if (termino) break;
        const [w] = await b.dueno<{ n: number }[]>`
          select count(*)::int as n from pg_locks where pid = ${pid} and not granted`;
        if ((w?.n ?? 0) > 0) break;
        await new Promise((r) => setTimeout(r, 10));
      }
      await t2`commit`.catch(async () => {
        await t2`rollback`.catch(() => {});
      });
      await uno;
    } finally {
      t1.release();
      t2.release();
    }
    const [f] = await b.dueno<{ activo: boolean; quedan: boolean }[]>`
      select t.estado = 'activo' as activo, identidad.quedan_duenos(t.id) as quedan
      from nucleo.tenant t where t.id = ${negocio}`;
    expect(f?.activo && !f?.quedan).toBe(false);
  });
});

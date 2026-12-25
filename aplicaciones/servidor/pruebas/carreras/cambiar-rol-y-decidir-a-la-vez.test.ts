// Revisión adversaria de R13 (RF-TAL-25): a una persona del equipo le quitan
// la parte «cola» (pasa de revisor a solo cifras) mientras su decisión espera el
// candado del negocio. empleo.resolver_revision pregunta el rol una sola vez,
// al empezar (empleo.revisar_equipo()), sin trabar la fila de
// control.equipo_coddvisor, y después espera el candado consultivo
// «empleo.publicaciones|negocio». Cuando lo obtiene ya no vuelve a mirar el
// rol: decide alguien que, al decidir, ya no ve la cola.
// Esta prueba espera CV052 y falla mientras la carrera exista.
// Corre sobre la imagen de Supabase (PostgreSQL 17). Sin correr aquí.

import { createHash } from "node:crypto";
import { MIRAR_RAZONES_SOCIALES } from "@coddvisor/base/pruebas";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { entornoDePrueba } from "../apoyo.ts";
import { type BaseDeSupabase, baseDeSupabase } from "./supabase.ts";

const entorno = entornoDePrueba();
const LLAVE = entorno.PORTERO_LLAVE;
const resumen = (t: string) => createHash("sha256").update(t).digest("hex");
let b: BaseDeSupabase;
let app: (n?: number) => postgres.Sql;

async function cuenta(): Promise<string> {
  const id = crypto.randomUUID();
  const correo = `persona-${id}@example.com`;
  await b.dueno.unsafe(
    "insert into control.alta_permitida (id, correo, vigente_desde) values (nucleo.uuid_nuevo(), $1, now() - interval '1 minute')",
    [correo],
  );
  await b.dueno.unsafe(
    "insert into control.cuenta (id, nombre, correo, tiene_correo_verificado) values ($1, 'Persona de Prueba', $2, true)",
    [id, correo],
  );
  return id;
}

/** Una persona del equipo que revisa, con su segundo paso de esta sesión. */
async function revisora(): Promise<{ cuenta: string; sesion: string }> {
  const c = await cuenta();
  const sesion = crypto.randomUUID();
  await b.dueno.unsafe(
    "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen) values (gen_random_uuid(), $1, 'revisor', now() - interval '1 hour', 'talento', 'piso')",
    [c],
  );
  await b.dueno.unsafe(
    "insert into control.sesion (id, cuenta_id, token_resumido, vence_en, entro_con) values ($1, $2, $3, now() + interval '1 hour', 'google')",
    [sesion, c, resumen(sesion)],
  );
  await b.dueno.unsafe(
    "insert into control.segundo_paso_dado (id, cuenta_id, sesion_id, vence_en) values (gen_random_uuid(), $1, $2, now() + interval '1 hour')",
    [c, sesion],
  );
  return { cuenta: c, sesion };
}

/** Un negocio con su primer aviso en la cola del equipo: devuelve el caso. */
async function casoPendiente(): Promise<string> {
  const duena = await cuenta();
  const s = app();
  const [abierto] = await s.begin(async (tx) => {
    await tx`select portero.abrir_persona(${LLAVE}, ${duena})`;
    return tx<{ n: string }[]>`
      select identidad.abrir_negocio(${crypto.randomUUID()}, 'N', 'ruc-' || gen_random_uuid(), 'XA', 'L', 'D', 'Distrito', 'XA-01', 'UTC') as n`;
  });
  const negocio = abierto?.n as string;
  const [local] = await b.dueno<{ id: string }[]>`
    select id from nucleo.establecimiento where tenant_id = ${negocio}`;
  const aviso = crypto.randomUUID();
  await s.begin(async (tx) => {
    await tx`select portero.abrir_negocio(${LLAVE}, ${duena}, ${negocio})`;
    await tx`select empleo.anotar_verificacion((select e.identificador_tributario from nucleo.empresa e where e.tenant_id = nucleo.tenant_actual()), 'activo_y_habido', false, 'prueba', now())`;
    await tx`select empleo.guardar_aviso(${crypto.randomUUID()}, ${aviso}, ${local?.id as string}, 'cocina', 'Ayudante', 'Tareas', false,
      ${JSON.stringify([{ sueldo: "1300.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 }])}::text::jsonb, null)`;
    await tx`select empleo.publicar_aviso(${crypto.randomUUID()}, ${aviso}, 'borrador')`;
  });
  await s.end();
  await b.dueno.unsafe(MIRAR_RAZONES_SOCIALES);
  const [rev] = await b.dueno<{ id: string }[]>`
    select id from control.revision_del_equipo where aviso_id = ${aviso} and situacion = 'pendiente'`;
  return rev?.id as string;
}

async function esperarCandado() {
  for (let i = 0; i < 400; i++) {
    const [f] = await b.dueno<{ n: number }[]>`
      select count(*)::int as n from pg_locks where not granted and locktype = 'advisory'`;
    if ((f?.n ?? 0) >= 1) return;
    await new Promise((r) => setTimeout(r, 25));
  }
  throw new Error("La decisión no llegó a esperar el candado del negocio");
}

beforeAll(async () => {
  b = await baseDeSupabase(entorno);
  await b.dueno.unsafe(`
    insert into nucleo.moneda (codigo, simbolo, decimales) values ('XAA', 'A', 2) on conflict do nothing;
    insert into nucleo.parametro_legal (pais_codigo, clave, vigente_desde, tipo, valor, moneda_codigo, norma_fuente) values
      ('XA', 'laboral.sueldo_minimo.mensual', '2000-01-01', 'importe', '1000', 'XAA', 'norma de prueba'),
      ('XA', 'laboral.sueldo_minimo.por_unidad.mes', '2000-01-01', 'fraccion', '1/1', null, 'norma de prueba');
  `);
  const url = `postgres://prueba_servidor:prueba@${b.base}`;
  app = () => postgres(url, { prepare: false, max: 1, onnotice: () => {} });
});

afterAll(async () => {
  await b?.dueno.end();
  await b?.contenedor.stop();
});

describe("RF-TAL-25: el rol cambia mientras una decisión espera", () => {
  it("RF-TAL-25: quien pasó a solo cifras mientras esperaba el candado ya no decide el caso (CV052)", async () => {
    const caso = await casoPendiente();
    const [c] = await b.dueno<{ negocio_id: string }[]>`
      select negocio_id from control.revision_del_equipo where id = ${caso}`;
    const negocio = c?.negocio_id as string;
    const diego = await revisora();

    // Otra operación del negocio (publicar, cerrar, otra decisión) tiene su candado.
    const otra = await b.dueno.reserve();
    await otra`begin`;
    await otra`select pg_advisory_xact_lock(hashtextextended(${`empleo.publicaciones|${negocio}`}, 0))`;

    const s = app();
    const decideDiego = s.begin(async (tx) => {
      await tx`select portero.abrir_equipo(${LLAVE}, ${diego.cuenta}, ${diego.sesion})`;
      const [r] = await tx<{ s: string }[]>`
        select empleo.resolver_revision(${caso}, ${true}, ${null}) as s`;
      return r?.s as string;
    });
    await esperarCandado();

    // Mientras espera, la administradora lo pasa a solo cifras: ya no ve la cola.
    await b.dueno`update control.equipo_coddvisor set rol_del_equipo = 'solo_cifras' where cuenta_id = ${diego.cuenta}`;
    await otra`commit`;
    otra.release();

    const resultado = await decideDiego.then(
      (x) => x,
      (e: { code?: string }) => e.code ?? "sin código",
    );
    await s.end();
    const [fin] = await b.dueno<{ situacion: string }[]>`
      select situacion from control.revision_del_equipo where id = ${caso}`;
    expect({ resultado, situacion: fin?.situacion }).toEqual({
      resultado: "CV052",
      situacion: "pendiente",
    });
  });
});

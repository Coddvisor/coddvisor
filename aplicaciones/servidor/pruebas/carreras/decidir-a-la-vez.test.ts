// RF-TAL-06 y RF-TAL-25 (R13 de Talento): dos personas del equipo deciden el
// mismo caso de la cola a la vez. Vale la primera: la otra espera el candado
// del negocio y, al soltarse, si decide otra cosa recibe CV054 (la ruta
// responde 409); si decide lo mismo, recibe lo mismo. En los dos casos queda
// una sola anotación de la decisión. Plan:
// arquitectura/talento/rondas/r13-el-panel-del-equipo. Corre sobre la imagen
// de Supabase (PostgreSQL 17).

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

async function esperarBloqueo() {
  for (let i = 0; i < 400; i++) {
    const [f] = await b.dueno<{ n: number }[]>`
      select count(*)::int as n from pg_locks where not granted and locktype in ('transactionid', 'tuple', 'advisory')`;
    if ((f?.n ?? 0) >= 1) return;
    await new Promise((r) => setTimeout(r, 25));
  }
  throw new Error("La segunda decisión no llegó a esperar a la primera");
}

/** La primera persona decide y no confirma; la segunda decide y espera. Devuelve lo que recibe la segunda. */
async function decidirALaVez(
  caso: string,
  primera: { aprobar: boolean; motivo: string | null },
  segunda: { aprobar: boolean; motivo: string | null },
): Promise<string> {
  const lucia = await revisora();
  const diego = await revisora();
  const s1 = app();
  const decideLucia = await s1.reserve();
  await decideLucia`begin`;
  await decideLucia`select portero.abrir_equipo(${LLAVE}, ${lucia.cuenta}, ${lucia.sesion})`;
  await decideLucia`select empleo.resolver_revision(${caso}, ${primera.aprobar}, ${primera.motivo})`;

  const s2 = app();
  const decideDiego = s2.begin(async (tx) => {
    await tx`select portero.abrir_equipo(${LLAVE}, ${diego.cuenta}, ${diego.sesion})`;
    const [r] = await tx<{ s: string }[]>`
      select empleo.resolver_revision(${caso}, ${segunda.aprobar}, ${segunda.motivo}) as s`;
    return r?.s as string;
  });
  await esperarBloqueo();
  await decideLucia`commit`;
  decideLucia.release();
  const resultado = await decideDiego.then(
    (s) => s,
    (e: { code?: string }) => e.code ?? "sin código",
  );
  await s1.end();
  await s2.end();
  return resultado;
}

async function decisionesAnotadas(caso: string): Promise<number> {
  const [f] = await b.dueno<{ n: number }[]>`
    select count(*)::int as n from control.lectura_del_equipo where revision_id = ${caso} and puerta = 'decision'`;
  return f?.n ?? 0;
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

describe("RF-TAL-06 y RF-TAL-25: dos personas del equipo deciden el mismo caso a la vez", () => {
  it("RF-TAL-06: si la segunda decide otra cosa, vale la primera y la segunda recibe CV054, con una sola decisión anotada", async () => {
    const caso = await casoPendiente();
    const segunda = await decidirALaVez(
      caso,
      { aprobar: true, motivo: null },
      { aprobar: false, motivo: "datos_que_no_cuadran" },
    );
    expect(segunda).toBe("CV054");
    const [c] = await b.dueno<{ situacion: string }[]>`
      select situacion from control.revision_del_equipo where id = ${caso}`;
    expect(c?.situacion).toBe("aprobada");
    expect(await decisionesAnotadas(caso)).toBe(1);
  });

  it("RF-TAL-25: si la segunda decide lo mismo, recibe lo mismo y no se anota dos veces", async () => {
    const caso = await casoPendiente();
    const segunda = await decidirALaVez(
      caso,
      { aprobar: true, motivo: null },
      { aprobar: true, motivo: null },
    );
    expect(segunda).toBe("aprobada");
    expect(await decisionesAnotadas(caso)).toBe(1);
  });
});

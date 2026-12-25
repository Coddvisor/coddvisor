// RF-TAL-06: el negocio cierra un aviso en revisión mientras el equipo lo
// aprueba. Cerrar y aprobar toman el mismo candado del negocio, y cerrar retira
// el caso: el aviso cerrado no sale al público. Lo encontró la revisión de base
// de R2. Corre sobre la imagen de Supabase (PostgreSQL 17).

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

async function esperarBloqueo() {
  for (let i = 0; i < 400; i++) {
    const [f] = await b.dueno<{ n: number }[]>`
      select count(*)::int as n from pg_locks where not granted and locktype in ('transactionid', 'tuple', 'advisory')`;
    if ((f?.n ?? 0) >= 1) return;
    await new Promise((r) => setTimeout(r, 25));
  }
  throw new Error("La aprobación no llegó a esperar al negocio");
}

describe("RF-TAL-06: cerrar y aprobar a la vez", () => {
  it("RF-TAL-06: un aviso que el negocio cerró mientras el equipo lo aprobaba no sale al público", async () => {
    // Un negocio con un aviso en la cola del equipo.
    const duena = await cuenta();
    const s1 = app();
    const [abierto] = await s1.begin(async (tx) => {
      await tx`select portero.abrir_persona(${LLAVE}, ${duena})`;
      return tx<{ n: string }[]>`
        select identidad.abrir_negocio(${crypto.randomUUID()}, 'N', 'ruc-' || gen_random_uuid(), 'XA', 'L', 'D', 'Distrito', 'XA-01', 'UTC') as n`;
    });
    const negocio = abierto?.n as string;
    const [local] = await b.dueno<{ id: string }[]>`
      select id from nucleo.establecimiento where tenant_id = ${negocio}`;
    const aviso = crypto.randomUUID();
    await s1.begin(async (tx) => {
      await tx`select portero.abrir_negocio(${LLAVE}, ${duena}, ${negocio})`;
      await tx`select empleo.anotar_verificacion((select e.identificador_tributario from nucleo.empresa e where e.tenant_id = nucleo.tenant_actual()), 'activo_y_habido', false, 'prueba', now())`;
      await tx`select empleo.guardar_aviso(${crypto.randomUUID()}, ${aviso}, ${local?.id as string}, 'cocina', 'Ayudante', 'Tareas', false,
        ${JSON.stringify([{ sueldo: "1300.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 }])}::text::jsonb, null)`;
      await tx`select empleo.publicar_aviso(${crypto.randomUUID()}, ${aviso}, 'borrador')`;
    });
    await b.dueno.unsafe(MIRAR_RAZONES_SOCIALES);
    const [rev] = await b.dueno<{ id: string }[]>`
      select id from control.revision_del_equipo where aviso_id = ${aviso} and situacion = 'pendiente'`;

    // Una persona del equipo con su segundo paso.
    const revisora = await cuenta();
    const sesion = crypto.randomUUID();
    await b.dueno.unsafe(
      "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen) values (gen_random_uuid(), $1, 'revisor', now() - interval '1 hour', 'talento', 'piso')",
      [revisora],
    );
    await b.dueno.unsafe(
      "insert into control.sesion (id, cuenta_id, token_resumido, vence_en, entro_con) values ($1, $2, $3, now() + interval '1 hour', 'google')",
      [sesion, revisora, resumen(sesion)],
    );
    await b.dueno.unsafe(
      "insert into control.segundo_paso_dado (id, cuenta_id, sesion_id, vence_en) values (gen_random_uuid(), $1, $2, now() + interval '1 hour')",
      [revisora, sesion],
    );

    // El negocio cierra y todavía no confirma: tiene trabada la fila del aviso.
    const negocioCierra = await s1.reserve();
    await negocioCierra`begin`;
    await negocioCierra`select portero.abrir_negocio(${LLAVE}, ${duena}, ${negocio})`;
    await negocioCierra`select empleo.cerrar_aviso(${crypto.randomUUID()}, ${aviso}, 'termino', 'en_revision')`;

    // El equipo aprueba: espera el candado del negocio, que cerrar tomó primero.
    const s2 = app();
    const aprueba = s2.begin(async (tx) => {
      await tx`select portero.abrir_equipo(${LLAVE}, ${revisora}, ${sesion})`;
      await tx`select empleo.resolver_revision(${rev?.id as string}, true, null)`;
    });
    await esperarBloqueo();
    await negocioCierra`commit`;
    negocioCierra.release();
    // Al soltarlo, el caso ya está retirado (CV054): no aprueba nada.
    const fallo = await aprueba.then(
      () => null,
      (e: { code?: string }) => e.code ?? "sin código",
    );
    expect(fallo).toBe("CV054");

    const [a] = await b.dueno<{ situacion: string }[]>`
      select situacion from empleo.aviso where tenant_id = ${negocio} and id = ${aviso}`;
    const [p] = await b.dueno<{ situacion: string }[]>`
      select situacion from empleo.aviso_publicado where id = ${aviso}`;
    await s1.end();
    await s2.end();
    expect(a?.situacion, "el aviso cerrado quedó publicado").toBe("cerrado");
    expect(p?.situacion ?? "sin fila pública", "el aviso cerrado salió al público").not.toBe(
      "visible",
    );
  });
});

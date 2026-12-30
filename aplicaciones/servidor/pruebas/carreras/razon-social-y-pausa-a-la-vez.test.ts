// RF-TAL-04 (R29 de Talento): un negocio con tres avisos, entre mil negocios. La
// carga les pone la razón social mientras el trabajo revisar_ruc los pausa: las
// dos toman las mismas filas de empleo.aviso_publicado, y sin un orden fijo cada
// plan elegía el suyo y se trababan. De la revisión adversaria del 22-dic-2026.
// Sobre la imagen de Supabase (PostgreSQL 17).
import postgres from "postgres";
import { afterAll, beforeAll, expect, it } from "vitest";
import { entornoDePrueba } from "../apoyo.ts";
import { type BaseDeSupabase, baseDeSupabase } from "./supabase.ts";

const CUENTA = crypto.randomUUID();
const NEGOCIO = "ffffffff-ffff-7fff-bfff-ffffffffffff";
const TABLAS = [
  "nucleo.tenant",
  "identidad.membresia",
  "identidad.asignacion",
  "nucleo.empresa",
  "nucleo.establecimiento",
  "control.verificacion_negocio",
  "empleo.aviso",
  "control.aviso_publicado_de",
  "empleo.aviso_publicado",
];
let b: BaseDeSupabase;

beforeAll(async () => {
  b = await baseDeSupabase(entornoDePrueba());
  const q = (sql: string) => b.dueno.unsafe(sql);
  await q(`create role prueba_padron login password 'prueba' nosuperuser nobypassrls noinherit;
    grant coddvisor_padron to prueba_padron;
    create role prueba_trabajos login password 'prueba' nosuperuser nobypassrls noinherit;
    grant coddvisor_trabajos to prueba_trabajos;
    insert into control.alta_permitida (id, correo, vigente_desde) values (nucleo.uuid_nuevo(), 'p@example.com', now() - interval '1 minute');
    insert into control.cuenta (id, nombre, correo, tiene_correo_verificado) values ('${CUENTA}', 'P', 'p@example.com', true)`);
  await b.dueno.begin(async (tx) => {
    for (const x of TABLAS) await tx.unsafe(`alter table ${x} disable trigger all`);
    // El negocio 1 tiene tres locales y un aviso en cada uno. Los escribió en un
    // orden (el de sus ids) y los publicó en el contrario. Su id va último: la
    // carga ya pasó por los demás y usa el plan que PostgreSQL guarda desde la
    // sexta vuelta, como en la base real.
    await tx.unsafe(`
      create temp table s on commit drop as select i, nucleo.uuid_nuevo() e,
        case when i = 1 then '${NEGOCIO}'::uuid else nucleo.uuid_nuevo() end t, '20' || lpad(i::text, 9, '0') ruc from generate_series(1, 1000) i;
      create temp table v on commit drop as
        select t, e, i, k, ('0000000' || k || '-0000-7000-9000-' || lpad(i::text, 12, '0'))::uuid l, ('0000000' || k || '-0000-7000-8000-' || lpad(i::text, 12, '0'))::uuid a
          from s cross join generate_series(1, 3) k where i = 1 or k = 1 order by i, k desc;
      insert into nucleo.tenant (id, nombre, creado_en, actualizado_en, version) select t, 'N', now(), now(), 1 from s;
      insert into identidad.membresia (tenant_id, id, cuenta_id, es_principal, situacion, creado_en, actualizado_en, version) select t, e, '${CUENTA}', true, 'activa', now(), now(), 1 from s;
      insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo, creado_en, actualizado_en, version) select t, nucleo.uuid_nuevo(), e, 'dueno', now(), now(), 1 from s;
      insert into nucleo.empresa (tenant_id, id, identificador_tributario, pais_codigo, razon_social, creado_en, actualizado_en, version) select t, e, ruc, 'PE', case when i = 1 then 'EMPRESA INVENTADA SAC' end, now(), now(), 1 from s;
      insert into nucleo.establecimiento (tenant_id, id, empresa_id, nombre, direccion, distrito, zona_horaria, creado_en, actualizado_en, version) select t, l, e, 'L ' || k, 'D', 'X', 'America/Lima', now(), now(), 1 from v;
      insert into control.verificacion_negocio (id, negocio_id, situacion, es_persona_natural, fuente) select nucleo.uuid_nuevo(), t, 'activo_y_habido', false, 'prueba' from s;
      insert into empleo.aviso (tenant_id, id, establecimiento_id, oficio_codigo, puesto, situacion, publicado_en, vence_en, creado_en, actualizado_en, version) select t, a, l, 'cocina', 'P', 'publicado', now(), now() + interval '30 days', now(), now(), 1 from v order by i, k;
      insert into control.aviso_publicado_de (aviso_publicado_id, negocio_id) select a, t from v order by i, k desc;
      insert into empleo.aviso_publicado (id, pais_codigo, distrito, oficio_codigo, puesto, tareas, requiere_experiencia, tiene_ruc_activo_y_habido, numero_de_version, situacion, publicado_en, vence_en, creado_en, actualizado_en, version) select a, 'PE', 'X', 'cocina', 'P', 'T', false, true, 1, 'visible', now(), now() + interval '30 days', now(), now(), 1 from v order by i, k desc`);
    for (const x of TABLAS) await tx.unsafe(`alter table ${x} enable trigger all`);
  });
  await q("vacuum analyze");
});
afterAll(async () => {
  await b?.dueno.end();
  await b?.contenedor.stop();
});

async function esperas(n: number) {
  for (let i = 0; i < 400; i++) {
    const [f] = await b.dueno<{ n: number }[]>`
      select count(distinct pid)::int as n from pg_locks where not granted`;
    if ((f?.n ?? 0) >= n) return;
    await new Promise((r) => setTimeout(r, 25));
  }
  throw new Error(`No llegaron ${n} esperas`);
}

const como = async (rol: string, sql: string, params: unknown[]) => {
  const c = postgres(`postgres://prueba_${rol}:prueba@${b.base}`, {
    prepare: false,
    max: 1,
    onnotice: () => {},
  });
  try {
    await c.begin(async (tx) => {
      await tx.unsafe(`set local role coddvisor_${rol}`);
      await tx.unsafe(sql, params as never[]);
    });
    return "bien";
  } catch (e) {
    return (e as { code?: string }).code ?? String(e);
  } finally {
    await c.end();
  }
};

it.each([1, 2, 3])(
  "RF-TAL-04: poner la razón social y pausar los avisos del mismo negocio a la vez no se traban (vuelta %i)",
  async () => {
    await b.dueno`update empleo.aviso_publicado set situacion = 'visible', razon_social = null where situacion = 'pausado' or razon_social is not null`;
    const pausa = await b.dueno.reserve();
    await pausa`begin`;
    try {
      // El del medio detiene a la pausa con el 3 tomado y a la carga con el 1.
      await pausa`select 1 from empleo.aviso_publicado
                 where id = '00000002-0000-7000-8000-000000000001' for update`;
      const pausar = como(
        "trabajos",
        "select empleo.trabajo_anotar_verificacion(gen_random_uuid(), $1, '20000000001', 'de_baja', false, 'prueba', now())",
        [NEGOCIO],
      );
      await esperas(1);
      const carga = como("padron", "select empleo.padron_publicar_razones_sociales('PE')", []);
      await esperas(2);
      await pausa`commit`;
      expect({ carga: await carga, pausar: await pausar }).toEqual({
        carga: "bien",
        pausar: "bien",
      });
    } finally {
      await pausa`rollback`;
      pausa.release();
    }
  },
);

// RF-TAL-47 (R39 de Talento, T6): escribirle a Coddvisor con dos cosas a la vez, en una base de verdad.
// - Dos envíos en el último lugar del día: entra uno.
// - El mismo envío repetido a la vez: se guarda una fila.
// - Enviar mientras se olvida: no sobrevive ningún texto.
// - Dos personas del equipo marcan el mismo mensaje: vale la primera.
// - El trabajo de cada noche no espera al mensaje que alguien tiene trabado.
// Cada prueba traba antes lo que las dos piden y lo suelta cuando esperan. Corre sobre la imagen de Supabase.
import { createHash } from "node:crypto";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { entornoDePrueba } from "../apoyo.ts";
import { type BaseDeSupabase, baseDeSupabase } from "./supabase.ts";

const entorno = entornoDePrueba();
const LLAVE = entorno.PORTERO_LLAVE;
const resumen = (t: string) => createHash("sha256").update(t).digest("hex");
const TEXTO = "No puedo guardar mi perfil desde ayer.";
let b: BaseDeSupabase;
let s: postgres.Sql;

beforeAll(async () => {
  b = await baseDeSupabase(entorno);
  await b.dueno`
    insert into nucleo.parametro_legal (pais_codigo, clave, vigente_desde, tipo, valor, moneda_codigo, norma_fuente)
    values ('XA', 'pais.zona_horaria', '2000-01-01', 'texto', 'America/Lima', null, 'zona de prueba')
    on conflict do nothing`;
  s = postgres(`postgres://prueba_servidor:prueba@${b.base}`, { max: 6, onnotice: () => {} });
});
afterAll(async () => {
  await s?.end();
  await b?.dueno.end();
  await b?.contenedor.stop();
});

async function cuenta(): Promise<string> {
  const id = crypto.randomUUID();
  const correo = `persona-${id}@example.com`;
  await b.dueno`insert into control.alta_permitida (id, correo, vigente_desde) values (nucleo.uuid_nuevo(), ${correo}, now() - interval '1 minute')`;
  await b.dueno`insert into control.cuenta (id, nombre, correo, tiene_correo_verificado) values (${id}, 'Persona de Prueba', ${correo}, true)`;
  return id;
}
async function revisora(): Promise<{ cuenta: string; sesion: string }> {
  const c = await cuenta();
  const sesion = crypto.randomUUID();
  await b.dueno`insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen) values (gen_random_uuid(), ${c}, 'revisor', now() - interval '1 hour', 'talento', 'piso')`;
  await b.dueno`insert into control.sesion (id, cuenta_id, token_resumido, vence_en, entro_con) values (${sesion}, ${c}, ${resumen(sesion)}, now() + interval '1 hour', 'google')`;
  await b.dueno`insert into control.segundo_paso_dado (id, cuenta_id, sesion_id, vence_en) values (gen_random_uuid(), ${c}, ${sesion}, now() + interval '1 hour')`;
  return { cuenta: c, sesion };
}

/** Lo que responde, o el código de su error. */
const codigo = (p: Promise<unknown>) =>
  p.then(
    () => null,
    (e: { code?: string }) => e.code ?? String(e),
  );
const enviar = (quien: string, op = crypto.randomUUID()) =>
  codigo(
    s.begin(async (tx) => {
      await tx`select portero.abrir_persona(${LLAVE}, ${quien})`;
      await tx`select empleo.escribir_a_coddvisor(${op}, 'XA', 'una_consulta', ${TEXTO})`;
    }),
  );
const olvidar = (quien: string) =>
  codigo(
    s.begin(async (tx) => {
      await tx`select portero.abrir_persona(${LLAVE}, ${quien})`;
      await tx`select empleo.olvidar_persona(${crypto.randomUUID()})`;
    }),
  );
const marcar = (t: { cuenta: string; sesion: string }, id: string) =>
  codigo(
    s.begin(async (tx) => {
      await tx`select portero.abrir_equipo(${LLAVE}, ${t.cuenta}, ${t.sesion})`;
      await tx`select empleo.responder_mensaje_a_coddvisor(${id})`;
    }),
  );
const filasDe = (quien: string) =>
  b.dueno<{ id: string }[]>`select id from control.mensaje_a_coddvisor where cuenta_id = ${quien}`;

async function esperarEsperas(n: number) {
  for (let i = 0; i < 400; i++) {
    const [f] = await b.dueno<{ n: number }[]>`
      select count(distinct pid)::int as n from pg_locks where not granted`;
    if ((f?.n ?? 0) >= n) return;
    await new Promise((r) => setTimeout(r, 25));
  }
  throw new Error(`No llegaron ${n} esperas`);
}
/** Corre las dos cosas con el candado de la persona tomado, y lo suelta cuando las dos esperan. */
async function aLaVezCon<T>(quien: string, fn: () => Promise<T>[]): Promise<T[]> {
  const candado = await b.dueno.reserve();
  await candado`begin`;
  await candado`select pg_advisory_xact_lock(hashtextextended(${`empleo.persona|${quien}`}, 0))`;
  const todas = Promise.all(fn());
  await esperarEsperas(2);
  await candado`commit`;
  candado.release();
  return todas;
}

describe("RF-TAL-47: escribirle a Coddvisor, a la vez", () => {
  it("RF-TAL-47: dos envíos en el último lugar del día dejan uno", async () => {
    const quien = await cuenta();
    for (let i = 0; i < 4; i++) expect(await enviar(quien)).toBeNull();
    const r = await aLaVezCon(quien, () => [enviar(quien), enviar(quien)]);
    expect(r.sort()).toEqual(["CV340", null]);
    expect(await filasDe(quien)).toHaveLength(5);
  });

  it("RF-TAL-47: el mismo envío repetido a la vez guarda uno", async () => {
    const quien = await cuenta();
    const op = crypto.randomUUID();
    const r = await aLaVezCon(quien, () => [enviar(quien, op), enviar(quien, op)]);
    expect(r).toEqual([null, null]);
    expect(await filasDe(quien)).toHaveLength(1);
  });

  it("RF-TAL-47, RF-TAL-16: enviar mientras se olvida no deja ningún texto", async () => {
    const quien = await cuenta();
    const [enviado, olvidada] = await aLaVezCon(quien, () => [enviar(quien), olvidar(quien)]);
    expect(olvidada).toBeNull();
    expect([null, "CV058"]).toContain(enviado);
    expect(await filasDe(quien)).toHaveLength(0);
    const [f] = await b.dueno<{ n: number }[]>`
      select count(*)::int as n from control.mensaje_a_coddvisor where vaciado_en is null and texto = ${TEXTO}
         and not exists (select 1 from control.cuenta c where c.id = cuenta_id and c.estado = 'activo')`;
    expect(f?.n).toBe(0);
  });

  it("RF-TAL-47: dos personas del equipo marcan el mismo mensaje: vale la primera y queda una anotación", async () => {
    const quien = await cuenta();
    expect(await enviar(quien)).toBeNull();
    const [m] = await filasDe(quien);
    const id = m?.id as string;
    const [lucia, diego] = [await revisora(), await revisora()];
    const candado = await b.dueno.reserve();
    await candado`begin`;
    await candado`select 1 from control.mensaje_a_coddvisor where id = ${id} for update`;
    const ambas = Promise.all([marcar(lucia, id), marcar(diego, id)]);
    await esperarEsperas(2);
    await candado`commit`;
    candado.release();
    expect((await ambas).sort()).toEqual(["CV054", null]);
    const anotadas =
      await b.dueno`select 1 from control.lectura_del_equipo where mensaje_id = ${id} and puerta = 'mensaje_respondido'`;
    expect(anotadas).toHaveLength(1);
  });

  it("RF-TAL-47, RF-TAL-16: marcar mientras la persona se olvida no revive el mensaje", async () => {
    const quien = await cuenta();
    expect(await enviar(quien)).toBeNull();
    const [m] = await filasDe(quien);
    const id = m?.id as string;
    const lucia = await revisora();
    const candado = await b.dueno.reserve();
    await candado`begin`;
    await candado`select 1 from control.mensaje_a_coddvisor where id = ${id} for update`;
    const ambas = Promise.all([marcar(lucia, id), olvidar(quien)]);
    await esperarEsperas(2);
    await candado`commit`;
    candado.release();
    const [marcado, olvidada] = await ambas;
    expect(olvidada).toBeNull();
    expect([null, "CV043"]).toContain(marcado);
    const [f] =
      await b.dueno`select texto, cuenta_id, estado from control.mensaje_a_coddvisor where id = ${id}`;
    expect(f).toEqual({ texto: null, cuenta_id: null, estado: "eliminado" });
  });

  it("RF-TAL-47, RF-TAL-20: el trabajo de cada noche no espera al mensaje que alguien tiene trabado", async () => {
    const quien = await cuenta();
    expect(await enviar(quien)).toBeNull();
    const [m] = await filasDe(quien);
    const id = m?.id as string;
    await b.dueno.begin(async (tx) => {
      await tx`alter table control.mensaje_a_coddvisor disable trigger solo_responde_o_vacia`;
      await tx`update control.mensaje_a_coddvisor set enviado_en = now() - interval '366 days' where id = ${id}`;
      await tx`alter table control.mensaje_a_coddvisor enable always trigger solo_responde_o_vacia`;
    });
    const vuelta = () =>
      b.dueno.begin(async (tx) => {
        await tx`set local role coddvisor_trabajos`;
        await tx`set local lock_timeout = '2s'`;
        const [r] = await tx<{ n: number }[]>`
          select (empleo.trabajo_anonimizar_vencidos(100, null, false) ->> 'mensajes')::int as n`;
        return r?.n;
      });
    const candado = await b.dueno.reserve();
    await candado`begin`;
    await candado`select 1 from control.mensaje_a_coddvisor where id = ${id} for update`;
    expect(await vuelta()).toBe(0);
    await candado`commit`;
    candado.release();
    expect(await vuelta()).toBe(1);
  });
});

// Lo que se cruza con identidad.tomar_correo_al_equipo (RF-TAL-52), que halló la revisión de la
// base de R44, solicitud 2: quitar a quien mandó ese correo, y devolver a quien lo recibe. El
// trabajo se detiene con el correo tomado, sin confirmar. Las dos fallaban antes de su arreglo.
import type postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { entornoDePrueba, resumen } from "../apoyo.ts";
import { type BaseDeSupabase, baseDeSupabase, conectar } from "./supabase.ts";

const entorno = entornoDePrueba();
const LLAVE = entorno.PORTERO_LLAVE;
type Tx = postgres.TransactionSql;
interface Equipo {
  readonly cuenta: string;
  readonly sesion: string;
  readonly correo: string;
}
interface Invitacion {
  readonly id: string;
  readonly enlace: string;
}

let b: BaseDeSupabase;
let una: postgres.Sql;
let trabajo: postgres.Sql;
let marta: Equipo;

beforeAll(async () => {
  b = await baseDeSupabase(entorno);
  una = await conectar(`postgres://prueba_servidor:prueba@${b.base}`);
  await b.dueno.unsafe(
    "create role prueba_trabajos login password 'prueba' nosuperuser nobypassrls; grant coddvisor_trabajos to prueba_trabajos",
  );
  trabajo = await conectar(`postgres://prueba_trabajos:prueba@${b.base}`);
  await b.dueno`insert into control.parte_del_rol_del_equipo (rol_codigo, parte, vigente_desde)
    values ('administrador', 'sumar_al_equipo', now() - interval '1 hour')`;
  await b.dueno`update identidad.regla set valor = 1000 where clave = 'identidad.invitaciones_al_equipo_por_dia'`;
  await b.dueno`insert into nucleo.parametro_legal (pais_codigo, clave, vigente_desde, tipo, valor, moneda_codigo, norma_fuente)
    values ('XA', 'pais.zona_horaria', '2000-01-01', 'texto', 'America/Lima', null, 'zona de prueba')`;
  marta = await persona();
  await b.dueno`insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen)
    values (gen_random_uuid(), ${marta.cuenta}, 'administrador', now() - interval '1 hour', 'talento', 'piso')`;
}, 300_000);
afterAll(async () => {
  await una?.end();
  await trabajo?.end();
  await b?.dueno.end();
  await b?.contenedor.stop();
});

const correoNuevo = () => `persona-${crypto.randomUUID()}@example.com`;
async function persona(correo = correoNuevo()): Promise<Equipo> {
  const [cuenta, sesion] = [crypto.randomUUID(), crypto.randomUUID()];
  await b.dueno.begin(async (t) => {
    await t`insert into control.alta_permitida (id, correo, vigente_desde) values (gen_random_uuid(), ${correo}, now() - interval '1 minute')`;
    await t`insert into control.cuenta (id, nombre, correo, tiene_correo_verificado) values (${cuenta}, 'Persona de prueba', ${correo}, true)`;
    await t`insert into control.sesion (id, cuenta_id, token_resumido, vence_en, entro_con) values (${sesion}, ${cuenta}, ${resumen(sesion)}, now() + interval '7 days', 'google')`;
    await t`insert into control.segundo_paso (id, cuenta_id, secreto_cifrado, situacion, ultimo_paso, confirmada_en, vale_desde, aviso_hasta)
      values (gen_random_uuid(), ${cuenta}, 'cifrado', 'activo', 1, now() - interval '30 days', now() - interval '28 days', now() - interval '21 days')`;
    await t`insert into control.segundo_paso_dado (id, cuenta_id, sesion_id, vence_en) values (gen_random_uuid(), ${cuenta}, ${sesion}, now() + interval '1 hour')`;
  });
  return { cuenta, sesion, correo };
}
const enEquipo = <T>(quien: Equipo, fn: (t: Tx) => Promise<T>) =>
  una.begin(async (t) => {
    await t`select portero.abrir_equipo(${LLAVE}, ${quien.cuenta}, ${quien.sesion})`;
    return fn(t);
  });
let ultimoPaso = 1000;
const invitar = (quien: Equipo, correo: string, rol: string) =>
  enEquipo(quien, async (t) => {
    const [f] = await t<Invitacion[]>`
      select id, enlace from identidad.invitar_al_equipo(gen_random_uuid(), ${++ultimoPaso}, ${correo}, 'Lucía', ${rol})`;
    return f as Invitacion;
  });
const aceptar = (quien: Equipo, i: Invitacion) =>
  una.begin(async (t) => {
    await t`select portero.abrir_persona(${LLAVE}, ${quien.cuenta})`;
    const [f] = await t<{ a: string }[]>`
      select identidad.aceptar_invitacion_al_equipo(${i.id}, ${resumen(i.enlace)}, ${quien.sesion}) as a`;
    return f?.a as string;
  });
const quitar = (lugar: string) =>
  enEquipo(marta, (t) => t`select identidad.quitar_del_equipo(gen_random_uuid(), ${lugar})`);
const devolver = (lugar: string) =>
  enEquipo(
    marta,
    (t) => t`select identidad.devolver_al_equipo(gen_random_uuid(), ${++ultimoPaso}, ${lugar})`,
  );
const codigo = (p: Promise<unknown>) =>
  p.then(
    () => "hecho",
    (e: unknown) => (e as { code?: string }).code ?? String(e),
  );
/** El trabajo toma un correo y no confirma hasta que se le suelta. */
function tomando() {
  let soltar = () => {};
  const sigue = new Promise<void>((r) => {
    soltar = r;
  });
  let avisar: (c: string | undefined) => void = () => {};
  const tomo = new Promise<string | undefined>((r) => {
    avisar = r;
  });
  const fin = trabajo.begin(async (t) => {
    await t`set local role coddvisor_trabajos`;
    const [c] = await t<
      { invitacion_id: string }[]
    >`select * from identidad.tomar_correo_al_equipo('talento', 120, 86400, 'XA')`;
    avisar(c?.invitacion_id);
    await sigue;
  });
  return { tomo, soltar, fin };
}

describe("RF-TAL-52: tomar un correo y mover a quien lo mandó", () => {
  it("RF-TAL-52: quitar a quien invitó cancela sus invitaciones, también si el trabajo está tomando su correo", async () => {
    const ana = await persona();
    const lugar = await aceptar(ana, await invitar(marta, ana.correo, "administrador"));
    const lucia = await persona();
    const i = await invitar(ana, lucia.correo, "administrador");
    const t = tomando();
    expect(await t.tomo).toBe(i.id);
    const quito = quitar(lugar);
    // Si quitar espera al trabajo, también vale: por eso se suelta después de un rato.
    await Promise.race([quito, new Promise((r) => setTimeout(r, 500))]);
    t.soltar();
    await Promise.all([t.fin, quito]);
    const [f] = await b.dueno`select i.situacion, i.correo is null as vacia, a.estado as alta
      from control.invitacion_al_equipo i join control.alta_permitida a on a.id = i.id where i.id = ${i.id}`;
    // Lo que pasa después, para el informe: al devolverle el lugar a ana, el enlace viejo vuelve a abrir.
    await devolver(lugar);
    const entro = await codigo(aceptar(lucia, i));
    expect({ ...f, entro }).toEqual({
      situacion: "cancelada",
      vacia: true,
      alta: "inactivo",
      entro: "CV467",
    });
  });

  it("RF-TAL-52: devolver a alguien con una invitación pendiente mientras el trabajo toma su correo: ninguna traba", async () => {
    // El rol y su parte van juntos: se revisa al confirmar.
    await b.dueno.begin(async (t) => {
      await t`insert into control.rol_del_equipo (codigo, clave_de_texto, orden, vigente_desde, sistema, es_ofrecible_al_invitar)
        values ('apoyo', 'identidad.roles_del_equipo.solo_cifras', 9, now() - interval '1 day', 'talento', true)`;
      await t`insert into control.parte_del_rol_del_equipo (rol_codigo, parte, vigente_desde) values ('apoyo', 'cifras', now() - interval '1 day')`;
    });
    const lucia = await persona();
    const lugar = await aceptar(lucia, await invitar(marta, lucia.correo, "apoyo"));
    await quitar(lugar);
    // Su rol dejó de regir: se la invita con otro. Después vuelve a regir.
    await b.dueno`update control.rol_del_equipo set estado = 'inactivo' where codigo = 'apoyo'`;
    const i = await invitar(marta, lucia.correo, "revisor");
    await b.dueno`update control.rol_del_equipo set estado = 'activo' where codigo = 'apoyo'`;
    // Una pausa con el código ya gastado y antes de escribir el lugar.
    await b.dueno.unsafe(`
      create function public.pausa_r44() returns trigger language plpgsql as $f$ begin perform pg_catalog.pg_sleep(1); return new; end $f$;
      create trigger pausa_r44 before insert on control.equipo_coddvisor for each row
        when (new.cuenta_id = '${lucia.cuenta}'::uuid) execute function public.pausa_r44();`);
    const devolvio = codigo(devolver(lugar));
    await new Promise((r) => setTimeout(r, 400));
    const t = tomando();
    t.soltar();
    const tomo = await codigo(t.fin);
    expect({ devolvio: await devolvio, tomo, i: i.id.length }).toEqual({
      devolvio: "hecho",
      tomo: "hecho",
      i: 36,
    });
  });
});

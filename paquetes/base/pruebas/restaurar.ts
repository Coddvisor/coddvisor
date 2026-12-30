// Lo que comparten las pruebas de restaurar una copia (R21 de Talento, RF-TAL-16):
// tomar una copia de la base, volver a cargarla, la lista de afuera como la
// leería el flujo, y llamar a volver a olvidar con su rol y sin nadie abierto.
import type { PGlite } from "@electric-sql/pglite";
import { assert } from "vitest";
import { baseVacia } from "./apoyo.ts";
import { resumen } from "./talento.ts";

/** Una entrada de la lista que vive fuera de la base (decisión 14 de R21). */
export interface Entrada {
  id: string;
  tipo: string;
  huella: string;
  como_quedo: string | null;
  dia: string;
}

/** Lo que dice volver a olvidar de cada tipo. */
export interface Cuentas {
  aplicadas: number;
  ya_estaban: number;
  no_existian: number;
  del_principal: number;
}
export const NADA: Cuentas = { aplicadas: 0, ya_estaban: 0, no_existian: 0, del_principal: 0 };

/** El rol con que corre el flujo de restaurar: solo ejecuta sus funciones, sin cuenta ni negocio abiertos. */
export const DEL_FLUJO = "coddvisor_olvidos";

/** La copia de la base como está ahora. */
export const copiar = (db: PGlite): Promise<Blob> => db.dumpDataDir("none");
/** La base como estaba en la copia. */
export const restaurar = (copia: Blob): Promise<PGlite> => baseVacia(copia);

/** La lista de afuera: todo lo que la base anotó hasta ahora. */
export async function listaDe(db: PGlite): Promise<Entrada[]> {
  return (
    await db.query<Entrada>(
      `select o.id, o.tipo, o.resumen as huella, null::text as como_quedo,
              ((o.olvidado_en at time zone 'UTC')::date)::text as dia
         from control.olvido o
        union all
       select a.id, a.tipo, a.resumen, a.como_quedo, a.fecha_de_retiro::text from control.acceso_retirado a
        order by id`,
    )
  ).rows;
}

/** Una entrada escrita a mano, con el id que daría la base y un día que no es hoy. */
export async function entrada(
  db: PGlite,
  tipo: string,
  fila: string,
  como_quedo: string | null = null,
  dia = "2026-12-01",
): Promise<Entrada> {
  const { rows } = await db.query<{ id: string }>("select nucleo.uuid_nuevo() as id");
  return { id: rows[0]?.id as string, tipo, huella: resumen(fila), como_quedo, dia };
}

/** Corre fn con el rol del flujo, sin cuenta ni negocio abiertos por el portero, y confirma. */
export const comoElFlujo = <T>(db: PGlite, fn: () => Promise<T>): Promise<T> =>
  sinNadieAbierto(db, DEL_FLUJO, fn);
/** Lo mismo, con el rol de las puertas de empleo, que es quien llama a los núcleos. */
export const comoSusPuertas = <T>(db: PGlite, fn: () => Promise<T>): Promise<T> =>
  sinNadieAbierto(db, "coddvisor_puertas_empleo", fn);

/**
 * Llama a un núcleo como lo llama volver a olvidar, con el rol de sus puertas y
 * sin nadie abierto, y confirma. Al terminar no queda nadie abierto.
 */
export const conSuNucleo = <T>(
  db: PGlite,
  sql: string,
  p: unknown[],
  rol = "coddvisor_puertas_empleo",
): Promise<T | null> =>
  sinNadieAbierto(db, rol, async () => {
    const { rows } = await db.query<{ v: T | null }>(`select ${sql} as v`, p);
    await db.exec("reset role");
    const despues = await db.query(
      "select c.tenant, c.cuenta, nucleo.hay_puerta() as puerta from nucleo.contexto_firmado() c",
    );
    assert.deepStrictEqual(despues.rows, [{ tenant: null, cuenta: null, puerta: false }]);
    return rows[0]?.v ?? null;
  });

async function sinNadieAbierto<T>(db: PGlite, rol: string, fn: () => Promise<T>): Promise<T> {
  await db.exec("begin");
  try {
    await db.exec(`set local role ${rol}`);
    const v = await fn();
    await db.exec("commit");
    return v;
  } catch (e) {
    await db.exec("rollback");
    throw e;
  }
}

const VOLVER = "select * from empleo.volver_a_olvidar($1::jsonb)";
/** Vuelve a olvidar con la lista. Devuelve lo que dice de cada tipo que tuvo algo. */
export async function volverAOlvidar(db: PGlite, lista: unknown): Promise<Record<string, Cuentas>> {
  const { rows } = await comoElFlujo(db, () =>
    db.query<Cuentas & { tipo: string }>(VOLVER, [JSON.stringify(lista)]),
  );
  return Object.fromEntries(
    rows
      .map(({ tipo, ...n }) => [tipo, n] as const)
      .filter(([, n]) => Object.values(n).some((x) => x > 0)),
  );
}

/** Lo que dice la comprobación de cada tipo. */
export interface Pendientes {
  pendientes: number;
  perdidas: number;
  viejas: number;
}
export const NINGUNO: Pendientes = { pendientes: 0, perdidas: 0, viejas: 0 };

/** La última entrada de cada tabla de la copia como llegó, antes de migrar. */
export interface Ultimas {
  olvido: string | null;
  acceso: string | null;
}
export const ultimasDe = async (db: PGlite): Promise<Ultimas> =>
  (
    await db.query<Ultimas>(
      `select (select o.id from control.olvido o order by o.id desc limit 1) as olvido,
              (select a.id from control.acceso_retirado a order by a.id desc limit 1) as acceso`,
    )
  ).rows[0] as Ultimas;

/** Lo que falta por volver a olvidar. Devuelve lo que dice de cada tipo que tuvo algo: vacío es que pasa. */
export async function pendientesDe(
  db: PGlite,
  lista: unknown,
  ultimas: Ultimas = { olvido: null, acceso: null },
): Promise<Record<string, Pendientes>> {
  const { rows } = await comoElFlujo(db, () =>
    db.query<Pendientes & { tipo: string }>(
      "select * from empleo.olvidos_pendientes($1::jsonb, $2, $3)",
      [JSON.stringify(lista), ultimas.olvido, ultimas.acceso],
    ),
  );
  return Object.fromEntries(
    rows
      .map(({ tipo, ...n }) => [tipo, n] as const)
      .filter(([, n]) => Object.values(n).some((x) => x > 0)),
  );
}

/** El id que daría la base a algo anotado ese día: un UUIDv7 dice cuándo nació. */
export const idDelDia = (dia: string): string => {
  const ms = new Date(dia).getTime().toString(16).padStart(12, "0");
  return `${ms.slice(0, 8)}-${ms.slice(8)}-7${crypto.randomUUID().slice(15)}`;
};

/** El código con que volver a olvidar rechaza la lista, o null si no la rechaza. No deja nada. */
export async function rechazoDe(db: PGlite, lista: unknown): Promise<string | null> {
  try {
    await volverAOlvidar(db, lista);
    return null;
  } catch (e) {
    return (e as { code?: string }).code ?? "sin código";
  }
}

/**
 * Cómo quedó una postulación y todo lo que cuelga de ella, sin ids ni horas: dos
 * que terminaron igual, una por su puerta y otra por su núcleo, dan lo mismo.
 */
export async function comoQuedo(db: PGlite, postulacion: string): Promise<unknown> {
  const { rows } = await db.query<{ v: unknown }>(
    `select jsonb_build_object(
       'postulacion', (select jsonb_build_array(p.situacion, p.copia is null, p.celular_enviado is null, p.quitada_en is null, p.estado)
                         from empleo.postulacion p where p.id = $1),
       'entrevistas', (select jsonb_agg(jsonb_build_array(e.situacion, e.lado_que_cancelo, e.cancelada_en is null) order by e.propuesta_en, e.id)
                         from empleo.entrevista e where e.postulacion_id = $1),
       'pasos', (select jsonb_agg(jsonb_build_array(x.hacia, x.quien, x.entrevista_id is null) order by x.ocurrido_en, x.id)
                   from empleo.postulacion_evento x where x.postulacion_id = $1),
       'mensajes', (select jsonb_agg(jsonb_build_array(m.quien, m.texto is null, m.cuenta_id is null, m.estado) order by m.id)
                      from empleo.mensaje m where m.postulacion_id = $1),
       'para_repetir', (select jsonb_agg(jsonb_build_array(o.tipo, o.huella is null, o.resultado is null) order by o.tipo)
                          from empleo.operacion o where o.resultado_id in (select m.id from empleo.mensaje m where m.postulacion_id = $1)),
       'bloqueos', (select count(*) from empleo.bloqueo b join empleo.postulacion p on p.id = $1
                     where b.cuenta_id = p.cuenta_id and b.negocio_id = p.negocio_id and b.estado = 'activo'),
       'cuentan_al_negocio', (select count(*) from control.cancelacion_del_negocio c
                               join empleo.entrevista e on e.id = c.entrevista_id where e.postulacion_id = $1),
       'accesos', (select jsonb_agg(jsonb_build_array(a.tipo, a.como_quedo) order by a.tipo, a.como_quedo) from control.acceso_retirado a
                    where a.resumen in (select encode(sha256(convert_to(i.id::text, 'UTF8')), 'hex')
                                          from (select $1::uuid as id union all
                                                select e.id from empleo.entrevista e where e.postulacion_id = $1) i))) as v`,
    [postulacion],
  );
  return rows[0]?.v;
}

/** Todo lo guardado en la base, tabla por tabla: dos iguales, y nada cambió. */
export async function todoLoGuardado(db: PGlite): Promise<Record<string, string | null>> {
  const { rows } = await db.query<{ t: string }>(
    `select c.oid::regclass::text as t from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where c.relkind = 'r' and n.nspname in ('nucleo', 'identidad', 'control', 'empleo', 'configuracion')
      order by 1`,
  );
  const todo: Record<string, string | null> = {};
  for (const { t } of rows)
    todo[t] =
      (
        await db.query<{ h: string | null }>(
          `select md5(string_agg(x::text, '|' order by x::text)) as h from ${t} x`,
        )
      ).rows[0]?.h ?? null;
  return todo;
}

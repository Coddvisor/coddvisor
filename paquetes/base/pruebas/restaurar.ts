// Lo que comparten las pruebas de restaurar una copia (R21 de Talento, RF-TAL-16):
// tomar una copia de la base, volver a cargarla, la lista de afuera como la
// leería el flujo, y llamar a volver a olvidar con su rol y sin nadie abierto.
import type { PGlite } from "@electric-sql/pglite";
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

/** El rol con que corren las funciones de restaurar: el dueño de las puertas de empleo, sin cuenta ni negocio abiertos. */
export const DEL_FLUJO = "coddvisor_puertas_empleo";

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
         from control.olvido o order by o.id`,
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
export async function comoElFlujo<T>(db: PGlite, fn: () => Promise<T>): Promise<T> {
  await db.exec("begin");
  try {
    await db.exec(`set local role ${DEL_FLUJO}`);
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

/** El código con que volver a olvidar rechaza la lista, o null si no la rechaza. No deja nada. */
export async function rechazoDe(db: PGlite, lista: unknown): Promise<string | null> {
  try {
    await volverAOlvidar(db, lista);
    return null;
  } catch (e) {
    return (e as { code?: string }).code ?? "sin código";
  }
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

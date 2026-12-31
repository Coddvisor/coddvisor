// Lo que comparten las pruebas de cómo responde el negocio (RF-TAL-65, R58): correr el trabajo como la cola, leer lo
// que quedó, y llevar una postulación al pasado con todos sus pasos, porque solo cuenta cuando se cumplen sus días.
import type { PGlite } from "@electric-sql/pglite";
import { comoRol } from "./apoyo.ts";
import {
  enNegocio,
  leer,
  type Negocio,
  personaConPerfil,
  postularComo,
  responder,
} from "./talento.ts";

export interface Medida {
  fecha: string;
  porcentaje: number | null;
  dias: number | null;
  es_rapida: boolean;
}

/** Una vuelta del trabajo, como la cola (coddvisor_trabajos, sin portero). */
export async function unaVuelta(db: PGlite, lote = 1000, desde: string | null = null) {
  await db.exec("begin; set local role coddvisor_trabajos;");
  try {
    const r = await db.query<{ v: { negocios: number; cursor: string | null } }>(
      "select empleo.trabajo_medir_respuestas($1, $2) as v",
      [lote, desde],
    );
    await db.exec("commit");
    return r.rows[0]?.v as { negocios: number; cursor: string | null };
  } catch (e) {
    await db.exec("rollback");
    throw e;
  }
}

/** Lo que quedó guardado de un negocio, o undefined si nunca se guardó. */
export const guardada = async (db: PGlite, g: Negocio): Promise<Medida | undefined> =>
  (
    await db.query<Medida>(
      "select fecha_de_la_medida::text as fecha, porcentaje, dias, es_rapida from control.respuesta_del_negocio where negocio_id = $1",
      [g.negocio],
    )
  ).rows[0];

/** Deja la medida de un negocio como de ayer, para que la próxima vuelta la haga otra vez. */
export const deAyer = (db: PGlite, g: Negocio) =>
  db.query(
    "update control.respuesta_del_negocio set fecha_de_la_medida = fecha_de_la_medida - 1 where negocio_id = $1",
    [g.negocio],
  );

/** Mide y devuelve [porcentaje, días, rápida]; undefined si no hay cifra. */
export async function medir(db: PGlite, g: Negocio) {
  await deAyer(db, g);
  await unaVuelta(db);
  const m = await guardada(db, g);
  return m && m.porcentaje !== null ? [m.porcentaje, m.dias, m.es_rapida] : undefined;
}

/** Lo que lee el público en un aviso, como la ruta pública. */
export async function enPublico(db: PGlite, aviso: string) {
  await db.exec("begin");
  try {
    await comoRol(db, "coddvisor_app");
    const r = await db.query<{
      porcentaje: number | null;
      dias: number | null;
      es_rapida: boolean;
    }>("select * from empleo.respuesta_del_aviso($1)", [aviso]);
    return r.rows[0] ?? null;
  } finally {
    await db.exec("rollback");
  }
}

/**
 * Lleva una postulación, sus pasos y su bloqueo tantas horas atrás: lo que pasó entre uno y otro no cambia. Los sellos y
 * los candados de la fila se apagan solo para esto.
 */
export async function atrasar(db: PGlite, postulacion: string, horas: number) {
  await db.query(
    `update empleo.postulacion set enviada_en = enviada_en - make_interval(hours => $2),
            vence_en = vence_en - make_interval(hours => $2) where id = $1`,
    [postulacion, horas],
  );
  await db.query(
    "update empleo.postulacion_evento set ocurrido_en = ocurrido_en - make_interval(hours => $2) where postulacion_id = $1",
    [postulacion, horas],
  );
  await db.query(
    "update empleo.bloqueo set bloqueado_en = bloqueado_en - make_interval(hours => $2) where postulacion_id = $1",
    [postulacion, horas],
  );
}

export interface Enviada {
  cuenta: string;
  id: string;
}

/** Una persona nueva que postula. */
export async function postulante(db: PGlite, aviso: string, cuenta?: string): Promise<Enviada> {
  const quien = cuenta ?? (await personaConPerfil(db));
  return { cuenta: quien, id: await postularComo(db, quien, aviso) };
}

/** El negocio la abre y le responde. */
export const daElToque = (db: PGlite, g: Negocio, id: string, toque = "para_la_proxima") =>
  enNegocio(db, g, async () => {
    await leer(db, [id]);
    await responder(db, id, toque);
  });

/** Pone la respuesta (el primer paso del negocio) a tantas horas de haber postulado. */
export const alasHoras = (db: PGlite, id: string, horas: number, minutos = 0) =>
  db.query(
    `update empleo.postulacion_evento e set ocurrido_en = p.enviada_en + make_interval(hours => $2, mins => $3)
       from empleo.postulacion p where p.id = e.postulacion_id and e.postulacion_id = $1 and e.quien = 'negocio'`,
    [id, horas, minutos],
  );

/** Tantas respondidas a las horas dichas y tantas sin respuesta, todas con sus días ya cumplidos. */
export async function conHistoria(
  db: PGlite,
  g: Negocio,
  aviso: string,
  { respondidas = 0, horas = 48, sinRespuesta = 0, haceDias = 20 } = {},
): Promise<Enviada[]> {
  const todas: Enviada[] = [];
  for (let i = 0; i < respondidas + sinRespuesta; i++) {
    const e = await postulante(db, aviso);
    if (i < respondidas) {
      await daElToque(db, g, e.id);
      await alasHoras(db, e.id, horas);
    }
    await atrasar(db, e.id, haceDias * 24);
    todas.push(e);
  }
  return todas;
}

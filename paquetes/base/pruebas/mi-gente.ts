// Mi gente (RF-TAL-64, R57): lo que comparten sus pruebas. Hasta que existan sus
// puertas, las filas se siembran como quien migra, con lo que la puerta pondría.
import type { PGlite } from "@electric-sql/pglite";
import type { Caso } from "./talento.ts";

export const NOMBRE = "Rosa Quispe";

/** Le pregunta a la persona de una postulación si quiere estar en la lista del local. */
export async function preguntar(
  db: PGlite,
  c: Pick<Caso, "id" | "g">,
  haceDias = 0,
): Promise<string> {
  const { rows } = await db.query<{ id: string }>(
    `insert into empleo.mi_gente (id, postulacion_id, establecimiento_id, puesto, origen, preguntada_en, responder_hasta)
       values (nucleo.uuid_nuevo(), $1, $2, 'Ayudante de cocina', 'para_la_proxima',
               now() - make_interval(days => $3), now() + make_interval(days => 30 - $3)) returning id`,
    [c.id, c.g.local, haceDias],
  );
  return rows[0]?.id as string;
}

/** La persona acepta, hace esos meses. */
export const aceptarla = (db: PGlite, id: string, haceMeses = 0, nombre = NOMBRE) =>
  db.query(
    `update empleo.mi_gente set situacion = 'guardada', nombre = $2, permiso_numero = 1,
            aceptada_en = now() - make_interval(months => $3), vence_en = now() + make_interval(months => 12 - $3)
      where id = $1`,
    [id, nombre, haceMeses],
  );

/** Pregunta y acepta. */
export async function guardarEnMiGente(
  db: PGlite,
  c: Pick<Caso, "id" | "g">,
  nombre = NOMBRE,
): Promise<string> {
  const id = await preguntar(db, c);
  await aceptarla(db, id, 0, nombre);
  return id;
}

/** La invita a un aviso. */
export async function llamar(db: PGlite, miGente: string, aviso: string): Promise<string> {
  const { rows } = await db.query<{ id: string }>(
    `insert into empleo.llamado (id, mi_gente_id, aviso_publicado_id, llamada_en)
       values (nucleo.uuid_nuevo(), $1, $2, now()) returning id`,
    [miGente, aviso],
  );
  return rows[0]?.id as string;
}

/** Cómo está: su situación, su nombre y si conserva su cuenta y su postulación. */
export async function comoEsta(db: PGlite, id: string) {
  const { rows } = await db.query<{
    situacion: string;
    nombre: string | null;
    cuenta: boolean;
    postulacion: boolean;
    llamados: string[];
  }>(
    `select g.situacion, g.nombre, g.cuenta_id is not null as cuenta, g.postulacion_id is not null as postulacion,
            array(select l.situacion from empleo.llamado l where l.mi_gente_id = g.id order by l.id) as llamados
       from empleo.mi_gente g where g.id = $1`,
    [id],
  );
  return rows[0];
}

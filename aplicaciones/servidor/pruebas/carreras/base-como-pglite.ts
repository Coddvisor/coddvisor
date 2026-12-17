// Una base de la imagen de Supabase vista como las pruebas de paquetes/base ven
// su PGlite: query y exec sobre una sola conexión de su dueño. Así las carreras
// de una migración vieja (R11) arman sus datos con las ayudas de la base, solo
// con SQL, y no con el servidor de hoy: el servidor lee los nombres de columna
// de hoy, y una base de antes de 20261228110000 todavía tiene los de antes
// (BD-08, R10).
import type { PGlite } from "@electric-sql/pglite";
import postgres from "postgres";

export interface BaseComoPglite {
  /** La conexión con la forma de PGlite que esperan las ayudas de la base. */
  readonly db: PGlite;
  cerrar(): Promise<void>;
}

// PGlite toma un texto que va a un jsonb como el JSON que ya es; postgres.js
// lo volvería a codificar. Las ayudas de la base mandan JSON en texto.
export const TIPOS_COMO_PGLITE = {
  json: {
    to: 3802,
    from: [114, 3802],
    serialize: (x: unknown) => (typeof x === "string" ? x : JSON.stringify(x)),
    parse: (x: string) => JSON.parse(x),
  },
};

/** Una sola conexión (max 1), para que begin, set local y commit vayan juntos. */
export function baseComoPglite(base: string): BaseComoPglite {
  const sql = postgres(`postgres://supabase_admin:postgres@${base}`, {
    prepare: false,
    max: 1,
    onnotice: () => {},
    types: TIPOS_COMO_PGLITE,
  });
  const db = {
    async query<T>(q: string, params: unknown[] = []) {
      const filas = await sql.unsafe(q, params as never[]);
      return { rows: [...filas] as T[], affectedRows: filas.count, fields: [] };
    },
    async exec(q: string) {
      await sql.unsafe(q).simple();
      return [];
    },
  };
  return {
    // Las ayudas solo usan query y exec, que aquí tienen la misma forma.
    db: db as unknown as PGlite,
    cerrar: () => sql.end(),
  };
}

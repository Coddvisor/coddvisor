// Lo que comparten las pruebas de la ficha del negocio (RF-TAL-54, R46): sus puertas
// llamadas como las llama el servidor, y lo que ve el público, leído sin puertas.
import type { PGlite } from "@electric-sql/pglite";
import { codigoDeError } from "./apoyo.ts";
import { type Equipo, enEquipo, enNegocio, type Negocio } from "./talento.ts";

export interface Ficha {
  nombre: string;
  giro: string | null;
  desdeAnio: number | null;
  tamano: string | null;
  frase: string | null;
}
export interface MiFicha extends Ficha {
  version: number;
  puedeCambiar: boolean;
  loNuevoEspera: boolean;
  enEspera: { id: string; nombre: string | null; frase: string | null; desde: string } | null;
  noAprobado: { nombre: string | null; frase: string | null; motivo: string } | null;
  identificadorTributario: string;
  razonSocial: string | null;
  situacionDelRuc: string | null;
  esDePersona: boolean | null;
  letrasDelNombre: number;
  letrasDeLaFrase: number;
}

export const VACIA = { giro: null, desdeAnio: null, tamano: null, frase: null } as const;

export const miFicha = (db: PGlite, g: Negocio, cuenta = g.cuenta): Promise<MiFicha> =>
  enNegocio(
    db,
    g,
    async () =>
      (await db.query<{ f: MiFicha }>("select empleo.mi_ficha() as f")).rows[0]?.f as MiFicha,
    cuenta,
  );

export const GUARDAR = "select empleo.guardar_ficha($1, $2, $3, $4, $5, $6, $7)";

/** Lo que la pantalla manda: lo que ya está escrito en ella (lo que espera, si espera), con lo que se cambie. */
export function loEscrito(f: MiFicha): Ficha {
  return {
    nombre: f.enEspera?.nombre ?? f.nombre,
    giro: f.giro,
    desdeAnio: f.desdeAnio,
    tamano: f.tamano,
    frase: f.enEspera?.frase ?? f.frase,
  };
}

/** Guarda cambiando solo eso, sobre la versión de ahora. Devuelve el código de error, o null. */
export async function guardar(
  db: PGlite,
  g: Negocio,
  cambios: Partial<Ficha>,
  { op = crypto.randomUUID() as string, version, cuenta = g.cuenta } = {} as {
    op?: string;
    version?: number;
    cuenta?: string;
  },
): Promise<string | null> {
  const hoy = await miFicha(db, g);
  const f = { ...loEscrito(hoy), ...cambios };
  return enNegocio(
    db,
    g,
    () =>
      codigoDeError(db, GUARDAR, [
        op,
        version ?? hoy.version,
        f.nombre,
        f.giro,
        f.desdeAnio,
        f.tamano,
        f.frase,
      ]),
    cuenta,
  );
}

export const cancelar = async (
  db: PGlite,
  g: Negocio,
  cambio: string,
  op: string = crypto.randomUUID(),
  /** La de la ficha que se vio; la de ahora si no se dice. */
  version?: number,
): Promise<string | null> => {
  const vista = version ?? (await miFicha(db, g)).version;
  return enNegocio(db, g, () =>
    codigoDeError(db, "select empleo.cancelar_cambio_de_ficha($1, $2, $3)", [op, cambio, vista]),
  );
};

export interface CambioLeido {
  id: string;
  version: number;
  nombre: string;
  nombreNuevo: string | null;
  frase: string | null;
  fraseNueva: string | null;
  empresa: { identificadorTributario: string; razonSocial: string | null } | null;
}
export const leerCambio = (db: PGlite, t: Equipo, cambio: string): Promise<CambioLeido> =>
  enEquipo(
    db,
    t,
    async () =>
      (await db.query<{ c: CambioLeido }>("select empleo.leer_cambio_de_ficha($1) as c", [cambio]))
        .rows[0]?.c as CambioLeido,
  );
export const resolver = (
  db: PGlite,
  t: Equipo,
  cambio: string,
  version: number,
  motivo: string | null = null,
): Promise<string | null> =>
  enEquipo(db, t, () =>
    codigoDeError(db, "select empleo.resolver_cambio_de_ficha($1, $2, $3, $4)", [
      cambio,
      version,
      motivo === null,
      motivo,
    ]),
  );
/** El equipo lee el cambio que espera y lo aprueba, o no con su motivo. */
export async function resolverElQueEspera(
  db: PGlite,
  g: Negocio,
  t: Equipo,
  motivo: string | null = null,
): Promise<string> {
  const id = (await miFicha(db, g)).enEspera?.id as string;
  const { version } = await leerCambio(db, t, id);
  const error = await resolver(db, t, id, version, motivo);
  if (error) throw new Error(`no se resolvió: ${error}`);
  return id;
}

export interface EnElAviso {
  nombre: string | null;
  giro: string | null;
  desde: number | null;
  tamano: string | null;
  frase: string | null;
}
/** Lo que el aviso dice del negocio, como lo lee la página pública. */
export async function enElAviso(db: PGlite, aviso: string): Promise<EnElAviso> {
  return (
    await db.query<EnElAviso>(
      "select nombre_publico as nombre, giro_codigo as giro, desde_anio as desde, tamano_codigo as tamano, frase from empleo.aviso_publicado where id = $1",
      [aviso],
    )
  ).rows[0] as EnElAviso;
}
/** Los cambios del negocio, del primero al último. */
export const cambiosDe = async (db: PGlite, g: Negocio) =>
  (
    await db.query<{ id: string; situacion: string; nombre: string | null; frase: string | null }>(
      "select id, situacion, nombre, frase from control.cambio_de_ficha where negocio_id = $1 order by creado_en, id",
      [g.negocio],
    )
  ).rows;

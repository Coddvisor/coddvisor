// Lo que comparten las pruebas de los términos de Talento (R21, RF-TAL-34):
// versiones sembradas solo aquí (decisión 8 del plan), porque los textos del
// abogado y su versión 1 llegan después. Cada prueba usa un país inventado
// para que su serie no dependa de las demás ni de lo que siembre una migración.
import { createHash } from "node:crypto";
import type { PGlite } from "@electric-sql/pglite";
import { type Negocio, negocioNuevo } from "./talento.ts";

export type Parte = "persona" | "negocio";

/** Una huella con la forma de las de verdad: el SHA-256 de un texto inventado. */
export const huellaDe = (texto: string) => createHash("sha256").update(texto).digest("hex");

export interface VersionDePrueba {
  parte: Parte;
  pais: string;
  numero: number;
  /** Desde cuándo rige, contado desde ahora: «-30 days», «1 day». */
  desde: string;
  /** Si es un cambio de fondo. La versión 1 lo es siempre. */
  deFondo?: boolean;
  huella?: string;
}

const INSERTAR = `insert into empleo.terminos_version
    (id, parte, pais_codigo, numero, vigente_desde, es_de_fondo, huella)
  values (nucleo.uuid_nuevo(), $1, $2, $3, now() + $4::interval, $5, $6)`;

/** La sentencia que carga una versión y sus datos, para correrla o para intentarla. */
export function cargarVersion(v: VersionDePrueba): [string, unknown[]] {
  return [
    INSERTAR,
    [
      v.parte,
      v.pais,
      v.numero,
      v.desde,
      v.deFondo ?? true,
      v.huella ?? huellaDe(`${v.parte}|${v.pais}|${v.numero}`),
    ],
  ];
}

/** Carga una versión, como lo hará su migración: con el dueño de la base. Devuelve su id. */
export async function sembrarVersion(db: PGlite, v: VersionDePrueba): Promise<string> {
  const [sql, datos] = cargarVersion(v);
  const r = await db.query<{ id: string }>(`${sql} returning id`, datos);
  const id = r.rows[0]?.id;
  if (!id) throw new Error("la versión no se cargó");
  return id;
}

/** Un negocio con su empresa en ese país inventado: solo acepta los términos del país donde tiene empresa. */
export async function negocioEn(db: PGlite, pais: string): Promise<Negocio> {
  const g = await negocioNuevo(db);
  await db.query("update nucleo.empresa set pais_codigo = $2 where tenant_id = $1", [
    g.negocio,
    pais,
  ]);
  return g;
}

let siguiente = 0;
/** Un país inventado por llamada (ZA, ZB, ...): cada prueba, su propia serie. */
export function paisNuevo(): string {
  const letra = String.fromCharCode(65 + (siguiente % 26));
  const primera = String.fromCharCode(90 - Math.floor(siguiente / 26));
  siguiente += 1;
  return `${primera}${letra}`;
}

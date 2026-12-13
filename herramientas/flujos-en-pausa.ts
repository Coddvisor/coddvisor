// Lee la pausa de los flujos de la app (herramientas/flujos-en-pausa.json).
//
// Promete: devuelve null sin pausa, o su fecha («desde», AAAA-MM-DD) y su
// motivo. Un archivo que no se entiende frena, con su nombre en el error: una
// pausa mal escrita no se toma por «sin pausa» ni por «en pausa». Asume: el
// texto es el del archivo en main (git show origin/main:<RUTA_DE_LA_PAUSA>),
// porque una solicitud no se pausa a sí misma.

export const RUTA_DE_LA_PAUSA = "herramientas/flujos-en-pausa.json";

export interface PausaDeFlujos {
  readonly desde: string;
  readonly motivo: string;
}

const FECHA = /^\d{4}-\d{2}-\d{2}$/;

/** Si la fecha existe: «2026-02-31» tiene la forma, pero no es un día. */
function existe(fecha: string): boolean {
  const dia = new Date(`${fecha}T00:00:00Z`);
  return !Number.isNaN(dia.getTime()) && dia.toISOString().slice(0, 10) === fecha;
}

function falta(detalle: string): Error {
  return new Error(
    `${RUTA_DE_LA_PAUSA}: ${detalle} Se escribe «pausa»: null, o { «desde»: «AAAA-MM-DD», «motivo»: «…» }.`,
  );
}

/** La pausa de los flujos, o null si no hay. */
export function leerPausaDeFlujos(texto: string): PausaDeFlujos | null {
  let datos: unknown;
  try {
    datos = JSON.parse(texto);
  } catch {
    throw falta("no es JSON.");
  }
  if (typeof datos !== "object" || datos === null || !("pausa" in datos)) {
    throw falta("le falta «pausa».");
  }
  const { pausa } = datos;
  if (pausa === null) return null;
  const { desde, motivo } = (typeof pausa === "object" ? pausa : {}) as Record<string, unknown>;
  if (typeof desde !== "string" || !FECHA.test(desde) || !existe(desde)) {
    throw falta("la pausa no dice desde cuándo, con una fecha que existe, como AAAA-MM-DD.");
  }
  if (typeof motivo !== "string" || motivo.trim() === "") {
    throw falta("la pausa no dice su motivo.");
  }
  // En una sola línea: el motivo viaja como salida de un paso de GitHub.
  if (/\p{Cc}/u.test(motivo)) {
    throw falta("el motivo de la pausa va en una sola línea, sin caracteres de control.");
  }
  return { desde, motivo };
}

/**
 * La pausa que vio el trabajo «App en Android», como la entrega en su salida
 * «pausa» (correr-flujos.mjs): «null» o la pausa en JSON. La verificación de la
 * misma corrida usa esta, no la de main de ese momento, que pudo cambiar.
 */
export function leerPausaVista(texto: string): PausaDeFlujos | null {
  let pausa: unknown;
  try {
    pausa = JSON.parse(texto);
  } catch {
    throw falta("la pausa que vio el trabajo «App en Android» no es JSON.");
  }
  return leerPausaDeFlujos(JSON.stringify({ pausa }));
}

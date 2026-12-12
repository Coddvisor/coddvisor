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
  if (typeof desde !== "string" || !FECHA.test(desde)) {
    throw falta("la pausa no dice desde cuándo, como AAAA-MM-DD.");
  }
  if (typeof motivo !== "string" || motivo.trim() === "") {
    throw falta("la pausa no dice su motivo.");
  }
  return { desde, motivo };
}

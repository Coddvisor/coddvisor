// Decide si el trabajo «App en Android» de GitHub corre los flujos de la app
// (Maestro, en un emulador), sin correr nada: lee la salida de
// «turbo run flujos --dry=json» y las huellas de las que main ya guardó
// resultados.
//
// Promete: corre los flujos solo si cambió la app o algo que usa (los textos,
// el tema, el núcleo). Eso lo dice la huella de Turbo de la tarea «flujos», que
// incluye el código de la app, el de los paquetes de los que depende y la imagen
// de la máquina (turbo.json). Si una corrida de main ya guardó los resultados de
// todas esas huellas, no corre y devuelve cuáles bajar. Sin ningún paquete con
// la tarea «flujos» (Turbo la lista igual, con «<NONEXISTENT>»), no hay app que
// probar. Si no entiende la respuesta de Turbo, corre: ante la duda, se prueba.
// Con la pausa de main (flujos-en-pausa.json), no corre ni usa nada de main.
// Asume: «guardadas» son las huellas de los resultados de flujos que guardó una
// corrida de main que terminó bien.

import type { PausaDeFlujos } from "./flujos-en-pausa.ts";

export interface Decision {
  /** Si el trabajo corre los flujos en el emulador. */
  readonly corre: boolean;
  /** Las huellas cuyos resultados se bajan de main, cuando no corre. */
  readonly deMain: readonly string[];
  /** Por qué, para el registro del trabajo. */
  readonly motivo: string;
}

const NO_EXISTE = "<NONEXISTENT>";

/** Las huellas de la tarea «flujos» de cada app, o undefined si no se entiende a Turbo. */
export function huellasDeFlujos(enSeco: string): string[] | undefined {
  let datos: unknown;
  try {
    datos = JSON.parse(enSeco);
  } catch {
    return undefined;
  }
  const tareas = (datos as { tasks?: unknown } | null)?.tasks;
  // Turbo lista toda tarea pedida en todos los paquetes: una lista vacía no se entiende.
  if (!Array.isArray(tareas) || tareas.length === 0) return undefined;
  const huellas: string[] = [];
  for (const tarea of tareas as unknown[]) {
    const { task, hash, command } = (tarea ?? {}) as Record<string, unknown>;
    if (typeof task !== "string") return undefined;
    if (task !== "flujos") continue;
    if (typeof hash !== "string" || typeof command !== "string") return undefined;
    if (command !== NO_EXISTE) huellas.push(hash);
  }
  return huellas;
}

/** Si corren los flujos, según la salida en seco de Turbo y lo que guardó main. */
export function decidirFlujos(
  enSeco: string,
  guardadas: readonly string[],
  pausa: PausaDeFlujos | null = null,
  hayApp = true,
): Decision {
  const huellas = huellasDeFlujos(enSeco);
  if (huellas === undefined && !hayApp) {
    return {
      corre: false,
      deMain: [],
      motivo: "No hay app que probar: aplicaciones/movil no existe.",
    };
  }
  if (huellas === undefined && pausa !== null) {
    return {
      corre: false,
      deMain: [],
      motivo: `Los flujos de la app están en pausa desde el ${pausa.desde}: ${pausa.motivo}.`,
    };
  }
  if (huellas === undefined) {
    return {
      corre: true,
      deMain: [],
      motivo: "No se entiende la respuesta de Turbo: se corren los flujos.",
    };
  }
  if (huellas.length === 0) {
    return {
      corre: false,
      deMain: [],
      motivo: "No hay app que probar: ningún paquete tiene la tarea «flujos».",
    };
  }
  // Con la pausa, nada corre ni se baja: el informe dice desde cuándo y por qué.
  if (pausa !== null) {
    return {
      corre: false,
      deMain: [],
      motivo: `Los flujos de la app están en pausa desde el ${pausa.desde}: ${pausa.motivo}.`,
    };
  }
  const nuevas = huellas.filter((h) => !guardadas.includes(h));
  if (nuevas.length > 0) {
    return {
      corre: true,
      deMain: [],
      motivo: `Cambió la app o algo que usa: main no guardó resultados de la huella ${nuevas.join(", ")}.`,
    };
  }
  return {
    corre: false,
    deMain: huellas,
    motivo: "La app y lo que usa no cambiaron: se usan los resultados que guardó main.",
  };
}

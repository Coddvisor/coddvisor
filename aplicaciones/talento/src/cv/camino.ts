// RF-TAL-29 (R17, decisión 3): el camino del CV a toques. Cada pregunta es un paso, y qué pasos hay sale de lo que la
// persona ya respondió: por cada trabajo, cuatro; por cada «sí» de «Mi primer trabajo», sus tarjetas. Aquí no se dibuja
// ni se guarda nada: solo se dice qué sigue, cuánto falta y qué no se puede saltar.
import { CODIGOS_DE_PRIMER_TRABAJO, type CodigoDePrimerTrabajo } from "./datos.ts";
import type { Cv } from "./modelo.ts";
import topes from "./topes.json" with { type: "json" };

export type { Cv } from "./modelo.ts";

export type Paso =
  | {
      readonly que:
        | "inicio"
        | "antes"
        | "otro"
        | "estudios"
        | "propias"
        | "nombre"
        | "distrito"
        | "celular"
        | "busca"
        | "horarios"
        | "revisa"
        | "listo";
    }
  | { readonly que: "oficio" | "lugar" | "tiempo" | "tareas"; readonly trabajo: number }
  | { readonly que: "hecho" | "tareas_de_hecho"; readonly hecho: CodigoDePrimerTrabajo };

export const INICIO: Paso = { que: "inicio" };

/** El nombre de un paso, para el historial del navegador y para volver a dibujar cada uno desde cero. */
export function idDe(paso: Paso): string {
  if ("trabajo" in paso) return `${paso.que}-${paso.trabajo}`;
  return "hecho" in paso ? `${paso.que}-${paso.hecho}` : paso.que;
}

const DE_UN_TRABAJO = ["oficio", "lugar", "tiempo", "tareas"] as const;

/**
 * Todos los pasos, de la entrada al final. Antes de responder si trabajó, cuenta como quien sí: es el camino más
 * largo de los dos y así lo que falta no crece de golpe al responder.
 */
export function pasosDe(cv: Cv): readonly Paso[] {
  const suyos: Paso[] =
    cv.respuesta === "todavia"
      ? [
          ...CODIGOS_DE_PRIMER_TRABAJO.flatMap((hecho): Paso[] => [
            { que: "hecho", hecho },
            ...(cv.primer.respuestas[hecho] === "si"
              ? [{ que: "tareas_de_hecho", hecho } as const]
              : []),
          ]),
          { que: "propias" },
        ]
      : [
          ...Array.from({ length: Math.max(1, cv.trabajos.length) }, (_, trabajo) =>
            DE_UN_TRABAJO.map((que): Paso => ({ que, trabajo })),
          ).flat(),
          ...(cv.trabajos.length < topes.trabajos ? [{ que: "otro" } as const] : []),
          { que: "estudios" },
        ];
  return [
    INICIO,
    { que: "antes" },
    ...suyos,
    { que: "nombre" },
    { que: "distrito" },
    { que: "celular" },
    { que: "busca" },
    { que: "horarios" },
    { que: "revisa" },
    { que: "listo" },
  ];
}

const lugarDe = (paso: Paso, cv: Cv) => pasosDe(cv).findIndex((p) => idDe(p) === idDe(paso));

/**
 * El paso de un nombre guardado en el historial, o null si ya no está en el camino: era de un trabajo que se quitó. Sin
 * ningún trabajo, del primero solo se puede responder el oficio, que es lo que lo empieza.
 */
export function pasoDe(id: string | undefined, cv: Cv): Paso | null {
  const paso = pasosDe(cv).find((p) => idDe(p) === id);
  if (!paso) return null;
  return "trabajo" in paso && paso.que !== "oficio" && !cv.trabajos[paso.trabajo] ? null : paso;
}

/** La pregunta que viene. */
export function siguienteDe(paso: Paso, cv: Cv): Paso {
  const pasos = pasosDe(cv);
  return pasos[lugarDe(paso, cv) + 1] ?? { que: "listo" };
}

/** La parte del CV de la que es una pregunta: desde la revisión se corrige una parte entera y se vuelve. */
export function seccionDe(paso: Paso): string {
  switch (paso.que) {
    case "oficio":
    case "lugar":
    case "tiempo":
    case "tareas":
      return `trabajo-${paso.trabajo}`;
    case "hecho":
    case "tareas_de_hecho":
    case "propias":
      return "primer";
    case "nombre":
    case "distrito":
    case "celular":
      return "datos";
    default:
      return paso.que;
  }
}

/** Qué número de pregunta es y cuántas son. La entrada, la revisión y el final no son preguntas. */
export function avanceDe(paso: Paso, cv: Cv): { numero: number; total: number } | null {
  if (paso.que === "inicio" || paso.que === "revisa" || paso.que === "listo") return null;
  // Los tres que no son preguntas: uno al principio y dos al final.
  return { numero: lugarDe(paso, cv), total: pasosDe(cv).length - 3 };
}

/** La dirección de un paso: solo su número, que dice cuántas preguntas van. Nunca lo escrito. */
export function direccionDe(paso: Paso, cv: Cv, ruta: string): string {
  const n = lugarDe(paso, cv);
  return n > 0 ? `${ruta}?paso=${n}` : ruta;
}

/** La clave de lo que se dice si se sigue sin responder algo que no se puede saltar, o null si se puede seguir. */
export function faltaEn(paso: Paso, cv: Cv): string | null {
  switch (paso.que) {
    case "antes":
      return cv.respuesta === null ? "talento.cv.antes.falta" : null;
    case "oficio":
      return cv.trabajos[paso.trabajo]?.oficio ? null : "talento.cv.oficio.falta";
    case "tiempo":
      return cv.trabajos[paso.trabajo]?.tiempo ? null : "talento.cv.tiempo.falta";
    case "hecho":
      return cv.primer.respuestas[paso.hecho] ? null : "talento.cv.hecho.falta";
    case "nombre":
      return cv.nombre.trim() === "" ? "talento.cv.nombre.falta" : null;
    case "distrito":
      return cv.distrito.trim() === "" ? "talento.cv.distrito.falta" : null;
    default:
      return null;
  }
}

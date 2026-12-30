// RF-TAL-29 (R17, decisión 9): el CV en este teléfono, solo si la persona toca «Guardar». Va con el número de su forma.
// Al leerlo se rehace con las mismas funciones con que se escribe: un dato dañado, o uno que se pasa de un tope, no
// entra; y una tarjeta que el país ya no tiene se deja fuera, para que no cuente sin que ella la vea.
import { useEffect, useRef, useState } from "react";
import {
  AVISO_DE_OLVIDO,
  borrarElCvGuardado,
  CLAVE_DEL_CV,
  hayCvGuardado,
} from "../cv-guardado.ts";
import { CODIGOS_DE_PRIMER_TRABAJO, type CvDePais, type Opcion } from "./datos.ts";
import {
  agregarTrabajo,
  alternarTarea,
  type Cambio,
  type Cv,
  cambiarCampo,
  cambiarRespuesta,
  crearCv,
  escribirPropias,
  marcarTareaDeHecho,
  responderHecho,
  tarjetasDelOficio,
} from "./modelo.ts";

/** Sube si cambia la forma de lo guardado: uno de otra forma no se lee. */
const VERSION = 1;

/**
 * Lo deja en este teléfono, con el número de esta copia. Dice si se pudo: puede no haber espacio, o el navegador puede no
 * dejar.
 */
export function guardarElCv(cv: Cv, copia: string): boolean {
  try {
    localStorage.setItem(CLAVE_DEL_CV, JSON.stringify({ version: VERSION, copia, cv }));
    return true;
  } catch {
    return false;
  }
}

/** Lo guardado no es un CV que se pueda leer. */
class NoSeEntiende extends Error {}

function objeto(v: unknown): Readonly<Record<string, unknown>> {
  if (typeof v !== "object" || v === null || Array.isArray(v)) throw new NoSeEntiende();
  return v as Readonly<Record<string, unknown>>;
}
function escrito(v: unknown): string {
  if (typeof v !== "string") throw new NoSeEntiende();
  return v;
}
function lista(v: unknown): readonly unknown[] {
  if (!Array.isArray(v)) throw new NoSeEntiende();
  return v;
}

const estaEn = (opciones: readonly Opcion[], codigo: string) =>
  opciones.some((o) => o.codigo === codigo);
/** El código, o nada si el país ya no lo tiene. */
const siSigue = (opciones: readonly Opcion[], v: unknown) => {
  const codigo = escrito(v);
  return estaEn(opciones, codigo) ? codigo : "";
};

/** Rehace el CV, cambio por cambio, como lo escribió la persona. */
function rehacer(crudo: unknown, datos: CvDePais): Cv {
  const g = objeto(crudo);
  let cv = crearCv();
  const con = (r: Cambio) => {
    if (!r.ok) throw new NoSeEntiende(r.motivo);
    cv = r.cv;
  };
  const oficioDe = (v: unknown) => (Object.hasOwn(datos.nombres, escrito(v)) ? escrito(v) : "");

  if (g.respuesta !== "si" && g.respuesta !== "todavia") throw new NoSeEntiende();
  con(cambiarRespuesta(cv, g.respuesta));
  lista(g.trabajos).forEach((t, i) => {
    const suyo = objeto(t);
    const oficio = oficioDe(suyo.oficio);
    con(agregarTrabajo(cv));
    con(cambiarCampo(cv, "oficio", oficio, i));
    con(cambiarCampo(cv, "lugar", escrito(suyo.lugar), i));
    con(cambiarCampo(cv, "tiempo", siSigue(datos.tiempos, suyo.tiempo), i));
    const tarjetas = tarjetasDelOficio(datos, oficio);
    for (const codigo of new Set(lista(suyo.tareas).map(escrito)))
      if (estaEn(tarjetas, codigo)) con(alternarTarea(cv, i, codigo));
    con(escribirPropias(cv, i, lista(suyo.propias).map(escrito)));
  });

  const primer = objeto(g.primer);
  const respuestas = objeto(primer.respuestas);
  const tareas = objeto(primer.tareas);
  // Primero los «no»: lo que se tocó antes de decir que no sigue ahí, sin contar, y no le quita lugar a los «sí».
  const enOrden = [...CODIGOS_DE_PRIMER_TRABAJO].sort(
    (a, b) => Number(respuestas[a] === "si") - Number(respuestas[b] === "si"),
  );
  for (const hecho of enOrden) {
    const tarjetas = datos.primerTrabajo.find((p) => p.codigo === hecho)?.tareas ?? [];
    for (const codigo of lista(tareas[hecho] ?? []).map(escrito))
      if (estaEn(tarjetas, codigo)) con(marcarTareaDeHecho(cv, hecho, codigo, true));
    const r = respuestas[hecho];
    if (r === "si" || r === "no") con(responderHecho(cv, hecho, r));
  }
  con(escribirPropias(cv, "primer", lista(primer.propias).map(escrito)));

  con(cambiarCampo(cv, "estudios", siSigue(datos.estudios, g.estudios)));
  for (const campo of ["nombre", "distrito", "celular"] as const)
    con(cambiarCampo(cv, campo, escrito(g[campo])));
  con(cambiarCampo(cv, "buscaOficios", lista(g.buscaOficios).map(oficioDe).filter(Boolean)));
  con(
    cambiarCampo(
      cv,
      "horarios",
      lista(g.horarios)
        .map((h) => siSigue(datos.horarios, h))
        .filter(Boolean),
    ),
  );
  return cv;
}

/** El número de la copia que hay ahora, o null. Dos pestañas con el mismo CV tienen el mismo. */
function copiaGuardada(): string | null {
  try {
    const { copia } = objeto(JSON.parse(localStorage.getItem(CLAVE_DEL_CV) ?? ""));
    return typeof copia === "string" ? copia : null;
  } catch {
    return null;
  }
}

/** El CV guardado en este teléfono, o null. Uno que no se entiende se borra: nadie lo podría ver ni quitar. */
export function leerElGuardado(datos: CvDePais): Cv | null {
  try {
    const crudo = localStorage.getItem(CLAVE_DEL_CV);
    if (crudo === null) return null;
    const { version, cv } = objeto(JSON.parse(crudo));
    if (version !== VERSION) throw new NoSeEntiende();
    return rehacer(cv, datos);
  } catch {
    borrarElCvGuardado();
    return null;
  }
}

/** Cómo quedó lo último que se quiso guardar. */
export type EstadoDelGuardado =
  | "no"
  | "guardado"
  | "sin_espacio"
  | "cambio_sin_guardar"
  /** Se guardaba solo, y en otra pestaña lo borraron o guardaron otro. */
  | "ya_no";

/** Si hay una copia en el teléfono, aunque su último cambio no haya entrado. */
export const estaEnElTelefono = (estado: EstadoDelGuardado) =>
  estado === "guardado" || estado === "cambio_sin_guardar";

export interface ElGuardado {
  readonly estado: EstadoDelGuardado;
  /** El que ya estaba al entrar, mientras la persona no dice si sigue con él. */
  readonly alEntrar: Cv | null;
  /** Lo guarda. Desde ahí, cada cambio se guarda solo. */
  readonly guardar: (cv: Cv) => void;
  /** Sigue con el que ya estaba, como está ahora en el teléfono, y lo devuelve. Desde ahí, cada cambio se guarda solo. */
  readonly seguirConEl: () => Cv | null;
  readonly alCambiar: (cv: Cv) => void;
  readonly borrar: () => void;
  /** Deja como estaba el que se acaba de borrar en la entrada. Dice si se pudo. */
  readonly devolver: (cv: Cv) => boolean;
}

export function useGuardado(datos: CvDePais): ElGuardado {
  const [alEntrar, setAlEntrar] = useState(() => leerElGuardado(datos));
  const [estado, setEstado] = useState<EstadoDelGuardado>("no");
  // La copia que esta página guarda sola, o ninguna.
  const suya = useRef<string | null>(null);
  // En otra pestaña olvidó su cuenta después de borrarlo aquí: ese ya no se devuelve.
  const olvidado = useRef(false);

  const dejar = (como: "no" | "ya_no") => {
    suya.current = null;
    setAlEntrar(null);
    setEstado(como);
  };

  // Se borró en otra pestaña, o ahí olvidó su cuenta: esta no lo vuelve a guardar.
  useEffect(() => {
    const alCambiarOtra = (e: Event) => {
      if (e instanceof StorageEvent && e.key === AVISO_DE_OLVIDO) olvidado.current = true;
      if (!hayCvGuardado()) setAlEntrar(null);
      if (suya.current === null || copiaGuardada() === suya.current) return;
      suya.current = null;
      setEstado("ya_no");
    };
    window.addEventListener("storage", alCambiarOtra);
    // Una página que vuelve de la memoria del navegador no oyó lo que pasó mientras tanto.
    window.addEventListener("pageshow", alCambiarOtra);
    return () => {
      window.removeEventListener("storage", alCambiarOtra);
      window.removeEventListener("pageshow", alCambiarOtra);
    };
  }, []);

  return {
    estado,
    alEntrar,
    guardar(cv) {
      const copia = crypto.randomUUID();
      suya.current = guardarElCv(cv, copia) ? copia : null;
      setAlEntrar(null);
      setEstado(suya.current ? "guardado" : "sin_espacio");
    },
    seguirConEl() {
      // Otra pestaña pudo cambiarlo desde que se abrió esta.
      const suyo = leerElGuardado(datos);
      if (suyo === null) {
        dejar("no");
        return null;
      }
      suya.current = copiaGuardada();
      setAlEntrar(null);
      setEstado("guardado");
      return suyo;
    },
    alCambiar(cv) {
      if (suya.current === null) return;
      // Se borró, o en su lugar hay el de otra persona: esta página no lo vuelve a poner encima.
      if (copiaGuardada() !== suya.current) return dejar("ya_no");
      setEstado(guardarElCv(cv, suya.current) ? "guardado" : "cambio_sin_guardar");
    },
    borrar() {
      borrarElCvGuardado();
      olvidado.current = false;
      dejar("no");
    },
    devolver(cv) {
      if (olvidado.current || !guardarElCv(cv, crypto.randomUUID())) return false;
      setAlEntrar(cv);
      return true;
    },
  };
}

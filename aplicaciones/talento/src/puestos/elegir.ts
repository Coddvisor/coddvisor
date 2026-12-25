// Qué pasa en el aviso al elegir un puesto (RF-TAL-48, EX-12): se llenan su nombre, su
// oficio y sus tareas, sin borrar lo que el negocio escribió. No se guarda qué puesto se
// eligió: unas tareas están sin tocar si están vacías o son las de algún puesto de la
// lista. Así vale también para un aviso que se abre después.
import { plegarParaBuscar } from "../buscador.ts";
import { type Puesto, type PuestosDePais, tareasDelPuesto } from "./datos.ts";

/** Lo que un puesto llena de un aviso. */
export interface LoDelPuesto {
  readonly puesto: string;
  readonly oficio: string;
  readonly tareas: string;
}

/**
 * Si lo escrito todavía nombra al puesto elegido: «Cajero de noche» o «Caje» sí; «Buzo
 * soldador», ya no. Basta una palabra en común, o que una empiece como la otra.
 */
function sigueSiendo(elegido: Puesto, escrito: string): boolean {
  const palabras = plegarParaBuscar(escrito).split(" ").filter(Boolean);
  const suyas = plegarParaBuscar(elegido.nombre).split(" ");
  return palabras.some((p) => suyas.some((s) => s.startsWith(p) || p.startsWith(s)));
}

/**
 * Qué queda al cambiar a mano el nombre de un puesto elegido. Si ya es otro, se quita lo que
 * llenó y nadie tocó: un «Buzo soldador» no sale con el oficio y las tareas del cajero.
 */
export function alEscribirElPuesto(
  datos: PuestosDePais,
  elegido: Puesto,
  aviso: LoDelPuesto,
): { readonly aviso: LoDelPuesto; readonly sigue: boolean } {
  if (sigueSiendo(elegido, aviso.puesto)) return { aviso, sigue: true };
  return {
    aviso: {
      ...aviso,
      oficio: aviso.oficio === elegido.oficio ? "" : aviso.oficio,
      tareas: aLaVista(aviso.tareas) === tareasDelPuesto(datos, elegido) ? "" : aviso.tareas,
    },
    sigue: false,
  };
}

/** El puesto que se llama como lo escrito, sin mirar tildes ni mayúsculas. */
export function elQueSeLlama(datos: PuestosDePais, escrito: string): Puesto | undefined {
  const plegado = plegarParaBuscar(escrito);
  return datos.puestos.find((p) => plegarParaBuscar(p.nombre) === plegado);
}

/** Lo escrito sin los espacios ni las líneas vacías que no se ven. */
const aLaVista = (tareas: string) =>
  tareas
    .split("\n")
    .map((linea) => linea.trim())
    .filter(Boolean)
    .join("\n");

function sinTocar(datos: PuestosDePais, tareas: string): boolean {
  const escrito = aLaVista(tareas);
  return escrito === "" || datos.puestos.some((p) => tareasDelPuesto(datos, p) === escrito);
}

/**
 * El aviso con el puesto elegido. El oficio es siempre el suyo: el de otro puesto no le
 * sirve. Con unas tareas ya escritas por el negocio, las deja y
 * dice que las del puesto se pueden ofrecer.
 */
export function elegirPuesto(
  datos: PuestosDePais,
  elegido: Puesto,
  tareas: string,
): { readonly aviso: LoDelPuesto; readonly ofrecerTareas: boolean } {
  const suyas = tareasDelPuesto(datos, elegido);
  const cambia = sinTocar(datos, tareas);
  return {
    aviso: {
      puesto: elegido.nombre,
      oficio: elegido.oficio,
      tareas: cambia ? suyas : tareas,
    },
    ofrecerTareas: !cambia,
  };
}

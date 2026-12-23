// Buscar un puesto al escribir (RF-TAL-48): por su nombre o por otro con el que se
// conoce, sobre la lista del país del negocio, que baja aparte.
import { crearBuscador } from "../buscador.ts";
import type { Puesto, PuestosDePais } from "./datos.ts";

/** Cuántos puestos se ofrecen de una vez: los que se leen sin mover la pantalla. */
const LIMITE_DE_PUESTOS = 8;

export function crearBuscadorDePuestos(datos: PuestosDePais): (texto: string) => Puesto[] {
  const buscar = crearBuscador(datos.puestos, (p) => ({
    codigo: p.codigo,
    nombre: p.nombre,
    otros: p.otros ?? [],
  }));
  return (texto) => buscar(texto, LIMITE_DE_PUESTOS).map((h) => h.dato);
}

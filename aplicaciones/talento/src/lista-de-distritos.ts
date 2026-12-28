// La lista oficial de distritos del país (RF-TAL-32), para buscar en el teléfono. Baja una sola vez, cuando
// alguien va a usarla, y queda en la memoria de la página. Si no baja, se puede volver a pedir y mientras
// tanto el distrito se escribe.
import type { ListaDeDistritos } from "@coddvisor/empleo/contratos";
import { pedir } from "./cliente.ts";
import { crearBuscadorDeDistritos, plegarParaBuscar } from "./distritos.ts";

export interface DistritoParaElegir {
  readonly codigo: string;
  readonly nombre: string;
  readonly provincia: string;
  /** Cómo se guarda y se lee: «Miraflores, Lima». */
  readonly aLaVista: string;
}
export type BuscadorDeDistritos = (texto: string) => readonly DistritoParaElegir[];

const pedidas = new Map<string, Promise<BuscadorDeDistritos | null>>();

/** El buscador de un país, o null si su lista no bajó o todavía no existe. */
export function buscadorDeDistritos(pais: string): Promise<BuscadorDeDistritos | null> {
  const ya = pedidas.get(pais);
  if (ya) return ya;
  const pedida = pedir<ListaDeDistritos>(`/api/talento/publico/paises/${pais}/distritos`).then(
    (r) => {
      if (!r.ok || r.datos.distritos.length === 0) {
        pedidas.delete(pais);
        return null;
      }
      const buscar = crearBuscadorDeDistritos(
        r.datos.distritos.map((d) => ({
          codigo: d.codigo,
          nombre: d.nombre,
          provincia: d.nombreALaVista.startsWith(`${d.nombre}, `)
            ? d.nombreALaVista.slice(d.nombre.length + 2)
            : "",
          aLaVista: d.nombreALaVista,
        })),
        r.datos.distritos.flatMap((d) =>
          d.otrosNombres.map((nombre) => ({ codigo: d.codigo, nombre })),
        ),
      );
      return (texto: string) => buscar(texto).map((h) => h.distrito);
    },
  );
  pedidas.set(pais, pedida);
  return pedida;
}

/**
 * El distrito que la persona escribió entero sin tocarlo en la lista: ese, si es uno solo; «ninguno» si no está o
 * si hay varios con ese nombre; null si la lista no bajó, y entonces vale lo escrito.
 */
export async function distritoEscrito(
  pais: string,
  escrito: string,
): Promise<DistritoParaElegir | "ninguno" | null> {
  const buscar = await buscadorDeDistritos(pais);
  if (!buscar) return null;
  const igual = (t: string) => plegarParaBuscar(t) === plegarParaBuscar(escrito);
  const suyos = buscar(escrito.split(",")[0] ?? "").filter(
    (d) => igual(d.nombre) || igual(d.aLaVista),
  );
  return suyos.length === 1 && suyos[0] ? suyos[0] : "ninguno";
}

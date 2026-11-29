// Arma las páginas de la comunidad sobre la base en memoria: la comunidad del
// Perú abierta, gente de muestra que escribe por las puertas, el repartidor de
// prueba y el manejador de las páginas. Lo usan las pruebas de las rutas y el
// modo de prueba local (npm run probar:comunidad), así los dos prueban lo mismo.

import { crearComunidad, PAIS, type Comunidad } from "../../../../modulos/comunidad/pruebas/apoyo.ts";
import { repartidorDePrueba, type RepartidorDePrueba } from "../../pruebas/repartidor-de-prueba.ts";
import { crearLaComunidad, PREFIJO_DE_LA_COMUNIDAD, type AtenderLaComunidad } from "../rutas.ts";

/** Los orígenes de prueba: el de la comunidad y el del sitio. */
export const ORIGENES_DE_PRUEBA = { origen: "https://comunidad.ejemplo.test", sitio: "https://www.ejemplo.test" } as const;

export interface MontajeDeLaComunidad {
  readonly comunidad: Comunidad;
  readonly repartidor: RepartidorDePrueba;
  readonly atender: AtenderLaComunidad;
  /** Lo que recibió el registro de fallos, ya sin los datos. */
  readonly fallos: unknown[];
  /** Pide una página como lo hace el Worker: con el camino de la comunidad delante. */
  pedir(camino: string, metodo?: string): Promise<Response>;
  cerrar(): Promise<void>;
}

interface OpcionesDelMontaje {
  readonly reloj?: () => number;
  /** El origen de la comunidad y el del sitio. Por omisión, los de prueba. */
  readonly origen?: string;
  readonly sitio?: string;
}

export async function montarLaComunidad({ reloj = Date.now, origen = ORIGENES_DE_PRUEBA.origen, sitio = ORIGENES_DE_PRUEBA.sitio }: OpcionesDelMontaje = {}): Promise<MontajeDeLaComunidad> {
  const comunidad = await crearComunidad();
  const repartidor = repartidorDePrueba(comunidad.db, { enFila: true });
  const fallos: unknown[] = [];
  const atender = crearLaComunidad({ repartidor, firmar: comunidad.firmar, pais: PAIS, origen, sitio, reloj, anotarFallo: (f) => { fallos.push(f); } });
  return {
    comunidad,
    repartidor,
    atender,
    fallos,
    async pedir(camino, metodo = "GET") {
      return await atender(new Request(`https://funcion.ejemplo.test${PREFIJO_DE_LA_COMUNIDAD}${camino}`, { method: metodo }));
    },
    async cerrar() {
      await comunidad.cerrar();
    },
  };
}

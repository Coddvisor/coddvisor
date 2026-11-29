/**
 * La puerta del repartidor, y también su archivo de entrada: Cloudflare llama
 * al `fetch` del objeto que se exporta por defecto (la configuración del Worker
 * la arma herramientas/repartidor/construir.ts y lo nombra como `main`).
 * Ninguna otra capa la importa (capas.json); la usan el armado del despliegue
 * y las pruebas.
 */
import { repartir, type EntornoDelRepartidor, type Guardado } from "./repartidor.ts";

export { claveDelFreno, direccionDeLaComunidad, direccionEnLaFuncion, esDeEntrar, esNombreDeDireccion, leerEntorno, repartir, type ArchivosFijos, type Configuracion, type EntornoDelRepartidor, type Freno, type Guardado, type LecturaDelEntorno, type OpcionesDelRepartidor } from "./repartidor.ts";
export {
  ARCHIVOS_DE_LA_COMUNIDAD, CAMINO_DE_BUSCAR, CAMINO_DEL_ICONO, CAMINOS_DE_ENTRAR, COOKIE_DE_LA_COMUNIDAD, ENCABEZADOS, ERRORES, FRENOS,
  LIMITES_DEL_REPARTIDOR, OFICINA_FUERA_DE_SU_DIRECCION, PARAMETROS_DE_LA_COMUNIDAD, PORTADA_DEL_PANEL, PREFIJO_DE_LA_API, PREFIJO_DE_LA_COMUNIDAD,
  SEGURIDAD_DE_LA_COMUNIDAD, SEGURIDAD_DE_LAS_PAGINAS, SOLO_CON_CIFRADO, VARIABLES,
} from "./configuracion.ts";

/**
 * La caché del centro de datos de Cloudflare (caches.default). No es parte del
 * estándar: se busca con cuidado, y donde no existe (en las pruebas, en Node)
 * no se guarda nada.
 */
function guardadoDeCloudflare(): Guardado | undefined {
  const almacen = (globalThis as { caches?: { default?: Guardado } }).caches;
  return almacen?.default;
}

/** El Worker: cada pedido que no es una página fija llega aquí. */
export default {
  fetch(pedido: Request, env: EntornoDelRepartidor): Promise<Response> {
    const guardado = guardadoDeCloudflare();
    return repartir(pedido, env, guardado === undefined ? {} : { guardado });
  },
};

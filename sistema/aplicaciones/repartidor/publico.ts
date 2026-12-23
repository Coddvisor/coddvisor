/**
 * La puerta del repartidor, y también su archivo de entrada: Cloudflare llama
 * al `fetch` del objeto que se exporta por defecto con cada pedido, y a su
 * `scheduled` con cada vuelta del reloj (la configuración del Worker
 * la arma herramientas/repartidor/construir.ts y lo nombra como `main`).
 * Ninguna otra capa la importa (capas.json); la usan el armado del despliegue
 * y las pruebas.
 */
import { pedirLaCopia, repartir, type ContextoDelWorker, type EntornoDelRepartidor, type Guardado, type OpcionesDelRepartidor } from "./repartidor.ts";

export {
  claveDelFreno, direccionDeLaComunidad, direccionEnLaFuncion, esCookieAjena, esDeSupabase, esNombreDeDireccion, leerEntorno, leerEntornoDeTalento, parametrosDe, pedirLaCopia, repartir, type ArchivosFijos,
  type Configuracion, type ConfiguracionDeTalento, type ContextoDelWorker, type EntornoDelRepartidor, type Freno, type Gestion, type Guardado, type LecturaDeTalento, type LecturaDelEntorno, type OpcionesDelRepartidor,
} from "./repartidor.ts";
export {
  API_RETIRADA, ARCHIVOS_DE_LA_COMUNIDAD, AVISOS_DE_LA_COMUNIDAD, CAMINO_DE_BUSCAR, CAMINO_DE_LA_COPIA, CAMINO_DEL_ICONO, CABECERA_DE_UN_AVISO, CARPETA_DE_LA_WEB, MARCAS_DE_LA_CABECERA, RELOJ_DE_LA_COPIA, ENCABEZADOS, ENTRADA_DE_LA_WEB, ERRORES,
  ERRORES_DE_LA_WEB, ERRORES_DE_TALENTO, ESTADO_HACIA_LA_PORTADA, FRENOS, FRENOS_DE_TALENTO, HACIA_LA_ENTRADA, LIMITES_DEL_REPARTIDOR, METODOS_DE_LA_COMUNIDAD, OFICINA_FUERA_DE_SU_DIRECCION, PAGINAS_RETIRADAS, PARAMETROS_DE_LA_COMUNIDAD, PORTADA_DEL_PANEL,
  PREFIJO_DE_LA_API, PREFIJO_DE_LA_COMUNIDAD, PREFIJO_DE_LAS_COOKIES, PRIMER_ESTADO_DE_FALLA, REGION_DE_SUPABASE, SALIO_DE_LO_GUARDADO, SEGURIDAD_DE_LA_COMUNIDAD, SEGURIDAD_DE_LAS_PAGINAS, SIN_BUSCADORES_HASTA_ABRIR, SIN_GUARDAR_EN_EL_CAMINO,
  SOLO_CON_CIFRADO, TIPO_DEL_PROBLEMA, TIPOS_DE_LA_COMUNIDAD, VARIABLES,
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

/** Si lo que llegó como tercer argumento es el contexto del pedido (tiene waitUntil). */
const esContexto = (valor: unknown): valor is ContextoDelWorker =>
  typeof valor === "object" && valor !== null && typeof (valor as { waitUntil?: unknown }).waitUntil === "function";

/** El Worker: cada pedido que no es una página fija llega aquí, con su entorno y su contexto. */
export default {
  fetch(pedido: Request, env: EntornoDelRepartidor, contexto?: unknown): Promise<Response> {
    const guardado = guardadoDeCloudflare();
    const opciones: OpcionesDelRepartidor = {
      ...(guardado === undefined ? {} : { guardado }),
      ...(esContexto(contexto) ? { contexto } : {}),
    };
    return repartir(pedido, env, opciones);
  },
  /**
   * El reloj (Cron Trigger, en la configuración que arma despliegue.ts): Cloudflare
   * espera la promesa que devuelve, hasta que la función responde la copia.
   */
  scheduled(_evento: unknown, env: EntornoDelRepartidor): Promise<void> {
    return pedirLaCopia(env);
  },
};

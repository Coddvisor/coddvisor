// El servidor dentro del motor de Supabase (R9). Es una capa delgada, como el
// arranque del servicio del sistema (donde-corre-el-sistema.md, decisión 6):
// lee el entorno, quita del camino el nombre de la función y le pasa cada
// pedido a la misma app que prueban las pruebas en Node. La lógica no vive
// aquí. La usan el arranque de verdad (talento.ts) y el de las pruebas del
// motor, que agrega lo suyo sin que el de verdad pueda elegirlo.
import { crearApp, type DependenciasDelServidor } from "../app.ts";
import { conexionPostgres } from "../conexion.ts";
import { leerEntornoDelMotor } from "../entorno.ts";
import { conPuerta } from "../puerta.ts";

/**
 * El nombre de la función en supabase/config.toml. Supabase entrega el pedido
 * con el camino /<nombre>/... (lo que sigue a /functions/v1); las rutas de la
 * app empiezan en /api.
 */
export const NOMBRE_DE_LA_FUNCION = "talento";

/**
 * El pedido como lo ve la app: sin el nombre de la función adelante del camino
 * y en el origen de Talento, el mismo que ven las pruebas en Node. El método,
 * los encabezados y el cuerpo no cambian.
 */
export function comoLoVeLaApp(pedido: Request, origen: string): Request {
  const url = new URL(pedido.url);
  const prefijo = `/${NOMBRE_DE_LA_FUNCION}`;
  const camino =
    url.pathname === prefijo || url.pathname.startsWith(`${prefijo}/`)
      ? url.pathname.slice(prefijo.length) || "/"
      : url.pathname;
  return new Request(new URL(`${camino}${url.search}`, origen), pedido);
}

/** Lo que el arranque de las pruebas puede agregar. El de verdad no pasa nada. */
export type DeLasPruebas = Pick<DependenciasDelServidor, "consultas">;

/**
 * Arma la app con el entorno del motor y devuelve con qué atender cada pedido:
 * primero la puerta del repartidor (puerta.ts), después la app. Sin una
 * llave, o con una mal puesta, no arranca y dice cuál (entorno.ts).
 */
export async function atenderEnElMotor(
  env: Readonly<Record<string, string | undefined>>,
  deLasPruebas: DeLasPruebas = {},
): Promise<(pedido: Request) => Promise<Response>> {
  const entorno = leerEntornoDelMotor(env);
  const conexion = await conexionPostgres(
    entorno.BASE_DE_DATOS_URL,
    entorno.BASE_DE_DATOS_URL_AUTENTICACION,
    { conexiones: entorno.BASE_DE_DATOS_CONEXIONES },
  );
  const app = crearApp({ entorno, conexion, ...deLasPruebas });
  return conPuerta(
    entorno.REPARTIDOR_SECRETO,
    async (pedido) => await app.fetch(comoLoVeLaApp(pedido, entorno.TALENTO_ORIGEN)),
  );
}

/** Lo que trae un evento de error del motor, del que se usa solo esto. */
interface EventoDeUnFallo {
  readonly reason?: unknown;
  readonly error?: unknown;
  preventDefault(): void;
}

/** El motor avisa en globalThis una promesa rechazada que nadie esperó o un error que nadie atrapó. */
export interface AvisosDelMotor {
  addEventListener(
    tipo: "unhandledrejection" | "error",
    atender: (evento: EventoDeUnFallo) => void,
  ): void;
}

/**
 * En el motor, como en Deno, una promesa rechazada que nadie esperó termina la
 * copia de la función con todos sus pedidos en curso. Una conexión a la base
 * que se cae puede dejar una así. Se anota y la copia sigue, como en el
 * servicio del sistema. Solo se anota el nombre del error: su mensaje puede
 * traer la consulta con sus datos.
 */
export function noCaerPorUnFallo(avisos: AvisosDelMotor, anotar: (error: unknown) => void): void {
  avisos.addEventListener("unhandledrejection", (evento) => {
    evento.preventDefault();
    anotar(evento.reason);
  });
  avisos.addEventListener("error", (evento) => {
    evento.preventDefault();
    anotar(evento.error);
  });
}

/** Lo que se anota de un fallo: el nombre y el código, nunca el mensaje ni los datos. */
export function resumenDelFallo(error: unknown): string {
  if (error instanceof Error) {
    const codigo = (error as { code?: unknown }).code;
    return typeof codigo === "string" ? `${error.name} ${codigo}` : error.name;
  }
  return typeof error;
}

// El servidor dentro del motor de Supabase (R9). Es una capa delgada, como el
// arranque del servicio del sistema (donde-corre-el-sistema.md, decisión 6):
// lee el entorno, quita del camino el nombre de la función y le pasa cada
// pedido a la misma app que prueban las pruebas en Node. La lógica no vive
// aquí. La usan el arranque de verdad (talento.ts) y el de las pruebas del
// motor, que agrega lo suyo sin que el de verdad pueda elegirlo.
import { resumenDelFallo } from "@coddvisor/identidad/servidor";
import { crearApp, type DependenciasDelServidor } from "../app.ts";
import { conexionPostgres } from "../conexion.ts";
import { leerEntornoDelMotor } from "../entorno.ts";
import { conPuerta, siNoEstaCerrado } from "../puerta.ts";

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
  // El camino y la consulta se ponen sobre el origen, no se resuelven contra
  // él: «//otro.example/...» resuelto sería otra dirección.
  const visto = new URL(origen);
  visto.pathname =
    url.pathname === prefijo || url.pathname.startsWith(`${prefijo}/`)
      ? url.pathname.slice(prefijo.length) || "/"
      : url.pathname;
  visto.search = url.search;
  return new Request(visto, pedido);
}

/** Lo que el arranque de las pruebas puede agregar. El de verdad no pasa nada. */
export type DeLasPruebas = Pick<DependenciasDelServidor, "consultas">;

/**
 * Arma la app con el entorno del motor y devuelve con qué atender cada pedido:
 * primero la puerta del repartidor, después la que se cierra al restaurar una
 * copia (puerta.ts), después la app. Sin una llave, o con una mal puesta, no
 * arranca y dice cuál (entorno.ts). `leerAhora` lee un valor del motor cuando
 * se le pide: `env` es el entorno de cuando arrancó.
 */
export async function atenderEnElMotor(
  env: Readonly<Record<string, string | undefined>>,
  deLasPruebas: DeLasPruebas = {},
  leerAhora: (nombre: string) => string | undefined = (nombre) => env[nombre],
): Promise<(pedido: Request) => Promise<Response>> {
  const entorno = leerEntornoDelMotor(env);
  const conexion = await conexionPostgres(
    entorno.BASE_DE_DATOS_URL,
    entorno.BASE_DE_DATOS_URL_AUTENTICACION,
    {
      conexiones: entorno.BASE_DE_DATOS_CONEXIONES,
      segundosPorConsulta: entorno.BASE_DE_DATOS_SEGUNDOS_POR_CONSULTA,
    },
  );
  const app = crearApp({ entorno, conexion, ...deLasPruebas });
  return conPuerta(
    entorno.REPARTIDOR_SECRETO,
    siNoEstaCerrado(
      leerAhora,
      async (pedido) => await app.fetch(comoLoVeLaApp(pedido, entorno.TALENTO_ORIGEN)),
    ),
  );
}

/** Lo poco del motor que usa el arranque. Así el tipo se revisa sin los tipos de Deno. */
export interface MotorQueSeUsa {
  readonly env: {
    toObject(): Record<string, string>;
    get(nombre: string): string | undefined;
  };
  serve(atender: (pedido: Request) => Promise<Response>): unknown;
}

/**
 * El arranque entero, el mismo para el de verdad (talento.ts) y el de las
 * pruebas del motor. Primero lee el entorno y arma la app: si falta una
 * llave, el arranque falla y el motor responde que la función no arrancó, con
 * la llave en el registro. Recién con la app armada se atienden los fallos
 * sin atender: antes, ese oyente se tragaba el error del arranque y la copia
 * quedaba viva sin atender nada (revisión adversaria de R9).
 */
export async function arrancarEnElMotor(
  motor: MotorQueSeUsa,
  avisos: AvisosDelMotor,
  deLasPruebas: DeLasPruebas = {},
): Promise<void> {
  const atender = await atenderEnElMotor(motor.env.toObject(), deLasPruebas, (nombre) =>
    motor.env.get(nombre),
  );
  noCaerPorUnFallo(avisos, (error) => {
    console.error(`fallo sin atender: ${resumenDelFallo(error)}`);
  });
  motor.serve(atender);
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
 * servicio del sistema. Solo se anota el resumen del error (resumenDelFallo
 * de identidad): su mensaje puede traer la consulta con sus datos.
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

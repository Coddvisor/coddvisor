/**
 * Arma el servicio de verdad a partir de su entorno: la configuración revisada,
 * las piezas de entrar, Supabase Auth como proveedor de cuentas y el manejador
 * de las rutas. Lo llama el arranque de cada programa que se despliega (hoy, la
 * función de Supabase en supabase/functions/servicio/index.ts), que le pasa lo
 * que es suyo: el entorno, las conexiones a la base y los paquetes de país.
 *
 * Aquí no se lee el entorno del proceso ni se toca nada propio de Deno o de
 * Node (regla PO-01): el mismo arranque sirve el día que el motor se mude a un
 * servidor (donde-corre-el-sistema.md, decisión 6).
 */
import type { PaqueteDePais } from "#nucleo";
import type { Repartidor } from "./base/conexion.ts";
import { exigirConfiguracion, leerLaComunidad, type Entorno } from "./configuracion.ts";
import { crearLaComunidad } from "./comunidad/rutas.ts";
import { armarPiezas } from "./entrar.ts";
import { crearProveedorDeSupabase } from "./proveedor/supabase.ts";
import { crearVerificadorDeTurnstile } from "./proveedor/turnstile.ts";
import { puertaDelWorker } from "./rutas/puerta.ts";
import { crearManejador, type Manejador } from "./rutas/rutas.ts";

export interface OpcionesDelArranque {
  readonly entorno: Entorno;
  readonly repartidor: Repartidor;
  readonly paquetes: readonly PaqueteDePais[];
  /** La hora en milisegundos. Por omisión, el reloj del sistema. */
  readonly reloj?: () => number;
  /** Quien le hace los pedidos a Supabase Auth. Por omisión, fetch. */
  readonly pedirAlProveedor?: (pedido: Request) => Promise<Response>;
  /** Quien le hace los pedidos a Cloudflare Turnstile (siteverify). Por omisión, fetch. */
  readonly pedirAlCaptcha?: (pedido: Request) => Promise<Response>;
  /**
   * Recibe lo que falla adentro, entero, para el registro del servidor. Quien lo
   * escribe en el registro escribe solo resumenDelFallo(error): el fallo entero
   * trae lo que escribió la persona (registro.ts).
   */
  readonly anotarFallo?: (error: unknown) => void;
  /** Quien le hace los pedidos a la base del sitio, para la copia de las guías. Por omisión, fetch. */
  readonly pedirAlSitio?: (pedido: Request) => Promise<Response>;
}

/** El código del aviso que deja el arranque cuando lo de la comunidad está mal escrito: es lo que se ve en el registro. */
export const CODIGO_DE_LA_COMUNIDAD_SIN_ENTORNO = "comunidad_sin_entorno";

/** El manejador del servicio, o un error que dice qué variable revisar: sin su entorno completo no arranca. */
export function arrancarElServicio(opciones: OpcionesDelArranque): Manejador {
  const configuracion = exigirConfiguracion(opciones.entorno);
  // Lo de la comunidad es opcional y periférico: si está mal escrito, la
  // comunidad no se atiende y queda en el registro, pero el /api de los negocios
  // arranca igual.
  const comunidad = leerLaComunidad(opciones.entorno);
  // El registro escribe el código, no el mensaje (registro.ts): el código dice qué revisar.
  if (!comunidad.ok) opciones.anotarFallo?.(Object.assign(new Error(`La comunidad no se atiende. Revise su entorno:\n  - ${comunidad.error.join("\n  - ")}`), { code: CODIGO_DE_LA_COMUNIDAD_SIN_ENTORNO }));
  const deLaComunidad = comunidad.ok ? comunidad.value : null;
  const reloj = opciones.reloj ?? Date.now;
  const piezas = armarPiezas(configuracion, opciones.repartidor, reloj, opciones.paquetes, opciones.anotarFallo);
  const proveedor = crearProveedorDeSupabase({
    direccion: configuracion.cuentas.direccion,
    clavePublica: configuracion.cuentas.clavePublica,
    ...(opciones.pedirAlProveedor === undefined ? {} : { pedir: opciones.pedirAlProveedor }),
  });
  return crearManejador({
    piezas,
    proveedor,
    origen: configuracion.origen,
    // Solo lo que reenvía el Worker de Cloudflare, con su secreto: nunca otra puerta.
    puerta: puertaDelWorker(configuracion.worker.secreto),
    captcha: {
      llaveDelSitio: configuracion.captcha.llaveDelSitio,
      verificar: crearVerificadorDeTurnstile({
        secreto: configuracion.captcha.secreto,
        dominio: new URL(configuracion.origen).hostname,
        ...(opciones.pedirAlCaptcha === undefined ? {} : { pedir: opciones.pedirAlCaptcha }),
      }),
    },
    ...(opciones.anotarFallo === undefined ? {} : { anotarFallo: opciones.anotarFallo }),
    // Las páginas de la comunidad, solo si la configuración dice su país.
    ...(deLaComunidad === null ? {} : {
      comunidad: crearLaComunidad({
        repartidor: opciones.repartidor,
        firmar: piezas.firmar,
        pais: deLaComunidad.pais,
        origen: deLaComunidad.origen,
        sitio: deLaComunidad.sitio,
        reloj,
        copia: deLaComunidad.copia,
        ...(opciones.anotarFallo === undefined ? {} : { anotarFallo: opciones.anotarFallo }),
        ...(opciones.pedirAlSitio === undefined ? {} : { pedirAlSitio: opciones.pedirAlSitio }),
      }),
    }),
  });
}

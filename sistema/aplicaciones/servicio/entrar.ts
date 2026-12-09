/**
 * Cómo entra una persona, armado con las piezas del módulo de identidad: del
 * pase de Supabase a su cuenta, a sus negocios y a abrir uno con el portero.
 * Sin HTTP: las rutas, la cookie y las pantallas llegan después y llaman a esto.
 *
 * Cada pedido verifica el pase antes de tocar la base y trabaja en una sola
 * transacción, con un solo negocio (decisión 4 de identidad). El negocio no va
 * dentro del pase: llega en cada pedido y se comprueba cada vez.
 */
import { err, esUuid, ok, type PaqueteDePais, type Result, type Transaccion } from "#nucleo";
import {
  abrirNegocio,
  anotarSegundoPaso,
  cerrarSesion,
  crearFirmador,
  crearLlavero,
  leerCuenta,
  LIMITES_DE_IDENTIDAD,
  listarNegocios,
  pedirJuegoDeLlaves,
  verificarPase,
  type AfirmacionesDelPase,
  type Cuenta,
  type EsperadoDelPase,
  type Firmador,
  type Llavero,
  type NegocioAbierto,
  type PaginaDeNegocios,
  type RechazoAlAbrir,
  type RechazoDeLaCuenta,
  type RechazoDelPase,
} from "#modulos/identidad";
import { prestar, type Repartidor } from "./base/conexion.ts";
import { LIMITES_DEL_SERVICIO, type Configuracion } from "./configuracion.ts";

/** Lo que necesita entrar. En el servicio sale de armarPiezas; en las pruebas, de datos inventados. */
export interface Piezas {
  readonly repartidor: Repartidor;
  readonly llavero: Llavero;
  readonly esperado: EsperadoDelPase;
  readonly firmar: Firmador;
  /** La hora en milisegundos. */
  readonly reloj: () => number;
  readonly negociosPorPagina: number;
  /**
   * Los paquetes de país que hay, por su código (nucleo.pais). Los entrega quien
   * arranca el programa: el servicio no importa ningún país por su nombre (FR-01)
   * y elige el paquete por el país de la empresa.
   */
  readonly paquetes: ReadonlyMap<string, PaqueteDePais>;
}

/** `cursor_invalido`: el «después de» de una página no es el id de un negocio. Llega del pedido, así que se revisa. */
export type RechazoAlEntrar = RechazoDelPase | RechazoDeLaCuenta | RechazoAlAbrir | "cursor_invalido";

/**
 * Arma las piezas con la configuración del entorno y un repartidor de conexiones.
 * anotarFallo recibe lo que falla sin que nadie lo pida (renovar el juego de llaves).
 */
export function armarPiezas(
  configuracion: Configuracion, repartidor: Repartidor, reloj: () => number, paquetes: readonly PaqueteDePais[],
  anotarFallo: (error: unknown) => void = () => undefined,
): Piezas {
  const direccion = configuracion.pase.direccionDeLasLlaves;
  return {
    repartidor,
    llavero: crearLlavero({ pedir: async () => await pedirJuegoDeLlaves(direccion), reloj, anotar: anotarFallo }),
    esperado: { emisor: configuracion.pase.emisor, audiencia: configuracion.pase.audiencia, toleranciaS: LIMITES_DE_IDENTIDAD.toleranciaDelRelojDelPaseS },
    firmar: crearFirmador(configuracion.llaveDelPortero, reloj),
    reloj,
    negociosPorPagina: LIMITES_DEL_SERVICIO.negociosPorPagina,
    paquetes: paquetesPorPais(paquetes),
  };
}

/** Los paquetes por su país. Dos paquetes del mismo país son un error de quien arranca. */
export function paquetesPorPais(paquetes: readonly PaqueteDePais[]): ReadonlyMap<string, PaqueteDePais> {
  const porPais = new Map<string, PaqueteDePais>();
  for (const p of paquetes) {
    if (porPais.has(p.paisCodigo)) throw new Error(`Hay dos paquetes para el país ${p.paisCodigo}.`);
    porPais.set(p.paisCodigo, p);
  }
  return porPais;
}

const MILISEGUNDOS_POR_SEGUNDO = 1000;

async function pase(piezas: Piezas, textoDelPase: string): Promise<Result<AfirmacionesDelPase, RechazoDelPase>> {
  return await verificarPase(textoDelPase, piezas.llavero, piezas.esperado, Math.floor(piezas.reloj() / MILISEGUNDOS_POR_SEGUNDO));
}

/**
 * La cuenta del proveedor (sub) de un pase que vale, o null si no vale. Es la
 * clave con que se cuentan los códigos fallidos: es la misma en todas las
 * sesiones de una cuenta, así que renovar el pase o entrar otra vez no da
 * intentos nuevos. El código se prueba con ese mismo pase, así que la cuenta que
 * se cuenta es la que se intenta.
 */
export async function cuentaDelPase(piezas: Piezas, textoDelPase: string): Promise<string | null> {
  const verificado = await pase(piezas, textoDelPase);
  return verificado.ok ? verificado.value.cuentaDelProveedor : null;
}

export interface NegociosDeLaPersona {
  readonly cuenta: Cuenta;
  readonly pagina: PaginaDeNegocios;
}

/** «¿A qué negocio entra?»: la cuenta del pase y una página de sus negocios, con su nombre. */
export async function negociosDeLaPersona(piezas: Piezas, textoDelPase: string, despues: string | null): Promise<Result<NegociosDeLaPersona, RechazoAlEntrar>> {
  if (despues !== null && !esUuid(despues)) return err("cursor_invalido");
  const verificado = await pase(piezas, textoDelPase);
  if (!verificado.ok) return err(verificado.error);
  return await prestar(piezas.repartidor, async (t) => {
    const cuenta = await leerCuenta(t, piezas.firmar, verificado.value);
    if (!cuenta.ok) return err(cuenta.error);
    const pagina = await listarNegocios(t, piezas.firmar, cuenta.value.id, { despues, porPagina: piezas.negociosPorPagina });
    return ok({ cuenta: cuenta.value, pagina });
  });
}

/**
 * Trabaja en un negocio: verifica el pase, lee la cuenta, abre el negocio con el
 * portero y le da la transacción a `trabajo`. Si el portero dice que no, no se
 * llama a `trabajo` y la transacción se deshace.
 */
export async function trabajarEnNegocio<R>(
  piezas: Piezas,
  textoDelPase: string,
  tenant: string,
  trabajo: (t: Transaccion, negocio: NegocioAbierto) => Promise<R>,
): Promise<Result<R, RechazoAlEntrar>> {
  const verificado = await pase(piezas, textoDelPase);
  if (!verificado.ok) return err(verificado.error);
  return await prestar(piezas.repartidor, async (t): Promise<Result<R, RechazoAlEntrar>> => {
    const cuenta = await leerCuenta(t, piezas.firmar, verificado.value);
    if (!cuenta.ok) return err(cuenta.error);
    const abierto = await abrirNegocio(t, piezas.firmar, { cuenta: cuenta.value.id, tenant, nivel: verificado.value.nivel });
    if (!abierto.ok) return err(abierto.error);
    return ok(await trabajo(t, abierto.value));
  });
}

/**
 * La cuenta del pase tiene una app de códigos confirmada: se anota en la base
 * (identidad.anotar_segundo_paso), y desde ahí el portero no le abre ningún
 * negocio con un solo paso, sea cual sea su rol (decisión del fundador del
 * 28-nov-2026, fase 1). El pase lo acaba de dar el proveedor, pero igual se
 * verifica: de él sale la cuenta que se anota. Si no vale, no se anota nada.
 * Anotar otra vez no cambia nada. Si la base falla, el error sigue: la entrada no
 * se da por buena sin la anotación.
 */
export async function anotarLaApp(piezas: Piezas, textoDelPase: string): Promise<void> {
  const verificado = await pase(piezas, textoDelPase);
  if (!verificado.ok) return;
  await prestar(piezas.repartidor, async (t) => {
    await anotarSegundoPaso(t, piezas.firmar, verificado.value);
  });
}

/**
 * Salir de verdad: si el pase todavía vale, anota su sesión como cerrada, y desde
 * ahí ningún pedido con ese pase entra aunque alguien lo haya copiado (decisión 5
 * de identidad). Un pase que ya no vale no se anota: tampoco entra.
 */
export async function cerrarLaSesion(piezas: Piezas, textoDelPase: string): Promise<void> {
  const verificado = await pase(piezas, textoDelPase);
  if (!verificado.ok) return;
  await prestar(piezas.repartidor, async (t) => {
    await cerrarSesion(t, piezas.firmar, verificado.value);
  });
}

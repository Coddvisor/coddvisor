/**
 * «Abra su negocio», armado con las piezas de identidad y de configuración:
 * registrar la cuenta que vuelve del alta, decir qué se puede elegir, revisar el
 * RUC con el paquete del país y abrir el negocio con su primera empresa, su
 * primer local, su rubro y, si eligió uno que lo permite, lo que escribió en
 * «¿A qué se dedica?», en una sola transacción. Sin HTTP: las rutas llaman a
 * esto.
 *
 * El país llega en el pedido y elige su paquete entre los que le dio a Piezas
 * quien arrancó el programa: aquí no se nombra ningún país (03-nada-fijo y la
 * regla FR-01). Si la pantalla no lo dice y hay un solo paquete, las opciones
 * responden con ese país: la pantalla no lo deduce de su idioma.
 *
 * Repetir el envío no duplica nada: todos los identificadores salen de la
 * cuenta y de la operación que la pantalla creó una vez, así que el mismo envío
 * llega con los mismos, y la puerta de la base, con los mismos datos, no hace
 * nada la segunda vez.
 */
import { err, esUuidV7, ok, type Result, type RechazoDelIdentificadorTributario } from "#nucleo";
import { LIMITES_DE_CONFIGURACION, listarRegimenes, listarRubros, type RubroParaElegir } from "#modulos/configuracion";
import { abrirNegocioNuevo, anotarAvisoDePrivacidad, detallarRubro, gastarCupos, leerCuenta, permitirAlta, registrarCuenta, verificarPase, type IdsDelNegocioNuevo, type RechazoAlAbrirUnNegocio, type UsoDeCupo } from "#modulos/identidad";
import { prestar } from "./base/conexion.ts";
import { LIMITES_DEL_SERVICIO } from "./configuracion.ts";
import type { Piezas, RechazoAlEntrar } from "./entrar.ts";
import { horaDeUuid7, nuevoUuid7, uuid7Derivado } from "./identificadores.ts";

const MILISEGUNDOS_POR_SEGUNDO = 1000;

/** Lo que la persona contestó en las cuatro pantallas, tal como llega del pedido. */
export interface PedidoDeAbrir {
  /** El UUID versión 7 que la pantalla creó una vez para este negocio. */
  readonly operacion: string;
  readonly pais: string;
  /** El RUC como lo escribió, o null si todavía no tiene. */
  readonly ruc: string | null;
  /** null: sin régimen elegido («No estoy seguro»), o sin RUC. */
  readonly regimen: string | null;
  readonly rubro: string;
  /**
   * Lo que escribió en «¿A qué se dedica?», tal como llega. Solo vale con un
   * rubro que lo permite; null si no escribió nada o el campo no se mostró.
   */
  readonly detalle: string | null;
  /** El nombre de su primer local. Es también el del negocio. */
  readonly local: string;
  /** Su distrito, o null si no lo dijo. */
  readonly localidad: string | null;
}

/** Por qué no se abrió el negocio. */
export type RechazoAlAbrirElNegocio =
  | { readonly tipo: "sesion"; readonly rechazo: RechazoAlEntrar }
  | { readonly tipo: "ruc"; readonly motivo: RechazoDelIdentificadorTributario }
  /**
   * Un país sin paquete, un rubro que no se ofrece en ese país con o sin número
   * tributario, un régimen que no está en el catálogo, un nombre que falta o
   * sobra, o un texto de «¿A qué se dedica?» de otro largo o para un rubro que no
   * lo permite.
   */
  | { readonly tipo: "pedido" }
  | { readonly tipo: "negocio"; readonly rechazo: RechazoAlAbrirUnNegocio };

const sesion = (rechazo: RechazoAlEntrar): RechazoAlAbrirElNegocio => ({ tipo: "sesion", rechazo });
const PEDIDO: RechazoAlAbrirElNegocio = { tipo: "pedido" };

async function paseDe(piezas: Piezas, textoDelPase: string) {
  return await verificarPase(textoDelPase, piezas.llavero, piezas.esperado, Math.floor(piezas.reloj() / MILISEGUNDOS_POR_SEGUNDO));
}

/**
 * El carácter nulo: un texto de Postgres no lo puede guardar, y la base
 * respondería con un error suyo (un 500) en vez de un pedido que no se entiende.
 */
const CARACTER_NULO = "\u0000";

/**
 * Un texto de la persona, sin espacios alrededor. null si viene vacío; undefined
 * si es más largo que el tope o trae el carácter nulo.
 */
function limpio(texto: string | null, tope: number): string | null | undefined {
  if (texto?.includes(CARACTER_NULO) === true) return undefined;
  const t = texto?.trim() ?? "";
  if (t === "") return null;
  return t.length > tope ? undefined : t;
}

// ---------------------------------------------------------------------------
// La cuenta que vuelve del alta
// ---------------------------------------------------------------------------

export interface DatosDelAlta {
  readonly proveedorCuentaId: string;
  readonly correo: string;
  readonly nombre: string;
  /**
   * El aviso de privacidad que mostró «Abra su negocio con Google», ya revisado
   * contra los publicados (aviso.ts). null si la página no dijo uno conocido.
   */
  readonly aviso: string | null;
}

/**
 * Anota el permiso de alta del correo de Google con que la persona tocó «Abra
 * su negocio»: sin él, el gancho de Supabase Auth no deja crear la cuenta
 * (decisión 8 bis). Vale LIMITES_DEL_SERVICIO.duracionDelPermisoDeAltaS, lo
 * mismo que el ida y vuelta con Google.
 *
 * Antes gasta sus cupos compartidos (por IP y de todo el sistema), en la misma
 * transacción: si alguno llegó a su tope, no anota nada y responde false.
 */
export async function permitirLaAlta(piezas: Piezas, correo: string, cupos: readonly UsoDeCupo[]): Promise<boolean> {
  return await prestar(piezas.repartidor, async (t) => {
    if (!(await gastarCupos(t, piezas.firmar, cupos))) return false;
    await permitirAlta(t, piezas.firmar, { permiso: nuevoUuid7(piezas.reloj), correo, duracionS: LIMITES_DEL_SERVICIO.duracionDelPermisoDeAltaS });
    return true;
  });
}

/**
 * Registra en Coddvisor la cuenta que el proveedor acaba de crear y, en la
 * misma transacción, el aviso de privacidad que le mostró la página, si se
 * sabe. La base lo anota solo si la cuenta nació en esta transacción: la de
 * quien vuelve a pasar por el alta queda como estaba. Se puede repetir.
 */
export async function registrarLaCuentaNueva(piezas: Piezas, { aviso, ...alta }: DatosDelAlta): Promise<string> {
  return await prestar(piezas.repartidor, async (t) => {
    const cuenta = await registrarCuenta(t, piezas.firmar, { cuenta: nuevoUuid7(piezas.reloj), ...alta });
    if (aviso !== null) await anotarAvisoDePrivacidad(t, piezas.firmar, { cuenta, avisoVersion: aviso });
    return cuenta;
  });
}

// ---------------------------------------------------------------------------
// Qué se puede elegir y el RUC
// ---------------------------------------------------------------------------

export interface OpcionesParaAbrir {
  /** El país de estas opciones: el pedido, o el único paquete que hay. */
  readonly pais: string;
  /** Los rubros que se ofrecen a una empresa con número tributario, en su orden. */
  readonly rubros: readonly RubroParaElegir[];
  /** Los que se ofrecen a una que todavía no lo tiene, en su orden. */
  readonly rubrosSinIdentificador: readonly RubroParaElegir[];
  /** Vacío si el país no tiene paquete o no tiene regímenes. */
  readonly regimenes: readonly string[];
}

/** El país del pedido, o el único paquete que hay si el pedido no lo dice. null si no se sabe cuál. */
function paisDe(piezas: Piezas, pedido: string): string | null {
  if (pedido !== "") return piezas.paquetes.has(pedido) ? pedido : null;
  const [unico, ...otros] = [...piezas.paquetes.keys()];
  return unico !== undefined && otros.length === 0 ? unico : null;
}

/**
 * Los rubros y los regímenes de un país que hoy se pueden elegir. Los rubros van
 * en dos listas, con y sin número tributario, cada una en el orden que el país
 * tiene para ella: la pantalla muestra la que toca según lo que contestó en la
 * primera pregunta. Pide una sesión que valga. Con `pais` vacío, el del único
 * paquete; si hubiera más de uno, la pantalla tendrá que preguntarlo.
 */
export async function opcionesParaAbrir(piezas: Piezas, textoDelPase: string, pedido: string): Promise<Result<OpcionesParaAbrir, RechazoAlAbrirElNegocio>> {
  const pais = paisDe(piezas, pedido);
  if (pais === null) return err(PEDIDO);
  const verificado = await paseDe(piezas, textoDelPase);
  if (!verificado.ok) return err(sesion(verificado.error));
  return await prestar(piezas.repartidor, async (t) => {
    const cuenta = await leerCuenta(t, piezas.firmar, verificado.value);
    if (!cuenta.ok) return err(sesion(cuenta.error));
    return ok({
      pais,
      rubros: await listarRubros(t, pais, true),
      rubrosSinIdentificador: await listarRubros(t, pais, false),
      regimenes: await listarRegimenes(t, pais),
    });
  });
}

/** Revisa un RUC con el paquete del país, sin tocar la base: la pantalla lo pide al pasar de la primera pregunta. */
export async function revisarElRuc(piezas: Piezas, textoDelPase: string, pais: string, ruc: string): Promise<Result<string, RechazoAlAbrirElNegocio>> {
  const paquete = piezas.paquetes.get(pais);
  if (paquete === undefined) return err(PEDIDO);
  const verificado = await paseDe(piezas, textoDelPase);
  if (!verificado.ok) return err(sesion(verificado.error));
  const revisado = paquete.revisarIdentificadorTributario(ruc);
  return revisado.ok ? ok(revisado.value) : err({ tipo: "ruc", motivo: revisado.error });
}

// ---------------------------------------------------------------------------
// Abrir el negocio
// ---------------------------------------------------------------------------

/**
 * Si la hora de la operación es creíble. Esa hora pasa a todos los ids del
 * negocio nuevo (uuid7Derivado la copia): sin esto, el navegador elegiría en qué
 * fecha nacen sus filas y dónde caen en los índices y en el orden por id.
 */
function horaCreible(piezas: Piezas, operacion: string): boolean {
  const diferencia = horaDeUuid7(operacion) - piezas.reloj();
  return diferencia <= LIMITES_DEL_SERVICIO.adelantoMaximoDeUnaOperacionMs && -diferencia <= LIMITES_DEL_SERVICIO.edadMaximaDeUnaOperacionMs;
}

/** Los identificadores de todo lo que nace, derivados de la cuenta y de la operación: el mismo envío da los mismos. */
async function idsDe(cuenta: string, operacion: string): Promise<IdsDelNegocioNuevo> {
  const de = async (etiqueta: string): Promise<string> => await uuid7Derivado(operacion, cuenta, etiqueta);
  return {
    tenant: await de("negocio"),
    membresia: await de("membresia"),
    asignacion: await de("asignacion"),
    membresiaAutomatica: await de("membresia_automatica"),
    asignacionAutomatica: await de("asignacion_automatica"),
    empresa: await de("empresa"),
    establecimiento: await de("establecimiento"),
    rubroElegido: await de("rubro_elegido"),
    detalleDelRubro: await de("detalle_del_rubro"),
  };
}

/**
 * Lo que escribió en «¿A qué se dedica?», sin espacios alrededor. null si no
 * escribió nada; undefined si no tiene el largo que acepta la base. Se cuenta
 * como la base (char_length): por caracteres, no por unidades de UTF-16.
 */
function detalleLimpio(texto: string | null): string | null | undefined {
  const t = limpio(texto, LIMITES_DEL_SERVICIO.largoMaximoDeUnNombre);
  if (t === null || t === undefined) return t;
  const largo = [...t].length;
  const L = LIMITES_DE_CONFIGURACION;
  return largo >= L.largoMinimoDelDetalleDelRubro && largo <= L.largoMaximoDelDetalleDelRubro ? t : undefined;
}

/**
 * Abre el negocio de la persona de la sesión. Devuelve su id, para entrar a su
 * inicio. Lo que se puede revisar sin la base se revisa antes: el país, la hora
 * de la operación, el RUC, los nombres y el largo de lo que escribió en «¿A qué
 * se dedica?». El rubro y el régimen se revisan contra sus catálogos dentro de
 * la misma transacción que abre el negocio: el rubro tiene que ser de los que se
 * ofrecen en ese país con o sin número tributario, según venga el RUC, y solo
 * lleva texto si lo permite. Si lo permite, la puerta del texto se llama siempre,
 * en esa misma transacción y después de abrir el negocio, con el texto o sin él:
 * repetir la operación sin texto cuando la de antes lo tenía, o con texto cuando
 * no lo tenía, es otra operación (409), como con otro rubro. Si no se puede, no
 * se abre nada.
 */
export async function abrirElNegocio(piezas: Piezas, textoDelPase: string, pedido: PedidoDeAbrir): Promise<Result<string, RechazoAlAbrirElNegocio>> {
  const paquete = piezas.paquetes.get(pedido.pais);
  if (paquete === undefined || !esUuidV7(pedido.operacion) || !horaCreible(piezas, pedido.operacion)) return err(PEDIDO);

  const nombre = limpio(pedido.local, LIMITES_DEL_SERVICIO.largoMaximoDeUnNombre);
  const localidad = limpio(pedido.localidad, LIMITES_DEL_SERVICIO.largoMaximoDeUnNombre);
  const detalle = detalleLimpio(pedido.detalle);
  if (nombre === null || nombre === undefined || localidad === undefined || detalle === undefined) return err(PEDIDO);

  let identificador: string | null = null;
  if (pedido.ruc !== null) {
    const revisado = paquete.revisarIdentificadorTributario(pedido.ruc);
    if (!revisado.ok) return err({ tipo: "ruc", motivo: revisado.error });
    identificador = revisado.value;
  }
  // Sin número tributario no hay régimen tributario.
  if (identificador === null && pedido.regimen !== null) return err(PEDIDO);

  const verificado = await paseDe(piezas, textoDelPase);
  if (!verificado.ok) return err(sesion(verificado.error));

  return await prestar(piezas.repartidor, async (t): Promise<Result<string, RechazoAlAbrirElNegocio>> => {
    const cuenta = await leerCuenta(t, piezas.firmar, verificado.value);
    if (!cuenta.ok) return err(sesion(cuenta.error));
    const ofrecidos = await listarRubros(t, paquete.paisCodigo, identificador !== null);
    const elegido = ofrecidos.find((r) => r.codigo === pedido.rubro);
    // Si el rubro permite texto lo dice la base, en la puerta del detalle: así
    // una repetición exacta sigue valiendo aunque el catálogo cambie entre medio.
    if (elegido === undefined) return err(PEDIDO);
    if (pedido.regimen !== null && !(await listarRegimenes(t, paquete.paisCodigo)).includes(pedido.regimen)) return err(PEDIDO);

    const ids = await idsDe(cuenta.value.id, pedido.operacion);
    const abierto = await abrirNegocioNuevo(t, piezas.firmar, {
      ids,
      cuenta: cuenta.value.id,
      nombre,
      paisCodigo: paquete.paisCodigo,
      identificadorTributario: identificador,
      regimenCodigo: pedido.regimen,
      localidad,
      rubroCodigo: pedido.rubro,
    });
    if (!abierto.ok) return err({ tipo: "negocio", rechazo: abierto.error });

    // Siempre, con el texto o con null si no escribió nada, sea cual sea el
    // rubro: sin texto la puerta no anota nada, pero dice si la operación de
    // antes sí lo tenía; con texto, dice si el rubro lo permite.
    const anotado = await detallarRubro(t, piezas.firmar, {
      tenant: ids.tenant, membresia: ids.membresia, detalle: ids.detalleDelRubro, rubroElegido: ids.rubroElegido, texto: detalle,
    });
    if (anotado.ok) return ok(abierto.value);
    // El mismo envío con otro texto, con texto si antes no lo tenía o sin texto
    // si antes lo tenía: como repetirlo con otras respuestas (409). Un texto en
    // un rubro que no lo permite es un pedido que no se entiende (400). En los
    // dos casos la transacción se deshace entera: el negocio tampoco se abre.
    return err(anotado.error === "ya_usado" ? { tipo: "negocio", rechazo: "ya_usado" } : PEDIDO);
  });
}

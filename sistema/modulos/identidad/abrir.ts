/**
 * Abrir un negocio y registrar la cuenta de quien lo abre: las puertas de
 * identidad que usa «Abra su negocio» (propuesta de identidad, decisiones 8 bis
 * y 10), y la que anota lo que escribió en «¿A qué se dedica?» al elegir «Otro»
 * (decisión del fundador del 28-nov-2026). Cada una firma lo mismo que su
 * puerta, en el mismo orden, y manda la firma como parámetro (SV-01).
 *
 * El número tributario ya llega revisado por el paquete del país: este módulo
 * no conoce ningún país.
 */
import { err, ok, type Result, type Transaccion } from "#nucleo";
import { campoEntero, campoTexto, campoTextoOpcional, campoUuid, type Firmador } from "./firma/mensaje.ts";
import { LIMITES } from "./limites.ts";

export interface CuentaNueva {
  /** El id que el servicio le da en Coddvisor, si nace ahora. Si ya existía, la puerta devuelve el suyo. */
  readonly cuenta: string;
  /** El id que le dio el proveedor de cuentas (el «sub» del pase). */
  readonly proveedorCuentaId: string;
  readonly correo: string;
  readonly nombre: string;
}

/**
 * identidad.registrar_cuenta: la cuenta de quien ya probó su correo con el
 * proveedor. Se puede repetir: con el mismo id del proveedor devuelve la misma.
 */
export async function registrarCuenta(t: Transaccion, firmar: Firmador, c: CuentaNueva): Promise<string> {
  const f = await firmar("identidad_registrar_cuenta", [campoUuid(c.cuenta), campoUuid(c.proveedorCuentaId), campoTexto(c.correo), campoTexto(c.nombre)]);
  const [fila] = await t.consultar(
    "select identidad.registrar_cuenta($1, $2, $3, $4, $5, $6, $7)::text as cuenta_id",
    [c.cuenta, c.proveedorCuentaId, c.correo, c.nombre, f.venceS, f.numero, f.firma],
  );
  const id = fila?.["cuenta_id"];
  if (typeof id !== "string") throw new TypeError("La base devolvió la cuenta sin la forma esperada.");
  return id;
}

export interface AvisoDeLaCuenta {
  /** El id de la cuenta en Coddvisor: el que devolvió registrarCuenta en esta misma transacción. */
  readonly cuenta: string;
  /** El aviso de privacidad que se le mostró al crearla: su catálogo y su versión, como «es-PE/2026-11-29» (con «.2» si cambió más de una vez ese día). */
  readonly avisoVersion: string;
}

/**
 * identidad.anotar_aviso_de_privacidad: anota en la cuenta qué aviso de
 * privacidad se le mostró al crearla. Va en la misma transacción que
 * registrarCuenta: la base anota solo si la cuenta nació en esa transacción y
 * todavía no tiene versión. Se puede repetir; con una cuenta que ya existía no
 * anota nada.
 */
export async function anotarAvisoDePrivacidad(t: Transaccion, firmar: Firmador, a: AvisoDeLaCuenta): Promise<void> {
  const f = await firmar("identidad_anotar_aviso_de_privacidad", [campoUuid(a.cuenta), campoTexto(a.avisoVersion)]);
  await t.consultar(
    "select identidad.anotar_aviso_de_privacidad($1, $2, $3, $4, $5)",
    [a.cuenta, a.avisoVersion, f.venceS, f.numero, f.firma],
  );
}

export interface PermisoDeAlta {
  /** El id del permiso (UUID v7): repetir el mismo no anota otro. */
  readonly permiso: string;
  /** El correo de Google con que la persona dice que abrirá su negocio. La base guarda solo su huella. */
  readonly correo: string;
  /** Cuánto vale el permiso, en segundos. */
  readonly duracionS: number;
}

/**
 * identidad.permitir_alta: anota que alguien tocó «Abra su negocio» con este
 * correo. El gancho de Supabase Auth que corre antes de crear una cuenta
 * (ganchos.antes_de_crear_cuenta) deja crear una cuenta con Google solo si su
 * correo tiene un permiso vigente (decisión 8 bis). Se puede repetir.
 */
export async function permitirAlta(t: Transaccion, firmar: Firmador, p: PermisoDeAlta): Promise<void> {
  const f = await firmar("identidad_permitir_alta", [campoUuid(p.permiso), campoTexto(p.correo), campoEntero(p.duracionS)]);
  await t.consultar(
    "select identidad.permitir_alta($1, $2, $3, $4, $5, $6)",
    [p.permiso, p.correo, p.duracionS, f.venceS, f.numero, f.firma],
  );
}

/** Los identificadores de todo lo que nace al abrir un negocio. El servicio los hace repetibles. */
export interface IdsDelNegocioNuevo {
  readonly tenant: string;
  readonly membresia: string;
  readonly asignacion: string;
  readonly membresiaAutomatica: string;
  readonly asignacionAutomatica: string;
  readonly empresa: string;
  readonly establecimiento: string;
  readonly rubroElegido: string;
  /** El de lo que escribió en «¿A qué se dedica?», si eligió un rubro que lo permite y escribió algo. */
  readonly detalleDelRubro: string;
}

export interface NegocioNuevo {
  readonly ids: IdsDelNegocioNuevo;
  readonly cuenta: string;
  /** El nombre del primer local, que es también el del negocio y el de su empresa. */
  readonly nombre: string;
  readonly paisCodigo: string;
  /** Ya revisado por el paquete del país. null si todavía no lo tiene. */
  readonly identificadorTributario: string | null;
  /** null: sin régimen elegido. */
  readonly regimenCodigo: string | null;
  readonly localidad: string | null;
  readonly rubroCodigo: string;
}

/**
 * Por qué no se abrió. `ya_usado`: esos identificadores ya son de otro negocio, de
 * otra cuenta o de otros datos. `cuenta_desconocida`: la cuenta no existe o no
 * está activa. `pais_incompleto` y `regimen_no_vigente`: el país o el régimen no
 * sirven hoy. `demasiados_negocios`: la cuenta ya abrió su tope de negocios en
 * las últimas 24 horas (LIMITES.maximoDeNegociosNuevosPorDia). Los demás
 * errores de la base se lanzan.
 */
export type RechazoAlAbrirUnNegocio = "ya_usado" | "cuenta_desconocida" | "pais_incompleto" | "regimen_no_vigente" | "demasiados_negocios";

// Los códigos de identidad.abrir_negocio (migración 20261126231300).
const RECHAZOS: ReadonlyMap<string, RechazoAlAbrirUnNegocio> = new Map([
  ["CV209", "ya_usado"],
  ["CV206", "ya_usado"],
  ["CV203", "cuenta_desconocida"],
  ["CV218", "pais_incompleto"],
  ["CV219", "regimen_no_vigente"],
  ["CV220", "demasiados_negocios"],
]);

const codigoDe = (error: unknown): string | null =>
  typeof error === "object" && error !== null && "code" in error && typeof error.code === "string" ? error.code : null;

/**
 * identidad.abrir_negocio: el negocio, su dueño, su primera empresa, su primer
 * local y su rubro, en la transacción de quien llama. Si responde que no, la
 * transacción ya no sirve: quien llama no sigue y la conexión la deshace.
 */
export async function abrirNegocioNuevo(t: Transaccion, firmar: Firmador, n: NegocioNuevo): Promise<Result<string, RechazoAlAbrirUnNegocio>> {
  const { ids } = n;
  const f = await firmar("identidad_abrir_negocio", [
    campoUuid(ids.tenant), campoTexto(n.nombre), campoUuid(n.cuenta),
    campoUuid(ids.membresia), campoUuid(ids.asignacion),
    campoUuid(ids.membresiaAutomatica), campoUuid(ids.asignacionAutomatica),
    campoTexto(LIMITES.celdaDeLosNegociosNuevos),
    campoUuid(ids.empresa), campoTexto(n.paisCodigo),
    campoTextoOpcional(n.identificadorTributario), campoTextoOpcional(n.regimenCodigo),
    campoUuid(ids.establecimiento), campoTextoOpcional(n.localidad),
    campoUuid(ids.rubroElegido), campoTexto(n.rubroCodigo),
  ]);
  try {
    await t.consultar(
      "select identidad.abrir_negocio($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19)",
      [ids.tenant, n.nombre, n.cuenta, ids.membresia, ids.asignacion, ids.membresiaAutomatica, ids.asignacionAutomatica, LIMITES.celdaDeLosNegociosNuevos,
        ids.empresa, n.paisCodigo, n.identificadorTributario, n.regimenCodigo, ids.establecimiento, n.localidad, ids.rubroElegido, n.rubroCodigo,
        f.venceS, f.numero, f.firma],
    );
  } catch (error) {
    const rechazo = RECHAZOS.get(codigoDe(error) ?? "");
    if (rechazo === undefined) throw error;
    return err(rechazo);
  }
  return ok(ids.tenant);
}

/** Lo que la persona escribió al elegir un rubro que lo permite, para la elección que hizo al abrir su negocio. */
export interface DetalleDelRubro {
  readonly tenant: string;
  /** La membresía que eligió el rubro: la del dueño que acaba de abrir el negocio. */
  readonly membresia: string;
  /** El id del detalle (UUID v7): repetir el mismo no anexa otro. */
  readonly detalle: string;
  readonly rubroElegido: string;
  /**
   * Ya sin espacios alrededor y con su largo revisado por quien llama: la base lo
   * vuelve a exigir. null si no escribió nada: la puerta no anota nada, pero
   * revisa que la elección no tenga ya un texto. Nunca vacío.
   */
  readonly texto: string | null;
}

/**
 * Por qué no se anotó. `ya_usado`: ese id ya es de otro texto o de otra
 * elección; la elección ya tiene el suyo (con texto o sin él); o la elección no
 * se hizo en esta transacción, así que un texto nuevo ya no le corresponde.
 * `detalle_no_permitido`: el rubro elegido no deja escribir a qué se dedica.
 * `rubro_ajeno`: la elección no es de ese negocio o no la hizo esa membresía.
 * Los demás errores de la base se lanzan.
 */
export type RechazoAlDetallarElRubro = "ya_usado" | "detalle_no_permitido" | "rubro_ajeno";

// Los códigos de identidad.detallar_rubro (migración 20261128231000).
const RECHAZOS_DEL_DETALLE: ReadonlyMap<string, RechazoAlDetallarElRubro> = new Map([
  ["CV209", "ya_usado"],
  ["CV222", "detalle_no_permitido"],
  ["CV223", "rubro_ajeno"],
]);

/**
 * identidad.detallar_rubro: anexa lo que la persona escribió en «¿A qué se
 * dedica?», en la transacción de quien llama. Va después de abrirNegocioNuevo y
 * en su misma transacción, siempre que el rubro elegido lo permite, con el texto
 * o sin él: así repetir la operación no le suma un texto al negocio ni olvida el
 * que tenía. abrirNegocioNuevo cierra el negocio que abrió: la puerta lo vuelve
 * a abrir solo mientras anexa. Si responde que no, la transacción ya no sirve.
 */
export async function detallarRubro(t: Transaccion, firmar: Firmador, d: DetalleDelRubro): Promise<Result<string, RechazoAlDetallarElRubro>> {
  const f = await firmar("identidad_detallar_rubro", [
    campoUuid(d.tenant), campoUuid(d.membresia), campoUuid(d.detalle), campoUuid(d.rubroElegido), campoTextoOpcional(d.texto),
  ]);
  try {
    await t.consultar(
      "select identidad.detallar_rubro($1, $2, $3, $4, $5, $6, $7, $8)",
      [d.tenant, d.membresia, d.detalle, d.rubroElegido, d.texto, f.venceS, f.numero, f.firma],
    );
  } catch (error) {
    const rechazo = RECHAZOS_DEL_DETALLE.get(codigoDe(error) ?? "");
    if (rechazo === undefined) throw error;
    return err(rechazo);
  }
  return ok(d.detalle);
}

// Un medio de cobro y lo que no se le puede hacer (RF-CAJ-01). Ningún medio se
// nombra aquí: lo que distingue al efectivo es un dato suyo, `siempreEsta`.
import { err, ok, type Result } from "@coddvisor/nucleo";

/** Dónde cae el dinero. Solo lo que cae en la caja suma a su efectivo. */
export type Destino = "caja" | "cuenta" | "aplicativo";

export interface MedioDeCobro {
  readonly id: string;
  readonly nombre: string;
  readonly destino: Destino;
  /** Su lugar al cobrar: primero el menor. */
  readonly orden: number;
  /** activo, prendido; inactivo, apagado; eliminado, nunca se usó y ya no se muestra (BD-18). */
  readonly estado: "activo" | "inactivo" | "eliminado";
  /** No se apaga, no se elimina y no cambia dónde cae su dinero. */
  readonly siempreEsta: boolean;
}

// Los espacios y lo que una persona no ve: controles, marcas de dirección,
// uniones y rellenos. Va con sus rangos escritos porque la base tiene una
// función gemela (tesoreria.nombre_comparable), y las dos tienen que dar lo
// mismo: lo prueba nombre-en-la-base.test.ts.
const INVISIBLE =
  "\\s\\u0001-\\u001f\\u007f-\\u009f\\u00ad\\u061c\\u115f\\u1160\\u17b4\\u17b5\\u180b-\\u180f" +
  "\\u200b-\\u200f\\u202a-\\u202e\\u2060-\\u206f\\u3164\\ufe00-\\ufe0f\\ufeff\\uffa0\\u{e0000}-\\u{e0fff}";
// Las tildes, sueltas tras normalizar. También la de la ñ: «Peña» y «Pena» son
// el mismo nombre, porque en una lista corta se confunden.
const TILDES = "\\u0300-\\u036f";

const NO_DISTINGUE = new RegExp(`[${INVISIBLE}${TILDES}]`, "gu");
const A_LOS_LADOS = new RegExp(`^[${INVISIBLE}]+|[${INVISIBLE}]+$`, "gu");

/** El nombre sin mayúsculas, tildes ni espacios. Es para comparar, nunca para mostrar. */
export function nombreComparable(nombre: string): string {
  // La sigma griega tiene dos minúsculas según su lugar en la palabra, y solo
  // JavaScript lo mira: con una sola, la base da lo mismo.
  return nombre.normalize("NFD").replace(NO_DISTINGUE, "").toLowerCase().replaceAll("ς", "σ");
}

/**
 * El nombre listo para guardar, o por qué no sirve. Un medio apagado sigue
 * ocupando el suyo; uno eliminado lo deja libre. Al renombrar, `propio` es el id
 * del medio, para que no choque consigo mismo.
 */
export function revisarNombre(
  medios: readonly MedioDeCobro[],
  nombre: string,
  propio?: string,
): Result<string, "nombre_vacio" | "nombre_repetido"> {
  const comparable = nombreComparable(nombre);
  if (comparable === "") return err("nombre_vacio");
  const repetido = medios.some(
    (m) => m.id !== propio && m.estado !== "eliminado" && nombreComparable(m.nombre) === comparable,
  );
  return repetido ? err("nombre_repetido") : ok(nombre.normalize("NFC").replace(A_LOS_LADOS, ""));
}

export function revisarApagar(medio: MedioDeCobro): Result<void, "siempre_esta"> {
  return medio.siempreEsta ? err("siempre_esta") : ok(undefined);
}

/** Dejarlo donde ya cae no es moverlo. */
export function revisarMover(medio: MedioDeCobro, destino: Destino): Result<void, "siempre_esta"> {
  return medio.siempreEsta && destino !== medio.destino ? err("siempre_esta") : ok(undefined);
}

/** Uno que ya se usó no se elimina: quien llama ofrece apagarlo. */
export function revisarEliminar(
  medio: MedioDeCobro,
  yaSeUso: boolean,
): Result<void, "siempre_esta" | "ya_se_uso"> {
  if (medio.siempreEsta) return err("siempre_esta");
  return yaSeUso ? err("ya_se_uso") : ok(undefined);
}

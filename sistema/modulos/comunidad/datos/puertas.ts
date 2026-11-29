/**
 * Las puertas de la comunidad que usa la lectura, firmadas como el servicio
 * (comunidad-etapa-2.md, secciones 2 y 7): el caso de lo sin firma y la tanda.
 *
 * Promete:
 *   - el caso de las publicaciones sin firma pedidas, solo lo que se puede
 *     mostrar, por comunidad.caso_de (lee lo reservado con su escalón fijo);
 *   - sacar una sola cosa de la tanda por llamada.
 * Asume: cada campo se firma en el orden que espera la base (una prueba lo
 * exige). Sacar la tanda va sola en su transacción (CV324): quien llama le da
 * una propia, nunca la del pedido.
 */
import type { Transaccion } from "#nucleo";
import { campoUuid, type Firmador } from "#modulos/identidad";
import { LIMITES_DE_LA_COMUNIDAD } from "../limites.ts";
import { booleano, entero, texto, textoONulo } from "./filas.ts";

/** Lo que se puede mostrar del caso de una publicación sin firma: su escalón fijo, si alcanza. */
export interface Caso {
  readonly rubro: string | null;
  readonly rubroAmplio: string | null;
  readonly region: string | null;
  readonly tamano: string | null;
}


/** El caso de cada publicación sin firma pedida. La que no tiene caso, o no alcanza, no aparece. */
export async function casos(t: Transaccion, firmar: Firmador, aportes: readonly string[]): Promise<ReadonlyMap<string, Caso>> {
  const unicos = [...new Set(aportes)];
  const resultado = new Map<string, Caso>();
  for (let desde = 0; desde < unicos.length; desde += LIMITES_DE_LA_COMUNIDAD.casosPorLlamada) {
    const parte = unicos.slice(desde, desde + LIMITES_DE_LA_COMUNIDAD.casosPorLlamada);
    const f = await firmar("comunidad_caso_de", parte.map(campoUuid));
    const filas = await t.consultar(`
  select c.aporte_id::text as aporte_id, c.rubro_codigo, c.rubro_amplio_codigo, c.region_codigo, c.tamano_codigo
  from comunidad.caso_de($1::uuid[], $2, $3, $4) c`, [parte, f.venceS, f.numero, f.firma]);
    for (const fila of filas) {
      resultado.set(texto(fila, "aporte_id"), {
        rubro: textoONulo(fila, "rubro_codigo"),
        rubroAmplio: textoONulo(fila, "rubro_amplio_codigo"),
        region: textoONulo(fila, "region_codigo"),
        tamano: textoONulo(fila, "tamano_codigo"),
      });
    }
  }
  return resultado;
}

/** Cómo se presenta un perfil: su nombre, su rol y lo de su negocio que comparten al menos el mínimo de perfiles. */
export interface Presentacion {
  /** false si el perfil se archivó o se olvidó: entonces no trae nada más. */
  readonly enLaComunidad: boolean;
  readonly nombre: string | null;
  readonly rol: string | null;
  readonly rubro: string | null;
  readonly rubroAmplio: string | null;
  readonly region: string | null;
  readonly tamano: string | null;
}

/**
 * Cómo se presenta cada perfil pedido, por la puerta comunidad.descripcion_de,
 * firmada como el servicio con la lista de perfiles. De a tandas de su tope.
 */
export async function presentaciones(t: Transaccion, firmar: Firmador, perfiles: readonly string[]): Promise<ReadonlyMap<string, Presentacion>> {
  const unicos = [...new Set(perfiles)];
  const resultado = new Map<string, Presentacion>();
  for (let desde = 0; desde < unicos.length; desde += LIMITES_DE_LA_COMUNIDAD.perfilesPorLlamada) {
    const parte = unicos.slice(desde, desde + LIMITES_DE_LA_COMUNIDAD.perfilesPorLlamada);
    const f = await firmar("comunidad_descripcion_de", parte.map(campoUuid));
    const filas = await t.consultar(`
  select d.perfil_id::text as perfil_id, d.esta_en_la_comunidad, d.nombre_visible, d.rol_codigo,
         d.rubro_codigo, d.rubro_amplio_codigo, d.region_codigo, d.tamano_codigo
  from comunidad.descripcion_de($1::uuid[], $2, $3, $4) d`, [parte, f.venceS, f.numero, f.firma]);
    for (const fila of filas) {
      resultado.set(texto(fila, "perfil_id"), {
        enLaComunidad: booleano(fila, "esta_en_la_comunidad"),
        nombre: textoONulo(fila, "nombre_visible"),
        rol: textoONulo(fila, "rol_codigo"),
        rubro: textoONulo(fila, "rubro_codigo"),
        rubroAmplio: textoONulo(fila, "rubro_amplio_codigo"),
        region: textoONulo(fila, "region_codigo"),
        tamano: textoONulo(fila, "tamano_codigo"),
      });
    }
  }
  return resultado;
}

/** El perfil vivo de una cuenta, como lo ve la propia persona: para «Mi perfil» y para firmar un cambio. */
export interface PerfilDeLaCuenta {
  readonly id: string;
  readonly nombre: string;
  readonly rol: string | null;
  readonly rubro: string | null;
  readonly region: string | null;
  readonly tamano: string | null;
  readonly pais: string;
  /** La versión que se firma al cambiarlo: si otra pantalla lo cambió antes, la base lo rechaza (CV304). */
  readonly version: number;
}

/**
 * El perfil vivo de la cuenta, por la puerta comunidad.perfil_de_la_cuenta,
 * firmada con esa cuenta. null si la cuenta no tiene perfil vivo. La aplicación
 * no lee lo reservado de un perfil (decisión g): esta es la única forma.
 */
export async function perfilDeLaCuenta(t: Transaccion, firmar: Firmador, cuenta: string): Promise<PerfilDeLaCuenta | null> {
  const f = await firmar("comunidad_perfil_de_la_cuenta", [campoUuid(cuenta)]);
  const [fila] = await t.consultar(`
  select p.perfil_id::text as perfil_id, p.nombre_visible, p.rol_codigo, p.rubro_codigo, p.region_codigo, p.tamano_codigo,
         p.pais_codigo, p.version
  from comunidad.perfil_de_la_cuenta($1, $2, $3, $4) p`, [cuenta, f.venceS, f.numero, f.firma]);
  if (fila === undefined) return null;
  return {
    id: texto(fila, "perfil_id"),
    nombre: texto(fila, "nombre_visible"),
    rol: textoONulo(fila, "rol_codigo"),
    rubro: textoONulo(fila, "rubro_codigo"),
    region: textoONulo(fila, "region_codigo"),
    tamano: textoONulo(fila, "tamano_codigo"),
    pais: texto(fila, "pais_codigo"),
    version: entero(fila, "version"),
  };
}

/** Hace una sola cosa de la tanda: true si hizo algo, false si no quedaba nada. */
export async function sacarUnaDeLaTanda(t: Transaccion, firmar: Firmador): Promise<boolean> {
  // Solo en esta transacción: si una fila está tomada, falla pronto (55P03) y
  // queda para la próxima tanda, en vez de hacer esperar a la página.
  await t.consultar("select set_config('lock_timeout', $1, true)", [`${String(LIMITES_DE_LA_COMUNIDAD.esperaPorUnCandadoEnLaTandaMs)}ms`]);
  const f = await firmar("comunidad_sacar_la_tanda", []);
  const [fila] = await t.consultar("select comunidad.sacar_la_tanda($1, $2, $3) as hizo", [f.venceS, f.numero, f.firma]);
  if (fila === undefined) throw new TypeError("La tanda no respondió.");
  return entero(fila, "hizo") === 1;
}

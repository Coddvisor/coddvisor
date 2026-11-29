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
import { entero, texto, textoONulo } from "./filas.ts";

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

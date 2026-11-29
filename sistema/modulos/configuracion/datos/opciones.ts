/**
 * Lo que se puede elegir al abrir un negocio, leído de los catálogos: los rubros
 * que se ofrecen en un país (configuracion.rubro y su orden por país,
 * configuracion.orden_del_rubro) y los regímenes tributarios de un país que hoy
 * se pueden elegir (nucleo.regimen_tributario, que carga cada paquete de país).
 * Solo códigos y datos: la pantalla pone el nombre de cada uno desde su
 * catálogo de textos.
 *
 * La fecha del régimen es la de hoy en el país, no la del servidor: la base la
 * calcula con la zona horaria del país.
 */
import type { Fila, Transaccion } from "#nucleo";
import { LIMITES } from "../limites.ts";

function codigos(filas: readonly Fila[]): readonly string[] {
  return filas.map((fila) => {
    const codigo = fila["codigo"];
    if (typeof codigo !== "string") throw new TypeError("La base devolvió un código sin la forma esperada.");
    return codigo;
  });
}

/** Un rubro que se ofrece al abrir un negocio. */
export interface RubroParaElegir {
  readonly codigo: string;
  /** Si al elegirlo la persona puede escribir a qué se dedica (configuracion.rubro.permite_detalle). */
  readonly pideDetalle: boolean;
}

/**
 * Los rubros que se ofrecen en un país a una empresa con o sin número
 * tributario, en el orden en que se muestran. Si el país tiene su orden para
 * esa condición (configuracion.orden_del_rubro), solo esos y en ese orden; si
 * no, todos los que no están archivados, por el orden general. Un rubro
 * archivado no se ofrece nunca. Qué condición es cuál lo dice el dato, no este
 * código: ninguna rama pregunta por un país.
 */
export async function listarRubros(t: Transaccion, paisCodigo: string, conIdentificadorTributario: boolean): Promise<readonly RubroParaElegir[]> {
  const filas = await t.consultar(
    `with propio as (
       select o.rubro_codigo, o.orden
       from configuracion.orden_del_rubro o
       where o.pais_codigo = $1 and o.tiene_numero_tributario = $2
     )
     select r.codigo, r.permite_detalle
     from configuracion.rubro r
     left join propio p on p.rubro_codigo = r.codigo
     where r.archivado_en is null
       and (p.rubro_codigo is not null or not exists (select 1 from propio))
     order by p.orden nulls last, r.orden
     limit $3`,
    [paisCodigo, conIdentificadorTributario, LIMITES.maximoDeOpciones],
  );
  return filas.map((fila) => {
    const codigo = fila["codigo"];
    const permite = fila["permite_detalle"];
    if (typeof codigo !== "string" || typeof permite !== "boolean") throw new TypeError("La base devolvió un rubro sin la forma esperada.");
    return { codigo, pideDetalle: permite };
  });
}

/** Los regímenes tributarios que hoy se pueden elegir en un país, en su orden. Vacío si el país no tiene. */
export async function listarRegimenes(t: Transaccion, paisCodigo: string): Promise<readonly string[]> {
  return codigos(await t.consultar(
    `select r.codigo
     from nucleo.regimen_tributario r
     join nucleo.pais p on p.codigo = r.pais_codigo
     where r.pais_codigo = $1
       and r.vigente_desde <= (now() at time zone p.zona_horaria_principal)::date
       and (r.vigente_hasta is null or r.vigente_hasta >= (now() at time zone p.zona_horaria_principal)::date)
     order by r.orden
     limit $2`,
    [paisCodigo, LIMITES.maximoDeOpciones],
  ));
}

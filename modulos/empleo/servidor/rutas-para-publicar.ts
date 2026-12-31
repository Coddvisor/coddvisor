// Lo que se dice antes de publicar (R40): las publicaciones que quedan, los días que se
// ve un aviso y los parámetros del mínimo (RF-TAL-03, RF-TAL-05). Y lo que Mis avisos
// dice del plan (R43, RF-TAL-51). Solo lee, y solo de los locales donde la persona
// publica (RF-TAL-18). Quien decide es empleo.publicar_aviso: las publicaciones salen de
// empleo.publicaciones_del_mes, la cuenta con que ella decide.
import { createRoute, OpenAPIHono } from "@hono/zod-openapi";
import { ParaPublicar, PublicacionesDelMes } from "../contratos/para-publicar.ts";
import { crearContextos, json, problema } from "./comun.ts";
import { respuesta } from "./problema.ts";
import type { Transaccion } from "./puertas.ts";

const rutaParaPublicar = createRoute({
  method: "get",
  path: "/api/talento/para-publicar",
  responses: {
    200: json(ParaPublicar, "Lo que hay que saber antes de publicar, por país y fecha del local"),
    403: problema("Sin sesión, o sin un local donde publicar"),
    404: problema("Sin negocio activo"),
  },
});

const rutaPublicacionesDelMes = createRoute({
  method: "get",
  path: "/api/talento/publicaciones-del-mes",
  responses: {
    200: json(PublicacionesDelMes, "Cuántas publicaciones usó este mes y cuántas trae su plan"),
    403: problema("Sin sesión, o sin un local donde publicar"),
    404: problema("Sin negocio activo"),
  },
});

const CLAVES = {
  mensual: "laboral.sueldo_minimo.mensual",
  porUnidad: "laboral.sueldo_minimo.por_unidad.",
  umbral: "laboral.sueldo_minimo.completo_desde_horas_al_dia",
  diasMinimos: "laboral.semana_laboral.dias_minimos",
  diasMaximos: "laboral.semana_laboral.dias_maximos",
  descanso: "laboral.descanso_semanal.jornadas_pagadas",
} as const;
/** La unidad cuya fracción lleva la semana al mes, como en empleo.publicar_aviso. */
const SEMANA = "semana";

type Minimo = NonNullable<ParaPublicar["grupos"][number]["minimo"]>;

/**
 * Los parámetros vigentes a esa fecha, o null si falta alguno. Los busca todos juntos en
 * vez de llamar a nucleo.parametro_vigente uno por uno: con uno ausente, esa función
 * falla y la transacción se llevaría también las publicaciones.
 */
async function minimoDe(tx: Transaccion, pais: string, dia: string): Promise<Minimo | null> {
  const unidades = await tx.consultar<{
    codigo: string;
    escala_con: Minimo["unidades"][number]["creceCon"];
  }>(
    "select codigo, escala_con from empleo.unidad_de_pago where estado = 'activo' order by orden, codigo",
  );
  const filas = await tx.consultar<{
    clave: string;
    valor: string;
    moneda: string | null;
    decimales: number | null;
  }>(
    `select distinct on (p.clave) p.clave, p.valor, m.codigo as moneda, m.decimales
       from nucleo.parametro_legal p left join nucleo.moneda m on m.codigo = p.moneda_codigo
      where p.pais_codigo = $1 and p.vigente_desde <= $2::date and p.estado = 'activo'
        and (p.clave = any ($3::text[]) or starts_with(p.clave, $4))
      order by p.clave, p.vigente_desde desc`,
    [
      pais,
      dia,
      [CLAVES.mensual, CLAVES.umbral, CLAVES.diasMinimos, CLAVES.diasMaximos, CLAVES.descanso],
      CLAVES.porUnidad,
    ],
  );
  const mensual = filas.find((f) => f.clave === CLAVES.mensual);
  const valores = new Map(filas.map((f) => [f.clave, f.valor]));
  const semana = valores.get(CLAVES.porUnidad + SEMANA);
  // Un entero mal cargado es como uno que falta: no se sabe. Con Number a secas, «seis»
  // viajaría como null y la pantalla lo contaría como cero.
  const entero = (clave: string) => {
    const valor = valores.get(clave) ?? "";
    return /^\d{1,9}$/.test(valor) ? Number(valor) : null;
  };
  const umbralHorasAlDia = entero(CLAVES.umbral);
  const diasMinimos = entero(CLAVES.diasMinimos);
  const diasMaximos = entero(CLAVES.diasMaximos);
  const descansoPagado = entero(CLAVES.descanso);
  const conFraccion = unidades.flatMap(({ codigo, escala_con }) => {
    const fraccion = valores.get(CLAVES.porUnidad + codigo);
    return fraccion === undefined ? [] : [{ codigo, creceCon: escala_con, fraccion }];
  });
  if (
    !mensual?.moneda ||
    mensual.decimales === null ||
    semana === undefined ||
    umbralHorasAlDia === null ||
    diasMinimos === null ||
    diasMaximos === null ||
    descansoPagado === null ||
    conFraccion.length < unidades.length
  )
    return null;
  return {
    monto: mensual.valor,
    moneda: mensual.moneda,
    decimales: mensual.decimales,
    semana,
    umbralHorasAlDia,
    diasMinimos,
    diasMaximos,
    descansoPagado,
    unidades: conFraccion,
  };
}

export function rutasParaPublicar(d: Parameters<typeof crearContextos>[0]) {
  const app = new OpenAPIHono();
  const { conNegocio } = crearContextos(d);

  app.openapi(rutaParaPublicar, async (c) => {
    const r = await conNegocio(c.req.raw.headers, async (tx) => {
      const grupos = await tx.consultar<{
        pais: string;
        fecha: string;
        locales: string[];
        del_mes: number;
        usadas: number;
        dias: number;
      }>(
        `select g.pais, g.fecha::text as fecha, g.locales,
                c.del_mes, c.usadas,
                configuracion.derecho_del_negocio('talento.dias_publicado') as dias
           from (select e.pais_codigo as pais, (now() at time zone l.zona_horaria)::date as fecha,
                        json_agg(l.id order by l.id) as locales
                   from nucleo.establecimiento l
                   join nucleo.empresa e on e.tenant_id = l.tenant_id and e.id = l.empresa_id
                  where l.tenant_id = nucleo.tenant_actual() and l.estado = 'activo'
                    and l.id in (select identidad.locales_con_permiso('talento.publicar_avisos'))
                  group by 1, 2) g
          cross join lateral empleo.publicaciones_del_mes(g.fecha) c
          order by g.pais, g.fecha`,
      );
      const salida: ParaPublicar["grupos"] = [];
      for (const g of grupos) {
        salida.push({
          locales: g.locales,
          fecha: g.fecha,
          publicaciones: {
            delMes: g.del_mes,
            usadas: g.usadas,
            // El plan pudo bajar a mitad de mes: nunca «le quedan -2».
            quedan: Math.max(g.del_mes - g.usadas, 0),
          },
          diasPublicado: g.dias,
          minimo: await minimoDe(tx, g.pais, g.fecha),
        });
      }
      return salida;
    });
    if ("fallo" in r) return respuesta(r.fallo) as never;
    if (r.ok.length === 0)
      return respuesta({ status: 403, clave: "talento.errores.sin_permiso" }) as never;
    return c.json({ grupos: r.ok }, 200, { "cache-control": "private, no-store" });
  });

  app.openapi(rutaPublicacionesDelMes, async (c) => {
    const r = await conNegocio(c.req.raw.headers, (tx) =>
      // En las horas en que sus locales están en meses distintos, dice el del que menos le queda; si empatan, el del
      // que va más atrás. Sin un local donde publicar no hay ningún día, y no sale ninguna fila.
      tx.consultar<{ plan: string; usadas: number; del_mes: number; vuelven: string }>(
        `select p.clave_de_texto as plan, c.usadas, c.del_mes,
                (date_trunc('month', d.dia) + interval '1 month')::date::text as vuelven
           from (select distinct (now() at time zone l.zona_horaria)::date as dia
                   from nucleo.establecimiento l
                  where l.tenant_id = nucleo.tenant_actual()
                    and l.id in (select identidad.locales_con_permiso('talento.publicar_avisos'))) d
          cross join lateral empleo.publicaciones_del_mes(d.dia) c
          cross join lateral configuracion.plan_vigente() v
           join configuracion.plan p on p.codigo = v.codigo
          order by greatest(c.del_mes - c.usadas, 0), d.dia
          limit 1`,
      ),
    );
    if ("fallo" in r) return respuesta(r.fallo) as never;
    const [uso] = r.ok;
    if (!uso) return respuesta({ status: 403, clave: "talento.errores.sin_permiso" }) as never;
    return c.json(
      { plan: uso.plan, usadas: uso.usadas, delMes: uso.del_mes, vuelven: uso.vuelven },
      200,
      { "cache-control": "private, no-store" },
    );
  });

  return app;
}

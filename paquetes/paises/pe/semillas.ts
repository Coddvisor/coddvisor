// Lo que el Perú pone en los catálogos de la base: su moneda, sus parámetros
// legales, cada uno con su norma y la fecha desde la que rige, y los medios de
// cobro con que nace un negocio (03, «Nada fijo en el código»; skill
// dinero-y-leyes). Ninguna fila de un país vive en una
// migración (05, regla 5): las siembra este paquete, con quien migra, y se
// puede repetir sin daño.

import { sembrarDistritos } from "./distritos.ts";
import { DIAS_DE_VIGENCIA_DEL_PADRON } from "./padron.ts";

export const PAIS = "PE";
export const ZONA_HORARIA = "America/Lima";

export interface Moneda {
  readonly codigo: string;
  readonly simbolo: string;
  readonly decimales: number;
}

export interface ParametroLegal {
  readonly clave: string;
  /** Primer día en que rige, en la fecha del país. */
  readonly vigenteDesde: string;
  readonly tipo: "importe" | "fraccion" | "entero" | "texto";
  readonly valor: string;
  readonly monedaCodigo?: string;
  readonly normaFuente: string;
}

// biome-ignore lint/plugin/vf-05: el paquete del país es donde vive su moneda como dato; de aquí la siembra en nucleo.moneda
const MONEDA_DEL_PAIS: Moneda = { codigo: "PEN", simbolo: "S/", decimales: 2 };

export const MONEDAS: readonly Moneda[] = [MONEDA_DEL_PAIS];

/**
 * El sueldo mínimo (la remuneración mínima vital) y cómo se lleva a cada
 * unidad de pago. La conversión es una fracción exacta del mínimo mensual:
 * el día es la treintava parte, la hora la octava parte del día y la semana
 * siete días. La confirma el abogado antes de abrir (talento.md). Un mínimo
 * nuevo entra como otra fila con su fecha y su norma, cuando se publique, sin
 * tocar la anterior: lo calculado antes sigue saliendo igual.
 */
export const PARAMETROS: readonly ParametroLegal[] = [
  {
    clave: "laboral.sueldo_minimo.mensual",
    vigenteDesde: "2025-01-01",
    tipo: "importe",
    valor: "1130",
    monedaCodigo: "PEN",
    normaFuente: "DS 006-2024-TR",
  },
  // El primer tramo del aumento. El segundo, hasta S/ 1,300, lo fija otro
  // decreto del primer semestre de 2027: entra cuando se publique.
  {
    clave: "laboral.sueldo_minimo.mensual",
    vigenteDesde: "2026-10-01",
    tipo: "importe",
    valor: "1230",
    monedaCodigo: "PEN",
    normaFuente: "DS 015-2026-TR, art. 1",
  },
  ...(
    [
      ["mes", "1/1"],
      ["semana", "7/30"],
      ["dia", "1/30"],
      ["hora", "1/240"],
    ] as const
  ).map(([unidad, fraccion]) => ({
    clave: `laboral.sueldo_minimo.por_unidad.${unidad}`,
    vigenteDesde: "1993-12-31",
    tipo: "fraccion" as const,
    valor: fraccion,
    normaFuente:
      "Constitución, art. 25 (jornada de 8 horas) y mes de 30 días para la remuneración diaria; por confirmar con el abogado",
  })),
  // RF-TAL-03: con un promedio de 4 horas o más al día, lo que se gana en la
  // semana, llevado al mes con la fracción de la semana, no baja del mínimo
  // mensual. El promedio son las horas por semana entre los días por semana
  // de la opción. Con menos, rige solo la conversión por unidad.
  {
    clave: "laboral.sueldo_minimo.completo_desde_horas_al_dia",
    vigenteDesde: "1993-12-31",
    tipo: "entero",
    valor: "4",
    normaFuente:
      "Tribunal de SUNAFIL, resolución 942-2022, y Casación 18749-2016 (con 4 horas o más al día en promedio corresponde el mínimo completo); misma fecha de referencia que la conversión por unidad; por confirmar con el abogado",
  },
  // RF-TAL-03: el promedio del día divide las horas de la semana entre 5 o 6
  // días, los de la semana laboral de la empresa, no los que trabaja la
  // persona. Coddvisor no sabe la semana de la empresa: con 6 días o más en
  // la opción usa 6; con menos, 5, que protege a la persona (el mínimo
  // completo empieza en 20 horas por semana en vez de 24).
  {
    clave: "laboral.semana_laboral.dias_minimos",
    vigenteDesde: "1996-01-26",
    tipo: "entero",
    valor: "5",
    normaFuente:
      "DS 001-96-TR, art. 12 (la jornada semanal se divide entre 6 o 5 días, según corresponda) y MTPE, informe 136-2018 (son los días de la semana laboral de la empresa); por confirmar con el abogado",
  },
  {
    clave: "laboral.semana_laboral.dias_maximos",
    vigenteDesde: "1996-01-26",
    tipo: "entero",
    valor: "6",
    normaFuente:
      "DS 001-96-TR, art. 12 (la jornada semanal se divide entre 6 o 5 días, según corresponda) y MTPE, informe 136-2018 (son los días de la semana laboral de la empresa); por confirmar con el abogado",
  },
  // RF-TAL-03: quien cobra por día o por hora también cobra su día de
  // descanso de la semana, como una jornada más, en proporción a los días que
  // trabajó de la semana laboral. Por eso S/ 41 al día, seis días a la semana,
  // son S/ 1,230 al mes: siete jornadas pagadas por semana.
  {
    clave: "laboral.descanso_semanal.jornadas_pagadas",
    vigenteDesde: "1991-11-08",
    tipo: "entero",
    valor: "1",
    normaFuente:
      "Decreto Legislativo 713, art. 1 (24 horas seguidas de descanso cada semana) y art. 4 (se paga como una jornada ordinaria, en proporción a los días trabajados); por confirmar con el abogado",
  },
  // RF-TAL-08: la edad mínima para postular en Coddvisor Talento. La de la
  // política de Talento puede pedir más; rige la mayor.
  {
    clave: "laboral.edad_minima_para_postular",
    vigenteDesde: "1984-11-14",
    tipo: "entero",
    valor: "18",
    normaFuente: "Código Civil, art. 42 (mayoría de edad); por confirmar con el abogado",
  },
  // RF-TAL-04: cuántos días puede tener el padrón de la SUNAT antes de que la
  // consulta del RUC cuente como que no responde. No lo fija una norma: es la
  // fecha en que se decidió y vale desde ahí (plan de R9, decisión 8).
  {
    clave: "padron.dias_de_vigencia",
    vigenteDesde: "2026-12-08",
    tipo: "entero",
    valor: String(DIAS_DE_VIGENCIA_DEL_PADRON),
    normaFuente:
      "Decisión de la fundadora del 8-dic-2026 (RF-TAL-04, R9): no la fija una norma; el padrón de un día puede no llegar, y vale el anterior hasta este plazo",
  },
  // RF-TAL-24: el día de las cifras de Talento es el del país. La zona es un
  // nombre de la base de zonas horarias de IANA, que PostgreSQL entiende.
  // Rige desde el fin del último horario de verano del Perú.
  {
    clave: "pais.zona_horaria",
    vigenteDesde: "1994-04-01",
    tipo: "texto",
    valor: ZONA_HORARIA,
    normaFuente:
      "Hora oficial del Perú, UTC-5 sin horario de verano desde el 1-abr-1994 (base de zonas horarias de IANA, America/Lima); la norma que la fija, por confirmar con el abogado",
  },
];

export interface MedioDeFabrica {
  /** El plan que lo trae (configuracion.plan). Un plan sin medios propios toma los del plan de fábrica. */
  readonly planCodigo: string;
  readonly nombre: string;
  /** Desde cuándo rige. Vale para los negocios que se abren después. */
  readonly vigenteDesde: string;
  readonly orden: number;
  readonly destino: "caja" | "cuenta" | "aplicativo";
  /** No se apaga, no se elimina, cae en la caja y da vuelto. Cada plan trae uno. */
  readonly siempreEsta: boolean;
}

/**
 * RF-CAJ-01: los medios de cobro del Básico, que es el plan de fábrica. Para
 * cambiarlos se agrega una fila con su fecha, sin tocar las de antes. El
 * número de operación y el monto por confirmar (RF-VEN-06) son de la ola 6.
 */
export const MEDIOS_DE_COBRO: readonly MedioDeFabrica[] = (
  [
    ["Efectivo", "caja", true],
    ["Yape", "cuenta", false],
    ["Plin", "cuenta", false],
  ] as const
).map(([nombre, destino, siempreEsta], i) => ({
  planCodigo: "gratis",
  nombre,
  vigenteDesde: "2026-12-11T00:00:00-05:00",
  orden: i + 1,
  destino,
  siempreEsta,
}));

/** Una opción de una lista del perfil: su código, que es lo que se guarda, y cómo se lee. */
export type Opcion = readonly [codigo: string, nombre: string];

/**
 * RF-TAL-53: las listas con que se arma el perfil, en el orden en que se
 * muestran. Los estudios, los tiempos y los horarios son los del CV a toques
 * (cv.json), con sus mismos códigos: lo exige pruebas/perfil.test.ts. Para
 * retirar una opción se quita de aquí: en la base queda inactiva y quien ya la
 * tenía la conserva. Un código no se vuelve a usar para otra cosa.
 *
 * Van en este archivo y no en uno propio porque el flujo que migra la base de
 * Talento ya lo mira.
 */
export const LISTAS_DEL_PERFIL: Readonly<Record<string, readonly Opcion[]>> = {
  estudios: [
    ["primaria", "Primaria"],
    ["secundaria_incompleta", "Secundaria incompleta"],
    ["secundaria_completa", "Secundaria completa"],
    ["tecnico_curso_terminado", "Técnico, en curso o terminado"],
    ["universitario_curso_terminado", "Universitario, en curso o terminado"],
  ],
  // sin_experiencia es el código que la base reconoce: con él, los trabajos anteriores no viajan.
  anios_de_experiencia: [
    ["sin_experiencia", "Sin experiencia"],
    ["menos_1_ano", "Menos de 1 año"],
    ["n_1_3_anos", "De 1 a 3 años"],
    ["n_3_5_anos", "De 3 a 5 años"],
    ["mas_5_anos", "Más de 5 años"],
  ],
  tiempo: [
    ["menos_3_meses", "Menos de 3 meses"],
    ["n_3_6_meses", "De 3 a 6 meses"],
    ["n_6_meses_1", "De 6 meses a 1 año"],
    ["n_1_3_anos", "De 1 a 3 años"],
    ["mas_3_anos", "Más de 3 años"],
  ],
  tipo_de_negocio: [
    ["panaderia", "Panadería"],
    ["bodega_minimarket", "Bodega y minimarket"],
    ["restaurante", "Restaurante"],
    ["ferreteria", "Ferretería"],
    ["tienda_de_ropa", "Tienda de ropa"],
    ["taller", "Taller"],
    ["almacen_distribuidora", "Almacén o distribuidora"],
    ["casa_de_familia", "Casa de familia"],
    ["otro", "Otro tipo de negocio"],
  ],
  horario: [
    ["mananas", "Mañanas"],
    ["tardes", "Tardes"],
    ["noches", "Noches"],
    ["madrugadas", "Madrugadas"],
    ["fines_semana", "Fines de semana"],
  ],
  jornada: [
    ["tiempo_completo", "Tiempo completo"],
    ["medio_tiempo", "Medio tiempo"],
    ["por_horas", "Por horas"],
    ["por_turnos", "Por turnos"],
  ],
};

const GRUPOS = { I: "indispensable", S: "suma", E: "ensena" } as const;

// El texto que la persona acepta nombra el carné de sanidad y la licencia de conducir (RF-TAL-08). Si se suma otro
// documento que vaya en el perfil, ese texto necesita una versión nueva que lo nombre.
/** Lo que no se ofrece en un perfil: no se sabe de qué local, o ya lo dicen los horarios (RF-TAL-53). */
const FUERA_DEL_PERFIL: readonly string[] = ["conocer_los_productos", "fines_de_semana"];

export interface Requisito {
  readonly codigo: string;
  readonly nombre: string;
  /** Completa «Deja fuera a quien…». */
  readonly dejaFuera: string;
  readonly grupos: readonly string[];
  /** Vacío: es de todo oficio. */
  readonly oficios: readonly string[];
  readonly vaEnElPerfil: boolean;
}

/**
 * RF-TAL-30: lo que un aviso puede pedir y una persona puede decir que sabe
 * hacer. Los oficios donde sale, en qué grupos va (I: indispensable, S: suma,
 * E: se enseña aquí), cómo se lee y a quién deja fuera. La lista es la del plan
 * de R18; el abogado la revisa entera antes de abrir al público. Ningún
 * criterio que discrimine (Ley 26772). Se retira quitándola de aquí.
 */
export const REQUISITOS: readonly Requisito[] = (
  [
    [
      "fines_de_semana",
      "todos",
      "I S",
      "Trabajar sábados, domingos y feriados",
      "no puede trabajar esos días",
    ],
    ["atender_clientes", "todos", "I S E", "Atender a los clientes", "nunca ha atendido público"],
    [
      "sacar_cuentas",
      "todos",
      "I S E",
      "Sacar cuentas y dar el vuelto",
      "todavía no se maneja con las cuentas",
    ],
    [
      "anotar_en_celular",
      "todos",
      "I S E",
      "Usar un celular para anotar pedidos o registros",
      "no está acostumbrado a anotar en un celular",
    ],
    [
      "cobrar_billeteras",
      "tienda mesas caja reparto ventas",
      "S E",
      "Cobrar con billeteras del celular",
      "no ha cobrado así antes",
    ],
    [
      "carne_de_sanidad",
      "cocina mesas panaderia",
      "I S",
      "Carné de sanidad vigente",
      "todavía no lo saca",
    ],
    [
      "higiene_al_preparar",
      "cocina panaderia",
      "I S E",
      "Conocer las reglas de higiene al preparar comida",
      "no conoce esas reglas",
    ],
    [
      "recetas_de_la_casa",
      "cocina panaderia",
      "E",
      "Preparar las recetas y salsas de la casa",
      "no las conoce todavía",
    ],
    [
      "reponer_productos",
      "tienda",
      "I S E",
      "Ordenar y reponer los productos",
      "nunca lo ha hecho",
    ],
    [
      "revisar_vencimientos",
      "tienda",
      "I S E",
      "Revisar las fechas de vencimiento",
      "no está acostumbrado a revisarlas",
    ],
    [
      "usar_freidora_o_plancha",
      "cocina",
      "I S E",
      "Saber usar freidora o plancha",
      "nunca las ha usado",
    ],
    ["servir_mesas", "mesas", "I S E", "Servir en las mesas", "nunca lo ha hecho"],
    [
      "pedidos_por_mesa",
      "mesas",
      "I S E",
      "Tomar pedidos y llevar la cuenta de cada mesa",
      "no lo ha hecho antes",
    ],
    ["conocer_la_carta", "mesas", "E", "Conocer la carta del local", "no la conoce todavía"],
    [
      "programa_de_ventas",
      "caja",
      "I S E",
      "Cobrar con un programa de ventas o una máquina registradora",
      "no ha usado uno",
    ],
    ["boletas_y_facturas", "caja", "I S E", "Entregar boletas y facturas", "nunca las ha hecho"],
    [
      "cuadrar_la_caja",
      "caja",
      "I S E",
      "Cuadrar la caja al final del turno",
      "nunca ha cuadrado una caja",
    ],
    [
      "licencia_de_moto",
      "reparto",
      "I S",
      "Licencia para manejar moto, vigente",
      "no tiene esa licencia",
    ],
    [
      "licencia_de_auto",
      "reparto",
      "I S",
      "Licencia para manejar auto o furgoneta, vigente",
      "no tiene esa licencia",
    ],
    [
      "usar_mapa_del_celular",
      "reparto",
      "I S E",
      "Usar el mapa del celular para llegar",
      "no lo ha usado",
    ],
    [
      "contar_mercaderia",
      "almacen",
      "I S E",
      "Contar y registrar la mercadería",
      "nunca lo ha hecho",
    ],
    [
      "revisar_lo_que_llega",
      "almacen",
      "I S E",
      "Comparar lo que llega con la guía o la factura",
      "no conoce esos papeles",
    ],
    [
      "ordenar_por_fecha",
      "almacen",
      "S E",
      "Ordenar la mercadería para que salga primero la más antigua",
      "no conoce esa forma de ordenar",
    ],
    ["hojas_de_calculo", "almacen", "I S E", "Usar hojas de cálculo", "no sabe usarlas"],
    [
      "productos_de_limpieza",
      "limpieza",
      "I S E",
      "Usar productos de limpieza con cuidado",
      "no los conoce",
    ],
    [
      "limpiar_banos_y_cocinas",
      "limpieza",
      "I S E",
      "Limpiar baños y cocinas",
      "nunca lo ha hecho en un local",
    ],
    [
      "maquinas_de_limpieza",
      "limpieza",
      "I S E",
      "Usar lustradora o aspiradora de local",
      "nunca las ha usado",
    ],
    ["masas_y_horno", "panaderia", "I S E", "Preparar masas y hornear", "todavía no sabe hacerlo"],
    [
      "ofrecer_y_cerrar_ventas",
      "ventas",
      "I S E",
      "Ofrecer productos y cerrar una venta",
      "nunca ha vendido",
    ],
    [
      "pedidos_por_mensaje",
      "ventas",
      "I S E",
      "Responder pedidos por mensajes",
      "no lo ha hecho antes",
    ],
    [
      "volver_a_contactar",
      "ventas",
      "I S E",
      "Anotar a los clientes y volver a buscarlos",
      "no lo ha hecho antes",
    ],
    [
      "conocer_los_productos",
      "ventas",
      "S E",
      "Conocer los productos del local",
      "no los conoce todavía",
    ],
  ] as const
).map(([codigo, oficios, grupos, nombre, dejaFuera]) => ({
  codigo,
  nombre,
  dejaFuera,
  grupos: grupos.split(" ").map((g) => GRUPOS[g as keyof typeof GRUPOS]),
  oficios: oficios === "todos" ? [] : oficios.split(" "),
  vaEnElPerfil: !FUERA_DEL_PERFIL.includes(codigo),
}));

/** Ejecuta un texto SQL con parámetros, con el rol de quien migra. */
export type EjecutarConParametros = (sql: string, params: readonly unknown[]) => Promise<unknown>;

// La siembra va en dos partes porque desde el 20-dic-2026 hay dos bases (plan
// «Cada migración dice para qué base es», D4): la pública, de Talento y la
// comunidad, y la del ERP. La moneda y los parámetros los necesitan las dos.
// Los medios de cobro son del ERP, pero su tabla sigue en la base pública
// hasta el paso 11, y hasta entonces llegan a las dos. Lo que sume el ERP va
// solo en semillas-de-gestion.ts, nunca aquí: la corrida de Talento lo
// sembraría en la base pública y, si fallara, frenaría su publicación. Los
// distritos y las listas del perfil van solo en la pública: la del ERP no tiene
// sus tablas.

/** Siembra la moneda y los parámetros legales del Perú, lo que necesitan las dos bases. Repetirla no cambia nada. */
export async function sembrarComunPeru(ejecutar: EjecutarConParametros): Promise<void> {
  for (const m of MONEDAS)
    await ejecutar(
      "insert into nucleo.moneda (codigo, simbolo, decimales) values ($1, $2, $3) on conflict do nothing",
      [m.codigo, m.simbolo, m.decimales],
    );
  for (const p of PARAMETROS)
    await ejecutar(
      `insert into nucleo.parametro_legal (pais_codigo, clave, vigente_desde, tipo, valor, moneda_codigo, norma_fuente)
       values ($1, $2, $3, $4, $5, $6, $7) on conflict do nothing`,
      [PAIS, p.clave, p.vigenteDesde, p.tipo, p.valor, p.monedaCodigo ?? null, p.normaFuente],
    );
}

/**
 * Siembra los medios de cobro de fábrica del Perú. Necesita la moneda, que
 * siembra sembrarComunPeru, y el plan de fábrica, que traen las migraciones:
 * va después de las dos. Repetirla no cambia nada.
 */
export async function sembrarMediosPeru(ejecutar: EjecutarConParametros): Promise<void> {
  // Todos en una sola sentencia: la base no guarda un plan a medias, sin el
  // medio que da vuelto. Va como texto y la base lo lee como JSON: si el
  // parámetro fuera jsonb, el conector de PostgreSQL lo convertiría otra vez.
  await ejecutar(
    `insert into tesoreria.medio_de_fabrica
       (pais_codigo, plan_codigo, nombre, vigente_desde, orden, destino, esta_siempre, permite_vuelto, moneda_codigo, moneda_decimales)
     select $1, m."planCodigo", m.nombre, m."vigenteDesde", m.orden, m.destino, m."siempreEsta", m."siempreEsta", $2, $3
       from jsonb_to_recordset($4::text::jsonb) as m("planCodigo" text, nombre text, "vigenteDesde" timestamptz,
                                               orden int, destino text, "siempreEsta" boolean)
     on conflict do nothing`,
    [PAIS, MONEDA_DEL_PAIS.codigo, MONEDA_DEL_PAIS.decimales, JSON.stringify(MEDIOS_DE_COBRO)],
  );
}

/**
 * Siembra las listas del perfil y los requisitos del Perú (RF-TAL-53 y
 * RF-TAL-30). La lista manda: lo que ya no está queda inactivo, nunca borrado,
 * y lo que vuelve, activo. Lo único que respeta es lo que una migración dejó
 * «eliminado». Repetirla no cambia ninguna fila. Una lista vacía, o que
 * falta, se niega: apagaría todas sus opciones sin que nadie lo note.
 */
export async function sembrarPerfilPeru(
  ejecutar: EjecutarConParametros,
  listas: Readonly<Record<string, readonly Opcion[]>> = LISTAS_DEL_PERFIL,
  requisitos: readonly Requisito[] = REQUISITOS,
): Promise<void> {
  if (requisitos.length === 0 || Object.keys(LISTAS_DEL_PERFIL).some((l) => !listas[l]?.length))
    throw new Error("Una lista del perfil llegó vacía o no llegó: no se sembró ninguna.");
  const opciones = Object.entries(listas).flatMap(([lista, l]) =>
    l.map(([codigo, nombre], i) => ({ lista, codigo, nombre, orden: i + 1 })),
  );
  await ejecutar(
    `with nuevas as (select * from jsonb_to_recordset($2::text::jsonb) as x(lista text, codigo text, nombre text, orden smallint)),
     retiradas as (
       update empleo.opcion_de_perfil o set estado = 'inactivo'
        where o.pais_codigo = $1 and o.estado = 'activo'
          and not exists (select 1 from nuevas n where n.lista = o.lista and n.codigo = o.codigo))
     insert into empleo.opcion_de_perfil as o (pais_codigo, lista, codigo, nombre, orden)
     select $1, n.lista, n.codigo, n.nombre, n.orden from nuevas n
     on conflict (pais_codigo, lista, codigo) do update
       set nombre = excluded.nombre, orden = excluded.orden, estado = 'activo'
       where o.estado <> 'eliminado'
         and (o.nombre, o.orden, o.estado) is distinct from (excluded.nombre, excluded.orden, 'activo')`,
    [PAIS, JSON.stringify(opciones)],
  );
  const filas = JSON.stringify(
    requisitos.map((r, i) => ({
      codigo: r.codigo,
      nombre: r.nombre,
      deja_fuera: r.dejaFuera,
      grupos: r.grupos,
      todos: r.oficios.length === 0,
      perfil: r.vaEnElPerfil,
      orden: i + 1,
    })),
  );
  await ejecutar(
    `with nuevos as (select x.codigo, x.nombre, x.deja_fuera, array(select jsonb_array_elements_text(x.grupos)) as grupos, x.todos, x.perfil, x.orden
                       from jsonb_to_recordset($2::text::jsonb)
                         as x(codigo text, nombre text, deja_fuera text, grupos jsonb, todos boolean, perfil boolean, orden smallint)),
     retirados as (
       update empleo.requisito r set estado = 'inactivo'
        where r.pais_codigo = $1 and r.estado = 'activo'
          and not exists (select 1 from nuevos n where n.codigo = r.codigo))
     insert into empleo.requisito as r (pais_codigo, codigo, nombre, deja_fuera, grupos, es_de_todo_oficio, es_para_el_perfil, orden)
     select $1, n.codigo, n.nombre, n.deja_fuera, n.grupos, n.todos, n.perfil, n.orden from nuevos n
     on conflict (pais_codigo, codigo) do update
       set nombre = excluded.nombre, deja_fuera = excluded.deja_fuera, grupos = excluded.grupos,
           es_de_todo_oficio = excluded.es_de_todo_oficio, es_para_el_perfil = excluded.es_para_el_perfil,
           orden = excluded.orden, estado = 'activo'
       where r.estado <> 'eliminado'
         and (r.nombre, r.deja_fuera, r.grupos, r.es_de_todo_oficio, r.es_para_el_perfil, r.orden, r.estado)
         is distinct from
         (excluded.nombre, excluded.deja_fuera, excluded.grupos, excluded.es_de_todo_oficio, excluded.es_para_el_perfil,
          excluded.orden, 'activo')`,
    [PAIS, filas],
  );
  await ejecutar(
    `with nuevos as (select * from jsonb_to_recordset($2::text::jsonb) as x(requisito text, oficio text)),
     retirados as (
       update empleo.requisito_de_oficio o set estado = 'inactivo'
        where o.pais_codigo = $1 and o.estado = 'activo'
          and not exists (select 1 from nuevos n where n.requisito = o.requisito_codigo and n.oficio = o.oficio_codigo))
     insert into empleo.requisito_de_oficio as o (pais_codigo, requisito_codigo, oficio_codigo)
     select $1, n.requisito, n.oficio from nuevos n
     on conflict (pais_codigo, requisito_codigo, oficio_codigo) do update
       set estado = 'activo' where o.estado = 'inactivo'`,
    [
      PAIS,
      JSON.stringify(
        requisitos.flatMap((r) => r.oficios.map((oficio) => ({ requisito: r.codigo, oficio }))),
      ),
    ],
  );
}

/**
 * Siembra la base pública: la moneda, los parámetros, los medios de cobro, los
 * distritos y las listas del perfil del Perú, en ese orden.
 * Repetirla no cambia nada.
 */
export async function sembrarPeru(ejecutar: EjecutarConParametros): Promise<void> {
  await sembrarComunPeru(ejecutar);
  await sembrarMediosPeru(ejecutar);
  await sembrarDistritos(ejecutar);
  await sembrarPerfilPeru(ejecutar);
}

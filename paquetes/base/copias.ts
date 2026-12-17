// BD-19: un dato en dos lugares lo cuida la base, o no decide nada. La
// explicación de cada columna que repite otro dato dice su clase con una
// etiqueta, y aquí se comprueba que la etiqueta sea cierta. Las dos redes que
// hallan copias sin declarar (la forma y la palabra «copia de») no ven todo: lo
// demás lo mira quien aprueba (06-antes-de-unir.md).
//
// Etiquetas:
//   [copia amarrada de esquema.tabla.columna por clave nombre]
//   [copia amarrada de esquema.tabla.columna por disparador esquema.tabla.nombre]
//   [foto de esquema.tabla.columna]  o  [foto de esquema.tabla]
//   [copia para mostrar de esquema.tabla.columna]
//   [propio]
import type { Consultar } from "./consultar.ts";

/**
 * Copias que todavía no cumplen, cada una con la solicitud que la arregla
 * (arquitectura/funciones/2026-12-10-copias-que-cuida-la-base). Entrar aquí es
 * deuda a la vista: la revisión falla cuando una entrada ya cumple, y la
 * última solicitud la deja vacía.
 */
export const COPIAS_PENDIENTES: Readonly<Record<string, string>> = {
  "empleo.aviso_publicado.nombre_publico": "S3",
  "empleo.aviso_publicado.distrito": "S3",
  "empleo.aviso_publicado.pais_codigo": "S3",
  "empleo.aviso_publicado.puesto": "S3",
  "empleo.aviso_publicado.tareas": "S3",
  "empleo.aviso_publicado.oficio_codigo": "S3",
  "empleo.aviso_publicado.requiere_experiencia": "S3",
  "empleo.aviso_publicado.tiene_ruc_activo_y_habido": "S3",
  "empleo.aviso_publicado.numero_de_version": "S3",
  "empleo.aviso_publicado.vence_en": "S3",
  "empleo.opcion_publicada.orden": "S3",
  "empleo.opcion_publicada.sueldo": "S3",
  "empleo.opcion_publicada.moneda_codigo": "S3",
  "empleo.opcion_publicada.moneda_decimales": "S3",
  "empleo.opcion_publicada.unidad_codigo": "S3",
  "empleo.opcion_publicada.horas_por_semana": "S3",
  "empleo.opcion_publicada.dias_por_semana": "S3",
  "empleo.opcion_publicada.personas": "S3",
  "control.cancelacion_del_negocio.negocio_id": "S4",
  "control.cancelacion_del_negocio.cancelada_en": "S4",
  "control.reporte_de_aviso.negocio_id": "S5",
  "control.reporte_de_aviso.aviso_publicado_id": "S5",
  "control.reportes_del_dia.aviso_publicado_id": "S5",
  "control.revision_del_equipo.negocio_id": "S5",
  "control.revision_del_equipo.gravedad": "S5",
  "control.postulacion_vista.negocio_id": "S6",
  "control.segundo_paso_dado.cuenta_id": "S6",
  "empleo.silencio.cuenta_id": "S6",
  "empleo.postulacion.aviso_publicado_id": "S6",
  "empleo.postulacion.copia": "S6",
  "identidad.invitacion.aceptada_por": "S6",
  "control.membresia_de_cuenta.cuenta_id": "S6",
  "control.membresia_de_cuenta.estado_de_la_membresia": "S6",
  "control.membresia_de_cuenta.situacion_de_la_membresia": "S6",
  "control.equipo_coddvisor.sistema": "S6",
};

/**
 * Los disparadores de una tabla del núcleo que ejecutan una función de otro
 * módulo (05-modulos.md: un módulo se suscribe al cambio de una tabla de un
 * módulo del que depende, solo para escribir las suyas). Clave:
 * esquema.tabla.disparador. Cada una con su porqué.
 */
export const SUSCRIPCIONES_A_OTRO_MODULO: Readonly<Record<string, string>> = {
  "nucleo.tenant.sin_principal":
    "identidad comprueba que un negocio nuevo quede con alguien principal; no escribe nada",
  "nucleo.tenant.sin_principal_al_cambiar":
    "identidad comprueba que un negocio que cambia siga con alguien principal; no escribe nada",
};

const ETIQUETA =
  /\[(?:copia amarrada de (\S+) por (clave|disparador) (\S+?)|foto de (\S+?)|copia para mostrar de (\S+?)|propio)\]/;
const PARECE_ETIQUETA = /\[(copia|foto|propio)\b/i;
const PALABRA_COPIA = /\bcopia del?\b/i;

interface Columna {
  readonly donde: string;
  readonly esquema: string;
  readonly tabla: string;
  readonly columna: string;
  readonly comentario: string | null;
}

const PROPIAS = "n.nspname not in ('pg_catalog', 'information_schema') and n.nspname !~ '^pg_'";

export async function faltasDeCopias(
  consultar: Consultar,
  pendientes: Readonly<Record<string, string>> = COPIAS_PENDIENTES,
): Promise<string[]> {
  const faltas: string[] = [];
  const columnas = await consultar<Columna>(
    `select n.nspname || '.' || c.relname || '.' || a.attname as donde, n.nspname as esquema,
            c.relname as tabla, a.attname as columna, col_description(c.oid, a.attnum) as comentario
     from pg_attribute a join pg_class c on c.oid = a.attrelid join pg_namespace n on n.oid = c.relnamespace
     where a.attnum > 0 and not a.attisdropped and c.relkind in ('r', 'p') and ${PROPIAS}
     order by 1`,
  );
  const porNombre = new Map(columnas.map((c) => [c.donde, c]));
  const tablas = new Set(columnas.map((c) => `${c.esquema}.${c.tabla}`));

  // La forma: una columna que repite, con el mismo nombre y tipo, un dato de la
  // tabla a la que apunta una clave. Una clave que solo dice quién creó o
  // cambió la fila no cuenta, ni la columna que es ella sola la referencia.
  const repetidas = await consultar<{ donde: string; hacia: string }>(
    `select n.nspname || '.' || c.relname || '.' || a.attname as donde,
            min(fn.nspname || '.' || fc.relname) as hacia
     from pg_constraint k
     join pg_class c on c.oid = k.conrelid join pg_namespace n on n.oid = c.relnamespace
     join pg_class fc on fc.oid = k.confrelid join pg_namespace fn on fn.oid = fc.relnamespace
     join pg_attribute a on a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped
     join pg_attribute fa on fa.attrelid = fc.oid and fa.attname = a.attname
       and fa.atttypid = a.atttypid and not fa.attisdropped
     where k.contype = 'f' and ${PROPIAS}
       and a.attname not in ('id', 'tenant_id', 'estado', 'situacion', 'creado_en', 'creado_por',
                             'actualizado_en', 'actualizado_por', 'version')
       and k.conkey <> array[a.attnum]
       and exists (select 1 from unnest(k.conkey) x(num)
                   join pg_attribute y on y.attrelid = k.conrelid and y.attnum = x.num
                   where y.attname not in ('creado_por', 'actualizado_por'))
     group by 1 order by 1`,
  );
  const repite = new Map(repetidas.map((r) => [r.donde, r.hacia]));

  for (const col of columnas) {
    const comentario = col.comentario ?? "";
    const varias = (comentario.match(/\[(copia|foto|propio)\b/gi)?.length ?? 0) > 1;
    const m = varias ? null : ETIQUETA.exec(comentario);
    const pendiente = pendientes[col.donde];
    if (pendiente !== undefined) {
      if (m || PARECE_ETIQUETA.test(comentario))
        faltas.push(
          `${col.donde}: está en COPIAS_PENDIENTES (${pendiente}) y ya declara su clase; quítela (BD-19)`,
        );
      continue;
    }
    if (!m) {
      if (PARECE_ETIQUETA.test(comentario))
        faltas.push(`${col.donde}: su etiqueta de copia está mal escrita (BD-19)`);
      else if (PALABRA_COPIA.test(comentario))
        faltas.push(`${col.donde}: dice ser una copia y no declara su clase (BD-19)`);
      else if (repite.has(col.donde))
        faltas.push(
          `${col.donde}: repite un dato de ${repite.get(col.donde)} y no dice su clase (BD-19)`,
        );
      continue;
    }
    const [, amarrada, forma, amarre, foto, mostrar] = m;
    const origen = amarrada ?? foto ?? mostrar;
    if (origen === undefined) continue; // [propio]
    if (!(porNombre.has(origen) || (foto !== undefined && tablas.has(origen)))) {
      faltas.push(`${col.donde}: dice copiar ${origen}, que no existe (BD-19)`);
      continue;
    }
    if (forma === "clave" && !(await amarraPorClave(consultar, col, origen, amarre as string)))
      faltas.push(
        `${col.donde}: dice amarrarse por la clave ${amarre} y esa clave no la amarra a ${origen} (BD-19)`,
      );
    if (forma === "disparador" && !(await vigila(consultar, amarre as string, col, origen)))
      faltas.push(
        `${col.donde}: dice amarrarse por el disparador ${amarre}, que no la vigila: debe estar encendido, en la tabla de la copia o del original, al insertar y al cambiar (BD-19)`,
      );
    if (mostrar !== undefined && (await decide(consultar, col)))
      faltas.push(
        `${col.donde}: es una copia para mostrar y decide algo (índice, check, política o clave) (BD-19)`,
      );
  }

  for (const donde of Object.keys(pendientes))
    if (!porNombre.has(donde))
      faltas.push(`${donde}: está en COPIAS_PENDIENTES y no existe (BD-19)`);

  faltas.push(...(await faltasDeSuscripciones(consultar)));
  return faltas;
}

const literal = (s: string) => `'${s.replaceAll("'", "''")}'`;
const columnaDe = (tabla: string, num: string) =>
  `(select attname from pg_attribute where attrelid = ${tabla} and attnum = ${num})`;

/** La clave con ese nombre está validada y lleva esta columna hacia la del origen. */
async function amarraPorClave(
  consultar: Consultar,
  col: Columna,
  origen: string,
  nombre: string,
): Promise<boolean> {
  const [esquema, tabla, columna] = origen.split(".") as [string, string, string];
  const filas = await consultar<{ ok: number }>(
    `select 1 as ok from pg_constraint k, lateral generate_subscripts(k.conkey, 1) i
     where k.contype = 'f' and k.convalidated and cardinality(k.conkey) > 1 and k.conname = ${literal(nombre)}
       and k.conrelid = ${literal(`${col.esquema}.${col.tabla}`)}::regclass
       and k.confrelid = ${literal(`${esquema}.${tabla}`)}::regclass
       and ${columnaDe("k.conrelid", "k.conkey[i]")} = ${literal(col.columna)}
       and ${columnaDe("k.confrelid", "k.confkey[i]")} = ${literal(columna)}`,
  );
  return filas.length > 0;
}

/**
 * El disparador está en la tabla de la copia o en la del original, corre en una
 * sesión normal (ni apagado ni solo de réplica) y al insertar y al cambiar.
 */
async function vigila(
  consultar: Consultar,
  disparador: string,
  col: Columna,
  origen: string,
): Promise<boolean> {
  const [esquema, tabla, nombre] = disparador.split(".");
  const suya = `${esquema}.${tabla}`;
  if (!nombre || (suya !== `${col.esquema}.${col.tabla}` && !origen.startsWith(`${suya}.`)))
    return false;
  const filas = await consultar<{ ok: number }>(
    `select 1 as ok from pg_trigger g
     where g.tgrelid = to_regclass(${literal(suya)}) and g.tgname = ${literal(nombre)}
       and g.tgenabled in ('O', 'A') and not g.tgisinternal
       and (g.tgtype & 20) = 20`,
  );
  return filas.length > 0;
}

/**
 * Un índice, un check, una política, una clave, la condición de un disparador o
 * el cálculo de otra columna depende de ella.
 */
async function decide(consultar: Consultar, col: Columna): Promise<boolean> {
  const relacion = literal(`${col.esquema}.${col.tabla}`);
  const filas = await consultar<{ ok: number }>(
    `select 1 as ok from pg_depend d
     join pg_attribute a on a.attrelid = d.refobjid and a.attnum = d.refobjsubid
     where d.refclassid = 'pg_class'::regclass and d.refobjid = ${relacion}::regclass
       and a.attname = ${literal(col.columna)}
       and (d.classid in ('pg_constraint'::regclass, 'pg_policy'::regclass, 'pg_trigger'::regclass)
            or (d.classid = 'pg_attrdef'::regclass
                and exists (select 1 from pg_attrdef x where x.oid = d.objid and x.adnum <> a.attnum))
            or (d.classid = 'pg_class'::regclass
                and exists (select 1 from pg_index i where i.indexrelid = d.objid)))`,
  );
  return filas.length > 0;
}

async function faltasDeSuscripciones(consultar: Consultar): Promise<string[]> {
  const hay = await consultar<{ donde: string; funcion: string }>(
    `select n.nspname || '.' || c.relname || '.' || g.tgname as donde, fn.nspname || '.' || p.proname as funcion
     from pg_trigger g join pg_class c on c.oid = g.tgrelid join pg_namespace n on n.oid = c.relnamespace
     join pg_proc p on p.oid = g.tgfoid join pg_namespace fn on fn.oid = p.pronamespace
     where not g.tgisinternal and n.nspname = 'nucleo' and fn.nspname <> 'nucleo' order by 1`,
  );
  const faltas = hay
    .filter((h) => !(h.donde in SUSCRIPCIONES_A_OTRO_MODULO))
    .map(
      (h) =>
        `${h.donde}: ejecuta ${h.funcion}, de otro módulo, y no está en SUSCRIPCIONES_A_OTRO_MODULO (BD-19)`,
    );
  for (const clave of Object.keys(SUSCRIPCIONES_A_OTRO_MODULO))
    if (!hay.some((h) => h.donde === clave))
      faltas.push(`${clave}: está en SUSCRIPCIONES_A_OTRO_MODULO y no existe (BD-19)`);
  return faltas;
}

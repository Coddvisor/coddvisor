// Lectura y revisión de los archivos de migración (regla BD-15).
//
// Una migración ya aceptada no se toca: se corrige con otra migración.
// El candado guarda la huella de cada archivo para que un cambio se note.

import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

import { configuracion } from './configuracion.mjs';

export const CARPETA_MIGRACIONES = fileURLToPath(new URL('../migraciones/', import.meta.url));
export const ARCHIVO_CANDADO = fileURLToPath(new URL('../migraciones.candado.json', import.meta.url));

const NOMBRE_VALIDO = /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})_[a-z0-9]+(_[a-z0-9]+)*\.sql$/;

// Sentencias que quitan o cambian algo que ya existe. Solo valen en una
// migración que se declare de contracción.
const DESTRUCTIVAS = [
  [/\bdrop\s+(table|schema|column|function|procedure|index|type|domain|policy|trigger|view|materialized\s+view|constraint|role)\b/i, 'DROP'],
  [/\balter\s+table\b[^;]*\bdrop\b/i, 'ALTER TABLE ... DROP'],
  [/\balter\s+table\b[^;]*\brename\b/i, 'ALTER TABLE ... RENAME'],
  [/\balter\s+table\b[^;]*\balter\s+(column\s+)?\w+\s+(set\s+data\s+)?type\b/i, 'cambio de tipo de una columna'],
  [/(^|;)\s*truncate\b/im, 'TRUNCATE'],
  // Borrar de una tabla temporal de la transacción (pg_temp) no borra datos: el
  // portero cierra así el negocio que abrió una puerta de identidad. Cambio de
  // BD-15 del 26-nov-2026, tramo 2a de identidad.
  [/(^|;)\s*delete\s+from\s+(?!(only\s+)?"?pg_temp"?\s*\.)/im, 'DELETE'],
  [/\bdisable\s+(row\s+level\s+security|trigger)\b/i, 'DISABLE de seguridad por fila o de un disparador'],
  [/\bno\s+force\s+row\s+level\s+security\b/i, 'NO FORCE ROW LEVEL SECURITY'],
  // De la clase registrada salen el aislamiento y los permisos de cada tabla.
  // Cambiarla es cambiar qué reglas se le exigen: el registro solo se anexa.
  [/\bupdate\s+(only\s+)?("?nucleo"?\s*\.\s*)?"?tabla_registrada"?\b/i, 'UPDATE de nucleo.tabla_registrada'],
  [/\binsert\s+into\s+("?nucleo"?\s*\.\s*)?"?tabla_registrada"?\b[^;]*\bdo\s+update\b/i, 'INSERT ... ON CONFLICT DO UPDATE de nucleo.tabla_registrada'],
  // Con session_replication_role = replica la base no corre los disparadores:
  // ni los sellos ni los candados de los libros y del registro.
  [/\bsession_replication_role\b/i, 'cambio de session_replication_role, que apaga los disparadores'],
];

const MARCA_DE_CONTRACCION = /^--\s*contraer:\s*\S+/m;

// Olvidar a personas (la ley pide suprimir sus datos) no es contraer el
// esquema. Una migración que empieza con «-- olvidar: motivo» puede, y solo
// eso, y solo sobre las listas cerradas de configuracion.olvidar: quitarle el
// «not null» a una columna que se vacía al olvidar; apagar el candado de un
// libro que se vacía al olvidar y volver a encenderlo en la misma migración;
// borrar las huellas vencidas (con su condición) y las cuentas del proveedor.
// Las sentencias van sueltas, una por una, y con su esquema: dentro de otra
// sentencia no cuentan. Todo lo demás sigue siendo destructivo. Que la
// condición diga «vencidas» y que el libro solo se vacíe lo revisa una
// persona; que el libro quede con su candado lo revisa además BD-10 sobre la
// base migrada. Cambio de BD-15 del 11-dic-2026.
const MARCA_DE_OLVIDO = /^--\s*olvidar:\s*\S+/;
const NOMBRE = String.raw`[a-z_][a-z0-9_]*`;
const TABLA = String.raw`(${NOMBRE})\s*\.\s*(${NOMBRE})`;
// Al principio de una línea o después de otra sentencia: suelta.
const SUELTA = String.raw`(^|;)\s*`;
const QUITAR_NOT_NULL = new RegExp(String.raw`${SUELTA}alter\s+table\s+(?:only\s+)?${TABLA}\s+alter\s+(?:column\s+)?(${NOMBRE})\s+drop\s+not\s+null\s*;`, 'gim');
const CANDADO = (accion, candado) =>
  new RegExp(String.raw`${SUELTA}alter\s+table\s+(?:only\s+)?${TABLA}\s+${accion}\s+trigger\s+${candado}\s*;`, 'gim');
const BORRAR = new RegExp(String.raw`${SUELTA}delete\s+from\s+(?:only\s+)?${TABLA}\b([^;]*);`, 'gim');

// Lo permitido se cambia por «;»: así lo que venga después sigue viéndose como
// el principio de una sentencia y no se esconde detrás.
const enSuLugar = (antes) => `${antes};`;

// Devuelve el texto sin lo que una migración de olvido puede hacer, para
// revisar lo que queda como en cualquier otra, y anota en `violaciones` el
// candado de un libro que se apaga y no se vuelve a encender después.
function sinLoQuePermiteOlvidar(sql, nombre, violaciones) {
  const { tablasDeHuellas, tablasDeCuentasDelProveedor, librosQueSeVacian, columnasQueSeVacian, candadoDelLibro } = configuracion.olvidar;
  const nombreDe = (...partes) => partes.join('.').toLowerCase();

  let resto = sql.replace(QUITAR_NOT_NULL, (sentencia, antes, esquema, tabla, columna) =>
    (columnasQueSeVacian.includes(nombreDe(esquema, tabla, columna)) ? enSuLugar(antes) : sentencia));

  const pendientes = new Map();
  const sucesos = [
    ...[...resto.matchAll(CANDADO('disable', candadoDelLibro))].map((c) => ({ c, apaga: true })),
    ...[...resto.matchAll(CANDADO('enable', candadoDelLibro))].map((c) => ({ c, apaga: false })),
  ].filter(({ c }) => librosQueSeVacian.includes(nombreDe(c[2], c[3])))
    .sort((a, b) => a.c.index - b.c.index);
  for (const { c, apaga } of sucesos) {
    const tabla = nombreDe(c[2], c[3]);
    if (apaga) {
      pendientes.set(tabla, (pendientes.get(tabla) ?? 0) + 1);
    } else if ((pendientes.get(tabla) ?? 0) > 0) {
      pendientes.set(tabla, pendientes.get(tabla) - 1);
    } else {
      violaciones.push({ objeto: nombre, detalle: `Enciende el candado de ${tabla} sin haberlo apagado antes en la misma migración. Una migración de olvido lo apaga y lo vuelve a encender después, en ese orden.` });
    }
  }
  for (const [tabla, quedan] of pendientes) {
    if (quedan > 0) {
      violaciones.push({ objeto: nombre, detalle: `Apaga el candado de ${tabla} y no lo vuelve a encender en la misma migración. El libro quedaría sin candado.` });
    }
  }
  const soloLibrosQueSeVacian = (sentencia, antes, esquema, tabla) =>
    (librosQueSeVacian.includes(nombreDe(esquema, tabla)) ? enSuLugar(antes) : sentencia);
  resto = resto.replace(CANDADO('disable', candadoDelLibro), soloLibrosQueSeVacian)
    .replace(CANDADO('enable', candadoDelLibro), soloLibrosQueSeVacian);

  return resto.replace(BORRAR, (sentencia, antes, esquema, tabla, cola) => {
    const completa = nombreDe(esquema, tabla);
    // De las huellas, solo las vencidas: el borrado lleva su condición. Y
    // nada escondido adentro.
    const limpia = !/\b(delete|update|insert|merge|drop|truncate)\b/i.test(cola);
    const sePuede = limpia && ((tablasDeHuellas.includes(completa) && /\bwhere\b/i.test(cola))
      || tablasDeCuentasDelProveedor.includes(completa));
    return sePuede ? enSuLugar(antes) : sentencia;
  });
}

// Reemplazar el cuerpo de algo que ya existe tampoco es agregar: quien revisa
// ve una función entera y no qué cambió. Solo vale si la migración lo declara.
const REEMPLAZO = /\bcreate\s+or\s+replace\b/i;
const MARCA_DE_REEMPLAZO = /^--\s*reemplaza:\s*\S+/m;

export function huella(contenido) {
  return createHash('sha256').update(contenido).digest('hex');
}

export function sinComentarios(sql) {
  return sql.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/--[^\n]*/g, ' ');
}

export async function leerMigraciones(carpeta = CARPETA_MIGRACIONES) {
  const nombres = (await readdir(carpeta)).filter((n) => !n.startsWith('.')).sort();
  return Promise.all(nombres.map(async (nombre) => {
    const contenido = await readFile(path.join(carpeta, nombre), 'utf8');
    return { nombre, contenido, huella: huella(contenido) };
  }));
}

// Cómo queda escrito el candado: una línea por migración, en orden de punto
// de código, el mismo del migrador (no el del idioma de la computadora). Que la
// migración nueva quede siempre al final es lo que hace chocar a dos
// solicitudes que sellan una nueva cada una, y así la segunda tiene que traer
// main y su revisión vuelve a correr (CT-01, BD-15). Por eso el candado se
// escribe solo con «npm run candado»: uno escrito a mano fuera de orden se
// puede unir sin choque, y BD-15 lo rechaza.
const porPuntoDeCodigo = ([a], [b]) => (a < b ? -1 : a > b ? 1 : 0);

export function textoDelCandado(candado) {
  const ordenado = Object.fromEntries(Object.entries(candado).sort(porPuntoDeCodigo));
  return `${JSON.stringify(ordenado, null, 2)}\n`;
}

export async function leerTextoDelCandado(archivo = ARCHIVO_CANDADO) {
  try {
    return await readFile(archivo, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

export async function leerCandado(archivo = ARCHIVO_CANDADO) {
  try {
    return JSON.parse(await readFile(archivo, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return {};
    throw error;
  }
}

export function revisarArchivos(migraciones, candado, textoDelArchivo = null) {
  const violaciones = [];
  if (textoDelArchivo !== null && textoDelArchivo !== textoDelCandado(candado)) {
    violaciones.push({
      objeto: 'migraciones.candado.json',
      detalle: 'No está escrito como lo escribe «npm run candado»: una línea por migración, en orden. Corra «npm run candado» y suba el archivo. Escrito a mano, dos solicitudes con una migración nueva cada una podrían unirse sin chocar.',
    });
  }
  const marcas = new Map();

  for (const m of migraciones) {
    const partes = NOMBRE_VALIDO.exec(m.nombre);
    if (!partes) {
      violaciones.push({
        objeto: m.nombre,
        detalle: 'El nombre debe ser AAAAMMDDHHMMSS_descripcion.sql, en minúsculas y con guion bajo.',
      });
      continue;
    }
    const [, anio, mes, dia, hora, minuto, segundo] = partes.map(Number);
    const fecha = new Date(Date.UTC(anio, mes - 1, dia, hora, minuto, segundo));
    if (fecha.getUTCMonth() !== mes - 1 || fecha.getUTCDate() !== dia || hora > 23 || minuto > 59 || segundo > 59) {
      violaciones.push({ objeto: m.nombre, detalle: 'La fecha y hora del nombre no existen.' });
    }
    const marca = m.nombre.slice(0, 14);
    if (marcas.has(marca)) {
      violaciones.push({
        objeto: m.nombre,
        detalle: `Tiene la misma fecha y hora que ${marcas.get(marca)}. Cada migración lleva la suya.`,
      });
    }
    marcas.set(marca, m.nombre);

    const sql = sinComentarios(m.contenido);
    if (!MARCA_DE_CONTRACCION.test(m.contenido)) {
      const deOlvido = MARCA_DE_OLVIDO.test(m.contenido);
      const revisar = deOlvido ? sinLoQuePermiteOlvidar(sql, m.nombre, violaciones) : sql;
      for (const [patron, nombre] of DESTRUCTIVAS) {
        if (patron.test(revisar)) {
          violaciones.push({
            objeto: m.nombre,
            detalle: deOlvido
              ? `Contiene ${nombre}. Una migración de olvido solo agrega, y además vacía las columnas, apaga y vuelve a encender el candado de los libros y borra las tablas que dice configuracion.olvidar, cada cosa en su propia sentencia (BD-15). Si hace falta otra, se suma a esa lista a la vista.`
              : `Contiene ${nombre}. Las migraciones solo agregan; para quitar algo, el archivo lleva una línea «-- contraer: motivo» y va después de que ningún programa lo use.`,
          });
        }
      }
    }

    if (REEMPLAZO.test(sql) && !MARCA_DE_REEMPLAZO.test(m.contenido)) {
      violaciones.push({
        objeto: m.nombre,
        detalle: 'Contiene CREATE OR REPLACE. Lo nuevo se crea con CREATE a secas; para cambiar el cuerpo de algo que ya existe, el archivo lleva una línea «-- reemplaza: qué y por qué».',
      });
    }

    const sellada = candado[m.nombre];
    if (!sellada) {
      violaciones.push({
        objeto: m.nombre,
        detalle: 'No está en el candado. Corra «npm run candado» y suba el archivo migraciones.candado.json.',
      });
    } else if (sellada !== m.huella) {
      violaciones.push({
        objeto: m.nombre,
        detalle: 'El archivo cambió después de sellarse. Una migración aceptada no se edita: se corrige con una migración nueva.',
      });
    }
  }

  const presentes = new Set(migraciones.map((m) => m.nombre));
  for (const nombre of Object.keys(candado)) {
    if (!presentes.has(nombre)) {
      violaciones.push({ objeto: nombre, detalle: 'Está en el candado pero el archivo ya no existe. Una migración aceptada no se borra.' });
    }
  }

  // Una migración nueva siempre va después de todas las ya selladas.
  const selladas = migraciones.filter((m) => candado[m.nombre]).map((m) => m.nombre);
  const ultimaSellada = selladas.at(-1);
  for (const m of migraciones) {
    if (!candado[m.nombre] && ultimaSellada && m.nombre < ultimaSellada) {
      violaciones.push({
        objeto: m.nombre,
        detalle: `Es nueva pero su fecha es anterior a ${ultimaSellada}. Las migraciones nuevas van al final.`,
      });
    }
  }

  return violaciones;
}

export const reglaDeArchivos = {
  id: 'BD-15',
  titulo: 'Las migraciones llevan fecha, solo agregan y no se editan después de aceptadas',
};

// La copia de respaldo de una base: la saca, la restaura en una base desechable
// para probar que sirve, la cifra y deja listo lo que guardar.mjs sube al
// repositorio privado. La corre el flujo «Copias de respaldo»
// (.github/workflows/copias-de-respaldo.yml). La propuesta que lo decide es
// arquitectura/propuestas/copias-de-respaldo.md; la guía, LEEME.md.
//
// Uso: node herramientas/copias/copiar.mjs --base sistema --carpeta <carpeta> [--ensayo]
//
// Pasos, y por qué cada uno:
//   1. Mira la base: que sea la que dice --base (su tabla marca, y ninguna marca
//      de otra base en un esquema que esta no tiene), que el rol
//      que copia vea todas las filas (se salta la seguridad por fila) y qué
//      tablas tiene en los esquemas que la copia tiene que traer.
//   2. Copia con la herramienta de Supabase los tres archivos de su guía
//      (roles, esquema y datos), más la estructura de Auth y Storage y los
//      esquemas de proveedor de la base. Los datos, sin las tablas que la base
//      no copia (sinDatos y datosDelGuion, en configuracion.mjs).
//   3. Cuenta las filas de cada tabla en la copia y exige que estén todas las
//      tablas de la base: una tabla sin su bloque es una copia que no sirve. Y
//      que no esté ninguna de las que no se copian.
//   4. La restaura en la base desechable del runner, compara las filas de cada
//      tabla con las de la copia (cuántas son y qué dicen) y compara la forma de
//      los esquemas propios (dueños, permisos, seguridad por fila y políticas)
//      con la de la base. Si algo no coincide, se detiene: una copia que no se
//      restaura no cuenta (reglamento de la Ley 29733, art. 51.2).
//      Las tablas que no se copian tienen que quedar vacías.
//   5. Empaqueta, cifra con age para las llaves públicas, anota las dos huellas
//      y borra lo que no va cifrado del paquete. Con --ensayo, además abre lo
//      cifrado con la llave de prueba y exige que sea idéntico.
//
// Nada de lo que trae la base llega al registro público de la corrida: lo que
// dicen psql y la herramienta de Supabase va a archivos de la carpeta, y al
// registro solo llegan nombres de tablas y textoPublico().

import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmodSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ARCHIVOS, BASES, ESQUEMA_DE_LAS_CUENTAS, ESQUEMA_PUBLICO, LIMITES, VARIABLES } from './configuracion.mjs';
import {
  archivoDeLaCopia,
  etiquetaDeLaCopia,
  filasDeLaCopia,
  leerDestinatarios,
  tablasQueFaltan,
  tablasQueNoDebeTraer,
  textoPublico,
  textoSql,
  totalDeFilas,
} from './copia.mjs';
import { contarFilas, exigirQueCoincida, leer, leerLaEstructura, restaurarYComparar } from './restaurar.mjs';

// La herramienta de Supabase deja fuera a propósito el registro de versiones de
// Auth (lo escribe Supabase Auth en cada proyecto nuevo). Está en su guion de
// copia: «--exclude-table auth.schema_migrations».
export const TABLAS_QUE_SUPABASE_NO_COPIA = ['auth.schema_migrations'];

function paso(titulo) {
  console.log(`\n── ${titulo} ──`);
}

// Un programa de afuera (la herramienta de Supabase, tar, age). Lo que escribe
// va a un archivo del registro de la copia, nunca a la pantalla.
function correr(programa, argumentos, { registro, entorno = process.env, nombre }) {
  const r = spawnSync(programa, argumentos, { env: entorno, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
  writeFileSync(join(registro, `${nombre}.txt`), `${r.stdout ?? ''}\n${r.stderr ?? ''}`, { mode: 0o600 });
  if (r.error?.code === 'ENOENT') throw new Error(`No se encontró ${programa}. En el flujo lo instala un paso anterior.`);
  if (r.error) throw r.error;
  if (r.status !== 0) {
    const detalle = textoPublico(r.stderr || r.stdout, LIMITES.lineasDeErrorEnElRegistro);
    throw new Error(`${nombre}: ${programa} terminó con el código ${String(r.status)}.${detalle ? `\n${detalle}` : ''}`);
  }
  return r.stdout;
}

export function huella(ruta) {
  return createHash('sha256').update(readFileSync(ruta)).digest('hex');
}

function leerArgumentos(argv) {
  const valor = (nombre) => {
    const i = argv.indexOf(nombre);
    return i >= 0 ? argv[i + 1] : undefined;
  };
  const base = valor('--base');
  const carpeta = valor('--carpeta');
  if (!base || !Object.hasOwn(BASES, base)) {
    throw new Error(`Diga qué base se copia: --base ${Object.keys(BASES).join(' o --base ')}.`);
  }
  if (!carpeta) throw new Error('Diga en qué carpeta se arma la copia: --carpeta <carpeta>.');
  return { base, carpeta: resolve(carpeta), ensayo: argv.includes('--ensayo') };
}

function exigir(nombre) {
  const valor = process.env[nombre];
  if (!valor) throw new Error(`Falta la variable ${nombre}.`);
  return valor;
}

// Las marcas de las otras bases que caen en un esquema que esta base no tiene:
// si una existe, la conexión es de otra base. La de un esquema que las dos
// tienen no dice nada (Talento tiene control.migracion_aplicada, la marca del
// sistema).
export function marcasAjenas(base) {
  const { esquemas, marca } = BASES[base];
  return [...new Set(Object.values(BASES).map((b) => b.marca))]
    .filter((m) => m !== marca && !esquemas.includes(m.split('.')[0]))
    .sort();
}

// 1. La base: que sea la que se pidió, que quien copia vea todo y qué tablas tiene.
export function consultaDeLaBase(base) {
  const { esquemas, marca } = BASES[base];
  const lista = [...esquemas, ESQUEMA_DE_LAS_CUENTAS].map(textoSql).join(', ');
  const ajenas = marcasAjenas(base)
    .map((m) => `select 'ajena', ${textoSql(m)} where to_regclass(${textoSql(m)}) is not null\nunion all\n`)
    .join('');
  return `select 'version', current_setting('server_version')
union all
select 'zona_horaria', current_setting('TimeZone')
union all
select 've_todo', (select (rolsuper or rolbypassrls)::text from pg_catalog.pg_roles where rolname = current_user)
union all
select 'marca', (to_regclass(${textoSql(marca)}) is not null)::text
union all
${ajenas}
select case when exists (select 1 from pg_catalog.pg_attribute a
                          where a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped)
            then 'tabla' else 'sin_columnas' end,
       n.nspname || '.' || c.relname
from pg_catalog.pg_class c
join pg_catalog.pg_namespace n on n.oid = c.relnamespace
where c.relkind = 'r' and n.nspname in (${lista})`;
}

export function leerLaBase(filas, base) {
  const unico = (clave) => filas.find(([k]) => k === clave)?.[1];
  const version = unico('version');
  if (unico('marca') !== 'true') {
    throw new Error(`La base no tiene ${BASES[base].marca}: la conexión no es de ${BASES[base].proyecto}. Revise el secreto ${BASES[base].secreto}.`);
  }
  const ajena = filas.find(([k]) => k === 'ajena')?.[1];
  if (ajena) {
    const deQuien = Object.values(BASES).find((b) => b.marca === ajena)?.proyecto;
    throw new Error(`La base tiene ${ajena}, que es de ${deQuien}: la conexión no es de ${BASES[base].proyecto}. Revise el secreto ${BASES[base].secreto}.`);
  }
  if (unico('ve_todo') !== 'true') {
    throw new Error('El rol de la conexión no se salta la seguridad por fila: la copia saldría sin las filas de los negocios. Use el rol postgres (LEEME.md, paso 2).');
  }
  return {
    version,
    zonaHoraria: unico('zona_horaria'),
    tablas: filas.filter(([k]) => k === 'tabla').map(([, t]) => t),
    // Una tabla sin columnas (portero.marca: el portero solo la traba) no tiene
    // nada que copiar, y pg_dump no escribe su bloque. Se exige que esté vacía.
    sinColumnas: filas.filter(([k]) => k === 'sin_columnas').map(([, t]) => t),
  };
}

// Lo que recibe la herramienta de Supabase para copiar los datos: cada tabla que
// la base no copia va con su --exclude.
export function argumentosDeLosDatos(base) {
  const { sinDatos, datosDelGuion } = BASES[base];
  return ['--data-only', '--use-copy', ...[...sinDatos, ...datosDelGuion].flatMap((t) => ['--exclude', t])];
}

const SIN_ESQUEMAS_DE_PROVEEDOR = '-- Esta base no tiene esquemas de proveedor (copias/configuracion.mjs).\n';

function copiarConSupabase(base, conexion, carpeta, registro) {
  // La herramienta de Supabase corre pg_dump en un contenedor y baja su imagen
  // del registro que diga esta variable. El flujo la pone en ghcr.io, como el
  // ensayo de las migraciones: el registro de Amazon frena a quien baja sin cuenta.
  // La herramienta recibe la base solo por --db-url: ninguna otra conexión
  // heredada (PG..., las de la base de prueba) le llega.
  const entorno = Object.fromEntries(
    Object.entries(process.env).filter(([k]) => !k.startsWith('PG') && !k.startsWith('CODDVISOR_')),
  );
  const dump = (nombre, archivo, extra) =>
    correr('supabase', ['db', 'dump', '--db-url', conexion, '--file', join(carpeta, archivo), ...extra], { registro, entorno, nombre });
  // --keep-comments: sin él, la herramienta borra toda línea que empieza con
  // «--», también dentro del cuerpo de una función. Lo que comenta a propósito
  // (los roles de Supabase) queda como comentario, que no hace nada.
  dump('roles', ARCHIVOS.roles, ['--role-only', '--keep-comments']);
  dump('esquema', ARCHIVOS.esquema, ['--keep-comments']);
  dump('estructura-de-supabase', ARCHIVOS.estructuraDeSupabase, ['--schema', 'auth,storage', '--keep-comments']);
  // La herramienta deja fuera de la copia del esquema los que se llaman como uno
  // de la plataforma (pgmq, entre otros). Los nuestros se copian aparte, con
  // sus permisos: con --schema no tapa ninguno.
  const proveedor = BASES[base].esquemasDeProveedor;
  if (proveedor.length > 0) {
    dump('esquemas-de-proveedor', ARCHIVOS.esquemasDeProveedor, ['--schema', proveedor.join(','), '--keep-comments']);
  } else {
    writeFileSync(join(carpeta, ARCHIVOS.esquemasDeProveedor), SIN_ESQUEMAS_DE_PROVEEDOR, { mode: 0o600 });
  }
  dump('datos', ARCHIVOS.datos, argumentosDeLosDatos(base));
}

const LEEME_DE_LA_COPIA = (resumen) => `Copia de respaldo de ${resumen.proyecto} (${resumen.base}), del ${resumen.creada} (UTC).

Qué trae:
  ${ARCHIVOS.roles}                   los roles de la base, sin contraseñas
  ${ARCHIVOS.esquema}                  las tablas, funciones, permisos y reglas
  ${ARCHIVOS.estructuraDeSupabase}    la forma de Supabase Auth y Storage (solo para restaurar en una base de prueba)
  ${ARCHIVOS.datos}                    las filas, incluidas las cuentas de Supabase Auth
  ${ARCHIVOS.esquemasDeProveedor}   los esquemas nuestros que se llaman como uno de Supabase (pgmq)
  ${ARCHIVOS.conteo}                  cuántas filas trae cada tabla
${resumen.sinDatos.length > 0 ? `
Sin sus filas: ${resumen.sinDatos.join(', ')}. Se vuelven a llenar solas.
` : ''}
Qué no trae: las contraseñas de los roles, la bóveda de Supabase (la clave de
Resend), los secretos de las funciones, los archivos de Storage ni la
configuración de Auth. Se vuelven a poner después de restaurar.

Cómo se restaura: sistema/herramientas/copias/LEEME.md, en el repositorio de
Coddvisor. Contiene datos personales: no la deje abierta en ninguna carpeta
compartida y bórrela al terminar.
`;

export function copiar({ base, carpeta, ensayo }) {
  const conexion = exigir(VARIABLES.conexion);
  const administrador = exigir(VARIABLES.restaurarAdministrador);
  const destino = exigir(VARIABLES.restaurar);
  const destinatarios = leerDestinatarios(process.env[VARIABLES.destinatarios]);
  const llaveDeEnsayo = ensayo ? exigir(VARIABLES.llaveDeEnsayo) : null;

  if (existsSync(carpeta) && readdirSync(carpeta).length > 0) {
    throw new Error('La carpeta de la copia no está vacía: use una carpeta nueva.');
  }
  mkdirSync(carpeta, { recursive: true, mode: 0o700 });
  chmodSync(carpeta, 0o700);
  const registro = join(carpeta, 'registro');
  mkdirSync(registro, { mode: 0o700 });
  const creada = new Date();
  const etiqueta = etiquetaDeLaCopia(base, creada);

  paso(`Mirar ${BASES[base].proyecto}`);
  const laBase = leerLaBase(leer(conexion, VARIABLES.conexion, consultaDeLaBase(base)), base);
  // La forma de los esquemas propios, para compararla con la restaurada. Se lee
  // antes de copiar: si una migración llega justo en medio, la comparación
  // falla y la copia de la semana que viene la toma entera.
  const esquemasDeLaEstructura = [...BASES[base].esquemas, ESQUEMA_PUBLICO];
  const estructura = leerLaEstructura(conexion, VARIABLES.conexion, esquemasDeLaEstructura);
  console.log(`PostgreSQL ${laBase.version}. ${laBase.tablas.length} tablas que la copia tiene que traer y ${Object.keys(estructura).length} objetos cuya forma se compara.`);
  const conFilas = [...contarFilas(conexion, VARIABLES.conexion, laBase.sinColumnas)].filter(([, n]) => n > 0).map(([t]) => t);
  if (conFilas.length > 0) {
    throw new Error(`${conFilas.join(', ')} no tiene columnas y sí filas: la copia no las puede traer. No se copia.`);
  }

  paso('Copiar con la herramienta de Supabase');
  copiarConSupabase(base, conexion, carpeta, registro);
  const filas = filasDeLaCopia(readFileSync(join(carpeta, ARCHIVOS.datos), 'utf8'));
  const { sinDatos, datosDelGuion } = BASES[base];
  const deMas = tablasQueNoDebeTraer(filas, [...sinDatos, ...datosDelGuion]);
  if (deMas.length > 0) {
    throw new Error(`La copia trae ${deMas.join(', ')}, que no se copia${deMas.length === 1 ? '' : 'n'}. No se guarda.`);
  }
  const faltan = tablasQueFaltan(laBase.tablas, filas, [...TABLAS_QUE_SUPABASE_NO_COPIA, ...sinDatos]);
  if (faltan.length > 0) {
    throw new Error(`La copia no trae ${faltan.length} tabla${faltan.length === 1 ? '' : 's'} de la base: ${faltan.join(', ')}. No se guarda.`);
  }
  if (!filas.has(BASES[base].marca)) throw new Error(`La copia no trae ${BASES[base].marca}. No se guarda.`);
  console.log(`La copia trae ${filas.size} tablas.`);

  const resumen = {
    base,
    proyecto: BASES[base].proyecto,
    etiqueta,
    creada: creada.toISOString(),
    versionDeLaBase: laBase.version,
    herramienta: `copias de Coddvisor ${process.env.GITHUB_SHA?.slice(0, 12) ?? 'local'}, ${correr('supabase', ['--version'], { registro, nombre: 'version' }).trim().split('\n').at(-1)}`,
    tablas: filas.size,
    filas: totalDeFilas(filas),
    sinDatos,
  };
  // conteo.json va dentro de la copia: cuántas filas trae cada tabla y en qué
  // zona horaria están escritas sus fechas, para comparar al restaurarla
  // (restaurar.mjs).
  const conteo = { ...resumen, zonaHoraria: laBase.zonaHoraria, tablas: Object.fromEntries([...filas].sort()), esquemasDeLaEstructura, estructura };
  writeFileSync(join(carpeta, ARCHIVOS.conteo), `${JSON.stringify(conteo, null, 2)}\n`, { mode: 0o600 });
  writeFileSync(join(carpeta, ARCHIVOS.leeme), LEEME_DE_LA_COPIA(resumen), { mode: 0o600 });

  paso('Restaurar en una base de prueba y comparar');
  exigirQueCoincida(restaurarYComparar({ carpeta, administrador, destino, esUnaBaseDePrueba: true }), ' No se guarda.');
  // Lo que no se copia queda vacío: con el padrón vacío, la consulta no responde
  // hasta la carga siguiente (plan de R9, decisión 10).
  const conFilasRestauradas = [...contarFilas(administrador, VARIABLES.restaurarAdministrador, sinDatos)].filter(([, n]) => n > 0).map(([t]) => t);
  if (conFilasRestauradas.length > 0) {
    throw new Error(`${conFilasRestauradas.join(', ')} quedó con filas en la base de prueba, y no se copia. No se guarda.`);
  }
  console.log(`Se restauró entera: ${filas.size} tablas con las mismas filas que la copia, y los mismos dueños, permisos y reglas que la base.`);

  paso('Cifrar');
  const paquete = join(carpeta, `${etiqueta}.tar.gz`);
  correr('tar', ['-C', carpeta, '-czf', paquete, ...Object.values(ARCHIVOS)], { registro, nombre: 'tar' });
  const huellaDelContenido = huella(paquete);
  const llaves = join(carpeta, 'destinatarios.txt');
  writeFileSync(llaves, `${destinatarios.join('\n')}\n`, { mode: 0o600 });
  const archivo = join(carpeta, archivoDeLaCopia(etiqueta));
  correr('age', ['--encrypt', '--recipients-file', llaves, '--output', archivo, paquete], { registro, nombre: 'age' });

  if (ensayo) {
    const abierto = join(carpeta, 'abierto-con-la-llave-de-ensayo.tar.gz');
    correr('age', ['--decrypt', '--identity', llaveDeEnsayo, '--output', abierto, archivo], { registro, nombre: 'age-abrir' });
    if (huella(abierto) !== huellaDelContenido) throw new Error('Lo cifrado no se abre igual: la huella cambió.');
    rmSync(abierto);
    console.log('Ensayo: lo cifrado se abre con la llave de prueba y es idéntico.');
  }

  // Lo que no va cifrado no sale de aquí, y no queda ni en el runner.
  rmSync(paquete);
  for (const nombre of [ARCHIVOS.roles, ARCHIVOS.esquema, ARCHIVOS.estructuraDeSupabase, ARCHIVOS.datos, ARCHIVOS.esquemasDeProveedor]) {
    rmSync(join(carpeta, nombre));
  }

  const listo = {
    ...resumen,
    archivo: archivoDeLaCopia(etiqueta),
    bytes: statSync(archivo).size,
    huellaCifrada: huella(archivo),
    huellaDelContenido,
    destinatarios: destinatarios.length,
  };
  writeFileSync(join(carpeta, 'resumen.json'), `${JSON.stringify(listo, null, 2)}\n`, { mode: 0o600 });
  console.log(`\n✔ Copia lista y cifrada: ${listo.archivo} (${listo.tablas} tablas, ${listo.destinatarios} llave${listo.destinatarios === 1 ? '' : 's'}).`);
  return listo;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    copiar(leerArgumentos(process.argv.slice(2)));
  } catch (error) {
    console.error(`\n✘ ${error.message}\n`);
    process.exit(1);
  }
}

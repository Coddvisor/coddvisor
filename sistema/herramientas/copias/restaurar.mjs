// Restaurar una copia de respaldo en una base, y comparar lo que quedó.
//
// Es el mismo camino en la prueba de cada semana (copiar.mjs restaura cada copia
// en una base desechable del runner antes de guardarla) y en la prueba de cada
// trimestre con la llave de la fundadora (LEEME.md, «La prueba de cada
// trimestre»). Así lo que se prueba cada semana es lo que se usaría en una
// emergencia.
//
// Los pasos, en una sola transacción y con el rol postgres, como en un proyecto
// nuevo de Supabase (supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore):
//   1. roles.sql: los roles de Coddvisor, sin contraseñas.
//   2. Postgres se presta los roles que acaba de crear («set», sin heredar
//      nada), como hacen las migraciones. En Supabase postgres no es superusuario.
//      Y apaga los permisos por defecto del proyecto nuevo, que abrirían a anon
//      lo que la base le había cerrado (APAGAR_LOS_PERMISOS_POR_DEFECTO).
//   3. esquemas-de-proveedor.sql (pgmq, en la base de Talento) y esquema.sql,
//      en ese orden, sin sus cambios de dueño a los roles de Coddvisor ni las
//      líneas que dejan un disparador siempre encendido, y datos.sql (los datos
//      sin disparadores, como pide Supabase). Mientras postgres es el dueño de
//      todo, puede poner cada permiso, comentario y regla (copia.mjs,
//      separarLosDuenos).
//   4. Enciende los disparadores «siempre» que la base tenía. Van después de los
//      datos porque corren aunque se cargue sin disparadores: frenarían filas
//      que ya estaban y cambiarían sus fechas (copia.mjs, separarLosSiempre).
//   5. Les presta a esos roles el permiso de crear en los esquemas, que Postgres
//      exige al nuevo dueño, aplica los cambios de dueño apartados y vuelve a
//      dar los permisos de esos objetos actuando como su dueño (al cambiar de
//      dueño, Postgres pierde los que la base le daba a postgres mismo).
//   6. Devuelve todo lo prestado: queda como estaba en la base copiada.
// Si algo falla, la transacción se deshace entera: la base queda como estaba, y
// nunca con los datos puestos y las protecciones sin encender.
//
// Solo en una base de prueba (nunca en un proyecto real), antes de esos pasos, su
// administrador cambia las tablas de Supabase Auth y Storage por las de la copia:
// la imagen de Postgres de Supabase trae las de su versión, y la base real las
// tiene más nuevas.
//
// Uso, con la copia ya abierta en una carpeta (LEEME.md):
//   CODDVISOR_COPIA_RESTAURAR_ADMINISTRADOR=... CODDVISOR_COPIA_RESTAURAR=... \
//     node herramientas/copias/restaurar.mjs --carpeta <carpeta> --es-una-base-de-prueba

import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { entornoDeConexion, enmascarar } from '../migrador/psql.mjs';
import { ARCHIVOS, LIMITES, VARIABLES } from './configuracion.mjs';
import {
  consultaDeConteo,
  consultaDeLaEstructura,
  contenidoDeLaCopia,
  estructuraDe,
  estructurasQueNoCoinciden,
  huellaDeLasFilas,
  separarLosDuenos,
  separarLosSiempre,
  tablasQueNoCoinciden,
  textoPublico,
  textoSql,
} from './copia.mjs';

// Postgres se presta cada rol que administra (lo creó roles.sql) y que todavía
// no puede usar con «set». La lista queda en una tabla temporal de la
// transacción, para devolver exactamente esos.
export const PRESTAR_LOS_ROLES = `
create temp table copia_roles_prestados (rol name) on commit drop;
do $$
declare
  v_rol name;
begin
  for v_rol in
    select g.rolname
    from pg_catalog.pg_auth_members m
    join pg_catalog.pg_roles g on g.oid = m.roleid
    where m.member = (select oid from pg_catalog.pg_roles where rolname = current_user)
      and m.admin_option
      and not exists (
        select 1 from pg_catalog.pg_auth_members s
        where s.roleid = m.roleid and s.member = m.member and s.set_option)
    group by g.rolname
  loop
    execute format('grant %I to current_user with set true, inherit false', v_rol);
    insert into pg_temp.copia_roles_prestados values (v_rol);
  end loop;
end
$$;`;

// Un proyecto de Supabase da permisos por defecto a todo lo que postgres crea en
// public (anon, authenticated, service_role). pg_dump escribe los permisos de cada
// objeto contra los de fábrica de Postgres, no contra esos: si quedaran
// encendidos, una función de la que la base había quitado a anon (por ejemplo,
// public.sitio_equipo_dar_acceso) volvería a quedar abierta a cualquiera. Por
// eso, mientras restaura, postgres vuelve sus permisos por defecto a los de
// fábrica. Los de la base copiada vuelven solos: esquema.sql los escribe al
// final, después de todos los objetos.
export const APAGAR_LOS_PERMISOS_POR_DEFECTO = `
do $$
declare
  v_fila record;
  v_permiso record;
  v_clase text;
  v_esquema text;
  v_quien text;
begin
  for v_fila in
    select d.defaclobjtype, d.defaclnamespace, d.defaclacl, n.nspname
    from pg_catalog.pg_default_acl d
    left join pg_catalog.pg_namespace n on n.oid = d.defaclnamespace
    where d.defaclrole = (select oid from pg_catalog.pg_roles where rolname = current_user)
  loop
    v_clase := case v_fila.defaclobjtype
      when 'r' then 'tables' when 'S' then 'sequences' when 'f' then 'functions'
      when 'T' then 'types' when 'n' then 'schemas' end;
    if v_clase is null then
      raise exception 'Un permiso por defecto de una clase que esta restauración no conoce (%).', v_fila.defaclobjtype;
    end if;
    v_esquema := case when v_fila.defaclnamespace = 0 then '' else format(' in schema %I', v_fila.nspname) end;
    -- Lo que sobra respecto de lo de fábrica (en un esquema, lo de fábrica es nada).
    for v_permiso in
      select a.grantee, a.privilege_type
      from aclexplode(v_fila.defaclacl) a
      except
      select f.grantee, f.privilege_type
      from aclexplode(acldefault(case v_fila.defaclobjtype when 'S' then 's' else v_fila.defaclobjtype end::"char", (select oid from pg_catalog.pg_roles where rolname = current_user))) f
      where v_fila.defaclnamespace = 0
    loop
      v_quien := case when v_permiso.grantee = 0 then 'public' else format('%I', (select rolname from pg_catalog.pg_roles where oid = v_permiso.grantee)) end;
      execute format('alter default privileges for role %I%s revoke %s on %s from %s', current_user, v_esquema, v_permiso.privilege_type, v_clase, v_quien);
    end loop;
    -- Y lo de fábrica que falta (solo en los de toda la base).
    if v_fila.defaclnamespace = 0 then
      for v_permiso in
        select f.grantee, f.privilege_type
        from aclexplode(acldefault(case v_fila.defaclobjtype when 'S' then 's' else v_fila.defaclobjtype end::"char", (select oid from pg_catalog.pg_roles where rolname = current_user))) f
        except
        select a.grantee, a.privilege_type from aclexplode(v_fila.defaclacl) a
      loop
        continue when v_permiso.grantee = (select oid from pg_catalog.pg_roles where rolname = current_user);
        v_quien := case when v_permiso.grantee = 0 then 'public' else format('%I', (select rolname from pg_catalog.pg_roles where oid = v_permiso.grantee)) end;
        execute format('alter default privileges for role %I grant %s on %s to %s', current_user, v_permiso.privilege_type, v_clase, v_quien);
      end loop;
    end if;
  end loop;
end
$$;`;

// A cada rol que va a ser dueño, los permisos de usar y de crear en los esquemas
// de sus objetos, donde todavía no los tiene. Postgres exige al dueño nuevo poder
// crear en el esquema, y para volver a dar los permisos de su objeto tiene que
// poder nombrarlo (usar el esquema). Se devuelven al terminar.
export function prestarLaCreacion(roles, esquemas) {
  const lista = (valores) => `array[${valores.map(textoSql).join(', ')}]::name[]`;
  return `
create temp table copia_creacion_prestada (esquema name, rol name, permiso text) on commit drop;
do $$
declare
  v_rol name;
  v_esquema name;
  v_permiso text;
begin
  foreach v_rol in array ${lista(roles)} loop
    foreach v_esquema in array ${lista(esquemas)} loop
      foreach v_permiso in array array['usage', 'create'] loop
        if exists (select 1 from pg_catalog.pg_namespace where nspname = v_esquema)
           and not has_schema_privilege(v_rol, v_esquema, v_permiso) then
          execute format('grant %s on schema %I to %I', v_permiso, v_esquema, v_rol);
          insert into pg_temp.copia_creacion_prestada values (v_esquema, v_rol, v_permiso);
        end if;
      end loop;
    end loop;
  end loop;
end
$$;`;
}

export const DEVOLVER_LOS_ROLES = `
do $$
declare
  v_fila record;
begin
  if to_regclass('pg_temp.copia_creacion_prestada') is not null then
    for v_fila in select esquema, rol, permiso from pg_temp.copia_creacion_prestada loop
      execute format('revoke %s on schema %I from %I', v_fila.permiso, v_fila.esquema, v_fila.rol);
    end loop;
  end if;
  for v_fila in select rol from pg_temp.copia_roles_prestados loop
    execute format('revoke %I from current_user', v_fila.rol);
  end loop;
end
$$;`;

// Solo en una base de prueba: las tablas de Supabase Auth y Storage como las
// tiene la base copiada, y los permisos que un proyecto nuevo le da a postgres
// sobre ellas (leer y escribir filas, no cambiar su forma).
export const PREPARAR_LA_BASE_DE_PRUEBA_ANTES = `
drop schema if exists auth cascade;
drop schema if exists storage cascade;`;
export const PREPARAR_LA_BASE_DE_PRUEBA_DESPUES = `
grant usage on schema auth, storage to postgres;
grant select, insert, update, delete, truncate, references on all tables in schema auth, storage to postgres;
grant usage, select, update on all sequences in schema auth, storage to postgres;`;

// psql con VERBOSITY=sqlstate: de un error dice solo su código (por ejemplo
// 42501), nunca el valor de una fila. Lo que escribe va a la carpeta de la
// copia; al registro público llega solo textoPublico().
export function psql(cadena, variable, argumentos, { heredado = process.env, entrada } = {}) {
  const { entorno, contrasena } = entornoDeConexion(cadena, heredado, { variable, aplicacion: 'coddvisor-copias' });
  entorno.PGCONNECT_TIMEOUT = String(LIMITES.esperaParaConectarseS);
  enmascarar(contrasena, heredado);
  const r = spawnSync('psql', ['--no-psqlrc', '--quiet', '--set', 'ON_ERROR_STOP=1', '--set', 'VERBOSITY=sqlstate', ...argumentos], {
    env: entorno,
    input: entrada,
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024,
  });
  if (r.error?.code === 'ENOENT') throw new Error('No se encontró psql. En GitHub Actions viene con ubuntu-24.04; en otra computadora, instale el cliente de PostgreSQL 17.');
  if (r.error) throw r.error;
  if (r.status !== 0) {
    const detalle = textoPublico(r.stderr || r.stdout, LIMITES.lineasDeErrorEnElRegistro);
    throw new Error(`psql terminó con el código ${String(r.status)}.${detalle ? `\n${detalle}` : ''}`);
  }
  return r.stdout;
}

export function leer(cadena, variable, sql, opciones) {
  const salida = psql(cadena, variable, ['--no-align', '--tuples-only', '--field-separator', '\t', '--command', sql], opciones);
  return salida.split('\n').filter((l) => l !== '').map((l) => l.split('\t'));
}

// Cuántas filas tiene cada tabla, contadas por el administrador de la base de
// prueba: la seguridad por fila forzada no lo frena, así cuenta todas.
export function contarFilas(cadena, variable, tablas, opciones) {
  const restauradas = new Map();
  for (const [tabla, n] of leer(cadena, variable, consultaDeConteo(tablas), opciones)) {
    restauradas.set(tabla, Number(n));
  }
  return restauradas;
}

// Los ajustes con que la herramienta de Supabase escribe datos.sql: los que pone
// pg_dump, las comillas de --quote-all-identifier (un regconfig, como la
// configuración de búsqueda de la comunidad, sale «"spanish"») y la zona horaria
// de la base copiada. Con otros, el mismo valor se escribe distinto y su tabla
// parecería cambiada.
export function ajustesDeLectura(zonaHoraria) {
  return `set search_path = ''; set datestyle = ISO; set intervalstyle = postgres; set extra_float_digits = 3; set quote_all_identifiers = on; set timezone = ${textoSql(zonaHoraria)}`;
}

// La huella de las filas de cada tabla de la base restaurada, leídas con COPY y
// las mismas columnas que la copia. Una llamada por tabla, para no tener la base
// entera en memoria.
function huellasRestauradas(cadena, variable, contenido, zonaHoraria, opciones) {
  const ajustes = ajustesDeLectura(zonaHoraria);
  const huellas = new Map();
  for (const [tabla, { deDonde }] of contenido) {
    const salida = psql(cadena, variable, ['--command', ajustes, '--command', `COPY ${deDonde} TO STDOUT`], opciones);
    huellas.set(tabla, huellaDeLasFilas(salida.split('\n').slice(0, -1)));
  }
  return huellas;
}

// Los esquemas de los objetos cuyo dueño se aparta: «ALTER FUNCTION "portero"."f"(...)».
function esquemasDe(lineas) {
  const esquemas = new Set();
  for (const linea of lineas.split('\n')) {
    const m = /^ALTER [A-Z][A-Z ]*? "((?:[^"]|"")+)"\./.exec(linea);
    if (m) esquemas.add(m[1].replaceAll('""', '"'));
  }
  return [...esquemas].sort();
}

export function restaurar({ carpeta, administrador, destino, esUnaBaseDePrueba, heredado = process.env }) {
  const archivo = (nombre) => {
    const ruta = join(carpeta, nombre);
    if (!existsSync(ruta)) throw new Error(`La copia no tiene ${nombre}: no está completa.`);
    return ruta;
  };
  const opciones = { heredado };
  // Los esquemas de proveedor van antes que el resto: las funciones de la cola
  // usan los tipos de pgmq. Una copia de antes del 21-dic-2026 no trae el
  // archivo, y su base no tenía ninguno.
  const proveedor = join(carpeta, ARCHIVOS.esquemasDeProveedor);
  const esquemaEntero = `${existsSync(proveedor) ? `${readFileSync(proveedor, 'utf8')}\n` : ''}${readFileSync(archivo(ARCHIVOS.esquema), 'utf8')}`;
  const { resto: sinSiempre, siempre } = separarLosSiempre(esquemaEntero);
  const { resto, duenos, permisos, roles } = separarLosDuenos(sinSiempre);
  // Un esquema cuyo dueño es un rol de Coddvisor pediría además el permiso de
  // crear en la base entera. Ninguno lo es hoy: si aparece, se detiene en vez
  // de restaurar a medias.
  if (/^ALTER SCHEMA /m.test(duenos)) {
    throw new Error('La copia tiene un esquema cuyo dueño no es postgres. Esta restauración todavía no lo sabe hacer: agréguelo a restaurar.mjs, con su prueba.');
  }
  const sinDuenos = join(carpeta, 'esquema-sin-duenos.sql');
  const encenderSiempre = join(carpeta, 'encender-siempre.sql');
  const soloDuenos = join(carpeta, 'duenos.sql');
  const permisosOtraVez = join(carpeta, 'permisos-otra-vez.sql');
  writeFileSync(sinDuenos, resto, { mode: 0o600 });
  writeFileSync(encenderSiempre, siempre, { mode: 0o600 });
  writeFileSync(soloDuenos, duenos, { mode: 0o600 });
  writeFileSync(permisosOtraVez, permisos, { mode: 0o600 });
  try {
    if (esUnaBaseDePrueba) {
      psql(administrador, VARIABLES.restaurarAdministrador, [
        '--single-transaction',
        '--command', PREPARAR_LA_BASE_DE_PRUEBA_ANTES,
        '--file', archivo(ARCHIVOS.estructuraDeSupabase),
        '--command', PREPARAR_LA_BASE_DE_PRUEBA_DESPUES,
      ], opciones);
    }
    psql(destino, VARIABLES.restaurar, [
      '--single-transaction',
      '--file', archivo(ARCHIVOS.roles),
      '--command', PRESTAR_LOS_ROLES,
      '--command', APAGAR_LOS_PERMISOS_POR_DEFECTO,
      '--file', sinDuenos,
      '--file', archivo(ARCHIVOS.datos),
      '--file', encenderSiempre,
      ...(roles.length > 0
        ? ['--command', prestarLaCreacion(roles, esquemasDe(duenos)), '--file', soloDuenos, '--file', permisosOtraVez]
        : []),
      '--command', DEVOLVER_LOS_ROLES,
    ], opciones);
  } finally {
    rmSync(sinDuenos, { force: true });
    rmSync(encenderSiempre, { force: true });
    rmSync(soloDuenos, { force: true });
    rmSync(permisosOtraVez, { force: true });
  }
}

// La forma de los esquemas propios en una base (copia.mjs, consultaDeLaEstructura).
export function leerLaEstructura(cadena, variable, esquemas, opciones) {
  return estructuraDe(leer(cadena, variable, consultaDeLaEstructura(esquemas), opciones));
}

// Restaura y compara con lo que la copia trae adentro: las filas de cada tabla,
// por cuántas son (conteo.json) y por lo que dicen (datos.sql), y la forma de los
// esquemas propios (dueños, permisos, seguridad por fila y políticas). Devuelve lo
// que no coincide (vacío: la copia está entera).
export function restaurarYComparar({ carpeta, administrador, destino, esUnaBaseDePrueba, heredado = process.env }) {
  const conteo = JSON.parse(readFileSync(join(carpeta, ARCHIVOS.conteo), 'utf8'));
  const filas = new Map(Object.entries(conteo.tablas));
  restaurar({ carpeta, administrador, destino, esUnaBaseDePrueba, heredado });
  const restauradas = contarFilas(administrador, VARIABLES.restaurarAdministrador, [...filas.keys()], { heredado });
  const contenido = contenidoDeLaCopia(readFileSync(join(carpeta, ARCHIVOS.datos), 'utf8'));
  // Una copia de antes del 22-dic-2026 no dice su zona: es la de Supabase, UTC.
  const huellas = huellasRestauradas(administrador, VARIABLES.restaurarAdministrador, contenido, conteo.zonaHoraria ?? 'UTC', { heredado });
  const cambiadas = tablasQueNoCoinciden(new Map([...contenido].map(([tabla, { huella }]) => [tabla, huella])), huellas);
  const estructura = leerLaEstructura(administrador, VARIABLES.restaurarAdministrador, conteo.esquemasDeLaEstructura, { heredado });
  const distintas = estructurasQueNoCoinciden(conteo.estructura, estructura);
  return {
    filas,
    malas: [...new Set([...tablasQueNoCoinciden(filas, restauradas), ...cambiadas])].sort(),
    distintas,
    // Cómo quedó cada objeto distinto, en las dos bases: dueños, permisos y
    // reglas, que son públicos (los escriben las migraciones del repositorio).
    // Nunca filas.
    detalle: distintas.map((n) => ({ objeto: n, enLaBase: conteo.estructura[n] ?? '(no está)', restaurada: estructura[n] ?? '(no está)' })),
  };
}

// Si algo no coincide, se detiene y dice qué, sin cuántas filas.
export function exigirQueCoincida({ malas, distintas, detalle = [] }, despues = '') {
  const partes = [];
  if (malas.length > 0) partes.push(`${malas.length} tabla${malas.length === 1 ? '' : 's'} sin las mismas filas: ${malas.join(', ')}`);
  if (distintas.length > 0) partes.push(`${distintas.length} objeto${distintas.length === 1 ? '' : 's'} sin el mismo dueño, permisos o reglas: ${distintas.join(', ')}`);
  if (partes.length === 0) return;
  for (const { objeto, enLaBase, restaurada } of detalle.slice(0, 20)) {
    console.error(`  ${objeto}\n    en la base:  ${enLaBase}\n    restaurada:  ${restaurada}`);
  }
  throw new Error(`La copia se restauró, pero no quedó igual. ${partes.join('. ')}.${despues}`);
}

function principal() {
  const argumentos = process.argv.slice(2);
  const i = argumentos.indexOf('--carpeta');
  const carpeta = i >= 0 ? argumentos[i + 1] : undefined;
  if (!carpeta) throw new Error('Diga en qué carpeta está la copia abierta: --carpeta <carpeta>.');
  // Este programa solo restaura en una base de prueba: cambia las tablas de
  // Supabase Auth de la base que recibe. La restauración en un proyecto real es
  // una ceremonia aparte (LEEME.md, «Si hay que restaurar de verdad»).
  if (!argumentos.includes('--es-una-base-de-prueba')) {
    throw new Error('Este programa solo restaura en una base de prueba, y hay que decirlo: --es-una-base-de-prueba. Para un proyecto real, vea LEEME.md, «Si hay que restaurar de verdad».');
  }
  const administrador = process.env[VARIABLES.restaurarAdministrador];
  const destino = process.env[VARIABLES.restaurar];
  if (!administrador || !destino) {
    throw new Error(`Faltan ${VARIABLES.restaurarAdministrador} y ${VARIABLES.restaurar}: las direcciones de la base de prueba (LEEME.md).`);
  }
  const { filas, malas, distintas } = restaurarYComparar({ carpeta, administrador, destino, esUnaBaseDePrueba: true });
  exigirQueCoincida({ malas, distintas });
  console.log(`✔ La copia se restauró entera: ${filas.size} tablas con las mismas filas, y los mismos dueños, permisos y reglas que dice conteo.json.`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    principal();
  } catch (error) {
    console.error(`\n✘ ${error.message}\n`);
    process.exit(1);
  }
}

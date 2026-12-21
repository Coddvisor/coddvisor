// Una base de prueba igual a la de Supabase, para restaurar una copia, que no
// anota nada de lo que recibe.
//
// Uso: node herramientas/copias/base-de-prueba.mjs <nombre> <puerto>
// Lee la imagen de CODDVISOR_COPIA_IMAGEN y la contraseña de
// CODDVISOR_COPIA_CLAVE_DE_PRUEBA.
//
// Por qué no es un «servicio» del flujo: al terminar cada trabajo, GitHub publica
// en el registro de la corrida todo lo que anotó cada servicio. La imagen de
// Supabase anota cada orden que cambia la base y cada error con su detalle, y el
// detalle de un error de COPY trae la fila entera: un correo, un nombre. Un
// contenedor que arranca el propio paso no se publica. Y además, antes de
// usarla, la base se apaga el registro y se comprueba que quedó apagado.
//
// Arranca con el archivo de configuración de la imagen, como un proyecto de
// Supabase: sin él no se cargan pg_cron ni pg_net, y la copia de una base que
// los tiene (la de Talento, por su reloj) no se podría restaurar. Con él la
// imagen se levanta dos veces al empezar: se espera la segunda.

import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// Lo que la base deja de anotar. pgaudit (si la imagen lo trae) también.
export const SIN_REGISTRO = {
  log_statement: 'none',
  log_min_error_statement: 'panic',
  log_min_messages: 'fatal',
  log_error_verbosity: 'terse',
  log_min_duration_statement: '-1',
  log_duration: 'off',
  log_connections: 'off',
  log_disconnections: 'off',
};

const ESPERA = { vueltas: 90, cadaMs: 2000 };

// El archivo de configuración que trae la imagen, el de un proyecto de Supabase.
export const CONFIGURACION_DE_LA_IMAGEN = '/etc/postgresql/postgresql.conf';
// Cuántas veces dice la imagen que está lista antes de estarlo de verdad.
const ARRANQUES = 2;

// Cuántas veces arrancó. Lee lo que anotó la imagen al arrancar, antes de recibir
// nada, y no lo muestra: solo cuenta.
function arranques(nombre) {
  const r = spawnSync('docker', ['logs', nombre], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  return `${r.stdout ?? ''}${r.stderr ?? ''}`.split('database system is ready to accept connections').length - 1;
}

function esperar(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

function psql(puerto, clave, sql) {
  return spawnSync('psql', ['--no-psqlrc', '--quiet', '--tuples-only', '--no-align', '--set', 'ON_ERROR_STOP=1', '--command', sql], {
    env: { PATH: process.env.PATH, PGHOST: '127.0.0.1', PGPORT: String(puerto), PGUSER: 'supabase_admin', PGDATABASE: 'postgres', PGPASSWORD: clave, PGSSLMODE: 'disable', PGCONNECT_TIMEOUT: '5' },
    encoding: 'utf8',
  });
}

export function arrancar(nombre, puerto, { imagen, clave }) {
  if (!/^[a-z][a-z0-9-]*$/.test(nombre) || !/^\d{4,5}$/.test(String(puerto))) {
    throw new Error('Uso: base-de-prueba.mjs <nombre> <puerto>.');
  }
  const r = spawnSync('docker', [
    'run', '--detach', '--name', nombre,
    '--env', `POSTGRES_PASSWORD=${clave}`,
    // Solo se alcanza desde el mismo runner.
    '--publish', `127.0.0.1:${puerto}:5432`,
    imagen,
    'postgres', '-c', `config_file=${CONFIGURACION_DE_LA_IMAGEN}`,
  ], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`No arrancó la base de prueba ${nombre} (docker terminó con el código ${String(r.status)}).`);

  // Lista cuando ya arrancó por segunda vez y corrieron sus guiones de arranque:
  // existe el rol de Auth.
  let lista = false;
  for (let i = 0; i < ESPERA.vueltas && !lista; i += 1) {
    const q = arranques(nombre) >= ARRANQUES ? psql(puerto, clave, "select count(*) from pg_roles where rolname = 'supabase_auth_admin'") : null;
    lista = q?.status === 0 && q.stdout.trim() === '1';
    if (!lista) esperar(ESPERA.cadaMs);
  }
  if (!lista) throw new Error(`La base de prueba ${nombre} no quedó lista en ${(ESPERA.vueltas * ESPERA.cadaMs) / 1000} segundos.`);

  // ALTER SYSTEM no corre dentro de una transacción: una orden por vez.
  const ajustes = { ...SIN_REGISTRO };
  const pgaudit = psql(puerto, clave, "select count(*) from pg_settings where name = 'pgaudit.log'");
  if (pgaudit.status === 0 && pgaudit.stdout.trim() === '1') ajustes['pgaudit.log'] = 'none';
  for (const [ajuste, valor] of Object.entries(ajustes)) {
    const q = psql(puerto, clave, `alter system set ${ajuste} = '${valor}'`);
    if (q.status !== 0) throw new Error(`No se pudo apagar ${ajuste} en la base de prueba ${nombre}.`);
  }
  if (psql(puerto, clave, 'select pg_reload_conf()').status !== 0) throw new Error('No se pudo recargar la configuración de la base de prueba.');

  // Comprobarlo en una conexión nueva, que ya lee la configuración recargada.
  for (const [ajuste, valor] of Object.entries(ajustes)) {
    const q = psql(puerto, clave, `select current_setting('${ajuste}')`);
    const tiene = q.stdout.trim();
    if (q.status !== 0 || tiene !== valor) throw new Error(`La base de prueba ${nombre} sigue anotando: ${ajuste} quedó en «${tiene}». No se usa.`);
  }
  console.log(`Base de prueba ${nombre} lista en el puerto ${puerto}, sin registro.`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const [nombre, puerto] = process.argv.slice(2);
    const imagen = process.env.CODDVISOR_COPIA_IMAGEN;
    const clave = process.env.CODDVISOR_COPIA_CLAVE_DE_PRUEBA;
    if (!imagen || !clave) throw new Error('Faltan CODDVISOR_COPIA_IMAGEN y CODDVISOR_COPIA_CLAVE_DE_PRUEBA.');
    arrancar(nombre, puerto, { imagen, clave });
  } catch (error) {
    console.error(`\n✘ ${error.message}\n`);
    process.exit(1);
  }
}

// El flujo «Copias de respaldo» (.github/workflows/copias-de-respaldo.yml). Se
// lee como texto, igual que las pruebas de los otros flujos: lo que importa es
// poco y está escrito siempre de la misma forma. Lo que protege: la copia nunca
// queda en este repositorio público, una solicitud nunca llega a un secreto, cada
// paso ve solo lo que usa, y nada corre hasta que la fundadora lo encienda.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';
import { BASES, VARIABLES } from '../configuracion.mjs';

const leer = (ruta) => readFileSync(new URL(`../../../../${ruta}`, import.meta.url), 'utf8');
const flujo = leer('.github/workflows/copias-de-respaldo.yml');

function trabajo(id) {
  const inicio = flujo.search(new RegExp(`^  ${id}:\\s*$`, 'm'));
  assert.ok(inicio >= 0, `falta el trabajo ${id}`);
  const resto = flujo.slice(inicio + 1);
  const fin = resto.search(/^ {2}[a-z][a-z0-9-]*:\s*$/m);
  return fin < 0 ? resto : resto.slice(0, fin);
}

// Los pasos de un trabajo, cada uno desde su «- » hasta el siguiente.
function pasos(t) {
  const desde = t.indexOf('\n    steps:\n');
  assert.ok(desde >= 0);
  return t.slice(desde + 11).split(/\n(?= {6}- )/);
}

const ensayo = trabajo('ensayo');
const copiar = trabajo('copiar');

describe('cuándo corre', () => {
  test('cada semana, a mano, y el ensayo en las solicitudes que tocan las copias', () => {
    const on = flujo.slice(flujo.indexOf('\non:'), flujo.indexOf('\npermissions:'));
    const cron = /cron: '([^']+)'/.exec(on)?.[1];
    assert.ok(cron, 'falta el reloj');
    const [, , diaDelMes, mes, diaDeLaSemana] = cron.split(' ');
    // Una vez por semana: el reglamento pide al menos eso (art. 51.1).
    assert.deepEqual([diaDelMes, mes], ['*', '*']);
    assert.match(diaDeLaSemana, /^[0-6]$/);
    assert.match(on, /^ {2}workflow_dispatch:\s*$/m);
    assert.match(on, /^ {2}pull_request:\n {4}paths:\n(?: {6}- .*\n)+/m);
    for (const ruta of ['.github/workflows/copias-de-respaldo.yml', 'sistema/herramientas/copias/**', 'sistema/herramientas/migrador/psql.mjs']) {
      assert.ok(on.includes(`- '${ruta}'`), ruta);
    }
  });

  test('el ensayo corre solo en solicitudes, y la copia solo desde main y nunca en una solicitud', () => {
    assert.match(ensayo, /^ {4}if: github\.event_name == 'pull_request'$/m);
    assert.match(copiar, /^ {4}if: github\.event_name != 'pull_request' && github\.ref == 'refs\/heads\/main'$/m);
  });

  test('su propia fila, no la de la base real: una migración que espera aprobación no frena las copias', () => {
    const bloque = /^concurrency:\n((?: {2}.*\n)+)/m.exec(flujo)?.[1] ?? '';
    assert.match(bloque, /group: copias-/);
    assert.ok(!bloque.includes('base-real'));
  });
});

describe('lo que ve cada parte', () => {
  test('solo lee el repositorio', () => {
    assert.match(flujo, /^permissions:\n {2}contents: read$/m);
    assert.ok(!/^ {4}permissions:/m.test(flujo), 'ningún trabajo pide más permisos');
  });

  test('el ensayo no llega a ningún secreto ni a ningún entorno', () => {
    assert.ok(!ensayo.includes('secrets'));
    assert.ok(!ensayo.includes('vars.'));
    assert.ok(!/^ {4}environment:/m.test(ensayo));
  });

  test('la copia corre en el entorno «copias», con el secreto de cada base', () => {
    assert.match(copiar, /^ {4}environment: copias$/m);
    for (const [base, { secreto }] of Object.entries(BASES)) {
      assert.match(copiar, new RegExp(`- base: ${base}\\n {12}secreto: ${secreto}\\n`), base);
    }
  });

  test('ninguna acción de afuera ve un secreto: solo los pasos que corren nuestros programas', () => {
    for (const p of pasos(copiar)) {
      if (/^ {6}- (?:if: .*\n {8})?uses:/m.test(p) || /^ {8}uses:/m.test(p)) {
        assert.ok(!p.includes('secrets'), `una acción ve un secreto:\n${p}`);
      }
    }
  });

  test('la conexión a la base la ven solo el paso que pregunta si está y el que copia; el token, solo el que pregunta y el que guarda', () => {
    const conConexion = pasos(copiar).filter((p) => p.includes('secrets[matrix.secreto]'));
    const conToken = pasos(copiar).filter((p) => p.includes('secrets.CODDVISOR_COPIA_TOKEN'));
    assert.deepEqual(conConexion.map((p) => /name: (.*)/.exec(p)?.[1]), ['¿Están encendidas las copias?', 'Copiar, restaurar en la base de prueba y cifrar']);
    assert.deepEqual(conToken.map((p) => /name: (.*)/.exec(p)?.[1]), ['¿Están encendidas las copias?', 'Guardar en el repositorio privado y destruir las vencidas']);
  });

  test('los nombres del flujo son los que leen los programas', () => {
    for (const nombre of [VARIABLES.conexion, VARIABLES.token, VARIABLES.repositorio, VARIABLES.destinatarios, VARIABLES.restaurar, VARIABLES.restaurarAdministrador]) {
      assert.ok(copiar.includes(`${nombre}:`), nombre);
    }
    assert.ok(ensayo.includes(`${VARIABLES.llaveDeEnsayo}:`));
  });
});

describe('lo que nunca pasa', () => {
  test('nada se guarda en este repositorio público: ni artefactos ni caché', () => {
    assert.ok(!/upload-artifact|actions\/cache|cache:/.test(flujo));
  });

  test('toda acción va fijada por su huella', () => {
    for (const [, accion] of flujo.matchAll(/uses: (\S+)/g)) {
      if (accion.startsWith('./')) continue;
      assert.match(accion, /@[0-9a-f]{40}$/, accion);
    }
  });

  test('sin los secretos no hace nada: cada paso después de la pregunta depende de ella', () => {
    const lista = pasos(copiar);
    const pregunta = lista.findIndex((p) => p.includes('id: encendidas'));
    assert.ok(pregunta > 0);
    for (const p of lista.slice(pregunta + 1)) {
      assert.match(p, /if: steps\.encendidas\.outputs\.encendidas == 'true'/, p);
    }
    assert.match(lista[pregunta], /node herramientas\/copias\/encendidas\.mjs CODDVISOR_COPIA_CONEXION CODDVISOR_COPIA_TOKEN CODDVISOR_COPIA_REPOSITORIO CODDVISOR_COPIA_DESTINATARIOS$/m);
  });

  test('primero copia y prueba, después guarda: y guarda solo lo que copiar.mjs dejó cifrado', () => {
    const lista = pasos(copiar).map((p) => /run: (.*)/.exec(p)?.[1] ?? '');
    const iCopiar = lista.findIndex((r) => r.includes('copias/copiar.mjs'));
    const iGuardar = lista.findIndex((r) => r.includes('copias/guardar.mjs'));
    assert.ok(iCopiar >= 0 && iGuardar > iCopiar);
    assert.ok(!lista[iCopiar].includes('--ensayo'), 'la copia de verdad no es un ensayo');
    assert.ok(!copiar.includes('gh release'), 'solo guardar.mjs habla con el repositorio privado');
  });

  test('la imagen de las bases de prueba es la del ensayo de las migraciones, igual a la base real', () => {
    const imagen = /image: (ghcr\.io\/supabase\/postgres:\S+)/.exec(leer('.github/workflows/ensayo-en-supabase.yml'))?.[1];
    assert.ok(imagen);
    const imagenes = [...flujo.matchAll(/image: (\S+)/g)].map((m) => m[1]);
    assert.equal(imagenes.length, 4);
    for (const i of imagenes) assert.equal(i, imagen);
  });

  test('la CLI de Supabase es la misma versión que la del despliegue, y baja su imagen de ghcr.io', () => {
    const version = /setup-cli@\S+ # \S+\n\s+with:\n\s+version: (\S+)/.exec(leer('.github/workflows/desplegar-servicio.yml'))?.[1];
    assert.ok(version);
    const versiones = [...flujo.matchAll(/setup-cli@\S+ # \S+\n\s+with:\n\s+version: (\S+)/g)].map((m) => m[1]);
    assert.deepEqual(versiones, [version, version]);
    assert.equal([...flujo.matchAll(/SUPABASE_INTERNAL_IMAGE_REGISTRY: ghcr\.io/g)].length, 2);
  });

  test('cada trabajo tiene un tope de tiempo', () => {
    assert.match(ensayo, /^ {4}timeout-minutes: \d+$/m);
    assert.match(copiar, /^ {4}timeout-minutes: \d+$/m);
  });

  test('el ensayo prueba lo que la base real tiene y la imagen no: un Auth más nuevo', () => {
    assert.match(ensayo, /alter table auth\.users add column/);
    assert.match(ensayo, /create table auth\./);
    assert.match(ensayo, /copias\/copiar\.mjs --base "\$\{\{ matrix\.base \}\}" --carpeta "\$RUNNER_TEMP\/copia" --ensayo/);
    assert.match(ensayo, /copias\/restaurar\.mjs --carpeta "\$RUNNER_TEMP\/abierta" --es-una-base-de-prueba/);
  });
});

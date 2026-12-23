// El flujo «Copias de respaldo» (.github/workflows/copias-de-respaldo.yml). Se
// lee como texto, igual que las pruebas de los otros flujos: lo que importa es
// poco y está escrito siempre de la misma forma. Lo que protege: la copia nunca
// queda en este repositorio público, una solicitud nunca llega a un secreto, cada
// paso ve solo lo que usa, y nada corre hasta que la fundadora lo encienda.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';
import { BASES, RELOJES, VARIABLES } from '../configuracion.mjs';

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
const cuales = trabajo('cuales');
const copiar = trabajo('copiar');

describe('cuándo corre', () => {
  test('con los relojes de configuracion.mjs, a mano, y el ensayo en las solicitudes que tocan las copias', () => {
    const on = flujo.slice(flujo.indexOf('\non:'), flujo.indexOf('\npermissions:'));
    const crones = [...on.matchAll(/cron: '([^']+)'/g)].map((m) => m[1]);
    assert.deepEqual(crones.sort(), Object.values(RELOJES).sort(), 'los relojes del flujo son los de RELOJES');
    const [, , diaDelMes, mes, diaDeLaSemana] = RELOJES.semanal.split(' ');
    // Una vez por semana: el reglamento pide al menos eso (art. 51.1).
    assert.deepEqual([diaDelMes, mes], ['*', '*']);
    assert.match(diaDeLaSemana, /^[0-6]$/);
    // Cada noche: el plan de R9 para Talento.
    assert.deepEqual(RELOJES.diario.split(' ').slice(2), ['*', '*', '*']);
    assert.match(on, /^ {2}workflow_dispatch:\s*$/m);
    assert.match(on, /^ {2}pull_request:\n {4}paths:\n(?: {6}- .*\n)+/m);
    // También las migraciones: una nueva puede dejar algo que la copia no sabe restaurar.
    for (const ruta of ['.github/workflows/copias-de-respaldo.yml', 'sistema/herramientas/copias/**', 'sistema/herramientas/migrador/psql.mjs', 'sistema/base-de-datos/migraciones/**', 'paquetes/base/migraciones/**', 'paquetes/base/migraciones-comun/**', 'paquetes/base/migraciones-talento-comunidad/**', 'aplicaciones/servidor/src/migrar-talento.ts', 'aplicaciones/servidor/src/programar-trabajos.ts']) {
      assert.ok(on.includes(`- '${ruta}'`), ruta);
    }
  });

  test('el ensayo corre solo en solicitudes, y la copia solo desde main y nunca en una solicitud', () => {
    assert.match(ensayo, /^ {4}if: github\.event_name == 'pull_request'$/m);
    assert.match(cuales, /^ {4}if: github\.event_name != 'pull_request' && github\.ref == 'refs\/heads\/main'$/m);
    assert.match(copiar, /^ {4}if: github\.event_name != 'pull_request' && github\.ref == 'refs\/heads\/main' && needs\.cuales\.outputs\.bases != '\[\]'$/m);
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

  test('la copia corre en el entorno «copias», con las bases y los secretos que dice configuracion.mjs para su reloj', () => {
    assert.match(copiar, /^ {4}environment: copias$/m);
    assert.match(copiar, /^ {4}needs: cuales$/m);
    assert.match(copiar, /^ {8}include: \$\{\{ fromJSON\(needs\.cuales\.outputs\.bases\) \}\}$/m);
    assert.match(cuales, /^ {10}CODDVISOR_COPIA_RELOJ: \$\{\{ github\.event\.schedule \}\}$/m);
    assert.match(cuales, /run: node herramientas\/copias\/cuales\.mjs$/m);
  });

  test('la pregunta de qué se copia no ve ningún secreto ni ningún entorno', () => {
    assert.ok(!cuales.includes('secrets'));
    assert.ok(!/^ {4}environment:/m.test(cuales));
  });

  test('el ensayo prueba cada base de configuracion.mjs', () => {
    const enElEnsayo = [...ensayo.matchAll(/^ {10}- base: ([a-z]+)$/gm)].map((m) => m[1]);
    assert.deepEqual(enElEnsayo.sort(), Object.keys(BASES).sort());
  });

  test('ninguna acción de afuera ve un secreto: solo los pasos que corren nuestros programas', () => {
    for (const p of pasos(copiar)) {
      if (/^ {6}- (?:if: .*\n {8})?uses:/m.test(p) || /^ {8}uses:/m.test(p)) {
        assert.ok(!p.includes('secrets'), `una acción ve un secreto:\n${p}`);
      }
    }
  });

  test('la conexión y las llaves las ve solo el paso que copia; el token, solo el que guarda; el que pregunta, solo si están cargados', () => {
    const nombre = (p) => /name: (.*)/.exec(p)?.[1];
    const ve = (expresion) => pasos(copiar).filter((p) => new RegExp(`\\$\\{\\{ ${expresion} \\}\\}`).test(p)).map(nombre);
    assert.deepEqual(ve('secrets\\[matrix\\.secreto\\]'), ['Copiar, restaurar en la base de prueba y cifrar']);
    assert.deepEqual(ve('secrets\\.CODDVISOR_COPIA_DESTINATARIOS'), ['Copiar, restaurar en la base de prueba y cifrar']);
    assert.deepEqual(ve('secrets\\.CODDVISOR_COPIA_TOKEN'), ['Guardar en el repositorio privado y destruir las vencidas']);
    const pregunta = pasos(copiar).find((p) => p.includes('id: encendidas'));
    for (const [, valor] of pregunta.matchAll(/^ {10}CODDVISOR_[A-Z_]+: (.*)$/gm)) {
      assert.match(valor, /^\$\{\{ \S+ != '' && 'cargado' \|\| '' \}\}$/, valor);
    }
  });

  test('las llaves públicas van como secreto: si alguien pega la privada, GitHub la tapa', () => {
    assert.ok(!flujo.includes('vars.CODDVISOR_COPIA_DESTINATARIOS'));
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
    assert.match(lista[pregunta], /node herramientas\/copias\/encendidas\.mjs "CODDVISOR_COPIA_CONEXION=\$SECRETO_DE_LA_CONEXION" CODDVISOR_COPIA_TOKEN CODDVISOR_COPIA_REPOSITORIO CODDVISOR_COPIA_DESTINATARIOS$/m);
  });

  test('si falta la conexión, el aviso nombra el secreto de su base, que es el que se carga en el entorno «copias»', () => {
    const pregunta = pasos(copiar).find((p) => p.includes('id: encendidas'));
    assert.match(pregunta, /^ {10}SECRETO_DE_LA_CONEXION: \$\{\{ matrix\.secreto \}\}$/m);
    assert.match(pregunta, /^ {10}CODDVISOR_COPIA_CONEXION: \$\{\{ secrets\[matrix\.secreto\] != '' && 'cargado' \|\| '' \}\}$/m);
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
    assert.match(flujo, new RegExp(`^ {2}CODDVISOR_COPIA_IMAGEN: ${imagen.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'm'));
    const imagenes = [...flujo.matchAll(/image: (\S+)/g)].map((m) => m[1]);
    assert.deepEqual(imagenes, [imagen]);
  });

  test('RNF-PRI-04: el ensayo de Talento carga un padrón que la consulta lee, y la base restaurada no responde', () => {
    const lista = pasos(ensayo);
    const i = (texto) => lista.findIndex((p) => p.includes(texto));
    const iPadron = i('name: Un padrón cargado, que la consulta lee');
    const iCopiar = i('copias/copiar.mjs');
    const iNoResponde = i('name: La base restaurada no responde en la consulta del padrón');
    assert.ok(iPadron > 0 && iPadron < iCopiar && iCopiar < iNoResponde, 'carga, copia y después mira');
    assert.match(lista[iPadron], /insert into control\.padron_bloque/);
    assert.match(lista[iPadron], /insert into control\.padron_carga/);
    assert.match(lista[iPadron], /situacion_en_padron\('PE', '20', 1\) is not null/);
    assert.match(lista[iNoResponde], /situacion_en_padron\('PE', '20', 1\) is null/);
    assert.match(lista[iNoResponde], /for puerto in 5433 5434/);
    // Con su reloj programado, como la base real: pg_cron y pg_net van en la copia.
    assert.match(ensayo, /node aplicaciones\/servidor\/src\/programar-trabajos\.ts/);
  });

  test('el ensayo de Talento copia una base con gente: una vacía se restaura siempre y no prueba nada', () => {
    const lista = pasos(ensayo);
    const i = (texto) => lista.findIndex((p) => p.includes(texto));
    const iGente = i('-f herramientas/copias/ensayo-talento.sql');
    assert.ok(iGente > i('src/preparar-talento.ts') && iGente < i('copias/copiar.mjs'), 'con la base lista y antes de copiar');
    assert.match(lista[iGente], /^ {8}if: matrix\.base == 'talento'$/m);
    assert.match(lista[iGente], /ON_ERROR_STOP=1/);
    // Es gente inventada: no llega a la copia de verdad.
    assert.ok(!copiar.includes('ensayo-talento.sql'));
  });

  test('el ensayo falla a propósito a la mitad y mira que no quede nada, antes de restaurar en esa misma base', () => {
    const lista = pasos(ensayo);
    const iFalla = lista.findIndex((p) => p.includes('name: Una restauración que falla a la mitad no deja nada'));
    const iTrimestre = lista.findIndex((p) => p.includes('name: La prueba de cada trimestre'));
    assert.ok(iFalla > 0 && iFalla < iTrimestre);
    assert.match(lista[iFalla], /'select 1 \/ 0;' >> "\$RUNNER_TEMP\/danada\/datos\.sql"/);
    assert.match(lista[iFalla], /select count\(\*\) from pg_namespace/);
    for (const p of [lista[iFalla], lista[iTrimestre]]) assert.match(p, /CODDVISOR_COPIA_RESTAURAR: \S+@localhost:5434\//);
  });

  test('ninguna base donde se restaura una copia es un servicio del flujo: GitHub publica lo que anotan', () => {
    assert.ok(!/^ {4}services:/m.test(copiar), 'la copia de verdad no tiene servicios');
    const servicios = /^ {4}services:\n((?: {6}.*\n)+)/m.exec(ensayo)?.[1] ?? '';
    assert.deepEqual([...servicios.matchAll(/^ {6}([a-z-]+):$/gm)].map((m) => m[1]), ['origen']);
    assert.ok(!flujo.includes('docker logs'));
    // Las arranca base-de-prueba.mjs, antes de copiar, en sus puertos.
    const iBase = (t) => pasos(t).findIndex((p) => p.includes('copias/base-de-prueba.mjs restaurada 5433'));
    const iCopiar = (t) => pasos(t).findIndex((p) => p.includes('copias/copiar.mjs'));
    for (const t of [ensayo, copiar]) assert.ok(iBase(t) >= 0 && iBase(t) < iCopiar(t));
    assert.match(ensayo, /copias\/base-de-prueba\.mjs trimestral 5434/);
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

// El flujo semanal «REA al día» (.github/workflows/rea-al-dia.yml): REA es un
// programa ajeno, así que corre en un trabajo que solo lee, y el trabajo que
// escribe nunca lo corre ni instala nada. El flujo se lee como texto, igual que
// en las pruebas de bases.yml: lo que importa es poco y está escrito siempre de
// la misma forma.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';

const flujos = new URL('../../../../.github/workflows/', import.meta.url);
const flujo = readFileSync(new URL('rea-al-dia.yml', flujos), 'utf8');
// Las revisiones que exige la regla de main (en GitHub, Settings > Branches):
// desde el 3-dic-2026, la de sistema/ y la del monorepo nuevo. Si la regla
// cambia, cambia esta lista.
const OBLIGATORIAS = ['bases.yml', 'cimientos.yml'];

// Un trabajo del flujo: desde «  id:» hasta el trabajo que sigue.
function trabajo(id) {
  const inicio = flujo.search(new RegExp(`^  ${id}:\\s*$`, 'm'));
  assert.ok(inicio >= 0, `falta el trabajo ${id}`);
  const resto = flujo.slice(inicio + 1);
  const fin = resto.search(/^ {2}[a-z][a-z0-9-]*:\s*$/m);
  return fin < 0 ? resto : resto.slice(0, fin);
}

// Lo que va bajo una clave del trabajo (permissions:, env:...), sin la clave.
function bloque(t, clave) {
  return new RegExp(`^ {4}${clave}:\\n((?: {6}.*\\n)+)`, 'm').exec(t)?.[1] ?? '';
}

// El texto de cada «run:», de una línea o en bloque (run: |).
function comandos(texto) {
  const lineas = texto.split('\n');
  const hallados = [];
  for (let i = 0; i < lineas.length; i++) {
    const m = /^( *)(- )?run: *(.+)$/.exec(lineas[i]);
    if (!m) continue;
    if (!/^[|>][-+]?$/.test(m[3])) {
      hallados.push(m[3]);
      continue;
    }
    const sangria = m[1].length + (m[2] ? 2 : 0);
    const cuerpo = [];
    while (i + 1 < lineas.length && (lineas[i + 1].trim() === '' || lineas[i + 1].search(/\S/) > sangria)) cuerpo.push(lineas[++i]);
    hallados.push(cuerpo.join('\n'));
  }
  return hallados;
}

describe('cuándo corre', () => {
  test('cada semana y a mano, nunca por una solicitud ni por un cambio ajeno', () => {
    const on = flujo.slice(flujo.indexOf('\non:'), flujo.indexOf('\npermissions:'));
    const disparos = [...on.matchAll(/^ {2}([a-z_]+):/gm)].map((m) => m[1]);
    assert.deepEqual(disparos.sort(), ['schedule', 'workflow_dispatch']);
    assert.match(on, /- cron: '\d+ \d+ \* \* \d'/);
  });

  test('solo en el repositorio de Coddvisor y desde main', () => {
    assert.match(trabajo('lista'), /^ {4}if: github\.repository == 'Coddvisor\/coddvisor' && github\.ref == 'refs\/heads\/main'$/m);
  });

  test('una corrida a la vez, sin cancelar la que ya va', () => {
    assert.match(flujo, /^concurrency:\n {2}group: rea-al-dia\n {2}cancel-in-progress: false$/m);
  });
});

describe('REA corre sin permiso de escribir', () => {
  test('el flujo empieza leyendo, y el trabajo que corre REA no puede escribir nada', () => {
    assert.match(flujo, /^permissions:\n {2}contents: read\n\n/m);
    const permisos = bloque(trabajo('lista'), 'permissions');
    assert.ok(permisos, 'el trabajo «lista» debe decir sus permisos');
    assert.ok(!/write/.test(permisos), permisos);
  });

  test('sin la llave de GitHub guardada en la copia ni en el paso que arranca REA', () => {
    const t = trabajo('lista');
    assert.match(t, /- uses: actions\/checkout@[0-9a-f]{40} # v[\d.]+\n {8}with:\n {10}persist-credentials: false$/m);
    assert.ok(!bloque(t, 'env'), 'el trabajo «lista» no lleva ambiente propio: la llave iría a todos sus pasos');
    const paso = /- id: lista\n((?: {8}.*\n)+)/.exec(t)?.[1];
    assert.ok(paso, 'falta el paso «lista»');
    assert.match(paso, /al-dia\.mjs lista "\$VERSION"/);
    assert.ok(!/GH_TOKEN|github\.token|secrets\./.test(paso), paso);
  });

  test('el trabajo que escribe no arranca REA ni instala nada: solo revisa y aplica', () => {
    const t = trabajo('solicitud');
    assert.match(t, /^ {4}needs: lista$/m);
    for (const c of comandos(t)) {
      assert.ok(!/al-dia\.mjs lista|npx|npm (ci|i|install|run|exec)\b|rea-agents/.test(c), c);
    }
    assert.match(t, /al-dia\.mjs aplicar "\$RUNNER_TEMP\/lista\.json"/);
  });

  test('y lo que corre ahí es solo Node y archivos del repositorio, sin paquetes', () => {
    for (const archivo of ['../al-dia.mjs', '../rea.mjs']) {
      const texto = readFileSync(new URL(archivo, import.meta.url), 'utf8');
      const importa = [...texto.matchAll(/(?:from|import\()\s*'([^']+)'/g)].map((m) => m[1]);
      assert.ok(importa.length > 0, archivo);
      for (const modulo of importa) assert.match(modulo, /^(node:|\.\/)/, `${archivo} importa ${modulo}`);
    }
  });
});

describe('lo que sale de REA es un dato, nunca una orden', () => {
  test('ningún «run:» pone ${{ }} en el comando: los valores entran por el ambiente', () => {
    const todos = comandos(flujo);
    assert.ok(todos.length >= 6, `se esperaban los comandos del flujo, se hallaron ${todos.length}`);
    for (const c of todos) assert.ok(!c.includes('${{'), c);
  });

  test('la versión de la rama sale de la lista ya revisada, no del trabajo que corrió REA', () => {
    const t = trabajo('solicitud');
    assert.ok(!/needs\.lista\.outputs\.version/.test(t), 'el trabajo «solicitud» no debe usar la versión que dio «lista»');
    assert.match(t, /^ {6}LISTA: \$\{\{ needs\.lista\.outputs\.lista \}\}$/m);
  });

  test('los nombres que imprime «revisar» son los que lee el flujo', () => {
    const cli = readFileSync(new URL('../al-dia.mjs', import.meta.url), 'utf8');
    for (const nombre of ['version', 'hay_nueva']) {
      assert.match(cli, new RegExp(`${nombre}=\\$\\{`), `al-dia.mjs no imprime ${nombre}=`);
      assert.match(flujo, new RegExp(`steps\\.revisar\\.outputs\\.${nombre}\\b`), `el flujo no lee ${nombre}`);
    }
  });

  test('toda acción va fijada por su huella', () => {
    const acciones = [...flujo.matchAll(/uses: (\S+)/g)].map((m) => m[1]);
    assert.ok(acciones.length >= 4);
    for (const accion of acciones) assert.match(accion, /@[0-9a-f]{40}$/, accion);
  });
});

describe('la solicitud que abre se puede unir', () => {
  test('lanza cada revisión obligatoria, y cada una acepta que se la lance a mano', () => {
    // GitHub no arranca ninguna revisión en una solicitud que abre un flujo con
    // su llave: sin esta corrida, cada obligatoria esperaría para siempre.
    for (const archivo of OBLIGATORIAS) {
      const nombre = archivo.replaceAll('.', '\\.');
      assert.match(trabajo('solicitud'), new RegExp(`gh workflow run ${nombre} --ref "rea/al-dia-\\$REA_VERSION"`), `no lanza ${archivo}`);
      const texto = readFileSync(new URL(archivo, flujos), 'utf8');
      const on = texto.slice(texto.indexOf('\non:'), texto.indexOf('\npermissions:'));
      assert.match(on, /^ {2}workflow_dispatch:\s*$/m, `${archivo} no se puede lanzar a mano`);
    }
    assert.match(bloque(trabajo('solicitud'), 'permissions'), /^ {6}actions: write$/m);
  });

  test('la rama que busca para no repetir es la misma que crea', () => {
    assert.match(trabajo('lista'), /--head "rea\/al-dia-\$VERSION"/);
    assert.match(trabajo('solicitud'), /rama="rea\/al-dia-\$REA_VERSION"/);
  });
});

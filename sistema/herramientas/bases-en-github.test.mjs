// Lo que GitHub revisa en cada solicitud y en main (.github/workflows/bases.yml),
// según la decisión 2 de arquitectura/propuestas/desarrollo-aumentado.md: el
// sistema, con lo que lee del sitio, y en main sin que ninguna revisión se
// pierda. El sitio se revisa en su propio repositorio (Coddvisor/web) desde el
// 2-dic-2026.
//
// El flujo se lee como texto, igual que en las pruebas del despliegue: lo que
// importa es poco y está escrito siempre de la misma forma.

import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { describe, test } from 'node:test';

const FLUJOS = new URL('../../.github/workflows/', import.meta.url);
const flujo = readFileSync(new URL('bases.yml', FLUJOS), 'utf8');

// Un paso que corre npm run verificar, solo o dentro de un «run: |». Los
// comentarios que lo nombran no cuentan.
const VERIFICAR = /^ +(?:- run: )?npm run verificar$/m;

// Un trabajo del flujo: desde «  id:» hasta el trabajo que sigue.
function trabajo(id) {
  const inicio = flujo.search(new RegExp(`^  ${id}:\\s*$`, 'm'));
  assert.ok(inicio >= 0, `falta el trabajo ${id}`);
  const resto = flujo.slice(inicio + 1);
  const fin = resto.search(/^ {2}[a-z][a-z0-9-]*:\s*$/m);
  return fin < 0 ? resto : resto.slice(0, fin);
}

// Todos los trabajos de un flujo, con su id: lo que va bajo «jobs:».
function trabajosDe(texto) {
  const jobs = texto.slice(Math.max(0, texto.search(/^jobs:\s*$/m)));
  const inicios = [...jobs.matchAll(/^ {2}([a-z][a-z0-9-]*):\s*$/gm)];
  return inicios.map((m, i) => ({ id: m[1], texto: jobs.slice(m.index, inicios[i + 1]?.index) }));
}

// El paso de un trabajo que baja Coddvisor/web: lo que lleva bajo «with:» y dónde está.
function bajadaDelSitio(t) {
  const bajada = /- uses: actions\/checkout@[0-9a-f]{40} # v[\d.]+\n {8}with:\n((?: {10}.*\n)+)/g;
  const m = [...t.matchAll(bajada)].find((b) => /^ {10}repository: Coddvisor\/web$/m.test(b[1]));
  return m && { con: m[1], donde: m.index };
}

describe('lo que GitHub revisa en cada solicitud', () => {
  test('la revisión obligatoria conserva su nombre: con otro, ninguna solicitud se podría unir', () => {
    assert.match(trabajo('verificar'), /^\s+name: Reglas de la base, valores fijos y pruebas$/m);
  });

  test('corre en toda solicitud y en main, sin filtrar carpetas, para poder marcarla obligatoria', () => {
    const on = flujo.slice(flujo.indexOf('\non:'), flujo.indexOf('\npermissions:'));
    assert.match(on, /^ {2}pull_request:\s*$/m);
    assert.match(on, /^ {2}push:\n {4}branches: \[main\]$/m);
    assert.ok(!/paths/.test(on), 'sin filtro de carpetas: una solicitud que no toca una carpeta esperaría para siempre');
  });

  test('la revisión obligatoria baja el main del sitio en web/: sin él, los acuerdos con el sitio no se comparan', () => {
    // La copia va donde la busca herramientas/sitio.mjs, sin credenciales.
    const t = trabajo('verificar');
    const delSitio = bajadaDelSitio(t);
    assert.ok(delSitio, 'falta bajar Coddvisor/web');
    assert.match(delSitio.con, /^ {10}ref: main$/m);
    assert.match(delSitio.con, /^ {10}path: web$/m);
    assert.match(delSitio.con, /^ {10}persist-credentials: false$/m);
    assert.match(t, /- run: npm run verificar$/m);
  });

  test('el sitio ya no se arma aquí: tiene su propio repositorio', () => {
    assert.ok(!/^ {2}sitio:\s*$/m.test(flujo), 'el trabajo «sitio» volvió: el sitio vive en Coddvisor/web');
  });

  test('una solicitud no llega a ningún secreto', () => {
    assert.ok(!flujo.includes('secrets.'));
    assert.match(flujo, /^permissions:\n {2}contents: read$/m);
  });

  test('toda acción va fijada por su huella', () => {
    for (const [, accion] of flujo.matchAll(/uses: (\S+)/g)) {
      if (accion.startsWith('./')) continue;
      assert.match(accion, /@[0-9a-f]{40}$/, accion);
    }
  });
});

describe('en main ninguna revisión se cancela ni se reemplaza', () => {
  const bloque = /^concurrency:\n((?: {2}.*\n)+)/m.exec(flujo)?.[1] ?? '';

  test('en una solicitud, un cambio nuevo reemplaza la revisión anterior', () => {
    assert.match(bloque, /^ {2}cancel-in-progress: \$\{\{ github\.event_name == 'pull_request' \}\}$/m);
  });

  test('en main cada cambio tiene su propio grupo: no espera a otro ni lo reemplaza', () => {
    // Con un grupo por rama, GitHub deja esperando una sola corrida y cancela la
    // que esperaba antes: el 28-nov-2026 se perdió así la revisión de un cambio
    // de main, al unirse tres solicitudes en un minuto.
    assert.match(bloque, /^ {2}group: bases-\$\{\{ github\.event_name == 'pull_request' && github\.ref \|\| github\.sha \}\}$/m);
  });

  test('sin «queue: max», que GitHub no acepta junto a cancel-in-progress', () => {
    assert.ok(!/queue:/.test(bloque));
  });
});

describe('todo trabajo que corre verificar baja antes el main del sitio', () => {
  // El 2-dic-2026, al pasar el sitio a Coddvisor/web, solo la revisión de las
  // solicitudes aprendió a bajarlo. El despliegue del servicio, el del
  // repartidor y las migraciones a la base real fallaron en «verificar», y no
  // llegó nada a producción. Cada flujo arma su propia verificación: esta
  // prueba los mira todos.
  const conVerificar = readdirSync(FLUJOS)
    .filter((nombre) => /\.ya?ml$/.test(nombre))
    .flatMap((nombre) =>
      trabajosDe(readFileSync(new URL(nombre, FLUJOS), 'utf8')).map((t) => ({ ...t, flujo: nombre })),
    )
    .filter((t) => VERIFICAR.test(t.texto));

  test('hay más de un flujo que corre verificar: la prueba mira algo', () => {
    assert.ok(new Set(conVerificar.map((t) => t.flujo)).size > 1);
  });

  for (const t of conVerificar) {
    test(`${t.flujo}, trabajo «${t.id}»`, () => {
      const delSitio = bajadaDelSitio(t.texto);
      assert.ok(delSitio, 'falta bajar Coddvisor/web antes de npm run verificar');
      assert.match(delSitio.con, /^ {10}ref: main$/m);
      assert.match(delSitio.con, /^ {10}path: web$/m);
      assert.match(delSitio.con, /^ {10}persist-credentials: false$/m);
      assert.ok(delSitio.donde < t.texto.search(VERIFICAR), 'el sitio se baja después de verificar');
    });
  }
});

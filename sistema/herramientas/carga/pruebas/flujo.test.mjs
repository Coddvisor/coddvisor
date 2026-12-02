// El flujo «Prueba de carga» (.github/workflows/prueba-de-carga.yml). Se lee
// como texto, igual que las pruebas de los otros flujos. Lo que protege: corre
// solo a mano, desde main y con la aprobación de «base-real»; baja k6 de su
// página de versiones y lo compara con su huella antes de correrlo; apaga el
// informe de uso; y las sesiones de prueba las ve solo el paso que las usa.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';

import { ARCHIVOS, TIPOS_DE_ESCENARIO, VARIABLES } from '../revisar.js';

const leer = (ruta) => readFileSync(new URL(`../../../../${ruta}`, import.meta.url), 'utf8');
const flujo = leer('.github/workflows/prueba-de-carga.yml');
const dependencias = leer('sistema/dependencias.md');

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

const paso = (t, nombre) => {
  const p = pasos(t).find((x) => x.includes(`name: ${nombre}`));
  assert.ok(p, `falta el paso «${nombre}»`);
  return p;
};

const preparar = trabajo('preparar');
const cargar = trabajo('cargar');
const correr = paso(cargar, 'Correr la prueba');
const bajar = paso(cargar, 'Bajar k6 y comprobar su huella');

describe('cuándo corre', () => {
  test('solo a mano, con uno de los escenarios que sabe correr el guion', () => {
    const on = flujo.slice(flujo.indexOf('\non:'), flujo.indexOf('\npermissions:'));
    assert.match(on, /^ {2}workflow_dispatch:\s*$/m);
    assert.ok(!/^ {2}(push|pull_request|pull_request_target|schedule|workflow_run):/m.test(on), 'carga el proyecto real: nunca corre sola');
    const opciones = [...on.matchAll(/^ {10}- ([a-z]+)$/gm)].map((m) => m[1]);
    assert.deepEqual(opciones, Object.keys(TIPOS_DE_ESCENARIO));
  });

  test('solo desde main, en la fila de la base real y con la aprobación de «base-real»', () => {
    for (const t of [preparar, cargar]) assert.match(t, /^ {4}if: github\.ref == 'refs\/heads\/main'$/m);
    assert.match(flujo, /^concurrency:\n {2}group: base-real\n {2}cancel-in-progress: false\n/m);
    assert.match(cargar, /^ {4}environment: base-real$/m);
    assert.ok(!/environment:/.test(preparar), 'preparar no necesita el entorno');
  });

  test('cada máquina corre aunque otra falle, y cuántas son lo dice escenarios.json', () => {
    assert.match(cargar, /^ {6}fail-fast: false$/m);
    assert.match(cargar, /maquina: \$\{\{ fromJSON\(needs\.preparar\.outputs\.maquinas\) \}\}/);
    assert.match(paso(preparar, 'Leer cuántas máquinas usa el escenario'), /sistema\/herramientas\/carga\/escenarios\.json/);
  });
});

describe('k6', () => {
  const version = /^ {2}K6_VERSION: ([0-9.]+)$/m.exec(flujo)?.[1];
  const huella = /^ {2}K6_HUELLA: ([0-9a-f]+)$/m.exec(flujo)?.[1];

  test('la versión es la de dependencias.md y la huella es una SHA-256', () => {
    assert.ok(version, 'falta K6_VERSION');
    assert.match(dependencias, new RegExp(`^\\| k6 \\| ${version.replaceAll('.', '\\.')},`, 'm'));
    assert.match(huella ?? '', /^[0-9a-f]{64}$/);
  });

  test('se baja de la página de versiones de k6 y no corre si la huella no coincide', () => {
    assert.match(bajar, /"https:\/\/github\.com\/grafana\/k6\/releases\/download\/v\$\{K6_VERSION\}\/\$\{archivo\}\.tar\.gz"/);
    assert.match(bajar, /archivo="k6-v\$\{K6_VERSION\}-linux-amd64"/);
    assert.match(bajar, /--proto '=https'/);
    const compara = bajar.indexOf('sha256sum --check --strict');
    assert.ok(compara > 0 && compara < bajar.indexOf('tar -xzf'), 'la huella se compara antes de abrir el archivo');
    assert.match(bajar, /echo "\$\{K6_HUELLA\} {2}\$RUNNER_TEMP\/k6\.tar\.gz" \| sha256sum/);
  });

  test('el informe de uso va apagado, con la variable y con la opción', () => {
    assert.match(correr, /^ {10}K6_NO_USAGE_REPORT: 'true'$/m);
    assert.match(correr, /k6 run [^\n]*--no-usage-report [^\n]*sistema\/herramientas\/carga\/carga\.js"/);
  });
});

describe('lo que ve cada paso', () => {
  test('el único secreto es el de las sesiones, y solo lo ve el paso que corre k6', () => {
    const secretos = [...flujo.matchAll(/secrets\.([A-Z0-9_]+)/g)].map((m) => m[1]);
    assert.deepEqual([...new Set(secretos)], ['CODDVISOR_CARGA_SESIONES']);
    for (const p of pasos(cargar)) if (p !== correr) assert.ok(!/secrets\./.test(p));
    assert.ok(!/secrets\./.test(preparar));
  });

  test('los escenarios sin cuentas no reciben las sesiones', () => {
    const sinSesiones = Object.entries(TIPOS_DE_ESCENARIO).filter(([, t]) => !t.conSesiones).map(([n]) => n);
    assert.deepEqual(sinSesiones, ['comparacion']);
    assert.match(correr, new RegExp(`^ {10}${VARIABLES.sesiones}: \\$\\{\\{ inputs\\.escenario != 'comparacion' && secrets\\.CODDVISOR_CARGA_SESIONES \\|\\| '' \\}\\}$`, 'm'));
  });

  test('k6 recibe las variables que lee el guion, y el destino es el origen del panel', () => {
    for (const v of Object.values(VARIABLES)) assert.match(correr, new RegExp(`^ {10}${v}: `, 'm'));
    assert.match(correr, /CODDVISOR_CARGA_DESTINO: \$\{\{ vars\.CODDVISOR_ORIGEN \}\}/);
  });

  test('toda acción va fijada por su huella y ninguna guarda la credencial de git', () => {
    const usos = [...flujo.matchAll(/uses: ([^\s]+)/g)].map((m) => m[1]);
    assert.ok(usos.length > 0);
    for (const u of usos) assert.match(u, /@[0-9a-f]{40}$/, `${u} no va fijada por su huella`);
    const checkouts = (flujo.match(/uses: actions\/checkout@/g) ?? []).length;
    assert.equal((flujo.match(/persist-credentials: false/g) ?? []).length, checkouts);
  });

  test('los resúmenes quedan como artefacto, también si la prueba falló', () => {
    const subir = pasos(cargar).find((p) => p.includes('actions/upload-artifact@'));
    assert.ok(subir);
    assert.match(subir, /^ {8}if: always\(\)$/m);
    for (const archivo of Object.values(ARCHIVOS)) assert.ok(subir.includes(`/resultados/${archivo}`), `falta ${archivo}`);
  });
});

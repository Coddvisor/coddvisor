// Guardar una copia en el repositorio privado (guardar.mjs), con un GitHub de
// mentira que anota lo que se le pide. Lo que importa: nunca se sube a un
// repositorio que no sea privado, y nunca se destruye una copia vieja si la
// nueva no quedó entera.

import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { etiquetaDeLaCopia } from '../copia.mjs';
import { guardar } from '../guardar.mjs';

const RESUMEN = {
  base: 'sistema',
  proyecto: 'coddvisor-sistema',
  etiqueta: 'sistema-20261129-0917',
  creada: '2026-11-29T09:17:00.000Z',
  archivo: 'coddvisor-sistema-20261129-0917.tar.gz.age',
  bytes: 1000,
  huellaCifrada: 'c'.repeat(64),
  huellaDelContenido: 'd'.repeat(64),
  destinatarios: 2,
  tablas: 40,
  filas: 500,
  versionDeLaBase: '17.12',
  herramienta: 'prueba',
};

const dias = (n) => new Date(Date.UTC(2026, 10, 29) - n * 86400000);
const copia = (base, d) => ({ tagName: etiquetaDeLaCopia(base, dias(d)), createdAt: dias(d).toISOString() });
const VIEJAS = [
  { tagName: 'sistema-20261129-0917', createdAt: dias(0).toISOString() },
  ...[7, 14, 21, 28, 60, 90].map((d) => copia('sistema', d)),
  copia('sitio', 90),
  // Una publicación hecha a mano, vieja: no es de este programa y no se toca.
  { tagName: 'sistema-prueba-a-mano', createdAt: dias(200).toISOString() },
];

let carpeta;
beforeEach(() => {
  carpeta = mkdtempSync(join(tmpdir(), 'guardar-prueba-'));
  writeFileSync(join(carpeta, 'resumen.json'), JSON.stringify(RESUMEN));
});
afterEach(() => rmSync(carpeta, { recursive: true, force: true }));

function githubDeMentira({ visibilidad = 'PRIVATE', lista = VIEJAS, fallaAl } = {}) {
  const pedidos = [];
  const gh = (argumentos) => {
    const quien = `${argumentos[0]} ${argumentos[1]}`;
    pedidos.push(argumentos);
    if (fallaAl === quien) throw new Error(`GitHub no responde (${quien})`);
    if (quien === 'repo view') return JSON.stringify({ visibility: visibilidad, nameWithOwner: 'Coddvisor/coddvisor-copias' });
    if (quien === 'release list') return JSON.stringify(lista);
    return '';
  };
  return { gh, pedidos, quienes: () => pedidos.map((a) => `${a[0]} ${a[1]}`) };
}

const opciones = (gh, huellaDe = () => RESUMEN.huellaCifrada) => ({
  carpeta,
  repositorio: 'Coddvisor/coddvisor-copias',
  ahora: new Date('2026-11-29T10:00:00Z'),
  gh,
  huellaDe,
  carpetaTemporal: carpeta,
});

describe('guardar una copia', () => {
  test('mira que sea privado, sube, baja y compara, y recién entonces destruye las vencidas de su base', () => {
    const github = githubDeMentira();
    const { destruidas } = guardar(opciones(github.gh));
    assert.deepEqual(github.quienes(), ['repo view', 'release create', 'release download', 'release list', 'release delete', 'release delete']);
    assert.deepEqual(destruidas, [etiquetaDeLaCopia('sistema', dias(60)), etiquetaDeLaCopia('sistema', dias(90))]);
    assert.ok(!destruidas.includes('sistema-prueba-a-mano'));
    const borrados = github.pedidos.filter((a) => a[1] === 'delete');
    for (const a of borrados) assert.ok(a.includes('--cleanup-tag') && a.includes('--yes'));
    // La de la otra base no se toca.
    assert.ok(!borrados.some((a) => a[2].startsWith('sitio-')));
  });

  test('sube el archivo cifrado con sus notas, al repositorio que se pidió', () => {
    const github = githubDeMentira();
    guardar(opciones(github.gh));
    const subida = github.pedidos.find((a) => a[1] === 'create');
    assert.equal(subida[2], RESUMEN.etiqueta);
    assert.ok(subida[3].endsWith('.tar.gz.age'));
    assert.equal(subida[subida.indexOf('--repo') + 1], 'Coddvisor/coddvisor-copias');
    assert.ok(subida.includes('--notes-file'));
  });

  test('si el repositorio no es privado, no sube nada', () => {
    for (const visibilidad of ['PUBLIC', 'INTERNAL']) {
      const github = githubDeMentira({ visibilidad });
      assert.throws(() => guardar(opciones(github.gh)), /no es privado/);
      assert.deepEqual(github.quienes(), ['repo view']);
    }
  });

  test('si lo bajado no es idéntico, borra solo esa publicación y no destruye ninguna copia vieja', () => {
    const github = githubDeMentira();
    assert.throws(() => guardar(opciones(github.gh, () => 'e'.repeat(64))), /no quedó entera/);
    assert.deepEqual(github.quienes(), ['repo view', 'release create', 'release download', 'release delete']);
    assert.equal(github.pedidos.at(-1)[2], RESUMEN.etiqueta);
  });

  test('si GitHub no responde al subir, no borra nada; si no responde al bajar, borra solo la nueva', () => {
    const alSubir = githubDeMentira({ fallaAl: 'release create' });
    assert.throws(() => guardar(opciones(alSubir.gh)), /GitHub no responde/);
    assert.ok(!alSubir.quienes().includes('release delete'));

    const alBajar = githubDeMentira({ fallaAl: 'release download' });
    assert.throws(() => guardar(opciones(alBajar.gh)), /GitHub no responde/);
    const borradas = alBajar.pedidos.filter((a) => a[1] === 'delete').map((a) => a[2]);
    assert.deepEqual(borradas, [RESUMEN.etiqueta]);

    const alListar = githubDeMentira({ fallaAl: 'release list' });
    assert.throws(() => guardar(opciones(alListar.gh)), /GitHub no responde/);
    assert.ok(!alListar.quienes().includes('release delete'));
  });

  test('si tampoco puede borrar la nueva, dice cuál borrar a mano', () => {
    let borrar = 0;
    const github = githubDeMentira();
    const gh = (a) => {
      if (`${a[0]} ${a[1]}` === 'release delete') { borrar += 1; throw new Error('sin red'); }
      return github.gh(a);
    };
    assert.throws(() => guardar(opciones(gh, () => 'e'.repeat(64))), new RegExp(`bórrela a mano.*${RESUMEN.etiqueta}`, 's'));
    assert.equal(borrar, 1);
  });

  test('si la lista no trae la copia recién guardada, no destruye nada', () => {
    const github = githubDeMentira({ lista: VIEJAS.slice(1) });
    assert.throws(() => guardar(opciones(github.gh)), /no trae la copia que se acaba de guardar/);
    assert.ok(!github.quienes().includes('release delete'));
  });
});

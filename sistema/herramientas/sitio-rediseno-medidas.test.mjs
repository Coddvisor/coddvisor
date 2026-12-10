// Las medidas de la maqueta del rediseño del sitio
// (prototipos/sitio-rediseno/medidas.css) y las de la maqueta de Talento.
//
// Tarea 2 de prototipos/sitio-rediseno/tareas.md. La especificación pidió que el
// sitio y Talento se vean como una sola empresa: «las medidas se comparten»
// (decisión 3A del 9-dic-2026). Copiar a mano cada valor se desvía con el primer
// cambio, así que esta prueba falla si un valor compartido deja de ser el mismo
// que en prototipos/talento-rediseno/estilo.css.
//
// medidas.css tiene dos bloques:
// - el primero, «Compartidas con Talento»: cada medida debe existir en Talento
//   y valer lo mismo;
// - el segundo, «Solo del sitio»: lo que Talento no tiene. Ninguna de esas
//   medidas puede existir en Talento (si existiera, sería compartida).
//
// Cumple los criterios 6 y 11 de la especificación (esquinas y duraciones
// con nombre) y el 5 (espacios solo de la escala de EX-17).

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const RAIZ = fileURLToPath(new URL('../../', import.meta.url));
const TALENTO = readFileSync(join(RAIZ, 'prototipos/talento-rediseno/estilo.css'), 'utf8');
const SITIO = readFileSync(join(RAIZ, 'prototipos/sitio-rediseno/medidas.css'), 'utf8');

// La escala de espacios de EX-17 (arquitectura/bases/04-experiencia.md).
const ESCALA = [4, 8, 12, 16, 24, 32, 48, 64, 96, 128];
const MARCA_COMPARTIDAS = 'Compartidas con Talento';
const MARCA_SOLO_SITIO = 'Solo del sitio';

/** Las medidas (--nombre: valor) del primer bloque que abre con `abre`. */
function medidasDelBloque(css, abre) {
  const inicio = css.indexOf(abre);
  assert.notEqual(inicio, -1, `No encuentro «${abre}»`);
  const cuerpo = css.slice(inicio + abre.length, css.indexOf('\n}', inicio));
  const medidas = new Map();
  for (const m of cuerpo.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)) {
    medidas.set(m[1], m[2].replace(/\s+/g, ' ').trim());
  }
  return medidas;
}

/** El texto de medidas.css entre dos marcas de sección. */
function seccion(nombre, siguiente) {
  const inicio = SITIO.indexOf(`/* ---------- ${nombre}`);
  assert.notEqual(inicio, -1, `medidas.css debe abrir la sección «${nombre}»`);
  const fin = siguiente ? SITIO.indexOf(`/* ---------- ${siguiente}`) : SITIO.length;
  return SITIO.slice(inicio, fin);
}

const compartidas = medidasDelBloque(seccion(MARCA_COMPARTIDAS, MARCA_SOLO_SITIO), ':root {');
const soloDelSitio = medidasDelBloque(seccion(MARCA_SOLO_SITIO), ':root {');
const deTalento = medidasDelBloque(TALENTO, ':root, [data-tema] {');

describe('las medidas del sitio y las de Talento', () => {
  test('hay medidas compartidas', () => {
    assert.ok(compartidas.size >= 25, `solo ${compartidas.size} medidas compartidas`);
  });

  test('cada medida compartida existe en Talento y vale lo mismo', () => {
    const distintas = [];
    for (const [nombre, valor] of compartidas) {
      if (!deTalento.has(nombre)) distintas.push(`--${nombre}: Talento ya no la tiene`);
      else if (deTalento.get(nombre) !== valor) distintas.push(`--${nombre}: el sitio dice «${valor}» y Talento «${deTalento.get(nombre)}»`);
    }
    assert.deepEqual(distintas, [], 'las medidas compartidas se separaron; cámbielas en los dos lados o muévalas a «Solo del sitio»');
  });

  test('lo que es solo del sitio no existe en Talento', () => {
    assert.ok(soloDelSitio.size > 0, 'el bloque «Solo del sitio» no tiene medidas');
    const repetidas = [...soloDelSitio.keys()].filter((nombre) => deTalento.has(nombre));
    assert.deepEqual(repetidas, [], 'estas medidas ya existen en Talento: van en las compartidas');
  });

  test('el sitio no repite una medida en sus dos bloques', () => {
    const repetidas = [...soloDelSitio.keys()].filter((nombre) => compartidas.has(nombre));
    assert.deepEqual(repetidas, []);
  });

  test('criterio 5: los espacios son solo los de la escala de EX-17', () => {
    const espacios = [...compartidas, ...soloDelSitio].filter(([nombre]) => /^s-\d+$/.test(nombre)).map(([, valor]) => Number.parseFloat(valor));
    assert.equal(espacios.length, 10, 'la escala tiene diez espacios, de 4 a 128 px');
    assert.deepEqual([...espacios].sort((a, b) => a - b), ESCALA);
  });

  test('criterio 11: las duraciones con nombre son siete, y las de responder a la persona no pasan de 200 ms', () => {
    const duraciones = new Map([...compartidas, ...soloDelSitio].filter(([nombre]) => /^m-/.test(nombre)));
    const distintas = new Set([...duraciones.values()].map((d) => (d.endsWith('ms') ? Number.parseFloat(d) : Number.parseFloat(d) * 1000)));
    assert.equal(distintas.size, 7, `hay ${distintas.size} duraciones distintas: ${[...distintas].sort((a, b) => a - b).join(', ')} ms`);
    for (const nombre of ['m-in', 'm-out', 'm-press', 'm-panel', 'm-cerrar', 'm-slide']) {
      assert.ok(Number.parseFloat(duraciones.get(nombre)) <= 200, `${nombre} pasa de 200 ms (EX-17)`);
    }
  });

  test('criterio 6: las esquinas con nombre son cinco, la píldora entre ellas', () => {
    const esquinas = [...compartidas, ...soloDelSitio].filter(([nombre]) => /^r-/.test(nombre));
    assert.equal(esquinas.length, 5, `hay ${esquinas.length} esquinas con nombre`);
    assert.ok(esquinas.some(([nombre, valor]) => nombre === 'r-pildora' && Number.parseFloat(valor) >= 999), 'falta la píldora, redonda del todo');
  });

  test('el peso de los títulos no se comparte: los del sitio son livianos (400, y 350 sobre fondo oscuro)', () => {
    assert.ok(!compartidas.has('peso-titulo'), 'el sitio lleva títulos de peso 400, no los de 700 de Talento');
    assert.equal(soloDelSitio.get('peso-titulo-sitio'), '400');
    assert.equal(soloDelSitio.get('peso-titulo-sitio-oscuro'), '350');
  });
});

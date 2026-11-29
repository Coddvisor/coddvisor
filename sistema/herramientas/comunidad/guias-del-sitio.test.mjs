// Lo que lee el programa de la carga del equipo de los archivos del sitio.

import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { literal, sqlDeLasGuias } from './armar-carga.mjs';
import { guiasDelSitio, leerArticulo, leerHerramientas, leerTemas } from './guias-del-sitio.mjs';

const TEMAS = leerTemas(`export const temas = [
  { nombre: 'Planilla y beneficios', id: 'planilla', duda: 'x' },
  { nombre: 'Caja, cobros y reclamos', id: 'caja', duda: 'x' },
];`);

describe('las guías del sitio', () => {
  test('lee las de hoy: cada una con su tema, y la fecha solo en las legales', () => {
    const guias = guiasDelSitio();
    assert.ok(guias.length >= 27);
    const remype = guias.find((g) => g.codigo === 'remype');
    assert.deepEqual(remype, { codigo: 'remype', ruta: '/blog/remype/', titulo: remype.titulo, tema: 'planilla', verificada: remype.verificada });
    assert.match(remype.verificada, /^\d{4}-\d{2}-\d{2}$/);
    assert.equal(guias.find((g) => g.codigo === 'cierre-de-caja').verificada, null);
    assert.equal(guias.find((g) => g.codigo === 'gratificacion').ruta, '/herramientas/gratificacion/');
  });

  test('un artículo con una categoría que no es un tema no se adivina: falla y dice el archivo', () => {
    const texto = '---\ntitulo: "Una guía"\ncategoria: "Otra cosa"\nverificada: "2026-11-19"\n---\nTexto.';
    assert.throws(() => leerArticulo('una-guia.md', texto, TEMAS), /una-guia\.md.*Otra cosa/);
    assert.throws(() => leerArticulo('sin.md', 'Texto sin encabezado', TEMAS), /sin\.md/);
    assert.throws(() => leerArticulo('mala.md', '---\ntitulo: "x"\ncategoria: "Caja, cobros y reclamos"\nverificada: "19-11-2026"\n---\n', TEMAS), /AAAA-MM-DD/);
  });

  test('un artículo sin fecha es una guía que no se verifica contra una norma', () => {
    const guia = leerArticulo('cuadrar.md', '---\ntitulo: "Cuadrar la caja"\ncategoria: "Caja, cobros y reclamos"\n---\n', TEMAS);
    assert.deepEqual(guia, { codigo: 'cuadrar', ruta: '/blog/cuadrar/', titulo: 'Cuadrar la caja', tema: 'caja', verificada: null });
  });

  test('una herramienta sin su guía o con una dirección rara no pasa', () => {
    const lista = (cuerpo) => `export const herramientas: Herramienta[] = [\n  {\n${cuerpo}\n  },\n];`;
    assert.throws(() => leerHerramientas(lista("    href: '/herramientas/igv/',\n    categoria: 'Caja, cobros y reclamos',"), TEMAS), /guia/);
    assert.throws(() => leerHerramientas(lista("    href: '/otra/igv/',\n    guia: 'IGV',\n    categoria: 'Caja, cobros y reclamos',"), TEMAS), /no es una dirección/);
  });
});

describe('el SQL que arma', () => {
  test('cada valor va como literal bien cerrado: las comillas se doblan', () => {
    assert.equal(literal("¿Qué pasa si no 'cuadra'?"), "'¿Qué pasa si no ''cuadra''?'");
    assert.equal(literal(null), 'null');
    const sql = sqlDeLasGuias('PE', [{ codigo: 'a', ruta: '/blog/a/', titulo: "La 'a'", tema: 'caja', verificada: null }]);
    assert.match(sql, /\('PE', 'a', '\/blog\/a\/', 'La ''a''', 'caja', 'tema'\);/);
  });
});

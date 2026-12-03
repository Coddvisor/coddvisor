// Quién aprueba (arquitectura/bases/06-antes-de-unir.md, «Quién aprueba»):
// cualquier administrador del repositorio, también quien abrió la solicitud.
// Desde el 2-dic-2026; antes aprobaba solo el fundador.
//
// Esta prueba revisa los documentos que dicen la regla y la pared que la hace
// cumplir con las sesiones: si uno vuelve a darle a una sola persona lo que
// ahora aprueba cualquier administrador, falla. Las notas con fecha («aprobado
// por la fundadora el...») son historia y no cuentan.
//
// Desde el 3-dic-2026 revisa también los que dicen quién decide en el stack y
// en el set de desarrollo: decide cualquiera de los administradores.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';

const leer = (ruta) => readFileSync(new URL(`../../${ruta}`, import.meta.url), 'utf8');

// Los que dicen la regla, o la cumplen con las sesiones.
const QUE_DICEN_LA_REGLA = [
  'CLAUDE.md',
  'README.md',
  'LEEME.md',
  'arquitectura/bases/LEEME.md',
  'arquitectura/bases/06-antes-de-unir.md',
  '.github/pull_request_template.md',
  '.claude/LEEME.md',
  '.claude/hooks/pared-reglas.mjs',
  '.claude/hooks/pared.mjs',
];

// Los que dicen quién decide en el stack y en el set de desarrollo (desde el
// 3-dic-2026). Sus decisiones con fecha («Tomadas por el fundador») son historia.
const QUE_DICEN_QUIEN_DECIDE = [
  'arquitectura/research_notes/investigacion-del-stack-indice.md',
  'arquitectura/consultas/catalogo-skills.json',
  '.claude/skills/consultar-stack/SKILL.md',
  '.claude/skills/design-taste-frontend/SKILL.md',
  '.claude/skills/design-taste-frontend/ORIGEN.md',
  '.claude/skills/design-taste-frontend/references/medidas.md',
];

// Lo que le daría a una sola persona algo que aprueba o decide cualquier
// administrador. Se lee sin saltos de línea, porque una frase puede partirse
// entre dos.
const SOLO_DEL_FUNDADOR = [
  /\b(aprueba|aprueban|apruebe|une|unen|maneja|confirma|decide|cambia)\s+(solo\s+)?(el|la)\s+fundadora?\b/i,
  /\baprobaci[oó]n\s+(del|de\s+la)\s+fundadora?\b/i,
  /\bes\s+(del|de\s+la)\s+fundadora?\b/i,
  /\b(el|la)\s+fundadora?\s+(lo|la|los|las)\s+(aprueba|aprueben?|pide|pida|decide|une|una)\b/i,
  /\bsin\s+que\s+(él|ella)\s+lo\s+pida\b/i,
  /\bd[ií]gaselo\s+a\s+la\s+fundadora\b/i,
  /\btoman?\s+(solo\s+)?(el|la)\s+fundadora?\b/i,
  /\bpermiso\s+(al|del|a\s+la|de\s+la)\s+fundadora?\b/i,
  /\b(hasta\s+que|mientras|salvo\s+que)\s+(el|la)\s+fundadora?\s+(no\s+)?((lo|la|los|las)\s+)?(decida|apruebe|aprueben|cambie|pida)\b/i,
  /\bsi\s+(él|ella)\s+lo\s+pide\b/i,
  /\b(lo|la|los|las)\s+(aprueba|decide|cambia|pide)\s+(él|ella)\b/i,
];

describe('quién aprueba', () => {
  test('06-antes-de-unir.md dice que aprueba cualquier administrador, también quien abrió la solicitud', () => {
    const pagina = leer('arquitectura/bases/06-antes-de-unir.md');
    const seccion = pagina.split(/\n## /).find((s) => s.startsWith('Quién aprueba'));
    assert.ok(seccion, '06-antes-de-unir.md ya no tiene la sección «Quién aprueba»');
    const enUnaLinea = seccion.replace(/\s+/g, ' ');
    assert.match(enUnaLinea, /cualquier administrador del repositorio/);
    assert.match(enUnaLinea, /también quien abrió la solicitud/);
    assert.match(enUnaLinea, /`main` no le exige aprobaciones/);
    assert.match(enUnaLinea, /Una sesión de Claude no aprueba ni une/);
  });

  test('CLAUDE.md manda a esa sección', () => {
    assert.match(leer('CLAUDE.md').replace(/\s+/g, ' '), /06-antes-de-unir\.md`, «Quién aprueba»/);
  });

  for (const ruta of [...QUE_DICEN_LA_REGLA, ...QUE_DICEN_QUIEN_DECIDE]) {
    test(`${ruta} no le da a una sola persona lo que aprueba cualquier administrador`, () => {
      const texto = leer(ruta).replace(/\s+/g, ' ');
      for (const patron of SOLO_DEL_FUNDADOR) {
        const hallado = texto.match(patron);
        assert.equal(hallado, null, `${ruta} dice «${hallado?.[0]}». Desde el 2-dic-2026 lo aprueba un administrador del repositorio (06-antes-de-unir.md, «Quién aprueba»).`);
      }
    });
  }

  test('la pared, al negar unir o aprobar, dice que es de un administrador y no de la sesión', () => {
    const texto = leer('.claude/hooks/pared-reglas.mjs');
    for (const clave of ['unir', 'aprobar']) {
      const mensaje = texto.match(new RegExp(`\\n  ${clave}: '([^']*)'`))?.[1];
      assert.ok(mensaje, `la pared ya no tiene el mensaje «${clave}»`);
      assert.match(mensaje, /administrador del repositorio, no de una sesión/);
    }
  });
});

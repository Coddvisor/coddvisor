// Prueba que la vitrina de producción (prototipos/talento/vitrina.css) sigue
// siendo la copia de la maqueta del rediseño, y que la copia solo toca lo que
// está dentro de .vitrina.
//
// La fundadora pidió el 7-dic-2026 que producción sea idéntica a la maqueta.
// Si alguien cambia la maqueta y no vuelve a copiar, producción se queda
// atrás sin que nadie lo note; si alguien edita la copia a mano, la próxima
// copia borra su cambio. Esta prueba falla en los dos casos.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';
import { copiaActual, copiaDeLaMaqueta, MAQUETA, VITRINA } from './vitrina-de-talento.mjs';

describe('la vitrina de Talento es la copia de la maqueta', () => {
  test('la copia está al día', () => {
    const esperada = copiaDeLaMaqueta(readFileSync(MAQUETA, 'utf8'));
    assert.equal(
      copiaActual(readFileSync(VITRINA, 'utf8')),
      esperada,
      'vitrina.css no es la copia de la maqueta. Desde sistema/, corra: node herramientas/vitrina-de-talento.mjs',
    );
  });

  test('cada regla copiada se queda dentro de .vitrina', () => {
    const fuera = [];
    for (const linea of copiaActual(readFileSync(VITRINA, 'utf8')).split('\n')) {
      const t = linea.trim();
      if (!t || t === '}' || t.startsWith('@')) continue;
      const cabeza = t.slice(0, t.indexOf('{')).trim();
      if (/^(from|to|\d)/.test(cabeza)) continue;
      for (const s of cabeza.split(',').map((x) => x.trim())) {
        // El tema claro guarda sus colores en :root para que un bloque claro dentro de uno oscuro los recupere.
        if (!s.startsWith('.vitrina') && s !== ':root[data-tema="claro"]') fuera.push(s);
      }
    }
    assert.deepEqual(fuera, [], 'Estas reglas de la copia tocarían pantallas que todavía no son vitrina.');
  });
});

describe('cómo copia', () => {
  const maqueta = `
:root, [data-tema] { --franja: linear-gradient(90deg, red, blue); }
* { box-sizing: border-box; }
h1 { text-wrap: balance; }
:root { color-scheme: light; }
body { margin: 0; }
.shell-v .av { color: red; }
.av { display: grid; }
.desconocida { color: red; }
.av, .desconocida { gap: 2px; }
@container app (max-width: 700px) { .maestro { grid-template-columns: 1fr; } .av { width: 50cqw; } }
@keyframes flota { from { translate: 0 0; } to { translate: 0 -8px; } }
@keyframes flota { from { opacity: 0; } }
@keyframes otra { from { opacity: 0; } }
.flota { animation: flota 6s ease-in-out infinite alternate; }
`;
  const copia = copiaDeLaMaqueta(maqueta);

  test('pone .vitrina delante de cada selector y lleva la base a la vitrina', () => {
    assert.match(copia, /^\.vitrina, \.vitrina \[data-tema\] \{ --franja: /m);
    assert.match(copia, /^\.vitrina, \.vitrina \* \{ box-sizing: border-box; \}/m);
    assert.match(copia, /^\.vitrina h1 \{ text-wrap: balance; \}/m);
    assert.match(copia, /^\.vitrina \.av \{ display: grid; \}/m);
  });

  test('deja fuera el armazón de la maqueta, la raíz y las clases que no son de la vitrina', () => {
    assert.doesNotMatch(copia, /body|shell-v|color-scheme|desconocida/);
    assert.match(copia, /^\.vitrina \.av \{ gap: 2px; \}/m);
  });

  test('los cortes de la maqueta son cortes de la ventana', () => {
    assert.match(copia, /^@media \(max-width: 700px\) \{\n {2}\.vitrina \.maestro \{ grid-template-columns: 1fr; \}\n {2}\.vitrina \.av \{ width: 50vw; \}\n\}/m);
  });

  test('las animaciones llevan «v-» delante y vale la primera de cada nombre', () => {
    assert.match(copia, /^@keyframes v-flota \{ from \{ translate: 0 0; \} to \{ translate: 0 -8px; \} \}/m);
    assert.equal(copia.match(/@keyframes v-flota/g).length, 1);
    assert.doesNotMatch(copia, /@keyframes otra/);
    assert.match(copia, /animation: v-flota 6s/);
  });
});

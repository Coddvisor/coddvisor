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

const carpetaDeFlujos = new URL('../../.github/workflows/', import.meta.url);
const flujo = readFileSync(new URL('bases.yml', carpetaDeFlujos), 'utf8');

// Un trabajo del flujo: desde «  id:» hasta el trabajo que sigue.
function trabajo(id) {
  const inicio = flujo.search(new RegExp(`^  ${id}:\\s*$`, 'm'));
  assert.ok(inicio >= 0, `falta el trabajo ${id}`);
  const resto = flujo.slice(inicio + 1);
  const fin = resto.search(/^ {2}[a-z][a-z0-9-]*:\s*$/m);
  return fin < 0 ? resto : resto.slice(0, fin);
}

// Todos los trabajos de un flujo, como [id, texto].
function trabajosDe(texto) {
  const jobs = texto.slice(texto.search(/^jobs:\s*$/m));
  return jobs
    .split(/^(?= {2}[a-z][a-z0-9-]*:\s*$)/m)
    .slice(1)
    .map((t) => [/^ {2}([a-z][a-z0-9-]*):/.exec(t)[1], t]);
}

// El paso de un trabajo que baja el sitio: lo que va bajo su «with:», o nada.
function bajadaDelSitio(t) {
  const bajada = /- (?:if: .*\n {8})?uses: actions\/checkout@[0-9a-f]{40} # v[\d.]+\n {8}with:\n((?: {10}.*\n)+)/g;
  return [...t.matchAll(bajada)].find((m) => /repository: Coddvisor\/web$/m.test(m[1]));
}

describe('lo que GitHub revisa en cada solicitud', () => {
  test('la revisión obligatoria conserva su nombre: con otro, ninguna solicitud se podría unir', () => {
    assert.match(trabajo('verificar'), /^\s+name: Reglas de la base, valores fijos y pruebas$/m);
  });

  test('la revisión obligatoria espera al sistema y al ensayo en Supabase, y falla si alguno no terminó bien', () => {
    // Con la unión automática, GitHub une apenas pasan las obligatorias: lo que
    // ninguna de ellas espera, no frena.
    const t = trabajo('verificar');
    const otros = trabajosDe(flujo).map(([id]) => id).filter((id) => id !== 'verificar');
    assert.deepEqual(otros.sort(), ['ensayo-en-supabase', 'sistema']);
    const espera = /^ {4}needs: \[([^\]]+)\]$/m.exec(t)?.[1].split(', ') ?? [];
    assert.deepEqual(espera.sort(), otros);
    // Sin always(), si algo falla este trabajo se salta, y GitHub lo da por bueno.
    assert.match(t, /^ {4}if: \$\{\{ always\(\) \}\}$/m);
    for (const id of otros) assert.ok(t.includes(`\${{ needs.${id}.result }}`), id);
    assert.match(t, /!= success/);
  });

  test('una solicitud que no toca nada de lo que lee el sistema no lo corre; ante la duda, corre', () => {
    const pasos = trabajo('sistema').split(/\n {6}(?=- )/).slice(1);
    const [, decidir, ...resto] = pasos;
    assert.match(decidir, /^- id: decidir$/m);
    // Solo hacia main: la unión que arma GitHub se compara con la rama base.
    assert.match(decidir, /if: github\.event_name == 'pull_request' && github\.base_ref == 'main'$/m);
    assert.match(decidir, /continue-on-error: true/);
    assert.match(decidir, /node herramientas\/lo-que-lee\.mjs decidir/);
    // Todo lo demás corre salvo un «no» claro: vacío (main, o el paso falló) es sí.
    for (const paso of resto) assert.match(paso, /^(- | {8})if: steps\.decidir\.outputs\.corre != 'no'$/m, paso);
    // Y lo que la lista dice que no se lee se aparta antes de revisar.
    const indice = (texto) => resto.findIndex((paso) => paso.includes(texto));
    assert.ok(indice('lo-que-lee.mjs apartar') >= 0);
    assert.ok(indice('lo-que-lee.mjs apartar') < indice('npm run verificar'));
  });

  test('corre en toda solicitud y en main, sin filtrar carpetas, para poder marcarla obligatoria', () => {
    const on = flujo.slice(flujo.indexOf('\non:'), flujo.indexOf('\npermissions:'));
    assert.match(on, /^ {2}pull_request:\s*$/m);
    assert.match(on, /^ {2}push:\n {4}branches: \[main\]$/m);
    assert.ok(!/paths/.test(on), 'sin filtro de carpetas: una solicitud que no toca una carpeta esperaría para siempre');
  });

  test('la revisión del sistema baja el main del sitio en web/: sin él, los acuerdos con el sitio no se comparan', () => {
    // La copia va donde la busca herramientas/sitio.mjs, sin credenciales.
    const t = trabajo('sistema');
    const delSitio = bajadaDelSitio(t)?.[1];
    assert.ok(delSitio, 'falta bajar Coddvisor/web');
    assert.match(delSitio, /^ {10}ref: main$/m);
    assert.match(delSitio, /^ {10}path: web$/m);
    assert.match(delSitio, /^ {10}persist-credentials: false$/m);
    assert.match(t, /^ {8}run: npm run verificar$/m);
  });

  test('todo flujo que corre «npm run verificar» baja antes el main del sitio en web/', () => {
    // El 2-dic-2026, al unir la solicitud que sacó el sitio de aquí, solo la
    // revisión obligatoria lo bajaba: en los despliegues del servicio y del
    // repartidor y en las migraciones, las pruebas de los acuerdos fallaron y
    // ninguno publicó.
    const vistos = [];
    const sinSitio = [];
    for (const archivo of readdirSync(carpetaDeFlujos).filter((a) => /\.ya?ml$/.test(a))) {
      const texto = readFileSync(new URL(archivo, carpetaDeFlujos), 'utf8');
      for (const [id, t] of trabajosDe(texto)) {
        const corre = t.search(/^[^#\n]*npm run verificar\s*$/m);
        if (corre < 0) continue;
        vistos.push(`${archivo}: ${id}`);
        const sitio = bajadaDelSitio(t);
        const bien = sitio && sitio.index < corre && /^ {10}ref: main$/m.test(sitio[1])
          && /^ {10}path: web$/m.test(sitio[1]) && /^ {10}persist-credentials: false$/m.test(sitio[1]);
        if (!bien) sinSitio.push(`${archivo}: ${id}`);
      }
    }
    assert.ok(vistos.includes('bases.yml: sistema'), `no se encontró la revisión del sistema entre ${vistos.join(', ')}`);
    assert.deepEqual(sinSitio, [], 'estos trabajos corren «npm run verificar» sin bajar antes Coddvisor/web en web/');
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

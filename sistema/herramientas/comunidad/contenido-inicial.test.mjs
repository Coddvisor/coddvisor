// Las preguntas de ejemplo, leídas del documento aprobado, y la migración que
// las carga: que el programa las lea bien y que la migración diga lo mismo que
// el documento (comunidad-contenido-inicial.md, «Cómo se carga»: «SE ROMPE SI el
// archivo de datos y este documento se separan»).

import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, test } from 'node:test';

import { codigoDeRubro, ejemplosParaCargar, MIGRACIONES, sqlDeLosEjemplos } from './armar-carga.mjs';
import { contenidoInicial, leerContenido, leerPregunta, leerSaleDe } from './contenido-inicial.mjs';
import { guiasDelSitio } from './guias-del-sitio.mjs';

const migraciones = () => readdirSync(MIGRACIONES).filter((n) => n.endsWith('.sql')).sort().map((n) => readFileSync(join(MIGRACIONES, n), 'utf8'));

// La misma regla que comunidad.exigir_texto (CV327): lo que parece una dirección web.
const PARECE_ENLACE = [
  /(https?:|https?\/\/|www\.)/i,
  /[A-Za-z0-9-]\.[a-z]{2,}\//,
  /\b[A-Za-z0-9][A-Za-z0-9-]*\.(com|net|org|pe|co|me|io|app|shop|store|online|site|xyz|ly|gl|info|biz|link|page|lat|club|top|blog|tv|to|gg|es|mx|ar|cl|ec|bo|us)\b/,
];

describe('«Sale de»', () => {
  test('cada fecha vale para las guías que la preceden; lo que sigue son las normas, sin enlaces', () => {
    const { fuentes, normas } = leerSaleDe(
      'Sale de: [Gratificación](https://www.coddvisor.com/herramientas/gratificacion/), verificada el 19-nov-2026; [A](/blog/a/) y [B](/blog/b/), verificadas el 2-dic-2026; y [C](/blog/c/). Ley 27735. Revísela con su contador.',
      'planilla-01');
    assert.deepEqual(fuentes, [
      { ruta: '/herramientas/gratificacion/', fecha: '2026-11-19' },
      { ruta: '/blog/a/', fecha: '2026-12-02' },
      { ruta: '/blog/b/', fecha: '2026-12-02' },
      { ruta: '/blog/c/', fecha: null },
    ]);
    assert.equal(normas, 'Ley 27735. Revísela con su contador.');
  });

  test('lo que no reconoce lo dice con el código, nunca adivina', () => {
    assert.throws(() => leerSaleDe('Sale de: la ley.', 'caja-01'), /caja-01/);
    assert.throws(() => leerSaleDe('Sale de: [A](/blog/a/), verificada el 1-xyz-2026.', 'caja-02'), /caja-02.*xyz/);
    assert.throws(() => leerSaleDe('Sale de: [A](/blog/a/). Vea https://ejemplo.test', 'caja-03'), /caja-03.*enlace/);
    // Un enlace que no es a una guía, también antes de la última guía: no se pierde en silencio.
    assert.throws(() => leerSaleDe('Sale de: [A](https://otra.test/blog/a/); [B](/blog/b/). Ley 1.', 'caja-04'), /caja-04.*enlace/);
    // Una fecha que no se lee, un día que no existe.
    assert.throws(() => leerSaleDe('Sale de: [A](/blog/a/), verificada el 19 de noviembre de 2026. Ley 1.', 'caja-05'), /caja-05.*fecha/);
    assert.throws(() => leerSaleDe('Sale de: [A](/blog/a/), verificada el 31-nov-2026.', 'caja-06'), /caja-06.*no es un día/);
    // «verificada», en singular, después de dos guías: ¿de cuál es? Que lo diga el documento.
    assert.throws(() => leerSaleDe('Sale de: [A](/blog/a/), y [B](/blog/b/), verificada el 24-nov-2026.', 'caja-07'), /caja-07.*singular/);
    // Lo que sigue a las guías se publica: tiene que leerse solo, y no remitir al documento.
    assert.throws(() => leerSaleDe('Sale de: [A](/blog/a/), que cita la Alerta Integrada 216-2024.', 'caja-08'), /caja-08.*media frase/);
    assert.throws(() => leerSaleDe('Sale de: [A](/blog/a/). Ver «Lo que se encontró en las guías».', 'caja-09'), /caja-09.*documento/);
  });
});

describe('una pregunta', () => {
  test('una lista, una cita o una cursiva no pasan: la comunidad las mostraría tal cual', () => {
    const con = (cuerpo) => () => leerPregunta(['caja-10 «¿Cómo cuadro la caja?»', '', '*Cierre.*', '', cuerpo, '', 'Sale de: [A](/blog/a/).'].join('\n'));
    assert.throws(con('Revise en este orden:\n- Uno.\n- Dos.'), /caja-10.*lista/);
    assert.throws(con('1. Cinco\n2. Seis'), /caja-10.*lista/);
    assert.throws(con('> Ojo con esto.'), /caja-10/);
    assert.throws(con('Use *siempre* la boleta.'), /caja-10.*marca/);
    // Un número que quedó al empezar una línea, en medio de un párrafo, es prosa.
    assert.doesNotThrow(con('Le deja S/\n2. Con descuento le deja S/ 1.'));
  });

  test('una marca del documento en medio de una línea tampoco pasa, ni en las normas de «Sale de»', () => {
    const con = (cuerpo, saleDe = 'Sale de: [A](/blog/a/). Revísela con su contador.') =>
      () => leerPregunta(['caja-12 «¿Cómo cuadro la caja?»', '', '*Cierre.*', '', cuerpo, '', saleDe].join('\n'));
    // Lo que pasó con sunat-10 el 29-nov-2026: el título del tema siguiente, pegado al final de «Sale de».
    assert.throws(con('Cuente el efectivo.', 'Sale de: [A](/blog/a/). Revísela con su\ncontador.  ### Inventario y compras (`inventario`)  Qué tiene.'), /caja-12: la respuesta.*marca.*«#»/);
    assert.throws(con('Cuente el efectivo. ## Otro título'), /caja-12.*marca/);
    assert.throws(con('Use el código `caja` del sistema.'), /caja-12.*marca.*«`»/);
    assert.throws(con('Vea [la guía](/blog/a/) antes.'), /caja-12.*marca/);
    assert.throws(() => leerPregunta(['caja-13 «¿Cuadro la *caja*?»', '', '*Cierre.*', '', 'Sí.', '', 'Sale de: [A](/blog/a/).'].join('\n')), /caja-13: la pregunta.*marca/);
    // Un comentario que no se ve en GitHub, un enlace de referencia, un tachado: se verían tal cual.
    assert.throws(con('Cuente el efectivo. <!-- Pendiente: la tasa de 2027. -->'), /caja-12.*marca.*«<»/);
    assert.throws(con('Vea [la guía del IGV][igv].'), /caja-12.*marca/);
    assert.throws(con('Cuente ~~dos~~ una vez.'), /caja-12.*marca/);
    assert.doesNotThrow(con('Cuente el efectivo: S/ 100, el 5 % y el N.º 3, «al cierre».'));
  });

  test('«Sale de» cierra la pregunta: un párrafo después se publicaría con la respuesta', () => {
    const con = (...despues) => () => leerPregunta(['caja-14 «¿Cómo cuadro la caja?»', '', '*Cierre.*', '', 'Cuente el efectivo.', '', 'Sale de: [A](/blog/a/). Revísela con su contador.', '', ...despues].join('\n'));
    assert.throws(con('Nota del equipo: falta que la revise Felipe.'), /caja-14: después de «Sale de»/);
    assert.throws(con('Inventario y compras. Qué tiene y qué se vende.'), /caja-14: después de «Sale de»/);
    assert.equal(con('**Por revisar con el contador**: la cifra.')().porRevisar, true);
  });

  test('lleva su tema, su rubro, la respuesta en texto simple y deja afuera «Por revisar con el contador»', () => {
    const p = leerPregunta([
      'caja-07 «¿Cómo cuadro la caja?»', '', '*Cierre del día. Rubro: ferretería.*', '',
      'Cuente el efectivo\nal cerrar.', '', '**Por revisar con el contador**: la cifra del redondeo.', '',
      'Sale de: [Cierre de caja](/blog/cierre-de-caja/). Revísela con su contador.',
    ].join('\n'));
    assert.deepEqual([p.codigo, p.tema, p.rubro, p.pregunta, p.porRevisar], ['caja-07', 'caja', 'ferretería', '¿Cómo cuadro la caja?', true]);
    assert.equal(p.respuesta, 'Cuente el efectivo al cerrar.\n\nRevísela con su contador.');
    assert.equal(codigoDeRubro(p.rubro), 'ferreteria');
  });
});

describe('los temas del documento', () => {
  const pregunta = (codigo) => [`#### ${codigo} «¿Y?»`, '', '*Algo.*', '', 'Así.', '', 'Sale de: [A](/blog/a/). Revísela con su contador.', ''].join('\n');
  const documento = (...partes) => ['# Doc', '', '## Las preguntas, por tema', '', 'Intro.', '', ...partes, '## Lo que sigue', ''].join('\n');

  test('cada pregunta va bajo el título de su tema', () => {
    const ps = leerContenido(documento('### Caja (`caja`)', '', pregunta('caja-01'), '### Inventario y compras (`inventario`)', '', 'Presentación.', '', pregunta('inventario-01')));
    assert.deepEqual(ps.map((p) => [p.codigo, p.tema]), [['caja-01', 'caja'], ['inventario-01', 'inventario']]);
  });

  test('si el título de un tema se pierde, sus preguntas no se publican bajo el tema anterior', () => {
    // Sin el título ni la presentación: la pregunta queda bajo el tema anterior.
    assert.throws(() => leerContenido(documento('### Caja (`caja`)', '', pregunta('caja-01'), pregunta('inventario-01'))),
      /inventario-01: está bajo el tema «caja»/);
    // Sin el título, con la presentación: la presentación se pegaría a la respuesta anterior.
    assert.throws(() => leerContenido(documento('### Caja (`caja`)', '', pregunta('caja-01'), 'Presentación de inventario.', '', pregunta('inventario-01'))),
      /caja-01: después de «Sale de»/);
    assert.throws(() => leerContenido(documento('### Caja', '', pregunta('caja-01'))), /título de un tema termina con su código/);
    assert.throws(() => leerContenido(documento(pregunta('caja-01'), '### Caja (`caja`)', '')), /antes del primer tema/);
  });
});

describe('el documento aprobado', () => {
  const preguntas = contenidoInicial();
  const ejemplos = ejemplosParaCargar('PE', preguntas, guiasDelSitio(), migraciones());

  test('trae 94 preguntas, cada código una vez, ninguna con lo que parece una dirección web', () => {
    assert.equal(preguntas.length, 94);
    assert.equal(new Set(preguntas.map((p) => p.codigo)).size, 94);
    for (const p of preguntas) {
      for (const texto of [p.pregunta, p.respuesta]) assert.ok(PARECE_ENLACE.every((re) => !re.test(texto)), p.codigo);
    }
  });

  test('cada fuente es una guía del sitio, y la que se verifica lleva fecha: la del documento o la de la guía hoy', () => {
    const porCodigo = new Map(guiasDelSitio().map((g) => [g.codigo, g]));
    for (const e of ejemplos) {
      assert.ok(e.guias.length > 0, e.codigo);
      e.guias.forEach((g, i) => {
        const guia = porCodigo.get(g);
        assert.ok(guia !== undefined, `${e.codigo}: ${g}`);
        if (guia.verificada !== null) assert.notEqual(e.fechas[i], null, `${e.codigo}: ${g}`);
      });
    }
  });

  test('la migración dice lo mismo que el documento: no falta ni cambió ninguna pregunta', () => {
    assert.equal(sqlDeLosEjemplos('PE', ejemplos, migraciones()), '');
  });

  test('nunca inventa una fecha de verificación, y no arma lo que sigue «Por revisar»', () => {
    const guias = [{ codigo: 'a', ruta: '/blog/a/', verificada: '2026-11-22' }, { codigo: 'b', ruta: '/blog/b/', verificada: null }];
    const pregunta = (fuentes, porRevisar = false) => ({ codigo: 'caja-11', tema: 'caja', rubro: null, pregunta: '¿Y?', respuesta: 'Así.', fuentes, porRevisar });
    assert.throws(() => ejemplosParaCargar('PE', [pregunta([{ ruta: '/blog/a/', fecha: '2026-11-24' }])], guias), /caja-11.*a se verificó el 2026-11-24/);
    assert.throws(() => ejemplosParaCargar('PE', [pregunta([{ ruta: '/blog/b/', fecha: '2026-11-24' }])], guias), /caja-11.*no se verifica/);
    assert.throws(() => ejemplosParaCargar('PE', [pregunta([{ ruta: '/blog/a/', fecha: null }], true)], guias), /caja-11.*Por revisar/);
    // Una fecha anterior que el catálogo ya tiene, sí.
    const catalogo = "  ('PE', 'a', '2026-11-19');";
    assert.deepEqual(ejemplosParaCargar('PE', [pregunta([{ ruta: '/blog/a/', fecha: '2026-11-19' }])], guias, [catalogo])[0].fechas, ['2026-11-19']);
  });

  test('volver a verificar una guía no cambia en silencio sus respuestas: la fecha de respaldo es la de la última carga', () => {
    const reverificadas = guiasDelSitio().map((g) => (g.verificada === null ? g : { ...g, verificada: '2027-01-15' }));
    // Con la fecha de hoy del sitio movida, las que no daban fecha guardan la que se cargó: no falta nada.
    const otra = ejemplosParaCargar('PE', preguntas, reverificadas, migraciones().concat(["  ('PE', 'x', '2027-01-15');"]));
    assert.equal(sqlDeLosEjemplos('PE', otra.filter((e) => preguntas.find((p) => p.codigo === e.codigo).fuentes.every((f) => f.fecha === null)), migraciones()), '');
  });

  test('volver a un texto que ya se cargó antes también cuenta: se compara con la última carga', () => {
    const [primera] = ejemplos;
    const cambiada = { ...primera, respuesta: `${primera.respuesta} Una línea más.` };
    const conElCambio = [...migraciones(), sqlDeLosEjemplos('PE', [cambiada], migraciones())];
    assert.equal(sqlDeLosEjemplos('PE', [primera], conElCambio).match(/^select comunidad\.cargar_del_equipo/gm)?.length, 1);
  });

  test('si el documento cambia una respuesta, el programa imprime solo esa, con el rol de la comunidad', () => {
    const [primera, ...resto] = ejemplos;
    const cambiada = { ...primera, respuesta: `${primera.respuesta} Una línea más.` };
    const sql = sqlDeLosEjemplos('PE', [cambiada, ...resto], migraciones());
    assert.equal(sql.match(/^select comunidad\.cargar_del_equipo/gm)?.length, 1);
    assert.match(sql, /^set role coddvisor_comunidad;$/m);
    assert.match(sql, /^revoke coddvisor_comunidad from current_user;$/m);
  });
});

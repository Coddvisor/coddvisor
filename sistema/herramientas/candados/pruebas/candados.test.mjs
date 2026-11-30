import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { devNull, tmpdir } from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { textoDelCandado } from '../../../base-de-datos/verificador/migraciones.mjs';
import { compararCandados, compararCorrecciones, correccionesNuevas, ordenContraMain, revisarMigraciones, rutasAComparar } from '../contra-main.mjs';
import { faltas, huellasDe, leerCandado, listarContratos, publicar, sellar } from '../contratos.mjs';

const pub = (huella) => ({ estado: 'publicado', huella, publicado_el: '2026-12-01', motivo: 'primera caja' });

describe('candado de los contratos', () => {
  it('los vectores de hoy coinciden con su candado', () => {
    for (const c of listarContratos()) {
      assert.ok(Object.keys(huellasDe(c)).length > 0, c);
      assert.deepEqual(faltas(leerCandado(c), huellasDe(c)), []);
    }
  });
  it('nota lo nuevo, lo cambiado y lo borrado', () => {
    assert.equal(faltas({}, { a: '1' }).length, 1);
    assert.match(faltas({ a: { estado: 'borrador', huella: '1' } }, { a: '2' })[0], /borrador/);
    assert.match(faltas({ a: pub('1') }, { a: '2' })[0], /no se edita/);
    assert.match(faltas({ a: pub('1') }, {})[0], /ya no existe/);
    assert.match(faltas({ a: { estado: 'publicado', huella: '1' } }, { a: '1' })[0], /sin fecha/);
    assert.match(faltas({ a: { estado: 'otro', huella: '1' } }, { a: '1' })[0], /estado/);
  });
  it('sellar pone al día el borrador y nunca toca lo publicado', () => {
    const s = sellar({ a: pub('1'), b: { estado: 'borrador', huella: '1' }, c: { estado: 'borrador', huella: '1' } }, { a: '2', b: '2', d: '1' });
    assert.deepEqual(s, { a: pub('1'), b: { estado: 'borrador', huella: '2' }, d: { estado: 'borrador', huella: '1' } });
  });
  it('publicar pide fecha, motivo y un vector que exista', () => {
    assert.deepEqual(publicar({}, { a: '1' }, 'a', '2026-12-01', 'primera caja'), { a: pub('1') });
    for (const [archivo, fecha, motivo] of [['a', '1-12-2026', 'x'], ['a', '2026-12-01', ''], ['a', '2027-02-31', 'x'], ['z', '2026-12-01', 'x']]) assert.throws(() => publicar({}, { a: '1' }, archivo, fecha, motivo));
    assert.throws(() => publicar({ a: pub('1') }, { a: '1' }, 'a', '2026-12-02', 'otra vez'), /ya está/);
  });
});

describe('candado contra main', () => {
  it('editar el archivo y su huella en el mismo cambio se nota', () => {
    assert.match(compararCandados({ a: pub('1') }, { a: pub('2') })[0], /cambió respecto de main/);
    assert.match(compararCandados({ '2026_x.sql': '1' }, { '2026_x.sql': '2' })[0], /cambió respecto de main/);
  });
  it('lo publicado no desaparece, no vuelve a borrador ni cambia de fecha', () => {
    assert.match(compararCandados({ a: pub('1') }, {})[0], /desapareció/);
    assert.match(compararCandados({ a: pub('1') }, { a: { estado: 'borrador', huella: '1' } })[0], /volvió a borrador/);
    assert.match(compararCandados({ a: pub('1') }, { a: { ...pub('1'), motivo: 'otro' } })[0], /fecha o su motivo/);
  });
  it('el borrador se puede cambiar, y agregar siempre se puede', () => {
    assert.deepEqual(compararCandados({ a: { estado: 'borrador', huella: '1' } }, {}), []);
    assert.deepEqual(compararCandados({ a: pub('1'), m: 'x' }, { a: pub('1'), m: 'x', n: 'y', b: { estado: 'borrador', huella: '9' } }), []);
    assert.deepEqual(compararCandados(null, { a: { estado: 'borrador', huella: '1' } }), []);
    assert.deepEqual(compararCandados({ a: { estado: 'borrador', huella: '1' } }, { a: pub('1') }), []);
  });
  it('publicar es un cambio aparte: ni editando a la vez, ni naciendo publicado', () => {
    assert.match(compararCandados({ a: { estado: 'borrador', huella: '1' } }, { a: pub('2') })[0], /mismo cambio/);
    assert.match(compararCandados({}, { a: pub('1') })[0], /ya viene publicado/);
    assert.match(compararCandados(null, { a: pub('1') })[0], /ya viene publicado/);
  });
  it('una migración se corrige solo con su corrección anotada, y nunca un vector publicado', () => {
    const [a, b, c] = ['a'.repeat(64), 'b'.repeat(64), 'c'.repeat(64)];
    const x = '20261126233000_x.sql';
    const corr = [{ archivo: x, antes: a, despues: b }];
    assert.deepEqual(compararCandados({ [x]: a }, { [x]: b }, corr), []);
    assert.match(compararCandados({ [x]: a }, { [x]: c }, corr)[0], /cambió respecto de main/);
    assert.match(compararCandados({ [x]: c }, { [x]: b }, corr)[0], /cambió respecto de main/);
    assert.match(compararCandados({ y: a }, { y: b }, corr)[0], /cambió respecto de main/);
    assert.match(compararCandados({ [x]: pub(a) }, { [x]: pub(b) }, corr)[0], /cambió respecto de main/);
    assert.match(compararCandados({ [x]: a }, {}, corr)[0], /desapareció/);
  });
  it('solo abren paso las correcciones que trae este cambio, nunca las ya unidas', () => {
    const vieja = { archivo: 'v', antes: 'a', despues: 'b' };
    const nueva = { archivo: 'n', antes: 'c', despues: 'd' };
    assert.deepEqual(correccionesNuevas([vieja], [vieja, nueva]), [nueva]);
    assert.deepEqual(correccionesNuevas(null, [nueva]), [nueva]);
    assert.deepEqual(correccionesNuevas([vieja], {}), []);
  });
  it('las correcciones solo se agregan y dicen qué, cuándo, por qué y quién', () => {
    const buena = { archivo: '20261126233000_x.sql', antes: 'a'.repeat(64), despues: 'b'.repeat(64), fecha: '2026-11-27', motivo: 'falló en la base real y no llegó a aplicarse', aprobo: 'fundador' };
    assert.deepEqual(compararCorrecciones(null, [buena]), []);
    assert.deepEqual(compararCorrecciones([buena], [buena, { ...buena, archivo: '20261127220000_y.sql' }]), []);
    assert.match(compararCorrecciones([buena], [])[0], /solo se agregan/);
    assert.match(compararCorrecciones([buena], [{ ...buena, motivo: 'otro motivo cualquiera, bastante largo' }])[0], /solo se agregan/);
    assert.match(compararCorrecciones(null, {})[0], /lista/);
    // Atada al cambio de huella de este mismo cambio.
    const x = buena.archivo;
    assert.deepEqual(compararCorrecciones(null, [buena], { [x]: buena.antes }, { [x]: buena.despues }), []);
    assert.match(compararCorrecciones(null, [buena], {}, { [x]: buena.antes }).join(' '), /no estaba aceptada en main/, 'plantada de antemano');
    assert.match(compararCorrecciones(null, [buena], { [x]: 'c'.repeat(64) }, { [x]: buena.despues }).join(' '), /«antes»/);
    assert.match(compararCorrecciones(null, [buena], { [x]: buena.antes }, { [x]: buena.antes }).join(' '), /«después»/, 'sin el cambio de huella');
    for (const [campo, valor, error] of [
      ['archivo', 'x.sql', /no nombra/], ['antes', 'zz', /huella/], ['despues', 'a'.repeat(64), /distintas/],
      ['fecha', '2026-02-31', /fecha/], ['fecha', '2026-13-01', /fecha/], ['motivo', 'corto', /motivo/], ['aprobo', '', /aprobó/],
    ]) assert.match(compararCorrecciones(null, [{ ...buena, [campo]: valor }]).join(' '), error, `${campo}=${valor}`);
  });
  it('renombrar o borrar la carpeta entera de un contrato se nota', () => {
    assert.deepEqual(rutasAComparar(['m', 'contratos/nueva/candado.json'], ['contratos/caja/candado.json']), ['contratos/caja/candado.json', 'contratos/nueva/candado.json', 'm']);
    assert.match(compararCandados({ a: pub('1') }, {})[0], /desapareció/);
  });
});

describe('las migraciones nuevas van después de la última de main (BD-15)', () => {
  const h = 'a'.repeat(64);
  const vieja = '20261129130000_comunidad_copia_de_las_guias.sql';
  const deMain = { '20261129120000_comunidad_carga_del_equipo.sql': h, [vieja]: h };
  const conNueva = (...nombres) => ({ ...deMain, ...Object.fromEntries(nombres.map((n) => [n, h])) });

  it('una nueva con fecha posterior a la última de main pasa', () => {
    assert.deepEqual(ordenContraMain(deMain, conNueva('20261129200000_comunidad_se_lee_en_peru.sql')), []);
    assert.deepEqual(ordenContraMain(deMain, deMain), [], 'sin migraciones nuevas');
  });
  it('la solicitud que esperó: entró a main una posterior y la suya quedó atrás', () => {
    const esperando = '20261129200000_comunidad_se_lee_en_peru.sql';
    const entro = { ...deMain, '20261129210000_otra_cosa.sql': h };
    const faltas = ordenContraMain(entro, { ...entro, [esperando]: h });
    assert.equal(faltas.length, 1);
    assert.match(faltas[0], new RegExp(`^${esperando}: .*20261129210000_otra_cosa\\.sql`));
    assert.match(faltas[0], /npm run candado/);
  });
  it('dos solicitudes con la misma fecha y hora: la segunda no pasa, vaya antes o después su descripción', () => {
    const entro = { ...deMain, '20261129200000_m.sql': h };
    for (const segunda of ['20261129200000_a.sql', '20261129200000_z.sql']) {
      assert.equal(ordenContraMain(entro, { ...entro, [segunda]: h }).length, 1, segunda);
    }
  });
  it('una migración renombrada', () => {
    const { [vieja]: _, ...sinLaVieja } = deMain;
    // De main, hacia atrás: desaparece una aceptada y la nueva queda antes.
    const atras = { ...sinLaVieja, '20261129110000_comunidad_copia_de_las_guias.sql': h };
    assert.match(compararCandados(deMain, atras)[0], /desapareció/);
    assert.equal(ordenContraMain(deMain, atras).length, 1);
    // De main, hacia adelante: igual desaparece una aceptada.
    const adelante = { ...sinLaVieja, '20261129230000_comunidad_copia_de_las_guias.sql': h };
    assert.match(compararCandados(deMain, adelante)[0], /desapareció/);
    // La de la solicitud, renombrada con una fecha después de la última de main: así se arregla.
    const arreglada = conNueva('20261129140000_comunidad_se_lee_en_peru.sql');
    assert.deepEqual(compararCandados(deMain, arreglada), []);
    assert.deepEqual(ordenContraMain(deMain, arreglada), []);
  });
  it('borrar la última de main no baja el tope', () => {
    const { [vieja]: _, ...sinLaVieja } = deMain;
    assert.equal(ordenContraMain(deMain, { ...sinLaVieja, '20261129125000_tardia.sql': h }).length, 1);
  });
  it('el tope es la más tardía de main, aunque su candado venga desordenado', () => {
    const desordenado = { [vieja]: h, '20261129120000_comunidad_carga_del_equipo.sql': h };
    assert.equal(ordenContraMain(desordenado, { ...desordenado, '20261129125000_tardia.sql': h }).length, 1);
  });
  it('main sin el candado, o con el candado vacío, no pone tope', () => {
    for (const enMain of [null, undefined, {}]) {
      assert.deepEqual(ordenContraMain(enMain, { '20200101000000_primera.sql': h }), [], String(enMain));
    }
  });
  it('la corrección de BD-15 no cuenta como nueva, aunque vaya antes de la última', () => {
    const [antes, despues] = ['b'.repeat(64), 'c'.repeat(64)];
    const x = '20261129120000_comunidad_carga_del_equipo.sql';
    const corregida = { ...deMain, [x]: despues };
    assert.deepEqual(ordenContraMain({ ...deMain, [x]: antes }, corregida), []);
    assert.deepEqual(compararCandados({ ...deMain, [x]: antes }, corregida, [{ archivo: x, antes, despues }]), []);
  });
  it('basta con que difieran en los segundos', () => {
    assert.equal(ordenContraMain(deMain, conNueva('20261129125959_un_segundo_antes.sql')).length, 1);
    assert.deepEqual(ordenContraMain(deMain, conNueva('20261129130001_un_segundo_despues.sql')), []);
  });
  it('la revisión completa de las migraciones (la que corre el programa) incluye el orden', () => {
    const entro = { ...deMain, '20261129210000_otra_cosa.sql': h };
    const esperando = '20261129200000_comunidad_se_lee_en_peru.sql';
    const faltas = revisarMigraciones({ deMain: { candado: entro, correcciones: [] }, deHoy: { candado: { ...entro, [esperando]: h }, correcciones: [] } });
    assert.equal(faltas.length, 1, faltas.join('\n'));
    assert.match(faltas[0], new RegExp(`^base-de-datos/migraciones\\.candado\\.json: ${esperando}: main todavía no la tiene`));
    // Con main y hoy al revés, la falta sería otra: lo de main «desaparecería».
    assert.deepEqual(revisarMigraciones({ deMain: { candado: entro, correcciones: [] }, deHoy: { candado: { ...entro, '20261129220000_bien.sql': h }, correcciones: [] } }), []);
    assert.deepEqual(revisarMigraciones({ deMain: { candado: null, correcciones: null }, deHoy: { candado: deMain, correcciones: [] } }), [], 'main sin candado');
  });
  it('la revisión completa deja pasar la corrección de BD-15 que trae el cambio, y nada más', () => {
    const [antes, despues] = ['b'.repeat(64), 'c'.repeat(64)];
    const x = '20261129120000_comunidad_carga_del_equipo.sql';
    const correccion = { archivo: x, antes, despues, fecha: '2026-11-29', motivo: 'falló en la base real y no llegó a aplicarse', aprobo: 'fundador' };
    const deMainConX = { candado: { ...deMain, [x]: antes }, correcciones: [] };
    assert.deepEqual(revisarMigraciones({ deMain: deMainConX, deHoy: { candado: { ...deMain, [x]: despues }, correcciones: [correccion] } }), []);
    assert.match(revisarMigraciones({ deMain: deMainConX, deHoy: { candado: { ...deMain, [x]: despues }, correcciones: [] } }).join(' '), /cambió respecto de main/);
  });
  it('nombra solo las nuevas que van atrás, en orden', () => {
    const faltas = ordenContraMain(deMain, conNueva('20261129300000_bien.sql', '20261129125900_atras_b.sql', '20261129125800_atras_a.sql'));
    assert.deepEqual(faltas.map((f) => f.split(':')[0]), ['20261129125800_atras_a.sql', '20261129125900_atras_b.sql']);
  });

  // La revisión de una solicitud vale para el main que tenía al correr. GitHub
  // no exige que la solicitud esté al día con main (strict: false), así que la
  // revisión vuelve a correr solo si la solicitud trae main. Lo que la obliga es
  // el candado: dos solicitudes que sellan una migración nueva cada una tocan
  // las mismas últimas líneas, y git no las une solo.
  it('dos solicitudes que sellan una migración nueva cada una chocan en el candado', () => {
    const entorno = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_')));
    Object.assign(entorno, { GIT_CONFIG_GLOBAL: devNull, GIT_CONFIG_NOSYSTEM: '1' });
    for (const [suya, laQueEntro] of [
      ['20261129200000_esperando.sql', '20261129210000_entro_antes.sql'],
      ['20261129220000_esperando.sql', '20261129210000_entro_antes.sql'],
    ]) {
      const carpeta = mkdtempSync(path.join(tmpdir(), 'coddvisor-candado-'));
      const git = (...args) => execFileSync('git', ['-c', 'user.name=Prueba', '-c', 'user.email=prueba@ejemplo.invalid', '-c', 'commit.gpgsign=false', ...args], { cwd: carpeta, env: entorno, encoding: 'utf8', stdio: 'pipe' });
      const sellar = (candado, mensaje) => {
        writeFileSync(path.join(carpeta, 'migraciones.candado.json'), textoDelCandado(candado));
        git('add', '.');
        git('commit', '-q', '-m', mensaje);
      };
      try {
        git('init', '-q', '-b', 'main');
        sellar(deMain, 'main');
        git('checkout', '-q', '-b', 'suya');
        sellar(conNueva(suya), 'la suya');
        git('checkout', '-q', 'main');
        sellar(conNueva(laQueEntro), 'la que entró antes');
        assert.throws(() => git('merge', '-q', '--no-edit', 'suya'), (e) => /CONFLICT/.test(`${e.stdout}${e.stderr}`), `${suya} contra ${laQueEntro}`);
        assert.equal(git('diff', '--name-only', '--diff-filter=U').trim(), 'migraciones.candado.json');
      } finally {
        rmSync(carpeta, { recursive: true, force: true });
      }
    }
  });
});

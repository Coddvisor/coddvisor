// Prueba que el ámbar de Talento aparece solo donde lo deja la marca.
//
// La regla está en marca/colores.css: el ámbar es para el gato sobre fondo
// oscuro, el botón principal y el punto de la i. Lo que se resalta va en
// --resalte (azul real sobre claro, celeste sobre oscuro); los gráficos, las
// etiquetas y los enlaces sobre oscuro, en celeste. La franja de la marca
// (--franja) mezcla ámbar y celeste y es la única excepción de color.
//
// Lee las hojas de estilo de producción (prototipos/talento/*.css) y de la
// maqueta del rediseño (prototipos/talento-rediseno/*.css), y busca cada regla
// que usa ámbar: var(--ambar), var(--ambar-tostado), var(--ambar-claro),
// var(--ambar-hondo), el color escrito (#FF8F1F) o su rgba(255, 143, 31, …).
// Cada una tiene que estar en una de dos listas:
//
// - PERMITIDO: donde la marca deja el ámbar, con su motivo.
// - FALTA_QUITAR: el ámbar que todavía está fuera de la regla, con la etapa
//   del rediseño que rehace esa pantalla y lo quita. El rediseño llega a
//   producción por etapas (prototipos/talento/LEEME.md): la 2b trae el aviso y
//   postular; la 2c, las demás pantallas de quien busca trabajo; la 3, las del
//   negocio; la 4, lo nuevo de producto.
//
// Falla si aparece ámbar en una regla que no está en ninguna lista, y falla si
// una regla de FALTA_QUITAR ya no usa ámbar: así la lista solo se achica.
//
// Lo que no revisa: el ámbar que pinta el código (los colores de las fotos de
// perfil en app.js, la franja del cartel en PDF, los dibujos de la maqueta) ni
// los colores que solo nombran al ámbar por otro nombre (var(--boton)).

import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const RAIZ = fileURLToPath(new URL('../../', import.meta.url));

/** Las carpetas cuyas hojas de estilo se revisan. */
const CARPETAS = ['prototipos/talento', 'prototipos/talento-rediseno'];

/** Las etapas del rediseño que todavía no llegan (la 2a ya está en la rama de integración). */
const ETAPAS = ['2b', '2c', '3', '4'];

const BOTON = 'el botón principal y su filete';
const FRANJA = 'la franja de la marca, que mezcla ámbar y celeste';
const BARRA_DE_PRUEBA = 'la barra del modo de prueba, que no es de la marca: avisa que el prototipo usa datos de ejemplo';

/**
 * Donde la marca deja el ámbar. La clave es el selector tal como lo escribe
 * la hoja; una variable se escribe «selector { --nombre }».
 */
export const PERMITIDO = {
  'prototipos/talento/estilo.css': {
    ':root { --franja }': FRANJA,
    '.boton': BOTON,
    '.boton:hover:not([disabled])': BOTON,
    '.boton:active:not([disabled])': BOTON,
    '.gesto.contratar': `${BOTON}: «Contratar» es la acción principal del tablero`,
    '.modo-prueba strong': BARRA_DE_PRUEBA,
  },
  'prototipos/talento/ritmo.css': {
    '.modo-prueba[data-tema="oscuro"] strong': BARRA_DE_PRUEBA,
    '.plan-recomendado .boton': BOTON,
  },
  'prototipos/talento/vitrina.css': {
    '.vitrina { --franja }': FRANJA,
    '.vitrina [data-tema] { --franja }': FRANJA,
    '.vitrina .btn-1': BOTON,
  },
  'prototipos/talento-rediseno/estilo.css': {
    ':root { --franja }': FRANJA,
    '[data-tema] { --franja }': FRANJA,
    '.btn-1': BOTON,
    '.cartel__franja': FRANJA,
    '.accion.principal': BOTON,
  },
};

/**
 * El ámbar que todavía está fuera de la regla. Cada entrada dice en qué
 * pantalla se ve y qué etapa del rediseño lo quita. Cuando esa etapa lo quite,
 * esta prueba falla hasta que se borre la entrada.
 */
export const FALTA_QUITAR = {
  'prototipos/talento/estilo.css': {
    '.sellos .sello .icono': { etapa: '2b', donde: 'los sellos del negocio en la página del aviso' },
    '.pp-foto:last-child:not(:first-child)': { etapa: '2b', donde: 'las fotos del local en la página del aviso' },
    '.pp-siguiente .pp-punto': { etapa: '2b', donde: 'la escalera del puesto en la página del aviso' },
    '.archivo-cv > .icono': { etapa: '2b', donde: 'el CV y los documentos al postular, en la postulación y en Mi perfil' },
    '.flotante button': { etapa: '2b', donde: 'el botón «Deshacer» del mensaje flotante, en las dos partes' },
    '.entrar-ventajas::before': { etapa: '2c', donde: 'la luz de la pantalla Entrar' },
    '.entrar-ventajas li .icono': { etapa: '2c', donde: 'los íconos de la pantalla Entrar' },
    '.medidor.agotado span': { etapa: '2c', donde: 'el medidor de postulaciones y el de Mi perfil cuando se llenan' },
    '.pp-etapa.ahora .pp-hito': { etapa: '2c', donde: 'el paso de hoy en el camino de la postulación' },
    '@keyframes pp-latido': { etapa: '2c', donde: 'el latido del paso de hoy en el camino de la postulación' },
    '.pp-grande': { etapa: '2c', donde: 'la estrella del primer día' },
    '.confirmacion': { etapa: '2c', donde: 'las habilidades confirmadas en Mi camino y en la ficha de quien postula' },
    '.respuesta .icono': { etapa: '3', donde: 'la ficha del negocio en Datos del negocio' },
    'input[type=range]': { etapa: '3', donde: 'la calculadora de Planes' },
    'input[type=range][data-calculadora]::-webkit-slider-runnable-track': { etapa: '3', donde: 'la calculadora de Planes' },
    'input[type=range][data-calculadora]::-moz-range-progress': { etapa: '3', donde: 'la calculadora de Planes' },
    'input[type=range][data-calculadora]::-webkit-slider-thumb': { etapa: '3', donde: 'la calculadora de Planes' },
    'input[type=range][data-calculadora]::-moz-range-thumb': { etapa: '3', donde: 'la calculadora de Planes' },
    'input[type=range][data-calculadora]:focus-visible::-webkit-slider-thumb': { etapa: '3', donde: 'la calculadora de Planes' },
    '.pasos li.hecho': { etapa: '3', donde: 'los pasos de Publicar un aviso' },
    '.col-interesa { --color-columna }': { etapa: '3', donde: 'la columna «Me interesa» del tablero' },
    '.col-reserva { --color-columna }': { etapa: '3', donde: 'la columna «Para la próxima» del tablero' },
    '.gesto.estrella': { etapa: '3', donde: 'el gesto «Para la próxima» del tablero' },
    '.estado-plan::before': { etapa: '3', donde: 'la luz de «Su plan hoy» en Planes' },
    '.estado-plan .medidor.agotado span': { etapa: '3', donde: 'el medidor de «Su plan hoy» en Planes' },
    '.estado-plan-datos .icono': { etapa: '3', donde: 'los íconos de «Su plan hoy» en Planes' },
    '.plan-recomendado': { etapa: '3', donde: 'el borde del plan recomendado en Planes' },
    '.tarjeta-erp': { etapa: '3', donde: 'la tarjeta «¿Ya usa…?» en Datos del negocio' },
    '.menu-sitio-producto': { etapa: '4', donde: 'la muestra del menú del sitio (#/sitio)' },
  },
  'prototipos/talento/ritmo.css': {
    '.cifras > .cifra-tile:nth-child(4n + 1) .cifra-tile-nombre .icono': { etapa: '3', donde: 'las cifras del panel del negocio y de Pagos' },
    ':root[data-tema="claro"] .cifras > .cifra-tile:nth-child(4n + 3)': { etapa: '3', donde: 'las cifras del panel del negocio y de Pagos' },
    ':root[data-tema="claro"] .cifras > .cifra-tile:nth-child(4n + 3) .cifra-tile-nombre .icono': { etapa: '3', donde: 'las cifras del panel del negocio y de Pagos' },
    '.plan-recomendado': { etapa: '3', donde: 'el borde del plan recomendado en Planes' },
  },
  'prototipos/talento-rediseno/estilo.css': {
    '.mapa-pin path': { etapa: '2b', donde: 'el alfiler del mapa en la página del aviso de la maqueta' },
    '.tarjeta-filete': { etapa: '3', donde: 'la tarjeta del sistema de gestión en la maqueta del negocio' },
  },
};

const AMBAR = /var\(--ambar(?:-tostado|-claro|-hondo)?\)|#ff8f1f\b|rgba?\(\s*255\s*,\s*143\s*,\s*31\b/i;

/** Parte «a, b:is(c, d)» en sus selectores, sin cortar dentro de un paréntesis. */
function partirSelectores(texto) {
  const partes = [];
  let hondo = 0;
  let actual = '';
  for (const c of texto) {
    if (c === '(') hondo++;
    if (c === ')') hondo--;
    if (c === ',' && hondo === 0) {
      partes.push(actual);
      actual = '';
    } else actual += c;
  }
  partes.push(actual);
  return partes.map((p) => p.trim().replace(/\s+/g, ' ')).filter(Boolean);
}

/**
 * Las reglas de una hoja de estilo que usan ámbar. Devuelve el selector de
 * cada una (dentro de @media sigue siendo el selector de la regla), «selector
 * { --nombre }» si el ámbar va en una variable, o «@keyframes nombre» si va en
 * una animación.
 */
export function reglasConAmbar(css) {
  const texto = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const pila = [];
  const salida = new Set();
  let desde = 0;
  const declaracion = (d) => {
    // Un texto entre comillas (content: "…") no es un color.
    d = d.trim().replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g, '""');
    if (!d || !AMBAR.test(d)) return;
    const keyframes = pila.find((p) => p.startsWith('@keyframes'));
    if (keyframes) {
      salida.add(keyframes.replace(/\s+/g, ' '));
      return;
    }
    const regla = [...pila].reverse().find((p) => !p.startsWith('@')) ?? '(fuera de toda regla)';
    const propiedad = d.slice(0, d.indexOf(':')).trim();
    for (const s of partirSelectores(regla)) salida.add(propiedad.startsWith('--') ? `${s} { ${propiedad} }` : s);
  };
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (c === '"' || c === "'") {
      const fin = texto.indexOf(c, i + 1);
      i = fin === -1 ? texto.length : fin;
      continue;
    }
    if (c === '{') {
      pila.push(texto.slice(desde, i).trim());
      desde = i + 1;
    } else if (c === ';') {
      declaracion(texto.slice(desde, i));
      desde = i + 1;
    } else if (c === '}') {
      declaracion(texto.slice(desde, i));
      pila.pop();
      desde = i + 1;
    }
  }
  return [...salida];
}

async function hojas() {
  const lista = [];
  for (const carpeta of CARPETAS) {
    const nombres = (await readdir(RAIZ + carpeta)).filter((n) => n.endsWith('.css')).sort();
    for (const n of nombres) lista.push(`${carpeta}/${n}`);
  }
  return lista;
}

describe('cómo encuentra el ámbar', () => {
  test('ve cada forma de escribirlo y cada lugar donde puede ir', () => {
    const css = `
      /* .comentario { color: var(--ambar); } no cuenta */
      .uno, .dos:is(.a, .b) { color: var(--ambar-tostado); }
      @media (max-width: 40rem) { .tres { border-color: #FF8F1F; } }
      :root { --luz: rgba(255, 143, 31, .4); }
      @keyframes latido { 50% { box-shadow: 0 0 0 4px var(--ambar-claro); } }
      .cuatro { content: "var(--ambar)"; color: var(--celeste); }
      .cinco { background: var(--ambar-hondo) }
    `;
    assert.deepEqual(reglasConAmbar(css).sort(), [
      '.cinco',
      '.dos:is(.a, .b)',
      '.tres',
      '.uno',
      ':root { --luz }',
      '@keyframes latido',
    ]);
  });
});

describe('el ámbar de Talento, solo donde dice la marca', async () => {
  const archivos = await hojas();

  test('las listas nombran hojas que existen', () => {
    for (const archivo of [...Object.keys(PERMITIDO), ...Object.keys(FALTA_QUITAR)]) {
      assert.ok(
        archivos.includes(archivo),
        `La prueba nombra ${archivo}, que ya no existe. Corrija el nombre en PERMITIDO o en FALTA_QUITAR de sistema/herramientas/ambar-de-talento.test.mjs.`,
      );
    }
  });

  test('cada entrada por quitar dice una etapa que todavía no llega', () => {
    for (const [archivo, reglas] of Object.entries(FALTA_QUITAR)) {
      for (const [selector, { etapa, donde }] of Object.entries(reglas)) {
        assert.ok(
          ETAPAS.includes(etapa) && donde,
          `En FALTA_QUITAR, «${selector}» de ${archivo} dice la etapa «${etapa}». Use una de ${ETAPAS.join(', ')} y diga en qué pantalla se ve.`,
        );
      }
    }
  });

  for (const archivo of archivos) {
    test(archivo, async () => {
      const usan = reglasConAmbar(await readFile(RAIZ + archivo, 'utf8'));
      const permitido = PERMITIDO[archivo] ?? {};
      const falta = FALTA_QUITAR[archivo] ?? {};

      const fuera = usan.filter((s) => !(s in permitido) && !(s in falta));
      assert.deepEqual(
        fuera,
        [],
        `En ${archivo}, ${fuera.map((s) => `«${s}»`).join(', ')} usa ámbar. ` +
          'La marca lo deja solo para el gato, el botón principal y el punto de la i (marca/colores.css). ' +
          'Use var(--resalte) para lo que se resalta, o var(--celeste) para gráficos y etiquetas sobre fondo oscuro. ' +
          'Si es el botón principal, agréguelo a PERMITIDO en esta prueba, con su motivo.',
      );

      const yaNoUsan = [...Object.keys(permitido), ...Object.keys(falta)].filter((s) => !usan.includes(s));
      assert.deepEqual(
        yaNoUsan,
        [],
        `En ${archivo}, ${yaNoUsan.map((s) => `«${s}»`).join(', ')} ya no usa ámbar, o cambió de nombre. ` +
          'Bórrelo de PERMITIDO o de FALTA_QUITAR en sistema/herramientas/ambar-de-talento.test.mjs, así la lista se achica.',
      );
    });
  }
});

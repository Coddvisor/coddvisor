// Compara cada pantalla de producción de Talento (prototipos/talento) con la misma pantalla de la
// maqueta del rediseño (prototipos/talento-rediseno). La fundadora pidió el 7-dic-2026 que
// producción sea idéntica a la maqueta, salvo los datos: esta herramienta es la forma de mirarlo.
// No es una prueba ni corre en «npm run verificar»: se usa al rehacer una pantalla (etapas 2b, 2c y 3).
//
// Uso, desde sistema/ (necesita Chrome, como maqueta-y-requerimientos.test.mjs):
//
//   node herramientas/comparar-talento.mjs capturas <carpeta> [aviso,postular]
//     La página entera de producción y de la maqueta, a 360 y a 1280 px, y las dos lado a lado
//     (lado-<ancho>-<pantalla>.png). La carpeta va fuera del repositorio.
//
//   node herramientas/comparar-talento.mjs estilos <pantalla> [ancho]
//     Los estilos calculados de las mismas piezas en las dos, y solo lo que difiere. Las piezas se
//     cambian con la variable SEL, separadas por «|»: SEL='.det h2|.bloque' node ...
//
//   node herramientas/comparar-talento.mjs fugas [aviso,postular]
//     Las reglas de producción fuera de vitrina.css que tocan algo dentro de .vitrina. Lo que se
//     rehízo solo debe tomar las reglas de la maqueta; lo que salga aquí es una isla a propósito
//     (anótela en la solicitud) o una regla que falta dejar fuera con :where(:not(.vitrina *)).

import { readFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { abrirChrome, servirCarpeta } from './navegador-de-prueba.mjs';

const RAIZ = fileURLToPath(new URL('../../', import.meta.url));
// La clave con que la maqueta guarda su estado. Sube de número cuando cambia la forma de sus datos,
// así que se lee de la maqueta: escrita aquí, quedaba vieja y la bienvenida tapaba cada captura.
const CLAVE_MAQUETA = /'(talento-maqueta-\d+)'/.exec(
  readFileSync(`${RAIZ}prototipos/talento-rediseno/nucleo.js`, 'utf8'),
)?.[1];

/**
 * Cada pantalla y dónde está en las dos: la cuenta de prueba y la ruta de producción, y el rol y la
 * ruta de la maqueta. Sin ruta de la maqueta, la maqueta no tiene esa pantalla. Si la maqueta abre la
 * pantalla con un toque y no con una ruta (el panel de postular), «tocarEnMaqueta» dice dónde tocar;
 * «tocarEnProduccion», lo mismo en producción. Si hacen falta varios toques (abrir un menú y elegir),
 * van en una lista, en orden. Una etapa que rehace una pantalla nueva la suma aquí.
 */
export const PARES = {
  portada: { cuenta: '', ruta: '/', rol: 'visita', rutaMaqueta: 'avisos' },
  avisos: { cuenta: 'c-post', ruta: '/', rol: 'persona', rutaMaqueta: 'avisos' },
  aviso: { cuenta: 'c-post', ruta: '/aviso/a1', rol: 'persona', rutaMaqueta: 'aviso-a1' },
  // a8: un aviso abierto al que Carlos todavía no postuló y que no lo frena, en producción y en la maqueta.
  postular: {
    cuenta: 'c-post', ruta: '/postular/a8', rol: 'persona', rutaMaqueta: 'aviso-a8',
    tocarEnMaqueta: '[data-accion="postular"][data-id="a8"]',
  },
  postulaciones: { cuenta: 'c-post', ruta: '/mis-postulaciones', rol: 'persona', rutaMaqueta: 'postulaciones' },
  postulacion: { cuenta: 'c-post', ruta: '/postulacion/q1', rol: 'persona', rutaMaqueta: 'postulacion-p1' },
  // Un trabajo que terminó, con su valoración. La maqueta no tiene una postulación en la que quedó: se compara con la
  // misma página en otra etapa, que usa las mismas piezas.
  quedo: { cuenta: 'c-post', ruta: '/postulacion/q11', rol: 'persona', rutaMaqueta: 'postulacion-p1' },
  camino: { cuenta: 'c-post', ruta: '/mi-camino', rol: 'persona', rutaMaqueta: 'camino' },
  guardados: { cuenta: 'c-post', ruta: '/guardados', rol: 'persona', rutaMaqueta: 'guardados' },
  perfil: { cuenta: 'c-post', ruta: '/perfil', rol: 'persona', rutaMaqueta: 'perfil' },
  cuenta: { cuenta: 'c-post', ruta: '/configuracion', rol: 'persona', rutaMaqueta: 'cuenta' },
  novedades: { cuenta: 'c-post', ruta: '/novedades', rol: 'persona', rutaMaqueta: '' },
  entrar: { cuenta: '', ruta: '/entrar/postulante', rol: 'visita', rutaMaqueta: 'entrar' },
  negocio: { cuenta: 'c-emp', ruta: '/', rol: 'negocio', rutaMaqueta: 'avisos' },
  'datos-del-negocio': { cuenta: 'c-emp', ruta: '/empresa/datos', rol: 'negocio', rutaMaqueta: '' },
  'inicio-del-negocio': { cuenta: 'c-emp', ruta: '/empresa', rol: 'negocio', rutaMaqueta: 'panel' },
  'mis-avisos': { cuenta: 'c-emp', ruta: '/empresa/avisos', rol: 'negocio', rutaMaqueta: 'mis-avisos' },
  // R8, cerrar un aviso (RF-TAL-23): el diálogo que pregunta por qué, y lo que lee la persona cuando el aviso se
  // cerró, terminó su plazo, se corrige o cambió después de que postuló.
  'cerrar-aviso': {
    cuenta: 'c-emp', ruta: '/empresa/avisos', rol: 'negocio', rutaMaqueta: 'mis-avisos',
    tocarEnProduccion: '[data-accion="cerrar-aviso"][data-aviso="a1"]',
    tocarEnMaqueta: ['[data-accion="menu-aviso"][data-id="a1"]', '[data-accion="cerrar-aviso"][data-id="a1"]'],
  },
  'aviso-cerrado': { cuenta: 'c-post', ruta: '/postulacion/qe4', rol: 'persona', rutaMaqueta: 'postulacion-p6' },
  'aviso-vencido': { cuenta: 'c-post', ruta: '/postulacion/qe5', rol: 'persona', rutaMaqueta: 'postulacion-p7' },
  'aviso-corrige': { cuenta: 'c-post', ruta: '/postulacion/qe2', rol: 'persona', rutaMaqueta: 'postulacion-p8' },
  'aviso-cambio': { cuenta: 'c-post', ruta: '/postulacion/qc2', rol: 'persona', rutaMaqueta: 'postulacion-p9' },
};

/** Los toques de un par, en orden: uno solo o una lista. */
const toques = (t) => (t ? [t].flat() : []);

/** Las dos ventanas de siempre: un celular chico y una computadora. */
const VENTANAS = [
  [360, 780],
  [1280, 860],
];

/** Las piezas que se comparan si SEL no dice otras: las de la portada, la lista y el aviso. */
const PIEZAS = [
  '.portada-v h1', '.portada-v .bajada', '.banda-v__dentro', '.buscador', '.buscador input', '.buscador .btn',
  '.cifras-v', '.flota', '.flota h3', '.pasos-h', '.que-busca', '.que-busca .ficha-t', '.filtros-fila', '.pildoras',
  '.resultado', '.resultado select', '.maestro', '.lista-av', '.av', '.av__pago', '.av__puesto', '.av__resumen',
  '.av__neg', '.av__meta', '.det-lado', '.det', '.det__cab', '.det h2', '.det__resumen', '.det__pago', '.det .etiqueta',
  '.fotos', '.bloques', '.bloque', '.pie-det', '.avatar', '.neg-mini', '.pagina',
];

const PROPIEDADES = [
  'display', 'font-family', 'font-size', 'font-weight', 'line-height', 'letter-spacing', 'color', 'background-color',
  'padding', 'margin', 'border', 'border-radius', 'width', 'height', 'max-width', 'gap', 'box-shadow',
  'text-transform', 'text-wrap', 'align-items', 'grid-template-columns',
];

const esperar = (ms) => new Promise((listo) => setTimeout(listo, ms));

/** Las pantallas pedidas («aviso,postular»), o todas. Falla con la lista si una no existe. */
function elegir(lista) {
  const nombres = lista ? lista.split(',') : Object.keys(PARES);
  const desconocidas = nombres.filter((n) => !PARES[n]);
  if (desconocidas.length) {
    throw new Error(`No conozco ${desconocidas.join(', ')}. Las pantallas son: ${Object.keys(PARES).join(', ')}.`);
  }
  return nombres;
}

/** Abre la pantalla en producción, con la cuenta de prueba que pide. */
async function abrirProduccion(nav, origen, { cuenta, ruta, tocarEnProduccion }, n) {
  await nav.ir(`${origen}/prototipos/talento/index.html?n=${n}#${ruta}`);
  await esperar(300);
  await nav.evaluar((id) => {
    const ver = document.querySelector('[data-cambio="ver-como"]');
    if (ver && ver.value !== id) {
      ver.value = id;
      ver.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }, cuenta);
  // Cambiar de cuenta lleva a la portada: se vuelve a la ruta.
  await nav.evaluar((r) => {
    location.hash = r;
  }, ruta);
  await esperar(1100);
  for (const sel of toques(tocarEnProduccion)) {
    await nav.evaluar((s) => document.querySelector(s)?.click(), sel);
    await esperar(700);
  }
}

/** Abre la pantalla en la maqueta, con su rol y sin la bienvenida. */
async function abrirMaqueta(nav, origen, { rol, rutaMaqueta, tocarEnMaqueta }, n) {
  await nav.ir(`${origen}/prototipos/talento-rediseno/index.html?n=${n}`);
  if (!CLAVE_MAQUETA) throw new Error('No encontré la clave de la maqueta en prototipos/talento-rediseno/nucleo.js.');
  await nav.evaluar(
    ([clave, r]) => {
      localStorage.setItem(clave, JSON.stringify({ rol: r, bienvenida: false, vista: 'compu', tema: 'claro' }));
    },
    [CLAVE_MAQUETA, rol],
  );
  await nav.ir(`${origen}/prototipos/talento-rediseno/index.html?m=${n}#${rutaMaqueta}`);
  await esperar(1100);
  for (const sel of toques(tocarEnMaqueta)) {
    await nav.evaluar((s) => document.querySelector(s)?.click(), sel);
    await esperar(700);
  }
}

/** Recorre la página hasta abajo para que entre todo lo que aparece al bajar, y termina las animaciones. */
async function asentar(nav) {
  await nav.evaluar(async () => {
    const caja = document.querySelector('.shell-v') || document.scrollingElement;
    const paso = Math.max(200, caja.clientHeight * 0.6);
    for (let y = 0; y <= caja.scrollHeight; y += paso) {
      caja.scrollTo({ top: y, behavior: 'instant' });
      await new Promise((listo) => setTimeout(listo, 90));
    }
    caja.scrollTo({ top: 0, behavior: 'instant' });
    await new Promise((listo) => setTimeout(listo, 300));
    for (const animacion of document.getAnimations()) {
      try {
        animacion.finish();
      } catch {
        // Una animación sin fin no se puede terminar: se queda como está.
      }
    }
  });
}

/** La maqueta vive en una caja con su propio scroll: se suelta para que la captura sea de la página entera. */
async function soltarMaqueta(nav) {
  await nav.evaluar(() => {
    const caja = document.querySelector('.shell-v');
    if (!caja) return;
    for (let el = caja; el && el !== document.documentElement; el = el.parentElement) {
      el.style.height = 'auto';
      el.style.maxHeight = 'none';
      el.style.overflow = 'visible';
    }
    document.documentElement.style.height = 'auto';
    document.documentElement.style.overflow = 'visible';
  });
}

async function capturas(carpeta, lista) {
  if (!carpeta) throw new Error('Diga en qué carpeta dejar las capturas, fuera del repositorio.');
  const nombres = elegir(lista);
  await mkdir(carpeta, { recursive: true });
  const servidor = await servirCarpeta(RAIZ);
  try {
    for (const [ancho, alto] of VENTANAS) {
      const nav = await abrirChrome({ ancho, alto, zona: 'America/Lima' });
      try {
        let n = 0;
        for (const nombre of nombres) {
          const par = PARES[nombre];
          n++;
          await abrirProduccion(nav, servidor.origen, par, n);
          await asentar(nav);
          await writeFile(`${carpeta}/produccion-${ancho}-${nombre}.png`, await nav.captura(true));
          if (!par.rutaMaqueta) continue;
          await abrirMaqueta(nav, servidor.origen, par, n);
          await asentar(nav);
          await soltarMaqueta(nav);
          await esperar(200);
          await writeFile(`${carpeta}/maqueta-${ancho}-${nombre}.png`, await nav.captura(true));
        }
        if (nav.problemas.length) console.log(`Problemas a ${ancho} px:\n  ${nav.problemas.join('\n  ')}`);
      } finally {
        await nav.cerrar();
      }
      await ladoALado(carpeta, ancho, nombres);
    }
  } finally {
    await servidor.cerrar();
  }
  console.log(`Listo: ${carpeta}/lado-<ancho>-<pantalla>.png (producción a la izquierda, la maqueta a la derecha).`);
}

/** Pone las dos capturas de cada pantalla una al lado de la otra, con el mismo Chrome. */
async function ladoALado(carpeta, ancho, nombres) {
  const servidor = await servirCarpeta(carpeta);
  const nav = await abrirChrome({ ancho: ancho * 2 + 24, alto: 800 });
  try {
    for (const nombre of nombres) {
      if (!PARES[nombre].rutaMaqueta) continue;
      const pagina = `lado-${ancho}-${nombre}.html`;
      await writeFile(
        `${carpeta}/${pagina}`,
        // Un gris del sistema entre las dos, para ver dónde termina cada una.
        `<!doctype html><body style="margin:0;display:flex;gap:24px;align-items:flex-start;background:GrayText">` +
          `<img src="produccion-${ancho}-${nombre}.png"><img src="maqueta-${ancho}-${nombre}.png"></body>`,
      );
      await nav.ir(`${servidor.origen}/${pagina}`);
      await writeFile(`${carpeta}/lado-${ancho}-${nombre}.png`, await nav.captura(true));
    }
  } finally {
    await nav.cerrar();
    await servidor.cerrar();
  }
}

async function estilos(nombre, ancho = '1280') {
  if (!nombre || !PARES[nombre]) throw new Error(`Diga qué pantalla: ${Object.keys(PARES).join(', ')}.`);
  const par = PARES[nombre];
  if (!par.rutaMaqueta) throw new Error(`La maqueta no tiene «${nombre}».`);
  const piezas = process.env.SEL ? process.env.SEL.split('|') : PIEZAS;
  const medir = (nav, caja) =>
    nav.evaluar(
      (sels, props, caja) => {
        const dentro = document.querySelector(caja) || document;
        const medidas = {};
        for (const sel of sels) {
          // Un panel o un diálogo puede vivir fuera de la página (el de postular, en la maqueta): se busca también ahí.
          const el = dentro.querySelector(sel) || document.querySelector(sel);
          if (!el) continue;
          const calculado = getComputedStyle(el);
          medidas[sel] = Object.fromEntries(props.map((p) => [p, calculado.getPropertyValue(p)]));
        }
        return medidas;
      },
      piezas,
      PROPIEDADES,
      caja,
    );
  const servidor = await servirCarpeta(RAIZ);
  const nav = await abrirChrome({ ancho: Number(ancho), alto: Number(ancho) > 800 ? 860 : 780, zona: 'America/Lima' });
  let maqueta;
  let produccion;
  try {
    await abrirMaqueta(nav, servidor.origen, par, 1);
    await asentar(nav);
    maqueta = await medir(nav, '.shell-v');
    await abrirProduccion(nav, servidor.origen, par, 2);
    await asentar(nav);
    produccion = await medir(nav, '.vitrina');
  } finally {
    await nav.cerrar();
    await servidor.cerrar();
  }
  let iguales = 0;
  for (const sel of piezas) {
    const m = maqueta[sel];
    const p = produccion[sel];
    if (!m && !p) continue;
    if (!m || !p) {
      console.log(`\n${sel}: solo está en ${m ? 'la maqueta' : 'producción'}`);
      continue;
    }
    const distintas = PROPIEDADES.filter((k) => m[k] !== p[k]);
    if (!distintas.length) {
      iguales++;
      continue;
    }
    console.log(`\n${sel}`);
    for (const k of distintas) console.log(`  ${k}: maqueta ${m[k]} | producción ${p[k]}`);
  }
  console.log(`\n${iguales} piezas iguales en todo lo medido.`);
}

async function fugas(lista) {
  const nombres = elegir(lista);
  const estados = [];
  for (const [ancho, alto] of VENTANAS) {
    for (const nombre of nombres) estados.push({ ancho, alto, nombre, abrir: '' });
    if (nombres.includes('avisos')) estados.push({ ancho, alto, nombre: 'avisos', abrir: '[data-accion="mas-filtros"]' });
  }
  const servidor = await servirCarpeta(RAIZ);
  /** @type {Record<string, {estados: string[], ejemplos: string[], css: string}>} */
  const reglas = {};
  try {
    for (const { ancho, alto, nombre, abrir } of estados) {
      const nav = await abrirChrome({ ancho, alto, zona: 'America/Lima' });
      try {
        await abrirProduccion(nav, servidor.origen, PARES[nombre], 1);
        if (abrir) {
          await nav.evaluar((sel) => document.querySelector(sel)?.click(), abrir);
          await esperar(600);
        }
        const halladas = await nav.evaluar(() => {
          const dentro = [...document.querySelectorAll('.vitrina, .vitrina *')];
          const nombrar = (el) =>
            el.tagName.toLowerCase() +
            (typeof el.className === 'string' && el.className.trim() ? `.${el.className.trim().split(/\s+/).join('.')}` : '');
          const out = {};
          const recorrer = (lista, hoja) => {
            for (const regla of lista) {
              if (regla.media) {
                if (matchMedia(regla.conditionText).matches) recorrer(regla.cssRules, hoja);
                continue;
              }
              if (regla.cssRules && !regla.selectorText) {
                recorrer(regla.cssRules, hoja);
                continue;
              }
              if (!regla.selectorText) continue;
              const ejemplos = new Set();
              let cuantos = 0;
              for (const el of dentro) {
                try {
                  if (!el.matches(regla.selectorText)) continue;
                } catch {
                  break;
                }
                cuantos++;
                if (ejemplos.size < 2) ejemplos.add(nombrar(el));
              }
              if (cuantos) out[`${hoja} :: ${regla.selectorText}`] = { ejemplos: [...ejemplos], css: regla.style.cssText.slice(0, 140) };
            }
          };
          for (const hoja of document.styleSheets) {
            const archivo = (hoja.href || 'en la página').split('/').pop();
            if (archivo.startsWith('vitrina.css')) continue;
            try {
              recorrer(hoja.cssRules, archivo);
            } catch {
              // Una hoja de otro origen no se deja leer: Talento no tiene ninguna.
            }
          }
          return out;
        });
        const estado = `${nombre} a ${ancho} px${abrir ? ', con el panel abierto' : ''}`;
        for (const [clave, { ejemplos, css }] of Object.entries(halladas)) {
          reglas[clave] ??= { estados: [], ejemplos, css };
          reglas[clave].estados.push(estado);
        }
        if (nav.problemas.length) console.log(`Problemas en ${estado}:\n  ${nav.problemas.join('\n  ')}`);
      } finally {
        await nav.cerrar();
      }
    }
  } finally {
    await servidor.cerrar();
  }
  const claves = Object.keys(reglas).sort();
  for (const clave of claves) {
    const { estados: donde, ejemplos, css } = reglas[clave];
    console.log(`${clave}\n    ${ejemplos.join(', ')} | en ${donde.length} de ${estados.length} | ${css}`);
  }
  console.log(`\n${claves.length} reglas de producción tocan algo dentro de .vitrina.`);
}

const ORDENES = { capturas, estilos, fugas };

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const [orden, ...resto] = process.argv.slice(2);
  if (!ORDENES[orden]) {
    console.error('Uso: node herramientas/comparar-talento.mjs capturas <carpeta> [pantallas] | estilos <pantalla> [ancho] | fugas [pantallas]');
    process.exit(1);
  }
  try {
    await ORDENES[orden](...resto);
  } catch (error) {
    console.error(`✘ ${error.message}`);
    process.exit(1);
  }
}

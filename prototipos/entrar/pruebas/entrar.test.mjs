// La maqueta de la entrada de la oficina (prototipos/entrar).
//
// Abre la maqueta en un Chrome sin ventana del ancho de un celular, con el mismo ayudante que usan
// las pruebas de Talento (sistema/herramientas/navegador-de-prueba.mjs), y falla si:
// - la página lanza un error, o un texto le falta al catálogo (texto() falla si la clave no está);
// - algo se sale de 375 px, o una vista tiene más de un botón ámbar (EX-10);
// - un botón, un campo o un enlace mide menos de 48 px de alto (salvo «¿Olvidó su clave?», que va
//   junto a la etiqueta y mide 24, lo mínimo de EX-18);
// - al cambiar de paso, algo se anima más de 200 ms, o se desplaza con «reducir movimiento»;
// - un ancla que no es un paso saca a la persona del paso en que está;
// - la pestaña no dice el nombre del paso, o un número sale con la forma que no le toca;
// - el recorrido de la dueña no llega: correo y clave, código equivocado, código bueno, adentro;
// - un campo vacío no dice su error junto al campo, con el foco en él;
// - si Google no responde, no ofrece el correo, o pierde el correo que ya escribió (RF-NEG-01);
// - una clave filtrada no se rechaza con su motivo (RNF-SEG-03);
// - la cabeza del gato no es la del gato solo del logo (C29), sus ojos no son los de los íconos de las
//   apps, o su dibujo quieto lleva otros;
// - el gato no cierra los ojos con la clave oculta, no parpadea, o parpadea fuera de la vista;
// - con «reducir movimiento», el gato se mueve o parpadea;
// - sin gato.js, la entrada no sale entera;
// - axe encuentra una falla de WCAG 2.2 AA en algún paso, en claro o en oscuro (si axe está
//   instalado: viene con `pnpm install`, por las pruebas de Talento).
//
// Se corre desde la raíz del repositorio: node --test prototipos/entrar/pruebas/
// Necesita Chrome (navegador-de-prueba.mjs dice cómo indicar dónde está).

import assert from 'node:assert/strict';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { abrirChrome, servirCarpeta } from '../../../sistema/herramientas/navegador-de-prueba.mjs';

const RAIZ = fileURLToPath(new URL('../../../', import.meta.url));
const MAQUETA = '/prototipos/entrar/index.html';
const ANCHO = 375;
const ALTO = 812;
// Parpadeos cada 40 a 70 ms en vez de cada 4 a 7 s, para no esperar en la prueba.
const RAPIDO = 'window.ENTRAR_GATO_RITMO = 0.01;';
const esperar = (ms) => new Promise((listo) => setTimeout(listo, ms));

/** axe, el mismo que usan las pruebas de Talento; null si no se instalaron las dependencias. */
function leerAxe() {
  try {
    const desdeTalento = createRequire(join(RAIZ, 'aplicaciones/talento/package.json'));
    const playwright = desdeTalento.resolve('@axe-core/playwright');
    return readFileSync(createRequire(playwright).resolve('axe-core/axe.min.js'), 'utf8');
  } catch {
    return null;
  }
}
const AXE = leerAxe();

/** El gato solo de la marca (C29): su marco, dónde va la cabeza, su contorno y sus dos ojos. */
function leerGatoDelLogo() {
  const logo = readFileSync(join(RAIZ, 'marca/logo/coddvisor-isotipo.svg'), 'utf8');
  const [, marco, lugar, trazo] = logo.match(/<g transform="([^"]+)"><path [^>]*transform="([^"]+)" d="([^"]+)"/) ?? [];
  assert.ok(trazo, 'el gato solo del logo ya no se dibuja como esta prueba lo lee');
  const [contorno, ...huecos] = trazo.split('Z').filter(Boolean);
  const ojos = huecos.map((hueco) => {
    const [, x, y, r] = hueco.match(/^M([\d.]+) ([\d.]+)a([\d.]+) /);
    return { x: Number((Number(x) + Number(r)).toFixed(2)), y: Number(y), r: Number(r) };
  });
  return { marco, lugar, contorno: `${contorno}Z`, ojos };
}

/** Los ojos del ícono de la app: cada disco y, encima, su punto blanco. */
function leerOjosDelIcono() {
  const icono = readFileSync(join(RAIZ, 'marca/logo/app/coddvisor-app-iphone-claro.svg'), 'utf8');
  const circulos = [...icono.matchAll(/<circle cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)" fill="#[0-9A-Fa-f]+"\/>/g)]
    .map(([, x, y, r]) => ({ x: Number(Number(x).toFixed(2)), y: Number(Number(y).toFixed(2)), r: Number(r) }));
  assert.equal(circulos.length, 4, 'el ícono de la app ya no dibuja sus ojos como esta prueba los lee');
  const [radio] = circulos.map((c) => c.r).sort((a, b) => b - a);
  return { ojos: circulos.filter((c) => c.r === radio), puntos: circulos.filter((c) => c.r !== radio) };
}

/** Guarda los ajustes del panel de la maqueta antes de que cargue la página. */
const conAjustes = (ajustes) => `${RAPIDO} localStorage.setItem('coddvisor-maqueta-entrar', ${JSON.stringify(JSON.stringify(ajustes))});`;

function esperarVista(nombre) {
  return new Promise((listo, fallo) => {
    const inicio = Date.now();
    const mirar = () => {
      if (window.EntrarMaqueta?.estado().vista === nombre) return setTimeout(() => listo(true), 320);
      if (Date.now() - inicio > 5000) return fallo(new Error(`No llegó a la vista «${nombre}»: está en «${window.EntrarMaqueta?.estado().vista}».`));
      setTimeout(mirar, 30);
    };
    mirar();
  });
}

function leerVista() {
  const vista = document.querySelector('.vista:not([hidden])');
  const visibles = (sel) => [...document.querySelectorAll(sel)].filter((el) => el.checkVisibility());
  const ambar = visibles('.boton--principal').length;
  const principales = visibles('.boton--principal, .boton--google').length;
  const tocables = visibles('main a, main button, main input:not([type="hidden"])');
  const cortos = tocables
    .filter((el) => !el.classList.contains('enlace--chico'))
    .filter((el) => el.getBoundingClientRect().height < 47.5)
    .map((el) => el.outerHTML.slice(0, 80));
  const muyChicos = tocables
    .filter((el) => el.getBoundingClientRect().height < 24 || el.getBoundingClientRect().width < 24)
    .map((el) => el.outerHTML.slice(0, 80));
  const vacios = [...document.querySelectorAll('[data-texto]')].filter((el) => !el.textContent.trim()).map((el) => el.getAttribute('data-texto'));
  return {
    vista: vista?.getAttribute('data-vista'),
    ambar,
    principales,
    cortos,
    muyChicos,
    vacios,
    titulo: document.title,
    // Con la pantalla de celular emulada, innerWidth crece con lo que se sale: se compara con el ancho visible.
    seSale: document.documentElement.scrollWidth > document.documentElement.clientWidth,
  };
}

async function escribir(pagina, selector, valor) {
  await pagina.evaluar((sel, v) => {
    const campo = document.querySelector(sel);
    campo.focus();
    campo.value = v;
    campo.dispatchEvent(new Event('input', { bubbles: true }));
  }, selector, valor);
}

const enviar = (pagina, selectorDelFormulario) =>
  pagina.evaluar((sel) => document.querySelector(sel).requestSubmit(), selectorDelFormulario);

describe('la maqueta de la entrada', () => {
  let servidor;
  let pagina;

  before(async () => {
    servidor = await servirCarpeta(RAIZ);
    pagina = await abrirChrome({ ancho: ANCHO, alto: ALTO, antes: conAjustes({ respuesta: 'duena' }) });
  });
  after(async () => {
    await pagina?.cerrar();
    await servidor?.cerrar();
  });

  for (const vista of ['entrar', 'correo', 'codigo', 'pedir', 'invitacion', 'recuperar', 'clave-nueva', 'listo']) {
    test(`la vista «${vista}» cabe, tiene un solo botón ámbar y controles de 48 px`, async () => {
      const antes = pagina.problemas.length;
      await pagina.ir(`${servidor.origen}${MAQUETA}?v=${vista}#${vista}`);
      await pagina.evaluar(esperarVista, vista);
      const r = await pagina.evaluar(leerVista);
      assert.equal(r.vista, vista);
      assert.ok(!r.seSale, `nada se sale de ${ANCHO} px`);
      assert.ok(r.ambar <= 1, `un solo botón ámbar, hay ${r.ambar}`);
      if (vista !== 'listo') assert.ok(r.principales >= 1, 'la vista tiene su acción principal: el ámbar o el botón de Google');
      assert.deepEqual(r.cortos, [], 'todo lo que se toca mide 48 px o más');
      assert.deepEqual(r.muyChicos, [], 'nada que se toca mide menos de 24 px');
      assert.match(r.titulo, /\| Coddvisor$/, 'la pestaña dice el paso');
      if (vista !== 'entrar') assert.notEqual(r.titulo, 'Entrar | Coddvisor', 'cada paso tiene su nombre en la pestaña');
      assert.deepEqual(r.vacios, [], 'cada texto sale del catálogo');
      assert.deepEqual(pagina.problemas.slice(antes), []);
    });
  }

  test('la dueña entra con correo, clave y el código al correo', async () => {
    await pagina.ir(`${servidor.origen}${MAQUETA}?v=recorrido#correo`);
    await pagina.evaluar(esperarVista, 'correo');
    await escribir(pagina, '#campo-correo', 'rosa@gmail.com');
    await escribir(pagina, '#campo-clave', 'una frase larga de prueba');
    await enviar(pagina, '[data-vista="correo"] form[data-accion="entrar"]');
    await pagina.evaluar(esperarVista, 'codigo');
    const texto = await pagina.evaluar(() => document.querySelector('[data-codigo-texto]').textContent);
    assert.match(texto, /Vence en 10 minutos\./, 'los minutos llegan como dato, con su forma');
    assert.match(texto, /rosa@gmail\.com/, 'dice a qué correo llegó el código');
    assert.equal(await pagina.evaluar(() => document.activeElement.id), 'campo-codigo', 'el foco va al campo del código');

    // Un código equivocado: el error va junto al campo y el gato duda.
    await escribir(pagina, '#campo-codigo', '111111');
    await esperar(1100);
    const mal = await pagina.evaluar(() => ({
      invalido: document.getElementById('campo-codigo').getAttribute('aria-invalid'),
      describe: document.getElementById('campo-codigo').getAttribute('aria-describedby'),
      error: document.querySelector('[data-vista="codigo"] .campo__error:not([hidden])')?.textContent.trim(),
      animo: window.EntrarGato.estado().animo,
    }));
    assert.equal(mal.invalido, 'true');
    assert.match(mal.describe, /codigo-error/, 'el lector de pantalla lee el error con el campo');
    assert.ok(mal.error, 'el error se ve, con su texto');
    assert.equal(mal.animo, 'duda');

    // Pegar el código bueno lo envía solo.
    await escribir(pagina, '#campo-codigo', '246810');
    await pagina.evaluar(esperarVista, 'listo');
    assert.equal(await pagina.evaluar(() => window.EntrarGato.estado().animo), 'contento');
  });

  test('un campo vacío dice su error junto al campo, con el foco en él', async () => {
    await pagina.ir(`${servidor.origen}${MAQUETA}?v=vacio#correo`);
    await pagina.evaluar(esperarVista, 'correo');
    await enviar(pagina, '[data-vista="correo"] form[data-accion="entrar"]');
    const r = await pagina.evaluar(() => ({
      foco: document.activeElement.id,
      errores: [...document.querySelectorAll('[data-vista="correo"] .campo__error:not([hidden])')].length,
      vista: window.EntrarMaqueta.estado().vista,
    }));
    assert.equal(r.foco, 'campo-correo');
    assert.equal(r.errores, 2, 'falta el correo y falta la clave');
    assert.equal(r.vista, 'correo', 'no avanza');
  });

  test('la clave nueva rechaza la corta y pide 15 letras', async () => {
    await pagina.ir(`${servidor.origen}${MAQUETA}?v=corta#clave-nueva`);
    await pagina.evaluar(esperarVista, 'clave-nueva');
    await escribir(pagina, '#campo-clave-nueva', 'corta');
    const largo = await pagina.evaluar(() => document.querySelector('[data-largo-texto]').textContent);
    assert.match(largo, /Le faltan 10 letras\./, 'dice cuántas letras le faltan');
    await escribir(pagina, '#campo-clave-nueva', 'catorce letras');
    assert.equal(await pagina.evaluar(() => document.querySelector('[data-largo-texto]').textContent), 'Le falta 1 letra.', 'una sola, en singular');
    await escribir(pagina, '#campo-clave-nueva', 'corta');
    await enviar(pagina, '[data-vista="clave-nueva"] form');
    assert.equal(await pagina.evaluar(() => document.getElementById('campo-clave-nueva').getAttribute('aria-invalid')), 'true');
  });

  test('un correo largo cabe en 375 px en el paso del código', async () => {
    await pagina.ir(`${servidor.origen}${MAQUETA}?v=largo#correo`);
    await pagina.evaluar(esperarVista, 'correo');
    await escribir(pagina, '#campo-correo', 'rosa.mendoza.de.la.cruz.negocios@gmail.com');
    await escribir(pagina, '#campo-clave', 'una frase larga de prueba');
    await enviar(pagina, '[data-vista="correo"] form[data-accion="entrar"]');
    await pagina.evaluar(esperarVista, 'codigo');
    assert.equal((await pagina.evaluar(leerVista)).seSale, false);
  });

  test('ningún id de la página se llama como un paso (el navegador saltaría a él al abrir el paso)', async () => {
    await pagina.ir(`${servidor.origen}${MAQUETA}?v=ids#entrar`);
    await pagina.evaluar(esperarVista, 'entrar');
    const choques = await pagina.evaluar(() => {
      const pasos = [...document.querySelectorAll('section[data-vista]')].map((v) => v.getAttribute('data-vista'));
      return pasos.filter((paso) => document.getElementById(paso));
    });
    assert.deepEqual(choques, []);
  });

  test('al abrir un paso con campos, la página no salta: se ve la cabecera', async () => {
    for (const paso of ['correo', 'codigo', 'clave-nueva', 'recuperar']) {
      await pagina.ir(`${servidor.origen}${MAQUETA}?v=salto-${paso}#${paso}`);
      await pagina.evaluar(esperarVista, paso);
      assert.equal(await pagina.evaluar(() => window.scrollY), 0, `«${paso}» abre arriba`);
    }
  });

  test('el botón de Google lleva su logo, es grande y nunca va en ámbar', async () => {
    for (const paso of ['entrar', 'correo', 'invitacion']) {
      await pagina.ir(`${servidor.origen}${MAQUETA}?v=google-${paso}#${paso}`);
      await pagina.evaluar(esperarVista, paso);
      const r = await pagina.evaluar(() => {
        const boton = [...document.querySelectorAll('.boton--google')].find((b) => b.checkVisibility());
        return {
          hay: Boolean(boton),
          logo: boton?.querySelector('.logo-google use')?.getAttribute('href'),
          alto: boton?.getBoundingClientRect().height ?? 0,
          ambar: boton?.classList.contains('boton--principal'),
          texto: boton?.textContent.trim(),
        };
      });
      assert.equal(r.hay, true, `«${paso}» tiene el botón de Google`);
      assert.equal(r.logo, '#logo-google');
      assert.ok(r.alto >= 47.5, 'es un botón grande');
      assert.equal(r.ambar, false);
      assert.match(r.texto, /con Google$/);
    }
  });

  test('nadie se registra solo: la entrada ofrece pedir el acceso, no crear una cuenta (RF-NEG-01)', async () => {
    await pagina.ir(`${servidor.origen}${MAQUETA}?v=sin-registro#entrar`);
    await pagina.evaluar(esperarVista, 'entrar');
    const r = await pagina.evaluar(() => ({
      pedir: Boolean(document.querySelector('section[data-vista="entrar"] a[href="#pedir"]')),
      crear: document.querySelectorAll('[data-vista="crear"], [data-vista="crear-correo"], a[href="#crear"]').length,
    }));
    assert.equal(r.pedir, true, 'ofrece pedir el acceso');
    assert.equal(r.crear, 0, 'no hay ningún camino para crear una cuenta sin invitación');
  });

  test('con Google y sin invitación, no entra y se le dice cómo pedir el acceso (RF-NEG-01)', async () => {
    await pagina.ir(`${servidor.origen}${MAQUETA}?v=sin-acceso#entrar`);
    await pagina.evaluar(esperarVista, 'entrar');
    await pagina.evaluar(() => {
      const control = document.querySelector('[data-ajuste="respuesta"]');
      control.value = 'sin-acceso';
      control.dispatchEvent(new Event('change'));
    });
    await enviar(pagina, 'section[data-vista="entrar"] form[data-accion="google"]');
    await esperar(1100);
    const r = await pagina.evaluar(() => ({
      vista: window.EntrarMaqueta.estado().vista,
      aviso: document.querySelector('section[data-vista="entrar"] [data-aviso]:not([hidden])')?.textContent.trim(),
    }));
    assert.equal(r.vista, 'entrar');
    assert.match(r.aviso ?? '', /todavía no tiene acceso/);
  });

  test('con la invitación crea su acceso con su correo y entra; vencida, se le ofrece pedir otra', async () => {
    await pagina.ir(`${servidor.origen}${MAQUETA}?v=invitacion#invitacion`);
    await pagina.evaluar(esperarVista, 'invitacion');
    assert.match(await pagina.evaluar(() => document.querySelector('[data-invitacion-texto]').textContent), /rosa@gmail\.com/);
    assert.deepEqual(await pagina.evaluar(() => ({
      pedir: document.querySelector('[data-invitacion-pedir]').checkVisibility(),
      crear: document.querySelector('[data-crear-con-correo]').checkVisibility(),
    })), { pedir: false, crear: true }, 'con la invitación vigente, se crea el acceso y no se pide otro');
    await pagina.evaluar(() => document.querySelector('[data-crear-con-correo]').click());
    await pagina.evaluar(esperarVista, 'clave-nueva');
    assert.equal(await pagina.evaluar(() => document.querySelector('[data-boton-clave-nueva]').textContent), 'Crear mi acceso');
    await escribir(pagina, '#campo-clave-nueva', 'mi tienda abre a las ocho');
    await enviar(pagina, 'section[data-vista="clave-nueva"] form');
    await pagina.evaluar(esperarVista, 'listo');

    await pagina.ir(`${servidor.origen}${MAQUETA}?v=vencida#entrar`);
    await pagina.evaluar(esperarVista, 'entrar');
    await pagina.evaluar(() => {
      const control = document.querySelector('[data-ajuste="respuesta"]');
      control.value = 'invitacion-vencida';
      control.dispatchEvent(new Event('change'));
      location.hash = 'invitacion';
    });
    await pagina.evaluar(esperarVista, 'invitacion');
    const r = await pagina.evaluar(() => ({
      titulo: document.querySelector('section[data-vista="invitacion"] h1').textContent,
      acciones: !document.querySelector('[data-invitacion-acciones]').checkVisibility(),
      pedir: !document.querySelector('[data-invitacion-pedir]').checkVisibility(),
    }));
    assert.match(r.titulo, /ya no vale/);
    assert.equal(r.acciones, true, 'no deja crear el acceso');
    assert.equal(r.pedir, false, 'ofrece pedir otra');
  });

  test('un ancla que no es un paso no saca a la persona del paso', async () => {
    await pagina.ir(`${servidor.origen}${MAQUETA}?v=ancla#correo`);
    await pagina.evaluar(esperarVista, 'correo');
    await pagina.evaluar(() => { location.hash = 'ayuda'; });
    await esperar(300);
    assert.equal(await pagina.evaluar(() => window.EntrarMaqueta.estado().vista), 'correo');
  });

  test('al cambiar de paso, nada se anima más de 200 ms ni cambia de tamaño', async () => {
    await pagina.ir(`${servidor.origen}${MAQUETA}?v=paso#entrar`);
    await pagina.evaluar(esperarVista, 'entrar');
    const animaciones = await pagina.evaluar(() => new Promise((listo) => {
      location.hash = 'correo';
      requestAnimationFrame(() => requestAnimationFrame(() => {
        // La escena (el gato y el cielo) tiene su excepción en EX-17: se revisa aparte.
        listo(document.getAnimations().filter((a) => !a.effect?.target?.closest?.('.escena, .cielo')).map((a) => ({
          nombre: a.animationName ?? '',
          dura: Number(a.effect?.getComputedTiming().duration ?? 0),
          propiedades: (a.effect?.getKeyframes?.() ?? []).flatMap((k) => Object.keys(k)).filter((k) => !['offset', 'computedOffset', 'easing', 'composite'].includes(k)),
        })));
      }));
    }));
    const largas = animaciones.filter((a) => a.dura > 200);
    const deTamano = animaciones.filter((a) => a.propiedades.some((k) => k === 'width' || k === 'height'));
    assert.deepEqual(largas, [], 'ninguna pasa de 200 ms');
    assert.deepEqual(deTamano, [], 'ninguna cambia el ancho ni el alto');
  });

  test('abierta en «Ya entró», el gato llega contento', async () => {
    await pagina.ir(`${servidor.origen}${MAQUETA}?v=directo#listo`);
    await pagina.evaluar(esperarVista, 'listo');
    assert.equal(await pagina.evaluar(() => window.EntrarGato.estado().animo), 'contento');
  });

  test('la cabeza del gato es la del gato solo del logo (C29): el mismo trazo, en el mismo lugar y con sus ojos', async () => {
    await pagina.ir(`${servidor.origen}${MAQUETA}?v=cabeza#entrar`);
    await pagina.evaluar(esperarVista, 'entrar');
    const r = await pagina.evaluar(() => {
      const cara = document.querySelector('.gato__cara');
      const lugar = cara.closest('g[transform]');
      return {
        marco: lugar.parentElement.closest('g[transform]').getAttribute('transform'),
        lugar: lugar.getAttribute('transform'),
        contorno: cara.getAttribute('d'),
        ojos: [...document.querySelectorAll('.gato__ojo')].map((c) => ({ x: Number(c.getAttribute('cx')), y: Number(c.getAttribute('cy')), r: Number(c.getAttribute('r')) })),
        // La cabeza anterior se redondeaba con un borde; esta ya trae sus puntas redondas, y un borde la engordaría.
        borde: getComputedStyle(cara).stroke,
      };
    });
    assert.deepEqual(r, { ...leerGatoDelLogo(), borde: 'none' });
  });

  test('los ojos del gato son los de los íconos de las apps: el disco y su punto blanco, que descansa en su lugar', async () => {
    await pagina.ir(`${servidor.origen}${MAQUETA}?v=ojos-del-icono#entrar`);
    await pagina.evaluar(esperarVista, 'entrar');
    const r = await pagina.evaluar(() => {
      // Sin nada que mirar: el foco vuelve a la página.
      document.activeElement?.blur?.();
      const leer = (c) => ({ x: Number(c.getAttribute('cx')), y: Number(c.getAttribute('cy')), r: Number(c.getAttribute('r')) });
      return {
        ojos: [...document.querySelectorAll('.gato__ojo')].map(leer),
        puntos: [...document.querySelectorAll('.gato__punto')].map(leer),
        pupilas: document.querySelectorAll('.gato [class*="pupila"]').length,
      };
    });
    assert.deepEqual(r, { ...leerOjosDelIcono(), pupilas: 0 });
    await esperar(350);
    const corrido = await pagina.evaluar(() => ({
      mira: window.EntrarGato.estado().mira,
      corrido: getComputedStyle(document.querySelector('.gato__mirada')).translate,
    }));
    assert.deepEqual(corrido.mira, { x: 0, y: 0 });
    assert.match(corrido.corrido, /^(none|0px( 0px)?)$/, 'sin nada que mirar, el punto blanco no se corre de su lugar del ícono');
  });

  test('el gato cierra los ojos con la clave oculta y espía si la muestra', async () => {
    await pagina.ir(`${servidor.origen}${MAQUETA}?v=ojos#correo`);
    await pagina.evaluar(esperarVista, 'correo');
    await pagina.evaluar(() => document.getElementById('campo-clave').focus());
    assert.equal(await pagina.evaluar(() => window.EntrarGato.estado().animo), 'tapa');
    await pagina.evaluar(() => document.querySelector('[data-vista="correo"] [data-mostrar]').click());
    await esperar(50);
    const r = await pagina.evaluar(() => ({
      animo: window.EntrarGato.estado().animo,
      tipo: document.getElementById('campo-clave').type,
      presionado: document.querySelector('[data-vista="correo"] [data-mostrar]').getAttribute('aria-pressed'),
    }));
    assert.deepEqual(r, { animo: 'espia', tipo: 'text', presionado: 'true' });
  });

  test('el gato mira el correo mientras se escribe y parpadea solo mientras se ve', async () => {
    await pagina.ir(`${servidor.origen}${MAQUETA}?v=mira#correo`);
    await pagina.evaluar(esperarVista, 'correo');
    await escribir(pagina, '#campo-correo', 'r');
    const al_empezar = await pagina.evaluar(() => window.EntrarGato.estado().mira);
    await escribir(pagina, '#campo-correo', 'rosa.mendoza.de.la.cruz@gmail.com');
    const al_terminar = await pagina.evaluar(() => window.EntrarGato.estado().mira);
    assert.notDeepEqual(al_terminar, al_empezar, 'los puntos blancos de los ojos siguen lo escrito');

    const antes = await pagina.evaluar(() => window.EntrarGato.estado().parpadeos);
    await esperar(400);
    assert.ok((await pagina.evaluar(() => window.EntrarGato.estado().parpadeos)) > antes, 'parpadea');

    // Fuera de la vista: la escena se va hacia arriba y deja de parpadear.
    await pagina.evaluar(() => {
      document.body.style.minHeight = '400vh';
      window.scrollTo(0, document.body.scrollHeight);
    });
    await esperar(150);
    const fuera = await pagina.evaluar(() => window.EntrarGato.estado());
    await esperar(400);
    const despues = await pagina.evaluar(() => window.EntrarGato.estado());
    assert.equal(fuera.visible, false);
    assert.equal(despues.parpadeos, fuera.parpadeos, 'fuera de la vista no parpadea');
  });

  test('si Google no responde, ofrece el correo sin perder lo escrito (RF-NEG-01)', async () => {
    await pagina.ir(`${servidor.origen}${MAQUETA}?v=sin-google#correo`);
    await pagina.evaluar(esperarVista, 'correo');
    await escribir(pagina, '#campo-correo', 'rosa@gmail.com');
    await pagina.evaluar(() => {
      const control = document.querySelector('[data-ajuste="respuesta"]');
      control.value = 'google-no';
      control.dispatchEvent(new Event('change'));
      location.hash = 'entrar';
    });
    await pagina.evaluar(esperarVista, 'entrar');
    await enviar(pagina, '[data-vista="entrar"] form[data-accion="google"]');
    await pagina.evaluar(esperarVista, 'correo');
    await esperar(400);
    const r = await pagina.evaluar(() => ({
      aviso: document.querySelector('[data-vista="correo"] [data-aviso]:not([hidden])')?.textContent.trim(),
      correo: document.getElementById('campo-correo').value,
    }));
    assert.match(r.aviso ?? '', /Google no respondió/);
    assert.equal(r.correo, 'rosa@gmail.com');
  });

  test('una clave filtrada se rechaza con su motivo (RNF-SEG-03)', async () => {
    await pagina.ir(`${servidor.origen}${MAQUETA}?v=filtrada#clave-nueva`);
    await pagina.evaluar(esperarVista, 'clave-nueva');
    await pagina.evaluar(() => {
      const control = document.querySelector('[data-ajuste="respuesta"]');
      control.value = 'filtrada';
      control.dispatchEvent(new Event('change'));
    });
    await escribir(pagina, '#campo-clave-nueva', 'mi tienda abre a las ocho');
    await enviar(pagina, '[data-vista="clave-nueva"] form');
    await esperar(1100);
    const error = await pagina.evaluar(() => document.querySelector('[data-vista="clave-nueva"] .campo__error:not([hidden])')?.textContent.trim());
    assert.match(error ?? '', /filtración/);
  });
});

describe('la maqueta de la entrada, con «reducir movimiento»', () => {
  let servidor;
  let pagina;

  before(async () => {
    servidor = await servirCarpeta(RAIZ);
    pagina = await abrirChrome({ ancho: ANCHO, alto: ALTO, antes: RAPIDO, menosMovimiento: true });
  });
  after(async () => {
    await pagina?.cerrar();
    await servidor?.cerrar();
  });

  test('el gato queda quieto, no parpadea, y aun así cambia de ánimo', async () => {
    await pagina.ir(`${servidor.origen}${MAQUETA}?v=quieto#correo`);
    await pagina.evaluar(esperarVista, 'correo');
    await escribir(pagina, '#campo-correo', 'rosa.mendoza.de.la.cruz@gmail.com');
    await esperar(400);
    const r = await pagina.evaluar(() => ({
      ...window.EntrarGato.estado(),
      animaciones: document.getAnimations().filter((a) => a.effect?.target?.closest?.('.gato')).length,
    }));
    assert.equal(r.quieto, true);
    assert.equal(r.parpadeos, 0, 'no parpadea');
    assert.equal(r.esperandoParpadeo, false, 'ni lo programa');
    assert.deepEqual(r.mira, { x: 0, y: 0 }, 'los puntos blancos de los ojos no se mueven');
    assert.equal(r.animaciones, 0, 'nada se anima en la escena');
    await pagina.evaluar(() => document.getElementById('campo-clave').focus());
    assert.equal(await pagina.evaluar(() => window.EntrarGato.estado().animo), 'tapa', 'cierra los ojos de una vez');

    // Un error: el gato duda con la cabeza inclinada, de una vez.
    await escribir(pagina, '#campo-clave', '');
    await enviar(pagina, 'section[data-vista="correo"] form[data-accion="entrar"]');
    const duda = await pagina.evaluar(() => ({
      animo: window.EntrarGato.estado().animo,
      giro: getComputedStyle(document.querySelector('.gato__cabeza')).rotate,
    }));
    assert.equal(duda.animo, 'duda');
    assert.notEqual(duda.giro, 'none', 'la duda se ve aunque no se mueva');
  });

  test('al cambiar de paso, nada se desplaza: solo se funde', async () => {
    await pagina.ir(`${servidor.origen}${MAQUETA}?v=paso-quieto#entrar`);
    await pagina.evaluar(esperarVista, 'entrar');
    const mueven = await pagina.evaluar(() => new Promise((listo) => {
      location.hash = 'correo';
      requestAnimationFrame(() => requestAnimationFrame(() => {
        listo(document.getAnimations()
          .flatMap((a) => a.effect?.getKeyframes?.() ?? [])
          .filter((k) => (k.translate && k.translate !== 'none' && !/^0(px)?( 0(px)?)?$/.test(k.translate)) || (k.transform && k.transform !== 'none'))
          .map((k) => JSON.stringify(k)));
      }));
    }));
    assert.deepEqual(mueven, []);
  });
});

describe('la maqueta de la entrada, sin gato.js', () => {
  let carpeta;
  let servidor;
  let pagina;

  before(async () => {
    // Una copia de lo que la maqueta pide, sin el archivo del gato.
    carpeta = mkdtempSync(join(tmpdir(), 'coddvisor-entrar-'));
    const destino = join(carpeta, 'prototipos/entrar');
    mkdirSync(destino, { recursive: true });
    for (const archivo of ['index.html', 'estilo.css', 'textos.js', 'entrar.js', 'fuentes', 'propuesta-icono', 'gato-quieto.svg']) {
      cpSync(join(RAIZ, 'prototipos/entrar', archivo), join(destino, archivo), { recursive: true });
    }
    cpSync(join(RAIZ, 'paquetes/tokens/generado'), join(carpeta, 'paquetes/tokens/generado'), { recursive: true });
    cpSync(join(RAIZ, 'marca/logo'), join(carpeta, 'marca/logo'), { recursive: true });
    servidor = await servirCarpeta(carpeta);
    pagina = await abrirChrome({ ancho: ANCHO, alto: ALTO });
  });
  after(async () => {
    await pagina?.cerrar();
    await servidor?.cerrar();
    if (carpeta) rmSync(carpeta, { recursive: true, force: true });
  });

  test('la entrada sale entera, con el gato quieto, y se puede entrar', async () => {
    const antes = pagina.problemas.length;
    await pagina.ir(`${servidor.origen}${MAQUETA}#correo`);
    await pagina.evaluar(esperarVista, 'correo');
    const r = await pagina.evaluar(async () => {
      const quieto = document.querySelector('.escena__quieto');
      return {
        quieto: Boolean(quieto?.naturalWidth),
        gato: Boolean(document.querySelector('.gato')),
        dibujo: quieto ? await (await fetch(quieto.src)).text() : '',
      };
    });
    assert.deepEqual({ quieto: r.quieto, gato: r.gato }, { quieto: true, gato: false });
    // El dibujo quieto es el mismo gato: la cabeza del logo (C29), en su lugar, con los ojos del ícono.
    const logo = leerGatoDelLogo();
    const icono = leerOjosDelIcono();
    for (const parte of [`transform="${logo.marco}"`, `transform="${logo.lugar}"`, `d="${logo.contorno}"`, ...[...icono.ojos, ...icono.puntos].map((o) => `<circle cx="${o.x}" cy="${o.y}" r="${o.r}"`)]) {
      assert.ok(r.dibujo.includes(parte), `al dibujo quieto le falta ${parte}`);
    }
    await escribir(pagina, '#campo-correo', 'rosa@gmail.com');
    await escribir(pagina, '#campo-clave', 'una frase larga de prueba');
    await enviar(pagina, '[data-vista="correo"] form[data-accion="entrar"]');
    await pagina.evaluar(esperarVista, 'codigo');
    // Lo único que falla es el archivo que se quitó.
    assert.deepEqual(pagina.problemas.slice(antes).filter((p) => !p.includes('gato.js')), []);
  });
});

describe('la maqueta de la entrada, con axe (WCAG 2.2 AA)', { skip: AXE ? false : 'axe no está instalado: corra pnpm install en la raíz' }, () => {
  let servidor;

  before(async () => {
    servidor = await servirCarpeta(RAIZ);
  });
  after(async () => {
    await servidor?.cerrar();
  });

  for (const tema of ['claro', 'oscuro']) {
    test(`ningún paso tiene fallas de axe, en ${tema}`, async () => {
      const pagina = await abrirChrome({ ancho: ANCHO, alto: ALTO, antes: conAjustes({ tema }) });
      try {
        const fallas = [];
        for (const vista of ['entrar', 'correo', 'codigo', 'pedir', 'invitacion', 'recuperar', 'clave-nueva', 'listo', 'correo-con-errores']) {
          const destino = vista === 'correo-con-errores' ? 'correo' : vista;
          await pagina.ir(`${servidor.origen}${MAQUETA}?axe=${vista}#${destino}`);
          await pagina.evaluar(esperarVista, destino);
          if (vista === 'correo-con-errores') await enviar(pagina, 'section[data-vista="correo"] form[data-accion="entrar"]');
          await pagina.evaluar((codigo) => { (0, eval)(codigo); }, AXE);
          const halladas = await pagina.evaluar(async () => {
            const r = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] } });
            return r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
          });
          for (const h of halladas) fallas.push(`${vista}: ${h}`);
        }
        assert.deepEqual(fallas, []);
      } finally {
        await pagina.cerrar();
      }
    });
  }
});

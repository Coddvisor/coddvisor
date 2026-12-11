// La maqueta de Talento (prototipos/talento-rediseno) y el prototipo que está en
// talento.coddvisor.com (prototipos/talento) dicen lo mismo que los requerimientos
// aprobados. Son los seis puntos de la sección 5 de R12
// (arquitectura/talento/rondas/r12-la-web-con-el-diseno-aprobado/especificacion.md):
// donde una pantalla contradice un requerimiento, manda el requerimiento.
//
// Cada caso abre la página en Chrome, como la persona, y devuelve sus faltas: una
// lista vacía es que cumple. Cada uno trae su control, que pone la falta en la
// página y comprueba que el caso la ve: sin él, una clase que cambia de nombre
// dejaría el caso en verde sin mirar nada.
//
// Lo que todavía no se corrige va como FALLA ESPERADA, con la tarea que lo arregla.
// La marca también se cuida: si el caso ya cumple, falla y pide quitarla.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { abrirChrome, servirCarpeta } from './navegador-de-prueba.mjs';

const RAIZ = fileURLToPath(new URL('../../', import.meta.url));
const leer = (ruta) => readFileSync(`${RAIZ}${ruta}`, 'utf8');

/** La línea de servicio privado, del catálogo de textos: la misma que dice la web de verdad (RF-TAL-19). */
const LINEA_PRIVADA = JSON.parse(leer('paquetes/textos/catalogo/es-PE/talento.json'))['talento.marco.linea_privada'];
/** La clave del estado guardado sube de número con la maqueta: se lee de ella. */
const CLAVE_MAQUETA = /'(talento-maqueta-\d+)'/.exec(leer('prototipos/talento-rediseno/nucleo.js'))?.[1];

const CELULAR = { ancho: 360, alto: 780 };
const COMPUTADORA = { ancho: 1280, alto: 860 };

/** Las pantallas del prototipo, de su red (pantallas-de-talento.json): «cuenta ruta», con su id de ejemplo. */
const PANTALLAS_DEL_PROTOTIPO = Object.entries(JSON.parse(leer('sistema/herramientas/pantallas-de-talento.json')))
  .filter(([clave, v]) => /^\S+ \/\S*$/.test(clave) && !v.llega)
  .map(([clave]) => clave.split(' '))
  // El sitio de Coddvisor dibujado para dar contexto: no es una página de Talento.
  .filter(([, ruta]) => ruta !== '/sitio')
  .map(([cuenta, ruta]) => ({ cuenta: cuenta === 'sin-cuenta' ? '' : cuenta, ruta }));

// ---------- Cómo se anota un caso ----------

/**
 * Un caso que devuelve sus faltas. Con `hasta`, es una falla esperada hasta esa tarea:
 * pasa mientras haya faltas y falla cuando ya no las hay, para que nadie olvide la marca.
 * `por` dice qué faltas se esperan: otra distinta, como un botón que no se encontró, sí
 * rompe la prueba. Con FALTAS=1 las escribe todas.
 */
function caso(nombre, { hasta, por } = {}, buscarFaltas) {
  test(hasta ? `${nombre} (falla esperada hasta ${hasta})` : nombre, async () => {
    const faltas = await buscarFaltas();
    if (process.env.FALTAS && faltas.length) console.log(`${nombre}\n  ${faltas.join('\n  ')}`);
    if (!hasta) return assert.deepEqual(faltas, []);
    assert.notEqual(faltas.length, 0, `Ya cumple: quite la marca «hasta: ${hasta}» de este caso.`);
    assert.deepEqual(faltas.filter((f) => !por.test(f)), [], 'Faltas que no son las que se esperan.');
  });
}

// ---------- Lo que corre dentro de la página ----------

/** Ayudas que los casos usan dentro de la página. Se cargan una vez, antes que la página. */
const AYUDAS = `globalThis.__ver = {
  visible(el) {
    if (!el) return false;
    const r = el.getBoundingClientRect(), e = getComputedStyle(el);
    return r.width > 1 && r.height > 1 && e.visibility !== 'hidden' && e.opacity !== '0';
  },
  plano: (t) => String(t ?? '').replace(/\\s+/g, ' ').trim(),
  quieta: async () => {
    for (;;) {
      const antes = location.hash;
      await new Promise((r) => setTimeout(r, 0));
      await new Promise((r) => requestAnimationFrame(() => r()));
      if (location.hash === antes) return;
    }
  },
};`;

/** RF-TAL-07: ninguna tarjeta de la lista dice qué negocio está detrás. */
function tarjetasConNegocio(selector, nombres) {
  const tarjetas = [...document.querySelectorAll(selector)].filter(globalThis.__ver.visible);
  if (!tarjetas.length) return [`no hay ninguna tarjeta (${selector}) en ${location.hash}`];
  return tarjetas.flatMap((t) => nombres.filter((n) => globalThis.__ver.plano(t.innerText).includes(n)).map((n) => `${location.hash}: una tarjeta dice «${n}»`));
}

/** RF-TAL-10: la lista de postulantes no trae ninguna ficha abierta, y antes de abrir dice que gasta una lectura. */
function postulantesSinAbrir(ficha) {
  const { visible, plano } = globalThis.__ver;
  const faltas = [];
  if ([...document.querySelectorAll(ficha)].some(visible)) faltas.push(`${location.hash}: hay una ficha abierta sin tocarla`);
  const pagina = plano(document.querySelector('#app').innerText);
  if (!/abrir[^.]* gasta una lectura/i.test(pagina)) faltas.push(`${location.hash}: no dice que abrir una ficha gasta una lectura`);
  return faltas;
}

/** RF-TAL-21: nada ordena ni puntúa a quien postula. */
function puntajeUOrden() {
  const { plano } = globalThis.__ver;
  const textos = [document.querySelector('#app'), document.querySelector('#capas')].filter(Boolean).map((n) => plano(n.innerText)).join(' ');
  const faltas = [];
  if (document.querySelector('[data-cambio="orden-q"]') || /Ordenar por/i.test(textos)) faltas.push(`${location.hash}: ofrece ordenar a las personas`);
  for (const patron of [/\d+ de \d+ requisitos?/i, /Requisitos \d+ de \d+/i, /como usted busca: \d+ de \d+/i]) {
    const halla = patron.exec(textos);
    if (halla) faltas.push(`${location.hash}: «${halla[0]}» es un puntaje`);
  }
  return faltas;
}

/** RF-TAL-19: la firma entera, la línea privada en la cabecera y el libro de reclamaciones, a la vista. */
function marcoCompleto(donde, linea) {
  const { visible, plano } = globalThis.__ver;
  const faltas = [];
  const cabecera = [...document.querySelectorAll('header.cab-v, header.cabecera')].find(visible);
  if (!cabecera) return [`${donde}: no tiene cabecera`];
  const firma = cabecera.querySelector('.cab-v__marca, .marca');
  const conLogotipo = [...firma.querySelectorAll('img')].some((i) => visible(i) && i.src.includes('logotipo'));
  const dice = `${conLogotipo ? 'Coddvisor ' : ''}${[...firma.querySelectorAll('span')].filter((s) => visible(s) && !s.childElementCount).map((s) => plano(s.textContent)).join(' ')}`;
  if (!/Coddvisor Talento/.test(plano(dice))) faltas.push(`${donde}: la firma dice «${plano(dice)}»`);
  if (!/Coddvisor Talento/.test(firma.getAttribute('aria-label') ?? '')) faltas.push(`${donde}: la firma se lee en voz alta «${firma.getAttribute('aria-label')}»`);
  if (firma.getBoundingClientRect().left < 0 || [...cabecera.querySelectorAll('a, button')].some((b) => visible(b) && b.getBoundingClientRect().right > innerWidth + 1)) faltas.push(`${donde}: la cabecera se sale del ancho`);
  const seTapan = [...firma.parentElement.children].filter((n) => n !== firma && visible(n)).some((n) => n.getBoundingClientRect().left < firma.getBoundingClientRect().right - 1);
  if (seTapan) faltas.push(`${donde}: la firma se tapa con lo que sigue`);
  if (!plano(cabecera.innerText).includes(linea)) faltas.push(`${donde}: la cabecera no lleva la línea de servicio privado`);
  const libro = [...document.querySelectorAll('footer a')].find((a) => visible(a) && /libro-de-reclamaciones/.test(a.href));
  if (!libro) faltas.push(`${donde}: no lleva el libro de reclamaciones`);
  return faltas;
}

/** Lo que dice el mensaje pasajero y si ofrece volver atrás. */
function mensajePasajero(esperado) {
  const { plano } = globalThis.__ver;
  // Puede estar entrando todavía, casi transparente: basta con que ocupe su lugar.
  const m = [...document.querySelectorAll('.toast, #flotante')].find((n) => n.getBoundingClientRect().width > 1);
  if (!m) return [`no salió el mensaje «${esperado}»`];
  const faltas = [];
  if (!plano(m.innerText).includes(esperado)) faltas.push(`el mensaje no dice «${esperado}», dice «${plano(m.innerText)}»`);
  if ([...m.querySelectorAll('button')].some((b) => /deshacer/i.test(b.textContent))) faltas.push(`«${esperado}» ofrece Deshacer`);
  return faltas;
}

/** Cuando ya se respondió, ningún botón de la ficha lo deshace con otro nombre. */
function vueltasAtras(donde) {
  return [...document.querySelectorAll('#app button, #capas button')]
    // El mensaje pasajero tiene su propio caso.
    .filter((b) => globalThis.__ver.visible(b) && !b.closest('.toast, #flotante'))
    .map((b) => globalThis.__ver.plano(b.innerText))
    .filter((t) => /deshacer|volver a considerar/i.test(t))
    .map((t) => `${donde}: «${t}» deshace una respuesta que ya llegó`);
}

// ---------- Cómo se maneja cada una ----------

/** Abre la maqueta de cero con un rol y una ruta. `estado` cambia lo guardado. */
async function abrirMaqueta(nav, origen, rol, ruta, estado = {}) {
  await nav.ir(`${origen}/prototipos/talento-rediseno/index.html?${Math.random()}#no-existe`);
  await nav.evaluar(
    (clave, e) => localStorage.setItem(clave, JSON.stringify(e)),
    CLAVE_MAQUETA,
    { rol, bienvenida: false, vista: 'compu', tema: 'claro', ...estado },
  );
  await nav.ir(`${origen}/prototipos/talento-rediseno/index.html?${Math.random()}#${ruta}`);
}

/** Cambia de rol y de ruta sin volver a cargar la página. */
async function irEnMaqueta(nav, rol, ruta) {
  await nav.evaluar(
    async (r, h) => {
      window.C.cerrarTodo();
      window.C.E.rol = r;
      window.C.E.eq.codigo = true;
      window.C.ir(h);
      await globalThis.__ver.quieta();
    },
    rol,
    ruta,
  );
}

/** Abre el prototipo con sus datos de ejemplo. */
async function abrirPrototipo(nav, origen) {
  await nav.ir(`${origen}/prototipos/talento/index.html?${Math.random()}`);
  await nav.evaluar(
    () =>
      new Promise((listo) => {
        const mirar = () => (window.TalentoAlmacen?.estado && document.querySelector('#app')?.childElementCount ? listo(undefined) : setTimeout(mirar, 20));
        mirar();
      }),
  );
  await nav.evaluar(async () => {
    document.querySelector('[data-accion="reiniciar"]').click();
    await globalThis.__ver.quieta();
  });
}

/** Entra con una cuenta de ejemplo («» es sin cuenta) y abre una ruta. */
async function irEnPrototipo(nav, cuenta, ruta) {
  await nav.evaluar(
    async (c, r) => {
      const ver = document.querySelector('[data-cambio="ver-como"]');
      if (ver.value !== c) {
        ver.value = c;
        ver.dispatchEvent(new Event('change', { bubbles: true }));
        await globalThis.__ver.quieta();
      }
      location.hash = r;
      await globalThis.__ver.quieta();
    },
    cuenta,
    ruta,
  );
}

/** Toca, en orden, lo que tocaría la persona. Falla si algo no está. */
async function tocar(nav, ...selectores) {
  await nav.evaluar(async (lista) => {
    for (const s of lista) {
      const el = [...document.querySelectorAll(s)].find(globalThis.__ver.visible);
      if (!el) throw new Error(`No está ${s} en ${location.hash}.`);
      el.click();
      await globalThis.__ver.quieta();
    }
  }, selectores);
}

// ---------- Los casos ----------

describe('la maqueta de Talento dice lo que los requerimientos', () => {
  let servidor, celular, computadora;
  before(async () => {
    servidor = await servirCarpeta(RAIZ);
    celular = await abrirChrome({ ...CELULAR, antes: AYUDAS, zona: 'America/Lima' });
    computadora = await abrirChrome({ ...COMPUTADORA, antes: AYUDAS, zona: 'America/Lima' });
  });
  after(async () => {
    await celular?.cerrar();
    await computadora?.cerrar();
    await servidor?.cerrar();
  });
  const cadaUna = () => [celular, computadora];
  const nombres = (nav) => nav.evaluar(() => window.D.negocios.flatMap((n) => [n.nombre, n.corto]));

  test('la maqueta guarda su estado con una clave que esta prueba encuentra', () => assert.ok(CLAVE_MAQUETA));

  caso('RF-TAL-07: la tarjeta de la lista pública no dice qué negocio está detrás', { hasta: 'T3', por: /una tarjeta dice/ }, async () => {
    const faltas = [];
    for (const [rol, ruta] of [['visita', 'avisos'], ['persona', 'avisos'], ['persona', 'guardados']]) {
      await abrirMaqueta(computadora, servidor.origen, rol, ruta);
      faltas.push(...(await computadora.evaluar(tarjetasConNegocio, '.av', await nombres(computadora))));
    }
    return faltas;
  });
  test('RF-TAL-07: el aviso abierto sí dice el negocio, con su insignia', async () => {
    await abrirMaqueta(computadora, servidor.origen, 'visita', 'aviso-a1');
    const cabeza = await computadora.evaluar(() => document.querySelector('.det__cab').innerText);
    assert.match(cabeza, /Panadería/);
    assert.match(cabeza, /RUC verificado/);
  });
  test('RF-TAL-07, control: una tarjeta que dice el negocio es una falta', async () => {
    await abrirMaqueta(computadora, servidor.origen, 'visita', 'avisos');
    await computadora.evaluar(() => document.querySelector('.av').append(`Sea parte de ${window.D.negocios[0].nombre}`));
    assert.notDeepEqual(await computadora.evaluar(tarjetasConNegocio, '.av', await nombres(computadora)), []);
  });

  caso('RF-TAL-10: Postulantes no abre ninguna ficha sola y dice que abrir una gasta una lectura', { hasta: 'T4', por: /ficha abierta|gasta una lectura/ }, async () => {
    const faltas = [];
    for (const nav of cadaUna()) {
      for (const pestanaQ of ['nuevo', 'interesa', 'todos']) {
        await abrirMaqueta(nav, servidor.origen, 'negocio', 'postulantes-a1', { pestanaQ });
        faltas.push(...(await nav.evaluar(postulantesSinAbrir, '.ficha')));
      }
    }
    return faltas;
  });
  test('RF-TAL-10, control: tocar a una persona sí abre su ficha, y abierta sola es una falta', async () => {
    for (const nav of cadaUna()) {
      await abrirMaqueta(nav, servidor.origen, 'negocio', 'postulantes-a1');
      await tocar(nav, '[data-accion="ver-q"]');
      const faltas = await nav.evaluar(postulantesSinAbrir, '.ficha');
      assert.ok(faltas.some((f) => f.includes('ficha abierta')), String(faltas));
    }
  });

  caso('RF-TAL-21: nada ordena ni puntúa a quien postula, y va primero quien postuló al último', { hasta: 'T4', por: /ordenar a las personas|es un puntaje|no va de la más reciente/ }, async () => {
    const faltas = [];
    for (const bandeja of ['lista', 'columnas']) {
      await abrirMaqueta(computadora, servidor.origen, 'negocio', 'postulantes-a1', { bandeja, pestanaQ: 'todos' });
      faltas.push(...(await computadora.evaluar(puntajeUOrden)));
      faltas.push(
        ...(await computadora.evaluar((cual) => {
          const grupos = cual === 'lista' ? [document.querySelector('.bandeja .lista')] : [...document.querySelectorAll('.cols .col')];
          return grupos.flatMap((g) => {
            const dias = [...g.querySelectorAll('button[data-id]')].map((b) => window.C.E.postulantes.find((p) => p.id === b.dataset.id).hace);
            return dias.some((d, i) => i && d < dias[i - 1]) ? [`${cual}: no va de la más reciente a la más antigua (días: ${dias})`] : [];
          });
        }, bandeja)),
      );
    }
    // Y la ficha abierta tampoco cuenta los requisitos.
    await abrirMaqueta(computadora, servidor.origen, 'negocio', 'postulantes-a1');
    await tocar(computadora, '[data-accion="ver-q"]');
    faltas.push(...(await computadora.evaluar(puntajeUOrden)));
    return faltas;
  });
  test('RF-TAL-21, control: un «2 de 3 requisitos» y un «Ordenar por» son dos faltas', async () => {
    await abrirMaqueta(computadora, servidor.origen, 'negocio', 'mis-avisos');
    assert.deepEqual(await computadora.evaluar(puntajeUOrden), []);
    await computadora.evaluar(() => document.querySelector('#app main').append('Ordenar por. 2 de 3 requisitos.'));
    assert.equal((await computadora.evaluar(puntajeUOrden)).length, 2);
  });

  caso('RF-TAL-19: cada pantalla, con cada papel, lleva la firma entera, la línea privada y el libro', { hasta: 'T5', por: /la firma (dice|se lee)|línea de servicio privado/ }, async () => {
    const faltas = [];
    for (const [nav, { ancho }] of [[celular, CELULAR], [computadora, COMPUTADORA]]) {
      await abrirMaqueta(nav, servidor.origen, 'visita', 'avisos');
      const pantallas = await nav.evaluar(() => Object.entries(window.C.RUTAS).flatMap(([ruta, r]) => r.roles.map((rol) => [rol, r.p ? `${ruta}-${r.p}` : ruta])));
      assert.ok(pantallas.length > 25, `solo encontré ${pantallas.length} pantallas`);
      for (const [rol, ruta] of pantallas) {
        await irEnMaqueta(nav, rol, ruta);
        faltas.push(...(await nav.evaluar(marcoCompleto, `${ancho} px, ${rol}, ${ruta}`, LINEA_PRIVADA)));
      }
      // Antes de dar su código, el equipo de Coddvisor ve una sola pantalla.
      await abrirMaqueta(nav, servidor.origen, 'equipo', 'cifras');
      faltas.push(...(await nav.evaluar(marcoCompleto, `${ancho} px, equipo sin código`, LINEA_PRIVADA)));
    }
    return faltas;
  });
  test('RF-TAL-19, control: sin el libro, con media firma o sin la línea, son faltas', async () => {
    await abrirMaqueta(celular, servidor.origen, 'visita', 'avisos');
    await celular.evaluar(() => {
      document.querySelector('footer .libro').remove();
      for (const s of document.querySelectorAll('.cab-v__marca span:not(.marca-producto)')) s.remove();
    });
    const faltas = await celular.evaluar(marcoCompleto, 'control', 'Una línea que nadie escribió.');
    for (const falta of ['el libro', 'la firma dice', 'línea de servicio privado']) assert.ok(faltas.some((f) => f.includes(falta)), `${falta}: ${faltas}`);
  });

  caso('RF-TAL-12: responder a una persona no ofrece «Deshacer»', { hasta: 'T5', por: /Deshacer$|deshace una respuesta|promete deshacerlo/ }, async () => {
    const faltas = [];
    const desdeCero = () => abrirMaqueta(computadora, servidor.origen, 'negocio', 'postulantes-a1');
    await desdeCero();
    await tocar(computadora, '[data-accion="ver-q"]', '[data-accion="interesa"]');
    faltas.push(...(await computadora.evaluar(mensajePasajero, 'que le interesa')));
    await desdeCero();
    await tocar(computadora, '[data-accion="ver-q"]', '[data-accion="no-sigue"]', '[data-accion="no-sigue-si"]');
    faltas.push(...(await computadora.evaluar(mensajePasajero, 'Respuesta enviada a')));
    await desdeCero();
    await tocar(computadora, '[data-cambio="elegir-todos"]', '[data-accion="lote-no"]', '[data-accion="no-sigue-si"]');
    faltas.push(...(await computadora.evaluar(mensajePasajero, 'Respuesta enviada a')));
    // Quien ya recibió su respuesta: la ficha tampoco la deshace con otro botón.
    await abrirMaqueta(computadora, servidor.origen, 'negocio', 'postulantes-a1', { pestanaQ: 'no' });
    await tocar(computadora, '[data-accion="ver-q"]');
    faltas.push(...(await computadora.evaluar(vueltasAtras, 'la ficha de quien no sigue')));
    return faltas;
  });
  caso('RF-TAL-09: retirar una postulación no ofrece «Deshacer»', { hasta: 'T5', por: /ofrece Deshacer$/ }, async () => {
    await abrirMaqueta(computadora, servidor.origen, 'persona', 'postulacion-p1');
    await tocar(computadora, '[data-accion="retirar"]', '[data-accion="retirar-si"]');
    return computadora.evaluar(mensajePasajero, 'Retiró su postulación');
  });
  test('RF-TAL-09 y RF-TAL-12, control: un mensaje que sí se deshace es una falta', async () => {
    await abrirMaqueta(computadora, servidor.origen, 'persona', 'avisos');
    // Quitar un guardado no le llega a nadie: ese sí lleva «Deshacer» (decisión 10 del plan).
    await tocar(computadora, '.av [data-accion="guardar"][aria-pressed="true"]');
    assert.deepEqual(await computadora.evaluar(mensajePasajero, 'Lo quitó de guardados'), ['«Lo quitó de guardados» ofrece Deshacer']);
    await computadora.evaluar(() => document.querySelector('#app main').append(Object.assign(document.createElement('button'), { textContent: 'Volver a considerar' })));
    assert.equal((await computadora.evaluar(vueltasAtras, 'control')).length, 1);
  });
});

describe('el prototipo de talento.coddvisor.com dice lo que los requerimientos', () => {
  let servidor, celular, computadora;
  before(async () => {
    servidor = await servirCarpeta(RAIZ);
    celular = await abrirChrome({ ...CELULAR, antes: AYUDAS, zona: 'America/Lima' });
    computadora = await abrirChrome({ ...COMPUTADORA, antes: AYUDAS, zona: 'America/Lima' });
  });
  after(async () => {
    await celular?.cerrar();
    await computadora?.cerrar();
    await servidor?.cerrar();
  });
  const cadaUna = () => [celular, computadora];
  const nombres = (nav) => nav.evaluar(() => window.TalentoAlmacen.estado.empresas.map((e) => e.nombre));
  const FICHA = '.persona-grande, [data-deslizar]';

  caso('RF-TAL-07: la tarjeta de la lista pública no dice qué negocio está detrás', { hasta: 'T7', por: /una tarjeta dice/ }, async () => {
    const faltas = [];
    await abrirPrototipo(computadora, servidor.origen);
    for (const [cuenta, ruta] of [['', '/'], ['c-post', '/'], ['c-post', '/guardados']]) {
      // La cuenta de ejemplo no guardó ninguno: se guarda el primero de la lista.
      if (ruta === '/guardados') await tocar(computadora, '.av [data-accion="guardar-aviso"]');
      await irEnPrototipo(computadora, cuenta, ruta);
      faltas.push(...(await computadora.evaluar(tarjetasConNegocio, '.av', await nombres(computadora))));
    }
    return faltas;
  });
  test('RF-TAL-07: el aviso abierto sí dice el negocio', async () => {
    await abrirPrototipo(computadora, servidor.origen);
    await irEnPrototipo(computadora, '', '/aviso/a1');
    const dice = await computadora.evaluar(() => document.querySelector('#app main, #app').innerText.includes(window.TalentoAlmacen.empresa(window.TalentoAlmacen.aviso('a1').empresaId).nombre));
    assert.ok(dice);
  });

  caso('RF-TAL-10: Postulantes no abre ninguna ficha sola y dice que abrir una gasta una lectura', { hasta: 'T7', por: /ficha abierta|gasta una lectura/ }, async () => {
    const faltas = [];
    for (const nav of cadaUna()) {
      await abrirPrototipo(nav, servidor.origen);
      await irEnPrototipo(nav, 'c-emp', '/empresa/aviso/a1');
      faltas.push(...(await nav.evaluar(postulantesSinAbrir, FICHA)));
    }
    return faltas;
  });

  caso('RF-TAL-21: nada ordena ni puntúa a quien postula, y va primero quien postuló al último', { hasta: 'T7', por: /ordenar a las personas|es un puntaje|no va de la más reciente/ }, async () => {
    const faltas = [];
    await abrirPrototipo(computadora, servidor.origen);
    await irEnPrototipo(computadora, 'c-emp', '/empresa/aviso/a1');
    faltas.push(...(await computadora.evaluar(puntajeUOrden)));
    faltas.push(
      ...(await computadora.evaluar(() =>
        [...document.querySelectorAll('.columna-tablero')].flatMap((c) => {
          const dias = [...c.querySelectorAll('[data-accion="ver"]')].map((b) => window.TalentoAlmacen.postulacion(b.dataset.pid).fecha);
          return dias.some((d, i) => i && d > dias[i - 1]) ? [`${c.getAttribute('aria-label')}: no va de la más reciente a la más antigua (${dias})`] : [];
        }),
      )),
    );
    return faltas;
  });

  caso('RF-TAL-19: cada pantalla, con cada cuenta, lleva la firma entera, la línea privada y el libro', { hasta: 'T7', por: /la firma (dice|se lee)|línea de servicio privado/ }, async () => {
    const faltas = [];
    assert.ok(PANTALLAS_DEL_PROTOTIPO.length > 60, `solo encontré ${PANTALLAS_DEL_PROTOTIPO.length} pantallas`);
    for (const [nav, { ancho }] of [[celular, CELULAR], [computadora, COMPUTADORA]]) {
      await abrirPrototipo(nav, servidor.origen);
      for (const { cuenta, ruta } of PANTALLAS_DEL_PROTOTIPO) {
        await irEnPrototipo(nav, cuenta, ruta);
        faltas.push(...(await nav.evaluar(marcoCompleto, `${ancho} px, ${cuenta || 'sin cuenta'}, ${ruta}`, LINEA_PRIVADA)));
      }
    }
    return faltas;
  });

  caso('RF-TAL-12: responder a una persona no ofrece «Deshacer»', { hasta: 'T7', por: /Deshacer$|deshace una respuesta|promete deshacerlo/ }, async () => {
    const faltas = [];
    const nuevaDeA1 = async () => {
      await abrirPrototipo(computadora, servidor.origen);
      const pid = await computadora.evaluar(() => window.TalentoAlmacen.postulacionesDeAviso('a1').find((p) => window.TalentoAlmacen.lecturaDe(p) === 'nueva').id);
      await irEnPrototipo(computadora, 'c-emp', `/empresa/postulante/${pid}`);
      return pid;
    };
    const gesto = (cual) => `#app [data-accion="gesto"][data-gesto="${cual}"]`;
    const enviar = (form) => computadora.evaluar(async (s) => {
      const f = document.querySelector(s);
      const motivo = f.querySelector('input[name="motivo"]');
      if (motivo) motivo.checked = true;
      for (const c of f.querySelectorAll('[required]')) if (!c.value) c.value = 'Rosa';
      f.requestSubmit();
      await globalThis.__ver.quieta();
    }, `#dialogo form[data-form="${form}"]`);
    await nuevaDeA1();
    await tocar(computadora, gesto('interesa'));
    faltas.push(...(await computadora.evaluar(mensajePasajero, 'Le avisamos a')));
    await tocar(computadora, gesto('entrevista'));
    await enviar('entrevista');
    faltas.push(...(await computadora.evaluar(mensajePasajero, 'Le enviamos la invitación a')));
    await nuevaDeA1();
    await tocar(computadora, gesto('reserva'));
    faltas.push(...(await computadora.evaluar(mensajePasajero, 'Le ofrecimos a')));
    await nuevaDeA1();
    await tocar(computadora, gesto('descartado'));
    faltas.push(...(await computadora.evaluar(() => (/puede deshacerlo/.test(document.querySelector('#dialogo').innerText) ? ['el diálogo de «Esta vez no» promete deshacerlo'] : []))));
    await enviar('descarte');
    faltas.push(...(await computadora.evaluar(mensajePasajero, 'Le enviamos un mensaje amable a')));
    faltas.push(...(await computadora.evaluar(vueltasAtras, 'la ficha de quien no sigue')));
    await irEnPrototipo(computadora, 'c-emp', '/empresa/aviso/a1');
    faltas.push(...(await computadora.evaluar(vueltasAtras, 'el tablero')));
    return faltas;
  });
  caso('RF-TAL-09: retirar una postulación no ofrece «Deshacer»', { hasta: 'T7', por: /ofrece Deshacer$/ }, async () => {
    await abrirPrototipo(computadora, servidor.origen);
    await irEnPrototipo(computadora, 'c-post', '/postulacion/q1');
    await tocar(computadora, '#app [data-accion="retirar"]');
    await computadora.evaluar(async () => {
      const f = document.querySelector('#dialogo form[data-form="retiro"]');
      f.querySelector('input[name="motivo"]').checked = true;
      f.requestSubmit();
      await globalThis.__ver.quieta();
    });
    return computadora.evaluar(mensajePasajero, 'Retiró su postulación');
  });
});

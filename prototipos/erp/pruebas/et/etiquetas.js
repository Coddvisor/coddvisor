/* La tienda arma sus etiquetas (prueba et, EX-28). Lo pidió la fundadora el 9-dic-2026: «Las etiquetas que se usan para las
   prendas también deben ser configurables, es decir colocar como quieren que se vea, quitar cosas o agregar, el
   tamaño, etc.» Un diseño de etiqueta tiene nombre, tamaño, qué lleva, en qué orden y cómo se ve cada cosa; la tienda
   guarda varios y elige con cuál imprime en «Etiquetas». El diseño se cambia en su pantalla, «etiqueta-<id>».
   generar.py pega este archivo en el «antes» de cada escena: deja en window.ET lo que se repite, y «revisar» lo usa.
   Cada revisión devuelve { ok, ... }: ok es falso si algo no está como se pidió. */
window.ET = (function () {
  function pausa(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function limpio(x) { return x ? (x.textContent || '').replace(/\s+/g, ' ').trim() : ''; }
  function el(sel, raiz) {
    var x = (raiz || document).querySelector(sel);
    if (!x) throw new Error('no está: ' + sel);
    return x;
  }
  async function clic(sel, ms) { el(sel).click(); await pausa(ms == null ? 350 : ms); }
  async function ir(h, ms) { location.hash = '#' + h; await pausa(ms || 550); }
  // Se ve: está en la página, no lleva «hidden» y ocupa lugar
  function visible(sel) {
    var x = document.querySelector(sel);
    if (!x || x.hidden || x.closest('[hidden]')) return false;
    var r = x.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }

  /* ---------- Lo guardado ---------- */
  function estado() { return C.tienda().etiquetas; }
  function diseno(id) { return (estado().disenos || []).find(function (d) { return d.id === id; }) || null; }
  // Los diseños que la tienda tiene hoy: un diseño eliminado sigue guardado, con su estado (nada se borra)
  function activos() { return (estado().disenos || []).filter(function (d) { return d.estado !== 'eliminado'; }); }
  function campo(id, c) { var d = diseno(id); return d ? d.campos.find(function (x) { return x.id === c; }) || null : null; }
  // Lo que lleva un diseño, en su orden
  function lleva(id) { var d = diseno(id); return d ? d.campos.filter(function (x) { return x.on; }).map(function (x) { return x.id; }) : []; }
  function medida(id) { var d = diseno(id); return d ? { tam: d.tam, ancho: d.ancho, alto: d.alto } : null; }

  /* ---------- La etiqueta dibujada ----------
     «raiz»: la caja que la contiene («.et-previa» en Etiquetas, «#etq-vista» en el diseño). Devuelve sus milímetros
     (los que dice la etiqueta), lo que mide en pantalla, lo que lleva en su orden con su texto, si conserva la
     proporción, cuántos píxeles ocupa cada milímetro y si entra entera en su caja (no sale cortada) */
  function etq(raiz) {
    var caja = el(raiz), x = caja.querySelector('.etq');
    if (!x) return null;
    var r = x.getBoundingClientRect(), c = caja.getBoundingClientRect(), cs = getComputedStyle(x);
    var mm = [parseFloat(cs.getPropertyValue('--etq-ancho')), parseFloat(cs.getPropertyValue('--etq-alto'))];
    var campos = [].slice.call(x.querySelectorAll('.etq__campo')), textos = {};
    campos.forEach(function (y) { textos[y.dataset.campo] = limpio(y); });
    var uno = campos.filter(function (y) { return y.dataset.campo !== 'barras'; })[0];
    return {
      mm: mm, px: [Math.round(r.width * 10) / 10, Math.round(r.height * 10) / 10],
      campos: campos.map(function (y) { return y.dataset.campo; }), textos: textos,
      alinea: uno ? getComputedStyle(uno).textAlign : '',
      escala: Math.round(r.width / mm[0] * 100) / 100,
      proporcion: Math.abs((r.width / r.height) / (mm[0] / mm[1]) - 1) < 0.02,
      dentro: r.left >= c.left - 1 && r.right <= c.right + 1 && r.top >= c.top - 1 && r.bottom <= c.bottom + 1
    };
  }
  // Lo que la prueba mide por su cuenta: lo que lleva no entra en la etiqueta (es más alto o más ancho que ella)
  function desborda(raiz) {
    var x = el(raiz).querySelector('.etq');
    if (!x) throw new Error('no hay etiqueta en ' + raiz);
    var z = x.style.zoom;
    x.style.zoom = 1;
    var mal = x.scrollHeight > x.clientHeight + 1 || x.scrollWidth > x.clientWidth + 1 ||
      [].some.call(x.querySelectorAll('.etq__campo'), function (y) { return y.scrollWidth > y.clientWidth + 1; });
    x.style.zoom = z;
    return mal;
  }
  // Lo que se compara entre dos etiquetas: la misma medida, lo mismo, en el mismo orden y con la misma alineación
  function igual(a, b) {
    var f = function (q) { return q ? JSON.stringify([q.mm, q.campos, q.textos, q.alinea]) : 'sin etiqueta'; };
    return f(a) === f(b);
  }

  /* ---------- «Etiquetas»: con qué etiqueta se imprime ---------- */
  function opciones() {
    return [].map.call(document.querySelectorAll('#contenido [data-accion="et-diseno"]'), function (b) {
      return { id: b.dataset.id, texto: limpio(b), elegido: b.getAttribute('aria-checked') === 'true' };
    });
  }
  async function elegir(id) { await clic('#contenido [data-accion="et-diseno"][data-id="' + id + '"]', 450); }

  /* ---------- La pantalla de un diseño ---------- */
  function interruptor(c) { return el('#etq-campos input[data-cambio="etq-campo"][data-id="' + c + '"]'); }
  async function prender(c, on) { var i = interruptor(c); if (i.checked !== on) { i.click(); await pausa(380); } }
  function mover(c, d) { return el('#etq-campos [data-accion="etq-mover"][data-id="' + c + '"][data-d="' + d + '"]'); }
  async function letra(c, l) { await clic('#etq-campos [data-accion="etq-letra"][data-id="' + c + '"][data-letra="' + l + '"]'); }
  function letraElegida(c) {
    var b = document.querySelector('#etq-campos [data-accion="etq-letra"][data-id="' + c + '"][aria-pressed="true"]');
    return b ? b.dataset.letra : null;
  }
  async function negrita(c) { await clic('#etq-campos [data-accion="etq-negrita"][data-id="' + c + '"]'); }
  async function tam(id) { await clic('#contenido [data-accion="etq-tam"][data-id="' + id + '"]', 420); }
  function tamElegido() { var b = document.querySelector('#contenido [data-accion="etq-tam"][aria-checked="true"]'); return b ? b.dataset.id : null; }
  async function alinea(a) { await clic('#contenido [data-accion="etq-alinea"][data-id="' + a + '"]'); }
  function alineaElegida() { var b = document.querySelector('#contenido [data-accion="etq-alinea"][aria-pressed="true"]'); return b ? b.dataset.id : null; }
  // Escribe en un campo como la persona: mientras escribe («input») y al salir del campo («change»)
  async function poner(sel, valor) {
    var x = el(sel);
    x.focus(); x.value = valor;
    x.dispatchEvent(new Event('input', { bubbles: true })); await pausa(150);
    x.dispatchEvent(new Event('change', { bubbles: true })); await pausa(380);
  }
  // Lo que un campo dice cuando no acepta lo escrito: '' si no dice nada
  function error(id) { return limpio(document.querySelector('#' + id + '-msg .campo__error')); }

  /* ---------- Lo común ---------- */
  function aviso() { return limpio(document.querySelector('.toast span')); }
  async function deshacer() {
    var b = document.querySelector('.toast button');
    if (!b || limpio(b) !== 'Deshacer') throw new Error('el aviso no trae «Deshacer»: ' + aviso());
    b.click(); await pausa(500);
  }
  function marcada() { var a = document.querySelector('.nav a[aria-current="page"]'); return a ? a.getAttribute('href').slice(1) : ''; }
  function barra() { return [].map.call(document.querySelectorAll('.pestanas-celular [aria-current]'), limpio); }
  function h1() { return limpio(document.querySelector('#contenido h1')); }
  function ambar() { return [].filter.call(document.querySelectorAll('#contenido .btn-principal'), function (b) { return b.getBoundingClientRect().width > 0; }).length; }
  function propuesta() { return [].some.call(document.querySelectorAll('#contenido .etiqueta'), function (y) { return limpio(y) === 'Propuesta'; }); }
  // Lo que el contenido no puede traer: el punto medio como separador
  function puntoMedio() { return /\u00b7/.test((document.getElementById('contenido') || {}).innerText || ''); }
  // El contenido no se desliza hacia el lado: nada se sale del ancho
  function desborde() { var c = document.getElementById('contenido'); return c ? c.scrollWidth - c.clientWidth : 0; }
  // Lleva algo a la vista deslizando solo el contenido, como lo hace la persona («scrollIntoView» mueve también la aplicación entera)
  function ver(x, donde) {
    var y = typeof x === 'string' ? el(x) : x, c = document.getElementById('contenido');
    var r = y.getBoundingClientRect(), rc = c.getBoundingClientRect();
    c.scrollTop += donde === 'arriba' ? r.top - rc.top : (r.top + r.height / 2) - (rc.top + rc.height / 2);
    return y;
  }

  return { pausa: pausa, limpio: limpio, el: el, clic: clic, ir: ir, visible: visible, estado: estado, diseno: diseno, activos: activos,
    campo: campo, lleva: lleva, medida: medida, etq: etq, desborda: desborda, igual: igual, opciones: opciones, elegir: elegir,
    interruptor: interruptor, prender: prender, mover: mover, letra: letra, letraElegida: letraElegida, negrita: negrita, tam: tam,
    tamElegido: tamElegido, alinea: alinea, alineaElegida: alineaElegida, poner: poner, error: error, aviso: aviso, deshacer: deshacer,
    marcada: marcada, barra: barra, h1: h1, ambar: ambar, propuesta: propuesta, puntoMedio: puntoMedio, desborde: desborde, ver: ver };
})();

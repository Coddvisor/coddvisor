/* Las trabas vienen apagadas de fábrica (prueba tr, regla EX-27). Lo pidió la fundadora el 9-dic-2026: lo que pide
   la autorización de otra persona, un PIN o una aprobación viene apagado, y el dueño lo prende en Ajustes, «Reglas de
   su tienda». generar.py pega este archivo después de las ayudas de «Su caja» (sc/su-caja.js) y del PIN (pn/pin.js) en
   el «antes» de cada escena: deja en window.TR lo que se repite. Las otras pruebas que prueban una traba la prenden
   con TR.prender(), como lo haría el dueño. */
window.TR = (function () {
  var p = SC.pausa, limpio = SC.limpio;
  // Cada traba con el valor que la prende: el que traía de fábrica hasta el 9-dic-2026. Apagada, vale «no» (o «stock»
  // en «ajuste-directo», o «No» en las tres del PIN)
  var PRENDIDAS = {
    'pasar-tope': 'autorizar', anular: 'autorizar', regalo: 'autorizar', 'devolver-dinero': 'autorizar',
    'cambio-fuera-plazo': 'autorizar', 'salida-autoriza': 'autorizar', 'gasto-autoriza': 'autorizar',
    'separar-decide': 'autorizar', 'vale-a-mano': 'autorizar-reservado', 'conteo-aprueba': 'aprobar-conteo',
    'ajuste-directo': 'autorizar-reservado', 'puntos-a-mano': 'autorizar-reservado', 'cancelar-pagado': 'autorizar',
    'traslado-perdida': 'autorizar-reservado', 'dar-por-perdido': 'autorizar-reservado', 'nota-a-mano': 'nota-credito',
    'pin-vende': true, 'pin-autoriza': true, 'pin-asistencia': true
  };
  // Lo que cada traba muestra en «Reglas de su tienda» cuando viene apagada de fábrica
  var APAGADA = 'No se pide, queda anotado';
  var DE_FABRICA = {
    'pasar-tope': APAGADA, anular: APAGADA, regalo: APAGADA, 'devolver-dinero': APAGADA, 'cambio-fuera-plazo': APAGADA,
    'salida-autoriza': APAGADA, 'gasto-autoriza': APAGADA, 'separar-decide': APAGADA, 'vale-a-mano': APAGADA,
    'conteo-aprueba': APAGADA, 'ajuste-directo': 'Todo el que puede ajustar stock', 'puntos-a-mano': APAGADA,
    'cancelar-pagado': APAGADA, 'traslado-perdida': APAGADA, 'dar-por-perdido': APAGADA, 'nota-a-mano': APAGADA,
    'pin-vende': 'No', 'pin-autoriza': 'No', 'pin-asistencia': 'No'
  };
  // Las trabas que su requerimiento ya confirma: desde el 9-dic-2026, RF-VEN-04, RF-REV-04, RF-NEG-07 y la tabla de
  // RF-REG-01 dicen que vienen apagadas, así que no llevan la marca «Propuesta». A las demás ningún requerimiento
  // las confirma todavía: siguen siendo propuesta de la maqueta y la llevan
  var CONFIRMADAS = ['pasar-tope', 'anular', 'devolver-dinero', 'cambio-fuera-plazo', 'pin-vende', 'pin-autoriza'];
  // Prende las trabas que se nombran, o todas, a nombre de la dueña: la tienda queda como venía antes del 9-dic-2026
  function prender(ids) {
    (ids || Object.keys(PRENDIDAS)).forEach(function (k) {
      if (!(k in PRENDIDAS)) throw new Error('no es una traba: ' + k);
      C.E.reglas[k] = { valor: PRENDIDAS[k], desde: C.ahora(), quien: 'rq' };
    });
    C.guardar();
  }
  // El diálogo «Hace falta una autorización» (C.autorizar): si está abierto, a quiénes ofrece y si trae el teclado
  function pide() { return !!document.querySelector('#capas #pin-autoriza'); }
  function dialogo() {
    var d = document.querySelector('#capas #pin-autoriza');
    return d ? { titulo: limpio(d.querySelector('h2')), texto: limpio(d), gente: PN.gente(), teclado: PN.teclado() } : null;
  }
  // Una regla de «Reglas de su tienda» por su id: { t, valor, nota, propuesta }, o null si no sale
  function fila(id) {
    var b = document.querySelector('[data-accion=cambiar-regla][data-id="' + id + '"]'), f = b && b.closest('.fila-ajuste.regla');
    if (!f) return null;
    var v = f.querySelector('.regla__valor');
    return { t: limpio(f.querySelector('.fila-ajuste__texto > b')).replace(/\s*Propuesta$/, ''), d: limpio(f.querySelector('.fila-ajuste__texto > span')),
      valor: limpio(v && v.querySelector('b')), nota: limpio(v && v.querySelector('span')), propuesta: !!f.querySelector('.etiqueta') };
  }
  // Las opciones que ofrece una regla al tocar «Cambiar», sin cambiarla
  async function opciones(id) {
    var b = document.querySelector('[data-accion=cambiar-regla][data-id="' + id + '"]');
    if (!b) throw new Error('sin regla ' + id);
    b.click(); await p(450);
    var l = [].map.call(document.querySelectorAll('#capas [role=radio]'), limpio);
    C.cerrarTodo(); await p(250);
    return l;
  }
  // Las frases que prometen una traba: el PIN y el visto bueno (las dos formas de autorizar en persona) y lo que dice
  // una regla de autorización: «lo autoriza el dueño», «pide autorización», «no aprueba su propio conteo». No cuentan
  // los estados de lo que ya está pendiente («Un ajuste de stock espera a que otra persona lo apruebe»): eso pasó, y sigue
  // en espera aunque la traba se apague
  var PROMESA = /[^.:\n]*(\bPIN\b|visto bueno|no aprueba su propi[oa]|\b(?:lo|la|los|las) autoriza\b|\bpiden? (?:una )?autorizaci|hace falta (?:una )?autorizaci)[^.\n]*/gi;
  function promesas(t) {
    return (String(t || '').match(PROMESA) || []).map(function (f) { return f.trim().slice(0, 160); })
      .filter(function (f, i, l) { return f && l.indexOf(f) === i; });
  }
  // Recorre las pantallas y junta [ruta, frase] de cada promesa. «permitida(ruta, frase)»: la que sí puede quedar
  async function recorrer(rutas, permitida) {
    var con = [];
    for (var i = 0; i < rutas.length; i++) {
      location.hash = '#' + rutas[i]; await p(420); if (C.cerrarTodo) C.cerrarTodo();
      var el = document.getElementById('contenido');
      promesas(el && el.innerText).forEach(function (f) { if (!permitida || !permitida(rutas[i], f)) con.push([rutas[i], f]); });
    }
    return con;
  }
  return { PRENDIDAS: PRENDIDAS, DE_FABRICA: DE_FABRICA, APAGADA: APAGADA, CONFIRMADAS: CONFIRMADAS, prender: prender, pide: pide, dialogo: dialogo,
    fila: fila, opciones: opciones, promesas: promesas, recorrer: recorrer };
})();

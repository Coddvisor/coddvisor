/* El PIN se puede apagar (prueba pn, regla EX-27). Lo pidió la fundadora el 9-dic-2026.
   generar.py pega este archivo después de las ayudas de «Su caja» (sc/su-caja.js) en el «antes» de cada escena: deja
   en window.PN lo que se repite. Cada revisión devuelve { ok, ... }: ok es falso si algo no está como se pidió. */
window.PN = (function () {
  var p = SC.pausa, limpio = SC.limpio;
  var TODAS = ['vende', 'autoriza', 'asistencia'];
  // Apaga el PIN de una de las tres reglas del grupo «El PIN», o de todas
  function apagar(cual) { (cual ? [cual] : TODAS).forEach(function (k) { SC.regla('pin-' + k, false); }); }
  // Lo que se ve de la capa de arriba: si trae el teclado del PIN y a quiénes ofrece
  function teclado() { return !!document.querySelector('#capas [data-tecla]'); }
  function gente() { return [].map.call(document.querySelectorAll('#capas .pdv-persona'), function (b) { return b.dataset.id || b.dataset.t; }); }
  function filasGente() { return [].map.call(document.querySelectorAll('#capas .pdv-persona'), limpio); }
  async function tocar(id, ms) {
    var b = document.querySelector('#capas .pdv-persona[data-id="' + id + '"], #capas .pdv-persona[data-t="' + id + '"]');
    if (!b) throw new Error('sin persona ' + id);
    b.click(); await p(ms == null ? 450 : ms);
  }
  // Las frases que nombran el PIN, para decir dónde está cada una
  function frasesPin(t) {
    return (String(t || '').match(/[^.:\n]*\bPIN\b[^.\n]*/g) || []).map(function (f) { return f.trim().slice(0, 160); })
      .filter(function (f, i, l) { return l.indexOf(f) === i; });
  }
  function frasePin(t) { return frasesPin(t)[0] || ''; }
  // «Reglas de su tienda»: los grupos, cada uno con sus reglas { id, t, valor, nota, propuesta }
  function grupos() {
    return [].map.call(document.querySelectorAll('#contenido section.bloque'), function (s) {
      return { titulo: limpio(s.querySelector('h2')), reglas: [].map.call(s.querySelectorAll('.fila-ajuste.regla'), function (f) {
        var b = f.querySelector('[data-accion=cambiar-regla]'), v = f.querySelector('.regla__valor');
        return { id: b ? b.dataset.id : '', t: limpio(f.querySelector('.fila-ajuste__texto > b')).replace(/\s*Propuesta$/, ''),
          valor: limpio(v && v.querySelector('b')), nota: limpio(v && v.querySelector('span')), propuesta: !!f.querySelector('.etiqueta') };
      }) };
    });
  }
  // Cambia una regla como lo hace el dueño: «Cambiar», la opción y «Guardar la regla»
  async function cambiarRegla(id, texto) {
    var b = document.querySelector('[data-accion=cambiar-regla][data-id="' + id + '"]');
    if (!b) throw new Error('sin regla ' + id);
    b.click(); await p(450);
    var o = [].find.call(document.querySelectorAll('#capas [role=radio]'), function (x) { return limpio(x) === texto; });
    if (!o) throw new Error('la regla ' + id + ' no ofrece «' + texto + '»');
    o.click(); await p(150);
    document.querySelector('#capas [form="form-regla"]').click(); await p(500);
  }
  // Las pantallas que se abren y cada frase de ellas que nombra el PIN: [ruta, frase]. «permitida(ruta, frase)»: la que
  // sí puede quedar, como un hecho de la bitácora que pasó antes de apagar el PIN
  async function recorrer(rutas, permitida) {
    var con = [];
    for (var i = 0; i < rutas.length; i++) {
      location.hash = '#' + rutas[i]; await p(420); if (C.cerrarTodo) C.cerrarTodo();
      var el = document.getElementById('contenido');
      frasesPin(el && el.innerText).forEach(function (f) { if (!permitida || !permitida(rutas[i], f)) con.push([rutas[i], f]); });
    }
    return con;
  }
  return { apagar: apagar, teclado: teclado, gente: gente, filasGente: filasGente, tocar: tocar, frasePin: frasePin, frasesPin: frasesPin,
    grupos: grupos, cambiarRegla: cambiarRegla, recorrer: recorrer };
})();

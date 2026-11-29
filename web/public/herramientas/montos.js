/* Coddvisor, herramientas gratis: los montos, en UN solo lugar.
   Cómo se lee un monto escrito, cómo se escribe en soles y el número grande que cuenta hasta su valor.
   Toda página de herramientas carga este archivo antes de su cuenta, y cada cuenta toma de aquí sus
   piezas (igv-cuenta.js, laboral.js, cuenta-del-dia.js, inventario-cuenta.js). Antes cada una tenía su
   copia, y la misma falla apareció tres veces (#135): si una regla cambia, ahora cambia en todas.

   Promete:
   - Los montos entran y salen en céntimos (números enteros), como en todas las cuentas.
   - M.conPunto, M.centimos, M.numero, M.soles y M.solesCortos no tocan la página: reciben un dato y
     devuelven otro.
   - M.contar y M.escribir sí la tocan: escriben en el número grande. M.contar además usa el reloj
     (performance.now) y la animación (requestAnimationFrame).
   - Si este archivo no llegó, ninguna cuenta se registra y la pantalla dice «No cargó la cuenta».
     Nunca queda una cuenta a medias.

   Aquí va solo lo que usan dos herramientas o más. Lo que decide cada una se queda en su cuenta: el
   cierre de caja lee el signo menos y distingue un casillero vacío de un 0, y el inventario no acepta
   lo que no sea un monto. Las dos leen la coma con la misma regla (M.conPunto). El IGV, las laborales
   y el cierre quitan el «S/» o el «S/.» de delante con la misma pieza (M.sinSimbolo); el inventario
   todavía no lo acepta. */
(function (raiz) {
  'use strict';
  var M = {};

  /* ---------- Leer lo escrito ---------- */
  /** Quita el «S/» o el «S/.» de delante y los espacios: «S/. 1,500.50» → «1,500.50». El símbolo se
      quita antes que los espacios, y su punto solo si va pegado a la barra: el de «S/ .50» es el
      decimal. Lo demás, un signo o letras, lo deja como está. */
  M.sinSimbolo = function (s) {
    return String(s).replace(/^\s*s\s*\/\.?/i, '').replace(/\s/g, '');
  };
  /** La regla de la coma decimal (EX-13): la coma es de miles solo si la siguen grupos de tres cifras
      («1,500» y «1,500.50»); si no, es la coma decimal («12,50» es 12.50). Recibe lo escrito sin
      espacios y solo mira las comas: lo demás, como un «S/» delante, lo deja como está, y cada lector
      decide qué hacer con eso. Devuelve el texto con punto decimal y sin comas de miles. */
  M.conPunto = function (s) {
    return /^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s) ? s.replace(/,/g, '') : s.replace(',', '.');
  };
  /** Lo escrito → céntimos, como lo escribe una persona: «1500,50», «1500.50», «1,500.50»,
      «S/ 1,500.50» y «S/. 1,500.50» son lo mismo. 0 si no es un monto mayor que cero. Lo usan el IGV y
      las laborales. */
  M.centimos = function (t) {
    var n = parseFloat(M.conPunto(M.sinSimbolo(t == null ? '' : t)));
    return isFinite(n) && n > 0 ? Math.round(n * 100) : 0;
  };

  /* ---------- Escribir en soles ---------- */
  /** 123456 → «1,234.56». */
  M.numero = function (c) { return (c / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
  /** 123456 → «S/ 1,234.56». */
  M.soles = function (c) { return 'S/ ' + M.numero(c); };
  /** 12300 → «S/ 123», sin decimales si son cero; 12350 → «S/ 123.50». Es la forma de la etiqueta de la
      asignación familiar de la gratificación y la CTS: la página la arma igual al publicarse
      (solesCortos, en src/datos/laboral.ts), y el programa la reescribe sin que cambie de forma. */
  M.solesCortos = function (c) { return 'S/ ' + (c / 100).toLocaleString('en-US', { minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2 }); };

  /* ---------- El número grande ---------- */
  var menos = false;
  try { menos = raiz.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var animados = typeof WeakMap === 'function' ? new WeakMap() : null;
  /** El número grande cuenta hasta su valor, sin animación si la persona pidió menos movimiento. Lo
      escribe con forma: M.soles si no se da otra (el cierre de caja da la suya, que pone «− S/» a lo
      negativo). Cada cuenta lleva su propia ficha: si otra cuenta o un texto (M.escribir) toma el número
      mientras cuenta, la anterior se detiene sin escribir. Pero si la cuenta que va ya va hacia ese
      mismo valor, sigue: al tocar un botón, el navegador avisa dos veces («input» y «change»), y la
      segunda no debe cortarla. */
  M.contar = function (el, c, forma) {
    var escribe = forma || M.soles;
    if (menos || !animados) { el.textContent = escribe(c); return; }
    var antes = animados.get(el);
    if (antes && antes.hasta === c) return;
    var desde = antes ? antes.hasta : c;
    var esta = { hasta: c };
    animados.set(el, esta);
    if (desde === c) { el.textContent = escribe(c); return; }
    var t0 = performance.now();
    (function paso(ahora) {
      if (animados.get(el) !== esta) return;
      var p = Math.min(1, (ahora - t0) / 450), e = 1 - Math.pow(1 - p, 3);
      el.textContent = escribe(Math.round(desde + (c - desde) * e));
      if (p < 1) requestAnimationFrame(paso);
    })(t0);
  };
  /** Escribe un texto en el número grande («No cobra IGV», «S/ 0.00», «—») y detiene la cuenta que
      iba, para que no lo pise. */
  M.escribir = function (el, texto) {
    if (animados) animados.delete(el);
    el.textContent = texto;
  };

  raiz.CoddvisorMontos = M;
})(window);

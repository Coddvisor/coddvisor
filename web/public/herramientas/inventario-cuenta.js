/* Coddvisor, herramientas gratis: la cuenta del conteo de inventario por talla y color, en UN solo lugar.
   La pantalla es public/herramientas/inventario.js: arma la hoja, guarda lo escrito y pinta. Lee la coma
   y escribe los soles con montos.js, que la página carga antes. Las pruebas cargan los dos archivos tal
   cual (web/pruebas/inventario.test.mjs).

   Un modelo es { id, nombre, costo, tallas, colores, c }. costo va en céntimos, o null si no se anotó.
   c guarda cada celda con la clave color + SEP + talla: { n: lo que contó, d: lo que debería haber },
   los dos enteros desde 0, o null si están vacíos.

   Promete:
   - Diferencia = contó − debería haber (0: cuadra; > 0: sobra; < 0: falta). Una celda vacía en «contó»
     cuenta como 0 solo si tiene «debería haber»: sin ese número NO se dice «falta» ni «sobra».
   - El valor de lo que falta es a precio de costo, en céntimos. Un modelo sin costo no suma valor y
     se nombra aparte.
   - No toca la página ni cambia los modelos que recibe. */
(function (raiz) {
  'use strict';
  // Sin montos.js no hay cuenta: no se registra, y la hoja dice «No cargó la cuenta».
  var M = raiz.CoddvisorMontos;
  if (!M) return;
  var V = {};
  V.SEP = '\u0001';
  V.MAX = 30; // tallas o colores por modelo: más que eso ya no es un modelo, son varios

  /* ---------- Números ---------- */
  /** Lo escrito → céntimos. Vacío → null; lo que no es un monto con hasta dos decimales → NaN. Es más
      estricto que el lector del IGV a propósito: un costo mal escrito se avisa, no se adivina. La coma
      se lee con la regla de montos.js (M.conPunto). */
  V.centimos = function (texto) {
    var s = String(texto || '').trim().replace(/\s/g, '');
    if (s === '') return null;
    s = M.conPunto(s);
    if (!/^\d+(\.\d{0,2})?$/.test(s)) return NaN;
    return Math.round(parseFloat(s) * 100);
  };
  /** 123450 → «S/ 1,234.50», escrito por montos.js. */
  V.soles = M.soles;
  /** Solo enteros desde 0. Se toman las cifras del comienzo: «3,5» es 3 (no 35) y «-4» queda vacío.
      Vacío = null, que no es lo mismo que 0. */
  V.entero = function (texto) {
    var m = /^\s*(\d+)/.exec(String(texto || ''));
    return m ? Math.min(99999, parseInt(m[1], 10)) : null;
  };
  V.unidades = function (n) { return n + (n === 1 ? ' unidad' : ' unidades'); };

  /* ---------- Listas de tallas y colores ---------- */
  /** «s, m; L» → ['S', 'M', 'L']. Las tallas van en mayúsculas; los colores, con la primera letra
      en mayúscula. Lo repetido sale una vez: «M» y «m» son la misma talla. */
  V.lista = function (texto, mayusculas) {
    var vistos = {}, out = [];
    String(texto || '').split(/[,;\n]/).forEach(function (x) {
      var v = x.trim().replace(/\s+/g, ' ');
      if (!v) return;
      v = mayusculas ? v.toUpperCase() : v.charAt(0).toUpperCase() + v.slice(1);
      var k = v.toLowerCase();
      if (vistos[k]) return;
      vistos[k] = 1; out.push(v);
    });
    return out;
  };
  V.tiene = function (arr, v) { return arr.some(function (x) { return x.toLowerCase() === v.toLowerCase(); }); };
  var VACIA = { n: null, d: null };
  function leer(m, color, talla) { return m.c[color + V.SEP + talla] || VACIA; }

  /* ---------- La cuenta ---------- */
  /** modelos → { contado, deberia, conDeb, faltan, sobran, valorFalta, sinCosto, difs, pistas, modelos }
      - contado y deberia: las unidades de toda la hoja. conDeb: cuántas celdas tienen «debería haber».
      - faltan y sobran: unidades. valorFalta: céntimos, a precio de costo. sinCosto: los modelos sin
        costo que tienen faltas.
      - difs: cada diferencia en palabras («Polo, Negro, L: sobra 1»). pistas: dónde buscar primero.
      - modelos: uno por modelo, en el mismo orden: { total, celdas }. total es lo contado del modelo;
        celdas[color + SEP + talla] es { dif, e }, con e = 'falta', 'sobra', 'ok' o '' si la celda no
        tiene «debería haber». Va por orden y no por id: la cuenta no depende de que los ids no se repitan. */
  V.cuenta = function (modelos) {
    var k = { contado: 0, deberia: 0, conDeb: 0, faltan: 0, sobran: 0, valorFalta: 0, sinCosto: [], difs: [], pistas: [], modelos: [] };
    var sinCosto = {}, unicas = [];

    modelos.forEach(function (m) {
      var totM = 0, faltasM = [], sobrasM = [], celdasM = {};
      m.colores.forEach(function (co) {
        m.tallas.forEach(function (t) {
          var x = leer(m, co, t);
          var n = x.n || 0;
          k.contado += n; totM += n;
          var e = '', dif = null;
          if (x.d !== null) {
            k.conDeb++; k.deberia += x.d;
            dif = n - x.d;
            if (dif < 0) {
              e = 'falta'; k.faltan -= dif; faltasM.push({ co: co, t: t, dif: dif });
              if (m.costo !== null) k.valorFalta += -dif * m.costo; else sinCosto[m.nombre] = 1;
              if (x.d === 1 && n === 0) unicas.push(m.nombre + ' ' + co.toLowerCase() + ', talla ' + t);
            } else if (dif > 0) { e = 'sobra'; k.sobran += dif; sobrasM.push({ co: co, t: t, dif: dif }); }
            else e = 'ok';
            if (dif !== 0) k.difs.push(m.nombre + ', ' + co + ', ' + t + ': ' + (dif < 0 ? 'falta ' + (-dif) : 'sobra ' + dif));
          }
          celdasM[co + V.SEP + t] = { dif: dif, e: e };
        });
      });
      k.modelos.push({ total: totM, celdas: celdasM });

      // Dónde buscar: patrones dentro del mismo modelo.
      if (faltasM.length && sobrasM.length) {
        var vecina = null, color = null;
        faltasM.forEach(function (f) {
          sobrasM.forEach(function (s) {
            var a = m.tallas.indexOf(f.t), b = m.tallas.indexOf(s.t);
            if (!vecina && f.co === s.co && Math.abs(a - b) === 1) vecina = [f, s];
            if (!color && f.t === s.t && f.co !== s.co) color = [f, s];
          });
        });
        if (vecina) k.pistas.push('En ' + m.nombre + ' ' + vecina[0].co.toLowerCase() + ' falta en talla ' + vecina[0].t + ' y sobra en talla ' + vecina[1].t + ': revise si una prenda quedó en el gancho o la caja de la talla vecina.');
        else if (color) k.pistas.push('En ' + m.nombre + ' talla ' + color[0].t + ' falta en ' + color[0].co.toLowerCase() + ' y sobra en ' + color[1].co.toLowerCase() + ': revise si se confundió el color al guardar o al vender.');
        else k.pistas.push('En ' + m.nombre + ' falta en una combinación y sobra en otra: revise si alguna prenda quedó en el gancho equivocado, de otra talla u otro color.');
      }
    });
    if (unicas.length) k.pistas.push('Falta la única unidad de ' + unicas[0] + (unicas.length > 1 ? ' (y ' + (unicas.length - 1) + ' más así)' : '') + ': busque en el probador, en lo separado para un cliente y en el almacén.');
    if (k.faltan && k.pistas.length < 3) k.pistas.push('Revise las ventas y los cambios de hoy que todavía no se anotaron, y después el almacén. Si las mismas faltas se repiten en cada conteo, puede ser robo hormiga.');
    if (!k.faltan && k.sobran) k.pistas.push('Una sobra suele ser una devolución o un ingreso de mercadería que no se anotó.');
    k.sinCosto = Object.keys(sinCosto);
    return k;
  };

  /** El veredicto en palabras: { e, v, linea }. e es el estado ('vacio', 'cuadra', 'falta', 'sobra'),
      v la frase grande y linea la de abajo. ver: si ya se muestra «debería haber». */
  V.veredicto = function (k, ver, hayModelos) {
    if (!hayModelos) return { e: 'vacio', v: 'Agregue un modelo', linea: 'Cuando cuente, aquí verá qué falta y qué sobra. O pruebe con un ejemplo.' };
    if (!ver) return { e: 'vacio', v: k.contado ? 'Contó ' + V.unidades(k.contado) : 'Empiece a contar', linea: 'Conteo a ciegas. Al terminar, marque «Mostrar debería haber» para comparar.' };
    if (!k.conDeb) return { e: 'vacio', v: 'Anote lo que debería haber', linea: 'Escríbalo debajo de cada número, según su cuaderno o su sistema.' };
    if (!k.faltan && !k.sobran) return { e: 'cuadra', v: 'El inventario cuadra', linea: 'Lo contado es igual a lo que debería haber en todas las celdas que anotó.' };
    if (k.faltan) {
      return {
        e: 'falta', v: (k.faltan === 1 ? 'Falta ' : 'Faltan ') + V.unidades(k.faltan),
        linea: (k.valorFalta ? 'A precio de costo: ' + V.soles(k.valorFalta) + '.' : 'Anote el costo de cada modelo para ver cuánto vale.') + (k.sobran ? ' Además ' + (k.sobran === 1 ? 'sobra ' : 'sobran ') + V.unidades(k.sobran) + '.' : '')
      };
    }
    return { e: 'sobra', v: (k.sobran === 1 ? 'Sobra ' : 'Sobran ') + V.unidades(k.sobran), linea: 'Hay más prendas de las que debería haber.' };
  };

  /* ---------- Archivo para Excel (CSV) ---------- */
  function csv(v) { var s = v === null || v === undefined ? '' : String(v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
  /** El archivo para Excel: una fila por celda, con la diferencia y su valor. Lleva la marca inicial
      que le dice a Excel que el texto viene en UTF-8, para que salgan bien las tildes. */
  V.csv = function (modelos, hoja) {
    var filas = [['Sede', 'Fecha', 'Quién contó', 'Modelo', 'Color', 'Talla', 'Contó', 'Debería haber', 'Diferencia', 'Costo por unidad (S/)', 'Valor de la diferencia (S/)']];
    modelos.forEach(function (m) {
      m.colores.forEach(function (co) {
        m.tallas.forEach(function (t) {
          var x = leer(m, co, t);
          var dif = x.d === null ? null : (x.n || 0) - x.d;
          var costo = m.costo === null ? null : (m.costo / 100).toFixed(2);
          var valor = dif === null || m.costo === null ? null : (dif * m.costo / 100).toFixed(2);
          filas.push([hoja.sede, hoja.fecha, hoja.quien, m.nombre, co, t, x.n === null ? '' : x.n, x.d, dif, costo, valor]);
        });
      });
    });
    return '﻿' + filas.map(function (f) { return f.map(csv).join(','); }).join('\r\n');
  };
  /** El nombre del archivo: «inventario-sede-centro-2026-11-28.csv», sin tildes ni signos. */
  V.nombreArchivo = function (sede, fecha) {
    return ('inventario ' + (sede || 'sede') + ' ' + fecha).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.csv';
  };

  /* ---------- El ejemplo ---------- */
  /** Un polo y un jean en la Sede Centro. Faltan 3 unidades (S/ 81.00 a costo) y sobra 1.
      Cada fila de contado y deberia es un color; cada columna, una talla. */
  V.EJEMPLO = {
    sede: 'Sede Centro (ejemplo)', quien: 'Luis',
    modelos: [
      { nombre: 'Polo básico', costo: 1800, tallas: ['S', 'M', 'L', 'XL'], colores: ['Blanco', 'Negro', 'Azul'],
        contado: [[4, 6, 5, 2], [3, 8, 7, 1], [2, 5, 4, 0]], deberia: [[4, 7, 5, 2], [3, 8, 6, 1], [2, 5, 4, 1]] },
      { nombre: 'Jean clásico', costo: 4500, tallas: ['28', '30', '32', '34'], colores: ['Azul', 'Negro'],
        contado: [[3, 5, 6, 2], [2, 4, 4, 1]], deberia: [[3, 5, 6, 2], [2, 4, 5, 1]] }
    ]
  };
  /** Un modelo del ejemplo, listo para la hoja, con el id que le da la página. */
  V.armar = function (e, id) {
    var m = { id: id, nombre: e.nombre, costo: e.costo, tallas: e.tallas.slice(), colores: e.colores.slice(), c: {} };
    e.colores.forEach(function (co, i) { e.tallas.forEach(function (t, j) { m.c[co + V.SEP + t] = { n: e.contado[i][j], d: e.deberia[i][j] }; }); });
    return m;
  };

  raiz.CoddvisorInventario = V;
})(window);

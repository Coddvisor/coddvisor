/* Coddvisor ERP, maqueta: aprobaciones a distancia e historial de cambios.
   Propuesta: no está en las olas 0 a 4 ni tiene requerimiento escrito.
   Aprobaciones: lo que no tiene a un cliente esperando (una compra, un gasto
   o un ajuste de stock grandes) se pide a distancia. Quien necesita el visto
   bueno lo pide con «Pedir un visto bueno» y quien autoriza lo resuelve desde
   su celular, con un toque. Lo del mostrador (un descuento sobre el tope,
   anular una venta, devolver dinero) no se pide a distancia: el cliente no
   espera a quien no está. Ahí mandan el tope de cada vendedor y, sobre el
   tope, el PIN en persona, como dice «Reglas de su tienda». Un cambio de
   prenda no pide permiso. Lo decidió la fundadora el 8-dic-2026.
   Qué pide visto bueno, desde cuánto y de quién son reglas del negocio: viven
   abajo, en MAQUETA, o donde la regla ya existe (Gastos), y aquí solo se
   muestran con su enlace.
   Historial de cambios: quién cambió qué y cuándo en todo el negocio. Solo se
   lee y solo se anexa. Junta lo que el sistema ya anota (los cambios de
   Ajustes, los cierres de caja con diferencia, los comprobantes anulados y
   los ajustes de stock) con hechos de ejemplo.
   Cada tope, plazo o decisión de negocio que se tomó aquí sale marcado
   «Propuesta» en pantalla. */

(function () {
  'use strict';
  var C = window.C, e = C.e, D = window.MAQUETA;
  var VERSION = 3;                      // 2 (8-dic-2026): sin lo del mostrador. 3 (9-dic-2026): apagadas de fábrica
  var PROPUESTA = ' <span class="etiqueta">Propuesta</span>';
  var MIN = 60000;

  /* ======================== Lo que puede variar ======================== */
  Object.assign(D, {
    // Aprobaciones a distancia. Propuesta: el dueño cambia las reglas nuevas en la misma pantalla
    aprobaciones: {
      prefijo: 'AP-', digitos: 4,             // cómo se numeran las solicitudes: AP-0001
      // Quién puede dar el visto bueno. «id» es el permiso que hace falta
      quienes: [
        { id: 'autorizar', t: 'El encargado de la sede o el dueño' },
        { id: 'autorizar-reservado', t: 'Solo el dueño' }
      ],
      // Por qué se rechaza una solicitud. «escribe»: ese motivo pide unas palabras
      motivosRechazo: [{ t: 'Es demasiado' }, { t: 'Falta un dato' }, { t: 'Mejor lo vemos en la tienda' }, { t: 'Otro motivo', escribe: true }],
      resueltasDias: 7,                       // el resumen de arriba mira las resueltas de estos días
      respondidas: 3,                         // cuántas respuestas recientes ve quien pidió, bajo lo que espera
      porPagina: 8,                           // cuántas resueltas salen antes de «Ver más»
      notaMax: 140,                           // largo de la nota al pedir o al rechazar
      /* Lo que puede pedir visto bueno. «frase» completa «Lucía pide …». «unidad»: pct, monto o prendas.
         «enCaja»: alguien espera en el mostrador, va primero en la lista. «demora»: minutos tras los que
         la solicitud sale en rojo. «hace»: el permiso de quien puede pedirlo.
         Si la regla ya existe, no se copia: «reglaTienda» y «reglaTope» son reglas de «Reglas de su tienda»,
         y «ajena» lee el tope que ya puso otra pantalla («regla»: la de la tienda que dice si en persona se
         pide). Lo demás es regla nueva, con su «tope» (0 es siempre) y su «quien» de fábrica.
         Todas vienen apagadas de fábrica (EX-27, 9-dic-2026): el dueño las prende.
         Lo del mostrador no va aquí: un descuento, una anulación o una devolución tienen a un cliente
         esperando y se autorizan con el PIN en persona (C.autorizar, en pdv.js). */
      tipos: [
        { id: 'ajuste', t: 'Un ajuste de stock grande', frase: 'ajustar {cuanto} de stock', icono: 'package', unidad: 'prendas', demora: 1440,
          tope: 10, quien: 'autorizar-reservado', hace: { alguno: ['stock', 'vender'] }, d: 'Sumar o restar muchas prendas de una sola vez.',
          pregunta: '¿Cuántas prendas?', ejemplo: 'Medias deportivas, blanco',
          tambien: { ruta: 'stock-ajustes', t: 'Los demás ajustes se aprueban en «Ajustes de stock»' } },
        { id: 'compra', t: 'Una compra sobre un monto', frase: 'comprar por {cuanto}', icono: 'shopping-bag', unidad: 'monto', demora: 1440,
          tope: 5000, quien: 'autorizar-reservado', hace: 'stock', d: 'Antes de comprometer al negocio con un proveedor.',
          pregunta: '¿De cuánto es la compra?', ejemplo: 'A su proveedor de jeans' },
        { id: 'gasto', t: 'Un gasto sobre un monto', frase: 'gastar {cuanto}', icono: 'banknote', unidad: 'monto', demora: 720,
          tope: 300, quien: 'autorizar', hace: 'caja', d: 'Dinero que sale de la caja o del banco.',
          pregunta: '¿De cuánto es el gasto?', ejemplo: 'Arreglo de la cerradura',
          ajena: { fn: 'gastos', campo: 'tope', ruta: 'gastos', t: 'Gastos', regla: 'gasto-autoriza' } }
      ],
      // Reglas que el dueño ya cambió en los datos de ejemplo: desde cuándo y quién. La tienda de ejemplo prendió las
      // tres hace dos semanas (de fábrica vienen apagadas), y por eso tiene solicitudes y su historial
      reglasEjemplo: {
        ajuste: { activa: true, cuando: [-15, '10:05'], por: 'rq' },
        gasto: { activa: true, cuando: [-15, '10:07'], por: 'rq' },
        compra: { activa: true, tope: 3000, cuando: [-14, '11:20'], por: 'rq' }
      },
      /* Solicitudes de ejemplo que esperan. «hace»: minutos antes de ahora; «cuando»: día y hora.
         «{p}» y «{prov}» se llenan con el nombre del producto o del proveedor. «precio»: el antes y el
         después salen del precio de hoy del producto. */
      ejemplos: [
        { tipo: 'compra', quien: 'dr', sede: 'gam', hace: 130, valor: 3480, prov: 'pachacutec', que: 'A {prov}: 60 casacas para la campaña de Navidad', nota: 'El proveedor separa la tela hasta mañana.' },
        { tipo: 'ajuste', quien: 'lc', sede: 'oli', cuando: [-1, '19:40'], valor: 12, p: 'medias-pack', que: '{p}, blanco', antes: '20 prendas', despues: '8 prendas', nota: 'Se mojaron en el depósito.' },
        { tipo: 'gasto', quien: 'lc', sede: 'oli', caja: 'caja-oli', cuando: [-1, '18:30'], valor: 380, que: 'Arreglo de la cerradura de la puerta', nota: 'El cerrajero cobra al terminar.' }
      ],
      // Solicitudes de ejemplo ya resueltas. «resolvio»: cómo quedó, quién, en cuántos minutos, motivo y nota
      resueltasEjemplo: [
        { tipo: 'gasto', quien: 'lc', sede: 'oli', caja: 'caja-oli', cuando: [-1, '12:05'], valor: 320, que: 'Bolsas con el logo para la campaña', resolvio: ['aprobado', 'rq', 18] },
        { tipo: 'gasto', quien: 'lc', sede: 'gam', caja: 'caja-gam', cuando: [-4, '18:20'], valor: 340, que: 'Repuesto de la máquina de etiquetas', resolvio: ['retirado', 'lc', 12] },
        { tipo: 'gasto', quien: 'dr', sede: 'gam', caja: 'caja-gam', cuando: [-2, '10:15'], valor: 450, que: 'Arreglo del letrero de la entrada', resolvio: ['aprobado', 'jq', 34] },
        { tipo: 'compra', quien: 'dr', sede: 'gam', cuando: [-5, '09:20'], valor: 4150, prov: 'andinos', que: 'A {prov}: reposición de jeans y polos', resolvio: ['aprobado', 'rq', 72] },
        { tipo: 'ajuste', quien: 'lc', sede: 'oli', cuando: [-6, '13:10'], valor: 11, p: 'polo-basico', que: '{p}, talla M, negro', antes: '15 prendas', despues: '4 prendas', nota: 'No las encuentro en el depósito.',
          resolvio: ['rechazado', 'jq', 190, 'Falta un dato', 'Cuente de nuevo con otra persona.'] },
        { tipo: 'ajuste', quien: 'dr', sede: 'gam', cuando: [-3, '17:50'], valor: 14, p: 'polera-capucha', que: '{p}, talla L, gris', antes: '26 prendas', despues: '12 prendas', nota: 'Llegaron con la costura abierta.', resolvio: ['aprobado', 'rq', 26] },
        { tipo: 'gasto', quien: 'lc', sede: 'oli', caja: 'caja-oli', cuando: [-7, '16:30'], valor: 360, que: 'Pintura para el probador', resolvio: ['aprobado', 'rq', 22] },
        { tipo: 'gasto', quien: 'dr', sede: 'gam', caja: 'caja-gam', cuando: [-9, '13:15'], valor: 520, que: 'Mantenimiento del aire acondicionado', resolvio: ['aprobado', 'jq', 64] },
        { tipo: 'compra', quien: 'dr', sede: 'gam', cuando: [-10, '09:45'], valor: 3200, prov: 'andinos', que: 'A {prov}: 120 packs de medias para la campaña', resolvio: ['aprobado', 'jq', 48] },
        { tipo: 'compra', quien: 'dr', sede: 'gam', cuando: [-12, '11:00'], valor: 5600, prov: 'pachacutec', que: 'A {prov}: reposición de casacas', resolvio: ['aprobado', 'rq', 85] }
      ]
    },
    // Cómo quedó una solicitud. «espera» no se resuelve: es la que todavía no tiene respuesta
    estadosAprobacion: {
      espera: { t: 'En espera', tono: 'aviso', ic: 'clock' },
      aprobado: { t: 'Aprobada', varios: 'Aprobadas', tono: 'ok', ic: 'circle-check' },
      rechazado: { t: 'Rechazada', varios: 'Rechazadas', tono: 'error', ic: 'ban' },
      retirado: { t: 'Retirada', varios: 'Retiradas', tono: 'neutro', ic: 'undo' }
    },
    // Historial de cambios. Propuesta
    bitacora: {
      guardaMeses: 24,                        // cuánto se guarda cada cambio
      porPagina: 15,                          // cuántos cambios salen antes de «Ver más»
      // Las fechas que ofrece el filtro. «dias»: cuántos días hacia atrás, sin contar hoy
      periodos: [{ id: 'hoy', t: 'Hoy', dias: 0 }, { id: '7', t: 'Últimos 7 días', dias: 6 }, { id: '30', t: 'Últimos 30 días', dias: 29 }, { id: 'todo', t: 'Todo lo guardado', dias: null }],
      periodo: '7',                           // el que sale elegido
      // De qué trata cada cambio y qué permiso hace falta para verlo
      temas: [
        { id: 'precio', t: 'Precios', icono: 'tag', pide: { alguno: ['productos', 'ver-ganancia'] } },
        { id: 'stock', t: 'Stock a mano', icono: 'package', pide: { alguno: ['stock', 'reportes'] } },
        { id: 'caja', t: 'Cajas', icono: 'calculator', pide: 'reportes' },
        { id: 'comprobante', t: 'Comprobantes', icono: 'file-text', pide: 'reportes' },
        { id: 'regla', t: 'Reglas y ajustes', icono: 'sliders', pide: 'ajustes' },
        { id: 'permiso', t: 'Permisos y equipo', icono: 'key-round', pide: { permiso: 'equipo', negocio: true } }
      ],
      /* Qué se resalta como delicado. «precioBaja»: un precio que baja esa parte o más. «stockPrendas»:
         un ajuste a mano de esas prendas o más. «reglaCaja»: la regla de la tienda que dice cuánta
         diferencia se acepta al cerrar; lo que la pasa es delicado. Un comprobante anulado siempre lo es. */
      delicado: { precioBaja: 0.2, stockPrendas: 10, reglaCaja: 'tolerancia' },
      /* Hechos de ejemplo. «precio»: el precio de antes; el de ahora es el de hoy del producto.
         «stock»: prendas antes y después. Un cierre lleva su caja, lo esperado y lo contado. */
      ejemplos: [
        { hace: 85, quien: 'dr', aparato: 'Computadora del mostrador', sede: 'gam', tema: 'precio', p: 'gorra-bordada', precio: 29.9 },
        { hace: 250, quien: 'rq', aparato: 'Computadora de la casa', sede: 'gam', tema: 'precio', p: 'sandalia-cuero', precio: 129, nota: 'Liquidación del verano pasado.' },
        { cuando: [-3, '17:10'], quien: 'dr', aparato: 'Computadora del mostrador', sede: 'gam', tema: 'precio', p: 'jean-slim', precio: 99.9 },
        { cuando: [-9, '11:05'], quien: 'rq', aparato: 'Computadora de la casa', sede: 'gam', tema: 'precio', p: 'polo-basico', precio: 27.9 },
        { cuando: [-21, '09:50'], quien: 'jq', aparato: 'Celular', sede: 'oli', tema: 'precio', p: 'zapatilla-urbana', precio: 149 },
        { cuando: [-7, '12:20'], quien: 'dr', aparato: 'Computadora del mostrador', sede: 'gam', tema: 'stock', p: 'polera-capucha', variante: 'talla M, gris', stock: [9, 6], nota: 'Conteo del depósito.' },
        { cuando: [-13, '18:45'], quien: 'rq', aparato: 'Celular', sede: 'oli', tema: 'stock', p: 'gorra-bordada', variante: 'negro', stock: [18, 6], nota: 'Se llevaron 12 a la feria del parque.' },
        { cuando: [-6, '20:12'], quien: 'lc', aparato: 'Celular de la tienda', tema: 'caja', caja: 'caja-oli', esperado: 812.4, contado: 800.4, nota: 'No encontró un billete de S/ 10 y unas monedas.' },
        { cuando: [-9, '20:28'], quien: 'dr', aparato: 'Computadora del mostrador', tema: 'caja', caja: 'caja-gam', esperado: 1254.3, contado: 1254.7 },
        { cuando: [-2, '10:05'], quien: 'rq', aparato: 'Computadora de la casa', sede: 'gam', tema: 'permiso', que: 'Invitó a su contador', despues: 'Contador, todas las sedes', ruta: 'equipo', rutaTxt: 'Ver su equipo' },
        { cuando: [-1, '19:58'], quien: 'lc', aparato: 'Celular de la tienda', sede: 'oli', tema: 'permiso', que: 'Su PIN quedó en pausa en la Caja de Los Olivos', antes: 'Listo', despues: 'En pausa',
          nota: 'Lo escribió mal varias veces seguidas.', delicado: 'un PIN en pausa', ruta: 'persona-lc', rutaTxt: 'Ver a Lucía' },
        { cuando: [-12, '16:40'], quien: 'rq', aparato: 'Computadora de la casa', sede: 'gam', tema: 'permiso', que: 'Cambió las sedes de Lucía Cáceres', antes: 'Gamarra', despues: 'Gamarra y Los Olivos', ruta: 'persona-lc', rutaTxt: 'Ver a Lucía' },
        { cuando: [-40, '18:00'], quien: 'rq', aparato: 'Computadora de la casa', sede: 'gam', tema: 'permiso', que: 'Dio de baja a Pedro Vargas', antes: 'Vendedor en Los Olivos', despues: 'De baja',
          delicado: 'una persona dada de baja', ruta: 'persona-pv', rutaTxt: 'Ver a Pedro' }
      ]
    }
  });

  /* ======================== Permisos ========================
     Aprobaciones la abre quien aprueba, quien cambia las reglas o quien puede pedir un visto bueno.
     El historial lo ve quien cambia las reglas del negocio (todo) o quien ve los reportes del día
     (precios, stock, cajas y comprobantes, y solo de sus sedes). */
  Object.assign(D.permisosRutas, {
    'aprobaciones': { pide: { alguno: ['autorizar', 'ajustes', 'vender', 'caja', 'stock'] }, titulo: 'Aprobaciones', activo: 'aprobaciones',
      texto: 'Aquí se pide y se da el visto bueno de una compra, un gasto o un ajuste de stock grandes.', boton: ['inicio', 'Ir al inicio'] },
    'bitacora': { pide: { alguno: ['reportes', 'ajustes'] }, titulo: 'Historial de cambios', activo: 'bitacora',
      texto: 'Aquí queda quién cambió un precio, un stock, una regla o un permiso, y cuándo.', boton: ['inicio', 'Ir al inicio'] }
  });
  // «apr-regla-activa» es la llave de cada regla. Retirar lo hace quien pidió: el mismo permiso que pedir
  Object.assign(D.permisosAcciones, {
    'apr-aprobar': 'autorizar', 'apr-rechazar': 'autorizar',
    'apr-regla-cambiar': 'ajustes', 'apr-regla-activa': 'ajustes',
    'apr-pedir': { alguno: ['vender', 'caja', 'stock'] }, 'apr-retirar': { alguno: ['vender', 'caja', 'stock'] },
    'bit-descargar': 'exportar'
  });

  /* ======================== Piezas comunes ======================== */
  function yo() { return C.E.sesion.persona; }
  function enMiSede(sede) { var m = C.miembro(yo()); return !!m && (m.sedes === 'todas' || m.sedes.indexOf(sede) >= 0); }
  function todasLasSedes() { var m = C.miembro(yo()); return !!m && m.sedes === 'todas'; }
  function nombre(id) { return C.persona(id).nombre; }
  function corto(id) { return C.persona(id).corto; }
  function cajaDef(id) { return D.cajas.find(function (c) { return c.id === id; }); }
  function aparatoDe(id) { var m = C.miembro(id); return m && m.aparatos && m.aparatos[0] ? m.aparatos[0].nombre : ''; }
  function lugarTxt(sede, caja) { var c = caja && cajaDef(caja); return 'Sede ' + C.sede(sede).nombre + (c ? ', ' + c.nombre : ''); }
  function mayus(s) { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); }
  function minus(s) { s = String(s || ''); return s.charAt(0).toLowerCase() + s.slice(1); }
  function enLista(l, fin) { return l.length < 2 ? (l[0] || '') : l.slice(0, -1).join(', ') + ' ' + (fin || 'y') + ' ' + l[l.length - 1]; }
  function redondo(n) { return Math.round(n * 100) / 100; }
  // «6 min», «2 h 10 min», «5 h», «3 días»
  function dura(ms) {
    var min = Math.max(0, Math.round(ms / MIN));
    if (min < 1) return 'menos de 1 min';
    if (min < 60) return min + ' min';
    var h = Math.floor(min / 60), r = min % 60;
    if (h < 24) return h + ' h' + (r && h < 6 ? ' ' + r + ' min' : '');
    return C.cuenta(Math.round(h / 24), 'día', 'días');
  }
  function campo(id, rotulo, control, nota) {
    return '<div class="campo"><label for="' + id + '">' + e(rotulo) + '</label>' + control + (nota ? '<p class="campo__nota">' + nota + '</p>' : '') + '<div class="campo__msg" id="' + id + '-msg" aria-live="polite"></div></div>';
  }
  function errorEn(raiz, id, txt) {
    var c = raiz.querySelector('#' + id), m = raiz.querySelector('#' + id + '-msg');
    if (c) c.setAttribute('aria-invalid', String(!!txt));
    if (m) m.innerHTML = txt ? '<p class="campo__error" role="alert">' + C.ic('alert', 'ic-16') + '<span>' + e(txt) + '</span></p>' : '';
    return !!txt;
  }
  function chip(accion, valor, texto, marcado, n) {
    return '<button class="chip" aria-pressed="' + marcado + '" data-accion="' + accion + '" data-valor="' + e(valor) + '">' + e(texto) + (n == null ? '' : '<span class="cuenta">' + n + '</span>') + '</button>';
  }
  // Un enlace a otra pantalla sale solo si esa pantalla existe, está prendida y quien mira puede abrirla
  function abre(ruta, pide) {
    return !!ruta && C.existeRuta(ruta) && !C.moduloApagado(ruta) && !C.rutaSinPermiso(ruta) && !C.rutaSinPlan(ruta) && (!pide || C.cumple(pide));
  }

  /* ======================== Las reglas de aprobación ======================== */
  function tipo(id) { var l = D.aprobaciones.tipos; return l.find(function (t) { return t.id === id; }) || l[0]; }
  function quienDef(id) { var l = D.aprobaciones.quienes; return l.find(function (q) { return q.id === id; }) || l[0]; }
  function cuanto(t, v) { return t.unidad === 'pct' ? C.pct(v) : t.unidad === 'prendas' ? C.prendas(v) : C.soles(v); }
  function topeTxt(t, tope) { return tope ? 'Más de ' + cuanto(t, tope) : 'Siempre'; }
  // El tope que ya puso otra pantalla: se lee de ahí y no se copia. Si esa pantalla no está, la regla es nuestra
  function topeAjeno(t) {
    var a = t.ajena;
    if (!a || !C.existeRuta(a.ruta) || C.moduloApagado(a.ruta) || typeof C[a.fn] !== 'function') return null;
    try { var v = C[a.fn]()[a.campo]; return typeof v === 'number' ? v : null; } catch (err) { return null; }
  }
  /* Cómo está hoy la regla de un tipo. «origen»: tienda (vive en «Reglas de su tienda»), ajena (el tope
     lo pone otra pantalla) o propia (regla nueva, de aquí). «pide»: si hoy se pide en persona. «prendida»:
     en la propia, si la regla está prendida; en las otras, si se puede pedir a distancia. De fábrica viene
     apagada, como toda traba (EX-27). «activa»: se puede pedir por aquí. */
  function reglaDe(t, reglas) {
    var r = (reglas || S().reglas)[t.id] || {}, prendida = !!r.activa;
    if (t.reglaTienda) {
      var v = C.regla(t.reglaTienda), pide = D.aprobaciones.quienes.some(function (q) { return q.id === v; });
      return { origen: 'tienda', pide: pide, prendida: prendida, activa: pide && prendida, quien: pide ? v : '', tope: t.reglaTope ? (C.regla(t.reglaTope) || 0) : 0 };
    }
    var aj = topeAjeno(t);
    if (aj != null) {
      // En persona se pide si la regla de la tienda lo pide; si esa regla no existe, como antes: siempre
      var rt = t.ajena.regla && C.reglaDef(t.ajena.regla) ? C.regla(t.ajena.regla) : null, enPersona = rt !== 'no';
      return { origen: 'ajena', pide: enPersona, prendida: prendida, activa: prendida, quien: rt && enPersona ? rt : t.quien, tope: aj, desde: r.desde, por: r.por };
    }
    return { origen: 'propia', pide: prendida, prendida: prendida, activa: prendida, quien: r.quien || t.quien, tope: r.tope == null ? t.tope : r.tope, desde: r.desde, por: r.por };
  }
  function resumenRegla(t, r) { return r.prendida ? topeTxt(t, r.tope) + ', ' + minus(quienDef(r.quien).t) : 'Apagada'; }
  // La regla se prende y se apaga aquí, como una regla nueva: la propia, y la ajena cuando en persona no se pide
  function deAqui(r) { return r.origen === 'propia' || (r.origen === 'ajena' && !r.pide); }

  /* ======================== El estado ======================== */
  function S() { var E = C.E; if (!E.control || E.control.v !== VERSION) { E.control = sembrar(); C.guardar(); } return E.control; }
  function sembrar() {
    var A = D.aprobaciones, ahora = C.ahora();
    var est = { v: VERSION, siguiente: 1, solicitudes: [], reglas: {}, hechos: [] };
    var cuando = function (x) { return x.cuando ? C.dia(x.cuando[0], x.cuando[1]) : ahora - (x.hace || 0) * MIN; };
    // Las reglas que el dueño ya cambió, con su renglón en el historial
    Object.keys(A.reglasEjemplo).forEach(function (k) {
      var r = A.reglasEjemplo[k], t = tipo(k), f = C.dia(r.cuando[0], r.cuando[1]), antes = reglaDe(t, {});
      est.reglas[k] = { tope: r.tope, activa: r.activa, desde: f, por: r.por };
      var despues = reglaDe(t, est.reglas);
      est.hechos.push({ fecha: f, quien: r.por, aparato: aparatoDe(r.por), sede: null, tema: 'regla',
        que: (!antes.prendida && despues.prendida ? 'Prendió' : 'Cambió') + ' la regla de aprobación «' + t.t + '»',
        antes: resumenRegla(t, antes), despues: resumenRegla(t, despues), accion: 'apr-ver-reglas', ruta: 'aprobaciones', rutaTxt: 'Ver las reglas' });
    });
    // Las solicitudes
    var armar = function (x, fecha, resolvio) {
      var t = tipo(x.tipo), r = reglaDe(t, est.reglas), p = x.p && C.producto(x.p), prov = x.prov && C.proveedor(x.prov);
      var texto = function (s) { return String(s || '').replace('{p}', p ? p.nombre : 'Una prenda').replace('{prov}', prov ? prov.nombre : 'su proveedor'); };
      var o = { tipo: t.id, quien: x.quien, sede: x.sede, caja: x.caja || '', fecha: fecha, valor: x.valor, que: texto(x.que), antes: x.antes || '', despues: x.despues || '', nota: x.nota || '',
        pide: x.pide || r.quien || A.quienes[0].id, tope: r.tope || 0, situacion: resolvio ? resolvio.situacion : 'espera', resolvio: resolvio, ruta: x.ruta || '', rutaTxt: x.rutaTxt || '' };
      if (x.precio && p) { o.antes = C.soles(p.precio); o.despues = C.soles(p.precio * (1 - x.valor)); }
      return o;
    };
    var lista = [];
    A.resueltasEjemplo.forEach(function (x) {
      var f = cuando(x), r = x.resolvio;
      lista.push(armar(x, f, { situacion: r[0], quien: r[1], fecha: f + r[2] * MIN, motivo: r[3] || '', nota: r[4] || '' }));
    });
    A.ejemplos.forEach(function (x) { lista.push(armar(x, cuando(x), null)); });
    lista.sort(function (a, b) { return a.fecha - b.fecha; }).forEach(function (p) {
      p.id = A.prefijo + String(est.siguiente++).padStart(A.digitos, '0');
      est.solicitudes.push(p);
    });
    // Los hechos de ejemplo del historial
    D.bitacora.ejemplos.forEach(function (x) { var h = hechoDeEjemplo(x, cuando(x)); if (h) est.hechos.push(h); });
    return est;
  }
  // Un renglón del historial que nace de este módulo: quién, desde dónde y cuándo los pone el sistema
  function anotar(h) {
    S().hechos.push(Object.assign({ fecha: C.ahora(), quien: yo(), aparato: aparatoDe(yo()), sede: null, tema: 'regla', accion: 'apr-ver-reglas', ruta: 'aprobaciones', rutaTxt: 'Ver las reglas' }, h));
  }

  /* ======================== Lo que preguntan las pantallas de aprobaciones ======================== */
  function sol(id) { return S().solicitudes.find(function (p) { return p.id === id; }); }
  function apruebo() { return C.yoPuedo('autorizar'); }
  // Quien aprueba ve lo de sus sedes; los demás, solo lo que pidieron
  function visibles() { var y = yo(), a = apruebo(); return S().solicitudes.filter(function (p) { return p.quien === y || (a && enMiSede(p.sede)); }); }
  // Nadie aprueba lo suyo. Hace falta el permiso que pide la regla y trabajar en esa sede
  function puedoAprobar(p) { return p.situacion === 'espera' && p.quien !== yo() && C.yoPuedo(p.pide) && enMiSede(p.sede); }
  function espera(p) { return Math.max(0, C.ahora() - p.fecha); }
  function tarde(p) { return espera(p) > tipo(p.tipo).demora * MIN; }
  // Primero lo que tiene a alguien esperando en el mostrador; dentro de eso, lo más antiguo
  function orden(a, b) { return (tipo(a.tipo).enCaja ? 0 : 1) - (tipo(b.tipo).enCaja ? 0 : 1) || a.fecha - b.fecha; }
  function porAprobar() { return S().solicitudes.filter(puedoAprobar).sort(orden); }
  function frase(p) { var t = tipo(p.tipo); return t.frase.replace('{cuanto}', cuanto(t, p.valor)); }
  function quienAprueba(sede, quien, pide) {
    var g = C.autorizadores(sede, quien, pide).map(function (m) { return corto(m.id); });
    return g.length ? 'Lo puede aprobar ' + enLista(g, 'o') + '.' : 'Hoy nadie de esta sede lo puede aprobar.';
  }
  // Lo que cada quien puede pedir: lo que hace en su trabajo y no puede aprobarse solo
  function tiposQuePido() {
    return D.aprobaciones.tipos.filter(function (t) { var r = reglaDe(t); return r.activa && C.cumple(t.hace) && !C.yoPuedo(r.quien); });
  }
  function detalle(p) {
    var t = tipo(p.tipo);
    return e(p.que) + (p.que ? '. ' : '') + (p.antes && p.despues ? 'De ' + e(p.antes) + ' a ' + e(p.despues) + '. ' : '') + (p.tope ? 'Sin visto bueno, hasta ' + cuanto(t, p.tope) + '.' : '');
  }
  function crear(o) {
    var s = S(), A = D.aprobaciones, t = tipo(o.tipo), r = reglaDe(t), sede = o.sede || C.E.sesion.sede;
    var p = { id: A.prefijo + String(s.siguiente++).padStart(A.digitos, '0'), tipo: t.id, quien: o.quien || yo(), sede: sede, caja: o.caja || (t.enCaja ? C.sede(sede).caja : ''),
      fecha: C.ahora(), valor: o.valor, que: o.que || '', antes: o.antes || '', despues: o.despues || '', nota: o.nota || '', pide: r.quien || A.quienes[0].id, tope: r.tope || 0,
      situacion: 'espera', resolvio: null, ruta: o.ruta || '', rutaTxt: o.rutaTxt || '' };
    s.solicitudes.push(p);
    C.guardar();
    return p;
  }
  function avisoPedida(p) {
    C.aviso('Pedimos el visto bueno. ' + quienAprueba(p.sede, p.quien, p.pide), { icono: 'send', boton: 'Deshacer', fn: function () {
      p.situacion = 'retirado'; p.resolvio = { quien: p.quien, fecha: C.ahora(), motivo: '', nota: '' };
      C.guardar(); pintarApr();
    } });
  }

  /* Para las demás pantallas. C.pedirAprobacion({ tipo | regla, valor, que, antes, despues, nota, sede, caja,
     ruta, rutaTxt }) crea la solicitud y la devuelve; devuelve null si eso hoy no se pide a distancia.
     Lo del mostrador nunca se pide a distancia. Hoy ninguna pantalla la llama: se pide con «Pedir un visto
     bueno», y falta que Gastos, Compras y los ajustes de stock la ofrezcan solos.
     C.aprobacion(id) dice cómo va. C.avisosAprobaciones() es lo que Inicio muestra a quien aprueba. */
  // Sin la función en el plan, o con el módulo apagado, no se pide nada a distancia: sigue el PIN en persona
  function hayAprobaciones() { return !C.rutaSinPlan('aprobaciones') && !C.moduloApagado('aprobaciones'); }
  C.pedirAprobacion = function (o) {
    o = o || {};
    var t = o.tipo ? D.aprobaciones.tipos.find(function (x) { return x.id === o.tipo; }) : D.aprobaciones.tipos.find(function (x) { return x.reglaTienda && x.reglaTienda === o.regla; });
    if (!t || !hayAprobaciones() || !reglaDe(t).activa) return null;
    var p = crear(Object.assign({}, o, { tipo: t.id }));
    avisoPedida(p);
    return p;
  };
  C.aprobacion = function (id) { return sol(id) || null; };
  C.avisosAprobaciones = function () {
    if (!C.E || !C.E.sesion || !C.miembro(yo()) || !apruebo() || !hayAprobaciones()) return [];
    return porAprobar().sort(function (a, b) { return (tarde(b) ? 1 : 0) - (tarde(a) ? 1 : 0) || orden(a, b); }).map(function (p) {
      return { id: 'aprobacion-' + p.id, tono: tarde(p) ? 'error' : 'aviso', icono: tipo(p.tipo).icono, titulo: corto(p.quien) + ' pide ' + frase(p),
        texto: lugarTxt(p.sede, p.caja) + '. Espera su visto bueno hace ' + dura(espera(p)) + '.', ruta: 'aprobaciones', boton: 'Revisar' };
    });
  };

  /* ======================== Aprobaciones ========================
     Dibuja lo que espera un visto bueno, lo ya resuelto y las reglas que dicen qué lo pide.
     Propuesta: no está en las olas 0 a 4. */
  var vistaA = { tab: 'espera', filtro: 'todas', n: 0 };

  function filaSolicitud(p) {
    var t = tipo(p.tipo), mio = p.quien === yo(), puedo = puedoAprobar(p), tar = tarde(p);
    return '<article class="tarea co-sol">' +
      '<span class="tarea__ico ' + (tar ? 'tono-error' : 'tono-aviso') + '">' + C.ic(t.icono) + '</span>' +
      '<div class="tarea__texto">' +
        '<b>' + e((mio ? 'Usted' : nombre(p.quien)) + ' pide ' + frase(p)) + '</b>' +
        '<span>' + C.sinCorte(detalle(p)) + '</span>' +
        (p.nota ? '<span class="medio chico">«' + e(p.nota) + '»</span>' : '') +
        '<span class="co-sol__meta chico"><span class="suave">' + e(lugarTxt(p.sede, p.caja)) + '</span>' +
          '<span class="estado ' + (tar ? 'error' : 'aviso') + '">' + C.ic('clock') + '<span>Espera hace ' + dura(espera(p)) + '</span></span></span>' +
        (puedo ? '' : '<span class="suave chico">' + e((mio ? 'La pidió usted. ' : '') + quienAprueba(p.sede, p.quien, p.pide)) + '</span>') +
      '</div>' +
      '<div class="tarea__botones co-sol__botones">' +
        (puedo ? '<button class="btn btn-2" data-accion="apr-rechazar" data-id="' + e(p.id) + '">' + C.ic('x') + 'Rechazar</button>' +
            '<button class="btn btn-principal" data-accion="apr-aprobar" data-id="' + e(p.id) + '">' + C.ic('check') + 'Aprobar</button>'
          : mio ? '<button class="btn btn-2" data-accion="apr-retirar" data-id="' + e(p.id) + '">' + C.ic('undo') + 'Retirar</button>' : '') +
      '</div></article>';
  }
  // Cómo quedó una solicitud, en una línea: «Aprobada por Rosa, en 6 min»
  function comoQuedo(p) {
    var est = D.estadosAprobacion[p.situacion], r = p.resolvio || {};
    return est.t + (p.situacion === 'retirado' ? '' : ' por ' + (r.quien === yo() ? 'usted' : corto(r.quien))) + ', en ' + dura(r.fecha - p.fecha);
  }
  function motivoDe(p) { var r = p.resolvio || {}; return [r.motivo, r.nota].filter(Boolean).join('. '); }
  function filaRespondida(p) {
    var t = tipo(p.tipo), est = D.estadosAprobacion[p.situacion], m = motivoDe(p);
    return '<article class="tarea co-sol">' +
      '<span class="tarea__ico' + (est.tono === 'ok' ? ' tono-ok' : est.tono === 'error' ? ' tono-error' : '') + '">' + C.ic(t.icono) + '</span>' +
      '<div class="tarea__texto"><b>' + e('Pidió ' + frase(p)) + '</b><span>' + C.sinCorte(e(p.que)) + '</span>' +
        '<span class="co-sol__meta chico">' + C.estadoHTML({ t: comoQuedo(p), tono: est.tono, ic: est.ic }) + '<span class="suave">' + C.diaHora(p.resolvio.fecha) + '</span></span>' +
        (m ? '<span class="medio chico">«' + e(m) + '»</span>' : '') +
      '</div></article>';
  }

  function cuerpoEspera() {
    var a = apruebo(), mias = porAprobar(), y = yo(), A = D.aprobaciones;
    var otras = visibles().filter(function (p) { return p.situacion === 'espera' && mias.indexOf(p) < 0; }).sort(orden);
    var pedir = tiposQuePido().length ? '<button class="btn btn-2" data-accion="apr-pedir">' + C.ic('send') + 'Pedir un visto bueno</button>' : '';
    var html = '';
    if (mias.length) html += '<section class="tabla-caja tareas" aria-label="Esperan su visto bueno">' + mias.map(filaSolicitud).join('') + '</section>';
    if (otras.length) html += '<section class="bloque" aria-labelledby="t-apr-otras">' + (a ? '<h2 id="t-apr-otras">Esperan a otra persona</h2>' : '<h2 id="t-apr-otras" class="oculto">En espera</h2>') +
      '<div class="tabla-caja tareas">' + otras.map(filaSolicitud).join('') + '</div></section>';
    if (!mias.length && !otras.length) html += '<div class="tabla-caja">' + C.vacio({ icono: 'circle-check',
      titulo: a ? 'Nada espera su visto bueno' : 'No tiene solicitudes en espera',
      texto: a ? 'Cuando alguien de su equipo pida el visto bueno de una compra, un gasto o un ajuste de stock grandes, sale aquí y en su Inicio.' : 'Cuando pida un visto bueno, aquí ve si ya se lo dieron.',
      boton: pedir }) + '</div>';
    // Quien pidió ve aquí mismo lo que ya le respondieron
    if (!a) {
      var resp = visibles().filter(function (p) { return p.quien === y && p.situacion !== 'espera' && C.diasHasta(p.resolvio.fecha) >= -A.resueltasDias; })
        .sort(function (x, z) { return z.resolvio.fecha - x.resolvio.fecha; });
      if (resp.length) html += '<section class="bloque" aria-labelledby="t-apr-resp"><div class="bloque__enc"><h2 id="t-apr-resp">Ya le respondieron</h2>' +
        (resp.length > A.respondidas ? '<button class="enlace chico" data-accion="apr-ver-resueltas">Ver las ' + resp.length + '</button>' : '') + '</div>' +
        '<div class="tabla-caja tareas">' + resp.slice(0, A.respondidas).map(filaRespondida).join('') + '</div></section>';
    }
    return html;
  }

  function cuerpoResueltas() {
    var A = D.aprobaciones, E = D.estadosAprobacion, y = yo();
    var todas = visibles().filter(function (p) { return p.situacion !== 'espera'; }).sort(function (a, b) { return b.resolvio.fecha - a.resolvio.fecha; });
    var lista = todas.filter(function (p) { return vistaA.filtro === 'todas' || p.situacion === vistaA.filtro; }), ver = lista.slice(0, vistaA.n || A.porPagina);
    var html = '<div class="chips chips-desliza" role="group" aria-label="Cómo quedaron">' + chip('apr-filtro', 'todas', 'Todas', vistaA.filtro === 'todas', todas.length) +
      Object.keys(E).filter(function (k) { return k !== 'espera'; }).map(function (k) {
        return chip('apr-filtro', k, E[k].varios, vistaA.filtro === k, todas.filter(function (p) { return p.situacion === k; }).length);
      }).join('') + '</div>';
    if (!lista.length) {
      return html + '<div class="tabla-caja">' + C.vacio({ icono: 'history', titulo: todas.length ? 'No hay solicitudes con ese filtro' : 'Todavía no hay nada resuelto',
        texto: todas.length ? 'Pruebe con todas.' : 'Cuando una solicitud se apruebe o se rechace, queda aquí con quién la resolvió y cuánto tardó.',
        boton: todas.length ? '<button class="btn btn-2" data-accion="apr-filtro" data-valor="todas">Ver todas</button>' : '' }) + '</div>';
    }
    var que = function (p) {
      return '<div class="doble">' + (abre(p.ruta) ? '<a class="fila-enlace" href="#' + e(p.ruta) + '">' + e(mayus(frase(p))) + '</a>' : '<b class="peso">' + e(mayus(frase(p))) + '</b>') +
        '<span>' + C.sinCorte(e(p.que)) + '</span></div>';
    };
    return html + '<div class="tabla-caja lista-cel"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Cuándo</th><th>Quién pidió</th><th>Qué pidió</th><th>Dónde</th><th>Cómo quedó</th><th class="der">Tardó</th></tr></thead><tbody>' +
      ver.map(function (p) {
        var per = C.persona(p.quien), est = E[p.situacion], r = p.resolvio, m = motivoDe(p), mb = C.miembro(p.quien);
        return '<tr><td class="num nw">' + C.diaHora(r.fecha) + '</td>' +
          '<td class="nw"><div class="persona-celda"><span class="avatar">' + e(per.iniciales) + '</span><div class="doble"><b class="peso">' + e(per.nombre) + (p.quien === y ? ' (usted)' : '') + '</b><span>' + e(mb ? C.nombreRol(mb.rol, mb.id) : '') + '</span></div></div></td>' +
          '<td>' + que(p) + '</td>' +
          '<td class="nw">' + e(C.sede(p.sede).nombre) + '</td>' +
          // Fuera de «doble»: ahí el estado perdería su color
          '<td><div class="co-quedo">' + C.estadoHTML({ t: est.t + (p.situacion === 'retirado' ? '' : ' por ' + (r.quien === y ? 'usted' : nombre(r.quien))), tono: est.tono, ic: est.ic }) + (m ? '<span class="suave chico">' + e(m) + '</span>' : '') + '</div></td>' +
          '<td class="num der">' + dura(r.fecha - p.fecha) + '</td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<div class="filas">' + ver.map(function (p) {
        var per = C.persona(p.quien), est = E[p.situacion], m = motivoDe(p);
        return '<div class="fila-movil fila-persona"><span class="avatar">' + e(per.iniciales) + '</span>' +
          '<b class="fila-movil__titulo">' + e((p.quien === y ? 'Usted' : per.corto) + ' pidió ' + frase(p)) + '</b>' +
          '<span class="fila-movil__meta">' + C.sinCorte(e(p.que)) + '</span>' +
          '<span class="fila-movil__estado">' + C.estadoHTML({ t: comoQuedo(p), tono: est.tono, ic: est.ic }) + '</span>' +
          '<span class="fila-movil__meta suave chico">' + C.diaHora(p.resolvio.fecha) + ', sede ' + e(C.sede(p.sede).nombre) + (m ? '. «' + e(m) + '»' : '') + '</span></div>';
      }).join('') + '</div>' +
      '<div class="paginas"><span>' + (ver.length < lista.length ? ver.length + ' de ' : '') + C.cuenta(lista.length, 'solicitud', 'solicitudes') + '</span>' +
        (ver.length < lista.length ? '<button class="enlace chico" data-accion="apr-mas">Ver más</button>' : '') + '</div></div>';
  }

  function filaRegla(t, cambia) {
    var r = reglaDe(t), def = t.reglaTienda && C.reglaDef(t.reglaTienda), nueva = deAqui(r);
    var valor, sub, pie = '';
    if (r.origen === 'tienda') {
      valor = r.pide ? topeTxt(t, r.tope) : 'Hoy no pide permiso';
      sub = def ? C.textoRegla(def, C.regla(def.id)) : '';
      if (abre('ajustes-reglas')) pie = '<a class="enlace chico" href="#ajustes-reglas">' + C.ic('sliders', 'ic-16') + 'Se cambia en «Reglas de su tienda»</a>';
    } else if (!nueva) {
      // La ajena que también se pide en persona: el tope y quién lo aprueba los pone la otra pantalla
      valor = topeTxt(t, r.tope);
      sub = 'Lo aprueba ' + minus(quienDef(r.quien).t);
      if (abre(t.ajena.ruta)) pie = '<a class="enlace chico" href="#' + e(t.ajena.ruta) + '">' + C.ic('sliders', 'ic-16') + 'Se cambia en «' + e(t.ajena.t) + '»</a>';
    } else {
      valor = r.prendida ? topeTxt(t, r.tope) : 'Apagada';
      sub = r.prendida ? 'Lo aprueba ' + minus(quienDef(r.quien).t) : 'Hoy no pide visto bueno';
      if (r.origen === 'ajena') { if (abre(t.ajena.ruta)) pie = '<a class="enlace chico" href="#' + e(t.ajena.ruta) + '">' + C.ic('sliders', 'ic-16') + 'El monto se cambia en «' + e(t.ajena.t) + '»</a>'; }
      else if (t.tambien && abre(t.tambien.ruta)) pie = '<a class="enlace chico" href="#' + e(t.tambien.ruta) + '">' + C.ic('package', 'ic-16') + e(t.tambien.t) + '</a>';
    }
    var puedeMover = cambia && (nueva || r.pide);
    return '<div class="fila-ajuste regla co-regla' + (r.activa ? '' : ' co-regla--apagada') + '"><span class="tarea__ico">' + C.ic(t.icono) + '</span>' +
      '<span class="fila-ajuste__texto"><b>' + e(t.t) + '</b><span class="suave chico">' + e(t.d) + '</span>' + pie + '</span>' +
      '<span class="fila-ajuste__fin"><span class="regla__valor"><b>' + e(valor) + '</b><span class="suave chico">' + e(sub) + '</span>' +
        (nueva ? '<span class="suave chico">' + (r.por ? 'Desde el ' + C.fecha(r.desde) + ', ' + e(nombre(r.por)) : 'Como viene de fábrica') + '</span>' : '') + '</span>' +
        '<label class="interruptor co-llave"><input type="checkbox" data-cambio="apr-regla-activa" data-id="' + e(t.id) + '"' + (r.activa ? ' checked' : '') + (puedeMover ? '' : ' disabled') +
          ' aria-label="' + e((nueva ? 'Pedir visto bueno para: ' : 'Pedir a distancia: ') + t.t) + '"><span class="pista"></span>' + (nueva ? '' : '<span class="chico medio">A distancia</span>') + '</label>' +
        (r.origen === 'propia' && cambia ? '<button class="btn btn-2" data-accion="apr-regla-cambiar" data-id="' + e(t.id) + '" aria-label="Cambiar la regla: ' + e(t.t) + '">' + C.ic('pencil') + 'Cambiar</button>' : '') +
      '</span></div>';
  }
  // En persona se autoriza con PIN o, si la tienda lo apagó, tocando el nombre (EX-27)
  function enPersona() { return C.conPin('autoriza') ? 'con PIN, en persona' : 'en persona'; }
  function cuerpoReglas() {
    var cambia = C.yoPuedo('ajustes'), ya = [], nuevas = [], pin = C.conPin('autoriza');
    D.aprobaciones.tipos.forEach(function (t) { (deAqui(reglaDe(t)) ? nuevas : ya).push(t); });
    var fila = function (t) { return filaRegla(t, cambia); };
    return (cambia ? '' : '<p class="aviso info">' + C.ic('lock', 'ic-16') + '<span>Solo quien es dueño del negocio cambia estas reglas. Usted puede verlas.</span></p>') +
      (ya.length ? '<section class="bloque" aria-labelledby="t-apr-ya"><div><h2 id="t-apr-ya">Ya piden ' + (pin ? 'un PIN' : 'un visto bueno') + ' en su tienda</h2>' +
        '<p class="medio chico">' + (pin ? 'En persona sigue valiendo el PIN.' : 'En persona, quien autoriza toca su nombre en la caja.') + ' Con «A distancia» prendido, también se pueden pedir cuando quien autoriza no está.</p></div>' +
        '<div class="tarjeta-plana lista-simple">' + ya.map(fila).join('') + '</div></section>' : '') +
      (nuevas.length ? '<section class="bloque" aria-labelledby="t-apr-nuevas"><div><h2 id="t-apr-nuevas">Reglas nuevas' + PROPUESTA + '</h2>' +
        '<p class="medio chico">Usted decide desde cuánto piden visto bueno y quién lo da.</p></div>' +
        '<div class="tarjeta-plana lista-simple">' + nuevas.map(fila).join('') + '</div></section>' : '') +
      '<p class="suave chico">Nadie aprueba lo que pidió. Cada solicitud queda a nombre de quien la pidió y de quien la resolvió.' + PROPUESTA + '</p>';
  }

  function paginaApr() {
    var a = apruebo(), A = D.aprobaciones, y = yo(), mias = porAprobar();
    var propias = visibles().filter(function (p) { return p.situacion === 'espera' && p.quien === y; });
    var n = a ? mias.length : propias.length, viejo = (a ? mias : propias).slice().sort(function (p, q) { return p.fecha - q.fecha; })[0];
    var tardan = (a ? mias : propias).filter(tarde).length;
    var res = visibles().filter(function (p) { return p.situacion !== 'espera' && C.diasHasta(p.resolvio.fecha) >= -A.resueltasDias; });
    // «6 aprobadas, 2 rechazadas y 1 retirada»: solo lo que hubo.
    var comoQuedaron = [['aprobado', 'aprobada', 'aprobadas'], ['rechazado', 'rechazada', 'rechazadas'], ['retirado', 'retirada', 'retiradas']].map(function (x) {
      var c = res.filter(function (p) { return p.situacion === x[0]; }).length;
      return c ? C.cuenta(c, x[1], x[2]) : '';
    }).filter(Boolean);
    var tiempos = res.filter(function (p) { return p.situacion !== 'retirado'; }).map(function (p) { return p.resolvio.fecha - p.fecha; }).sort(function (p, q) { return p - q; });
    var usual = tiempos.length ? tiempos[Math.floor((tiempos.length - 1) / 2)] : null;
    var bajada = a
      ? (n ? '<b>' + C.cuenta(n, 'solicitud espera', 'solicitudes esperan') + ' su visto bueno.</b> La más antigua, hace ' + dura(espera(viejo)) + '.' : '<b>Nada espera su visto bueno.</b> Lo que su equipo pida sale aquí y en su Inicio.')
      : (n ? '<b>Tiene ' + C.cuenta(n, 'solicitud', 'solicitudes') + ' en espera.</b> Le avisamos apenas le respondan.' : '<b>No tiene solicitudes en espera.</b> Aquí pide un visto bueno y ve qué le respondieron.');
    var pedir = tiposQuePido().length ? '<button class="btn btn-2" data-accion="apr-pedir">' + C.ic('send') + 'Pedir un visto bueno</button>' : '';
    return C.encabezado({ titulo: 'Aprobaciones', bajada: bajada, acciones: pedir }) +
      '<section class="cifras co-resumen" aria-label="Resumen">' +
        '<div class="cifra"><span class="rotulo">' + (a ? 'Esperan su visto bueno' : 'En espera') + '</span><b>' + C.numero(n) + '</b>' +
          '<span class="suave chico">' + (!n ? 'Todo al día' : tardan ? C.cuenta(tardan, 'ya espera demasiado', 'ya esperan demasiado') : n === 1 ? 'A tiempo' : 'Todas a tiempo') + '</span></div>' +
        '<div class="cifra"><span class="rotulo">Resueltas en ' + A.resueltasDias + ' días</span><b>' + C.numero(res.length) + '</b>' +
          '<span class="suave chico">' + (res.length ? enLista(comoQuedaron) : 'Ninguna todavía') + '</span></div>' +
        '<div class="cifra"><span class="rotulo">Lo usual en responder</span><b>' + (usual == null ? 'Sin datos' : dura(usual)) + '</b>' +
          '<span class="suave chico">En los últimos ' + A.resueltasDias + ' días</span></div>' +
      '</section>' +
      C.pestanas('apr', [['espera', a ? 'Por aprobar' + (n ? ' (' + n + ')' : '') : 'Sus solicitudes' + (n ? ' (' + n + ')' : '')], ['resueltas', 'Resueltas'], ['reglas', 'Reglas']], vistaA.tab) +
      '<div class="bloque" id="apr-cuerpo">' + cuerpoApr() + '</div>';
  }
  function cuerpoApr() { return vistaA.tab === 'reglas' ? cuerpoReglas() : vistaA.tab === 'resueltas' ? cuerpoResueltas() : cuerpoEspera(); }
  // La pantalla se pinta en su sitio: al aprobar una, la lista no vuelve arriba
  function pintarApr() {
    var c = document.getElementById('apr-pagina');
    if (!c) return;
    c.innerHTML = paginaApr();
    C.moverMarcas(c, true);
  }
  function pintarCuerpoApr() { var c = document.getElementById('apr-cuerpo'); if (c) c.innerHTML = cuerpoApr(); }

  C.ruta('aprobaciones', function () {
    if (['espera', 'resueltas', 'reglas'].indexOf(vistaA.tab) < 0) vistaA.tab = 'espera';
    C.pantalla({ titulo: 'Aprobaciones', activo: 'aprobaciones', html: '<div class="pagina" id="apr-pagina">' + paginaApr() + '</div>' });
  });

  function resolver(p, situacion, motivo, nota) {
    p.situacion = situacion;
    p.resolvio = { quien: yo(), fecha: C.ahora(), motivo: motivo || '', nota: nota || '' };
    C.guardar(); C.cerrarTodo(); pintarApr();
    var c = p.caja && cajaDef(p.caja), quien = corto(p.quien);
    var texto = situacion === 'aprobado' ? 'Aprobada. Le avisamos a ' + quien + (c ? ': ya puede seguir en la ' + c.nombre + '.' : '.')
      : situacion === 'rechazado' ? 'Rechazada. Le avisamos a ' + quien + ' con su motivo.' : 'Retiramos su solicitud. Queda en Resueltas.';
    C.aviso(texto, { icono: D.estadosAprobacion[situacion].ic, boton: 'Deshacer', fn: function () { p.situacion = 'espera'; p.resolvio = null; C.guardar(); pintarApr(); } });
  }
  // El valor de una regla o de una solicitud, en su casilla: soles, por ciento o prendas
  function controlValor(t, id, valor) {
    return '<span class="control-pct">' + (t.unidad === 'monto' ? '<span>S/</span>' : '') + '<input class="control mono co-valor" id="' + id + '" inputmode="decimal" autocomplete="off" value="' + e(String(valor)) + '">' +
      (t.unidad === 'pct' ? '<span>%</span>' : t.unidad === 'prendas' ? '<span>prendas</span>' : '') + '</span>';
  }
  function verValor(t, v) { return t.unidad === 'pct' ? Math.round(v * 10000) / 100 : v; }
  // Lee la casilla: devuelve el número o el mensaje de lo que falta
  function leerValor(t, txt, minimo) {
    txt = String(txt).replace(',', '.').trim();
    var n = Number(txt);
    if (txt === '' || isNaN(n) || n < minimo) return { msg: minimo > 0 ? 'Escriba un número mayor que cero.' : 'Escriba un número, como ' + verValor(t, t.tope || 0) + '.' };
    if (t.unidad === 'pct' && n > 100) return { msg: 'Escriba un porcentaje hasta 100.' };
    if (t.unidad === 'prendas' && n % 1) return { msg: 'Escriba prendas enteras.' };
    return { v: t.unidad === 'pct' ? n / 100 : redondo(n) };
  }

  Object.assign(C.acciones, {
    'pestana-apr': function (valor) { vistaA.tab = valor; vistaA.n = 0; pintarCuerpoApr(); },
    'apr-filtro': function (el) { vistaA.filtro = el.dataset.valor; vistaA.n = 0; pintarCuerpoApr(); },
    'apr-mas': function () { vistaA.n = (vistaA.n || D.aprobaciones.porPagina) + D.aprobaciones.porPagina; pintarCuerpoApr(); },
    'apr-ver-resueltas': function () { vistaA.tab = 'resueltas'; vistaA.filtro = 'todas'; vistaA.n = 0; pintarApr(); },
    // Desde el historial de cambios: las reglas de aprobación
    'apr-ver-reglas': function () { vistaA.tab = 'reglas'; C.ir('aprobaciones'); },
    'apr-aprobar': function (el) {
      var p = sol(el.dataset.id);
      if (!p || p.situacion !== 'espera') { pintarApr(); return; }
      if (!puedoAprobar(p)) { C.aviso(p.quien === yo() ? 'La pidió usted: la aprueba otra persona.' : quienAprueba(p.sede, p.quien, p.pide), { icono: 'lock' }); return; }
      resolver(p, 'aprobado');
    },
    'apr-rechazar': function (el) {
      var p = sol(el.dataset.id), A = D.aprobaciones, elegido = -1;
      if (!p || p.situacion !== 'espera') { pintarApr(); return; }
      if (!puedoAprobar(p)) { C.aviso(p.quien === yo() ? 'La pidió usted: la resuelve otra persona.' : quienAprueba(p.sede, p.quien, p.pide), { icono: 'lock' }); return; }
      C.panel({
        titulo: 'Rechazar la solicitud',
        html: '<form id="form-apr-no" class="bloque" novalidate>' +
          '<p class="medio">' + e(nombre(p.quien) + ' pide ' + frase(p)) + '. ' + C.sinCorte(e(p.que)) + '.</p>' +
          '<div class="campo"><span class="campo__rotulo" id="rz-rot">¿Por qué no?</span><div class="opciones co-motivos" role="radiogroup" aria-labelledby="rz-rot" id="rz-motivo">' +
            A.motivosRechazo.map(function (m, i) { return '<button type="button" class="opcion" role="radio" aria-checked="false" data-i="' + i + '"' + (i ? '' : ' data-foco') + '>' + e(m.t) + '</button>'; }).join('') +
            '</div><div class="campo__msg" id="rz-motivo-msg" aria-live="polite"></div></div>' +
          campo('rz-nota', 'Algo más que decirle (si quiere)', '<input class="control" id="rz-nota" maxlength="' + A.notaMax + '" autocomplete="off">') +
          '<p class="campo__nota">' + e(corto(p.quien)) + ' ve su motivo al instante. La solicitud queda en Resueltas.</p></form>',
        pie: '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" type="submit" form="form-apr-no">Rechazar</button>',
        alMontar: function (panel) {
          var radios = panel.querySelectorAll('[role="radio"]');
          radios.forEach(function (b, i) { b.addEventListener('click', function () {
            radios.forEach(function (x, j) { x.setAttribute('aria-checked', String(j === i)); });
            elegido = i; errorEn(panel, 'rz-motivo', '');
          }); });
          panel.querySelector('#form-apr-no').addEventListener('submit', function (ev) {
            ev.preventDefault();
            var nota = panel.querySelector('#rz-nota').value.trim(), m = A.motivosRechazo[elegido];
            if (errorEn(panel, 'rz-motivo', m ? '' : 'Elija un motivo.')) { radios[0].focus(); return; }
            if (errorEn(panel, 'rz-nota', m.escribe && !nota ? 'Diga el motivo en pocas palabras.' : '')) { panel.querySelector('#rz-nota').focus(); return; }
            resolver(p, 'rechazado', m.escribe ? '' : m.t, nota);
          });
        }
      });
    },
    'apr-retirar': function (el) {
      var p = sol(el.dataset.id);
      if (!p || p.situacion !== 'espera' || p.quien !== yo()) { pintarApr(); return; }
      resolver(p, 'retirado');
    },
    // Pedir un visto bueno a mano. Lo del mostrador no está aquí: se autoriza con el PIN en persona
    'apr-pedir': function () {
      var tipos = tiposQuePido(), A = D.aprobaciones, sede = C.E.sesion.sede, elegido = tipos[0];
      if (!elegido) { C.aviso('Hoy nada de lo que usted hace pide un visto bueno.', { icono: 'info' }); return; }
      var cuantoHTML = function (t) {
        var r = reglaDe(t);
        return campo('ap-valor', t.pregunta, controlValor(t, 'ap-valor', ''), r.tope ? 'Hasta ' + cuanto(t, r.tope) + ' no necesita visto bueno.' : '') +
          campo('ap-que', '¿Sobre qué?', '<input class="control" id="ap-que" maxlength="' + A.notaMax + '" autocomplete="off" placeholder="' + e('Por ejemplo: ' + minus(t.ejemplo)) + '">') +
          '<p class="campo__nota">Lo pide desde la sede ' + e(C.sede(sede).nombre) + '. ' + e(quienAprueba(sede, yo(), r.quien)) + '</p>';
      };
      C.panel({
        titulo: 'Pedir un visto bueno',
        html: '<form id="form-apr-pedir" class="bloque" novalidate>' +
          '<div class="campo"><span class="campo__rotulo" id="ap-rot">¿Para qué?</span><div class="opciones co-para" role="radiogroup" aria-labelledby="ap-rot">' +
            tipos.map(function (t, i) { return '<button type="button" class="opcion" role="radio" aria-checked="' + (i === 0) + '" data-i="' + i + '">' + C.ic(t.icono) + '<span>' + e(t.t) + '</span></button>'; }).join('') + '</div></div>' +
          '<div class="bloque" id="ap-cuanto">' + cuantoHTML(elegido) + '</div>' +
          campo('ap-nota', 'Por qué lo pide (si quiere)', '<input class="control" id="ap-nota" maxlength="' + A.notaMax + '" autocomplete="off">') + '</form>',
        pie: '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" type="submit" form="form-apr-pedir">' + C.ic('send') + 'Pedir</button>',
        alMontar: function (panel) {
          var radios = panel.querySelectorAll('[role="radio"]');
          radios.forEach(function (b, i) { b.addEventListener('click', function () {
            radios.forEach(function (x, j) { x.setAttribute('aria-checked', String(j === i)); });
            elegido = tipos[i]; panel.querySelector('#ap-cuanto').innerHTML = cuantoHTML(elegido);
          }); });
          panel.querySelector('#form-apr-pedir').addEventListener('submit', function (ev) {
            ev.preventDefault();
            var t = elegido, r = reglaDe(t), leido = leerValor(t, panel.querySelector('#ap-valor').value, 0.01);
            var msg = leido.msg || (leido.v <= r.tope ? 'Hasta ' + cuanto(t, r.tope) + ' no necesita visto bueno: hágalo sin pedirlo.' : '');
            if (errorEn(panel, 'ap-valor', msg)) { panel.querySelector('#ap-valor').focus(); return; }
            var que = panel.querySelector('#ap-que').value.trim();
            if (errorEn(panel, 'ap-que', que ? '' : 'Diga sobre qué es, en pocas palabras.')) { panel.querySelector('#ap-que').focus(); return; }
            var p = crear({ tipo: t.id, valor: leido.v, que: que, nota: panel.querySelector('#ap-nota').value.trim() });
            vistaA.tab = 'espera';
            C.cerrarTodo(); pintarApr();
            avisoPedida(p);
          });
        }
      });
    },
    // Prender o apagar: en una regla nueva, la regla; en una que ya existe, pedirla a distancia
    'apr-regla-activa': function (el) {
      var t = tipo(el.dataset.id), s = S(), antes = reglaDe(t), nueva = deAqui(antes);
      if (!C.yoPuedo('ajustes')) { el.checked = !el.checked; C.aviso('Esto no está en su rol. ' + C.textoSinPermiso('ajustes'), { icono: 'lock' }); return; }
      var guardado = s.reglas[t.id] ? C.copia(s.reglas[t.id]) : null, prende = el.checked, ambos = C.conPin('autoriza') ? 'Con PIN o a distancia' : 'En persona o a distancia';
      var poner = function (si) {
        s.reglas[t.id] = Object.assign({}, s.reglas[t.id], { activa: si }, nueva ? { desde: C.ahora(), por: yo() } : {});
        anotar(nueva ? { que: (si ? 'Prendió' : 'Apagó') + ' la regla de aprobación «' + t.t + '»', antes: si ? 'Apagada' : resumenRegla(t, antes), despues: si ? resumenRegla(t, reglaDe(t)) : 'Apagada' }
          : { que: (si ? 'Prendió' : 'Apagó') + ' pedir a distancia «' + t.t + '»', antes: si ? 'Solo ' + enPersona() : ambos, despues: si ? ambos : 'Solo ' + enPersona() });
      };
      poner(prende);
      C.guardar(); pintarApr();
      C.aviso(nueva ? (prende ? 'Prendimos la regla. Vale desde ahora.' : 'Apagamos la regla. Lo que ya se pidió sigue en espera.')
        : (prende ? 'Listo. Ya se puede pedir a distancia.' : 'Listo. Solo se autoriza ' + enPersona() + '.'), { icono: 'sliders', boton: 'Deshacer', fn: function () {
        poner(!prende);
        if (guardado) s.reglas[t.id] = guardado; else delete s.reglas[t.id];
        C.guardar(); pintarApr();
      } });
    },
    'apr-regla-cambiar': function (el) {
      var t = tipo(el.dataset.id), r = reglaDe(t), A = D.aprobaciones, elegido = r.quien;
      var deFabrica = r.tope === t.tope && r.quien === t.quien;
      C.panel({
        titulo: 'Cambiar una regla',
        html: '<form id="form-apr-regla" class="bloque" novalidate>' +
          '<p class="medio">' + e(t.t) + '. ' + e(t.d) + '</p>' +
          campo('ar-tope', 'Pide visto bueno si pasa de', controlValor(t, 'ar-tope', verValor(t, r.tope)), 'Con 0, lo pide siempre.') +
          '<div class="campo"><span class="campo__rotulo" id="ar-rot">¿Quién lo aprueba?</span><div class="opciones opciones-regla" role="radiogroup" aria-labelledby="ar-rot">' +
            A.quienes.map(function (q, i) { return '<button type="button" class="opcion opcion-alta" role="radio" aria-checked="' + (q.id === r.quien) + '" data-i="' + i + '">' + e(q.t) + '</button>'; }).join('') + '</div></div>' +
          '<p class="campo__nota">De fábrica: ' + e(minus(topeTxt(t, t.tope)) + ', ' + minus(quienDef(t.quien).t)) + '. El cambio vale desde ahora; lo que ya se pidió no se toca.' + PROPUESTA + '</p>' +
          (deFabrica ? '' : '<button type="button" class="btn btn-2" data-fabrica>' + C.ic('undo') + 'Volver al de fábrica</button>') + '</form>',
        pie: '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" type="submit" form="form-apr-regla">Guardar la regla</button>',
        alMontar: function (panel) {
          var radios = panel.querySelectorAll('[role="radio"]');
          var marcar = function (i) { radios.forEach(function (x, j) { x.setAttribute('aria-checked', String(j === i)); }); elegido = A.quienes[i].id; };
          radios.forEach(function (b, i) { b.addEventListener('click', function () { marcar(i); }); });
          var fab = panel.querySelector('[data-fabrica]');
          if (fab) fab.addEventListener('click', function () {
            panel.querySelector('#ar-tope').value = verValor(t, t.tope); errorEn(panel, 'ar-tope', '');
            marcar(A.quienes.findIndex(function (q) { return q.id === t.quien; }));
          });
          panel.querySelector('#form-apr-regla').addEventListener('submit', function (ev) {
            ev.preventDefault();
            var leido = leerValor(t, panel.querySelector('#ar-tope').value, 0);
            if (errorEn(panel, 'ar-tope', leido.msg || '')) { panel.querySelector('#ar-tope').focus(); return; }
            if (leido.v === r.tope && elegido === r.quien) { C.cerrarTodo(); return; }
            var s = S(), guardado = s.reglas[t.id] ? C.copia(s.reglas[t.id]) : null;
            s.reglas[t.id] = Object.assign({}, s.reglas[t.id], { tope: leido.v, quien: elegido, desde: C.ahora(), por: yo() });
            var ahora = reglaDe(t);
            anotar({ que: 'Cambió la regla de aprobación «' + t.t + '»', antes: resumenRegla(t, r), despues: resumenRegla(t, ahora) });
            C.guardar(); C.cerrarTodo(); pintarApr();
            C.aviso('Guardamos la regla. Vale desde ahora.', { icono: 'sliders', boton: 'Deshacer', fn: function () {
              if (guardado) s.reglas[t.id] = guardado; else delete s.reglas[t.id];
              anotar({ que: 'Volvió la regla de aprobación «' + t.t + '» a como estaba', antes: resumenRegla(t, ahora), despues: resumenRegla(t, reglaDe(t)) });
              C.guardar(); pintarApr();
            } });
          });
        }
      });
    }
  });

  /* ======================== Historial de cambios ========================
     Dibuja, día por día, quién cambió qué, desde qué aparato y sede, con el antes y el después.
     Solo se lee. Propuesta: no está en las olas 0 a 4. */
  var vistaB = nuevaVistaB();
  function nuevaVistaB() { return { q: '', quien: 'todas', tema: 'todo', sede: 'todas', periodo: D.bitacora.periodo, delicado: false, n: 0 }; }
  function temaDef(id) { var l = D.bitacora.temas; return l.find(function (t) { return t.id === id; }) || l[0]; }
  function periodoDef(id) { var l = D.bitacora.periodos; return l.find(function (p) { return p.id === id; }) || l[0]; }

  // Un cierre de caja que no cuadró: lo esperado, lo contado y el enlace al día
  function hechoCierre(c, aparato) {
    var caja = cajaDef(c.caja), dif = redondo(c.contado - c.esperado), n = -C.diasHasta(c.fecha);
    if (!caja || !dif) return null;
    var cerca = n >= 0 && n <= 2;
    return { fecha: c.fecha, quien: c.quien, aparato: aparato || caja.aparato, sede: caja.sede, tema: 'caja',
      que: 'Cerró la ' + caja.nombre + ' con ' + C.soles(Math.abs(dif)) + (dif < 0 ? ' de menos' : ' de más'),
      rot: ['Esperado', 'Contado'], antes: C.soles(c.esperado), despues: C.soles(c.contado), nota: c.nota || '', dif: dif,
      ruta: cerca ? 'dia-' + n + '-' + caja.sede : 'cobros-dinero', rutaTxt: cerca ? 'Ver ese día' : 'Ver su dinero', rutaPide: cerca ? 'ver-esperado' : null };
  }
  function hechoDeEjemplo(x, fecha) {
    var p = x.p && C.producto(x.p);
    if (x.tema === 'caja') return hechoCierre({ caja: x.caja, fecha: fecha, esperado: x.esperado, contado: x.contado, nota: x.nota, quien: x.quien }, x.aparato);
    var h = { fecha: fecha, quien: x.quien, aparato: x.aparato || aparatoDe(x.quien), sede: x.sede || null, tema: x.tema, que: x.que || '', antes: x.antes || '', despues: x.despues || '',
      nota: x.nota || '', ruta: x.ruta || '', rutaTxt: x.rutaTxt || '', delicado: x.delicado || '' };
    if (x.tema === 'precio' || x.tema === 'stock') {
      if (!p) return null;
      h.ruta = 'producto-' + p.id; h.rutaTxt = 'Ver el producto';
      if (x.tema === 'precio') { h.que = 'Cambió el precio de ' + p.nombre; h.n = [x.precio, p.precio]; h.antes = C.soles(x.precio); h.despues = C.soles(p.precio); }
      else { h.que = 'Ajustó a mano el stock de ' + p.nombre + (x.variante ? ', ' + x.variante : ''); h.n = x.stock; h.antes = C.prendas(x.stock[0]); h.despues = C.prendas(x.stock[1]); }
    }
    return h;
  }
  // Todo lo anotado: lo de este módulo más lo que el sistema ya guarda en otros lados. Nada de eso se toca
  function todosLosHechos() {
    var E = C.E, l = S().hechos.slice();
    (E.historialAjustes || []).forEach(function (x) {
      var regla = /regla/i.test(x.texto);
      l.push({ fecha: x.fecha, quien: x.quien, aparato: aparatoDe(x.quien), sede: null, tema: 'regla', que: x.texto, ruta: regla ? 'ajustes-reglas' : 'ajustes', rutaTxt: regla ? 'Ver las reglas' : 'Ver Ajustes' });
    });
    ((E.dinero || {}).cierres || []).forEach(function (c) { var h = hechoCierre(c); if (h) l.push(h); });
    (E.ventas || []).forEach(function (v) {
      if (!v.anulada) return;
      var h = (v.historial || []).filter(function (x) { return /^Anulada/.test(x.texto); }).pop() || {}, tc = C.tipoComp(v.comp), quien = h.quien || v.vendedor;
      l.push({ fecha: v.anuladaEl || h.fecha || v.fecha, quien: quien, aparato: aparatoDe(quien), sede: v.sede, tema: 'comprobante',
        que: 'Anuló la ' + (tc ? minus(tc.nombre) : 'venta') + ' ' + C.numeroVenta(v), antes: C.soles(C.totalVenta(v)), despues: 'Anulada',
        nota: h.texto ? mayus(h.texto.replace(/^Anulada:?\s*/, '')) + '.' : '', anulado: true, ruta: 'venta-' + v.id, rutaTxt: 'Ver la venta' });
    });
    (E.ajustes || []).forEach(function (a) {
      var p = C.producto(a.p);
      if (!p || !/^ajuste/i.test(a.motivo || '') || !a.cant) return;
      l.push({ fecha: a.fecha, quien: a.quien, aparato: aparatoDe(a.quien), sede: a.sede, tema: 'stock', que: 'Ajustó a mano el stock de ' + p.nombre + ', ' + C.etiquetaVariante(p, a.v),
        despues: C.prendas(Math.abs(a.cant)) + (a.cant < 0 ? ' menos' : ' más'), mueve: Math.abs(a.cant),
        nota: mayus(String(a.motivo).replace(/^ajuste:?\s*/i, '')) + '.' + (a.aprobo ? ' Lo aprobó ' + nombre(a.aprobo) + '.' : ''), ruta: 'producto-' + p.id, rutaTxt: 'Ver el producto' });
    });
    return l.sort(function (a, b) { return b.fecha - a.fecha; });
  }
  // Por qué un cambio es delicado, o nada si no lo es
  function delicadoDe(h) {
    var R = D.bitacora.delicado;
    if (h.delicado) return h.delicado;
    if (h.anulado) return 'un comprobante anulado';
    if (h.tema === 'precio' && h.n && h.n[0] > 0 && (h.n[0] - h.n[1]) / h.n[0] >= R.precioBaja) return 'el precio bajó ' + C.pct((h.n[0] - h.n[1]) / h.n[0]);
    if (h.tema === 'stock') {
      var mueve = h.mueve != null ? h.mueve : h.n ? Math.abs(h.n[1] - h.n[0]) : 0;
      if (mueve >= R.stockPrendas) return 'movió ' + C.prendas(mueve) + ' de una vez';
    }
    if (h.tema === 'caja' && h.dif != null && Math.abs(h.dif) > (C.regla(R.reglaCaja) || 0)) return 'pasa lo que su tienda acepta al cerrar';
    return '';
  }
  // Lo que ve cada quien: los temas que su permiso le deja y, de esos, lo que pasó en sus sedes
  function veoTema(id) { return C.cumple(temaDef(id).pide); }
  function veo(h) { return veoTema(h.tema) && (h.sede ? enMiSede(h.sede) : todasLasSedes()); }
  function hechosQueVeo() { return todosLosHechos().filter(veo); }
  function enPeriodo(h) { var d = periodoDef(vistaB.periodo).dias; return d == null || C.diasHasta(h.fecha) >= -d; }
  function pasaFiltros(h) {
    if (vistaB.quien !== 'todas' && h.quien !== vistaB.quien) return false;
    if (vistaB.tema !== 'todo' && h.tema !== vistaB.tema) return false;
    if (vistaB.sede !== 'todas' && h.sede !== vistaB.sede) return false;
    if (vistaB.delicado && !delicadoDe(h)) return false;
    return !vistaB.q || C.coincide([h.que, h.antes, h.despues, h.nota, nombre(h.quien), h.aparato, temaDef(h.tema).t, h.sede ? C.sede(h.sede).nombre : ''].join(' '), vistaB.q);
  }
  function filtrado() { return vistaB.q || vistaB.quien !== 'todas' || vistaB.tema !== 'todo' || vistaB.sede !== 'todas' || vistaB.delicado; }

  function filaHecho(h) {
    var t = temaDef(h.tema), per = C.persona(h.quien), del = delicadoDe(h), rot = h.rot || ['Antes', 'Ahora'];
    var donde = [h.aparato, h.sede ? 'sede ' + C.sede(h.sede).nombre : ''].filter(Boolean).join(', ');
    var ver = !abre(h.ruta, h.rutaPide) ? ''
      : h.accion ? '<button class="enlace chico" data-accion="' + e(h.accion) + '">' + e(h.rutaTxt || 'Ver dónde pasó') + C.ic('chevron-right', 'ic-16') + '</button>'
      : '<a class="enlace chico" href="#' + e(h.ruta) + '">' + e(h.rutaTxt || 'Ver dónde pasó') + C.ic('chevron-right', 'ic-16') + '</a>';
    return '<article class="co-hecho' + (del ? ' co-hecho--delicado' : '') + '">' +
      '<span class="co-hecho__hora num suave">' + C.hora(h.fecha) + '</span>' +
      '<span class="tarea__ico co-hecho__ico' + (del ? ' tono-aviso' : '') + '" title="' + e(t.t) + '">' + C.ic(t.icono) + '</span>' +
      '<div class="co-hecho__que"><b>' + C.sinCorte(e(h.que)) + '</b>' +
        (h.antes || h.despues ? '<span class="co-cambio">' +
          (h.antes ? '<span><span class="suave">' + e(rot[0]) + '</span> ' + e(h.antes) + '</span>' + C.ic('arrow-right', 'ic-16') : '') +
          '<span>' + (h.antes ? '<span class="suave">' + e(rot[1]) + '</span> ' : '') + '<b>' + e(h.despues) + '</b></span></span>' : '') +
        (h.nota ? '<span class="medio chico">' + e(h.nota) + '</span>' : '') +
        (del ? '<span class="estado aviso">' + C.ic('alert') + '<span>Delicado: ' + e(del) + '</span></span>' : '') +
      '</div>' +
      '<div class="co-hecho__quien"><span class="avatar">' + e(per.iniciales) + '</span><span class="co-hecho__nombre"><b>' + e(per.nombre) + (h.quien === yo() ? ' (usted)' : '') + '</b>' +
        (donde ? '<span class="suave chico">' + e(donde) + '</span>' : '') + '</span></div>' +
      '<div class="co-hecho__ver">' + ver + '</div></article>';
  }
  function filtrosBit() {
    var B = D.bitacora, todos = hechosQueVeo(), gente = [], sedes = D.sedes.filter(function (s) { return enMiSede(s.id); });
    todos.forEach(function (h) { if (gente.indexOf(h.quien) < 0) gente.push(h.quien); });
    var op = function (v, t, sel) { return '<option value="' + e(v) + '"' + (sel ? ' selected' : '') + '>' + e(t) + '</option>'; };
    var lista = function (campoId, rotulo, ops) { return '<select class="control control-auto" data-cambio="bit-filtro" data-campo="' + campoId + '" aria-label="' + e(rotulo) + '">' + ops + '</select>'; };
    return '<div class="control-ico co-filtros__buscar">' + C.ic('search') + '<label class="oculto" for="bit-q">Buscar en el historial</label>' +
        '<input class="control" id="bit-q" type="search" autocomplete="off" placeholder="Buscar un cambio" data-entrada="bit-buscar" value="' + e(vistaB.q) + '"></div>' +
      '<div class="co-filtros__fila">' +
        lista('quien', 'Persona', op('todas', 'Todas las personas', vistaB.quien === 'todas') + gente.map(function (id) { return op(id, nombre(id) + (id === yo() ? ' (usted)' : ''), vistaB.quien === id); }).join('')) +
        lista('tema', 'Tema', op('todo', 'Todos los temas', vistaB.tema === 'todo') + B.temas.filter(function (t) { return veoTema(t.id); }).map(function (t) { return op(t.id, t.t, vistaB.tema === t.id); }).join('')) +
        (sedes.length > 1 ? lista('sede', 'Sede', op('todas', 'Todas las sedes', vistaB.sede === 'todas') + sedes.map(function (s) { return op(s.id, 'Sede ' + s.nombre, vistaB.sede === s.id); }).join('')) : '') +
        lista('periodo', 'Fechas', B.periodos.map(function (p) { return op(p.id, p.t, vistaB.periodo === p.id); }).join('')) +
        '<button class="chip" aria-pressed="' + vistaB.delicado + '" data-accion="bit-delicado" aria-label="Ver solo lo delicado">' + C.ic('alert', 'ic-16') + 'Delicados</button>' +
      '</div>';
  }
  // El resumen y la lista se pintan aparte de los filtros: al escribir en el buscador, el cursor no se pierde
  function pintarBit() {
    var caja = document.getElementById('bit-lista'), res = document.getElementById('bit-resumen'), B = D.bitacora;
    if (!caja) return;
    var todos = hechosQueVeo(), periodo = todos.filter(enPeriodo), lista = periodo.filter(pasaFiltros), ver = lista.slice(0, vistaB.n || B.porPagina);
    var porPersona = {}, mas = null, delicados = periodo.filter(delicadoDe).length, per = periodoDef(vistaB.periodo);
    periodo.forEach(function (h) { porPersona[h.quien] = (porPersona[h.quien] || 0) + 1; if (!mas || porPersona[h.quien] > porPersona[mas]) mas = h.quien; });
    if (res) res.innerHTML =
      '<div class="cifra"><span class="rotulo">Cambios, ' + e(minus(per.t)) + '</span><b>' + C.numero(periodo.length) + '</b></div>' +
      '<div class="cifra"><span class="rotulo">Delicados</span><b>' + C.numero(delicados) + '</b>' +
        (delicados ? '<span class="estado aviso">' + C.ic('alert') + '<span>Conviene mirarlos</span></span>' : '<span class="suave chico">Nada que mirar</span>') + '</div>' +
      '<div class="cifra"><span class="rotulo">Quién cambió más</span><b class="co-cifra-texto">' + (mas ? e(nombre(mas)) : 'Nadie todavía') + '</b>' +
        (mas ? '<span class="suave chico">' + C.cuenta(porPersona[mas], 'cambio', 'cambios') + '</span>' : '') + '</div>';
    if (!lista.length) {
      var f = filtrado();
      caja.innerHTML = '<div class="tabla-caja">' + C.vacio({ icono: f ? 'search' : 'history', titulo: f ? 'No hay cambios con ese filtro' : 'No hubo cambios, ' + minus(per.t),
        texto: f ? 'Pruebe con otra persona, otro tema o más días.' : 'Cuando alguien cambie un precio, un stock a mano, una regla o un permiso, queda anotado aquí.',
        boton: f ? '<button class="btn btn-2" data-accion="bit-todo">Ver todo</button>' : vistaB.periodo !== 'todo' ? '<button class="btn btn-2" data-accion="bit-todo-el-tiempo">Ver todo lo guardado</button>' : '' }) + '</div>';
      return;
    }
    // Un bloque por día
    var dias = [], porDia = {};
    ver.forEach(function (h) { var k = C.diasHasta(h.fecha); if (!porDia[k]) { porDia[k] = []; dias.push(k); } porDia[k].push(h); });
    caja.innerHTML = dias.map(function (k) {
      var l = porDia[k], f = l[0].fecha, total = lista.filter(function (h) { return C.diasHasta(h.fecha) === k; }).length;
      return '<section class="co-dia" aria-label="' + e(C.fechaLarga(f)) + '"><h2 class="co-dia__titulo">' + (k === 0 ? 'Hoy' : k === -1 ? 'Ayer' : e(C.fechaLarga(f))) +
        (k >= -1 ? '<span class="suave">' + e(minus(C.fechaLarga(f))) + '</span>' : '') + '<span class="co-dia__cuenta suave chico">' + C.cuenta(total, 'cambio', 'cambios') + '</span></h2>' +
        '<div class="tabla-caja co-hechos">' + l.map(filaHecho).join('') + '</div></section>';
    }).join('') +
      '<div class="paginas co-paginas"><span>' + (ver.length < lista.length ? ver.length + ' de ' : '') + C.cuenta(lista.length, 'cambio', 'cambios') + '</span>' +
        (ver.length < lista.length ? '<button class="enlace chico" data-accion="bit-mas">Ver más</button>' : '') + '</div>';
  }

  C.ruta('bitacora', function () {
    var B = D.bitacora, todos = hechosQueVeo(), hoy = todos.filter(function (h) { return C.diasHasta(h.fecha) === 0; }), del = hoy.filter(delicadoDe).length;
    var temas = B.temas.filter(function (t) { return veoTema(t.id); }), parte = temas.length < B.temas.length || !todasLasSedes();
    var misSedes = D.sedes.filter(function (s) { return enMiSede(s.id); }).map(function (s) { return s.nombre; });
    if (vistaB.quien !== 'todas' && !C.miembro(vistaB.quien)) vistaB.quien = 'todas';
    if (vistaB.tema !== 'todo' && !veoTema(vistaB.tema)) vistaB.tema = 'todo';
    if (vistaB.sede !== 'todas' && !enMiSede(vistaB.sede)) vistaB.sede = 'todas';
    var html = '<div class="pagina">' +
      C.encabezado({ titulo: 'Historial de cambios',
        bajada: '<b>' + (hoy.length ? 'Hoy hubo ' + C.cuenta(hoy.length, 'cambio', 'cambios') + (del ? ' y ' + (del === 1 ? '1 es delicado' : del + ' son delicados') : '') + '.' : 'Hoy nadie cambió nada.') +
          '</b> Aquí queda quién cambió qué, cuándo y desde dónde. Solo se lee.',
        acciones: '<button class="btn btn-2" data-accion="bit-descargar">' + C.ic('download') + 'Descargar</button>' }) +
      (parte ? '<p class="aviso info">' + C.ic('eye', 'ic-16') + '<span>Usted ve los cambios de ' + e(enLista(temas.map(function (t) { return minus(t.t); }))) +
        (todasLasSedes() ? '' : ' de la sede ' + e(enLista(misSedes))) + '. Lo demás lo ve el dueño.' + PROPUESTA + '</span></p>' : '') +
      '<section class="cifras co-resumen" id="bit-resumen" aria-label="Resumen"></section>' +
      '<div class="co-filtros" id="bit-filtros" role="search">' + filtrosBit() + '</div>' +
      '<div class="bloque" id="bit-lista"></div>' +
      '<p class="suave chico">Cada cambio se guarda ' + B.guardaMeses + ' meses. Nadie puede borrarlo ni editarlo, tampoco el dueño.' + PROPUESTA + '</p>' +
      '</div>';
    C.pantalla({ titulo: 'Historial de cambios', activo: 'bitacora', html: html });
    pintarBit();
  });
  Object.assign(C.acciones, {
    'bit-buscar': function (el) { vistaB.q = el.value.trim(); vistaB.n = 0; pintarBit(); },
    'bit-filtro': function (el) { vistaB[el.dataset.campo] = el.value; vistaB.n = 0; pintarBit(); },
    'bit-delicado': function (el) { vistaB.delicado = !vistaB.delicado; vistaB.n = 0; el.setAttribute('aria-pressed', String(vistaB.delicado)); pintarBit(); },
    'bit-mas': function () { vistaB.n = (vistaB.n || D.bitacora.porPagina) + D.bitacora.porPagina; pintarBit(); },
    'bit-todo': function () {
      var periodo = vistaB.periodo;
      vistaB = nuevaVistaB(); vistaB.periodo = periodo;
      var f = document.getElementById('bit-filtros');
      if (f) f.innerHTML = filtrosBit();
      pintarBit();
    },
    'bit-todo-el-tiempo': function () {
      vistaB.periodo = 'todo'; vistaB.n = 0;
      var f = document.getElementById('bit-filtros');
      if (f) f.innerHTML = filtrosBit();
      pintarBit();
    },
    'bit-descargar': function () {
      var n = hechosQueVeo().filter(enPeriodo).filter(pasaFiltros).length;
      C.aviso('Descargamos ' + C.cuenta(n, 'cambio', 'cambios') + ' en una hoja de cálculo. En la maqueta no se baja ningún archivo.', { icono: 'download' });
    }
  });
})();

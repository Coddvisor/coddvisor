/* Coddvisor ERP, maqueta: ola 4, «Canales y abastecimiento».
   Los requerimientos de la ola 4 todavía no están escritos: esto dibuja la tabla de
   arquitectura/bases/07-primer-alcance.md para conversarla con los dueños. Lo que
   aquí se decide es una propuesta.
   Aquí viven: WhatsApp e Instagram (canales), la bandeja de pedidos, la tienda en
   línea, las ferias, la confección en talleres, la consignación y los traslados
   entre sedes. La importación y los pagos a proveedores viven en compras.js. */

(function () {
  'use strict';
  var C = window.C, D = window.MAQUETA, e = C.e;
  var DIA = 86400000, HORA = 3600000;

  /* ---------- Los datos de la ola 4 ----------
     En el sistema real salen de sus tablas, con vigencia. Lo que aquí es una decisión
     de negocio (plazos, costos, tasas, porcentajes) se marca «Propuesta» en la pantalla. */
  Object.assign(D, {
    // Por dónde llegan los pedidos. WhatsApp e Instagram se nombran solo para explicar cómo se usan.
    // «por»: cómo se lee en una frase («Llegó por la tienda en línea»). «entraSolo»: el pedido entra
    // sin que nadie lo anote, porque la tienda en línea es de Coddvisor. Coddvisor no lee los chats de
    // WhatsApp ni de Instagram: lo que piden por ahí lo anota una persona. Propuesta.
    // «cuenta»: conectar un canal es guardar el número o el usuario del negocio. «que»: cómo se llama
    // ese dato; «falta»: lo que dice la tarjeta mientras no está; «sirve»: para qué se usa.
    canalesPedido: [
      { id: 'whatsapp', nombre: 'WhatsApp', icono: 'whatsapp', por: 'WhatsApp',
        cuenta: { que: 'Número', rotulo: 'Número de WhatsApp de su negocio', telefono: true,
          falta: 'Guarde el número de su negocio: sus mensajes se abren en ese WhatsApp y usted los envía.',
          sirve: 'Con ese número se abre WhatsApp cuando usted comparte su catálogo o pide un pago.' } },
      { id: 'instagram', nombre: 'Instagram', icono: 'instagram', por: 'Instagram',
        cuenta: { que: 'Usuario', rotulo: 'Su usuario de Instagram',
          falta: 'Guarde su usuario: su catálogo lo muestra para que sus clientes le escriban por ahí.',
          sirve: 'Con ese usuario, su catálogo dice dónde escribirle. Los mensajes los pega usted en Instagram.' } },
      { id: 'tienda', nombre: 'Tienda en línea', icono: 'globe', por: 'la tienda en línea', entraSolo: true }
    ],
    // Los estados de un pedido, en orden. «aparte»: no es un paso, es un final.
    estadosPedido: [
      { id: 'nuevo', t: 'Nuevo', ic: 'inbox' },
      { id: 'separado', t: 'Separado', ic: 'package' },
      { id: 'pagado', t: 'Pagado', ic: 'circle-check' },
      { id: 'enviado', t: 'Enviado', ic: 'truck' },
      { id: 'entregado', t: 'Entregado', ic: 'package-check' },
      { id: 'cancelado', t: 'Cancelado', ic: 'ban', aparte: true }
    ],
    // Cuántas horas guarda la tienda una prenda separada que todavía no se paga. Propuesta.
    separarHoras: 48,
    // Por qué se cancela un pedido
    motivosCancelar: ['El cliente ya no lo quiere', 'No pagó a tiempo', 'No tenemos la talla o el color', 'Otro'],
    // Los mensajes que arma el sistema. {cliente}, {monto}, {yape}, {enlace} y {negocio} se llenan solos.
    // Son dos para pedir el pago: uno para Yape y otro para el enlace de pago. El negocio cambia los dos.
    plantillaPagoYape: 'Hola {cliente}, le saluda {negocio}. Su pedido suma {monto}. Puede pagar por Yape al {yape}. Apenas nos llegue, se lo preparamos.',
    plantillaPago: 'Hola {cliente}, le saluda {negocio}. Su pedido suma {monto}. Puede pagar por Yape al {yape} o con tarjeta en este enlace: {enlace}. Apenas nos llegue, se lo preparamos.',
    plantillaCatalogo: 'Hola, le saluda {negocio}. Vea nuestras prendas con precios y tallas aquí: {enlace}. Respóndanos por este chat para separar la suya.',
    // La dirección de la tienda en línea es de ejemplo: no existe en internet.
    tiendaDireccion: 'modakilla.ejemplo',
    // Cómo le pagan en la tienda en línea: el medio (de D.medios), su nombre y cómo se lee en una frase
    pagosTienda: [['yape', 'Yape', 'con Yape'], ['tarjeta', 'Tarjeta', 'con tarjeta']],
    // Con qué medio entra lo que el cliente paga por un enlace de pago
    medioEnlacePago: 'tarjeta',
    // Al marcar un pedido como enviado: cuándo llega y a qué hora se da por llegado. Propuesta.
    plazosEnvio: [[0, 'Hoy'], [1, 'Mañana'], [2, 'En 2 días'], [4, 'En 4 días']],
    horaLlegaEnvio: '19:00',
    // Solo en la maqueta: los casos de ejemplo del menú de prueba de «Pedidos». Con «recojo» lo recoge
    // en la sede; si no, va a «zona».
    pedidosDePrueba: [
      { nombre: 'Rocío Paredes', celular: '987 000 321', p: 'casaca-denim', msg: 'Hola, ¿la casaca denim {v} todavía hay? ¿Cuánto cuesta el envío a Comas?', zona: 'norte', direccion: 'Av. Túpac Amaru 000, Comas' },
      { nombre: 'Gabriela Núñez', celular: '987 000 654', p: 'vestido-floral', msg: 'Quiero el vestido floral {v}. Paso a recogerlo.', recojo: true }
    ],
    // Entrega a domicilio. El costo por zona es un dato que el negocio cambia; estos son de ejemplo.
    zonasEntrega: [
      { id: 'centro', nombre: 'Lima centro', d: 'Cercado, La Victoria, Breña y Lince', costo: 10, dias: 1 },
      { id: 'norte', nombre: 'Lima norte', d: 'Los Olivos, Comas, Independencia y San Martín de Porres', costo: 12, dias: 1 },
      { id: 'este', nombre: 'Lima este', d: 'Ate, Santa Anita y San Juan de Lurigancho', costo: 14, dias: 2 },
      { id: 'sur', nombre: 'Lima sur', d: 'Surco, Chorrillos y San Juan de Miraflores', costo: 15, dias: 2 },
      { id: 'provincias', nombre: 'Provincias', d: 'Por agencia de transporte: se recoge en su terminal', costo: 25, dias: 4 }
    ],
    // Los estados de un traslado entre sedes
    estadosTraslado: [
      { id: 'preparado', t: 'Preparado', ic: 'package', tono: 'neutro' },
      { id: 'camino', t: 'En camino', ic: 'truck', tono: 'aviso' },
      { id: 'recibido', t: 'Recibido', ic: 'circle-check', tono: 'ok' },
      { id: 'diferencia', t: 'Recibido con diferencia', ic: 'alert', tono: 'error' },
      { id: 'cancelado', t: 'Cancelado', ic: 'ban', tono: 'neutro' }
    ],
    // Quién recibe un traslado: quien tiene «permiso», o quien trabaja en el lugar que lo recibe y
    // tiene «oDeLaSede». Así la vendedora de una sede sin encargado también recibe. Propuesta.
    recibirTraslado: { permiso: 'trasladar', oDeLaSede: 'vender' },
    // Qué pasó con lo que faltó al recibir un traslado. «regla»: la regla de la tienda que dice si
    // esa opción pide la autorización de otra persona (EX-27: de fábrica no la pide). Dar mercadería
    // por perdida: propuesta.
    diferenciasTraslado: [
      { id: 'aparecio', t: 'Apareció después', d: 'Entra al stock de {a}' },
      { id: 'origen', t: 'Nunca salió', d: 'Vuelve al stock de {de}' },
      { id: 'perdida', t: 'Se perdió', d: 'Queda anotada como pérdida', regla: 'traslado-perdida' }
    ],
    // Lo que llegó de más (o en otra talla) ya entró al destino al recibir: al resolver la
    // diferencia se descuenta del origen, porque salió y no quedó anotado. Propuesta.
    sobraTraslado: { t: 'Llegó de más', d: 'Se descuenta del stock de {de}: salió y no quedó anotado', hecho: 'Lo que llegó de más se descontó del stock de {de}' },
    // Ferias: con cuánto efectivo se abre la caja de la feria y los gastos de siempre. Propuesta.
    feriaFondo: 100,
    gastosFeria: ['Alquiler del espacio', 'Movilidad', 'Bolsas y empaques', 'Comida del equipo', 'Otro'],
    // Consignación. «comisionTienda»: la parte que se queda la otra tienda cuando usted deja su
    // mercadería. «liquidarCadaDias»: cada cuánto se le paga a quien le dejó la suya. Propuesta.
    consignacion: { comisionTienda: 0.25, liquidarCadaDias: 15 },
    // Confección: en cuántos días se propone la entrega al hacer una orden a un taller. Propuesta.
    confeccionDias: 14,
    // Los proveedores del extranjero y los talleres de ejemplo. Los nombres son inventados.
    proveedoresOla4: [
      { id: 'oriente', nombre: 'Mercantil Oriente Textiles Ltd.', extranjero: true, pais: 'China', moneda: 'USD', contacto: 'Lin', celular: '+86 000 0000 0000', plazo: 30, vende: ['polera-capucha', 'casaca-denim'] },
      { id: 'brisa', nombre: 'Calçados Brisa Ltda.', extranjero: true, pais: 'Brasil', moneda: 'USD', contacto: 'Paula', celular: '+55 00 0000 0000', plazo: 30, vende: ['sandalia-cuero', 'zapatilla-urbana'] },
      { id: 'taller-sanjuan', nombre: 'Taller Manos de San Juan', taller: true, ruc: '10000000021', contacto: 'Hilda', celular: '987 100 021', distrito: 'San Juan de Lurigancho', plazo: 15, vende: ['polo-basico', 'blusa-lino'] },
      { id: 'taller-hilofino', nombre: 'Confecciones Hilo Fino E.I.R.L.', taller: true, ruc: '20000000022', contacto: 'Óscar', celular: '987 100 022', distrito: 'La Victoria', plazo: 15, vende: ['jean-slim', 'casaca-denim'] }
    ],
    // La importación. Las tasas son de ejemplo hasta que las confirme su agencia de aduana: por eso
    // van como propuesta. «base»: sobre qué se calcula cada una. «seDescuenta»: con los regímenes de
    // «descuentanIgv» no suma al costo, porque se descuenta del IGV de sus ventas. La tasa del IGV es
    // la misma de las ventas (D.igv): vive en un solo lugar.
    importacion: {
      moneda: 'USD', simbolo: 'US$', nombre: 'dólares', unidad: 'dólar',
      tipoCambio: 3.39,
      impuestos: [
        { id: 'arancel', t: 'Arancel', d: 'Un porcentaje de lo que vale la mercadería con flete y seguro', tasa: 0.06, base: ['cif'] },
        { id: 'igv', t: 'IGV de la importación', d: 'Lo cobra SUNAT en la aduana', tasa: D.igv, base: ['cif', 'arancel'], seDescuenta: true },
        { id: 'percepcion', t: 'Percepción', d: 'Un adelanto del IGV. Puede ser otra tasa según su caso', tasa: 0.035, base: ['cif', 'arancel', 'igv'], seDescuenta: true }
      ],
      descuentanIgv: ['Régimen Especial (RER)', 'Régimen MYPE Tributario', 'Régimen General'],
      // El flete, el seguro y los gastos se reparten entre las prendas según lo que costó cada una
      reparto: 'valor',
      gastos: ['Agencia de aduana', 'Almacén', 'Transporte a la tienda'],
      etapas: [
        { id: 'fabrica', t: 'En fábrica', ic: 'scissors' },
        // accion: el botón que la marca; hecho: lo que queda en el historial
        { id: 'camino', t: 'En camino', ic: 'ship', accion: 'Ya salió', hecho: 'Salió de la fábrica' },
        { id: 'aduana', t: 'En aduana', ic: 'landmark', accion: 'Ya está en aduana', hecho: 'Llegó a la aduana' },
        { id: 'llego', t: 'Llegó', ic: 'package-check' }
      ],
      adelantos: [0, 0.3, 0.5, 1]
    },
    // Pagos a proveedores: cómo se agrupan los vencimientos en el tiempo
    tramosPago: [
      { id: 'vencido', t: 'Ya venció' },
      { id: 'semana', t: 'Esta semana', dias: 7 },
      { id: 'mes', t: 'El resto del mes' },
      { id: 'proximo', t: 'El próximo mes' },
      { id: 'despues', t: 'Más adelante' }
    ]
  });

  /* Propuesta: no está en las olas 0 a 4. Se tomó de la referencia: cuánto puede esperar un pedido
     nuevo sin respuesta antes de ponerse en rojo en Pedidos y avisar en Inicio. Es una regla de la
     tienda: el dueño la cambia en Ajustes, Reglas de su tienda. */
  var REGLA_TOPE = 'pedido-sin-atender';
  (function (grupo, items) {
    var g = D.reglas.find(function (x) { return x.grupo === grupo; });
    if (!g) { g = { grupo: grupo, items: [] }; D.reglas.push(g); }
    items.forEach(function (it) { if (!g.items.some(function (y) { return y.id === it.id; })) g.items.push(it); });
  })('Pedidos', [{ id: REGLA_TOPE, t: 'Tiempo para responder un pedido nuevo', d: 'Si pasa sin respuesta, el pedido se pone en rojo en Pedidos y avisa en Inicio.',
    tipo: 'opcion', opciones: [[15, '15 minutos'], [30, '30 minutos'], [60, '1 hora'], [120, '2 horas']], fabrica: 30, propuesto: true,
    // La pantalla de la que depende: si su plan o su módulo no la tienen, la regla no hace falta
    ruta: 'pedidos' }]);

  /* EX-27 (9-dic-2026, a pedido de la fundadora): cancelar un pedido ya pagado y dar por perdidas las prendas de un
     traslado piden la autorización de otra persona solo si el dueño prende su regla en «Reglas de su tienda». De
     fábrica no se pide, como toda traba: queda igual a nombre de quien lo hizo. Quien ya tiene el permiso que pide la
     regla no le pide nada a nadie. Cada una sale solo si el plan trae su pantalla («ruta») */
  var PIN_O_NO = [['autorizar', 'Con el PIN del encargado', 'Con el visto bueno del encargado'], ['autorizar-reservado', 'Con el PIN del dueño', 'Con el visto bueno del dueño'], ['no', 'No se pide, queda anotado']];
  C.sumarReglas('Pedidos', [
    { id: 'cancelar-pagado', t: 'Cancelar un pedido que ya está pagado', d: 'Hay que devolverle el dinero al cliente. Si se pide, quien puede autorizarlo no pide nada.', tipo: 'opcion', fabrica: 'no', propuesto: true, ruta: 'pedidos', opciones: PIN_O_NO }
  ]);
  C.sumarReglas('Stock', [
    { id: 'traslado-perdida', t: 'Dar por perdidas las prendas de un traslado', d: 'Las que salieron de una sede y no llegaron a la otra.', tipo: 'opcion', fabrica: 'no', propuesto: true, ruta: 'traslados', opciones: PIN_O_NO }
  ]);
  // Lo que pide hoy una regla de estas a quien hace la acción: el permiso de quien la autoriza, o null si no pide nada
  // (la regla en «no», o quien la hace ya tiene ese permiso)
  function pideRegla(id) { var v = C.regla(id); return v && v !== 'no' && !C.yoPuedo(v) ? v : null; }

  /* ---------- Piezas que se repiten ---------- */
  function suma(l, fn) { return l.reduce(function (a, x, i) { return a + fn(x, i); }, 0); }
  function redondo(n) { return Math.round(n * 100) / 100; }
  var PROP = '<span class="etiqueta o4-prop">Propuesta</span>';
  function fila(ic, titulo, texto, extra, cls) {
    return '<div class="fila-ajuste' + (cls ? ' ' + cls : '') + '"><span class="tarea__ico">' + C.ic(ic) + '</span><span class="fila-ajuste__texto"><b>' + titulo + '</b>' +
      (texto ? '<span class="suave chico">' + texto + '</span>' : '') + '</span>' + (extra ? '<span class="fila-ajuste__fin">' + extra + '</span>' : '') + '</div>';
  }
  function cifra(r, v, sub, cls) {
    return '<div class="cifra"><span class="rotulo">' + r + '</span><b' + (cls ? ' class="' + cls + '"' : '') + '>' + v + '</b>' + (sub ? '<span class="suave chico">' + sub + '</span>' : '') + '</div>';
  }
  function prendasCant(cant) { return Object.keys(cant || {}).reduce(function (a, k) { return a + (+cant[k] || 0); }, 0); }
  function prendasLineas(ls) { return suma(ls || [], function (l) { return prendasCant(l.cant); }); }
  function hace(ms) {
    var m = Math.round((C.ahora() - ms) / 60000);
    if (m >= 0 && m < 60) return m < 1 ? 'recién' : 'hace ' + m + ' min';
    if (m >= 60 && C.diasHasta(ms) === 0) return 'hace ' + Math.round(m / 60) + ' h';
    return C.diaHora(ms).toLowerCase();
  }
  function quien(id) { return C.persona(id).corto; }
  function iso(ms) { var d = new Date(ms); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function deIso(s, hh) { var p = String(s).split('-'); return new Date(+p[0], +p[1] - 1, +p[2], hh || 12, 0).getTime(); }
  function avatares(ids) { return '<span class="o4-avatares">' + ids.map(function (id) { var p = C.persona(id); return '<span class="avatar" title="' + e(p.nombre) + '">' + e(p.iniciales) + '</span>'; }).join('') + '</span>'; }
  function listaY(n) { return n.length > 1 ? n.slice(0, -1).join(', ') + ' y ' + n[n.length - 1] : (n[0] || ''); }
  // Baja la primera letra para seguir una frase. Una sigla («IGV») se queda como está. Solo para
  // textos del sistema: lo que escribe la persona no se toca.
  function minus(t) { return /^[A-ZÁÉÍÓÚÑ]{2}/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1); }
  function variante(p, clave) { var t = C.etiquetaVariante(p, clave); return t ? t.split(', ').map(function (s) { return /^[A-Z0-9]+$/.test(s) ? s : s.toLowerCase(); }).join(', ') : ''; } // la talla conserva sus mayúsculas
  function nombreLinea(l) { var p = C.producto(l.p), v = variante(p, l.v); return p.nombre + (v ? ', ' + v : ''); }
  function mas(accion, id) { return '<button class="btn-ico btn-mas" data-accion="' + accion + '"' + (id ? ' data-id="' + e(id) + '"' : '') + ' aria-haspopup="menu" aria-label="Más acciones">' + C.ic('ellipsis') + '</button>'; }

  // Lo que se hace lleva su Deshacer: se guarda una foto de lo que cambia y se vuelve a ella
  function foto() {
    var E = C.E;
    return C.copia({ ola4: E.ola4, productos: E.productos, ajustes: E.ajustes, compras: E.compras, ventas: E.ventas, clientesNuevos: E.clientesNuevos, contadores: E.contadores, dinero: E.dinero });
  }
  function volver(f) {
    var E = C.E;
    Object.keys(f).forEach(function (k) { E[k] = C.copia(f[k]); });
    C.guardar(); C.cerrarTodo(); C.resolver();
  }
  function listo(texto, f, icono, ms) {
    C.guardar(); C.cerrarTodo(); C.resolver();
    C.aviso(texto, { icono: icono || 'circle-check', boton: 'Deshacer', ms: ms, fn: function () { volver(f); } });
  }
  function error(cont, texto) { cont.innerHTML = texto ? '<p class="campo__error" role="alert">' + C.ic('alert', 'ic-16') + '<span>' + texto + '</span></p>' : ''; }

  /* ---------- Los lugares donde hay stock: las sedes y las ferias abiertas ---------- */
  function esFeria(l) { return String(l).indexOf('feria-') === 0; }
  function feria(id) { return o4().ferias.find(function (f) { return f.id === id; }); }
  function nombreLugar(l) { if (esFeria(l)) { var f = feria(l.slice(6)); return f ? f.nombre : 'Feria'; } return C.sede(l).nombre; }
  // Las ferias son del plan que trae los canales: sin él no se ofrecen como destino. El traslado que ya sale de
  // una feria la conserva («incluir»), para que lo ya registrado se pueda terminar
  function hayFerias() { return !C.rutaSinPlan('ferias') && !C.moduloApagado('ferias'); }
  function lugaresStock(incluir) {
    return D.sedes.map(function (s) { return { id: s.id, nombre: 'Sede ' + s.nombre }; })
      .concat(o4().ferias.filter(function (f) { return ('feria-' + f.id) === incluir || (hayFerias() && !f.cerrada); }).map(function (f) { return { id: 'feria-' + f.id, nombre: f.nombre, feria: true }; }));
  }
  function stockEn(l, p, clave) {
    if (esFeria(l)) { var f = feria(l.slice(6)); return f ? ((f.stock[p.id] || {})[clave] || 0) : 0; }
    return C.stockVar(p, clave, l);
  }
  // Suma (o resta, si n es negativo) al stock de un lugar. En las sedes queda en los movimientos del producto.
  function mover(l, pid, clave, n, motivo) {
    if (!n) return;
    if (esFeria(l)) {
      var f = feria(l.slice(6)), s = f.stock[pid] = f.stock[pid] || {};
      s[clave] = (s[clave] || 0) + n;
      if (s[clave] <= 0) delete s[clave];
      if (!Object.keys(s).length) delete f.stock[pid];
      return;
    }
    var p = C.producto(pid);
    if (!p.stock[clave]) p.stock[clave] = {};
    p.stock[clave][l] = (p.stock[clave][l] || 0) + n;
    if (motivo) C.E.ajustes.push({ p: pid, v: clave, cant: n, motivo: motivo, fecha: C.ahora(), quien: C.E.sesion.persona, sede: l });
  }
  function puedeTrabajarEn(sede) { var m = C.miembro(C.E.sesion.persona); return !!m && (m.sedes === 'todas' || m.sedes.indexOf(sede) >= 0); }
  function verCostos() { return C.yoPuedo('ver-ganancia'); }
  // Quien no puede hacer algo lee qué permiso hace falta, con el nombre que tiene en «Su equipo»: nunca el de un rol
  function elPermiso(id) { var d = C.permisoDef(id); return 'el permiso «' + (d ? d.t : id) + '»'; }
  // Atender pedidos: anotar, separar, cobrar, enviar y cancelar. Quien no lo tiene ve la bandeja, sin botones
  function puedePedidos() { return C.yoPuedo('pedidos'); }
  // Pagar a un taller o lo vendido en consignación: el mismo permiso que en Pagos a proveedores (compras.js)
  function puedePagar() { return !!D.permisosPagos && C.yoPuedo(D.permisosPagos.pagar); }
  // Cuántas prendas de un producto están hoy en una feria que no ha terminado: para la caja y el
  // catálogo son un lugar más del stock. Sin «clave», todas sus tallas y colores.
  function enFerias(pid, clave) {
    return suma(o4().ferias.filter(function (f) { return !f.cerrada; }), function (f) {
      var s = f.stock[pid] || {};
      return clave == null ? prendasCant(s) : (s[clave] || 0);
    });
  }
  C.enFerias = function (pid, clave) { return C.E && C.E.ola4 ? enFerias(pid, clave) : 0; };

  // Un producto y su cuadrícula, con «hay n» debajo de cada casilla
  function matrizCon(p, valor, entrada, attrs, hay, palabra) {
    return C.matriz({ p: p, valor: valor, entrada: entrada, attrs: attrs, celda: function (k, v, etq, i, j) {
      var n = hay(k);
      return '<input class="celda-input' + (v ? ' lleno' : '') + '" inputmode="numeric" autocomplete="off" value="' + (v || '') + '" placeholder="0" aria-label="' + e(etq || p.nombre) + ', ' + (palabra || 'hay') + ' ' + n + '" data-entrada="' + entrada + '" data-clave="' + e(k) + '" data-f="' + (i || 0) + '" data-c="' + (j || 0) + '" ' + (attrs || '') + '>' +
        '<span class="o4-hay' + (n ? '' : ' cero') + '" aria-hidden="true">' + (palabra || 'hay') + ' ' + n + '</span>';
    } });
  }

  /* ---------- El estado de la ola 4: se siembra al cargar, con los demás datos ---------- */
  function o4() { asegurar(); return C.E.ola4; }
  C.ola4 = o4;
  function asegurar() {
    var E = C.E;
    if (!E || E.ola4) return;
    E.ola4 = sembrar(E);
    C.guardar();
  }
  var cargar0 = C.cargar;
  C.cargar = function () { var r = cargar0.apply(this, arguments); asegurar(); return r; };
  var reiniciar0 = C.reiniciar;
  C.reiniciar = function () { var antes = reiniciar0.apply(this, arguments); asegurar(); return antes; };

  function sembrar(E) {
    var x = { cuentas: {}, compartido: [], pedidos: [], ferias: [], traslados: [], ordenes: [], recibidas: [], dejadas: [], programados: [], constancias: [] };
    // Variantes que sí tienen stock en una sede, para que lo sembrado sea posible
    function conStock(pid, sede, min, cuantas, salvo) {
      var p = C.producto(pid);
      return C.variantes(p).filter(function (v) { return C.stockVar(p, v.clave, sede) >= min && (!salvo || salvo.indexOf(v.clave) < 0); }).slice(0, cuantas).map(function (v) { return v.clave; });
    }
    function entrega(a) {
      if (a.tipo === 'recojo') return { tipo: 'recojo', sede: a.sede };
      var z = D.zonasEntrega.find(function (y) { return y.id === a.zona; });
      return { tipo: 'domicilio', zona: a.zona, direccion: a.direccion, costo: z.costo, dias: z.dias };
    }

    /* Cuentas y catálogo */
    x.cuentas = { whatsapp: { conectada: true, dato: E.negocioDatos.telefono, desde: C.dia(-62, '10:00'), quien: 'rq' }, instagram: { conectada: false } };
    x.compartido = [
      { fecha: C.dia(-2, '19:05'), como: 'whatsapp', a: 'En sus estados de WhatsApp', quien: 'rq', productos: 9 },
      { fecha: C.dia(-9, '12:30'), como: 'enlace', a: 'Copió el enlace', quien: 'lc', productos: 11 }
    ];
    x.plantillaPago = D.plantillaPago;
    x.plantillaPagoYape = D.plantillaPagoYape;

    /* Pedidos por mensaje. Los tres nuevos llegaron hace «min» minutos, contados desde la hora de ahora:
       así el reloj de «Sin atender» se lee igual a cualquier hora (Propuesta: uno pasó el tope, otro no) */
    var zap = conStock('zapatilla-urbana', 'oli', 1, 1)[0] || '39|blanco';
    var blu = conStock('blusa-lino', 'gam', 2, 1)[0] || 'S|rosa';
    var bot = conStock('botin-chelsea', 'gam', 1, 1)[0] || '41|negro';
    var semillas = [
      { canal: 'whatsapp', cliente: 'carmen', an: 'dr', min: 12, msg: 'Hola, ¿tienen el jean slim {v}? Paso mañana a recogerlo.', l: [['jean-slim', '28|azul', 1]], ent: { tipo: 'recojo', sede: 'gam' } },
      { canal: 'instagram', nombre: 'Valeria Ríos', usuario: '@valeria.rios.ejemplo', celular: '987 000 777', an: 'lc', min: 45, msg: 'Me encanta el vestido floral, ¿hay {v}? Y las sandalias de cuero camel en 37. ¿Hacen envíos a Surco?', l: [['vestido-floral', 'M|beige', 1], ['sandalia-cuero', '37|camel', 1]], ent: { tipo: 'domicilio', zona: 'sur', direccion: 'Calle Los Cedros 000, Surco', sede: 'gam' } },
      { canal: 'whatsapp', cliente: 'milagros', an: 'lc', min: 110, msg: 'Quiero 3 polos básicos {v}, para regalar. ¿Me los mandan a Los Olivos?', l: [['polo-basico', 'M|negro', 3]], ent: { tipo: 'domicilio', zona: 'norte', direccion: 'Av. Los Alisos 000, Los Olivos', sede: 'oli' } },
      { canal: 'instagram', nombre: 'Andrea Salas', usuario: '@andrea.salas.ejemplo', celular: '987 000 888', an: 'lc', f: [-1, '17:40'], msg: 'Sepárenme la zapatilla urbana {v}, porfa. La recojo en Los Olivos.', l: [['zapatilla-urbana', zap, 1]], ent: { tipo: 'recojo', sede: 'oli' },
        estado: 'separado', sep: [-1, '18:10', 'lc'], pidio: [-1, '18:12', 'yape'] },
      { canal: 'whatsapp', cliente: 'juana', an: 'dr', f: [-3, '08:30'], msg: 'Buenos días, quiero 2 blusas de lino {v}. Les pago por Yape.', l: [['blusa-lino', blu, 2]], ent: { tipo: 'domicilio', zona: 'centro', direccion: 'Jr. Huánuco 000, La Victoria', sede: 'gam' },
        estado: 'separado', sep: [-3, '09:00', 'dr'] },
      { canal: 'whatsapp', cliente: 'luis', an: 'dr', f: [-1, '10:15'], msg: '¿Tienen el botín chelsea {v}? Lo quiero para el sábado.', l: [['botin-chelsea', bot, 1]], ent: { tipo: 'domicilio', zona: 'este', direccion: 'Av. Los Ruiseñores 000, Santa Anita', sede: 'gam' },
        estado: 'pagado', sep: [-1, '10:30', 'dr'], pidio: [-1, '10:31', 'enlace'], pago: { medio: D.medioEnlacePago, f: [-1, '12:02'] } }
    ];
    semillas.forEach(function (a) {
      var lineas = a.l.map(function (l) { var p = C.producto(l[0]); return { p: l[0], v: l[1], cant: l[2], precio: p.precio }; });
      var p0 = C.producto(a.l[0][0]), llego = a.min != null ? C.ahora() - a.min * 60000 : C.dia(a.f[0], a.f[1]);
      var pe = { id: '', canal: a.canal, cliente: a.cliente || null, nombre: a.nombre || null, usuario: a.usuario || null, celular: a.celular || null,
        fecha: llego, mensaje: a.msg.replace('{v}', variante(p0, a.l[0][1])), lineas: lineas, sede: a.ent.sede,
        entrega: entrega(a.ent), estado: a.estado || 'nuevo', separado: null, pidioPago: null, pago: null, venta: null, envio: null, entregado: null,
        historial: [llegoPor(a.canal, llego, a.an)] };
      if (a.sep) { pe.separado = { fecha: C.dia(a.sep[0], a.sep[1]), quien: a.sep[2] }; pe.historial.push({ fecha: pe.separado.fecha, texto: 'Separó las prendas en ' + C.sede(pe.sede).nombre, quien: a.sep[2] }); }
      if (a.pidio) { pe.pidioPago = { fecha: C.dia(a.pidio[0], a.pidio[1]), como: a.pidio[2] }; pe.historial.push({ fecha: pe.pidioPago.fecha, texto: a.pidio[2] === 'yape' ? 'Le pidió el pago por Yape' : 'Le envió el enlace de pago', quien: a.sep[2] }); }
      if (a.pago) { pe.pago = { medio: a.pago.medio, fecha: C.dia(a.pago.f[0], a.pago.f[1]), monto: suma(lineas, function (l) { return l.cant * l.precio; }) + (pe.entrega.costo || 0) }; pe.historial.push({ fecha: pe.pago.fecha, texto: 'Pagó ' + conMedio(a.pago.medio) + ', por el enlace', quien: null }); }
      x.pedidos.push(pe);
    });
    // Los que ya se volvieron venta: se arman desde ventas de ejemplo que sí existen
    var nombrados = ['carmen', 'milagros', 'luis', 'juana'];
    E.ventas.filter(function (v) {
      var n = C.diasHasta(v.fecha);
      return !v.anulada && n <= -1 && n >= -6 && nombrados.indexOf(v.cliente) >= 0 && !(v.devoluciones || []).length && v.cobros.length === 1 &&
        (v.cobros[0].medio === 'yape' || v.cobros[0].medio === 'plin') && C.porCobrar(v) === 0;
    }).slice(-3).reverse().forEach(function (v, i) {
      var c = i === 1 ? 'instagram' : 'whatsapp', p0 = C.producto(v.lineas[0].p);
      var ent = i === 0 ? entrega({ tipo: 'domicilio', zona: 'centro', direccion: 'Jr. Antonio Bazo 000, La Victoria' }) : entrega({ tipo: 'recojo', sede: v.sede });
      x.pedidos.push({ id: '', canal: c, cliente: v.cliente, nombre: null, usuario: null, celular: null, fecha: v.fecha - 2 * HORA,
        mensaje: 'Hola, ¿todavía tienen ' + p0.nombre.toLowerCase() + (v.lineas[0].v ? ', ' + variante(p0, v.lineas[0].v) : '') + '?',
        lineas: v.lineas.map(function (l) { return { p: l.p, v: l.v, cant: l.cant, precio: l.precio }; }), sede: v.sede,
        entrega: ent,
        estado: i === 0 ? 'enviado' : 'entregado', separado: { fecha: v.fecha - HORA, quien: v.vendedor }, pidioPago: { fecha: v.fecha - HORA, como: 'yape' },
        // El cliente pagó la venta y el envío juntos: el envío entra a «Cajas y su dinero» como un cobro aparte
        pago: { medio: v.cobros[0].medio, fecha: v.fecha, monto: redondo(C.totalVenta(v) + (ent.costo || 0)), operacion: v.cobros[0].operacion }, venta: v.id,
        envio: i === 0 ? { fecha: v.fecha + HORA, lleva: 'Motorizado de confianza', llega: C.dia(0, '18:00'), quien: v.vendedor } : null,
        entregado: i === 0 ? null : v.fecha + 3 * HORA,
        historial: [llegoPor(c, v.fecha - 2 * HORA, v.vendedor), { fecha: v.fecha, texto: 'Pasó a venta: ' + v.id, quien: v.vendedor }] });
    });
    x.pedidos.sort(function (a, b) { return a.fecha - b.fecha; });
    x.pedidos.forEach(function (p, i) { p.id = 'P-' + String(24 + i).padStart(4, '0'); });
    x.pedidos.reverse();
    x.sigPedido = 24 + x.pedidos.length;

    /* La tienda en línea: apagada, lista para activar */
    var pub = {};
    E.productos.forEach(function (p) { pub[p.id] = p.id !== 'correa-cuero'; });
    var recojoT = {}, pagosT = {};
    D.sedes.forEach(function (s) { recojoT[s.id] = true; });
    D.pagosTienda.forEach(function (m) { pagosT[m[0]] = true; });
    x.tienda = { activa: false, sede: D.sedes[0].id, publicados: pub, zonas: D.zonasEntrega.map(function (z) { return { id: z.id, costo: z.costo, activa: z.id !== 'provincias' }; }),
      recojo: recojoT, pagos: pagosT };

    /* Ferias: una que ya terminó, una en curso y una por empezar */
    var f1 = { id: 'f1', nombre: 'Feria de Emprendedores de Noviembre', lugar: 'Losa deportiva Las Palmeras, San Juan de Lurigancho', desde: C.dia(-22, '09:00'), hasta: C.dia(-19, '21:00'), atienden: ['lc'], sede: 'gam',
      stock: {}, ventas: [], caja: { fondo: D.feriaFondo, abierta: null, quien: 'lc', gastos: [], cierres: [] }, cerrada: C.dia(-19, '21:30'), creada: C.dia(-30, '11:00'), quien: 'rq' };
    var f2 = { id: 'f2', nombre: 'Feria Navideña de Emprendedores', lugar: 'Parque Los Jazmines, Los Olivos', desde: C.dia(-1, '10:00'), hasta: C.dia(19, '21:00'), atienden: ['lc'], sede: 'oli',
      stock: {}, ventas: [], caja: { fondo: 80, abierta: C.dia(0, '09:50'), quien: 'lc', gastos: [], cierres: [] }, cerrada: null, creada: C.dia(-8, '16:00'), quien: 'rq' };
    var f3 = { id: 'f3', nombre: 'Feria de Año Nuevo', lugar: 'Plaza Las Begonias, La Victoria', desde: C.dia(23, '10:00'), hasta: C.dia(26, '20:00'), atienden: ['dr', 'lc'], sede: 'gam',
      stock: {}, ventas: [], caja: { fondo: D.feriaFondo, abierta: null, quien: 'dr', gastos: [], cierres: [] }, cerrada: null, creada: C.dia(-1, '18:30'), quien: 'rq' };
    x.ferias = [f1, f2, f3];
    var lleva1 = [['polo-basico', { 'M|negro': 6, 'L|negro': 6, 'M|blanco': 6, 'L|blanco': 4 }], ['polera-capucha', { 'M|gris': 4, 'L|gris': 4, 'M|negro': 3 }], ['gorra-bordada', { 'negro': 6, 'beige': 6 }], ['medias-pack', { 'blanco': 10, 'negro': 10 }]];
    var lleva2 = [['vestido-floral', { 'S|beige': 2, 'M|beige': 3, 'S|vino': 2, 'M|vino': 2 }], ['blusa-lino', { 'S|blanco': 3, 'M|blanco': 3, 'S|rosa': 2, 'M|rosa': 2 }], ['gorra-bordada', { 'negro': 5, 'beige': 5 }], ['medias-pack', { 'blanco': 8, 'negro': 8 }], ['sandalia-cuero', { '36|camel': 1, '37|camel': 2, '38|camel': 2 }]];
    function vender(f, lista) {
      lista.forEach(function (a) {
        var lineas = a[2].map(function (l) { var p = C.producto(l[0]); return { p: l[0], v: l[1], cant: l[2], precio: p.precio, costo: p.costo }; });
        f.ventas.push({ fecha: C.dia(a[0], a[1]), lineas: lineas, medio: a[3], monto: suma(lineas, function (l) { return l.cant * l.precio; }), quien: a[4] || 'lc' });
      });
    }
    vender(f1, [
      [-22, '11:00', [['polo-basico', 'M|negro', 2]], 'efectivo'], [-22, '13:30', [['medias-pack', 'blanco', 3], ['gorra-bordada', 'negro', 1]], 'yape'],
      [-22, '16:45', [['polera-capucha', 'M|gris', 1]], 'tarjeta'], [-21, '10:30', [['polo-basico', 'L|negro', 2], ['polo-basico', 'M|blanco', 1]], 'efectivo'],
      [-21, '12:10', [['gorra-bordada', 'beige', 2]], 'yape'], [-21, '15:00', [['medias-pack', 'negro', 4]], 'efectivo'],
      [-21, '18:20', [['polera-capucha', 'L|gris', 1], ['polera-capucha', 'M|negro', 1]], 'yape'], [-20, '11:40', [['polo-basico', 'M|blanco', 3]], 'plin'],
      [-20, '14:15', [['medias-pack', 'blanco', 2], ['medias-pack', 'negro', 2]], 'efectivo'], [-20, '17:05', [['gorra-bordada', 'negro', 2], ['gorra-bordada', 'beige', 1]], 'yape'],
      [-19, '12:30', [['polo-basico', 'M|negro', 2], ['polo-basico', 'L|blanco', 1]], 'efectivo'], [-19, '16:50', [['polera-capucha', 'M|gris', 1]], 'tarjeta']
    ]);
    vender(f2, [
      [-1, '11:20', [['medias-pack', 'blanco', 2]], 'efectivo'], [-1, '12:45', [['vestido-floral', 'M|beige', 1]], 'yape'],
      [-1, '15:10', [['blusa-lino', 'S|rosa', 1], ['gorra-bordada', 'beige', 1]], 'yape'], [-1, '17:30', [['sandalia-cuero', '37|camel', 1]], 'tarjeta'],
      [-1, '18:55', [['medias-pack', 'negro', 3]], 'efectivo'], [0, '10:40', [['gorra-bordada', 'negro', 1]], 'efectivo'],
      [0, '11:55', [['vestido-floral', 'S|vino', 1], ['blusa-lino', 'M|blanco', 1]], 'yape'], [0, '13:20', [['medias-pack', 'blanco', 1], ['gorra-bordada', 'beige', 2]], 'efectivo'],
      [0, '14:35', [['blusa-lino', 'S|blanco', 1]], 'plin']
    ]);
    f1.caja.gastos = [{ fecha: C.dia(-23, '17:00'), cat: 'Alquiler del espacio', monto: 250, nota: 'Los cuatro días', quien: 'rq', caja: false },
      { fecha: C.dia(-22, '08:40'), cat: 'Movilidad', monto: 30, nota: 'Taxi con la mercadería', quien: 'lc', caja: true }];
    f2.caja.gastos = [{ fecha: C.dia(-2, '16:00'), cat: 'Alquiler del espacio', monto: 300, nota: 'Las tres semanas', quien: 'rq', caja: false },
      { fecha: C.dia(0, '12:00'), cat: 'Bolsas y empaques', monto: 12, nota: '', quien: 'lc', caja: true }];
    // Los cierres de caja de los días que ya pasaron
    [f1, f2].forEach(function (f) {
      var dias = {};
      f.ventas.forEach(function (v) { var d = C.diasHasta(v.fecha); if (d < 0) dias[d] = (dias[d] || 0) + (v.medio === 'efectivo' ? v.monto : 0); });
      f.caja.gastos.forEach(function (g) { var d = C.diasHasta(g.fecha); if (g.caja && d < 0 && dias[d] != null) dias[d] -= g.monto; });
      Object.keys(dias).sort(function (a, b) { return a - b; }).forEach(function (d) {
        var esp = redondo(f.caja.fondo + dias[d]);
        f.caja.cierres.push({ fecha: C.dia(+d, '20:15'), esperado: esp, contado: +d === -21 ? esp - 2 : esp, quien: f.atienden[0], nota: +d === -21 ? 'Faltaron S/ 2 en monedas' : '' });
      });
    });

    /* Traslados entre sedes y a las ferias */
    var T = [];
    function tras(n, de, a, estado, lineas, prep, env, rec, extra) {
      var t = Object.assign({ id: 'T-' + String(n).padStart(4, '0'), de: de, a: a, estado: estado, lineas: lineas.map(function (l) { return { p: l[0], cant: l[1] }; }), recibido: null,
        preparo: { fecha: C.dia(prep[0], prep[1]), quien: prep[2] }, envio: env ? { fecha: C.dia(env[0], env[1]), quien: env[2], lleva: env[3] || '' } : null,
        recibio: rec ? { fecha: C.dia(rec[0], rec[1]), quien: rec[2] } : null, motivo: '', guia: null, resuelto: null }, extra || {});
      T.push(t);
      return t;
    }
    var sobra1 = lleva1.map(function (l) {
      var c = C.copia(l[1]);
      f1.ventas.forEach(function (v) { v.lineas.forEach(function (y) { if (y.p === l[0] && c[y.v] != null) c[y.v] -= y.cant; }); });
      Object.keys(c).forEach(function (k) { if (c[k] <= 0) delete c[k]; });
      return [l[0], c];
    }).filter(function (l) { return prendasCant(l[1]); });
    // Cómo viajó cada traslado de ejemplo, igual que dice su guía. «conGuia»: salió con guía de remisión;
    // la guía la crea emitir.js con estas prendas y deja su número en «guia». «transporte»: con un
    // transportista («tercero») o en el vehículo de la tienda.
    var carga = (D.transportistas || [])[0], chofer = D.guiasEjemplo ? C.persona(D.guiasEjemplo.conductor).corto : '';
    var conCarga = carga ? 'Con ' + carga.nombre : 'Con un transportista', enAuto = 'En el auto de la tienda' + (chofer ? ', maneja ' + chofer : '');
    var viaja = function (motivo, tercero) { return { motivo: motivo, conGuia: true, transporte: tercero ? 'tercero' : 'propio' }; };
    tras(10, 'gam', 'feria-f1', 'recibido', lleva1, [-23, '18:00', 'dr'], [-22, '08:30', 'lc', conCarga], [-22, '09:10', 'lc'], viaja('Llevar a la feria', true));
    tras(11, 'feria-f1', 'gam', 'recibido', sobra1, [-19, '20:40', 'lc'], [-19, '21:00', 'lc', conCarga], [-19, '21:50', 'dr'], viaja('Regresar lo que sobró de la feria', true));
    var mover1 = conStock('polera-capucha', 'oli', 2, 1);
    tras(12, 'oli', 'gam', 'recibido', [['casaca-denim', { 'S|azul': 1, 'M|celeste': 1 }]].concat(mover1.length ? [['polera-capucha', (function () { var o = {}; o[mover1[0]] = 2; return o; })()]] : []),
      [-6, '10:00', 'lc'], [-6, '15:00', 'lc', enAuto], [-6, '17:30', 'dr'], viaja('Una clienta la pidió en Gamarra'));
    var t13 = tras(13, 'gam', 'oli', 'diferencia', [['polo-basico', { 'M|negro': 6, 'S|blanco': 3 }], ['jean-slim', { '30|azul': 2 }]], [-3, '09:30', 'dr'], [-3, '11:00', 'dr', enAuto], [-3, '12:20', 'lc'], viaja('Reponer tallas que se acaban'));
    t13.recibido = [{ 'M|negro': 5, 'S|blanco': 3 }, { '30|azul': 2 }];
    tras(14, 'oli', 'feria-f2', 'recibido', lleva2, [-2, '17:00', 'lc'], [-1, '09:00', 'lc', enAuto], [-1, '09:40', 'lc'], viaja('Llevar a la feria'));
    var z1 = conStock('zapatilla-urbana', 'gam', 2, 2), c1 = conStock('casaca-denim', 'gam', 1, 1);
    var l15 = [];
    if (z1.length) { var oz = {}; z1.forEach(function (k) { oz[k] = 2; }); l15.push(['zapatilla-urbana', oz]); }
    if (c1.length) { var oc = {}; oc[c1[0]] = 1; l15.push(['casaca-denim', oc]); }
    if (!l15.length) l15.push(['medias-pack', { 'negro': 2 }]);
    tras(15, 'gam', 'oli', 'camino', l15, [0, '10:40', 'dr'], [0, '12:30', 'dr', enAuto], null, viaja('Una clienta de Los Olivos lo pidió'));
    var p16 = conStock('polo-basico', 'gam', 4, 2, ['M|negro', 'L|negro']), j16 = conStock('jean-slim', 'gam', 2, 1, ['28|negro']);
    var l16 = [];
    if (p16.length) { var op = {}; p16.forEach(function (k) { op[k] = 3; }); l16.push(['polo-basico', op]); }
    if (j16.length) { var oj = {}; oj[j16[0]] = 2; l16.push(['jean-slim', oj]); }
    if (!l16.length) l16.push(['medias-pack', { 'blanco': 2 }]);
    tras(16, 'gam', 'oli', 'preparado', l16, [0, '10:15', 'dr'], null, null, { motivo: 'Reponer tallas que se acaban' });
    x.traslados = T.reverse();
    x.sigTraslado = 17;
    // El stock que queda en cada feria: lo que llevó, menos lo vendido y lo que regresó
    [f1, f2].forEach(function (f) {
      var lugar = 'feria-' + f.id;
      x.traslados.forEach(function (t) {
        if (t.estado !== 'recibido' && t.estado !== 'diferencia') return;
        var signo = t.a === lugar ? 1 : t.de === lugar ? -1 : 0;
        if (!signo) return;
        t.lineas.forEach(function (l, i) { var cant = t.recibido && signo > 0 ? t.recibido[i] : l.cant; Object.keys(cant).forEach(function (k) { var s = f.stock[l.p] = f.stock[l.p] || {}; s[k] = (s[k] || 0) + signo * cant[k]; }); });
      });
      f.ventas.forEach(function (v) { v.lineas.forEach(function (l) { var s = f.stock[l.p] = f.stock[l.p] || {}; s[l.v] = (s[l.v] || 0) - l.cant; }); });
      Object.keys(f.stock).forEach(function (pid) { Object.keys(f.stock[pid]).forEach(function (k) { if (f.stock[pid][k] <= 0) delete f.stock[pid][k]; }); if (!Object.keys(f.stock[pid]).length) delete f.stock[pid]; });
    });

    /* Confección: órdenes a talleres */
    x.ordenes = [
      { id: 'OC-0008', taller: 'taller-sanjuan', p: 'blusa-lino', cant: { 'S|blanco': 10, 'M|blanco': 10, 'L|blanco': 5, 'S|rosa': 10, 'M|rosa': 10, 'L|rosa': 5 }, precio: 6.5, fecha: C.dia(-48, '10:00'), entrega: C.dia(-30), sede: 'gam',
        insumos: [{ t: 'Tela de lino blanco', cant: '28 metros', costo: 532, fecha: C.dia(-48, '10:30') }, { t: 'Tela de lino rosa', cant: '28 metros', costo: 532, fecha: C.dia(-48, '10:30') }, { t: 'Botones, hilos y etiquetas', cant: '', costo: 96, fecha: C.dia(-48, '10:30') }],
        entregas: [{ fecha: C.dia(-36, '16:00'), cant: { 'S|blanco': 10, 'M|blanco': 10, 'S|rosa': 10, 'M|rosa': 10 }, quien: 'dr', sede: 'gam' }, { fecha: C.dia(-31, '11:00'), cant: { 'L|blanco': 5, 'L|rosa': 5 }, quien: 'dr', sede: 'gam' }],
        pagos: [{ fecha: C.dia(-48, '10:40'), monto: 150, medio: 'efectivo', desde: 'caja-gam', quien: 'rq' }, { fecha: C.dia(-29, '12:00'), monto: 240, medio: 'yape', desde: 'yape', quien: 'rq' }], cerrada: C.dia(-29, '12:05'), quien: 'rq' },
      { id: 'OC-0009', taller: 'taller-sanjuan', p: 'polo-basico', cant: { 'S|negro': 20, 'M|negro': 40, 'L|negro': 40, 'XL|negro': 20, 'S|blanco': 20, 'M|blanco': 40, 'L|blanco': 40, 'XL|blanco': 20 }, precio: 3.8, fecha: C.dia(-14, '09:30'), entrega: C.dia(5), sede: 'gam',
        insumos: [{ t: 'Tela jersey de algodón negro', cant: '36 kilos', costo: 864, fecha: C.dia(-14, '09:40') }, { t: 'Tela jersey de algodón blanco', cant: '36 kilos', costo: 864, fecha: C.dia(-14, '09:40') }, { t: 'Hilos, etiquetas y bolsas', cant: '', costo: 132, fecha: C.dia(-13, '15:00') }],
        entregas: [{ fecha: C.dia(-6, '16:30'), cant: { 'S|negro': 10, 'M|negro': 20, 'L|negro': 20, 'XL|negro': 10, 'M|blanco': 20, 'L|blanco': 16 }, quien: 'dr', sede: 'gam' }],
        pagos: [{ fecha: C.dia(-14, '09:50'), monto: 300, medio: 'transferencia', desde: 'banco', quien: 'rq' }], cerrada: null, quien: 'rq' },
      { id: 'OC-0010', taller: 'taller-hilofino', p: 'jean-slim', cant: { '26|azul': 10, '28|azul': 20, '30|azul': 20, '32|azul': 10, '28|negro': 15, '30|negro': 15 }, precio: 9.5, fecha: C.dia(-4, '11:00'), entrega: C.dia(12), sede: 'gam',
        insumos: [{ t: 'Tela denim azul', cant: '90 metros', costo: 1260, fecha: C.dia(-4, '11:20') }, { t: 'Tela denim negro', cant: '45 metros', costo: 630, fecha: C.dia(-4, '11:20') }, { t: 'Cierres, botones y etiquetas', cant: '', costo: 270, fecha: C.dia(-4, '11:20') }],
        entregas: [], pagos: [], cerrada: null, quien: 'rq' }
    ];
    x.ordenes.forEach(function (o) {
      o.historial = [{ fecha: o.fecha, texto: 'Hizo la orden', quien: o.quien }];
      o.entregas.forEach(function (y) { o.historial.push({ fecha: y.fecha, texto: 'El taller entregó ' + C.prendas(prendasCant(y.cant)), quien: y.quien }); });
    });
    x.sigOrden = 11;

    /* Consignación */
    // Lo que queda de una consignación recibida está en el stock de su sede: lo sembrado no dice
    // que queda más de lo que hay. Cada fila: producto, variante, le dejaron, vendió, le paga por cada una.
    x.recibidas = [{ id: 'CR-0001', prov: 'soldeoro', desde: C.dia(-21, '11:00'), sede: 'gam', quien: 'rq', cerrada: null,
      lineas: [['gorra-bordada', 'negro', 12, 7, 12], ['gorra-bordada', 'beige', 12, 9, 12], ['correa-cuero', '', 10, 4, 15]].map(function (l) {
        var hay = Math.max(0, C.stockVar(C.producto(l[0]), l[1], 'gam'));
        return { p: l[0], v: l[1], recibidas: l[3] + Math.min(l[2] - l[3], hay), vendidas: l[3], devueltas: 0, costo: l[4] };
      }),
      liquidaciones: [{ fecha: C.dia(-7, '12:00'), cant: [3, 3, 2], monto: 102, desde: 'yape', medio: 'yape', quien: 'rq' }] }];
    var com = D.consignacion.comisionTienda;
    function precioDeja(pid) { return redondo(C.producto(pid).precio * (1 - com)); }
    var d1 = { id: 'CD-0001', cliente: 'ayni', desde: C.dia(-18, '15:00'), sede: 'gam', quien: 'rq', comision: com, cerrada: null,
      lineas: [['vestido-floral', 'S|beige', 3, 2], ['vestido-floral', 'M|vino', 3, 1], ['blusa-lino', 'S|blanco', 4, 3], ['blusa-lino', 'M|rosa', 4, 2], ['casaca-denim', 'M|celeste', 2, 0]].map(function (l) {
        return { p: l[0], v: l[1], dejadas: l[2], vendidas: l[3], recogidas: 0, precio: precioDeja(l[0]) }; }),
      reportes: [{ fecha: C.dia(-8, '17:00'), texto: 'Vendieron 2 vestidos y 2 blusas', quien: 'rq' }, { fecha: C.dia(-1, '18:30'), texto: 'Vendieron 1 vestido y 3 blusas', quien: 'rq' }], cobros: [] };
    d1.cobros.push({ fecha: C.dia(-8, '17:10'), monto: redondo(2 * precioDeja('vestido-floral') + 2 * precioDeja('blusa-lino')), medio: 'transferencia', lugar: 'banco', quien: 'rq' });
    var d2 = { id: 'CD-0002', cliente: 'ramirez', desde: C.dia(-5, '10:00'), sede: 'gam', quien: 'rq', comision: com, cerrada: null,
      lineas: [['polera-capucha', 'L|gris', 4, 0], ['polera-capucha', 'M|olivo', 4, 0]].map(function (l) { return { p: l[0], v: l[1], dejadas: l[2], vendidas: l[3], recogidas: 0, precio: precioDeja(l[0]) }; }),
      reportes: [], cobros: [] };
    x.dejadas = [d1, d2];
    x.sigConsigna = 3;

    /* Compras de la ola 4: una importación y una compra en cuotas */
    var imp = { id: 'i1', prov: 'oriente', comp: 'Factura comercial', serie: 'MO-2611-087', fecha: C.dia(-18, '09:00'), importada: true, moneda: 'USD', tc: D.importacion.tipoCambio,
      lineas: [{ p: 'polera-capucha', cant: { 'S|gris': 30, 'M|gris': 60, 'L|gris': 60, 'XL|gris': 30, 'S|olivo': 20, 'M|olivo': 40, 'L|olivo': 40, 'XL|olivo': 20 }, fob: 4.8 },
               { p: 'casaca-denim', cant: { 'S|azul': 20, 'M|azul': 30, 'L|azul': 30, 'XL|azul': 10, 'M|celeste': 15, 'L|celeste': 15 }, fob: 11 }],
      flete: 520, seguro: 40, gastos: [{ t: 'Agencia de aduana', monto: 650 }, { t: 'Almacén', monto: 230 }, { t: 'Transporte a la tienda', monto: 320 }],
      etapa: 'aduana', pasos: { fabrica: C.dia(-18, '09:00'), camino: C.dia(-9, '16:00'), aduana: C.dia(-1, '11:30') }, llega: C.dia(5, '10:00'), ingreso: 'pendiente', sede: 'gam', pagos: [], credito: 0,
      historial: [{ fecha: C.dia(-18, '09:00'), texto: 'Registró la importación', quien: 'rq' }, { fecha: C.dia(-9, '16:00'), texto: 'Salió del puerto de origen', quien: 'rq' }, { fecha: C.dia(-1, '11:30'), texto: 'Llegó a la aduana del Callao', quien: 'rq' }] };
    imp.lineas.forEach(function (l) { l.costo = redondo(l.fob * imp.tc); });
    var fobS = redondo(suma(imp.lineas, function (l) { return prendasCant(l.cant) * l.costo; }));
    var adelanto = redondo(fobS * 0.3);
    imp.cuotas = [{ t: 'Adelanto', monto: adelanto, vence: C.dia(-18, '23:59') }, { t: 'Saldo', monto: redondo(fobS - adelanto), vence: C.dia(3, '23:59') }];
    imp.vence = imp.cuotas[1].vence;
    imp.pagos.push({ medio: 'transferencia', monto: adelanto, fecha: C.dia(-18, '10:00'), desde: 'banco', constancia: 'CP-0001' });
    imp.historial.splice(1, 0, { fecha: C.dia(-18, '10:00'), texto: 'Pagó el adelanto: ' + C.soles(adelanto), quien: 'rq' });
    imp.cargos = [
      { id: 'flete', t: 'Flete y seguro', monto: redondo((imp.flete + imp.seguro) * imp.tc), vence: C.dia(-9, '23:59'), a: 'Agente de carga', pagado: { fecha: C.dia(-9, '15:00'), desde: 'banco', medio: 'transferencia', constancia: 'CP-0002', quien: 'rq' } },
      { id: 'impuestos', t: 'Impuestos de aduana', monto: 0, vence: C.dia(3, '23:59'), a: 'SUNAT, por su agencia de aduana', pagado: null }
    ].concat(imp.gastos.map(function (g, i) { return { id: 'g' + i, t: g.t, monto: g.monto, vence: C.dia(5, '23:59'), a: g.t, pagado: null }; }));
    var cuotas = { id: 'c' + E.siguienteCompra++, prov: 'norte', comp: 'Factura', serie: 'F002-004601', fecha: C.dia(0, '09:40'), credito: 45, ingreso: 'hecho', sede: 'gam', llega: null, pagos: [],
      lineas: [{ p: 'zapatilla-urbana', cant: { '38|negro': 4, '39|negro': 4, '40|negro': 6, '41|negro': 6, '42|negro': 4, '38|blanco': 4, '39|blanco': 4 }, costo: 78 },
               { p: 'botin-chelsea', cant: { '39|marron': 2, '40|marron': 3, '41|marron': 3, '42|marron': 2 }, costo: 92 }],
      historial: [{ fecha: C.dia(0, '09:40'), texto: 'Registrada', quien: 'rq' }, { fecha: C.dia(0, '09:41'), texto: 'En 3 cuotas: a 15, 30 y 45 días', quien: 'rq' }, { fecha: C.dia(0, '09:42'), texto: 'Ingresó al stock de Gamarra', quien: 'rq' }] };
    // La compra en cuotas solo usa variantes que existen en el catálogo
    cuotas.lineas.forEach(function (l) { var ks = C.variantes(C.producto(l.p)).map(function (v) { return v.clave; }); Object.keys(l.cant).forEach(function (k) { if (ks.indexOf(k) < 0) delete l.cant[k]; }); });
    cuotas.lineas = cuotas.lineas.filter(function (l) { return prendasCant(l.cant); });
    var tc = suma(cuotas.lineas, function (l) { return prendasCant(l.cant) * l.costo; }), q = redondo(tc / 3);
    cuotas.cuotas = [15, 30, 45].map(function (d, i) { return { t: 'Cuota ' + (i + 1) + ' de 3', monto: i < 2 ? q : redondo(tc - 2 * q), vence: C.dia(d, '23:59') }; });
    cuotas.vence = cuotas.cuotas[0].vence;
    E.compras.push(imp, cuotas);
    E.compras.sort(function (a, b) { return b.fecha - a.fecha; });
    x.sigImportacion = 2;

    /* Pagos: uno programado y las constancias de lo pagado */
    x.programados = [{ id: 'PP-0001', claves: ['compra:' + cuotas.id + ':0'], fecha: C.dia(14, '10:00'), desde: 'banco', medio: 'transferencia', quien: 'rq', creado: C.dia(0, '09:45'), estado: 'activo' }];
    x.sigProgramado = 2;
    var pagada = E.compras.find(function (c) { return c.serie === 'F002-004398'; });
    x.constancias = [
      { id: 'CP-0001', fecha: C.dia(-18, '10:00'), quien: 'rq', desde: 'banco', medio: 'transferencia', items: [{ nombre: 'Mercantil Oriente Textiles Ltd.', ref: 'MO-2611-087, adelanto', monto: adelanto }] },
      { id: 'CP-0002', fecha: C.dia(-9, '15:00'), quien: 'rq', desde: 'banco', medio: 'transferencia', items: [{ nombre: 'Agente de carga', ref: 'MO-2611-087, flete y seguro', monto: imp.cargos[0].monto }] }
    ];
    if (pagada) x.constancias.push({ id: 'CP-0003', fecha: pagada.pagos[0] ? pagada.pagos[0].fecha : C.dia(-10, '11:00'), quien: 'rq', desde: 'banco', medio: 'transferencia',
      items: [{ nombre: C.proveedor(pagada.prov).nombre, ref: pagada.serie, monto: C.totalCompra(pagada) }] });
    x.constancias.sort(function (a, b) { return b.fecha - a.fecha; });
    x.sigConstancia = 4;
    return x;
  }

  /* ---------- Cuentas de la ola 4 que usan otras pantallas ---------- */
  function canal(id) { return D.canalesPedido.find(function (c) { return c.id === id; }) || D.canalesPedido[0]; }
  function canalHTML(id, cls) { var c = canal(id); return '<span class="o4-canal' + (cls ? ' ' + cls : '') + '">' + C.ic(c.icono, 'ic-16') + '<span>' + e(c.nombre) + '</span></span>'; }
  function porCanal(id) { var c = canal(id); return c.por || c.nombre; }
  // La primera línea del historial de un pedido. El de la tienda en línea entra solo; el que piden
  // por mensaje lo anota una persona, y queda a su nombre.
  function llegoPor(id, fecha, quien) {
    return canal(id).entraSolo ? { fecha: fecha, texto: 'Llegó por ' + porCanal(id), quien: null } : { fecha: fecha, texto: 'Anotó el pedido. Llegó por ' + porCanal(id), quien: quien || null };
  }
  // Un medio de pago dentro de una frase: «con Yape», «con tarjeta»
  function conMedio(id) { var m = D.pagosTienda.find(function (y) { return y[0] === id; }); return m ? m[2] : 'con ' + C.medio(id).nombre.toLowerCase(); }
  // Lo que un taller ya entregó y lo que usted le debe por la confección
  function entregadas(o) { var r = {}; o.entregas.forEach(function (y) { Object.keys(y.cant).forEach(function (k) { r[k] = (r[k] || 0) + y.cant[k]; }); }); return r; }
  function faltanOrden(o) { var r = {}, h = entregadas(o); Object.keys(o.cant).forEach(function (k) { var f = o.cant[k] - (h[k] || 0); if (f > 0) r[k] = f; }); return r; }
  function deudaOrden(o) { return Math.max(0, redondo(prendasCant(entregadas(o)) * o.precio - suma(o.pagos, function (p) { return p.monto; }))); }
  function insumosOrden(o) { return suma(o.insumos, function (i) { return i.costo || 0; }); }
  function costoPrenda(o) { var n = prendasCant(o.cant); return n ? redondo(insumosOrden(o) / n + o.precio) : 0; }
  // Lo vendido de una consignación que todavía no le paga al proveedor
  function porLiquidar(r) { return r.lineas.map(function (l, i) { return l.vendidas - suma(r.liquidaciones, function (q) { return q.cant[i] || 0; }); }); }
  function deudaRecibida(r) { var pl = porLiquidar(r); return redondo(suma(r.lineas, function (l, i) { return pl[i] * l.costo; })); }
  function venceRecibida(r) { var u = r.liquidaciones.length ? r.liquidaciones[r.liquidaciones.length - 1].fecha : r.desde; return u + D.consignacion.liquidarCadaDias * DIA; }
  function leDebenDejada(d) { return Math.max(0, redondo(suma(d.lineas, function (l) { return l.vendidas * l.precio; }) - suma(d.cobros, function (c) { return c.monto; }))); }
  function quedanDejada(l) { return l.dejadas - l.vendidas - l.recogidas; }
  // Lo que todavía tiene de una línea que le dejaron en consignación: ni vendido ni devuelto
  function quedanRecibida(l) { return l.recibidas - l.vendidas - l.devueltas; }
  C.o4 = {
    foto: foto, volver: volver, listo: listo, fila: fila, cifra: cifra, PROP: PROP, prendasCant: prendasCant, suma: suma, redondo: redondo, error: error, mas: mas,
    entregadas: entregadas, deudaOrden: deudaOrden, deudaRecibida: deudaRecibida, venceRecibida: venceRecibida, porLiquidar: porLiquidar, leDebenDejada: leDebenDejada,
    nombreLugar: nombreLugar, canalHTML: canalHTML, matrizCon: matrizCon, iso: iso, deIso: deIso, quien: quien, listaY: listaY, minus: minus
  };

  // Lo que se paga o se cobra fuera de una compra o una venta también mueve su dinero
  var movs0 = C.movimientosDinero;
  C.movimientosDinero = function (desde) {
    var r = movs0(desde), x = C.E.ola4;
    if (!x) return r;
    x.ordenes.forEach(function (o) { o.pagos.forEach(function (p) { if (p.fecha >= desde) r.push({ fecha: p.fecha, lugar: p.desde, monto: -p.monto, tipo: 'pago', texto: 'Pagó a ' + C.proveedor(o.taller).nombre, sub: 'Orden ' + o.id, ruta: 'orden-' + o.id, quien: p.quien }); }); });
    x.recibidas.forEach(function (c) { c.liquidaciones.forEach(function (q) { if (q.fecha >= desde) r.push({ fecha: q.fecha, lugar: q.desde, monto: -q.monto, tipo: 'pago', texto: 'Pagó lo vendido a ' + C.proveedor(c.prov).nombre, sub: 'Consignación ' + c.id, ruta: 'consignaciones', quien: q.quien }); }); });
    x.dejadas.forEach(function (d) { d.cobros.forEach(function (q) { if (q.fecha >= desde) r.push({ fecha: q.fecha, lugar: q.lugar, monto: q.monto, tipo: 'cobro', texto: 'Cobró a ' + C.cliente(d.cliente).nombre, sub: 'Consignación ' + d.id, ruta: 'consignaciones', quien: q.quien }); }); });
    C.E.compras.forEach(function (c) { (c.cargos || []).forEach(function (g) { if (g.pagado && g.pagado.fecha >= desde) r.push({ fecha: g.pagado.fecha, lugar: g.pagado.desde, monto: -g.monto, tipo: 'pago', texto: 'Pagó ' + minus(g.t), sub: c.serie, ruta: 'importacion-' + c.id, quien: g.pagado.quien }); }); });
    // El envío de un pedido: el cliente lo paga junto con la venta, pero no va en el comprobante
    x.pedidos.forEach(function (p) {
      if (p.venta && p.pago && p.entrega.tipo === 'domicilio' && p.entrega.costo && p.pago.fecha >= desde) r.push({ fecha: p.pago.fecha, lugar: C.lugarDe(p.pago.medio, p.sede), monto: p.entrega.costo, tipo: 'cobro',
        texto: 'Cobró el envío', sub: 'Pedido ' + p.id, ruta: 'pedido-' + p.id, quien: (C.venta(p.venta) || {}).vendedor });
    });
    // Lo vendido en una feria que no se cobró en efectivo entra a su Yape o a su banco. El efectivo
    // se queda en la caja de la feria.
    x.ferias.forEach(function (f) {
      f.ventas.forEach(function (v) {
        if (C.medio(v.medio).lugar !== 'caja' && v.fecha >= desde) r.push({ fecha: v.fecha, lugar: C.lugarDe(v.medio, f.sede), monto: redondo(v.monto), tipo: 'cobro',
          texto: 'Vendió en ' + f.nombre, sub: 'Feria, ' + C.medio(v.medio).nombre.toLowerCase(), ruta: 'feria-' + f.id, quien: v.quien });
      });
    });
    return r.sort(function (a, b) { return b.fecha - a.fecha; });
  };

  /* ======================================================================
     WhatsApp e Instagram: conectar las cuentas y compartir el catálogo (ola 4).
     Conectar es guardar el número o el usuario del negocio. Coddvisor no lee los
     chats ni arma pedidos solo: la persona los anota con «Anotar un pedido».
     ====================================================================== */
  function enlaceCatalogo() { return D.tiendaDireccion + '/catalogo'; }
  function publicados() { var t = o4().tienda; return C.E.productos.filter(function (p) { return p.activo !== false && t.publicados[p.id]; }); }

  C.ruta('canales', function () {
    var x = o4(), nuevos = x.pedidos.filter(function (p) { return p.estado === 'nuevo'; }).length, puede = C.yoPuedo('canales');
    var mes = x.pedidos.filter(function (p) { return C.diasHasta(p.fecha) > -30 && p.estado !== 'cancelado'; });
    var cuenta = function (cn) {
      var c = x.cuentas[cn.id] || { conectada: false }, k = cn.cuenta;
      var texto = c.conectada ? e(k.que) + ' ' + e(c.dato) + '. Lo guardó ' + e(quien(c.quien)) + ' el ' + C.fecha(c.desde) + '. ' + e(k.sirve)
        : e(k.falta) + (c.desconecto ? ' Lo quitó ' + e(quien(c.desconecto.quien)) + ' el ' + C.fecha(c.desconecto.fecha) + '.' : '');
      return '<section class="tarjeta bloque o4-cuenta"><div class="rol-cab"><span class="tarea__ico">' + C.ic(cn.icono) + '</span><div><h2>' + e(cn.nombre) + '</h2>' +
          C.estadoHTML(c.conectada ? { t: 'Conectada', tono: 'ok', ic: 'circle-check' } : { t: 'Sin conectar', tono: 'neutro', ic: 'plug' }) + '</div></div>' +
        '<p class="medio chico" style="margin:0">' + texto + '</p>' +
        (puede ? '<div class="botones">' + (c.conectada ? '<button class="btn btn-2" data-accion="o4-desconectar" data-id="' + cn.id + '">' + C.ic('x') + 'Desconectar</button>'
          : '<button class="btn btn-2" data-accion="o4-conectar" data-id="' + cn.id + '">' + C.ic('plug') + 'Conectar ' + e(cn.nombre) + '</button>') + '</div>'
          : '<p class="suave chico" style="margin:0">Para ' + (c.conectada ? 'desconectarla' : 'conectarla') + ' hace falta ' + e(elPermiso('canales')) + '.</p>') + '</section>';
    };
    var html = '<div class="pagina">' +
      C.encabezado({ titulo: 'WhatsApp e Instagram', bajada: '<span class="medio">Guarde sus cuentas, comparta su catálogo y lleve en un solo lugar lo que le piden por mensaje.</span>',
        acciones: '<a class="btn btn-2" href="#pedidos">' + C.ic('inbox') + 'Pedidos' + (nuevos ? '<span class="o4-n">' + nuevos + '</span>' : '') + '</a>' +
          '<button class="btn btn-principal" data-accion="o4-compartir">' + C.ic('share-2') + 'Compartir catálogo</button>' }) +
      '<section class="cifras" aria-label="Pedidos de los últimos 30 días">' + D.canalesPedido.map(function (c) {
        var l = mes.filter(function (p) { return p.canal === c.id; });
        return cifra(e(c.nombre) + ', 30 días', C.numero(l.length) + ' ' + (l.length === 1 ? 'pedido' : 'pedidos'), C.soles(suma(l, totalPed)));
      }).join('') + '</section>' +
      '<div class="dos-col-par o4-par">' + D.canalesPedido.filter(function (c) { return c.cuenta; }).map(cuenta).join('') + '</div>' +
      '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>Cuando un cliente le escriba para pedir una prenda, anótelo con «Anotar un pedido». Coddvisor no lee sus chats ni contesta por usted. Lo que compren en su tienda en línea sí entra solo a «Pedidos». ' + PROP + '</span></p>' +
      '<div class="dos-col">' +
        '<section class="tarjeta bloque" aria-labelledby="t-cat"><div class="bloque__enc"><h2 id="t-cat">Su catálogo</h2><a class="enlace chico" href="#tienda-en-linea">Elegir qué prendas se ven</a></div>' +
          '<p class="medio chico" style="margin:0">Sus prendas con precio y las tallas que tiene. Es el mismo de su tienda en línea: ' + C.cuenta(publicados().length, 'producto', 'productos') + ' a la vista.</p>' +
          '<div class="o4-enlace"><span class="mono">' + e(enlaceCatalogo()) + '</span><button class="btn btn-2" data-accion="o4-copiar" data-texto="' + e(enlaceCatalogo()) + '">' + C.ic('copy') + 'Copiar enlace</button></div>' +
          '<p class="suave chico" style="margin:0">Dirección de ejemplo: la maqueta no publica nada.</p>' +
          '<div class="botones"><button class="btn btn-2" data-accion="o4-compartir">' + C.ic('whatsapp') + 'Enviar por WhatsApp</button><button class="btn btn-2" data-accion="o4-copiar-ig">' + C.ic('instagram') + 'Para Instagram</button></div>' +
          '<h3 class="rotulo">Las veces que lo compartió</h3>' +
          (x.compartido.length ? '<div class="lista-simple">' + x.compartido.map(function (c) {
            return '<div class="fila-ajuste fila-historia"><span class="fila-ajuste__texto"><span class="chico">' + e(c.a) + ', ' + C.cuenta(c.productos, 'producto', 'productos') + '</span><span class="suave chico">' + e(C.persona(c.quien).nombre) + ', ' + C.diaHora(c.fecha).toLowerCase() + '</span></span></div>';
          }).join('') + '</div>' : '<p class="suave chico">Todavía no lo comparte.</p>') +
        '</section>' +
        '<aside class="pegado"><section class="tarjeta bloque o4-qr-caja" aria-labelledby="t-qr"><h2 id="t-qr">Para su mostrador</h2><div class="pdv-qr">' + (C.qrDibujo ? C.qrDibujo('Código QR del catálogo') : '') + '</div>' +
          '<p class="medio chico" style="margin:0">Imprímalo y péguelo en la caja: el cliente lo lee con la cámara y ve su catálogo.</p>' +
          '<button class="btn btn-2" data-accion="o4-imprimir-qr">' + C.ic('printer') + 'Imprimir</button></section></aside>' +
      '</div>' +
      '<section class="tarjeta bloque" aria-labelledby="t-plant"><h2 id="t-plant">Mensajes para pedir el pago</h2>' +
        '<form class="form-datos" id="o4-form-plantilla" novalidate>' +
        '<div class="campo"><label for="o4-plantilla-yape">Cuando le pagan por Yape</label><textarea class="control" id="o4-plantilla-yape" rows="3" maxlength="600"' + (puede ? '' : ' disabled') + '>' + e(plantillaDe('yape')) + '</textarea></div>' +
        '<div class="campo"><label for="o4-plantilla">Cuando le pagan con un enlace de pago</label><textarea class="control" id="o4-plantilla" rows="4" maxlength="600"' + (puede ? '' : ' disabled') + '>' + e(plantillaDe('enlace')) + '</textarea>' +
        '<span class="campo__nota">{cliente}, {negocio}, {monto}, {yape} y {enlace} se llenan solos con los datos de cada pedido.</span></div>' +
        (puede ? '<div class="botones"><button class="btn btn-2" type="submit">' + C.ic('check') + 'Guardar los mensajes</button></div>' : '') + '</form></section>' +
    '</div>';
    C.pantalla({ titulo: 'WhatsApp e Instagram', activo: 'ventas', html: html, alMontar: function (el) {
      var f = el.querySelector('#o4-form-plantilla');
      if (f) f.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var ty = el.querySelector('#o4-plantilla-yape'), t = el.querySelector('#o4-plantilla'), vacio = !ty.value.trim() ? ty : !t.value.trim() ? t : null;
        if (vacio) { vacio.focus(); C.aviso('Escriba el mensaje.', { icono: 'alert' }); return; }
        var antes = foto(); o4().plantillaPagoYape = ty.value.trim(); o4().plantillaPago = t.value.trim();
        listo('Guardamos los mensajes para pedir el pago.', antes, 'message');
      });
    } });
  });
  // El mensaje para pedir el pago: uno para Yape y otro para el enlace. El negocio cambia los dos.
  function plantillaDe(como) { var x = o4(); return como === 'yape' ? (x.plantillaPagoYape || D.plantillaPagoYape) : (x.plantillaPago || D.plantillaPago); }

  Object.assign(C.acciones, {
    'o4-conectar': function (el) {
      var id = el.dataset.id, cn = canal(id), k = cn.cuenta;
      C.panel({
        titulo: 'Conectar ' + cn.nombre,
        html: '<div class="campo"><label for="o4-num">' + e(k.rotulo) + '</label><input class="control' + (k.telefono ? ' num' : '') + '" id="o4-num"' + (k.telefono ? ' inputmode="tel"' : '') +
            ' value="' + e(k.telefono ? C.E.negocioDatos.telefono : '@' + D.tiendaDireccion) + '" data-foco></div>' +
          '<p class="medio chico" style="margin:0">' + e(k.sirve) + '</p>' +
          '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>Coddvisor no entra a su cuenta, no lee sus chats ni envía mensajes por usted. ' + PROP + '</span></p>',
        pie: '<button class="btn btn-principal" id="o4-ok-con">' + C.ic('plug') + 'Conectar</button>',
        alMontar: function (p) {
          p.querySelector('#o4-ok-con').addEventListener('click', function () {
            var inp = p.querySelector('#o4-num'), v = inp.value.trim();
            if (!v) { inp.setAttribute('aria-invalid', 'true'); inp.focus(); return; }
            var antes = foto();
            o4().cuentas[id] = { conectada: true, dato: v, desde: C.ahora(), quien: C.E.sesion.persona };
            listo('Conectó ' + cn.nombre + '. Lo que le pidan por ahí, anótelo con «Anotar un pedido».', antes, cn.icono);
          });
        }
      });
    },
    'o4-desconectar': function (el) {
      // Queda quién la conectó y cuándo, y además quién la quitó
      var id = el.dataset.id, antes = foto(), c = o4().cuentas[id];
      c.conectada = false; c.desconecto = { fecha: C.ahora(), quien: C.E.sesion.persona };
      listo('Desconectó ' + canal(id).nombre + '. Los pedidos que ya anotó se quedan.', antes, 'plug');
    },
    'o4-copiar': function (el) { C.aviso('Copiamos ' + el.dataset.texto + '. Péguelo donde quiera.', { icono: 'copy' }); },
    'o4-copiar-ig': function () {
      var antes = foto();
      o4().compartido.unshift({ fecha: C.ahora(), como: 'instagram', a: 'Copió el enlace para Instagram', quien: C.E.sesion.persona, productos: publicados().length });
      listo('Copiamos el enlace. Péguelo en la descripción de su perfil o en una historia.', antes, 'instagram');
    },
    'o4-imprimir-qr': function () { C.aviso('Se abre la impresión con el código y el nombre de su tienda.', { icono: 'printer' }); },
    'o4-compartir': function () {
      var elegidos = {}, lista = publicados();
      lista.forEach(function (p) { elegidos[p.id] = true; });
      var texto = C.llenarPlantilla(D.plantillaCatalogo, { negocio: C.negocio().nombre, enlace: enlaceCatalogo() });
      C.panel({
        titulo: 'Compartir su catálogo',
        html: '<div class="campo"><span class="campo__rotulo">Qué prendas van</span><div class="chips" id="o4-cat-chips">' + lista.map(function (p) {
            return '<button type="button" class="chip" aria-pressed="true" data-id="' + p.id + '">' + e(p.nombre) + '</button>'; }).join('') + '</div>' +
            '<span class="campo__nota">Las que no tienen stock se ven agotadas.</span></div>' +
          '<div class="campo"><label for="o4-cat-msg">Mensaje</label><textarea class="control" id="o4-cat-msg" rows="4">' + e(texto) + '</textarea></div>' +
          '<p class="medio chico" style="margin:0">Se abre WhatsApp en su celular con el mensaje listo. Usted elige a quién se lo manda o lo pone en sus estados.</p>',
        pie: '<button class="btn btn-principal" id="o4-ok-cat">' + C.ic('whatsapp') + 'Abrir WhatsApp</button>',
        alMontar: function (p) {
          p.querySelector('#o4-cat-chips').addEventListener('click', function (ev) {
            var b = ev.target.closest('[data-id]'); if (!b) return;
            elegidos[b.dataset.id] = !elegidos[b.dataset.id]; b.setAttribute('aria-pressed', String(elegidos[b.dataset.id]));
          });
          p.querySelector('#o4-ok-cat').addEventListener('click', function () {
            var n = Object.keys(elegidos).filter(function (k) { return elegidos[k]; }).length;
            if (!n) { C.aviso('Elija al menos una prenda.', { icono: 'alert' }); return; }
            var antes = foto();
            o4().compartido.unshift({ fecha: C.ahora(), como: 'whatsapp', a: 'Por WhatsApp', quien: C.E.sesion.persona, productos: n });
            listo('Listo. Anotamos que compartió su catálogo con ' + C.cuenta(n, 'producto', 'productos') + '.', antes, 'whatsapp');
          });
        }
      });
    }
  });

  /* ======================================================================
     Pedidos: la bandeja de lo que llega por mensaje y por la tienda en línea (ola 4)
     ====================================================================== */
  var vistaP = { filtro: 'abiertos', canal: 'todos' };
  function pedido(id) { return o4().pedidos.find(function (p) { return p.id === id; }); }
  function totalPed(p) { return suma(p.lineas, function (l) { return l.cant * l.precio; }) + (p.entrega.tipo === 'domicilio' ? p.entrega.costo || 0 : 0); }
  function productosPed(p) { return suma(p.lineas, function (l) { return l.cant * l.precio; }); }
  function clientePed(p) {
    if (p.cliente) { var c = C.cliente(p.cliente); return { nombre: c.nombre, celular: c.celular, id: c.id, ruc: c.ruc }; }
    return { nombre: p.nombre, celular: p.celular, usuario: p.usuario };
  }
  function abierto(p) { return p.estado !== 'entregado' && p.estado !== 'cancelado'; }
  // Lo separado para otros pedidos todavía no se vende: se descuenta de lo que hay libre
  function separadas(pid, clave, sede, salvo) {
    return suma(o4().pedidos.filter(function (y) { return y !== salvo && y.separado && !y.venta && y.estado !== 'cancelado' && y.sede === sede; }), function (y) {
      return suma(y.lineas.filter(function (l) { return l.p === pid && l.v === clave; }), function (l) { return l.cant; });
    });
  }
  C.separadas = function (pid, clave, sede) { return C.E && C.E.ola4 ? separadas(pid, clave, sede) : 0; };
  function libre(pid, clave, sede, salvo) { return C.stockVar(C.producto(pid), clave, sede) - separadas(pid, clave, sede, salvo); }
  function faltaStock(p) { return p.lineas.filter(function (l) { return libre(l.p, l.v, p.sede, p) < l.cant; }); }
  function venceSeparado(p) { return p.separado.fecha + D.separarHoras * HORA; }
  /* Propuesta: un pedido nuevo que nadie atendió lleva su reloj. Espera desde lo último que pasó (llegó,
     o se liberaron sus prendas) y se pone en rojo al pasar el tope de la regla de la tienda. Pedir el
     pago ya es atenderlo. */
  function topeMin() { return +C.regla(REGLA_TOPE); }
  function topeTxt() { return C.textoRegla(C.reglaDef(REGLA_TOPE), C.regla(REGLA_TOPE)); }
  function sinAtender(p) {
    if (!p || p.estado !== 'nuevo' || p.pidioPago) return null;
    var h = p.historial || [], desde = h.length ? h[h.length - 1].fecha : p.fecha, min = Math.max(0, Math.floor((C.ahora() - desde) / 60000));
    return { desde: desde, min: min, pasa: min > topeMin() };
  }
  C.pedidoSinAtender = function (p) { return C.E && C.E.ola4 ? sinAtender(p) : null; };
  // Para Inicio: los pedidos que pasaron el tope sin respuesta, en rojo, y los cumpleaños de clientes.js.
  // Lo ve quien atiende pedidos, con el plan que trae Pedidos y el módulo prendido
  var avisosClientes0 = C.avisosClientes;
  C.avisosClientes = function () {
    var r = [];
    if (C.E && C.yoPuedo('pedidos') && !C.rutaSinPlan('pedidos') && !C.moduloApagado('pedidos') && !C.rutaSinPermiso('pedidos')) {
      var tarde = pedidosTarde(), p0 = tarde[0], s0 = p0 && sinAtender(p0);
      if (tarde.length === 1) r.push({ id: 'pedido-tarde-' + p0.id, tono: 'error', icono: 'clock', titulo: 'Un pedido espera respuesta desde hace ' + esperaTxt(s0.min),
        texto: 'Llegó por ' + porCanal(p0.canal) + '. Su tiempo para responder es ' + topeTxt() + '.', ruta: 'pedido-' + p0.id, boton: 'Atender' });
      else if (tarde.length) r.push({ id: 'pedidos-tarde', tono: 'error', icono: 'clock', titulo: C.numero(tarde.length) + ' pedidos esperan respuesta desde hace más de ' + topeTxt(),
        texto: 'El más antiguo llegó por ' + porCanal(p0.canal) + ' hace ' + esperaTxt(s0.min) + '.', ruta: 'pedidos', boton: 'Ver pedidos' });
    }
    return r.concat(typeof avisosClientes0 === 'function' ? avisosClientes0() : []);
  };
  // «12 min», «1 h 50 min», «2 días»
  function esperaTxt(min) {
    if (min < 60) return min + ' min';
    if (min < 1440) return Math.floor(min / 60) + ' h' + (min % 60 ? ' ' + (min % 60) + ' min' : '');
    return C.cuenta(Math.floor(min / 1440), 'día', 'días');
  }
  // Los que pasaron el tope, del que espera hace más al que espera hace menos
  function pedidosTarde() {
    return o4().pedidos.filter(function (p) { var s = sinAtender(p); return s && s.pasa; })
      .sort(function (a, b) { return sinAtender(a).desde - sinAtender(b).desde; });
  }
  function estadoPed(p) {
    var y = p.estado, sa = sinAtender(p);
    if (sa) return { t: sa.min < 1 ? 'Sin atender, llegó recién' : 'Sin atender hace ' + esperaTxt(sa.min), tono: sa.pasa ? 'error' : 'aviso', ic: 'clock' };
    if (y === 'nuevo') return { t: 'Nuevo, ' + hace(p.fecha), tono: 'aviso', ic: 'inbox' };
    if (y === 'separado') {
      var v = venceSeparado(p), d = C.diasHasta(v);
      return v < C.ahora() ? { t: 'Separado, la separación venció', tono: 'error', ic: 'alert' } : { t: 'Separado hasta ' + (d === 0 ? 'hoy' : d === 1 ? 'mañana' : 'el ' + C.fecha(v)) + ', ' + C.hora(v), tono: 'neutro', ic: 'package' };
    }
    if (y === 'pagado') return p.venta ? { t: 'Pagado, falta ' + (p.entrega.tipo === 'domicilio' ? 'enviarlo' : 'que lo recoja'), tono: 'ok', ic: 'circle-check' } : { t: 'Pagado, falta pasarlo a venta', tono: 'aviso', ic: 'circle-check' };
    if (y === 'enviado') return { t: 'Enviado' + (p.envio && p.envio.llega ? ', ' + C.cuando(p.envio.llega, 'llega', 'debió llegar') : ''), tono: 'neutro', ic: 'truck' };
    if (y === 'entregado') return { t: 'Entregado', tono: 'ok', ic: 'package-check' };
    return { t: 'Cancelado' + (p.motivo ? ': ' + minus(p.motivo) : ''), tono: 'neutro', ic: 'ban' };
  }
  function siguiente(p) {
    if (p.estado === 'nuevo') return { a: 'ped-separar', t: 'Separar', ic: 'package' };
    if (p.estado === 'separado') return p.pidioPago ? { a: 'ped-venta', t: 'Pasar a venta', ic: 'receipt' } : { a: 'ped-cobro', t: 'Pedir el pago', ic: 'send' };
    if (p.estado === 'pagado' && !p.venta) return { a: 'ped-venta', t: 'Pasar a venta', ic: 'receipt' };
    if (p.estado === 'pagado') return p.entrega.tipo === 'domicilio' ? { a: 'ped-enviar', t: 'Enviar', ic: 'truck' } : { a: 'ped-entregar', t: 'Ya lo recogió', ic: 'package-check' };
    if (p.estado === 'enviado') return { a: 'ped-entregar', t: 'Ya llegó', ic: 'package-check' };
    return null;
  }
  function zonaD(id) { return D.zonasEntrega.find(function (z) { return z.id === id; }); }
  function textoEntrega(p) {
    if (p.entrega.tipo === 'recojo') return 'Recoge en ' + C.sede(p.entrega.sede).nombre;
    var z = zonaD(p.entrega.zona);
    return 'A domicilio, ' + (z ? z.nombre : 'su zona');
  }
  function textoPedido(p) { var n = p.lineas.length; return C.producto(p.lineas[0].p).nombre + (n > 1 ? ' y ' + (n - 1) + ' más' : ''); }
  var FILTROS_P = [['abiertos', 'Por atender'], ['nuevo', 'Nuevos'], ['separado', 'Separados'], ['pagado', 'Pagados'], ['enviado', 'Enviados'], ['entregado', 'Entregados'], ['cancelado', 'Cancelados']];
  function pasaP(p, f) { return f === 'abiertos' ? abierto(p) : p.estado === f; }

  C.ruta('pedidos', function () {
    var x = o4(), todos = x.pedidos, puede = puedePedidos();
    var lista = todos.filter(function (p) { return pasaP(p, vistaP.filtro) && (vistaP.canal === 'todos' || p.canal === vistaP.canal); });
    // Propuesta: lo que espera respuesta va primero, del que espera hace más; después lo abierto, del más antiguo.
    // Entregados y cancelados quedan del más nuevo al más antiguo
    if (vistaP.filtro !== 'entregado' && vistaP.filtro !== 'cancelado') lista = lista.slice().sort(function (a, b) {
      var sa = sinAtender(a), sb = sinAtender(b);
      return (sa ? 0 : 1) - (sb ? 0 : 1) || (sa && sb ? sa.desde - sb.desde : a.fecha - b.fecha);
    });
    var vencidos = todos.filter(function (p) { return p.estado === 'separado' && venceSeparado(p) < C.ahora(); });
    var sinVenta = todos.filter(function (p) { return p.estado === 'pagado' && !p.venta; });
    var tarde = pedidosTarde();
    var html = '<div class="pagina">' +
      C.encabezado({ titulo: 'Pedidos', bajada: '<span class="medio">Lo que le piden por WhatsApp, Instagram y su tienda en línea, en una sola bandeja.</span>',
        acciones: mas('ped-mas') + (puede ? '<button class="btn btn-principal" data-accion="ped-anotar">' + C.ic('plus') + 'Anotar un pedido</button>' : '') }) +
      (puede ? '' : '<p class="aviso info">' + C.ic('lock', 'ic-16') + '<span>Usted ve los pedidos. Para anotarlos, separarlos, cobrarlos o cancelarlos hace falta ' + e(elPermiso('pedidos')) + '.</span></p>') +
      (tarde.length ? '<div class="aviso error aviso-fila">' + C.ic('clock', 'ic-16') + '<span><b>' + (tarde.length === 1 ? 'Un pedido espera' : C.numero(tarde.length) + ' pedidos esperan') + ' respuesta desde hace más de ' + e(topeTxt()) + '.</b> ' +
          (tarde.length === 1 ? 'Llegó' : 'El más antiguo llegó') + ' por ' + e(porCanal(tarde[0].canal)) + ' hace ' + esperaTxt(sinAtender(tarde[0]).min) + '. ' + PROP + '</span>' +
        '<a class="btn btn-2" href="#pedido-' + e(tarde[0].id) + '">' + (puede ? 'Atender ' : 'Ver ') + e(tarde[0].id) + '</a></div>' : '') +
      (vencidos.length ? '<div class="aviso error aviso-fila">' + C.ic('alert', 'ic-16') + '<span><b>' + (vencidos.length === 1 ? 'Una separación venció' : vencidos.length + ' separaciones vencieron') + '.</b> Pasaron ' + D.separarHoras + ' horas sin pago. Vuelva a pedir el pago o libere las prendas. ' + PROP + '</span>' +
        '<a class="btn btn-2" href="#pedido-' + e(vencidos[0].id) + '">Ver ' + e(vencidos[0].id) + '</a></div>' : '') +
      (sinVenta.length ? '<div class="aviso info aviso-fila">' + C.ic('receipt', 'ic-16') + '<span><b>' + (sinVenta.length === 1 ? 'Un pedido pagado' : sinVenta.length + ' pedidos pagados') + ' sin su venta.</b> Páselo a venta para que salga su comprobante y se descuente el stock.</span>' +
        '<a class="btn btn-2" href="#pedido-' + e(sinVenta[0].id) + '">Ver ' + e(sinVenta[0].id) + '</a></div>' : '') +
      '<div class="chips chips-desliza" role="group" aria-label="Estado">' + FILTROS_P.map(function (f) {
        var n = todos.filter(function (p) { return pasaP(p, f[0]); }).length;
        return '<button class="chip" aria-pressed="' + (vistaP.filtro === f[0]) + '" data-accion="ped-filtro" data-valor="' + f[0] + '">' + e(f[1]) + (n && f[0] !== 'entregado' && f[0] !== 'cancelado' ? '<span class="cuenta">' + n + '</span>' : '') + '</button>';
      }).join('') + '</div>' +
      '<div class="chips chips-desliza" role="group" aria-label="Canal">' + [['todos', 'Todos los canales']].concat(D.canalesPedido.map(function (c) { return [c.id, c.nombre]; })).map(function (c) {
        return '<button class="chip" aria-pressed="' + (vistaP.canal === c[0]) + '" data-accion="ped-canal" data-valor="' + c[0] + '">' + (c[0] === 'todos' ? '' : C.ic(canal(c[0]).icono, 'ic-16')) + e(c[1]) + '</button>';
      }).join('') + '</div>';
    if (!lista.length) {
      html += '<div class="tabla-caja">' + C.vacio({ icono: 'inbox', titulo: vistaP.filtro === 'abiertos' ? 'No hay pedidos por atender' : 'No hay pedidos aquí',
        texto: vistaP.filtro === 'abiertos' ? 'Lo que compren en su tienda en línea aparece aquí.' + (puede ? ' Lo que le pidan por mensaje, anótelo con «Anotar un pedido».' : '') : 'Pruebe con otro estado o con todos los canales.',
        boton: puede ? '<button class="btn btn-2" data-accion="ped-anotar">' + C.ic('plus') + 'Anotar un pedido</button>' : '' }) + '</div>';
    } else {
      html += '<div class="tabla-caja lista-cel"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Pedido</th><th>Cliente</th><th class="col-ancha">Qué pidió</th><th class="col-ancha">Entrega</th><th class="der">Total</th><th>Estado</th><th><span class="oculto">Qué hacer</span></th></tr></thead><tbody>' +
        lista.map(function (p) {
          var cl = clientePed(p), sig = puede ? siguiente(p) : null;
          return '<tr class="clic" data-accion="ped-abrir" data-id="' + e(p.id) + '"><td><div class="doble"><a class="fila-enlace mono" href="#pedido-' + e(p.id) + '">' + e(p.id) + '</a><span>' + canalHTML(p.canal) + '</span></div></td>' +
            '<td><div class="doble"><span class="peso o4-tinta">' + e(cl.nombre) + '</span><span>' + e(cl.usuario || cl.celular || '') + '</span></div></td>' +
            '<td class="col-ancha">' + e(textoPedido(p)) + '</td><td class="col-ancha">' + e(textoEntrega(p)) + '</td>' +
            '<td class="der num peso">' + C.soles(totalPed(p)) + '</td><td class="celda-estado">' + C.estadoHTML(estadoPed(p)) + '</td>' +
            '<td class="der">' + (sig ? '<button class="btn btn-2 o4-btn-fila" data-accion="' + sig.a + '" data-id="' + e(p.id) + '">' + C.ic(sig.ic) + e(sig.t) + '</button>' : '') + '</td></tr>';
        }).join('') + '</tbody></table></div>' +
        '<div class="filas">' + lista.map(function (p) {
          var cl = clientePed(p);
          return '<a class="fila-movil" href="#pedido-' + e(p.id) + '"><b class="fila-movil__titulo">' + e(cl.nombre) + '</b><b class="fila-movil__monto num">' + C.soles(totalPed(p)) + '</b>' +
            '<span class="fila-movil__estado">' + C.estadoHTML(estadoPed(p)) + '</span><span class="fila-movil__meta suave chico">' + canalHTML(p.canal) + ' <span class="mono">' + e(p.id) + '</span>, ' + e(textoPedido(p)) + '</span></a>';
        }).join('') + '</div>' +
        '<div class="paginas"><span>' + C.cuenta(lista.length, 'pedido', 'pedidos') + '</span></div></div>';
    }
    html += '</div>';
    C.pantalla({ titulo: 'Pedidos', activo: 'ventas', html: html });
  });

  /* ---------- Un pedido ---------- */
  C.ruta(/^pedido-(.+)$/, function (id) {
    var p = pedido(id);
    if (!p) { C.rutas['no-existe'](); return; }
    var puede = puedePedidos(), cl = clientePed(p), sig = puede ? siguiente(p) : null, est = estadoPed(p), falta = abierto(p) && !p.venta ? faltaStock(p) : [];
    // Traer lo que falta de la otra sede es armar un traslado: lo ve quien puede trasladar
    var otra = C.yoPuedo('trasladar') ? D.sedes.find(function (s) { return s.id !== p.sede; }) : null;
    var pasos = D.estadosPedido.filter(function (y) { return !y.aparte && (y.id !== 'enviado' || p.entrega.tipo === 'domicilio'); });
    var iAct = pasos.findIndex(function (y) { return y.id === p.estado; });
    var acciones = !puede ? '' : (p.estado === 'separado' && p.pidioPago ? '<button class="btn btn-2" data-accion="ped-cobro" data-id="' + e(p.id) + '">' + C.ic('send') + 'Pedir el pago otra vez</button>' : '') +
      (p.estado === 'nuevo' ? '<button class="btn btn-2" data-accion="ped-cobro" data-id="' + e(p.id) + '">' + C.ic('send') + 'Pedir el pago</button>' : '') +
      (abierto(p) ? mas('ped-menu', p.id) : '') +
      (sig ? '<button class="btn btn-principal" data-accion="' + sig.a + '" data-id="' + e(p.id) + '">' + C.ic(sig.ic) + e(sig.t) + '</button>' : '');
    var html = '<div class="pagina">' +
      C.encabezado({ volver: ['pedidos', 'Pedidos'], tituloHTML: 'Pedido <span class="mono">' + e(p.id) + '</span>',
        bajada: C.estadoHTML(est) + ' ' + canalHTML(p.canal) + ' <span class="medio">de ' + e(cl.nombre) + ', ' + C.diaHora(p.fecha).toLowerCase() + '.</span>',
        acciones: acciones }) +
      (p.estado !== 'cancelado' ? '<nav class="pasos" aria-label="En qué va el pedido"><ol>' + pasos.map(function (y, i) {
        var cls = i < iAct ? 'hecho' : i === iAct ? 'actual' : '';
        return '<li class="' + cls + '"' + (i === iAct ? ' aria-current="step"' : '') + '><span class="n">' + (i < iAct ? C.ic('check', 'ic-16') : i + 1) + '</span>' + e(y.t) + '</li>';
      }).join('') + '</ol></nav>' : '') +
      (falta.length ? '<div class="aviso error aviso-fila">' + C.ic('alert', 'ic-16') + '<span><b>No alcanza en ' + e(C.sede(p.sede).nombre) + ':</b> ' + e(listaY(falta.map(function (l) { var n = Math.max(0, libre(l.p, l.v, p.sede, p)); return nombreLinea(l) + ' (' + (n === 1 ? 'hay 1 libre' : 'hay ' + n + ' libres') + ')'; }))) + '.</span>' +
        (otra ? '<button class="btn btn-2" data-accion="ped-traer" data-id="' + e(p.id) + '">' + C.ic('arrow-down-up') + 'Traer de ' + e(otra.nombre) + '</button>' : '') + '</div>' : '') +
      (p.estado === 'separado' && p.pidioPago && p.pidioPago.como === 'enlace' && !p.pago ? '<p class="aviso info">' + C.ic('link', 'ic-16') + '<span>Le envió el enlace de pago ' + C.diaHora(p.pidioPago.fecha).toLowerCase() + '. Cuando pague, el pedido pasa solo a «Pagado». <button class="enlace chico" data-accion="ped-simular-pago" data-id="' + e(p.id) + '">Probar que pagó</button></span></p>' : '') +
      '<div class="dos-col"><div class="bloque">' +
        (p.mensaje ? '<section class="tarjeta bloque" aria-labelledby="t-msg"><div class="bloque__enc"><h2 id="t-msg">Lo que escribió</h2><span class="suave chico">' + C.diaHora(p.fecha) + '</span></div>' +
          '<div class="o4-mensaje"><span class="o4-mensaje__de">' + canalHTML(p.canal) + '</span><p>' + e(p.mensaje) + '</p></div></section>' : '') +
        '<section class="tarjeta bloque" aria-labelledby="t-pide"><div class="bloque__enc"><h2 id="t-pide">Lo que pidió</h2><span class="suave chico">Stock de ' + e(C.sede(p.sede).nombre) + '</span></div><div class="lista-simple">' +
          p.lineas.map(function (l) {
            var pr = C.producto(l.p), sep = separadas(l.p, l.v, p.sede, p), lib = libre(l.p, l.v, p.sede, p), ok = !!(p.venta || p.separado);
            var nota = p.venta ? 'Vendida' : p.separado ? 'Separada para este pedido' : lib >= l.cant ? (lib === 1 ? 'Hay 1 libre' : 'Hay ' + lib + ' libres') + (sep ? ', ' + sep + ' separada' + (sep === 1 ? '' : 's') + ' para otro pedido' : '') : 'No alcanza: ' + (Math.max(0, lib) === 1 ? 'hay 1 libre' : 'hay ' + Math.max(0, lib) + ' libres');
            return '<div class="o4-linea"><a class="prod" href="#producto-' + e(pr.id) + '">' + C.mini(pr) + '<span class="prod__texto"><b>' + e(pr.nombre) + '</b><span>' + e(C.etiquetaVariante(pr, l.v) || 'Uno solo') + '</span></span></a>' +
              '<span class="o4-linea__monto"><span class="suave chico">' + l.cant + ' × ' + C.soles(l.precio) + '</span><b class="num">' + C.soles(l.cant * l.precio) + '</b></span>' +
              '<span class="o4-linea__nota">' + C.estadoHTML(ok || lib >= l.cant ? { t: nota, tono: ok ? 'ok' : 'neutro', ic: ok ? 'check' : 'package' } : { t: nota, tono: 'error', ic: 'alert' }) + '</span></div>';
          }).join('') + '</div>' +
          '<dl class="resumen-filas"><dt>Prendas</dt><dd class="num">' + C.soles(productosPed(p)) + '</dd>' +
            (p.entrega.tipo === 'domicilio' ? '<dt>Envío</dt><dd class="num">' + C.soles(p.entrega.costo) + '</dd>' : '') +
            '<dt class="grande">Total</dt><dd class="grande num">' + C.soles(totalPed(p)) + '</dd></dl></section>' +
        '<section class="tarjeta bloque" aria-labelledby="t-phist"><h2 id="t-phist">Historial</h2><ol class="lista-simple o4-historia">' + p.historial.slice().reverse().map(function (h) {
          return '<li>' + C.ic('history', 'ic-16') + '<span>' + e(h.texto) + '<br><span class="suave chico">' + (h.quien ? e(C.persona(h.quien).nombre) + ', ' : '') + C.diaHora(h.fecha).toLowerCase() + '</span></span></li>';
        }).join('') + '</ol></section>' +
      '</div><aside class="pegado bloque">' +
        '<section class="tarjeta bloque"><h2>Cliente</h2><dl class="resumen-filas resumen-izq"><dt>Nombre</dt><dd>' + (cl.id ? '<a href="#cliente-' + e(cl.id) + '">' + e(cl.nombre) + '</a>' : e(cl.nombre)) + '</dd>' +
          (cl.celular ? '<dt>Celular</dt><dd class="num">' + e(cl.celular) + '</dd>' : '') + (cl.usuario ? '<dt>Instagram</dt><dd>' + e(cl.usuario) + '</dd>' : '') + '</dl>' +
          (cl.id ? '' : '<p class="suave chico" style="margin:0">Todavía no está en sus clientes. Al pasarlo a venta se crea su ficha.</p>') + '</section>' +
        '<section class="tarjeta bloque"><h2>Entrega</h2>' + (p.entrega.tipo === 'recojo'
          ? '<p class="medio" style="margin:0">Lo recoge en la sede ' + e(C.sede(p.entrega.sede).nombre) + ', sin costo.</p>'
          : '<dl class="resumen-filas resumen-izq"><dt>Zona</dt><dd>' + e((zonaD(p.entrega.zona) || {}).nombre || '') + '</dd><dt>Dirección</dt><dd>' + e(p.entrega.direccion || '') + '</dd><dt>Envío</dt><dd class="num">' + C.soles(p.entrega.costo) + ', ' + C.cuenta(p.entrega.dias || 1, 'día', 'días') + '</dd>' +
            (p.envio ? '<dt>Lo lleva</dt><dd>' + e(p.envio.lleva || 'Sin anotar') + '</dd>' : '') + '</dl>') + '</section>' +
        '<section class="tarjeta bloque"><h2>Pago</h2>' + (p.pago
          ? C.estadoHTML({ t: 'Pagó ' + C.soles(p.pago.monto || totalPed(p)) + ' con ' + C.medio(p.pago.medio).nombre.toLowerCase(), tono: 'ok', ic: 'circle-check' }) + '<span class="suave chico">' + C.diaHora(p.pago.fecha) + (p.pago.operacion ? ', operación ' + e(p.pago.operacion) : '') + '</span>'
          : p.pidioPago ? '<p class="medio chico" style="margin:0">Le pidió el pago ' + (p.pidioPago.como === 'yape' ? 'por Yape' : 'con un enlace') + ' ' + C.diaHora(p.pidioPago.fecha).toLowerCase() + '. Todavía no paga.</p>'
          : '<p class="medio chico" style="margin:0">Todavía no le pide el pago.</p>') +
          (p.estado === 'cancelado' && p.pago ? '<p class="aviso">' + C.ic('alert', 'ic-16') + '<span><b>Devuélvale ' + C.soles(pagadoPed(p)) + '.</b> El pedido se canceló después de pagado.' +
            (p.devolver && p.devolver.autorizo ? ' Lo autorizó ' + e(C.persona(p.devolver.autorizo).nombre) + '.' : '') + '</span></p>' : '') +
          (p.venta ?'<a class="btn btn-2" href="#venta-' + e(p.venta) + '">' + C.ic('receipt') + 'Ver la venta ' + e(p.venta) + '</a>' : '') + '</section>' +
      '</aside></div></div>';
    C.pantalla({ titulo: 'Pedido ' + p.id, activo: 'ventas', html: html });
  });

  function nota(p, texto) { p.historial.push({ fecha: C.ahora(), texto: texto, quien: C.E.sesion.persona }); }
  // Lo que el cliente ya pagó por un pedido: si se cancela, es lo que hay que devolverle
  function pagadoPed(p) { return p.pago ? p.pago.monto || totalPed(p) : 0; }
  // Un caso de ejemplo para ver «Anotar un pedido» ya lleno: se turnan los de D.pedidosDePrueba
  function pedidoDePrueba() { var l = D.pedidosDePrueba; return l[o4().pedidos.length % l.length]; }
  // Un traslado que nace en otra pantalla. Si había uno a medio armar, se avisa y se puede recuperar
  // «texto»: lo que se le dice a la persona al abrirlo, si no había otro a medias
  function empezarTraslado(b, texto, icono) {
    var previo = C.E.borradores.traslado, habia = !!(previo && previo.lineas && previo.lineas.length);
    C.E.borradores.traslado = b; C.guardar(); C.ir('traslado-nuevo');
    if (habia || texto) setTimeout(function () {
      if (habia) C.aviso('Tenía un traslado a medio armar. Lo cambiamos por este.', { icono: 'arrow-down-up', boton: 'Deshacer', ms: 9000, fn: function () { C.E.borradores.traslado = previo; C.guardar(); C.resolver(); } });
      else C.aviso(texto, { icono: icono || 'info', ms: 8000 });
    }, 40);
  }
  function marcarUno(cont, sel, b, attr) { cont.querySelectorAll(sel).forEach(function (y) { y.setAttribute(attr || 'aria-checked', String(y === b)); }); }
  Object.assign(C.acciones, {
    'ped-filtro': function (el) { vistaP.filtro = el.dataset.valor; C.resolver(); },
    'ped-canal': function (el) { vistaP.canal = el.dataset.valor; C.resolver(); },
    'ped-abrir': function (el, ev) { if (ev.target.closest('a, button')) return; C.ir('pedido-' + el.dataset.id); },
    'ped-mas': function (el) {
      var items = [{ titulo: 'Para probar la maqueta' }];
      // Un pedido por mensaje no entra solo: se abre «Anotar un pedido» ya lleno con un caso de ejemplo
      if (puedePedidos()) items.push({ t: 'Anotar un pedido de ejemplo', icono: 'message', fn: function () { anotarPedido(pedidoDePrueba()); } });
      items.push({ t: 'Compran en la tienda en línea', icono: 'globe', fn: function () { simularPedido(); } },
        '-', { t: 'WhatsApp e Instagram', icono: 'share-2', fn: function () { C.ir('canales'); } },
        { t: 'Tienda en línea', icono: 'globe', fn: function () { C.ir('tienda-en-linea'); } });
      C.menu(el, items, 'der');
    },
    'ped-menu': function (el) {
      var p = pedido(el.dataset.id), items = [], cl = clientePed(p);
      if (cl.celular) items.push({ t: 'Escribirle por WhatsApp', icono: 'whatsapp', fn: function () { C.aviso('En su celular se abre WhatsApp con ' + cl.celular + '.', { icono: 'whatsapp' }); } });
      if (p.separado && !p.venta) items.push({ t: 'Liberar las prendas', icono: 'undo', fn: function () {
        var antes = foto(); p.separado = null; p.estado = 'nuevo'; nota(p, 'Liberó las prendas separadas');
        listo('Liberó las prendas: ya se pueden vender.', antes, 'undo');
      } });
      // Cancelar uno ya pagado obliga a devolver el dinero: si alguien más lo autoriza lo dice la regla «Cancelar un
      // pedido que ya está pagado», que de fábrica no lo pide
      if (!p.venta) items.push('-', { t: 'Cancelar el pedido', icono: 'ban', fn: function () {
        if (p.pago && pideRegla('cancelar-pagado')) C.autorizar({ accion: 'cancelar el pedido ' + p.id + ', que ya está pagado', porque: 'Hay que devolverle ' + C.soles(pagadoPed(p)) + ' al cliente.', regla: 'cancelar-pagado', quien: C.E.sesion.persona, alOk: function (id) { cancelar(p, id); } });
        else cancelar(p);
      } });
      if (!items.length) items.push({ t: 'Ver la venta', icono: 'receipt', fn: function () { C.ir('venta-' + p.venta); } });
      C.menu(el, items, 'der');
    },
    'ped-separar': function (el) {
      var p = pedido(el.dataset.id), falta = faltaStock(p);
      if (falta.length) {
        if (C.actual() !== 'pedido-' + p.id) C.ir('pedido-' + p.id);
        setTimeout(function () { C.aviso('No alcanza en ' + C.sede(p.sede).nombre + ': ' + listaY(falta.map(nombreLinea)) + '. Tráigalo de la otra sede.', { icono: 'alert', ms: 8000 }); }, 40);
        return;
      }
      var antes = foto();
      p.separado = { fecha: C.ahora(), quien: C.E.sesion.persona }; p.estado = 'separado';
      nota(p, 'Separó ' + C.prendas(suma(p.lineas, function (l) { return l.cant; })) + ' en ' + C.sede(p.sede).nombre);
      listo('Separó las prendas por ' + D.separarHoras + ' horas. Ahora pídale el pago.', antes, 'package');
    },
    'ped-traer': function (el) {
      var p = pedido(el.dataset.id), otra = D.sedes.find(function (s) { return s.id !== p.sede; });
      var b = { de: otra.id, a: p.sede, motivo: 'Para el pedido ' + p.id, lineas: [] };
      faltaStock(p).forEach(function (l) {
        var y = b.lineas.find(function (z) { return z.p === l.p; });
        if (!y) { y = { p: l.p, cant: {} }; b.lineas.push(y); }
        y.cant[l.v] = (y.cant[l.v] || 0) + (l.cant - Math.max(0, libre(l.p, l.v, p.sede, p)));
      });
      empezarTraslado(b);
    },
    'ped-cobro': function (el) { pedirPago(pedido(el.dataset.id)); },
    'ped-venta': function (el) { pasarAVenta(pedido(el.dataset.id)); },
    'ped-simular-pago': function (el) {
      var p = pedido(el.dataset.id), antes = foto();
      p.pago = { medio: D.medioEnlacePago, fecha: C.ahora(), monto: totalPed(p) }; p.estado = 'pagado';
      p.historial.push({ fecha: C.ahora(), texto: 'Pagó ' + conMedio(D.medioEnlacePago) + ', por el enlace', quien: null });
      listo('El cliente pagó con el enlace. Ahora páselo a venta.', antes, 'credit-card');
    },
    'ped-enviar': function (el) {
      var p = pedido(el.dataset.id), llega = p.entrega.dias || 1;
      C.panel({
        titulo: 'Enviar el pedido ' + p.id,
        html: '<p class="medio" style="margin:0">' + e(p.entrega.direccion || '') + ', ' + e((zonaD(p.entrega.zona) || {}).nombre || '') + '.</p>' +
          '<div class="campo"><label for="o4-lleva">¿Quién lo lleva?</label><input class="control" id="o4-lleva" placeholder="Por ejemplo: motorizado de confianza" data-foco></div>' +
          '<div class="campo"><span class="campo__rotulo">¿Cuándo llega? ' + PROP + '</span><div class="chips" id="o4-llega">' + D.plazosEnvio.map(function (d) {
            return '<button type="button" class="chip" aria-pressed="' + (d[0] === llega) + '" data-d="' + d[0] + '">' + e(d[1]) + '</button>'; }).join('') + '</div></div>' +
          '<p class="medio chico" style="margin:0">Avísele al cliente que su pedido ya salió.</p>',
        pie: '<button class="btn btn-principal" id="o4-ok-env">' + C.ic('truck') + 'Marcar como enviado</button>',
        alMontar: function (pn) {
          pn.querySelector('#o4-llega').addEventListener('click', function (ev) {
            var b = ev.target.closest('[data-d]'); if (!b) return; llega = +b.dataset.d; marcarUno(pn, '#o4-llega [data-d]', b, 'aria-pressed');
          });
          pn.querySelector('#o4-ok-env').addEventListener('click', function () {
            var antes = foto(), lleva = pn.querySelector('#o4-lleva').value.trim();
            p.envio = { fecha: C.ahora(), lleva: lleva, llega: C.dia(llega, D.horaLlegaEnvio), quien: C.E.sesion.persona }; p.estado = 'enviado';
            nota(p, 'Lo envió' + (lleva ? ': ' + lleva : ''));
            listo('Pedido enviado. Cuando llegue, márquelo como entregado.', antes, 'truck');
          });
        }
      });
    },
    'ped-entregar': function (el) {
      var p = pedido(el.dataset.id), antes = foto();
      p.estado = 'entregado'; p.entregado = C.ahora();
      nota(p, p.entrega.tipo === 'recojo' ? 'Lo recogió en ' + C.sede(p.entrega.sede).nombre : 'Llegó a su casa');
      listo('Pedido ' + p.id + ' entregado.', antes, 'package-check');
    },
    'ped-anotar': function () { anotarPedido(); }
  });

  function cancelar(p, autorizo) {
    var motivo = D.motivosCancelar[0], dev = pagadoPed(p);
    C.panel({
      titulo: 'Cancelar el pedido ' + p.id,
      html: '<p class="medio" style="margin:0">El pedido queda en la lista como cancelado.' + (p.separado ? ' Las prendas separadas quedan libres para vender.' : '') + '</p>' +
        (dev ? '<p class="aviso">' + C.ic('alert', 'ic-16') + '<span><b>Devuélvale ' + C.soles(dev) + '.</b> Ya pagó ' + e(conMedio(p.pago.medio)) + '. La devolución la hace usted por el mismo medio.</span></p>' : '') +
        '<div class="campo"><span class="campo__rotulo" id="r-canc">¿Por qué?</span><div class="opciones opciones-regla" role="radiogroup" aria-labelledby="r-canc">' + D.motivosCancelar.map(function (m, i) {
          return '<button type="button" class="opcion" role="radio" aria-checked="' + (i === 0) + '" data-i="' + i + '">' + e(m) + '</button>'; }).join('') + '</div></div>',
      pie: '<button class="btn btn-principal" id="o4-ok-canc">' + C.ic('ban') + 'Cancelar el pedido</button>',
      alMontar: function (pn) {
        pn.querySelectorAll('[data-i]').forEach(function (b) { b.addEventListener('click', function () { motivo = D.motivosCancelar[+b.dataset.i]; marcarUno(pn, '[data-i]', b); }); });
        pn.querySelector('#o4-ok-canc').addEventListener('click', function () {
          var antes = foto(); p.estado = 'cancelado'; p.motivo = motivo; p.separado = null;
          if (dev) p.devolver = { monto: dev, autorizo: autorizo || null };
          nota(p, 'Canceló el pedido: ' + minus(motivo) + (dev ? '. Hay que devolverle ' + C.soles(dev) + (autorizo ? '. Lo autorizó ' + C.persona(autorizo).nombre : '') : ''));
          listo('Pedido cancelado.' + (dev ? ' Devuélvale ' + C.soles(dev) + '.' : ''), antes, 'ban', dev ? 9000 : undefined);
        });
      }
    });
  }

  function pedirPago(p) {
    var cl = clientePed(p), como = (p.pidioPago && p.pidioPago.como) || 'yape', ig = p.canal === 'instagram';
    var enlace = D.tiendaDireccion + '/pagar/' + p.id;
    // Cada forma de pagar tiene su mensaje: los dos se cambian en «WhatsApp e Instagram»
    function texto() {
      return C.llenarPlantilla(plantillaDe(como), { cliente: (cl.nombre || '').split(' ')[0], negocio: C.negocio().nombre, monto: C.soles(totalPed(p)), yape: C.E.negocioDatos.telefono, enlace: enlace });
    }
    C.panel({
      titulo: 'Pedir el pago',
      html: '<div class="vuelto"><span class="medio">Total del pedido</span><b>' + C.soles(totalPed(p)) + '</b></div>' +
        '<div class="campo"><span class="campo__rotulo" id="r-como">¿Cómo le paga?</span><div class="segmento segmento-ancho" role="radiogroup" aria-labelledby="r-como" id="o4-como">' +
          [['yape', 'Yape'], ['enlace', 'Enlace de pago']].map(function (c) { return '<button type="button" role="radio" aria-checked="' + (como === c[0]) + '" data-c="' + c[0] + '">' + e(c[1]) + '</button>'; }).join('') + '</div>' +
          '<span class="campo__nota" id="o4-como-nota"></span></div>' +
        '<div class="campo"><label for="o4-msg-pago">Mensaje</label><textarea class="control" id="o4-msg-pago" rows="5"></textarea><span class="campo__nota">Los mensajes de siempre se cambian en «WhatsApp e Instagram».</span></div>' +
        (p.estado === 'nuevo' ? '<p class="medio chico" style="margin:0">Al pedir el pago, las prendas quedan separadas por ' + D.separarHoras + ' horas.</p>' : '') +
        '<p class="medio chico" style="margin:0">' + (ig ? 'Copiamos el mensaje: péguelo en el chat de Instagram con ' + e(cl.usuario || cl.nombre) + '.' : 'Se abre WhatsApp con el mensaje listo para ' + e(cl.celular || cl.nombre) + '. Usted lo envía.') + '</p>',
      pie: '<button class="btn btn-principal" id="o4-ok-pago">' + C.ic(ig ? 'copy' : 'whatsapp') + (ig ? 'Copiar el mensaje' : 'Abrir WhatsApp') + '</button>',
      alMontar: function (pn) {
        var ta = pn.querySelector('#o4-msg-pago');
        function pintar() {
          ta.value = texto();
          pn.querySelector('#o4-como-nota').textContent = como === 'yape' ? 'Le paga al Yape de su negocio y usted anota el número de operación.' : 'Paga con tarjeta en una página de pago. Cuando paga, el pedido pasa solo a «Pagado».';
        }
        pintar();
        pn.querySelector('#o4-como').addEventListener('click', function (ev) {
          var b = ev.target.closest('[data-c]'); if (!b) return; como = b.dataset.c; marcarUno(pn, '#o4-como [data-c]', b); pintar();
        });
        pn.querySelector('#o4-ok-pago').addEventListener('click', function () {
          var antes = foto();
          p.pidioPago = { fecha: C.ahora(), como: como };
          if (p.estado === 'nuevo' && !faltaStock(p).length) { p.separado = { fecha: C.ahora(), quien: C.E.sesion.persona }; p.estado = 'separado'; nota(p, 'Separó las prendas en ' + C.sede(p.sede).nombre); }
          else if (p.separado) p.separado.fecha = C.ahora();
          nota(p, como === 'yape' ? 'Le pidió el pago por Yape' : 'Le envió el enlace de pago');
          listo(ig ? 'Copiamos el mensaje. Péguelo en Instagram.' : 'Listo. Anotamos que le pidió el pago.', antes, ig ? 'copy' : 'whatsapp');
        });
      }
    });
  }

  // Pasar a venta: se registra la venta con su comprobante y su cobro, y sale el stock
  function pasarAVenta(p) {
    var cl = clientePed(p), modo = C.modoVenta(), comp = cl.ruc ? 'factura' : 'boleta';
    var falta = p.separado ? [] : faltaStock(p), total = productosPed(p);
    // A domicilio no hay caja: solo los medios que no entran a una caja. Sale marcado el primero que deja número de operación
    var mediosOk = D.medios.filter(function (m) { return m.lugar !== 'caja' || p.entrega.tipo === 'recojo'; });
    var medio = p.pago ? p.pago.medio : (mediosOk.find(function (m) { return m.operacion; }) || mediosOk[0]).id;
    C.panel({
      titulo: 'Pasar a venta el pedido ' + p.id,
      html: '<div class="vuelto"><span class="medio">La venta</span><b>' + C.soles(total) + '</b></div>' +
        (p.entrega.tipo === 'domicilio' ? '<p class="suave chico" style="margin:0">El envío, ' + C.soles(p.entrega.costo) + ', va aparte del comprobante. ' + PROP + '</p>' : '') +
        (falta.length ? '<p class="aviso error">' + C.ic('alert', 'ic-16') + '<span>No alcanza en ' + e(C.sede(p.sede).nombre) + ': ' + e(listaY(falta.map(nombreLinea))) + '. Traiga las prendas antes de venderlas.</span></p>' : '') +
        (modo === 'electronica' ? '<div class="campo"><span class="campo__rotulo" id="r-pcomp">Comprobante</span><div class="segmento segmento-ancho" role="radiogroup" aria-labelledby="r-pcomp" id="o4-comp">' +
          ['boleta', 'factura'].map(function (c) { return '<button type="button" role="radio" aria-checked="' + (comp === c) + '" data-c="' + c + '"' + (c === 'factura' && !cl.ruc ? ' disabled' : '') + '>' + e(C.tipoComp(c).nombre) + '</button>'; }).join('') + '</div>' +
          (!cl.ruc ? '<span class="campo__nota">Para factura, el cliente necesita RUC.</span>' : '') + '</div>'
          : '<p class="aviso info">' + C.ic('file-text', 'ic-16') + '<span>' + (modo === 'talonario' ? 'Su negocio entrega boleta de talonario: llénela aparte.' : 'Su negocio todavía no emite comprobantes: la venta queda anotada.') + '</span></p>') +
        (p.pago ? '<p class="aviso ok">' + C.ic('circle-check', 'ic-16') + '<span>Ya pagó con ' + e(C.medio(p.pago.medio).nombre.toLowerCase()) + ' ' + C.diaHora(p.pago.fecha).toLowerCase() + '.</span></p>'
          : '<div class="campo"><span class="campo__rotulo" id="r-pmed">¿Cómo le pagó?</span><div class="opciones" role="radiogroup" aria-labelledby="r-pmed" id="o4-med">' + mediosOk.map(function (m) {
              return '<button type="button" class="opcion" role="radio" aria-checked="' + (m.id === medio) + '" data-m="' + m.id + '">' + C.ic(m.icono) + e(m.nombre) + '</button>'; }).join('') + '</div></div>' +
            '<div class="campo" id="o4-op-campo"><label for="o4-op">Número de operación</label><input class="control mono" id="o4-op" inputmode="numeric" autocomplete="off" placeholder="Lo ve en la constancia del pago"><div id="o4-op-err"></div></div>') +
        '<p class="medio chico" style="margin:0">Sale el stock de ' + e(C.sede(p.sede).nombre) + ' y la venta queda a nombre de ' + e(C.persona(C.E.sesion.persona).nombre) + '.</p>',
      pie: '<button class="btn btn-principal" id="o4-ok-venta"' + (falta.length ? ' aria-disabled="true"' : '') + '>' + C.ic('receipt') + 'Registrar la venta</button>',
      alMontar: function (pn) {
        var sc = pn.querySelector('#o4-comp');
        if (sc) sc.addEventListener('click', function (ev) { var b = ev.target.closest('[data-c]'); if (!b || b.disabled) return; comp = b.dataset.c; marcarUno(sc, '[data-c]', b); });
        var sm = pn.querySelector('#o4-med'), opc = pn.querySelector('#o4-op-campo');
        function verOp() { if (opc) opc.hidden = !C.medio(medio).operacion; }
        verOp();
        if (sm) sm.addEventListener('click', function (ev) { var b = ev.target.closest('[data-m]'); if (!b) return; medio = b.dataset.m; marcarUno(sm, '[data-m]', b); verOp(); });
        pn.querySelector('#o4-ok-venta').addEventListener('click', function () {
          if (falta.length) return;
          var op = '', E = C.E;
          if (!p.pago && C.medio(medio).operacion) {
            op = pn.querySelector('#o4-op').value.replace(/\D/g, '');
            var usada = E.ventas.find(function (v) { return v.cobros.some(function (c) { return c.operacion && String(c.operacion) === op; }); });
            if (!op) { error(pn.querySelector('#o4-op-err'), 'Escriba el número de operación.'); pn.querySelector('#o4-op').focus(); return; }
            if (usada) { error(pn.querySelector('#o4-op-err'), 'Ese número ya se usó en la venta ' + e(usada.id) + '. Revíselo.'); pn.querySelector('#o4-op').focus(); return; }
          }
          var antes = foto(), ahora = C.ahora(), yo = E.sesion.persona, cliId = cl.id;
          if (!cliId) {
            cliId = 'pedido-' + p.id.toLowerCase();
            E.clientesNuevos = E.clientesNuevos || [];
            E.clientesNuevos.push({ id: cliId, nombre: cl.nombre, doc: 'Sin documento', celular: cl.celular || '', nota: cl.usuario ? 'En Instagram: ' + cl.usuario : '' });
            p.cliente = cliId;
          }
          var c = modo === 'electronica' ? comp : modo === 'talonario' ? 'talonario' : 'anotada';
          var v = C.nuevaVentaBase({ comp: c, fecha: ahora, cliente: cliId, vendedor: yo, sede: p.sede, lineas: p.lineas.map(function (l) { return { p: l.p, v: l.v, cant: l.cant, precio: l.precio, costo: C.producto(l.p).costo }; }) });
          v.numero = E.contadores[c]++; v.id = C.numeroVenta(v); v.cobro = yo;
          var cobro = { medio: medio, monto: C.totalVenta(v), fecha: ahora };
          if (op || (p.pago && p.pago.operacion)) cobro.operacion = op || p.pago.operacion;
          v.cobros.push(cobro);
          if (v.historial) v.historial.push({ fecha: ahora, texto: 'Llegó por ' + porCanal(p.canal) + ', pedido ' + p.id, quien: yo });
          v.pedido = p.id; v.canal = p.canal;
          E.ventas.push(v);
          p.lineas.forEach(function (l) { var pr = C.producto(l.p); if (!pr.stock[l.v]) pr.stock[l.v] = {}; pr.stock[l.v][p.sede] = (pr.stock[l.v][p.sede] || 0) - l.cant; });
          if (!p.pago) p.pago = { medio: medio, fecha: ahora, monto: totalPed(p), operacion: op || null };
          p.venta = v.id; p.estado = 'pagado';
          nota(p, 'Pasó a venta: ' + v.id);
          listo('Registró la venta ' + v.id + '. ' + (p.entrega.tipo === 'domicilio' ? 'Ahora envíe el pedido.' : 'Cuando lo recoja, márquelo como entregado.'), antes, 'receipt', 8000);
        });
      }
    });
  }

  // Para probar la maqueta: una compra en la tienda en línea, que es de Coddvisor y por eso sí entra sola,
  // ya pagada. Lo que piden por mensaje nunca entra solo: lo anota una persona con «Anotar un pedido».
  function simularPedido() {
    var x = o4(), antes = foto(), t = x.tienda, c = D.canalesPedido.find(function (y) { return y.entraSolo; });
    var a = pedidoDePrueba(), sede = t.sede, pr = C.producto(a.p);
    var clave = (C.variantes(pr).find(function (v) { return libre(pr.id, v.clave, sede) > 0; }) || C.variantes(pr)[0]).clave;
    var z = a.zona ? zonaD(a.zona) : null, zt = z && t.zonas.find(function (y) { return y.id === z.id; });
    var medio = (D.pagosTienda.find(function (m) { return t.pagos[m[0]]; }) || D.pagosTienda[0])[0];
    var pe = { id: 'P-' + String(x.sigPedido++).padStart(4, '0'), canal: c.id, cliente: null, nombre: a.nombre, usuario: null, celular: a.celular, fecha: C.ahora(),
      mensaje: '', lineas: [{ p: pr.id, v: clave, cant: 1, precio: pr.precio }], sede: sede,
      entrega: a.recojo ? { tipo: 'recojo', sede: sede } : { tipo: 'domicilio', zona: z.id, direccion: a.direccion, costo: zt ? zt.costo : z.costo, dias: z.dias },
      estado: 'pagado', separado: { fecha: C.ahora(), quien: null }, pidioPago: null, pago: null, venta: null, envio: null, entregado: null, historial: [llegoPor(c.id, C.ahora())] };
    pe.pago = { medio: medio, fecha: C.ahora(), monto: totalPed(pe), operacion: C.medio(medio).operacion ? String(700000 + x.pedidos.length) : null };
    pe.historial.push({ fecha: C.ahora(), texto: 'Pagó ' + conMedio(medio) + ' en la tienda en línea', quien: null });
    x.pedidos.unshift(pe);
    vistaP.filtro = 'abiertos'; vistaP.canal = 'todos';
    C.guardar(); C.cerrarTodo();
    if (C.actual() === 'pedidos') C.resolver(); else C.ir('pedidos');
    setTimeout(function () { C.aviso('Llegó el pedido ' + pe.id + ' por ' + porCanal(c.id) + '.', { icono: c.icono, boton: 'Deshacer', fn: function () { volver(antes); } }); }, 40);
  }

  // «pre» llena el panel con un caso de ejemplo (uno de D.pedidosDePrueba), para probar la maqueta
  function anotarPedido(pre) {
    var est = { canal: D.canalesPedido.find(function (c) { return !c.entraSolo; }).id, entrega: pre && !pre.recojo ? 'domicilio' : 'recojo' };
    var clientes = C.clientes().filter(function (c) { return c.id !== 'publico'; });
    var prods = C.E.productos.filter(function (p) { return p.activo !== false; });
    C.panel({
      titulo: 'Anotar un pedido',
      html: '<p class="medio" style="margin:0">Para lo que le piden por mensaje.' + (pre ? ' Lo llenamos con un caso de ejemplo: cámbielo o anótelo así.' : '') + '</p>' +
        '<div class="campo"><span class="campo__rotulo" id="r-an-canal">¿Por dónde llegó?</span><div class="segmento segmento-ancho" role="radiogroup" aria-labelledby="r-an-canal" id="an-canal">' +
          D.canalesPedido.filter(function (c) { return !c.entraSolo; }).map(function (c) { return '<button type="button" role="radio" aria-checked="' + (c.id === est.canal) + '" data-v="' + c.id + '">' + C.ic(c.icono, 'ic-16') + e(c.nombre) + '</button>'; }).join('') + '</div></div>' +
        '<div class="campo"><label for="an-cli">Cliente</label><select class="control" id="an-cli">' + clientes.map(function (c) { return '<option value="' + e(c.id) + '">' + e(c.nombre) + '</option>'; }).join('') + '<option value=""' + (pre ? ' selected' : '') + '>Otra persona</option></select></div>' +
        '<div class="fila-campos" id="an-nuevo" hidden><div class="campo"><label for="an-nom">Nombre</label><input class="control" id="an-nom" value="' + e(pre ? pre.nombre : '') + '"></div><div class="campo"><label for="an-cel">Celular o usuario</label><input class="control" id="an-cel" value="' + e(pre ? pre.celular : '') + '"></div></div>' +
        '<div class="fila-campos"><div class="campo"><label for="an-prod">Producto</label><select class="control" id="an-prod">' + prods.map(function (p) { return '<option value="' + p.id + '"' + (pre && pre.p === p.id ? ' selected' : '') + '>' + e(p.nombre) + '</option>'; }).join('') + '</select></div>' +
          '<div class="campo"><label for="an-var">Talla y color</label><select class="control" id="an-var"></select></div></div>' +
        '<div class="campo"><span class="campo__rotulo">Cantidad</span><div class="paso" style="align-self:flex-start"><button type="button" data-d="-1" aria-label="Una menos">' + C.ic('minus', 'ic-16') + '</button><input id="an-cant" inputmode="numeric" value="1" aria-label="Cantidad"><button type="button" data-d="1" aria-label="Una más">' + C.ic('plus', 'ic-16') + '</button></div></div>' +
        '<div class="campo"><span class="campo__rotulo" id="r-an-ent">Entrega</span><div class="segmento segmento-ancho" role="radiogroup" aria-labelledby="r-an-ent" id="an-ent">' +
          [['recojo', 'Recoge en tienda'], ['domicilio', 'A domicilio']].map(function (y) { return '<button type="button" role="radio" aria-checked="' + (y[0] === est.entrega) + '" data-v="' + y[0] + '">' + y[1] + '</button>'; }).join('') + '</div></div>' +
        '<div class="campo"><label for="an-sede">Sale del stock de</label><select class="control" id="an-sede">' + D.sedes.map(function (s) { return '<option value="' + s.id + '"' + (s.id === C.E.sesion.sede ? ' selected' : '') + '>Sede ' + e(s.nombre) + '</option>'; }).join('') + '</select></div>' +
        '<div id="an-dom" hidden class="bloque"><div class="campo"><label for="an-zona">Zona</label><select class="control" id="an-zona">' + o4().tienda.zonas.map(function (z) { return '<option value="' + z.id + '"' + (pre && pre.zona === z.id ? ' selected' : '') + '>' + e(zonaD(z.id).nombre) + ', ' + e(C.soles(z.costo)) + '</option>'; }).join('') + '</select></div>' +
          '<div class="campo"><label for="an-dir">Dirección</label><input class="control" id="an-dir" value="' + e(pre && pre.direccion || '') + '"></div></div>' +
        '<div class="campo"><label for="an-msg">Lo que escribió (si quiere)</label><textarea class="control" id="an-msg" rows="3"></textarea></div><div id="an-err"></div>',
      pie: '<button class="btn btn-principal" id="an-ok">' + C.ic('plus') + 'Anotar el pedido</button>',
      alMontar: function (pn) {
        function seg(id, k) { pn.querySelector(id).addEventListener('click', function (ev) { var b = ev.target.closest('[data-v]'); if (!b) return; est[k] = b.dataset.v; marcarUno(pn, id + ' [data-v]', b); ver(); }); }
        function variantes() {
          var pr = C.producto(pn.querySelector('#an-prod').value), sede = pn.querySelector('#an-sede').value;
          pn.querySelector('#an-var').innerHTML = C.variantes(pr).map(function (v) { return '<option value="' + e(v.clave) + '">' + e(C.etiquetaVariante(pr, v.clave) || 'Uno solo') + ', hay ' + C.stockVar(pr, v.clave, sede) + '</option>'; }).join('');
        }
        function ver() { pn.querySelector('#an-nuevo').hidden = !!pn.querySelector('#an-cli').value; pn.querySelector('#an-dom').hidden = est.entrega !== 'domicilio'; }
        seg('#an-canal', 'canal'); seg('#an-ent', 'entrega');
        variantes(); ver();
        if (pre) {
          // El caso de ejemplo pide la primera talla que hay libre, y trae lo que el cliente escribió
          var prE = C.producto(pre.p), sedeE = pn.querySelector('#an-sede').value;
          var libreE = C.variantes(prE).find(function (v) { return libre(prE.id, v.clave, sedeE) > 0; }) || C.variantes(prE)[0];
          pn.querySelector('#an-var').value = libreE.clave;
          pn.querySelector('#an-msg').value = pre.msg.replace('{v}', variante(prE, libreE.clave));
        }
        pn.querySelector('#an-prod').addEventListener('change', variantes);
        pn.querySelector('#an-sede').addEventListener('change', variantes);
        pn.querySelector('#an-cli').addEventListener('change', ver);
        var cant = pn.querySelector('#an-cant');
        pn.querySelectorAll('.paso [data-d]').forEach(function (b) { b.addEventListener('click', function () { cant.value = Math.max(1, (parseInt(cant.value, 10) || 1) + +b.dataset.d); }); });
        pn.querySelector('#an-ok').addEventListener('click', function () {
          var cli = pn.querySelector('#an-cli').value, nom = pn.querySelector('#an-nom').value.trim(), cel = pn.querySelector('#an-cel').value.trim();
          if (!cli && !nom) { error(pn.querySelector('#an-err'), 'Escriba el nombre de la persona.'); pn.querySelector('#an-nom').focus(); return; }
          if (est.entrega === 'domicilio' && !pn.querySelector('#an-dir').value.trim()) { error(pn.querySelector('#an-err'), 'Escriba la dirección de entrega.'); pn.querySelector('#an-dir').focus(); return; }
          var x = o4(), antes = foto(), pr = C.producto(pn.querySelector('#an-prod').value), sede = pn.querySelector('#an-sede').value;
          var zid = pn.querySelector('#an-zona').value, zt = x.tienda.zonas.find(function (y) { return y.id === zid; });
          var pe = { id: 'P-' + String(x.sigPedido++).padStart(4, '0'), canal: est.canal, cliente: cli || null, nombre: cli ? null : nom, usuario: !cli && cel.charAt(0) === '@' ? cel : null, celular: !cli && cel.charAt(0) !== '@' ? cel : null,
            fecha: C.ahora(), mensaje: pn.querySelector('#an-msg').value.trim(), lineas: [{ p: pr.id, v: pn.querySelector('#an-var').value, cant: Math.max(1, parseInt(cant.value, 10) || 1), precio: pr.precio }], sede: sede,
            entrega: est.entrega === 'recojo' ? { tipo: 'recojo', sede: sede } : { tipo: 'domicilio', zona: zid, direccion: pn.querySelector('#an-dir').value.trim(), costo: zt.costo, dias: zonaD(zid).dias },
            estado: 'nuevo', separado: null, pidioPago: null, pago: null, venta: null, envio: null, entregado: null, historial: [llegoPor(est.canal, C.ahora(), C.E.sesion.persona)] };
          x.pedidos.unshift(pe);
          C.guardar(); C.cerrarTodo(); C.ir('pedido-' + pe.id);
          setTimeout(function () { C.aviso('Anotó el pedido ' + pe.id + '. Ahora sepárelo y pida el pago.', { icono: 'inbox', boton: 'Deshacer', fn: function () { volver(antes); C.ir('pedidos'); } }); }, 40);
        });
      }
    });
  }

  /* ======================================================================
     La tienda en línea: activarla, qué se publica, entrega, pagos y vista previa (ola 4)
     ====================================================================== */
  var vistaT = { cel: 'catalogo', prod: null, clave: null, zona: null, entrega: 'domicilio', pago: null };
  // El primer medio de pago que la tienda tiene encendido, de los de D.pagosTienda
  function pagoTienda(t) { return (D.pagosTienda.find(function (m) { return t.pagos[m[0]]; }) || D.pagosTienda[0])[0]; }
  function stockTienda(p) { var s = o4().tienda.sede; return suma(C.variantes(p), function (v) { return Math.max(0, libre(p.id, v.clave, s)); }); }

  C.ruta('tienda-en-linea', function () {
    var x = o4(), t = x.tienda, puede = C.yoPuedo('canales'), dis = puede ? '' : ' disabled';
    var prods = C.E.productos.filter(function (p) { return p.activo !== false; });
    var pedidosT = x.pedidos.filter(function (p) { return p.canal === 'tienda'; });
    var html = '<div class="pagina">' +
      C.encabezado({ titulo: 'Tienda en línea', bajada: t.activa
          ? C.estadoHTML({ t: t.desde ? 'Activa desde el ' + C.fecha(t.desde) : 'Activa', tono: 'ok', ic: 'circle-check' }) + ' <span class="mono medio">' + e(D.tiendaDireccion) + '</span>'
          : C.estadoHTML({ t: 'Apagada: sus clientes todavía no la ven', tono: 'neutro', ic: 'lock' }),
        acciones: (t.activa ? '<a class="btn btn-2" href="#pedidos">' + C.ic('inbox') + 'Sus pedidos</a>' + (puede ? mas('tienda-menu') : '') +
            '<button class="btn btn-principal" data-accion="o4-copiar" data-texto="' + e(D.tiendaDireccion) + '">' + C.ic('copy') + 'Copiar la dirección</button>'
          : (puede ? '<button class="btn btn-principal" data-accion="tienda-activar">' + C.ic('globe') + 'Activar su tienda</button>' : '')) }) +
      (!t.activa ? '<section class="tarjeta bloque o4-hero"><h2>Venda también por internet, con el mismo stock</h2><ul class="primeros-pasos o4-tres">' +
          '<li class="primer-paso"><span class="tarea__ico">' + C.ic('package') + '</span><span><b>Sus prendas, con el stock de su tienda</b><span class="medio chico">Lo que vende en línea sale de la misma sede. Una talla sin stock se ve agotada.</span></span></li>' +
          '<li class="primer-paso"><span class="tarea__ico">' + C.ic('truck') + '</span><span><b>A domicilio o recojo en tienda</b><span class="medio chico">Usted pone el costo de cada zona.</span></span></li>' +
          '<li class="primer-paso"><span class="tarea__ico">' + C.ic('smartphone') + '</span><span><b>Le pagan ' + e(D.pagosTienda.map(function (m) { return m[2]; }).join(' o ')) + '</b><span class="medio chico">Y el pedido entra solo a la misma bandeja donde anota los de WhatsApp e Instagram.</span></span></li></ul>' +
          (puede ? '' : '<p class="suave chico" style="margin:0">Para activarla hace falta ' + e(elPermiso('canales')) + '.</p>') + '</section>' :
        '<section class="cifras" aria-label="Su tienda en línea">' + cifra('Productos a la vista', C.numero(publicados().length) + ' de ' + C.numero(prods.length)) +
          cifra('Pedidos de la tienda', C.numero(pedidosT.length), C.soles(suma(pedidosT, totalPed))) +
          cifra('Por atender', C.numero(pedidosT.filter(abierto).length)) + '</section>') +
      '<div class="dos-col"><div class="bloque">' +
        '<section class="tarjeta bloque" aria-labelledby="t-pub"><div class="bloque__enc"><h2 id="t-pub">Qué productos se ven</h2><span class="suave chico" id="t-pub-n">' + C.numero(publicados().length) + ' de ' + C.numero(prods.length) + '</span></div>' +
          '<div class="campo"><label for="t-sede">Vende con el stock de</label><select class="control control-auto" id="t-sede" data-cambio="tienda-sede"' + dis + '>' + D.sedes.map(function (s) { return '<option value="' + s.id + '"' + (s.id === t.sede ? ' selected' : '') + '>Sede ' + e(s.nombre) + '</option>'; }).join('') + '</select>' +
            '<span class="campo__nota">Lo que se vende en línea sale de esa sede. Lo separado para un pedido no se ofrece.</span></div>' +
          '<div class="lista-simple">' + prods.map(function (p) {
            var n = stockTienda(p), on = !!t.publicados[p.id];
            return '<div class="fila-ajuste fila-interruptor">' + C.mini(p) + '<span class="fila-ajuste__texto"><b>' + e(p.nombre) + '</b><span class="suave chico">' + C.soles(p.precio) + ', ' + (n > 0 ? C.cuenta(n, 'prenda', 'prendas') + ' en ' + e(C.sede(t.sede).nombre) : 'sin stock: se ve agotado') + '</span></span>' +
              '<span class="fila-ajuste__fin"><label class="interruptor"><input type="checkbox" data-cambio="tienda-pub" data-id="' + p.id + '"' + (on ? ' checked' : '') + dis + ' aria-label="Mostrar ' + e(p.nombre) + '"><span class="pista"></span></label></span></div>';
          }).join('') + '</div></section>' +
        '<section class="tarjeta bloque" aria-labelledby="t-ent"><h2 id="t-ent">Entrega</h2>' +
          '<h3 class="rotulo">Recojo en tienda</h3><div class="lista-simple">' + D.sedes.map(function (s) {
            return '<div class="fila-ajuste fila-interruptor"><span class="tarea__ico">' + C.ic('store') + '</span><span class="fila-ajuste__texto"><b>Sede ' + e(s.nombre) + '</b><span class="suave chico">' + e(s.direccion) + '. Sin costo.</span></span>' +
              '<span class="fila-ajuste__fin"><label class="interruptor"><input type="checkbox" data-cambio="tienda-recojo" data-id="' + s.id + '"' + (t.recojo[s.id] ? ' checked' : '') + dis + ' aria-label="Recojo en ' + e(s.nombre) + '"><span class="pista"></span></label></span></div>';
          }).join('') + '</div>' +
          '<h3 class="rotulo">A domicilio, por zona ' + PROP + '</h3><div class="lista-simple">' + t.zonas.map(function (z) {
            var d = zonaD(z.id);
            return '<div class="fila-ajuste fila-interruptor o4-zona"><span class="tarea__ico">' + C.ic('map-pin') + '</span><span class="fila-ajuste__texto"><b>' + e(d.nombre) + '</b><span class="suave chico">' + e(d.d) + '. Llega en ' + C.cuenta(d.dias, 'día', 'días') + '.</span></span>' +
              '<span class="fila-ajuste__fin"><label class="oculto" for="z-' + z.id + '">Costo de envío a ' + e(d.nombre) + '</label><input class="control control-monto o4-costo" id="z-' + z.id + '" inputmode="decimal" value="' + e(C.soles(z.costo)) + '" data-cambio="tienda-costo" data-id="' + z.id + '"' + dis + '>' +
              '<label class="interruptor"><input type="checkbox" data-cambio="tienda-zona" data-id="' + z.id + '"' + (z.activa ? ' checked' : '') + dis + ' aria-label="Enviar a ' + e(d.nombre) + '"><span class="pista"></span></label></span></div>';
          }).join('') + '</div><p class="campo__nota">El costo lo paga el cliente y se suma a su pedido. Los costos que trae son de ejemplo.</p></section>' +
        // Una fila por cada medio de D.pagosTienda. Lo que dice cada una sale del medio: si deja número de operación o si cobra comisión
        '<section class="tarjeta bloque" aria-labelledby="t-tpago"><h2 id="t-tpago">Cómo le pagan</h2><div class="lista-simple">' + D.pagosTienda.map(function (m) {
          var md = C.medio(m[0]);
          var nota = md.operacion ? 'Al ' + e(C.E.negocioDatos.telefono) + '. El cliente pone su número de operación y usted lo confirma.'
            : md.comision ? 'De cada pago se descuenta ' + C.pct(md.comision) + '. En la maqueta, el pago es de prueba.' : 'En la maqueta, el pago es de prueba.';
          return '<div class="fila-ajuste fila-interruptor"><span class="tarea__ico">' + C.ic(md.icono) + '</span><span class="fila-ajuste__texto"><b>' + e(m[1]) + '</b><span class="suave chico">' + nota + '</span></span>' +
            '<span class="fila-ajuste__fin"><label class="interruptor"><input type="checkbox" data-cambio="tienda-pago" data-id="' + m[0] + '"' + (t.pagos[m[0]] ? ' checked' : '') + dis + ' aria-label="' + e(m[1]) + '"><span class="pista"></span></label></span></div>';
        }).join('') + '</div></section>' +
      '</div><aside class="pegado o4-previa" aria-label="Vista previa en el celular"><div class="bloque__enc"><h2>Así la ve su cliente</h2><span class="etiqueta">Vista previa</span></div><div id="o4-cel"></div></aside></div></div>';
    C.pantalla({ titulo: 'Tienda en línea', activo: 'ventas', html: html });
    pintarCel();
  });

  // La vista previa del celular: el catálogo, una prenda y el pedido, como lo ve el cliente
  function pintarCel() {
    var cont = document.getElementById('o4-cel'); if (!cont) return;
    var x = o4(), t = x.tienda, lista = publicados(), html;
    if (vistaT.cel === 'producto' && vistaT.prod) {
      var p = C.producto(vistaT.prod), vs = C.variantes(p), conEjes = vs.length > 1 || (vs[0] && vs[0].clave);
      html = '<button class="o4-cel__volver" data-accion="cel-ir" data-v="catalogo">' + C.ic('arrow-left', 'ic-16') + 'Volver</button>' +
        '<div class="o4-cel__foto">' + C.mini(p, 'mini-72') + '</div><b class="o4-cel__nombre">' + e(p.nombre) + '</b><span class="o4-cel__precio num">' + C.soles(p.precio) + '</span>' +
        (conEjes ? '<span class="o4-cel__rot">Talla y color</span><div class="o4-cel__tallas">' + vs.map(function (v) {
          var n = libre(p.id, v.clave, t.sede);
          return '<button class="o4-cel__op" data-accion="cel-talla" data-v="' + e(v.clave) + '"' + (n > 0 ? '' : ' disabled') + ' aria-pressed="' + (vistaT.clave === v.clave) + '">' + e(C.etiquetaVariante(p, v.clave)) + '</button>';
        }).join('') + '</div>' : '') +
        '<button class="o4-cel__btn" data-accion="cel-ir" data-v="pedido"' + (vistaT.clave != null ? '' : ' disabled') + '>' + C.ic('shopping-cart', 'ic-16') + 'Pedir</button>';
    } else if (vistaT.cel === 'pedido' && vistaT.prod) {
      var pp = C.producto(vistaT.prod), zonas = t.zonas.filter(function (z) { return z.activa; }), sedes = D.sedes.filter(function (s) { return t.recojo[s.id]; });
      if (!zonas.length) vistaT.entrega = 'recojo'; else if (!sedes.length) vistaT.entrega = 'domicilio';
      if (!zonas.find(function (z) { return z.id === vistaT.zona; }) && zonas[0]) vistaT.zona = zonas[0].id;
      if (!t.pagos[vistaT.pago]) vistaT.pago = pagoTienda(t);
      var zz = zonas.find(function (z) { return z.id === vistaT.zona; }), envio = vistaT.entrega === 'domicilio' && zz ? zz.costo : 0;
      html = '<button class="o4-cel__volver" data-accion="cel-ir" data-v="producto">' + C.ic('arrow-left', 'ic-16') + 'Volver</button>' +
        '<b class="o4-cel__nombre">Su pedido</b><div class="o4-cel__fila">' + C.mini(pp) + '<span>' + e(pp.nombre) + '<br><span class="suave">' + e(C.etiquetaVariante(pp, vistaT.clave) || '') + '</span></span><b class="num">' + C.soles(pp.precio) + '</b></div>' +
        '<span class="o4-cel__rot">Entrega</span><div class="o4-cel__tallas">' +
          (zonas.length ? '<button class="o4-cel__op" data-accion="cel-entrega" data-v="domicilio" aria-pressed="' + (vistaT.entrega === 'domicilio') + '">A domicilio</button>' : '') +
          (sedes.length ? '<button class="o4-cel__op" data-accion="cel-entrega" data-v="recojo" aria-pressed="' + (vistaT.entrega === 'recojo') + '">Recojo en tienda</button>' : '') + '</div>' +
        (vistaT.entrega === 'domicilio' ? '<label class="oculto" for="cel-zona">Zona</label><select class="o4-cel__select" id="cel-zona" data-cambio="cel-zona">' + zonas.map(function (z) { return '<option value="' + z.id + '"' + (z.id === vistaT.zona ? ' selected' : '') + '>' + e(zonaD(z.id).nombre) + ', ' + e(C.soles(z.costo)) + '</option>'; }).join('') + '</select>'
          : '<span class="suave chico">En la sede ' + e(sedes.map(function (s) { return s.nombre; }).join(' o ')) + ', sin costo.</span>') +
        '<span class="o4-cel__rot">Pago</span><div class="o4-cel__tallas">' + D.pagosTienda.filter(function (m) { return t.pagos[m[0]]; }).map(function (m) {
          return '<button class="o4-cel__op" data-accion="cel-pago" data-v="' + m[0] + '" aria-pressed="' + (vistaT.pago === m[0]) + '">' + e(m[1]) + '</button>'; }).join('') + '</div>' +
        '<dl class="o4-cel__total"><dt>Prenda</dt><dd class="num">' + C.soles(pp.precio) + '</dd><dt>Envío</dt><dd class="num">' + C.soles(envio) + '</dd><dt><b>Total</b></dt><dd class="num"><b>' + C.soles(pp.precio + envio) + '</b></dd></dl>' +
        '<button class="o4-cel__btn" data-accion="cel-pedir">' + C.ic('check', 'ic-16') + 'Pagar ' + C.soles(pp.precio + envio) + '</button>' +
        (t.activa ? '' : '<span class="suave chico o4-centro">Su tienda está apagada: el pedido es de prueba.</span>');
    } else {
      html = '<div class="o4-cel__cab"><b>' + e(C.negocio().nombre) + '</b>' + C.ic('shopping-cart', 'ic-16') + '</div>' +
        '<div class="o4-cel__busca">' + C.ic('search', 'ic-16') + '<span>Buscar</span></div>' +
        (lista.length ? '<div class="o4-cel__grilla">' + lista.map(function (p) {
          var n = stockTienda(p);
          return '<button class="o4-cel__prod" data-accion="cel-prod" data-id="' + p.id + '"' + (n > 0 ? '' : ' aria-disabled="true"') + '>' + C.mini(p, 'mini-72') + '<span class="o4-cel__pnom">' + e(p.nombre) + '</span>' +
            '<span class="num o4-cel__pprecio">' + (n > 0 ? C.soles(p.precio) : 'Agotado') + '</span></button>';
        }).join('') + '</div>' : '<p class="suave chico o4-centro">Todavía no muestra ningún producto.</p>');
    }
    cont.innerHTML = '<div class="o4-cel"><div class="o4-cel__barra"><span class="mono">' + e(D.tiendaDireccion) + '</span></div><div class="o4-cel__pantalla">' + html + '</div></div>';
  }

  Object.assign(C.acciones, {
    'tienda-activar': function () {
      var t = o4().tienda;
      C.panel({
        titulo: 'Activar su tienda en línea',
        html: '<dl class="resumen-filas resumen-izq"><dt>Dirección</dt><dd class="mono">' + e(D.tiendaDireccion) + '</dd><dt>Productos</dt><dd>' + C.cuenta(publicados().length, 'producto', 'productos') + '</dd>' +
            '<dt>Stock de</dt><dd>Sede ' + e(C.sede(t.sede).nombre) + '</dd><dt>Entrega</dt><dd>' + C.cuenta(t.zonas.filter(function (z) { return z.activa; }).length, 'zona', 'zonas') + ' a domicilio y recojo en ' + C.cuenta(D.sedes.filter(function (s) { return t.recojo[s.id]; }).length, 'sede', 'sedes') + '</dd>' +
            '<dt>Pagos</dt><dd>' + e(listaY(D.pagosTienda.filter(function (m) { return t.pagos[m[0]]; }).map(function (m) { return m[1]; }))) + '</dd></dl>' +
          '<p class="medio" style="margin:0">Desde que la active, cualquiera con la dirección ve sus prendas y puede comprar. Puede apagarla cuando quiera.</p>' +
          '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>La dirección es de ejemplo: la maqueta no publica nada en internet.</span></p>',
        pie: '<button class="btn btn-principal" id="o4-ok-act">' + C.ic('globe') + 'Activar</button>',
        alMontar: function (p) {
          p.querySelector('#o4-ok-act').addEventListener('click', function () {
            var antes = foto(); t.activa = true; t.desde = C.ahora(); t.quien = C.E.sesion.persona;
            listo('Su tienda en línea está activa. Sus pedidos entran a «Pedidos».', antes, 'globe', 8000);
          });
        }
      });
    },
    'tienda-menu': function (el) {
      C.menu(el, [
        { titulo: 'Para probar la maqueta' },
        { t: 'Compran en la tienda', icono: 'shopping-cart', fn: function () { simularPedido(); } },
        '-', { t: 'Apagar la tienda', icono: 'lock', fn: function () { var antes = foto(), t = o4().tienda; t.activa = false; listo('Apagó su tienda en línea. Los pedidos que ya llegaron siguen en la bandeja.', antes, 'lock'); } }
      ], 'der');
    },
    'tienda-sede': function (el) { var antes = foto(); o4().tienda.sede = el.value; listo('Ahora vende en línea con el stock de ' + C.sede(el.value).nombre + '.', antes, 'store'); },
    'tienda-pub': function (el) {
      var t = o4().tienda; t.publicados[el.dataset.id] = el.checked; C.guardar();
      var n = document.getElementById('t-pub-n'); if (n) n.textContent = C.numero(publicados().length) + ' de ' + C.numero(C.E.productos.filter(function (p) { return p.activo !== false; }).length);
      pintarCel();
    },
    'tienda-recojo': function (el) { o4().tienda.recojo[el.dataset.id] = el.checked; C.guardar(); pintarCel(); },
    'tienda-zona': function (el) { var z = o4().tienda.zonas.find(function (y) { return y.id === el.dataset.id; }); z.activa = el.checked; C.guardar(); pintarCel(); },
    'tienda-pago': function (el) {
      var t = o4().tienda;
      if (!el.checked && !Object.keys(t.pagos).some(function (k) { return k !== el.dataset.id && t.pagos[k]; })) { el.checked = true; C.aviso('Deje al menos una forma de pago.', { icono: 'alert' }); return; }
      t.pagos[el.dataset.id] = el.checked; C.guardar(); pintarCel();
    },
    'tienda-costo': function (el) {
      var z = o4().tienda.zonas.find(function (y) { return y.id === el.dataset.id; }), n = C.leerMonto(el.value);
      if (!isNaN(n) && n >= 0) {
        var antes = z.costo; z.costo = redondo(n); C.guardar();
        if (antes !== z.costo) C.aviso('El envío a ' + zonaD(z.id).nombre + ' ahora cuesta ' + C.soles(z.costo) + '.', { icono: 'map-pin', boton: 'Deshacer', fn: function () { z.costo = antes; C.guardar(); C.resolver(); } });
      }
      el.value = C.soles(z.costo); pintarCel();
    },
    'cel-ir': function (el) { vistaT.cel = el.dataset.v; pintarCel(); },
    'cel-prod': function (el) {
      if (el.getAttribute('aria-disabled') === 'true') return;
      var p = C.producto(el.dataset.id), vs = C.variantes(p);
      vistaT.cel = 'producto'; vistaT.prod = p.id; vistaT.clave = vs.length === 1 ? vs[0].clave : null; pintarCel();
    },
    'cel-talla': function (el) { vistaT.clave = el.dataset.v; pintarCel(); },
    'cel-entrega': function (el) { vistaT.entrega = el.dataset.v; pintarCel(); },
    'cel-zona': function (el) { vistaT.zona = el.value; pintarCel(); },
    'cel-pago': function (el) { vistaT.pago = el.dataset.v; pintarCel(); },
    'cel-pedir': function () {
      var x = o4(), t = x.tienda, pr = C.producto(vistaT.prod), antes = foto();
      var zz = t.zonas.find(function (z) { return z.id === vistaT.zona; }), sedes = D.sedes.filter(function (s) { return t.recojo[s.id]; });
      var cn = D.canalesPedido.find(function (y) { return y.entraSolo; });
      var pe = { id: 'P-' + String(x.sigPedido++).padStart(4, '0'), canal: cn.id, cliente: null, nombre: 'Cliente de prueba', usuario: null, celular: '987 000 000', fecha: C.ahora(), mensaje: '',
        lineas: [{ p: pr.id, v: vistaT.clave, cant: 1, precio: pr.precio }], sede: t.sede,
        entrega: vistaT.entrega === 'domicilio' && zz ? { tipo: 'domicilio', zona: zz.id, direccion: 'Dirección de prueba', costo: zz.costo, dias: zonaD(zz.id).dias } : { tipo: 'recojo', sede: (sedes[0] || D.sedes[0]).id },
        estado: 'pagado', separado: { fecha: C.ahora(), quien: null }, pidioPago: null, pago: null, venta: null, envio: null, entregado: null,
        historial: [llegoPor(cn.id, C.ahora())] };
      pe.pago = { medio: vistaT.pago, fecha: C.ahora(), monto: totalPed(pe), operacion: C.medio(vistaT.pago).operacion ? String(710000 + x.pedidos.length) : null };
      pe.historial.push({ fecha: C.ahora(), texto: 'Pagó ' + conMedio(vistaT.pago) + ' en la tienda en línea', quien: null });
      x.pedidos.unshift(pe);
      vistaT.cel = 'catalogo'; vistaT.prod = null; vistaT.clave = null;
      C.guardar(); C.resolver();
      C.aviso('Llegó el pedido ' + pe.id + ' de su tienda en línea, ya pagado.', { icono: 'globe', boton: 'Deshacer', fn: function () { volver(antes); }, ms: 8000 });
    }
  });

  /* ======================================================================
     Ferias: un lugar temporal con su mercadería, su caja y su resultado (ola 4)
     ====================================================================== */
  var vistaF = { pestana: 'resultado' };
  function estadoFeria(f) {
    if (f.cerrada) return { id: 'cerrada', t: 'Terminó el ' + C.fecha(f.hasta), tono: 'neutro', ic: 'circle-check' };
    var ahora = C.ahora();
    if (ahora < f.desde) return { id: 'antes', t: 'Empieza ' + C.cuando(f.desde, '', '').trim(), tono: 'neutro', ic: 'calendar' };
    if (ahora > f.hasta) return { id: 'falta', t: 'Terminó: falta regresar lo que sobró', tono: 'aviso', ic: 'alert' };
    return { id: 'curso', t: 'En curso hasta el ' + C.fecha(f.hasta), tono: 'ok', ic: 'tent' };
  }
  function fechasFeria(f) { var a = C.diaMes(f.desde), b = C.diaMes(f.hasta); return a === b ? 'el ' + a : 'del ' + a + ' al ' + b; }
  function vendidoF(f) { return suma(f.ventas, function (v) { return v.monto; }); }
  function costoF(f) { return suma(f.ventas, function (v) { return suma(v.lineas, function (l) { return l.cant * (l.costo || 0); }); }); }
  function gastosF(f) { return suma(f.caja.gastos, function (g) { return g.monto; }); }
  function unidadesF(f) { return suma(f.ventas, function (v) { return suma(v.lineas, function (l) { return l.cant; }); }); }
  function stockF(f) { return suma(Object.keys(f.stock), function (pid) { return prendasCant(f.stock[pid]); }); }
  function trasladosF(f, dir) { var l = 'feria-' + f.id; return o4().traslados.filter(function (t) { return t.estado !== 'cancelado' && (dir === 'llega' ? t.a === l : t.de === l); }); }
  function prendasT(t) { return t.recibido ? suma(t.recibido, prendasCant) : prendasLineas(t.lineas); }
  function cajaHoy(f) {
    var hoy = f.ventas.filter(function (v) { return C.diasHasta(v.fecha) === 0; }), gh = f.caja.gastos.filter(function (g) { return g.caja && C.diasHasta(g.fecha) === 0; });
    var por = {};
    hoy.forEach(function (v) { por[v.medio] = (por[v.medio] || 0) + v.monto; });
    var gastos = suma(gh, function (g) { return g.monto; });
    return { por: por, gastos: gastos, esperado: redondo((f.caja.abierta ? f.caja.fondo : 0) + (por.efectivo || 0) - gastos), ventas: hoy };
  }

  C.ruta('ferias', function () {
    var x = o4(), puede = C.yoPuedo('trasladar'), ver = verCostos();
    var grupos = [['En curso', x.ferias.filter(function (f) { var s = estadoFeria(f).id; return s === 'curso' || s === 'falta'; })],
      ['Próximas', x.ferias.filter(function (f) { return estadoFeria(f).id === 'antes'; })],
      ['Terminadas', x.ferias.filter(function (f) { return estadoFeria(f).id === 'cerrada'; })]];
    var html = '<div class="pagina">' +
      C.encabezado({ titulo: 'Ferias', bajada: '<span class="medio">Lleve mercadería a una feria, venda con su caja y vea cuánto le dejó.</span>',
        acciones: puede ? '<button class="btn btn-principal" data-accion="feria-nueva">' + C.ic('plus') + 'Nueva feria</button>' : '' });
    if (!x.ferias.length) html += '<div class="tarjeta-plana">' + C.vacio({ icono: 'tent', titulo: 'Todavía no va a ninguna feria', texto: 'Cree la feria con su lugar y sus fechas, y lleve la mercadería con un traslado.', boton: puede ? '<button class="btn btn-2" data-accion="feria-nueva">' + C.ic('plus') + 'Nueva feria</button>' : '' }) + '</div>';
    grupos.forEach(function (g) {
      if (!g[1].length) return;
      html += '<section class="bloque" aria-label="' + e(g[0]) + '"><h2>' + e(g[0]) + '</h2><div class="o4-tarjetas">' + g[1].map(function (f) {
        var st = estadoFeria(f);
        return '<a class="tarjeta o4-feria" href="#feria-' + e(f.id) + '"><span class="o4-feria__cab"><span class="tarea__ico">' + C.ic('tent') + '</span><b>' + e(f.nombre) + '</b></span>' +
          '<span class="suave chico o4-con-ico">' + C.ic('map-pin', 'ic-16') + '<span>' + e(f.lugar) + '</span></span><span class="suave chico o4-con-ico">' + C.ic('calendar', 'ic-16') + '<span>' + e(fechasFeria(f).replace(/^./, function (c) { return c.toUpperCase(); })) + '</span></span>' +
          C.estadoHTML(st) +
          '<span class="o4-feria__cifras"><span><span class="rotulo">Vendió</span><b class="num">' + C.soles(vendidoF(f)) + '</b></span>' +
            (st.id === 'cerrada' && ver ? '<span><span class="rotulo">Le dejó</span><b class="num">' + C.soles(vendidoF(f) - costoF(f) - gastosF(f)) + '</b></span>' : '<span><span class="rotulo">Tiene allá</span><b class="num">' + C.prendas(stockF(f)) + '</b></span>') + '</span>' +
          '<span class="o4-feria__pie">' + avatares(f.atienden) + '<span class="suave chico">Atiende' + (f.atienden.length > 1 ? 'n ' : ' ') + e(listaY(f.atienden.map(quien))) + '</span></span></a>';
      }).join('') + '</div></section>';
    });
    html += '<p class="campo__nota">La mercadería va y vuelve con un traslado. Mientras está en la feria no se ve en el stock de sus sedes. ' + PROP + '</p></div>';
    C.pantalla({ titulo: 'Ferias', activo: 'ventas', html: html });
  });

  C.ruta(/^feria-(.+)$/, function (id) {
    var f = feria(id);
    if (!f) { C.rutas['no-existe'](); return; }
    var st = estadoFeria(f), hay = stockF(f), puede = C.yoPuedo('trasladar'), abierta = !f.cerrada;
    var regresar = abierta && hay && puede ? '<button class="btn btn-' + (st.id === 'falta' ? 'principal' : '2') + '" data-accion="feria-regresar" data-id="' + e(f.id) + '">' + C.ic('undo') + 'Regresar lo que sobró</button>' : '';
    var acc = (st.id === 'falta' ? '' : regresar) + (abierta ? mas('feria-menu', f.id) : '') + (st.id === 'falta' ? regresar : '') +
      (abierta && st.id !== 'falta' && puede ? '<button class="btn btn-principal" data-accion="feria-llevar" data-id="' + e(f.id) + '">' + C.ic('truck') + 'Llevar mercadería</button>' : '');
    var html = '<div class="pagina">' +
      C.encabezado({ volver: ['ferias', 'Ferias'], titulo: f.nombre,
        bajada: C.estadoHTML(st) + ' <span class="medio">' + e(f.lugar) + ', ' + e(fechasFeria(f)) + '. Atiende' + (f.atienden.length > 1 ? 'n ' : ' ') + e(listaY(f.atienden.map(function (p) { return C.persona(p).nombre; }))) + '.</span>',
        acciones: acc }) +
      (st.id === 'falta' && hay ? '<div class="aviso aviso-fila">' + C.ic('alert', 'ic-16') + '<span><b>La feria ya terminó y quedan ' + C.prendas(hay) + ' allá.</b> Regréselas a ' + e(C.sede(f.sede).nombre) + ' para venderlas en la tienda.</span></div>' : '') +
      C.pestanas('feria', [['resultado', 'Resultado'], ['mercaderia', 'Mercadería'], ['caja', 'Caja'], ['ventas', 'Ventas']], vistaF.pestana) +
      '<div id="feria-pestana" role="tabpanel" class="bloque"></div></div>';
    C.pantalla({ titulo: f.nombre, activo: 'ventas', html: html });
    pintarFeria(f);
  });

  function pintarFeria(f) {
    var cont = document.getElementById('feria-pestana'); if (!cont) return;
    var ver = verCostos(), html = '', st = estadoFeria(f), abierta = !f.cerrada, puede = C.yoPuedo('trasladar');
    if (vistaF.pestana === 'resultado') {
      var vend = vendidoF(f), cos = costoF(f), gas = gastosF(f);
      html = '<section class="cifras" aria-label="Resultado">' + cifra('Vendió', C.soles(vend), C.cuenta(f.ventas.length, 'venta', 'ventas')) +
        cifra('Prendas vendidas', C.numero(unidadesF(f))) + cifra('Gastos de la feria', C.soles(gas)) +
        (ver ? cifra('Le dejó', C.soles(vend - cos - gas), 'Lo vendido menos lo que le costó y los gastos', vend - cos - gas < 0 ? 'texto-error' : '') : '') + '</section>';
      if (!f.ventas.length) html += '<div class="tarjeta-plana">' + C.vacio({ icono: 'chart', titulo: st.id === 'antes' ? 'La feria todavía no empieza' : 'Todavía no vende', texto: st.id === 'antes' ? 'Mientras tanto, lleve la mercadería con un traslado.' : 'Cuando venda, aquí verá qué se vende más.' }) + '</div>';
      else {
        var por = {};
        f.ventas.forEach(function (v) { v.lineas.forEach(function (l) { var y = por[l.p] = por[l.p] || { p: l.p, u: 0, s: 0 }; y.u += l.cant; y.s += l.cant * l.precio; }); });
        var top = Object.keys(por).map(function (k) { return por[k]; }).sort(function (a, b) { return b.u - a.u || b.s - a.s; });
        var max = top[0].u, medios = {}, dias = {};
        f.ventas.forEach(function (v) { medios[v.medio] = (medios[v.medio] || 0) + v.monto; var d = C.diasHasta(v.fecha); dias[d] = (dias[d] || 0) + v.monto; });
        html += '<div class="dos-col-par o4-par"><section class="tarjeta bloque"><h2>Lo que más se vendió</h2><ul class="barras">' + top.slice(0, 6).map(function (y) {
            var p = C.producto(y.p);
            return '<li class="barra-fila"><span class="barra-fila__nombre"><a href="#producto-' + e(p.id) + '">' + e(p.nombre) + '</a></span>' +
              '<span class="barra-fila__pista" aria-hidden="true"><i style="width:' + Math.max(2, y.u / max * 100) + '%"></i></span><b class="barra-fila__valor num">' + C.cuenta(y.u, 'prenda', 'prendas') + '</b></li>';
          }).join('') + '</ul></section>' +
          '<div class="bloque"><section class="tarjeta bloque"><h2>Cada día</h2><dl class="resumen-filas">' + Object.keys(dias).sort(function (a, b) { return a - b; }).map(function (d) {
              return '<dt>' + e(C.fechaLarga(C.dia(+d))) + '</dt><dd class="num">' + C.soles(dias[d]) + '</dd>'; }).join('') + '</dl></section>' +
            '<section class="tarjeta bloque"><h2>Cómo le pagaron</h2><dl class="resumen-filas">' + Object.keys(medios).sort(function (a, b) { return medios[b] - medios[a]; }).map(function (m) {
              return '<dt>' + e(C.medio(m).nombre) + '</dt><dd class="num">' + C.soles(medios[m]) + '</dd>'; }).join('') + '</dl></section>' +
          '</div></div>' +
          (ver ? '<section class="tarjeta bloque"><h2>Las cuentas</h2><dl class="resumen-filas"><dt>Vendió</dt><dd class="num">' + C.soles(vend) + '</dd><dt>Le costó la mercadería vendida</dt><dd class="num">−' + C.soles(cos) + '</dd>' +
            '<dt>Gastos de la feria</dt><dd class="num">−' + C.soles(gas) + '</dd><dt class="grande">Le dejó</dt><dd class="grande num">' + C.soles(vend - cos - gas) + '</dd></dl></section>' : '');
      }
    } else if (vistaF.pestana === 'mercaderia') {
      var llega = trasladosF(f, 'llega'), sale = trasladosF(f, 'sale');
      var hecho = function (t) { return t.estado === 'recibido' || t.estado === 'diferencia'; };
      html = '<section class="cifras" aria-label="Mercadería">' + cifra('Llevó', C.prendas(suma(llega.filter(hecho), prendasT))) + cifra('Vendió', C.prendas(unidadesF(f))) + cifra('Queda allá', C.prendas(stockF(f))) + cifra('Regresó', C.prendas(suma(sale.filter(hecho), prendasT))) + '</section>';
      var pids = Object.keys(f.stock);
      html += pids.length ? '<div class="tabla-caja lista-simple">' + pids.map(function (pid) {
          var p = C.producto(pid), s = f.stock[pid];
          return '<div class="fila-ajuste">' + C.mini(p) + '<span class="fila-ajuste__texto"><b>' + e(p.nombre) + '</b><span class="suave chico">' + e(Object.keys(s).map(function (k) { return (C.etiquetaVariante(p, k) || 'Uno solo') + ': ' + s[k]; }).join(', ')) + '</span></span><span class="fila-ajuste__fin"><b class="num">' + C.prendas(prendasCant(s)) + '</b></span></div>';
        }).join('') + '</div>'
        : '<div class="tarjeta-plana">' + C.vacio({ icono: 'package', titulo: abierta ? 'No tiene mercadería allá' : 'Todo regresó a la tienda', texto: abierta ? 'Llévela con un traslado desde ' + e(C.sede(f.sede).nombre) + '.' : 'Lo que sobró volvió con un traslado.',
            boton: abierta && puede && st.id !== 'falta' ? '<button class="btn btn-2" data-accion="feria-llevar" data-id="' + e(f.id) + '">' + C.ic('truck') + 'Llevar mercadería</button>' : '' }) + '</div>';
      var ts = llega.concat(sale).sort(function (a, b) { return b.preparo.fecha - a.preparo.fecha; });
      if (ts.length) html += '<section class="bloque"><h2>Traslados</h2><div class="tabla-caja lista-simple">' + ts.map(filaTraslado).join('') + '</div></section>';
    } else if (vistaF.pestana === 'caja') {
      var cj = cajaHoy(f), caja = f.caja, otros = Object.keys(cj.por).filter(function (m) { return m !== 'efectivo'; });
      html = (caja.abierta && C.diasHasta(caja.abierta) === 0
        ? '<section class="tarjeta bloque"><div class="bloque__enc o4-enc-acc"><div class="rol-cab"><span class="tarea__ico">' + C.ic('banknote') + '</span><div><h2>Caja de la feria</h2><span class="suave chico">Abierta hoy desde las ' + C.hora(caja.abierta) + ', a nombre de ' + e(quien(caja.quien)) + ', con ' + C.soles(caja.fondo) + ' de sencillo</span></div></div>' +
            '<div class="botones"><button class="btn btn-2" data-accion="feria-gasto" data-id="' + e(f.id) + '">' + C.ic('arrow-up-right') + 'Anotar un gasto</button><button class="btn btn-principal" data-accion="feria-cerrar-caja" data-id="' + e(f.id) + '">' + C.ic('calculator') + 'Cerrar la caja de hoy</button></div></div>' +
          '<dl class="resumen-filas"><dt>Sencillo al abrir</dt><dd class="num">' + C.soles(caja.fondo) + '</dd><dt>Cobró en efectivo</dt><dd class="num">+' + C.soles(cj.por.efectivo || 0) + '</dd><dt>Gastos de la caja</dt><dd class="num">−' + C.soles(cj.gastos) + '</dd>' +
            '<dt class="grande">Debe haber en efectivo</dt><dd class="grande num">' + C.soles(cj.esperado) + '</dd></dl>' +
          '<p class="medio chico" style="margin:0">' + (otros.length ? 'Además, hoy le pagaron ' + e(listaY(otros.map(function (m) { return C.soles(cj.por[m]) + ' con ' + C.medio(m).nombre.toLowerCase(); }))) + '. Eso entra a su Yape o a su banco, no a esta caja.' : 'Hoy todavía no le pagan por Yape ni con tarjeta.') + '</p></section>'
        : '<section class="tarjeta bloque">' + C.vacio({ icono: 'banknote', titulo: f.cerrada ? 'La feria terminó' : 'La caja de la feria está cerrada', texto: f.cerrada ? 'Sus cierres quedan abajo.' : 'Ábrala cuando empiece a vender, con su sencillo.',
            boton: !f.cerrada && st.id === 'curso' && C.yoPuedo('caja') ? '<button class="btn btn-2" data-accion="feria-abrir-caja" data-id="' + e(f.id) + '">' + C.ic('banknote') + 'Abrir la caja</button>' : '' }) + '</section>') +
        '<section class="bloque"><h2>Gastos de la feria</h2>' + (caja.gastos.length ? '<div class="tabla-caja lista-simple">' + caja.gastos.slice().reverse().map(function (g) {
          return '<div class="fila-ajuste"><span class="fila-ajuste__texto"><b>' + e(g.cat) + '</b><span class="suave chico">' + C.diaHora(g.fecha) + ', ' + e(quien(g.quien)) + (g.nota ? ', ' + e(g.nota) : '') + (g.caja ? '. Salió de la caja' : '. Se pagó aparte') + '</span></span><span class="fila-ajuste__fin"><b class="num">' + C.soles(g.monto) + '</b></span></div>';
        }).join('') + '</div>' : '<p class="suave chico">Sin gastos.</p>') + '</section>' +
        (caja.cierres.length ? '<section class="bloque"><h2>Cierres de caja</h2><div class="tabla-caja lista-simple">' + caja.cierres.slice().reverse().map(function (c) {
          var d = redondo(c.contado - c.esperado);
          return '<div class="fila-ajuste"><span class="fila-ajuste__texto"><b>' + e(C.fechaLarga(c.fecha)) + '</b><span class="suave chico">Cerró ' + e(quien(c.quien)) + ' a las ' + C.hora(c.fecha) + '. Contó ' + C.soles(c.contado) + (c.nota ? '. ' + e(c.nota) : '') + '</span></span>' +
            '<span class="fila-ajuste__fin">' + C.estadoHTML(Math.abs(d) < 0.005 ? { t: 'Cuadró al céntimo', tono: 'ok', ic: 'circle-check' } : d < 0 ? { t: 'Faltaron ' + C.soles(-d), tono: 'error', ic: 'alert' } : { t: 'Sobraron ' + C.soles(d), tono: 'aviso', ic: 'alert' }) + '</span></div>';
        }).join('') + '</div></section>' : '');
    } else {
      var vs = f.ventas.slice().reverse();
      html = (abierta && st.id === 'curso' && C.yoPuedo('vender') ? '<div class="botones"><button class="btn btn-principal" data-accion="feria-vender" data-id="' + e(f.id) + '">' + C.ic('plus') + 'Anotar una venta</button></div>' : '') +
        (vs.length ? '<div class="tabla-caja lista-simple">' + vs.map(function (v) {
          return '<div class="fila-ajuste"><span class="fila-ajuste__texto"><b>' + e(v.lineas.map(function (l) { return (l.cant > 1 ? l.cant + ' × ' : '') + nombreLinea(l); }).join('; ')) + '</b><span class="suave chico">' + C.diaHora(v.fecha) + ', ' + e(quien(v.quien)) + ', con ' + e(C.medio(v.medio).nombre.toLowerCase()) + '</span></span>' +
            '<span class="fila-ajuste__fin"><b class="num">' + C.soles(v.monto) + '</b></span></div>';
        }).join('') + '</div>' : '<div class="tarjeta-plana">' + C.vacio({ icono: 'receipt', titulo: 'Todavía no vende en esta feria', texto: 'Las ventas de la feria salen de la mercadería que llevó.' }) + '</div>') +
        '<p class="campo__nota">En el sistema, la feria tiene su propia caja en el celular de quien atiende y vende como cualquier caja. ' + PROP + '</p>';
    }
    cont.innerHTML = html;
  }

  Object.assign(C.acciones, {
    'pestana-feria': function (v) { vistaF.pestana = v; var f = feria(C.actual().slice(6)); if (f) pintarFeria(f); },
    'feria-nueva': function () {
      var atienden = {}, gente = C.E.equipo.filter(function (m) { return m.situacion === 'activa' && C.puede(m.rol, 'vender'); });
      C.panel({
        titulo: 'Nueva feria',
        html: '<div class="campo"><label for="fn-nom">Nombre de la feria</label><input class="control" id="fn-nom" placeholder="Por ejemplo: Feria de Fiestas Patrias" data-foco></div>' +
          '<div class="campo"><label for="fn-lugar">Lugar</label><input class="control" id="fn-lugar" placeholder="Dirección o nombre del lugar"></div>' +
          '<div class="fila-campos"><div class="campo"><label for="fn-desde">Desde</label><input class="control" type="date" id="fn-desde" value="' + iso(C.dia(7)) + '" min="' + iso(C.HOY) + '"></div>' +
            '<div class="campo"><label for="fn-hasta">Hasta</label><input class="control" type="date" id="fn-hasta" value="' + iso(C.dia(9)) + '" min="' + iso(C.HOY) + '"></div></div>' +
          '<div class="campo"><span class="campo__rotulo">¿Quién atiende?</span><div class="chips" id="fn-gente">' + gente.map(function (m) { return '<button type="button" class="chip" aria-pressed="false" data-id="' + m.id + '">' + e(C.persona(m.id).nombre) + '</button>'; }).join('') + '</div></div>' +
          '<div class="fila-campos"><div class="campo"><label for="fn-sede">La mercadería sale de</label><select class="control" id="fn-sede">' + D.sedes.map(function (s) { return '<option value="' + s.id + '"' + (s.id === C.E.sesion.sede ? ' selected' : '') + '>Sede ' + e(s.nombre) + '</option>'; }).join('') + '</select></div>' +
            '<div class="campo"><label for="fn-costo">Alquiler del espacio</label><input class="control control-monto" id="fn-costo" inputmode="decimal" placeholder="S/ 0.00"><span class="campo__nota">Se suma a los gastos de la feria.</span></div></div>' +
          '<div class="campo"><label for="fn-fondo">Sencillo para la caja</label><input class="control control-monto" id="fn-fondo" inputmode="decimal" value="' + e(C.soles(D.feriaFondo)) + '"><span class="campo__nota">' + PROP + '</span></div><div id="fn-err"></div>',
        pie: '<button class="btn btn-principal" id="fn-ok">' + C.ic('tent') + 'Crear la feria</button>',
        alMontar: function (pn) {
          pn.querySelector('#fn-gente').addEventListener('click', function (ev) { var b = ev.target.closest('[data-id]'); if (!b) return; atienden[b.dataset.id] = !atienden[b.dataset.id]; b.setAttribute('aria-pressed', String(!!atienden[b.dataset.id])); });
          pn.querySelector('#fn-ok').addEventListener('click', function () {
            var nom = pn.querySelector('#fn-nom').value.trim(), lugar = pn.querySelector('#fn-lugar').value.trim(), d1 = pn.querySelector('#fn-desde').value, d2 = pn.querySelector('#fn-hasta').value;
            var gentes = Object.keys(atienden).filter(function (k) { return atienden[k]; }), err = pn.querySelector('#fn-err');
            if (!nom) { error(err, 'Escriba el nombre de la feria.'); pn.querySelector('#fn-nom').focus(); return; }
            if (!lugar) { error(err, 'Escriba dónde es.'); pn.querySelector('#fn-lugar').focus(); return; }
            if (!d1 || !d2 || d2 < d1) { error(err, 'Revise las fechas: «hasta» va después de «desde».'); return; }
            if (!gentes.length) { error(err, 'Elija quién atiende.'); return; }
            var x = o4(), antes = foto(), costo = C.leerMonto(pn.querySelector('#fn-costo').value), fondo = C.leerMonto(pn.querySelector('#fn-fondo').value);
            var f = { id: 'f' + (x.ferias.length + 1), nombre: nom, lugar: lugar, desde: deIso(d1, 10), hasta: deIso(d2, 20), atienden: gentes, sede: pn.querySelector('#fn-sede').value, stock: {}, ventas: [],
              caja: { fondo: isNaN(fondo) ? D.feriaFondo : redondo(fondo), abierta: null, quien: gentes[0], gastos: [], cierres: [] }, cerrada: null, creada: C.ahora(), quien: C.E.sesion.persona };
            if (costo > 0) f.caja.gastos.push({ fecha: C.ahora(), cat: D.gastosFeria[0], monto: redondo(costo), nota: '', quien: C.E.sesion.persona, caja: false });
            x.ferias.push(f);
            C.guardar(); C.cerrarTodo(); vistaF.pestana = 'mercaderia'; C.ir('feria-' + f.id);
            setTimeout(function () { C.aviso('Creó la feria. Ahora lleve la mercadería.', { icono: 'tent', boton: 'Deshacer', fn: function () { volver(antes); C.ir('ferias'); } }); }, 40);
          });
        }
      });
    },
    'feria-menu': function (el) {
      var f = feria(el.dataset.id), items = [];
      items.push({ t: 'Escribirle a quien atiende', icono: 'whatsapp', fn: function () { C.aviso('En su celular se abre WhatsApp con ' + C.persona(f.atienden[0]).nombre + '.', { icono: 'whatsapp' }); } });
      if (!stockF(f) && !f.cerrada && C.yoPuedo('trasladar')) items.push('-', { t: 'Dar la feria por terminada', icono: 'circle-check', fn: function () { var antes = foto(); f.cerrada = C.ahora(); f.caja.abierta = null; listo('La feria quedó terminada. Su resultado queda guardado.', antes, 'circle-check'); } });
      C.menu(el, items, 'der');
    },
    'feria-llevar': function (el) {
      var f = feria(el.dataset.id);
      empezarTraslado({ de: f.sede, a: 'feria-' + f.id, motivo: 'Llevar a la feria', lineas: [] });
    },
    'feria-regresar': function (el) {
      var f = feria(el.dataset.id);
      empezarTraslado({ de: 'feria-' + f.id, a: f.sede, motivo: 'Regresar lo que sobró de la feria', lineas: Object.keys(f.stock).map(function (pid) { return { p: pid, cant: C.copia(f.stock[pid]) }; }) },
        'Llenamos todo lo que queda en la feria. Cambie lo que no regrese.', 'undo');
    },
    'feria-abrir-caja': function (el) {
      var f = feria(el.dataset.id), antes = foto();
      f.caja.abierta = C.ahora(); f.caja.quien = C.E.sesion.persona;
      listo('Abrió la caja de la feria con ' + C.soles(f.caja.fondo) + ' de sencillo.', antes, 'banknote');
    },
    'feria-gasto': function (el) {
      var f = feria(el.dataset.id), cat = D.gastosFeria[1];
      C.panel({
        titulo: 'Anotar un gasto de la feria',
        html: '<div class="campo"><label for="fg-monto">Monto</label><input class="control control-monto" id="fg-monto" inputmode="decimal" placeholder="S/ 0.00" data-foco></div>' +
          '<div class="campo"><span class="campo__rotulo">¿En qué?</span><div class="chips" id="fg-cat">' + D.gastosFeria.map(function (g) { return '<button type="button" class="chip" aria-pressed="' + (g === cat) + '" data-v="' + e(g) + '">' + e(g) + '</button>'; }).join('') + '</div></div>' +
          '<div class="campo"><label for="fg-nota">Nota (si quiere)</label><input class="control" id="fg-nota"></div><p class="medio chico" style="margin:0">Sale del efectivo de la caja de la feria.</p><div id="fg-err"></div>',
        pie: '<button class="btn btn-principal" id="fg-ok">' + C.ic('check') + 'Anotar</button>',
        alMontar: function (pn) {
          pn.querySelector('#fg-cat').addEventListener('click', function (ev) { var b = ev.target.closest('[data-v]'); if (!b) return; cat = b.dataset.v; marcarUno(pn, '#fg-cat [data-v]', b, 'aria-pressed'); });
          pn.querySelector('#fg-ok').addEventListener('click', function () {
            var n = C.leerMonto(pn.querySelector('#fg-monto').value);
            if (!(n > 0)) { error(pn.querySelector('#fg-err'), 'Escriba cuánto gastó.'); pn.querySelector('#fg-monto').focus(); return; }
            var antes = foto();
            f.caja.gastos.push({ fecha: C.ahora(), cat: cat, monto: redondo(n), nota: pn.querySelector('#fg-nota').value.trim(), quien: C.E.sesion.persona, caja: true });
            listo('Anotó ' + C.soles(n) + ' en ' + minus(cat) + '.', antes, 'arrow-up-right');
          });
        }
      });
    },
    'feria-cerrar-caja': function (el) {
      var f = feria(el.dataset.id), cj = cajaHoy(f), ve = C.yoPuedo('ver-esperado');
      C.panel({
        titulo: 'Cerrar la caja de la feria',
        html: '<p class="medio" style="margin:0">Cuente el efectivo y escriba cuánto hay, con el sencillo.</p>' +
          (ve ? '<div class="vuelto"><span class="medio">Debe haber</span><b>' + C.soles(cj.esperado) + '</b></div>' : '<p class="aviso info">' + C.ic('eye', 'ic-16') + '<span>Cuente sin ver cuánto debería haber: así la cuenta sale limpia.</span></p>') +
          '<div class="campo"><label for="fc-cont">Contó</label><input class="control control-monto" id="fc-cont" inputmode="decimal" placeholder="S/ 0.00" data-foco><div id="fc-err"></div></div>',
        pie: '<button class="btn btn-principal" id="fc-ok">' + C.ic('calculator') + 'Cerrar la caja</button>',
        alMontar: function (pn) {
          pn.querySelector('#fc-ok').addEventListener('click', function () {
            var n = C.leerMonto(pn.querySelector('#fc-cont').value);
            if (isNaN(n) || n < 0 || !pn.querySelector('#fc-cont').value.trim()) { error(pn.querySelector('#fc-err'), 'Escriba cuánto contó.'); pn.querySelector('#fc-cont').focus(); return; }
            var antes = foto(), d = redondo(n - cj.esperado);
            f.caja.cierres.push({ fecha: C.ahora(), esperado: cj.esperado, contado: redondo(n), quien: C.E.sesion.persona, nota: '' });
            f.caja.abierta = null;
            listo(Math.abs(d) < 0.005 ? 'Cerró la caja: cuadró al céntimo.' : (d < 0 ? 'Cerró la caja: faltaron ' + C.soles(-d) + '.' : 'Cerró la caja: sobraron ' + C.soles(d) + '.'), antes, 'calculator');
          });
        }
      });
    },
    'feria-vender': function (el) {
      var f = feria(el.dataset.id), pids = Object.keys(f.stock), est = { p: pids[0], v: null, medio: 'efectivo' };
      if (!pids.length) { C.aviso('No hay mercadería en la feria. Llévela primero.', { icono: 'alert' }); return; }
      C.panel({
        titulo: 'Anotar una venta en la feria',
        html: '<div class="campo"><label for="fv-prod">Producto</label><select class="control" id="fv-prod">' + pids.map(function (pid) { return '<option value="' + pid + '">' + e(C.producto(pid).nombre) + '</option>'; }).join('') + '</select></div>' +
          '<div class="campo"><span class="campo__rotulo">Talla y color</span><div class="chips" id="fv-var"></div></div>' +
          '<div class="campo"><span class="campo__rotulo" id="r-fvm">¿Cómo le pagaron?</span><div class="opciones" role="radiogroup" aria-labelledby="r-fvm" id="fv-med">' + D.medios.map(function (m) {
            return '<button type="button" class="opcion" role="radio" aria-checked="' + (m.id === est.medio) + '" data-m="' + m.id + '">' + C.ic(m.icono) + e(m.nombre) + '</button>'; }).join('') + '</div></div>' +
          '<div id="fv-res"></div>',
        pie: '<button class="btn btn-principal" id="fv-ok">' + C.ic('check') + 'Anotar la venta</button>',
        alMontar: function (pn) {
          function vars() {
            est.p = pn.querySelector('#fv-prod').value; var p = C.producto(est.p), s = f.stock[est.p] || {}, ks = Object.keys(s);
            if (ks.indexOf(est.v) < 0) est.v = ks[0];
            pn.querySelector('#fv-var').innerHTML = ks.map(function (k) { return '<button type="button" class="chip" aria-pressed="' + (k === est.v) + '" data-v="' + e(k) + '">' + e(C.etiquetaVariante(p, k) || 'Uno solo') + '<span class="cuenta">' + s[k] + '</span></button>'; }).join('');
            pn.querySelector('#fv-res').innerHTML = '<div class="vuelto"><span class="medio">Precio</span><b>' + C.soles(p.precio) + '</b></div>';
          }
          vars();
          pn.querySelector('#fv-prod').addEventListener('change', vars);
          pn.querySelector('#fv-var').addEventListener('click', function (ev) { var b = ev.target.closest('[data-v]'); if (!b) return; est.v = b.dataset.v; vars(); });
          pn.querySelector('#fv-med').addEventListener('click', function (ev) { var b = ev.target.closest('[data-m]'); if (!b) return; est.medio = b.dataset.m; marcarUno(pn, '#fv-med [data-m]', b); });
          pn.querySelector('#fv-ok').addEventListener('click', function () {
            var antes = foto(), p = C.producto(est.p);
            f.ventas.push({ fecha: C.ahora(), lineas: [{ p: p.id, v: est.v, cant: 1, precio: p.precio, costo: p.costo }], medio: est.medio, monto: p.precio, quien: C.E.sesion.persona });
            mover('feria-' + f.id, p.id, est.v, -1);
            listo('Anotó la venta: ' + C.soles(p.precio) + ' con ' + C.medio(est.medio).nombre.toLowerCase() + '.', antes, 'receipt');
          });
        }
      });
    }
  });

  /* ======================================================================
     Traslados entre sedes y a las ferias (ola 4)
     ====================================================================== */
  var vistaTr = { filtro: 'todos' };
  function traslado(id) { return o4().traslados.find(function (t) { return t.id === id; }); }
  // «Guías» (emitir.js) arma la guía de un traslado con esto: ruta «guia-nueva-traslado-<id>»
  C.traslado = traslado;
  function estadoTr(t) {
    var s = D.estadosTraslado.find(function (y) { return y.id === t.estado; }) || D.estadosTraslado[0], tx = s.t;
    if (t.estado === 'diferencia' && t.resuelto) tx += ', resuelta';
    return { t: tx, tono: t.estado === 'diferencia' && t.resuelto ? 'neutro' : s.tono, ic: s.ic };
  }
  function puedeRecibir(t) {
    var r = D.recibirTraslado;
    if (C.yoPuedo(r.permiso)) return true;
    if (!r.oDeLaSede || !C.yoPuedo(r.oDeLaSede)) return false;
    if (esFeria(t.a)) { var f = feria(t.a.slice(6)); return !!f && f.atienden.indexOf(C.E.sesion.persona) >= 0; }
    return puedeTrabajarEn(t.a);
  }
  function deA(t) { return '<span class="o4-ruta"><span>' + e(nombreLugar(t.de)) + '</span>' + C.ic('arrow-right', 'ic-16') + '<span>' + e(nombreLugar(t.a)) + '</span></span>'; }
  function filaTraslado(t) {
    return '<a class="fila-ajuste fila-enlace-bloque" href="#traslado-' + e(t.id) + '"><span class="tarea__ico">' + C.ic('arrow-down-up') + '</span><span class="fila-ajuste__texto"><b><span class="mono">' + e(t.id) + '</span> ' + deA(t) + '</b>' +
      '<span class="suave chico">' + C.prendas(prendasLineas(t.lineas)) + ', ' + C.diaHora(t.preparo.fecha).toLowerCase() + (t.motivo ? '. ' + e(t.motivo) : '') + '</span></span><span class="fila-ajuste__fin">' + C.estadoHTML(estadoTr(t)) + C.ic('chevron-right', 'ic-16') + '</span></a>';
  }
  var FILTROS_T = [['todos', 'Todos'], ['preparado', 'Por enviar'], ['camino', 'En camino'], ['diferencia', 'Con diferencia'], ['recibido', 'Recibidos'], ['cancelado', 'Cancelados']];

  C.ruta('traslados', function () {
    var x = o4(), puede = C.yoPuedo('trasladar');
    var lista = x.traslados.filter(function (t) { return vistaTr.filtro === 'todos' || t.estado === vistaTr.filtro; });
    var porMi = x.traslados.filter(function (t) { return t.estado === 'camino' && puedeRecibir(t); });
    var html = '<div class="pagina">' +
      C.encabezado({ titulo: 'Traslados', bajada: '<span class="medio">La mercadería que pasa de una sede a otra' + (hayFerias() ? ', o a una feria' : '') + '. Cada traslado dice quién lo envió y quién lo recibió.</span>',
        acciones: (puede ? '<a class="btn btn-principal" href="#traslado-nuevo">' + C.ic('plus') + 'Nuevo traslado</a>' : '') }) +
      (porMi.length ? '<div class="aviso info aviso-fila">' + C.ic('truck', 'ic-16') + '<span><b>' + (porMi.length === 1 ? 'Un traslado viene' : porMi.length + ' traslados vienen') + ' en camino.</b> Cuando llegue, cuente las prendas y confirme.</span><a class="btn btn-2" href="#traslado-' + e(porMi[0].id) + '">Recibir ' + e(porMi[0].id) + '</a></div>' : '') +
      '<div class="chips chips-desliza" role="group" aria-label="Estado">' + FILTROS_T.map(function (f) {
        var n = ['preparado', 'camino', 'diferencia'].indexOf(f[0]) < 0 ? 0 : x.traslados.filter(function (t) { return t.estado === f[0] && !t.resuelto; }).length;
        return '<button class="chip" aria-pressed="' + (vistaTr.filtro === f[0]) + '" data-accion="tr-filtro" data-valor="' + f[0] + '">' + e(f[1]) + (n ? '<span class="cuenta">' + n + '</span>' : '') + '</button>';
      }).join('') + '</div>';
    if (!lista.length) html += '<div class="tabla-caja">' + C.vacio({ icono: 'arrow-down-up', titulo: 'No hay traslados aquí', texto: 'Cuando pase mercadería de una sede a otra, aparece en esta lista.', boton: puede ? '<a class="btn btn-2" href="#traslado-nuevo">' + C.ic('plus') + 'Nuevo traslado</a>' : '' }) + '</div>';
    else html += '<div class="tabla-caja lista-cel"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Traslado</th><th>De dónde a dónde</th><th class="der">Prendas</th><th class="col-ancha">Envió</th><th class="col-ancha">Recibió</th><th>Estado</th></tr></thead><tbody>' +
        lista.map(function (t) {
          return '<tr class="clic" data-accion="tr-abrir" data-id="' + e(t.id) + '"><td><a class="fila-enlace mono" href="#traslado-' + e(t.id) + '">' + e(t.id) + '</a></td><td>' + deA(t) + '</td>' +
            '<td class="der num">' + C.numero(prendasLineas(t.lineas)) + '</td>' +
            '<td class="col-ancha"><div class="doble"><span>' + (t.envio ? e(C.persona(t.envio.quien).nombre) : '<span class="suave">Todavía no</span>') + '</span><span>' + (t.envio ? C.diaHora(t.envio.fecha) : 'Lo preparó ' + e(quien(t.preparo.quien))) + '</span></div></td>' +
            '<td class="col-ancha"><div class="doble"><span>' + (t.recibio ? e(C.persona(t.recibio.quien).nombre) : '<span class="suave">Todavía no</span>') + '</span><span>' + (t.recibio ? C.diaHora(t.recibio.fecha) : '') + '</span></div></td>' +
            '<td class="celda-estado">' + C.estadoHTML(estadoTr(t)) + '</td></tr>';
        }).join('') + '</tbody></table></div>' +
        '<div class="filas">' + lista.map(function (t) {
          return '<a class="fila-movil" href="#traslado-' + e(t.id) + '"><b class="fila-movil__titulo">' + deA(t) + '</b><b class="fila-movil__monto num">' + C.prendas(prendasLineas(t.lineas)) + '</b>' +
            '<span class="fila-movil__estado">' + C.estadoHTML(estadoTr(t)) + '</span><span class="fila-movil__meta suave chico"><span class="mono">' + e(t.id) + '</span>, ' + C.diaHora(t.preparo.fecha).toLowerCase() + '</span></a>';
        }).join('') + '</div><div class="paginas"><span>' + C.cuenta(lista.length, 'traslado', 'traslados') + '</span></div></div>';
    html += '</div>';
    C.pantalla({ titulo: 'Traslados', activo: 'traslados', html: html });
  });

  /* ---------- Nuevo traslado ---------- */
  function borradorTr() {
    var E = C.E;
    E.borradores = E.borradores || {};
    if (!E.borradores.traslado) E.borradores.traslado = { de: E.sesion.sede, a: (D.sedes.find(function (s) { return s.id !== E.sesion.sede; }) || D.sedes[0]).id, motivo: '', lineas: [] };
    return E.borradores.traslado;
  }
  function problemasTr(b) {
    if (b.de === b.a) return ['Elija un destino distinto del origen.', 'tr-a'];
    if (!b.lineas.length) return ['Agregue lo que va a pasar.', 'tr-buscar'];
    if (!prendasLineas(b.lineas)) return ['Escriba cuántas prendas pasa.', null];
    var pasa = [];
    b.lineas.forEach(function (l) { var p = C.producto(l.p); Object.keys(l.cant).forEach(function (k) { var h = stockEn(b.de, p, k); if (l.cant[k] > h) pasa.push(p.nombre + (k ? ', ' + variante(p, k) : '') + ' (hay ' + h + ')'); }); });
    if (pasa.length) return ['En ' + nombreLugar(b.de) + ' no alcanza: ' + listaY(pasa) + '.', null];
    return null;
  }
  C.ruta('traslado-nuevo', function () {
    if (!C.yoPuedo('trasladar')) {
      C.pantalla({ titulo: 'Nuevo traslado', activo: 'traslados', html: '<div class="pagina">' + C.encabezado({ volver: ['traslados', 'Traslados'], titulo: 'Nuevo traslado' }) +
        '<div class="tarjeta-plana">' + C.vacio({ icono: 'lock', titulo: 'Usted recibe traslados, no los arma', texto: 'Para armar uno hace falta ' + elPermiso('trasladar') + '. Cuando la mercadería llegue a su sede, usted la cuenta y la recibe.' }) + '</div></div>' });
      return;
    }
    var b = borradorTr(), lugares = lugaresStock(esFeria(b.de) ? b.de : null);
    var opts = function (sel) { return lugares.map(function (l) { return '<option value="' + e(l.id) + '"' + (l.id === sel ? ' selected' : '') + '>' + e(l.nombre) + '</option>'; }).join(''); };
    var html = '<div class="pagina">' +
      C.encabezado({ volver: ['traslados', 'Traslados'], titulo: 'Nuevo traslado', bajada: '<span class="guardado">' + C.ic('cloud-check', 'ic-16') + 'Borrador guardado en este equipo</span>' }) +
      '<div class="dos-col"><div class="bloque">' +
        '<section class="tarjeta bloque" aria-labelledby="t-trde"><h2 id="t-trde">De dónde a dónde</h2><div class="fila-campos">' +
          '<div class="campo"><label for="tr-de">Sale de</label><select class="control" id="tr-de" data-cambio="tr-campo" data-campo="de">' + opts(b.de) + '</select></div>' +
          '<div class="campo"><label for="tr-a">Llega a</label><select class="control" id="tr-a" data-cambio="tr-campo" data-campo="a">' + opts(b.a) + '</select></div></div>' +
          '<div class="campo"><label for="tr-motivo">Para qué (si quiere)</label><input class="control" id="tr-motivo" data-entrada="tr-campo" data-campo="motivo" value="' + e(b.motivo || '') + '" placeholder="Por ejemplo: reponer tallas que se acaban"></div>' +
        '</section>' +
        '<section class="tarjeta bloque" aria-labelledby="t-trq"><div class="bloque__enc"><h2 id="t-trq">Qué pasa</h2><span class="suave chico">Debajo de cada casilla: cuánto hay en el origen</span></div>' +
          '<div class="buscador"><div class="control-ico">' + C.ic('search') + '<label class="oculto" for="tr-buscar">Busque un producto</label><input class="control" id="tr-buscar" autocomplete="off" placeholder="Busque por nombre o código" role="combobox" aria-expanded="false" aria-controls="tr-sug"></div><div id="tr-sug"></div></div>' +
          '<div id="tr-lineas" class="bloque o4-lineas"></div></section>' +
      '</div><aside class="pegado bloque" id="tr-resumen" aria-label="Resumen del traslado"></aside></div></div>' +
      '<div class="pie-doc solo-cel" id="tr-pie"></div>';
    C.pantalla({ titulo: 'Nuevo traslado', activo: 'traslados', html: html });
    pintarLineasTr(); pintarResumenTr();
    buscador(document.getElementById('tr-buscar'), document.getElementById('tr-sug'), function (p) {
      var bb = borradorTr(), i = bb.lineas.findIndex(function (l) { return l.p === p.id; });
      if (i < 0) { bb.lineas.push({ p: p.id, cant: {} }); i = bb.lineas.length - 1; }
      C.guardar(); pintarLineasTr(); pintarResumenTr();
      var c = document.querySelector('.compra-linea[data-l="' + i + '"] .celda-input'); if (c) { c.focus({ preventScroll: true }); c.closest('.compra-linea').scrollIntoView({ block: 'nearest' }); }
    });
  });
  function pintarLineasTr() {
    var b = borradorTr(), cont = document.getElementById('tr-lineas'); if (!cont) return;
    if (!b.lineas.length) { cont.innerHTML = '<div class="vacio-lineas">' + C.ic('package', 'ic-28') + '<b class="peso o4-tinta">Todavía no hay productos</b><span>Busque el producto y escriba cuántas pasa de cada talla y color.</span></div>'; return; }
    cont.innerHTML = b.lineas.map(function (l, i) {
      var p = C.producto(l.p);
      return '<article class="compra-linea" data-l="' + i + '"><div class="compra-linea__enc"><div class="prod">' + C.mini(p) + '<span class="prod__texto"><b>' + e(p.nombre) + '</b><span>' + e(C.textoEjes(p)) + '</span></span></div>' +
        '<button class="btn-ico" data-accion="tr-quitar" data-l="' + i + '" aria-label="Quitar ' + e(p.nombre) + '">' + C.ic('x') + '</button></div>' +
        matrizCon(p, function (k) { return l.cant[k]; }, 'tr-cant', 'data-l="' + i + '"', function (k) { return stockEn(b.de, p, k); }) +
        '<div class="compra-linea__pie"><button class="enlace" data-accion="tr-todo" data-l="' + i + '">' + C.ic('grid', 'ic-16') + 'Pasar todo lo que hay</button><span class="compra-linea__datos"><span><span class="suave">Prendas</span> <b class="num" id="tr-n-' + i + '">' + C.numero(prendasCant(l.cant)) + '</b></span></span></div></article>';
    }).join('');
    cont.querySelectorAll('.celda-input').forEach(function (c) { var l = b.lineas[+c.dataset.l]; c.setAttribute('aria-invalid', String((l.cant[c.dataset.clave] || 0) > stockEn(b.de, C.producto(l.p), c.dataset.clave))); });
  }
  function pintarResumenTr() {
    var b = borradorTr(), cont = document.getElementById('tr-resumen'); if (!cont) return;
    var prob = problemasTr(b), n = prendasLineas(b.lineas);
    var botones = '<button class="btn btn-2 btn-ancho" data-accion="tr-guardar" data-enviar="0"' + (prob ? ' aria-disabled="true"' : '') + '>' + C.ic('package') + 'Dejarlo preparado</button>' +
      '<button class="btn btn-principal btn-ancho" data-accion="tr-guardar" data-enviar="1"' + (prob ? ' aria-disabled="true"' : '') + '>' + C.ic('truck') + 'Enviar ahora</button>';
    cont.innerHTML = '<section class="tarjeta bloque"><h2>Resumen</h2><dl class="resumen-filas"><dt>Sale de</dt><dd>' + e(nombreLugar(b.de)) + '</dd><dt>Llega a</dt><dd>' + e(nombreLugar(b.a)) + '</dd>' +
        '<dt class="grande">Prendas</dt><dd class="grande num">' + C.numero(n) + '</dd></dl>' +
      (prob ? '<p class="estado neutro">' + C.ic('info') + '<span>' + e(prob[0]) + '</span></p>' : '<p class="suave chico" style="margin:0">Al enviar, sale del stock de ' + e(nombreLugar(b.de)) + '. Entra a ' + e(nombreLugar(b.a)) + ' cuando lo reciban y cuenten.</p>') +
      '<div class="bloque solo-compu o4-botones-col">' + botones + '</div></section>' +
      '<section class="tarjeta bloque"><h2>Guía de remisión</h2><p class="medio chico" style="margin:0">Para mover mercadería entre sus locales, SUNAT pide guía de remisión. La hace después de guardar el traslado.</p></section>';
    var pie = document.getElementById('tr-pie');
    if (pie) pie.innerHTML = '<div class="fin">' + botones.replace(/ btn-ancho/g, '') + '</div>';
  }
  function buscador(inp, sug, alElegir) {
    var res = [], i = 0;
    function cerrar() { sug.innerHTML = ''; inp.setAttribute('aria-expanded', 'false'); }
    function pintar() {
      var q = inp.value.trim(); if (!q) { cerrar(); return; }
      res = C.E.productos.filter(function (p) { return p.activo !== false && C.coincide(p.nombre + ' ' + (p.codigo || '') + ' ' + C.categoria(p.cat).nombre, q); }).slice(0, 7);
      i = Math.min(i, Math.max(0, res.length - 1));
      inp.setAttribute('aria-expanded', 'true');
      sug.innerHTML = '<div class="sugerencias" role="listbox">' + (res.length ? res.map(function (p, k) {
        return '<button class="sugerencia" role="option" aria-selected="' + (k === i) + '" data-k="' + k + '">' + C.mini(p) + '<span class="prod__texto"><b>' + e(p.nombre) + '</b><span>' + e(C.textoEjes(p)) + '</span></span></button>';
      }).join('') : '<div class="paleta__vacio">No tiene un producto con «' + e(q) + '».</div>') + '</div>';
    }
    inp.addEventListener('input', function () { i = 0; pintar(); });
    inp.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowDown') { ev.preventDefault(); i = Math.min(res.length - 1, i + 1); pintar(); }
      if (ev.key === 'ArrowUp') { ev.preventDefault(); i = Math.max(0, i - 1); pintar(); }
      if (ev.key === 'Enter' && res[i] && sug.innerHTML) { ev.preventDefault(); var p = res[i]; inp.value = ''; cerrar(); alElegir(p); }
      if (ev.key === 'Escape' && sug.innerHTML) { ev.stopPropagation(); cerrar(); }
    });
    sug.addEventListener('click', function (ev) { var bt = ev.target.closest('[data-k]'); if (!bt) return; var p = res[+bt.dataset.k]; inp.value = ''; cerrar(); alElegir(p); });
    inp.addEventListener('blur', function () { setTimeout(function () { if (!sug.contains(document.activeElement)) cerrar(); }, 150); });
  }

  Object.assign(C.acciones, {
    'tr-filtro': function (el) { vistaTr.filtro = el.dataset.valor; C.resolver(); },
    'tr-abrir': function (el, ev) { if (ev.target.closest('a, button')) return; C.ir('traslado-' + el.dataset.id); },
    'tr-campo': function (el) {
      var b = borradorTr(), k = el.dataset.campo; b[k] = el.value; C.guardar();
      if (k === 'de') pintarLineasTr();
      pintarResumenTr();
    },
    'tr-cant': function (el) {
      var b = borradorTr(), l = b.lineas[+el.dataset.l], n = C.leerCelda(el);
      if (n) l.cant[el.dataset.clave] = n; else delete l.cant[el.dataset.clave];
      el.setAttribute('aria-invalid', String(n > stockEn(b.de, C.producto(l.p), el.dataset.clave)));
      C.sumarMatriz(el.closest('table'));
      var t = document.getElementById('tr-n-' + el.dataset.l); if (t) t.textContent = C.numero(prendasCant(l.cant));
      C.guardar(); pintarResumenTr();
    },
    'tr-todo': function (el) {
      var b = borradorTr(), l = b.lineas[+el.dataset.l], p = C.producto(l.p), antes = C.copia(l.cant);
      C.variantes(p).forEach(function (v) { var n = stockEn(b.de, p, v.clave); if (n > 0) l.cant[v.clave] = n; else delete l.cant[v.clave]; });
      C.guardar(); pintarLineasTr(); pintarResumenTr();
      C.aviso('Puso todo lo que hay en ' + nombreLugar(b.de) + ': ' + C.prendas(prendasCant(l.cant)) + '.', { icono: 'grid', boton: 'Deshacer', fn: function () { l.cant = antes; C.guardar(); pintarLineasTr(); pintarResumenTr(); } });
    },
    'tr-quitar': function (el) {
      var b = borradorTr(), i = +el.dataset.l, q = b.lineas.splice(i, 1)[0];
      C.guardar(); pintarLineasTr(); pintarResumenTr();
      C.aviso('Quitó ' + C.producto(q.p).nombre + '.', { icono: 'x', boton: 'Deshacer', fn: function () { b.lineas.splice(i, 0, q); C.guardar(); pintarLineasTr(); pintarResumenTr(); } });
    },
    'tr-guardar': function (el) {
      var b = borradorTr(), prob = problemasTr(b), enviar = el.dataset.enviar === '1';
      if (prob) { var f = (prob[1] && document.getElementById(prob[1])) || document.querySelector('.celda-input[aria-invalid="true"]') || document.querySelector('.celda-input'); if (f) { f.focus(); f.scrollIntoView({ block: 'center', behavior: 'smooth' }); } C.aviso(prob[0], { icono: 'alert' }); return; }
      var x = o4(), antes = foto(), yo = C.E.sesion.persona, borr = C.copia(b);
      var t = { id: 'T-' + String(x.sigTraslado++).padStart(4, '0'), de: b.de, a: b.a, estado: 'preparado', lineas: b.lineas.filter(function (l) { return prendasCant(l.cant); }).map(function (l) { return { p: l.p, cant: C.copia(l.cant) }; }),
        recibido: null, preparo: { fecha: C.ahora(), quien: yo }, envio: null, recibio: null, motivo: (b.motivo || '').trim(), guia: null, resuelto: null };
      if (enviar) enviarTr(t, '');
      x.traslados.unshift(t);
      C.E.borradores.traslado = null;
      C.guardar(); C.ir('traslado-' + t.id);
      setTimeout(function () { C.aviso(enviar ? 'Envió el traslado ' + t.id + '. Salió del stock de ' + nombreLugar(t.de) + '.' : 'Dejó preparado el traslado ' + t.id + '. Envíelo cuando salga.', { icono: enviar ? 'truck' : 'package', boton: 'Deshacer', fn: function () { volver(antes); C.E.borradores.traslado = borr; C.guardar(); C.ir('traslado-nuevo'); } }); }, 40);
    }
  });
  function enviarTr(t, lleva) {
    var mot = 'Traslado ' + t.id + ' a ' + nombreLugar(t.a);
    t.lineas.forEach(function (l) { Object.keys(l.cant).forEach(function (k) { mover(t.de, l.p, k, -l.cant[k], mot); }); });
    t.envio = { fecha: C.ahora(), quien: C.E.sesion.persona, lleva: lleva || '' }; t.estado = 'camino';
  }

  /* ---------- Un traslado ---------- */
  C.ruta(/^traslado-(.+)$/, function (id) {
    var t = traslado(id);
    if (!t) { C.rutas['no-existe'](); return; }
    var est = estadoTr(t), puede = C.yoPuedo('trasladar'), rec = puedeRecibir(t), n = prendasLineas(t.lineas), llego = t.recibido ? suma(t.recibido, prendasCant) : null;
    // La guía se arma en «Guías» (emitir.js), que la llena con las sedes y las prendas de este traslado
    // Con una feria, «Guías» pone la dirección de la feria de un lado y la sede del otro
    var ge = guiaDe(t), hayGuia = !!(ge || t.guia), conFeria = esFeria(t.de) || esFeria(t.a);
    var viaja = t.recibido ? 'Viajó con la mercadería.' : t.envio ? 'Viaja con la mercadería.' : 'Lista: viaja con la mercadería.';
    var guia = '<a class="btn btn-2" href="#guia-nueva-traslado-' + e(t.id) + '">' + C.ic('file-text') + 'Hacer la guía</a>';
    var acc = '';
    if (t.estado === 'preparado' && puede) acc = (hayGuia ? '' : guia) + mas('tr-menu', t.id) + '<button class="btn btn-principal" data-accion="tr-enviar" data-id="' + e(t.id) + '">' + C.ic('truck') + 'Enviar</button>';
    else if (t.estado === 'camino') acc = (hayGuia || !puede ? '' : guia) + (rec ? '<button class="btn btn-principal" data-accion="tr-recibir" data-id="' + e(t.id) + '">' + C.ic('package-check') + 'Recibir</button>' : '');
    else if (t.estado === 'diferencia' && !t.resuelto && puede) acc = '<button class="btn btn-principal" data-accion="tr-resolver" data-id="' + e(t.id) + '">' + C.ic('alert') + 'Resolver la diferencia</button>';
    var pasos = [['Preparado', t.preparo], ['En camino', t.envio], [t.estado === 'diferencia' ? 'Recibido con diferencia' : 'Recibido', t.recibio]];
    var html = '<div class="pagina">' +
      C.encabezado({ volver: ['traslados', 'Traslados'], tituloHTML: 'Traslado <span class="mono">' + e(t.id) + '</span>',
        bajada: C.estadoHTML(est) + ' ' + deA(t) + '<span class="medio">. ' + C.prendas(n) + (t.motivo ? '. ' + e(t.motivo) : '') + '.</span>', acciones: acc }) +
      (t.estado !== 'cancelado' ? '<ol class="o4-tiempo" aria-label="Quién lo movió">' + pasos.map(function (p, i) {
        var hecho = !!p[1];
        return '<li class="' + (hecho ? 'hecho' : '') + '"><span class="n">' + (hecho ? C.ic('check', 'ic-16') : i + 1) + '</span><span><b>' + e(p[0]) + '</b><span class="suave chico">' +
          (hecho ? e(C.persona(p[1].quien).nombre) + ', ' + C.diaHora(p[1].fecha).toLowerCase() + (i === 1 && p[1].lleva ? '. ' + e(p[1].lleva) : '') : 'Todavía no') + '</span></span></li>';
      }).join('') + '</ol>' : '') +
      (t.estado === 'camino' && !rec ? '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>Lo recibe quien trabaja en ' + e(nombreLugar(t.a)) + ': cuenta las prendas y confirma. ' + PROP + '</span></p>' : '') +
      (t.estado === 'diferencia' ? '<div class="aviso ' + (t.resuelto ? 'info' : 'error') + ' aviso-fila">' + C.ic(t.resuelto ? 'circle-check' : 'alert', 'ic-16') + '<span><b>Llegaron ' + llego + ' de ' + n + '.</b> ' + e(textoDif(t)) +
        (t.resuelto ? ' Lo resolvió ' + e(quien(t.resuelto.quien)) + (t.resuelto.como ? ': ' + e(minus(difTexto(t.resuelto.como, t))) : '') + '.' +
          (t.resuelto.sobro ? ' ' + e(lugaresTr(D.sobraTraslado.hecho, t)) + '.' : '') +
          (t.resuelto.autorizo ? ' Lo autorizó ' + e(quien(t.resuelto.autorizo)) + '.' : '') +
          (t.resuelto.nota ? ' Nota: ' + e(t.resuelto.nota) : '') : '') + '</span></div>' : '') +
      '<div class="dos-col"><div class="bloque">' + t.lineas.map(function (l, i) {
        var p = C.producto(l.p), r = t.recibido ? t.recibido[i] : null;
        return '<section class="tarjeta bloque" aria-label="' + e(p.nombre) + '"><a class="prod o4-prod-enlace" href="#producto-' + e(p.id) + '">' + C.mini(p) + '<span class="prod__texto"><b>' + e(p.nombre) + '</b><span>' + C.prendas(prendasCant(l.cant)) + (r && prendasCant(r) !== prendasCant(l.cant) ? ', llegaron ' + prendasCant(r) : '') + '</span></span></a>' +
          // Lo que llegó en una talla que no se envió también se ve: «1 de 0»
          C.matriz({ p: p, valor: function (k) { return l.cant[k]; }, leer: !r, celda: r ? function (k, v) { var q = r[k] || 0; v = v || 0; return !v && !q ? '<span class="celda-off">0</span>' : q === v ? '<span class="num">' + v + '</span>' : '<span class="num texto-error o4-de" title="Llegaron ' + q + ' de ' + v + '">' + q + ' <span>de ' + v + '</span></span>'; } : null }) + '</section>';
      }).join('') + '</div>' +
      '<aside class="pegado bloque"><section class="tarjeta bloque"><h2>Guía de remisión</h2>' + (ge
          ? '<p class="o4-con-ico" style="margin:0">' + C.ic('file-text', 'ic-16') + '<a class="mono" href="#guia-' + e(ge.id) + '">' + e(ge.id) + '</a></p><span class="suave chico">' + (ge.estado === 'rechazado' ? 'SUNAT no la aceptó. Ábrala para corregirla.' : viaja) + '</span>'
          : t.guia ? '<p class="o4-con-ico" style="margin:0">' + C.ic('file-text', 'ic-16') + '<span class="mono">' + e(t.guia) + '</span></p><span class="suave chico">' + viaja + '</span>'
          : '<p class="medio chico" style="margin:0">' + (conFeria ? 'Para llevar mercadería a una feria o traerla de vuelta, SUNAT también pide guía de remisión, con la dirección de la feria.' : 'Para mover mercadería entre sus locales, SUNAT pide guía de remisión.') + '</p>' +
            (puede && (t.estado === 'preparado' || t.estado === 'camino') ? guia : '')) + '</section>' +
        '<section class="tarjeta bloque"><h2>Resumen</h2><dl class="resumen-filas"><dt>Sale de</dt><dd>' + e(nombreLugar(t.de)) + '</dd><dt>Llega a</dt><dd>' + e(nombreLugar(t.a)) + '</dd><dt>Enviadas</dt><dd class="num">' + C.numero(n) + '</dd>' +
          (llego != null ? '<dt>Llegaron</dt><dd class="num' + (llego !== n ? ' texto-error' : '') + '">' + C.numero(llego) + '</dd>' : '') + '</dl></section></aside></div></div>';
    C.pantalla({ titulo: 'Traslado ' + t.id, activo: 'traslados', html: html });
  });
  // La guía de un traslado la emite «Guías» (emitir.js) y la guarda con el número del traslado: aquí solo se busca.
  // Una guía deshecha ya no está en esa lista; si hay una rechazada y otra que vale, cuenta la que vale.
  function guiaDe(t) {
    var l = (C.guias ? C.guias() : []).filter(function (g) { return g.traslado === t.id; });
    return l.find(function (g) { return g.estado !== 'rechazado'; }) || l[0] || null;
  }
  // Lo que no cuadró al recibir: lo que faltó y lo que llegó de más, también en una talla que no se envió.
  // «rec»: lo que se está contando en el panel de recibir; si no, lo que ya se recibió.
  function difTr(t, rec) {
    var faltan = [], sobran = [];
    t.lineas.forEach(function (l, i) {
      var r = ((rec || t.recibido || [])[i]) || {};
      Object.keys(l.cant).concat(Object.keys(r).filter(function (k) { return !(k in l.cant); })).forEach(function (k) {
        var d = (l.cant[k] || 0) - (r[k] || 0);
        if (d > 0) faltan.push({ p: l.p, k: k, n: d }); else if (d < 0) sobran.push({ p: l.p, k: k, n: -d });
      });
    });
    return { faltan: faltan, sobran: sobran };
  }
  function textoDif(t) {
    var d = difTr(t), que = function (y) { var p = C.producto(y.p); return ' (' + p.nombre.toLowerCase() + (y.k ? ', ' + variante(p, y.k) : '') + ')'; };
    var f = d.faltan.map(function (y) { return (y.n === 1 ? 'faltó 1' : 'faltaron ' + y.n) + que(y); })
      .concat(d.sobran.map(function (y) { return (y.n === 1 ? 'llegó 1 de más' : 'llegaron ' + y.n + ' de más') + que(y); }));
    var s = listaY(f); return s.charAt(0).toUpperCase() + s.slice(1) + '.';
  }
  function lugaresTr(texto, t) { return texto.replace('{a}', nombreLugar(t.a)).replace('{de}', nombreLugar(t.de)); }
  function difTexto(id, t) { var y = D.diferenciasTraslado.find(function (d) { return d.id === id; }); return y ? y.t + ': ' + minus(lugaresTr(y.d, t)) : id; }

  Object.assign(C.acciones, {
    'tr-menu': function (el) {
      var t = traslado(el.dataset.id);
      C.menu(el, [{ t: 'Cancelar el traslado', icono: 'ban', fn: function () { var antes = foto(); t.estado = 'cancelado'; listo('Canceló el traslado ' + t.id + '. Queda en la lista como cancelado.', antes, 'ban'); } }], 'der');
    },
    'tr-enviar': function (el) {
      var t = traslado(el.dataset.id), falta = [];
      t.lineas.forEach(function (l) { var p = C.producto(l.p); Object.keys(l.cant).forEach(function (k) { if (l.cant[k] > stockEn(t.de, p, k)) falta.push(p.nombre + (k ? ', ' + variante(p, k) : '')); }); });
      C.panel({
        titulo: 'Enviar el traslado ' + t.id,
        html: '<p class="medio" style="margin:0">' + C.prendas(prendasLineas(t.lineas)) + ' salen del stock de ' + e(nombreLugar(t.de)) + ' y viajan a ' + e(nombreLugar(t.a)) + '.</p>' +
          (falta.length ? '<p class="aviso error">' + C.ic('alert', 'ic-16') + '<span>Ya no alcanza: ' + e(listaY(falta)) + '. Se vendió mientras estaba preparado. Cancélelo y arme otro.</span></p>' : '') +
          '<div class="campo"><label for="te-lleva">¿Quién lo lleva y cómo?</label><input class="control" id="te-lleva" placeholder="Por ejemplo: Diego, en taxi" data-foco></div>' +
          (t.guia || guiaDe(t) ? '' : '<p class="aviso">' + C.ic('file-text', 'ic-16') + '<span>Todavía no hace la guía de remisión. Hágala antes de que salga.</span></p>'),
        pie: '<button class="btn btn-principal" id="te-ok"' + (falta.length ? ' aria-disabled="true"' : '') + '>' + C.ic('truck') + 'Enviar</button>',
        alMontar: function (pn) {
          pn.querySelector('#te-ok').addEventListener('click', function () {
            if (falta.length) return;
            var antes = foto(); enviarTr(t, pn.querySelector('#te-lleva').value.trim());
            listo('Envió el traslado. Salió del stock de ' + nombreLugar(t.de) + '.', antes, 'truck');
          });
        }
      });
    },
    'tr-recibir': function (el) {
      var t = traslado(el.dataset.id), recibido = t.lineas.map(function (l) { return C.copia(l.cant); });
      C.panel({
        titulo: 'Recibir el traslado ' + t.id,
        html: '<p class="medio" style="margin:0">Cuente lo que llegó. Ya escribimos lo que enviaron: cambie solo lo que no cuadre.</p>' +
          t.lineas.map(function (l, i) {
            var p = C.producto(l.p);
            return '<div class="bloque o4-apretado"><div class="prod">' + C.mini(p) + '<span class="prod__texto"><b>' + e(p.nombre) + '</b><span>Enviaron ' + C.numero(prendasCant(l.cant)) + '</span></span></div>' +
              C.matriz({ p: p, valor: function (k) { return recibido[i][k]; }, entrada: 'trr-cant', attrs: 'data-l="' + i + '"' }) + '</div>';
          }).join('') + '<div id="trr-dif" aria-live="polite"></div>',
        pie: '<button class="btn btn-principal" id="trr-ok"></button>',
        alMontar: function (pn) {
          var ok = pn.querySelector('#trr-ok');
          function act() {
            // Se compara talla por talla: una de menos y una de más no se tapan entre sí
            var r = suma(recibido, prendasCant), d = difTr(t, recibido), nf = suma(d.faltan, function (y) { return y.n; }), ns = suma(d.sobran, function (y) { return y.n; });
            var dice = [nf ? (nf === 1 ? 'Falta 1 prenda' : 'Faltan ' + nf + ' prendas') : '', ns ? (ns === 1 ? 'llegó 1' : 'llegaron ' + ns) + ' de más' : ''].filter(Boolean).join(' y ');
            pn.querySelector('#trr-dif').innerHTML = dice ? '<p class="aviso">' + C.ic('alert', 'ic-16') + '<span>' + dice.charAt(0).toUpperCase() + dice.slice(1) + '. Queda como «recibido con diferencia» para resolverlo.</span></p>' : '';
            ok.innerHTML = C.ic('package-check') + 'Sumar ' + C.prendas(r) + ' a ' + e(nombreLugar(t.a));
          }
          pn.addEventListener('input', function (ev) {
            var c = ev.target; if (!c.classList.contains('celda-input')) return;
            var q = C.leerCelda(c), r = recibido[+c.dataset.l]; if (q) r[c.dataset.clave] = q; else delete r[c.dataset.clave];
            C.sumarMatriz(c.closest('table')); act();
          });
          act();
          ok.addEventListener('click', function () {
            var antes = foto(), r = suma(recibido, prendasCant), mot = 'Traslado ' + t.id + ' de ' + nombreLugar(t.de);
            t.lineas.forEach(function (l, i) { Object.keys(recibido[i]).forEach(function (k) { mover(t.a, l.p, k, recibido[i][k], mot); }); });
            t.recibido = recibido; t.recibio = { fecha: C.ahora(), quien: C.E.sesion.persona };
            var igual = t.lineas.every(function (l, i) { var ks = Object.keys(l.cant).concat(Object.keys(recibido[i])); return ks.every(function (k) { return (recibido[i][k] || 0) === (l.cant[k] || 0); }); });
            t.estado = igual ? 'recibido' : 'diferencia';
            listo(igual ? 'Recibió el traslado completo: ' + C.prendas(r) + ' en ' + nombreLugar(t.a) + '.' : 'Recibió ' + C.prendas(r) + '. La diferencia queda por resolver.', antes, 'package-check');
          });
        }
      });
    },
    'tr-resolver': function (el) {
      // Lo que faltó se resuelve con una de las opciones; lo que llegó de más ya entró al destino y aquí se descuenta del origen
      var t = traslado(el.dataset.id), dif = difTr(t), como = dif.faltan.length ? D.diferenciasTraslado[0].id : null;
      C.panel({
        titulo: 'Resolver la diferencia',
        html: '<p class="medio" style="margin:0">' + e(textoDif(t)) + (dif.faltan.length ? ' ¿Qué pasó con lo que faltó?' : '') + '</p>' +
          (dif.faltan.length ? '<div class="opciones opciones-regla" role="radiogroup" aria-label="Qué pasó con lo que faltó">' + D.diferenciasTraslado.map(function (d, i) {
            var pide = d.regla && pideRegla(d.regla), pin = pide ? '. Pide ' + C.elPin() + ' ' + ('de ' + C.permisoDef(pide).quien).replace(/^de el /, 'del ') : '';
            return '<button type="button" class="opcion opcion-alta" role="radio" aria-checked="' + (i === 0) + '" data-v="' + d.id + '"><span><b class="peso">' + e(d.t) + '</b>' + (d.regla ? ' ' + PROP : '') + '<br><span class="suave chico">' + e(lugaresTr(d.d, t) + pin) + '</span></span></button>'; }).join('') + '</div>' : '') +
          (dif.sobran.length ? '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span><b>' + e(D.sobraTraslado.t) + '.</b> ' + e(lugaresTr(D.sobraTraslado.d, t)) + '. ' + PROP + '</span></p>' : '') +
          '<div class="campo"><label for="tres-nota">Nota (si quiere)</label><input class="control" id="tres-nota" placeholder="Por ejemplo: estaba en otra caja"></div>',
        pie: '<button class="btn btn-principal" id="tres-ok">' + C.ic('check') + 'Guardar</button>',
        alMontar: function (pn) {
          pn.querySelectorAll('[data-v]').forEach(function (b) { b.addEventListener('click', function () { como = b.dataset.v; marcarUno(pn, '[data-v]', b); }); });
          pn.querySelector('#tres-ok').addEventListener('click', function () {
            var nota = pn.querySelector('#tres-nota').value.trim();
            function guardar(autorizo) {
              var antes = foto(), mot = 'Diferencia del traslado ' + t.id;
              dif.faltan.forEach(function (y) {
                if (como === 'aparecio') mover(t.a, y.p, y.k, y.n, mot + ': apareció');
                if (como === 'origen') mover(t.de, y.p, y.k, y.n, mot + ': nunca salió');
              });
              dif.sobran.forEach(function (y) { mover(t.de, y.p, y.k, -y.n, mot + ': salió de más'); });
              t.resuelto = { como: como, sobro: dif.sobran.length > 0, fecha: C.ahora(), quien: C.E.sesion.persona, autorizo: autorizo || null, nota: nota };
              listo('Resolvió la diferencia del traslado ' + t.id + '.', antes, 'circle-check');
            }
            // Si la opción elegida tiene su regla y la regla lo pide (de fábrica no), lo autoriza alguien más
            var regla = (D.diferenciasTraslado.find(function (d) { return d.id === como; }) || {}).regla, pide = regla && pideRegla(regla);
            if (pide) { C.autorizar({ accion: 'dar por perdidas las prendas del traslado ' + t.id, porque: 'Dar mercadería por perdida lo decide ' + C.permisoDef(pide).quien + '.', regla: regla, quien: C.E.sesion.persona, alOk: guardar }); return; }
            guardar(null);
          });
        }
      });
    }
  });

  /* ======================================================================
     Confección: órdenes a talleres (ola 4)
     ====================================================================== */
  function orden(id) { return o4().ordenes.find(function (o) { return o.id === id; }); }
  function estadoOrden(o) {
    if (o.cerrada) return { t: 'Completa', tono: 'ok', ic: 'circle-check' };
    var hecho = prendasCant(entregadas(o)), total = prendasCant(o.cant), d = C.diasHasta(o.entrega);
    if (d < 0) return { t: 'Atrasada: debió terminar ' + (d === -1 ? 'ayer' : 'hace ' + -d + ' días'), tono: 'error', ic: 'alert' };
    return { t: (hecho ? 'Entregó ' + hecho + ' de ' + total : 'En confección') + ', ' + C.cuando(o.entrega, 'termina', 'debió terminar'), tono: 'neutro', ic: 'scissors' };
  }
  C.ruta('confeccion', function () {
    var x = o4(), ver = verCostos(), puede = C.yoPuedo('stock');
    var abiertas = x.ordenes.filter(function (o) { return !o.cerrada; }), cerradas = x.ordenes.filter(function (o) { return o.cerrada; });
    var porRecibir = suma(abiertas, function (o) { return prendasCant(faltanOrden(o)); }), debe = suma(x.ordenes, deudaOrden);
    function filas(l) {
      return '<div class="tabla-caja lista-cel"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Orden</th><th>Producto</th><th class="der">Prendas</th><th class="col-ancha">Entregó</th>' + (ver ? '<th class="der">Cada prenda</th>' : '') + '<th>Estado</th></tr></thead><tbody>' +
        l.map(function (o) {
          var p = C.producto(o.p), tot = prendasCant(o.cant), h = prendasCant(entregadas(o));
          return '<tr class="clic" data-accion="ord-abrir" data-id="' + e(o.id) + '"><td><div class="doble"><a class="fila-enlace mono" href="#orden-' + e(o.id) + '">' + e(o.id) + '</a><span>' + e(C.proveedor(o.taller).nombre) + '</span></div></td>' +
            '<td><div class="prod">' + C.mini(p) + '<span class="prod__texto"><b>' + e(p.nombre) + '</b><span>Pedida el ' + C.fecha(o.fecha) + '</span></span></div></td><td class="der num">' + C.numero(tot) + '</td>' +
            '<td class="col-ancha"><div class="o4-avance"><span class="medidor"><i class="' + (h >= tot ? 'lleno' : '') + '" style="width:' + Math.round(h / (tot || 1) * 100) + '%"></i></span><span class="num chico">' + h + ' de ' + tot + '</span></div></td>' +
            (ver ? '<td class="der num">' + C.soles(costoPrenda(o)) + '</td>' : '') + '<td class="celda-estado">' + C.estadoHTML(estadoOrden(o)) + '</td></tr>';
        }).join('') + '</tbody></table></div>' +
        '<div class="filas">' + l.map(function (o) {
          var p = C.producto(o.p);
          return '<a class="fila-movil" href="#orden-' + e(o.id) + '"><b class="fila-movil__titulo">' + e(p.nombre) + '</b><b class="fila-movil__monto num">' + C.prendas(prendasCant(o.cant)) + '</b><span class="fila-movil__estado">' + C.estadoHTML(estadoOrden(o)) + '</span>' +
            '<span class="fila-movil__meta suave chico"><span class="mono">' + e(o.id) + '</span>, ' + e(C.proveedor(o.taller).nombre) + '</span></a>';
        }).join('') + '</div></div>';
    }
    var html = '<div class="pagina">' +
      C.encabezado({ titulo: 'Confección', bajada: '<span class="medio">Lo que manda a hacer a sus talleres: la tela que entrega, las prendas que recibe y lo que le cuesta cada una.</span>',
        acciones: puede ? '<button class="btn btn-principal" data-accion="ord-nueva">' + C.ic('plus') + 'Nueva orden</button>' : '' }) +
      '<section class="cifras" aria-label="Resumen">' + cifra('Órdenes en confección', C.numero(abiertas.length)) + cifra('Prendas por recibir', C.numero(porRecibir)) +
        (ver ? cifra('Usted debe a talleres', C.soles(debe), debe ? '<a href="#pagos-proveedores">Ver y pagar</a>' : '') : '') + '</section>' +
      (abiertas.length ? '<section class="bloque"><h2>En confección</h2>' + filas(abiertas) + '</section>'
        : '<div class="tarjeta-plana">' + C.vacio({ icono: 'scissors', titulo: 'No tiene órdenes en confección', texto: 'Haga una orden al taller con las prendas por talla y color.', boton: puede ? '<button class="btn btn-2" data-accion="ord-nueva">' + C.ic('plus') + 'Nueva orden</button>' : '' }) + '</div>') +
      (cerradas.length ? '<section class="bloque"><h2>Completas</h2>' + filas(cerradas) + '</section>' : '') +
    '</div>';
    C.pantalla({ titulo: 'Confección', activo: 'compras', html: html });
  });

  C.ruta(/^orden-(.+)$/, function (id) {
    var o = orden(id);
    if (!o) { C.rutas['no-existe'](); return; }
    var p = C.producto(o.p), tal = C.proveedor(o.taller), ver = verCostos(), puede = C.yoPuedo('stock'), h = entregadas(o), falta = faltanOrden(o);
    var tot = prendasCant(o.cant), hecho = prendasCant(h), debe = deudaOrden(o), ins = insumosOrden(o), cp = costoPrenda(o), abierta = !o.cerrada;
    // Ver lo que se debe no alcanza para pagarlo: el botón lo ve quien puede pagar
    var acc = (ver && debe > 0 && puedePagar() ? '<button class="btn btn-2" data-accion="ord-pagar" data-id="' + e(o.id) + '">' + C.ic('wallet') + 'Pagar al taller</button>' : '') +
      (abierta && puede ? mas('ord-menu', o.id) + '<button class="btn btn-principal" data-accion="ord-entrega" data-id="' + e(o.id) + '">' + C.ic('package-check') + 'Registrar una entrega</button>' : '');
    var html = '<div class="pagina">' +
      C.encabezado({ volver: ['confeccion', 'Confección'], tituloHTML: e(p.nombre) + ' <span class="mono suave">' + e(o.id) + '</span>',
        bajada: C.estadoHTML(estadoOrden(o)) + ' <span class="medio">' + e(tal.nombre) + ', pedida el ' + C.fecha(o.fecha) + '. Entra a ' + e(C.sede(o.sede).nombre) + '.</span>', acciones: acc }) +
      '<section class="cifras" aria-label="Avance">' + cifra('Pidió', C.prendas(tot)) + cifra('Entregó', C.prendas(hecho)) + cifra('El taller le debe', C.prendas(tot - hecho)) +
        (ver ? cifra('Usted le debe', C.soles(debe), 'Por ' + C.cuenta(hecho, 'prenda entregada', 'prendas entregadas')) : '') + '</section>' +
      '<div class="dos-col"><div class="bloque">' +
        '<section class="tarjeta bloque" aria-labelledby="t-ocuad"><div class="bloque__enc"><h2 id="t-ocuad">Por talla y color</h2><span class="suave chico">Entregadas de pedidas</span></div>' +
          C.matriz({ p: p, valor: function (k) { return o.cant[k]; }, totales: false, celda: function (k, v) { var q = h[k] || 0; return !v ? '<span class="celda-off">0</span>' : '<span class="num o4-de' + (q >= v ? ' texto-ok' : '') + '">' + q + ' <span class="suave">de ' + v + '</span></span>'; } }) +
          (prendasCant(falta) ? '<p class="medio chico" style="margin:0"><b class="peso">Faltan:</b> ' + e(Object.keys(falta).map(function (k) { return falta[k] + ' ' + (variante(p, k) || '').replace(', ', ' '); }).join('; ')) + '.</p>' : '<p class="estado ok">' + C.ic('circle-check') + '<span>El taller entregó todo.</span></p>') + '</section>' +
        '<section class="tarjeta bloque" aria-labelledby="t-oent"><h2 id="t-oent">Entregas</h2>' + (o.entregas.length ? '<div class="lista-simple">' + o.entregas.slice().reverse().map(function (y) {
            return '<div class="fila-ajuste"><span class="tarea__ico">' + C.ic('package-check') + '</span><span class="fila-ajuste__texto"><b>' + C.prendas(prendasCant(y.cant)) + '</b><span class="suave chico">' + C.diaHora(y.fecha) + ', recibió ' + e(quien(y.quien)) + ' en ' + e(C.sede(y.sede).nombre) + '</span></span></div>';
          }).join('') + '</div>' : '<p class="suave chico" style="margin:0">Todavía no entrega. Cada entrega, aunque sea parcial, entra al stock.</p>') + '</section>' +
        '<section class="tarjeta bloque" aria-labelledby="t-oins"><div class="bloque__enc"><h2 id="t-oins">Tela e insumos que le dio</h2>' + (abierta && puede ? '<button class="btn btn-2" data-accion="ord-insumo" data-id="' + e(o.id) + '">' + C.ic('plus') + 'Anotar</button>' : '') + '</div>' +
          (o.insumos.length ? '<div class="lista-simple">' + o.insumos.map(function (i) {
            return '<div class="fila-ajuste"><span class="fila-ajuste__texto"><b>' + e(i.t) + '</b><span class="suave chico">' + (i.cant ? e(i.cant) + ', ' : '') + C.fecha(i.fecha) + '</span></span>' + (ver ? '<span class="fila-ajuste__fin"><b class="num">' + C.soles(i.costo) + '</b></span>' : '') + '</div>';
          }).join('') + '</div>' : '<p class="suave chico" style="margin:0">Todavía no anota la tela que le dio.</p>') + '</section>' +
      '</div><aside class="pegado bloque">' +
        (ver ? '<section class="tarjeta bloque"><h2>Cada prenda le cuesta</h2><dl class="resumen-filas"><dt>Tela e insumos, ' + C.soles(ins) + ' entre ' + tot + '</dt><dd class="num">' + C.soles(tot ? ins / tot : 0) + '</dd>' +
            '<dt>Confección</dt><dd class="num">' + C.soles(o.precio) + '</dd><dt class="grande">Cada prenda</dt><dd class="grande num">' + C.soles(cp) + '</dd></dl>' +
            (p.costo ? '<p class="ganancia">' + C.ic(cp <= p.costo ? 'trending-up' : 'alert') + '<span>' + (cp <= p.costo ? 'Le sale ' + C.soles(p.costo - cp) + ' menos que su costo de hoy, ' + C.soles(p.costo) + '.' : 'Le sale ' + C.soles(cp - p.costo) + ' más que su costo de hoy, ' + C.soles(p.costo) + '.') + ' La vende a ' + C.soles(p.precio) + '.</span></p>' : '') + '</section>' : '') +
        '<section class="tarjeta bloque"><h2>Taller</h2><p style="margin:0"><a href="#proveedor-' + e(tal.id) + '">' + e(tal.nombre) + '</a><br><span class="suave chico">' + (tal.contacto ? 'Le atiende ' + e(tal.contacto) : '') + (tal.distrito ? ', ' + e(tal.distrito) : '') + '</span></p>' +
          (ver ? '<dl class="resumen-filas"><dt>Confección por prenda</dt><dd class="num">' + C.soles(o.precio) + '</dd><dt>Le pagó</dt><dd class="num">' + C.soles(suma(o.pagos, function (q) { return q.monto; })) + '</dd><dt class="grande">Le debe</dt><dd class="grande num">' + C.soles(debe) + '</dd></dl>' : '') + '</section>' +
        '<section class="tarjeta bloque"><h2>Historial</h2><ol class="lista-simple o4-historia">' + o.historial.slice().reverse().map(function (y) {
          return '<li>' + C.ic('history', 'ic-16') + '<span>' + e(y.texto) + '<br><span class="suave chico">' + e(C.persona(y.quien).nombre) + ', ' + C.diaHora(y.fecha).toLowerCase() + '</span></span></li>'; }).join('') + '</ol></section>' +
      '</aside></div></div>';
    C.pantalla({ titulo: p.nombre + ' ' + o.id, activo: 'compras', html: html });
  });

  Object.assign(C.acciones, {
    'ord-abrir': function (el, ev) { if (ev.target.closest('a, button')) return; C.ir('orden-' + el.dataset.id); },
    'ord-pagar': function (el) { if (C.o4pagar) C.o4pagar(['orden:' + el.dataset.id]); else C.ir('pagos-proveedores'); },
    'ord-menu': function (el) {
      var o = orden(el.dataset.id);
      C.menu(el, [
        { t: 'Escribirle al taller', icono: 'whatsapp', fn: function () { C.aviso('En su celular se abre WhatsApp con ' + C.proveedor(o.taller).nombre + '.', { icono: 'whatsapp' }); } },
        '-', { t: 'Dar la orden por terminada', icono: 'circle-check', fn: function () {
          var antes = foto(), f = prendasCant(faltanOrden(o)); o.cerrada = C.ahora(); o.historial.push({ fecha: C.ahora(), texto: f ? 'La dio por terminada: el taller no entregó ' + C.prendas(f) : 'La dio por terminada', quien: C.E.sesion.persona });
          listo('La orden quedó terminada.', antes, 'circle-check');
        } }
      ], 'der');
    },
    'ord-insumo': function (el) {
      var o = orden(el.dataset.id);
      C.panel({
        titulo: 'Anotar tela o insumos',
        html: '<div class="campo"><label for="oi-t">Qué le dio</label><input class="control" id="oi-t" placeholder="Por ejemplo: tela jersey negro" data-foco></div>' +
          '<div class="fila-campos"><div class="campo"><label for="oi-c">Cuánto</label><input class="control" id="oi-c" placeholder="Por ejemplo: 12 kilos"></div>' +
          '<div class="campo"><label for="oi-m">Le costó</label><input class="control control-monto" id="oi-m" inputmode="decimal" placeholder="S/ 0.00"></div></div>' +
          '<p class="medio chico" style="margin:0">Se reparte entre las prendas de la orden y sube el costo de cada una.</p><div id="oi-err"></div>',
        pie: '<button class="btn btn-principal" id="oi-ok">' + C.ic('check') + 'Anotar</button>',
        alMontar: function (pn) {
          pn.querySelector('#oi-ok').addEventListener('click', function () {
            var t = pn.querySelector('#oi-t').value.trim(), m = C.leerMonto(pn.querySelector('#oi-m').value);
            if (!t) { error(pn.querySelector('#oi-err'), 'Escriba qué le dio.'); pn.querySelector('#oi-t').focus(); return; }
            var antes = foto();
            o.insumos.push({ t: t, cant: pn.querySelector('#oi-c').value.trim(), costo: m > 0 ? redondo(m) : 0, fecha: C.ahora() });
            o.historial.push({ fecha: C.ahora(), texto: 'Le dio: ' + t, quien: C.E.sesion.persona });
            listo('Anotó: ' + t + '.' + (verCostos() ? ' Cada prenda ahora cuesta ' + C.soles(costoPrenda(o)) + '.' : ''), antes, 'scissors');
          });
        }
      });
    },
    'ord-entrega': function (el) {
      var o = orden(el.dataset.id), p = C.producto(o.p), falta = faltanOrden(o), rec = C.copia(falta);
      C.panel({
        titulo: 'Registrar una entrega',
        html: '<p class="medio" style="margin:0">Cuente lo que trajo el taller. Ya escribimos lo que falta: cambie lo que no trajo.</p>' +
          '<div class="campo"><label for="oe-sede">Entra al stock de</label><select class="control" id="oe-sede">' + D.sedes.map(function (s) { return '<option value="' + s.id + '"' + (s.id === o.sede ? ' selected' : '') + '>Sede ' + e(s.nombre) + '</option>'; }).join('') + '</select></div>' +
          '<div class="bloque o4-apretado"><div class="prod">' + C.mini(p) + '<span class="prod__texto"><b>' + e(p.nombre) + '</b><span>Faltan ' + C.numero(prendasCant(falta)) + '</span></span></div>' +
          matrizCon(p, function (k) { return rec[k]; }, 'oe-cant', '', function (k) { return falta[k] || 0; }, 'faltan') + '</div><div id="oe-res" aria-live="polite"></div>',
        pie: '<button class="btn btn-principal" id="oe-ok"></button>',
        alMontar: function (pn) {
          var ok = pn.querySelector('#oe-ok');
          function act() { var n = prendasCant(rec), s = C.sede(pn.querySelector('#oe-sede').value).nombre; ok.setAttribute('aria-disabled', String(!n)); ok.innerHTML = C.ic('package-check') + (n ? 'Sumar ' + C.prendas(n) + ' a ' + e(s) : 'Escriba lo que trajo'); }
          pn.addEventListener('input', function (ev) { var c = ev.target; if (!c.classList.contains('celda-input')) return; var q = C.leerCelda(c); if (q) rec[c.dataset.clave] = q; else delete rec[c.dataset.clave]; C.sumarMatriz(c.closest('table')); act(); });
          pn.querySelector('#oe-sede').addEventListener('change', act);
          act();
          ok.addEventListener('click', function () {
            var n = prendasCant(rec); if (!n) return;
            var antes = foto(), sede = pn.querySelector('#oe-sede').value, mot = 'Entrega del ' + C.proveedor(o.taller).nombre + ', orden ' + o.id, pr = C.producto(o.p);
            // El costo del producto se promedia con lo que cuesta cada prenda de esta orden, antes de sumar el stock
            if (C.costoPromedio) pr.costo = C.costoPromedio(pr, n, costoPrenda(o));
            Object.keys(rec).forEach(function (k) { mover(sede, o.p, k, rec[k], mot); });
            o.entregas.push({ fecha: C.ahora(), cant: C.copia(rec), quien: C.E.sesion.persona, sede: sede });
            var queda = prendasCant(faltanOrden(o));
            o.historial.push({ fecha: C.ahora(), texto: 'El taller entregó ' + C.prendas(n) + (queda ? '. Faltan ' + queda : '. Entregó todo'), quien: C.E.sesion.persona });
            if (!queda) o.cerrada = C.ahora();
            listo('Sumó ' + C.prendas(n) + ' al stock de ' + C.sede(sede).nombre + '.' + (queda ? ' El taller todavía le debe ' + C.prendas(queda) + '.' : ' La orden quedó completa.'), antes, 'package-check', 8000);
          });
        }
      });
    },
    'ord-nueva': function () {
      var talleres = C.proveedores().filter(function (y) { return y.taller; }), est = { cant: {} };
      var prods = C.E.productos.filter(function (p) { return p.activo !== false && (p.ejes || []).length; });
      est.p = (talleres[0] && talleres[0].vende && talleres[0].vende[0]) || prods[0].id;
      if (!talleres.length) { C.aviso('Primero registre su taller como proveedor.', { icono: 'alert' }); return; }
      C.panel({
        titulo: 'Nueva orden al taller',
        html: '<div class="fila-campos"><div class="campo"><label for="on-tal">Taller</label><select class="control" id="on-tal">' + talleres.map(function (t) { return '<option value="' + t.id + '">' + e(t.nombre) + '</option>'; }).join('') + '</select></div>' +
            '<div class="campo"><label for="on-prod">Producto</label><select class="control" id="on-prod">' + prods.map(function (p) { return '<option value="' + p.id + '"' + (p.id === est.p ? ' selected' : '') + '>' + e(p.nombre) + '</option>'; }).join('') + '</select></div></div>' +
          '<div class="campo"><span class="campo__rotulo">Cuántas de cada talla y color</span><div id="on-mat"></div></div>' +
          '<div class="fila-campos"><div class="campo"><label for="on-precio">Confección por prenda</label><input class="control control-monto" id="on-precio" inputmode="decimal" placeholder="S/ 0.00"><span class="campo__nota">Lo que cobra el taller por coser cada una.</span></div>' +
            '<div class="campo"><label for="on-fecha">La entrega el</label><input class="control" type="date" id="on-fecha" value="' + iso(C.dia(D.confeccionDias)) + '" min="' + iso(C.HOY) + '"><span class="campo__nota">Sale a ' + D.confeccionDias + ' días. Cámbielo. ' + PROP + '</span></div></div>' +
          '<div class="campo"><label for="on-sede">Entra a</label><select class="control" id="on-sede">' + D.sedes.map(function (s) { return '<option value="' + s.id + '"' + (s.id === C.E.sesion.sede ? ' selected' : '') + '>Sede ' + e(s.nombre) + '</option>'; }).join('') + '</select></div>' +
          '<p class="medio chico" style="margin:0">La tela y los insumos que le da los anota después, en la orden.</p><div id="on-err"></div>',
        pie: '<button class="btn btn-principal" id="on-ok">' + C.ic('scissors') + 'Hacer la orden</button>',
        alMontar: function (pn) {
          function mat() { est.p = pn.querySelector('#on-prod').value; est.cant = {}; pn.querySelector('#on-mat').innerHTML = C.matriz({ p: C.producto(est.p), valor: function (k) { return est.cant[k]; }, entrada: 'on-cant' }); }
          mat();
          pn.querySelector('#on-prod').addEventListener('change', mat);
          pn.addEventListener('input', function (ev) { var c = ev.target; if (!c.classList.contains('celda-input')) return; var q = C.leerCelda(c); if (q) est.cant[c.dataset.clave] = q; else delete est.cant[c.dataset.clave]; C.sumarMatriz(c.closest('table')); });
          pn.querySelector('#on-ok').addEventListener('click', function () {
            var precio = C.leerMonto(pn.querySelector('#on-precio').value), err = pn.querySelector('#on-err');
            if (!prendasCant(est.cant)) { error(err, 'Escriba cuántas prendas pide.'); var c = pn.querySelector('.celda-input'); if (c) c.focus(); return; }
            if (!(precio > 0)) { error(err, 'Escriba cuánto cobra el taller por prenda.'); pn.querySelector('#on-precio').focus(); return; }
            var x = o4(), antes = foto(), yo = C.E.sesion.persona;
            var o = { id: 'OC-' + String(x.sigOrden++).padStart(4, '0'), taller: pn.querySelector('#on-tal').value, p: est.p, cant: C.copia(est.cant), precio: redondo(precio), fecha: C.ahora(), entrega: deIso(pn.querySelector('#on-fecha').value || iso(C.dia(D.confeccionDias)), 18),
              sede: pn.querySelector('#on-sede').value, insumos: [], entregas: [], pagos: [], cerrada: null, quien: yo, historial: [{ fecha: C.ahora(), texto: 'Hizo la orden', quien: yo }] };
            x.ordenes.push(o);
            C.guardar(); C.cerrarTodo(); C.ir('orden-' + o.id);
            setTimeout(function () { C.aviso('Hizo la orden ' + o.id + '. Anote la tela que le da al taller.', { icono: 'scissors', boton: 'Deshacer', fn: function () { volver(antes); C.ir('confeccion'); } }); }, 40);
          });
        }
      });
    }
  });

  /* ======================================================================
     Consignación: lo que usted deja en otra tienda y lo que otros le dejan (ola 4)
     ====================================================================== */
  var vistaK = { pestana: 'deja' };
  function recibida(id) { return o4().recibidas.find(function (r) { return r.id === id; }); }
  function dejada(id) { return o4().dejadas.find(function (d) { return d.id === id; }); }
  C.ruta('consignaciones', function () {
    var x = o4(), ver = verCostos(), puede = C.yoPuedo('stock');
    var leDeben = suma(x.dejadas, leDebenDejada), debe = suma(x.recibidas, deudaRecibida);
    var html = '<div class="pagina">' +
      C.encabezado({ titulo: 'Consignación', bajada: '<span class="medio">Mercadería que se paga recién cuando se vende: la que usted deja en otra tienda y la que otros le dejan a usted.</span>',
        acciones: puede ? (vistaK.pestana === 'deja' ? '<button class="btn btn-principal" data-accion="con-dejar">' + C.ic('plus') + 'Dejar en otra tienda</button>' : '<button class="btn btn-principal" data-accion="con-recibir">' + C.ic('plus') + 'Recibir en consignación</button>') : '' }) +
      '<section class="cifras" aria-label="Resumen">' + cifra('Tiene en otras tiendas', C.prendas(suma(x.dejadas, function (d) { return suma(d.lineas, quedanDejada); }))) +
        cifra('Le deben por lo vendido', C.soles(leDeben)) + cifra('Tiene de otros', C.prendas(suma(x.recibidas, function (r) { return suma(r.lineas, function (l) { return l.recibidas - l.vendidas - l.devueltas; }); }))) +
        (ver ? cifra('Usted debe por lo vendido', C.soles(debe)) : '') + '</section>' +
      C.pestanas('consigna', [['deja', 'Usted deja en otras tiendas'], ['recibe', 'Le dejan a usted']], vistaK.pestana) +
      '<div id="con-pestana" role="tabpanel" class="bloque"></div></div>';
    C.pantalla({ titulo: 'Consignación', activo: 'compras', html: html });
    pintarConsigna();
  });
  function pintarConsigna() {
    var cont = document.getElementById('con-pestana'); if (!cont) return;
    var x = o4(), ver = verCostos(), puede = C.yoPuedo('stock'), html = '';
    if (vistaK.pestana === 'deja') {
      html = '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>La otra tienda vende sus prendas y le paga por cada una vendida. Lo que no vende, usted lo recoge. Hasta que se vende, sigue siendo suyo.</span></p>';
      var dj = x.dejadas.filter(function (d) { return !d.cerrada; });
      html += dj.length ? dj.map(function (d) {
        var cli = C.cliente(d.cliente), deben = leDebenDejada(d), quedan = suma(d.lineas, quedanDejada), vend = suma(d.lineas, function (l) { return l.vendidas; });
        var ult = d.reportes[d.reportes.length - 1];
        return '<section class="tarjeta bloque o4-acuerdo" aria-label="' + e(cli.nombre) + '"><div class="bloque__enc o4-enc-acc"><div class="rol-cab"><span class="tarea__ico">' + C.ic('store') + '</span><div><h2><a href="#cliente-' + e(cli.id) + '">' + e(cli.nombre) + '</a></h2><span class="suave chico"><span class="mono">' + e(d.id) + '</span>, desde el ' + C.fecha(d.desde) + '. Se queda con el ' + C.pct(d.comision) + ' de cada venta.</span></div></div>' +
            '<div class="botones">' + (puede ? '<button class="btn btn-2" data-accion="con-vendieron" data-id="' + e(d.id) + '">' + C.ic('pencil') + 'Anotar lo que vendieron</button>' + mas('con-menu-d', d.id) : '') +
            (deben > 0 && puede ? '<button class="btn btn-principal" data-accion="con-cobrar" data-id="' + e(d.id) + '">' + C.ic('hand-coins') + 'Cobrar ' + C.soles(deben) + '</button>' : '') + '</div></div>' +
          '<div class="cifras cifras-dentro">' + cifra('Dejó', C.prendas(suma(d.lineas, function (l) { return l.dejadas; }))) + cifra('Vendieron', C.prendas(vend)) + cifra('Tienen', C.prendas(quedan)) + cifra('Le deben', C.soles(deben)) + '</div>' +
          tablaLineas(d.lineas.map(function (l) { return { p: l.p, v: l.v, a: l.dejadas, b: l.vendidas, c: quedanDejada(l), m: l.precio }; }), ['Dejó', 'Vendieron', 'Tienen', null, 'Le pagan por cada una']) +
          '<p class="suave chico" style="margin:0">' + (ult ? 'Último reporte: ' + e(minus(ult.texto)) + ', ' + C.diaHora(ult.fecha).toLowerCase() + '.' : 'Todavía no le reportan ventas.') + '</p></section>';
      }).join('') : '<div class="tarjeta-plana">' + C.vacio({ icono: 'handshake', titulo: 'No deja mercadería en otras tiendas', texto: 'Deje sus prendas en otra tienda y cobre por lo que venda.', boton: puede ? '<button class="btn btn-2" data-accion="con-dejar">' + C.ic('plus') + 'Dejar en otra tienda</button>' : '' }) + '</div>';
    } else {
      html = '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>Esta mercadería no es suya hasta que se vende: no suma a lo que usted debe. Cada ' + D.consignacion.liquidarCadaDias + ' días le paga al proveedor solo lo vendido. ' + PROP + '</span></p>';
      var rc = x.recibidas.filter(function (r) { return !r.cerrada; });
      html += rc.length ? rc.map(function (r) {
        var pv = C.proveedor(r.prov), debe = deudaRecibida(r), pl = porLiquidar(r), ult = r.liquidaciones[r.liquidaciones.length - 1], queda = suma(r.lineas, quedanRecibida);
        return '<section class="tarjeta bloque o4-acuerdo" aria-label="' + e(pv.nombre) + '"><div class="bloque__enc o4-enc-acc"><div class="rol-cab"><span class="tarea__ico">' + C.ic('truck') + '</span><div><h2><a href="#proveedor-' + e(pv.id) + '">' + e(pv.nombre) + '</a></h2><span class="suave chico"><span class="mono">' + e(r.id) + '</span>, desde el ' + C.fecha(r.desde) + ', en ' + e(C.sede(r.sede).nombre) + '. ' + (debe > 0 ? C.cuando(venceRecibida(r), 'Le paga', 'Debió pagarle') : 'Al día') + '.</span></div></div>' +
            // Pagar lo vendido lo ve quien puede pagar, no solo quien ve lo que se debe
            '<div class="botones">' + (puede && queda > 0 ? '<button class="btn btn-2" data-accion="con-vendi" data-id="' + e(r.id) + '">' + C.ic('pencil') + 'Anotar lo vendido</button>' : '') + (puede ? mas('con-menu-r', r.id) : '') +
            (debe > 0 && ver && puedePagar() ? '<button class="btn btn-principal" data-accion="con-liquidar" data-id="' + e(r.id) + '">' + C.ic('wallet') + 'Pagar lo vendido</button>' : '') + '</div></div>' +
          '<div class="cifras cifras-dentro">' + cifra('Le dejó', C.prendas(suma(r.lineas, function (l) { return l.recibidas; }))) + cifra('Vendió', C.prendas(suma(r.lineas, function (l) { return l.vendidas; }))) +
            cifra('Le queda', C.prendas(suma(r.lineas, function (l) { return l.recibidas - l.vendidas - l.devueltas; }))) + (ver ? cifra('Por pagar', C.soles(debe)) : '') + '</div>' +
          tablaLineas(r.lineas.map(function (l, i) { return { p: l.p, v: l.v, a: l.recibidas, b: l.vendidas, c: l.recibidas - l.vendidas - l.devueltas, d: pl[i], m: ver ? l.costo : null }; }), ['Le dejó', 'Vendió', 'Le queda', 'Por pagar', ver ? 'Le paga por cada una' : null]) +
          (ult ? '<p class="suave chico" style="margin:0">Último pago: ' + C.soles(ult.monto) + ', el ' + C.fecha(ult.fecha) + '.</p>' : '') + '</section>';
      }).join('') : '<div class="tarjeta-plana">' + C.vacio({ icono: 'handshake', titulo: 'Nadie le deja mercadería', texto: 'Si un proveedor le deja prendas para vender, regístrelas aquí y pague solo lo vendido.' }) + '</div>';
    }
    cont.innerHTML = html;
  }
  // cols: [a, b, c, d, m]; la que es null no se muestra
  function tablaLineas(filas, cols) {
    var ver = function (i) { return cols[i] != null; };
    return '<div class="tabla-caja lista-cel o4-tabla-plana"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Prenda</th>' + cols.map(function (c) { return c ? '<th class="der">' + e(c) + '</th>' : ''; }).join('') + '</tr></thead><tbody>' +
      filas.map(function (f) {
        var p = C.producto(f.p);
        return '<tr><td><div class="doble"><span class="peso o4-tinta">' + e(p.nombre) + '</span><span>' + e(C.etiquetaVariante(p, f.v) || 'Uno solo') + '</span></div></td><td class="der num">' + f.a + '</td><td class="der num">' + f.b + '</td><td class="der num">' + f.c + '</td>' +
          (ver(3) ? '<td class="der num">' + f.d + '</td>' : '') + (ver(4) ? '<td class="der num">' + C.soles(f.m) + '</td>' : '') + '</tr>';
      }).join('') + '</tbody></table></div>' +
      '<div class="filas">' + filas.map(function (f) {
        var p = C.producto(f.p);
        return '<div class="fila-movil"><b class="fila-movil__titulo">' + e(p.nombre) + '</b><b class="fila-movil__monto num">' + e(cols[2]) + ' ' + f.c + '</b><span class="fila-movil__meta suave chico">' + e(C.etiquetaVariante(p, f.v) || 'Uno solo') + '. ' + e(cols[0]) + ' ' + f.a + ', ' + e(minus(cols[1])) + ' ' + f.b + (ver(3) ? ', ' + e(minus(cols[3])) + ' ' + f.d : '') + (ver(4) ? ', ' + C.soles(f.m) + ' cada una' : '') + '</span></div>';
      }).join('') + '</div></div>';
  }

  Object.assign(C.acciones, {
    'pestana-consigna': function (v) { vistaK.pestana = v; C.resolver(); },
    'con-menu-d': function (el) {
      var d = dejada(el.dataset.id), cli = C.cliente(d.cliente);
      C.menu(el, [
        { t: 'Pedirle su reporte por WhatsApp', icono: 'whatsapp', fn: function () { C.aviso('En su celular se abre WhatsApp con ' + cli.nombre + ' para pedirle lo que vendió.', { icono: 'whatsapp' }); } },
        { t: 'Recoger lo que no vendió', icono: 'undo', fn: function () { recoger(d); } }
      ], 'der');
    },
    'con-menu-r': function (el) {
      var r = recibida(el.dataset.id);
      C.menu(el, [{ t: 'Devolver lo que no se vendió', icono: 'undo', fn: function () {
        // Lo que se devuelve sale del stock de la sede. Si en la sede hay menos de lo que dice la consignación,
        // es que se vendió y falta anotarlo: primero se anota, para no devolver lo que ya no está
        var menos = r.lineas.filter(function (l) { return quedanRecibida(l) > Math.max(0, C.stockVar(C.producto(l.p), l.v, r.sede)); });
        if (menos.length) { C.aviso('Anote lo vendido antes de devolver: en ' + C.sede(r.sede).nombre + ' hay menos de lo que dice la consignación (' + listaY(menos.map(function (l) { return nombreLinea(l).toLowerCase(); })) + ').', { icono: 'alert', ms: 9000 }); return; }
        var antes = foto(), n = 0, mot = 'Devolvió a ' + C.proveedor(r.prov).nombre + ', consignación ' + r.id;
        r.lineas.forEach(function (l) { var q = quedanRecibida(l); if (q > 0) { mover(r.sede, l.p, l.v, -q, mot); l.devueltas += q; n += q; } });
        if (!deudaRecibida(r)) r.cerrada = C.ahora();
        listo('Devolvió ' + C.prendas(n) + ' a ' + C.proveedor(r.prov).nombre + ': salieron del stock de ' + C.sede(r.sede).nombre + '.' + (r.cerrada ? ' La consignación quedó cerrada.' : ' Falta pagarle lo vendido.'), antes, 'undo', 8000);
      } }], 'der');
    },
    // Lo que usted vendió de la mercadería que le dejaron. La venta ya bajó el stock en la caja: aquí solo
    // se cuenta para saber cuánto le debe al proveedor. Que la caja lo anote sola queda como propuesta.
    'con-vendi': function (el) {
      var r = recibida(el.dataset.id), nuevas = r.lineas.map(function () { return 0; }), ver = verCostos();
      C.panel({
        titulo: 'Lo que vendió de ' + C.proveedor(r.prov).nombre,
        html: '<p class="medio" style="margin:0">Desde la última vez que lo anotó. No mueve el stock: la venta ya lo descontó en la caja. ' + PROP + '</p><div class="lista-simple">' + r.lineas.map(function (l, i) {
            var p = C.producto(l.p), q = quedanRecibida(l);
            return '<div class="fila-ajuste o4-fila-paso">' + C.mini(p) + '<span class="fila-ajuste__texto"><b>' + e(p.nombre) + '</b><span class="suave chico">' + e(C.etiquetaVariante(p, l.v) || 'Uno solo') + ', le quedan ' + q + '</span></span>' +
              '<span class="fila-ajuste__fin"><span class="paso"><button type="button" data-d="-1" data-i="' + i + '" aria-label="Una menos">' + C.ic('minus', 'ic-16') + '</button><input data-i="' + i + '" inputmode="numeric" value="0" aria-label="Vendió de ' + e(p.nombre) + '" data-max="' + q + '"><button type="button" data-d="1" data-i="' + i + '" aria-label="Una más">' + C.ic('plus', 'ic-16') + '</button></span></span></div>';
          }).join('') + '</div><div id="cvr-res" aria-live="polite"></div>',
        pie: '<button class="btn btn-principal" id="cvr-ok">' + C.ic('check') + 'Guardar</button>',
        alMontar: function (pn) {
          function act() {
            var n = suma(nuevas, function (y) { return y; }), m = suma(r.lineas, function (l, i) { return nuevas[i] * l.costo; });
            pn.querySelector('#cvr-res').innerHTML = n && ver ? '<div class="vuelto"><span class="medio">Va a deber por ' + C.prendas(n) + '</span><b>' + C.soles(m) + '</b></div>' : '';
          }
          pn.addEventListener('click', function (ev) {
            var b = ev.target.closest('[data-d]'); if (!b) return; var i = +b.dataset.i, inp = pn.querySelector('input[data-i="' + i + '"]');
            nuevas[i] = Math.max(0, Math.min(+inp.dataset.max, nuevas[i] + +b.dataset.d)); inp.value = nuevas[i]; act();
          });
          pn.addEventListener('change', function (ev) { var inp = ev.target; if (inp.dataset.i == null || inp.tagName !== 'INPUT') return; var i = +inp.dataset.i; nuevas[i] = Math.max(0, Math.min(+inp.dataset.max, parseInt(inp.value, 10) || 0)); inp.value = nuevas[i]; act(); });
          pn.querySelector('#cvr-ok').addEventListener('click', function () {
            var n = suma(nuevas, function (y) { return y; }); if (!n) { C.aviso('Escriba cuántas vendió.', { icono: 'alert' }); return; }
            var antes = foto();
            r.lineas.forEach(function (l, i) { l.vendidas += nuevas[i]; });
            listo('Anotó ' + C.prendas(n) + ' vendidas.' + (ver ? ' Ahora debe ' + C.soles(deudaRecibida(r)) + ' por lo vendido.' : ''), antes, 'pencil');
          });
        }
      });
    },
    'con-vendieron': function (el) {
      var d = dejada(el.dataset.id), nuevas = d.lineas.map(function () { return 0; });
      C.panel({
        titulo: 'Lo que vendió ' + C.cliente(d.cliente).nombre,
        html: '<p class="medio" style="margin:0">Desde el último reporte. Lo que le deben se suma solo.</p><div class="lista-simple">' + d.lineas.map(function (l, i) {
            var p = C.producto(l.p), q = quedanDejada(l);
            return '<div class="fila-ajuste o4-fila-paso">' + C.mini(p) + '<span class="fila-ajuste__texto"><b>' + e(p.nombre) + '</b><span class="suave chico">' + e(C.etiquetaVariante(p, l.v) || 'Uno solo') + ', tienen ' + q + '</span></span>' +
              '<span class="fila-ajuste__fin"><span class="paso"><button type="button" data-d="-1" data-i="' + i + '" aria-label="Una menos">' + C.ic('minus', 'ic-16') + '</button><input data-i="' + i + '" inputmode="numeric" value="0" aria-label="Vendieron de ' + e(p.nombre) + '" data-max="' + q + '"><button type="button" data-d="1" data-i="' + i + '" aria-label="Una más">' + C.ic('plus', 'ic-16') + '</button></span></span></div>';
          }).join('') + '</div><div id="cv-res" aria-live="polite"></div>',
        pie: '<button class="btn btn-principal" id="cv-ok">' + C.ic('check') + 'Guardar</button>',
        alMontar: function (pn) {
          function act() {
            var n = suma(nuevas, function (y) { return y; }), m = suma(d.lineas, function (l, i) { return nuevas[i] * l.precio; });
            pn.querySelector('#cv-res').innerHTML = n ? '<div class="vuelto"><span class="medio">Le van a deber por ' + C.prendas(n) + '</span><b>' + C.soles(m) + '</b></div>' : '';
          }
          pn.addEventListener('click', function (ev) {
            var b = ev.target.closest('[data-d]'); if (!b) return; var i = +b.dataset.i, inp = pn.querySelector('input[data-i="' + i + '"]');
            nuevas[i] = Math.max(0, Math.min(+inp.dataset.max, nuevas[i] + +b.dataset.d)); inp.value = nuevas[i]; act();
          });
          pn.addEventListener('change', function (ev) { var inp = ev.target; if (inp.dataset.i == null || inp.tagName !== 'INPUT') return; var i = +inp.dataset.i; nuevas[i] = Math.max(0, Math.min(+inp.dataset.max, parseInt(inp.value, 10) || 0)); inp.value = nuevas[i]; act(); });
          pn.querySelector('#cv-ok').addEventListener('click', function () {
            var n = suma(nuevas, function (y) { return y; }); if (!n) { C.aviso('Escriba cuántas vendieron.', { icono: 'alert' }); return; }
            var antes = foto();
            d.lineas.forEach(function (l, i) { l.vendidas += nuevas[i]; });
            d.reportes.push({ fecha: C.ahora(), texto: 'Vendieron ' + C.prendas(n), quien: C.E.sesion.persona });
            listo('Anotó ' + C.prendas(n) + ' vendidas. Ahora le deben ' + C.soles(leDebenDejada(d)) + '.', antes, 'pencil');
          });
        }
      });
    },
    'con-cobrar': function (el) {
      var d = dejada(el.dataset.id), deben = leDebenDejada(d), medio = 'transferencia';
      C.panel({
        titulo: 'Cobrar a ' + C.cliente(d.cliente).nombre,
        html: '<div class="vuelto"><span class="medio">Le deben</span><b>' + C.soles(deben) + '</b></div>' +
          '<div class="campo"><label for="cc-m">¿Cuánto le pagan?</label><input class="control control-monto" id="cc-m" inputmode="decimal" value="' + e(C.soles(deben)) + '"><div id="cc-err"></div></div>' +
          '<div class="campo"><span class="campo__rotulo" id="r-ccm">¿Cómo?</span><div class="opciones" role="radiogroup" aria-labelledby="r-ccm" id="cc-med">' + D.medios.filter(function (m) { return !m.comision; }).map(function (m) {
            return '<button type="button" class="opcion" role="radio" aria-checked="' + (m.id === medio) + '" data-m="' + m.id + '">' + C.ic(m.icono) + e(m.nombre) + '</button>'; }).join('') + '</div></div>',
        pie: '<button class="btn btn-principal" id="cc-ok">' + C.ic('hand-coins') + 'Anotar el cobro</button>',
        alMontar: function (pn) {
          pn.querySelector('#cc-med').addEventListener('click', function (ev) { var b = ev.target.closest('[data-m]'); if (!b) return; medio = b.dataset.m; marcarUno(pn, '#cc-med [data-m]', b); });
          pn.querySelector('#cc-ok').addEventListener('click', function () {
            var n = C.leerMonto(pn.querySelector('#cc-m').value);
            if (!(n > 0) || n > deben + 0.005) { error(pn.querySelector('#cc-err'), n > deben ? 'Es más de lo que le deben (' + C.soles(deben) + ').' : 'Escriba cuánto le pagan.'); return; }
            var antes = foto();
            d.cobros.push({ fecha: C.ahora(), monto: redondo(n), medio: medio, lugar: C.lugarDe(medio, d.sede), quien: C.E.sesion.persona });
            listo('Anotó el cobro de ' + C.soles(n) + '.', antes, 'hand-coins');
          });
        }
      });
    },
    'con-liquidar': function (el) { if (C.o4pagar) C.o4pagar(['consigna:' + el.dataset.id]); else C.ir('pagos-proveedores'); },
    'con-dejar': function () { panelConsigna('deja'); },
    'con-recibir': function () { panelConsigna('recibe'); }
  });
  function recoger(d) {
    var antes = foto(), n = 0, mot = 'Recogió de ' + C.cliente(d.cliente).nombre + ', consignación ' + d.id;
    d.lineas.forEach(function (l) { var q = quedanDejada(l); if (q > 0) { mover(d.sede, l.p, l.v, q, mot); l.recogidas += q; n += q; } });
    if (!leDebenDejada(d)) d.cerrada = C.ahora();
    listo('Recogió ' + C.prendas(n) + ': volvieron al stock de ' + C.sede(d.sede).nombre + '.', antes, 'undo');
  }
  function panelConsigna(tipo) {
    var deja = tipo === 'deja', ver = verCostos(), est = { p: (C.E.productos.find(function (y) { return y.activo !== false; }) || {}).id, cant: {}, sede: C.E.sesion.sede };
    var quienes = deja ? C.clientes().filter(function (c) { return c.ruc; }) : C.proveedores().filter(function (y) { return !y.taller && !y.extranjero; });
    C.panel({
      titulo: deja ? 'Dejar en otra tienda' : 'Recibir en consignación',
      html: '<div class="campo"><label for="kn-q">' + (deja ? 'Tienda' : 'Proveedor') + '</label><select class="control" id="kn-q">' + quienes.map(function (q) { return '<option value="' + e(q.id) + '">' + e(q.nombre) + '</option>'; }).join('') + '</select>' +
          (deja ? '<span class="campo__nota">Las tiendas son clientes con RUC. Si no está, créela en Clientes.</span>' : '') + '</div>' +
        '<div class="fila-campos"><div class="campo"><label for="kn-prod">Producto</label><select class="control" id="kn-prod">' + C.E.productos.filter(function (p) { return p.activo !== false; }).map(function (p) { return '<option value="' + p.id + '"' + (p.id === est.p ? ' selected' : '') + '>' + e(p.nombre) + '</option>'; }).join('') + '</select></div>' +
          '<div class="campo"><label for="kn-sede">' + (deja ? 'Sale de' : 'Entra a') + '</label><select class="control" id="kn-sede">' + D.sedes.map(function (s) { return '<option value="' + s.id + '"' + (s.id === est.sede ? ' selected' : '') + '>Sede ' + e(s.nombre) + '</option>'; }).join('') + '</select></div></div>' +
        '<div class="campo"><span class="campo__rotulo">Cuántas de cada talla y color</span><div id="kn-mat"></div></div>' +
        '<div class="campo"><label for="kn-precio">' + (deja ? 'Le pagan por cada una vendida' : 'Usted le paga por cada una vendida') + '</label><input class="control control-monto" id="kn-precio" inputmode="decimal"><span class="campo__nota" id="kn-nota"></span></div><div id="kn-err"></div>',
      pie: '<button class="btn btn-principal" id="kn-ok">' + C.ic('handshake') + (deja ? 'Dejar la mercadería' : 'Recibir la mercadería') + '</button>',
      alMontar: function (pn) {
        function mat() {
          est.p = pn.querySelector('#kn-prod').value; est.sede = pn.querySelector('#kn-sede').value; est.cant = {};
          var p = C.producto(est.p);
          pn.querySelector('#kn-mat').innerHTML = deja ? matrizCon(p, function (k) { return est.cant[k]; }, 'kn-cant', '', function (k) { return C.stockVar(p, k, est.sede); }) : C.matriz({ p: p, valor: function (k) { return est.cant[k]; }, entrada: 'kn-cant' });
          // Lo que hoy cuesta el producto lo ve solo quien ve costos: los demás escriben lo que acordaron
          pn.querySelector('#kn-precio').value = deja ? C.soles(redondo(p.precio * (1 - D.consignacion.comisionTienda))) : ver ? C.soles(p.costo) : '';
          pn.querySelector('#kn-nota').innerHTML = deja ? 'Lo vende a ' + C.soles(p.precio) + ' y la tienda se queda con el ' + C.pct(D.consignacion.comisionTienda) + '. ' + PROP
            : (ver ? 'Hoy le cuesta ' + C.soles(p.costo) + ' comprarlo. ' : '') + 'Entra al stock de la sede para venderla. La paga cuando se vende.';
        }
        mat();
        pn.querySelector('#kn-prod').addEventListener('change', mat);
        pn.querySelector('#kn-sede').addEventListener('change', mat);
        pn.addEventListener('input', function (ev) { var c = ev.target; if (!c.classList.contains('celda-input')) return; var q = C.leerCelda(c); if (q) est.cant[c.dataset.clave] = q; else delete est.cant[c.dataset.clave]; C.sumarMatriz(c.closest('table')); });
        pn.querySelector('#kn-ok').addEventListener('click', function () {
          var err = pn.querySelector('#kn-err'), precio = C.leerMonto(pn.querySelector('#kn-precio').value), p = C.producto(est.p);
          if (!prendasCant(est.cant)) { error(err, 'Escriba cuántas prendas.'); return; }
          if (!(precio > 0)) { error(err, 'Escriba el precio por prenda vendida.'); return; }
          if (deja) { var pasa = Object.keys(est.cant).filter(function (k) { return est.cant[k] > C.stockVar(p, k, est.sede); }); if (pasa.length) { error(err, 'En ' + e(C.sede(est.sede).nombre) + ' no alcanza: ' + e(listaY(pasa.map(function (k) { return variante(p, k) || p.nombre; }))) + '.'); return; } }
          var x = o4(), antes = foto(), q = pn.querySelector('#kn-q').value, id;
          if (deja) {
            id = 'CD-' + String(x.sigConsigna++).padStart(4, '0');
            Object.keys(est.cant).forEach(function (k) { mover(est.sede, est.p, k, -est.cant[k], 'Dejó en consignación en ' + C.cliente(q).nombre); });
            // La comisión sale de lo que de verdad le pagan por cada una, no de la de fábrica
            x.dejadas.unshift({ id: id, cliente: q, desde: C.ahora(), sede: est.sede, quien: C.E.sesion.persona, comision: p.precio ? Math.max(0, Math.round((1 - precio / p.precio) * 1000) / 1000) : D.consignacion.comisionTienda, cerrada: null,
              lineas: Object.keys(est.cant).map(function (k) { return { p: est.p, v: k, dejadas: est.cant[k], vendidas: 0, recogidas: 0, precio: redondo(precio) }; }), reportes: [], cobros: [] });
          } else {
            id = 'CR-' + String(x.sigConsigna++).padStart(4, '0');
            // Lo que le dejan entra al stock de la sede, para venderlo en la caja como cualquier prenda
            Object.keys(est.cant).forEach(function (k) { mover(est.sede, est.p, k, est.cant[k], 'Recibió en consignación de ' + C.proveedor(q).nombre); });
            x.recibidas.unshift({ id: id, prov: q, desde: C.ahora(), sede: est.sede, quien: C.E.sesion.persona, cerrada: null, liquidaciones: [],
              lineas: Object.keys(est.cant).map(function (k) { return { p: est.p, v: k, recibidas: est.cant[k], vendidas: 0, devueltas: 0, costo: redondo(precio) }; }) });
          }
          vistaK.pestana = tipo;
          listo(deja ? 'Dejó ' + C.prendas(prendasCant(est.cant)) + ' en ' + C.cliente(q).nombre + '.' : 'Recibió ' + C.prendas(prendasCant(est.cant)) + ' en consignación: entraron al stock de ' + C.sede(est.sede).nombre + '.', antes, 'handshake');
        });
      }
    });
  }
})();

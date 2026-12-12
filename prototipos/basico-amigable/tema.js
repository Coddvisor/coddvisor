/* Coddvisor, maqueta del Básico sin RUC, versión amigable: lo que cambia del aspecto.
   Se carga después de ../basico/nucleo.js y antes de C.arrancar(). No cambia
   ningún dato ni ninguna regla. Pone:
   - el color de la marca de cada ícono, por la sección que nombra, como acento,
     y la ilustración de cada sección junto al título y en las pantallas vacías;
   - la baldosa de la sección junto al título;
   - la persona del equipo que guía la pantalla y su nota: qué es la
     pantalla, para qué le sirve y cómo se usa,
     corta, que se cierra con «Entendido» y vuelve con el botón «?»;
   - la entrada suave de cada pantalla. Con «reducir movimiento» no se mueve
     nada. Lo que sale bien se celebra con texto (G4 de fase-0.md);
   - sonidos cortos y suaves, que se silencian desde la franja de arriba. */

(function () {
  'use strict';

  window.ICONOS.help = '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>';

  const COLOR = {
    'shopping-cart': 'ambar', receipt: 'azul', wallet: 'verde', 'shopping-bag': 'rojo',
    package: 'celeste', chart: 'amarillo', settings: 'cobalto', menu: 'cobalto',
    banknote: 'verde', smartphone: 'celeste', landmark: 'azul',
    'arrow-down-left': 'verde', 'arrow-up-right': 'rojo', history: 'azul', lock: 'cobalto',
    sheet: 'verde', upload: 'celeste', ban: 'rojo', undo: 'azul', search: 'celeste',
    info: 'azul', alert: 'amarillo', 'circle-check': 'verde',
  };
  const SECCION = {
    '#vender': 'shopping-cart', '#ventas': 'receipt', '#caja': 'wallet', '#gastos': 'shopping-bag',
    '#productos': 'package', '#reportes': 'chart', '#ajustes': 'settings',
  };

  function saludo() {
    const h = new Date().getHours();
    return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
  }

  // La nota de cada pantalla: qué es, para qué le sirve y cómo se usa. Corta y general.
  const NOTAS = {
    vender: () => ({
      titulo: 'Aquí cobra cada venta',
      texto: 'Elija lo que se lleva, cobre como le paguen y la venta queda anotada.',
      pasos: ['Toque los productos que se lleva.', 'Elija cómo le paga: efectivo, Yape, Plin o transferencia.', 'Cobre. Si es en efectivo, el vuelto sale calculado.'],
    }),
    ventas: () => ({
      titulo: 'Todo lo que vendió',
      texto: 'Revise sus ventas del día o de otras fechas. Si una venta se marcó mal, desde aquí la anula.',
      pasos: ['Busque la venta por la hora o el monto.', 'Tóquela para ver qué se llevó y cómo pagó.', 'Si se equivocó, anúlela con su motivo: no se borra, queda anotado.'],
    }),
    caja: () => (C.turnoAbierto()
      ? {
        titulo: `${saludo()}. Esta es su caja`,
        texto: 'Le dice cuánto efectivo debe tener ahora. Al cerrar, sabrá si le falta o le sobra.',
        pasos: ['Venda como siempre: el efectivo se suma solo.', 'Si pone o saca dinero para otra cosa, anótelo con «Poner dinero» o «Sacar dinero».', 'Al cerrar, cuente el efectivo y vea si cuadra.'],
      }
      : {
        titulo: `${saludo()}. Empiece por abrir su caja`,
        texto: 'Anote con cuánto sencillo empieza y el sistema le lleva la cuenta del efectivo.',
        pasos: ['Toque «Abrir la caja».', 'Escriba con cuánto efectivo empieza el día.', 'Listo: ya puede vender.'],
      }),
    gastos: () => ({
      titulo: 'Todo lo que paga por su negocio',
      texto: 'Anote cada pago, sea una compra para vender o un gasto para atender, y sepa cuánto le queda de lo que vende.',
      pasos: ['Toque «Registrar gasto».', 'Escriba el monto y elija de qué fue.', 'Vea aquí el total del mes, por compras y por gastos.'],
    }),
    'gastos/nuevo': () => ({
      titulo: 'Anote un pago de su negocio',
      texto: 'Sirve para cualquier pago: una compra para vender, un servicio o el alquiler. Si salió de la caja, márquelo y se descuenta de ella.',
      pasos: ['Elija si es una compra para vender o un gasto del negocio.', 'Escriba el monto y elija una categoría.', 'Diga cómo pagó y toque «Guardar».'],
    }),
    'gastos/detalle': () => ({
      titulo: 'El detalle de un pago',
      texto: 'Revise lo que anotó. Si se equivocó, puede anularlo: no se borra, queda anotado.',
      pasos: null,
    }),
    productos: () => ({
      titulo: 'Lo que usted vende',
      texto: 'Lo que está aquí aparece al vender. Si anota cuánto le cuesta, sabrá cuánto gana.',
      pasos: ['Toque «Nuevo producto», o cargue su lista desde Excel.', 'Ponga el nombre y el precio. El costo y el código, si los tiene.', 'Si deja de venderlo un tiempo, póngalo en pausa.'],
    }),
    'productos/detalle': () => ({
      titulo: 'La ficha de un producto',
      texto: 'Cambie el nombre o el precio cuando quiera: las ventas de antes guardan el precio que tenían.',
      pasos: null,
    }),
    'productos/nuevo': () => ({
      titulo: 'Agregue un producto',
      texto: 'Con el nombre y el precio basta para venderlo. El costo le dice cuánto gana; el código, si lo trae, sirve para encontrarlo.',
      pasos: null,
    }),
    reportes: () => ({
      titulo: 'Cómo le va a su negocio',
      texto: 'Vea cuánto vendió, cuánto pagó y qué es lo que más sale, por día o por mes.',
      pasos: null,
    }),
    ajustes: () => ({
      titulo: 'Su negocio, a su manera',
      texto: 'Decida cómo trabaja. Por ahora: si lleva la caja cada día o vende sin abrirla.',
      pasos: null,
    }),
  };

  function claveNota() {
    const [base, param] = (location.hash || '#vender').slice(1).split('/');
    if (!param) return base;
    return param === 'nuevo' ? `${base}/nuevo` : `${base}/detalle`;
  }

  const LLAVE = 'coddvisor-basico-amigable-notas';
  function cerradas() {
    try { return JSON.parse(localStorage.getItem(LLAVE)) || {}; } catch { return {}; }
  }
  function marcar(clave, cerrada) {
    const c = cerradas();
    if (cerrada) c[clave] = true; else delete c[clave];
    try { localStorage.setItem(LLAVE, JSON.stringify(c)); } catch { /* sin almacén: solo por esta vez */ }
  }

  function notaHtml(n) {
    return `<aside class="nota" role="note" aria-label="Para qué sirve esta pantalla">
      <span class="nota__gato">${guia(guiaDe())}</span>
      <div class="nota__cuerpo">
        <strong>${C.esc(n.titulo)}</strong>
        <p>${C.esc(n.texto)}</p>
        <div class="nota__pie">
          ${n.pasos ? `<details class="nota__pasos"><summary>Cómo se usa</summary><ol>${n.pasos.map((p) => `<li>${C.esc(p)}</li>`).join('')}</ol></details>` : ''}
          <button class="nota__cerrar" data-nota-cerrar>Entendido</button>
        </div>
      </div>
    </aside>`;
  }


  function decorar() {
    const base = `#${(location.hash || '#vender').slice(1).split('/')[0]}`;
    const nombre = SECCION[base];
    const h1 = document.querySelector('.contenido .cabeza__titulo h1');
    if (!h1 || h1.dataset.decorado) return;
    h1.dataset.decorado = '1';
    if (nombre) h1.insertAdjacentHTML('afterbegin', `<span class="seccion-ico" data-color="${COLOR[nombre]}">${C.icono(nombre)}</span>`);

    const clave = claveNota();
    const nota = NOTAS[clave];
    if (!nota) return;
    h1.insertAdjacentHTML('beforeend', `<button class="btn-ayuda" data-nota-abrir aria-label="Para qué sirve esta pantalla" title="Para qué sirve esta pantalla">${icono('help')}</button>`);
    const ponerNota = () => {
      const cabeza = h1.closest('.cabeza');
      if (cabeza.parentElement.querySelector('.nota')) return;
      cabeza.insertAdjacentHTML('afterend', notaHtml(nota()));
      const el = cabeza.parentElement.querySelector('.nota');
      el.querySelector('[data-nota-cerrar]').onclick = () => {
        marcar(clave, true);
        el.classList.add('nota--sale');
        setTimeout(() => el.remove(), 120);
      };
    };
    h1.querySelector('[data-nota-abrir]').onclick = () => {
      marcar(clave, false);
      ponerNota();
    };
    if (!cerradas()[clave]) ponerNota();
  }

  const icono = C.icono;
  C.icono = function (nombre) {
    const color = COLOR[nombre];
    return icono(nombre).replace('class="ic"', `class="ic" data-ic="${nombre}"${color ? ` data-color="${color}"` : ''}`);
  };

  // ---------- Íconos de dos tonos ----------
  // El mismo juego de línea, con un relleno suave del mismo color en la forma
  // principal (la clase «t»). Cambia en todas partes a la vez: el menú, las
  // filas, los botones y las alertas.
  Object.assign(window.ICONOS, {
    'shopping-cart': '<path class="t" d="M6 7h15l-1.6 7.2a2 2 0 0 1-2 1.6H8.4z"/><path d="M2.5 3h2.6l2.6 12.4a2 2 0 0 0 2 1.6h8.1a2 2 0 0 0 2-1.6L21.5 7H6"/><circle cx="9.5" cy="20.5" r="1.4"/><circle cx="18" cy="20.5" r="1.4"/>',
    receipt: '<path class="t" d="M5 3h14v18l-2.3-1.5L14.3 21 12 19.5 9.7 21l-2.4-1.5L5 21z"/><path d="M5 3h14v18l-2.3-1.5L14.3 21 12 19.5 9.7 21l-2.4-1.5L5 21z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
    wallet: '<rect class="t" x="3" y="10" width="18" height="10" rx="2"/><rect x="7" y="3" width="10" height="5" rx="1"/><path d="M5 10h14l2 7H3z"/><path d="M3 17h18v3a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/><path d="M8 13.5h.01M12 13.5h.01M16 13.5h.01"/>',
    'shopping-bag': '<path class="t" d="M4.5 7h15l-1 13a1.5 1.5 0 0 1-1.5 1.4H7a1.5 1.5 0 0 1-1.5-1.4z"/><path d="M4.5 7h15l-1 13a1.5 1.5 0 0 1-1.5 1.4H7a1.5 1.5 0 0 1-1.5-1.4z"/><path d="M9 10V6a3 3 0 0 1 6 0v4"/>',
    package: '<path class="t" d="M12 3l8 4.5-8 4.5-8-4.5z"/><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/>',
    chart: '<rect class="t" x="4" y="13" width="4" height="7" rx="1"/><rect class="t" x="10" y="10" width="4" height="10" rx="1"/><rect class="t" x="16" y="7" width="4" height="13" rx="1"/><path d="M3 21h18"/><path d="M4 10l6-4 4 2 6-5"/>',
    settings: '<path d="M4 7h2.4M11.6 7H20M4 17h8.4M17.6 17H20"/><circle class="t" cx="9" cy="7" r="2.6"/><circle cx="9" cy="7" r="2.6"/><circle class="t" cx="15" cy="17" r="2.6"/><circle cx="15" cy="17" r="2.6"/>',
    menu: '<rect class="t" x="4" y="4" width="7" height="7" rx="2"/><rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect class="t" x="13" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
    banknote: '<rect class="t" x="2.5" y="6" width="19" height="12" rx="2"/><rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9.5h.01M18 14.5h.01"/>',
    smartphone: '<rect class="t" x="6" y="2.5" width="12" height="19" rx="2.5"/><rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M11 18h2"/>',
    landmark: '<path class="t" d="M3 9l9-5 9 5z"/><path d="M3 9l9-5 9 5z"/><path d="M5 9v9M10 9v9M14 9v9M19 9v9M3 21h18"/>',
    'circle-check': '<circle class="t" cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="9.5"/><path d="M8 12.2l2.7 2.7 5.3-5.6"/>',
    alert: '<path class="t" d="M12 3.5l9 16.5H3z"/><path d="M12 3.5l9 16.5H3z"/><path d="M12 10v4.5M12 17.2h.01"/>',
    info: '<circle class="t" cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="9.5"/><path d="M12 11v5.5M12 7.8h.01"/>',
    lock: '<rect class="t" x="5" y="11" width="14" height="10" rx="2"/><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    ban: '<circle class="t" cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="9.5"/><path d="M5.3 5.3l13.4 13.4"/>',
    sheet: '<path class="t" d="M6 3h8l4 4v14H6z"/><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
  });

  // ---------- Las ilustraciones de cada sección (Original amigable) ----------
  // Viven en ilustraciones.js, compartidas con la maqueta madre amigable.
  const { ilustracion } = window.ILUSTRACIONES;

  function ilustrar() {
    if (!(document.documentElement.dataset.propuesta || '').startsWith('o')) return;
    const base = `#${(location.hash || '#vender').slice(1).split('/')[0]}`;
    const tile = document.querySelector('.contenido .seccion-ico');
    if (tile && !tile.querySelector('.ilustra')) tile.innerHTML = ilustracion(base);
    document.querySelectorAll('.contenido .vacio > svg.ic').forEach((svg) => {
      const arte = ilustracion(base);
      if (arte) svg.outerHTML = arte;
    });
  }

  // ---------- El equipo guía cada pantalla ----------
  // Las personas del equipo, en ilustración plana (equipo.js), acompañan la
  // nota de ayuda de sus pantallas y celebran cuando algo sale bien.
  // (Cambio del 11-dic-2026: antes guiaba un gato, sacado del isotipo.)
  const GUIA = {
    '#vender': 'felipe', '#ventas': 'felipe', '#reportes': 'daniel',
    '#caja': 'diego', '#gastos': 'diego', '#productos': 'fernanda', '#ajustes': 'fernanda',
  };
  function guiaDe(ruta) {
    const base = `#${String(ruta || location.hash || '#vender').replace(/^#/, '').split('/')[0]}`;
    return GUIA[base] || 'felipe';
  }
  /** La persona, con su cara de siempre y su cara feliz encima, lista para celebrar. */
  function guia(id) {
    return `<span class="guia">${window.EQUIPO.persona(id)}${window.EQUIPO.persona(id, { feliz: true, clase: 'persona--feliz' })}</span>`;
  }
  function alegrarGato() {
    document.querySelectorAll('.guia').forEach((g) => {
      g.classList.remove('guia--feliz');
      void g.getBoundingClientRect();
      g.classList.add('guia--feliz');
      setTimeout(() => g.classList.remove('guia--feliz'), 1800);
    });
  }

  // ---------- Los sonidos: cortos, suaves y nunca la única señal ----------
  // Se generan en el navegador (sin archivos). Solo suenan después de un toque
  // de la persona, y se apagan con el botón de la franja de arriba.
  window.ICONOS['volume-2'] = '<path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"/><path d="M16 9a5 5 0 0 1 0 6"/><path d="M19.364 18.364a9 9 0 0 0 0-12.728"/>';
  window.ICONOS['volume-x'] = '<path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"/><line x1="22" x2="16" y1="9" y2="15"/><line x1="16" x2="22" y1="9" y2="15"/>';
  const LLAVE_SONIDO = 'coddvisor-basico-amigable-sonido';
  let conSonido = true;
  try { conSonido = localStorage.getItem(LLAVE_SONIDO) !== 'no'; } catch { /* sin almacén */ }
  let audio = null;
  function nota(frecuencia, inicio, duracion, volumen, forma) {
    const o = audio.createOscillator();
    const g = audio.createGain();
    o.type = forma || 'sine';
    o.frequency.value = frecuencia;
    const t = audio.currentTime + inicio;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(volumen, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duracion);
    o.connect(g).connect(audio.destination);
    o.start(t);
    o.stop(t + duracion + 0.02);
  }
  const SONIDOS = {
    exito: () => { nota(784, 0, 0.16, 0.07); nota(1046.5, 0.09, 0.22, 0.07); },
    anotado: () => nota(660, 0, 0.1, 0.05),
    falta: () => { nota(330, 0, 0.12, 0.05, 'triangle'); nota(262, 0.1, 0.16, 0.05, 'triangle'); },
    toque: () => nota(1400, 0, 0.03, 0.015),
  };
  function sonar(cual) {
    if (!conSonido) return;
    try {
      if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === 'suspended') audio.resume();
      SONIDOS[cual]();
    } catch { /* el navegador no deja sonar: sigue en silencio */ }
  }
  function botonSonido() {
    const acciones = document.querySelector('.prueba__acciones');
    const b = document.createElement('button');
    b.className = 'btn-ico';
    const pintar = () => {
      b.innerHTML = icono(conSonido ? 'volume-2' : 'volume-x');
      b.setAttribute('aria-label', conSonido ? 'Silenciar los sonidos' : 'Prender los sonidos');
      b.title = b.getAttribute('aria-label');
    };
    b.onclick = () => {
      conSonido = !conSonido;
      try { localStorage.setItem(LLAVE_SONIDO, conSonido ? 'si' : 'no'); } catch { /* sin almacén */ }
      pintar();
      sonar('anotado');
    };
    pintar();
    acciones.insertBefore(b, acciones.querySelector('[data-accion="tema"]'));
  }
  // Un dato que falta: cada vez que aparece un mensaje de error en un campo.
  function oirErrores(raiz) {
    new MutationObserver((cambios) => {
      for (const c of cambios) {
        if (c.type === 'attributes' && c.target.classList.contains('campo__error') && !c.target.hidden) return sonar('falta');
      }
    }).observe(raiz, { attributes: true, attributeFilter: ['hidden'], subtree: true });
  }
  // Elegir una ficha u opción: un clic casi imperceptible.
  document.addEventListener('click', (e) => {
    if (e.target.closest('.ficha, .segmento button, .interruptor')) sonar('toque');
  });

  // ---------- Primeros pasos (G1 y G5 de fase-0.md) ----------
  // Cinco pasos para aprender lo esencial. Cuenta solo lo que la persona hace
  // en la maqueta, no los datos de ejemplo, y nunca premia la cantidad.
  const PASOS = [
    { id: 'producto', texto: 'Agregue un producto que vende', ruta: '#productos/nuevo', boton: 'Agregar' },
    { id: 'abrir', texto: 'Abra su caja con el sencillo del día', ruta: '#caja', boton: 'Ir a la caja' },
    { id: 'venta', texto: 'Haga su primera venta', ruta: '#vender', boton: 'Vender' },
    { id: 'gasto', texto: 'Anote un pago de su negocio', ruta: '#gastos/nuevo', boton: 'Anotar' },
    { id: 'cerrar', texto: 'Cierre su caja y vea cómo le fue', ruta: '#caja', boton: 'Ir a la caja' },
  ];
  const LLAVE_PASOS = 'coddvisor-basico-amigable-pasos';
  function leerPasos() {
    try { return JSON.parse(localStorage.getItem(LLAVE_PASOS)) || { hechos: {}, oculto: false }; } catch { return { hechos: {}, oculto: false }; }
  }
  function guardarPasos(e) {
    try { localStorage.setItem(LLAVE_PASOS, JSON.stringify(e)); } catch { /* sin almacén */ }
  }
  let foto = null;
  function tomarFoto() {
    const ids = (col) => new Set(C.lista(col, { todas: true }).map((f) => f.id));
    foto = { productos: ids('productos'), turnos: ids('turnos'), ventas: ids('ventas'), gastos: ids('gastos'),
      cerrados: new Set(C.lista('turnos', { todas: true }).filter((t) => t.situacion === 'cerrada').map((t) => t.id)) };
  }
  function revisarPasos() {
    if (!foto) return;
    const e = leerPasos();
    const antes = Object.keys(e.hechos).length;
    const nuevo = (col) => C.lista(col, { todas: true }).some((f) => !foto[col].has(f.id));
    if (nuevo('productos')) e.hechos.producto = true;
    if (nuevo('turnos')) e.hechos.abrir = true;
    if (nuevo('ventas')) e.hechos.venta = true;
    if (nuevo('gastos')) e.hechos.gasto = true;
    if (C.lista('turnos', { todas: true }).some((t) => t.situacion === 'cerrada' && !foto.cerrados.has(t.id))) e.hechos.cerrar = true;
    const ahora = Object.keys(e.hechos).length;
    if (ahora === antes) return;
    guardarPasos(e);
    if (ahora === PASOS.length && antes < PASOS.length) setTimeout(() => C.avisar('Terminó sus primeros pasos. Ya tiene lo esencial'), 400);
  }
  function tarjetaPasos() {
    const e = leerPasos();
    const hechos = PASOS.filter((p) => e.hechos[p.id]).length;
    if (e.oculto || hechos === PASOS.length) return '';
    const siguiente = PASOS.find((p) => !e.hechos[p.id]);
    return `<section class="pasos" aria-label="Primeros pasos">
      <div class="pasos__cabeza">
        <div><h2>Primeros pasos</h2><p class="texto-suave">Lo esencial para llevar su negocio aquí. ${hechos} de ${PASOS.length} listos.</p></div>
        <button class="btn-ico" data-pasos-ocultar aria-label="Ocultar los primeros pasos" title="Ocultar">${icono('x')}</button>
      </div>
      <div class="pasos__barra" role="progressbar" aria-valuemin="0" aria-valuemax="${PASOS.length}" aria-valuenow="${hechos}" aria-label="Pasos listos">
        ${PASOS.map((p) => `<span class="${e.hechos[p.id] ? 'hecho' : ''}"></span>`).join('')}
      </div>
      <ol class="pasos__lista">
        ${PASOS.map((p) => `<li class="${e.hechos[p.id] ? 'hecho' : ''} ${p === siguiente ? 'sigue' : ''}">
          <span class="pasos__marca" aria-hidden="true">${e.hechos[p.id] ? '✓' : PASOS.indexOf(p) + 1}</span>
          ${p === siguiente ? `<span class="pasos__gato">${guia(guiaDe(p.ruta))}</span>` : ''}
          <span class="pasos__texto">${C.esc(p.texto)}${e.hechos[p.id] ? '<span class="sr"> (listo)</span>' : ''}</span>
          ${e.hechos[p.id] ? '' : `<a class="btn ${p === siguiente ? 'btn-2' : 'btn-3'} btn-chico" href="${p.ruta}">${C.esc(p.boton)}</a>`}
        </li>`).join('')}
      </ol>
    </section>`;
  }
  function ponerPasos() {
    const base = `#${(location.hash || '#vender').slice(1).split('/')[0]}`;
    if (base !== '#vender' && base !== '#caja') return;
    if ((location.hash || '').includes('/')) return;
    const pagina = document.querySelector('.contenido .pagina');
    if (!pagina) return;
    const html = tarjetaPasos();
    const ya = pagina.querySelector('.pasos');
    if (ya) {
      // Ya está: se pone al día con lo que la persona acaba de hacer.
      if (!html) ya.remove();
      else if (ya.outerHTML !== html) {
        ya.insertAdjacentHTML('afterend', html);
        ya.remove();
        engancharOcultar(pagina);
      }
      return;
    }
    if (!html) return;
    const despues = pagina.querySelector('.nota') || pagina.querySelector('.cabeza');
    if (!despues) return;
    despues.insertAdjacentHTML('afterend', html);
    engancharOcultar(pagina);
  }
  function engancharOcultar(pagina) {
    pagina.querySelector('[data-pasos-ocultar]').onclick = () => {
      const e = leerPasos();
      e.oculto = true;
      guardarPasos(e);
      pagina.querySelector('.pasos').remove();
    };
  }

  // ---------- El cierre con ganancia (G1, G2 y G4 de fase-0.md) ----------
  function costoDe(linea) {
    if (linea.costo != null) return linea.costo;
    const p = C.buscar('productos', linea.producto);
    return p && p.costo != null ? p.costo : null;
  }
  function inicioDeSemana(ms) {
    const d = new Date(ms);
    d.setHours(0, 0, 0, 0);
    const dia = (d.getDay() + 6) % 7; // la semana empieza el lunes, como en el Perú
    return d.getTime() - dia * 86400000;
  }
  function diaDe(ms) {
    const d = new Date(ms);
    return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
  }
  function resumenDelCierre() {
    const turno = C.lista('turnos').filter((t) => t.situacion === 'cerrada').sort((a, b) => b.cerrado - a.cerrado)[0];
    if (!turno) return;
    const e = C.esperadoEnCaja(turno.id);
    const dif = turno.contado.efectivo - e.efectivo;
    const ventas = C.ventasDelTurno(turno.id).filter((v) => v.situacion === 'cobrada');
    let vendido = 0;
    let ganancia = 0;
    const sinCosto = new Set();
    for (const v of ventas) {
      for (const l of v.lineas) {
        vendido += l.cantidad * l.precio;
        const c = costoDe(l);
        if (c == null) sinCosto.add(l.producto);
        else ganancia += l.cantidad * (l.precio - c);
      }
    }
    const desde = C.inicioDelDia(turno.abierto);
    const gastosDia = C.lista('gastos').filter((g) => g.situacion === 'registrado' && g.tipo === 'gasto' && g.fecha >= desde && g.fecha <= turno.cerrado).reduce((s, g) => s + g.monto, 0);
    const queda = ganancia - gastosDia;
    const semana = inicioDeSemana(turno.cerrado);
    const deLaSemana = C.lista('turnos').filter((t) => t.abierto >= semana);
    const diasAbiertos = new Set(deLaSemana.map((t) => diaDe(t.abierto)));
    const todosCerrados = deLaSemana.every((t) => t.situacion === 'cerrada');
    const cuadro = dif === 0
      ? `<div class="resumen__titular resumen__titular--bien"><span class="resumen__gato">${guia('diego')}</span>Su caja cuadró al céntimo</div>`
      : `<div class="resumen__titular">Su caja cerró con ${dif > 0 ? 'S/ ' + (dif / 100).toFixed(2) + ' de más' : 'S/ ' + (-dif / 100).toFixed(2) + ' de menos'}. Quedó anotado.</div>`;
    C.modal({
      titulo: 'Así le fue hoy',
      cuerpo: `${cuadro}
        <div class="resumen__cifras">
          ${C.cifra({ etiqueta: 'Vendió', valor: C.soles(vendido), nota: `${ventas.length} ${ventas.length === 1 ? 'venta' : 'ventas'}` })}
          ${C.cifra({ etiqueta: 'Ganó cerca de', valor: C.soles(ganancia), nota: 'Lo vendido menos lo que le costó' })}
        </div>
        <div class="desglose">
          <div class="desglose__fila"><span>Ganancia de lo vendido</span><span class="monto">${C.soles(ganancia)}</span></div>
          <div class="desglose__fila"><span>Gastos del negocio de hoy</span><span class="monto ${gastosDia ? 'monto--menos' : ''}">${gastosDia ? '−' : ''}${C.soles(gastosDia)}</span></div>
          <div class="desglose__fila desglose__fila--total"><span>Le queda cerca de</span><span class="monto">${C.soles(queda)}</span></div>
        </div>
        ${sinCosto.size ? `<div class="aviso aviso--ojo">${icono('info')}<span>${sinCosto.size === 1 ? 'Un producto vendido no tiene' : `${sinCosto.size} productos vendidos no tienen`} su costo, así que la ganancia es aproximada. Anótelo y la cuenta sale completa.</span><a class="btn btn-2 btn-chico" href="#productos" data-cerrar>Ver productos</a></div>` : ''}
        ${todosCerrados && diasAbiertos.size >= 2 ? `<p class="resumen__semana">${icono('circle-check')}<span>Esta semana cerró su caja los ${diasAbiertos.size} días que la abrió.</span></p>` : ''}
        <p class="texto-suave">Las compras para vender no se restan aquí: las recupera al vender.</p>`,
      acciones: [{ texto: 'Listo', clase: 'btn-1', alTocar: (m) => m.cerrar() }],
    });
  }

  // Lo que sale bien de verdad se celebra con texto y un sonido suave (G4).
  const FIESTA = /cuadra|Terminó sus primeros pasos/i;
  const avisar = C.avisar;
  C.avisar = function (texto) {
    avisar(texto);
    // Al cerrar la caja, después de que la pantalla se vuelve a dibujar, el resumen del día.
    if (/^Caja cerrada/.test(texto)) setTimeout(resumenDelCierre, 60);
    if (FIESTA.test(texto)) {
      sonar('exito');
      // Después de que la pantalla se vuelve a dibujar y sale el resumen.
      setTimeout(alegrarGato, 140);
    } else {
      sonar('anotado');
    }
  };

  // ---------- La sección y el diseño elegido, en <html> ----------
  // La sección le da su color a la pantalla entera en los diseños que lo usan.
  function marcarSeccion() {
    const base = `#${(location.hash || '#vender').slice(1).split('/')[0]}`;
    document.documentElement.dataset.seccion = COLOR[SECCION[base]] || 'cobalto';
  }
  // ---------- Los diseños de la maqueta amigable ----------
  // Cuatro variantes limpias sobre «Original amigable». (Cambio del 11-dic-2026:
  // antes había un sobrio y cinco mercados; están en el historial, commit
  // 6db31040.)
  const DISENOS = [
    ['oa', 'Claro'],
    ['oh', 'Hielo'],
    ['oc', 'Cálido'],
    ['os', 'Sección suave'],
  ];
  const LLAVE_DISENO = 'coddvisor-basico-amigable-diseno';
  function elegirDiseno(n) {
    if (!DISENOS.some(([v]) => v === n)) n = 'oa';
    document.documentElement.dataset.propuesta = n;
    try { localStorage.setItem(LLAVE_DISENO, n); } catch { /* sin almacén */ }
    return n;
  }
  function ponerDiseno() {
    let n = 'oa';
    try { n = localStorage.getItem(LLAVE_DISENO) || 'oa'; } catch { /* sin almacén */ }
    n = elegirDiseno(n);
    const acciones = document.querySelector('.prueba__acciones');
    const l = document.createElement('label');
    l.className = 'prueba__diseno';
    l.innerHTML = `<span>Diseño</span><select>${DISENOS.map(([v, t]) => `<option value="${v}" ${v === n ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
    l.querySelector('select').onchange = (e) => { elegirDiseno(e.target.value); sonar('toque'); };
    acciones.insertBefore(l, acciones.firstChild);
  }

  const arrancar = C.arrancar;
  C.arrancar = function () {
    arrancar();
    document.querySelector('.prueba__marca').textContent = 'Maqueta del Básico sin RUC, versión amigable';
    botonSonido();
    ponerDiseno();
    // El logo como en la web: el gato naranja y «coddvisor» en blanco, sobre
    // cobalto (la marca pide el gato ámbar sobre fondo oscuro).
    document.querySelector('.lateral').insertAdjacentHTML('afterbegin', '<a class="lateral__marca" href="#vender"><img src="../../marca/logo/coddvisor-logotipo-horizontal-fondo-oscuro.svg" alt="Coddvisor"></a>');
    marcarSeccion();
    window.addEventListener('hashchange', marcarSeccion);
    oirErrores(document.querySelector('#marco'));
    const contenido = document.querySelector('.contenido');
    new MutationObserver(() => { decorar(); ilustrar(); }).observe(contenido, { childList: true, subtree: true });
    decorar();
    ilustrar();
    tomarFoto();
    C.alCambiar(() => { revisarPasos(); setTimeout(ponerPasos, 0); });
    new MutationObserver(ponerPasos).observe(contenido, { childList: true });
    ponerPasos();
    // La pantalla entra suave solo al cambiar de pantalla, no cada vez que cambia un dato.
    const entrar = () => {
      contenido.removeAttribute('data-entrada');
      void contenido.offsetWidth;
      contenido.setAttribute('data-entrada', '');
      setTimeout(() => contenido.removeAttribute('data-entrada'), 450);
    };
    window.addEventListener('hashchange', entrar);
    entrar();
  };
})();

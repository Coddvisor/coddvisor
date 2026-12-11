/* Coddvisor, maqueta del Básico sin RUC, versión amigable: lo que cambia del aspecto.
   Se carga después de ../basico/nucleo.js y antes de C.arrancar(). No cambia
   ningún dato ni ninguna regla. Pone:
   - el color de la marca de cada ícono, por la sección que nombra, como acento,
     y la ilustración de cada sección junto al título y en las pantallas vacías;
   - la baldosa de la sección junto al título;
   - el gato guía, plano y con movimientos suaves, y su nota: qué es la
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
      <span class="nota__gato">${gatoCompleto('gato--saluda')}</span>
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
  // Escenas planas en vectores, con los colores de la marca, sobre una mancha
  // del color suave de la sección. Van junto al título y en las pantallas
  // vacías. Pesan menos de 1 KB cada una.
  const T = 'var(--palette-cobalt)';
  const B = 'var(--palette-white)';
  const piso = `<ellipse cx="50" cy="83" rx="31" ry="4.5" fill="${T}" opacity=".1"/>`;
  const brillo = (x, y) => `<path d="M${x} ${y - 6}l1.6 4.4 4.4 1.6-4.4 1.6-1.6 4.4-1.6-4.4-4.4-1.6 4.4-1.6z" fill="var(--palette-amber)"/>`;
  const punto = (x, y, c) => `<circle cx="${x}" cy="${y}" r="2.2" fill="${c}"/>`;
  const ILUSTRA = {
    '#vender': { fondo: 'var(--ambar-fondo)', arte: `${piso}
      <rect x="36" y="21" width="15" height="19" rx="3" fill="var(--palette-sky)"/><rect x="38.5" y="23.5" width="3.5" height="14" rx="1.75" fill="${B}" opacity=".45"/>
      <rect x="54" y="17" width="10" height="23" rx="4" fill="var(--palette-green-300)"/><rect x="56" y="12" width="6" height="6" rx="1.5" fill="${T}"/>
      <circle cx="69" cy="33" r="6.5" fill="var(--palette-red-200)"/><path d="M69 26.5c1-2.5 3-3.5 5-3" stroke="var(--palette-green-800)" stroke-width="2" fill="none" stroke-linecap="round"/>
      <path d="M15 28h8.5l7.5 33h38" fill="none" stroke="${T}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M27 38h55l-6.4 22.4a3 3 0 0 1-2.9 2.2H32.8z" fill="var(--palette-amber)"/><path d="M29.4 41h50.2l-1 3.6H30.2z" fill="${B}" opacity=".3"/>
      <path d="M41 46v10M51 46v10M61 46v10M71 46v10" stroke="var(--palette-amber-toasted)" stroke-width="2.6" stroke-linecap="round"/>
      <circle cx="38" cy="72" r="6" fill="${T}"/><circle cx="38" cy="72" r="2.2" fill="${B}"/><circle cx="66" cy="72" r="6" fill="${T}"/><circle cx="66" cy="72" r="2.2" fill="${B}"/>
      ${brillo(84, 22)}${punto(17, 19, 'var(--palette-sky)')}` },
    '#ventas': { fondo: 'var(--azul-fondo)', arte: `${piso}
      <path d="M26 14h40v62l-6.7-4.2-6.6 4.2-6.7-4.2-6.7 4.2-6.6-4.2-6.7 4.2z" fill="${B}" stroke="${T}" stroke-width="2.6" stroke-linejoin="round"/>
      <rect x="26" y="14" width="40" height="10" fill="var(--palette-royal-blue)"/><path d="M26 24V14h40v10" fill="none" stroke="${T}" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M33 33h18M33 41h12M33 49h15" stroke="var(--palette-night-300)" stroke-width="3.4" stroke-linecap="round"/><path d="M33 59h26" stroke="${T}" stroke-width="3.6" stroke-linecap="round"/>
      <rect x="60" y="62" width="26" height="13" fill="var(--palette-amber)"/><ellipse cx="73" cy="75" rx="13" ry="4" fill="var(--palette-amber-toasted)"/><rect x="60" y="68" width="26" height="1.6" fill="var(--palette-amber-toasted)" opacity=".5"/><ellipse cx="73" cy="62" rx="13" ry="4" fill="var(--palette-amber-light)"/>
      <circle cx="68" cy="20" r="9" fill="var(--palette-green-300)"/><path d="M64 20l3 3 5.5-6" fill="none" stroke="${T}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
      ${punto(16, 32, 'var(--palette-amber)')}${punto(86, 44, 'var(--palette-sky)')}` },
    '#caja': { fondo: 'var(--verde-fondo)', arte: `${piso}
      <rect x="29" y="16" width="30" height="17" rx="3.5" fill="${T}"/><rect x="33" y="20" width="22" height="7" rx="1.8" fill="var(--palette-green-300)"/><path d="M36 23.5h6M45 23.5h6" stroke="${T}" stroke-width="2" stroke-linecap="round"/>
      <path d="M23 36h44l5 24H18z" fill="var(--palette-green-300)"/><path d="M24.5 39h41l.7 3.5H23.8z" fill="${B}" opacity=".35"/>
      <rect x="27" y="45" width="9" height="5.5" rx="1.6" fill="${T}"/><rect x="40.5" y="45" width="9" height="5.5" rx="1.6" fill="${T}"/><rect x="54" y="45" width="9" height="5.5" rx="1.6" fill="${T}"/>
      <rect x="22" y="56" width="20" height="10" rx="1.5" fill="var(--palette-green-800)"/><rect x="25" y="53" width="14" height="6" rx="1" fill="${B}"/>
      <rect x="13" y="61" width="66" height="15" rx="3.5" fill="${T}"/><rect x="38" y="66.5" width="16" height="4" rx="2" fill="${B}"/>
      <circle cx="79" cy="27" r="10" fill="var(--palette-amber)"/><circle cx="79" cy="27" r="6" fill="none" stroke="var(--palette-amber-toasted)" stroke-width="2.2"/><circle cx="85" cy="40" r="6" fill="var(--palette-amber-light)"/>
      ${brillo(15, 24)}` },
    '#gastos': { fondo: 'var(--rojo-fondo)', arte: `${piso}
      <rect x="55" y="15" width="19" height="26" rx="2.5" fill="${B}" stroke="${T}" stroke-width="2.4" transform="rotate(8 64 28)"/><path d="M59 23h10M59 29h7M59 35h9" stroke="var(--palette-red-600)" stroke-width="2.2" stroke-linecap="round" transform="rotate(8 64 28)"/>
      <path d="M35 34v-6a12 12 0 0 1 24 0v6" fill="none" stroke="${T}" stroke-width="4" stroke-linecap="round"/>
      <path d="M22 34h50l-3.8 39.4a3 3 0 0 1-3 2.6H28.8a3 3 0 0 1-3-2.6z" fill="var(--palette-red-200)"/><path d="M24.6 37.6h4.4l-2.6 30h-3.2z" fill="${B}" opacity=".4"/>
      <rect x="35" y="44" width="24" height="7" rx="3.5" fill="${B}" opacity=".7"/>
      <circle cx="73" cy="69" r="12" fill="var(--palette-amber)"/><circle cx="73" cy="69" r="8" fill="none" stroke="var(--palette-amber-toasted)" stroke-width="1.8"/><rect x="66.5" y="67.4" width="13" height="3.4" rx="1.7" fill="${T}"/>
      ${punto(16, 26, 'var(--palette-sky)')}${punto(84, 36, 'var(--palette-amber)')}` },
    '#productos': { fondo: 'var(--celeste-fondo)', arte: `${piso}
      <path d="M14 76h72" stroke="${T}" stroke-width="3.2" stroke-linecap="round"/>
      <rect x="17" y="46" width="30" height="30" rx="3" fill="var(--palette-sky)"/><rect x="29" y="46" width="6" height="12" fill="var(--palette-sky-deep)"/><rect x="20" y="49" width="4" height="24" rx="2" fill="${B}" opacity=".35"/>
      <rect x="47" y="32" width="30" height="44" rx="3" fill="var(--palette-amber-light)"/><rect x="59" y="32" width="6" height="14" fill="var(--palette-amber)"/><rect x="51" y="62" width="14" height="8" rx="1.5" fill="${B}"/><path d="M54 66h8" stroke="${T}" stroke-width="1.8" stroke-linecap="round"/>
      <rect x="24" y="30" width="16" height="16" rx="3" fill="var(--palette-green-300)"/><rect x="27" y="27" width="10" height="4" rx="1.5" fill="${T}"/>
      <path d="M64 12h14l6 6-12.5 12.5-8.5-8.5z" fill="${B}" stroke="${T}" stroke-width="2.4" stroke-linejoin="round"/><circle cx="74.5" cy="17.5" r="2.2" fill="${T}"/><path d="M70 23.5l3.2 3.2" stroke="var(--palette-red-600)" stroke-width="2.2" stroke-linecap="round"/>
      ${brillo(16, 20)}` },
    '#reportes': { fondo: 'var(--amarillo-fondo)', arte: `${piso}
      <rect x="16" y="18" width="64" height="56" rx="6" fill="${B}" stroke="${T}" stroke-width="2.8"/><path d="M16 28h64" stroke="${T}" stroke-width="2.8"/><circle cx="22" cy="23" r="1.6" fill="var(--palette-red-200)"/><circle cx="27" cy="23" r="1.6" fill="var(--palette-amber)"/><circle cx="32" cy="23" r="1.6" fill="var(--palette-green-300)"/>
      <rect x="26" y="52" width="9" height="15" rx="2" fill="var(--palette-sky)"/><rect x="40" y="45" width="9" height="22" rx="2" fill="var(--palette-amber)"/><rect x="54" y="38" width="9" height="29" rx="2" fill="var(--palette-green-300)"/>
      <path d="M25 46l14-8 12 4 16-11" fill="none" stroke="${T}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="78" cy="66" r="11" fill="var(--palette-green-300)"/><path d="M73 69l5-6 5 6M78 63v10" fill="none" stroke="${T}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
      ${brillo(86, 18)}` },
    '#ajustes': { fondo: 'var(--palette-night-50)', arte: `${piso}
      <rect x="20" y="16" width="44" height="64" rx="8" fill="${B}" stroke="${T}" stroke-width="2.8"/>
      <rect x="27" y="27" width="30" height="12" rx="6" fill="var(--palette-green-300)"/><circle cx="51" cy="33" r="4.5" fill="${B}"/>
      <rect x="27" y="45" width="30" height="12" rx="6" fill="var(--palette-sky-light)"/><circle cx="33" cy="51" r="4.5" fill="${B}" stroke="var(--palette-sky)" stroke-width="1.5"/>
      <path d="M28 66h22M28 71h14" stroke="var(--palette-night-300)" stroke-width="2.6" stroke-linecap="round"/>
      <g transform="translate(74 30)"><circle r="11" fill="var(--palette-amber)"/><circle r="4.5" fill="${B}"/><path d="M0-15v5M0 10v5M-15 0h5M10 0h5M-10.6-10.6l3.5 3.5M7.1 7.1l3.5 3.5M-10.6 10.6l3.5-3.5M7.1-7.1l3.5-3.5" stroke="var(--palette-amber)" stroke-width="4" stroke-linecap="round"/></g>
      ${punto(16, 72, 'var(--palette-sky)')}` },
  };

  function ilustracion(base) {
    const i = ILUSTRA[base];
    if (!i) return '';
    return `<svg class="ilustra" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><circle cx="50" cy="50" r="44" fill="${i.fondo}"/>${i.arte}</svg>`;
  }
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

  // ---------- El gato guía: plano, en vectores, con movimientos suaves ----------
  // Sale del isotipo de Coddvisor: la cabeza con orejas en punta y los ojos
  // redondos, más una cola. Parpadea, mira de lado a lado, mueve la cola y se
  // alegra cuando algo sale bien. Todo es CSS sobre un SVG de menos de 1 KB, y
  // con «reducir movimiento» se queda quieto.
  function gatoSVG(clase) {
    return `<svg class="gato ${clase || ''}" viewBox="-2 -2 82 66" aria-hidden="true" focusable="false">
      <path class="gato__cola" d="M58 54c10 0 16-6 14-16-1-5-5-7-8-5" fill="none" stroke-width="5" stroke-linecap="round"/>
      <g class="gato__cuerpo">
        <g transform="translate(-11.52 -13.9) scale(1.36)">
          <path class="gato__cabeza" stroke-width="4.2" stroke-linejoin="round" d="M11.5 14.0L26.0 26.17H38.0L52.5 14.0V40.0A13.5 13.5 0 0 1 39.0 53.5H25.0A13.5 13.5 0 0 1 11.5 40.0Z"/>
          <g class="gato__ojos">
            <circle class="gato__ojo" cx="22.6" cy="39.2" r="7"/>
            <circle class="gato__ojo" cx="41.4" cy="39.2" r="7"/>
            <g class="gato__pupilas">
              <circle cx="23.6" cy="40" r="3.2"/>
              <circle cx="42.4" cy="40" r="3.2"/>
            </g>
          </g>
          <g class="gato__feliz" fill="none" stroke-width="2.6" stroke-linecap="round">
            <path d="M17.6 41c2.6-4.4 7.4-4.4 10 0"/>
            <path d="M36.4 41c2.6-4.4 7.4-4.4 10 0"/>
          </g>
        </g>
      </g>
    </svg>`;
  }
  // El gato completo, sentado: cabeza del isotipo, cuerpo con el pecho claro,
  // orejas por dentro, nariz ámbar, bigotes, una pata que saluda y la cola.
  function gatoCompleto(clase) {
    return `<svg class="gato gato--completo ${clase || ''}" viewBox="0 0 100 112" aria-hidden="true" focusable="false">
      <path class="gato__cola" d="M68 100c16 2 26-6 24-20-1-7-6-10-10-8" fill="none" stroke-width="7" stroke-linecap="round"/>
      <g class="gato__cuerpo">
        <path class="gato__tronco" d="M30 56c-7 14-8 34 2 46h36c10-12 9-32 2-46z"/>
        <ellipse class="gato__pecho" cx="50" cy="82" rx="11" ry="15"/>
        <ellipse class="gato__pie" cx="40" cy="102" rx="8" ry="4.5"/>
        <g class="gato__pata"><path class="gato__pie" d="M61 72c3-8 10-12 14-9 3.5 2.6 1.5 8-3.5 10.5l-7 3.5z"/></g>
        <ellipse class="gato__pie" cx="60" cy="102" rx="8" ry="4.5"/>
        <g transform="translate(2 -18) scale(1.4)">
          <path class="gato__cabeza" stroke-width="4" stroke-linejoin="round" d="M11.5 14.0L26.0 26.17H38.0L52.5 14.0V40.0A13.5 13.5 0 0 1 39.0 53.5H25.0A13.5 13.5 0 0 1 11.5 40.0Z"/>
          <path class="gato__oreja" d="M15 20.5l7 5.7-7 4.3zM49 20.5l-7 5.7 7 4.3z"/>
          <g class="gato__ojos">
            <circle class="gato__ojo" cx="22.6" cy="38.2" r="6.6"/>
            <circle class="gato__ojo" cx="41.4" cy="38.2" r="6.6"/>
            <g class="gato__pupilas"><circle cx="23.4" cy="39" r="3"/><circle cx="42.2" cy="39" r="3"/><circle cx="24.6" cy="37.6" r=".9" class="gato__luz"/><circle cx="43.4" cy="37.6" r=".9" class="gato__luz"/></g>
          </g>
          <g class="gato__feliz" fill="none" stroke-width="2.4" stroke-linecap="round"><path d="M17.8 40c2.4-4 7.2-4 9.6 0"/><path d="M36.6 40c2.4-4 7.2-4 9.6 0"/></g>
          <path class="gato__nariz" d="M30 45.2h4l-2 2.4z"/>
          <path class="gato__boca" d="M29.4 48.6q1.3 1.4 2.6 0q1.3 1.4 2.6 0" fill="none" stroke-width="1.1" stroke-linecap="round"/>
          <path class="gato__bigotes" d="M17 46.5l-6.5-1M17 49l-6.5 1.2M47 46.5l6.5-1M47 49l6.5 1.2" fill="none" stroke-width="1" stroke-linecap="round"/>
        </g>
      </g>
    </svg>`;
  }
  function alegrarGato() {
    document.querySelectorAll('.gato').forEach((g) => {
      g.classList.remove('gato--feliz');
      void g.getBoundingClientRect();
      g.classList.add('gato--feliz');
      setTimeout(() => g.classList.remove('gato--feliz'), 1600);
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
          ${p === siguiente ? `<span class="pasos__gato">${gatoSVG('gato--mini')}</span>` : ''}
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
      ? `<div class="resumen__titular resumen__titular--bien"><span class="resumen__gato">${gatoCompleto()}</span>Su caja cuadró al céntimo</div>`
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

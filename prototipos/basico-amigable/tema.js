/* Coddvisor, maqueta del Básico sin RUC, versión amigable: lo que cambia del aspecto.
   Se carga después de ../basico/nucleo.js y antes de C.arrancar(). No cambia
   ningún dato ni ninguna regla. Pone:
   - el color de la marca de cada ícono, por la sección que nombra, como acento;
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
      <span class="nota__gato">${gatoSVG()}</span>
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

  // ---------- Las ilustraciones de cada sección (Original amigable) ----------
  // Escenas planas en vectores, con los colores de la marca, sobre una mancha
  // del color suave de la sección. Van junto al título y en las pantallas
  // vacías. Pesan menos de 1 KB cada una.
  const T = 'var(--palette-cobalt)';
  const ILUSTRA = {
    '#vender': { fondo: 'var(--ambar-fondo)', arte: `<path d="M16 28h9l7 32h36" fill="none" stroke="${T}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><rect x="37" y="24" width="13" height="16" rx="2.5" fill="var(--palette-sky)"/><rect x="53" y="18" width="10" height="22" rx="3.5" fill="var(--palette-green-300)"/><path d="M28 38h50l-6 20H33z" fill="var(--palette-amber)"/><path d="M40 44v8M50 44v8M60 44v8" stroke="${T}" stroke-width="3" stroke-linecap="round"/><circle cx="38" cy="70" r="5" fill="${T}"/><circle cx="64" cy="70" r="5" fill="${T}"/><path d="M82 20l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="var(--palette-amber)"/>` },
    '#ventas': { fondo: 'var(--azul-fondo)', arte: `<path d="M28 16h38v60l-6.3-4-6.4 4-6.3-4-6.4 4-6.3-4-6.3 4z" fill="var(--palette-white)" stroke="${T}" stroke-width="3" stroke-linejoin="round"/><path d="M36 28h22M36 38h15M36 48h19" stroke="var(--palette-royal-blue)" stroke-width="4" stroke-linecap="round"/><rect x="58" y="62" width="26" height="12" fill="var(--palette-amber)"/><ellipse cx="71" cy="74" rx="13" ry="4" fill="var(--palette-amber-toasted)"/><ellipse cx="71" cy="62" rx="13" ry="4" fill="var(--palette-amber-light)"/><path d="M80 22l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="var(--palette-sky)"/>` },
    '#caja': { fondo: 'var(--verde-fondo)', arte: `<rect x="30" y="20" width="28" height="16" rx="3" fill="${T}"/><rect x="34" y="24" width="20" height="6" rx="1.5" fill="var(--palette-green-300)"/><path d="M24 39h46l5 23H19z" fill="var(--palette-green-300)"/><rect x="29" y="45" width="8" height="5" rx="1.5" fill="${T}"/><rect x="43" y="45" width="8" height="5" rx="1.5" fill="${T}"/><rect x="57" y="45" width="8" height="5" rx="1.5" fill="${T}"/><rect x="14" y="62" width="66" height="14" rx="3" fill="${T}"/><rect x="39" y="67" width="16" height="4" rx="2" fill="var(--palette-white)"/><circle cx="78" cy="28" r="9" fill="var(--palette-amber)"/><circle cx="78" cy="28" r="5.5" fill="none" stroke="var(--palette-amber-toasted)" stroke-width="2"/>` },
    '#gastos': { fondo: 'var(--rojo-fondo)', arte: `<rect x="54" y="18" width="18" height="24" rx="2" fill="var(--palette-white)" stroke="${T}" stroke-width="2.5"/><path d="M58 25h10M58 31h7" stroke="${T}" stroke-width="2.5" stroke-linecap="round"/><path d="M36 34v-6a12 12 0 0 1 24 0v6" fill="none" stroke="${T}" stroke-width="4" stroke-linecap="round"/><path d="M24 34h48l-3.6 38.5A3 3 0 0 1 65.4 75H30.6a3 3 0 0 1-3-2.5z" fill="var(--palette-red-200)"/><circle cx="72" cy="70" r="11" fill="var(--palette-amber)"/><rect x="65" y="68.5" width="14" height="3.2" rx="1.6" fill="${T}"/>` },
    '#productos': { fondo: 'var(--celeste-fondo)', arte: `<rect x="18" y="44" width="32" height="30" rx="3" fill="var(--palette-sky)"/><rect x="31" y="44" width="6" height="30" fill="var(--palette-sky-deep)"/><rect x="48" y="32" width="30" height="42" rx="3" fill="var(--palette-amber-light)"/><rect x="60" y="32" width="6" height="42" fill="var(--palette-amber)"/><path d="M62 14h14l6 6-12 12-8-8z" fill="var(--palette-white)" stroke="${T}" stroke-width="2.5" stroke-linejoin="round"/><circle cx="73" cy="19.5" r="2" fill="${T}"/><path d="M14 74h70" stroke="${T}" stroke-width="3" stroke-linecap="round"/>` },
    '#reportes': { fondo: 'var(--amarillo-fondo)', arte: `<rect x="18" y="20" width="62" height="52" rx="5" fill="var(--palette-white)" stroke="${T}" stroke-width="3"/><rect x="28" y="48" width="9" height="16" rx="2" fill="var(--palette-sky)"/><rect x="43" y="40" width="9" height="24" rx="2" fill="var(--palette-amber)"/><rect x="58" y="31" width="9" height="33" rx="2" fill="var(--palette-green-300)"/><path d="M27 41l15-9 12 4 17-12" fill="none" stroke="${T}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="71" cy="24" r="3" fill="${T}"/>` },
    '#ajustes': { fondo: 'var(--palette-night-50)', arte: `<rect x="20" y="28" width="46" height="18" rx="9" fill="var(--palette-green-300)"/><circle cx="57" cy="37" r="6.5" fill="var(--palette-white)"/><rect x="20" y="54" width="46" height="18" rx="9" fill="var(--palette-sky-light)"/><circle cx="29" cy="63" r="6.5" fill="var(--palette-white)"/><circle cx="77" cy="30" r="8" fill="none" stroke="${T}" stroke-width="3"/><path d="M77 18v4M77 38v4M65 30h4M85 30h4" stroke="${T}" stroke-width="3" stroke-linecap="round"/>` },
  };
  function ilustracion(base) {
    const i = ILUSTRA[base];
    if (!i) return '';
    return `<svg class="ilustra" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><circle cx="50" cy="50" r="44" fill="${i.fondo}"/>${i.arte}</svg>`;
  }
  function ilustrar() {
    if (document.documentElement.dataset.propuesta !== 'oa') return;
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
  function alegrarGato() {
    document.querySelectorAll('.gato').forEach((g) => {
      g.classList.remove('gato--feliz');
      void g.getBoundingClientRect();
      g.classList.add('gato--feliz');
      setTimeout(() => g.classList.remove('gato--feliz'), 1600);
    });
  }

  // ---------- Los íconos planos del mercado ----------
  // Una sola receta: dos tintas planas, el color vivo de la sección y el
  // cobalto de Coddvisor para los detalles, sin sombras ni brillos. Van donde
  // el ícono es protagonista; en botones y avisos sigue el ícono de línea.
  const V = 'var(--i-base)';
  const K = 'var(--i-tinta)';
  const W = 'var(--i-luz)';
  const moneda = (signo) => `<circle cx="24" cy="24" r="17" fill="${V}"/><circle cx="24" cy="24" r="11" fill="none" stroke="${K}" stroke-width="2.5" stroke-dasharray="3 3.2"/>${signo === '+' ? `<rect x="22.25" y="16" width="3.5" height="16" rx="1.75" fill="${K}"/>` : ''}<rect x="16" y="22.25" width="16" height="3.5" rx="1.75" fill="${K}"/>`;
  const PLANOS = {
    'shopping-cart': `<path d="M6 9h5l4.6 22h21" fill="none" stroke="${K}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M14 14h28l-3.5 12.8a3 3 0 0 1-2.9 2.2H17.2z" fill="${V}"/><path d="M21 19v6M28 19v6M35 19v6" stroke="${K}" stroke-width="2.5" stroke-linecap="round"/><circle cx="19" cy="38.5" r="3.5" fill="${K}"/><circle cx="33" cy="38.5" r="3.5" fill="${K}"/>`,
    receipt: `<path d="M11 6h26v36l-4.3-3-4.4 3-4.3-3-4.4 3-4.3-3-4.3 3z" fill="${V}"/><path d="M17 14h14M17 21h10M17 28h12" stroke="${K}" stroke-width="3" stroke-linecap="round"/>`,
    wallet: `<rect x="13" y="6" width="22" height="11" rx="2.5" fill="${K}"/><rect x="16.5" y="9.5" width="15" height="4" rx="1.2" fill="${W}"/><path d="M8 19h32l2.5 13H5.5z" fill="${V}"/><circle cx="15" cy="25" r="1.8" fill="${K}"/><circle cx="22" cy="25" r="1.8" fill="${K}"/><circle cx="29" cy="25" r="1.8" fill="${K}"/><rect x="4" y="32" width="40" height="10" rx="2.5" fill="${K}"/><rect x="18" y="35.8" width="12" height="2.6" rx="1.3" fill="${W}"/>`,
    'shopping-bag': `<path d="M17 15v-3a7 7 0 0 1 14 0v3" fill="none" stroke="${K}" stroke-width="3.5" stroke-linecap="round"/><path d="M9 15h28l-1.8 25.2A3 3 0 0 1 32.2 43H13.8a3 3 0 0 1-3-2.8z" fill="${V}"/><circle cx="35" cy="34" r="8.5" fill="${K}"/><rect x="30.5" y="32.6" width="9" height="2.8" rx="1.4" fill="${W}"/>`,
    package: `<path d="M8 15 24 8l16 7v19l-16 7-16-7z" fill="${V}"/><path d="M8 15l16 7 16-7M24 22v19" fill="none" stroke="${K}" stroke-width="3" stroke-linejoin="round"/><path d="M16 11.5l16 7v6" fill="none" stroke="${K}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`,
    chart: `<rect x="7" y="25" width="8" height="15" rx="2" fill="${V}"/><rect x="20" y="18" width="8" height="22" rx="2" fill="${V}"/><rect x="33" y="11" width="8" height="29" rx="2" fill="${V}"/><path d="M8 19l12-7 8 4 13-9" fill="none" stroke="${K}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="41" cy="7" r="3" fill="${K}"/>`,
    settings: `<rect x="6" y="12" width="36" height="4" rx="2" fill="${K}"/><rect x="6" y="31" width="36" height="4" rx="2" fill="${K}"/><circle cx="17" cy="14" r="6.5" fill="${V}" stroke="${K}" stroke-width="3"/><circle cx="31" cy="33" r="6.5" fill="${V}" stroke="${K}" stroke-width="3"/>`,
    menu: `<circle cx="11" cy="24" r="5" fill="${V}"/><circle cx="24" cy="24" r="5" fill="${K}"/><circle cx="37" cy="24" r="5" fill="${V}"/>`,
    banknote: `<rect x="4" y="12" width="40" height="24" rx="3.5" fill="${V}"/><circle cx="24" cy="24" r="6" fill="${K}"/><path d="M9 17h4M35 31h4" stroke="${K}" stroke-width="3" stroke-linecap="round"/>`,
    smartphone: `<rect x="13" y="4" width="22" height="40" rx="5" fill="${K}"/><rect x="16" y="9" width="16" height="26" rx="2" fill="${V}"/><path d="M19.5 22l3.2 3.2 6-6.4" fill="none" stroke="${K}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`,
    landmark: `<path d="M24 5l19 10H5z" fill="${V}"/><rect x="9" y="18" width="5" height="16" rx="1.5" fill="${K}"/><rect x="21.5" y="18" width="5" height="16" rx="1.5" fill="${K}"/><rect x="34" y="18" width="5" height="16" rx="1.5" fill="${K}"/><rect x="5" y="36" width="38" height="6" rx="2" fill="${V}"/>`,
    'arrow-down-left': moneda('+'),
    'arrow-up-right': moneda('-'),
  };
  const DONDE = '.lateral__item > svg.ic, .barra__item > svg.ic, .seccion-ico > svg.ic, .fila__ico > svg.ic, .vacio > svg.ic, .lista-mas .fila > svg.ic:first-child';
  function aplanar(raiz) {
    if (document.documentElement.dataset.iconos !== 'planos') return;
    raiz.querySelectorAll(DONDE).forEach((svg) => {
      const n = svg.dataset.ic;
      if (svg.classList.contains('ic--plano') || !PLANOS[n]) return;
      svg.outerHTML = `<svg class="ic ic--plano" viewBox="0 0 48 48" data-ic="${n}" data-color="${COLOR[n] || 'cobalto'}" aria-hidden="true">${PLANOS[n]}</svg>`;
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
      ? `<div class="resumen__titular resumen__titular--bien"><span class="resumen__gato">${gatoSVG()}</span>Su caja cuadró al céntimo</div>`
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
  const DISENOS = [
    ['oa', 'Original amigable'],
    ['0', 'Sobrio'],
    ['4', 'Mercado de colores (el 4)'],
    ['ma', 'Mercado A: Toldo a rayas'],
    ['mb', 'Mercado B: Cajones del puesto'],
    ['mc', 'Mercado C: Letrero del barrio'],
    ['md', 'Mercado D: Calle de puestos'],
  ];

  const LLAVE_DISENO = 'coddvisor-basico-amigable-diseno';
  function elegirDiseno(n) {
    if (!DISENOS.some(([v]) => v === n)) n = 'oa';
    const antes = document.documentElement.dataset.iconos;
    document.documentElement.dataset.propuesta = n;
    // Los mercados nuevos usan los íconos planos; los demás, los de línea.
    document.documentElement.dataset.iconos = n.startsWith('m') ? 'planos' : 'linea';
    try { localStorage.setItem(LLAVE_DISENO, n); } catch { /* sin almacén */ }
    if (antes) C.repintar();
    return n;
  }
  function selectorDeDiseno() {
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
    selectorDeDiseno();
    const marco = document.querySelector('#marco');
    new MutationObserver(() => aplanar(marco)).observe(marco, { childList: true, subtree: true });
    aplanar(marco);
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

/* Coddvisor, maqueta del Básico sin RUC, versión amigable: lo que cambia del aspecto.
   Se carga después de ../basico/nucleo.js y antes de C.arrancar(). No cambia
   ningún dato ni ninguna regla. Pone:
   - el color de la marca de cada ícono, por la sección que nombra, y el juego
     de íconos propios donde el ícono es protagonista;
   - la baldosa de la sección junto al título;
   - la nota del gato: qué es la pantalla, para qué le sirve y cómo se usa,
     corta, que se cierra con «Entendido» y vuelve con el botón «?»;
   - la entrada suave de cada pantalla y una celebración corta cuando algo
     sale bien. Con «reducir movimiento» no se mueve nada;
   - sonidos cortos y suaves, que se silencian desde la franja de arriba. */

(function () {
  'use strict';

  window.ICONOS.help = '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>';

  const COLOR = {
    'shopping-cart': 'ambar', receipt: 'azul', wallet: 'verde', 'shopping-bag': 'rojo',
    package: 'celeste', chart: 'amarillo', settings: 'pizarra', menu: 'pizarra',
    banknote: 'verde', smartphone: 'celeste', landmark: 'azul',
    'arrow-down-left': 'verde', 'arrow-up-right': 'rojo', history: 'azul', lock: 'pizarra',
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
      <img class="nota__gato logo-claro" src="${GATO.claro}" alt="">
      <img class="nota__gato logo-oscuro" src="${GATO.oscuro}" alt="">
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

  // Las imágenes del gato salen del menú lateral, que ya las tiene.
  const GATO = { claro: '', oscuro: '' };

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

  // ---------- Los íconos propios de Coddvisor ----------
  // Una sola receta: formas llenas y redondas, el color base de la sección, una
  // sombra honda abajo (el mismo relieve de los botones) y un toque de luz.
  // Van donde el ícono es protagonista; en botones y avisos sigue el de línea.
  const B = 'var(--i-base)';
  const H = 'var(--i-hondo)';
  const L = 'var(--i-claro)';
  const moneda = (signo) => `<circle cx="24" cy="26" r="17" fill="${H}"/><circle cx="24" cy="23" r="17" fill="${B}"/><circle cx="24" cy="23" r="11" fill="${L}"/>${signo === '+' ? `<rect x="22" y="16" width="4" height="14" rx="2" fill="${H}"/>` : ''}<rect x="17" y="21" width="14" height="4" rx="2" fill="${H}"/>`;
  const caja = `<rect x="14" y="5" width="20" height="11" rx="3" fill="${H}"/><rect x="17" y="8" width="14" height="4.5" rx="1.5" fill="${L}"/><rect x="7" y="16" width="34" height="17" rx="4" fill="${B}"/><rect x="12" y="20.5" width="5.5" height="4" rx="1.4" fill="${L}"/><rect x="21.25" y="20.5" width="5.5" height="4" rx="1.4" fill="${L}"/><rect x="30.5" y="20.5" width="5.5" height="4" rx="1.4" fill="${L}"/><rect x="5" y="31" width="38" height="12" rx="3.5" fill="${H}"/><rect x="19" y="35.5" width="10" height="3" rx="1.5" fill="${L}"/>`;
  const ARTE = {
    'shopping-cart': `<path d="M6 9h5.5l4.5 21h21" fill="none" stroke="${H}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M14.5 14H42l-3.8 13.4a3.2 3.2 0 0 1-3.1 2.4H19.2a3.2 3.2 0 0 1-3.1-2.5z" fill="${B}"/><path d="M16.8 25h23.4l-.9 3.2a2.2 2.2 0 0 1-2.1 1.6H19.2a2.2 2.2 0 0 1-2.1-1.7z" fill="${H}" opacity=".35"/><rect x="19" y="17.5" width="11" height="3.2" rx="1.6" fill="${L}"/><circle cx="20" cy="38" r="3.8" fill="${H}"/><circle cx="34" cy="38" r="3.8" fill="${H}"/>`,
    receipt: `<path d="M12 5h24a2 2 0 0 1 2 2v35l-4.6-3-4.7 3-4.7-3-4.7 3-4.7-3L10 42V7a2 2 0 0 1 2-2z" fill="${B}"/><path d="M10 35l4.6 3 4.7-3 4.7 3 4.7-3 4.7 3 4.6-3v7l-4.6-3-4.7 3-4.7-3-4.7 3-4.7-3L10 42z" fill="${H}" opacity=".45"/><rect x="16" y="12" width="16" height="3.6" rx="1.8" fill="${L}"/><rect x="16" y="20" width="11" height="3.6" rx="1.8" fill="${L}"/><rect x="16" y="28" width="14" height="3.6" rx="1.8" fill="${L}" opacity=".75"/>`,
    wallet: caja,
    'shopping-bag': `<path d="M17 15v-3a7 7 0 0 1 14 0v3" fill="none" stroke="${H}" stroke-width="4" stroke-linecap="round"/><path d="M9 15h28l-2 25a3 3 0 0 1-3 2.8H14a3 3 0 0 1-3-2.8z" fill="${B}"/><path d="M10.4 33h25.2l-.6 7a3 3 0 0 1-3 2.8H14a3 3 0 0 1-3-2.8z" fill="${H}" opacity=".35"/><rect x="14" y="19.5" width="3.2" height="8" rx="1.6" fill="${L}" opacity=".85"/><circle cx="35" cy="34" r="9" fill="${L}" stroke="${H}" stroke-width="3"/><rect x="30.5" y="32.5" width="9" height="3" rx="1.5" fill="${H}"/>`,
    package: `<path d="M24 5l17 8v22l-17 8-17-8V13z" fill="${B}"/><path d="M24 21v22l-17-8V13z" fill="${H}" opacity=".45"/><path d="M24 5l17 8-17 8-17-8z" fill="${L}"/><path d="M15.5 9l17 8v6.5" fill="none" stroke="${H}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`,
    chart: `<rect x="6" y="24" width="9.5" height="17" rx="3" fill="${B}"/><rect x="19.25" y="15" width="9.5" height="26" rx="3" fill="${B}"/><rect x="32.5" y="6" width="9.5" height="35" rx="3" fill="${H}"/><rect x="35" y="9.5" width="2.6" height="10" rx="1.3" fill="${L}"/><rect x="4" y="40" width="40" height="4" rx="2" fill="${H}" opacity=".45"/>`,
    settings: `<rect x="6" y="12" width="36" height="5" rx="2.5" fill="${H}" opacity=".4"/><rect x="6" y="31" width="36" height="5" rx="2.5" fill="${H}" opacity=".4"/><circle cx="17" cy="14.5" r="7" fill="${B}" stroke="${H}" stroke-width="3"/><circle cx="31" cy="33.5" r="7" fill="${B}" stroke="${H}" stroke-width="3"/><circle cx="15" cy="12.5" r="2" fill="${L}"/><circle cx="29" cy="31.5" r="2" fill="${L}"/>`,
    menu: `<circle cx="11" cy="25" r="5.5" fill="${B}"/><circle cx="24" cy="25" r="5.5" fill="${B}"/><circle cx="37" cy="25" r="5.5" fill="${H}"/><circle cx="9.5" cy="23.5" r="1.6" fill="${L}"/><circle cx="22.5" cy="23.5" r="1.6" fill="${L}"/>`,
    banknote: `<rect x="4" y="12" width="40" height="25" rx="4" fill="${B}"/><rect x="4" y="30" width="40" height="7" rx="3" fill="${H}" opacity=".4"/><circle cx="24" cy="23" r="6.5" fill="${L}"/><circle cx="10.5" cy="18" r="2" fill="${L}"/><circle cx="37.5" cy="28" r="2" fill="${L}"/>`,
    smartphone: `<rect x="13" y="4" width="22" height="40" rx="5" fill="${H}"/><rect x="16" y="9" width="16" height="26" rx="2" fill="${L}"/><rect x="20" y="38" width="8" height="2.6" rx="1.3" fill="${L}"/><path d="M19.5 22l3.2 3.2 6-6.4" fill="none" stroke="${B}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`,
    landmark: `<path d="M24 4l19 10H5z" fill="${B}"/><circle cx="24" cy="10.5" r="2.4" fill="${L}"/><rect x="9" y="17" width="5" height="17" rx="1.5" fill="${H}"/><rect x="21.5" y="17" width="5" height="17" rx="1.5" fill="${H}"/><rect x="34" y="17" width="5" height="17" rx="1.5" fill="${H}"/><rect x="5" y="35" width="38" height="8" rx="2.5" fill="${B}"/>`,
    'arrow-down-left': moneda('+'),
    'arrow-up-right': moneda('-'),
  };
  // Dónde va el ícono propio: donde el ícono es protagonista.
  const DONDE = '.lateral__item > svg.ic, .barra__item > svg.ic, .seccion-ico > svg.ic, .fila__ico > svg.ic, .vacio > svg.ic, .lista-mas .fila > svg.ic:first-child';
  function ilustrar(raiz) {
    raiz.querySelectorAll(DONDE).forEach((svg) => {
      const n = svg.dataset.ic;
      if (svg.classList.contains('ic--propio') || !ARTE[n]) return;
      svg.outerHTML = `<svg class="ic ic--propio" viewBox="0 0 48 48" data-ic="${n}" data-color="${COLOR[n] || 'pizarra'}" aria-hidden="true">${ARTE[n]}</svg>`;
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
      ? '<div class="resumen__titular resumen__titular--bien">Su caja cuadró al céntimo</div>'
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

  // Una celebración corta, con los colores de la marca, solo cuando algo sale bien de verdad.
  const FIESTA = /cuadra|Terminó sus primeros pasos/i;
  const COLORES = ['--palette-amber', '--palette-sky', '--palette-green-300', '--palette-royal-blue', '--palette-yellow-200'];
  function confeti() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const capas = document.querySelector('#capas');
    for (let i = 0; i < 14; i++) {
      const p = document.createElement('span');
      p.className = 'confeti';
      const angulo = Math.PI * (0.2 + 0.6 * Math.random());
      const fuerza = 70 + Math.random() * 90;
      p.style.setProperty('--x', `${Math.cos(angulo) * fuerza * (Math.random() < 0.5 ? -1 : 1)}px`);
      p.style.setProperty('--y', `${-Math.sin(angulo) * fuerza - 30}px`);
      p.style.setProperty('--r', `${Math.round(Math.random() * 360)}deg`);
      p.style.background = `var(${COLORES[i % COLORES.length]})`;
      capas.appendChild(p);
      setTimeout(() => p.remove(), 800);
    }
  }
  const avisar = C.avisar;
  C.avisar = function (texto) {
    avisar(texto);
    // Al cerrar la caja, después de que la pantalla se vuelve a dibujar, el resumen del día.
    if (/^Caja cerrada/.test(texto)) setTimeout(resumenDelCierre, 60);
    if (FIESTA.test(texto)) {
      confeti();
      sonar('exito');
    } else {
      sonar('anotado');
    }
  };

  const arrancar = C.arrancar;
  C.arrancar = function () {
    arrancar();
    document.querySelector('.prueba__marca').textContent = 'Maqueta del Básico sin RUC, versión amigable';
    botonSonido();
    oirErrores(document.querySelector('#marco'));
    GATO.claro = document.querySelector('.lateral__negocio .logo-claro').src;
    GATO.oscuro = document.querySelector('.lateral__negocio .logo-oscuro').src;
    const contenido = document.querySelector('.contenido');
    new MutationObserver(decorar).observe(contenido, { childList: true, subtree: true });
    decorar();
    const app = document.querySelector('#marco');
    new MutationObserver(() => ilustrar(app)).observe(app, { childList: true, subtree: true });
    ilustrar(app);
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

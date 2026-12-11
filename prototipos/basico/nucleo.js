/* Coddvisor, maqueta del plan Básico sin RUC: el núcleo.
   Archivo común (PLAN.md, «Lo que da nucleo.js»): no se cambia dentro de la
   rama de un módulo. Guarda los datos en el navegador, arma el menú y las
   rutas, y da las piezas de pantalla y el formato que usan los siete módulos. */

(function () {
  'use strict';

  const D = window.D;
  const LLAVE = 'coddvisor-basico-v1';
  // El navegador puede negar el almacén (una página incrustada, el modo privado):
  // entonces los datos viven solo mientras la página está abierta.
  const almacen = (function () {
    try {
      localStorage.setItem(`${LLAVE}-prueba`, '1');
      localStorage.removeItem(`${LLAVE}-prueba`);
      return localStorage;
    } catch {
      const m = {};
      return { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: (k) => { delete m[k]; } };
    }
  })();
  const C = {};
  let datos = null;
  const rutas = {};
  const oyentes = [];

  // ---------- Los datos ----------

  function cargar() {
    const params = new URLSearchParams(location.search);
    if (params.has('limpio')) almacen.removeItem(LLAVE);
    try {
      datos = JSON.parse(almacen.getItem(LLAVE));
    } catch {
      datos = null;
    }
    if (!datos) {
      datos = D.ejemplo(Date.now());
      escribir();
    }
  }
  function escribir() {
    almacen.setItem(LLAVE, JSON.stringify(datos));
  }

  // El archivo que llamó a C.guardar, para revisar que escribe solo lo suyo.
  function quienLlama() {
    const pila = String(new Error().stack || '').split('\n');
    for (const linea of pila) {
      const m = linea.match(/\/([a-z-]+\.js)[:?]/);
      if (m && m[1] !== 'nucleo.js') return m[1];
    }
    return null;
  }

  /** Las filas de una colección que no están eliminadas. Con { todas: true }, también esas. */
  C.lista = function (col, opciones) {
    const filas = datos[col] || [];
    return opciones && opciones.todas ? filas.slice() : filas.filter((f) => f.estado !== 'eliminado');
  };
  C.buscar = function (col, id) {
    return (datos[col] || []).find((f) => f.id === id) || null;
  };
  C.nuevoId = function (col) {
    const usados = (datos[col] || []).map((f) => Number(String(f.id).split('-').pop()) || 0);
    return `${col.slice(0, 3)}-${Math.max(0, ...usados) + 1}`;
  };
  C.siguienteNumero = function (col) {
    return Math.max(0, ...(datos[col] || []).map((f) => f.numero || 0)) + 1;
  };
  /** Crea o cambia una fila. Nada se borra: eliminar es guardar estado «eliminado». */
  C.guardar = function (col, fila) {
    const archivo = quienLlama();
    const duenos = D.duenos[col] || [];
    if (archivo && !duenos.includes(archivo)) {
      console.error(`Contrato: ${archivo} escribió en «${col}», que solo escribe ${duenos.join(' o ')}.`);
    }
    if (!datos[col]) datos[col] = [];
    const copia = Object.assign({ estado: 'activo' }, fila);
    if (!copia.id) copia.id = C.nuevoId(col);
    const i = datos[col].findIndex((f) => f.id === copia.id);
    if (i >= 0) datos[col][i] = copia;
    else datos[col].push(copia);
    escribir();
    avisarCambio();
    return copia;
  };

  // ---------- La caja, para todos ----------

  C.turnoAbierto = function () {
    return C.lista('turnos').find((t) => t.situacion === 'abierta') || null;
  };
  C.ventasDelTurno = function (turnoId) {
    return C.lista('ventas').filter((v) => v.turno === turnoId);
  };
  C.gastosDelTurno = function (turnoId) {
    return C.lista('gastos').filter((g) => g.turno === turnoId && g.situacion === 'registrado');
  };
  C.movimientosDelTurno = function (turnoId) {
    return C.lista('movimientos').filter((m) => m.turno === turnoId);
  };
  /** Lo que debe haber en un turno: el efectivo, desglosado, y lo cobrado por cada medio. */
  C.esperadoEnCaja = function (turnoId) {
    const t = C.buscar('turnos', turnoId);
    const r = { fondo: t ? t.fondo : 0, ventasEfectivo: 0, ventas: 0, entradas: 0, salidas: 0, gastos: 0, porMedio: {}, efectivo: 0 };
    for (const v of C.ventasDelTurno(turnoId)) {
      if (v.situacion !== 'cobrada') continue;
      r.ventas++;
      for (const c of v.cobros) {
        r.porMedio[c.medio] = (r.porMedio[c.medio] || 0) + c.monto;
        if (medio(c.medio).caeEnCaja) r.ventasEfectivo += c.monto;
      }
    }
    for (const m of C.movimientosDelTurno(turnoId)) r[m.tipo === 'entrada' ? 'entradas' : 'salidas'] += m.monto;
    for (const g of C.gastosDelTurno(turnoId)) r.gastos += g.monto;
    r.efectivo = r.fondo + r.ventasEfectivo + r.entradas - r.salidas - r.gastos;
    return r;
  };

  function medio(id) {
    return D.medios.find((m) => m.id === id) || { id, nombre: id, caeEnCaja: false };
  }
  C.medio = medio;

  // ---------- Plan, régimen y reglas ----------

  C.negocio = function () {
    return Object.assign({}, D.negocio, { regimenNombre: D.regimenes[D.negocio.regimen].nombre, planNombre: D.planes[D.negocio.plan].nombre });
  };
  /** Si el plan y el régimen del negocio traen una función. Nunca se pregunta por el nombre del plan. */
  C.tiene = function (funcion) {
    const plan = D.planes[D.negocio.plan];
    const reg = D.regimenes[D.negocio.regimen];
    if (reg.apaga.includes(funcion)) return false;
    return plan.funciones.includes(funcion) || reg.prende.includes(funcion);
  };
  /** La regla que rige hoy (la última fila), o su valor de fábrica. */
  C.regla = function (nombre) {
    const filas = C.lista('reglas').filter((f) => f.regla === nombre).sort((a, b) => a.desde - b.desde);
    if (filas.length) return filas[filas.length - 1].valor;
    const def = D.reglasDeFabrica[nombre];
    return def ? def.valor : undefined;
  };

  // ---------- Pantallas y rutas ----------

  /** Registra una pantalla. dibujar(el, parametro) recibe lo que va después de «#ruta/». */
  C.ruta = function (id, def) {
    rutas[id] = def;
  };
  C.ir = function (ruta) {
    if (location.hash === ruta) pintar();
    else location.hash = ruta;
  };
  /** fn se llama cada vez que cambian los datos. */
  C.alCambiar = function (fn) {
    oyentes.push(fn);
  };
  let cambioPendiente = false;
  function avisarCambio() {
    if (cambioPendiente) return;
    cambioPendiente = true;
    queueMicrotask(() => {
      cambioPendiente = false;
      for (const fn of oyentes) fn();
      pintarMenu();
    });
  }

  function rutaActual() {
    const h = location.hash || '#vender';
    const [base, ...resto] = h.slice(1).split('/');
    return { base: `#${base}`, param: resto.join('/') || null };
  }

  function menuVisible() {
    return D.menu.filter((m) => C.tiene(m.funcion) && (!m.regla || C.regla(m.regla)));
  }

  function pintarMenu() {
    const { base } = rutaActual();
    const items = menuVisible();
    const lateral = document.querySelector('.lateral__menu');
    if (lateral) {
      lateral.innerHTML = items.map((m) => `<a href="${m.ruta}" class="lateral__item" ${m.ruta === base ? 'aria-current="page"' : ''}>${C.icono(m.icono)}<span>${C.esc(m.nombre)}</span></a>`).join('');
    }
    const barra = document.querySelector('.barra');
    if (barra) {
      const abajo = items.filter((m) => m.celular).slice(0, 4);
      const resto = items.filter((m) => !abajo.includes(m));
      const enResto = resto.some((m) => m.ruta === base);
      barra.innerHTML = abajo.map((m) => `<a href="${m.ruta}" class="barra__item" ${m.ruta === base ? 'aria-current="page"' : ''}>${C.icono(m.icono)}<span>${C.esc(m.corto || m.nombre)}</span></a>`).join('')
        + (resto.length ? `<button class="barra__item" data-accion="mas" ${enResto ? 'aria-current="page"' : ''}>${C.icono('menu')}<span>Más</span></button>` : '');
      const mas = barra.querySelector('[data-accion="mas"]');
      if (mas) {
        mas.onclick = () => {
          const m = C.modal({
            titulo: 'Más',
            cuerpo: `<nav class="lista-mas">${resto.map((x) => `<a href="${x.ruta}" class="fila fila--enlace">${C.icono(x.icono)}<span class="fila__texto">${C.esc(x.nombre)}</span>${C.icono('chevron-right')}</a>`).join('')}</nav>`,
          });
          m.el.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => m.cerrar()));
        };
      }
    }
  }

  function pintar() {
    const { base, param } = rutaActual();
    const visible = menuVisible().some((m) => m.ruta === base);
    let def = rutas[base];
    const app = document.querySelector('.contenido');
    if (!def || (!visible && D.menu.some((m) => m.ruta === base))) {
      // Una ruta que el plan, el régimen o una regla apagó.
      def = {
        titulo: base === '#caja' ? 'Usted vende sin caja' : 'Esta pantalla no está en su plan',
        dibujar(el) {
          el.innerHTML = C.vacio({ icono: base === '#caja' ? 'wallet' : 'lock', titulo: base === '#caja' ? 'Usted vende sin caja' : 'Esta pantalla no está en su plan', texto: base === '#caja' ? 'Si quiere llevar la cuenta del efectivo día a día, prenda la caja en Ajustes.' : 'Su plan todavía no la incluye.', accion: base === '#caja' ? { texto: 'Ir a Ajustes', ruta: '#ajustes' } : { texto: 'Ir a vender', ruta: '#vender' } });
        },
      };
    }
    document.title = `${def.titulo} | Coddvisor`;
    app.innerHTML = '';
    app.scrollTop = 0;
    def.dibujar(app, param);
    pintarMenu();
    document.querySelectorAll('#capas .modal-fondo').forEach((m) => m.remove());
  }
  C.repintar = pintar;

  // ---------- Piezas de pantalla ----------

  C.icono = function (nombre) {
    const trazo = (window.ICONOS || {})[nombre] || '';
    return `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${trazo}</svg>`;
  };

  /** Un diálogo. cuerpo es HTML; acciones: [{ texto, clase, alTocar(m) }]. Devuelve { el, cerrar }. */
  C.modal = function ({ titulo, cuerpo, acciones, alAbrir, ancho }) {
    const fondo = document.createElement('div');
    fondo.className = 'modal-fondo';
    fondo.innerHTML = `<div class="modal ${ancho ? 'modal--ancho' : ''}" role="dialog" aria-modal="true" aria-label="${C.esc(titulo)}">
      <header class="modal__cabeza"><h2>${C.esc(titulo)}</h2><button class="btn-ico" data-cerrar aria-label="Cerrar">${C.icono('x')}</button></header>
      <div class="modal__cuerpo">${cuerpo || ''}</div>
      ${acciones && acciones.length ? `<footer class="modal__pie">${acciones.map((a, i) => `<button class="btn ${a.clase || 'btn-2'}" data-i="${i}">${C.esc(a.texto)}</button>`).join('')}</footer>` : ''}
    </div>`;
    document.querySelector('#capas').appendChild(fondo);
    const m = {
      el: fondo,
      cerrar() {
        fondo.remove();
        document.removeEventListener('keydown', tecla);
      },
    };
    function tecla(e) {
      if (e.key === 'Escape') m.cerrar();
    }
    document.addEventListener('keydown', tecla);
    fondo.addEventListener('click', (e) => {
      if (e.target === fondo || e.target.closest('[data-cerrar]')) m.cerrar();
      const b = e.target.closest('.modal__pie [data-i]');
      if (b) acciones[Number(b.dataset.i)].alTocar(m);
    });
    if (alAbrir) alAbrir(fondo.querySelector('.modal'), m);
    const foco = fondo.querySelector('input, select, textarea');
    if (foco) foco.focus();
    return m;
  };

  /** Pregunta sí o no. Devuelve una promesa con true o false. */
  C.confirmar = function ({ titulo, texto, si, no, peligro }) {
    return new Promise((resolver) => {
      let respondio = false;
      const m = C.modal({
        titulo,
        cuerpo: `<p>${C.esc(texto)}</p>`,
        acciones: [
          { texto: no || 'Volver', clase: 'btn-2', alTocar: (x) => { respondio = true; x.cerrar(); resolver(false); } },
          { texto: si || 'Sí', clase: peligro ? 'btn-peligro' : 'btn-1', alTocar: (x) => { respondio = true; x.cerrar(); resolver(true); } },
        ],
      });
      const cerrar = m.cerrar;
      m.cerrar = () => { cerrar(); if (!respondio) resolver(false); };
    });
  };

  C.avisar = function (texto) {
    const t = document.createElement('div');
    t.className = 'aviso-flotante';
    t.setAttribute('role', 'status');
    t.innerHTML = `${C.icono('circle-check')}<span>${C.esc(texto)}</span>`;
    document.querySelector('#capas').appendChild(t);
    setTimeout(() => t.remove(), 2600);
  };

  /** Una pantalla o lista vacía, que explica qué hacer (EX-14). */
  C.vacio = function ({ icono, titulo, texto, accion }) {
    return `<div class="vacio">${C.icono(icono || 'info')}<h2>${C.esc(titulo)}</h2>${texto ? `<p>${C.esc(texto)}</p>` : ''}${accion ? `<a class="btn btn-2" href="${accion.ruta}">${C.esc(accion.texto)}</a>` : ''}</div>`;
  };

  /** Una cifra con su etiqueta (EX-21: una sola cifra por tarjeta). */
  C.cifra = function ({ etiqueta, valor, nota, grande }) {
    return `<div class="cifra ${grande ? 'cifra--grande' : ''}"><span class="cifra__etiqueta">${C.esc(etiqueta)}</span><span class="cifra__valor">${valor}</span>${nota ? `<span class="cifra__nota">${nota}</span>` : ''}</div>`;
  };

  /** La marca de lo que la maqueta decidió sin requerimiento. */
  C.propuesta = function (texto) {
    return `<span class="propuesta" title="${C.esc(texto || 'Lo decidió la maqueta: está en «Lo que queda por decidir» de PLAN.md')}">Propuesta</span>`;
  };

  // ---------- Formato ----------

  C.soles = function (centimos) {
    const n = Math.round(Number(centimos) || 0);
    const signo = n < 0 ? '−' : '';
    const abs = Math.abs(n);
    const enteros = Math.floor(abs / 100).toLocaleString('en-US');
    return `${signo}S/ ${enteros}.${String(abs % 100).padStart(2, '0')}`;
  };
  /** «12.5», «12,50» o «S/ 12» a céntimos. Lo que no es un monto da null. */
  C.aCentimos = function (texto) {
    const limpio = String(texto == null ? '' : texto).replace(/s\/|\s/gi, '').replace(',', '.');
    if (!/^\d+(\.\d{0,2})?$/.test(limpio)) return null;
    const [e, d = ''] = limpio.split('.');
    return Number(e) * 100 + Number(d.padEnd(2, '0'));
  };
  const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
  C.fecha = function (ms) {
    const d = new Date(ms);
    return `${d.getDate()}-${MESES[d.getMonth()]}-${d.getFullYear()}`;
  };
  C.hora = function (ms) {
    const d = new Date(ms);
    let h = d.getHours();
    const am = h < 12;
    h = h % 12 || 12;
    return `${h}:${String(d.getMinutes()).padStart(2, '0')} ${am ? 'a. m.' : 'p. m.'}`;
  };
  /** «Hoy», «Ayer» o «lun 7-dic». */
  C.dia = function (ms) {
    const d = new Date(ms);
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    const cero = new Date(d);
    cero.setHours(0, 0, 0, 0);
    const dif = Math.round((hoy - cero) / 86400000);
    if (dif === 0) return 'Hoy';
    if (dif === 1) return 'Ayer';
    return `${DIAS[d.getDay()]} ${d.getDate()}-${MESES[d.getMonth()]}`;
  };
  C.inicioDelDia = function (ms) {
    const d = new Date(ms);
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  };
  C.esc = function (texto) {
    return String(texto == null ? '' : texto).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  };

  // ---------- Arranque y franja de la maqueta ----------

  C.arrancar = function () {
    cargar();
    const n = C.negocio();
    document.querySelector('#app').innerHTML = `
      <aside class="lateral">
        <div class="lateral__negocio"><img class="logo-claro" src="../../marca/logo/coddvisor-isotipo.svg" alt=""><img class="logo-oscuro" src="../../marca/logo/coddvisor-isotipo-fondo-oscuro.svg" alt=""><div><strong>${C.esc(n.nombre)}</strong><span>Plan ${C.esc(n.planNombre)}, ${C.esc(n.regimenNombre)}</span></div></div>
        <nav class="lateral__menu" aria-label="Menú"></nav>
      </aside>
      <main class="contenido" tabindex="-1"></main>
      <nav class="barra" aria-label="Menú"></nav>`;
    window.addEventListener('hashchange', pintar);

    const prueba = document.querySelector('.prueba');
    const html = document.documentElement;
    const tema = prueba.querySelector('[data-accion="tema"]');
    const pintarTema = () => {
      const oscuro = html.dataset.tema === 'oscuro';
      tema.innerHTML = C.icono(oscuro ? 'sun' : 'moon');
      tema.setAttribute('aria-label', oscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro');
    };
    html.dataset.tema = almacen.getItem(`${LLAVE}-tema`) || 'claro';
    pintarTema();
    tema.onclick = () => {
      html.dataset.tema = html.dataset.tema === 'oscuro' ? 'claro' : 'oscuro';
      almacen.setItem(`${LLAVE}-tema`, html.dataset.tema);
      pintarTema();
    };
    const vista = (celular) => {
      document.body.classList.toggle('ver-celular', celular);
      prueba.querySelector('[data-accion="ver-compu"]').setAttribute('aria-pressed', String(!celular));
      prueba.querySelector('[data-accion="ver-celular"]').setAttribute('aria-pressed', String(celular));
      almacen.setItem(`${LLAVE}-vista`, celular ? 'celular' : 'compu');
    };
    vista(almacen.getItem(`${LLAVE}-vista`) === 'celular');
    prueba.querySelector('[data-accion="ver-compu"]').onclick = () => vista(false);
    prueba.querySelector('[data-accion="ver-celular"]').onclick = () => vista(true);
    prueba.querySelector('[data-accion="reiniciar"]').onclick = async () => {
      if (await C.confirmar({ titulo: 'Empezar de cero', texto: 'Vuelven los datos de ejemplo y se pierde lo que cambió en este navegador.', si: 'Empezar de cero' })) {
        almacen.removeItem(LLAVE);
        cargar();
        pintar();
        C.avisar('Volvieron los datos de ejemplo');
      }
    };
    pintar();
  };

  window.C = C;
})();

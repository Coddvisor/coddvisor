/* Prototipo de Gastos y compras (Básico sin RUC).
   Se ve como la maqueta del Básico (https://claude.ai/artifact/NHjbSFvSf84rQR4mbxE8RC#gastos) y usa sus mismas piezas
   (estilo.css). Sirve para decidir dos cosas mirándolas, con la franja de arriba:
   - la Estructura de la pantalla: A «Dos acciones», B «Pestañas», C «Como la maqueta»;
   - la forma de Anotar: 1 «Categoría primero», 2 «Monto primero», 3 «Todo a la vista».
   No es el sistema: guarda todo en este navegador (localStorage) y no toca ninguna base. Lo que se construye lo dicen
   arquitectura/funciones/2026-12-11-gastos-y-compras/ (especificación y plan). Los importes van en céntimos enteros. */
(function () {
  'use strict';

  // ---------- Datos de fábrica (en el sistema son datos del país y del rubro, nunca del programa) ----------
  const D = {
    // El primer rubro es ropa y calzado (brújula, sección 1; 07-primer-alcance.md)
    negocio: { nombre: 'Tienda Mery', plan: 'Plan Básico, Ropa y calzado' },
    personas: { duena: 'Mery', ayudante: 'Rosa' },
    tipos: {
      gasto: { nombre: 'Gasto', plural: 'Gastos', icono: 'tag', tono: 'sale', bajada: 'Gasto del negocio',
        ayuda: 'Pagos para que su tienda funcione: alquiler, luz, agua, bolsas, pasajes, sueldos.' },
      compra: { nombre: 'Compra', plural: 'Compras', icono: 'package', tono: null, bajada: 'Compra de mercadería',
        ayuda: 'Ropa, calzado y accesorios que compra para vender. Se consideran costo recién cuando los vende.' },
    },
    // Las de fábrica del rubro ropa y calzado: las de gasto son las de RF-CAJ-08; las de compra, una propuesta.
    // En el sistema son datos de la plantilla del rubro y del país, nunca del programa.
    categorias: {
      gasto: [
        { nombre: 'Alquiler', icono: 'house' }, { nombre: 'Luz y agua', icono: 'zap' },
        { nombre: 'Internet y teléfono', icono: 'wifi' }, { nombre: 'Pasajes', icono: 'bus' },
        { nombre: 'Bolsas y empaques', icono: 'shopping-bag' }, { nombre: 'Sueldos', icono: 'users' },
        { nombre: 'Otros', icono: 'ellipsis' },
      ],
      compra: [
        { nombre: 'Ropa', icono: 'shirt' }, { nombre: 'Calzado', icono: 'footprints' },
        { nombre: 'Accesorios', icono: 'watch' }, { nombre: 'Otros productos', icono: 'ellipsis' },
      ],
    },
    medios: [
      { id: 'efectivo', nombre: 'Efectivo', caeEn: 'caja' },
      { id: 'yape', nombre: 'Yape', caeEn: 'cuenta' },
      { id: 'plin', nombre: 'Plin', caeEn: 'cuenta' },
    ],
    filasPorPagina: 50,
    menu: [
      { ruta: '#vender', nombre: 'Punto de venta', icono: 'shopping-cart', celular: true },
      { ruta: '#ventas', nombre: 'Historial de ventas', icono: 'receipt', celular: true },
      { ruta: '#mi-negocio', nombre: 'Mi negocio', icono: 'chart', celular: false },
      { ruta: '#gastos', nombre: 'Gastos y compras', icono: 'wallet', celular: true },
      { ruta: '#productos', nombre: 'Productos', icono: 'package', celular: true },
    ],
    estructuras: [['A', 'Dos acciones'], ['B', 'Pestañas'], ['C', 'Un solo botón']],
    formas: [['1', 'Categoría primero'], ['2', 'Monto primero'], ['3', 'Todo a la vista']],
  };
  const CLAVE = 'coddvisor-prototipo-gastos-ropa-v1';
  const CLAVE_VISTA = 'coddvisor-prototipo-gastos-vista-v2';

  // ---------- Utilidades ----------
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const icono = (n) => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${(window.ICONOS || {})[n] || (window.ICONOS || {}).info || ''}</svg>`;
  const mosaico = (ic, tono) => `<span class="icono-mosaico${tono ? ` icono-mosaico--${tono}` : ''}">${icono(ic)}</span>`;
  const nada = () => '<span class="nada" role="img" aria-label="Sin dato">—</span>';
  const soles = (c) => `S/ ${(Math.round(c) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const DIA = 86400000;
  const inicioDia = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const hoy0 = () => inicioDia(Date.now());
  const dd = (n) => String(n).padStart(2, '0');
  const fechaCorta = (t) => { const d = new Date(t); return `${dd(d.getDate())}/${dd(d.getMonth() + 1)}/${d.getFullYear()}`; };
  const dia = (t) => { const k = inicioDia(t); if (k === hoy0()) return 'Hoy'; if (k === hoy0() - DIA) return 'Ayer'; return fechaCorta(t); };
  const hora = (t) => { const d = new Date(t); const h = d.getHours(); return `${h % 12 || 12}:${dd(d.getMinutes())} ${h < 12 ? 'a. m.' : 'p. m.'}`; };
  const isoDia = (t) => { const d = new Date(t); return `${d.getFullYear()}-${dd(d.getMonth() + 1)}-${dd(d.getDate())}`; };
  const mesDe = (t) => isoDia(t).slice(0, 7);
  const nombreMes = (t) => new Date(t).toLocaleString('es-PE', { month: 'long' });
  const uid = () => `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
  // Perdona el formato (EX-13): «35», «35.50», «S/ 35.50», «35,50» y «1,234.50». Devuelve céntimos, o null.
  function aCentimos(texto) {
    let t = String(texto || '').replace(/S\/|\s| /gi, '');
    if (!t) return null;
    if (t.includes(',') && t.includes('.')) t = t.replace(/,/g, '');
    else if (t.includes(',')) t = /^\d{1,3}(,\d{3})+$/.test(t) ? t.replace(/,/g, '') : t.replace(',', '.');
    if (!/^\d+(\.\d{1,2})?$/.test(t)) return null;
    const c = Math.round(Number(t) * 100);
    return c > 0 ? c : null;
  }
  const comparable = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
  // Las de fábrica, después las que añadió el negocio y «Otros» siempre al final (RF-CAJ-08, RNF-CFG-01)
  function cats(tipo) {
    const base = D.categorias[tipo];
    const propias = ((datos && datos.propias && datos.propias[tipo]) || []).map((nombre) => ({ nombre, icono: 'tag', propia: true }));
    return base.filter((c) => !/^Otros/.test(c.nombre)).concat(propias, base.filter((c) => /^Otros/.test(c.nombre)));
  }
  const categoria = (tipo, nombre) => cats(tipo).find((c) => c.nombre === nombre) || { nombre, icono: 'tag' };
  const medio = (id) => D.medios.find((m) => m.id === id) || { id, nombre: id, caeEn: 'cuenta' };
  const iconoMedio = (id) => (medio(id).caeEn === 'caja' ? 'banknote' : 'smartphone');

  // ---------- Estado (en este navegador) ----------
  let datos = leer(CLAVE) || ejemplo();
  datos.propias = datos.propias || { gasto: [], compra: [] };
  const vista = Object.assign({ estructura: 'A', forma: '3', rol: 'duena', tema: 'claro', ver: 'compu', periodo: 'mes', tipo: 'todos', pestana: 'todos', pagina: 1 }, leer(CLAVE_VISTA) || {});
  let consejo = null; // lo que dice el consejero después de guardar
  let resaltar = null; // el id recién guardado
  let borrador = null; // el formulario abierto
  let ultimaRuta = null; // la pantalla dibujada, para saber si se queda la posición
  // Lleva el foco a un campo sin saltar: si no se ve, lo trae a la vista lo justo
  function enfocar(el) { if (!el) return; el.focus({ preventScroll: true }); el.scrollIntoView({ block: 'nearest' }); }
  function leer(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function guardar() {
    try { localStorage.setItem(CLAVE, JSON.stringify(datos)); localStorage.setItem(CLAVE_VISTA, JSON.stringify({ estructura: vista.estructura, forma: vista.forma, rol: vista.rol, tema: vista.tema, ver: vista.ver })); } catch (e) { /* sin espacio: sigue en memoria */ }
  }

  // Datos de ejemplo: 60 días de la Tienda Mery, de ropa y calzado, con un azar de semilla fija.
  function ejemplo() {
    let semilla = 20261211;
    const azar = () => { semilla = (semilla * 1103515245 + 12345) % 2147483648; return semilla / 2147483648; };
    const entre = (a, b) => Math.round((a + azar() * (b - a)) / 10) * 10; // en céntimos, redondeado a 10 céntimos
    const pagos = [];
    const ventasPorDia = {};
    const hoy = hoy0();
    const ahora = Date.now();
    const anota = (t, tipo, cat, monto, medioId, aQuien, detalle, por) => {
      if (t > ahora) return null;
      const p = { id: uid() + pagos.length, tipo, categoria: cat, monto, medio: medioId, aQuien: aQuien || '', detalle: detalle || '', fecha: t, conHora: true, por: por || 'duena', anulado: null, repetido: null, mes: null };
      pagos.push(p);
      return p;
    };
    for (let i = 59; i >= 0; i--) {
      const d0 = hoy - i * DIA;
      const d = new Date(d0);
      const dow = d.getDay();
      if (dow !== 0) ventasPorDia[isoDia(d0)] = entre(30000, 90000);
      const h = (hh, mm) => d0 + (hh * 60 + mm) * 60000;
      if (d.getDate() === 1) anota(h(9, 10), 'gasto', 'Alquiler', 120000, 'yape', 'Dueño del local', `Alquiler del local de ${nombreMes(d0)}`);
      if (d.getDate() === 9) anota(h(11, 20), 'gasto', 'Luz y agua', entre(9000, 14000), 'yape', '', 'Recibos de luz y agua');
      if (d.getDate() === 15 || d.getDate() === 28) anota(h(19, 30), 'gasto', 'Sueldos', 56500, 'efectivo', '', 'Quincena de Rosa');
      if (dow === 0) continue;
      if (dow === 2) {
        anota(h(10, 30), 'compra', 'Ropa', entre(45000, 90000), i % 14 < 7 ? 'yape' : 'plin', 'Proveedor de blusas', 'Blusas y polos, tallas S a L');
        anota(h(9, 15), 'gasto', 'Pasajes', entre(800, 1400), 'efectivo', '', 'Pasaje para traer la mercadería', 'ayudante');
      }
      if (dow === 4 && i % 14 < 7) anota(h(11, 40), 'compra', 'Calzado', entre(60000, 110000), 'yape', 'Proveedor de zapatillas', 'Zapatillas, tallas 36 a 40');
      if (dow === 5 && azar() < 0.5) anota(h(16, 10), 'compra', 'Accesorios', entre(12000, 25000), 'efectivo', 'Proveedor de accesorios', 'Correas y carteras');
      if (azar() < 0.12) anota(h(15, 30), 'gasto', 'Bolsas y empaques', entre(1500, 3500), 'efectivo', 'Proveedor de bolsas', 'Bolsas con asa, un ciento', 'ayudante');
    }
    // Dos anotados dos veces, anulados con su motivo
    [pagos.find((p) => p.tipo === 'compra' && p.fecha < hoy - 3 * DIA), pagos.find((p) => p.categoria === 'Bolsas y empaques')].filter(Boolean).forEach((orig) => {
      const copia = Object.assign({}, orig, { id: uid() + 'c', fecha: orig.fecha + 120000 });
      copia.anulado = { fecha: copia.fecha + 540000, motivo: 'Lo anoté dos veces', por: 'duena' };
      pagos.push(copia);
    });
    // Lo que se repite: el alquiler el día 1 y el internet hoy, para ver el recordatorio
    const mes = mesDe(hoy);
    const repetidos = [
      { id: 'r-alquiler', categoria: 'Alquiler', monto: 120000, medio: 'yape', dia: 1, aQuien: 'Dueño del local', detalle: 'Alquiler del local', desde: mes, activo: true },
      { id: 'r-internet', categoria: 'Internet y teléfono', monto: 7990, medio: 'yape', dia: new Date(hoy).getDate(), aQuien: '', detalle: 'Internet y celular', desde: mes, activo: true },
    ];
    const decisiones = [];
    const alq = pagos.find((p) => p.categoria === 'Alquiler' && mesDe(p.fecha) === mes);
    if (alq && new Date(hoy).getDate() !== 1) { alq.repetido = 'r-alquiler'; alq.mes = mes; decisiones.push({ repetido: 'r-alquiler', mes, decision: 'pagado', pago: alq.id }); }
    pagos.sort((a, b) => b.fecha - a.fecha);
    return { pagos, ventasPorDia, repetidos, decisiones, propias: { gasto: [], compra: [] } };
  }

  // ---------- Reglas (en el sistema van en modulos/tesoreria/dominio) ----------
  const puede = {
    anotarCompra: () => vista.rol === 'duena',
    anular: () => vista.rol === 'duena',
    verTodo: () => vista.rol === 'duena',
    verQueda: () => vista.rol === 'duena', // ver costo y ganancia (RF-NEG-05)
    repetidos: () => vista.rol === 'duena',
  };
  function rango(periodo) {
    const h = hoy0();
    const d = new Date(h);
    if (periodo === 'hoy') return [h, h + DIA];
    if (periodo === 'semana') { const lunes = h - ((d.getDay() + 6) % 7) * DIA; return [lunes, h + DIA]; }
    if (periodo === 'mes') return [new Date(d.getFullYear(), d.getMonth(), 1).getTime(), h + DIA];
    return [-Infinity, Infinity];
  }
  const frase = { hoy: ['hoy', 'de hoy'], semana: ['esta semana', 'de esta semana'], mes: ['este mes', 'de este mes'], todo: [null, null] };
  const visibles = () => datos.pagos.filter((p) => puede.verTodo() || p.por === vista.rol);
  function delPeriodo(tipo) {
    const [a, b] = rango(vista.periodo);
    return visibles().filter((p) => p.fecha >= a && p.fecha < b && (tipo === 'todos' || p.tipo === tipo)).sort((x, y) => y.fecha - x.fecha);
  }
  const vigentes = (lista) => lista.filter((p) => !p.anulado);
  const suma = (lista) => lista.reduce((s, p) => s + p.monto, 0);
  function delMes() {
    const [a, b] = rango('mes');
    const ventas = Object.entries(datos.ventasPorDia).filter(([k]) => k.slice(0, 7) === mesDe(Date.now())).reduce((s, [, v]) => s + v, 0);
    const pagosMes = vigentes(datos.pagos.filter((p) => p.fecha >= a && p.fecha < b));
    return { ventas, gastado: suma(pagosMes.filter((p) => p.tipo === 'gasto')), comprado: suma(pagosMes.filter((p) => p.tipo === 'compra')) };
  }
  // Los recordatorios: cada mes desde que empezó, si su día ya llegó y no tiene decisión. El 31 en un mes de 30, el 30.
  function recordatorios() {
    if (!puede.repetidos()) return [];
    const lista = [];
    const hoy = new Date(hoy0());
    datos.repetidos.filter((r) => r.activo).forEach((r) => {
      const [ay, am] = r.desde.split('-').map(Number);
      for (let y = ay, m = am - 1; y < hoy.getFullYear() || (y === hoy.getFullYear() && m <= hoy.getMonth()); m === 11 ? (y++, m = 0) : m++) {
        const ultimo = new Date(y, m + 1, 0).getDate();
        const diaMes = Math.min(r.dia, ultimo);
        const cuando = new Date(y, m, diaMes).getTime();
        const mes = `${y}-${dd(m + 1)}`;
        if (cuando > hoy.getTime()) continue;
        if (datos.decisiones.some((x) => x.repetido === r.id && x.mes === mes && !(x.decision === 'pagado' && pagoAnulado(x.pago)))) continue;
        lista.push({ r, mes, cuando });
      }
    });
    return lista.sort((a, b) => a.cuando - b.cuando);
  }
  const pagoAnulado = (id) => { const p = datos.pagos.find((x) => x.id === id); return !p || Boolean(p.anulado); };

  // ---------- Piezas ----------
  function pildoras(nombre, opciones, elegida, etiqueta) {
    return `<div class="pildoras" role="radiogroup" aria-label="${esc(etiqueta)}" style="--cuantas:${opciones.length}"><span class="pildoras__marca" aria-hidden="true"></span>${opciones.map(([v, t, ic]) => `<label class="pildora"><input type="radio" name="${esc(nombre)}" value="${esc(v)}"${v === elegida ? ' checked' : ''}><span>${ic ? icono(ic) : ''}${esc(t)}</span></label>`).join('')}</div>`;
  }
  function cifra(etiqueta, valor, nota) {
    return `<div class="tarjeta"><div class="cifra"><span class="cifra__etiqueta">${esc(etiqueta)}</span><span class="cifra__valor">${valor}</span>${nota ? `<span class="cifra__nota">${esc(nota)}</span>` : ''}</div></div>`;
  }
  const cuenta = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
  function vacio(ic, titulo, texto, accion) {
    return `<div class="tarjeta"><div class="vacio">${icono(ic)}<h2>${esc(titulo)}</h2><p>${esc(texto)}</p>${accion || ''}</div></div>`;
  }
  function avisoFlotante(texto, ic) {
    document.querySelectorAll('.aviso-flotante').forEach((x) => x.remove());
    const el = document.createElement('div');
    el.className = 'aviso-flotante';
    el.setAttribute('role', 'status');
    el.innerHTML = `${icono(ic || 'circle-check')}<span>${esc(texto)}</span>`;
    document.getElementById('capas').appendChild(el);
    setTimeout(() => el.remove(), 2600);
  }

  // ---------- El marco ----------
  function marco(contenido) {
    const actual = location.hash.split('/')[0] || '#gastos';
    const item = (m, clase) => `<a class="${clase}" href="${m.ruta}"${m.ruta === actual ? ' aria-current="page"' : ''}>${icono(m.icono)}<span>${esc(m.nombre)}</span></a>`;
    const abajo = D.menu.filter((m) => m.celular);
    return `<aside class="lateral" aria-label="Menú">
        <div class="lateral__negocio">${mosaico('store')}<div><strong>${esc(D.negocio.nombre)}</strong><span>${esc(D.negocio.plan)}</span></div></div>
        <nav class="lateral__menu"><div class="lateral__grupo">${D.menu.map((m) => item(m, 'lateral__item')).join('')}</div></nav>
      </aside>
      <main class="contenido" id="contenido">${contenido}</main>
      <nav class="barra" aria-label="Menú">${abajo.map((m) => item(m, 'barra__item')).join('')}<a class="barra__item" href="#mi-negocio">${icono('menu')}<span>Más</span></a></nav>`;
  }

  // ---------- La lista ----------
  function consejero() {
    if (!consejo) return '';
    const c = consejo;
    const cat = categoria(c.tipo, c.categoria);
    let cuerpo = '';
    if (c.tipo === 'gasto' && puede.verQueda()) {
      const m = delMes();
      const queda = m.ventas - m.gastado;
      cuerpo = `<div class="desglose gx-consejo__desglose">
          <div class="desglose__fila"><span>Ventas del mes</span><span class="monto">${soles(m.ventas)}</span></div>
          <div class="desglose__fila"><span>Gastos del mes</span><span class="monto">${soles(m.gastado)}</span></div>
          <div class="desglose__fila desglose__fila--total"><span>${queda >= 0 ? 'Le queda en el mes' : 'Le falta en el mes'}</span><span class="monto">${soles(Math.abs(queda))}</span></div>
        </div>
        <p class="texto-suave">Este cálculo aún no descuenta el costo de la mercadería vendida. Para conocer su ganancia, registre el costo de sus productos.</p>`;
    } else if (c.tipo === 'compra') {
      const m = delMes();
      cuerpo = `<p>Las compras no reducen lo que le queda del mes: se consideran costo cuando se vende la mercadería. Compras del mes: <strong class="monto">${soles(m.comprado)}</strong>.</p>`;
    }
    return `<section class="tarjeta gx-consejo" aria-label="Lo que se anotó">
        <div class="gx-consejo__cabeza">${mosaico('circle-check', 'entra')}<h2>${c.tipo === 'compra' ? 'Compra registrada' : 'Gasto registrado'}: ${esc(cat.nombre)}, ${soles(c.monto)}</h2>
        <button type="button" class="btn-ico" data-accion="cerrar-consejo" aria-label="Cerrar">${icono('x')}</button></div>
        ${cuerpo}
      </section>`;
  }
  function tarjetaRecordatorios() {
    const lista = recordatorios();
    if (!lista.length) return '';
    return `<section class="tarjeta gx-recordatorios" aria-label="Lo que le toca pagar">
        <div class="tarjeta__cabeza"><h2>${icono('repeat')} Pagos pendientes</h2><a class="enlace-suelto" href="#gastos/repetidos">Pagos mensuales</a></div>
        ${lista.map(({ r, mes, cuando }) => {
          const cat = categoria('gasto', r.categoria);
          const cuandoTxt = inicioDia(cuando) === hoy0() ? 'Vence hoy' : `Venció el ${fechaCorta(cuando)}`;
          return `<div class="gx-pendiente">
            <div class="gx-pendiente__texto">${mosaico(cat.icono, 'sale')}<div><strong>${esc(r.detalle || cat.nombre)}, ${soles(r.monto)}</strong><span>${esc(cuandoTxt)}. Medio de pago habitual: ${esc(medio(r.medio).nombre)}.</span></div></div>
            <div class="gx-pendiente__acciones">
              <button type="button" class="btn btn-2 btn-chico" data-accion="ya-pague" data-r="${r.id}" data-mes="${mes}">${icono('check')}Registrar pago</button>
              <button type="button" class="btn btn-2 btn-chico" data-accion="otra-cifra" data-r="${r.id}" data-mes="${mes}">Registrar otro monto</button>
              <button type="button" class="btn btn-2 btn-chico" data-accion="no-pague" data-r="${r.id}" data-mes="${mes}">Omitir este mes</button>
            </div></div>`;
        }).join('')}
      </section>`;
  }
  function tablaPagos(lista, tipoNombre) {
    if (!lista.length) return '';
    const pag = paginar(lista.length);
    const filas = lista.slice(pag.desde, pag.hasta).map((p) => {
      const t = D.tipos[p.tipo];
      const cat = categoria(p.tipo, p.categoria);
      const abajo = p.anulado ? `<span class="insignia insignia--anulada">${icono('ban')}Anulado</span>` : `<span>${esc(p.otro || p.detalle || t.nombre)}</span>`;
      return `<tr class="clic${p.anulado ? ' fila--apagada' : ''}${p.id === resaltar ? ' fila--nueva' : ''}" data-ruta="#gastos/${p.id}">
        <td><span class="con-icono con-icono--mosaico">${mosaico(cat.icono, p.anulado ? null : t.tono)}<span class="doble"><a class="fila-enlace" href="#gastos/${p.id}">${esc(p.categoria)}</a>${abajo}</span></span></td>
        <td><span class="doble">${esc(dia(p.fecha))}${p.conHora ? `<span>${esc(hora(p.fecha))}</span>` : ''}</span></td>
        <td>${p.aQuien ? esc(p.aQuien) : nada()}</td>
        <td><span class="con-icono">${icono(iconoMedio(p.medio))}${esc(medio(p.medio).nombre)}</span></td>
        <td class="der">${soles(p.monto)}</td></tr>`;
    }).join('');
    return `<div class="tabla-caja"><div class="tabla-scroll"><table class="tabla" aria-label="${esc(tipoNombre)}"><thead><tr><th scope="col">Concepto</th><th scope="col">Fecha</th><th scope="col">Proveedor</th><th scope="col">Medio de pago</th><th scope="col" class="der">Monto</th></tr></thead><tbody>${filas}</tbody></table></div>${pag.html}</div>`;
    function paginar(n) {
      const por = D.filasPorPagina;
      const paginas = Math.max(1, Math.ceil(n / por));
      const actual = Math.min(Math.max(1, vista.pagina), paginas);
      const desde = (actual - 1) * por;
      const hasta = Math.min(n, desde + por);
      if (paginas === 1) return { desde, hasta, html: '' };
      return { desde, hasta, html: `<nav class="paginas" aria-label="Páginas"><span class="paginas__cuantas">${desde + 1} a ${hasta} de ${n} pagos</span><span class="paginas__botones"><button type="button" class="btn btn-2" data-pagina="${actual - 1}"${actual === 1 ? ' disabled' : ''}>${icono('chevron-left')}Anterior</button><button type="button" class="btn btn-2" data-pagina="${actual + 1}"${actual === paginas ? ' disabled' : ''}>Siguiente${icono('chevron-right')}</button></span></nav>` };
    }
  }
  const periodos = () => pildoras('periodo', [['hoy', 'Hoy'], ['semana', 'Semana'], ['mes', 'Mes'], ['todo', 'Todo']], vista.periodo, 'Cuándo');
  function cifrasDe(tipo) {
    const lista = delPeriodo('todos');
    const vig = vigentes(lista);
    const anulados = lista.length - vig.length;
    const f = frase[vista.periodo][0];
    const total = suma(vig);
    const nota = vig.length ? `${cuenta(vig.length, 'pago', 'pagos')}${anulados ? `, sin contar ${cuenta(anulados, 'anulado', 'anulados')}` : ''}.` : anulados ? `Sin contar ${cuenta(anulados, 'anulado', 'anulados')}.` : '';
    const com = vig.filter((p) => p.tipo === 'compra');
    const gas = vig.filter((p) => p.tipo === 'gasto');
    if (tipo === 'gasto' || tipo === 'compra') {
      const l = tipo === 'gasto' ? gas : com;
      return `<div class="cifras">${cifra(`Total de ${tipo === 'gasto' ? 'gastos' : 'compras'}${f ? ` ${f}` : ''}`, l.length ? soles(suma(l)) : nada(), l.length ? `${cuenta(l.length, D.tipos[tipo].nombre.toLowerCase(), D.tipos[tipo].plural.toLowerCase())}.` : '')}</div>`;
    }
    return `<div class="cifras">${cifra(`Total pagado${f ? ` ${f}` : ''}`, vig.length ? soles(total) : nada(), nota)}${cifra('Compras', com.length ? soles(suma(com)) : nada(), com.length ? `${cuenta(com.length, 'compra', 'compras')}.` : '')}${cifra('Gastos', gas.length ? soles(suma(gas)) : nada(), gas.length ? `${cuenta(gas.length, 'gasto', 'gastos')}.` : '')}</div>`;
  }
  function seccionTabla(tipo, conTipos) {
    const lista = delPeriodo(tipo);
    const plural = tipo === 'todos' ? 'pagos' : D.tipos[tipo].plural.toLowerCase();
    const f = frase[vista.periodo][1];
    const titulo = f ? `${plural.charAt(0).toUpperCase()}${plural.slice(1)} ${f}` : `Todos sus ${plural}`;
    const tipos = conTipos ? pildoras('tipo', [['todos', 'Todos'], ['gasto', 'Gastos']].concat(puede.verTodo() ? [['compra', 'Compras']] : []), vista.tipo, 'Tipo de pago') : '';
    const cuerpo = lista.length ? tablaPagos(lista, 'Gastos y compras') : vacio('shopping-bag', `No hay ${plural} registrados${frase[vista.periodo][0] ? ` ${frase[vista.periodo][0]}` : ''}`, 'Cuando realice un pago para su negocio, regístrelo aquí. Así sabrá cuánto le queda de lo que vende.');
    return `<section class="seccion"><div class="seccion__cabeza"><h2>${esc(titulo)}</h2>${tipos}</div>${cuerpo}</section>`;
  }
  function pantallaLista() {
    const titulo = vista.rol === 'duena' ? 'Gastos y compras' : 'Sus gastos';
    const sub = vista.rol === 'duena' ? 'Los pagos de su negocio' : 'Los gastos que usted registró';
    const sinNada = !visibles().length;
    const botonGasto = (clase) => `<a class="btn ${clase}" href="#gastos/nuevo/gasto">${icono('plus')}Registrar gasto</a>`;
    const botonCompra = (clase) => `<a class="btn ${clase}" href="#gastos/nuevo/compra">${icono('package')}Registrar compra</a>`;
    const ensena = vacio('shopping-bag', 'Aún no hay pagos registrados', 'Registre aquí los pagos de su negocio: servicios, alquiler, insumos y la mercadería que compra para vender. Así sabrá cuánto le queda de lo que vende.', vista.estructura === 'C' ? '' : `<div class="cabeza__acciones">${botonGasto('btn-1')}${puede.anotarCompra() ? botonCompra('btn-2') : ''}</div>`);
    if (vista.estructura === 'B') return pantallaPestanas(titulo, sub, sinNada, botonGasto, botonCompra);
    let acciones;
    if (vista.estructura === 'A') {
      acciones = `<div class="gx-dos">
          <div class="gx-dos__una">${botonGasto('btn-1')}<span>${esc(D.tipos.gasto.ayuda)}</span></div>
          ${puede.anotarCompra() ? `<div class="gx-dos__una">${botonCompra('btn-2')}<span>${esc(D.tipos.compra.ayuda)}</span></div>` : ''}
        </div>`;
    } else {
      acciones = `<div class="cabeza__acciones"><a class="btn btn-1" href="#gastos/nuevo">${icono('plus')}${puede.anotarCompra() ? 'Registrar gasto o compra' : 'Registrar gasto'}</a></div>`;
    }
    const cabeza = `<div class="cabeza"><div class="cabeza__titulo"><h1>${esc(titulo)}</h1><p class="cabeza__sub">${esc(sub)}</p></div>${vista.estructura === 'C' ? acciones : ''}</div>${vista.estructura === 'A' ? acciones : ''}`;
    if (sinNada) return `<div class="pagina" data-gastos>${cabeza}${consejero()}${tarjetaRecordatorios()}${ensena}</div>`;
    return `<div class="pagina" data-gastos>${cabeza}${consejero()}${tarjetaRecordatorios()}
        <div class="periodo">${periodos()}</div>${cifrasDe('todos')}${seccionTabla(vista.tipo, true)}</div>`;
  }
  function pantallaPestanas(titulo, sub, sinNada, botonGasto, botonCompra) {
    // Gastos y compras van juntos: la primera pestaña, «Todo», los muestra en una sola lista
    const tabs = [['todos', 'Todo'], ['gasto', 'Gastos']].concat(puede.anotarCompra() ? [['compra', 'Compras']] : []).concat(puede.repetidos() ? [['repetidos', 'Mensuales']] : []);
    if (!tabs.some(([v]) => v === vista.pestana)) vista.pestana = 'todos';
    const pend = recordatorios().length;
    const barra = `<div class="pestanas gx-pestanas" role="tablist">${tabs.map(([v, t]) => `<button type="button" role="tab" data-pestana="${v}" aria-selected="${v === vista.pestana}">${esc(t)}${v === 'repetidos' && pend ? ` <span class="gx-cuenta">${pend}</span>` : ''}</button>`).join('')}</div>`;
    let cuerpo;
    if (vista.pestana === 'repetidos') cuerpo = `${tarjetaRecordatorios() || '<p class="texto-suave">No tiene pagos pendientes.</p>'}${listaRepetidos()}`;
    else if (vista.pestana === 'todos') {
      cuerpo = `<div class="gx-dos"><div class="gx-dos__una">${botonGasto('btn-1')}<span>${esc(D.tipos.gasto.ayuda)}</span></div>${puede.anotarCompra() ? `<div class="gx-dos__una">${botonCompra('btn-2')}<span>${esc(D.tipos.compra.ayuda)}</span></div>` : ''}</div>
        ${pend ? `<a class="aviso" href="#" data-pestana-ir="repetidos">${icono('repeat')}<span>Tiene ${cuenta(pend, 'pago pendiente', 'pagos pendientes')}. <u>Ver</u></span></a>` : ''}
        ${sinNada ? vacio('shopping-bag', 'Aún no hay pagos registrados', 'Registre aquí los pagos de su negocio y la mercadería que compra para vender. Así sabrá cuánto le queda de lo que vende.') : `<div class="periodo">${periodos()}</div>${cifrasDe('todos')}${seccionTabla('todos', false)}`}`;
    } else {
      const t = vista.pestana;
      const lista = delPeriodo(t);
      const boton = t === 'gasto' ? botonGasto('btn-1') : botonCompra('btn-1');
      cuerpo = `<div class="gx-dos"><div class="gx-dos__una">${boton}<span>${esc(D.tipos[t].ayuda)}</span></div></div>
        ${t === 'gasto' && pend ? `<a class="aviso" href="#" data-pestana-ir="repetidos">${icono('repeat')}<span>Tiene ${cuenta(pend, 'pago pendiente', 'pagos pendientes')}. <u>Ver</u></span></a>` : ''}
        ${sinNada ? '' : `<div class="periodo">${periodos()}</div>${cifrasDe(t)}`}
        ${lista.length ? seccionTabla(t, false) : vacio(D.tipos[t].icono, `No hay ${D.tipos[t].plural.toLowerCase()} registrados${frase[vista.periodo][0] ? ` ${frase[vista.periodo][0]}` : ''}`, D.tipos[t].ayuda)}`;
    }
    return `<div class="pagina" data-gastos><div class="cabeza"><div class="cabeza__titulo"><h1>${esc(titulo)}</h1><p class="cabeza__sub">${esc(sub)}</p></div></div>${consejero()}${barra}${cuerpo}</div>`;
  }
  function listaRepetidos() {
    const lista = datos.repetidos.filter((r) => r.activo);
    if (!lista.length) return vacio('repeat', 'No tiene pagos mensuales', 'Al registrar un gasto como el alquiler, marque «Pago mensual» y se lo recordaremos el día de pago.');
    return `<section class="seccion"><div class="seccion__cabeza"><h2>Pagos mensuales</h2></div><div class="tarjeta tarjeta--plana"><div class="lista">${lista.map((r) => {
      const cat = categoria('gasto', r.categoria);
      return `<div class="fila">${mosaico(cat.icono, 'sale')}<div class="fila__texto"><strong>${esc(r.detalle || cat.nombre)}</strong><span>Día ${r.dia} de cada mes. Medio de pago: ${esc(medio(r.medio).nombre)}</span></div><div class="fila__fin"><span class="monto">${soles(r.monto)}</span><button type="button" class="btn btn-2 btn-chico" data-accion="quitar-repetido" data-r="${r.id}">Quitar</button></div></div>`;
    }).join('')}</div></div></section>`;
  }
  function pantallaRepetidos() {
    return `<div class="pagina pagina--angosta" data-gastos><a class="volver" href="#gastos">${icono('arrow-left')}Gastos y compras</a>
      <div class="cabeza"><div class="cabeza__titulo"><h1>Pagos mensuales</h1><p class="cabeza__sub">Se los recordamos el día de pago. Ninguno se registra sin su confirmación.</p></div></div>
      ${tarjetaRecordatorios()}${listaRepetidos()}</div>`;
  }

  // ---------- Anotar ----------
  function nuevoBorrador(tipo, extra) {
    return Object.assign({ tipo: tipo || 'gasto', monto: '', categoria: '', otro: '', aQuien: '', detalle: '', fecha: isoDia(Date.now()), medio: 'efectivo', repite: false, paso: 1, mas: false, error: null, campo: null, op: uid(), del: null }, extra || {});
  }
  function pantallaAnotar(tipoRuta) {
    const tipoPedido = tipoRuta === 'compra' && puede.anotarCompra() ? 'compra' : 'gasto';
    if (!borrador) borrador = nuevoBorrador(tipoPedido, { ruta: location.hash });
    else if (borrador.ruta !== location.hash) {
      // Cambió entre gasto y compra: se queda lo escrito y se quita la categoría que no es del otro tipo
      borrador.ruta = location.hash; borrador.tipo = tipoPedido; borrador.error = null;
      if (!cats(tipoPedido).some((c) => c.nombre === borrador.categoria)) borrador.categoria = '';
      if (tipoPedido === 'compra') borrador.repite = false;
    }
    const b = borrador;
    const t = D.tipos[b.tipo];
    const general = false; // FE, 11-dic-2026: mezclar las dos listas confunde; se elige con las pestañas Gasto y Compra
    const conPestanas = puede.anotarCompra();
    const titulo = vista.estructura === 'C' && conPestanas ? 'Registrar gasto o compra' : b.tipo === 'compra' ? 'Registrar compra' : 'Registrar gasto';
    const err = (campo) => (b.error && b.campo === campo ? `<p class="campo__error" id="err-${campo}">${esc(b.error)}</p>` : '');
    const mal = (campo) => (b.error && b.campo === campo ? ' aria-invalid="true" aria-describedby="err-' + campo + '"' : '');
    // FE, 11-dic-2026: «Gasto» y «Compra» se ven grandes y reemplazan al título; cada tarjeta trae su línea que explica
    // FE, 11-dic-2026: «Gasto» y «Compra» en lugar del título, ni chicos ni llamativos: un selector de dos opciones a
    // todo el ancho, como «Medio de pago», con su ícono, y debajo la línea del tipo elegido
    const tiposGrandes = conPestanas
      ? `<div class="gx-tipo-pildoras">${pildoras('tipo-pago', [['gasto', 'Gasto', 'tag'], ['compra', 'Compra', 'package']], b.tipo, 'Tipo de pago')}</div><p class="campo__ayuda gx-linea">${icono('info')}<span>${esc(t.ayuda)}</span></p>`
      : '';
    const queTipo = conPestanas ? '' : `<p class="campo__ayuda gx-linea">${icono('info')}<span>${esc(t.ayuda)}</span></p>`;
    const grupos = general ? ['gasto', 'compra'] : [b.tipo];
    const elegida = (tipo, c) => b.tipo === tipo && c.nombre === b.categoria;
    const titGrupo = { gasto: 'Gasto del negocio', compra: 'Mercadería para vender' };
    // «Añadir categoría», el último cuadro (FE, 11-dic-2026: se queda, junto con «Otros», que también lleva a escribir)
    const anadir = puede.repetidos() ? `<button type="button" class="gx-tile gx-tile--anadir" data-accion="anadir-categoria" aria-expanded="${Boolean(b.anadiendo)}">${icono('plus')}<span>Añadir categoría</span></button>` : '';
    const campoNueva = b.anadiendo ? `<div class="gx-nueva"><div class="campo"><label for="nueva-cat">Nueva categoría de ${b.tipo === 'compra' ? 'compra' : 'gasto'}</label><input id="nueva-cat" autocomplete="off" placeholder="${b.tipo === 'compra' ? 'Por ejemplo: Ropa de niños' : 'Por ejemplo: Publicidad'}" value="${esc(b.nueva || '')}"${b.errorNueva ? ' aria-invalid="true" aria-describedby="err-nueva"' : ''}>${b.errorNueva ? `<p class="campo__error" id="err-nueva">${esc(b.errorNueva)}</p>` : ''}</div><div class="gx-nueva__acciones"><button type="button" class="btn btn-2" data-accion="guardar-categoria">Añadir</button><button type="button" class="btn btn-2" data-accion="cancelar-categoria">Cancelar</button></div></div>` : '';
    const tiles = grupos.map((tipo) => `${general ? `<div class="gx-grupo"><strong>${esc(titGrupo[tipo])}</strong><span>${esc(D.tipos[tipo].ayuda)}</span></div>` : ''}<div class="gx-tiles" role="radiogroup" aria-label="${esc(general ? titGrupo[tipo] : 'Categoría')}">${cats(tipo).map((c) => `<button type="button" class="gx-tile" role="radio" aria-checked="${elegida(tipo, c)}" data-categoria="${esc(c.nombre)}" data-tipo="${tipo}">${mosaico(c.icono, tipo === 'gasto' ? 'sale' : null)}<span>${esc(c.nombre)}</span></button>`).join('')}${anadir}</div>`).join('') + campoNueva + err('categoria');
    const fichas = grupos.map((tipo) => `${general ? `<div class="gx-grupo"><strong>${esc(titGrupo[tipo])}</strong><span>${esc(D.tipos[tipo].ayuda)}</span></div>` : ''}<div class="fichas" role="group" aria-label="${esc(general ? titGrupo[tipo] : 'Categoría')}">${cats(tipo).map((c) => `<button type="button" class="ficha" aria-pressed="${elegida(tipo, c)}" data-categoria="${esc(c.nombre)}" data-tipo="${tipo}">${esc(c.nombre)}</button>`).join('')}</div>`).join('') + err('categoria');
    const pregunta = general ? 'Tipo de pago y categoría' : 'Categoría';
    const esOtro = /^Otros/.test(b.categoria);
    // Con «Otros», el cursor va directo a escribir. La dueña y el encargado crean ahí la categoría nueva; el ayudante solo
    // especifica cuál
    const creaCategoria = puede.repetidos();
    const campoOtro = !esOtro ? '' : creaCategoria
      ? `<div class="gx-nueva"><div class="campo"><label for="otro">Nombre de la nueva categoría <span class="texto-suave">(opcional)</span></label><input id="otro" value="${esc(b.otro || '')}" placeholder="${b.tipo === 'compra' ? 'Por ejemplo: Ropa de niños' : 'Por ejemplo: Publicidad'}" autocomplete="off"${b.campo === 'otro' && b.error ? ' aria-invalid="true" aria-describedby="err-otro"' : ''}>${err('otro')}</div>
          <label class="casilla"><input type="checkbox" id="guardar-cat"${b.guardarCat === false ? '' : ' checked'}><span>Guardarla para los próximos pagos</span></label></div>`
      : `<div class="campo"><label for="otro">Especifique cuál <span class="texto-suave">(opcional)</span></label><input id="otro" value="${esc(b.otro || '')}" placeholder="${b.tipo === 'compra' ? 'Por ejemplo: medias y ropa interior' : 'Por ejemplo: arreglo del probador'}" autocomplete="off"></div>`;
    const campoMonto = `<div class="campo campo--monto"><label for="monto">Monto</label><input id="monto" name="monto" inputmode="decimal" autocomplete="off" placeholder="0.00" value="${esc(b.monto)}"${mal('monto')}>${err('monto')}</div>`;
    const proveedores = [...new Set(datos.pagos.map((p) => p.aQuien).filter(Boolean))].sort();
    const masCampos = `
      <div class="campo entero"><span class="campo__etiqueta">Medio de pago</span>${pildoras('medio', D.medios.map((m) => [m.id, m.nombre]), b.medio, 'Medio de pago')}${err('medio')}</div>
      <div class="campo"><label for="fecha">Fecha de pago</label><input id="fecha" type="date" max="${isoDia(Date.now())}" value="${esc(b.fecha)}"${mal('fecha')}>${err('fecha')}</div>
      <div class="campo"><label for="aquien">Proveedor <span class="texto-suave">(opcional)</span></label><input id="aquien" list="proveedores" value="${esc(b.aQuien)}" autocomplete="off"><datalist id="proveedores">${proveedores.map((x) => `<option value="${esc(x)}">`).join('')}</datalist></div>
      <div class="campo entero"><label for="detalle">Nota <span class="texto-suave">(opcional)</span></label><input id="detalle" placeholder="${b.tipo === 'compra' ? 'Por ejemplo: 20 blusas talla M' : 'Por ejemplo: recibo de noviembre'}" value="${esc(b.detalle)}"></div>
      ${b.tipo === 'gasto' && puede.repetidos() ? `<label class="casilla entero"><input type="checkbox" id="repite"${b.repite ? ' checked' : ''}><span>Pago mensual: recordármelo el día <span id="dia-repite">${new Date(b.fecha + 'T12:00').getDate() || ''}</span> de cada mes</span></label>` : ''}`;
    const resumen = `<button type="button" class="gx-resumen" data-accion="mas-datos" aria-expanded="${b.mas}">${icono('calendar')}<span>${esc(b.fecha === isoDia(Date.now()) ? 'Hoy' : fechaCorta(new Date(b.fecha + 'T12:00')))}, ${esc(medio(b.medio).nombre)}${b.aQuien ? `, ${esc(b.aQuien)}` : ''}${b.repite ? ', se repite' : ''}</span><span class="gx-resumen__mas">Más datos ${icono(b.mas ? 'chevron-down' : 'chevron-right')}</span></button>
      ${b.mas ? `<div class="formulario gx-mas">${masCampos}</div>` : ''}`;
    let cuerpo;
    if (vista.forma === '1') {
      cuerpo = `<div class="campo"><span class="campo__etiqueta">${esc(pregunta)}</span>${tiles}</div>${campoOtro}${campoMonto}${resumen}`;
    } else if (vista.forma === '2') {
      if (b.paso === 1) {
        const c = aCentimos(b.monto);
        cuerpo = `<div class="gx-teclado-caja"><span class="cifra__etiqueta">Monto</span><output class="gx-pantalla" aria-live="polite">${c ? soles(c) : 'S/ 0.00'}</output>${err('monto')}
          <div class="gx-teclado" role="group" aria-label="Teclado">${['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0'].map((k) => `<button type="button" data-tecla="${k}">${k}</button>`).join('')}<button type="button" data-tecla="borrar" aria-label="Borrar">${icono('delete')}</button></div></div>`;
      } else {
        cuerpo = `<button type="button" class="gx-monto-elegido" data-accion="volver-monto">${esc(soles(aCentimos(b.monto) || 0))}<span>Cambiar</span></button><div class="campo"><span class="campo__etiqueta">${esc(pregunta)}</span>${tiles}</div>${campoOtro}${resumen}`;
      }
    } else {
      cuerpo = `<div class="campo"><span class="campo__etiqueta">${esc(pregunta)}</span>${tiles}</div>${campoOtro}<div class="formulario">${campoMonto.replace('class="campo campo--monto"', 'class="campo campo--monto entero"')}${masCampos}</div>`;
    }
    const boton = vista.forma === '2' && b.paso === 1 ? `<button type="button" class="btn btn-1 btn-ancho" data-accion="siguiente">Siguiente: categoría${icono('chevron-right')}</button>` : `<button type="submit" class="btn btn-1 btn-ancho">Guardar</button>`;
    return `<div class="pagina pagina--angosta" data-gastos><a class="volver" href="#gastos">${icono('arrow-left')}Gastos y compras</a>
      ${conPestanas && !b.del ? `<h1 class="oculto">${esc(titulo)}</h1>${tiposGrandes}` : `<div class="cabeza"><div class="cabeza__titulo"><h1>${esc(b.del ? 'Registrar otro monto' : titulo)}</h1>${b.del ? `<p class="cabeza__sub">${esc(b.detalle || b.categoria)}: corrija el monto que pagó</p>` : ''}</div></div>`}
      <form class="tarjeta gx-form" novalidate data-anotar>${queTipo}${cuerpo}<div class="gastos-pie pie-fijo">${b.error && b.campo === 'general' ? `<p class="campo__error" role="alert">${esc(b.error)}</p>` : ''}${boton}</div></form></div>`;
  }
  function validar(b) {
    const c = aCentimos(b.monto);
    if (!c) return ['monto', 'Ingrese el monto, por ejemplo 35 o 35.50.'];
    if (!b.categoria) return ['categoria', 'Seleccione una categoría.'];
    if (!b.fecha) return ['fecha', 'Seleccione la fecha de pago.'];
    if (b.fecha > isoDia(Date.now())) return ['fecha', 'La fecha de pago no puede ser posterior a hoy.'];
    if (!b.medio) return ['medio', 'Seleccione el medio de pago.'];
    return null;
  }
  function anotar() {
    const b = borrador;
    const malo = validar(b);
    if (malo) {
      b.campo = malo[0]; b.error = malo[1];
      if (vista.forma !== '3' && ['fecha', 'medio'].includes(b.campo)) b.mas = true;
      if (vista.forma === '2' && b.campo === 'monto') b.paso = 1;
      pintar();
      // El error se centra en la vista, con el foco en su campo
      const foco = document.getElementById(b.campo === 'categoria' ? '' : b.campo) || document.querySelector('.campo__error');
      if (foco) { if (foco.focus) foco.focus({ preventScroll: true }); foco.scrollIntoView({ block: 'center' }); }
      return;
    }
    if (datos.pagos.some((p) => p.op === b.op)) return; // dos toques en «Guardar»: un solo pago (RNF-DIS-02)
    let categoriaFinal = b.categoria;
    let otroFinal = /^Otros/.test(b.categoria) ? (b.otro || '').replace(/\s+/g, ' ').trim() : '';
    if (otroFinal && puede.repetidos() && b.guardarCat !== false) {
      const existe = cats(b.tipo).find((c) => comparable(c.nombre) === comparable(otroFinal));
      if (existe && !/^Otros/.test(existe.nombre)) {
        b.campo = 'otro'; b.error = `Ya existe la categoría «${existe.nombre}». Selecciónela arriba.`;
        pintar(); enfocar(document.getElementById('otro')); return;
      }
      if (!existe) {
        categoriaFinal = otroFinal.charAt(0).toUpperCase() + otroFinal.slice(1);
        datos.propias[b.tipo].push(categoriaFinal);
        otroFinal = '';
      }
    }
    const hoy = b.fecha === isoDia(Date.now());
    const p = { id: uid(), op: b.op, tipo: b.tipo, categoria: categoriaFinal, otro: otroFinal, monto: aCentimos(b.monto), medio: b.medio, aQuien: b.aQuien.trim(), detalle: b.detalle.trim(), fecha: hoy ? Date.now() : new Date(b.fecha + 'T12:00').getTime(), conHora: hoy, por: vista.rol, anulado: null, repetido: null, mes: null };
    datos.pagos.unshift(p);
    if (b.del) { p.repetido = b.del.r; p.mes = b.del.mes; datos.decisiones.push({ repetido: b.del.r, mes: b.del.mes, decision: 'pagado', pago: p.id }); }
    if (b.repite && b.tipo === 'gasto') {
      const r = { id: uid(), categoria: p.categoria, monto: p.monto, medio: p.medio, dia: new Date(p.fecha).getDate(), aQuien: p.aQuien, detalle: p.detalle, desde: mesDe(p.fecha), activo: true };
      datos.repetidos.push(r);
      p.repetido = r.id; p.mes = mesDe(p.fecha);
      datos.decisiones.push({ repetido: r.id, mes: p.mes, decision: 'pagado', pago: p.id });
    }
    guardar();
    consejo = { tipo: p.tipo, categoria: p.categoria, monto: p.monto, nueva: categoriaFinal !== b.categoria };
    resaltar = p.id;
    // Que el pago se vea: el período que lo trae y el tipo «Todos»
    const [a, z] = rango(vista.periodo);
    if (!(p.fecha >= a && p.fecha < z)) vista.periodo = ['hoy', 'semana', 'mes', 'todo'].find((x) => { const [i, f] = rango(x); return p.fecha >= i && p.fecha < f; });
    if (vista.tipo !== 'todos' && vista.tipo !== p.tipo) vista.tipo = 'todos';
    if (vista.estructura === 'B' && vista.pestana !== 'todos') vista.pestana = p.tipo;
    vista.pagina = 1;
    borrador = null;
    location.hash = '#gastos';
  }

  // ---------- La ficha y anular ----------
  function pantallaFicha(id) {
    const p = visibles().find((x) => x.id === id);
    if (!p) return `<div class="pagina pagina--angosta"><a class="volver" href="#gastos">${icono('arrow-left')}Gastos y compras</a>${vacio('shopping-bag', 'No encontramos este registro', 'Puede que la dirección esté incompleta. Búsquelo en la lista.')}</div>`;
    const t = D.tipos[p.tipo];
    const fila = (a, b) => `<div class="desglose__fila"><span>${esc(a)}</span><span>${b}</span></div>`;
    const quien = D.personas[p.por] || p.por;
    return `<div class="pagina pagina--angosta" data-gastos><a class="volver" href="#gastos">${icono('arrow-left')}Gastos y compras</a>
      <div class="cabeza"><div class="cabeza__titulo"><h1>${esc(p.detalle || p.otro || p.categoria)}</h1><p class="cabeza__sub">${esc(t.bajada)}</p></div></div>
      ${p.anulado ? `<div class="aviso aviso--mal">${icono('ban')}<span><strong>Anulado.</strong> Este pago ya no cuenta en sus cuentas.</span></div>` : ''}
      <div class="tarjeta"><div class="cifra cifra--grande"><span class="cifra__etiqueta">Monto</span><span class="cifra__valor">${soles(p.monto)}</span></div>
        <div class="desglose">
          ${p.anulado ? fila('Se anuló', esc(`${dia(p.anulado.fecha)}, ${hora(p.anulado.fecha)}`)) + fila('Motivo', esc(p.anulado.motivo)) : ''}
          ${fila('Fecha', esc(p.conHora ? `${dia(p.fecha)}, ${hora(p.fecha)}` : dia(p.fecha)))}
          ${p.detalle || p.otro ? fila('Categoría', esc(p.otro ? `${p.categoria}: ${p.otro}` : p.categoria)) : ''}
          ${fila('Proveedor', p.aQuien ? esc(p.aQuien) : nada())}
          ${fila('Medio de pago', `<span class="con-icono">${icono(iconoMedio(p.medio))}${esc(medio(p.medio).nombre)}</span>`)}
          ${fila('Registrado por', esc(quien))}
          ${p.repetido ? fila('Pago mensual', 'Sí') : ''}
        </div></div>
      ${!p.anulado && puede.anular() ? `<div><button type="button" class="btn btn-2" data-accion="anular" data-id="${p.id}">${icono('ban')}Anular ${p.tipo === 'compra' ? 'compra' : 'gasto'}</button></div>` : ''}
    </div>`;
  }
  function ventanaAnular(id) {
    const p = datos.pagos.find((x) => x.id === id);
    if (!p || p.anulado || document.querySelector('.modal-fondo')) return;
    const nombre = p.tipo === 'compra' ? 'la compra' : 'el gasto';
    const fondo = document.createElement('div');
    fondo.className = 'modal-fondo';
    fondo.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-label="Anular ${nombre}"><header class="modal__cabeza"><h2>Anular ${nombre}</h2><button type="button" class="btn-ico" data-cerrar aria-label="Cerrar">${icono('x')}</button></header>
      <div class="modal__cuerpo"><p>El pago dejará de contar en sus cuentas. No se elimina: queda guardado como anulado, con su motivo.</p><div class="campo"><label for="motivo">Motivo de la anulación</label><input id="motivo" placeholder="Por ejemplo: se registró dos veces"><p class="campo__error" id="err-motivo" hidden>Indique el motivo.</p></div></div>
      <footer class="modal__pie"><button type="button" class="btn btn-2" data-cerrar>Cancelar</button><button type="button" class="btn btn-1" data-confirmar>Anular</button></footer></div>`;
    const cerrar = () => { fondo.remove(); document.removeEventListener('keydown', tecla); };
    const tecla = (e) => { if (e.key === 'Escape') cerrar(); };
    fondo.addEventListener('click', (e) => {
      if (e.target === fondo || e.target.closest('[data-cerrar]')) return cerrar();
      if (e.target.closest('[data-confirmar]')) {
        const motivo = fondo.querySelector('#motivo').value.trim();
        if (!motivo) { const er = fondo.querySelector('#err-motivo'); er.hidden = false; fondo.querySelector('#motivo').setAttribute('aria-invalid', 'true'); fondo.querySelector('#motivo').focus(); return; }
        p.anulado = { fecha: Date.now(), motivo, por: vista.rol };
        guardar(); cerrar(); pintar();
        avisoFlotante(`Se anuló ${nombre} de ${soles(p.monto)}`, 'ban');
      }
    });
    document.addEventListener('keydown', tecla);
    document.getElementById('capas').appendChild(fondo);
    fondo.querySelector('#motivo').focus();
  }

  // ---------- Lo demás del menú ----------
  function pantallaOtra(nombre) {
    return `<div class="pagina"><div class="cabeza"><div class="cabeza__titulo"><h1>${esc(nombre)}</h1></div></div><div class="relleno"><strong>Esta pantalla vive en su propio prototipo.</strong><p class="texto-suave">Aquí se prueba solo Gastos y compras. Vuelva con el menú.</p><a class="btn btn-2" href="#gastos">Ir a Gastos y compras</a></div></div>`;
  }

  // ---------- Pintar ----------
  function franja() {
    const seg = (accion, opciones, elegida, etiqueta) => `<span class="segmento" role="group" aria-label="${esc(etiqueta)}">${opciones.map(([v, t]) => `<button type="button" data-${accion}="${v}" aria-pressed="${v === elegida}">${/<span/.test(t) ? t : esc(t)}</button>`).join('')}</span>`;
    document.querySelector('.prueba__acciones').innerHTML = `
      <span class="gx-control">Estructura ${seg('estructura', D.estructuras.map(([v, t]) => [v, `${v}<span class="gx-largo">. ${t}</span>`]), vista.estructura, 'Estructura')}</span>
      <span class="gx-control">Anotar ${seg('forma', D.formas.map(([v, t]) => [v, `${v}<span class="gx-largo">. ${t}</span>`]), vista.forma, 'Forma de anotar')}</span>
      <span class="gx-control">Quién ${seg('rol', [['duena', 'Dueña'], ['ayudante', 'Ayudante']], vista.rol, 'Quién la usa')}</span>
      ${seg('ver', [['compu', 'Computadora'], ['celular', 'Celular']], vista.ver, 'Ver como')}
      <button type="button" class="btn-ico" data-accion="tema" aria-label="${vista.tema === 'claro' ? 'Cambiar a modo oscuro' : 'Cambiar a modo claro'}">${icono(vista.tema === 'claro' ? 'moon' : 'sun')}</button>
      <button type="button" class="btn btn-2 btn-chico" data-accion="ejemplo">Datos de ejemplo</button>
      <button type="button" class="btn btn-2 btn-chico" data-accion="cero">Empezar de cero</button>`;
  }
  function pintar() {
    document.documentElement.dataset.tema = vista.tema;
    document.body.classList.toggle('ver-celular', vista.ver === 'celular');
    franja();
    const [, a, b] = location.hash.split('/');
    const raiz = location.hash.split('/')[0] || '#gastos';
    let html;
    if (raiz === '#gastos' && !a) html = pantallaLista();
    else if (raiz === '#gastos' && a === 'nuevo') html = pantallaAnotar(b);
    else if (raiz === '#gastos' && a === 'repetidos') html = puede.repetidos() ? pantallaRepetidos() : pantallaLista();
    else if (raiz === '#gastos') html = pantallaFicha(a);
    else html = pantallaOtra((D.menu.find((m) => m.ruta === raiz) || { nombre: 'Más' }).nombre);
    // Cada toque vuelve a dibujar la pantalla: en la misma pantalla, la vista se queda donde estaba; solo una pantalla
    // nueva empieza arriba (pedido de FE, 11-dic-2026: «siempre que le doy clic a algo me regresa arriba»)
    const antes = document.getElementById('contenido');
    const scroll = antes ? antes.scrollTop : 0;
    const misma = location.hash === ultimaRuta;
    ultimaRuta = location.hash;
    document.getElementById('app').innerHTML = marco(html);
    const cont = document.getElementById('contenido');
    cont.scrollTop = misma ? scroll : 0;
    if (!misma && location.hash.startsWith('#gastos/nuevo') && borrador && !borrador.error) {
      const m = document.getElementById('monto');
      if (m && !m.value) m.focus({ preventScroll: true });
    }
    // Lo recién guardado: arriba queda el consejero a la vista, y su fila se marca un momento sin mover la pantalla
    if (document.querySelector('tr.fila--nueva')) { document.getElementById('contenido').scrollTop = 0; setTimeout(() => { resaltar = null; }, 1800); }
    document.body.dataset.listo = 'si';
  }

  // ---------- Lo que toca la persona ----------
  document.addEventListener('click', (e) => {
    const pf = e.target.closest('[data-tipo-form]');
    if (pf && borrador) {
      leerCampos();
      borrador.tipo = pf.dataset.tipoForm; borrador.error = null;
      if (!cats(borrador.tipo).some((c) => c.nombre === borrador.categoria)) { borrador.categoria = ''; borrador.otro = ''; }
      if (borrador.tipo === 'compra') borrador.repite = false;
      return pintar();
    }
    const x = e.target.closest('[data-estructura],[data-forma],[data-rol],[data-ver],[data-accion],[data-pestana],[data-pestana-ir],[data-pagina],[data-categoria],[data-tecla],tr[data-ruta]');
    if (!x) return;
    const d = x.dataset;
    if (d.estructura) { vista.estructura = d.estructura; borrador = null; guardar(); return pintar(); }
    if (d.forma) { vista.forma = d.forma; if (borrador) { borrador.paso = 1; borrador.error = null; } guardar(); return pintar(); }
    if (d.rol) { vista.rol = d.rol; borrador = null; consejo = null; vista.tipo = 'todos'; guardar(); if (location.hash.startsWith('#gastos/')) location.hash = '#gastos'; return pintar(); }
    if (d.ver) { vista.ver = d.ver; guardar(); return pintar(); }
    if (d.pestana) { vista.pestana = d.pestana; vista.pagina = 1; return pintar(); }
    if (d.pestanaIr) { e.preventDefault(); vista.pestana = d.pestanaIr; return pintar(); }
    if (d.pagina) { vista.pagina = Number(d.pagina); pintar(); const t = document.querySelector('.tabla-caja'); if (t) t.scrollIntoView({ block: 'start' }); return; }
    if (d.categoria && borrador) {
      leerCampos();
      if (d.tipo) { borrador.tipo = d.tipo; if (d.tipo === 'compra') borrador.repite = false; }
      borrador.anadiendo = false; borrador.errorNueva = null;
      borrador.categoria = d.categoria;
      if (borrador.campo === 'categoria' || borrador.campo === 'otro') borrador.error = null;
      pintar();
      const otro = document.getElementById('otro');
      if (/^Otros/.test(d.categoria) && otro) { enfocar(otro); return; }
      const m = document.getElementById('monto'); if (m) { enfocar(m); m.select(); }
      return;
    }
    if (d.tecla && borrador) {
      let v = borrador.monto;
      if (d.tecla === 'borrar') v = v.slice(0, -1);
      else if (d.tecla === '.') { if (!v.includes('.')) v = (v || '0') + '.'; }
      else if (!/\.\d\d$/.test(v) && v.replace('.', '').length < 8) v = v === '0' ? d.tecla : v + d.tecla;
      borrador.monto = v;
      if (borrador.campo === 'monto') borrador.error = null;
      return pintar();
    }
    if (x.tagName === 'TR' && !e.target.closest('a')) { location.hash = d.ruta; return; }
    const accion = d.accion;
    if (accion === 'tema') { vista.tema = vista.tema === 'claro' ? 'oscuro' : 'claro'; guardar(); return pintar(); }
    if (accion === 'ejemplo') { datos = ejemplo(); consejo = null; borrador = null; guardar(); avisoFlotante('Volvieron los datos de ejemplo.'); return pintar(); }
    if (accion === 'cero') { datos = { pagos: [], ventasPorDia: {}, repetidos: [], decisiones: [], propias: { gasto: [], compra: [] } }; consejo = null; borrador = null; guardar(); avisoFlotante('El prototipo empezó de cero.'); location.hash = '#gastos'; return pintar(); }
    if (accion === 'cerrar-consejo') { consejo = null; return pintar(); }
    if (accion === 'mas-datos' && borrador) { leerCampos(); borrador.mas = !borrador.mas; return pintar(); }
    if (accion === 'siguiente' && borrador) {
      if (!aCentimos(borrador.monto)) { borrador.campo = 'monto'; borrador.error = 'Ingrese el monto, por ejemplo 35 o 35.50.'; return pintar(); }
      borrador.paso = 2; borrador.error = null; return pintar();
    }
    if (accion === 'volver-monto' && borrador) { borrador.paso = 1; return pintar(); }
    if (accion === 'anadir-categoria' && borrador) { leerCampos(); borrador.anadiendo = true; borrador.errorNueva = null; if (/^Otros/.test(borrador.categoria)) borrador.categoria = ''; pintar(); enfocar(document.getElementById('nueva-cat')); return; }
    if (accion === 'cancelar-categoria' && borrador) { borrador.anadiendo = false; borrador.nueva = ''; borrador.errorNueva = null; return pintar(); }
    if (accion === 'guardar-categoria' && borrador) {
      leerCampos();
      const nombre = (borrador.nueva || '').replace(/\s+/g, ' ').trim();
      if (!nombre) { borrador.errorNueva = 'Escriba el nombre de la categoría.'; pintar(); enfocar(document.getElementById('nueva-cat')); return; }
      const ya = cats(borrador.tipo).find((c) => comparable(c.nombre) === comparable(nombre));
      if (ya) { borrador.errorNueva = `Ya existe la categoría «${ya.nombre}». Selecciónela arriba.`; pintar(); enfocar(document.getElementById('nueva-cat')); return; }
      const propia = nombre.charAt(0).toUpperCase() + nombre.slice(1);
      datos.propias[borrador.tipo].push(propia);
      guardar();
      borrador.categoria = propia; borrador.anadiendo = false; borrador.nueva = ''; borrador.errorNueva = null;
      if (borrador.campo === 'categoria') borrador.error = null;
      avisoFlotante(`Se añadió la categoría «${propia}».`);
      pintar(); const m = document.getElementById('monto'); if (m) enfocar(m);
      return;
    }
    if (accion === 'anular') return ventanaAnular(d.id);
    if (accion === 'quitar-repetido') { const r = datos.repetidos.find((y) => y.id === d.r); if (r) { r.activo = false; guardar(); avisoFlotante('Este pago ya no se recordará. Lo registrado se mantiene.'); pintar(); } return; }
    if (accion === 'ya-pague' || accion === 'no-pague' || accion === 'otra-cifra') {
      const r = datos.repetidos.find((y) => y.id === d.r);
      if (!r || datos.decisiones.some((y) => y.repetido === r.id && y.mes === d.mes && !(y.decision === 'pagado' && pagoAnulado(y.pago)))) return pintar();
      if (accion === 'no-pague') { datos.decisiones.push({ repetido: r.id, mes: d.mes, decision: 'no_pagado', pago: null }); guardar(); avisoFlotante(`Se omitió ${r.detalle || r.categoria} este mes.`); return pintar(); }
      if (accion === 'otra-cifra') {
        borrador = nuevoBorrador('gasto', { ruta: '#gastos/nuevo/gasto', categoria: r.categoria, monto: String(r.monto / 100), medio: r.medio, aQuien: r.aQuien, detalle: r.detalle, del: { r: r.id, mes: d.mes }, paso: 1, mas: true });
        location.hash = '#gastos/nuevo/gasto';
        return;
      }
      const p = { id: uid(), op: uid(), tipo: 'gasto', categoria: r.categoria, monto: r.monto, medio: r.medio, aQuien: r.aQuien, detalle: r.detalle, fecha: Date.now(), conHora: true, por: vista.rol, anulado: null, repetido: r.id, mes: d.mes };
      datos.pagos.unshift(p);
      datos.decisiones.push({ repetido: r.id, mes: d.mes, decision: 'pagado', pago: p.id });
      guardar();
      consejo = { tipo: 'gasto', categoria: p.categoria, monto: p.monto };
      resaltar = p.id;
      return pintar();
    }
  });
  function leerCampos() {
    if (!borrador) return;
    const v = (id) => { const el = document.getElementById(id); return el ? el.value : null; };
    if (v('monto') != null) borrador.monto = v('monto');
    if (v('aquien') != null) borrador.aQuien = v('aquien');
    if (v('detalle') != null) borrador.detalle = v('detalle');
    if (v('fecha') != null) borrador.fecha = v('fecha');
    if (v('otro') != null) borrador.otro = v('otro');
    const gc = document.getElementById('guardar-cat');
    if (gc) borrador.guardarCat = gc.checked;
    if (v('nueva-cat') != null) borrador.nueva = v('nueva-cat');
    const rep = document.getElementById('repite');
    if (rep) borrador.repite = rep.checked;
  }
  document.addEventListener('input', (e) => {
    if (!borrador) return;
    if (e.target.id === 'monto') { borrador.monto = e.target.value; if (borrador.campo === 'monto' && borrador.error) { borrador.error = null; e.target.removeAttribute('aria-invalid'); const er = document.getElementById('err-monto'); if (er) er.remove(); } }
    if (e.target.id === 'aquien') borrador.aQuien = e.target.value;
    if (e.target.id === 'detalle') borrador.detalle = e.target.value;
    if (e.target.id === 'otro') borrador.otro = e.target.value;
    if (e.target.id === 'nueva-cat') borrador.nueva = e.target.value;
  });
  document.addEventListener('change', (e) => {
    const t = e.target;
    if (t.name === 'periodo') { vista.periodo = t.value; vista.pagina = 1; return pintar(); }
    if (t.name === 'tipo') { vista.tipo = t.value; vista.pagina = 1; return pintar(); }
    if (!borrador) return;
    leerCampos();
    if (t.name === 'tipo-pago') { borrador.tipo = t.value; if (!cats(t.value).some((c) => c.nombre === borrador.categoria)) borrador.categoria = ''; return pintar(); }
    if (t.name === 'medio') { borrador.medio = t.value; return pintar(); }
    if (t.id === 'fecha') {
      // Sin volver a dibujar: el campo de fecha pierde lo que se escribe si se reemplaza a mitad del año
      if (borrador.campo === 'fecha' && borrador.error) { borrador.error = null; t.removeAttribute('aria-invalid'); const er = document.getElementById('err-fecha'); if (er) er.remove(); }
      const diaRep = document.getElementById('dia-repite');
      const n = new Date(borrador.fecha + 'T12:00').getDate();
      if (diaRep && n) diaRep.textContent = String(n);
      return;
    }
    if (t.id === 'repite') return;
  });
  document.addEventListener('submit', (e) => {
    if (!e.target.matches('[data-anotar]')) return;
    e.preventDefault();
    leerCampos();
    anotar();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.matches('[data-anotar] input:not([type="radio"]):not(#nueva-cat)')) {
      e.preventDefault();
      const campos = [...document.querySelectorAll('[data-anotar] input:not([type="radio"]):not([type="hidden"]), [data-anotar] button[type="submit"]')].filter((x) => x.offsetParent !== null);
      const i = campos.indexOf(e.target);
      const sig = campos[i + 1];
      if (sig) { sig.focus({ preventScroll: true }); sig.scrollIntoView({ block: 'nearest' }); }
      return;
    }
    if (e.target.id === 'nueva-cat' && e.key === 'Enter') { e.preventDefault(); const b = document.querySelector('[data-accion="guardar-categoria"]'); if (b) b.click(); return; }
    if (e.target.id === 'nueva-cat' && e.key === 'Escape') { e.preventDefault(); const b = document.querySelector('[data-accion="cancelar-categoria"]'); if (b) b.click(); return; }
    // En «Monto primero», el teclado de la computadora también escribe el monto
    if (!borrador || vista.forma !== '2' || borrador.paso !== 1 || e.target.matches('input')) return;
    const k = e.key === ',' ? '.' : e.key;
    const b = document.querySelector(k === 'Backspace' ? '[data-tecla="borrar"]' : `[data-tecla="${CSS.escape(k)}"]`);
    if (b) { e.preventDefault(); b.click(); }
    if (k === 'Enter') { e.preventDefault(); const s = document.querySelector('[data-accion="siguiente"]'); if (s) s.click(); }
  });
  window.addEventListener('hashchange', () => { if (!location.hash.startsWith('#gastos/nuevo')) borrador = null; else if (borrador) { leerCampos(); } pintar(); });
  if (!location.hash) history.replaceState(null, '', '#gastos');
  pintar();
})();

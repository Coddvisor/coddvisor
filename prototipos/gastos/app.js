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
    negocio: { nombre: 'Bodega Mery', plan: 'Plan Básico, Bodega o minimarket' },
    personas: { duena: 'Mery', ayudante: 'Rosa' },
    tipos: {
      gasto: { nombre: 'Gasto', plural: 'Gastos', icono: 'tag', tono: 'sale', bajada: 'Gasto del negocio',
        ayuda: 'Luz, agua, alquiler, bolsas, pasajes: lo que paga para que su negocio funcione.' },
      compra: { nombre: 'Compra', plural: 'Compras', icono: 'package', tono: null, bajada: 'Compra de mercadería',
        ayuda: 'La mercadería que compra para volver a vender. Se cuenta como costo recién cuando la vende.' },
    },
    categorias: {
      gasto: [
        { nombre: 'Luz', icono: 'zap' }, { nombre: 'Agua', icono: 'droplet' }, { nombre: 'Alquiler', icono: 'house' },
        { nombre: 'Bolsas y envases', icono: 'shopping-bag' }, { nombre: 'Movilidad', icono: 'bus' },
        { nombre: 'Internet y teléfono', icono: 'wifi' }, { nombre: 'Otros', icono: 'ellipsis' },
      ],
      compra: [
        { nombre: 'Mercadería', icono: 'package' }, { nombre: 'Bebidas', icono: 'cup-soda' }, { nombre: 'Lácteos', icono: 'milk' },
        { nombre: 'Pan', icono: 'croissant' }, { nombre: 'Otros productos', icono: 'ellipsis' },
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
  const CLAVE = 'coddvisor-prototipo-gastos-v1';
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
  const categoria = (tipo, nombre) => D.categorias[tipo].find((c) => c.nombre === nombre) || { nombre, icono: 'tag' };
  const medio = (id) => D.medios.find((m) => m.id === id) || { id, nombre: id, caeEn: 'cuenta' };
  const iconoMedio = (id) => (medio(id).caeEn === 'caja' ? 'banknote' : 'smartphone');

  // ---------- Estado (en este navegador) ----------
  let datos = leer(CLAVE) || ejemplo();
  const vista = Object.assign({ estructura: 'A', forma: '3', rol: 'duena', tema: 'claro', ver: 'compu', periodo: 'mes', tipo: 'todos', pestana: 'todos', pagina: 1 }, leer(CLAVE_VISTA) || {});
  let consejo = null; // lo que dice el consejero después de guardar
  let resaltar = null; // el id recién guardado
  let borrador = null; // el formulario abierto
  function leer(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function guardar() {
    try { localStorage.setItem(CLAVE, JSON.stringify(datos)); localStorage.setItem(CLAVE_VISTA, JSON.stringify({ estructura: vista.estructura, forma: vista.forma, rol: vista.rol, tema: vista.tema, ver: vista.ver })); } catch (e) { /* sin espacio: sigue en memoria */ }
  }

  // Datos de ejemplo: 60 días de la Bodega Mery, como la maqueta, con un azar de semilla fija.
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
      if (dow !== 0) ventasPorDia[isoDia(d0)] = entre(25000, 70000);
      const h = (hh, mm) => d0 + (hh * 60 + mm) * 60000;
      if (d.getDate() === 1) anota(h(9, 10), 'gasto', 'Alquiler', 90000, 'yape', 'Dueño del local', `Alquiler del local de ${nombreMes(d0)}`);
      if (d.getDate() === 8) anota(h(11, 20), 'gasto', 'Luz', entre(9500, 14000), 'yape', '', 'Recibo de luz');
      if (d.getDate() === 12) anota(h(12, 5), 'gasto', 'Agua', entre(3800, 5500), 'plin', '', 'Recibo de agua');
      if (dow === 0) continue;
      if (dow === 1) anota(h(16, 30), 'compra', 'Lácteos', entre(18000, 32000), 'efectivo', 'Lácteos del Valle', 'Leche, yogur y queso');
      if (dow === 3) {
        anota(h(10, 40), 'compra', 'Mercadería', entre(50000, 90000), i % 14 < 7 ? 'yape' : 'plin', 'Distribuidora Los Andes', 'Arroz, azúcar, aceite y fideos');
        if (azar() < 0.6) anota(h(11, 0), 'gasto', 'Movilidad', entre(500, 800), 'efectivo', '', 'Mototaxi para traer la mercadería', 'ayudante');
      }
      if (dow === 5) {
        if (i % 14 < 7) anota(h(11, 50), 'compra', 'Bebidas', entre(30000, 50000), 'efectivo', 'Bebidas del Norte', 'Gaseosas y agua');
        else anota(h(18, 40), 'compra', 'Pan', entre(9000, 15000), 'efectivo', 'Panadería San José', 'Pan de yema y keke');
      }
      if (azar() < 0.12) anota(h(15, 30), 'gasto', 'Bolsas y envases', entre(1200, 2500), 'efectivo', 'Mayorista San Pedro', 'Bolsas chicas, un millar', 'ayudante');
    }
    // Dos anotados dos veces, anulados con su motivo
    [pagos.find((p) => p.tipo === 'compra' && p.fecha < hoy - 3 * DIA), pagos.find((p) => p.categoria === 'Bolsas y envases')].filter(Boolean).forEach((orig) => {
      const copia = Object.assign({}, orig, { id: uid() + 'c', fecha: orig.fecha + 120000 });
      copia.anulado = { fecha: copia.fecha + 540000, motivo: 'Lo anoté dos veces', por: 'duena' };
      pagos.push(copia);
    });
    // Lo que se repite: el alquiler el día 1 y el internet hoy, para ver el recordatorio
    const mes = mesDe(hoy);
    const repetidos = [
      { id: 'r-alquiler', categoria: 'Alquiler', monto: 90000, medio: 'yape', dia: 1, aQuien: 'Dueño del local', detalle: 'Alquiler del local', desde: mes, activo: true },
      { id: 'r-internet', categoria: 'Internet y teléfono', monto: 7990, medio: 'yape', dia: new Date(hoy).getDate(), aQuien: '', detalle: 'Internet y celular', desde: mes, activo: true },
    ];
    const decisiones = [];
    const alq = pagos.find((p) => p.categoria === 'Alquiler' && mesDe(p.fecha) === mes);
    if (alq && new Date(hoy).getDate() !== 1) { alq.repetido = 'r-alquiler'; alq.mes = mes; decisiones.push({ repetido: 'r-alquiler', mes, decision: 'pagado', pago: alq.id }); }
    pagos.sort((a, b) => b.fecha - a.fecha);
    return { pagos, ventasPorDia, repetidos, decisiones };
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
          <div class="desglose__fila"><span>Este mes vendió</span><span class="monto">${soles(m.ventas)}</span></div>
          <div class="desglose__fila"><span>Gastó en el mes</span><span class="monto">${soles(m.gastado)}</span></div>
          <div class="desglose__fila desglose__fila--total"><span>${queda >= 0 ? 'Le quedan' : 'Le faltan'}</span><span class="monto">${soles(Math.abs(queda))}</span></div>
        </div>
        <p class="texto-suave">Todavía no resta lo que le costó la mercadería. Para ver su ganancia, anote cuánto le cuesta cada producto.</p>`;
    } else if (c.tipo === 'compra') {
      const m = delMes();
      cuerpo = `<p>No resta de lo que le queda: se cuenta como costo recién cuando la venda. En el mes lleva <strong class="monto">${soles(m.comprado)}</strong> en compras.</p>`;
    }
    return `<section class="tarjeta gx-consejo" aria-label="Lo que se anotó">
        <div class="gx-consejo__cabeza">${mosaico('circle-check', 'entra')}<h2>Listo: anotó ${soles(c.monto)} ${c.tipo === 'compra' ? 'en' : 'de'} ${esc(cat.nombre.toLowerCase())}</h2>
        <button type="button" class="btn-ico" data-accion="cerrar-consejo" aria-label="Cerrar">${icono('x')}</button></div>
        ${cuerpo}
      </section>`;
  }
  function tarjetaRecordatorios() {
    const lista = recordatorios();
    if (!lista.length) return '';
    return `<section class="tarjeta gx-recordatorios" aria-label="Lo que le toca pagar">
        <div class="tarjeta__cabeza"><h2>${icono('repeat')} Le toca pagar</h2><a class="enlace-suelto" href="#gastos/repetidos">Lo que paga cada mes</a></div>
        ${lista.map(({ r, mes, cuando }) => {
          const cat = categoria('gasto', r.categoria);
          const cuandoTxt = inicioDia(cuando) === hoy0() ? 'Toca hoy' : `Tocaba el ${fechaCorta(cuando)}`;
          return `<div class="gx-pendiente">
            <div class="gx-pendiente__texto">${mosaico(cat.icono, 'sale')}<div><strong>${esc(r.detalle || cat.nombre)}, ${soles(r.monto)}</strong><span>${esc(cuandoTxt)}. Suele pagarlo por ${esc(medio(r.medio).nombre)}.</span></div></div>
            <div class="gx-pendiente__acciones">
              <button type="button" class="btn btn-2 btn-chico" data-accion="ya-pague" data-r="${r.id}" data-mes="${mes}">${icono('check')}Ya lo pagué</button>
              <button type="button" class="btn btn-2 btn-chico" data-accion="otra-cifra" data-r="${r.id}" data-mes="${mes}">Pagué otro monto</button>
              <button type="button" class="btn btn-2 btn-chico" data-accion="no-pague" data-r="${r.id}" data-mes="${mes}">Este mes no</button>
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
      const abajo = p.anulado ? `<span class="insignia insignia--anulada">${icono('ban')}Anulado</span>` : `<span>${esc(p.detalle || t.nombre)}</span>`;
      return `<tr class="clic${p.anulado ? ' fila--apagada' : ''}${p.id === resaltar ? ' fila--nueva' : ''}" data-ruta="#gastos/${p.id}">
        <td><span class="con-icono con-icono--mosaico">${mosaico(cat.icono, p.anulado ? null : t.tono)}<span class="doble"><a class="fila-enlace" href="#gastos/${p.id}">${esc(p.categoria)}</a>${abajo}</span></span></td>
        <td><span class="doble">${esc(dia(p.fecha))}${p.conHora ? `<span>${esc(hora(p.fecha))}</span>` : ''}</span></td>
        <td>${p.aQuien ? esc(p.aQuien) : nada()}</td>
        <td><span class="con-icono">${icono(iconoMedio(p.medio))}${esc(medio(p.medio).nombre)}</span></td>
        <td class="der">${soles(p.monto)}</td></tr>`;
    }).join('');
    return `<div class="tabla-caja"><div class="tabla-scroll"><table class="tabla" aria-label="${esc(tipoNombre)}"><thead><tr><th scope="col">Qué pagó</th><th scope="col">Fecha</th><th scope="col">Le pagó a</th><th scope="col">Cómo pagó</th><th scope="col" class="der">Monto</th></tr></thead><tbody>${filas}</tbody></table></div>${pag.html}</div>`;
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
      return `<div class="cifras">${cifra(`Lo que ${tipo === 'gasto' ? 'gastó' : 'compró'}${f ? ` ${f}` : ' en total'}`, l.length ? soles(suma(l)) : nada(), l.length ? `${cuenta(l.length, D.tipos[tipo].nombre.toLowerCase(), D.tipos[tipo].plural.toLowerCase())}.` : '')}</div>`;
    }
    return `<div class="cifras">${cifra(`Lo que pagó${f ? ` ${f}` : ' en total'}`, vig.length ? soles(total) : nada(), nota)}${cifra('Compras', com.length ? soles(suma(com)) : nada(), com.length ? `${cuenta(com.length, 'compra', 'compras')}.` : '')}${cifra('Gastos', gas.length ? soles(suma(gas)) : nada(), gas.length ? `${cuenta(gas.length, 'gasto', 'gastos')}.` : '')}</div>`;
  }
  function seccionTabla(tipo, conTipos) {
    const lista = delPeriodo(tipo);
    const plural = tipo === 'todos' ? 'pagos' : D.tipos[tipo].plural.toLowerCase();
    const f = frase[vista.periodo][1];
    const titulo = f ? `${plural.charAt(0).toUpperCase()}${plural.slice(1)} ${f}` : `Todos sus ${plural}`;
    const tipos = conTipos ? pildoras('tipo', [['todos', 'Todos'], ['gasto', 'Gastos']].concat(puede.verTodo() ? [['compra', 'Compras']] : []), vista.tipo, 'Qué pagó') : '';
    const cuerpo = lista.length ? tablaPagos(lista, 'Gastos y compras') : vacio('shopping-bag', `No registró ${plural}${frase[vista.periodo][0] ? ` ${frase[vista.periodo][0]}` : ''}`, 'Cuando pague algo para su negocio, anótelo aquí. Así sabe cuánto le queda de lo que vende.');
    return `<section class="seccion"><div class="seccion__cabeza"><h2>${esc(titulo)}</h2>${tipos}</div>${cuerpo}</section>`;
  }
  function pantallaLista() {
    const titulo = vista.rol === 'duena' ? 'Gastos y compras' : 'Sus gastos';
    const sub = vista.rol === 'duena' ? 'Lo que pagó para su negocio' : 'Lo que usted anotó';
    const sinNada = !visibles().length;
    const botonGasto = (clase) => `<a class="btn ${clase}" href="#gastos/nuevo/gasto">${icono('plus')}Anotar gasto</a>`;
    const botonCompra = (clase) => `<a class="btn ${clase}" href="#gastos/nuevo/compra">${icono('package')}Anotar compra</a>`;
    const ensena = vacio('shopping-bag', 'Todavía no anotó pagos', 'Anote aquí lo que paga para su negocio: la luz, el alquiler, las bolsas y la mercadería que compra para vender. Así sabe cuánto le queda de lo que vende.', vista.estructura === 'C' ? '' : `<div class="cabeza__acciones">${botonGasto('btn-1')}${puede.anotarCompra() ? botonCompra('btn-2') : ''}</div>`);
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
    const tabs = [['todos', 'Todo'], ['gasto', 'Gastos']].concat(puede.anotarCompra() ? [['compra', 'Compras']] : []).concat(puede.repetidos() ? [['repetidos', 'Se repiten']] : []);
    if (!tabs.some(([v]) => v === vista.pestana)) vista.pestana = 'todos';
    const pend = recordatorios().length;
    const barra = `<div class="pestanas gx-pestanas" role="tablist">${tabs.map(([v, t]) => `<button type="button" role="tab" data-pestana="${v}" aria-selected="${v === vista.pestana}">${esc(t)}${v === 'repetidos' && pend ? ` <span class="gx-cuenta">${pend}</span>` : ''}</button>`).join('')}</div>`;
    let cuerpo;
    if (vista.pestana === 'repetidos') cuerpo = `${tarjetaRecordatorios() || '<p class="texto-suave">No le toca pagar nada que se repita.</p>'}${listaRepetidos()}`;
    else if (vista.pestana === 'todos') {
      cuerpo = `<div class="gx-dos"><div class="gx-dos__una">${botonGasto('btn-1')}<span>${esc(D.tipos.gasto.ayuda)}</span></div>${puede.anotarCompra() ? `<div class="gx-dos__una">${botonCompra('btn-2')}<span>${esc(D.tipos.compra.ayuda)}</span></div>` : ''}</div>
        ${pend ? `<a class="aviso" href="#" data-pestana-ir="repetidos">${icono('repeat')}<span>Le toca pagar ${cuenta(pend, 'cosa que se repite', 'cosas que se repiten')}. <u>Ver</u></span></a>` : ''}
        ${sinNada ? vacio('shopping-bag', 'Todavía no anotó pagos', 'Aquí anota lo que gasta para que su negocio funcione y la mercadería que compra para vender. Así sabe cuánto le queda de lo que vende.') : `<div class="periodo">${periodos()}</div>${cifrasDe('todos')}${seccionTabla('todos', false)}`}`;
    } else {
      const t = vista.pestana;
      const lista = delPeriodo(t);
      const boton = t === 'gasto' ? botonGasto('btn-1') : botonCompra('btn-1');
      cuerpo = `<div class="gx-dos"><div class="gx-dos__una">${boton}<span>${esc(D.tipos[t].ayuda)}</span></div></div>
        ${t === 'gasto' && pend ? `<a class="aviso" href="#" data-pestana-ir="repetidos">${icono('repeat')}<span>Le toca pagar ${cuenta(pend, 'cosa que se repite', 'cosas que se repiten')}. <u>Ver</u></span></a>` : ''}
        ${sinNada ? '' : `<div class="periodo">${periodos()}</div>${cifrasDe(t)}`}
        ${lista.length ? seccionTabla(t, false) : vacio(D.tipos[t].icono, `No anotó ${D.tipos[t].plural.toLowerCase()}${frase[vista.periodo][0] ? ` ${frase[vista.periodo][0]}` : ''}`, D.tipos[t].ayuda)}`;
    }
    return `<div class="pagina" data-gastos><div class="cabeza"><div class="cabeza__titulo"><h1>${esc(titulo)}</h1><p class="cabeza__sub">${esc(sub)}</p></div></div>${consejero()}${barra}${cuerpo}</div>`;
  }
  function listaRepetidos() {
    const lista = datos.repetidos.filter((r) => r.activo);
    if (!lista.length) return vacio('repeat', 'No tiene pagos que se repitan', 'Al anotar un gasto como el alquiler, marque «Se repite cada mes» y aquí se lo recordamos el día que toca.');
    return `<section class="seccion"><div class="seccion__cabeza"><h2>Lo que se repite cada mes</h2></div><div class="tarjeta tarjeta--plana"><div class="lista">${lista.map((r) => {
      const cat = categoria('gasto', r.categoria);
      return `<div class="fila">${mosaico(cat.icono, 'sale')}<div class="fila__texto"><strong>${esc(r.detalle || cat.nombre)}</strong><span>El día ${r.dia} de cada mes, por ${esc(medio(r.medio).nombre)}</span></div><div class="fila__fin"><span class="monto">${soles(r.monto)}</span><button type="button" class="btn btn-2 btn-chico" data-accion="quitar-repetido" data-r="${r.id}">Quitar</button></div></div>`;
    }).join('')}</div></div></section>`;
  }
  function pantallaRepetidos() {
    return `<div class="pagina pagina--angosta" data-gastos><a class="volver" href="#gastos">${icono('arrow-left')}Gastos y compras</a>
      <div class="cabeza"><div class="cabeza__titulo"><h1>Lo que se repite</h1><p class="cabeza__sub">Se lo recordamos el día que toca. Nunca se anota solo.</p></div></div>
      ${tarjetaRecordatorios()}${listaRepetidos()}</div>`;
  }

  // ---------- Anotar ----------
  function nuevoBorrador(tipo, extra) {
    return Object.assign({ tipo: tipo || 'gasto', monto: '', categoria: '', aQuien: '', detalle: '', fecha: isoDia(Date.now()), medio: 'efectivo', repite: false, paso: 1, mas: false, error: null, campo: null, op: uid(), del: null }, extra || {});
  }
  function pantallaAnotar(tipoRuta) {
    const tipoPedido = tipoRuta === 'compra' && puede.anotarCompra() ? 'compra' : 'gasto';
    if (!borrador) borrador = nuevoBorrador(tipoPedido, { ruta: location.hash });
    else if (borrador.ruta !== location.hash) {
      // Cambió entre gasto y compra: se queda lo escrito y se quita la categoría que no es del otro tipo
      borrador.ruta = location.hash; borrador.tipo = tipoPedido; borrador.error = null;
      if (!D.categorias[tipoPedido].some((c) => c.nombre === borrador.categoria)) borrador.categoria = '';
      if (tipoPedido === 'compra') borrador.repite = false;
    }
    const b = borrador;
    const t = D.tipos[b.tipo];
    const general = vista.estructura === 'C' && puede.anotarCompra();
    const titulo = general ? 'Registrar gasto o compra' : vista.estructura === 'C' ? 'Registrar gasto' : b.tipo === 'compra' ? 'Anotar compra' : 'Anotar gasto';
    const err = (campo) => (b.error && b.campo === campo ? `<p class="campo__error" id="err-${campo}">${esc(b.error)}</p>` : '');
    const mal = (campo) => (b.error && b.campo === campo ? ' aria-invalid="true" aria-describedby="err-' + campo + '"' : '');
    const queTipo = vista.estructura === 'C' ? '' : vista.estructura !== 'C' ? `<p class="aviso gx-ayuda">${icono('info')}<span>${esc(t.ayuda)}${puede.anotarCompra() ? ` <a href="#gastos/nuevo/${b.tipo === 'gasto' ? 'compra' : 'gasto'}" data-cambiar-tipo>${b.tipo === 'gasto' ? '¿Compró mercadería para vender? Anótela como compra.' : '¿Fue un gasto del negocio? Anótelo como gasto.'}</a>` : ''}</span></p>` : '';
    const grupos = general ? ['gasto', 'compra'] : [b.tipo];
    const elegida = (tipo, c) => b.tipo === tipo && c.nombre === b.categoria;
    const titGrupo = { gasto: 'Gasto del negocio', compra: 'Mercadería para vender' };
    const tiles = grupos.map((tipo) => `${general ? `<div class="gx-grupo"><strong>${esc(titGrupo[tipo])}</strong><span>${esc(D.tipos[tipo].ayuda)}</span></div>` : ''}<div class="gx-tiles" role="radiogroup" aria-label="${esc(general ? titGrupo[tipo] : 'Categoría')}">${D.categorias[tipo].map((c) => `<button type="button" class="gx-tile" role="radio" aria-checked="${elegida(tipo, c)}" data-categoria="${esc(c.nombre)}" data-tipo="${tipo}">${mosaico(c.icono, tipo === 'gasto' ? 'sale' : null)}<span>${esc(c.nombre)}</span></button>`).join('')}</div>`).join('') + err('categoria');
    const fichas = grupos.map((tipo) => `${general ? `<div class="gx-grupo"><strong>${esc(titGrupo[tipo])}</strong><span>${esc(D.tipos[tipo].ayuda)}</span></div>` : ''}<div class="fichas" role="group" aria-label="${esc(general ? titGrupo[tipo] : 'Categoría')}">${D.categorias[tipo].map((c) => `<button type="button" class="ficha" aria-pressed="${elegida(tipo, c)}" data-categoria="${esc(c.nombre)}" data-tipo="${tipo}">${esc(c.nombre)}</button>`).join('')}</div>`).join('') + err('categoria');
    const pregunta = general ? '¿Qué pagó?' : b.tipo === 'compra' ? '¿Qué compró?' : '¿En qué gastó?';
    const campoMonto = `<div class="campo campo--monto"><label for="monto">¿Cuánto pagó?</label><input id="monto" name="monto" inputmode="decimal" autocomplete="off" placeholder="0.00" value="${esc(b.monto)}"${mal('monto')}>${err('monto')}</div>`;
    const proveedores = [...new Set(datos.pagos.map((p) => p.aQuien).filter(Boolean))].sort();
    const masCampos = `
      <div class="campo entero"><span class="campo__etiqueta">¿Cómo pagó?</span>${pildoras('medio', D.medios.map((m) => [m.id, m.nombre]), b.medio, '¿Cómo pagó?')}${err('medio')}</div>
      <div class="campo"><label for="fecha">¿Cuándo pagó?</label><input id="fecha" type="date" max="${isoDia(Date.now())}" value="${esc(b.fecha)}"${mal('fecha')}>${err('fecha')}</div>
      <div class="campo"><label for="aquien">¿A quién le pagó? <span class="texto-suave">(si quiere)</span></label><input id="aquien" list="proveedores" value="${esc(b.aQuien)}" autocomplete="off"><datalist id="proveedores">${proveedores.map((x) => `<option value="${esc(x)}">`).join('')}</datalist></div>
      <div class="campo entero"><label for="detalle">Nota <span class="texto-suave">(si quiere)</span></label><input id="detalle" placeholder="${b.tipo === 'compra' ? 'Por ejemplo: arroz, azúcar y aceite' : 'Por ejemplo: recibo de noviembre'}" value="${esc(b.detalle)}"></div>
      ${b.tipo === 'gasto' && puede.repetidos() ? `<label class="casilla entero"><input type="checkbox" id="repite"${b.repite ? ' checked' : ''}><span>Lo pago todos los meses: recuérdemelo el día ${new Date(b.fecha + 'T12:00').getDate() || ''}</span></label>` : ''}`;
    const resumen = `<button type="button" class="gx-resumen" data-accion="mas-datos" aria-expanded="${b.mas}">${icono('calendar')}<span>${esc(b.fecha === isoDia(Date.now()) ? 'Hoy' : fechaCorta(new Date(b.fecha + 'T12:00')))}, ${esc(medio(b.medio).nombre)}${b.aQuien ? `, ${esc(b.aQuien)}` : ''}${b.repite ? ', se repite' : ''}</span><span class="gx-resumen__mas">Más datos ${icono(b.mas ? 'chevron-down' : 'chevron-right')}</span></button>
      ${b.mas ? `<div class="formulario gx-mas">${masCampos}</div>` : ''}`;
    let cuerpo;
    if (vista.forma === '1') {
      cuerpo = `<div class="campo"><span class="campo__etiqueta">${esc(pregunta)}</span>${tiles}</div>${campoMonto}${resumen}`;
    } else if (vista.forma === '2') {
      if (b.paso === 1) {
        const c = aCentimos(b.monto);
        cuerpo = `<div class="gx-teclado-caja"><span class="cifra__etiqueta">${general ? '¿Cuánto pagó?' : `¿Cuánto ${b.tipo === 'compra' ? 'pagó por la compra' : 'gastó'}?`}</span><output class="gx-pantalla" aria-live="polite">${c ? soles(c) : 'S/ 0.00'}</output>${err('monto')}
          <div class="gx-teclado" role="group" aria-label="Teclado">${['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0'].map((k) => `<button type="button" data-tecla="${k}">${k}</button>`).join('')}<button type="button" data-tecla="borrar" aria-label="Borrar">${icono('delete')}</button></div></div>`;
      } else {
        cuerpo = `<button type="button" class="gx-monto-elegido" data-accion="volver-monto">${esc(soles(aCentimos(b.monto) || 0))}<span>Cambiar</span></button><div class="campo"><span class="campo__etiqueta">${esc(pregunta)}</span>${tiles}</div>${resumen}`;
      }
    } else {
      cuerpo = `<div class="campo"><span class="campo__etiqueta">${esc(pregunta)}</span>${tiles}</div><div class="formulario">${campoMonto.replace('class="campo campo--monto"', 'class="campo campo--monto entero"')}${masCampos}</div>`;
    }
    const boton = vista.forma === '2' && b.paso === 1 ? `<button type="button" class="btn btn-1 btn-ancho" data-accion="siguiente">${general ? 'Siguiente: qué pagó' : `Siguiente: en qué ${b.tipo === 'compra' ? 'compró' : 'gastó'}`}${icono('chevron-right')}</button>` : `<button type="submit" class="btn btn-1 btn-ancho">Guardar</button>`;
    return `<div class="pagina pagina--angosta" data-gastos><a class="volver" href="#gastos">${icono('arrow-left')}Gastos y compras</a>
      <div class="cabeza"><div class="cabeza__titulo"><h1>${esc(b.del ? 'Pagué otra cifra' : titulo)}</h1>${b.del ? `<p class="cabeza__sub">${esc(b.detalle || b.categoria)}: cambie lo que pagó de verdad</p>` : ''}</div></div>
      <form class="tarjeta gx-form" novalidate data-anotar>${queTipo}${cuerpo}<div class="gastos-pie pie-fijo">${b.error && b.campo === 'general' ? `<p class="campo__error" role="alert">${esc(b.error)}</p>` : ''}${boton}</div></form></div>`;
  }
  function validar(b) {
    const c = aCentimos(b.monto);
    if (!c) return ['monto', 'Escriba cuánto pagó, por ejemplo 35 o 35.50.'];
    if (!b.categoria) return ['categoria', b.tipo === 'compra' ? 'Toque qué compró.' : 'Toque en qué gastó.'];
    if (!b.fecha) return ['fecha', 'Elija el día en que pagó.'];
    if (b.fecha > isoDia(Date.now())) return ['fecha', 'Ese día todavía no llega. Elija hoy o un día anterior.'];
    if (!b.medio) return ['medio', 'Elija cómo pagó.'];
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
      const foco = document.getElementById(b.campo === 'categoria' ? '' : b.campo) || document.querySelector('.campo__error');
      if (foco) (foco.focus ? foco.focus() : null), foco.scrollIntoView({ block: 'center' });
      return;
    }
    if (datos.pagos.some((p) => p.op === b.op)) return; // dos toques en «Guardar»: un solo pago (RNF-DIS-02)
    const hoy = b.fecha === isoDia(Date.now());
    const p = { id: uid(), op: b.op, tipo: b.tipo, categoria: b.categoria, monto: aCentimos(b.monto), medio: b.medio, aQuien: b.aQuien.trim(), detalle: b.detalle.trim(), fecha: hoy ? Date.now() : new Date(b.fecha + 'T12:00').getTime(), conHora: hoy, por: vista.rol, anulado: null, repetido: null, mes: null };
    datos.pagos.unshift(p);
    if (b.del) { p.repetido = b.del.r; p.mes = b.del.mes; datos.decisiones.push({ repetido: b.del.r, mes: b.del.mes, decision: 'pagado', pago: p.id }); }
    if (b.repite && b.tipo === 'gasto') {
      const r = { id: uid(), categoria: p.categoria, monto: p.monto, medio: p.medio, dia: new Date(p.fecha).getDate(), aQuien: p.aQuien, detalle: p.detalle, desde: mesDe(p.fecha), activo: true };
      datos.repetidos.push(r);
      p.repetido = r.id; p.mes = mesDe(p.fecha);
      datos.decisiones.push({ repetido: r.id, mes: p.mes, decision: 'pagado', pago: p.id });
    }
    guardar();
    consejo = { tipo: p.tipo, categoria: p.categoria, monto: p.monto };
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
      <div class="cabeza"><div class="cabeza__titulo"><h1>${esc(p.detalle || p.categoria)}</h1><p class="cabeza__sub">${esc(t.bajada)}</p></div></div>
      ${p.anulado ? `<div class="aviso aviso--mal">${icono('ban')}<span><strong>Anulado.</strong> Ya no cuenta en sus cuentas.</span></div>` : ''}
      <div class="tarjeta"><div class="cifra cifra--grande"><span class="cifra__etiqueta">Monto</span><span class="cifra__valor">${soles(p.monto)}</span></div>
        <div class="desglose">
          ${p.anulado ? fila('Se anuló', esc(`${dia(p.anulado.fecha)}, ${hora(p.anulado.fecha)}`)) + fila('Motivo', esc(p.anulado.motivo)) : ''}
          ${fila('Fecha', esc(p.conHora ? `${dia(p.fecha)}, ${hora(p.fecha)}` : dia(p.fecha)))}
          ${p.detalle ? fila('Categoría', esc(p.categoria)) : ''}
          ${fila('Le pagó a', p.aQuien ? esc(p.aQuien) : nada())}
          ${fila('Pagó con', `<span class="con-icono">${icono(iconoMedio(p.medio))}${esc(medio(p.medio).nombre)}</span>`)}
          ${fila('Lo anotó', esc(quien))}
          ${p.repetido ? fila('Se repite', 'Cada mes') : ''}
        </div></div>
      ${!p.anulado && puede.anular() ? `<div><button type="button" class="btn btn-2" data-accion="anular" data-id="${p.id}">${icono('ban')}Anular ${p.tipo === 'compra' ? 'la compra' : 'el gasto'}</button></div>` : ''}
    </div>`;
  }
  function ventanaAnular(id) {
    const p = datos.pagos.find((x) => x.id === id);
    if (!p || p.anulado || document.querySelector('.modal-fondo')) return;
    const nombre = p.tipo === 'compra' ? 'la compra' : 'el gasto';
    const fondo = document.createElement('div');
    fondo.className = 'modal-fondo';
    fondo.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-label="Anular ${nombre}"><header class="modal__cabeza"><h2>Anular ${nombre}</h2><button type="button" class="btn-ico" data-cerrar aria-label="Cerrar">${icono('x')}</button></header>
      <div class="modal__cuerpo"><p>Ya no contará en sus cuentas. No se borra: queda guardado como anulado, con su motivo.</p><div class="campo"><label for="motivo">¿Por qué lo anula?</label><input id="motivo" placeholder="Por ejemplo, lo registré dos veces"><p class="campo__error" id="err-motivo" hidden>Escriba el motivo.</p></div></div>
      <footer class="modal__pie"><button type="button" class="btn btn-2" data-cerrar>Volver</button><button type="button" class="btn btn-1" data-confirmar>Anular</button></footer></div>`;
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
    const scroll = document.getElementById('contenido') ? document.getElementById('contenido').scrollTop : 0;
    document.getElementById('app').innerHTML = marco(html);
    if (location.hash.startsWith('#gastos/nuevo') && borrador && !borrador.error) {
      const m = document.getElementById('monto');
      if (m && !m.value) m.focus({ preventScroll: true });
    } else document.getElementById('contenido').scrollTop = scroll;
    // Lo recién guardado: arriba queda el consejero a la vista, y su fila se marca un momento sin mover la pantalla
    if (document.querySelector('tr.fila--nueva')) { document.getElementById('contenido').scrollTop = 0; setTimeout(() => { resaltar = null; }, 1800); }
    document.body.dataset.listo = 'si';
  }

  // ---------- Lo que toca la persona ----------
  document.addEventListener('click', (e) => {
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
      borrador.categoria = d.categoria;
      if (borrador.campo === 'categoria') borrador.error = null;
      pintar();
      if (vista.forma === '1') { const m = document.getElementById('monto'); if (m && !m.value) m.focus(); }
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
    if (accion === 'cero') { datos = { pagos: [], ventasPorDia: {}, repetidos: [], decisiones: [] }; consejo = null; borrador = null; guardar(); avisoFlotante('El prototipo empezó de cero.'); location.hash = '#gastos'; return pintar(); }
    if (accion === 'cerrar-consejo') { consejo = null; return pintar(); }
    if (accion === 'mas-datos' && borrador) { leerCampos(); borrador.mas = !borrador.mas; return pintar(); }
    if (accion === 'siguiente' && borrador) {
      if (!aCentimos(borrador.monto)) { borrador.campo = 'monto'; borrador.error = 'Escriba cuánto pagó, por ejemplo 35 o 35.50.'; return pintar(); }
      borrador.paso = 2; borrador.error = null; return pintar();
    }
    if (accion === 'volver-monto' && borrador) { borrador.paso = 1; return pintar(); }
    if (accion === 'anular') return ventanaAnular(d.id);
    if (accion === 'quitar-repetido') { const r = datos.repetidos.find((y) => y.id === d.r); if (r) { r.activo = false; guardar(); avisoFlotante('Ya no se lo recordamos. Lo anotado sigue.'); pintar(); } return; }
    if (accion === 'ya-pague' || accion === 'no-pague' || accion === 'otra-cifra') {
      const r = datos.repetidos.find((y) => y.id === d.r);
      if (!r || datos.decisiones.some((y) => y.repetido === r.id && y.mes === d.mes && !(y.decision === 'pagado' && pagoAnulado(y.pago)))) return pintar();
      if (accion === 'no-pague') { datos.decisiones.push({ repetido: r.id, mes: d.mes, decision: 'no_pagado', pago: null }); guardar(); avisoFlotante(`${r.detalle || r.categoria}: no se anotó nada este mes.`); return pintar(); }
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
    const rep = document.getElementById('repite');
    if (rep) borrador.repite = rep.checked;
  }
  document.addEventListener('input', (e) => {
    if (!borrador) return;
    if (e.target.id === 'monto') { borrador.monto = e.target.value; if (borrador.campo === 'monto' && borrador.error) { borrador.error = null; e.target.removeAttribute('aria-invalid'); const er = document.getElementById('err-monto'); if (er) er.remove(); } }
    if (e.target.id === 'aquien') borrador.aQuien = e.target.value;
    if (e.target.id === 'detalle') borrador.detalle = e.target.value;
  });
  document.addEventListener('change', (e) => {
    const t = e.target;
    if (t.name === 'periodo') { vista.periodo = t.value; vista.pagina = 1; return pintar(); }
    if (t.name === 'tipo') { vista.tipo = t.value; vista.pagina = 1; return pintar(); }
    if (!borrador) return;
    leerCampos();
    if (t.name === 'tipo-pago') { borrador.tipo = t.value; if (!D.categorias[t.value].some((c) => c.nombre === borrador.categoria)) borrador.categoria = ''; return pintar(); }
    if (t.name === 'medio') { borrador.medio = t.value; return pintar(); }
    if (t.id === 'fecha' || t.id === 'repite') { if (borrador.campo === 'fecha') borrador.error = null; return pintar(); }
  });
  document.addEventListener('submit', (e) => {
    if (!e.target.matches('[data-anotar]')) return;
    e.preventDefault();
    leerCampos();
    anotar();
  });
  document.addEventListener('keydown', (e) => {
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

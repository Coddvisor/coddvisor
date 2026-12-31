/* Coddvisor Talento, prototipo: las pantallas.
   Una sola página con rutas en el «#». Dos lados: quien busca trabajo y quien
   busca gente. La barra de abajo (modo de prueba) cambia de lado y adelanta
   el reloj para probar plazos. Los datos salen de datos.js y almacen.js. */

(function () {
  'use strict';
  var D = window.TALENTO_DATOS;
  var A = window.TalentoAlmacen;
  var P = D.parametros;
  var raiz = document.getElementById('app');
  var dinero = new Intl.NumberFormat(D.pais.idioma, { style: 'currency', currency: D.pais.moneda, maximumFractionDigits: 0 });
  var relativo = new Intl.RelativeTimeFormat(D.pais.idioma, { numeric: 'auto' });

  // ---------- Ayudas ----------
  function h(t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function E() { return A.estado; }
  function cuando(dia) { return relativo.format(dia - E().hoy, 'day'); }
  function fecha(dia) { return new Date(dia * 86400000).toLocaleDateString(D.pais.idioma, { day: 'numeric', month: 'long', timeZone: 'UTC' }); }
  // En español el mes va en minúscula; algunos navegadores lo dan con mayúscula cuando va solo.
  function mes(dia) { return new Date(dia * 86400000).toLocaleDateString(D.pais.idioma, { month: 'long', timeZone: 'UTC' }).toLowerCase(); }
  function periodo(clave) { return D.periodosSueldo.filter(function (p) { return p.clave === clave; })[0].texto; }
  function sueldo(s) {
    var monto = s.tipo === 'rango' && s.max > s.min ? dinero.format(s.min) + ' a ' + dinero.format(s.max) : dinero.format(s.min);
    return '<span class="sueldo">' + h(monto) + ' <small>' + h(periodo(s.periodo)) + '</small></span>';
  }
  function oficio(clave) { return A.oficioPorClave(clave); }
  function tipoPuesto(clave) { return D.tiposDePuesto.filter(function (t) { return t.clave === clave; })[0] || D.tiposDePuesto[0]; }
  function estudiosTexto(clave) { var x = D.estudios.filter(function (e) { return e.clave === clave; })[0]; return x ? x.texto : 'Sin dato'; }
  function unicos(l) { return l.filter(function (x, i) { return l.indexOf(x) === i; }); }
  // El pago de una opción, con «Subvención» delante si son prácticas.
  function pagoDe(o) { return (tipoPuesto(o.tipo).practicas ? '<span class="nota">Subvención </span>' : '') + sueldo(o.sueldo); }
  // El pago de la primera opción y cuántas más hay.
  function pagoResumen(a) {
    var ops = A.opcionesDe(a);
    return pagoDe(ops[0]) + (ops.length > 1 ? ' <span class="nota">y ' + (ops.length - 1) + (ops.length === 2 ? ' opción más' : ' opciones más') + '</span>' : '');
  }
  function nombreOpcion(o) { return tipoPuesto(o.tipo).corto + ', ' + o.jornada.toLowerCase(); }
  // Rellena {clave} con sus valores; lo que no viene queda a la vista para notarlo.
  // Una hora como «9:00 a. m.» al final de una frase no lleva otro punto.
  function rellenar(t, v) { return String(t).replace(/\{(\w+)\}/g, function (m, k) { return v[k] === undefined ? m : v[k]; }).replace(/([ap]\. m\.)\./g, '$1'); }
  // Cuántas personas busca un aviso (D.personasDelAviso). En pantalla nunca se dice «vacante».
  var PA = D.personasDelAviso;
  function contratadosEn(a) { return E().postulaciones.filter(function (p) { return p.avisoId === a.id && p.etapa === 'contratado'; }).length; }
  function textoBuscan(a) {
    var n = Number(a.vacantes) || 1, k = Math.min(contratadosEn(a), n), m = n - k;
    if (k >= n) return ''; // ya eligieron a todas: la tarjeta no dice cuántas buscan
    if (k > 0) return rellenar(m === 1 ? PA.yaEligieronUnaMas : PA.yaEligieron, { k: k, m: m });
    return n === 1 ? PA.una : rellenar(PA.varias, { n: n });
  }
  function personasDeOpcion(n) { return rellenar(Number(n) === 1 ? PA.opcionUna : PA.opcionVarias, { n: n }); }
  // Una opción del aviso: su pago, a quién busca, horario y cuántas personas.
  function filaOpcion(o, extra) {
    var t = tipoPuesto(o.tipo);
    return '<div class="opcion-aviso"><div class="opcion-aviso-pago">' + (o.sueldo.min > 0 ? pagoDe(o) : '<span class="nota">' + h(t.elPago.charAt(0).toUpperCase() + t.elPago.slice(1)) + ' aparece aquí</span>') + '</div><div class="fila">' +
      '<span class="etiqueta ' + (t.practicas ? 'etiqueta-marca' : '') + '">' + h(t.corto) + '</span>' + (o.jornada ? '<span class="etiqueta">' + icono('reloj') + h(o.jornada) + '</span>' : '') +
      '<span class="etiqueta">' + icono('usuarios') + h(personasDeOpcion(o.vacantes)) + '</span></div>' + (extra || '') + '</div>';
  }
  // ---------- Dónde: el catálogo de ubigeo ----------
  // Un lugar se guarda con su código: «150122» es un distrito y «prov:1501» es toda una provincia. El nombre solo se
  // muestra, porque se repite (hay cuatro Miraflores). Los avisos de ejemplo traen el nombre del distrito: se llevan al
  // código con las provincias de datos.js, y si no, con el nombre cuando es único.
  var UB = window.TALENTO_UBIGEO, ubDep = {}, ubProv = {}, ubDis = {}, ubPorNombre = {}, codigoDeMuestra = {}, muestraDeCodigo = {};
  UB.departamentos.forEach(function (x) { ubDep[x[0]] = x[1]; });
  UB.provincias.forEach(function (x) { ubProv[x[0]] = x[1]; });
  UB.distritos.forEach(function (x) { ubDis[x[0]] = x[1]; var k = A.normalizar(x[1]); (ubPorNombre[k] = ubPorNombre[k] || []).push(x[0]); });
  D.provincias.forEach(function (pr) {
    pr.distritos.forEach(function (d) {
      var buscado = A.normalizar(d === 'Cercado de Lima' ? 'Lima' : d);
      var hallado = (ubPorNombre[buscado] || []).filter(function (c) { return c.indexOf(pr.ubigeo) === 0; })[0];
      if (hallado) { codigoDeMuestra[d] = hallado; muestraDeCodigo[hallado] = d; }
    });
  });
  function codigoDeDistrito(nombre) {
    if (codigoDeMuestra[nombre]) return codigoDeMuestra[nombre];
    var u = ubPorNombre[A.normalizar(nombre)] || [];
    return u.length === 1 ? u[0] : '';
  }
  // Acepta un lugar con el formato viejo («prov:Lima», «Miraflores») y lo lleva a código.
  function lugarComoCodigo(v) {
    if (!v) return '';
    if (v.indexOf('prov:') === 0) {
      var r = v.slice(5);
      if (/^\d{4}$/.test(r)) return v;
      var pr = D.provincias.filter(function (x) { return x.nombre === r; })[0];
      return pr ? 'prov:' + pr.ubigeo : '';
    }
    return /^\d{6}$/.test(v) ? v : codigoDeDistrito(v);
  }
  function nombreDeDistrito(codigo) { return muestraDeCodigo[codigo] || ubDis[codigo] || ''; }
  function provinciaDe(distrito) {
    var c = codigoDeDistrito(distrito);
    return c ? ubProv[c.slice(0, 4)] : '';
  }
  function coincideLugar(elegido, distrito) {
    var e = lugarComoCodigo(elegido);
    if (!elegido) return true;
    if (!e) return false;
    var c = codigoDeDistrito(distrito);
    if (e.indexOf('prov:') === 0) return !!c && c.slice(0, 4) === e.slice(5);
    return c === e;
  }
  // Cuántos avisos activos hay en cada provincia y distrito: sirve para mostrar primero donde hay trabajo.
  function avisosPorLugar() {
    var n = {};
    E().avisos.forEach(function (a) {
      if (a.estado !== 'activo') return;
      var c = codigoDeDistrito(lugarDe(a).distrito);
      if (!c) return;
      n[c] = (n[c] || 0) + 1; n['prov:' + c.slice(0, 4)] = (n['prov:' + c.slice(0, 4)] || 0) + 1;
    });
    return n;
  }
  function opcionesLugar(elegido, conProvincias) {
    function op(v, t) { return '<option value="' + h(v) + '"' + (elegido === v ? ' selected' : '') + '>' + h(t) + '</option>'; }
    var varias = D.provincias.filter(function (p) { return p.distritos.length > 1; }), unicas = D.provincias.filter(function (p) { return p.distritos.length === 1; });
    return varias.map(function (p) {
      return '<optgroup label="Provincia de ' + h(p.nombre) + '">' + (conProvincias ? op('prov:' + p.nombre, 'Toda la provincia de ' + p.nombre) : '') + p.distritos.map(function (d) { return op(d, d); }).join('') + '</optgroup>';
    }).join('') + (unicas.length ? '<optgroup label="Otras provincias">' + unicas.map(function (p) { return op(p.distritos[0], p.nombre + ' (provincia)'); }).join('') + '</optgroup>' : '');
  }
  // Un distrito con su provincia: «Miraflores, Lima». Si el distrito y la provincia se llaman igual, sale uno solo.
  function etiquetaDistrito(d) { var pr = provinciaDe(d); return !pr || pr === d ? d : d + ', ' + pr; }
  // Lo que se muestra de un lugar elegido: una provincia entera o un distrito con su provincia.
  function etiquetaLugar(v) {
    var c = lugarComoCodigo(v);
    if (!v) return 'Todo el Perú';
    if (!c) return v;
    if (c.indexOf('prov:') === 0) return 'Toda la provincia de ' + ubProv[c.slice(5)];
    var pr = ubProv[c.slice(0, 4)], d = ubDis[c];
    return d === pr ? d + ' (provincia)' : d + ', ' + pr;
  }
  // Los lugares que van con lo escrito: provincias enteras y distritos, primero donde hay avisos. Sin texto, solo donde hay avisos.
  function lugaresPosibles(texto) {
    var q = A.normalizar(texto).replace(/[,]+/g, ' ').replace(/\s+/g, ' ').trim(), pal = q ? q.split(' ') : [], con = avisosPorLugar(), r = [];
    function prefijo(t, w) { return A.normalizar(t).split(/[^a-z0-9]+/).some(function (x) { return x.indexOf(w) === 0; }); }
    function puntaje(nombre, prov, dep) {
      var n = A.normalizar(nombre), todo = [nombre, prov, dep].join(' ');
      if (!pal.every(function (w) { return prefijo(todo, w); })) return 0;
      return (n === q ? 40 : n.indexOf(q) === 0 ? 30 : prefijo(nombre, pal[0]) ? 20 : 10);
    }
    UB.provincias.forEach(function (x) {
      var dep = ubDep[x[0].slice(0, 2)], cod = 'prov:' + x[0], k = !q ? (con[cod] ? 1 : 0) : puntaje(x[1], '', dep);
      if (!k) return;
      var nd = UB.distritos.filter(function (d) { return d[0].indexOf(x[0]) === 0; }).length;
      r.push({ p: k + 6 + (con[cod] ? 5 : 0), valor: cod, texto: 'Toda la provincia de ' + x[1], nota: 'Departamento de ' + dep + ', ' + nd + (nd === 1 ? ' distrito' : ' distritos') });
    });
    if (q) UB.distritos.forEach(function (x) {
      var prov = ubProv[x[0].slice(0, 4)], dep = ubDep[x[0].slice(0, 2)], k = puntaje(x[1], prov, dep);
      if (!k) return;
      r.push({ p: k + (con[x[0]] ? 5 : 0), valor: x[0], texto: x[1] === prov ? x[1] + ' (provincia y distrito)' : x[1] + ', ' + prov, nota: 'Departamento de ' + dep });
    });
    return r.sort(function (a, b) { return b.p - a.p || (a.texto < b.texto ? -1 : 1); }).slice(0, 10);
  }
  function contratoTexto(a) { var k = A.contratoDe(a); return (D.contratos.filter(function (c) { return c.clave === k; })[0] || {}).texto || ''; }
  function modalidad(clave) { return D.modalidades.filter(function (m) { return m.clave === clave; })[0] || D.modalidades[0]; }
  function lugarDe(a) { return a.lugar || { modalidad: 'presencial', direccion: '', distrito: a.distrito, referencia: '' }; }
  // Dónde es, como lo ve cualquiera: el distrito y, si no es presencial, la modalidad.
  function dondePublico(a) { var l = lugarDe(a); return etiquetaDistrito(l.distrito) + (l.modalidad !== 'presencial' ? ', ' + modalidad(l.modalidad).texto.toLowerCase() : ''); }
  function enlaceMapa(l) { return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(l.direccion + ', ' + l.distrito + ', ' + D.pais.nombre); }
  // Un monto mínimo: sin céntimos si es entero; con céntimos si no (el mínimo por hora).
  function plata(x) { return Math.abs(x - Math.round(x)) < 0.005 ? dinero.format(Math.round(x)) : soles2(x); }
  function planActual(e) { return A.cicloActual(e.id).plan; }
  // Lo que cuesta publicar «n» avisos en un mes con un plan, pagando sueltas las que falten.
  function costoDelMes(plan, n) { return plan.precioMensual + Math.max(0, n - plan.publicacionesPorMes) * D.publicacionSuelta.precio; }
  // Desde cuántas publicaciones al mes un plan sale más barato que todos los más baratos que él.
  function convieneDesde(plan) {
    var menores = D.planes.filter(function (x) { return x.precioMensual < plan.precioMensual; });
    for (var n = 1; n <= 200; n++) {
      var mejorMenor = Math.min.apply(null, menores.map(function (x) { return costoDelMes(x, n); }));
      if (costoDelMes(plan, n) < mejorMenor) return n;
    }
    return null;
  }
  function soles2(monto) { return new Intl.NumberFormat(D.pais.idioma, { style: 'currency', currency: D.pais.moneda, minimumFractionDigits: 2 }).format(monto); }
  // «Responde rápido»: responde a casi todos y en pocos días. Sale de la cifra, no de una opinión.
  function etiquetaRapido(c) {
    var R = P.respondeRapido;
    if (!c || c.dias == null || c.porcentaje < R.porcentaje || c.dias > R.dias) return '';
    return '<span class="etiqueta etiqueta-correcta">' + icono('rayo') + 'Responde rápido</span>';
  }
  function habilidadTexto(c) { var x = D.habilidades.filter(function (y) { return y.clave === c; })[0]; return x ? x.texto : c; }
  function tiempoTexto(c) { var x = D.tiemposDeTrabajo.filter(function (y) { return y.clave === c; })[0]; return x ? x.texto : ''; }
  // Las habilidades que se ofrecen: las de los oficios elegidos, las de todos y las que ya estaban marcadas.
  function habilidadesPara(oficios, marcadas) {
    return D.habilidades.filter(function (x) {
      return !x.oficios.length || marcadas.indexOf(x.clave) !== -1 || x.oficios.some(function (o) { return oficios.indexOf(o) !== -1; });
    });
  }
  function textoExperiencia(x) {
    var o = oficio(x.oficio);
    if (!o) return '';
    var resto = [x.negocio, tiempoTexto(x.tiempo)].filter(Boolean).join(', ');
    return o.nombre + (resto ? ' (' + resto + ')' : '');
  }
  // «Puedo empezar ya» vence solo: así las empresas no esperan a quien ya no está disponible.
  function disponibilidadDe(p) {
    if (p.disponibleDesde == null || E().hoy - p.disponibleDesde <= P.diasDisponibleAhora) return p.disponibilidad;
    return p.disponibilidad.filter(function (x) { return x !== 'Puedo empezar ya'; });
  }
  // Lo opcional que la persona contó, tal como lo ve la empresa. El correo nunca sale de aquí.
  function bloqueExtra(d) {
    var hs = (d.habilidades || []).map(habilidadTexto), ex = (d.experiencias || []).map(textoExperiencia).filter(Boolean);
    var js = d.jornadaBusca || [], ds = d.distritosPosibles || [];
    return (hs.length ? '<div class="fila" style="margin:var(--espacio-2) 0">' + hs.map(function (x) { return '<span class="etiqueta">' + icono('check') + h(x) + '</span>'; }).join('') + '</div>' : '') +
      (js.length ? '<p class="nota" style="margin:var(--espacio-2) 0 0">Horario que busca: ' + h(js.join(', ')) + '.</p>' : '') +
      (ds.length ? '<p class="nota" style="margin:var(--espacio-2) 0 0">Puede ir a: ' + h(ds.join(', ')) + '.</p>' : '') +
      (ex.length ? '<p class="nota" style="margin:var(--espacio-2) 0 0">Trabajó antes en: ' + h(ex.join('; ')) + '.</p>' : '');
  }
  // «Gasfitero» y «gasfitera» son lo mismo: se juntan para contar cuántos piden un oficio.
  function normalizarOficio(t) {
    return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim()
      .split(' ').map(function (w) { return D.sinonimosOficio[w] || w; }).join(' ');
  }
  function experiencia(clave) { var x = D.experiencias.filter(function (y) { return y.clave === clave; })[0]; return x ? x.texto : 'Sin dato'; }
  function sesion() {
    var s = E().sesion;
    // Una persona del equipo de Coddvisor no es una cuenta de Talento: no busca trabajo ni tiene negocio.
    if (s.papel === 'equipo') return { papel: 'equipo', equipo: personaDelEquipo(s.equipoId), cuenta: null, postulante: null, empresa: null };
    return {
      papel: s.papel,
      cuenta: s.cuentaId ? A.cuenta(s.cuentaId) : null,
      postulante: s.cuentaId ? A.postulanteDeCuenta(s.cuentaId) : null,
      empresa: s.cuentaId ? A.empresaDeCuenta(s.cuentaId) : null,
    };
  }
  function ir(ruta) {
    var nuevo = '#' + ruta;
    if (location.hash === nuevo) render(); else location.hash = nuevo;
  }
  function chips(nombre, opciones, elegidas, tipo) {
    return '<div class="chips">' + opciones.map(function (o) {
      var valor = typeof o === 'string' ? o : o.clave;
      var texto = typeof o === 'string' ? o : (o.texto || o.nombre);
      var marcado = elegidas.indexOf(valor) !== -1 ? ' checked' : '';
      return '<label class="chip"><input type="' + (tipo || 'checkbox') + '" name="' + nombre + '" value="' + h(valor) + '"' + marcado + '><span>' + h(texto) + '</span></label>';
    }).join('') + '</div>';
  }
  // Lo marcado de un grupo: casillas y radios, y las fichas de la vitrina (botones con aria-pressed).
  function valores(form, nombre) {
    var marcadas = Array.prototype.map.call(form.querySelectorAll('[name="' + nombre + '"]:checked'), function (i) { return i.value; });
    return marcadas.concat(Array.prototype.map.call(form.querySelectorAll('[data-grupo="' + nombre + '"][aria-pressed="true"]'), function (b) { return b.value; }));
  }
  // La insignia dice qué se revisó, no solo «verificado».
  // La más alta que ganó: la firma con DNI electrónico, la Ficha RUC, el RUC en el padrón o la revisión.
  function claveInsignia(e) {
    var v = e && e.verificacion;
    if (A.conRuc(e) && v.firmaDnie) return 'identidad';
    if (A.conRuc(e) && v.fichaRuc) return 'sunat';
    return A.conRuc(e) ? 'ruc' : A.verificada(e) ? 'sinRuc' : A.enRevision(e) ? 'revision' : 'ninguna';
  }
  function insignia(e) {
    var k = claveInsignia(e), t = D.verificacion.insignias[k];
    var clase = { identidad: 'etiqueta-correcta', sunat: 'etiqueta-correcta', ruc: 'etiqueta-correcta', sinRuc: 'etiqueta-marca', revision: 'etiqueta-aviso', ninguna: '' }[k];
    return '<span class="etiqueta ' + clase + '" title="' + h(t.explica) + '">' + (k === 'revision' || k === 'ninguna' ? '' : icono('escudo')) + h(t.texto) + '</span>';
  }
  // Lo que Coddvisor comprobó del negocio, punto por punto: solo lo que de verdad se comprobó.
  // El RUC 10 no se muestra a los postulantes, porque lleva el DNI de la persona dentro.
  function queRevisamos(e, paraDueno) {
    var v = e.verificacion;
    if (!v) return '';
    var items = loRevisado(e, paraDueno);
    var celularPendiente = paraDueno && !v.celularConfirmado && v.celularPor === 'equipo';
    return '<ul class="lista-check">' + items.map(function (x) { return '<li>' + icono('check') + h(x) + '</li>'; }).join('') + '</ul>' +
      (celularPendiente ? '<p class="nota" style="margin:0">Falta el celular: una persona de Coddvisor lo llama al ' + h(celularBonito(v.celular)) + ' para confirmarlo.</p>' : '') +
      (v.revisada ? '<p class="nota" style="margin:0">Revisado el ' + h(fecha(v.revisada)) + '.</p>' : '');
  }
  // Los puntos que Coddvisor comprobó, en frases. Los usan la ficha del dueño y el aviso.
  function loRevisado(e, paraDueno) {
    var v = e.verificacion, items = [];
    if (!v) return items;
    if (v.camino === 'ruc') {
      var ruc10 = A.esRucDePersona(v.ruc);
      var rucBien = v.estado === 'verificada' || (v.estadoSunat === D.verificacion.estadoQuePublica && v.condicionSunat === D.verificacion.condicionQuePublica);
      items.push((ruc10 && !paraDueno ? 'Su RUC de persona natural' : 'RUC ' + v.ruc) + (rucBien ? ': activo y habido en SUNAT' : ': lo estamos revisando'));
      if (ruc10 && !paraDueno) items.push('El número no se muestra: lleva el DNI del dueño');
    } else {
      items.push(v.estado === 'verificada' ? 'Una persona de Coddvisor revisó los datos del dueño' : 'Una persona de Coddvisor revisará los datos del dueño');
      items.push((v.estado === 'verificada' ? 'Revisó' : 'Revisará') + ' la dirección del local, en ' + e.distrito);
    }
    // Las pruebas que suben de nivel, con su fecha (propuesta del 10-dic-2026).
    if (v.fichaRuc) items.push('Ficha RUC enviada desde SUNAT con la clave del negocio, el ' + fecha(v.fichaRuc.recibida));
    if (v.firmaDnie) items.push((v.firmaDnie.como === 'titular' ? 'El titular' : 'Un representante') + ' del RUC firmó con su DNI electrónico, el ' + fecha(v.firmaDnie.fecha));
    if (v.senales) D.verificacion.pruebas.senalesSinRuc.lista.forEach(function (x) { if (v.senales[x.clave] != null) items.push(x.revisado); });
    // El correo es solo un contacto: no se muestra como comprobado (1-dic-2026).
    if (v.celularConfirmado) items.push('Celular del negocio confirmado');
    return items;
  }
  // Qué le falta al negocio para publicar. Sin verificar no se publica: así se cuida a
  // quien postula de los avisos falsos.
  function bloqueVerificacion(e) {
    var v = e.verificacion;
    if (e.cambioDeLocal && !enMiNegocio()) return avisoCambioDeLocal(e) + bloqueVerificacionBase(e);
    return bloqueVerificacionBase(e);
  }
  function enMiNegocio() { return location.hash.indexOf('#/empresa/datos') === 0; }
  function bloqueVerificacionBase(e) {
    var v = e.verificacion;
    if (A.verificada(e)) {
      if (e.verificacionPendiente) return '<div class="caja-aviso info"><span aria-hidden="true">⏳</span><div><p>' + (e.verificacionPendiente.nota ? h(e.verificacionPendiente.nota) : 'Estamos revisando su RUC.') + ' Mientras tanto sigue publicando como negocio revisado.</p>' + botonAprobar() + '</div></div>';
      if (v.celularPor === 'equipo' && !v.celularConfirmado) return '<div class="caja-aviso info" role="status"><span aria-hidden="true">👤</span><div><p>Una persona de Coddvisor lo llama al ' + h(celularBonito(v.celular)) + ' para confirmar su celular.' + (A.avisosActivosDe(e.id).length ? ' Sus avisos siguen publicados.' : '') + '</p>' + notaDelEquipo() + '</div></div>';
      if (A.conRuc(e)) return avisoPlazoFicha(e);
      return '<div class="caja-aviso info"><span aria-hidden="true">✓</span><p>¿Ya sacó su RUC? <a href="#/empresa/datos">Regístrelo</a>: sus avisos llevarán la insignia «' + h(D.verificacion.insignias.ruc.texto) + '» y podrá tener más de ' + P.avisosActivosSinRuc + ' avisos activos a la vez.</p></div>';
    }
    if (A.enRevision(e)) {
      return '<div class="caja-aviso atencion" role="status"><span aria-hidden="true">⏳</span><div><p><strong>Estamos revisando su negocio.</strong> Podrá publicar en cuanto terminemos, normalmente en ' + D.verificacion.diasDeRevision + (D.verificacion.diasDeRevision === 1 ? ' día' : ' días') + '. ' + (v.celularPor === 'equipo' && !v.celularConfirmado ? 'También lo llamamos para confirmar su celular.' : 'Si falta algo, le escribimos a su celular.') + '</p>' +
        (v.nota ? '<p class="nota">' + h(v.nota) + '</p>' : '') + botonAprobar() + '</div></div>';
    }
    return '<div class="caja-aviso atencion"><span aria-hidden="true">🛡</span><div><p><strong>Antes de publicar, compruebe que su negocio es real.</strong> Toma dos minutos y cuida a quienes postulan.</p><p><a class="boton-2" href="#/empresa/datos">Verificar mi negocio</a></p></div></div>';
  }
  // En el prototipo no hay equipo que revise: este botón hace de equipo. Sin RUC, el equipo
  // aprueba solo con las señales mínimas (propuesta del 10-dic-2026).
  function botonAprobar() {
    var falta = senalesQueFaltan(sesion().empresa);
    if (falta > 0) return '<p class="nota">' + (faltaLaDelEquipo(sesion().empresa) && falta === 1 ? 'Falta la señal del equipo: una persona de Coddvisor lo llama o le hace una videollamada.' : 'Le ' + (falta === 1 ? 'falta 1 señal' : 'faltan ' + falta + ' señales') + ' para que el equipo pueda aprobarlo. Súmelas en <a href="#/empresa/datos">Mi negocio</a>.') + '</p>';
    return notaDelEquipo();
  }
  function marcarSenal(clave, e) {
    e = e || sesion().empresa;
    var delEquipo = sesion().papel === 'equipo';
    A.cambiar(function (est) { var v = e.verificacion; v.senales = v.senales || {}; v.senales[clave] = est.hoy; if (delEquipo) anotarEquipo('Hizo una señal de la verificación de ' + e.nombre); });
    render();
    var falta = senalesQueFaltan(e);
    if (delEquipo) { flotante(falta ? 'Listo. ' + (falta === 1 ? 'Falta 1 señal.' : 'Faltan ' + falta + ' señales.') : 'Listo: ya tiene las señales. Puede aprobarlo.'); return; }
    flotante(!falta ? 'Listo: ya tiene las señales. Una persona de Coddvisor lo revisa.'
      : faltaLaDelEquipo(e) && falta === 1 ? 'Listo. Falta la señal del equipo: una persona de Coddvisor lo llama o le hace una videollamada.'
      : 'Listo. Le ' + (falta === 1 ? 'falta 1 señal.' : 'faltan ' + falta + ' señales.'));
  }
  // Lo que antes eran botones «Prototipo: el equipo...»: ahora lo hace el equipo en su panel (#/equipo/cola).
  function notaDelEquipo() { return '<p class="nota">' + h(D.equipoCoddvisor.textos.loHaceElEquipo) + '</p>'; }
  // El plazo de la Ficha RUC en palabras: «quedan 12 días», «queda 1 día», «vence hoy».
  function textoQuedan(n) { return n <= 0 ? 'vence hoy' : n === 1 ? 'queda 1 día' : 'quedan ' + n + ' días'; }
  function avisoPlazoFicha(e) {
    var pl = A.plazoFichaRuc(e), T = D.verificacion.pruebas.fichaRuc.textos;
    if (!pl) return '';
    if (pl.vencido) return '<div class="caja-aviso peligro" role="status"><span aria-hidden="true">⏸</span><div><p>' + h(T.pausados) + '</p>' + (enMiNegocio() ? '' : '<p><a class="boton-2" href="#/empresa/datos">Enviar mi Ficha RUC</a></p>') + '</div></div>';
    var urgente = pl.quedan <= D.verificacion.pruebas.fichaRuc.avisarDesdeDias;
    return '<div class="caja-aviso ' + (urgente ? 'atencion' : 'info') + '" role="status"><span aria-hidden="true">📄</span><div><p>' + h(rellenar(T.plazo, { fecha: fecha(pl.vence), quedan: textoQuedan(pl.quedan) })) + '</p>' + (enMiNegocio() ? '' : '<p><a class="boton-2" href="#/empresa/datos">Enviar mi Ficha RUC</a></p>') + '</div></div>';
  }
  // Por qué no puede publicar, o null si puede.
  function motivoSinPublicar(e) {
    if (!A.verificada(e)) return 'Primero verifique su negocio en «Mi negocio».';
    if (A.fichaRucVencida(e)) return D.verificacion.pruebas.fichaRuc.textos.noPublica;
    return null;
  }
  // Cuántas señales le faltan a un negocio sin RUC en revisión. Cero si no aplica.
  function senalesQueFaltan(e) {
    if (!e || !A.enRevision(e) || e.verificacion.camino !== 'sinRuc') return 0;
    var S = D.verificacion.pruebas.senalesSinRuc, tiene = e.verificacion.senales || {};
    var hechas = S.lista.filter(function (x) { return tiene[x.clave] != null; });
    var delEquipo = hechas.filter(function (x) { return x.delEquipo; }).length;
    return Math.max(0, S.minimas - hechas.length, (S.minimasDelEquipo || 0) - delEquipo);
  }
  // Si lo que falta es una señal del equipo: el dueño ya hizo lo suyo y espera la llamada.
  function faltaLaDelEquipo(e) {
    if (!senalesQueFaltan(e)) return false;
    var S = D.verificacion.pruebas.senalesSinRuc, tiene = e.verificacion.senales || {};
    return S.lista.filter(function (x) { return x.delEquipo && tiene[x.clave] != null; }).length < (S.minimasDelEquipo || 0);
  }
  // Un código corto que dura el día: va en el correo de la Ficha, en la declaración firmada, en el
  // mensaje del pago y en el papel de la foto. En el sistema real lo genera el servidor, de un solo uso.
  function codigoDelDia(e) {
    var base = e.id + ':' + E().hoy, n = 7;
    for (var i = 0; i < base.length; i++) n = (n * 31 + base.charCodeAt(i)) % 1000000;
    return ('000000' + n).slice(-6);
  }
  // Los pasos, la dirección de un solo uso y los botones de prueba de la Ficha RUC.
  // v: la verificación, para decir por qué no se aceptó una Ficha. conRevision: si se ofrece la Ficha que no se
  // revisa sola y espera al equipo (solo a un negocio ya verificado: 10-dic-2026, el panel del equipo).
  function cuerpoFicha(cod, v, conRevision) {
    var PR = D.verificacion.pruebas;
    return '<ol class="pasos-prueba">' + PR.fichaRuc.pasos.map(function (x) { return '<li>' + h(x) + '</li>'; }).join('') + '</ol>' +
      '<p class="direccion-unica"><span class="cifra">ficha-' + cod + '@' + h(PR.fichaRuc.dominio) + '</span></p>' +
      '<p class="nota">Revisamos la firma de SUNAT, que sea de su RUC y de las últimas ' + PR.fichaRuc.horasDeVigencia + ' horas. No guardamos el PDF. Nunca le pediremos su clave.</p>' +
      (v && v.fichaNoAceptada ? '<div class="caja-aviso atencion" role="status"><span aria-hidden="true">📄</span><p>' + h(rellenar(EQ.textos.fichaNoAceptada, { motivo: v.fichaNoAceptada.motivo })) + '</p></div>' : '') +
      '<div class="fila"><button class="boton-3" type="button" data-accion="ficha-llego">Prototipo: llegó la Ficha firmada</button><button class="boton-texto" type="button" data-accion="ficha-otra">Prototipo: llegó la Ficha de otro RUC</button>' +
      (conRevision ? '<button class="boton-texto" type="button" data-accion="ficha-por-revisar">Prototipo: llegó reenviada y no se revisa sola</button>' : '') + '</div>';
  }
  // Un cargo de apoyo (quien administra, quien lleva las cuentas): no firma por el negocio.
  function esCargoDeApoyo(v) {
    var c = D.verificacion.cargos.filter(function (x) { return x.texto === v.cargo; })[0];
    return !c || c.representa === false;
  }
  // Las pruebas que suben de nivel. Con RUC: la Ficha RUC y, después, la firma con DNI electrónico.
  // Sin RUC y en revisión: las señales. Cada tarjeta dice qué prueba y qué no.
  function bloquePruebas(e) {
    var v = e.verificacion, PR = D.verificacion.pruebas, cod = codigoDelDia(e);
    if (!v || e.verificacionPendiente) return '';
    // Un cargo de apoyo con RUC espera que el equipo confirme con el titular. Si envía la Ficha RUC, queda
    // verificado sin esa llamada: muestra que maneja el RUC con permiso del dueño (10-dic-2026).
    if (A.enRevision(e) && v.camino === 'ruc' && !v.fichaRuc && PR.fichaRuc.liberaCargoDeApoyo && esCargoDeApoyo(v)) {
      return '<div class="prueba"><div class="fila entre"><h3>Publique sin esperar la llamada</h3><span class="etiqueta">Gratis, unos 3 minutos</span></div>' +
        '<p class="nota">Si usted maneja el RUC del negocio en SUNAT, con la clave que le dio el dueño, envíe la Ficha RUC: muestra que publica con su permiso, y no hace falta que lo llamemos. Si no la tiene a mano, espere nuestra llamada.</p>' +
        cuerpoFicha(cod) + '</div>';
    }
    if (A.conRuc(e)) {
      var html = '';
      // La Ficha que llegó y no se revisó sola espera al equipo: el plazo no corre mientras tanto.
      if (!v.fichaRuc && v.fichaPorRevisar) {
        html += '<div class="prueba"><div class="fila entre"><h3>Llegó su Ficha RUC</h3><span class="etiqueta">En revisión</span></div>' +
          '<p class="nota">' + h(EQ.textos.fichaEnRevision) + '</p>' + notaDelEquipo() + '</div>';
      } else if (!v.fichaRuc) {
        var pl = A.plazoFichaRuc(e);
        html += '<div class="prueba"><div class="fila entre"><h3>' + (pl ? 'Envíe su Ficha RUC de SUNAT' : 'Sume la Ficha RUC de SUNAT') + '</h3><span class="etiqueta' + (pl && pl.vencido ? ' etiqueta-error' : pl ? ' etiqueta-aviso' : '') + '">' +
          (pl ? (pl.vencido ? 'Obligatoria: pasó el plazo' : 'Obligatoria, hasta el ' + h(fecha(pl.vence))) : 'Gratis, unos 3 minutos') + '</span></div>' +
          '<p class="nota">Prueba que usted maneja el RUC en SUNAT, no solo que conoce el número. Es gratis y toma unos 3 minutos. Sus avisos llevarán «' + h(D.verificacion.insignias.sunat.texto) + '».</p>' +
          cuerpoFicha(cod, v, true) + '</div>';
      }
      // La firma se coteja con el DNI del RUC 10 o con los representantes de la Ficha: un RUC 20 la pide antes.
      if (!v.firmaDnie && (v.fichaRuc || A.esRucDePersona(v.ruc))) {
        html += '<div class="prueba"><div class="fila entre"><h3>¿Tiene DNI electrónico? Confirme quién publica</h3><span class="etiqueta">Opcional, gratis</span></div>' +
          '<p class="nota">Firme una declaración corta ' + h(PR.firmaDnie.herramientas) + '. Revisamos que la firma sea del ' + (A.esRucDePersona(v.ruc) ? 'titular del RUC' : 'titular o de un representante del RUC') + ' y no guardamos su DNI. Sus avisos llevarán «' + h(D.verificacion.insignias.identidad.texto) + '».</p>' +
          '<blockquote class="declaracion">' + h(rellenar(PR.firmaDnie.declaracion, { codigo: cod })) + '</blockquote>' +
          '<div class="fila"><button class="boton-3" type="button" data-accion="firma-ok">Prototipo: subí la declaración firmada</button><button class="boton-texto" type="button" data-accion="firma-otra">Prototipo: la firma es de otra persona</button></div></div>';
      }
      return html;
    }
    if (A.enRevision(e) && v.camino === 'sinRuc') {
      var S = PR.senalesSinRuc, tiene = v.senales || {}, falta = senalesQueFaltan(e);
      return '<div class="prueba"><div class="fila entre"><h3>Para que lo revisemos, sume ' + S.minimas + ' señales</h3><span class="etiqueta' + (falta ? '' : ' etiqueta-correcta') + '">' + (S.minimas - falta) + ' de ' + S.minimas + '</span></div>' +
        '<p class="nota">Sin RUC no hay un registro del Estado que pruebe que su negocio existe. Estas señales, juntas, lo muestran. Al menos una la hace una persona de Coddvisor: lo llamamos o hacemos una videollamada. Ninguna pide foto de su DNI ni selfie: si alguien se las pide en nombre de Coddvisor, no es Coddvisor.</p>' +
        '<ul class="senales">' + S.lista.map(function (x) {
          var hecha = tiene[x.clave] != null, accion = '';
          if (!hecha && x.clave === 'pago') accion = '<p class="nota">Al ' + h(S.numeroDePago) + ', con el código <span class="cifra">' + cod + '</span>.</p><button class="boton-3" type="button" data-accion="senal" data-senal="pago">Prototipo: llegó el pago</button>';
          else if (!hecha && x.clave === 'foto') accion = '<p class="nota">Escriba <span class="cifra">' + cod + '</span> en un papel y póngalo a la vista.</p><label class="boton-3">Tomar la foto<input class="oculto-visual" type="file" accept="image/*" capture="environment" data-senal-foto></label>';
          else if (!hecha) accion = notaDelEquipo();
          return '<li class="' + (hecha ? 'hecha' : '') + '"><span class="marca-senal" aria-hidden="true">' + (hecha ? icono('check') : '') + '</span><div><strong>' + h(rellenar(x.texto, { monto: S.montoPago })) + '</strong>' +
            '<p class="nota">' + (hecha ? 'Hecho el ' + h(fecha(tiene[x.clave])) + '.' : h(x.ayuda)) + '</p>' + accion + '</div></li>';
        }).join('') + '</ul></div>';
    }
    return '';
  }
  // Íconos de trazo, los de la maqueta aprobada (prototipos/talento-rediseno/iconos.js): un solo dibujo
  // para el marco y las pantallas. Los cuatro que la maqueta no tiene (engranaje, reciente, flecha y
  // birrete) siguen con el suyo, y «subir» también: aquí es subir un archivo, y en la maqueta, una
  // flecha de tendencia. Decorativos: el texto de al lado dice lo mismo.
  var ICONOS = {
    compartir: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>',
    engranaje: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',
    reciente: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',
    campana: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    pin: '<path d="M20 10c0 5-8 12-8 12s-8-7-8-12a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
    reloj: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    // Los del panel del equipo, los mismos de la maqueta (prototipos/talento-rediseno/iconos.js).
    grafico: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>',
    celular: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>',
    alerta: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0"/><path d="M12 9v4M12 17h.01"/>',
    maletin: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M3 13h18"/>',
    corazon: '<path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7z"/>',
    escudo: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="m9 12 2 2 4-4"/>',
    rayo: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    usuarios: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7"/><path d="M21.5 20a6.5 6.5 0 0 0-4-6"/>',
    buscar: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-6.4A8 8 0 1 1 21 12"/>',
    flecha: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    documento: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>',
    ojo: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12"/><circle cx="12" cy="12" r="3"/>',
    descargar: '<path d="M12 4v11"/><path d="m7 10 5 5 5-5"/><path d="M5 20h14"/>',
    bandeja: '<rect x="3" y="4" width="7" height="16" rx="1"/><rect x="12" y="4" width="9" height="16" rx="1"/>',
    subir: '<path d="M12 16V5M7 9l5-5 5 5M5 20h14"/>',
    calendario: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
    birrete: '<path d="m2 9 10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5"/>',
    moneda: '<circle cx="12" cy="12" r="9"/><path d="M15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .9-3 2s1 1.7 3 2 3 .9 3 2-1.3 2-3 2c-1.4 0-2.6-.6-3-1.6M12 6v2M12 16v2"/>',
    // Los del marco (cabecera, barra de abajo y menú de la cuenta), del mismo juego de la maqueta.
    enviar: '<path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/>',
    camino: '<circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/>',
    usuario: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    tienda: '<path d="M3 9 4.5 4h15L21 9"/><path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"/><path d="M5 12v9h14v-9"/><path d="M10 21v-5h4v5"/>',
    salir: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/>',
    ajustes: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68 1.65 1.65 0 0 0 10 3.17V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    mas: '<path d="M12 5v14M5 12h14"/>',
    nube: '<path d="M7 18a5 5 0 1 1 1-9.9A6 6 0 0 1 19 10a4 4 0 0 1-1 7.9"/><path d="M12 12v8"/><path d="m9 15 3-3 3 3"/>',
    filtro: '<path d="M4 6h16M7 12h10M10 18h4"/>',
    der: '<path d="m9 18 6-6-6-6"/>',
    izq: '<path d="m15 18-6-6 6-6"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/>',
    checkCirculo: '<circle cx="12" cy="12" r="9"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
    luna: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    estrella: '<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>',
    nota: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    crecer: '<path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    // La «G» de Google, en trazo como los demás íconos: la usan Entrar y «Cómo entra» de Mi cuenta.
    google: '<path d="M21 12.2c0-.7-.1-1.3-.2-1.9H12v3.6h5a4.3 4.3 0 0 1-1.9 2.8v2.3h3a9 9 0 0 0 2.9-6.8"/><path d="M12 21a8.9 8.9 0 0 0 6.2-2.3l-3-2.3a5.6 5.6 0 0 1-8.3-2.9H3.8v2.4A9 9 0 0 0 12 21"/><path d="M6.9 13.5a5.4 5.4 0 0 1 0-3.5V7.6H3.8a9 9 0 0 0 0 8.3z"/><path d="M12 6.6c1.4 0 2.6.5 3.6 1.4l2.7-2.7A9 9 0 0 0 3.8 7.6L6.9 10A5.4 5.4 0 0 1 12 6.6"/>',
    libro: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
    casa: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',
    copiar: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    puntos: '<circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/>',
  };
  function icono(nombre) {
    return '<svg class="icono" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONOS[nombre] + '</svg>';
  }
  // El ícono de la vitrina, como el de la maqueta: su tamaño y su trazo los pone vitrina.css (.ic, .ic-16).
  function ic(nombre, clase) {
    return '<svg class="ic' + (clase ? ' ' + clase : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + ICONOS[nombre] + '</svg>';
  }
  // Las iniciales del negocio o de la persona, en un tono de la marca que sale de su nombre.
  var TONOS_AVATAR = ['var(--cobalto)', 'var(--azul-real)', 'var(--celeste-oscuro)', 'var(--ambar-tostado)', 'var(--correcto)'];
  function iniciales(nombre) {
    var partes = String(nombre || '').split(' ').filter(Boolean);
    return ((partes[0] || '').charAt(0) + (partes[1] ? partes[1].charAt(0) : '')).toUpperCase();
  }
  function avatar(nombre, grande) {
    var suma = 0;
    for (var i = 0; i < nombre.length; i++) suma += nombre.charCodeAt(i);
    return '<span class="avatar' + (grande ? ' avatar-grande' : '') + '" style="background:' + TONOS_AVATAR[suma % TONOS_AVATAR.length] + '" aria-hidden="true">' + h(iniciales(nombre) || '?') + '</span>';
  }
  function lineas(texto) { return String(texto || '').split('\n').map(function (l) { return l.trim(); }).filter(Boolean); }

  // ---------- Avisos flotantes y diálogo ----------
  var temporizador = null;
  var deshacerPropio = null; // si el aviso trae su propio Deshacer (una función), se usa en vez del del almacén
  // «Deshacer» va solo donde a nadie le llegó nada. Responder, invitar, contratar, retirar o confirmar le
  // llega a otra persona, y eso no se recoge (RF-TAL-09, RF-TAL-12).
  function flotante(texto, conDeshacer) {
    deshacerPropio = typeof conDeshacer === 'function' ? conDeshacer : null;
    var f = document.getElementById('flotante');
    f.innerHTML = '<span>' + h(texto) + '</span>' + (conDeshacer ? '<button type="button" data-accion="deshacer">Deshacer</button>' : '');
    f.hidden = false;
    clearTimeout(temporizador);
    temporizador = setTimeout(function () { f.hidden = true; }, conDeshacer ? 7000 : 4000);
  }
  function dialogo(html) {
    var d = document.getElementById('dialogo');
    d.classList.remove('capa-vitrina'); d.removeAttribute('aria-labelledby');
    d.innerHTML = html;
    if (d.showModal) d.showModal(); else d.setAttribute('open', '');
  }
  // Un diálogo con las piezas de la maqueta (R8): el velo y la tarjeta .dialogo, con su encabezado, su cuerpo y su
  // pie. Va dentro del <dialog> de siempre, que da la capa de arriba, el foco y Escape; el <dialog> no se ve.
  function dialogoV(o) {
    var d = document.getElementById('dialogo');
    d.innerHTML = '<div class="vitrina"><div class="velo" data-accion="cerrar-dialogo"></div><section class="dialogo">' +
      '<header class="panel__enc"><h2 id="dialogo-v-titulo" tabindex="-1">' + h(o.titulo) + '</h2><button class="btn-ico" type="button" data-accion="cerrar-dialogo" aria-label="' + h(VT.cerrar) + '">' + ic('x') + '</button></header>' +
      '<div class="panel__cuerpo">' + o.cuerpo + '</div>' + (o.pie ? '<footer class="panel__pie">' + o.pie + '</footer>' : '') + '</section></div>';
    d.classList.add('capa-vitrina'); d.setAttribute('aria-labelledby', 'dialogo-v-titulo');
    if (d.showModal) d.showModal(); else d.setAttribute('open', '');
    d.querySelector('#dialogo-v-titulo').focus();
  }
  function cerrarDialogo() {
    var d = document.getElementById('dialogo');
    if (d.close) d.close(); else d.removeAttribute('open');
  }

  // ---------- Etapas ----------
  var ETAPAS_EMPRESA = [
    { clave: 'nueva', texto: 'Nuevos' },
    { clave: 'interesa', texto: '♥ Me interesan' },
    { clave: 'entrevista', texto: 'Entrevista' },
    { clave: 'contratado', texto: 'Contratados' },
    { clave: 'reserva', texto: '★ Para la próxima' },
    { clave: 'descartado', texto: '✕ Esta vez no' },
  ];
  var ABIERTAS = ['nueva', 'interesa', 'entrevista'];
  function estadoParaPostulante(p) {
    switch (p.etapa) {
      case 'nueva': return p.vista ? { t: P2.seguimiento.vio, c: 'etiqueta-marca' } : { t: P2.seguimiento.enviada, c: '' };
      case 'interesa': return { t: 'Le interesa al negocio', c: 'etiqueta-correcta' };
      case 'entrevista': return { t: 'Tiene una entrevista', c: 'etiqueta-correcta' };
      case 'contratado': return { t: rellenar(P2.seguimiento.quedo, { negocio: p.avisoId ? A.empresa(A.aviso(p.avisoId).empresaId).nombre : 'el negocio' }), c: 'etiqueta-correcta' };
      case 'descartado': return { t: P2.seguimiento.estaVezNo, c: '' };
      case 'reserva': return { t: 'Le tienen en cuenta', c: 'etiqueta-marca' };
      case 'sin_decision': return { t: 'Cerrada: el negocio no decidió a tiempo', c: 'etiqueta-aviso' };
      case 'sin_respuesta': return { t: 'Cerrada: el negocio no respondió a tiempo', c: 'etiqueta-aviso' };
      case 'cerrada': return { t: P2.seguimiento.cierres.cerrada, c: '' };
      case 'aviso_vencido': return { t: P2.seguimiento.cierres.aviso_vencido, c: '' };
      default: return { t: 'Usted la retiró', c: '' };
    }
  }
  // El seguimiento, como un pedido en camino (talento-su-proximo-paso.md, 6-dic-2026). Cinco hitos con su
  // fecha o su plazo; un cierre va al final en tono neutro, nunca en rojo.
  var RESPONDIDAS = ['interesa', 'entrevista', 'contratado', 'descartado', 'reserva'];
  function isoDeDia(dia) { return new Date(dia * 86400000).toISOString().slice(0, 10); }
  function cuandoPrimerDia(pd) { return diaTexto(isoDeDia(pd.dia)) + (pd.hora ? ', ' + horaTexto(pd.hora) : ''); }
  function pasosDePostulacion(p) {
    var SG = P2.seguimiento, hist = p.historial || [], hoy = E().hoy;
    var a = p.avisoId ? A.aviso(p.avisoId) : null, e = a ? A.empresa(a.empresaId) : null, negocio = e ? e.nombre : '';
    var respuesta = hist.filter(function (x) { return RESPONDIDAS.indexOf(x.etapa) !== -1; })[0];
    var respondio = !!respuesta || RESPONDIDAS.indexOf(p.etapa) !== -1;
    var huboEntrevista = p.etapa === 'entrevista' || hist.some(function (x) { return x.etapa === 'entrevista'; });
    var en = p.entrevista, pd = p.etapa === 'contratado' ? A.primerDiaDe(p) : null;
    var plazo = e ? A.plazoDeRespuesta(e.id) : P.plazoRespuestaDias;
    var pasos = [
      { k: 'enviada', t: SG.enviada, c: p.fecha != null ? mayuscula(cuando(p.fecha)) : '', hecha: true },
      { k: 'vio', t: SG.vio, c: p.vista ? mayuscula(cuando(p.vista)) : respondio ? '' : SG.noAbre, hecha: !!p.vista || respondio },
      { k: 'responde', t: SG.responde, c: respondio ? (respuesta ? rellenar(SG.respondio, { cuando: cuando(respuesta.fecha) }) : '') : p.fecha != null ? rellenar(SG.aMasTardar, { fecha: fecha(p.fecha + plazo) }) : '', hecha: respondio },
      { k: 'entrevista', t: SG.entrevista, c: en && en.dia ? (en.hora ? mayuscula(cuandoCita(en)) : SG.eligeHora) : p.etapa === 'contratado' ? '' : SG.siSigue, hecha: huboEntrevista && p.etapa !== 'entrevista' || p.etapa === 'contratado' },
      // El hito se cumple con la llegada, no con la fecha.
      { k: 'primerDia', t: SG.primerDia, c: pd ? mayuscula(cuandoPrimerDia(pd)) : '', hecha: !!pd && A.yaLlego(p) },
    ];
    // Si lo contrataron sin entrevista, ese hito no se marca como hecho: se quita.
    if (p.etapa === 'contratado' && !huboEntrevista) pasos.splice(3, 1);
    var cierre = null;
    if (p.etapa === 'sin_respuesta') cierre = rellenar(SG.noRespondio, { negocio: negocio || mayuscula(SG.negocioGenerico) });
    else if (SG.cierres[p.etapa]) cierre = rellenar(SG.cierres[p.etapa], { negocio: negocio || SG.negocioGenerico });
    if (cierre) {
      var ultima = 0;
      pasos.forEach(function (x, i) { if (x.hecha) ultima = i; });
      // «Entrevista» solo queda si la hubo; si no, el cierre sigue a la respuesta.
      pasos = pasos.slice(0, ultima + 1).filter(function (x) { return x.t !== SG.entrevista || huboEntrevista; });
      return { pasos: pasos, ahora: -1, cierre: cierre };
    }
    var ahora = -1;
    pasos.some(function (x, i) { if (!x.hecha) { ahora = i; return true; } return false; });
    return { pasos: pasos, ahora: ahora, cierre: null };
  }
  // ---------- Postular con criterio (talento-postular-con-criterio-y-sellos.md) ----------
  var CR = D.criterio;
  // El foco, dicho como lo lee el negocio. Nunca nombres de empresas ni distritos.
  function textoFoco(f) {
    if (!f || !f.abiertas) return '';
    return 'Al postular tenía ' + focoAbiertas(f) + '.';
  }
  function focoAbiertas(f) { return f.abiertas + (f.abiertas === 1 ? ' abierta' : ' abiertas') + ': ' + f.areas.map(function (x) { return x.n + ' de ' + x.area; }).join(', '); }
  // Lo que frena postular, dicho a la persona. Las partes que siguen suman sus propios frenos.
  var textosDeFreno = {
    sin_cupo: function (fr) { return { icono: 'reloj', titulo: 'Tiene sus ' + CR.cuposActivos + ' postulaciones abiertas', texto: 'Le vuelve una cuando un negocio le responda' + (fr.vuelve != null ? ', o a más tardar el ' + fecha(fr.vuelve) + ', cuando se cierra sola' : '') + '. Mientras tanto, los avisos que «todavía le esperan» no gastan cupo.' }; },
  };
  textosDeFreno.pausa = function (fr) { return { icono: 'reloj', titulo: 'Podrá volver a postular a ' + oficio(fr.oficio).nombre + ' en este local desde el ' + fecha(fr.hasta), texto: 'El negocio buscaba más experiencia en este oficio. A otro puesto o a otro negocio puede postular ya. Si gana una insignia o una experiencia confirmada en este oficio, la pausa se levanta.' }; };
  textosDeFreno.pausa_requisito = function (fr) { return { icono: 'documento', titulo: 'En este local le pidieron: ' + fr.requisito.charAt(0).toLowerCase() + fr.requisito.slice(1), texto: 'Cuando lo tenga, márquelo y podrá volver a postular a ' + oficio(fr.oficio).nombre + ' aquí.', extra: '<div><button class="btn btn-3 btn-chico" type="button" data-accion="tengo-requisito" data-requisito="' + h(fr.requisito) + '">' + h(TA.yaLoTengo) + '</button></div>' }; };
  textosDeFreno.no_recibe = function (fr) { return { icono: 'info', titulo: 'Este negocio no recibe postulaciones suyas hasta el ' + fechaCompleta(fr.hasta), texto: 'Solo usted lo ve: no se envió nada ni se gastó cupo. Vale para este negocio, no para otros. Si cree que es un error, pida que una persona de Coddvisor revise el motivo.', extra: '<div><button class="enlace" type="button" data-accion="pedir-revision-descarte">Pedir que lo revise una persona de Coddvisor</button></div>' }; };
  function cajaFreno(fr) {
    var t = textosDeFreno[fr.clase](fr);
    return '<div class="aviso-s info" role="status">' + ic(t.icono) + '<div><p><b>' + h(t.titulo) + '</b></p><p>' + h(t.texto) + '</p>' + (t.extra || '') + '</div></div>';
  }
  function frenoDe(s, a) { return s && s.postulante && a ? A.frenoParaPostular(s.postulante.id, a.id) : null; }
  function beneficio(clave) { return (CR.beneficios.filter(function (b) { return b.clave === clave; })[0] || { texto: clave }).texto; }
  // ---------- Los compromisos y los seis Sellos Talento (punto 5) ----------
  var SE = D.sellos;
  // Lo que ve el dueño: firmar compromisos y su avance privado en cada sello.
  function bloqueSellosNegocio(e) {
    var r = A.sellosDe(e.id), n = A.sellosGanados(e.id).length;
    return '<details class="tarjeta sellos-negocio"><summary><h2 class="titulo-seccion" style="display:inline-flex">' + icono('escudo') + 'Compromisos y sellos</h2><span class="nota"> ' + (n ? 'Tiene ' + n + ' de ' + Object.keys(SE.lista).length + ' sellos' : h(SE.nuevo)) + '</span></summary>' +
      '<form data-form="compromisos" class="pila-chica"><p class="nota" style="margin:0">Se ven en su ficha desde hoy. Cumplidos con hechos, se vuelven sellos.</p>' +
      SE.compromisos.map(function (c) {
        var x = A.compromisoDe(e, c.clave), puede = A.puedeComprometerse(e, c.clave);
        return x && x.situacion === 'vigente' ? '<p style="margin:0">' + icono('check') + '«' + h(c.texto) + '»</p>'
          : x && !puede ? '<p class="nota" style="margin:0">«' + h(c.texto) + '»: se retiró el ' + h(fecha(x.retirado)) + '. ' + h(x.motivo || '') + '. Puede volver a firmarlo desde el ' + h(fecha(x.retirado + SE.mesesParaVolverAComprometerse * 30)) + '.</p>'
          : '<label class="check"><input type="checkbox" name="compromiso" value="' + c.clave + '"> ' + h(c.texto) + '</label>';
      }).join('') +
      (SE.compromisos.some(function (c) { return A.puedeComprometerse(e, c.clave); }) ? '<div class="error-campo" data-error hidden></div><div><button class="boton-2" type="submit">Firmar</button></div>' : '') + '</form>' +
      '<h3>Su avance</h3><p class="nota" style="margin-top:0">Solo usted lo ve.</p><ul class="lista-limpia avance-sellos">' +
      SE.filas.map(function (f) { return f.sellos.map(function (k) { return '<li>' + icono(SE.lista[k].icono) + '<span><strong>' + h(SE.lista[k].nombre) + '</strong><span class="nota">' + (r[k].ganado ? 'Lo tiene. ' + h(r[k].base) + '.' : h(r[k].avance)) + '</span></span></li>'; }).join(''); }).join('') + '</ul>' +
      '<div class="caja-aviso info"><span aria-hidden="true">💡</span><p>' + h(SE.masVisitas) + '</p></div></details>';
  }

  // ---------- Piezas compartidas ----------
  function bloqueReputacion(empresaId) {
    var c = A.numerosPublicos(empresaId);
    var html = '<h3>Cómo responde</h3>';
    html += c
      ? '<p><strong class="cifra">' + c.porcentaje + '%</strong> de las postulaciones recibieron respuesta' + (c.dias ? ', en <strong class="cifra">' + c.dias + '</strong> ' + (c.dias === 1 ? 'día' : 'días') + ' en promedio' : '') + '.</p>'
      : '<p class="ayuda">Todavía no hay suficientes postulaciones para medirlo.</p>';
    return html + opinionesDe(empresaId);
  }
  // Lo que dicen quienes postularon o trabajaron en el negocio. Lo usan la reputación y el bloque 4 del aviso.
  function opinionesDe(empresaId) {
    var o = A.resumenDeOpiniones(empresaId);
    var html = '<h3>Lo que dicen quienes postularon o trabajaron aquí</h3>';
    if (!o.suficientes) {
      html += '<p class="ayuda">Todavía hay pocas opiniones' + (o.total ? ' (' + o.total + ')' : '') + '. Se muestran desde ' + P.minimoOpinionesParaMostrar + ', para cuidar a quien opina.</p>';
    } else {
      html += o.lineas.map(function (l) {
        return '<div><strong class="cifra">' + l.positivas + ' de ' + l.de + '</strong> ' + h(l.texto) +
          '<div class="barra-opinion" aria-hidden="true"><span style="width:' + Math.round((l.positivas / l.de) * 100) + '%"></span></div></div>';
      }).join('');
    }
    html += '<p class="nota">Solo opinan personas que postularon o trabajaron aquí por Coddvisor. Las cifras de respuesta las calcula el sistema.</p>';
    return html;
  }
  // ---------- Su próximo paso: la tarjeta de tres elementos (talento-su-proximo-paso.md) ----------
  var P2 = D.proximoPaso, T2 = D.proximoPaso.textos;
  var numero = new Intl.NumberFormat(D.pais.idioma, { maximumFractionDigits: 0 });
  function enMinuscula(t) { t = String(t || ''); return t.charAt(0).toLowerCase() + t.slice(1); }
  // La línea que aclara un pago por hora, por día o de medio tiempo. Vacía si es un sueldo al mes de tiempo completo.
  function lineaPagoClaro(o) {
    var c = o && A.pagoClaro(o);
    if (!c) return '';
    return rellenar(T2[c.clave], { horas: c.horas, dias: c.dias, mes: c.mes != null ? plata(c.mes) : '', sueldo: c.sueldo != null ? dinero.format(c.sueldo) : '' });
  }
  function chat(p, yo) {
    // Un aviso de Coddvisor dirigido a un solo lado no lo lee el otro.
    var lista = A.mensajesDe(p.id).filter(function (m) { return !m.para || m.para === yo; });
    var puedeEscribir = ['interesa', 'entrevista', 'contratado'].indexOf(p.etapa) !== -1;
    var alertas = lista.filter(function (m) { return m.alerta && m.de !== yo; });
    var alerta = alertas.length > 0;
    // Pedir plata pesa más que pedir cambiar de aplicación: si hay las dos, se avisa de la primera.
    var textoAlerta = alertas.some(function (m) { return m.alerta !== 'canal'; }) ? D.mensajes.alertaEstafa : D.mensajes.alertaCanal;
    var html = '';
    if (alerta) html += '<div class="caja-aviso peligro" role="alert"><span aria-hidden="true">⚠</span><div><p><strong>' + h(textoAlerta) + '</strong></p><p><button class="boton-texto" type="button" data-accion="reportar" data-aviso="' + p.avisoId + '">Reportar</button></p></div></div>';
    html += '<div class="chat" aria-live="polite">' + (lista.length ? lista.map(function (m) {
      var clase = m.de === 'sistema' ? 'sistema' : m.de === yo ? 'mio' : '';
      return '<div class="globo ' + clase + '">' + h(m.texto) + '<span class="cuando">' + h(m.de === 'sistema' ? 'Coddvisor, ' : '') + h(cuando(m.fecha)) + '</span></div>';
    }).join('') : '<p class="nota">Todavía no hay mensajes.</p>') + '</div>';
    if (puedeEscribir) {
      html += '<form class="escribir" data-form="mensaje" data-pid="' + p.id + '" data-de="' + yo + '">' +
        '<input aria-label="Mensaje" id="msj-' + p.id + '" name="texto" type="text" maxlength="500" placeholder="Escriba un mensaje" autocomplete="off" required>' +
        '<button class="boton-2" type="submit">Enviar</button></form>';
    } else if (yo === 'empresa' && p.etapa === 'nueva') {
      html += '<p class="nota">Para conversar, márquela con ♥ Me interesa.</p>';
    }
    return html;
  }
  // Dentro de la vitrina (la página del aviso) van como un bloque de la maqueta; fuera, con su propia vitrina.
  function avisosParecidos(a, excluir, enVitrina) {
    // Los del mismo distrito, primero: «cerca».
    var lista = E().avisos.filter(function (x) { return x.estado === 'activo' && x.oficio === a.oficio && x.id !== a.id && excluir.indexOf(x.id) === -1; })
      .sort(function (x, y) { return (y.distrito === a.distrito) - (x.distrito === a.distrito); }).slice(0, 2);
    if (!lista.length) return '';
    var s = sesion();
    var rejilla = '<div class="rejilla-av">' + lista.map(function (x) { return tarjetaAviso(x, s); }).join('') + '</div>';
    if (enVitrina) return '<section class="bloque"><h2>' + h(VT.parecidos) + '</h2>' + rejilla + '</section>';
    return '<section class="separado"><h2>' + h(VT.parecidos) + '</h2><div class="vitrina">' + rejilla + '</div></section>';
  }

  // ---------- Cabecera y modo de prueba ----------
  // La campana: el número de avisos que piden algo o todavía no abrió.
  function contenidoCampana() {
    var s = sesion();
    var n = s.papel ? A.sinLeer(A.avisosDe(s.papel, s.cuenta.id), s.cuenta.id).length : 0;
    return icono('campana') + (n ? '<span class="campana-cifra" aria-hidden="true">' + (n > 9 ? '9+' : n) + '</span>' : '') +
      '<span class="oculto-visual">' + h(D.novedades.titulo) + (n ? ': ' + n + (n === 1 ? ' pendiente' : ' pendientes') : ': nada nuevo') + '</span>';
  }
  function pintarCampana() { var el = document.getElementById('campana'); if (el) el.innerHTML = contenidoCampana(); }

  // ---------- Avisos ----------
  // Novedades, con las piezas del panel de la maqueta (etapa 2c, cuarta parte). La maqueta la abre en un panel desde la
  // campana; aquí sigue siendo una página, #/novedades, porque la comparten la persona y el negocio y se llega por
  // enlace. Lo que hay que hacer va primero y lleva flecha; lo demás dice cuándo pasó. Se marca leído al verla.
  // «Cómo le avisamos» se mudó a Mi cuenta, como en la maqueta.
  function vistaAvisos() {
    var s = sesion();
    if (!s.papel || !s.cuenta) { ir('/entrar/postulante'); return ''; }
    var cid = s.cuenta.id, lista = A.avisosDe(s.papel, cid), N = D.novedades;
    var nuevos = A.sinLeer(lista, cid).map(function (x) { return x.clave; });
    var acciones = lista.filter(function (x) { return x.nivel === 'accion'; });
    var novedades = lista.filter(function (x) { return x.nivel !== 'accion'; });
    // «Hoy», «Ayer» o la fecha, como en todo Coddvisor (EX-19).
    function diaDe(f) { var hace = E().hoy - f; return hace === 0 ? 'Hoy' : hace === 1 ? 'Ayer' : A.fechaDelPais(f); }
    function fila(x) {
      var nuevo = nuevos.indexOf(x.clave) !== -1;
      var fin = x.nivel === 'accion' ? ic('der', 'suave') : '<span class="chico suave nw">' + h(diaDe(x.fecha)) + (nuevo ? ', ' + h(N.sinLeer) : '') + '</span>';
      return '<a class="fila-p" href="' + h(x.href) + '"><div><b>' + h(x.titulo) + '</b><p class="chico medio">' + h(x.texto) + '</p></div>' + fin + '</a>';
    }
    function seccion(titulo, filas, vacio) {
      return '<section class="bloque"><h2>' + h(titulo) + '</h2>' + (filas.length ? '<div class="tarjeta-plana lista">' + filas.map(fila).join('') + '</div>' : '<p class="vacio">' + h(vacio) + '</p>') + '</section>';
    }
    var html = '<div class="vitrina"><div class="pagina pagina-angosta"><div class="enc"><div><h1>' + h(N.titulo) + '</h1><p class="enc__bajada">' + h(N.bajada) + '</p></div></div>' +
      (acciones.length ? seccion(N.paraHacer, acciones, '') : '') +
      seccion(acciones.length ? N.loDemas : N.alDia, novedades, acciones.length ? N.nadaMas : rellenar(N.nadaPendiente, { dias: D.avisos.diasQueSeMuestran })) +
      '<p class="chico suave">' + rellenar(h(N.comoAvisamos), { enlace: '<a class="enlace" href="#/configuracion">' + h(N.miCuenta) + '</a>' }) + '</p>' +
      '</div></div>';
    return { sinMarco: true, html: html, montar: function () { A.marcarLeidos(cid, nuevos); pintarCampana(); montarVitrina(); } };
  }

  // ---------- El marco: cabecera, barra de abajo, menú de la cuenta y pie ----------
  // Es el de la maqueta aprobada (prototipos/talento-rediseno): la cabecera en una sola fila con la
  // firma, el menú de cada lado y sus botones de ícono; la franja de siete tonos debajo; en el celular,
  // la barra de abajo; y un pie que dice de quién es parte Talento. Lo que dice y adónde lleva cada
  // entrada está en datos.js (D.marco y D.pie); aquí solo se arma. La primera entrada de la cabecera
  // es el inicio de cada lado, y adonde lleva la firma.

  // La firma de Talento (marca/LEEME.md, regla 4, y la guía, «La firma de un producto»): el logotipo
  // entero, una línea fina y «Talento» con la letra del sitio, en el color del texto. En el celular no
  // entra junto a los botones sin achicar el logotipo: van el gato y el nombre entero en texto,
  // «Coddvisor Talento» (RF-TAL-19). Los dos logos salen de sus archivos; la hoja de estilos elige cuál.
  var FIRMA_TALENTO = '<span class="firma">' +
    '<img class="marca-logotipo" src="../../marca/logo/coddvisor-logotipo-horizontal-fondo-oscuro.svg" alt="">' +
    '<img class="marca-gato" src="../../marca/logo/coddvisor-isotipo-fondo-oscuro.svg" alt="">' +
    '<span class="marca-divisor" aria-hidden="true"></span><span class="marca-nombre">Coddvisor</span><span class="marca-producto">Talento</span></span>';
  // Qué entrada está encendida: la de la ruta y la de las rutas que cuelgan de ella (un aviso y su panel
  // de postular cuelgan de «Avisos»; una postulación, de «Mis postulaciones»; el tablero de un aviso, del
  // inicio del negocio).
  var CUELGAN = {
    '/': [/^\/aviso\//, /^\/postular\//],
    '/mis-postulaciones': [/^\/postulacion\//],
    '/empresa/postulantes': [/^\/empresa\/aviso\//, /^\/empresa\/postulante\//],
    '/empresa/planes': [/^\/empresa\/pagos$/],
  };
  function encendida(href, camino) {
    var ruta = href.replace(/^#/, '');
    return camino === ruta || (CUELGAN[ruta] || []).some(function (r) { return r.test(camino); });
  }
  function actual(href, camino) { return encendida(href, camino) ? ' aria-current="page"' : ''; }
  function enPausa(s) { var t = s.cuenta && A.trabajoDeCuenta(s.cuenta.id); return !!(t && t.enPausa && !s.empresa); }
  function menuDelLado() {
    var papel = sesion().papel || 'visita', m = D.marco[papel];
    // En pausa en su negocio: no hay negocio que ver y con esta cuenta no se busca trabajo (R53).
    if (papel === 'empresa' && enPausa(sesion())) return { cabecera: m.enPausa, barra: [], cuenta: m.enPausa };
    if (papel !== 'equipo') return m;
    // Al equipo, solo lo que ve su rol.
    var suyo = function (x) { return equipoPuede(x.parte); };
    return { cabecera: m.cabecera.filter(suyo), barra: m.barra.filter(suyo), cuenta: m.cuenta };
  }
  function hayBarra(v) { return !v.sinCabecera && menuDelLado().barra.length > 0; }
  function barraDeAbajo(camino) {
    return '<nav class="pp-barra" aria-label="' + h(D.marco.barra) + '">' + menuDelLado().barra.map(function (x) {
      return '<a href="' + h(x.href) + '"' + actual(x.href, camino) + '>' + icono(x.icono) + '<span>' + h(x.texto) + '</span></a>';
    }).join('') + '</nav>';
  }
  // El menú de la cuenta: lo que en la maqueta abre la inicial de la persona. Es un popover del
  // navegador: se cierra al tocar fuera o con Escape, sin código, y sus enlaces siguen en la página.
  function menuDeLaCuenta(s) {
    var nombre = s.cuenta ? s.cuenta.nombre : s.equipo ? s.equipo.nombre + ', ' + rolDelEquipo(s.equipo).nombre.toLowerCase() : '';
    return '<button class="boton-cabecera boton-cuenta" type="button" popovertarget="menu-cuenta" aria-haspopup="menu" aria-label="' + h(D.marco.cuenta) + '">' +
      '<span class="inicial" aria-hidden="true">' + h(iniciales(nombre) || '?') + '</span></button>' +
      '<div id="menu-cuenta" class="menu-cuenta" data-tema="claro" popover role="menu" aria-label="' + h(D.marco.cuenta) + '">' +
      (nombre ? '<p class="menu-cuenta-nombre">' + h(nombre) + '</p>' : '') +
      menuDelLado().cuenta.map(function (x) { return '<a role="menuitem" href="' + h(x.href) + '">' + icono(x.icono) + h(x.texto) + '</a>'; }).join('') +
      '<hr><button role="menuitem" type="button" data-accion="salir">' + icono('salir') + h(D.marco.salir) + '</button></div>';
  }
  function cabecera(camino) {
    var s = sesion(), M = D.marco, menu = menuDelLado();
    var fin = s.papel && s.papel !== 'equipo' && !enPausa(s) ? '<a id="campana" class="boton-cabecera campana" href="#/novedades"' + actual('#/novedades', camino) + '>' + contenidoCampana() + '</a>' : '';
    if (s.papel === 'empresa' && !enPausa(s)) fin += '<a class="boton-2 boton-chico" href="' + h(M.publicar.href) + '">' + icono('mas') + '<span>' + h(M.publicar.texto) + '</span></a>';
    fin += s.papel ? menuDeLaCuenta(s) : '<a class="boton-2 boton-chico" href="' + h(M.entrar.href) + '">' + icono('usuario') + '<span>' + h(M.entrar.texto) + '</span></a>';
    return '<header class="cabecera" data-tema="oscuro"><p class="cabecera-privada">' + h(M.lineaPrivada) + '</p><div class="cabecera-dentro">' +
      '<a class="marca" href="' + h(menu.cabecera[0].href) + '" aria-label="' + h(M.inicio) + '">' + FIRMA_TALENTO + '</a>' +
      '<nav class="cabecera-nav" aria-label="' + h(M.menuPrincipal) + '">' + menu.cabecera.map(function (x) {
        return '<a href="' + h(x.href) + '"' + actual(x.href, camino) + '>' + h(x.texto) + '</a>';
      }).join('') + '</nav>' +
      '<div class="cabecera-fin">' + fin + '</div></div><div class="cabecera-franja" aria-hidden="true"></div></header>';
  }
  // El pie de la maqueta: una línea que dice qué es Talento y de quién es parte, y a la vista los dos
  // enlaces que pide la ley en toda página (talento-terminos-privacidad-y-libro.md). «Para negocios»
  // no se le muestra a quien ya entró como negocio.
  function pie() {
    var P = D.pie;
    var frase = rellenar(h(P.frase), { talento: '<strong>' + h(P.talento) + '</strong>', coddvisor: '<a href="' + h(P.sitio.href) + '">' + h(P.sitio.corto) + '</a>' });
    var enlaces = (sesion().papel === 'empresa' || sesion().papel === 'equipo' ? [] : [P.paraNegocios]).concat([P.privacidad, P.libro]);
    return '<footer class="pie" data-tema="oscuro"><div class="pie-dentro"><p>' + frase + '</p>' +
      '<ul class="pie-enlaces">' + enlaces.map(function (x) {
        return '<li><a href="' + h(x.href) + '"' + (/^https?:/.test(x.href) ? ' target="_blank" rel="noopener"' : '') + '>' + (x.icono ? icono(x.icono) : '') + h(x.texto) + '</a></li>';
      }).join('') + '</ul></div></footer>';
  }
  function modoPrueba() {
    var st = E().sesion;
    var opciones = E().cuentas.map(function (c) {
      var emp = A.empresaDeCuenta(c.id), per = A.postulanteDeCuenta(c.id);
      var texto = emp ? c.nombre.split(' ')[0] + ', ' + emp.nombre + ' (' + A.planDeLaEmpresa(emp.id).nombre + ')' : per ? c.nombre.split(' ')[0] + ' (busca trabajo)' : c.nombre;
      return '<option value="' + h(c.id) + '"' + (st.cuentaId === c.id ? ' selected' : '') + '>' + h(texto) + '</option>';
    }).join('') + EQ.personas.map(function (q) {
      // El equipo de Coddvisor: «Ver como» da por hechos Google y el código de su app.
      return '<option value="equipo:' + h(q.id) + '"' + (st.papel === 'equipo' && st.equipoId === q.id ? ' selected' : '') + '>' + h(q.nombre.split(' ')[0] + ' (equipo de Coddvisor, ' + rolDelEquipo(q).nombre.toLowerCase() + ')') + '</option>';
    }).join('');
    return '<div class="modo-prueba-dentro"><strong>Prototipo con datos de ejemplo</strong>' +
      '<label class="fila" style="margin:0">Ver como <select data-cambio="ver-como" aria-label="Ver como">' +
      '<option value=""' + (!st.cuentaId ? ' selected' : '') + '>Sin cuenta</option>' + opciones + '</select></label>' +
      '<span>Hoy: <span class="cifra">' + h(fecha(E().hoy)) + (E().hora != null ? ', ' + h(horaTexto(A.hhmm(E().hora))) : '') + '</span></span>' +
      // Primer día y semana: el reloj (víspera, mañana, inicio...) y los casos sembrados.
      '<label class="fila" style="margin:0">Momento <select data-cambio="momento" aria-label="Momento"><option value="">Hora de ahora</option>' +
      P2.primeraSemana.momentos.map(function (m) { return '<option value="' + h(m.clave) + '"' + (E().momento === m.clave && E().hora != null ? ' selected' : '') + '>' + h(m.texto) + '</option>'; }).join('') + '</select></label>' +
      '<label class="fila" style="margin:0">Caso de primer día <select data-cambio="caso-primer-dia" aria-label="Caso de primer día"><option value="">Elegir</option>' +
      P2.primeraSemana.casos.map(function (c) { return '<option value="' + h(c.clave) + '"' + (E().casoPrimerDia === c.clave ? ' selected' : '') + '>' + h(c.texto) + '</option>'; }).join('') + '</select></label>' +
      // Una cuenta para cada lado (R53): cada caso arma sus datos y abre su pantalla.
      '<label class="fila" style="margin:0">Una cuenta por lado <select data-cambio="caso-lado" aria-label="Una cuenta por lado"><option value="">Elegir</option>' +
      VLA.casos.map(function (c) { return '<option value="' + h(c.clave) + '"' + (E().casoLado === c.clave ? ' selected' : '') + '>' + h(c.texto) + '</option>'; }).join('') + '</select></label>' +
      '<button type="button" data-accion="avanzar" data-dias="1">+1 día</button><button type="button" data-accion="avanzar" data-dias="5">+5 días</button>' +
      '<button type="button" data-accion="reiniciar">Empezar de cero</button>' +
      '<a href="#/sitio">Ver el sitio de Coddvisor</a></div>';
  }
  function vistaSitio() {
    return {
      sinCabecera: true,
      html: '<div class="portada" data-tema="oscuro"><header class="cabecera-dentro" style="padding-top:var(--espacio-4);padding-bottom:var(--espacio-4);border-bottom:var(--linea) solid var(--borde)">' +
        '<a class="marca" href="#/sitio"><img src="../../marca/logo/coddvisor-logotipo-horizontal-fondo-oscuro.svg" alt="Coddvisor"></a>' +
        '<nav class="menu-sitio" aria-label="Principal">' +
        '<span class="nota" style="color:var(--tinta)">Producto ▾</span><span class="nota" style="color:var(--tinta)">Recursos ▾</span>' +
        '<span class="nota" style="color:var(--tinta)">Para quién es</span><span class="nota" style="color:var(--tinta)">Nosotros</span>' +
        '<a class="menu-sitio-producto" href="#/">Talento <span class="etiqueta etiqueta-marca">Nuevo</span></a></nav>' +
        '<a class="boton-2 solo-pc" href="#/sitio">Quiero probarlo →</a></header>' +
        '<div class="portada-dentro"><p class="nota" style="letter-spacing:0.08em;text-transform:uppercase;color:var(--celeste)">Software de gestión para mypes del Perú</p>' +
        '<h1>Vea <span style="color:var(--celeste)">cada día</span> cómo le va a su negocio.</h1>' +
        '<p>Venta, caja, inventario y planilla en un solo lugar.</p>' +
        '<div class="caja-aviso info separado"><span aria-hidden="true">ℹ</span><div><p><strong>Así se vería el menú del sitio.</strong> «Talento» es la entrada nueva: lleva a <strong>' + h(D.productos.talentoDireccion) + '</strong>, la bolsa de trabajo, con las mismas cuentas de Coddvisor. Las demás entradas aquí no funcionan.</p>' +
        '<p><a class="boton" href="#/">Ir a Talento</a></p></div></div></div></div>',
    };
  }

  // ---------- Portada de la bolsa (sin cuenta) ----------
  function filtrosVacios() {
    return { q: '', distrito: '', jornadas: [], soloRuc: false, tipos: [], exp: '', categoria: '', fecha: '', salario: '', cerca: 0, modalidades: [], contratos: [], periodos: [] };
  }
  var filtros = filtrosVacios();
  // ¿Qué busca hoy? Se guarda en este dispositivo. Vacío: el orden de siempre (D.queBusca).
  var CLAVE_QUE_BUSCA = 'coddvisor-talento-que-busca';
  function leerQueBusca() {
    try { var v = localStorage.getItem(CLAVE_QUE_BUSCA); if (D.queBusca.opciones.some(function (x) { return x.clave === v; })) return v; } catch (err) { /* sin almacenamiento */ }
    return '';
  }
  var queBusca = leerQueBusca();
  // Desde dónde se mide «cerca»: el distrito que se eligió o, si no, el de su perfil.
  function origenDeCercania(s) {
    var c = lugarComoCodigo(filtros.distrito);
    if (c && c.indexOf('prov:') !== 0) return nombreDeDistrito(c);
    return s && s.postulante ? s.postulante.distrito : '';
  }
  // Qué avisos pasan los filtros. Cada filtro vacío deja pasar a todos.
  function pasaLosFiltros(a, s, origen) {
    var e = A.empresa(a.empresaId), F = D.filtrosDeBusqueda, l = lugarDe(a), ops = A.opcionesDe(a);
    var q = A.normalizar(filtros.q).trim();
    // No busca por el negocio: encontrarlo por su nombre diría de quién es la tarjeta (RF-TAL-07).
    if (q) {
      var o = oficio(a.oficio) || {};
      var pajar = A.normalizar(a.titulo + ' ' + (o.nombre || '') + ' ' + (o.alias || []).join(' '));
      if (!q.split(' ').every(function (w) { return pajar.indexOf(w) !== -1; })) return false;
    }
    if (!coincideLugar(filtros.distrito, l.distrito)) return false;
    if (filtros.jornadas.length && !ops.some(function (x) { return filtros.jornadas.indexOf(x.jornada) !== -1; })) return false;
    if (filtros.soloRuc && !A.conRuc(e)) return false;
    if (filtros.tipos.length && !ops.some(function (x) { return filtros.tipos.indexOf(x.tipo) !== -1; })) return false;
    if (filtros.exp === 'sin' && !a.sinExperiencia) return false;
    if (filtros.exp === 'con' && a.sinExperiencia) return false;
    if (filtros.categoria && (oficio(a.oficio) || {}).area !== filtros.categoria) return false;
    if (filtros.fecha) {
      var dias = F.fechas.filter(function (x) { return x.clave === filtros.fecha; })[0];
      if (dias && E().hoy - a.publicado >= dias.dias) return false;
    }
    if (filtros.salario) {
      var min = F.salarios.filter(function (x) { return x.clave === filtros.salario; })[0];
      // Pasa si alguna de sus opciones llega al monto: con «por día» o «por hora» la cuenta es gruesa.
      if (min && !ops.some(function (x) { return A.sueldoAlMes(x.sueldo) >= min.min; })) return false;
    }
    if (filtros.modalidades.length && filtros.modalidades.indexOf(l.modalidad) === -1) return false;
    if (filtros.contratos.length && filtros.contratos.indexOf(A.contratoDe(a)) === -1) return false;
    if (filtros.periodos.length && !ops.some(function (x) { return filtros.periodos.indexOf(x.sueldo.periodo) !== -1; })) return false;
    if (filtros.cerca) {
      // El trabajo remoto no tiene distancia: pasa. Si no se sabe desde dónde se mide, no se descarta nada.
      if (l.modalidad !== 'remoto' && origen) {
        var km = A.kmEntreDistritos(origen, l.distrito);
        if (km !== null && km > filtros.cerca) return false;
      }
    }
    return true;
  }
  function avisosFiltrados(s) {
    var origen = origenDeCercania(s);
    var lista = E().avisos.filter(function (a) { return a.estado === 'activo' && pasaLosFiltros(a, s, origen); });
    // Con «¿Qué busca hoy?», primero lo que pidió; el desempate es el orden de siempre. Solo para quien busca.
    if (queBusca && !(s && s.papel === 'empresa')) return A.ordenarPorLoQueBusca(lista, queBusca, s && s.postulante);
    // El orden: RUC activo, que suela responder y la última renovación. Ningún pago lo cambia.
    return A.ordenDelBuscador(lista);
  }
  function cuantosFiltrosHay() {
    return filtros.jornadas.length + (filtros.soloRuc ? 1 : 0) + (filtros.exp ? 1 : 0) + (filtros.categoria ? 1 : 0) + (filtros.fecha ? 1 : 0) + (filtros.salario ? 1 : 0) +
      (filtros.cerca ? 1 : 0) + filtros.modalidades.length + filtros.contratos.length;
  }
  function hayAlgoFiltrado() { return !!(filtros.q || filtros.distrito || filtros.tipos.length || filtros.periodos.length || cuantosFiltrosHay()); }
  // Una búsqueda guardada, dicha en una línea.
  function resumenBusqueda(b) {
    var F = D.filtrosDeBusqueda, partes = [];
    if (b.q) partes.push('«' + b.q + '»');
    if (b.distrito) partes.push(etiquetaLugar(b.distrito));
    if (b.categoria) { var ar = D.areas.filter(function (x) { return x.clave === b.categoria; })[0]; if (ar) partes.push(ar.nombre); }
    if (b.fecha) { var f = F.fechas.filter(function (x) { return x.clave === b.fecha; })[0]; if (f) partes.push(f.texto.toLowerCase()); }
    if (b.salario) { var sl = F.salarios.filter(function (x) { return x.clave === b.salario; })[0]; if (sl) partes.push(sl.texto.toLowerCase()); }
    if (b.cerca) partes.push('a ' + b.cerca + ' km');
    if ((b.jornadas || []).length) partes.push(b.jornadas.join(', ').toLowerCase());
    var otros = ((b.modalidades || []).length) + ((b.contratos || []).length) + ((b.periodos || []).length) + (b.exp ? 1 : 0) + (b.soloRuc ? 1 : 0);
    if (otros) partes.push(otros + (otros === 1 ? ' filtro más' : ' filtros más'));
    return partes.join(', ') || 'Todos los avisos';
  }
  // Los atajos de la portada: cada uno es un grupo de tipos de puesto.
  var ATAJOS = [
    { texto: 'Todos', tipos: [] },
    { texto: 'Oficios y atención', tipos: ['oficio'] },
    { texto: 'Técnicos', tipos: ['tecnico'] },
    { texto: 'Profesionales', tipos: ['profesional'] },
    { texto: 'Prácticas', tipos: ['practicas_pre', 'practicas_pro'] },
  ];
  var filtrosAbiertos = false;
  // Los textos de la vitrina (la portada y la lista), en datos.js.
  var VT = D.vitrina, VPF = VT.perfil;
  var avisoElegido = '';
  // ---------- La vitrina: la portada y la lista, idénticas a la maqueta (prototipos/talento-rediseno) ----------
  // La portada usa las piezas y los nombres de clase de la maqueta, dentro de .vitrina (vitrina.css). Lo que
  // dice cada pieza sale de los datos de producción; cómo se ve, de la maqueta.
  function vistaPortada() {
    var s = sesion();
    var esNegocio = s.papel === 'empresa' && !!s.empresa;
    var per = s.papel === 'postulante' ? s.postulante : null;
    var lista = avisosFiltrados(s);
    if (!filtrosAbiertos) panelYaEntro = false;
    return {
      sinMarco: true,
      html: '<div class="vitrina">' + (esNegocio ? bandaDelNegocio(s.empresa) : bandaDeQuienBusca(per)) +
        '<div class="pagina">' + listaDeAvisos(s, lista, esNegocio, per) + '</div>' + panelDeFiltros(lista) + '</div>',
      montar: montarVitrina,
    };
  }
  // La frase de arriba de la banda, con el sello de la franja de la marca delante.
  function lemaV(texto) { return '<p class="ojo con-sello"><span class="sello-franja" aria-hidden="true"></span>' + h(texto) + '</p>'; }
  function avatarV(nombre) { return '<span class="avatar avatar-40">' + h(iniciales(nombre)) + '</span>'; }
  function etiquetaV(clase, icono, texto) { return '<span class="etiqueta' + (clase ? ' ' + clase : '') + '">' + ic(icono) + h(texto) + '</span>'; }
  // La isla clara de la banda oscura sigue el tema de la página: en modo oscuro, oscura.
  function temaDeLaPagina() { return document.documentElement.getAttribute('data-tema') === 'oscuro' ? 'oscuro' : 'claro'; }
  // El pago en dos partes, como lo pone la tarjeta: el monto y su periodo (y si el aviso trae más opciones).
  // Lo que paga el aviso: su primera opción y cuántas más tiene. Con «opcionId», solo esa opción,
  // la que eligió quien postuló.
  function montoDeSueldo(s) { return s.tipo === 'rango' && s.max > s.min ? dinero.format(s.min) + ' a ' + dinero.format(s.max) : dinero.format(s.min); }
  function partesDePago(a, opcionId) {
    var ops = A.opcionesDe(a), o = opcionId ? A.opcionDe(a, opcionId) : ops[0], s = o.sueldo;
    var monto = montoDeSueldo(s);
    var por = (tipoPuesto(o.tipo).practicas ? VT.subvencion + ' ' : '') + periodo(s.periodo);
    if (!opcionId && ops.length > 1) por += rellenar(ops.length === 2 ? VT.unaOpcionMas : VT.opcionesMas, { n: ops.length - 1 });
    return { monto: monto, por: por };
  }
  function textoVence(dias) { return dias <= 0 ? VT.venceHoy : dias === 1 ? VT.venceManana : rellenar(VT.venceEn, { n: dias }); }

  // La banda de quien busca trabajo, con cuenta o sin ella: el saludo o la promesa, el buscador y tres cifras.
  function bandaDeQuienBusca(per) {
    var T = D.portada.postulante;
    var yo = per ? saludoDelPostulante(per) : null;
    var buscador = '<form class="buscador" data-form="buscar" role="search">' +
      '<div class="con-ico predice"><label class="oculto" for="buscar-q">' + h(VT.queBusca) + '</label>' + ic('buscar') +
      '<input class="entrada" id="buscar-q" type="search" name="q" placeholder="' + h(VT.ejemploPuesto) + '" value="' + h(filtros.q) + '" autocomplete="off" role="combobox" aria-expanded="false" aria-autocomplete="list" aria-controls="lista-q" data-predice="busqueda"><ul class="predice-lista" id="lista-q" role="listbox" hidden></ul></div>' +
      '<div class="con-ico predice"><label class="oculto" for="buscar-lugar">' + h(VT.donde) + '</label>' + ic('pin') +
      '<input class="entrada" id="buscar-lugar" type="search" name="lugarTexto" placeholder="' + h(VT.ejemploLugar) + '" value="' + h(filtros.distrito ? etiquetaLugar(filtros.distrito) : '') + '" autocomplete="off" role="combobox" aria-expanded="false" aria-autocomplete="list" aria-controls="lista-lugar" data-predice="lugar"><input type="hidden" name="distrito" value="' + h(filtros.distrito) + '"><ul class="predice-lista" id="lista-lugar" role="listbox" hidden></ul></div>' +
      '<button class="btn btn-2" type="submit">' + h(VT.buscar) + '</button></form>';
    var activos = E().avisos.filter(function (a) { return a.estado === 'activo'; }).length;
    var cifras = yo ? yo.cifras : '<div class="cifras-v"><div><b class="cifra">' + activos + '</b><span>' + h(VT.abiertosHoy) + '</span></div>' +
      '<div><b class="cifra">' + h(plata(D.sueldoMinimo.mensual)) + '</b><span>' + h(VT.minimo) + '</span></div>' +
      '<div><b class="cifra">' + h(rellenar(VT.plazo, { dias: P.plazoRespuestaDias })) + '</b><span>' + h(VT.plazoTexto) + '</span></div></div>';
    return '<section class="banda-v portada-v" data-tema="oscuro"><div class="banda-v__dentro portada-v__rejilla"><div class="portada-v__texto">' +
      lemaV(T.ojo) + (yo ? yo.titulo : '<h1>' + h(T.titulo) + ' <span class="resalte">' + h(T.resalte) + '</span></h1>') +
      '<p class="bajada">' + h(yo ? yo.bajada : T.bajada) + '</p>' + buscador + cifras + '</div>' + (yo ? yo.panel : tarjetaDeEjemplo()) + '</div></section>';
  }
  // El saludo para quien ya entró: su nombre, lo nuevo cerca de su casa, sus tres cifras y su postulación más
  // avanzada. Todo sale de sus datos: si no hay nada nuevo cerca, la frase no aparece; sin entrevista, esa cifra tampoco.
  function saludoDeAhora() {
    var hora = Math.floor((A.ahoraEnMinutos() % 1440) / 60);
    return (D.saludos.filter(function (x) { return hora < x.hasta; })[0] || D.saludos[D.saludos.length - 1]).texto;
  }
  function saludoDelPostulante(per) {
    var T = D.portada.postulante.conCuenta, hoy = E().hoy;
    // «Cerca» es a la distancia que dice el dato, desde el distrito de la persona. El trabajo remoto no se
    // cuenta: no está cerca ni lejos, y contarlo haría crecer la cifra sin que haya nada a la vuelta.
    var nuevos = E().avisos.filter(function (a) {
      if (a.estado !== 'activo' || hoy - a.publicado >= T.diasNuevos) return false;
      var l = lugarDe(a), km = l.modalidad === 'remoto' ? null : A.kmEntreDistritos(per.distrito, l.distrito);
      return km !== null && km <= T.kmCerca;
    }).length;
    var bajada = (nuevos ? rellenar(nuevos === 1 ? T.nuevoCerca : T.nuevosCerca, { n: nuevos, distrito: per.distrito }) + ' ' : '') + T.gratis;
    var mias = A.postulacionesDe(per.id), cupos = A.cuposDe(per.id), guardados = A.guardadosDe(per.id).length;
    // La entrevista que viene: la más cercana de las que la persona ya aceptó con su hora.
    var cita = mias.filter(function (p) { return p.entrevista && p.entrevista.situacion === 'aceptada' && p.entrevista.hora && A.horasParaLaCita(p.entrevista) > 0; })
      .sort(function (x, y) { return A.horasParaLaCita(x.entrevista) - A.horasParaLaCita(y.entrevista); })[0];
    var cifras = '<div class="cifras-v">' +
      '<div><b class="cifra">' + cupos.usados + ' de ' + cupos.total + '</b><span>' + h(T.abiertas) + '</span></div>' +
      (cita ? '<div><b class="cifra">' + h(diaCorto(cita.entrevista.dia)) + '</b><span>' + h(rellenar(T.entrevista, { hora: horaTexto(cita.entrevista.hora) })) + '</span></div>' : '') +
      '<div><b class="cifra">' + guardados + '</b><span>' + h(guardados === 1 ? T.guardadoUno : T.guardados) + '</span></div></div>';
    return {
      titulo: '<h1>' + h(saludoDeAhora()) + ', <span class="resalte">' + h(per.nombre.split(' ')[0]) + '.</span></h1>',
      bajada: bajada, cifras: cifras, panel: masAvanzada(mias) || tarjetaDeEjemplo(),
    };
  }
  // Su postulación más avanzada: primero la etapa; entre dos iguales, la que se movió más hace poco.
  function masAvanzada(mias) {
    var abiertas = mias.map(leida).filter(function (p) { return ABIERTAS.indexOf(p.etapa) !== -1 && p.avisoId && A.aviso(p.avisoId); });
    if (!abiertas.length) return '';
    var p = abiertas.slice().sort(function (x, y) {
      return (ABIERTAS.indexOf(y.etapa) - ABIERTAS.indexOf(x.etapa)) || (ultimoMovimiento(y) - ultimoMovimiento(x));
    })[0];
    return tarjetaFlotante(p, true);
  }
  function ultimoMovimiento(p) { var hs = p.historial || []; return hs.length ? hs[hs.length - 1].fecha : p.fecha; }
  // A quien no tiene ninguna abierta, un ejemplo con el primer aviso: cómo se ve una postulación por dentro.
  function tarjetaDeEjemplo() {
    var a = E().avisos.filter(function (x) { return x.estado === 'activo'; })[0];
    if (!a) return '';
    var hoy = E().hoy;
    return tarjetaFlotante({ avisoId: a.id, etapa: 'interesa', fecha: hoy - 1, vista: hoy - 1, historial: [{ fecha: hoy, etapa: 'interesa' }] }, false);
  }
  // Cómo se nombra cada etapa en la vitrina: su clase y su ícono. El texto es el de estadoParaPostulante.
  // Lo que cierra la postulación va en gris: un cierre nunca va en rojo.
  var ETAPA_V = { nueva: ['neutro', 'enviar'], vista: ['neutro', 'ojo'], interesa: ['marca', 'corazon'], entrevista: ['ok', 'calendario'], contratado: ['ok', 'checkCirculo'], reserva: ['marca', 'estrella'],
    sin_decision: ['neutro', 'reloj'], sin_respuesta: ['neutro', 'reloj'], aviso_vencido: ['neutro', 'reloj'], otra: ['neutro', 'x'] };
  // Lo que lee la persona hoy (RF-TAL-23): la postulación sin respuesta de un aviso que terminó se lee terminada, sin
  // que nada la mueva. Es una copia solo para mostrar: lo que cambia, cambia en A.postulacion(id).
  function leida(p) {
    var l = A.lecturaDe(p);
    if (l === p.etapa) return p;
    var c = Object.create(p);
    c.etapa = l; c.movida = A.finDeLaEspera(p);
    return c;
  }
  // El aviso que terminó volvió a publicarse y la persona todavía no postula de nuevo.
  function puedeOtraVez(p) { var a = A.aviso(p.avisoId); return A.TERMINADAS.indexOf(p.etapa) !== -1 && a.estado === 'activo' && !A.postulacionVigente(p.postulanteId, a.id); }
  function seCorrigeMiAviso(p) { return p.etapa === 'nueva' && A.seCorrige(A.aviso(p.avisoId)); }
  function claseDeEtapa(p) { return ETAPA_V[p.etapa === 'nueva' && p.vista ? 'vista' : p.etapa] || ETAPA_V.otra; }
  // En la tarjeta que flota, como etiqueta; en Mis postulaciones, como estado.
  function etiquetaDeEtapa(p) { var x = claseDeEtapa(p); return etiquetaV(x[0], x[1], estadoParaPostulante(p).t); }
  function estadoDeEtapa(p) { var x = claseDeEtapa(p); return estadoV(x[0], x[1], h(estadoParaPostulante(p).t)); }
  // La tarjeta que flota en la portada (solo en la computadora). La de verdad lleva a la postulación; el
  // ejemplo es decorativo y no se lee en voz alta.
  function tarjetaFlotante(p, real) {
    var T = D.portada.postulante.conCuenta;
    var a = A.aviso(p.avisoId), e = A.empresa(a.empresaId), c = A.numerosPublicos(e.id), pg = partesDePago(a, p.opcionId || A.opcionesDe(a)[0].id), x = pasosDePostulacion(p);
    var pasos = x.pasos.map(function (s, i) {
      var cl = s.hecha ? 'h' : i === x.ahora ? 'a' : '';
      return '<li' + (cl ? ' class="' + cl + '"' : '') + '><i>' + (s.hecha ? ic('check') : '') + '</i><span>' + h(s.t) + '</span></li>';
    }).join('');
    var msg = real ? A.mensajesDe(p.id).filter(function (m) { return m.de === 'empresa'; }).pop() : { texto: VT.mensajeDelEjemplo };
    var cita = p.entrevista && p.entrevista.situacion === 'aceptada' && p.entrevista.hora ? p.entrevista : null;
    var pie = cita ? ic('calendario', 'ic-16') + '<span>' + h(VT.suEntrevista) + ' <b>' + h(diaCorto(cita.dia) + ', ' + horaTexto(cita.hora)) + '</b></span>'
      : c && c.dias ? ic('rayo', 'ic-16') + '<span>' + rellenar(h(VT.respondeAl), { porcentaje: '<b class="cifra">' + c.porcentaje + ' %</b>', dias: c.dias + (c.dias === 1 ? ' día' : ' días') }) + '</span>' : '';
    // El ejemplo sale de un aviso de la lista, y la lista no dice de qué negocio es (RF-TAL-07).
    var quien = real ? e.nombre : VT.negocioDelEjemplo;
    var cuerpo = '<div class="flota__cab"><i></i><i></i><i></i><span>' + h(real ? T.panel : VT.ejemplo) + '</span></div>' +
      '<div class="flota__cuerpo"><div class="neg-mini">' + (real ? avatarV(e.nombre) : '<span class="avatar avatar-40">' + ic('tienda') + '</span>') + '<span><b>' + h(quien) + '</b><small>' + h(lugarDe(a).distrito) + '</small></span></div>' +
      '<h3>' + h(a.titulo) + '</h3><p class="flota__pago"><b class="cifra">' + h(pg.monto) + '</b> <span>' + h(pg.por) + '</span></p>' +
      etiquetaDeEtapa(p) + '<ol class="pasos-h">' + pasos + '</ol>' +
      (msg ? '<div class="msg">' + h(msg.texto) + '<small>' + h(quien) + '</small></div>' : '') +
      (pie ? '<p class="flota__pie">' + pie + '</p>' : '') + '</div>';
    return real ? '<a class="flota" href="#/postulacion/' + p.id + '" data-tema="' + temaDeLaPagina() + '">' + cuerpo + '</a>'
      : '<div class="flota" aria-hidden="true" data-tema="' + temaDeLaPagina() + '">' + cuerpo + '</div>';
  }

  // La banda del negocio: en vez del buscador, sus acciones y sus cifras; a la derecha, cómo revisa a quienes postulan.
  function bandaDelNegocio(e) {
    var T = D.portada.empresa, N = T.vitrina;
    var porRevisar = E().postulaciones.filter(function (p) { return A.aviso(p.avisoId).empresaId === e.id && p.etapa === 'nueva'; }).length;
    var cupo = A.cupoDelMes(e.id);
    return '<section class="banda-v portada-v" data-tema="oscuro"><div class="banda-v__dentro portada-v__rejilla"><div class="portada-v__texto">' + lemaV(T.ojo) +
      '<h1>' + h(T.titulo) + ' <span class="resalte">' + h(T.resalte) + '</span></h1><p class="bajada">' + h(T.bajada) + '</p>' +
      '<div class="acciones-v"><a class="btn btn-1" href="#/empresa/publicar">' + h(N.publicar) + '</a><a class="btn btn-2" href="#/empresa">' + h(porRevisar ? rellenar(N.verNuevos, { n: porRevisar }) : N.ver) + '</a></div>' +
      '<div class="cifras-v"><div><b class="cifra">' + porRevisar + '</b><span>' + h(N.esperan) + '</span></div>' +
      '<div><b class="cifra">' + E().postulantes.length + '</b><span>' + h(N.buscan) + '</span></div>' +
      '<div><b class="cifra">' + cupo.quedan + '</b><span>' + h(N.quedan) + '</span></div></div>' +
      '</div>' + tarjetaDelNegocio(e) + '</div></section>';
  }
  // Ilustra con una persona de ejemplo los tres gestos con que se responde. Es decorativa.
  function tarjetaDelNegocio(e) {
    var N = D.portada.empresa.vitrina;
    var p = E().postulaciones.filter(function (x) { return A.aviso(x.avisoId).empresaId === e.id && x.etapa === 'nueva'; })[0] ||
      E().postulaciones.filter(function (x) { return x.etapa === 'nueva'; })[0];
    if (!p) return '';
    var per = A.postulante(p.postulanteId), a = A.aviso(p.avisoId);
    return '<div class="flota" aria-hidden="true" data-tema="' + temaDeLaPagina() + '"><div class="flota__cab"><i></i><i></i><i></i><span>' + h(N.ejemplo) + '</span></div>' +
      '<div class="flota__cuerpo"><div class="neg-mini">' + avatarV(per.nombre) + '<span><b>' + h(per.nombre) + '</b><small>' + h(per.distrito) + '</small></span></div>' +
      '<h3>' + h(a.titulo) + '</h3><div class="etiquetas">' + etiquetaV('', 'birrete', estudiosTexto(per.estudios)) + etiquetaV('', 'maletin', experiencia(per.experiencia)) + '</div>' +
      '<div class="etiquetas">' + etiquetaV('', 'x', N.noEstaVez) + etiquetaV('marca', 'corazon', N.meInteresa) + etiquetaV('ok', 'check', N.contratar) + '</div>' +
      '<p class="flota__pie">' + ic('rayo', 'ic-16') + '<span>' + h(N.cadaGesto) + '</span></p></div></div>';
  }

  // ---------- La lista: qué busca hoy, el tipo de trabajo, el orden y el aviso elegido al lado ----------
  // Un atajo de «¿Qué busca hoy?» es un filtro con un valor (D.queBusca.atajos): está puesto si el filtro lo tiene.
  function atajoPuesto(x) { var v = filtros[x.filtro]; return Array.isArray(v) ? v.indexOf(x.valor) !== -1 : v === x.valor; }
  function alternarAtajo(x) {
    var v = filtros[x.filtro];
    if (Array.isArray(v)) { var i = v.indexOf(x.valor); if (i === -1) v.push(x.valor); else v.splice(i, 1); }
    else filtros[x.filtro] = v === x.valor ? filtrosVacios()[x.filtro] : x.valor;
  }
  function listaDeAvisos(s, lista, esNegocio, per) {
    var Q = D.queBusca;
    var atajos = esNegocio ? '' : '<div class="que-busca"><span class="rotulo">' + h(Q.pregunta) + '</span><div class="fichas">' +
      Q.atajos.filter(function (x) { return !x.conPerfil || per; }).map(function (x) {
        return '<button type="button" class="ficha-t" data-accion="atajo-rapido" data-clave="' + h(x.clave) + '" aria-pressed="' + atajoPuesto(x) + '">' + ic(x.icono) + h(x.texto) + '</button>';
      }).join('') + '</div></div>';
    var tipoElegido = ATAJOS.map(function (x) { return x.tipos.join(); }).indexOf(filtros.tipos.join());
    var tipos = '<fieldset class="pildoras"><legend>' + h(VT.tipoDeTrabajo) + '</legend>' + ATAJOS.map(function (x, i) {
      return '<label><input type="radio" name="tipo" value="' + i + '"' + (i === tipoElegido ? ' checked' : '') + '>' + h(x.texto) + '</label>';
    }).join('') + '</fieldset>';
    var n = cuantosFiltrosHay();
    var masFiltros = '<button class="btn btn-3 btn-chico" type="button" data-accion="mas-filtros" aria-haspopup="dialog">' + ic('filtro') + h(VT.masFiltros) + (n ? ' (' + n + ')' : '') + '</button>';
    var cuantos = '<b>' + h(lista.length === 1 ? Q.cuantosUno : rellenar(Q.cuantos, { n: lista.length })) + '</b>' +
      (filtros.q ? h(rellenar(Q.para, { q: filtros.q })) : '') + (filtros.distrito ? h(rellenar(Q.en, { lugar: etiquetaLugar(filtros.distrito) })) : '');
    // El orden es la regla de siempre (RUC, que responda, lo más nuevo); «¿Qué busca hoy?» solo elige qué va primero.
    var orden = esNegocio ? '' : '<label class="chico medio nw" style="display:flex;gap:8px;align-items:center">' + h(Q.ordenar) + ' <select class="entrada" data-cambio="orden" style="width:auto;height:40px">' +
      [{ clave: '', texto: Q.recientes }].concat(Q.opciones).map(function (x) { return '<option value="' + h(x.clave) + '"' + (x.clave === queBusca ? ' selected' : '') + '>' + h(x.texto) + '</option>'; }).join('') + '</select></label>';
    var elegido = lista.filter(function (a) { return a.id === avisoElegido; })[0] || lista[0];
    var vacio = '<div class="vacio tarjeta">' + ic('buscar', 'ic-24') + '<p><b>' + h(Q.vacio) + '</b><br>' + h(Q.vacioAyuda) + '</p>' +
      (hayAlgoFiltrado() ? '<button class="btn btn-2" type="button" data-accion="limpiar-filtros">' + h(VT.quitarFiltros) + '</button>' : '') + '</div>';
    return atajos + '<div class="filtros-fila">' + tipos + masFiltros + '</div>' +
      '<div class="resultado" aria-live="polite"><p>' + cuantos + '</p>' + orden + '</div>' +
      '<div class="maestro"><div class="lista-av">' + (lista.map(function (a) { return tarjetaAviso(a, s, elegido && a.id === elegido.id); }).join('') || vacio) + '</div>' +
      (elegido ? '<aside class="det-lado" aria-label="' + h(VT.elAvisoElegido) + '" id="det-lado">' + detalleDelAviso(elegido, s) + '</aside>' : '') + '</div>';
  }
  // «Más filtros», en un panel al costado, como la maqueta. Cada cambio vuelve a dibujar la lista de atrás.
  var panelYaEntro = false;
  function panelDeFiltros(lista) {
    if (!filtrosAbiertos) return '';
    var F = D.filtrosDeBusqueda, quieto = panelYaEntro ? ' quieto' : '';
    panelYaEntro = true;
    var porArea = {};
    E().avisos.forEach(function (x) { if (x.estado === 'activo') { var k = (oficio(x.oficio) || {}).area; if (k) porArea[k] = (porArea[k] || 0) + 1; } });
    function pildoras(nombre, leyenda, opciones, actual) {
      return '<fieldset class="pildoras"><legend>' + h(leyenda) + '</legend>' + [{ clave: '', texto: VT.cualquiera }].concat(opciones).map(function (o) {
        return '<label><input type="radio" name="' + nombre + '" value="' + h(o.clave) + '"' + (o.clave === actual ? ' checked' : '') + '>' + h(o.texto) + '</label>';
      }).join('') + '</fieldset>';
    }
    function casillas(nombre, opciones, marcadas) {
      return '<div class="fichas-casillas">' + opciones.map(function (o) {
        var v = typeof o === 'string' ? o : o.clave, t = typeof o === 'string' ? o : (o.texto || o.nombre);
        return '<label class="casilla"><input type="checkbox" name="' + nombre + '" value="' + h(v) + '"' + (marcadas.indexOf(v) !== -1 ? ' checked' : '') + '><span>' + h(t) + '</span></label>';
      }).join('') + '</div>';
    }
    function campo(rotulo, cuerpo) { return '<div class="campo"><span class="rotulo-campo">' + h(rotulo) + '</span>' + cuerpo + '</div>'; }
    var origen = origenDeCercania(sesion());
    var cuerpo = '<form data-form="filtros" class="bloque">' +
      campo(VT.fFecha, pildoras('fecha', VT.fFecha, F.fechas, filtros.fecha)) +
      '<div class="campo"><label for="mf-categoria">' + h(VT.fCategoria) + '</label><select class="entrada" id="mf-categoria" name="categoria"><option value="">' + h(VT.todas) + '</option>' +
        D.areas.filter(function (x) { return porArea[x.clave] || filtros.categoria === x.clave; }).map(function (x) {
          return '<option value="' + h(x.clave) + '"' + (filtros.categoria === x.clave ? ' selected' : '') + '>' + h(x.nombre) + ' (' + (porArea[x.clave] || 0) + ')</option>';
        }).join('') + '</select></div>' +
      campo(VT.fLugar, casillas('modalidad', D.modalidades, filtros.modalidades)) +
      campo(VT.fExperiencia, pildoras('exp', VT.fExperiencia, F.experiencia, filtros.exp)) +
      campo(VT.fCerca, pildoras('cerca', VT.fCerca, F.cerca.map(function (x) { return { clave: String(x.km), texto: x.texto }; }), filtros.cerca ? String(filtros.cerca) : '') +
        (filtros.cerca ? '<p class="ayuda">' + h(origen ? rellenar(VT.seMideDesde, { lugar: origen }) : VT.sinOrigen) + '</p>' : '')) +
      campo(VT.fSueldo, pildoras('salario', VT.fSueldo, F.salarios, filtros.salario)) +
      campo(VT.fJornada, casillas('jornada', D.jornadas, filtros.jornadas)) +
      campo(VT.fContrato, casillas('contrato', D.contratos, filtros.contratos)) +
      campo(VT.fConfianza, '<label class="casilla"><input type="checkbox" name="soloRuc"' + (filtros.soloRuc ? ' checked' : '') + '><span>' + h(VT.soloRuc) + '</span></label>') +
      '</form>';
    return '<div class="velo' + quieto + '" data-accion="cerrar-filtros"></div>' +
      '<section class="panel' + quieto + '" id="panel-filtros" role="dialog" aria-modal="true" aria-labelledby="titulo-filtros">' +
      '<header class="panel__enc"><h2 id="titulo-filtros" tabindex="-1">' + h(VT.masFiltros) + '</h2><button class="btn-ico" type="button" data-accion="cerrar-filtros" aria-label="' + h(VT.cerrar) + '">' + ic('x') + '</button></header>' +
      '<div class="panel__cuerpo">' + cuerpo + '</div>' +
      '<footer class="panel__pie"><button class="btn btn-3" type="button" data-accion="limpiar-filtros">' + h(VT.quitarFiltros) + '</button>' +
      '<button class="btn btn-1" type="button" data-accion="cerrar-filtros">' + h(lista.length === 1 ? VT.verUno : rellenar(VT.verAvisos, { n: lista.length })) + '</button></footer></section>';
  }
  // Después de dibujar: la marca de cada grupo de píldoras va bajo la opción elegida, y el panel recién
  // abierto (los filtros o postular) recibe el foco. Con un panel abierto, la página de atrás no se mueve.
  // Al cerrar postular, el foco vuelve al botón que lo abrió.
  var focoAlVolver = '';
  function montarVitrina() {
    marcasDePildoras(document);
    document.body.classList.toggle('sin-scroll', !!document.querySelector('.vitrina .panel'));
    var t = document.querySelector('.vitrina .panel:not(.quieto) .panel__enc h2');
    if (t) t.focus({ preventScroll: true });
    var b = focoAlVolver && document.querySelector(focoAlVolver);
    focoAlVolver = '';
    if (b) b.focus({ preventScroll: true });
  }
  function cerrarPostular(id) {
    focoAlVolver = '.pie-det a[href="#/postular/' + id + '"]';
    ir('/aviso/' + id);
  }
  function marcasDePildoras(raiz) {
    Array.prototype.forEach.call(raiz.querySelectorAll('.vitrina .pildoras'), function (p) {
      var m = p.querySelector(':scope > .pildoras__marca');
      if (!m) { m = document.createElement('span'); m.className = 'pildoras__marca'; m.setAttribute('aria-hidden', 'true'); m.style.transition = 'none'; p.appendChild(m); }
      var lab = Array.prototype.filter.call(p.querySelectorAll('label'), function (l) { return l.querySelector('input:checked'); })[0];
      if (!lab || !lab.offsetWidth) { m.style.opacity = 0; return; }
      m.style.opacity = 1; m.style.width = lab.offsetWidth + 'px'; m.style.height = lab.offsetHeight + 'px';
      m.style.transform = 'translate(' + lab.offsetLeft + 'px, ' + lab.offsetTop + 'px)';
    });
  }
  function cerrarFiltros() {
    filtrosAbiertos = false;
    render();
    var b = document.querySelector('[data-accion="mas-filtros"]');
    if (b) b.focus({ preventScroll: true });
  }

  // La tarjeta de un aviso, como la maqueta: el pago, el puesto, en cuánto responden, dónde y cuándo, y sus señales.
  // Lo demás (cuánto es a tiempo completo, la diferencia con su sueldo, el paso comprobado, compartir) está al lado y en el aviso.
  function tarjetaAviso(a, s, elegido) {
    var e = A.empresa(a.empresaId), pg = partesDePago(a), c = A.numerosPublicos(e.id), hoy = E().hoy;
    var persona = s.papel !== 'empresa', activo = a.estado === 'activo';
    var ya = s.postulante && !!A.postulacionVigente(s.postulante.id, a.id);
    var jornadas = unicos(A.opcionesDe(a).map(function (x) { return x.jornada; }).filter(Boolean)).join(', ').toLowerCase();
    var senal = [];
    if (!activo) senal.push(etiquetaV('aviso', 'reloj', VT.yaNoRecibe));
    if (activo && a.sinExperiencia) senal.push(etiquetaV('ok', 'check', VT.sinExperiencia));
    if (a.nocturno) senal.push(etiquetaV('', 'luna', VT.deNoche));
    if (activo && a.vence - hoy <= VT.avisarVenceDias) senal.push(etiquetaV('aviso', 'reloj', textoVence(a.vence - hoy)));
    if (ya) senal.push(etiquetaV('marca', 'enviar', VT.yaPostulo));
    else if (s.postulante && A.descarteAnticipadoDe(a.empresaId, s.postulante.id)) senal.push(etiquetaV('', 'x', VT.noRecibe));
    else if (persona && activo && A.avisoQueEspera(a)) senal.push(etiquetaV('', 'rayo', VT.todaviaEspera));
    var guardado = !!(s.postulante && A.estaGuardado(s.postulante.id, a.id));
    return '<article class="av"' + (elegido ? ' aria-current="true"' : '') + '>' +
      '<div class="av__pago"><b class="cifra">' + h(pg.monto) + '</b><span>' + h(pg.por).replace(/ (?=\S+$)/, '&nbsp;') + '</span></div>' +
      '<h3 class="av__puesto"><a href="#/aviso/' + a.id + '" data-aviso="' + a.id + '">' + h(a.titulo) + '</a></h3>' +
      (a.descripcion ? '<p class="av__resumen">' + h(a.descripcion) + '</p>' : '') +
      // La lista es pública y no dice qué negocio está detrás: su nombre sale al abrir el aviso (RF-TAL-07).
      (c && c.dias ? '<p class="av__neg"><span class="sello-mini">' + ic('rayo', 'ic-16') + h(rellenar(VT.respondeEn, { dias: c.dias + (c.dias === 1 ? ' día' : ' días') })) + '</span></p>' : '') +
      '<p class="av__meta"><span>' + h(dondePublico(a)) + (jornadas ? '. ' + h(mayuscula(jornadas)) : '') + '</span><span>' + h(mayuscula(cuando(a.publicado))) + '</span></p>' +
      (senal.length ? '<div class="av__senal">' + senal.join('') + '</div>' : '') +
      (persona ? '<div class="av__acc">' + botonGuardar(a, guardado) + '</div>' : '') + '</article>';
  }
  function botonGuardar(a, guardado) {
    var t = guardado ? VT.quitarGuardado : VT.guardar;
    return '<button class="btn-ico" type="button" data-accion="guardar-aviso" data-id="' + a.id + '" aria-pressed="' + guardado + '" aria-label="' + h(t) + '" title="' + h(t) + '">' + ic('corazon') + '</button>';
  }

  // ---------- El aviso, idéntico a la maqueta: la cabecera, las fotos, los seis bloques y el pie ----------
  // Una sola función lo arma para el lado de la lista (compacto) y para la página del aviso (entero): así
  // los dos dicen y ofrecen lo mismo. Cada bloque usa las piezas de la maqueta con los datos de producción.
  function estadoV(clase, icono, html) { return '<span class="estado ' + clase + '">' + ic(icono) + '<span>' + html + '</span></span>'; }
  function bloqueV(icono, titulo, cuerpo) { return '<section class="bl">' + ic(icono) + '<div><h3>' + h(titulo) + '</h3>' + cuerpo + '</div></section>'; }
  // Lo que hará: sus tareas, el horario y dónde se trabaja.
  function bloqueVDia(a, e) {
    var l = lugarDe(a), horario = e.ficha && e.ficha.dia && e.ficha.dia.horario;
    return ((a.tareas || []).length ? '<ul class="tareas">' + a.tareas.map(function (t) { return '<li>' + ic('check', 'ic-16') + '<span>' + h(t) + '</span></li>'; }).join('') + '</ul>' : '') +
      '<p class="chico medio">' + (horario ? h(horario) + '. ' : '') + h(rellenar(VT.modalidadEn, { modalidad: modalidad(l.modalidad).texto, distrito: etiquetaDistrito(l.distrito) })) + '</p>';
  }
  // Lo que se lleva a casa, con la primera opción del aviso: lo que deposita el negocio después del
  // descuento de ley, o cuánto es al mes si se paga por hora o por día. El cálculo es de almacen.js.
  function bloqueVCasa(a, e, s) {
    var o = A.opcionesDe(a)[0], x = A.loQueSeLleva(a, o), DL = D.descuentosDeLey, claro = lineaPagoClaro(o), html = claro ? '<p>' + h(claro) + '</p>' : '';
    var i = x.filas.map(function (f) { return !!f.menos; }).indexOf(true);
    if (i > 0) {
      var pension = DL.pension.filter(function (p) { return p.clave === DL.porDefecto; })[0];
      html += '<p>' + h(rellenar(VT.casaMes, { sueldo: plata(x.filas[i - 1].monto), descuento: plata(x.filas[i].monto), pension: pension.corto, tasa: numero.format(pension.tasa * 100) + ' %' })) +
        ' <b>' + h(rellenar(VT.casaRecibe, { monto: plata(x.filas[i + 1].monto) })) + '</b></p>';
    } else if (o.sueldo.periodo === 'mes' && tipoPuesto(o.tipo).practicas) html += '<p>' + h(rellenar(VT.casaSubvencion, { monto: plata(o.sueldo.min) })) + '</p>';
    // Cuánto más que su sueldo anterior: solo la persona, con su permiso. El negocio nunca lo ve.
    var dif = s.papel === 'postulante' && s.postulante ? A.diferenciaConAnterior(s.postulante, o) : null;
    if (dif != null) html += '<p>' + estadoV('ok', 'crecer', h(rellenar(T2.diferencia, { monto: numero.format(dif) })) + ' <span class="suave">' + h(T2.soloUsted) + '</span>') + '</p>';
    if (a.nocturno) html += '<p class="chico medio">' + h(VT.nocturno) + '</p>';
    var cuando = x.filas.filter(function (f) { return f.texto === T2.filaCuando; })[0];
    if (cuando) html += '<p class="chico medio">' + h(cuando.valor) + '.</p>';
    var ben = (e.ficha && e.ficha.beneficios) || [];
    if (ben.length) html += '<div class="etiquetas">' + ben.map(function (k) { return etiquetaV('', 'check', beneficio(k)); }).join('') + '</div>';
    return html + '<p class="chico medio">' + h([x.aproximado, x.siAfp, x.variasOpciones].filter(Boolean).join(' ')) + '</p>';
  }
  // Qué le piden. Nunca «Le falta»: lo que ya tiene y el paso que sigue. Si todavía no tiene ninguno, solo el paso.
  function bloqueVPiden(a, s) {
    var per = s.papel === 'postulante' ? s.postulante : null, req = a.requisitos || [], tiene = (per && per.requisitosQueTiene) || [], html = '';
    var ops = A.opcionesDe(a), practicas = ops.filter(function (o) { return tipoPuesto(o.tipo).practicas; });
    if (!req.length) html += '<p class="chico medio">' + h(TA.sinRequisitos) + '</p>';
    else if (per) {
      var ya = req.filter(function (r) { return tiene.indexOf(r) !== -1; }), sigue = req.filter(function (r) { return tiene.indexOf(r) === -1; })[0];
      html += '<p class="chico">' + (!sigue ? '<b>' + h(VT.pidenTodo) + '</b>'
        : (ya.length ? '<b>' + h(rellenar(VT.pidenTiene, { n: ya.length, m: req.length })) + '</b> ' : '') + h(rellenar(VT.pidenSigue, { sigue: enMinuscula(sigue) }))) + '</p>' +
        req.map(function (r) {
          return '<div class="req">' + (tiene.indexOf(r) !== -1 ? estadoV('ok', 'checkCirculo', h(rellenar(VT.reqYaLoTiene, { requisito: r })))
            : estadoV('neutro', 'documento', h(r)) + '<button class="btn btn-3 btn-chico" type="button" data-accion="tengo-requisito" data-requisito="' + h(r) + '" data-donde="aviso">' + h(TA.yaLoTengo) + '</button>') + '</div>';
        }).join('');
    } else html += req.map(function (r) { return '<div class="req">' + estadoV('neutro', 'check', h(r)) + '</div>'; }).join('');
    if (a.sinExperiencia) html += '<p class="chico medio">' + h(TA.sinExperiencia) + '</p>';
    // Las prácticas no son un contrato de trabajo: el aviso dice los derechos de quien practica.
    if (practicas.length) {
      html += '<div class="aviso-s info">' + ic('birrete') + '<div><p><b>' + h(rellenar(practicas.length === ops.length ? VT.sonPracticas : VT.unaPractica, { quien: tipoPuesto(practicas[0].tipo).quien })) + '</b> ' + h(VT.practicasExplica) + '</p>' +
        '<ul class="tareas">' + D.practicas.derechos.map(function (d) { return '<li>' + ic('check', 'ic-16') + '<span>' + h(d) + '</span></li>'; }).join('') + '</ul></div></div>';
    }
    if (a.preguntas.length) html += '<p class="chico medio">' + h(rellenar(VT.preguntan, { preguntas: unirConY(a.preguntas.map(function (q) { return '«' + q.texto + '»'; })) })) + '</p>';
    return html;
  }
  // Cuándo le responden: lo que hizo el mes pasado (o su cifra) y el plazo, que se cumple solo.
  function bloqueVResponden(e) {
    var r = A.respondioElMesPasado(e.id), c = A.numerosPublicos(e.id);
    var hecho = r ? rellenar(r.x === r.y ? TA.respondioTodas : TA.respondioParte, r)
      : c ? rellenar(c.dias ? TA.respondeAlDias : TA.respondeAl, { porcentaje: c.porcentaje, dias: c.dias + (c.dias === 1 ? ' día' : ' días') }) : TA.sinCifra;
    return '<p>' + h(hecho) + '</p><p class="chico medio">' + h(rellenar(VT.cierraSola, { dias: A.plazoDeRespuesta(e.id) })) + '</p>';
  }
  // Su próximo paso aquí: la escalera se muestra solo si está comprobada con la planilla. Sin planilla,
  // lo que cuenta el negocio, dicho como suyo; sin ascensos, la mejor señal comprobada.
  function bloqueVPaso(a, e) {
    var x = A.escaleraDe(a), f = e.ficha || {};
    if (!x.conLibreta) return '<p class="chico medio">' + h(f.carrera ? T2.sinLibreta : TA.sinLibretaSolo) + '</p>' + (f.carrera ? '<p>«' + h(f.carrera) + '»</p>' : '');
    if (x.comprobado) {
      var sig = x.pasos[1];
      return '<div class="escalera"><span>' + h(x.pasos[0].puesto) + '</span><i></i><b>' + h(sig.puesto) + (sig.sueldo != null ? ', ' + h(plata(sig.sueldo)) : '') + '</b></div>' +
        '<p class="chico medio">' + h(rellenar(x.alSiguiente === 1 ? T2.pasoComprobadoUno : T2.pasoComprobado, { n: x.alSiguiente, puesto: enMinuscula(x.puestoSiguiente) })) + '.' +
        (x.meses.length ? ' ' + h(rellenar(T2.tardaron, { meses: unirConY(x.meses.map(String)) })) + '.' : '') + ' ' + h(T2.comprobado) + '</p>';
    }
    var senal = A.mejorSenal(e.id);
    return '<p class="chico medio">' + h(senal ? rellenar(T2.sinAscensos, { senal: enMinuscula(senal.texto) }) : TA.sinAscensosNiSenal) + '</p>';
  }
  // Cómo trata a su gente: el RUC, los datos de su planilla y los sellos que ganó. Nunca lugares vacíos.
  function bloqueVGente(e) {
    var r = A.sellosDe(e.id), filas = A.comoTrataASuGente(e.id) || [], ganados = [];
    SE.filas.forEach(function (f) { f.sellos.forEach(function (k) { if (r[k].ganado) ganados.push(k); }); });
    return (A.conRuc(e) ? estadoV('ok', 'escudo', h(VT.rucVerificado)) : estadoV('neutro', 'escudo', h(VT.sinRuc))) +
      (filas.length ? '<dl class="datos">' + filas.map(function (f) { return '<div class="dato"><dt>' + h(f[0]) + '</dt><dd>' + h(f[1]) + '</dd></div>'; }).join('') + '</dl><p class="chico medio">' + h(TA.datosPlanilla) + '</p>' : '') +
      (ganados.length ? '<ul class="sellos">' + ganados.map(function (k) { var x = SE.lista[k]; return '<li>' + ic(x.icono, 'ic-16') + '<span><b>' + h(x.nombre) + '.</b> ' + h(r[k].base) + '.</span></li>'; }).join('') + '</ul>'
        : '<p class="chico medio">' + h(VT.sinSellos) + '</p>') +
      '<div><button class="enlace chico" type="button" data-accion="sus-derechos">' + h(VT.susDerechos) + ic('der', 'ic-16') + '</button></div>';
  }
  var BLOQUES_V = { dia: bloqueVDia, casa: bloqueVCasa, piden: function (a, e, s) { return bloqueVPiden(a, s); },
    responden: function (a, e) { return bloqueVResponden(e); }, paso: bloqueVPaso, gente: function (a, e) { return bloqueVGente(e); } };
  function botonCompartir(a) { return '<button class="btn-ico" type="button" data-accion="compartir" data-id="' + a.id + '" aria-label="' + h(VT.compartir) + '" title="' + h(VT.compartir) + '">' + ic('compartir') + '</button>'; }
  // «entero» es la página del aviso: suma volver, dónde queda, las formas de postular, el negocio y cómo
  // reportar. El lado de la lista lleva lo mismo hasta los seis bloques y el enlace al aviso entero.
  function detalleDelAviso(a, s, entero) {
    if (!a) return '';
    var e = A.empresa(a.empresaId), l = lugarDe(a), pg = partesDePago(a), acc = accionDelAviso(a, s), hoy = E().hoy, ops = A.opcionesDe(a);
    var persona = s.papel !== 'empresa', H = entero ? 'h1' : 'h2';
    var jornadas = unicos(ops.map(function (x) { return x.jornada; }).filter(Boolean));
    var etq = jornadas.map(function (j) { return etiquetaV('', 'reloj', j); });
    etq.push(etiquetaV('', 'pin', modalidad(l.modalidad).texto));
    if (contratoTexto(a)) etq.push(etiquetaV('', 'documento', contratoTexto(a)));
    if (a.sinExperiencia) etq.push(etiquetaV('ok', 'check', VT.sinExperiencia));
    var buscan = a.estado === 'activo' ? textoBuscan(a) : '';
    if (buscan) etq.push(etiquetaV('', 'usuarios', buscan));
    if (a.estado === 'activo' && a.vence - hoy <= VT.avisarVenceDias) etq.push(etiquetaV('aviso', 'reloj', textoVence(a.vence - hoy)));
    var horario = e.ficha && e.ficha.dia && e.ficha.dia.horario;
    var fotos = ((e.ficha && e.ficha.fotos) || []).slice(0, 3);
    var cab = '<div class="det__cab">' + (entero ? '<a class="volver" href="#/">' + ic('izq', 'ic-16') + h(VT.volver) + '</a>' : '') +
      '<div class="neg-mini">' + avatarV(e.nombre) + '<span><b>' + h(e.nombre) + '</b><small>' + h(e.rubro) + ', ' + h(etiquetaDistrito(l.distrito)) + (A.conRuc(e) ? h(VT.conRuc) : '') + '</small></span></div>' +
      '<' + H + '>' + h(a.titulo) + '</' + H + '>' + (a.descripcion ? '<p class="det__resumen">' + h(a.descripcion) + '</p>' : '') +
      '<p class="medio">' + h(mayuscula(jornadas.join(', ').toLowerCase())) + (horario ? '. ' + h(horario) : '') + '.</p>' +
      '<div class="det__pago"><b class="cifra">' + h(pg.monto + ' ' + pg.por) + '</b></div>' +
      '<div class="etiquetas">' + etq.join('') + '</div>' +
      (entero ? '' : '<a class="enlace chico" href="#/aviso/' + a.id + '">' + h(VT.verCompleto) + ic('der', 'ic-16') + '</a>') + '</div>';
    var bloques = '<div class="bloques">' + VT.bloques.map(function (b) { return bloqueV(b.icono, b.titulo, BLOQUES_V[b.clave](a, e, s)); }).join('') + '</div>';
    var pie;
    // «Así ven su aviso» es solo del suyo; en el de otro negocio va lo mismo que lee quien busca trabajo (R53).
    if (!persona && s.empresa && s.empresa.id === e.id) pie = '<p class="chico medio">' + h(VT.asiLoVen) + '</p>';
    else {
      var guardado = !!(s.postulante && A.estaGuardado(s.postulante.id, a.id));
      // «Quiero postular» abre el panel de postular sobre el aviso, como la maqueta: ahí se revisa lo que se envía.
      var principal = acc.mia ? '<a class="btn btn-2" href="#/postulacion/' + acc.mia.id + '">' + h(VT.verMiPostulacion) + '</a>'
        : acc.postular ? '<a class="btn btn-1" href="#/postular/' + a.id + '">' + h(PA.botonPostular) + '</a>' : '';
      pie = '<p class="chico medio ocultar-cel">' + (acc.mia ? estadoV('marca', 'enviar', h(VT.yaPostuloAqui)) : acc.postular ? h(acc.espera ? VT.todaviaEsperaLargo : VT.noCuesta) : '') + '</p>' +
        '<div class="fin">' + (persona ? botonGuardar(a, guardado) : '') + botonCompartir(a) + principal + '</div>';
    }
    // En qué está con este aviso (ya no recibe, la invitación, lo que le frena): bajo el título, antes de decidir.
    var fotosHtml = fotos.length ? '<div class="fotos">' + fotos.map(function (f) { return '<div class="foto">' + dibujoDelLocal(f.texto) + '<span>' + h(f.texto) + '</span></div>'; }).join('') + '</div>' : '';
    var resto = entero ? (ops.length > 1 ? seccionFormas(a, ops) : '') + seccionDondeQueda(a, e, s) + seccionNegocio(e) + seccionCuidado(a, e) : '';
    return '<div class="det">' + cab + acc.caja + fotosHtml + bloques + resto + '<div class="pie-det">' + pie + '</div></div>';
  }
  // Las opciones del aviso, cada una con su pago y cuántas personas busca. Al postular se elige una.
  function seccionFormas(a, ops) {
    return '<section class="bloque"><h3>' + h(rellenar(VT.formas, { n: ops.length })) + '</h3><p class="chico medio">' + h(VT.formasNota) + '</p><dl class="datos">' +
      ops.map(function (o) {
        var t = tipoPuesto(o.tipo), pg = partesDePago(a, o.id);
        return '<div class="dato"><dt>' + h(t.corto + (o.jornada ? ', ' + o.jornada.toLowerCase() : '')) + '</dt><dd><b class="cifra">' + h(pg.monto) + '</b> ' + h(pg.por) + '. ' + h(personasDeOpcion(o.vacantes)) + '</dd></div>';
      }).join('') + '</dl></section>';
  }
  // Dónde queda: la zona del mapa, nunca la puerta. La dirección exacta llega con la invitación a la entrevista.
  function seccionDondeQueda(a, e, s) {
    var l = lugarDe(a), mod = modalidad(l.modalidad), per = s.papel === 'postulante' ? s.postulante : null, titulo = '<h3>' + h(VT.dondeQueda) + '</h3>';
    if (!mod.pideDireccion) return '<section class="bloque">' + titulo + '<p class="chico medio"><b>' + h(mod.texto) + '.</b> ' + h(mod.explica) + '</p></section>';
    var km = per && per.distrito ? A.kmEntreDistritos(per.distrito, l.distrito) : null;
    var cerca = h(etiquetaDistrito(l.distrito)) + (km == null ? '' : h(km < 0.5 ? VT.mismoDistrito : rellenar(VT.kmDeCasa, { km: numero.format(Math.max(1, Math.round(km))), distrito: per.distrito }))) + '.';
    var z = A.zonaPublica(e);
    var casa = e.tipoLocal && A.tipoDeLocal(e.tipoLocal).cuidado ? '<div class="aviso-s info">' + ic('escudo') + '<span>' + h(VT.enCasa) + '</span></div>' : '';
    if (!z) return '<section class="bloque">' + titulo + '<p class="chico medio">' + cerca + ' ' + h(VT.direccionLuego) + '</p>' + casa + '</section>';
    return '<section class="bloque">' + titulo + '<div class="zona-caja">' + mapaZona({ radio: z.radio, etiqueta: rellenar(VT.zonaEtiqueta, { distrito: etiquetaDistrito(l.distrito), radio: z.radio }) }) +
      '<div class="bloque"><p><b>' + cerca + '</b></p><p class="chico medio">' + h(rellenar(VT.zonaExplica, { radio: z.radio })) + ' ' + h(VT.direccionLuego) + '</p>' +
      '<div><a class="btn btn-3 btn-chico" href="' + enlaceZona(z) + '" target="_blank" rel="noopener">' + ic('pin') + h(VT.verZona) + '</a></div></div></div>' + casa + '</section>';
  }
  // El negocio, con las piezas de su página en la maqueta: quiénes son, un día de trabajo y lo que dicen de él.
  function seccionNegocio(e) {
    var f = e.ficha || {}, dia = f.dia, r = A.sellosDe(e.id), o = A.resumenDeOpiniones(e.id);
    var registro = A.conRuc(e) ? (e.desde ? rellenar(VT.registroRucDesde, { desde: e.desde }) : VT.registroRuc) : A.verificada(e) ? VT.registroSinRuc : '';
    var revisado = A.verificada(e) ? loRevisado(e, false) : [];
    var prometidos = SE.compromisos.filter(function (c) { var x = A.compromisoDe(e, c.clave); return x && x.situacion === 'vigente' && !r[c.sello].ganado; });
    function lista(icono, items) { return '<ul class="sellos">' + items.map(function (t) { return '<li>' + ic(icono, 'ic-16') + '<span>' + t + '</span></li>'; }).join('') + '</ul>'; }
    function datos(filas) { return '<dl class="datos">' + filas.map(function (x) { return '<div class="dato"><dt>' + h(x[0]) + '</dt><dd>' + h(x[1]) + '</dd></div>'; }).join('') + '</dl>'; }
    return '<section class="tarjeta bloque"><h3>' + h(rellenar(TA.conozca, { negocio: e.nombre })) + '</h3>' +
      '<p class="chico medio">' + h(e.rubro) + ', ' + h(etiquetaDistrito(e.distrito)) + '.' + (registro ? ' ' + h(registro) : '') + '</p>' +
      (f.historia || e.descripcion ? '<p>' + h(f.historia || e.descripcion) + '</p>' : '') +
      (revisado.length ? '<p class="chico"><b>' + h(VT.queRevisamos) + '</b></p>' + lista('checkCirculo', revisado.map(h)) : '') +
      (prometidos.length ? '<p class="chico"><b>' + h(VT.seComprometio) + '</b></p>' + lista('check', prometidos.map(function (c) { return '«' + h(c.texto) + '»'; })) + '<p class="chico suave">' + h(VT.compromisoNota) + '</p>' : '') + '</section>' +
      (dia || f.unDia ? '<section class="tarjeta bloque"><h3>' + h(VT.unDia) + '</h3>' + (f.unDia ? '<p>' + h(f.unDia) + '</p>' : '') +
        (dia ? datos([[VT.diaHorario, dia.horario], [VT.diaUniforme, dia.uniforme], [VT.diaComida, dia.comida], [VT.diaDescanso, dia.descanso]].filter(function (x) { return x[1]; })) : '') + '</section>' : '') +
      '<section class="tarjeta bloque"><h3>' + h(VT.opiniones) + '</h3>' +
      (o.suficientes && o.lineas.length ? datos(o.lineas.map(function (x) { return [rellenar(VT.opinionDe, { x: x.positivas, y: x.de }), x.texto]; }))
        : '<p class="chico medio">' + h(rellenar(VT.opinionesPocas, { minimo: P.minimoOpinionesParaMostrar })) + '</p>') +
      '<p class="chico suave">' + h(VT.opinionesNota) + '</p></section>';
  }
  // Nunca se paga por postular: si alguien pide plata, se reporta. Sin RUC, el cuidado se dice primero.
  function seccionCuidado(a, e) {
    return '<div class="aviso-s info">' + ic('escudo') + '<div><p>' + (A.conRuc(e) ? '' : h(VT.sinRucCuidado) + ' ') + h(VT.nuncaCobra) + '</p>' +
      '<div><button class="enlace" type="button" data-accion="reportar" data-aviso="' + a.id + '">' + h(VT.hayProblema) + '</button></div></div></div>';
  }
  // Los dibujos del local, planos, en los colores de la marca, como la maqueta: el horno, las mesas, la caja o los estantes.
  function dibujoDelLocal(texto) {
    var t = A.normalizar(texto), d;
    function f(c) { return 'style="fill:var(--' + c + ')"'; }
    if (t.indexOf('horno') !== -1 || t.indexOf('cocina') !== -1) {
      d = '<path d="M40 120V62a60 50 0 0 1 120 0v58z" ' + f('azul-real') + '/><path d="M62 120V72a38 32 0 0 1 76 0v48z" ' + f('cobalto') + '/><path d="M78 120c0-14 10-16 10-28 8 8 6 14 10 20 4-8 8-10 8-18 8 10 14 18 14 26z" ' + f('ambar') + '/><rect x="24" y="112" width="152" height="8" ' + f('celeste-oscuro') + '/>';
    } else if (t.indexOf('mesa') !== -1 || t.indexOf('salon') !== -1) {
      d = '<rect x="18" y="72" width="164" height="10" rx="3" ' + f('celeste-oscuro') + '/><rect x="30" y="82" width="8" height="38" ' + f('azul-real') + '/><rect x="162" y="82" width="8" height="38" ' + f('azul-real') + '/>' +
        [40, 70, 100, 130, 160].map(function (x, i) { return '<ellipse cx="' + x + '" cy="' + (62 - (i % 2) * 2) + '" rx="13" ry="10" ' + f('ambar-claro') + '/>'; }).join('');
    } else if (t.indexOf('caja') !== -1) {
      d = '<rect x="58" y="58" width="84" height="44" rx="6" ' + f('azul-real') + '/><rect x="70" y="32" width="60" height="30" rx="4" ' + f('celeste') + '/><rect x="78" y="40" width="44" height="14" rx="2" ' + f('cobalto') + '/><rect x="40" y="102" width="120" height="18" ' + f('celeste-oscuro') + '/>' +
        [0, 1, 2].map(function (i) { return '<rect x="' + (72 + i * 20) + '" y="70" width="14" height="8" rx="2" ' + f('ambar') + '/>'; }).join('');
    } else {
      d = [30, 62, 94].map(function (y) {
        return '<rect x="20" y="' + (y + 18) + '" width="160" height="5" ' + f('celeste-oscuro') + '/>' + [0, 1, 2, 3, 4].map(function (i) {
          return '<rect x="' + (30 + i * 30) + '" y="' + y + '" width="20" height="18" rx="' + (t.indexOf('mostrador') !== -1 ? 9 : 2) + '" ' + f(i % 2 ? 'ambar' : 'ambar-claro') + '/>';
        }).join('');
      }).join('');
    }
    return '<svg class="dibujo" viewBox="0 0 200 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="200" height="120" ' + f('cobalto') + '/>' + d + '</svg>';
  }

  // ---------- La búsqueda que predice ----------
  // Al escribir se ofrecen puestos (o lugares), de lo más cercano a lo menos. Sin escribir, los más pedidos
  // y las últimas búsquedas. El mismo mecanismo sirve para buscar, para el perfil y para publicar.
  var prediccion = { input: null, items: [], activo: -1 };
  function itemsDePrediccion(input) {
    var modo = input.getAttribute('data-predice'), t = input.value, q = A.normalizar(t).trim(), s = sesion(), items = [];
    if (modo === 'lugar') {
      if (!q) items.push({ tipo: 'titulo', texto: 'Donde hay avisos ahora. Escriba para buscar en todo el país' });
      return items.concat(lugaresPosibles(t).map(function (x) { return { tipo: 'lugar', valor: x.valor, texto: x.texto, nota: x.nota }; }));
    }
    var cargos = A.buscarCargos(t, q ? D.busqueda.sugerencias : 10, s.empresa ? s.empresa.id : null);
    if (modo === 'busqueda' && !q) {
      var rec = A.busquedasRecientes().slice(0, 4);
      if (rec.length) items.push({ tipo: 'titulo', texto: 'Sus últimas búsquedas' });
      rec.forEach(function (b, i) { items.push({ tipo: 'reciente', valor: i, texto: resumenBusqueda(b), nota: 'repetir' }); });
    }
    if (!q) items.push({ tipo: 'titulo', texto: 'Los más pedidos' });
    cargos.forEach(function (o) { items.push({ tipo: 'cargo', valor: o.clave, texto: o.nombre, nota: A.areaDe(o).nombre }); });
    if (modo === 'busqueda' && q) items.push({ tipo: 'texto', valor: t.trim(), texto: 'Buscar «' + t.trim() + '» en los avisos', nota: '' });
    if (modo === 'publicar' && q.length >= 3) items.push({ tipo: 'nuevo', valor: t.trim(), texto: (cargos.length ? 'No es ninguno: sumar «' : 'No lo encontramos. Sumar «') + t.trim() + '»', nota: 'nuevo puesto' });
    return items;
  }
  function pintarPrediccion() {
    var inp = prediccion.input;
    if (!inp) return;
    var ul = inp.parentNode.querySelector('.predice-lista');
    ul.innerHTML = prediccion.items.map(function (it, i) {
      if (it.tipo === 'titulo') return '<li class="predice-titulo" role="presentation">' + h(it.texto) + '</li>';
      return '<li class="predice-item' + (i === prediccion.activo ? ' activo' : '') + '" role="option" id="' + ul.id + '-' + i + '" data-elegir="' + i + '" aria-selected="' + (i === prediccion.activo) + '">' +
        '<span>' + (it.tipo === 'reciente' ? icono('reciente') : it.tipo === 'lugar' ? icono('pin') : it.tipo === 'nuevo' ? '+' : icono('buscar')) + ' ' + h(it.texto) + '</span>' + (it.nota ? '<small>' + h(it.nota) + '</small>' : '') + '</li>';
    }).join('');
    ul.hidden = !prediccion.items.length;
    inp.setAttribute('aria-expanded', String(!ul.hidden));
    if (prediccion.activo >= 0) inp.setAttribute('aria-activedescendant', ul.id + '-' + prediccion.activo); else inp.removeAttribute('aria-activedescendant');
  }
  function mostrarPrediccion(inp) { prediccion = { input: inp, items: itemsDePrediccion(inp), activo: -1 }; pintarPrediccion(); }
  function cerrarPredicciones() {
    Array.prototype.forEach.call(document.querySelectorAll('.predice-lista'), function (u) { u.hidden = true; });
    Array.prototype.forEach.call(document.querySelectorAll('[data-predice]'), function (i) { i.setAttribute('aria-expanded', 'false'); });
    prediccion = { input: null, items: [], activo: -1 };
  }
  // Pone un puesto como botón elegido dentro de un grupo de chips (y lo marca) y avisa al formulario.
  function marcarChip(contenedorId, nombre, clave, texto, tipo) {
    var cont = document.querySelector('#' + contenedorId + ' .chips');
    if (!cont) return;
    var ya = cont.querySelector('input[value="' + clave + '"]');
    if (!ya) {
      var lab = document.createElement('label'); lab.className = 'chip';
      lab.innerHTML = '<input type="' + tipo + '" name="' + nombre + '" value="' + h(clave) + '"><span>' + h(texto) + '</span>';
      cont.appendChild(lab); ya = lab.firstChild;
    }
    ya.checked = true;
    ya.dispatchEvent(new Event('change', { bubbles: true }));
  }
  function elegirPrediccion(i) {
    var it = prediccion.items[i], inp = prediccion.input;
    if (!it || !inp) return;
    var modo = inp.getAttribute('data-predice');
    if (modo === 'lugar') { inp.value = etiquetaLugar(it.valor); inp.form.distrito.value = it.valor; cerrarPredicciones(); return; }
    if (modo === 'busqueda') {
      if (it.tipo === 'reciente') { var b = A.busquedasRecientes()[it.valor]; cerrarPredicciones(); if (b) { filtros = Object.assign(filtrosVacios(), JSON.parse(JSON.stringify(b))); render(); } return; }
      inp.value = it.tipo === 'cargo' ? it.texto : it.valor; cerrarPredicciones();
      if (inp.form.requestSubmit) inp.form.requestSubmit(); else inp.form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
      return;
    }
    if (modo === 'perfil' && it.tipo === 'cargo') { inp.value = ''; cerrarPredicciones(); marcarFicha('perfil-oficios', 'oficios', it.valor, it.texto); return; }
    if (modo === 'publicar') {
      if (it.tipo === 'cargo') { inp.value = ''; cerrarPredicciones(); marcarChip('publicar-oficios', 'oficio', it.valor, it.texto, 'radio'); return; }
      if (it.tipo === 'nuevo') { cerrarPredicciones(); abrirCargoNuevo(it.valor); }
    }
  }
  // Escribir un lugar sin elegirlo de la lista: se toma si coincide con uno solo.
  function resolverLugar(texto) {
    var l = lugaresPosibles(texto);
    return l.length === 1 ? l[0].valor : '';
  }
  // Mini formulario: un negocio suma el puesto que no está, con todo lo que se pide en un aviso.
  function abrirCargoNuevo(texto) {
    var area = D.areas[D.areas.length - 1];
    dialogo('<form data-form="cargo-nuevo"><h2>Sumar un puesto nuevo</h2>' +
      '<p class="nota" style="margin-top:0">Queda disponible para su negocio al momento. Además se lo mostramos a Coddvisor: si muchos negocios piden lo mismo, entra a la lista para todos.</p>' +
      '<div class="campo"><label for="cn-nombre">Nombre del puesto</label><input id="cn-nombre" name="nombre" type="text" maxlength="60" required value="' + h(texto || '') + '"></div>' +
      '<div class="campo"><label for="cn-area">¿En qué área está?</label><select id="cn-area" name="area" data-cambio="area-cargo">' + D.areas.map(function (x) { return '<option value="' + h(x.clave) + '"' + (x.clave === area.clave ? ' selected' : '') + '>' + h(x.nombre) + '</option>'; }).join('') + '</select></div>' +
      '<div class="campo"><span class="rotulo">¿A quién busca?</span>' + chips('tipo', D.tiposDePuesto.filter(function (t) { return !t.practicas; }).map(function (t) { return { clave: t.clave, texto: t.corto }; }), ['oficio'], 'radio') + '</div>' +
      '<div class="campo"><label for="cn-desc">Descripción</label><textarea id="cn-desc" name="descripcion" data-plantilla>' + h(area.descripcion) + '</textarea></div>' +
      '<div class="campo"><label for="cn-tareas">Qué hará (una tarea por línea)</label><textarea id="cn-tareas" name="tareas" data-plantilla>' + h(area.tareas.join('\n')) + '</textarea></div>' +
      '<div class="campo"><label for="cn-req">Qué busca (uno por línea)</label><textarea id="cn-req" name="requisitos" data-plantilla>' + h(area.requisitos.join('\n')) + '</textarea></div>' +
      '<div class="campo"><label for="cn-q0">Pregunta de sí o no para quienes postulan</label><input id="cn-q0" name="q0" type="text" data-plantilla value="' + h(area.preguntas[0].texto) + '"></div>' +
      '<div class="error-campo" data-error hidden></div>' +
      '<div class="fila"><button class="boton-3" type="button" data-accion="cerrar-dialogo">Cancelar</button><button class="boton" type="submit">Usar este puesto</button></div></form>');
  }
  function aplicarOficioAlBorrador(b, clave) {
    var o = oficio(clave);
    b.oficio = clave; b.titulo = o.nombre; b.descripcion = o.descripcion;
    b.tareas = o.tareas.join('\n'); b.requisitos = o.requisitos.join('\n');
    b.preguntas = o.preguntas.map(function (q) { return { texto: q.texto, buena: q.buena }; });
    // Cada opción queda con un tipo de persona que ese puesto admite.
    b.opciones.forEach(function (op) {
      if (op.tipo && o.tipos.indexOf(op.tipo) !== -1) return;
      op.tipo = o.tipos[0];
      if (tipoPuesto(op.tipo).jornadas.indexOf(op.jornada) === -1) op.jornada = '';
      if (tipoPuesto(op.tipo).practicas) op.periodo = 'mes';
    });
  }
  // Una ficha de la maqueta: un botón que se prende y se apaga. valores() la lee por su grupo.
  function fichaV(grupo, valor, texto, prendida) {
    return '<button type="button" class="ficha-t" data-accion="ficha" data-grupo="' + h(grupo) + '" value="' + h(valor) + '" aria-pressed="' + (prendida ? 'true' : 'false') + '">' + h(texto) + '</button>';
  }
  function grupoFichasV(id, rotulo, grupo, opciones, elegidas, ayuda) {
    return '<div class="campo"><span class="rotulo-campo" id="' + id + '">' + h(rotulo) + '</span><div class="fichas" role="group" aria-labelledby="' + id + '">' +
      opciones.map(function (o) { var v = typeof o === 'string' ? o : o.clave; return fichaV(grupo, v, typeof o === 'string' ? o : o.texto, elegidas.indexOf(v) !== -1); }).join('') + '</div>' +
      (ayuda ? '<p class="ayuda">' + h(ayuda) + '</p>' : '') + '</div>';
  }
  // Los trabajos del perfil: los más pedidos y los que ya eligió, más el buscador para el resto.
  function perfilOficiosV(sel) {
    var claves = A.buscarCargos('', 10).map(function (o) { return o.clave; });
    sel.forEach(function (k) { if (oficio(k) && claves.indexOf(k) === -1) claves.push(k); });
    return '<div class="fichas" id="perfil-oficios" role="group" aria-label="' + h(VPF.busca) + '">' + claves.map(function (k) { return fichaV('oficios', k, oficio(k).nombre, sel.indexOf(k) !== -1); }).join('') + '</div>' +
      '<div class="campo"><label for="buscar-oficio">' + h(VPF.buscarOtro) + '</label><div class="predice"><input class="entrada" id="buscar-oficio" type="search" name="buscarCargo" placeholder="' + h(VPF.buscarEjemplo) + '" autocomplete="off" role="combobox" aria-expanded="false" aria-autocomplete="list" aria-controls="lista-oficio" data-predice="perfil"><ul class="predice-lista" id="lista-oficio" role="listbox" hidden></ul></div></div>';
  }
  // Suma a las fichas el trabajo elegido en el buscador y lo prende, si cabe.
  function marcarFicha(contenedorId, grupo, clave, texto) {
    var cont = document.getElementById(contenedorId);
    if (!cont) return;
    var b = cont.querySelector('[data-grupo="' + grupo + '"][value="' + clave + '"]');
    if (!b) { cont.insertAdjacentHTML('beforeend', fichaV(grupo, clave, texto, false)); b = cont.lastElementChild; }
    if (b.getAttribute('aria-pressed') !== 'true') acciones.ficha(b);
  }
  // Lo que sabe hacer, en casillas como «Lo que ya tiene» de la maqueta. Lo confirmado lleva el nombre del negocio.
  function casillasSabeV(oficios, marcadas, per) {
    var quien = {};
    (per ? A.confirmacionesDe(per) : []).forEach(function (c) {
      if (c.tipo !== 'negocio') return;
      var e = A.empresa(c.empresaId), n = e ? e.nombre : VC.negocioQueSeFue;
      c.habilidades.forEach(function (k) { if ((quien[k] = quien[k] || []).indexOf(n) === -1) quien[k].push(n); });
    });
    var l = habilidadesPara(oficios, marcadas);
    if (!l.length) return '<p class="chico suave">' + h(VPF.sabeSinOficio) + '</p>';
    return '<div class="rejilla-2">' + l.map(function (x) {
      return '<label class="casilla"><input type="checkbox" name="habilidades" value="' + h(x.clave) + '"' + (marcadas.indexOf(x.clave) !== -1 ? ' checked' : '') + '><span>' + h(x.texto) +
        (quien[x.clave] ? '<br><span class="chico suave">' + h(rellenar(VPF.confirmadoPor, { negocios: unirConY(quien[x.clave]) })) + '</span>' : '') + '</span></label>';
    }).join('') + '</div>';
  }
  // «¿Qué hizo?» agrupado por área, porque la lista es larga.
  function opcionesDeOficio(elegido) {
    return D.areas.map(function (ar) {
      var l = A.oficiosTodos().filter(function (o) { return o.clave !== 'otro' && !o.propio && o.area === ar.clave; });
      return l.length ? '<optgroup label="' + h(ar.nombre) + '">' + l.map(function (o) { return '<option value="' + h(o.clave) + '"' + (o.clave === elegido ? ' selected' : '') + '>' + h(o.nombre) + '</option>'; }).join('') + '</optgroup>' : '';
    }).join('');
  }
  // ---------- La página del aviso ----------
  var TA = D.proximoPaso.aviso;
  function unirConY(l) { return l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' y ' + l[l.length - 1]; }
  var vistasContadas = {};
  // Qué se le ofrece a una persona en un aviso: «caja» dice en qué está con este aviso (ya no recibe, la
  // invitación, lo que le frena), «postular» si puede postular y «espera» si postular aquí no gasta cupo.
  // La usan la página del aviso y el aviso al lado de la lista, para que los dos ofrezcan lo mismo.
  function accionDelAviso(a, s) {
    var e = A.empresa(a.empresaId);
    // Lo que ya terminó no cuenta: si el aviso volvió a publicarse, puede postular de nuevo (RF-TAL-08).
    var mia = s.postulante && A.postulacionVigente(s.postulante.id, a.id);
    var inv = !mia && s.postulante ? A.invitacionDe(s.postulante.id, a.id) : null, caja = '', postular = false;
    if (a.estado === 'corrigiendo') caja = '<div class="aviso-s">' + ic('nota') + '<span>' + h(VT.corrigiendoLargo) + '</span></div>';
    else if (a.estado !== 'activo') caja = '<div class="aviso-s">' + ic('reloj') + '<span>' + h(VT.yaNoRecibeLargo) + '</span></div>';
    else if (mia) caja = '';
    // Quien trabaja en un negocio lo toca y lee que use otro correo (R53). En el aviso de su negocio no sale.
    else if (s.papel === 'empresa') postular = !(s.empresa && s.empresa.id === a.empresaId);
    else if (inv && inv.estado === 'enviada') {
      caja = '<div class="aviso-s ok">' + ic('chat') + '<div><p><b>' + h(rellenar(VT.invito, { negocio: e.nombre })) + '</b></p>' + (inv.mensaje ? '<p>«' + h(inv.mensaje) + '»</p>' : '') +
        '<p>' + h(VT.invitoNota) + '</p><div><button class="enlace" type="button" data-accion="no-invitacion" data-aviso="' + a.id + '">' + h(VT.ahoraNo) + '</button></div></div></div>';
      postular = true;
    } else if (frenoDe(s, a)) caja = cajaFreno(frenoDe(s, a));
    else postular = true;
    return { mia: mia, caja: caja, postular: postular, espera: a.estado === 'activo' && !mia && s.papel !== 'empresa' && !!A.avisoQueEspera(a) };
  }
  function vistaAviso(id) {
    var a = A.aviso(id);
    if (!a) return '<p>Ese aviso no existe.</p><a href="#/">Ver todos los avisos</a>';
    var s = sesion();
    // Una visita se cuenta una vez por sesión y no cuenta la del propio negocio.
    if (!(s.papel === 'empresa' && s.empresa && s.empresa.id === a.empresaId) && !vistasContadas[a.id]) { vistasContadas[a.id] = true; A.registrarVista(a.id); }
    return { sinMarco: true, html: paginaDelAviso(a, s, ''), montar: montarVitrina };
  }
  // El aviso entero, angosto como la maqueta, y los avisos parecidos. «panel» es el de postular, si está abierto.
  function paginaDelAviso(a, s, panel) {
    return '<div class="vitrina"><div class="pagina pagina-angosta">' + detalleDelAviso(a, s, true) + avisosParecidos(a, [], true) + '</div>' + panel + '</div>';
  }

  // ---------- Entrar ----------
  // Al abrir se entra solo con Google (1-dic-2026, RF-TAL-01). El alta con correo llega cuando la construya
  // identidad, para todo Coddvisor: así nadie termina con dos cuentas por entrar de dos formas. La tarjeta es la de
  // la maqueta (etapa 2c, cuarta parte); las píldoras cambian de lado y conservan adónde volver.
  var VEN = VT.entrar, VLA = VT.lados;
  function vistaEntrar(papel, consulta) {
    var volver = consulta.volver || '', persona = papel === 'postulante', dentro = sesion();
    if (!persona && dentro.papel === 'postulante' && dentro.postulante) { ir('/empresa/datos'); return ''; }
    var gratis = D.planes.filter(function (x) { return x.clave === P.planInicial; })[0];
    var opciones = [{ v: 'postulante', t: VEN.persona }, { v: 'empresa', t: VEN.negocio }];
    var html = '<div class="vitrina"><div class="pagina pagina-entrar"><div class="tarjeta bloque">' +
      '<div>' + lemaV(persona ? D.portada.postulante.ojo : D.portada.empresa.ojo) + '<h1>' + h(VEN.titulo) + '</h1>' +
      '<p class="medio">' + h(persona ? VEN.bajadaPersona : rellenar(VEN.bajadaNegocio, { n: gratis.publicacionesPorMes })) + '</p></div>' +
      '<fieldset class="pildoras" data-cambio="entrar-tipo" data-volver="' + h(volver) + '"><legend>' + h(VEN.quien) + '</legend>' + opciones.map(function (o) {
        return '<label><input type="radio" name="quien" value="' + o.v + '"' + (o.v === papel ? ' checked' : '') + '>' + h(o.t) + '</label>';
      }).join('') + '</fieldset>' +
      '<button class="btn btn-3 btn-ancho" type="button" data-accion="google" data-papel="' + papel + '" data-volver="' + h(volver) + '">' + ic('google') + h(VEN.google) + '</button>' +
      '<p class="chico medio">' + h(VEN.soloGoogle) + (persona ? '' : ' ' + h(rellenar(VEN.erp, { erp: D.productos.erp }))) + '</p>' +
      '</div></div></div>';
    return { sinMarco: true, html: html, montar: montarVitrina };
  }
  function entrar(papel, cuentaId, volver) {
    // El lado no se elige: lo dice lo que la cuenta ya es (R53, RF-TAL-60).
    var pedia = papel;
    papel = A.trabajaEnUnNegocio(cuentaId) ? 'empresa' : A.postulanteDeCuenta(cuentaId) ? 'postulante' : papel;
    A.cambiar(function (e) { e.sesion = { papel: papel, cuentaId: cuentaId }; });
    olvidarLoDeLaPantalla();
    var s = sesion();
    if (papel !== pedia) ir(papel === 'postulante' ? '/empresa/datos' : volver || '/empresa');
    else if (papel === 'postulante') ir(s.postulante ? (volver || '/mis-postulaciones') : '/perfil' + (volver ? '?volver=' + encodeURIComponent(volver) : ''));
    else ir(enPausa(s) ? '/configuracion' : s.empresa ? '/empresa' : '/empresa/datos');
  }
  function cuentaNueva(metodo, nombre, contacto) {
    var existente = E().cuentas.filter(function (c) { return c.contacto === contacto; })[0];
    if (existente) return existente.id;
    var id = A.nuevoId('c-');
    A.cambiar(function (e) { e.cuentas.push({ id: id, metodo: metodo, nombre: nombre, contacto: contacto }); });
    return id;
  }

  // ---------- Perfil del postulante ----------
  // El CV mientras se edita el perfil: sin tocar (undefined), quitado (null) o uno nuevo.
  var cvEnEdicion;
  // Los documentos mientras se edita el perfil: sin tocar (undefined) o la copia de trabajo.
  var docsEnEdicion;
  function datosDelPerfil(f) {
    return {
      nombre: f.nombre.value.trim(), distrito: f.distrito.value, celular: f.celular.value.replace(/\D/g, ''),
      oficios: valores(f, 'oficios'), estudios: f.estudios.value, experiencia: f.experiencia.value, disponibilidad: valores(f, 'disponibilidad'),
      correo: f.correo.value.trim(), avisarVencimiento: f.avisarVencimiento ? f.avisarVencimiento.checked : true, habilidades: valores(f, 'habilidades'), jornadaBusca: valores(f, 'jornadaBusca'), distritosPosibles: valores(f, 'distritosPosibles'),
      experiencias: leerExperiencias(f),
      oficiosSugeridos: f.otroOficio.value.split(',').map(function (x) { return x.trim(); }).filter(Boolean).slice(0, P.maxOficiosSugeridos),
      sueldoAnterior: leerSueldoAnterior(f),
    };
  }
  // El sueldo anterior, para comparar (Su próximo paso). Es de la persona: el negocio no lo ve.
  function leerSueldoAnterior(f) {
    if (!f.sueldoAnterior) return null;
    var n = Number(String(f.sueldoAnterior.value).replace(/,/g, '').replace(/[^\d.]/g, ''));
    return n > 0 ? n : null;
  }
  // La moneda del país, para el prefijo del sueldo: la escribe el formateador, no el código.
  function simboloMoneda() {
    var x = new Intl.NumberFormat(D.pais.idioma, { style: 'currency', currency: D.pais.moneda }).formatToParts(0).filter(function (y) { return y.type === 'currency'; })[0];
    return x ? x.value : D.pais.moneda;
  }
  function sueldoV(p) {
    var con = !!(p && p.permisoSueldoAnterior);
    return '<section class="tarjeta bloque"><h2>' + h(VPF.sueldo) + ' <span class="suave">(' + h(T2.compararEtiqueta.toLowerCase()) + ')</span></h2>' +
      '<div class="rejilla-2"><div class="campo"><label for="sueldo-anterior">' + h(T2.compararCampo) + '</label><div class="prefijo"><span>' + h(simboloMoneda()) + '</span>' +
      '<input class="entrada" id="sueldo-anterior" name="sueldoAnterior" type="text" inputmode="decimal" autocomplete="off" placeholder="' + h(T2.compararEjemplo) + '" value="' + h(p && p.sueldoAnterior ? p.sueldoAnterior : '') + '"></div></div></div>' +
      '<label class="casilla"><input type="checkbox" name="permisoSueldoAnterior"' + (con ? ' checked' : '') + '><span>' + h(T2.compararPermiso) + '<br><span class="chico suave">' + h(T2.compararNota) + '</span></span></label></section>';
  }
  // Los trabajos anteriores viven en filas del formulario: se leen de ahí.
  function leerExperiencias(f) {
    return Array.prototype.map.call(f.querySelectorAll('[data-exp]'), function (fila) {
      return { oficio: fila.querySelector('[name="exp_oficio"]').value, negocio: fila.querySelector('[name="exp_negocio"]').value, tiempo: fila.querySelector('[name="exp_tiempo"]').value };
    }).filter(function (x) { return x.oficio; });
  }
  // Un trabajo anterior: la fila de la maqueta, con los nombres que lee leerExperiencias.
  function filaTrabajoV(x) {
    function opciones(lista, elegido) { return lista.map(function (o) { return '<option value="' + h(o.v) + '"' + (o.v === elegido ? ' selected' : '') + '>' + h(o.t) + '</option>'; }).join(''); }
    function campo(rotulo, nombre, opcionesHtml) { return '<label class="campo"><span class="rotulo-campo">' + h(rotulo) + '</span><select class="entrada" name="' + nombre + '"><option value="">' + h(VPF.elija) + '</option>' + opcionesHtml + '</select></label>'; }
    return '<div class="trabajo" data-exp>' +
      campo(VPF.queHizo, 'exp_oficio', opcionesDeOficio(x.oficio)) +
      campo(VPF.enQueNegocio, 'exp_negocio', opciones(D.rubros.map(function (r) { return { v: r, t: r }; }), x.negocio)) +
      campo(VPF.cuantoTiempo, 'exp_tiempo', opciones(D.tiemposDeTrabajo.map(function (r) { return { v: r.clave, t: r.texto }; }), x.tiempo)) +
      '<button type="button" class="btn btn-3 btn-chico" data-accion="quitar-experiencia" aria-label="' + h(VPF.quitarTrabajo) + '">' + h(VT.quitar) + '</button></div>';
  }
  function docsVigentes(p) { return docsEnEdicion === undefined ? (p && p.documentos ? p.documentos : []) : docsEnEdicion; }
  function cvVigente(p) { return cvEnEdicion === undefined ? (p ? p.cv : null) : cvEnEdicion; }
  // Lo que falta para un perfil completo. El CV suma, pero no es obligatorio.
  function completitud(d, cv) {
    var partes = [['Su nombre', !!d.nombre], ['Su distrito', !!d.distrito], ['Qué trabajo busca', d.oficios.length > 0], ['Sus estudios', !!d.estudios],
      ['Su experiencia', !!d.experiencia], ['Cuándo puede trabajar', d.disponibilidad.length > 0], ['Su celular', d.celular.length === D.pais.digitosCelular], ['Lo que sabe hacer', d.habilidades.length > 0], ['Dónde trabajó antes', d.experiencias.length > 0], ['Su CV', !!cv]];
    return { hechas: partes.filter(function (x) { return x[1]; }).length, total: partes.length, faltan: partes.filter(function (x) { return !x[1]; }).map(function (x) { return x[0]; }) };
  }
  // La barra de «Perfil completo», con lo que ya completó y lo que sigue. La usan Mi perfil y Mi camino.
  function barraPerfilV(c, despues) {
    var falta = c.faltan[0];
    return '<div class="barra-meta" role="meter" aria-valuemin="0" aria-valuemax="' + c.total + '" aria-valuenow="' + c.hechas + '" aria-label="' + h(VC.perfilMedidor) + '"><i style="width:' + Math.round(c.hechas / c.total * 100) + '%"></i></div>' +
      '<p class="chico">' + (falta ? '<b>' + h(rellenar(VC.perfilVa, { n: c.hechas, m: c.total })) + '</b> ' + h(rellenar(VC.perfilSigue, { falta: falta.charAt(0).toLowerCase() + falta.slice(1) })) : '<b>' + h(VC.perfilCompleto) + '</b>') + (despues ? ' ' + h(despues) : '') + '</p>';
  }
  // «Así le ven los negocios», armado con lo que va escribiendo. La ficha entera la ve el negocio al revisar.
  function asiLeVenV(d) {
    var linea = [d.distrito, d.estudios ? estudiosTexto(d.estudios) : '', d.experiencia ? experiencia(d.experiencia) : ''].filter(Boolean).map(function (x) { return x + '.'; }).join(' ');
    var n = d.habilidades.length;
    return '<div class="persona-f"><span class="avatar avatar-56">' + h(iniciales(d.nombre || '') || '?') + '</span><div class="doble"><b>' + h(d.nombre || VPF.suNombre) + '</b>' + (linea ? '<span class="chico suave">' + h(linea) + '</span>' : '') + '</div></div>' +
      (d.oficios.length ? '<div class="etiquetas">' + d.oficios.map(function (o) { return '<span class="etiqueta">' + h(oficio(o).nombre) + '</span>'; }).join('') + '</div>' : '') +
      '<p class="chico medio">' + h(rellenar(VPF.puedeTrabajar, { cuando: D.disponibilidades.filter(function (x) { return d.disponibilidad.indexOf(x) !== -1; }).join(', ').toLowerCase() || VPF.sinMarcar })) + (n ? ' ' + h(n === 1 ? VPF.sabeUna : rellenar(VPF.sabeMarcadas, { n: n })) : '') + '</p>';
  }
  // ---------- «Su CV, sin costo»: un PDF armado con el perfil ----------
  // Se arma aquí mismo, sin servicio de afuera. Los anchos son los de Helvetica, para partir las líneas.
  var ANCHOS_HELV = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
  function anchoPdf(t, tam, negrita) {
    var w = 0;
    for (var i = 0; i < t.length; i++) {
      var c = t.charAt(i), k = c.charCodeAt(0);
      if (k < 32 || k > 126) { c = c.normalize('NFD').charAt(0); k = c.charCodeAt(0); }
      w += k >= 32 && k <= 126 ? ANCHOS_HELV[k - 32] : 556;
    }
    return w * tam / 1000 * (negrita ? 1.06 : 1);
  }
  function partirPdf(t, tam, negrita, ancho) {
    var palabras = String(t).split(' '), lineas = [], actual = '';
    palabras.forEach(function (w) {
      var prueba = actual ? actual + ' ' + w : w;
      if (actual && anchoPdf(prueba, tam, negrita) > ancho) { lineas.push(actual); actual = w; } else actual = prueba;
    });
    if (actual) lineas.push(actual);
    return lineas;
  }
  function textoPdf(t) {
    return String(t).replace(/[\\()]/g, '\\$&').replace(/[\u0080-\u00ff]/g, function (c) { return '\\' + c.charCodeAt(0).toString(8); }).replace(/\u2022/g, '\\225').replace(/[^\u0000-\u00ff]/g, '?');
  }
  // Los colores salen de la marca (marca/colores.css), no se escriben aquí.
  function colorPdf(nombre, defecto) {
    var v = getComputedStyle(document.documentElement).getPropertyValue(nombre).trim();
    var m = /^#([0-9a-f]{6})$/i.exec(v) || /^#([0-9a-f]{6})$/i.exec(defecto), n = parseInt(m[1], 16);
    return ((n >> 16) / 255).toFixed(3) + ' ' + (((n >> 8) & 255) / 255).toFixed(3) + ' ' + ((n & 255) / 255).toFixed(3);
  }
  function celularBonito(n) { n = String(n || '').replace(/\D/g, ''); return n.length === 9 ? n.slice(0, 3) + ' ' + n.slice(3, 6) + ' ' + n.slice(6) : n; }
  function pdfCv(d, documentos) {
    var W = 595.28, H = 841.89, M = 44, ANCHO = W - 2 * M;
    var cob = colorPdf('--cobalto', '#0B1841'), azul = colorPdf('--azul-real', '#1554E0'), cel = colorPdf('--celeste', '#2CB7F5'), celc = colorPdf('--celeste-claro', '#BFE8FC');
    var ambc = colorPdf('--ambar-claro', '#FFD3A1'), amb = colorPdf('--ambar', '#FF8F1F'), ambt = colorPdf('--ambar-tostado', '#B05008'), gris = colorPdf('--texto-2', '#3A476B');
    var franja = [cob, azul, cel, celc, ambc, amb, ambt];
    var paginas = [], pag = null, y = 0;
    function rect(x, yy, w, h, col) { pag.push(col + ' rg ' + x.toFixed(2) + ' ' + yy.toFixed(2) + ' ' + w.toFixed(2) + ' ' + h.toFixed(2) + ' re f'); }
    function texto(t, x, yy, tam, neg, col, sep) { pag.push('BT ' + (neg ? '/F2 ' : '/F1 ') + tam + ' Tf ' + col + ' rg ' + (sep || 0) + ' Tc ' + x.toFixed(2) + ' ' + yy.toFixed(2) + ' Td (' + textoPdf(t) + ') Tj ET'); }
    function ajustado(t, tam, neg, ancho, minimo) { while (anchoPdf(t, tam, neg) > ancho && tam > minimo) tam -= 0.5; return tam; }
    function nueva(primera) {
      pag = []; paginas.push(pag);
      if (primera) {
        rect(0, H - 150, W, 150, cob);
        var nombre = d.nombre || 'Su nombre', tam = ajustado(nombre, 30, true, ANCHO, 16);
        texto(nombre, M, H - 80, tam, true, '1 1 1');
        var contacto = [d.distrito, celularBonito(d.celular), d.correo].filter(Boolean).join(', ');
        if (contacto) texto(contacto, M, H - 104, ajustado(contacto, 11, false, ANCHO, 8), false, celc);
        var busca = d.oficios.map(function (o) { return oficio(o).nombre; }).join(', ');
        if (busca) { var t2 = partirPdf('Busca trabajo de ' + busca, 12, true, ANCHO)[0]; texto(t2, M, H - 130, 12, true, amb); }
        franja.forEach(function (c, i) { rect(i * W / 7, H - 157, W / 7 + 0.5, 7, c); });
        y = H - 157 - 40;
      } else y = H - 56;
      franja.forEach(function (c, i) { rect(i * W / 7, 0, W / 7 + 0.5, 4, c); });
      texto('CV hecho con Coddvisor Talento. Coddvisor no verifica estos datos.', M, 18, 8, false, gris);
    }
    function seccion(titulo, lineas, lista) {
      if (!lineas.length) return;
      if (y < 130) nueva(false);
      texto(titulo.toUpperCase(), M, y, 8.5, true, azul, 1.4);
      rect(M, y - 7, 26, 2, amb);
      y -= 26;
      lineas.forEach(function (l) {
        var nota = l.charAt(0) === '~'; // una línea que empieza con «~» es una nota: sin viñeta y en gris
        if (nota) l = l.slice(1);
        partirPdf(l, 11, false, ANCHO - (lista && !nota ? 14 : 0)).forEach(function (ln, i) {
          if (y < 56) nueva(false);
          if (lista && !nota && i === 0) texto('\u2022', M, y, 11, true, amb);
          texto(ln, M + (lista && !nota ? 14 : 0), y, nota ? 10 : 11, false, nota ? gris : cob);
          y -= 16;
        });
      });
      y -= 14;
    }
    nueva(true);
    seccion('Estudios y experiencia', [d.estudios ? estudiosTexto(d.estudios) : '', d.experiencia ? 'Experiencia: ' + experiencia(d.experiencia) : ''].filter(Boolean));
    seccion('Dónde trabajó antes', (d.experiencias || []).map(textoExperiencia).filter(Boolean), true);
    seccion('Lo que sabe hacer', (d.habilidades || []).map(habilidadTexto), true);
    seccion('Cuándo y dónde puede trabajar', [
      d.disponibilidad && d.disponibilidad.length ? 'Disponible: ' + d.disponibilidad.join(', ') : '',
      (d.jornadaBusca || []).length ? 'Horario que busca: ' + d.jornadaBusca.join(', ') : '',
      (d.distritosPosibles || []).length ? 'Puede ir a: ' + d.distritosPosibles.join(', ') : ''].filter(Boolean));
    seccion('Documentos que puede mostrar', (documentos || []).map(function (x) { return tipoDoc(x.clase).texto + (x.vence ? ', vence el ' + fechaCompleta(x.vence) : ''); }).concat((documentos || []).length ? ['~Los envía aparte, si el negocio los pide.'] : []), true);
    if (paginas.length > 1) paginas.forEach(function (c, i) { pag = c; texto('Página ' + (i + 1) + ' de ' + paginas.length, W - M - 60, 18, 8, false, gris); });
    // Los objetos del PDF: 1 catálogo, 2 páginas, 3 y 4 las dos letras, 5 la ficha, y luego una página y su contenido por hoja.
    var objs = [], kids = [];
    paginas.forEach(function (c, i) {
      var po = 6 + i * 2, co = 7 + i * 2, flujo = c.join('\n');
      kids.push(po + ' 0 R');
      objs[po] = '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + W + ' ' + H + '] /Contents ' + co + ' 0 R /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> >>';
      objs[co] = '<< /Length ' + flujo.length + ' >>\nstream\n' + flujo + '\nendstream';
    });
    objs[1] = '<< /Type /Catalog /Pages 2 0 R >>';
    objs[2] = '<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + paginas.length + ' >>';
    objs[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
    objs[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
    objs[5] = '<< /Title (' + textoPdf('CV de ' + (d.nombre || '')) + ') /Producer (Coddvisor Talento) >>';
    var salida = '%PDF-1.4\n', pos = [];
    for (var n = 1; n < objs.length; n++) { pos[n] = salida.length; salida += n + ' 0 obj\n' + objs[n] + '\nendobj\n'; }
    var xref = salida.length;
    salida += 'xref\n0 ' + objs.length + '\n0000000000 65535 f \n';
    for (var k = 1; k < objs.length; k++) salida += ('0000000000' + pos[k]).slice(-10) + ' 00000 n \n';
    salida += 'trailer\n<< /Size ' + objs.length + ' /Root 1 0 R /Info 5 0 R >>\nstartxref\n' + xref + '\n%%EOF';
    return new Blob([salida], { type: 'application/pdf' });
  }
  function cvPdfDelFormulario() {
    var f = document.querySelector('form[data-form="perfil"]'), s = sesion();
    if (!f) return null;
    var d = datosDelPerfil(f);
    if (!d.nombre) { flotante('Escriba su nombre para armar el CV.'); return null; }
    return { blob: pdfCv(d, docsVigentes(s.postulante)), nombre: 'CV ' + d.nombre.replace(/[^\wÁÉÍÓÚÜÑáéíóúüñ ]/g, '').trim() + '.pdf' };
  }
  // Un CV armado con el perfil: lo que ven las empresas cuando la persona no sube uno.
  function cvArmado(d) {
    function seccion(t, v) { return v ? '<section><h4>' + h(t) + '</h4><p>' + h(v) + '</p></section>' : ''; }
    return '<article class="hoja-cv" aria-label="CV armado con su perfil"><header><h3>' + h(d.nombre || 'Su nombre') + '</h3><p>' + h(d.distrito || 'Su distrito')  + '</p></header>' +
      seccion('Busca trabajo de', d.oficios.map(function (o) { return oficio(o).nombre; }).join(', ')) +
      seccion('Estudios', d.estudios ? estudiosTexto(d.estudios) : '') +
      seccion('Experiencia', d.experiencia ? experiencia(d.experiencia) : '') +
      seccion('Puede trabajar', d.disponibilidad.join(', ')) +
      seccion('Sabe hacer', (d.habilidades || []).map(habilidadTexto).join(', ')) +
      seccion('Dónde trabajó', (d.experiencias || []).map(textoExperiencia).filter(Boolean).join('; ')) +
      seccion('Horario que busca', (d.jornadaBusca || []).join(', ')) +
      seccion('Puede ir a', (d.distritosPosibles || []).join(', ')) +
      '<footer>CV armado con su perfil en Coddvisor Talento</footer></article>';
  }
  // Los CV se guardan aparte, en IndexedDB: en el almacén de texto del navegador solo cabrían archivos chicos.
  // El perfil y cada postulación guardan solo la ficha (nombre, peso, tipo, archivoId); el archivo se comparte.
  var Archivos = (function () {
    var bd = null, memoria = {};
    function abrir() {
      return new Promise(function (resolver) {
        try {
          var r = indexedDB.open('talento-archivos', 1);
          r.onupgradeneeded = function () { r.result.createObjectStore('cv'); };
          r.onsuccess = function () { bd = r.result; resolver(true); };
          r.onerror = function () { resolver(false); };
        } catch (err) { resolver(false); }
      });
    }
    function cargar() {
      return abrir().then(function (ok) {
        if (!ok) return;
        return new Promise(function (resolver) {
          try {
            var tx = bd.transaction('cv'), c = tx.objectStore('cv').openCursor();
            c.onsuccess = function () { var cur = c.result; if (cur) { memoria[cur.key] = cur.value; cur.continue(); } };
            tx.oncomplete = tx.onerror = tx.onabort = function () { resolver(); };
          } catch (err) { resolver(); }
        });
      });
    }
    function guardar(id, blob) {
      memoria[id] = blob;
      return new Promise(function (resolver) {
        if (!bd) { resolver(false); return; }
        try {
          var tx = bd.transaction('cv', 'readwrite');
          tx.objectStore('cv').put(blob, id);
          tx.oncomplete = function () { resolver(true); };
          tx.onerror = tx.onabort = function () { resolver(false); };
        } catch (err) { resolver(false); }
      });
    }
    return { cargar: cargar, guardar: guardar, blob: function (id) { return memoria[id] || null; } };
  })();
  function tieneArchivo(cv) { return !!(cv && ((cv.archivoId && Archivos.blob(cv.archivoId)) || cv.datos)); }
  // Los PDF se ven dentro de la página con un enlace de objeto; los Word solo se descargan.
  var urlsDeCv = {};
  function urlDeArchivo(cv) {
    if (cv.archivoId) {
      var guardado = Archivos.blob(cv.archivoId);
      if (!guardado) return '';
      return urlsDeCv[cv.archivoId] || (urlsDeCv[cv.archivoId] = URL.createObjectURL(guardado));
    }
    var clave = cv.nombre + cv.kb + cv.datos.length;
    if (urlsDeCv[clave]) return urlsDeCv[clave];
    var partes = cv.datos.split(',');
    var tipo = partes[0].split(':')[1].split(';')[0];
    var binario = atob(partes[1]);
    var bytes = new Uint8Array(binario.length);
    for (var i = 0; i < binario.length; i++) bytes[i] = binario.charCodeAt(i);
    urlsDeCv[clave] = URL.createObjectURL(new Blob([bytes], { type: tipo }));
    return urlsDeCv[clave];
  }
  function esPdf(cv) { return !!(tieneArchivo(cv) && (cv.tipo === 'application/pdf' || (cv.datos && cv.datos.indexOf('data:application/pdf') === 0))); }
  // ---------- Documentos y certificados ----------
  function tipoDoc(c) { return D.tiposDeDocumento.filter(function (x) { return x.clave === c; })[0] || D.tiposDeDocumento[D.tiposDeDocumento.length - 1]; }
  function esImagen(d) { return !!(tieneArchivo(d) && d.tipo && d.tipo.indexOf('image/') === 0); }
  function fechaCompleta(dia) { return new Date(dia * 86400000).toLocaleDateString(D.pais.idioma, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }); }
  // El estado lleva ícono y texto: nunca depende solo del color.
  function estadoVence(d) {
    if (!d.vence) return null;
    var dias = d.vence - E().hoy;
    if (dias < 0) return { t: 'Venció el ' + fechaCompleta(d.vence), c: 'etiqueta-aviso' };
    if (dias <= P.diasAvisoVencimiento) return { t: dias === 0 ? 'Vence hoy' : 'Vence en ' + dias + (dias === 1 ? ' día' : ' días'), c: 'etiqueta-aviso' };
    return { t: 'Vigente hasta el ' + fechaCompleta(d.vence), c: '' };
  }
  function docsEditables() {
    if (docsEnEdicion === undefined) {
      var s = sesion();
      docsEnEdicion = JSON.parse(JSON.stringify(s.postulante && s.postulante.documentos ? s.postulante.documentos : []));
    }
    return docsEnEdicion;
  }
  function buscarDoc(id) {
    var s = sesion(), todos = (docsEnEdicion || []).concat(s.postulante && s.postulante.documentos || []);
    E().postulaciones.forEach(function (p) { todos = todos.concat(p.documentos || []); });
    return todos.filter(function (d) { return d.id === id; })[0];
  }
  function filaDocumento(d) {
    var st = estadoVence(d), t = tipoDoc(d.clase);
    var ver = esPdf(d) || esImagen(d) ? '<button class="boton-icono" type="button" data-accion="ver-doc" data-id="' + h(d.id) + '" aria-label="Ver ' + h(d.nombre) + '" title="Ver">' + icono('ojo') + '</button>' : '';
    var bajar = tieneArchivo(d) ? '<a class="boton-icono" href="' + urlDeArchivo(d) + '" download="' + h(d.nombre) + '" aria-label="Descargar ' + h(d.nombre) + '" title="Descargar">' + icono('descargar') + '</a>' : '';
    return '<div class="doc-fila"><div class="archivo-cv">' + icono('documento') + '<div><strong>' + h(d.nombre) + '</strong><span class="nota">' + h(t.texto) + ', ' + d.kb + ' KB</span></div>' + ver + bajar + '</div>' +
      '<p class="nota" style="margin:var(--espacio-2) 0 0">' + (st ? '<span class="etiqueta ' + st.c + '">' + icono('reloj') + h(st.t) + '</span>' : '') + (tieneArchivo(d) ? '' : ' En el prototipo no se guardó el archivo.') + '</p></div>';
  }
  // Un documento en Mi perfil, como la fila de la maqueta: qué es, si vence, el archivo y sus acciones.
  function filaDocV(dc) {
    var st = estadoVence(dc), vencio = dc.vence != null && dc.vence < E().hoy;
    var marca = !st ? '' : vencio ? etiquetaV('error', 'alerta', st.t) : st.c ? etiquetaV('aviso', 'reloj', st.t) : '<span class="etiqueta">' + h(st.t) + '</span>';
    return '<div class="fila-c doc"><span class="cuadro">' + ic('documento') + '</span><div><p class="sede-fila__nom"><b>' + h(tipoDoc(dc.clase).texto) + '</b>' + marca + '</p><p class="chico medio">' + h(dc.nombre + ', ' + detalleArchivo(dc)) + '</p></div>' +
      '<div class="doc__acc">' + accionesArchivoV(dc, 'ver-doc') + '<button type="button" class="btn btn-3 btn-chico" data-accion="quitar-doc" data-id="' + h(dc.id) + '" aria-label="' + h(rellenar(VPF.quitarArchivo, { nombre: dc.nombre })) + '">' + h(VT.quitar) + '</button></div></div>';
  }
  function bloqueDocs() {
    var lista = docsEditables();
    return (lista.length ? '<div class="lista-sedes">' + lista.map(filaDocV).join('') + '</div>' : '<p class="chico suave">' + h(VPF.sinDocs) + '</p>') +
      (lista.length >= P.maxDocumentos ? '<p class="chico medio">' + h(rellenar(VPF.docsLleno, { n: P.maxDocumentos })) + '</p>' : '');
  }
  function pintarDocs() { var el = document.getElementById('perfil-docs'); if (el) el.innerHTML = bloqueDocs(); }
  function guardarDocumento(archivo, clase, vence) {
    var kb = Math.round(archivo.size / 1024);
    if (!/\.(pdf|jpe?g|png)$/i.test(archivo.name)) return Promise.resolve({ error: 'Suba su documento en PDF o en foto (JPG o PNG).' });
    if (kb > P.pesoMaximoDocumentoKb) return Promise.resolve({ error: 'Ese archivo pesa más de ' + Math.round(P.pesoMaximoDocumentoKb / 1024) + ' MB. Pruebe con una foto más liviana.' });
    var tipo = archivo.type || (/\.pdf$/i.test(archivo.name) ? 'application/pdf' : /\.png$/i.test(archivo.name) ? 'image/png' : 'image/jpeg');
    var azar = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    return Archivos.guardar('doc-' + azar, new Blob([archivo], { type: tipo })).then(function (ok) {
      if (!ok) return { error: 'Este navegador no pudo guardar el archivo. Pruebe con otro navegador.' };
      return { ficha: { id: 'd-' + azar, clase: clase, nombre: archivo.name, kb: kb, tipo: tipo, archivoId: 'doc-' + azar, vence: tipoDoc(clase).vence ? vence : null } };
    });
  }
  function elegirDocumentos(archivos, clase, vence) {
    var lista = docsEditables(), libres = P.maxDocumentos - lista.length;
    if (libres <= 0) { flotante('Ya tiene ' + P.maxDocumentos + ' documentos. Quite uno para sumar otro.'); return; }
    var elegidos = Array.prototype.slice.call(archivos, 0, libres);
    if (archivos.length > libres) flotante('Solo caben ' + libres + ' más. Sumamos los primeros.');
    Promise.all(elegidos.map(function (a) { return guardarDocumento(a, clase, vence); })).then(function (res) {
      res.forEach(function (r) { if (r.error) flotante(r.error); else lista.push(r.ficha); });
      pintarDocs();
    });
  }
  // Lo que ve la empresa: los documentos que la persona eligió enviar en esa postulación.
  function docsHtml(docs) {
    if (!docs || !docs.length) return '';
    return '<div class="separado"><span class="rotulo">Documentos que envió</span><p class="nota">Los subió la persona. Coddvisor no los verificó.</p>' + docs.map(function (d) { return filaDocumento(d); }).join('') + '</div>';
  }
  // Ver y descargar son íconos con nombre accesible. Ver solo existe para PDF: un Word no se puede mostrar aquí.
  function tarjetaArchivo(cv) {
    // El ojito lo ve el negocio. Un CV con archivo se busca por su archivoId.
    var ver = esPdf(cv) && cv.archivoId ? '<button class="boton-icono" type="button" data-accion="ver-cv" data-archivo="' + h(cv.archivoId) + '" aria-label="Ver ' + h(cv.nombre) + '" title="Ver">' + icono('ojo') + '</button>' : '';
    var bajar = tieneArchivo(cv) ? '<a class="boton-icono" href="' + urlDeArchivo(cv) + '" download="' + h(cv.nombre) + '" aria-label="Descargar ' + h(cv.nombre) + '" title="Descargar">' + icono('descargar') + '</a>' : '';
    return '<div class="archivo-cv">' + icono('maletin') + '<div><strong>' + h(cv.nombre) + '</strong><span class="nota">' + cv.kb + ' KB' + (esPdf(cv) ? ', PDF' : '') + '</span></div>' + ver + bajar + '</div>';
  }
  // Su CV en Mi perfil: la fila de la maqueta, con ver, descargar y quitar.
  function cvV(cv) {
    if (!cv) return '';
    return '<div class="lista-sedes"><div class="fila-c doc"><span class="cuadro">' + ic('documento') + '</span><div><b>' + h(cv.nombre) + '</b><p class="chico medio">' + h(detalleArchivo(cv) + '. ' + VPF.cvSeEnvia) + '</p></div>' +
      '<div class="doc__acc">' + accionesArchivoV(cv, 'ver-cv') + '<button type="button" class="btn btn-3 btn-chico" data-accion="quitar-cv" aria-label="' + h(rellenar(VPF.quitarArchivo, { nombre: cv.nombre })) + '">' + h(VT.quitar) + '</button></div></div></div>';
  }
  // El CV que arma Coddvisor con el perfil, para mandarlo por fuera.
  function cvPdfV() {
    return '<div class="lista-sedes"><div class="fila-c doc"><span class="cuadro">' + ic('descargar') + '</span><div><b>' + h(VPF.cvPdf) + '</b><p class="chico medio">' + h(VPF.cvPdfNota) + '</p></div>' +
      '<div class="doc__acc"><button type="button" class="btn-ico" data-accion="ver-cv-pdf" aria-label="' + h(VPF.cvPdfVer) + '" title="' + h(VPF.cvPdfVer) + '">' + ic('ojo') + '</button>' +
      '<button type="button" class="btn-ico" data-accion="descargar-cv-pdf" aria-label="' + h(VPF.cvPdfBajar) + '" title="' + h(VPF.cvPdfBajar) + '">' + ic('descargar') + '</button></div></div></div>';
  }
  // ---------- Los archivos de una postulación ya enviada (la postulación los muestra) ----------
  function actualizarVistaPerfil(f) {
    var s = sesion();
    var d = datosDelPerfil(f), cv = cvVigente(s.postulante);
    var poner = function (id, html) { var el = document.getElementById(id); if (el) el.innerHTML = html; };
    // Lo que sabe hacer cambia con los trabajos que busca; se redibuja solo si esos cambiaron.
    var cont = document.getElementById('perfil-habilidades');
    if (cont && cont.getAttribute('data-oficios') !== d.oficios.join(',')) {
      cont.setAttribute('data-oficios', d.oficios.join(','));
      cont.innerHTML = casillasSabeV(d.oficios, d.habilidades, s.postulante);
    }
    poner('perfil-empresa', asiLeVenV(d));
    poner('perfil-completo', barraPerfilV(completitud(d, cv)));
    poner('perfil-archivo', cvV(cv));
  }
  function elegirCv(archivo) {
    if (!archivo) return;
    var aceptados = /\.(pdf|docx?)$/i;
    var f = document.querySelector('form[data-form="perfil"]');
    if (!aceptados.test(archivo.name)) { error(f, 'Suba su CV en PDF o en Word.'); return; }
    leerArchivo(archivo).then(function (cv) {
      cvEnEdicion = cv;
      actualizarVistaPerfil(f);
      if (!tieneArchivo(cv)) flotante('Su CV pesa más de ' + Math.round(P.pesoMaximoCvKb / 1024) + ' MB: guardaremos solo su nombre.');
    });
  }

  function vistaPerfil(consulta) {
    var s = sesion();
    if (s.papel === 'empresa' && s.cuenta && A.trabajaEnUnNegocio(s.cuenta.id)) return s.postulante ? perfilSoloLeer(s) :
      paginaOtroCorreo({ titulo: VLA.perfilTitulo, texto: rellenar(A.esDuena(s.cuenta.id) ? VLA.perfil : VLA.perfilTrabaja, { negocio: negocioDe(s).nombre }), vuelve: VLA.perfilVuelve, papel: 'postulante', volver: '/perfil', no: '/configuracion' }, s);
    if (s.papel !== 'postulante') { ir('/entrar/postulante'); return ''; }
    var p = s.postulante || { nombre: s.cuenta.nombre, distrito: '', oficios: [], experiencia: '', estudios: '', disponibilidad: [], celular: '', cv: null };
    var nuevo = !s.postulante, cv = cvVigente(s.postulante);
    var d = { nombre: p.nombre, distrito: p.distrito, celular: p.celular || '', oficios: p.oficios, estudios: p.estudios || '', experiencia: p.experiencia || '', disponibilidad: p.disponibilidad,
      correo: p.correo || s.cuenta.contacto, habilidades: p.habilidades || [], jornadaBusca: p.jornadaBusca || [], distritosPosibles: p.distritosPosibles || [], experiencias: p.experiencias || [], oficiosSugeridos: p.oficiosSugeridos || [] };
    function opciones(lista, elegido) { return lista.map(function (o) { return '<option value="' + h(o.clave) + '"' + (o.clave === elegido ? ' selected' : '') + '>' + h(o.texto) + '</option>'; }).join(''); }
    function opcional(t) { return h(t) + ' <span class="suave">' + h(VPF.opcional) + '</span>'; }
    var tipo0 = D.tiposDeDocumento[0], hoyIso = new Date(E().hoy * 86400000).toISOString().slice(0, 10);
    var html = '<div class="vitrina"><div class="pagina">' +
      '<div class="enc"><div><h1>' + h(nuevo ? VPF.tituloNuevo : VPF.titulo) + '</h1><p class="enc__bajada">' + h(nuevo ? VPF.bajadaNuevo : VPF.bajada) + '</p></div></div>' +
      '<div class="dos-col"><form id="perfil-form" class="bloque" data-form="perfil" data-vivo="perfil" data-volver="' + h(consulta.volver || '') + '">' +
      '<section class="tarjeta bloque"><h2>' + h(VPF.datos) + '</h2><div class="rejilla-2">' +
        '<div class="campo"><label for="nombre">' + h(VPF.nombre) + '</label><input class="entrada" id="nombre" name="nombre" type="text" autocomplete="name" required value="' + h(d.nombre) + '"></div>' +
        '<div class="campo"><label for="distrito">' + h(VPF.distrito) + '</label><select class="entrada" id="distrito" name="distrito" required><option value="">' + h(VPF.distritoElija) + '</option>' + opcionesLugar(d.distrito, false) + '</select></div>' +
        '<div class="campo"><label for="tel">' + h(VPF.celular) + '</label><div class="prefijo"><span>+' + h(D.pais.prefijoTelefono) + '</span><input class="entrada" id="tel" name="celular" type="tel" inputmode="numeric" autocomplete="tel-national" value="' + h(celularBonito(d.celular)) + '"></div><p class="ayuda">' + h(VPF.celularAyuda) + '</p></div>' +
        '<div class="campo"><label for="correo">' + opcional(VPF.correo) + '</label><input class="entrada" id="correo" name="correo" type="email" autocomplete="email" value="' + h(d.correo) + '"><p class="ayuda">' + h(VPF.correoAyuda) + '</p></div>' +
      '</div></section>' +
      '<section class="tarjeta bloque"><h2>' + h(VPF.busca) + '</h2><p class="chico medio">' + h(rellenar(VPF.buscaNota, { n: P.maxOficiosPorPersona })) + '</p>' + perfilOficiosV(d.oficios) +
        '<div class="rejilla-2"><div class="campo"><label for="estudios">' + h(VPF.estudios) + '</label><select class="entrada" id="estudios" name="estudios"><option value="">' + h(VPF.elija) + '</option>' + opciones(D.estudios, d.estudios) + '</select><p class="ayuda">' + h(VPF.estudiosAyuda) + '</p></div>' +
        '<div class="campo"><label for="experiencia">' + h(VPF.experiencia) + '</label><select class="entrada" id="experiencia" name="experiencia"><option value="">' + h(VPF.elija) + '</option>' + opciones(D.experiencias, d.experiencia) + '</select></div></div>' +
        '<div class="campo"><label for="otro">' + h(VPF.propio) + '</label><input class="entrada" id="otro" name="otroOficio" type="text" maxlength="60" value="' + h(d.oficiosSugeridos.join(', ')) + '" placeholder="' + h(VPF.propioEjemplo) + '"><p class="ayuda">' + h(VPF.propioAyuda) + '</p></div></section>' +
      '<section class="tarjeta bloque"><h2>' + h(VPF.trabajos) + '</h2><p class="chico medio">' + h(VPF.trabajosNota) + '</p>' +
        '<div class="trabajos" id="perfil-experiencias">' + d.experiencias.map(filaTrabajoV).join('') + '</div>' +
        '<div><button type="button" class="btn btn-3 btn-chico" data-accion="sumar-experiencia">' + ic('mas') + h(VPF.sumarTrabajo) + '</button></div></section>' +
      '<section class="tarjeta bloque"><h2>' + h(VPF.cuando) + '</h2>' +
        grupoFichasV('pf-cuando', VPF.cuandoPuede, 'disponibilidad', D.disponibilidades, d.disponibilidad, rellenar(VPF.cuandoNota, { dias: P.diasDisponibleAhora })) +
        grupoFichasV('pf-horario', VPF.horario, 'jornadaBusca', D.jornadas, d.jornadaBusca) +
        grupoFichasV('pf-lugares', VPF.lugares, 'distritosPosibles', D.distritos, d.distritosPosibles) + '</section>' +
      '<section class="tarjeta bloque"><h2>' + h(VPF.sabe) + '</h2><p class="chico medio">' + h(VPF.sabeNota) + '</p>' +
        '<div id="perfil-habilidades" data-oficios="' + h(d.oficios.join(',')) + '">' + casillasSabeV(d.oficios, d.habilidades, s.postulante) + '</div></section>' +
      (nuevo ? '' : confirmaronV(s.postulante, pedirCompaneroV(s.postulante))) +
      '<section class="tarjeta bloque"><h2>' + opcional(VPF.docs) + '</h2><p class="chico medio">' + h(VPF.docsNota) + '</p>' +
        '<div id="perfil-docs">' + bloqueDocs() + '</div>' +
        '<div class="rejilla-2"><div class="campo"><label for="doc-tipo">' + h(VPF.queEs) + '</label><select class="entrada" id="doc-tipo" name="docTipo" data-cambio="doc-tipo">' + opciones(D.tiposDeDocumento, tipo0.clave) + '</select></div>' +
        '<div class="campo" id="doc-vence-campo"' + (tipo0.vence ? '' : ' hidden') + '><label for="doc-vence">' + opcional(VPF.venceEl) + '</label><input class="entrada" id="doc-vence" name="docVence" type="date" min="' + hoyIso + '"></div></div>' +
        '<div class="fila-boton"><input class="oculto" id="doc-archivo" name="doc" type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"><label class="btn btn-3" for="doc-archivo">' + ic('nube') + h(VPF.subirDoc) + '</label>' +
        '<p class="ayuda">' + h(rellenar(VPF.docAyuda, { mb: Math.round(P.pesoMaximoDocumentoKb / 1024) })) + '</p></div>' +
        '<label class="casilla"><input type="checkbox" name="avisarVencimiento"' + (p.avisarVencimiento === false ? '' : ' checked') + '><span>' + h(rellenar(VPF.avisarVence, { dias: P.diasAvisoVencimiento })) + '</span></label></section>' +
      '<section class="tarjeta bloque"><h2>' + opcional(VPF.cv) + '</h2>' +
        '<input class="oculto" id="cv" name="cv" type="file" accept=".pdf,.doc,.docx,application/pdf"><label class="soltar" for="cv" data-zona-cv>' + ic('nube') + '<span><b>' + h(VPF.soltar) + '</b> ' + h(VPF.soltarO) + '</span></label>' +
        '<p class="ayuda">' + h(VPF.cvAyuda) + '</p><div id="perfil-archivo">' + cvV(cv) + '</div>' + cvPdfV() + '</section>' +
      sueldoV(s.postulante) +
      (nuevo ? '<label class="casilla"><input type="checkbox" name="acepto" required><span>' + h(VPF.acepto) + '</span></label>' : '') +
      '</form>' +
      '<aside class="pegado"><section class="tarjeta bloque"><h3>' + h(VPF.asiLeVen) + '</h3><div class="bloque" id="perfil-empresa">' + asiLeVenV(d) + '</div></section>' +
        '<section class="tarjeta bloque"><div class="bloque" id="perfil-completo">' + barraPerfilV(completitud(d, cv)) + '</div>' +
        '<div class="aviso-s error" data-error-de="perfil-form" hidden></div><button class="btn btn-1 btn-ancho" type="submit" form="perfil-form">' + h(nuevo ? VPF.guardarNuevo : VPF.guardar) + '</button></section></aside>' +
      '</div></div></div>';
    return { sinMarco: true, html: html, montar: montarVitrina };
  }
  function leerArchivo(archivo) {
    return new Promise(function (resolver) {
      if (!archivo) { resolver(null); return; }
      var kb = Math.round(archivo.size / 1024);
      var solo = { nombre: archivo.name, kb: kb, datos: null };
      if (kb > P.pesoMaximoCvKb) { resolver(solo); return; }
      var tipo = archivo.type || (/\.pdf$/i.test(archivo.name) ? 'application/pdf' : 'application/octet-stream');
      var id = 'cv-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      Archivos.guardar(id, new Blob([archivo], { type: tipo })).then(function (ok) {
        resolver(ok ? { nombre: archivo.name, kb: kb, tipo: tipo, archivoId: id } : solo);
      });
    });
  }

  // ---------- Postular: un panel sobre el aviso, como la maqueta ----------
  // /postular/<id> dibuja el aviso y, encima, el panel. Cerrarlo (la x, el velo, Escape o «Cancelar») vuelve
  // a /aviso/<id> sin mover la página. El formulario guarda los nombres de siempre: los lee formularios.postular.
  function vistaPostular(id) {
    var a = A.aviso(id), s = sesion();
    if (!a) return '<p>Ese aviso no existe.</p>';
    var volver = encodeURIComponent('/postular/' + id);
    if (s.papel === 'empresa' && s.empresa && s.empresa.id === a.empresaId) { ir('/aviso/' + id); return ''; }
    if (s.papel === 'empresa' && A.trabajaEnUnNegocio(s.cuenta.id)) {
      var cerrar = '<button class="btn btn-3" type="button" data-accion="cerrar-postular" data-aviso="' + a.id + '">' + h(VLA.ahoraNo) + '</button>';
      return { sinMarco: true, montar: montarVitrina, html: paginaDelAviso(a, s, panelV(a, rutaAnterior === '/postular/' + id,
        '<h3>' + h(VLA.postularTitulo) + '</h3><p>' + h(rellenar(A.esDuena(s.cuenta.id) ? VLA.postular : VLA.postularTrabaja, { negocio: negocioDe(s).nombre })) + '</p>' +
        '<p class="medio">' + h(VLA.postularVuelve) + '</p><p class="chico suave">' + h(rellenar(VLA.esteCorreo, { correo: s.cuenta.contacto })) + '</p>',
        cerrar + botonOtroCorreo('postulante', '/postular/' + id))) };
    }
    if (s.papel !== 'postulante') { ir('/entrar/postulante?volver=' + volver); return ''; }
    if (!s.postulante) { ir('/perfil?volver=' + volver); return ''; }
    var ya = A.postulacionVigente(s.postulante.id, id);
    if (ya) { ir('/postulacion/' + ya.id); return ''; }
    // Un aviso que ya no recibe postulaciones no abre el panel: el aviso mismo dice por qué.
    if (a.estado !== 'activo') { ir('/aviso/' + id); return ''; }
    // Si la misma ruta se vuelve a dibujar, el panel ya abierto no vuelve a entrar.
    return { sinMarco: true, html: paginaDelAviso(a, s, panelDePostular(a, s.postulante, rutaAnterior === '/postular/' + id)), montar: montarVitrina };
  }
  function panelV(a, quieto, cuerpo, pie) {
    var q = quieto ? ' quieto' : '', cerrar = ' data-accion="cerrar-postular" data-aviso="' + a.id + '"';
    return '<div class="velo' + q + '"' + cerrar + '></div>' +
      '<section class="panel' + q + '" id="panel-postular" data-aviso="' + a.id + '" role="dialog" aria-modal="true" aria-labelledby="titulo-postular">' +
      '<header class="panel__enc"><h2 id="titulo-postular" tabindex="-1">' + h(rellenar(VT.postularA, { puesto: a.titulo })) + '</h2><button class="btn-ico" type="button"' + cerrar + ' aria-label="' + h(VT.cerrar) + '">' + ic('x') + '</button></header>' +
      '<div class="panel__cuerpo">' + cuerpo + '</div><footer class="panel__pie">' + pie + '</footer></section>';
  }
  // Lo que el negocio ve de dónde vive la persona: su distrito y, si el trabajo es en el local, a cuántos km queda.
  function distritoYKm(p, a) {
    var l = lugarDe(a), km = modalidad(l.modalidad).pideDireccion && p.distrito ? A.kmEntreDistritos(p.distrito, l.distrito) : null;
    if (km == null || km < 0.5) return p.distrito || '';
    return rellenar(VT.kmDelLocal, { distrito: p.distrito, km: numero.format(Math.max(1, Math.round(km))) });
  }
  function panelDePostular(a, p, quieto) {
    var e = A.empresa(a.empresaId), ops = A.opcionesDe(a), l = lugarDe(a), volver = encodeURIComponent('/postular/' + a.id);
    var cancelar = '<button class="btn btn-3" type="button" data-accion="cerrar-postular" data-aviso="' + a.id + '">';
    function puede(o) { var t = tipoPuesto(o.tipo); return !t.practicas || t.estudiosPermitidos.indexOf(p.estudios) !== -1; }
    var abiertas = ops.filter(puede), tp = tipoPuesto(ops[0].tipo);
    // Las prácticas son solo para quien estudia o egresó: se dice por qué y cómo actualizar sus estudios.
    if (!abiertas.length) {
      return panelV(a, quieto, '<div class="aviso-s info">' + ic('birrete') + '<div><p><b>' + h(rellenar(VT.practicasTitulo, { quien: tp.quien })) + '</b></p><p>' + h(rellenar(VT.practicasPerfil, { estudios: estudiosTexto(p.estudios), quien: tp.quien })) + '</p></div></div>',
        cancelar + h(VT.volverAviso) + '</button><a class="btn btn-1" href="#/perfil?volver=' + volver + '">' + h(VT.actualizarEstudios) + '</a>');
    }
    var freno = A.frenoParaPostular(p.id, a.id);
    if (freno) {
      return panelV(a, quieto, cajaFreno(freno), cancelar + h(VT.volverAviso) + '</button>' +
        (freno.clase === 'sin_cupo' ? '<a class="btn btn-1" href="#/mis-postulaciones">' + h(VT.verPostulaciones) + '</a>' : '<a class="btn btn-1" href="#/">' + h(VT.otrosAvisos) + '</a>'));
    }
    var c = A.cuposDe(p.id), gasta = A.gastaCupo(p.id, a.id), foco = A.focoAlPostular(p.id, a.id), req = a.requisitos || [], tiene = p.requisitosQueTiene || [];
    var responde = '<div class="aviso-s info">' + ic('info') + '<span>' + rellenar(h(VT.respondeHasta), { negocio: h(e.nombre), fecha: '<b>' + h(fecha(E().hoy + A.plazoDeRespuesta(e.id))) + '</b>' }) + '</span></div>';
    var elegir = ops.length > 1
      ? '<fieldset class="campo"><legend>' + h(VT.cualOpcion) + '</legend><div class="caminos">' + ops.map(function (o) {
          var ok = puede(o), t = tipoPuesto(o.tipo), pg = partesDePago(a, o.id);
          return '<label class="opcion-sede"><input type="radio" name="opcion" value="' + o.id + '"' + (ok ? '' : ' disabled') + (abiertas.length === 1 && ok ? ' checked' : '') + '>' +
            '<span><b>' + h(t.corto + (o.jornada ? ', ' + o.jornada.toLowerCase() : '')) + '</b><span class="chico medio">' + h(pg.monto + ' ' + pg.por + '. ' + personasDeOpcion(o.vacantes)) + '</span>' +
            (ok ? '' : '<span class="etiqueta">' + h(rellenar(VT.soloPara, { quien: t.quien })) + '</span>') + '</span></label>';
        }).join('') + '</div></fieldset>'
      : '<input type="hidden" name="opcion" value="' + ops[0].id + '">';
    // «Así le verá el negocio»: lo mismo que el negocio verá de la persona, antes de enviar.
    var filas = [[VT.datoExperiencia, experiencia(p.experiencia)], [VT.datoEstudios, estudiosTexto(p.estudios)],
      [VT.datoBusca, p.oficios.map(function (o) { return oficio(o).nombre; }).join(', ')], [VT.datoPuede, p.disponibilidad.join(', ')]];
    var datos = filas.filter(function (x) { return x[1]; }).map(function (x) { return '<div class="dato"><dt>' + h(x[0]) + '</dt><dd>' + h(x[1]) + '</dd></div>'; }).join('') +
      (req.length ? '<div class="dato"><dt>' + h(VT.datoRequisitos) + '</dt><dd>' +
        req.map(function (r) { return tiene.indexOf(r) !== -1 ? h(r) : '<span class="suave">' + h(rellenar(VT.porConfirmar, { requisito: r })) + '</span>'; }).join(', ') + '</dd></div>' : '') +
      (foco && foco.abiertas ? '<div class="dato"><dt>' + h(VT.datoFoco) + '</dt><dd>' + h(focoAbiertas(foco)) + '.</dd></div>' : '');
    var espejo = '<section class="bloque"><div class="bloque__enc"><h3>' + h(VT.asiLeVera) + '</h3><a class="enlace chico" href="#/perfil?volver=' + volver + '">' + h(VT.cambiarPerfil) + '</a></div>' +
      '<div class="tarjeta espejo"><div class="persona-f">' + avatarV(p.nombre) + '<div class="doble"><b>' + h(p.nombre) + '</b><span class="chico suave">' + h(distritoYKm(p, a)) + '</span></div></div><dl class="datos">' + datos + '</dl></div>' +
      '<p class="chico medio">' + h(VT.noVe) + (foco && foco.areas.length > 2 ? ' ' + h(VT.muchasAreas) : '') + '</p></section>';
    var preguntas = a.preguntas.length ? '<section class="bloque"><h3>' + h(a.preguntas.length === 1 ? VT.unaPregunta : rellenar(VT.variasPreguntas, { n: a.preguntas.length })) + '</h3>' +
      a.preguntas.map(function (q, i) {
        return '<fieldset class="campo"><legend>' + h(q.texto) + '</legend><div class="fichas-casillas">' + [{ clave: 'si', texto: VT.si }, { clave: 'no', texto: VT.no }, CR.respuestaParaDespues].map(function (o) {
          return '<label class="casilla"><input type="radio" name="r' + i + '" value="' + h(o.clave) + '"><span>' + h(o.texto) + '</span></label>';
        }).join('') + '</div></fieldset>';
      }).join('') + '<p class="chico medio">' + h(rellenar(VT.noResta, { despues: CR.respuestaParaDespues.texto })) + '</p></section>' : '';
    var cuerpo = '<form class="bloque" id="form-postular" data-form="postular" data-aviso="' + a.id + '">' + responde + elegir + espejo + preguntas + bloqueEnvio(p) +
      '<div class="campo"><label for="mensaje">' + h(VT.mensajeRotulo) + '</label><textarea class="entrada" id="mensaje" name="mensaje" rows="2" maxlength="' + P.largoMensajePostulacion + '" placeholder="' + h(VT.mensajeEjemplo) + '"></textarea></div>' +
      '<p class="chico medio">' + h(gasta ? rellenar(VT.cupoUsa, { n: c.usados + 1, m: c.total }) : VT.todaviaEsperaLargo) + '</p>' +
      '<div class="aviso-s error" data-error hidden></div>' +
      '<p class="chico medio">' + (modalidad(l.modalidad).pideDireccion ? h(VT.verDireccion) + ' ' : '') + h(VT.leAvisamos) + '</p></form>';
    return panelV(a, quieto, cuerpo, cancelar + h(VT.cancelar) + '</button><button class="btn btn-1" type="submit" form="form-postular">' + h(VT.enviarPostulacion) + '</button>');
  }
  // Lo que se envía al postular. Cada archivo se puede ver antes de enviarlo; nada se envía sin marcarlo.
  var cvPostulacion = null; // un CV que se suma solo a esta postulación
  function detalleArchivo(x) { return x.kb + ' KB' + (esPdf(x) ? ', PDF' : '') + (tieneArchivo(x) ? '' : ', ' + VT.sinArchivo); }
  function accionesArchivoV(x, accion) {
    var doc = accion === 'ver-doc', ver = esPdf(x) || (doc && esImagen(x))
      ? '<button class="btn-ico" type="button" data-accion="' + accion + '"' + (doc ? ' data-id="' + h(x.id) + '"' : x.archivoId ? ' data-archivo="' + h(x.archivoId) + '"' : '') + ' aria-label="' + h(rellenar(VT.verArchivo, { nombre: x.nombre })) + '" title="' + h(rellenar(VT.verArchivo, { nombre: x.nombre })) + '">' + ic('ojo') + '</button>' : '';
    var bajar = tieneArchivo(x) ? '<a class="btn-ico" href="' + urlDeArchivo(x) + '" download="' + h(x.nombre) + '" aria-label="' + h(rellenar(VT.bajarArchivo, { nombre: x.nombre })) + '" title="' + h(rellenar(VT.bajarArchivo, { nombre: x.nombre })) + '">' + ic('descargar') + '</a>' : '';
    return ver + bajar;
  }
  function bloqueEnvio(p) {
    var docs = p.documentos || [];
    return '<section class="bloque"><h3>' + h(VT.loQueEnviara) + '</h3>' +
      (p.cv ? '<div class="req"><label class="casilla"><input type="checkbox" name="usarCv" checked><span>' + h(VT.enviarCv) + '<br><span class="chico suave">' + h(p.cv.nombre + ', ' + detalleArchivo(p.cv)) + '</span></span></label><div class="fin">' + accionesArchivoV(p.cv, 'ver-cv') + '</div></div>'
        : '<p class="chico medio">' + h(VT.sinCv) + '</p>') +
      '<div id="cv-extra"></div>' +
      '<div class="acciones-v"><input class="oculto" id="cv-otro" name="cvExtra" type="file" accept=".pdf,.doc,.docx,application/pdf"><label class="btn btn-3 btn-chico" for="cv-otro">' + ic('subir') + h(p.cv ? VT.otroCv : VT.subirCv) + '</label>' +
      '<button class="enlace chico" type="button" data-accion="ver-perfil-armado">' + h(VT.verArmado) + '</button></div>' +
      (docs.length ? '<p class="chico medio">' + h(VT.docsNota) + '</p>' + docs.map(function (dc) {
          var st = estadoVence(dc);
          return '<div class="req"><label class="casilla"><input type="checkbox" name="docs" value="' + h(dc.id) + '"><span>' + h(dc.nombre) + '<br><span class="chico suave">' + h(tipoDoc(dc.clase).texto + ', ' + detalleArchivo(dc)) + '</span>' +
            (st ? ' ' + etiquetaV(st.c ? 'aviso' : '', 'reloj', st.t) : '') + '</span></label><div class="fin">' + accionesArchivoV(dc, 'ver-doc') + '</div></div>';
        }).join('')
        : '<p class="chico medio">' + h(VT.sinDocs) + '</p>') +
      '<div class="aviso-s info" id="resumen-envio" aria-live="polite">' + resumenEnvio(p.cv ? p.cv.nombre : null, null, []) + '</div></section>';
  }
  // «Se enviará su perfil, su CV y estos documentos»: cambia con cada casilla.
  function resumenEnvio(cv, extra, docs) {
    var l = [VT.resPerfil];
    if (extra) l.push(rellenar(VT.resCvExtra, { nombre: '«' + extra + '»' }));
    else if (cv) l.push(rellenar(VT.resCv, { nombre: '«' + cv + '»' }));
    if (docs.length) l.push(rellenar(VT.resDocs, { nombres: unirConY(docs) }));
    return ic('enviar') + '<span>' + h(rellenar(VT.seEnviara, { lista: unirConY(l) })) + (extra || cv ? '' : ' ' + h(VT.resSinCv)) + '</span>';
  }
  function actualizarResumenEnvio(f) {
    var p = sesion().postulante, usar = f.querySelector('[name="usarCv"]');
    // Con un CV extra, el del perfil no se envía. Al quitar el extra, vuelve a como estaba.
    if (usar) {
      if (cvPostulacion) { if (!usar.disabled) usar.dataset.antes = usar.checked ? '1' : ''; usar.disabled = true; usar.checked = false; }
      else if (usar.disabled) { usar.disabled = false; usar.checked = usar.dataset.antes !== ''; }
    }
    var ids = valores(f, 'docs');
    var nombres = (p.documentos || []).filter(function (d) { return ids.indexOf(d.id) !== -1; }).map(function (d) { return d.nombre; });
    var el = document.getElementById('resumen-envio');
    if (el) el.innerHTML = resumenEnvio(usar && usar.checked && p.cv ? p.cv.nombre : null, cvPostulacion ? cvPostulacion.nombre : null, nombres);
  }
  function pintarCvExtra() {
    var el = document.getElementById('cv-extra');
    if (!el) return;
    el.innerHTML = cvPostulacion ? '<div class="req">' + estadoV('ok', 'checkCirculo', h(cvPostulacion.nombre + ', ' + detalleArchivo(cvPostulacion) + '. ' + VT.seEnviaraEtiqueta)) +
      '<div class="fin">' + accionesArchivoV(cvPostulacion, 'ver-cv') + '<button class="enlace chico" type="button" data-accion="quitar-cv-extra">' + h(VT.quitar) + '</button></div></div>' : '';
  }

  // ---------- Mis postulaciones, como la maqueta ----------
  // Cuántas tiene abiertas, en qué va cada una y avisos para usted. Lo que le pide una respuesta va arriba, en una caja.
  var MP = VT.postulaciones;
  // La pestaña que eligió la persona. Sin elegir, se abre en «Abiertas» si tiene alguna y, si no, en «Todas»:
  // quien acaba de quedar en un trabajo no ve una lista vacía.
  var filtroPost = '';
  // «Abiertas» son las que ocupan cupo. «Quedó» no ocupa cupo ni está cerrada: sale en «Todas», como en la maqueta.
  var GRUPOS_POST = {
    abiertas: function (p) { return ABIERTAS.indexOf(p.etapa) !== -1; },
    entrevista: function (p) { return p.etapa === 'entrevista'; },
    cerradas: function (p) { return ABIERTAS.indexOf(p.etapa) === -1 && p.etapa !== 'contratado'; },
    todas: function () { return true; },
  };
  // Los hitos en chico: hechos, el de ahora y los que faltan. Una postulación cerrada no los lleva.
  function hitosMini(p) {
    var x = pasosDePostulacion(p);
    if (x.cierre) return '';
    return '<span class="hitos-mini" aria-hidden="true">' + x.pasos.map(function (paso, i) {
      return '<i class="' + (paso.hecha ? 'h' : i === x.ahora ? 'a' : '') + '"></i>' + (i < x.pasos.length - 1 ? '<b class="' + (paso.hecha ? 'h' : '') + '"></b>' : '');
    }).join('') + '</span>';
  }
  // Lo que sigue, o lo que pasó y lo que puede hacer.
  function sigueDePostulacion(p) {
    var TT = UP.termino;
    if (A.TERMINADAS.indexOf(p.etapa) !== -1) return h((p.etapa === 'cerrada' ? TT.cerro : TT.vencio) + ' ' + (puedeOtraVez(p) ? TT.sigueOtraVez : TT.sigueParecidos));
    if (seCorrigeMiAviso(p)) return '<b>' + h(TT.corrigiendo) + '</b> ' + h(TT.corrigiendoCorto);
    if (ABIERTAS.indexOf(p.etapa) !== -1 && A.cambiosDesdeQuePostulo(p).length) return '<b>' + h(TT.cambio) + '.</b> ' + h(TT.cambioCorto);
    var x = pasosDePostulacion(p);
    if (x.cierre) return h(/\.$/.test(x.cierre) ? x.cierre : x.cierre + '.') + (p.motivo ? ' ' + h(A.motivoParaLaPersona(p) + ' ' + A.pasoDelMotivo(p)) : '');
    if (x.ahora === -1) return '';
    // Si el negocio todavía no la abre, lo que importa es hasta cuándo tiene para responder.
    var s = x.pasos[x.ahora === 1 && x.pasos[2] ? 2 : x.ahora];
    return '<b>' + h(MP.loQueSigue) + '</b> ' + h(MP.sigue[s.k]) + '.' + (s.c ? ' ' + h(s.c.replace(/\.$/, '')) + '.' : '');
  }
  function filaPostulacion(p) {
    var a = A.aviso(p.avisoId), e = A.empresa(a.empresaId), sigue = sigueDePostulacion(p);
    return '<a class="fila-p" href="#/postulacion/' + p.id + '"><div><b>' + h(a.titulo) + '</b><p class="chico medio">' + h(rellenar(MP.postulo, { negocio: e.nombre, distrito: etiquetaDistrito(lugarDe(a).distrito), cuando: cuando(p.fecha) })) + '</p></div>' +
      '<div class="fila-p__fin">' + estadoDeEtapa(p) + hitosMini(p) + '</div>' + (sigue ? '<p class="sigue">' + sigue + '</p>' : '') + '</a>';
  }
  function cajaV(clase, icono, html) { return '<div class="aviso-s' + (clase ? ' ' + clase : '') + '">' + ic(icono) + '<div>' + html + '</div></div>'; }
  // Lo que le pide una respuesta: valorar un trabajo, un documento que vence, un negocio que quiere guardarle o que le llama.
  function pendientesDePersona(per) {
    var cajas = [], v = pendientesDeValorar('postulante');
    if (v.length) {
      cajas.push(cajaV('', 'estrella', '<p><b>' + h(v.length === 1 ? MP.valorarUno : rellenar(MP.valorarVarios, { n: v.length })) + '</b> ' + h(rellenar(MP.valorarHasta, { fecha: fecha(A.relacionDe(v[0]).ventanaHasta) })) + '</p>' +
        '<p><a class="enlace" href="#/postulacion/' + v[0].id + '">' + h(MP.valorarAhora) + '</a></p>'));
    }
    var vencen = (per.documentos || []).map(function (d) { return { d: d, st: estadoVence(d) }; }).filter(function (x) { return x.st && x.st.c; });
    if (vencen.length) {
      cajas.push(cajaV('', 'reloj', vencen.map(function (x) {
        return '<p>' + h(rellenar(MP.docVence, { tipo: tipoDoc(x.d.clase).texto, estado: x.st.t.charAt(0).toLowerCase() + x.st.t.slice(1) })) + '</p>';
      }).join('') + '<p><a class="enlace" href="#/perfil">' + h(MP.docActualizar) + '</a></p>'));
    }
    A.miGenteDePersona(per.id).filter(function (g) { return g.situacion === 'ofrecida'; }).forEach(function (g) {
      var e = A.empresa(g.empresaId);
      cajas.push(cajaV('info', 'usuarios', '<p><b>' + h(rellenar(MP.guardarOfrece, { negocio: e.nombre, oficio: oficio(g.oficio).nombre.toLowerCase() })) + '</b> ' + h(rellenar(MP.guardarExplica, { meses: MG.meses })) + '</p>' +
        '<div class="fichas"><button class="btn btn-2 btn-chico" type="button" data-accion="mi-gente-si" data-id="' + g.id + '">' + h(MP.guardarSi) + '</button><button class="btn btn-3 btn-chico" type="button" data-accion="mi-gente-no" data-id="' + g.id + '">' + h(MP.guardarNo) + '</button></div>'));
    });
    A.llamadosParaPersona(per.id).filter(function (x) { return x.respuestas[per.id] === 'espera'; }).forEach(function (x) {
      var e = A.empresa(x.empresaId);
      cajas.push(cajaV('info', 'campana', '<p><b>' + h(rellenar(MP.llamado, { negocio: e.nombre, oficio: oficio(x.oficio).nombre.toLowerCase(), cuando: x.cuando })) + '</b>' + (x.mensaje ? ' «' + h(x.mensaje) + '»' : '') + '</p>' +
        '<div class="fichas"><button class="btn btn-2 btn-chico" type="button" data-accion="llamado-si" data-id="' + x.id + '">' + h(MP.llamadoSi) + '</button><button class="btn btn-3 btn-chico" type="button" data-accion="llamado-no" data-id="' + x.id + '">' + h(MP.llamadoNo) + '</button></div>'));
    });
    return cajas.join('');
  }
  // «Para usted»: reglas fijas que ordenan avisos y dicen por qué sale cada uno. Nunca ordenan personas.
  function avisosParaUsted(per, s) {
    var mios = E().postulaciones.filter(function (x) { return x.postulanteId === per.id; }).map(function (x) { return x.avisoId; });
    var zonas = [per.distrito].concat(per.distritosPosibles || []);
    var lista = E().avisos.filter(function (a) {
      var l = lugarDe(a);
      return a.estado === 'activo' && mios.indexOf(a.id) === -1 && !A.descarteAnticipadoDe(a.empresaId, per.id) && (per.oficios.indexOf(a.oficio) !== -1 || zonas.indexOf(l.distrito) !== -1 || l.modalidad === 'remoto');
    }).map(function (a) { return { a: a, por: A.porQueSale(a, per) }; }).sort(function (x, y) { return y.por.puntos - x.por.puntos || y.a.publicado - x.a.publicado; }).slice(0, CR.orden.cuantosParaUsted);
    if (!lista.length) return '';
    return '<section class="bloque"><div><h2>' + h(MP.paraUsted) + '</h2><p class="chico medio">' + h(MP.paraUstedBajada) + '</p></div><div class="rejilla-av">' + lista.map(function (x) {
      return '<div class="con-razon">' + tarjetaAviso(x.a, s) + (x.por.razones.length ? estadoV('neutro', 'check', h(rellenar(MP.salePorque, { razones: x.por.razones.join(', ') }))) : '') + (x.por.primero ? estadoV('neutro', 'rayo', h(x.por.primero)) : '') + '</div>';
    }).join('') + '</div></section>';
  }
  function vistaMisPostulaciones() {
    var s = sesion();
    if (s.papel === 'empresa' && s.postulante) return postulacionesEnCurso(s);
    if (s.papel !== 'postulante') { ir('/entrar/postulante'); return ''; }
    if (!s.postulante) { ir('/perfil'); return ''; }
    var per = s.postulante, c = A.cuposDe(per.id);
    // Primero la que se movió hace menos.
    // Lo que quitó de su lista no se muestra; lo demás, con lo que se lee hoy.
    var mias = E().postulaciones.filter(function (p) { return p.postulanteId === per.id && !p.quitada; }).map(leida).sort(function (x, y) { return y.movida - x.movida; });
    var filtro = filtroPost || (mias.some(GRUPOS_POST.abiertas) ? 'abiertas' : 'todas');
    var lista = mias.filter(GRUPOS_POST[filtro]);
    var bajada = rellenar(c.usados === 1 ? MP.bajadaUna : c.usados ? MP.bajada : MP.bajadaCero, { n: c.usados, m: c.total, dias: P.plazoRespuestaDias }) + (c.quedan === 0 && c.vuelve != null ? ' ' + rellenar(MP.vuelve, { fecha: fecha(c.vuelve) }) : '');
    var pildoras = '<fieldset class="pildoras" data-cambio="filtro-post"><legend>' + h(MP.mostrar) + '</legend>' + MP.filtros.map(function (f) {
      return '<label><input type="radio" name="filtro-post" value="' + f.clave + '"' + (f.clave === filtro ? ' checked' : '') + '>' + h(f.texto) + ' <span class="cuenta">' + mias.filter(GRUPOS_POST[f.clave]).length + '</span></label>';
    }).join('') + '</fieldset>';
    var html = '<div class="vitrina"><div class="pagina">' +
      '<div class="enc"><div><h1>' + h(MP.titulo) + '</h1><p class="enc__bajada">' + h(bajada) + '</p></div>' +
      '<div class="enc__acciones"><a class="btn btn-2" href="#/">' + ic('buscar') + h(MP.buscarMas) + '</a></div></div>' +
      '<div class="barra-meta" role="meter" aria-valuemin="0" aria-valuemax="' + c.total + '" aria-valuenow="' + Math.min(c.usados, c.total) + '" aria-label="' + h(MP.medidor) + '"><i style="width:' + Math.min(100, c.usados / c.total * 100) + '%"></i></div>' +
      pendientesDePersona(per) + pildoras +
      '<div class="tarjeta-plana lista">' + (lista.map(filaPostulacion).join('') || '<div class="vacio">' + ic('bandeja', 'ic-24') + '<p>' + h(mias.length ? MP.vacio : MP.vacioTodo) + '</p></div>') + '</div>' +
      avisosParaUsted(per, s) + '</div></div>';
    return { sinMarco: true, html: html, montar: montarVitrina };
  }

  // ---------- Mi camino: hacia dónde va (talento-su-proximo-paso.md, 6-dic-2026) ----------
  // Hoy y lo que otros lograron, lo que le acerca y lo que ya probó. No hay sellos de persona: solo lo que
  // confirmaron otros y sus hechos. El sueldo de hoy sale solo con su permiso.
  function perfilParaCompletar(per) {
    return {
      nombre: per.nombre || '', distrito: per.distrito || '', celular: per.celular || '', oficios: per.oficios || [], estudios: per.estudios || '', experiencia: per.experiencia || '',
      disponibilidad: per.disponibilidad || [], habilidades: per.habilidades || [], experiencias: per.experiencias || [],
    };
  }
  function loQueYaProbo(per) {
    var MC = P2.camino;
    // Un puesto que no llegó a empezar no se ve en su perfil.
    return A.postulacionesDe(per.id).filter(function (p) { var r = A.relacionDe(p); return r && !A.noSeVe(r); }).sort(function (x, y) { return A.relacionDe(y).inicio - A.relacionDe(x).inicio; }).map(function (p) {
      var r = A.relacionDe(p), a = A.aviso(p.avisoId), e = A.empresa(a.empresaId), of = oficio(a.oficio), nombre = (of ? of.nombre : a.titulo).toLowerCase();
      if (r.estado !== 'cerrada') return rellenar(A.yaLlego(p) ? MC.trabajaAhora : MC.empieza, { negocio: e.nombre, fecha: fecha(r.inicio) });
      var dias = A.diasDeRelacion(r), mc = motivoDeCierre(r.motivo);
      if (mc.paraLaPersona) return textoDeCierre(mc, { negocio: e.nombre, oficio: nombre }, dias);
      return rellenar(dias >= 7 ? MC.semanas : dias <= 1 ? MC.unDia : MC.dias, { negocio: e.nombre, semanas: Math.round(dias / 7), dias: dias, oficio: nombre });
    });
  }
  // «Sus 1 semanas» no: con menos de 7 días se cuentan los días; con uno, «Su día».
  function textoDeCierre(mc, v, dias) {
    var t = dias >= 7 || !mc.paraLaPersonaDias ? mc.paraLaPersona : dias <= 1 ? mc.paraLaPersonaUnDia : mc.paraLaPersonaDias;
    v.semanas = Math.max(1, Math.round(dias / 7)); v.dias = dias;
    return rellenar(t, v);
  }
  // Mi camino, como la maqueta (etapa 2c, cuarta parte): dónde está hoy, lo que le acerca y lo que confirmaron de
  // usted; al lado, lo que espera su valoración, su perfil y los negocios que le guardan. Lo que producción sabe y la
  // maqueta no (lo que le pidieron, lo que ya probó, sus entrevistas y sus primeros días) va con las mismas piezas.
  var VC = VT.camino;
  function filaV(icono, titulo, detalle, fin) {
    return '<div class="fila-c"><span class="cuadro">' + ic(icono) + '</span><div><b>' + h(titulo) + '</b>' + (detalle ? '<p class="chico medio">' + detalle + '</p>' : '') + '</div>' + (fin || '') + '</div>';
  }
  function dondeEstaV(c) {
    var MC = P2.camino;
    var cab = '<div class="bloque__enc"><h2>' + h(VC.dondeEsta) + '</h2>' + (c.hoy ? '<span class="etiqueta">' + ic('maletin') + h(VC.ultimoTrabajo) + '</span>' : '') + '</div>';
    if (!c.hoy) return '<section class="tarjeta bloque">' + cab + '<p class="medio">' + h(MC.sinHoy) + '</p><div><a class="btn btn-3" href="#/perfil?volver=/mi-camino">' + h(MC.sinHoyEnlace) + '</a></div></section>';
    var caja = function (rotulo, puesto, sueldo) { return '<div><span class="rotulo">' + h(rotulo) + '</span><b>' + h(puesto) + '</b>' + (sueldo != null ? '<span class="cifra">' + h(plata(sueldo)) + '</span>' : '') + '</div>'; };
    // Sin el paso que sigue, la caja de hoy va sola: la raya escondida la deja en gris, como «Hoy» en la maqueta.
    if (!c.otros) return '<section class="tarjeta bloque">' + cab + '<div class="escalera grande">' + caja(MC.hoy, c.hoy.puesto, c.hoy.sueldo) + '<i hidden></i></div><p class="medio">' + h(MC.pocos) + '</p></section>';
    return '<section class="tarjeta bloque">' + cab + '<div class="escalera grande">' + caja(MC.hoy, c.hoy.puesto, c.hoy.sueldo) + '<i></i>' + caja(VC.sigue, c.otros.puesto, c.otros.sueldo) + '</div>' +
      '<p class="medio">' + h(rellenar(VC.otros, { casos: c.otros.casos, hoy: c.hoy.puesto.toLowerCase(), puesto: c.otros.puesto.toLowerCase(), meses: c.otros.meses })) + '</p></section>';
  }
  // Los cursos de su oficio y lo que le pidieron los negocios, con su paso.
  function loQueAcercaV(per, c) {
    var f = A.loQueFrena(per.id), filas = c.cursos.map(function (x) { return filaV('libro', x.nombre, h(rellenar(VC.cursoDetalle, x))); });
    f.requisitos.forEach(function (r) {
      filas.push(filaV('documento', rellenar(VC.pidieron, { requisito: r.requisito.charAt(0).toLowerCase() + r.requisito.slice(1) }), h(rellenar(r.n === 1 ? VC.pidieronDonde : VC.pidieronDondeVarias, { n: r.n })),
        '<button class="btn btn-3 btn-chico" type="button" data-accion="tengo-requisito" data-requisito="' + h(r.requisito) + '">' + h(VC.yaLoTengo) + '</button>'));
    });
    if (f.experiencia) filas.push(filaV('maletin', VC.experiencia, h(rellenar(f.experiencia === 1 ? VC.experienciaDonde : VC.experienciaDondeVarias, { n: f.experiencia }))));
    if (!filas.length) return '';
    return '<section class="tarjeta bloque"><h2>' + h(P2.camino.acerca) + '</h2><div class="lista">' + filas.join('') + '</div>' + (c.cursos.length ? '<p class="chico suave">' + h(P2.camino.cursosNota) + '</p>' : '') + '</section>';
  }
  // Lo que confirmó un negocio que le contrató, o un compañero. Solo la persona puede pedir que lo olviden.
  function confirmaronV(per, despues) {
    var l = A.confirmacionesDe(per), negocios = l.filter(function (c) { return c.tipo === 'negocio'; }), comp = l.filter(function (c) { return c.tipo === 'companero'; });
    var olvidar = function (c) { return '<button class="enlace chico" type="button" data-accion="olvidar-confirmacion" data-id="' + c.id + '">' + h(VC.olvidar) + '</button>'; };
    // Una fila por negocio, con lo que confirmó en la lista de checks de la maqueta. La maqueta pone una fila por
    // habilidad con el negocio al lado; aquí un negocio confirma varias a la vez, y «olvidar» borra todas: en una
    // fila por habilidad parecería que olvida una sola, y en el celular el nombre del negocio quedaba sin espacio.
    var filas = [];
    negocios.forEach(function (c) {
      var e = A.empresa(c.empresaId), quien = rellenar(VC.confirmoNegocio, { negocio: e ? e.nombre : VC.negocioQueSeFue, fecha: fecha(c.fecha) });
      filas.push('<div class="fila-c"><span class="cuadro">' + ic('escudo') + '</span><div class="doble"><b>' + h(quien) + '</b><ul class="tareas">' +
        c.habilidades.map(function (x) { return '<li>' + ic('check', 'ic-16') + '<span class="chico">' + h(habilidadTexto(x)) + '</span></li>'; }).join('') + '</ul></div>' + olvidar(c) + '</div>');
    });
    comp.forEach(function (c) {
      var hecho = c.situacion === 'confirmada';
      filas.push(filaV('usuarios', rellenar(VC.juntos, c), hecho ? h(rellenar(VC.companeroConfirmo, { nombre: c.nombre, fecha: fecha(c.fecha) }))
        : h(rellenar(VC.companeroEspera, c)) + ' <button class="enlace chico" type="button" data-accion="companero-confirma" data-id="' + c.id + '">' + h(rellenar(VC.companeroPrueba, c)) + '</button>', olvidar(c)));
    });
    return '<section class="tarjeta bloque"><h2>' + h(VC.confirmaron) + '</h2><p class="chico medio">' + h(filas.length ? VC.confirmaronNota : VC.nadieConfirmo) + '</p>' + (filas.length ? '<div class="lista">' + filas.join('') + '</div>' : '') + (despues || '') + '</section>';
  }
  // Pedir a un compañero que confirme dónde trabajaron juntos. Va dentro del formulario del perfil, sin formulario propio.
  function pedirCompaneroV(per) {
    var quedan = CR.confirmaciones.maxCompaneros - A.companerosDe(per).length;
    if (quedan <= 0) return '';
    function campo(id, nombre, rotulo, extra) { return '<div class="campo"><label for="' + id + '">' + h(rotulo) + '</label><input class="entrada" id="' + id + '" name="' + nombre + '" type="text"' + extra + '></div>'; }
    return '<details class="como"><summary>' + h(VPF.pedir) + '</summary><div class="bloque"><p class="chico medio">' + h(quedan === 1 ? VPF.pedirUna : rellenar(VPF.pedirNota, { n: quedan })) + '</p>' +
      '<div class="rejilla-2">' + campo('cp-n', 'cpNombre', VPF.cpNombre, ' maxlength="60"') + campo('cp-l', 'cpLugar', VPF.cpLugar, ' maxlength="80" placeholder="' + h(VPF.cpLugarEjemplo) + '"') +
      campo('cp-d', 'cpDesde', VPF.cpDesde, ' inputmode="numeric" maxlength="4"') + campo('cp-h', 'cpHasta', VPF.cpHasta, ' inputmode="numeric" maxlength="4"') + '</div>' +
      '<p class="error-campo" data-error-companero hidden></p><div><button class="btn btn-3" type="button" data-accion="pedir-companero">' + h(VPF.cpPedir) + '</button></div></div></details>';
  }
  // Lo que ya probó: sus trabajos por Talento, sus entrevistas y sus primeros días. Solo ella (y quien la contrató) lo ve.
  function yaProboV(per) {
    var MC = P2.camino, T = CITA.asistencia.textos, asis = A.asistenciaDePersona(per.id), dias = A.primerosDiasDe(per.id), propia = A.asistenciaPropia(per.id);
    var trabajos = loQueYaProbo(per).map(function (t) { return filaV('maletin', t); });
    var primeros = dias.map(function (x) {
      var t = { cumplido: TPD.primerDiaCumplido, no_llego: TPD.primerDiaNoLlego, distinto: TPD.primerDiaDistinto, aviso_tarde: TPD.primerDiaAvisoTarde }[x.clave];
      return filaV('calendario', rellenar(t, { negocio: x.negocio, fecha: fecha(x.dia) }));
    });
    return '<section class="tarjeta bloque"><h2>' + h(MC.probo) + '</h2>' + (trabajos.length ? '<div class="lista">' + trabajos.join('') + '</div>' : '') +
      '<h3>' + h(MC.entrevistas) + '</h3><p class="medio">' + h(asis.alcanza ? rellenar(T.persona, { x: asis.x, n: asis.n }) + (asis.conRacha ? ' ' + rellenar(T.racha, { m: asis.m }) : '') : T.pocas) + '</p>' +
      (primeros.length ? '<h3>' + h(TPD.primerosDias) + '</h3><div class="lista">' + primeros.join('') + '</div>' + (propia.n ? '<p class="medio">' + h(rellenar(TPD.cifraPropia, { x: propia.x, n: propia.n })) + '</p>' : '') +
        '<p class="chico suave">' + h(TPD.soloUstedYNegocio) + '</p>' : '<p class="chico suave">' + h(MC.soloUsted) + '</p>') + '</section>';
  }
  function valorarV() {
    var v = pendientesDeValorar('postulante');
    if (!v.length) return '';
    var e = A.empresa(A.aviso(v[0].avisoId).empresaId);
    return '<section class="tarjeta bloque"><h3>' + h(VC.valorarTitulo) + '</h3><p class="chico medio">' + h(rellenar(VC.valorarTexto, { negocio: e.nombre, fecha: fecha(A.relacionDe(v[0]).ventanaHasta) })) + '</p>' +
      '<a class="btn btn-1 btn-ancho" href="#/postulacion/' + v[0].id + '">' + h(VC.valorar) + '</a></section>';
  }
  function suPerfilV(per) {
    var c = completitud(perfilParaCompletar(per), per.cv);
    return '<section class="tarjeta bloque"><h3>' + h(VC.perfil) + '</h3>' +
      barraPerfilV(c, P2.camino.datos) +
      '<a class="enlace chico" href="#/perfil?volver=/mi-camino">' + h(VC.irAlPerfil) + ic('der', 'ic-16') + '</a></section>';
  }
  // Mi gente: entrar, renovar, salir y responder a un llamado.
  function leGuardanV(per) {
    var l = A.miGenteDePersona(per.id), ll = A.llamadosParaPersona(per.id);
    if (!l.length && !ll.length) return '';
    var oficioDe = function (x) { return oficio(x.oficio).nombre.toLowerCase(); };
    return '<section class="tarjeta bloque"><h3>' + h(VC.guardan) + '</h3>' + l.map(function (g) {
      var e = A.empresa(g.empresaId), ofrecida = g.situacion === 'ofrecida', cerca = g.hasta && g.hasta - E().hoy <= MG.diasParaRenovar;
      return '<div class="bloque"><p class="chico">' + h(rellenar(ofrecida ? VC.guardanOfrece : VC.guardanTiene, { negocio: e.nombre, oficio: oficioDe(g) })) + '</p>' +
        (ofrecida
          ? '<p class="chico medio">' + h(rellenar(VC.guardanExplica, { meses: MG.meses })) + '</p><div class="fila-botones"><button class="btn btn-2 btn-chico" type="button" data-accion="mi-gente-si" data-id="' + g.id + '">' + h(VC.guardanSi) + '</button><button class="btn btn-3 btn-chico" type="button" data-accion="mi-gente-no" data-id="' + g.id + '">' + h(VC.guardanNo) + '</button></div>'
          : '<p class="chico medio">' + h(rellenar(VC.guardanHasta, { fecha: fechaCompleta(g.hasta) })) + '</p><div class="fila-botones">' + (cerca ? '<button class="enlace chico" type="button" data-accion="mi-gente-renovar" data-id="' + g.id + '">' + h(VC.renovar) + '</button>' : '') +
            '<button class="enlace chico" type="button" data-accion="mi-gente-salir" data-id="' + g.id + '">' + h(VC.salir) + '</button></div>') + '</div>';
    }).join('') + ll.map(function (x) {
      var e = A.empresa(x.empresaId), r = x.respuestas[per.id];
      return cajaV('info', 'campana', '<p><b>' + h(rellenar(VC.llama, { negocio: e.nombre, oficio: oficioDe(x), cuando: x.cuando })) + '</b>' + (x.mensaje ? ' «' + h(x.mensaje) + '»' : '') + '</p>' +
        (r === 'espera' ? '<div class="fila-botones"><button class="btn btn-2 btn-chico" type="button" data-accion="llamado-si" data-id="' + x.id + '">' + h(VC.llamaSi) + '</button><button class="btn btn-3 btn-chico" type="button" data-accion="llamado-no" data-id="' + x.id + '">' + h(VC.llamaNo) + '</button></div>'
          : '<p>' + h(r === 'si' ? VC.llamaDijoSi : VC.llamaDijoNo) + '</p>'));
    }).join('') + '</section>';
  }
  function vistaMiCamino() {
    var s = sesion();
    if (s.papel !== 'postulante') { ir('/entrar/postulante'); return ''; }
    if (!s.postulante) { ir('/perfil?volver=/mi-camino'); return ''; }
    var per = s.postulante, c = A.caminoDe(per);
    var html = '<div class="vitrina"><div class="pagina">' +
      '<div class="enc"><div><h1>' + h(P2.camino.ojo) + '</h1><p class="enc__bajada">' + h(VC.bajada) + '</p></div></div>' +
      '<div class="dos-col"><div class="bloque">' + dondeEstaV(c) + loQueAcercaV(per, c) + confirmaronV(per) + yaProboV(per) + '</div>' +
      '<aside class="pegado">' + valorarV() + suPerfilV(per) + leGuardanV(per) + '</aside></div></div></div>';
    return { sinMarco: true, html: html, montar: montarVitrina };
  }

  // ---------- Guardados, como la maqueta (etapa 2c, cuarta parte) ----------
  // Los avisos que guardó, las búsquedas que le avisan (las alertas por oficio de producción) y sus últimas
  // búsquedas, que la maqueta no tiene y producción guarda en el dispositivo.
  var VG = VT.guardados;
  function vistaGuardados() {
    var s = sesion();
    if (s.papel !== 'postulante') { ir('/entrar/postulante'); return ''; }
    if (!s.postulante) { ir('/perfil'); return ''; }
    var avisos = A.guardadosDe(s.postulante.id).map(A.aviso).filter(Boolean), rec = A.busquedasRecientes();
    var alertas = E().alertas.filter(function (x) { return x.postulanteId === s.postulante.id; }), porCorreo = A.canalDe(s.cuenta.id).activo;
    var guardados = '<section class="bloque"><h2>' + h(VG.avisos) + '</h2>' + (avisos.length ? '<div class="rejilla-av">' + avisos.map(function (a) { return tarjetaAviso(a, s); }).join('') + '</div>'
      : '<div class="vacio tarjeta">' + ic('corazon', 'ic-24') + '<p>' + h(VG.sinAvisos) + '</p><a class="btn btn-2" href="#/">' + h(VG.verAvisos) + '</a></div>') + '</section>';
    var avisan = '<section class="bloque"><div class="bloque__enc"><div><h2>' + h(VG.alertas) + '</h2><p class="chico medio">' + h(VG.alertasBajada) + '</p></div>' +
      '<button class="btn btn-2" type="button" data-accion="alertas-perfil">' + ic('mas') + h(VG.todosMisOficios) + '</button></div>' +
      '<div class="tarjeta-plana lista">' + (alertas.map(function (x) { return filaV('campana', oficio(x.oficio).nombre, h(porCorreo ? VG.yPorCorreo : VG.enLaPagina)); }).join('') || '<p class="vacio">' + h(VG.sinAlertas) + '</p>') + '</div>' +
      '<p class="chico suave">' + h(VG.alertasNota) + '</p></section>';
    var recientes = '<section class="bloque"><div class="bloque__enc"><div><h2>' + h(VG.recientes) + '</h2><p class="chico medio">' + h(VG.recientesBajada) + '</p></div>' +
      (rec.length ? '<button class="btn btn-3" type="button" data-accion="olvidar-busquedas">' + h(VG.borrarTodas) + '</button>' : '') + '</div>' +
      '<div class="tarjeta-plana lista">' + (rec.map(function (b, i) {
        return filaV('buscar', resumenBusqueda(b), '', '<div class="fila-botones"><button class="btn btn-3 btn-chico" type="button" data-accion="repetir-busqueda" data-i="' + i + '">' + h(VG.repetir) + '</button>' +
          '<button class="enlace chico" type="button" data-accion="olvidar-busqueda" data-i="' + i + '" aria-label="' + h(VG.olvidarUna) + '">' + h(VG.olvidar) + '</button></div>');
      }).join('') || '<p class="vacio">' + h(VG.sinRecientes) + '</p>') + '</div></section>';
    var html = '<div class="vitrina"><div class="pagina"><div class="enc"><div><h1>' + h(VG.titulo) + '</h1><p class="enc__bajada">' + h(VG.bajada) + '</p></div></div>' +
      guardados + avisan + recientes + '</div></div>';
    return { sinMarco: true, html: html, montar: montarVitrina };
  }

  // ---------- Mi cuenta (la ruta sigue siendo #/configuracion, para no romper enlaces guardados) ----------
  var CLAVE_APARIENCIA = 'coddvisor-talento-apariencia';
  function aparienciaElegida() {
    try { var v = localStorage.getItem(CLAVE_APARIENCIA); if (D.apariencias.some(function (x) { return x.clave === v; })) return v; } catch (err) { /* sin almacenamiento */ }
    return D.apariencias[0].clave;
  }
  // El sitio de Coddvisor se queda claro; quien elige «oscuro» o «igual que mi dispositivo» lo cambia aquí.
  function aplicarApariencia() {
    var a = aparienciaElegida();
    var oscuro = a === 'oscuro' || (a === 'sistema' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.setAttribute('data-tema', oscuro ? 'oscuro' : 'claro');
  }
  // Mi cuenta, con las piezas de la maqueta (etapa 2c, cuarta parte): una página angosta de tarjetas. De la maqueta
  // no se traen el aviso por WhatsApp, «Quién ve su perfil», entrar con el celular ni «Pedir mis datos»: producción
  // no los tiene. Lo de producción que la maqueta no muestra (país, apariencia, aviso legal) va con sus mismas piezas.
  // La persona y el negocio comparten la pantalla; cambia solo la última tarjeta.
  var VCU = VT.cuenta;
  function vistaConfiguracion() {
    var s = sesion();
    if (!s.papel || !s.cuenta) { ir('/entrar/postulante'); return ''; }
    var persona = s.papel === 'postulante', c = s.cuenta, canal = A.canalDe(c.id), CO = D.avisos.correo;
    var correoInicial = canal.correo || (persona ? s.postulante && s.postulante.correo : s.empresa && s.empresa.verificacion && s.empresa.verificacion.correo) || c.contacto || '';
    var tarjeta = function (titulo, cuerpo, extra) { return '<section class="tarjeta bloque"' + (extra || '') + '><h2>' + h(titulo) + '</h2>' + cuerpo + '</section>'; };
    var elegida = aparienciaElegida();
    var avisamos = tarjeta(VCU.avisamos, '<form data-form="canal" class="bloque" novalidate>' +
      (enPausa(s) ? '' : estadoV('ok', 'check', h(VCU.enLaPagina))) +
      '<label class="casilla"><input type="checkbox" name="correo"' + (canal.activo ? ' checked' : '') + '><span>' + h(enPausa(s) ? VCU.soloPorCorreo : VCU.porCorreo) + '</span></label>' +
      '<div class="campo"><label for="ecorr">' + h(VCU.correo) + '</label><input class="entrada" id="ecorr" name="direccion" type="email" autocomplete="email" placeholder="usted@correo.com" value="' + h(correoInicial) + '" aria-describedby="ecorr-ayuda">' +
      '<p class="ayuda" id="ecorr-ayuda">' + h(persona ? VCU.correoAyuda : VCU.correoAyudaNegocio) + '</p></div>' +
      '<p class="chico medio">' + h(CO.cuando) + '</p>' +
      '<details class="como"><summary>' + h(VCU.verCorreo) + '</summary><p class="chico medio"><b>' + h(VCU.asunto) + '</b> ' + h(CO.asunto) + '</p><p class="chico medio">' + h(rellenar(CO.cuerpo, { sitio: CO.sitio })) + '</p><p class="chico medio">' + h(VCU.correoSeguro) + '</p></details>' +
      '<p class="chico suave">' + h(VCU.correoNota) + '</p>' +
      '<div class="error-campo" data-error hidden></div><div><button class="btn btn-2" type="submit">' + h(VCU.guardar) + '</button></div></form>');
    var entra = tarjeta(VCU.entra, '<div class="fila-c"><span class="cuadro">' + ic('google') + '</span><div><b>' + h(VCU.conGoogle) + '</b><p class="chico medio">' + h(c.contacto) + '</p><p class="chico medio">' + h(VCU.sinClave) + '</p></div><span></span></div>');
    var pais = tarjeta(VCU.pais, '<div class="campo"><label for="cc-pais">' + h(VCU.paisRotulo) + '</label><select class="entrada" id="cc-pais" disabled aria-describedby="cc-pais-nota"><option>' + h(D.pais.nombre) + '</option></select>' +
      '<p class="ayuda" id="cc-pais-nota">' + h(rellenar(VCU.paisNota, { pais: D.pais.nombre })) + '</p></div>');
    var apariencia = tarjeta(VCU.apariencia, '<form data-form="apariencia"><fieldset class="pildoras"><legend>' + h(VCU.apariencia) + '</legend>' + D.apariencias.map(function (x) {
      return '<label><input type="radio" name="apariencia" value="' + h(x.clave) + '"' + (x.clave === elegida ? ' checked' : '') + '>' + h(x.texto) + '</label>';
    }).join('') + '</fieldset></form><p class="chico medio">' + h(rellenar(VCU.aparienciaNota, { explica: D.apariencias.filter(function (x) { return x.clave === elegida; })[0].explica })) + '</p>');
    var escribanos = tarjeta(VCU.escribanos, '<form data-form="config-contacto" class="bloque" novalidate>' +
      '<div class="campo"><label for="cx-asunto">' + h(VCU.sobreQue) + '</label><select class="entrada" id="cx-asunto" name="asunto">' + D.contacto.asuntos.map(function (x) { return '<option>' + h(x) + '</option>'; }).join('') + '</select></div>' +
      '<div class="campo"><label for="cx-msg">' + h(VCU.mensaje) + '</label><textarea class="entrada" id="cx-msg" name="mensaje" rows="4" maxlength="' + D.contacto.maximo + '" data-letras aria-describedby="cx-ayuda"></textarea>' +
      '<p class="ayuda fila-ayuda" id="cx-ayuda"><span>' + h(VCU.mensajeAyuda) + '</span><span class="nw" data-cuenta>' + h(rellenar(VCU.letras, { n: 0, maximo: D.contacto.maximo })) + '</span></p></div>' +
      '<p class="chico medio">' + rellenar(h(VCU.reclamo), { libro: '<a class="enlace" href="' + h(D.pie.libro.href) + '" target="_blank" rel="noopener">' + h(D.pie.libro.texto.toLowerCase()) + '</a>' }) + '</p>' +
      '<div class="error-campo" data-error hidden></div><div><button class="btn btn-2" type="submit">' + ic('enviar') + h(VCU.enviar) + '</button></div></form>');
    var legal = tarjeta(VCU.legal, '<p class="chico medio">' + h(VCU.legalTexto) + '</p><div class="fila-botones">' + [D.pie.libro, D.pie.privacidad, D.pie.sitio].map(function (x) {
      return '<a class="enlace" href="' + h(x.href) + '"' + (/^https?:/.test(x.href) ? ' target="_blank" rel="noopener"' : '') + '>' + h(x.texto) + '</a>';
    }).join('') + '</div>');
    var final = persona
      ? tarjeta(VCU.datos, '<p class="chico medio">' + h(VCU.datosTexto) + '</p><form data-form="eliminar-cuenta" class="bloque" novalidate><div class="campo"><label for="ce-txt">' + h(VCU.confirmar) + '</label><input class="entrada" id="ce-txt" name="confirmo" type="text" autocomplete="off"></div>' +
        '<div class="error-campo" data-error hidden></div><div><button class="enlace enlace-peligro" type="submit">' + h(VCU.eliminar) + '</button></div></form>')
      : A.trabajoDeCuenta(c.id) ? (!s.postulante ? '' : tarjeta(VLA.datosTitulo, '<p class="chico medio">' + h(rellenar(VLA.datosTexto, { negocio: negocioDe(s).nombre })) + '</p><form data-form="olvidar-lo-mio" class="bloque" novalidate><div class="campo"><label for="ol-txt">' + h(VCU.confirmar) + '</label><input class="entrada" id="ol-txt" name="confirmo" type="text" autocomplete="off"></div>' +
        '<div class="error-campo" data-error hidden></div><div><button class="enlace enlace-peligro" type="submit">' + h(VLA.datosBorrar) + '</button></div></form>'))
      : tarjeta(VCU.negocio, '<p class="chico medio">' + rellenar(h(VCU.negocioTexto), { enlace: '<a class="enlace" href="#/empresa/datos">' + h(VCU.miNegocio) + '</a>' }) + '</p>');
    var html = '<div class="vitrina"><div class="pagina pagina-angosta"><div class="enc"><div><h1>' + h(VCU.titulo) + '</h1><p class="enc__bajada">' + h(VCU.bajada) + '</p></div></div>' +
      (persona ? '' : dondeTrabaja(s) + loDelOtroLado(s)) + avisamos + entra + escribanos + apariencia + pais + legal + final + '</div></div>';
    return { sinMarco: true, html: html, montar: montarVitrina };
  }

  // ---------- Una cuenta para cada lado (R53, RF-TAL-60) ----------
  // La del negocio no busca trabajo, y la de quien busca trabajo no registra un negocio. Nadie lo elige: lo dice lo
  // que la cuenta ya es. Aquí va lo que se lo explica y lo que le queda del otro lado.
  function negocioDe(s) { return s.empresa || A.empresa(A.trabajoDeCuenta(s.cuenta.id).empresaId); }
  function botonOtroCorreo(papel, volver) {
    return '<button class="btn btn-1" type="button" data-accion="otro-correo" data-papel="' + papel + '" data-volver="' + h(volver) + '">' + h(VLA.entrarConOtro) + '</button>';
  }
  // «Use otro correo», en una página: Mi perfil y el registro del negocio. En el aviso va en el panel de postular.
  function paginaOtroCorreo(o, s) {
    return { sinMarco: true, montar: montarVitrina, html: '<div class="vitrina"><div class="pagina pagina-entrar"><section class="tarjeta bloque"><h1>' + h(o.titulo) + '</h1>' +
      '<p>' + h(o.texto) + '</p><p class="medio">' + h(o.vuelve) + '</p>' +
      '<div class="fila-botones">' + botonOtroCorreo(o.papel, o.volver) + '<a class="btn btn-3" href="#' + o.no + '">' + h(VLA.ahoraNo) + '</a></div>' +
      '<p class="chico suave">' + h(rellenar(VLA.esteCorreo, { correo: s.cuenta.contacto })) + '</p>' + (o.nota ? '<p class="chico medio">' + o.nota + '</p>' : '') + '</section></div></div>' };
  }
  // La invitación a un equipo: antes de aceptar lee qué se retira. Si algo cambió mientras leía, lo vuelve a leer.
  function vistaInvitacion() {
    var s = sesion(), inv = s.cuenta && s.cuenta.invitacion;
    if (!inv) return vistaNoExiste();
    var e = A.empresa(inv.empresaId), q = A.alAceptar(s.cuenta.id, e.id), pasa = [];
    if (E().hoy > inv.vence) return { sinMarco: true, montar: montarVitrina, html: '<div class="vitrina"><div class="pagina pagina-entrar"><section class="tarjeta bloque"><h1>' + h(VLA.invitacion) + '</h1>' + cajaV('', 'reloj', '<p>' + h(VLA.vencida) + '</p>') + '</section></div></div>' };
    pasa.push(['usuario', rellenar(VLA.pasaCuenta, { negocio: e.nombre })]);
    if (q.otras.length) pasa.push(['enviar', q.otras.length === 1 ? VLA.retiraUna : rellenar(VLA.retiraVarias, { n: q.otras.length })]);
    if (q.entrevistas) pasa.push(['calendario', q.entrevistas === 1 ? VLA.cancelaUna : rellenar(VLA.cancelaVarias, { n: q.entrevistas })]);
    if (q.suyas) pasa.push(['check', rellenar(q.suyas === 1 ? VLA.sigueLaSuya : VLA.siguenLasSuyas, { negocio: e.nombre })]);
    if (q.perfil) pasa.push(['escudo', VLA.guardaPerfil]);
    var html = '<div class="vitrina"><div class="pagina pagina-entrar"><section class="tarjeta bloque"><h1>' + h(VLA.invitacion) + '</h1><p class="medio">' + h(VLA.invitacionTexto) + '</p>' +
      datosV([[VLA.negocio, e.nombre], [VLA.rol, VLA.rolDeEjemplo], [VLA.local, VLA.todoElNegocio], [VLA.vence, fechaCompleta(inv.vence)]]) +
      (inv.cambio ? '<div role="status">' + cajaV('', 'info', '<p>' + h(VLA.cambio) + '</p>') + '</div>' : '') +
      '<h2>' + h(VLA.siAcepta) + '</h2><ul class="lista-pasa">' + pasa.map(function (x) { return '<li>' + ic(x[0]) + '<span>' + h(x[1]) + '</span></li>'; }).join('') + '</ul>' +
      '<p class="chico medio">' + h(rellenar(VLA.siNoAcepta, { negocio: e.nombre })) + '</p>' +
      '<div class="fila-botones"><button class="btn btn-1" type="button" data-accion="aceptar-trabajo">' + h(VLA.aceptar) + '</button><a class="btn btn-3" href="#/mis-postulaciones">' + h(VLA.ahoraNo) + '</a></div></section></div></div>';
    return { sinMarco: true, html: html, montar: montarVitrina };
  }
  // Mi cuenta: lo que le queda de cuando buscaba trabajo con esta cuenta. Leer la fecha es lo que la pone a correr.
  function loDelOtroLado(s) {
    if (!s.postulante) return '';
    var curso = A.enCursoDe(s.postulante.id), duena = A.esDuena(s.cuenta.id), html = '';
    if (curso.length) {
      var esperan = curso.filter(function (p) { return p.entrevista && p.entrevista.situacion === 'propuesta'; }).length;
      html += '<div class="tarjeta-plana lista"><a class="fila-p fila-p--al-lado" href="#/mis-postulaciones"><div><b>' + h(VLA.enCurso) + '</b><p class="chico medio">' +
        h((curso.length === 1 ? VLA.enCursoUna : rellenar(VLA.enCursoVarias, { n: curso.length })) + (esperan ? ' ' + (esperan === 1 ? VLA.esperaUna : rellenar(VLA.esperaVarias, { n: esperan })) : '')) +
        '</p></div>' + ic('der', 'suave') + '</a></div>';
    }
    var dia = A.leerQueSeBorra(s.cuenta.id), leer = '<div><a class="enlace" href="#/perfil">' + h(VLA.leerPerfil) + '</a></div>';
    if (dia) html += cajaV('', 'reloj', '<p><b>' + h(rellenar(VLA.seBorra, { fecha: fechaCompleta(dia) })) + '</b></p><p>' + h(VLA.seBorraPorque) + '</p><p>' + h(VLA.seBorraNo) + '</p>') + leer;
    else html += '<p class="chico medio">' + h(duena ? VLA.perfilDespues : curso.length ? VLA.perfilGuardadoEnCurso : VLA.perfilGuardado) + '</p>' + leer;
    return tarjetaV(VLA.busqueda, html);
  }
  function dondeTrabaja(s) {
    var t = A.trabajoDeCuenta(s.cuenta.id);
    if (!t) return '';
    var e = A.empresa(t.empresaId);
    return tarjetaV(VLA.trabaja, '<div class="persona-f">' + avatarV(e.nombre) + '<div class="doble"><b>' + h(e.nombre) + '</b><span class="chico suave">' + h(VLA.rolDeEjemplo) + '</span></div></div>' +
      (t.enPausa ? cajaV('info', 'reloj', '<p>' + h(VLA.enPausa) + '</p>') : '') +
      '<div><button class="enlace enlace-peligro" type="button" data-accion="dejar-negocio">' + h(VLA.dejar) + '</button></div>');
  }
  // Las que quedaron en curso, desde Mi cuenta: se ven y se responden, y nada más.
  function postulacionesEnCurso(s) {
    var curso = A.enCursoDe(s.postulante.id).map(leida).sort(function (x, y) { return y.movida - x.movida; });
    if (!curso.length) { ir('/configuracion'); return ''; }
    return { sinMarco: true, montar: montarVitrina, html: '<div class="vitrina"><div class="pagina"><div class="enc"><a class="volver" href="#/configuracion">' + ic('izq', 'ic-16') + h(VLA.volverCuenta) + '</a>' +
      '<div><h1>' + h(VLA.enCurso) + '</h1><p class="enc__bajada">' + h(VLA.enCursoBajada) + '</p></div></div><div class="tarjeta-plana lista">' + curso.map(filaPostulacion).join('') + '</div></div></div>' };
  }
  // Mi perfil, para leerlo y copiarlo: con esta cuenta ya no se cambia.
  function perfilSoloLeer(s) {
    var p = s.postulante, dia = A.leerQueSeBorra(s.cuenta.id);
    var trabajos = (p.experiencias || []).map(function (x) {
      var t = D.tiemposDeTrabajo.filter(function (y) { return y.clave === x.tiempo; })[0];
      return [oficio(x.oficio).nombre, x.negocio, t ? t.texto : ''].filter(Boolean).join(', ');
    }).join('. ');
    // Todo lo que guardó, porque es lo que va a copiar.
    var sabe = (p.habilidades || []).map(function (k) { var x = D.habilidades.filter(function (y) { return y.clave === k; })[0]; return x ? x.texto : ''; }).filter(Boolean).join(', ');
    var archivos = (p.cv ? [p.cv] : []).concat((p.documentos || []).filter(function (d) { return d.nombre; }));
    return { sinMarco: true, montar: montarVitrina, html: '<div class="vitrina"><div class="pagina pagina-angosta"><div class="enc"><a class="volver" href="#/configuracion">' + ic('izq', 'ic-16') + h(VLA.volverCuenta) + '</a>' +
      '<div><h1>' + h(VPF.titulo) + '</h1><p class="enc__bajada">' + h(VLA.perfilSoloLeer) + '</p></div></div>' +
      (dia ? cajaV('', 'reloj', '<p><b>' + h(rellenar(VLA.seBorra, { fecha: fechaCompleta(dia) })) + '</b> ' + h(VLA.seBorraNo) + '</p>') : '') +
      tarjetaV(VPF.datos, datosV([[VPF.nombre, p.nombre], [VPF.distrito, p.distrito], [VPF.celular, celularBonito(p.celular)], [VPF.correo, p.correo || s.cuenta.contacto]])) +
      tarjetaV(VPF.busca, datosV([[VT.datoBusca, p.oficios.map(function (o) { return oficio(o).nombre; }).join(', ')], [VPF.estudios, p.estudios ? estudiosTexto(p.estudios) : ''], [VPF.experiencia, p.experiencia ? experiencia(p.experiencia) : ''], [VLA.otroTrabajo, (p.oficiosSugeridos || []).join(', ')]])) +
      (trabajos ? tarjetaV(VPF.trabajos, '<p>' + h(trabajos) + '.</p>') : '') +
      tarjetaV(VPF.cuando, datosV([[VPF.cuandoPuede, p.disponibilidad.join(', ')], [VPF.horario, (p.jornadaBusca || []).join(', ')], [VPF.lugares, (p.distritosPosibles || []).join(', ')]])) +
      (sabe ? tarjetaV(VPF.sabe, '<p>' + h(sabe) + '.</p>') : '') +
      (archivos.length ? tarjetaV(VLA.archivos, archivos.map(tarjetaArchivo).join('')) : '') +
      (p.sueldoAnterior ? tarjetaV(VPF.sueldo, '<p>' + h(simboloMoneda() + ' ' + numero.format(p.sueldoAnterior)) + '</p>') : '') + '</div></div>' };
  }

  // ---------- Una postulación, vista por quien postuló ----------
  // ---------- Quedó (etapa 2c, tercera parte): lo que quedaron, el primer día, la oferta y su trabajo ----------
  // La maqueta celebra con el estado «¡Quedó!» y nada más: no hay estrella ni franja oscura. Aquí va una tarjeta con lo
  // que quedaron, y cada momento del primer día en la suya, con las piezas de la maqueta. El negocio sigue con sus
  // piezas de antes (primerDiaNegocio, bloqueTrabajo y bloqueOfertaNegocio) hasta la etapa 3.
  function tarjetaV(titulo, cuerpo) { return '<section class="tarjeta bloque"><h2>' + h(titulo) + '</h2>' + cuerpo + '</section>'; }
  function botonV(clase, accion, texto, p, extra) { return '<button class="btn ' + clase + '" type="button" data-accion="' + accion + '" data-pid="' + p.id + '"' + (extra || '') + '>' + h(texto) + '</button>'; }
  function enlaceV(accion, texto, p, extra) { return '<div><button class="enlace chico" type="button" data-accion="' + accion + '" data-pid="' + p.id + '"' + (extra || '') + '>' + h(texto) + '</button></div>'; }
  function botonesV(html) { return html ? '<div class="fila-botones">' + html + '</div>' : ''; }
  function lineaV(texto) { return '<p class="medio">' + h(texto) + '</p>'; }
  function hechoV(texto) { return estadoV('ok', 'checkCirculo', h(texto)); }
  function datosV(filas, clase) {
    return '<dl class="datos' + (clase ? ' ' + clase : '') + '">' + filas.filter(function (f) { return f[1]; }).map(function (f) { return '<div class="dato"><dt>' + h(f[0]) + '</dt><dd>' + h(f[1]) + '</dd></div>'; }).join('') + '</dl>';
  }
  // Lo que quedaron, en filas: lo mismo que textoAcuerdo cuenta al negocio en una frase.
  function filasDelAcuerdo(p) {
    var pd = A.primerDiaDe(p), PD = P2.primerDia;
    return datosV([
      [PD.cuando, mayuscula(diaTexto(isoDeDia(pd.dia))) + ', ' + horaTexto(A.horaDelPrimerDia(p))],
      [UQ.donde, direccionDe(p) + (pd.referencia ? ' (' + pd.referencia + ')' : '')],
      [PD.pregunte, pd.preguntarPor],
      [PD.lleve, llevarTexto(pd)],
      [UQ.horario, pd.horarioSemana ? mayuscula(pd.horarioSemana) : ''],
      [UQ.sueldo, pd.sueldo ? pd.sueldo + (pd.sueldoLlega ? ', ' + enMinuscula(pd.sueldoLlega) : '') : ''],
      [UQ.primerPago, pd.primerPago != null ? fecha(pd.primerPago) : ''],
    ]);
  }
  // Quedó: la noticia y lo que quedaron, hasta la hora de entrar. Si el primer día no salió como se esperaba (no
  // llegó, avisó, no la recibieron), no se celebra: manda la tarjeta del primer día.
  function quedoV(p) {
    if (p.etapa !== 'contratado') return '';
    var r = A.relacionDe(p), pd = A.primerDiaDe(p);
    if (!r || r.estado === 'cerrada' || !pd || A.yaLlego(p)) return '';
    var enCurso = A.primerDiaEnCurso(p);
    if (enCurso && (!A.esperaLlegada(p) || A.ahoraEnMinutos() >= A.inicioEnMinutos(p))) return '';
    var a = A.aviso(p.avisoId), e = A.empresa(a.empresaId), PD = P2.primerDia;
    var estado = '';
    if (enCurso) {
      var nc = A.noCalzaPendiente(p), ultimo = r.acuerdo.noCalza[r.acuerdo.noCalza.length - 1];
      if (r.acuerdo.confirmadoEl) estado = hechoV(TPD.acuerdoConfirmado);
      else if (nc) estado = lineaV(rellenar(TPD.acuerdoEnviado, { negocio: e.nombre, plazo: momentoTexto(nc.hasta) }));
      else estado = (r.acuerdo.corregido ? lineaV(rellenar(TPD.acuerdoCorregido, { negocio: e.nombre })) : ultimo && !ultimo.conNombre ? lineaV(textoAnotadoSinNombre(A.motivoNoCalza(ultimo.motivo).sello, e.nombre)) : '') +
        botonesV(botonV('btn-1', 'pd-acuerdo-si', TPD.asiQuedamos, p) + botonV('btn-3', 'pd-no-calza', TPD.noCalza, p));
      // Antes de la víspera, «No podré ir» va aquí; desde la víspera, en la tarjeta del primer día.
      if (A.ahoraEnMinutos() < A.momentoVispera(p)) estado += enlaceV('pd-no-podre', TPD.noPodreIr, p);
    }
    return '<section class="tarjeta bloque"><h2>' + h(rellenar(PD.celebracion, { negocio: e.nombre })) + '</h2>' +
      '<p class="medio">' + h(rellenar(PD.confirmo, { negocio: e.nombre, puesto: a.titulo.toLowerCase() })) + '</p>' +
      '<h3>' + h(rellenar(TPD.acuerdoTitulo, { negocio: e.nombre })) + '</h3>' + filasDelAcuerdo(p) + estado + '</section>';
  }
  // El primer día, desde la víspera: confirmar que va, llegar y cómo fue. Con las reglas de primeraSemana.
  function primerDiaV(p) {
    if (p.etapa !== 'contratado' || !A.primerDiaEnCurso(p)) return '';
    var r = A.relacionDe(p), l = r.llegada, a = A.aviso(p.avisoId), e = A.empresa(a.empresaId), pd = A.primerDiaDe(p), of = oficio(a.oficio);
    var ahora = A.ahoraEnMinutos(), ini = A.inicioEnMinutos(p), hora = horaTexto(A.horaDelPrimerDia(p)), espera = A.esperaLlegada(p);
    var rotulo = espera ? P2.primerDia.rotulo : TPD.rotuloSeguimiento, cuerpo = '', despues = '';
    var otra = l.reemplazo ? lineaV(rellenar(TPD.ofrecidoAOtra, { negocio: e.nombre })) : '';
    if (espera && ahora < ini) {
      // La víspera y la mañana. Antes no hay tarjeta: lo dice «Usted quedó».
      var enManana = ahora >= A.momentoManana(p);
      if (!enManana && ahora < A.momentoVispera(p)) return '';
      cuerpo = '<p>' + h(enManana ? rellenar(TPD.manana, { hora: hora, direccion: direccionDe(p), quien: pd.preguntarPor }) + ((pd.llevar || []).length ? ' ' + rellenar(TPD.mananaLleve, { llevar: llevarTexto(pd) }) : '')
        : rellenar(TPD.vispera, { negocio: e.nombre, hora: hora, quien: pd.preguntarPor })) + '</p>' +
        (enManana && pd.acompana ? lineaV(rellenar(TPD.acompana, { acompana: pd.acompana })) : '') +
        (l.situacion === 'confirmo' ? hechoV(rellenar(TPD.yaConfirmo, { negocio: e.nombre })) + enlaceV('pd-no-podre', TPD.noPodreIr, p)
          : botonesV(botonV('btn-1', 'pd-voy', TPD.confirmoQueVoy, p) + botonV('btn-3', 'pd-no-podre', TPD.noPodreIr, p)));
    } else if (espera) {
      // Desde la hora de inicio: «Ya llegué» le crea al negocio un pendiente de un toque.
      cuerpo = '<p>' + h(rellenar(TPD.manana, { hora: hora, direccion: direccionDe(p), quien: pd.preguntarPor })) + '</p>' +
        botonesV(botonV('btn-1', 'pd-ya-llegue', TPD.yaLlegue, p) + (ahora >= ini + PS.minutosDeGracia ? botonV('btn-3', 'pd-no-recibieron', CITA.noMeRecibieron.boton, p) : ''));
    } else if (l.situacion === 'marco_persona') {
      cuerpo = lineaV(rellenar(TPD.marcoPersona, { hora: horaTexto(l.persona.hora), negocio: e.nombre, plazo: momentoTexto(l.vence) }));
    } else if (A.yaLlego(p)) {
      cuerpo = hechoV(TPD.cumplido) + (l.porSilencio ? lineaV(rellenar(TPD.porSilencio, { negocio: e.nombre })) : l.porPlazo ? lineaV(rellenar(TPD.porPlazo, { dias: PS.diasSinMarcaValeLlego })) : '') +
        (l.versionPersona ? lineaV(rellenar(TPD.distintoRecibida, { negocio: e.nombre })) : '');
      var d1 = A.respuestaDia1(p);
      if (!d1) cuerpo += '<h3>' + h(TPD.dia1Pregunta) + '</h3>' + botonesV(PS.respuestasDia1.map(function (o) {
        return botonV(o.clave === 'si' ? 'btn-2' : 'btn-3', 'pd-dia1', o.texto, p, ' data-respuesta="' + o.clave + '"');
      }).join(''));
      else {
        var o1 = PS.respuestasDia1.filter(function (x) { return x.clave === d1.respuesta; })[0] || {};
        cuerpo += d1.respuesta === 'si' ? hechoV(TPD.dia1Gracias) : lineaV(d1.conNombre ? rellenar(TPD.dia1Enviado, { negocio: e.nombre }) : textoAnotadoSinNombre(!!o1.sueldoUHorario, e.nombre));
      }
    } else if (l.situacion === 'no_llego') {
      // La persona responde una vez, dentro del plazo. Su versión queda junto a la del negocio.
      cuerpo = (l.versionPersona ? lineaV(rellenar(TPD.distinto, { negocio: e.nombre })) + '<p class="chico suave">' + h(TPD.distintoNota) + '</p>'
        : '<p>' + h(rellenar(TPD.noLlegoPersona, { negocio: e.nombre, plazo: momentoTexto(l.plazoPersona) })) + '</p>' +
          (A.puedeResponderNoLlego(p) ? botonesV(botonV('btn-1', 'pd-yo-si-fui', TPD.yoSiFui, p) + botonV('btn-3', 'pd-no-recibieron', CITA.noMeRecibieron.boton, p)) : '')) + otra;
    } else if (l.situacion === 'aviso_a_tiempo' || l.situacion === 'aviso_tarde') {
      var k = Math.max(0, CITA.emergenciasSinCosto - A.emergenciasUsadas(A.postulante(p.postulanteId)));
      cuerpo = lineaV(rellenar(l.como === 'gratis' ? TPD.avisoConTiempo : l.como === 'emergencia' ? TPD.avisoEmergencia : TPD.avisoTarde, { negocio: e.nombre, k: k })) +
        (l.fechaPropuesta && !l.reemplazo ? '<p>' + h(rellenar(TPD.fechaPropuestaPersona, { fecha: fecha(l.fechaPropuesta), negocio: e.nombre })) + '</p>' : '') + otra +
        botonesV((l.reemplazo ? '' : botonV('btn-2', 'pd-proponer', TPD.proponerFecha, p, ' data-lado="persona"')) + botonV('btn-3', 'pd-dejar', TPD.dejarPuesto, p));
    } else if (l.situacion === 'no_recibida') {
      despues = avisosParecidos(a, E().postulaciones.filter(function (x) { return x.postulanteId === p.postulanteId; }).map(function (x) { return x.avisoId; }), true);
      cuerpo = lineaV(rellenar(despues ? TPD.noRecibidaPersona : TPD.noRecibidaSinAvisos, { oficio: (of ? of.nombre : a.titulo).toLowerCase() }));
    }
    return cuerpo ? { html: tarjetaV(rotulo, cuerpo), despues: despues } : '';
  }
  // La oferta del puesto, como la lee quien la recibe: lo acordado y un toque para aceptar.
  function ofertaV(q) {
    var o = A.ofertaDe(q);
    if (!o) return '';
    var a = A.aviso(q.avisoId), e = A.empresa(a.empresaId), pd = o.primerDia, titulo = rellenar(TPD.ofertaTitulo, { negocio: e.nombre });
    if (o.estado === 'declinada') return tarjetaV(titulo, lineaV(TPD.ofertaDeclinadaPersona));
    if (o.estado !== 'espera' || A.ahoraEnMinutos() >= o.hasta) return '';
    return tarjetaV(titulo, '<p>' + h(rellenar(TPD.ofertaCuerpo, { puesto: a.titulo.toLowerCase(), dia: diaTexto(isoDeDia(pd.dia)), hora: horaTexto(pd.hora || D.proximoPaso.horaPrimerDiaPorDefecto), quien: pd.preguntarPor })) + '</p>' +
      '<p class="chico medio">' + h(rellenar(TPD.ofertaHasta, { plazo: momentoTexto(o.hasta) })) + '</p>' +
      botonesV(botonV('btn-1', 'oferta-si', TPD.ofertaAcepto, q) + botonV('btn-3', 'oferta-no', TPD.ofertaNo, q)));
  }
  // Sus respuestas o las del negocio, en filas.
  function respuestasV(preguntas, respuestas) { return datosV(preguntas.map(function (q) { return [q.texto, respuestas[q.clave] || UT.sinResponder]; }), 'preguntas'); }
  // Su trabajo: desde que llega hasta que las dos partes se valoran. Las preguntas van en píldoras, como la opinión.
  function trabajoV(p) {
    var r = A.relacionDe(p);
    if (!r) return '';
    // Antes de que llegue, «Usted quedó» y el primer día dicen todo: no hay «empieza aquí» ni salida de un trabajo
    // que no empezó (para eso están «No podré ir» y «Dejar el puesto»).
    if (A.primerDiaEnCurso(p) && !A.yaLlego(p)) return '';
    var a = A.aviso(p.avisoId), e = A.empresa(a.empresaId), V = D.valoracion, n = { negocio: e.nombre };
    var titulo = rellenar(UT.titulo, n);
    if (r.estado === 'activa') {
      return tarjetaV(titulo, '<p>' + h(rellenar(A.yaLlego(p) ? UT.trabaja : UT.empieza, { fecha: fecha(r.inicio) })) + '</p>' +
        '<p class="chico medio">' + h(UT.cuandoTermine) + '</p>' + botonesV(botonV('btn-3', 'cerrar-trabajo', UT.yaNo, p, ' data-quien="persona"')));
    }
    var dias = A.diasDeRelacion(r), mc = motivoDeCierre(r.motivo), ofi = oficio(a.oficio), periodo = { inicio: fecha(r.inicio), fin: fecha(r.fin) };
    var html = mc.paraLaPersona
      ? '<p>' + h(textoDeCierre(mc, { negocio: e.nombre, oficio: (ofi ? ofi.nombre : a.titulo).toLowerCase() }, dias)) + '</p><p class="chico suave">' + h(rellenar(UT.periodo, periodo)) + '</p>'
      : '<p>' + h(rellenar(UT.periodoMotivo, { inicio: periodo.inicio, fin: periodo.fin, dias: dias + (dias === 1 ? ' día' : ' días'), motivo: mc.texto })) + '</p>';
    if (r.estado === 'pedida') return tarjetaV(titulo, html + '<p class="chico medio">' + h(rellenar(UT.pedida, { negocio: e.nombre, fecha: fecha(r.validaEl) })) + '</p>');
    if (r.estado === 'disputada') return tarjetaV(titulo, html + cajaV('info', 'info', '<p>' + h(UT.disputada) + '</p>') + botonesV(botonV('btn-3 btn-chico', 'equipo-confirma-cierre', UT.equipoConfirma, p)));
    // Cerrada: ¿se puede valorar?
    if (A.motivoSinValoracion(p) === 'corta') return tarjetaV(titulo, html + '<p class="chico medio">' + h(rellenar(UT.corta, { n: V.diasMinimosDeRelacion })) + '</p>');
    var mia = A.valoracionDe(p.id, 'persona'), suya = A.valoracionDe(p.id, 'negocio');
    if (!mia) {
      if (E().hoy > r.ventanaHasta) return tarjetaV(titulo, html + '<p class="chico medio">' + h(rellenar(UT.vencio, { fecha: fecha(r.ventanaHasta) })) + '</p>');
      return tarjetaV(titulo, html + '<form class="bloque" data-form="valoracion" data-pid="' + p.id + '" data-yo="postulante"><h3>' + h(rellenar(UT.valore, n)) + '</h3>' +
        '<p class="chico medio">' + h(rellenar(UT.valoreNota, { negocio: e.nombre, fecha: fecha(r.ventanaHasta) })) + '</p>' +
        D.preguntasDeOpinion.map(function (q) {
          return '<div class="campo"><span class="rotulo-campo" aria-hidden="true">' + h(q.texto) + '</span><fieldset class="pildoras"><legend>' + h(q.texto) + '</legend>' + q.respuestas.map(function (x) {
            return '<label><input type="radio" name="' + q.clave + '" value="' + h(x) + '">' + h(x) + '</label>';
          }).join('') + '</fieldset></div>';
        }).join('') + '<div class="aviso-s error" data-error hidden></div><div><button class="btn btn-1" type="submit">' + h(UT.enviar) + '</button></div></form>');
    }
    var lo = '<h3>' + h(UT.ustedRespondio) + '</h3>' + respuestasV(D.preguntasDeOpinion, mia.respuestas);
    if (!mia.publicada) {
      return tarjetaV(titulo, html + cajaV('info', 'reloj', '<p><b>' + h(UT.guardada) + '</b> ' + h(rellenar(UT.guardadaNota, { negocio: e.nombre, fecha: fecha(r.ventanaHasta + 1) })) + '</p>' +
        (suya ? '' : '<div><button class="btn btn-3 btn-chico" type="button" data-accion="otra-parte-valora" data-pid="' + p.id + '" data-lado="negocio">' + h(rellenar(UT.otraValora, n)) + '</button></div>')) + lo);
    }
    if (!suya) return tarjetaV(titulo, html + lo + '<p class="chico medio">' + h(rellenar(UT.noValoro, n)) + '</p>');
    // El negocio habló de la persona: solo ella lo lee, y puede contestar.
    return tarjetaV(titulo, html + lo + '<h3>' + h(rellenar(UT.respondio, n)) + '</h3>' + respuestasV(V.preguntasDelNegocio, suya.respuestas) +
      (suya.mensaje ? cajaV('info', 'chat', '<p><b>' + h(UT.mensaje) + '</b> «' + h(suya.mensaje) + '»</p>') : '') +
      (suya.replica ? '<p class="chico medio">' + h(rellenar(UT.suRespuesta, { texto: suya.replica.texto })) + '</p>'
        : '<form class="bloque" data-form="replica" data-vid="' + suya.id + '"><div class="campo"><label for="vrep">' + h(UT.responder) + ' <span class="suave">' + h(UT.opcional) + '</span></label>' +
          '<textarea class="entrada" id="vrep" name="texto" rows="2" maxlength="' + V.largoTexto + '" placeholder="' + h(UT.responderAyuda) + '"></textarea></div>' +
          '<div class="aviso-s error" data-error hidden></div><div><button class="btn btn-3" type="submit">' + h(UT.enviarRespuesta) + '</button></div></form>') +
      '<p class="chico suave">' + h(rellenar(UT.quienVe, n)) + '</p>');
  }
  // ---------- Una postulación (etapa 2c): el camino, la conversación y el aviso, como la maqueta ----------
  // Lo que la maqueta no dibuja y producción sí tiene (la cita con su hora y su código, el lugar exacto, lo que
  // envió, la lista de reserva, su opinión) va con las piezas de la maqueta. El primer día, la oferta y el trabajo
  // siguen como estaban hasta su propia parte de la 2c.
  var UP = MP.una;
  var UQ = UP.quedo, UT = UP.trabajo;
  function hitosV(x) {
    return '<div class="hitos" role="list" aria-label="' + h(P2.seguimiento.etiqueta) + '">' + x.pasos.map(function (paso, i) {
      var cl = paso.hecha ? ' h' : i === x.ahora ? ' a' : '';
      return '<div class="hito' + cl + '" role="listitem"' + (i === x.ahora ? ' aria-current="step"' : '') + '><span class="hito__punto">' + (paso.hecha ? ic('check') : '') + '</span><div><b>' + h(paso.t) + '</b>' +
        (paso.c ? '<p class="suave">' + h(punto(paso.c)) + '</p>' : '') + '</div></div>';
    }).join('') + '</div>';
  }
  // Abierta: dónde va. Mientras espera respuesta, la promesa de que llega; después ya se cumplió y sobra.
  // Cerrada: lo que pasó y lo que puede hacer.
  // Lo que dice el aviso, en palabras: para comparar lo que aceptó con lo de ahora.
  function valorDelAviso(clave, v) {
    if (v == null) return UP.termino.yaNoEsta;
    if (clave === 'tipo') return tipoPuesto(v).nombre;
    if (clave === 'sueldo') return montoDeSueldo(v) + ' ' + periodo(v.periodo);
    if (clave === 'distrito') return etiquetaDistrito(v);
    if (clave === 'modalidad') return modalidad(v).texto;
    if (clave === 'opcion') return [v.jornada, montoDeSueldo(v.sueldo) + ' ' + periodo(v.sueldo.periodo)].filter(Boolean).join(', ');
    return String(v);
  }
  // El negocio corrigió el aviso después de que la persona postuló: lo que aceptó y lo que dice ahora, lado a lado.
  function ladoALadoV(p) {
    var TT = UP.termino, cb = A.cambiosDesdeQuePostulo(p);
    if (!cb.length) return '';
    return '<section class="tarjeta bloque"><h2>' + h(TT.cambio) + '</h2><p>' + h(TT.cambioNota) + '</p>' +
      '<div class="tabla-caja"><div class="tabla-scroll"><table class="tabla"><thead><tr><th><span class="oculto">' + h(TT.queCambio) + '</span></th><th>' + h(TT.acepto) + '</th><th>' + h(TT.ahora) + '</th></tr></thead><tbody>' +
      cb.map(function (c) { return '<tr><th scope="row">' + h(TT.campos[c.clave]) + '</th><td>' + h(valorDelAviso(c.clave, c.antes)) + '</td><td><b>' + h(valorDelAviso(c.clave, c.ahora)) + '</b></td></tr>'; }).join('') +
      '</tbody></table></div></div></section>';
  }
  // Lo que se lee cuando el aviso terminó sin responderle: el hecho, que no es sobre la persona, postular otra vez si
  // volvió y avisos parecidos para seguir buscando (RF-TAL-23, RF-TAL-08).
  function areaDelAviso(a) { var o = oficio(a.oficio); return o ? o.area : null; }
  function terminadaV(p, a, s) {
    var TT = UP.termino, cerro = p.etapa === 'cerrada', lee = cerro ? TT.cerro : TT.vencio;
    var otraVez = puedeOtraVez(p) ? '<div class="aviso-s info">' + ic('info') + '<span><b>' + h(TT.otraVez) + '</b> ' + h(TT.otraVezNota) + '</span></div>' +
      '<div><a class="btn btn-1" href="#/aviso/' + a.id + '">' + h(TT.postularOtraVez) + '</a></div>' : '';
    var mias = E().postulaciones.filter(function (x) { return x.postulanteId === p.postulanteId && A.postulacionVigente(p.postulanteId, x.avisoId); }).map(function (x) { return x.avisoId; });
    var lista = E().avisos.filter(function (x) { return x.estado === 'activo' && x.id !== a.id && areaDelAviso(x) === areaDelAviso(a) && mias.indexOf(x.id) === -1 && !A.descarteAnticipadoDe(x.empresaId, p.postulanteId); })
      .sort(function (x, y) { return (lugarDe(y).distrito === lugarDe(a).distrito) - (lugarDe(x).distrito === lugarDe(a).distrito); }).slice(0, 2);
    var area = A.areaDe({ area: areaDelAviso(a) }).nombre.toLowerCase();
    return '<section class="tarjeta bloque"><h2>' + h(lee.replace(/\.$/, '')) + '</h2><p>' + h((cerro ? TT.cerroPaso : TT.vencioPaso) + ' ' + rellenar(TT.noEs, { cupo: A.cuposDe(p.postulanteId).total })) + '</p>' + otraVez + '</section>' +
      '<section class="bloque"><div><h2>' + h(TT.parecidos) + '</h2><p class="chico medio">' + h(TT.parecidosBajada) + '</p></div>' +
      (lista.length ? '<div class="rejilla-av">' + lista.map(function (x) { return tarjetaAviso(x, s); }).join('') + '</div>'
        : '<p>' + h(rellenar(TT.sinParecidos, { area: area })) + ' <a class="enlace" href="#/">' + h(TT.verTodos) + '</a></p>') + '</section>';
  }
  function caminoV(p, e, conParecidos) {
    var x = pasosDePostulacion(p), TT = UP.termino;
    if (!x.cierre) {
      var a = A.aviso(p.avisoId);
      return (seCorrigeMiAviso(p) ? '<div class="aviso-s">' + ic('nota') + '<span><b>' + h(TT.corrigiendo) + '</b> ' + h(rellenar(TT.corrigiendoNota, { fecha: fechaDia(a.corregirHasta) })) + '</span></div>' : '') +
        (ABIERTAS.indexOf(p.etapa) !== -1 ? ladoALadoV(p) : '') +
        '<section class="tarjeta bloque"><h2>' + h(UP.dondeVa) + '</h2>' + hitosV(x) +
        (p.etapa === 'nueva' ? '<p class="chico medio"><b>' + h(P2.seguimiento.promesaTitulo) + '.</b> ' + h(P2.seguimiento.promesa) + '</p>' : '') + '</section>';
    }
    var motivo = p.etapa === 'descartado' && p.motivo;
    var paso = rellenar(UP.paso[p.etapa], { negocio: e.nombre }) + (motivo ? ' ' + A.motivoParaLaPersona(p) : '');
    var puede = [motivo ? A.pasoDelMotivo(p) : '', conParecidos ? UP.parecidos : ''].filter(Boolean).join(' ');
    return '<section class="tarjeta bloque"><h2>' + h(UP.seCerro) + '</h2><p><b>' + h(UP.loQuePaso) + '</b> ' + h(paso) + '</p>' +
      (puede ? '<p><b>' + h(UP.loQuePuede) + '</b> ' + h(puede) + '</p>' : '') + '</section>';
  }
  // La conversación. Si el negocio pidió plata o salir de aquí, la caja lo dice; si no, recuerda que nadie puede cobrarle.
  // Sin mensajes ni forma de escribir, no hay conversación que mostrar.
  function chatV(p, e) {
    var lista = A.mensajesDe(p.id).filter(function (m) { return !m.para || m.para === 'postulante'; });
    var puede = ['interesa', 'entrevista', 'contratado'].indexOf(p.etapa) !== -1, abierta = ABIERTAS.indexOf(p.etapa) !== -1;
    if (!lista.length && !puede && !abierta) return '';
    var alertas = lista.filter(function (m) { return m.alerta && m.de !== 'postulante'; });
    var cuidado = alertas.length
      ? '<div class="aviso-s error" role="alert">' + ic('escudo') + '<span><b>' + h(alertas.some(function (m) { return m.alerta !== 'canal'; }) ? D.mensajes.alertaEstafa : D.mensajes.alertaCanal) + '</b></span>' +
        '<button class="btn btn-3 btn-chico fin" type="button" data-accion="reportar" data-aviso="' + p.avisoId + '">' + h(UP.reportar) + '</button></div>'
      : '<div class="aviso-s">' + ic('escudo') + '<span><b>' + h(UP.nuncaPague) + '</b> ' + h(UP.nadiePide) + ' <button class="enlace" type="button" data-accion="reportar" data-aviso="' + p.avisoId + '">' + h(UP.reportelo) + '</button>.</span></div>';
    var msgs = lista.map(function (m) {
      var quien = m.de === 'sistema' ? UP.coddvisor : m.de === 'postulante' ? UP.usted : e.nombre;
      return '<div class="msg' + (m.de === 'sistema' ? ' sistema' : m.de === 'postulante' ? ' mio' : '') + '">' + h(m.texto) + '<small>' + h(quien + ', ' + cuando(m.fecha)) + '</small></div>';
    }).join('') || '<p class="chico suave">' + h(puede ? UP.sinMensajes : UP.cuandoInteresa) + '</p>';
    // Las respuestas rápidas dependen de la etapa: las de la entrevista no le sirven a quien ya trabaja ahí.
    var rapidas = UP.plantillas[p.etapa] || [];
    var escribir = puede ? (rapidas.length ? '<div class="plantillas">' + rapidas.map(function (t) { return '<button type="button" class="ficha-t" data-accion="plantilla-mensaje" data-t="' + h(t) + '">' + h(t) + '</button>'; }).join('') + '</div>' : '') +
      '<form class="chat__escribir" data-form="mensaje" data-pid="' + p.id + '" data-de="postulante"><label class="oculto" for="msj-' + p.id + '">' + h(UP.suMensaje) + '</label>' +
      '<input class="entrada" id="msj-' + p.id + '" name="texto" type="text" maxlength="500" placeholder="' + h(UP.escriba) + '" autocomplete="off" required>' +
      '<button class="btn btn-2" type="submit" aria-label="' + h(UP.enviar) + '">' + ic('enviar') + '</button></form>' : '';
    return '<section class="tarjeta bloque chat"><h2>' + h(rellenar(UP.conversacion, { negocio: e.nombre })) + '</h2>' + cuidado + '<div class="chat__msgs" id="msgs" aria-live="polite">' + msgs + '</div>' + escribir + '</section>';
  }
  // El aviso al que postuló: el pago de la opción que eligió, el horario del negocio y el camino de vuelta al aviso.
  // Sin horario en la ficha, dice el tipo de puesto y la jornada.
  function elAvisoV(a, e, p) {
    var o = A.opcionDe(a, p.opcionId), pg = partesDePago(a, o.id), horario = e.ficha && e.ficha.dia && e.ficha.dia.horario;
    var cuando = horario || mayuscula((tipoPuesto(o.tipo).corto + (o.jornada ? ', ' + o.jornada : '')).toLowerCase());
    return '<section class="tarjeta bloque"><h3>' + h(UP.elAviso) + '</h3><p class="cifra" style="font-size:20px">' + h(pg.monto + ' ' + pg.por) + '</p>' +
      '<p class="chico medio">' + h(punto(cuando)) + '</p>' +
      '<a class="enlace chico" href="#/aviso/' + a.id + '">' + h(UP.verAviso) + ic('der', 'ic-16') + '</a></section>';
  }
  function enviadoV(p) {
    function fila(x, detalle, accion) { return '<div class="req"><span class="doble"><b>' + h(x.nombre) + '</b><span class="chico suave">' + h(detalle) + '</span></span><div class="fichas">' + accionesArchivoV(x, accion) + '</div></div>'; }
    var docs = p.documentos || [];
    return '<section class="tarjeta bloque"><h3>' + h(UP.enviado) + '</h3>' +
      (p.cv ? fila(p.cv, detalleArchivo(p.cv), 'ver-cv') : '<p class="chico medio">' + h(UP.sinCv) + '</p>') +
      (docs.length ? docs.map(function (d) { return fila(d, tipoDoc(d.clase).texto + ', ' + detalleArchivo(d), 'ver-doc'); }).join('') : '<p class="chico medio">' + h(UP.sinDocs) + '</p>') + '</section>';
  }
  // Dónde es: la zona, como en el aviso, hasta la entrevista. Desde ahí, la dirección exacta y cómo ir con cuidado.
  function dondeEsV(p, a, e, s) {
    var l = lugarDe(a), mod = modalidad(l.modalidad);
    if (!(mod.pideDireccion && l.direccion && A.puedeVerExacta(p))) return '<div class="tarjeta">' + seccionDondeQueda(a, e, s) + '</div>';
    var punto = A.ubicacionExacta(e, p), en = p.entrevista;
    var llegada = p.etapa === 'entrevista' && !(en && en.situacion)
      ? (en && en.llego ? estadoV('ok', 'checkCirculo', h(UP.avisoLlegada))
        : '<div><button class="btn btn-2 btn-chico" type="button" data-accion="ya-llegue" data-pid="' + p.id + '">' + ic('pin') + h(UP.yaLlegue) + '</button></div><p class="chico suave">' + h(UP.yaLlegueNota) + '</p>') : '';
    return '<section class="tarjeta bloque"><h3>' + h(UP.dondeEs) + '</h3>' +
      '<p><b>' + h(l.direccion) + '</b>, ' + h(etiquetaDistrito(l.distrito)) + '.' + (l.referencia ? ' <span class="medio">' + h(l.referencia) + '.</span>' : '') + '</p>' +
      (l.modalidad === 'hibrido' ? '<p class="chico medio">' + h(UP.hibrido) + '</p>' : '') +
      (punto ? mapaZona({ radio: 1, exacto: true, etiqueta: rellenar(UP.puntoExacto, { negocio: e.nombre }) }) : '') +
      '<div><a class="btn btn-3 btn-chico" target="_blank" rel="noopener" href="' + (punto ? enlacePunto(punto) : enlaceMapa(l)) + '">' + ic('pin') + h(UP.verMaps) + '</a></div>' +
      cajaV('info', 'escudo', '<p>' + h(UP.confianza) + '</p><p><a class="enlace" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(textoAvisoConfianza(p, l, e)) + '">' + h(UP.avisarWhatsapp) + '</a></p>' + llegada) +
      (e.tipoLocal && A.tipoDeLocal(e.tipoLocal).cuidado ? cajaV('info', 'escudo', '<p>' + h(VT.enCasa) + '</p>') : '') +
      '<p class="chico suave">' + h(UP.soloConEntrevista) + '</p></section>';
  }
  // La lista de reserva: entrar, quedarse o salir. El negocio solo ve el nombre, el puesto y la fecha.
  function reservaV(p, e) {
    if (p.etapa !== 'reserva' || !p.reserva) return '';
    var R = UP.reserva, lista = A.reservaDe(e.id), invito = lista.filter(function (x) { return x.reserva.invitada; }).length;
    var cuerpo = {
      ofrecida: '<p>' + h(rellenar(R.ofrecida, { fecha: fecha(p.reserva.hasta), negocio: e.nombre })) + '</p>' +
        (lista.length ? '<p class="chico medio">' + h(rellenar(R.invito, { n: invito, de: lista.length })) + '</p>' : '') +
        '<div class="fichas"><button class="btn btn-2 btn-chico" type="button" data-accion="reserva-si" data-pid="' + p.id + '">' + h(R.si) + '</button><button class="btn btn-3 btn-chico" type="button" data-accion="reserva-no" data-pid="' + p.id + '">' + h(R.no) + '</button></div>',
      aceptada: '<p>' + h(rellenar(R.aceptada, { fecha: fecha(p.reserva.hasta) })) + '</p><div><button class="enlace chico" type="button" data-accion="reserva-salir" data-pid="' + p.id + '">' + h(R.salir) + '</button></div>',
      declinada: '<p class="chico medio">' + h(R.declinada) + '</p>', salio: '<p class="chico medio">' + h(R.salio) + '</p>',
    }[p.reserva.estado];
    return '<section class="tarjeta bloque"><h3>' + h(R.titulo) + '</h3>' + cuerpo + '</section>';
  }
  // Su opinión del negocio, cuando la postulación avanzó y ya se cerró. Si quedó, la valoración va con el trabajo.
  function opinionV(p, e) {
    if (p.etapa === 'contratado') return trabajoV(p);
    if (p.etapa === 'reserva') return '';
    var O = UP.opinion;
    if (p.opinada) return cajaV('ok', 'checkCirculo', '<p>' + h(O.gracias) + '</p>');
    var avanzo = p.historial.some(function (x) { return ['interesa', 'entrevista', 'contratado'].indexOf(x.etapa) !== -1; });
    if (!avanzo || ABIERTAS.indexOf(p.etapa) !== -1) return '';
    return '<form class="tarjeta bloque" data-form="opinion" data-pid="' + p.id + '"><h3>' + h(rellenar(O.titulo, { negocio: e.nombre })) + '</h3><p class="chico medio">' + h(rellenar(O.explica, { n: P.minimoOpinionesParaMostrar })) + '</p>' +
      D.preguntasDeOpinion.filter(function (q) { return !q.soloContratados; }).map(function (q) {
        return '<div class="campo"><span class="rotulo-campo" aria-hidden="true">' + h(q.texto) + '</span><fieldset class="pildoras"><legend>' + h(q.texto) + '</legend>' + q.respuestas.map(function (r) {
          return '<label><input type="radio" name="' + q.clave + '" value="' + h(r) + '">' + h(r) + '</label>';
        }).join('') + '</fieldset></div>';
      }).join('') + '<div class="aviso-s error" data-error hidden></div><div><button class="btn btn-1" type="submit">' + h(O.enviar) + '</button></div></form>';
  }
  // La cita, con las piezas de la maqueta y las reglas de siempre (A.elegirHora, A.horasSinCosto, CITA): elegir la
  // hora, el código de llegada, confirmar o no poder, y el plantón con su espejo. Va arriba de la columna principal y
  // no en la lateral fija, como en la maqueta: elegir la hora es un formulario alto y la columna fija lo cortaría.
  function citaV(p) {
    var en = p.entrevista;
    if (!en || !en.situacion) return '';
    var per = A.postulante(p.postulanteId), hoy = E().hoy, dia = A.diaDeFecha(en.dia);
    function tarjeta(cuerpo) { return '<section class="tarjeta bloque"><h3>' + ic('calendario') + ' Su entrevista</h3>' + cuerpo + '</section>'; }
    function cifra(t) { return '<p class="cifra" style="font-size:20px">' + h(t) + '</p>'; }
    function boton(clase, accion, texto) { return '<button class="' + clase + '" type="button" data-accion="' + accion + '" data-pid="' + p.id + '">' + texto + '</button>'; }
    var donde = punto(en.lugar) + ' ' + (en.escalones ? 'El lugar tiene escalones.' : 'Sin escalones.'), lugar = '<p class="chico medio">' + h(donde) + '</p>';
    var segura = '<div>' + boton('enlace chico', 'no-me-senti-segura', en.situacion === 'no_llego' ? 'No fui: algo no me dio confianza' : 'No voy: algo no me da confianza') +
      '<p class="chico suave">Nunca cuenta en su contra. El negocio no lo ve y una persona de Coddvisor lo revisa.</p></div>';
    if (en.insegura) return tarjeta(cajaV('info', 'escudo', '<p>Nos contó que algo no le dio confianza. No cuenta como falta, el negocio no lo ve y una persona de Coddvisor revisa el caso. Si quiere, escríbanos desde Mi cuenta.</p>'));
    if (en.situacion === 'propuesta') {
      var cel = A.necesitaConfirmarCelular(per), enviado = smsCita && smsCita.pid === p.id;
      var horas = A.horariosLibres(p).map(function (x) { return '<label><input type="radio" name="hora" value="' + h(x) + '"' + (enviado && smsCita.hora === x ? ' checked' : '') + '>' + h(horaTexto(x)) + '</label>'; }).join('');
      return tarjeta(cifra(mayuscula(diaTexto(en.dia))) + '<p class="chico medio">' + h(punto('De ' + horaTexto(en.desde) + ' a ' + horaTexto(en.hasta)) + ' ' + donde) + '</p>' +
        '<form class="bloque" data-form="elegir-hora" data-pid="' + p.id + '">' +
        '<div class="campo"><span class="rotulo-campo" aria-hidden="true">Elija la hora que le acomode</span><fieldset class="pildoras"><legend>Elija la hora que le acomode</legend>' + horas + '</fieldset></div>' +
        '<div class="campo"><label for="caj">¿Necesita un ajuste? <span class="suave">(opcional)</span></label><select class="entrada" id="caj" name="ajuste"><option value="">No, gracias</option>' +
        CITA.ajustes.map(function (x) { return '<option' + (enviado && smsCita.ajuste === x ? ' selected' : '') + '>' + h(x) + '</option>'; }).join('') + '</select><p class="chico suave">El negocio le responde antes de la cita.</p></div>' +
        (cel ? '<div class="campo"><span class="rotulo-campo">Su celular, una sola vez</span><p class="chico medio">Es su primera entrevista: confirmamos su celular con un SMS. Así la cita queda a su nombre.</p>' +
          (enviado
            ? '<p class="chico medio">Le enviamos un SMS al ' + h(smsCita.celular) + '. En el prototipo, el código es ' + h(CITA.codigoDePrueba) + '.</p><label for="csms">Código del SMS</label><input class="entrada" id="csms" name="codigo" type="text" inputmode="numeric" maxlength="4" autocomplete="one-time-code" required>'
            : '<label for="ccel">Su celular</label><input class="entrada" id="ccel" name="celular" type="tel" inputmode="tel" maxlength="9" value="' + h(per.celular || '') + '"><div>' + boton('btn btn-3 btn-chico', 'enviar-sms', 'Enviarme el código') + '</div>') + '</div>' : '') +
        cajaV('info', 'reloj', '<p>' + h(textoReservado(en)) + '</p>') +
        '<div class="aviso-s error" data-error hidden></div><div><button class="btn btn-1" type="submit">Aceptar esta hora</button></div></form>' + segura);
    }
    if (en.situacion === 'aceptada') {
      var aTiempo = A.horasParaLaCita(en) >= A.horasSinCosto(en), quedan = CITA.emergenciasSinCosto - A.emergenciasUsadas(per);
      return tarjeta(cifra(mayuscula(cuandoCita(en))) + lugar +
        (en.ajuste ? '<p class="chico medio">' + h('Pidió «' + en.ajuste + '». ' + (en.ajusteRespuesta ? 'El negocio respondió: ' + en.ajusteRespuesta + '.' : 'El negocio todavía no responde.')) + '</p>' : '') +
        '<div class="campo"><span class="rotulo-campo">Su código de llegada</span>' + cifra(en.codigo) + '<p class="chico suave">Dígalo al llegar. Si no está quien le citó, déjeselo a quien le reciba.</p></div>' +
        (en.confirmada ? estadoV('ok', 'checkCirculo', 'Confirmó que va. El negocio ya lo sabe.')
          : dia === hoy ? '<p>Hoy es su entrevista. ¿Va?</p>' + boton('btn btn-1 btn-ancho', 'confirmar-cita', 'Confirmar que voy') + boton('btn btn-3 btn-ancho', 'cancelar-cita', 'No puedo ir') : '') +
        (hoy >= dia && hoy <= dia + 1 ? '<div>' + boton('btn btn-2', 'ya-llegue', ic('pin') + 'Ya llegué: avisar con mi código') + '</div>' : '') +
        (A.citaYaPaso(en) && hoy <= dia + 1 ? '<div>' + boton('enlace chico', 'no-me-recibieron', h(CITA.noMeRecibieron.boton)) + '</div>' : '') +
        (hoy <= dia ? '<p class="chico suave">' + (aTiempo ? h(textoReservado(en)) : 'Ya pasó el plazo para cancelar sin costo. ' + (quedan > 0 ? 'Le ' + (quedan === 1 ? 'queda 1 emergencia' : 'quedan ' + quedan + ' emergencias') + ' este año: si cancela ahora, no le cuenta.' : 'Si cancela ahora, cuenta como la mitad de no ir.')) + '</p>' +
          (dia !== hoy || en.confirmada ? '<div>' + boton('enlace chico', 'cancelar-cita', 'Cancelar la cita') + '</div>' : '') : '') + segura);
    }
    if (en.situacion === 'cancelada' || en.situacion === 'cancelada_tarde') return tarjeta('<p>Usted canceló la cita' + (en.situacion === 'cancelada_tarde' ? ' tarde: cuenta como la mitad de no ir.' : ', sin costo.') + ' Si el negocio le propone otros horarios, los verá aquí.</p>');
    if (en.situacion === 'no_recibida') return tarjeta('<p class="chico suave">' + h(mayuscula(cuandoCita(en))) + '</p><p>' + h(CITA.noMeRecibieron.paraLaPersona) + '</p>');
    if (en.situacion === 'cancelada_negocio' || en.situacion === 'cancelada_tarde_negocio') return tarjeta('<p>' + h(en.alResponder ? D.mensajes.citaCanceladaAlResponder : 'El negocio canceló la cita. A usted no le cuenta. Si le propone otros horarios, los verá aquí.') + '</p>');
    if (en.situacion === 'llego') return tarjeta(estadoV('ok', 'checkCirculo', 'Llegó a su entrevista') + '<p class="chico medio">' + h(mayuscula(cuandoCita(en))) + '. Ahora el negocio decide y se lo dirá por aquí.</p>');
    if (en.situacion === 'no_llego') {
      var asis = A.asistenciaDePersona(per.id);
      var cons = en.disputa ? '<p>Pidió que una persona de Coddvisor lo revise. Mientras tanto, no cuenta.</p>'
        : en.consecuencia === 'aviso' ? cajaV('', 'info', '<p>' + h(rellenar(CITA.primerPlanton, { meses: CITA.asistencia.reincidenciaMeses })) + '</p>' + (per.vioReglaPlanton ? '' : '<div><button class="btn btn-2 btn-chico" type="button" data-accion="entendi-planton">Entendido</button></div>'))
        : en.consecuencia === 'senal' ? '<p>Es la segunda vez en ' + CITA.asistencia.reincidenciaMeses + ' meses. Los negocios a los que postula ven que ' + (asis.alcanza ? 'fue a ' + asis.x + ' de sus últimas ' + asis.n + ' entrevistas' : 'todavía tiene pocas entrevistas') + '. Cada entrevista a la que va reemplaza a la más antigua.</p>'
        : '<p>Es la tercera vez en ' + CITA.asistencia.reincidenciaMeses + ' meses. Una persona de Coddvisor revisa el caso antes de decidir nada.</p>';
      var puedeDisputar = !en.disputa && hoy - en.marcada <= CITA.horasParaDisputar / 24;
      return tarjeta('<p class="chico suave">' + h(mayuscula(cuandoCita(en))) + '</p>' + cons +
        (puedeDisputar ? '<div>' + boton('btn btn-3 btn-chico', 'disputar-planton', 'Sí fui: pedir que lo revisen') + '</div><p class="chico suave">Tiene ' + CITA.horasParaDisputar + ' horas desde que el negocio lo marcó.</p>' : '') + (en.disputa ? '' : segura));
    }
    return '';
  }
  function vistaPostulacion(id) {
    var s = sesion();
    var p = A.postulacion(id);
    if (!p || !s.postulante || p.postulanteId !== s.postulante.id) { ir('/mis-postulaciones'); return ''; }
    p = leida(p);
    var a = A.aviso(p.avisoId), e = A.empresa(a.empresaId), terminada = A.TERMINADAS.indexOf(p.etapa) !== -1;
    // Desde la mañana del primer día, o si no salió como se esperaba, el primer día va antes que «Usted quedó»: es lo
    // que hay que hacer de pie en la puerta del negocio. La oferta de un puesto va arriba: es lo que hay que responder.
    var pd = primerDiaV(p) || { html: '', despues: '' }, quedo = quedoV(p);
    var pdArriba = A.primerDiaEnCurso(p) && (A.ahoraEnMinutos() >= A.momentoManana(p) || !A.esperaLlegada(p));
    // Con una oferta del puesto por responder, la postulación no se lee como cerrada: no van «Esta postulación se
    // cerró», la lista de reserva ni los avisos parecidos, que dirían lo contrario de la oferta.
    var o = A.ofertaDe(p), conOferta = !!o && o.estado === 'espera' && A.ahoraEnMinutos() < o.hasta;
    var cerrada = !conOferta && !terminada && ['descartado', 'sin_respuesta', 'reserva', 'sin_decision'].indexOf(p.etapa) !== -1;
    // Con el trabajo ya terminado, «Dónde es» sobra: su «antes de ir» ya no tiene a dónde ir.
    var r = p.etapa === 'contratado' && A.relacionDe(p), termino = !!r && r.estado !== 'activa';
    var parecidos = cerrada ? avisosParecidos(a, E().postulaciones.filter(function (x) { return x.postulanteId === p.postulanteId; }).map(function (x) { return x.avisoId; }), true) : '';
    var html = '<div class="vitrina"><div class="pagina">' +
      '<div class="enc"><a class="volver" href="#/mis-postulaciones">' + ic('izq', 'ic-16') + h(s.papel === 'empresa' ? VLA.enCurso : MP.titulo) + '</a>' +
      '<div><h1>' + h(a.titulo) + '</h1><p class="enc__bajada"><a class="enlace" href="#/aviso/' + a.id + '">' + h(e.nombre) + '</a>, ' + h(etiquetaDistrito(lugarDe(a).distrito)) + '. ' + estadoDeEtapa(p) + '</p></div></div>' +
      '<div class="dos-col"><div class="bloque">' + (pdArriba ? pd.html + quedo : quedo + pd.html) + ofertaV(p) + citaV(p) + (conOferta ? '' : (terminada ? terminadaV(p, a, s) : caminoV(p, e, !!parecidos)) + reservaV(p, e)) + chatV(p, e) + opinionV(p, e) + (termino || terminada ? '' : dondeEsV(p, a, e, s)) + '</div>' +
      '<aside class="pegado">' + elAvisoV(a, e, p) + enviadoV(p) +
      (ABIERTAS.indexOf(p.etapa) !== -1 ? '<button class="enlace enlace-peligro" type="button" data-accion="retirar" data-pid="' + p.id + '">' + h(UP.retirar) + '</button>'
        : terminada && !p.quitada ? '<button class="enlace enlace-peligro" type="button" data-accion="quitar-postulacion" data-pid="' + p.id + '">' + h(UP.termino.quitar) + '</button>' : '') + '</aside></div>' +
      (parecidos || pd.despues) + '</div></div>';
    return { sinMarco: true, html: html, montar: montarPostulacion };
  }
  // Al abrir, la conversación muestra el último mensaje.
  function montarPostulacion() {
    montarVitrina();
    var m = document.getElementById('msgs');
    if (m) m.scrollTop = m.scrollHeight;
  }

  // ---------- Datos del negocio ----------
  var LARGO_FRASE_NEGOCIO = 160;
  function nombreDelRubro(d) { return d.rubro === D.rubroOtro && d.rubroTexto ? d.rubroTexto : d.rubro; }
  // La ficha del negocio como la ven los postulantes, con lo que va escribiendo.
  function fichaNegocio(d, e) {
    // Con RUC de persona sale solo la etiqueta, y sin cifra no se dice nada (RF-TAL-65, 30-dic-2026).
    var c = e ? A.cifraDeRespuesta(e.id) : null, persona = !!(d.verificacion && d.verificacion.ruc && A.esRucDePersona(d.verificacion.ruc));
    var o = e ? A.resumenDeOpiniones(e.id) : { suficientes: false, lineas: [] };
    var local = d.tipoLocal ? A.tipoDeLocal(d.tipoLocal).texto : '';
    var datos = [d.desde ? 'Desde ' + d.desde : '', d.tamano || '', local].filter(Boolean);
    return '<div class="aviso-cabeza">' + avatar(d.nombre || '?', true) + '<div style="flex:1;min-width:0"><h3 style="margin:0;font-size:var(--tamano-subtitulo)">' + h(d.nombre || 'El nombre de su negocio') + '</h3>' +
      '<p class="nota" style="margin:0">' + h(nombreDelRubro(d) || 'Su rubro') + ', ' + icono('pin') + h(d.distrito || 'su distrito') + '</p></div></div>' +
      '<div class="fila" style="margin:var(--espacio-3) 0">' + insignia({ verificacion: d.verificacion }) +
      etiquetaRapido(c) + (c && !persona ? '<span class="respuesta">' + icono('rayo') + 'Responde al ' + c.porcentaje + '%' + (c.dias ? ' en ' + c.dias + (c.dias === 1 ? ' día' : ' días') : '') + '</span>' : '') + '</div>' +
      '<p style="margin:0">' + h(d.descripcion || 'Aquí va la frase que cuenta cómo es su negocio.') + '</p>' +
      (datos.length ? '<div class="fila" style="margin-top:var(--espacio-3)">' + datos.map(function (x) { return '<span class="etiqueta">' + h(x) + '</span>'; }).join('') + '</div>' : '') +
      (o.suficientes && o.lineas[0] ? '<p class="nota" style="margin:var(--espacio-3) 0 0">' + icono('check') + o.lineas[0].positivas + ' de ' + o.lineas[0].de + ' ' + h(o.lineas[0].texto) + '</p>' : '');
  }
  // Mientras verifica: la confirmación del celular, y si está registrando un RUC encima de una
  // verificación sin RUC. Viven en la pantalla, no en el almacén, hasta que se guarda.
  // El celular se confirma con un WhatsApp que envía el dueño; sin WhatsApp, con un SMS (1-dic-2026).
  var verifCel = null; // { celular, codigo, por: 'whatsapp' | 'sms', vence, intentos, enviadoEn, confirmado }
  var registrandoRuc = false;
  var cambiandoCelular = false; // un negocio ya verificado cambia su celular o su correo de contacto
  // La zona que se sortea mientras escribe el punto: se guarda con el negocio al enviar, para
  // que lo que vio en la vista previa sea lo que queda.
  var zonaEnCurso = null; // { lat, lng, zona }
  function pideVerificar(e) { return registrandoRuc || !e || !(A.verificada(e) || A.enRevision(e)); }
  function datosDelNegocio(f, e) {
    var camino = valores(f, 'camino')[0];
    // La ficha muestra la insignia que tendría una vez verificado por el camino elegido.
    var v = e && !pideVerificar(e) ? e.verificacion : camino ? { estado: 'verificada', camino: camino } : null;
    return { nombre: f.nombre.value.trim(), rubro: f.rubro.value, rubroTexto: f.rubroOtro ? f.rubroOtro.value.trim() : '', distrito: f.distrito.value, descripcion: f.descripcion.value.trim(),
      desde: f.desde.value.replace(/\D/g, ''), tamano: f.tamano.value, tipoLocal: valores(f, 'tipoLocal')[0] || '', verificacion: v };
  }
  function estadoRuc(r) {
    if (!r) return '';
    if (r.length < D.pais.digitosRuc) return '<span class="nota">Faltan ' + (D.pais.digitosRuc - r.length) + ' dígitos.</span>';
    var c = A.consultarRuc(r);
    if (!c) return '<span class="etiqueta etiqueta-error">Ese RUC no es válido</span>';
    var publica = c.estado === D.verificacion.estadoQuePublica && c.condicion === D.verificacion.condicionQuePublica;
    return '<span class="etiqueta ' + (publica ? 'etiqueta-correcta' : 'etiqueta-error') + '">' + (publica ? icono('check') : '') + 'SUNAT: ' + h(c.estado.toLowerCase()) + ' y ' + h(c.condicion.toLowerCase()) + '</span>' +
      (c.razon ? '<p class="nota" style="margin:var(--espacio-1) 0 0">' + h(c.razon) + '</p>'
        : c.enPadron && A.esRucDePersona(c.ruc) ? '<p class="nota" style="margin:var(--espacio-1) 0 0">RUC de persona natural. Quienes postulan no ven el número, porque lleva su DNI dentro, y no comparamos su nombre con SUNAT.</p>'
        : '<p class="nota" style="margin:var(--espacio-1) 0 0">No está en el padrón de prueba: el prototipo lo toma como activo y habido.</p>') +
      (!publica ? '<p class="nota" style="margin:var(--espacio-1) 0 0">Con este RUC no se puede publicar.</p>' : '');
  }
  // El correo de la cuenta de Google sirve de correo de contacto: es solo un segundo canal, no se confirma.
  function correoDeLaCuenta() { var c = sesion().cuenta; return c && c.metodo === 'google' ? String(c.contacto || '').toLowerCase() : ''; }
  // Se perdona el formato (EX-13): espacios, guiones y el prefijo del país, si lo pega desde sus contactos.
  function celularLimpio(v) {
    var t = String(v || '').trim(), d = t.replace(/\D/g, ''), pre = D.pais.prefijoTelefono;
    // Con «+», el prefijo se quita aunque el número esté a medio escribir.
    if (t.charAt(0) === '+' && d.indexOf(pre) === 0) return d.slice(pre.length);
    return d.length === D.pais.digitosCelular + pre.length && d.indexOf(pre) === 0 ? d.slice(pre.length) : d;
  }
  // Un celular ya confirmado por este negocio (por ejemplo, al registrar su RUC encima de una
  // verificación sin RUC) no se vuelve a confirmar, y conserva por dónde se confirmó.
  function verificacionGuardada() { var e = sesion().empresa; return e && e.verificacion; }
  function celularYaConfirmado(cel) {
    var v = verificacionGuardada();
    return !!(v && v.celularConfirmado && v.celular === cel);
  }
  // Por dónde quedó confirmado este celular: en esta pantalla o en la verificación guardada.
  function medioDelCelular(cel) {
    if (verifCel && verifCel.celular === cel && verifCel.confirmado) return verifCel.por;
    var v = verificacionGuardada();
    return v && v.celular === cel && v.celularPor ? v.celularPor : 'whatsapp';
  }
  // El celular con que abre el formulario: el que está confirmando, o el ya guardado.
  function celularInicial() {
    if (verifCel) return verifCel.celular;
    var v = verificacionGuardada();
    return v && v.celular ? v.celular : '';
  }
  function correoInicial() { var v = verificacionGuardada(); return v && v.correo ? v.correo : correoDeLaCuenta(); }
  // ¿Este celular espera la llamada del equipo? Pedida en esta pantalla, o ya guardada.
  function llamadaPendiente(cel) {
    if (verifCel) return verifCel.celular === cel && verifCel.por === 'equipo';
    var v = verificacionGuardada();
    return !!(v && v.celular === cel && v.celularPor === 'equipo' && !v.celularConfirmado);
  }
  var MEDIOS_DEL_CELULAR = { whatsapp: ' por WhatsApp', sms: ' por SMS', equipo: ' por una persona de Coddvisor' };
  function celularConfirmadoPara(cel) {
    return !!cel && (celularYaConfirmado(cel) || !!(verifCel && verifCel.confirmado && verifCel.celular === cel));
  }
  function codigoAlAzar() { var azar = new Uint32Array(1); (window.crypto || window.msCrypto).getRandomValues(azar); return String(100000 + azar[0] % 900000); }
  // El mensaje ya escrito que abre su WhatsApp. Lleva solo el código de esta sesión: nunca el RUC,
  // porque un RUC 10 lleva el DNI dentro.
  function mensajeWhatsappConCodigo(codigo) {
    return D.verificacion.whatsapp.mensaje.split('{codigo}').map(h).join('<span class="codigo-prueba">' + h(codigo) + '</span>');
  }
  function estadoCelular(valor) {
    var cel = celularLimpio(valor), n = D.pais.digitosCelular;
    if (!cel) return '';
    if (cel.length < n) return '<span class="nota">' + (n - cel.length === 1 ? 'Falta 1 dígito.' : 'Faltan ' + (n - cel.length) + ' dígitos.') + '</span>';
    if (cel.length > n) return '<span class="nota">' + (cel.length - n === 1 ? 'Sobra 1 dígito' : 'Sobran ' + (cel.length - n) + ' dígitos') + ': el celular tiene ' + n + '.</span>';
    if (celularConfirmadoPara(cel)) return '<span class="etiqueta etiqueta-correcta">' + icono('check') + 'Celular confirmado' + (MEDIOS_DEL_CELULAR[medioDelCelular(cel)] || '') + '</span>';
    var sinWhatsapp = '<button class="boton-texto" type="button" data-accion="celular-sms">No tengo WhatsApp</button>';
    if (llamadaPendiente(cel)) {
      return '<div class="caja-aviso atencion" role="status"><span aria-hidden="true">👤</span><div><p>Una persona de Coddvisor lo llamará al ' + h(celularBonito(cel)) + ' para confirmarlo. Guarde sus datos: ' + (cambiandoCelular ? 'el celular nuevo queda sin confirmar' : 'su negocio queda en revisión') + ' hasta esa llamada.</p>' +
        '<p class="nota" style="margin:0">¿Prefiere intentarlo otra vez? <button class="boton-texto" type="button" data-accion="celular-whatsapp">Confirmar por WhatsApp</button> <button class="boton-texto" type="button" data-accion="celular-sms">Enviarme un SMS</button></p></div></div>';
    }
    if (!verifCel || verifCel.celular !== cel) {
      return '<div class="fila"><button class="boton-2" type="button" data-accion="celular-whatsapp">Confirmar por WhatsApp</button>' + sinWhatsapp + '</div>';
    }
    if (verifCel.por === 'whatsapp') {
      return '<div class="caja-aviso info" role="status"><span aria-hidden="true">💬</span><div><p>Le abrimos su WhatsApp con este mensaje ya escrito para Coddvisor, al ' + h(D.verificacion.whatsapp.numeroCoddvisor) + ':</p>' +
        '<p class="mensaje-listo">' + mensajeWhatsappConCodigo(verifCel.codigo) + '</p>' +
        '<p>Envíelo sin cambiarlo desde el celular ' + h(celularBonito(cel)) + '. Apenas llegue, aquí aparece «Celular confirmado»: no tiene que escribir nada más.</p>' +
        (verifCel.otroNumero ? '<p class="error-campo" role="alert"><strong>Su mensaje llegó desde otro celular.</strong> Envíelo desde el ' + h(celularBonito(cel)) + ', o corrija el número arriba.</p>' : '') +
        '<div class="fila"><button class="boton-2" type="button" data-accion="celular-whatsapp">Abrir WhatsApp otra vez</button></div>' +
        '<p class="nota" style="margin:var(--espacio-2) 0 0">Si no se abre, escriba ese mismo mensaje al ' + h(D.verificacion.whatsapp.numeroCoddvisor) + '. Enviarlo no le cuesta nada. ' + sinWhatsapp + '</p>' +
        '<div class="fila separado-chico"><button class="boton-3" type="button" data-accion="whatsapp-llega">Prototipo: enviar el mensaje</button>' +
        '<button class="boton-texto" type="button" data-accion="whatsapp-otro">Prototipo: llega desde otro número</button></div></div></div>';
    }
    return '<div class="caja-aviso info" role="status"><span aria-hidden="true">✉</span><div><p>Le enviamos un SMS al ' + h(celularBonito(cel)) + ' con un código. Vale ' + P.minutosCodigoSms + ' minutos y sirve una sola vez. En el prototipo, su código es <span class="codigo-prueba">' + h(verifCel.codigo) + '</span>.</p>' +
      '<div class="fila"><input id="ecelcod" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" aria-label="Código de 6 dígitos del SMS" placeholder="Código" style="max-width:10rem">' +
      '<button class="boton-2" type="button" data-accion="confirmar-sms">Confirmar</button></div>' +
      '<p class="nota" style="margin:var(--espacio-2) 0 0">¿No le llegó? <button class="boton-texto" type="button" data-accion="celular-sms">Enviarme otro código</button>' +
      ' ¿Tampoco llega? <button class="boton-texto" type="button" data-accion="celular-equipo">Que me llame una persona de Coddvisor</button></p></div></div>';
  }
  // Qué le falta al celular, dicho según el paso en que está: sin nombrar botones que ya no se ven.
  function faltaDelCelular(cel) {
    if (!verifCel || verifCel.celular !== cel) return 'Confirme el celular con el botón «Confirmar por WhatsApp». Si no tiene WhatsApp, toque «No tengo WhatsApp» y le enviamos un SMS.';
    if (verifCel.por === 'whatsapp') return verifCel.otroNumero ? 'Su mensaje de WhatsApp llegó desde otro celular. Envíelo desde el ' + celularBonito(cel) + ', o corrija el número.' : 'Falta enviar el mensaje de WhatsApp que le abrimos. Si no lo ve, toque «Abrir WhatsApp otra vez».';
    return 'Escriba el código que le llegó por SMS y toque «Confirmar».';
  }
  // El recuadro se redibuja solo cuando cambia el celular: si no, se borraría el código que la persona escribe.
  var celularPintado = '';
  function pintarCelular() {
    var el = document.getElementById('celular-estado'), c = document.getElementById('ecel');
    if (el && c) { el.innerHTML = estadoCelular(c.value); celularPintado = celularLimpio(c.value); }
  }
  function celularDelCampo() {
    var campo = document.getElementById('ecel'), cel = celularLimpio(campo && campo.value);
    if (cel.length === D.pais.digitosCelular) return cel;
    if (campo) { campo.setCustomValidity('Escriba el celular del negocio, de ' + D.pais.digitosCelular + ' dígitos.'); campo.reportValidity(); campo.setCustomValidity(''); }
    return '';
  }
  // Lo que vive en la pantalla mientras se verifica es de quien está entrando: no pasa a otra cuenta.
  function olvidarLoDeLaPantalla() { verifCel = null; registrandoRuc = false; cambiandoCelular = false; zonaEnCurso = null; }
  function ocultarErrorDelNegocio() { var aviso = document.querySelector('form[data-form="empresa"] [data-error]'); if (aviso) aviso.hidden = true; }
  // ---- El mapa del local ----
  // Un dibujo de la zona: un círculo sobre una cuadrícula de calles. No es un mapa de verdad
  // (el prototipo no llama a ningún servicio de mapas); el mapa real se abre en Google Maps
  // con el enlace que va al lado. «local» solo se pasa en la vista del dueño: es dónde cae su
  // local dentro del círculo, en metros hacia el este (dx) y hacia el norte (dy).
  function pinMapa(x, y, clase) {
    return '<g class="mapa-pin ' + (clase || '') + '" transform="translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')"><path d="M0 0c-6-8-9-12-9-17a9 9 0 0 1 18 0c0 5-3 9-9 17z"/><circle cy="-17" r="3.2"/></g>';
  }
  function mapaZona(o) {
    var W = 320, H = 200, cx = W / 2, cy = H / 2, r = 78, px = r / o.radio, calles = '';
    for (var i = -3; i <= 3; i++) calles += '<line x1="' + (cx + i * 52) + '" y1="0" x2="' + (cx + i * 52 + 18) + '" y2="' + H + '"/>';
    for (var j = -2; j <= 2; j++) calles += '<line x1="0" y1="' + (cy + j * 46) + '" x2="' + W + '" y2="' + (cy + j * 46 - 10) + '"/>';
    var figura = o.exacto
      ? pinMapa(cx, cy + 8, 'exacto')
      : '<circle class="mapa-zona" cx="' + cx + '" cy="' + cy + '" r="' + r + '"/>' + (o.local ? pinMapa(cx + o.local.dx * px, cy - o.local.dy * px, 'propio') : '');
    var barra = o.exacto ? '' : '<g class="mapa-escala"><line x1="16" y1="' + (H - 16) + '" x2="' + (16 + 100 * px).toFixed(1) + '" y2="' + (H - 16) + '"/><text x="' + (22 + 100 * px).toFixed(1) + '" y="' + (H - 12) + '">100 m</text></g>';
    return '<svg class="mapa" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + h(o.etiqueta) + '"><rect class="mapa-fondo" width="' + W + '" height="' + H + '" rx="12"/><g class="mapa-calles">' + calles + '</g>' + figura + barra + '</svg>';
  }
  function enlaceZona(z) { return 'https://www.google.com/maps/@?api=1&map_action=map&center=' + z.lat.toFixed(5) + '%2C' + z.lng.toFixed(5) + '&zoom=' + (z.radio >= 600 ? 15 : 16); }
  function enlacePunto(u) { return 'https://www.google.com/maps/search/?api=1&query=' + u.lat.toFixed(6) + '%2C' + u.lng.toFixed(6); }
  // Lo que se entiende del punto que el dueño escribió: el punto, o por qué no sirve.
  function leerPuntoDelFormulario(f) {
    var t = f.ubicacion ? f.ubicacion.value.trim() : '';
    if (!t) return { vacio: true };
    var r = A.leerUbicacion(t);
    if (!r.ok) {
      return { error: { corto: 'Ese enlace corto no dice dónde está el local sin abrirlo. Abra el enlace en el navegador y copie la dirección larga, o pegue las dos coordenadas.', ilegible: 'No encontramos un punto ahí. Pegue el enlace largo de Google Maps o las coordenadas, por ejemplo -11.9684, -77.0716.', fuera: 'Ese punto no está en el Perú.' }[r.motivo] };
    }
    if (f.distrito.value && !A.puntoCuadraConDistrito(r, f.distrito.value)) return { error: 'Ese punto queda lejos de ' + f.distrito.value + '. Revise el distrito o el punto.' };
    return { punto: { lat: r.lat, lng: r.lng } };
  }
  function vistaMapaNegocio(f, e) {
    var l = leerPuntoDelFormulario(f), tipo = valores(f, 'tipoLocal')[0] || 'calle';
    if (l.vacio) { zonaEnCurso = null; return { estado: '', mapa: '<p class="nota" style="margin:0">Si deja la ubicación, quien mira sus avisos ve una zona del mapa, nunca su puerta. Es opcional.</p>' }; }
    if (l.error) { zonaEnCurso = null; return { estado: '<span class="etiqueta etiqueta-error">' + h(l.error) + '</span>', mapa: '' }; }
    var previa = zonaEnCurso || (e && e.cambioDeLocal ? e.cambioDeLocal.ubicacion : e && e.ubicacion) || null;
    var z = A.sortearZona(l.punto, tipo, previa);
    zonaEnCurso = { lat: l.punto.lat, lng: l.punto.lng, zona: z };
    var m = A.metrosEntre(l.punto, z);
    var dx = (l.punto.lng - z.lng) * 111320 * Math.cos(z.lat * Math.PI / 180), dy = (l.punto.lat - z.lat) * 111320;
    return {
      estado: '<span class="etiqueta etiqueta-correcta">' + icono('check') + 'Punto encontrado</span>',
      mapa: '<p class="ojo">La zona que ve el público</p>' + mapaZona({ radio: z.radio, local: { dx: dx, dy: dy }, etiqueta: 'Zona de ' + z.radio + ' metros con su local adentro, a ' + Math.round(m) + ' metros del centro' }) +
        '<p class="nota" style="margin:var(--espacio-2) 0 0">El círculo es de ' + z.radio + ' m. El pin de color es su local: solo usted lo ve, y queda dentro pero no en el centro. El punto exacto lo ve quien usted invite a una entrevista.</p>' +
        '<p style="margin:var(--espacio-2) 0 0"><a class="boton-3" target="_blank" rel="noopener" href="' + enlaceZona(z) + '">' + icono('pin') + 'Ver la zona en Google Maps</a></p>',
    };
  }
  function actualizarVistaNegocio(f) {
    var s = sesion();
    var d = datosDelNegocio(f, s.empresa);
    var poner = function (id, html) { var el = document.getElementById(id); if (el) el.innerHTML = html; };
    poner('negocio-ficha', fichaNegocio(d, s.empresa));
    poner('negocio-avatar', avatar(d.nombre || '?', true));
    poner('negocio-largo', String(LARGO_FRASE_NEGOCIO - d.descripcion.length));
    var otro = document.getElementById('rubro-otro'); if (otro) otro.hidden = d.rubro !== D.rubroOtro;
    var casa = document.getElementById('local-cuidado'); if (casa) casa.hidden = !(d.tipoLocal && A.tipoDeLocal(d.tipoLocal).cuidado);
    var vm = vistaMapaNegocio(f, s.empresa);
    poner('ubic-estado', vm.estado); poner('negocio-mapa', vm.mapa);
    // Si cambia el celular, la confirmación en curso ya no vale.
    var cel = f.celular ? celularLimpio(f.celular.value) : '';
    if (verifCel && verifCel.celular !== cel) verifCel = null;
    if (f.celular && cel !== celularPintado) pintarCelular();
    if (!f.nombreTitular) return;
    var camino = valores(f, 'camino')[0];
    Array.prototype.forEach.call(f.querySelectorAll('[data-camino]'), function (el) { el.hidden = el.getAttribute('data-camino') !== camino; });
    var comun = document.getElementById('verif-comun');
    if (comun) comun.hidden = !camino;
    poner('titular-rotulo', camino === 'sinRuc' ? 'Nombres y apellidos del dueño' : 'Sus nombres y apellidos');
    if (f.ruc) poner('ruc-estado', estadoRuc(f.ruc.value.replace(/\D/g, '')));
    var cargo = cargoElegido(f), cotro = document.getElementById('cargo-otro'); if (cotro) cotro.hidden = !(cargo && cargo.otro);
  }
  function cargoElegido(f) {
    if (!f.cargo) return null;
    return D.verificacion.cargos.filter(function (c) { return c.clave === f.cargo.value; })[0] || null;
  }
  // Los dos caminos para comprobar que el negocio es real.
  function seccionVerificar(e) {
    var camino = registrandoRuc ? 'ruc' : '';
    var caminos = registrandoRuc ? D.verificacion.caminos.filter(function (c) { return c.clave === 'ruc'; }) : D.verificacion.caminos;
    return '<p class="ayuda">Solo publican negocios que comprobamos: así quien postula sabe que el trabajo es real, y usted sabe que quien le escribe también.</p>' +
      '<div class="campo"><span class="rotulo">¿Su negocio tiene RUC?</span><div class="caminos">' + caminos.map(function (c) {
        return '<label class="camino"><input type="radio" name="camino" value="' + c.clave + '"' + (c.clave === camino ? ' checked' : '') + '><span><strong>' + h(c.texto) + '</strong><span class="nota">' + h(c.nota) + '</span></span></label>';
      }).join('') + '</div></div>' +
      '<div data-camino="ruc"' + (camino === 'ruc' ? '' : ' hidden') + '><div class="campos-dos"><div class="campo"><label for="eruc">RUC</label><input id="eruc" name="ruc" type="text" inputmode="numeric" maxlength="11" placeholder="20123456789"><div id="ruc-estado" class="separado-chico"></div></div>' +
      '<div class="campo"><label for="ecargo">Su cargo en el negocio</label><select id="ecargo" name="cargo">' + D.verificacion.cargos.map(function (c) { return '<option value="' + c.clave + '">' + h(c.texto) + '</option>'; }).join('') + '</select>' +
      '<p class="nota" style="margin:var(--espacio-1) 0 0">Si no firma por el negocio, una persona de Coddvisor confirma con el titular que usted puede publicar.</p></div></div>' +
      '<div class="campo" id="cargo-otro" hidden><label for="ecargootro">¿Cuál es su cargo?</label><input id="ecargootro" name="cargoOtro" type="text" maxlength="60" placeholder="Por ejemplo: jefa de tienda"><p class="nota" style="margin:var(--espacio-1) 0 0">Lo anotamos para sumarlo a la lista si lo piden otros negocios. Mientras tanto, una persona de Coddvisor revisa su caso.</p></div>' +
      '<details class="nota"><summary>RUC de prueba del prototipo</summary><ul>' + D.padronDePrueba.map(function (x) {
        return '<li><span class="cifra">' + x.ruc + '</span>: ' + h(x.estado.toLowerCase()) + ' y ' + h(x.condicion.toLowerCase()) + (A.esRucDePersona(x.ruc) ? ', de persona natural' : '') + '</li>';
      }).join('') + '</ul></details></div>' +
      '<div data-camino="sinRuc" hidden><div class="caja-aviso info"><span aria-hidden="true">👤</span><p>Sin RUC, una persona de Coddvisor revisa los datos del dueño y la dirección del local antes de que publique. Mientras tanto puede preparar su primer aviso. La dirección del local es obligatoria.</p></div></div>' +
      '<div id="verif-comun"' + (camino ? '' : ' hidden') + '><div class="campos-dos">' +
      '<div class="campo ancho-total"><label for="enom" id="titular-rotulo">Sus nombres y apellidos</label><input id="enom" name="nombreTitular" type="text" autocomplete="name"></div></div>' +
      camposDeContacto() +
      '<label class="check"><input type="checkbox" name="consiento"> ' + h(D.verificacion.consentimiento) + '</label>' +
      '<p class="nota" style="margin:0">Nunca le pediremos su Clave SOL.' + (registrandoRuc ? ' <button class="boton-texto" type="button" data-accion="cancelar-ruc">Ahora no</button>' : '') + '</p></div>';
  }
  // El celular, que se confirma, y el correo, que es solo un segundo contacto.
  function camposDeContacto() {
    celularPintado = celularInicial();
    return '<div class="campo"><label for="ecel">Celular del negocio</label><input id="ecel" name="celular" type="tel" inputmode="tel" autocomplete="tel-national" placeholder="987 654 321" value="' + h(celularBonito(celularInicial())) + '">' +
      '<div id="celular-estado" class="separado-chico">' + estadoCelular(celularInicial()) + '</div>' +
      '<p class="nota" style="margin:var(--espacio-1) 0 0">Lo confirmamos con un WhatsApp que usted envía, sin costo. Quienes postulan no lo ven.</p></div>' +
      '<div class="campo"><label for="ecor">Correo de contacto</label><input id="ecor" name="correo" type="email" autocomplete="email" placeholder="nombre@correo.com" value="' + h(correoInicial()) + '">' +
      '<p class="nota" style="margin:var(--espacio-1) 0 0">Un segundo contacto, por si el celular falla. No hace falta confirmarlo.</p></div>';
  }
  // Lo que se ve de la verificación ya hecha, o el cambio del contacto si lo abrió.
  function seccionVerificacionGuardada(e) {
    if (cambiandoCelular) return seccionCambiarContacto();
    return bloqueVerificacion(e) + queRevisamos(e, true) + bloquePruebas(e) +
      (A.verificada(e) && !A.conRuc(e) && !e.verificacionPendiente ? '<p><button class="boton-texto" type="button" data-accion="registrar-ruc">Ya tengo RUC: registrarlo</button></p>' : '') +
      (A.verificada(e) && !e.verificacionPendiente ? '<p><button class="boton-texto" type="button" data-accion="cambiar-celular">Cambiar el celular o el correo de contacto</button></p>' : '');
  }
  function pintarSeccionVerif() { var el = document.getElementById('seccion-verif'), e = sesion().empresa; if (el && e) { el.innerHTML = seccionVerificacionGuardada(e); celularPintado = celularInicial(); } }
  // Un negocio ya verificado cambia de chip o de correo: el celular nuevo se confirma igual.
  function seccionCambiarContacto() {
    var e = sesion().empresa;
    return '<p class="ayuda">El celular nuevo se confirma igual que la primera vez.' + (e && A.avisosActivosDe(e.id).length ? ' Mientras tanto, sus avisos siguen publicados.' : '') + '</p>' +
      camposDeContacto() + '<p><button class="boton-texto" type="button" data-accion="cancelar-celular">Ahora no</button></p>';
  }
  function rucOculto(ruc) { return ruc ? ruc.slice(0, 2) + '•'.repeat(ruc.length - 5) + ruc.slice(-3) : ''; }

  // Qué ve cada quien y cuándo: la tabla viene de datos.js, igual que la regla que la cumple.
  function tablaQuienVe() {
    var cols = D.quienVe.columnas;
    return '<div class="tabla-ve" role="table" aria-label="Qué ve cada persona y cuándo"><div class="tabla-ve-fila cabeza-ve" role="row"><span role="columnheader">Dato</span>' + cols.map(function (c) { return '<span role="columnheader">' + h(c) + '</span>'; }).join('') + '</div>' +
      D.quienVe.filas.map(function (r) {
        return '<div class="tabla-ve-fila" role="row"><span role="cell">' + h(r.dato) + '</span>' + r.ve.map(function (v) { return '<span role="cell" class="' + (v ? 've-si' : 've-no') + '" aria-label="' + (v ? 'Sí' : 'No') + '">' + (v ? icono('check') : '—') + '</span>'; }).join('') + '</div>';
      }).join('') + '</div><p class="nota" style="margin:var(--espacio-2) 0 0">' + icono('escudo') + h(D.quienVe.soloEquipo) + '</p>';
  }

  // El cambio de local que espera al equipo: qué se pidió, por qué se revisa y qué se muestra mientras tanto.
  function avisoCambioDeLocal(e) {
    var c = e && e.cambioDeLocal;
    if (!c) return '';
    return '<div class="caja-aviso atencion" role="status"><span aria-hidden="true">⏳</span><div><p><strong>Estamos revisando el cambio de su local.</strong> Mientras tanto, sus avisos siguen mostrando ' + h(e.distrito) + ' y el local de antes. Lo revisamos porque su negocio ya está verificado y un local nuevo cambia lo que comprobamos.</p>' +
      '<ul class="lista-check">' + c.motivos.map(function (m) { return '<li>' + icono('check') + h(D.ubicacion.cambioDeLocal.motivos[m]) + '</li>'; }).join('') + '</ul>' +
      '' + notaDelEquipo() + '<div class="fila"><button class="boton-texto" type="button" data-accion="cancelar-cambio-local">Cancelar el cambio</button></div></div></div>';
  }

  function vistaDatosEmpresa() {
    var s = sesion();
    // En pausa sigue siendo del equipo: no registra otro negocio con esta cuenta, y no ve ninguno (R53).
    if (enPausa(s)) { ir('/configuracion'); return ''; }
    // Quien ya tiene su perfil registra su negocio con otro correo: lo lee antes de llenar nada (R53).
    if (s.papel === 'postulante' && s.postulante) return paginaOtroCorreo({ titulo: VLA.registrarTitulo, texto: VLA.registrar, vuelve: VLA.registrarVuelve, papel: 'empresa', volver: '', no: '/',
      nota: rellenar(h(VLA.registrarMismo), { enlace: '<a class="enlace" href="#/configuracion">' + h(VCU.titulo) + '</a>' }) }, s);
    if (s.papel !== 'empresa') { ir('/entrar/empresa'); return ''; }
    var e = s.empresa || { nombre: '', rubro: '', distrito: '', direccion: '', referencia: '', descripcion: '', verificacion: null };
    var nuevo = !s.empresa;
    // Si hay un cambio de local esperando al equipo, el formulario muestra lo que se pidió.
    var v = e.cambioDeLocal ? Object.assign({}, e, e.cambioDeLocal.datos, { ubicacion: e.cambioDeLocal.ubicacion }) : e;
    var verificar = pideVerificar(s.empresa);
    var tipo = v.tipoLocal || 'calle';
    var d = { nombre: e.nombre, rubro: e.rubro, rubroTexto: e.rubroTexto || '', distrito: v.distrito, descripcion: e.descripcion || '', desde: e.desde || '', tamano: e.tamano || '', tipoLocal: nuevo ? '' : tipo, verificacion: verificar ? null : e.verificacion };
    var ultimo = s.empresa ? E().avisos.filter(function (a) { return a.empresaId === e.id && a.estado === 'activo'; })[0] : null;
    zonaEnCurso = null;
    function titulo(icon, texto, extra) { return '<h2 class="titulo-seccion">' + icono(icon) + h(texto) + (extra || '') + '</h2>'; }
    var seccionVerif = verificar ? seccionVerificar(e) : seccionVerificacionGuardada(e);
    var textoPunto = v.ubicacion ? v.ubicacion.lat.toFixed(6) + ', ' + v.ubicacion.lng.toFixed(6) : '';
    var anios = new Date().getFullYear();
    var html = '<div class="rejilla-2 lado-al-final">' +
      '<div class="cabeza aviso-cabeza"><span id="negocio-avatar">' + avatar(e.nombre || '?', true) + '</span><div><h1 style="margin:0">' + (nuevo ? 'Cuéntenos de su negocio' : 'Mi negocio') + '</h1>' +
      '<p class="ayuda" style="margin:0">' + (nuevo ? 'Lo verán quienes postulen. Si su negocio ya usa ' + h(D.productos.erp) + ', esto se llena solo.' : 'Lo que ven quienes postulan. A la derecha, cómo se ve.') + '</p></div></div>' +
      '<form class="cuerpo pila" data-form="empresa" data-vivo="empresa">' +
      '<section class="tarjeta">' + titulo('maletin', 'Su negocio') + '<div class="campos-dos">' +
      '<div class="campo"><label for="en">Nombre del negocio</label><input id="en" name="nombre" type="text" required value="' + h(e.nombre) + '"></div>' +
      '<div class="campo"><label for="er">¿A qué se dedica?</label><select id="er" name="rubro" required><option value="">Elija una opción</option>' + D.rubros.map(function (r) { return '<option' + (e.rubro === r ? ' selected' : '') + '>' + h(r) + '</option>'; }).join('') + '</select></div>' +
      '<div class="campo ancho-total" id="rubro-otro"' + (e.rubro === D.rubroOtro ? '' : ' hidden') + ' style="margin:0"><label for="ero">¿A qué se dedica, entonces?</label><input id="ero" name="rubroOtro" type="text" maxlength="60" placeholder="Por ejemplo: venta de mascotas" value="' + h(e.rubroTexto || '') + '"><p class="nota" style="margin:var(--espacio-1) 0 0">Lo anotamos para sumarlo a la lista si lo piden otros negocios.</p></div>' +
      '<div class="campo"><label for="ea">Desde qué año <span class="nota">(opcional)</span></label><input id="ea" name="desde" type="text" inputmode="numeric" maxlength="4" placeholder="' + (anios - 10) + '" value="' + h(e.desde || '') + '"></div>' +
      '<div class="campo"><label for="et">¿Cuántas personas trabajan? <span class="nota">(opcional)</span></label><select id="et" name="tamano"><option value="">Prefiero no decirlo</option>' + D.tamanos.map(function (t) { return '<option' + (e.tamano === t ? ' selected' : '') + '>' + h(t) + '</option>'; }).join('') + '</select></div>' +
      '<div class="campo ancho-total" style="margin:0"><label for="ec">¿Cuántas personas piensa contratar este año? <span class="nota">(opcional)</span></label><select id="ec" name="contrataciones"><option value="">Prefiero no decirlo</option>' + D.contratacionesAlAnio.map(function (t) { return '<option' + (e.contrataciones === t.texto ? ' selected' : '') + '>' + h(t.texto) + '</option>'; }).join('') + '</select><p class="nota" style="margin:var(--espacio-1) 0 0">Solo lo vemos nosotros. Sirve para sugerirle el plan que le conviene.</p></div>' +
      '<div class="campo ancho-total" style="margin:0"><label for="ex">En una frase, ¿cómo es su negocio? <span class="nota">(opcional)</span></label>' +
      '<textarea id="ex" name="descripcion" maxlength="' + LARGO_FRASE_NEGOCIO + '" rows="2" placeholder="Por ejemplo: panadería de barrio con veinte años en la zona.">' + h(e.descripcion) + '</textarea>' +
      '<p class="nota" style="margin:var(--espacio-1) 0 0;text-align:right">Le quedan <span id="negocio-largo">' + (LARGO_FRASE_NEGOCIO - (e.descripcion || '').length) + '</span> letras</p></div></div></section>' +
      '<section class="tarjeta">' + titulo('pin', 'Su local') + avisoCambioDeLocal(e) +
      '<div class="campo"><span class="rotulo">¿Cómo es su local?</span><div class="caminos">' + D.tiposDeLocal.map(function (t) {
        return '<label class="camino"><input type="radio" name="tipoLocal" value="' + t.clave + '"' + (!nuevo && t.clave === tipo ? ' checked' : nuevo && t.clave === 'calle' ? ' checked' : '') + '><span><strong>' + h(t.texto) + '</strong><span class="nota">' + h(t.nota) + '</span></span></label>';
      }).join('') + '</div></div>' +
      '<div id="local-cuidado"' + (A.tipoDeLocal(tipo).cuidado && !nuevo ? '' : ' hidden') + '><div class="caja-aviso atencion"><span aria-hidden="true">🏠</span><p>Un negocio en una casa se cuida más, por usted y por quien va: la zona del mapa es más amplia y la primera entrevista se hace en un lugar público o por videollamada.</p></div></div>' +
      '<div class="campos-dos">' +
      '<div class="campo"><label for="edir">Dirección</label><input id="edir" name="direccion" type="text" maxlength="120" autocomplete="street-address" placeholder="Av. Los Trigales 245" value="' + h(v.direccion || '') + '"></div>' +
      '<div class="campo"><label for="ed">Distrito o ciudad</label><select id="ed" name="distrito" required><option value="">Elija su distrito o ciudad</option>' + opcionesLugar(v.distrito, false) + '</select></div>' +
      '<div class="campo ancho-total" style="margin:0"><label for="eref">Referencia <span class="nota">(opcional)</span></label><input id="eref" name="referencia" type="text" maxlength="120" placeholder="Frente al parque" value="' + h(v.referencia || '') + '"></div>' +
      '<div class="campo ancho-total" style="margin:0"><label for="eubi">Ubicación en Google Maps <span class="nota">(opcional)</span></label><input id="eubi" name="ubicacion" type="text" autocomplete="off" placeholder="Pegue el enlace largo o las coordenadas: -11.9684, -77.0716" value="' + h(textoPunto) + '">' +
      '<div id="ubic-estado" class="separado-chico"></div>' +
      '<details class="nota"><summary>¿Cómo la consigo?</summary><p style="margin:var(--espacio-1) 0 0">En Google Maps, mantenga apretado el lugar de su local. Abajo aparecen dos números (las coordenadas): cópielos y péguelos aquí. También sirve el enlace largo de la barra del navegador. Si copia un enlace corto (maps.app.goo.gl), ábralo primero y copie el largo.</p></details></div></div>' +
      '<p class="nota" style="margin:var(--espacio-2) 0 0">' + icono('escudo') + 'Con esto se llenan sus avisos. Quien mira los avisos ve el distrito y, si dejó la ubicación, una zona del mapa. La dirección exacta y la referencia las ve solo quien usted invite a una entrevista.</p></section>' +
      '<section class="tarjeta">' + titulo('escudo', 'Verificación del negocio', verificar ? ' <span class="etiqueta etiqueta-aviso">Obligatoria para publicar</span>' : ' ' + insignia(e)) + '<div id="seccion-verif">' + seccionVerif + '</div></section>' +
      '<div class="error-campo" data-error hidden></div>' +
      '<div><button class="boton" type="submit">' + (nuevo ? 'Guardar y verificar' : verificar ? 'Guardar y verificar' : 'Guardar cambios') + '</button></div></form>' +
      '<aside class="lado pila"><section class="tarjeta"><p class="ojo">Así ven su negocio quienes postulan</p><div id="negocio-ficha">' + fichaNegocio(d, s.empresa) + '</div></section>' +
      '<section class="tarjeta"><div id="negocio-mapa">' + (v.ubicacion ? '' : '<p class="nota" style="margin:0">Si deja la ubicación, quien mira sus avisos ve una zona del mapa, nunca su puerta. Es opcional.</p>') + '</div></section>' +
      '<section class="tarjeta"><h3 style="margin-top:0">Qué ve cada persona, y cuándo</h3>' + tablaQuienVe() + '</section>' +
      (ultimo ? '<div><p class="ojo">Uno de sus avisos, en la lista</p><div class="vitrina">' + tarjetaAviso(ultimo, s) + '</div></div>' : '') +
      // Sus sellos y cómo lo ven quienes postulan: estaban en el panel; la maqueta los pone en Mi negocio (etapa 3a).
      (s.empresa ? bloqueSellosNegocio(s.empresa) + '<section class="tarjeta"><h2>Así lo ven quienes postulan</h2>' + bloqueReputacion(s.empresa.id) + '</section>' : '') +
      colaDeSugerenciasPrototipo() +
      '<section class="tarjeta tarjeta-erp"><p class="ojo">Para quien ya es cliente</p><h3>¿Ya usa ' + h(D.productos.erp) + '?</h3><p class="nota" style="margin:0">' + h(D.productos.erp) + ' es ' + h(D.productos.erpExplicado) + '. Si su negocio lo usa, sus datos se llenan solos y suma ' + D.conCoddvisorERP.publicacionesExtraPorMes + ' publicaciones al mes.</p></section></aside></div>';
    // Al montar, el mapa y los campos que dependen de otros se pintan con lo que ya hay.
    return { html: html, montar: function () { var f = document.querySelector('form[data-form="empresa"]'); if (f) actualizarVistaNegocio(f); } };
  }
  // Lo que el equipo vería: los rubros y cargos que los negocios escribieron cuando no estaban en la lista.
  // Para el equipo: los puestos que más se publican con la plantilla general de su área. A esos se les escribe su plantilla propia.
  function plantillasPorEscribirPrototipo() {
    var l = A.cargosSinPlantillaPropia(8);
    if (!l.length) return '';
    return '<details class="tarjeta nota"><summary>Prototipo: puestos que más se publican con la plantilla general</summary><ul>' + l.map(function (x) {
      return '<li><strong>' + h(x.o.nombre) + '</strong>: ' + x.n + (x.n === 1 ? ' aviso' : ' avisos') + ' en ' + D.busqueda.ventanaDias + ' días. Área: ' + h(A.areaDe(x.o).nombre) + '.</li>';
    }).join('') + '</ul></details>';
  }
  function colaDeSugerenciasPrototipo() {
    var cola = A.colaDeSugerencias();
    if (!cola.length) return plantillasPorEscribirPrototipo();
    var U = D.sugerencias;
    return '<details class="tarjeta nota"><summary>Prototipo: lo que sugirieron negocios y personas</summary><ul>' + cola.map(function (c) {
      var cuenta = c.negocios + (c.negocios === 1 ? ' negocio' : ' negocios') + (c.tipo === 'oficio' ? ' y ' + c.personas + (c.personas === 1 ? ' persona' : ' personas') : '');
      var falta = c.tipo === 'oficio'
        ? 'Pasa a revisión con ' + U.negociosParaRevisar + ' negocios y ' + U.personasParaRevisar + ' personas distintos.'
        : 'Falta que lo pidan ' + Math.max(0, U.negociosParaRevisar - c.negocios) + ' negocios más.';
      return '<li><strong>' + h(c.textos.join(' / ')) + '</strong> (' + h(c.tipo) + '): ' + cuenta + (c.descartada ? '. Se quitó sola: figura en la lista de prohibidos.' : c.paraRevisar ? '. Pasa a la cola del equipo.' : '. ' + falta) + '</li>';
    }).join('') + '</ul></details>' + plantillasPorEscribirPrototipo();
  }

  // ---------- Las publicaciones del ciclo ----------
  // Un medidor: el relleno va en el color de acento y pasa a ámbar cuando se acaban;
  // el tramo vacío es un tono claro del mismo azul.
  function medidor(usadas, total, etiqueta) {
    var lleno = Math.round((Math.min(usadas, total) / total) * 100);
    return '<div class="medidor' + (usadas >= total ? ' agotado' : '') + '" role="meter" aria-valuemin="0" aria-valuemax="' + total + '" aria-valuenow="' + Math.min(usadas, total) + '" aria-label="' + h(etiqueta || 'Publicaciones usadas') + '"><span style="width:' + lleno + '%"></span></div>';
  }

  // ---------- Planes ----------
  var avisosCalculadora = 5;
  var calculadoraTocada = false;
  // Cuánto pagaría con cada opción si publica «n» avisos al mes. Un solo dato por barra
  // (el costo), así que un solo tono: la opción que conviene en azul y las demás en gris.
  function filasCalculadora(n) {
    var s = sesion();
    var actual = s.empresa ? A.cicloActual(s.empresa.id).plan : null;
    var costos = D.planes.map(function (pl) { return { plan: pl, costo: costoDelMes(pl, n), extra: Math.max(0, n - pl.publicacionesPorMes) }; });
    var minimo = Math.min.apply(null, costos.map(function (x) { return x.costo; }));
    var maximo = Math.max.apply(null, costos.map(function (x) { return x.costo; })) || 1;
    var mejor = costos.filter(function (x) { return x.costo === minimo; })[0];
    var otros = costos.filter(function (x) { return x !== mejor; }).sort(function (a, b) { return a.costo - b.costo; });
    // El ahorro se mide contra lo que haría sin plan: quedarse en el gratis y pagar sueltas.
    // Si lo que conviene es justo eso, contra la siguiente opción más barata.
    var gratisYSueltas = costos.filter(function (x) { return !x.plan.precioMensual; })[0];
    var referencia = mejor === gratisYSueltas ? otros[0] : gratisYSueltas;
    var ahorro = referencia ? referencia.costo - mejor.costo : 0;
    var nombre = function (x) { return x.plan.nombre + (x.extra ? ' + ' + x.extra + (x.extra === 1 ? ' suelta' : ' sueltas') : ''); };
    var barras = '<div class="calc-barras" role="list">' + costos.map(function (x) {
      var ancho = Math.max(3, Math.round(x.costo / maximo * 100));
      return '<div class="calc-fila' + (x === mejor ? ' mejor' : '') + '" role="listitem" title="' + h(nombre(x) + ': ' + dinero.format(x.costo) + ' al mes') + '">' +
        '<span class="calc-nombre">' + h(x.plan.nombre) + (x.extra ? '<small>+ ' + x.extra + (x.extra === 1 ? ' suelta' : ' sueltas') + '</small>' : '') + '</span>' +
        '<span class="calc-pista"><span class="calc-barra" style="width:' + ancho + '%"></span></span>' +
        '<span class="cifra calc-monto">' + h(dinero.format(x.costo)) + '</span></div>';
    }).join('') + '</div>';
    var accion = '';
    if (actual && mejor.plan.clave !== actual.clave && mejor.plan.precioMensual) accion = '<button class="boton-2" type="button" data-accion="plan" data-plan="' + mejor.plan.clave + '">Elegir ' + h(mejor.plan.nombre) + '</button>';
    else if (actual && mejor.plan.clave === actual.clave) accion = '<span class="etiqueta etiqueta-correcta">' + icono('check') + 'Es su plan de hoy</span>';
    var consejo = '<div class="calc-consejo"><div><p style="margin:0">Con ' + n + (n === 1 ? ' aviso' : ' avisos') + ' al mes le conviene <strong>' + h(nombre(mejor)) + '</strong>: ' + h(dinero.format(mejor.costo)) + '.</p>' +
      (ahorro > 0 ? '<p class="nota" style="margin:0">Ahorra ' + h(dinero.format(ahorro)) + ' al mes frente a ' + h(nombre(referencia)) + '.</p>' : '') + '</div>' + accion + '</div>';
    return barras + consejo;
  }
  function rellenoDeslizador(n) { return Math.round((n - 1) / (40 - 1) * 100); }
  function vistaPlanes() {
    var s = sesion();
    if (s.papel !== 'empresa') { ir('/entrar/empresa'); return ''; }
    if (!s.empresa) { ir('/empresa/datos'); return ''; }
    var e = s.empresa, hoy = E().hoy;
    // Si el negocio contó cuántas personas piensa contratar, la calculadora parte de ahí.
    var dicho = D.contratacionesAlAnio.filter(function (t) { return t.texto === e.contrataciones; })[0];
    if (dicho && !calculadoraTocada) avisosCalculadora = dicho.avisosAlMes;
    var ciclo = A.cicloActual(e.id), actual = ciclo.plan, cupo = A.cupoDelMes(e.id);
    var siguiente = A.suscripcionSiguiente(e.id);
    var recomendado = 'seguido';
    var html = '<div class="pila"><a class="boton-texto" href="#/empresa">← Mis avisos</a>' +
      '<div><p class="ojo"><span class="franja-sello"></span>Planes de Talento</p><h1>Pague solo por lo que publica</h1>' +
      '<p class="ayuda">Todos incluyen conocer y hablar con todos los que postulan. Ningún plan se cobra solo: usted decide cuándo renovar.</p></div>' +
      '<div class="planes-arriba"><section class="estado-plan"><p class="ojo ojo-oscuro"><span class="franja-sello"></span>Su plan hoy</p>' +
      '<h2>' + h(actual.nombre) + '</h2>' +
      '<p class="estado-plan-texto">' + (ciclo.pagado ? 'Vigente hasta el ' + h(fecha(ciclo.hasta)) + '.' + (siguiente ? ' Después: ' + h(A.planPorClave(siguiente.plan).nombre) + ', ya pagado.' : ' Si no lo renueva, vuelve al gratis, sin cobros.') : 'Sus publicaciones vuelven el ' + h(fecha(cupo.vuelven)) + '.') + '</p>' +
      '<ul class="estado-plan-datos"><li>' + icono('usuarios') + 'Conocer y hablar con quienes postulan: gratis</li><li>' + icono('calendario') + (ciclo.pagado ? 'Usted decide si renueva' : 'Vuelven solas cada mes') + '</li><li>' + icono('moneda') + 'Una más, si la necesita: ' + h(dinero.format(D.publicacionSuelta.precio)) + '</li></ul>' +
      '<div class="estado-plan-cupo"><span class="cifra">' + cupo.usadas + '<small> de ' + cupo.total + '</small></span><span>publicaciones usadas</span></div>' + medidor(cupo.usadas, cupo.total) +
      '<div class="fila">' + (cupo.quedan ? '<a class="boton-2" href="#/empresa/publicar">Publicar un aviso</a>' : '<a class="boton-2" href="#/empresa/publicar">Publicar uno más por ' + h(dinero.format(D.publicacionSuelta.precio)) + '</a>') + '</div></section>' +
      '<section class="tarjeta calculadora"><p class="ojo">Calculadora</p><div class="calc-cabeza"><h2 style="margin:0">¿Cuántos avisos publica al mes?</h2>' +
      '<div class="calc-numero"><output class="cifra" id="calc-n">' + avisosCalculadora + '</output><span>avisos</span></div></div>' +
      '<input type="range" min="1" max="40" value="' + avisosCalculadora + '" data-calculadora aria-label="Avisos al mes" style="--relleno:' + rellenoDeslizador(avisosCalculadora) + '%">' +
      '<div class="calc-marcas" aria-hidden="true"><span>1</span><span>10</span><span>20</span><span>30</span><span>40</span></div>' +
      '<div id="calc-opciones">' + filasCalculadora(avisosCalculadora) + '</div>' +
      (dicho ? '<p class="nota" style="margin:0">Usted nos contó que piensa contratar ' + h(dicho.texto.toLowerCase()) + ' este año: es un cálculo aproximado, y un aviso puede buscar a varias personas.</p>' : '') + '<p class="nota" style="margin:0">Si se le acaban las publicaciones de su plan, cada una más cuesta ' + h(dinero.format(D.publicacionSuelta.precio)) + '.</p></section></div>' +
      '<div class="planes">' + D.planes.map(function (pl) {
        var esActual = pl.clave === actual.clave;
        var porPublicacion = pl.precioMensual ? pl.precioMensual / pl.publicacionesPorMes : 0;
        var desde = pl.precioMensual ? convieneDesde(pl) : null;
        var boton;
        if (esActual) boton = '<span class="etiqueta etiqueta-correcta">' + icono('check') + ' Su plan actual</span>';
        else if (!pl.precioMensual) boton = '<button class="boton-3 ancho" type="button" data-accion="plan" data-plan="' + pl.clave + '">Volver al gratis</button>';
        else if (!ciclo.pagado) boton = '<button class="' + (pl.clave === recomendado ? 'boton' : 'boton-2') + ' ancho" type="button" data-accion="plan" data-plan="' + pl.clave + '">Elegir este plan</button>';
        else if (pl.precioMensual > actual.precioMensual) {
          var dias = ciclo.hasta - hoy;
          var monto = Math.round((pl.precioMensual - actual.precioMensual) * dias / P.diasDelPlanPagado);
          boton = '<button class="boton-2 ancho" type="button" data-accion="plan" data-plan="' + pl.clave + '">Subir hoy por ' + h(dinero.format(monto)) + '</button><p class="nota" style="margin:0">Paga solo la diferencia por los ' + dias + ' días que le quedan.</p>';
        } else boton = '<button class="boton-3 ancho" type="button" data-accion="plan" data-plan="' + pl.clave + '"' + (siguiente ? ' disabled' : '') + '>Elegir desde el ' + h(fecha(ciclo.hasta)) + '</button>';
        return '<section class="tarjeta plan' + (pl.clave === recomendado ? ' plan-recomendado' : '') + (esActual ? ' plan-actual' : '') + '"' + (pl.clave === recomendado ? ' data-tema="oscuro"' : '') + '>' +
          (pl.clave === recomendado ? '<span class="etiqueta etiqueta-marca">El más elegido para contratar cada mes</span>' : '') +
          '<h2>' + h(pl.nombre) + '</h2><p class="precio"><span class="cifra">' + (pl.precioMensual ? h(dinero.format(pl.precioMensual)) : 'S/ 0') + '</span> <small>' + (pl.precioMensual ? 'por ' + P.diasDelPlanPagado + ' días' : 'siempre') + '</small></p>' +
          '<p class="nota" style="margin:0">' + (pl.precioMensual ? h(soles2(porPublicacion)) + ' por publicación. Le conviene si publica ' + desde + ' o más al mes.' : pl.publicacionesPorMes + ' publicaciones cada mes, sin pagar nada. Vuelven el día 1.') + '</p>' +
          '<p class="ayuda">' + h(pl.para) + '</p><ul class="lista-check">' + pl.incluye.map(function (x) { return '<li>' + icono('check') + h(x) + '</li>'; }).join('') + '</ul>' + boton + '</section>';
      }).join('') + '</div>' +
      '<div class="planes planes-dos"><section class="tarjeta"><p class="ojo">Sin cambiar de plan</p><h2>¿Solo necesita uno más?</h2><p class="precio"><span class="cifra">' + h(dinero.format(D.publicacionSuelta.precio)) + '</span> <small>por publicación</small></p>' +
      '<p class="ayuda">Cuando se le acaban las de su plan, publica o renueva un aviso más. Paga solo cuando contrata.</p><a class="boton-3" href="#/empresa/publicar">Publicar un aviso</a></section>' +
      '<section class="tarjeta"><p class="ojo">Para quien ya es cliente</p><h2>¿Ya usa ' + h(D.productos.erp) + '?</h2><p class="precio"><span class="cifra">+' + D.conCoddvisorERP.publicacionesExtraPorMes + '</span> <small>publicaciones al mes</small></p>' +
      '<p class="ayuda">' + h(D.productos.erp) + ' es ' + h(D.productos.erpExplicado) + '. Si su negocio lo usa, suma ' + D.conCoddvisorERP.publicacionesExtraPorMes + ' publicaciones al mes a su plan de Talento, sin pagar aparte. Y la persona que contrate pasa a su planilla con un toque.</p></section></div>' +
      '<section class="tarjeta"><h2>Qué incluye cada plan</h2><div class="tabla-datos-caja"><table class="tabla-datos tabla-planes"><thead><tr><th>Derecho</th>' + D.planes.map(function (pl) { return '<th class="centro' + (pl.clave === actual.clave ? ' actual' : '') + '">' + h(pl.nombre) + (pl.clave === actual.clave ? '<br><small>su plan</small>' : '') + '</th>'; }).join('') + '</tr></thead><tbody>' +
      D.derechosDeLosPlanes.map(function (d) {
        return '<tr><td>' + h(d.texto) + (d.enPrototipo ? '' : ' <span class="nota">(en el sistema real)</span>') + '</td>' + D.planes.map(function (pl) {
          var v = d.ejemplo ? pl[d.ejemplo] : pl.derechos[d.derecho];
          return '<td class="centro' + (pl.clave === actual.clave ? ' actual' : '') + '">' + (d.numero ? '<span class="cifra">' + v + '</span>' : v ? '<span class="ve-si" aria-label="Sí">' + icono('check') + '</span>' : '<span class="ve-no" aria-label="No">—</span>') + '</td>';
        }).join('') + '</tr>';
      }).join('') + '</tbody></table></div><p class="nota" style="margin:0">' + icono('escudo') + 'Lo que ningún plan cobra: conocer y hablar con todos los que postulan, las cifras de respuesta y las opiniones, y el orden de la lista. Nadie paga por salir arriba.</p>' +
      '<div class="fila"><a class="boton-3" href="#/empresa/pagos">Mis pagos</a><a class="boton-3" href="#/empresa/equipo">Mi equipo</a></div></section>' +
      '<div class="planes planes-dos"><section class="tarjeta"><h2>Cómo se cobra</h2><ul class="lista-check">' +
      ['Un plan pagado dura ' + P.diasDelPlanPagado + ' días desde el día en que paga.', 'Si sube de plan, paga solo la diferencia por los días que le quedan.', 'Si baja de plan o vuelve al gratis, el cambio empieza cuando termina el suyo. No hay cobros por adelantado que perder.', 'Nada se cobra solo: le avisamos ' + P.avisoAntesDeVencerDias + ' días antes de que venza y usted decide si renueva.', 'Los precios incluyen IGV y cada pago lleva su comprobante: boleta, o factura si su negocio tiene RUC.'].map(function (x) { return '<li>' + icono('check') + h(x) + '</li>'; }).join('') + '</ul></section>' +
      '<section class="tarjeta"><h2>Gratis en todos los planes</h2><ul class="lista-check">' + D.siempreGratis.map(function (x) { return '<li>' + icono('check') + h(x) + '</li>'; }).join('') + '</ul></section></div>' +
      '<p class="nota">Precios de ejemplo del prototipo. Se paga con ' + h(D.mediosDePago.map(function (x) { return x.enFrase; }).join(', ').replace(/, ([^,]*)$/, ' o $1')) + '.</p></div>';
    return html;
  }

  // ---------- Mis pagos ----------
  function pillPago(estadoPago) { var x = D.estadosDePago[estadoPago]; return '<span class="etiqueta ' + x.clase + '">' + h(x.texto) + '</span>'; }
  function vistaPagos() {
    var s = sesion();
    if (s.papel !== 'empresa') { ir('/entrar/empresa'); return ''; }
    if (!s.empresa) { ir('/empresa/datos'); return ''; }
    var e = s.empresa, lista = A.pagosDe(e.id);
    var pagados = lista.filter(function (x) { return x.estado === 'pagado'; });
    var total = pagados.reduce(function (t, x) { return t + x.monto; }, 0);
    var pendientes = lista.filter(function (x) { return x.estado === 'pendiente'; });
    function fila(x) {
      var medio = D.mediosDePago.filter(function (m) { return m.clave === x.medio; })[0];
      var comp = x.comprobante ? h(D.comprobantes.filter(function (c) { return c.clave === x.comprobante.tipo; })[0].texto) + ' <span class="cifra">' + h(x.comprobante.serie + '-' + x.comprobante.numero) + '</span>' : '<span class="nota">' + (x.estado === 'pendiente' ? 'Lo recibe al confirmarse' : 'Sin comprobante: no se cobró') + '</span>';
      return '<tr><td data-rotulo="Fecha">' + h(fecha(x.fecha)) + '</td><td data-rotulo="Concepto">' + h(x.concepto) + (x.motivo ? '<br><span class="nota">' + h(x.motivo) + '</span>' : '') + '</td><td data-rotulo="Medio">' + h(medio.texto) + '</td>' +
        '<td data-rotulo="Monto" class="der"><span class="cifra">' + h(dinero.format(x.monto)) + '</span></td><td data-rotulo="Estado">' + pillPago(x.estado) +
        (x.estado === 'pendiente' ? '<br><button class="boton-texto" type="button" data-accion="confirmar-pago" data-pago="' + x.id + '">Prototipo: confirmar la transferencia</button>' : '') + '</td><td data-rotulo="Comprobante">' + comp + '</td></tr>';
    }
    return '<div class="pila"><a class="boton-texto" href="#/empresa/planes">← Planes</a><div><h1>Mis pagos</h1><p class="ayuda">Cada intento queda anotado, también los que no se cobraron. Nada se borra.</p></div>' +
      '<div class="cifras"><div class="cifra-tile"><span class="cifra-tile-nombre">' + icono('moneda') + 'Pagado en total</span><span class="cifra-tile-valor">' + h(dinero.format(total)) + '</span><span class="nota">' + pagados.length + (pagados.length === 1 ? ' pago' : ' pagos') + ' con comprobante</span></div>' +
      '<div class="cifra-tile"><span class="cifra-tile-nombre">' + icono('calendario') + 'Plan de hoy</span><span class="cifra-tile-valor">' + h(A.planDeLaEmpresa(e.id).nombre) + '</span><span class="nota">' + (A.cicloActual(e.id).pagado ? 'hasta el ' + h(fecha(A.cicloActual(e.id).hasta)) : 'sin cobros') + '</span></div>' +
      '<div class="cifra-tile"><span class="cifra-tile-nombre">' + icono('reloj') + 'Esperando confirmación</span><span class="cifra-tile-valor">' + pendientes.length + '</span><span class="nota">transferencias</span></div></div>' +
      (lista.length ? '<div class="tabla-datos-caja"><table class="tabla-datos"><thead><tr><th>Fecha</th><th>Concepto</th><th>Medio</th><th class="der">Monto</th><th>Estado</th><th>Comprobante</th></tr></thead><tbody>' + lista.map(fila).join('') + '</tbody></table></div>'
        : '<div class="tarjeta"><p class="ayuda" style="margin:0">Todavía no hizo ningún pago. El plan gratis no cobra nada.</p></div>') +
      '<p class="nota">' + h(D.mediosDePago.map(function (m) { return m.texto; }).join(', ')) + '. Los precios incluyen IGV. Yape y Plin no permiten cobros automáticos: cada renovación es un pago nuevo que usted decide.</p></div>';
  }

  // ---------- Mi equipo ----------
  // Cuántas personas del negocio revisan postulantes es un derecho del plan. Quien abrió el negocio cuenta.
  function vistaEquipo() {
    var s = sesion();
    if (s.papel !== 'empresa') { ir('/entrar/empresa'); return ''; }
    if (!s.empresa) { ir('/empresa/datos'); return ''; }
    var e = s.empresa, cupo = A.cupoDeEquipo(e.id), plan = A.planDeLaEmpresa(e.id);
    var miembros = A.equipoDe(e.id).filter(function (m) { return m.estado !== 'quitado'; });
    var siguiente = D.planes.filter(function (p) { return p.derechos.personasQueRevisan > cupo.total; })[0];
    function fila(m) {
      return '<div class="fila entre fila-equipo"><div><strong>' + h(m.nombre) + '</strong><br><span class="nota">' + h(m.correo) + '</span></div><div class="fila">' +
        '<span class="etiqueta ' + (m.estado === 'activo' ? 'etiqueta-correcta' : 'etiqueta-aviso') + '">' + (m.estado === 'activo' ? 'Revisa postulantes' : 'Invitación enviada') + '</span>' +
        '<button class="boton-texto" type="button" data-accion="quitar-equipo" data-miembro="' + m.id + '">Quitar</button></div></div>';
    }
    return '<div class="rejilla-2 lado-al-final"><div class="cabeza"><h1>Mi equipo</h1><p class="ayuda">Quiénes del negocio pueden revisar postulantes y responderles.</p></div><div class="cuerpo pila">' +
      '<section class="tarjeta"><div class="fila entre"><h2 style="margin:0">Personas que revisan</h2><span class="cifra cifra-grande">' + cupo.usados + '<small> de ' + cupo.total + '</small></span></div>' + medidor(cupo.usados, cupo.total) +
      '<div class="fila entre fila-equipo"><div><strong>' + h(e.verificacion ? e.verificacion.nombre : s.cuenta.nombre) + '</strong><br><span class="nota">Quien abrió el negocio</span></div><span class="etiqueta etiqueta-marca">Dueño</span></div>' +
      miembros.map(fila).join('') + '</section>' +
      (cupo.quedan
        ? '<form class="tarjeta" data-form="equipo"><h2>Invitar a alguien</h2><p class="nota">Le llega un correo. Ve y responde a los postulantes; no cambia los datos del negocio.</p><div class="campos-dos"><div class="campo"><label for="qn">Nombre</label><input id="qn" name="nombre" type="text" required></div>' +
          '<div class="campo"><label for="qc">Correo</label><input id="qc" name="correo" type="email" required></div></div><div class="error-campo" data-error hidden></div><button class="boton" type="submit">Invitar</button></form>'
        : '<div class="caja-aviso atencion"><span aria-hidden="true">🔒</span><div><p><strong>Llegó al límite de su plan ' + h(plan.nombre) + ': ' + cupo.total + (cupo.total === 1 ? ' persona' : ' personas') + '.</strong> ' +
          (siguiente ? 'Con ' + h(siguiente.nombre) + ' pueden revisar ' + siguiente.derechos.personasQueRevisan + '.' : 'Es el máximo de los planes.') + '</p>' +
          '<p>Conocer y hablar con quienes postulan sigue siendo gratis: el límite es cuántas personas del negocio lo hacen.</p>' + (siguiente ? '<p><a class="boton-2" href="#/empresa/planes">Ver planes</a></p>' : '') + '</div></div>') +
      '</div><aside class="lado pila"><section class="tarjeta"><h2>Qué cambia por plan</h2><ul class="lista-check">' + D.planes.map(function (p) {
        return '<li>' + icono('check') + '<strong>' + h(p.nombre) + ':</strong> ' + p.derechos.personasQueRevisan + (p.derechos.personasQueRevisan === 1 ? ' persona' : ' personas') + '</li>';
      }).join('') + '</ul><p class="nota" style="margin:0">En el sistema real, cada persona entra con su cuenta de Coddvisor y el negocio le da un rol.</p></section></aside></div>';
  }

  // ---------- Cifras de un aviso (derecho del plan) ----------
  function cifrasAvisoHtml(a) {
    var e = sesion().empresa;
    if (!A.derecho(e.id, 'cifrasDelAviso')) {
      var plan = D.planes.filter(function (p) { return p.derechos.cifrasDelAviso; })[0];
      return '<div class="caja-aviso info"><span aria-hidden="true">📊</span><div><p><strong>Las cifras de este aviso</strong> (cuántas personas lo vieron y cuántas postularon) vienen con el plan ' + h(plan.nombre) + '. A todos los que postulan y sus respuestas, en cambio, los ve gratis.</p><p><a class="boton-3" href="#/empresa/planes">Ver planes</a></p></div></div>';
    }
    var c = A.cifrasDelAviso(a.id);
    return '<section class="tarjeta"><h2 style="margin-top:0">Cifras del aviso</h2><div class="cifras">' +
      tile('Vieron el aviso', c.vistas, 'usuarios', 'desde que se publicó') + tile('Postularon', c.postulaciones, 'maletin', c.porcentaje + ' de cada 100 que lo vieron') +
      tile('Le interesaron', c.interesa + c.entrevista + c.contratado, 'corazon', c.entrevista + ' en entrevista, ' + c.contratado + ' contratado' + (c.contratado === 1 ? '' : 's')) +
      tile('Tardó en responder', c.diasARespuesta === null ? '—' : c.diasARespuesta.toFixed(1).replace('.0', '') + (c.diasARespuesta === 1 ? ' día' : ' días'), 'rayo', 'en promedio') + '</div></section>';
  }

  // ---------- Inicio del negocio, como la maqueta (etapa 3a) ----------
  // Lo que más hace, cuatro cifras y lo que tiene por resolver. Lo que producción sabe y la maqueta no pone en
  // el inicio (la verificación, el primer aviso en revisión, las citas, las valoraciones y su gente) va con las
  // mismas piezas. El cartel llega en la etapa 4: hasta entonces no hay acción que lo imprima. Sus sellos y cómo
  // lo ven quienes postulan pasaron a Mi negocio, donde los pone la maqueta.
  var VN = VT.negocio;
  function avisosDelNegocio(e) { return E().avisos.filter(function (a) { return a.empresaId === e.id; }); }
  function nuevasDe(e) { return E().postulaciones.filter(function (p) { var a = A.aviso(p.avisoId); return a && a.empresaId === e.id && A.lecturaDe(p) === 'nueva'; }); }
  function fechaDia(dia) { return enMinuscula(fechaConDia(dia)); }
  function fechaConDia(dia) { return mayuscula(new Date(dia * 86400000).toLocaleDateString(D.pais.idioma, { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).replace(',', '')); }
  function diaDeCita(en) { return Math.round(Date.parse(en.dia + 'T00:00:00Z') / 86400000); }
  function citasDe(e) {
    return E().postulaciones.filter(function (p) {
      var a = A.aviso(p.avisoId);
      return a && a.empresaId === e.id && p.entrevista && p.entrevista.situacion === 'aceptada' && p.entrevista.hora;
    });
  }
  function pendienteV(p) {
    var boton = p.href ? '<a class="btn btn-3 btn-chico" href="' + h(p.href) + '">' + h(p.b) + '</a>'
      : p.accion ? '<button class="btn btn-3 btn-chico" type="button" data-accion="' + p.accion + '"' + (p.datos || '') + '>' + h(p.b) + '</button>' : '';
    return '<div class="pendiente"><span class="cuadro' + (p.cl ? ' ' + p.cl : '') + '">' + ic(p.ic) + '</span><div><b>' + h(p.t) + '</b><p>' + h(p.d) + '</p></div>' + boton + '</div>';
  }
  // Primero lo que no le deja publicar; después lo que tiene plazo; al final, lo que le conviene.
  function pendientesDelNegocio(e, cupo) {
    var VP = VN.pendientes, v = e.verificacion || {}, hoy = E().hoy, out = [];
    var llamamos = v.celularPor === 'equipo' && !v.celularConfirmado;
    if (A.verificada(e)) {
      if (e.verificacionPendiente) out.push({ cl: 'aviso', ic: 'reloj', t: VP.rucEnRevision.t, d: (e.verificacionPendiente.nota ? e.verificacionPendiente.nota + ' ' : '') + VP.rucEnRevision.d, b: VP.rucEnRevision.b, accion: 'aprobar-revision' });
      else if (llamamos) out.push({ ic: 'usuarios', t: VP.celular.t, d: rellenar(A.avisosActivosDe(e.id).length ? VP.celular.dConAvisos : VP.celular.d, { celular: celularBonito(v.celular) }), b: VP.celular.b, accion: 'equipo-confirma-celular' });
    } else if (A.enRevision(e)) {
      var dias = D.verificacion.diasDeRevision + (D.verificacion.diasDeRevision === 1 ? ' día' : ' días');
      out.push({ cl: 'aviso', ic: 'reloj', t: VP.enRevision.t, d: rellenar(llamamos ? VP.enRevision.dLlamamos : VP.enRevision.d, { dias: dias }) + (v.nota ? ' ' + v.nota : ''), b: VP.enRevision.b, accion: 'aprobar-revision' });
    } else out.push({ cl: 'aviso', ic: 'escudo', t: VP.verificar.t, d: VP.verificar.d, b: VP.verificar.b, href: '#/empresa/datos' });
    // La Ficha RUC obligatoria: con su plazo, o los avisos pausados si ya pasó (10-dic-2026).
    var plf = A.plazoFichaRuc(e), TF = D.verificacion.pruebas.fichaRuc.textos;
    if (plf) out.push(plf.vencido ? { cl: 'aviso', ic: 'escudo', t: TF.pendientePausa.t, d: TF.pendientePausa.d, b: TF.pendientePausa.b, href: '#/empresa/datos' }
      : { cl: plf.quedan <= D.verificacion.pruebas.fichaRuc.avisarDesdeDias ? 'aviso' : '', ic: 'documento', t: TF.pendiente.t, d: rellenar(TF.pendiente.d, { quedan: textoQuedan(plf.quedan), fecha: fecha(plf.vence) }), b: TF.pendiente.b, href: '#/empresa/datos' });
    if (e.cambioDeLocal) out.push({ cl: 'aviso', ic: 'pin', t: VP.local.t, d: rellenar(VP.local.d, { distrito: e.distrito }), b: VP.local.b, accion: 'aprobar-cambio-local' });
    if (e.primerAvisoEnRevision) out.push({ ic: 'usuarios', t: rellenar(VP.primerAviso.t, { aviso: avisoDelBorrador(e.primerAvisoEnRevision.borrador).titulo }), d: D.verificacion.primerAviso.sinRuc });
    // Quienes esperan respuesta, un renglón por aviso: el que vence antes, primero.
    var porAviso = {};
    nuevasDe(e).forEach(function (p) { (porAviso[p.avisoId] = porAviso[p.avisoId] || []).push(p); });
    Object.keys(porAviso).map(function (id) {
      return { a: A.aviso(id), n: porAviso[id].length, hasta: Math.min.apply(null, porAviso[id].map(function (p) { return p.fecha + P.plazoRespuestaDias; })) };
    }).sort(function (x, y) { return x.hasta - y.hasta; }).forEach(function (g) {
      out.push({ cl: 'aviso', ic: 'bandeja', t: g.n === 1 ? VP.esperaUna : rellenar(VP.esperan, { n: g.n }), d: rellenar(g.n === 1 ? VP.esperanDetalleUna : VP.esperanDetalle, { aviso: g.a.titulo, fecha: enMinuscula(fechaConDia(g.hasta)) }), b: VP.esperanBoton, href: '#/empresa/aviso/' + g.a.id });
    });
    // Las citas: un ajuste que pide la persona, o una cita que ya pasó y falta anotar (se puede hasta 24 horas después).
    citasDe(e).forEach(function (p) {
      var en = p.entrevista, per = A.postulante(p.postulanteId);
      if (en.ajuste && !en.ajusteRespuesta) out.push({ ic: 'calendario', t: rellenar(VP.ajuste.t, { persona: per.nombre }), d: rellenar(VP.ajuste.d, { ajuste: en.ajuste }), b: VP.ajuste.b, href: '#/empresa/postulante/' + p.id });
      else if (A.citaYaPaso(en) && A.horasParaLaCita(en) > -24) out.push({ cl: 'aviso', ic: 'calendario', t: rellenar(VP.llego.t, { persona: per.nombre }), d: rellenar(VP.llego.d, { cuando: cuandoCita(en) }), b: VP.llego.b, href: '#/empresa/postulante/' + p.id });
    });
    // Los avisos que vencen pronto o vencieron hace poco. Renovar usa una publicación, como al publicar.
    var precio = { precio: dinero.format(D.publicacionSuelta.precio) };
    avisosDelNegocio(e).forEach(function (a) {
      var faltan = a.vence - hoy, datos = ' data-aviso="' + a.id + '"';
      if (a.estado === 'vencido' && -faltan <= VN.diasVencidoPendiente) out.push({ cl: 'aviso', ic: 'reloj', t: rellenar(VP.vencio, { aviso: a.titulo, cuando: cuando(a.vence) }), d: cupo.quedan ? VP.vencioUsa : rellenar(VP.vencioCuesta, precio), b: VP.renovar, accion: 'renovar', datos: datos });
      else if (a.estado === 'activo' && faltan <= VT.avisarVenceDias) out.push({ cl: 'aviso', ic: 'reloj', t: rellenar(VP.porVencer, { aviso: a.titulo, vence: enMinuscula(textoVence(faltan)) }), d: cupo.quedan ? VP.renovarUsa : rellenar(VP.renovarCuesta, precio), b: VP.renovar, accion: 'renovar', datos: datos });
    });
    pendientesDeValorar('empresa').forEach(function (p) {
      var r = A.relacionDe(p);
      out.push({ ic: 'estrella', t: rellenar(VP.valorar.t, { persona: A.postulante(p.postulanteId).nombre }), d: rellenar(VP.valorar.d, { cuando: cuando(r.fin), fecha: fecha(r.ventanaHasta) }), b: VP.valorar.b, href: '#/empresa/postulante/' + p.id });
    });
    var c = cupo.ciclo;
    if (c.pagado && !A.suscripcionSiguiente(e.id) && c.hasta - hoy <= P.avisoAntesDeVencerDias) out.push({ cl: 'aviso', ic: 'moneda', t: rellenar(VP.plan.t, { cuando: cuando(c.hasta) }), d: VP.plan.d, b: VP.plan.b, accion: 'renovar-plan' });
    if (A.verificada(e) && !e.verificacionPendiente && !llamamos && !A.conRuc(e)) out.push({ ic: 'documento', t: VP.ruc.t, d: rellenar(VP.ruc.d, { insignia: D.verificacion.insignias.ruc.texto, n: P.avisosActivosSinRuc }), b: VP.ruc.b, href: '#/empresa/datos' });
    return out;
  }
  // Publicar, revisar y llamar a su gente. «Llamar a mi gente» sale cuando hay a quién llamar.
  function accionesDelNegocio(e, cupo, nuevas) {
    var c = cupo.ciclo, sub;
    if (e.primerAvisoEnRevision) sub = VN.primeroEnRevision;
    else if (!A.verificada(e)) sub = VN.antesVerifique;
    else if (A.fichaRucVencida(e)) sub = D.verificacion.pruebas.fichaRuc.textos.noPublica;
    else if (!cupo.quedan) sub = rellenar(VN.yaUso, { precio: dinero.format(D.publicacionSuelta.precio) });
    else if (c.pagado) sub = rellenar(cupo.quedan === 1 ? VN.quedanHastaUna : VN.quedanHasta, { n: cupo.quedan, fecha: fecha(c.hasta) });
    else sub = rellenar(cupo.quedan === 1 ? VN.quedanUna : VN.quedan, { n: cupo.quedan });
    var gente = A.miGenteDe(e.id).filter(function (g) { return g.situacion === 'aceptada'; }).length;
    var doble = function (titulo, detalle, clase) { return '<span class="doble"><b>' + h(titulo) + '</b><span class="' + clase + '">' + h(detalle) + '</span></span>'; };
    return '<div class="acciones">' +
      '<a class="tarjeta accion principal" href="#/empresa/publicar"><span class="cuadro">' + ic('mas') + '</span>' + doble(VN.publicar, sub, 'chico') + '</a>' +
      '<a class="tarjeta accion" href="#/empresa/postulantes"><span class="cuadro">' + ic('bandeja') + '</span>' + doble(VN.revisar, nuevas.length ? (nuevas.length === 1 ? VN.esperaUna : rellenar(VN.esperan, { n: nuevas.length })) : VN.alDia, 'chico medio') + '</a>' +
      (gente ? '<button class="tarjeta accion" type="button" data-accion="llamar-mi-gente"><span class="cuadro">' + ic('libro') + '</span>' + doble(VN.llamar, gente === 1 ? VN.enListaUna : rellenar(VN.enLista, { n: gente }), 'chico medio') + '</button>' : '') +
      '</div>';
  }
  function cifrasDelNegocio(e, nuevas) {
    var hoy = E().hoy, r = A.cifraDeRespuesta(e.id), sello = A.sellosDe(e.id).responde;
    var semana = citasDe(e).filter(function (p) { var d = diaDeCita(p.entrevista); return d >= hoy && d < hoy + 7; })
      .sort(function (x, y) { return A.horasParaLaCita(x.entrevista) - A.horasParaLaCita(y.entrevista); });
    var prox = semana.filter(function (p) { return A.horasParaLaCita(p.entrevista) > 0; })[0];
    var respuesta = r ? (sello && sello.ganado ? estadoV('ok', 'rayo', h(VN.mantieneSello)) : '<span class="chico medio">' + (r.dias ? h(rellenar(VN.enDias, { dias: r.dias + (r.dias === 1 ? ' día' : ' días') })) : '') + '</span>')
      : '<span class="chico medio">' + h(VN.seMide) + '</span>';
    return '<div class="cifras">' +
      '<div class="cifra-c"><span class="rotulo">' + h(VN.abiertos) + '</span><b class="cifra">' + A.avisosActivosDe(e.id).length + '</b><a class="enlace" href="#/empresa/avisos">' + h(VN.verAvisos) + '</a></div>' +
      '<div class="cifra-c"><span class="rotulo">' + h(VN.nuevos) + '</span><b class="cifra">' + nuevas.length + '</b>' + (nuevas.length ? estadoV('aviso', 'reloj', h(VN.esperanRespuesta)) : estadoV('ok', 'checkCirculo', h(VN.alDiaCorto))) + '</div>' +
      '<div class="cifra-c"><span class="rotulo">' + h(VN.entrevistas) + '</span><b class="cifra">' + semana.length + '</b><span class="chico medio">' + h(prox ? diaCorto(prox.entrevista.dia) + ', ' + horaTexto(prox.entrevista.hora) + ', ' + A.postulante(prox.postulanteId).nombre.split(' ')[0] : VN.ninguna) + '</span></div>' +
      '<div class="cifra-c"><span class="rotulo">' + h(VN.responde) + '</span><b class="cifra">' + (r ? r.porcentaje + ' %' : '—') + '</b>' + respuesta + '</div></div>';
  }
  // Lo que lograron sus avisos: cuántas personas los vieron (derecho del plan), postularon y contrató.
  function logrosDelNegocio(e) {
    var L = VN.logros, con = A.derecho(e.id, 'cifrasDelAviso');
    var ps = E().postulaciones.filter(function (p) { var a = A.aviso(p.avisoId); return a && a.empresaId === e.id; });
    var vistas = avisosDelNegocio(e).reduce(function (t, a) { return t + A.cifrasDelAviso(a.id).vistas; }, 0);
    var contrato = ps.filter(function (p) { return p.etapa === 'contratado'; }).length;
    var plan = D.planes.filter(function (p) { return p.derechos.cifrasDelAviso; })[0];
    var mini = function (n, t) { return '<div><b class="cifra">' + n + '</b><span>' + h(t) + '</span></div>'; };
    return '<aside class="pegado"><section class="tarjeta bloque"><h3>' + h(L.titulo) + '</h3>' +
      '<div class="mini-cifras">' + mini(con ? numero.format(vistas) : '—', L.vieron) + mini(ps.length, L.postularon) + mini(contrato, L.contrato) + '</div>' +
      (con ? '<p class="chico medio">' + h(L.desde) + '</p>' : '<p class="chico medio">' + h(rellenar(L.conPlan, { plan: plan.nombre })) + '</p><div><a class="btn btn-2" href="#/empresa/planes">' + h(L.verPlanes) + '</a></div>') +
      '</section></aside>';
  }
  // Su gente: la de temporada, la reserva, a quienes guardó para volver a llamar y sus llamados.
  function suGente(e) {
    var G = VN.gente, filas = [];
    A.miGenteDe(e.id).forEach(function (g) {
      filas.push(filaV('libro', A.postulante(g.postulanteId).nombre, h(rellenar(g.situacion === 'ofrecida' ? G.ofrecida : G.enMiGente, { oficio: oficio(g.oficio).nombre, fecha: fechaCompleta(g.hasta) }))));
    });
    A.reservaDe(e.id).forEach(function (p) {
      filas.push(filaV('estrella', A.postulante(p.postulanteId).nombre, h(rellenar(p.reserva.invitada ? G.reservaInvitada : G.reserva, { oficio: oficio(A.aviso(p.avisoId).oficio).nombre, fecha: fecha(p.reserva.hasta) }))));
    });
    (e.favoritos || []).map(function (id) { return A.postulante(id); }).filter(Boolean).forEach(function (per) {
      var invs = A.invitacionesDeEmpresa(e.id, per.id), u = invs[invs.length - 1];
      var det = rellenar(G.favorita, { distrito: per.distrito, oficios: per.oficios.slice(0, 2).map(function (o) { return oficio(o).nombre; }).join(', ') }) +
        (u ? ' ' + rellenar(G.invito, { aviso: (A.aviso(u.avisoId) || {}).titulo || '', estado: G.estados[u.estado] || '' }) : '');
      filas.push(filaV('corazon', per.nombre, h(det), '<div class="fila-botones"><button class="btn btn-3 btn-chico" type="button" data-accion="invitar" data-id="' + h(per.id) + '">' + h(G.invitar) + '</button>' +
        '<button class="enlace" type="button" data-accion="favorito" data-id="' + h(per.id) + '">' + h(G.quitar) + '</button></div>'));
    });
    A.llamadosDe(e.id).forEach(function (ll) {
      var r = ll.respuestas, ids = Object.keys(r), si = ids.filter(function (k) { return r[k] === 'si'; }).length;
      var quienes = ids.map(function (k) { return A.postulante(k).nombre + ' ' + G.respuestas[r[k]]; }).join(', ');
      filas.push(filaV('chat', rellenar(G.llamada, { oficio: oficio(ll.oficio).nombre, cuando: ll.cuando }), h(mayuscula(quienes) + '.'), si < ids.length ? '<a class="btn btn-3 btn-chico" href="#/empresa/publicar">' + h(G.publicarlo) + '</a>' : ''));
    });
    return '<section class="bloque"><h2>' + h(G.titulo) + '</h2><p class="medio">' + h(G.bajada) + '</p>' +
      (filas.length ? '<div class="tarjeta-plana lista">' + filas.join('') + '</div><p class="chico medio">' + h(G.nota) + '</p>'
        : '<div class="tarjeta-plana"><div class="vacio">' + ic('libro', 'ic-24') + '<p>' + h(G.vacio) + '</p></div></div>') + '</section>';
  }
  function vistaPanelEmpresa() {
    var s = sesion();
    if (s.papel !== 'empresa') { ir('/entrar/empresa'); return ''; }
    if (!s.empresa) { ir('/empresa/datos'); return ''; }
    var e = s.empresa, cupo = A.cupoDelMes(e.id), nuevas = nuevasDe(e), pend = pendientesDelNegocio(e, cupo);
    var nombre = s.cuenta && s.cuenta.nombre ? s.cuenta.nombre.split(' ')[0] : '';
    var html = '<div class="vitrina"><div class="pagina">' +
      '<div class="enc"><div>' + lemaV(D.portada.empresa.ojo) + '<h1>' + h(saludoDeAhora() + (nombre ? ', ' + nombre : '')) + '</h1>' +
      '<p class="enc__bajada">' + h(rellenar(VN.bajada, { negocio: e.nombre, distrito: e.distrito, fecha: fechaConDia(E().hoy) })) + '</p></div></div>' +
      accionesDelNegocio(e, cupo, nuevas) + cifrasDelNegocio(e, nuevas) +
      '<div class="dos-col"><div class="columna-v"><section class="bloque"><h2>' + h(VN.porResolver) + '</h2>' +
      '<div class="tarjeta-plana lista">' + (pend.map(pendienteV).join('') || '<div class="vacio">' + ic('checkCirculo', 'ic-24') + '<p>' + h(VN.todoAlDia) + '</p></div>') + '</div></section>' +
      suGente(e) + '</div>' + logrosDelNegocio(e) + '</div></div></div>';
    return { sinMarco: true, html: html, montar: montarVitrina };
  }

  // ---------- Mis avisos, como la maqueta (etapa 3a) ----------
  // La tabla de sus avisos con lo que usó de su plan. El menú de cada fila hace lo que producción ya sabe hacer:
  // duplicar un aviso y el cartel no existen todavía (etapa 4).
  var filtroAv = '';
  var GRUPOS_AV = {
    abiertos: function (a) { return a.estado === 'activo'; },
    vencer: function (a) { return a.estado === 'activo' && a.vence - E().hoy <= VT.avisarVenceDias; },
    cerrados: function (a) { return a.estado !== 'activo'; },
    todos: function () { return true; },
  };
  function porVencer(a) { return a.estado === 'activo' && a.vence - E().hoy <= VT.avisarVenceDias; }
  function estadoDelAviso(a) {
    var V = VN.avisos;
    if (a.estado === 'cerrado') return estadoV('neutro', 'x', h(V.cerrado));
    if (a.estado === 'vencido') return estadoV('neutro', 'reloj', h(rellenar(V.vencioEl, { fecha: fechaDia(a.vence) })));
    if (a.estado === 'pausado') return estadoV('aviso', 'reloj', h(D.verificacion.pruebas.fichaRuc.textos.avisoPausado));
    if (a.estado === 'corrigiendo') return '<div class="doble">' + estadoV('aviso', 'nota', h(V.corrigiendo)) + '<span>' + h(rellenar(V.corrigiendoHasta, { fecha: fechaDia(a.corregirHasta) })) + '</span></div>';
    return porVencer(a) ? estadoV('aviso', 'reloj', h(textoVence(a.vence - E().hoy))) : estadoV('ok', 'checkCirculo', h(V.abierto));
  }
  function menuDelAviso(a) {
    var V = VN.avisos, id = 'menu-aviso-' + a.id, nombre = rellenar(V.opcionesDe, { aviso: a.titulo });
    var item = function (icono, texto, resto) { return resto.indexOf('href=') === 0 ? '<a role="menuitem" ' + resto + '>' + ic(icono) + h(texto) + '</a>' : '<button role="menuitem" type="button" ' + resto + '>' + ic(icono) + h(texto) + '</button>'; };
    return '<button class="btn-ico" type="button" popovertarget="' + id + '" aria-haspopup="menu" aria-label="' + h(nombre) + '">' + ic('puntos') + '</button>' +
      '<div id="' + id + '" class="menu" popover role="menu" aria-label="' + h(nombre) + '">' +
      (a.estado === 'corrigiendo' ? item('nota', V.corregirYPublicar, 'data-accion="corregir-aviso" data-aviso="' + a.id + '"') : '') +
      (a.estado === 'cerrado' || a.estado === 'vencido' ? item('subir', V.publicarOtraVez, 'data-accion="volver-a-publicar" data-aviso="' + a.id + '"') : '') +
      item('bandeja', V.verPostulantes, 'href="#/empresa/aviso/' + a.id + '"') +
      item('ojo', V.comoLoVen, 'href="#/aviso/' + a.id + '"') +
      (a.estado === 'activo' ? item('copiar', V.copiar, 'data-accion="compartir" data-id="' + a.id + '"') : '') +
      (porVencer(a) ? item('reloj', rellenar(V.renovar, { dias: P.duracionAvisoDias }), 'data-accion="renovar" data-aviso="' + a.id + '"') : '') +
      (a.estado === 'activo' ? '<hr>' + item('x', V.cerrar, 'class="enlace-peligro" data-accion="cerrar-aviso" data-aviso="' + a.id + '"') : '') +
      (a.estado === 'corrigiendo' ? '<hr>' + item('x', V.yaNoLoPublico, 'class="enlace-peligro" data-accion="terminar-correccion" data-aviso="' + a.id + '"') : '') + '</div>';
  }
  // Lo que no recibe postulaciones dice cuántas personas siguen esperando su respuesta: las de Le interesa y
  // Entrevista y, mientras se corrige, también las que no tienen respuesta (RF-TAL-23).
  function lineaDelAviso(a) {
    var V = VN.avisos, nuevos = A.sinRespuestaDeAviso(a).length;
    if (a.estado === 'activo') return nuevos ? (nuevos === 1 ? V.nuevoUno : rellenar(V.nuevos, { n: nuevos })) : V.sinNuevos;
    var sigue = A.enProcesoDeAviso(a).length + (a.estado === 'corrigiendo' ? nuevos : 0);
    return sigue ? (sigue === 1 ? V.sigueUno : rellenar(V.siguen, { n: sigue })) : V.nadieEspera;
  }
  function filaMiAviso(a, conVistas) {
    var V = VN.avisos, ps = A.postulacionesDeAviso(a.id).filter(sigueALaVista);
    var pg = partesDePago(a), jornadas = unicos(A.opcionesDe(a).map(function (x) { return x.jornada; }).filter(Boolean)).join(', ').toLowerCase();
    return '<tr><td><div class="doble"><a href="#/empresa/aviso/' + a.id + '">' + h(a.titulo) + '</a><span>' + h((jornadas ? mayuscula(jornadas) + '. ' : '') + pg.monto + ' ' + pg.por) + '</span></div></td>' +
      '<td><div class="doble"><span class="cuenta-t">' + ps.length + '</span><span>' + h(lineaDelAviso(a)) + '</span></div></td>' +
      '<td class="ocultar-cel num">' + (conVistas ? numero.format(A.cifrasDelAviso(a.id).vistas) : '<span class="suave">—</span>') + '</td>' +
      '<td class="ocultar-cel">' + (a.estado === 'cerrado' ? '<span class="suave">—</span>' : '<span class="nw">' + h(fechaConDia(a.vence)) + '</span>') + '</td>' +
      '<td>' + estadoDelAviso(a) + '</td><td class="der">' + menuDelAviso(a) + '</td></tr>';
  }
  function vistaMisAvisos() {
    var s = sesion();
    if (s.papel !== 'empresa') { ir('/entrar/empresa'); return ''; }
    if (!s.empresa) { ir('/empresa/datos'); return ''; }
    var e = s.empresa, V = VN.avisos, cupo = A.cupoDelMes(e.id), c = cupo.ciclo, hoy = E().hoy;
    var orden = { activo: 0, pausado: 1, corrigiendo: 2, vencido: 3, cerrado: 4 };
    var todos = avisosDelNegocio(e).sort(function (x, y) { return orden[x.estado] - orden[y.estado] || y.publicado - x.publicado; });
    var filtro = filtroAv || (todos.some(GRUPOS_AV.abiertos) ? 'abiertos' : 'todos');
    var lista = todos.filter(GRUPOS_AV[filtro]);
    var bajada = rellenar(c.pagado ? V.bajadaHasta : V.bajada, { plan: cupo.plan.nombre, usadas: cupo.usadas, total: cupo.total, mes: mes(hoy), fecha: fecha(c.hasta) }) +
      (cupo.quedan ? '' : ' ' + rellenar(V.siguiente, { precio: dinero.format(D.publicacionSuelta.precio) }) + (c.pagado ? '' : ' ' + rellenar(V.vuelven, { fecha: fecha(cupo.vuelven) })));
    var conVistas = A.derecho(e.id, 'cifrasDelAviso'), plan = D.planes.filter(function (p) { return p.derechos.cifrasDelAviso; })[0];
    var pildoras = '<fieldset class="pildoras" data-cambio="filtro-av"><legend>' + h(V.mostrar) + '</legend>' + V.filtros.map(function (f) {
      return '<label><input type="radio" name="filtro-av" value="' + f.clave + '"' + (f.clave === filtro ? ' checked' : '') + '>' + h(f.texto) + ' <span class="cuenta">' + todos.filter(GRUPOS_AV[f.clave]).length + '</span></label>';
    }).join('') + '</fieldset>';
    var html = '<div class="vitrina"><div class="pagina">' +
      '<div class="enc"><div><h1>' + h(V.titulo) + '</h1><p class="enc__bajada">' + h(bajada) + '</p></div>' +
      '<div class="enc__acciones"><a class="btn btn-1" href="#/empresa/publicar">' + ic('mas') + h(VN.publicar) + '</a></div></div>' +
      '<div class="barra-meta" role="meter" aria-valuemin="0" aria-valuemax="' + cupo.total + '" aria-valuenow="' + Math.min(cupo.usadas, cupo.total) + '" aria-label="' + h(V.medidor) + '"><i style="width:' + Math.min(100, cupo.usadas / cupo.total * 100) + '%"></i></div>' +
      pildoras + '<div class="tabla-caja"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>' + h(V.aviso) + '</th><th>' + h(V.postulantes) + '</th><th class="ocultar-cel">' + h(V.vistas) + '</th>' +
      '<th class="ocultar-cel">' + h(V.vence) + '</th><th>' + h(V.estado) + '</th><th><span class="oculto">' + h(V.opciones) + '</span></th></tr></thead><tbody>' +
      (lista.map(function (a) { return filaMiAviso(a, conVistas); }).join('') || '<tr><td colspan="6"><p class="vacio">' + h(todos.length ? V.vacio : V.vacioTodo) + '</p></td></tr>') + '</tbody></table></div></div>' +
      (todos.length && !conVistas ? '<div class="aviso-s info">' + ic('info') + '<div><p>' + h(rellenar(V.vistasConPlan, { plan: plan.nombre })) + '</p><div><a class="btn btn-3 btn-chico" href="#/empresa/planes">' + h(V.verPlanes) + '</a></div></div></div>' : '') +
      '</div></div>';
    return { sinMarco: true, html: html, montar: montarVitrina };
  }
  // «Postulantes» lleva al tablero del aviso con más personas por responder; si nadie espera, al último aviso
  // abierto; sin avisos, a Mis avisos. La bandeja de todos los avisos llega en la etapa 3b. Reemplaza la entrada
  // del historial: volver atrás no cae otra vez aquí.
  function irAPostulantes() {
    var s = sesion();
    if (s.papel !== 'empresa') { ir('/entrar/empresa'); return ''; }
    if (!s.empresa) { ir('/empresa/datos'); return ''; }
    var cuenta = {};
    nuevasDe(s.empresa).forEach(function (p) { cuenta[p.avisoId] = (cuenta[p.avisoId] || 0) + 1; });
    var id = Object.keys(cuenta).sort(function (x, y) { return cuenta[y] - cuenta[x]; })[0] ||
      (A.avisosActivosDe(s.empresa.id).slice().sort(function (x, y) { return y.publicado - x.publicado; })[0] || {}).id;
    location.replace('#' + (id ? '/empresa/aviso/' + id : '/empresa/avisos'));
    return '';
  }

  // Una cifra con su nombre: el número es el gráfico.
  function tile(nombre, valor, icon, nota) {
    return '<div class="cifra-tile"><span class="cifra-tile-nombre">' + icono(icon) + h(nombre) + '</span><span class="cifra-tile-valor">' + h(valor) + '</span><span class="nota">' + h(nota) + '</span></div>';
  }

  // ---------- Publicar un aviso: tres pasos ----------
  // 1. El puesto y sus textos. 2. Dónde se trabaja y las opciones: cada una con su tipo de
  // persona, horario, pago y vacantes. 3. Preguntas y revisión.
  var CLAVE_BORRADOR = 'coddvisor-talento-borrador-v2';
  var borrador = null;
  function cargosParaPublicar(b, e) {
    var l = A.buscarCargos('', 10, e.id).map(function (o) { return { clave: o.clave, texto: o.nombre }; });
    if (b.oficio && oficio(b.oficio) && !l.some(function (x) { return x.clave === b.oficio; })) l.push({ clave: b.oficio, texto: oficio(b.oficio).nombre });
    return l;
  }
  function opcionNueva(tipo) { return { tipo: tipo || '', jornada: '', sueldoTipo: 'fijo', min: '', max: '', periodo: 'mes', vacantes: 1 }; }
  function borradorNuevo(e) {
    return { paso: 1, oficio: '', titulo: '', descripcion: '', tareas: '', requisitos: '', sinExperiencia: false, preguntas: [],
      lugar: { modalidad: D.modalidades[0].clave, direccion: e.direccion || '', distrito: e.distrito, referencia: e.referencia || '' },
      nocturno: false, opciones: [opcionNueva('')], revisado: false };
  }
  function guardarBorrador() { try { localStorage.setItem(CLAVE_BORRADOR, JSON.stringify(borrador)); } catch (err) { /* sin almacenamiento */ } }
  function leerBorrador(e) {
    if (borrador) return borrador;
    try { var t = localStorage.getItem(CLAVE_BORRADOR); if (t) { borrador = JSON.parse(t); if (borrador.opciones) return borrador; } } catch (err) { /* sin almacenamiento */ }
    borrador = borradorNuevo(e);
    return borrador;
  }
  function textoDelBorrador(b) {
    return [b.titulo, b.descripcion, b.tareas, b.requisitos].concat(b.preguntas.map(function (q) { return q.texto; })).join(' ');
  }
  // El borrador con la forma de un aviso: así la vista previa usa las mismas piezas.
  // Cada opción guarda su id: así se compara lo que aceptó quien postuló con lo que dice ahora (decisión 7 del plan de
  // R8). Una opción nueva recibe un id que nunca tuvo el aviso, aunque se haya quitado otra.
  function avisoDelBorrador(b) {
    var pide = modalidad(b.lugar.modalidad).pideDireccion, previo = b.corrige && A.aviso(b.corrige);
    var usados = b.opciones.map(function (o) { return o.id; }).concat(previo ? A.opcionesDe(previo).map(function (o) { return o.id; }) : []).filter(Boolean), k = 0;
    function idNuevo() { do { k += 1; } while (usados.indexOf('o' + k) !== -1); usados.push('o' + k); return 'o' + k; }
    return {
      titulo: b.titulo.trim(), sinExperiencia: !!b.sinExperiencia, nocturno: !!b.nocturno,
      lugar: { modalidad: b.lugar.modalidad, direccion: pide ? b.lugar.direccion.trim() : '', distrito: b.lugar.distrito, referencia: pide ? b.lugar.referencia.trim() : '' },
      opciones: b.opciones.filter(function (o) { return o.tipo; }).map(function (o) {
        var min = Number(o.min) || 0;
        return { id: o.id || idNuevo(), tipo: o.tipo, jornada: o.jornada, vacantes: Number(o.vacantes) || 1,
          sueldo: { tipo: o.sueldoTipo, min: min, max: o.sueldoTipo === 'rango' ? (Number(o.max) || min) : min, periodo: o.periodo } };
      }),
    };
  }
  // ¿El pago de una opción cumple el mínimo de ley? Bloquea si está por debajo; a medio
  // tiempo avisa (no bloquea) si baja del sueldo mínimo completo.
  function revisarMinimo(o, nocturno) {
    if (!o.tipo || !o.jornada) return null;
    var tp = tipoPuesto(o.tipo);
    var min = A.minimoLegal(o.tipo, o.jornada, o.periodo, nocturno);
    var monto = Number(o.min);
    var deNoche = nocturno && !tp.practicas ? ' de noche' : '';
    if (min === null) {
      return { nivel: 'nota', texto: 'Con este horario, el pago no puede bajar de ' + plata(A.minimoLegal(o.tipo, o.jornada, 'hora', nocturno)) + ' por hora' + deNoche + '. Si paga al mes, que alcance para las horas que trabaja.' };
    }
    var frase = (tp.practicas ? 'La subvención mínima' : 'El mínimo de ley') + (o.periodo === 'hora' ? '' : ' para «' + o.jornada + '»') + deNoche + ' es ' + plata(min) + ' ' + periodo(o.periodo) + '.';
    if (!(monto > 0)) return { nivel: 'nota', texto: frase };
    if (monto < min - 0.001) return { nivel: 'error', texto: 'Está por debajo del mínimo. ' + frase };
    var j = D.horasPorJornada[o.jornada];
    if (!tp.practicas && j.avisarBajoElMinimo && o.periodo === 'mes' && monto < D.sueldoMinimo.mensual) {
      return { nivel: 'aviso', texto: 'Ojo: si son 4 horas o más al día, SUNAFIL ha pedido pagar el sueldo mínimo completo, ' + dinero.format(D.sueldoMinimo.mensual) + '. Confírmelo con su contador.' };
    }
    return { nivel: 'bien', texto: 'Cumple el mínimo de ley.' };
  }
  function avisoMinimo(o, nocturno) {
    var r = revisarMinimo(o, nocturno);
    if (!r) return '';
    return '<p class="minimo minimo-' + r.nivel + '">' + (r.nivel === 'bien' ? icono('check') : r.nivel === 'nota' ? '' : '<span aria-hidden="true">⚠</span> ') + h(r.texto) + '</p>';
  }
  // Una opción en el paso 2. Los nombres llevan su número: op0_tipo, op0_min…
  function editorOpcion(o, i, b) {
    var of = oficio(b.oficio);
    var tipos = of ? of.tipos : D.tiposDePuesto.map(function (t) { return t.clave; });
    var tp = tipoPuesto(o.tipo), p = 'op' + i + '_', varias = b.opciones.length > 1;
    return '<section class="tarjeta opcion-editor"><div class="fila entre"><h2 class="titulo-seccion" style="margin:0">' + icono('maletin') + (varias ? 'Opción ' + (i + 1) : 'A quién busca, horario y pago') + '</h2>' +
      (varias ? '<button class="boton-texto" type="button" data-accion="quitar-opcion" data-i="' + i + '">Quitar</button>' : '') + '</div>' +
      '<div class="campo"><span class="rotulo">A quién busca</span>' + chips(p + 'tipo', tipos.map(function (k) { return { clave: k, texto: tipoPuesto(k).nombre }; }), [o.tipo], 'radio') + '</div>' +
      (o.tipo ? '<div class="campo"><span class="rotulo">Horario</span>' + chips(p + 'jornada', tp.jornadas, [o.jornada], 'radio') + '</div>' +
        '<div class="campo"><span class="rotulo">' + h(tp.elPago.charAt(0).toUpperCase() + tp.elPago.slice(1)) + ' es</span>' + chips(p + 'st', [{ clave: 'fijo', texto: 'Un monto fijo' }, { clave: 'rango', texto: 'Un rango aproximado' }], [o.sueldoTipo], 'radio') + '</div>' +
        '<div class="fila" style="align-items:flex-end"><div class="campo" style="flex:1;min-width:7rem"><label for="' + p + 'min">' + (o.sueldoTipo === 'rango' ? 'Desde (S/)' : 'Monto (S/)') + '</label><input id="' + p + 'min" name="' + p + 'min" type="number" min="0" step="0.01" inputmode="decimal" value="' + h(o.min) + '"></div>' +
        (o.sueldoTipo === 'rango' ? '<div class="campo" style="flex:1;min-width:7rem"><label for="' + p + 'max">Hasta (S/)</label><input id="' + p + 'max" name="' + p + 'max" type="number" min="0" step="0.01" inputmode="decimal" value="' + h(o.max) + '"></div>' : '') +
        '<div class="campo" style="flex:1;min-width:7rem"><label for="' + p + 'vac">' + h(PA.pregunta) + '</label><input id="' + p + 'vac" name="' + p + 'vac" type="number" min="1" max="50" inputmode="numeric" value="' + h(o.vacantes) + '"></div></div>' +
        '<div class="campo" style="margin:0">' + chips(p + 'periodo', tp.practicas ? D.periodosSueldo.filter(function (x) { return x.clave === 'mes'; }) : D.periodosSueldo, [o.periodo], 'radio') + '</div>' +
        '<div id="' + p + 'minimo" aria-live="polite">' + avisoMinimo(o, b.nocturno) + '</div>' : '') + '</section>';
  }
  function vistaPublicar() {
    var s = sesion();
    if (s.papel !== 'empresa') { ir('/entrar/empresa'); return ''; }
    if (!s.empresa) { ir('/empresa/datos'); return ''; }
    var e = s.empresa;
    var b = leerBorrador(e);
    var cupo = A.cupoDelMes(e.id);
    var puede = A.puedePublicar(e);
    var espera = puede && e.primerAvisoEnRevision;
    if (espera) return '<div class="pila columna"><a class="boton-texto" href="#/empresa">← Mis avisos</a>' +
      '<div class="caja-aviso atencion"><span aria-hidden="true">⏳</span><p>Su primer aviso, «' + h(avisoDelBorrador(espera.borrador).titulo) + '», espera la revisión del equipo. Podrá publicar otro cuando salga.</p></div></div>';
    var tope = puede && !A.conRuc(e) && A.avisosActivosDe(e.id).length >= P.avisosActivosSinRuc;
    // Lo que se corrige dentro de su plazo se publica sin gastar (RF-TAL-23). Si el plazo pasó, se publica como uno nuevo.
    var corrige = b.corrige && A.aviso(b.corrige), VC = VN.corregir;
    if (corrige && !A.seCorrige(corrige)) corrige = null;
    var pasos = '<ol class="pasos" aria-label="Paso ' + b.paso + ' de 3">' + [1, 2, 3].map(function (i) { return '<li class="' + (i <= b.paso ? 'hecho' : '') + '"></li>'; }).join('') + '</ol>';
    var html = '<div class="rejilla-2 lado-al-final"><div class="cabeza"><a class="boton-texto" href="#/empresa">← Mis avisos</a>' + pasos;
    if (corrige) html += '<h1>' + h(VC.titulo) + '</h1><p class="nota">' + h(rellenar(VC.bajada, { fecha: fechaDia(corrige.corregirHasta), vence: fechaDia(corrige.vence) })) + '</p>';
    if (!puede) html += bloqueVerificacion(e);
    else if (corrige) html += '';
    else if (tope) html += '<div class="caja-aviso atencion"><span aria-hidden="true">⚠</span><p>Ya tiene ' + P.avisosActivosSinRuc + ' avisos activos. Para publicar más a la vez, <a href="#/empresa/datos">registre su RUC</a> o cierre uno.</p></div>';
    else if (!cupo.quedan) html += '<p class="nota">Usó sus ' + cupo.total + ' publicaciones de ' + h(mes(E().hoy)) + '. Puede publicar este por ' + h(dinero.format(D.publicacionSuelta.precio)) + ' o <a href="#/empresa/planes">ver planes</a>.</p>';
    else html += '<p class="nota">Le ' + (cupo.quedan === 1 ? 'queda 1 publicación gratis' : 'quedan ' + cupo.quedan + ' publicaciones gratis') + ' en ' + h(mes(E().hoy)) + '.</p>';
    html += '</div><aside class="lado fijo solo-pc"><h2>Así se verá</h2><div id="vista-previa">' + vistaPrevia(b, e) + '</div>' +
      '<p class="nota">Se arma mientras escribe. Recibe postulaciones por ' + P.duracionAvisoDias + ' días.</p></aside><div class="cuerpo">';
    if (b.paso === 1) {
      html += '<form data-form="paso1" data-vivo="paso1"><h1>¿Qué puesto busca?</h1><p class="ayuda">Elija el puesto y le armamos el aviso; puede cambiar todo. En el paso siguiente pone dónde es, el horario y el pago, y puede ofrecer más de una opción.</p>' +
        '<div class="campo"><label for="buscar-cargo">Puesto</label><div class="predice"><input id="buscar-cargo" type="search" name="buscarCargo" placeholder="Escriba el puesto: cajero, mozo, contador..." autocomplete="off" role="combobox" aria-expanded="false" aria-autocomplete="list" aria-controls="lista-cargo" data-predice="publicar"><ul class="predice-lista" id="lista-cargo" role="listbox" hidden></ul></div>' +
        '<p class="nota">Los más pedidos:</p><div id="publicar-oficios">' + chips('oficio', cargosParaPublicar(b, e), [b.oficio], 'radio') + '</div>' +
        (b.oficio && oficio(b.oficio) ? '<p class="nota">' + h(A.areaDe(oficio(b.oficio)).nombre) + (oficio(b.oficio).deArea ? '. Es la plantilla general del área: ajústela a su puesto.' : '') + '</p>' : '') +
        '<button class="boton-texto" type="button" data-accion="cargo-nuevo">¿No está su puesto? Sume uno</button></div>' +
        (b.oficio ? '<div class="campo"><label for="pt">Título del aviso</label><input id="pt" name="titulo" type="text" maxlength="80" required value="' + h(b.titulo) + '"></div>' +
          '<div class="campo"><label for="pd">Descripción</label><textarea id="pd" name="descripcion">' + h(b.descripcion) + '</textarea></div>' +
          '<div class="campo"><label for="pta">Qué hará (una tarea por línea)</label><textarea id="pta" name="tareas">' + h(b.tareas) + '</textarea></div>' +
          '<div class="campo"><label for="pr">Qué busca (uno por línea)</label><textarea id="pr" name="requisitos">' + h(b.requisitos) + '</textarea></div>' +
          '<label class="check"><input type="checkbox" name="sinExperiencia"' + (b.sinExperiencia ? ' checked' : '') + '> Acepto personas sin experiencia (su primer trabajo)</label>' +
          '<div class="campo"><label for="pcon">Tipo de contrato</label><select id="pcon" name="contrato"><option value="">Según a quién busca (lo normal)</option>' + D.contratos.filter(function (c) { return !c.paraTipos.length || c.paraTipos.indexOf('practicas_pre') === -1; }).map(function (c) { return '<option value="' + h(c.clave) + '"' + (b.contrato === c.clave ? ' selected' : '') + '>' + h(c.texto) + '</option>'; }).join('') + '</select></div>' +
          '<button class="boton ancho separado" type="submit">Siguiente: dónde, horario y pago</button>' : '') + '</form>';
    } else if (b.paso === 2) {
      var l = b.lugar, mod = modalidad(l.modalidad);
      var practicas = b.opciones.some(function (o) { return o.tipo && tipoPuesto(o.tipo).practicas; });
      html += '<form data-form="paso2" data-vivo="paso2"><h1>Dónde, horario y pago</h1><p class="ayuda">El pago es obligatorio en cada opción: así le llegan personas que ya aceptan sus condiciones. El sueldo mínimo es ' + h(dinero.format(D.sueldoMinimo.mensual)) + ' al mes desde el ' + h(D.sueldoMinimo.desde) + '.</p>' +
        '<section class="tarjeta"><h2 class="titulo-seccion">' + icono('pin') + '¿Dónde se trabaja?</h2>' +
        '<div class="campo">' + chips('modalidad', D.modalidades, [l.modalidad], 'radio') + '<p class="nota">' + h(mod.explica) + '</p></div>' +
        '<div class="campos-dos">' + (mod.pideDireccion ? '<div class="campo"><label for="ldir">Dirección del local</label><input id="ldir" name="direccion" type="text" maxlength="120" placeholder="Av. Los Trigales 245" value="' + h(l.direccion) + '"></div>' : '') +
        '<div class="campo"><label for="sd">Distrito o ciudad</label><select id="sd" name="distrito">' + opcionesLugar(l.distrito, false) + '</select></div>' +
        (mod.pideDireccion ? '<div class="campo ancho-total" style="margin:0"><label for="lref">Referencia <span class="nota">(opcional)</span></label><input id="lref" name="referencia" type="text" maxlength="120" value="' + h(l.referencia) + '"></div>' : '') + '</div>' +
        (mod.pideDireccion ? '<p class="nota" style="margin:var(--espacio-2) 0 0">' + icono('escudo') + 'En el aviso se ve el distrito y la zona de su mapa. La dirección exacta la ve quien usted invite a una entrevista.</p>' : '') + '</section>' +
        (practicas ? '<div class="caja-aviso info"><span aria-hidden="true">🎓</span><div><p><strong>Las prácticas no son un contrato de trabajo.</strong> Antes de que empiece, su negocio tiene que:</p><ul>' +
          D.practicas.obligaciones.map(function (o) { return '<li>' + h(o) + '</li>'; }).join('') + '</ul></div></div>' : '') +
        b.opciones.map(function (o, i) { return editorOpcion(o, i, b); }).join('') +
        (b.opciones.length < D.maximoOpcionesPorAviso ? '<p><button class="boton-texto" type="button" data-accion="sumar-opcion">+ Ofrecer otra opción: medio tiempo, por horas o prácticas, cada una con su pago</button></p>' : '') +
        '<label class="check"><input type="checkbox" name="nocturno"' + (b.nocturno ? ' checked' : '') + '> Parte del horario es de noche, entre las 10 p. m. y las 6 a. m.</label>' +
        '<p class="nota">De noche, la ley sube el mínimo un ' + Math.round(D.sueldoMinimo.recargoNocturno * 100) + ' %: ' + h(plata(D.sueldoMinimo.mensual * (1 + D.sueldoMinimo.recargoNocturno))) + ' al mes a tiempo completo.</p>' +
        '<div class="error-campo" data-error hidden></div>' +
        '<div class="fila"><button class="boton-3" type="button" data-accion="paso" data-paso="1">Atrás</button><button class="boton" type="submit" style="flex:1">Siguiente: revisar</button></div></form>';
    } else {
      var disc = A.tieneFrase(textoDelBorrador(b), D.frasesQueDiscriminan);
      var estafa = A.tieneFrase(textoDelBorrador(b), D.frasesDeEstafa);
      html += '<form data-form="paso3" data-vivo="paso3"><h1>Preguntas y revisión</h1><p class="ayuda">Preguntas de sí o no para ordenar a quienes postulan. Nadie queda fuera por responder distinto: usted decide.</p>' +
        b.preguntas.map(function (q, i) {
          return '<div class="tarjeta" style="margin-bottom:var(--espacio-2)"><label for="pq' + i + '">Pregunta ' + (i + 1) + '</label><input id="pq' + i + '" name="q' + i + '" type="text" value="' + h(q.texto) + '">' +
            '<div class="fila entre" style="margin-top:var(--espacio-2)"><label class="fila" style="margin:0;font-weight:normal">Busca que respondan <select name="b' + i + '" style="width:auto"><option value="si"' + (q.buena === 'si' ? ' selected' : '') + '>Sí</option><option value="no"' + (q.buena === 'no' ? ' selected' : '') + '>No</option><option value=""' + (!q.buena ? ' selected' : '') + '>Me da igual</option></select></label>' +
            '<button class="boton-texto" type="button" data-accion="quitar-pregunta" data-i="' + i + '">Quitar</button></div></div>';
        }).join('') +
        (b.preguntas.length < P.maxPreguntasPorAviso
          ? '<p><button class="boton-texto" type="button" data-accion="sumar-pregunta">+ Sumar una pregunta</button></p>'
          : '<p class="nota">Con ' + P.maxPreguntasPorAviso + ' preguntas basta: cada una de más hace que menos personas postulen.</p>') +
        (disc ? '<div class="caja-aviso peligro" role="alert"><span aria-hidden="true">⚠</span><div><p><strong>Revise estas palabras: ' + h(disc.join(', ')) + '.</strong> La ley prohíbe pedir edad, sexo, aspecto o estado civil en un aviso. Cámbielas si son un requisito.</p>' +
          '<label class="check"><input type="checkbox" name="revisado"' + (b.revisado ? ' checked' : '') + '> Revisé el texto: no es un requisito para contratar</label></div></div>' : '') +
        (estafa ? '<div class="caja-aviso atencion" role="alert"><span aria-hidden="true">⚠</span><p>Su aviso menciona <strong>' + h(estafa.join(', ')) + '</strong>. En Coddvisor nunca se le cobra al postulante: ni uniforme, ni examen, ni curso. Si lo da usted, dígalo así: «le damos el uniforme».</p></div>' : '') +
        '<div class="solo-celular"><h2 class="separado">Así se verá</h2>' + vistaPrevia(b, e) + '</div>' +
        (corrige ? '<p class="nota">' + h(VC.noGasta) + '</p>' : '<p class="nota">Recibe postulaciones por ' + P.duracionAvisoDias + ' días. Después vence solo y lo renueva con un toque. ' +
        (cupo.quedan ? 'Será su publicación ' + (cupo.usadas + 1) + ' de ' + cupo.total + ' de ' + h(mes(E().hoy)) + '.' : 'Ya usó las publicaciones de su plan este mes: esta cuesta ' + h(dinero.format(D.publicacionSuelta.precio)) + ', IGV incluido.') + '</p>') +
        '<div class="fila separado"><button class="boton-3" type="button" data-accion="paso" data-paso="2">Atrás</button><button class="boton" type="submit" style="flex:1"' + ((disc && !b.revisado) || (tope && !corrige) || !puede ? ' disabled' : '') + '>' +
        (!puede ? 'Publique cuando su negocio esté verificado' : corrige ? h(VC.publicar) : cupo.quedan ? 'Publicar aviso' : 'Publicar por ' + h(dinero.format(D.publicacionSuelta.precio))) + '</button></div></form>';
    }
    return html + '</div></div>';
  }
  // Cómo se verá el aviso: las mismas piezas que ve quien busca trabajo, con lo escrito hasta ahora.
  function vistaPrevia(b, e) {
    var a = avisoDelBorrador(b);
    return '<div class="tarjeta"><h3>' + h(a.titulo || 'El título de su aviso') + '</h3><p class="ayuda" style="margin:0">' + h(e.nombre) + '</p>' +
      (a.opciones.length ? '<div class="pila-chica separado-chico">' + a.opciones.map(function (o) { return filaOpcion(o); }).join('') + '</div>' : '<p class="nota">A quién busca, el horario y el pago aparecen aquí.</p>') +
      '<div class="fila" style="margin-top:var(--espacio-2)">' + insignia(e) + '<span class="etiqueta">' + icono('pin') + h(dondePublico(a)) + '</span>' + (a.sinExperiencia ? '<span class="etiqueta etiqueta-correcta">Acepta sin experiencia</span>' : '') + '</div>' +
      (b.descripcion ? '<p class="separado">' + h(b.descripcion) + '</p>' : '') +
      (lineas(b.tareas).length ? '<h3>Qué hará</h3><ul>' + lineas(b.tareas).map(function (t) { return '<li>' + h(t) + '</li>'; }).join('') + '</ul>' : '') + '</div>';
  }

  // ---------- Tablero de postulantes ----------
  // Retirar revoca el permiso: el negocio deja de ver a la persona en todas partes.
  function sigueALaVista(p) { return p.etapa !== 'retirada'; }
  function vistaTablero(id, consulta) {
    var s = sesion();
    var a = A.aviso(id);
    if (s.papel !== 'empresa' || !s.empresa || !a || a.empresaId !== s.empresa.id) { ir('/empresa'); return ''; }
    // Mirar la lista no es leer a nadie: se anota «la vio» al abrir su ficha (RF-TAL-10). Quien retiró ya no está (RF-TAL-09).
    // Cada postulación va en la columna de lo que se lee: la que esperaba en un aviso que terminó ya no está entre las
    // nuevas y no recibe toques (RF-TAL-23). De la más reciente a la más antigua, sin orden que elegir (RF-TAL-21).
    var ps = A.postulacionesDeAviso(id).filter(sigueALaVista).map(function (p) { return { p: p, etapa: A.lecturaDe(p) }; })
      .sort(function (x, y) { return y.p.fecha - x.p.fecha; });
    var col = consulta.col || 'nueva';
    var contratados = ps.filter(function (x) { return x.etapa === 'contratado'; }).length;
    function mini(x) {
      var p = x.p;
      var per = A.postulante(p.postulanteId);
      var resto = p.fecha + P.plazoRespuestaDias - E().hoy;
      var opP = A.opcionDe(a, p.opcionId);
      var botones = {
        nueva: [['interesa', '♥ Me interesa', 'amor'], ['reserva', '★ Para la próxima'], ['descartado', '✕ Esta vez no']],
        interesa: [['entrevista', 'Entrevista'], ['contratado', 'Contratar'], ['reserva', '★ Para la próxima'], ['descartado', '✕ Esta vez no']],
        entrevista: [['contratado', 'Contratar'], ['reserva', '★ Para la próxima'], ['descartado', '✕ Esta vez no']],
        contratado: [],
      }[p.etapa] || [];
      return '<article class="tarjeta"><div class="aviso-cabeza">' + avatar(per.nombre) + '<h4><a href="#/empresa/postulante/' + p.id + '">' + h(per.nombre) + '</a></h4></div>' +
        '<div class="nota">' + h(per.distrito) + ', ' + h(experiencia(per.experiencia).toLowerCase()) + '</div>' +
        (A.opcionesDe(a).length > 1 ? '<div><span class="etiqueta etiqueta-marca">' + h(nombreOpcion(opP)) + '</span></div>' : '') +
        (per.cv ? '<div class="nota">📎 Con CV</div>' : '') +
        (p.etapa === 'nueva' ? '<div class="nota" style="color:' + (resto <= 3 ? 'var(--error)' : 'var(--texto-3)') + '">Responda en ' + resto + (resto === 1 ? ' día' : ' días') + '</div>' : '') +
        '<div class="acciones-mini">' + botones.map(function (b) { return '<button type="button" class="' + (b[2] || '') + '" data-accion="gesto" data-gesto="' + b[0] + '" data-pid="' + p.id + '">' + h(b[1]) + '</button>'; }).join('') +
        '<button type="button" data-accion="ver" data-pid="' + p.id + '">Ver</button></div></article>';
    }
    var html = '<div class="pila"><a class="boton-texto" href="#/empresa">← Mis avisos</a>' +
      '<div class="fila entre"><div><h1>' + h(a.titulo) + '</h1>' + pagoResumen(a) + '</div>' +
      '<div class="fila"><a class="boton-3" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent('Estamos buscando: ' + a.titulo + '. Postular no le cuesta nada: ' + location.href.split('#')[0] + '#/aviso/' + a.id) + '">Compartir por WhatsApp</a>' +
      (a.estado === 'activo' ? '<button class="boton-texto" type="button" data-accion="cerrar-aviso" data-aviso="' + a.id + '">Cerrar aviso</button>' : '') + '</div></div>';
    var VTB = VN.tablero;
    if (a.estado === 'corrigiendo') html += '<div class="caja-aviso atencion"><span aria-hidden="true">' + icono('nota') + '</span><div><p>' + h(rellenar(VTB.corrigiendo, { fecha: fechaDia(a.corregirHasta) })) + '</p>' +
      '<p><button class="boton" type="button" data-accion="corregir-aviso" data-aviso="' + a.id + '">' + h(VN.avisos.corregirYPublicar) + '</button></p></div></div>';
    if (a.estado === 'cerrado' || a.estado === 'vencido') html += '<div class="caja-aviso info"><span aria-hidden="true">' + icono('info') + '</span><p>' +
      h((a.estado === 'cerrado' ? VTB.cerro : rellenar(VTB.vencio, { fecha: fechaDia(a.vence) })) + ' ' + VTB.siguen) + '</p></div>';
    // El tercer filtro: mientras el equipo no lea el primer aviso, la página lo dice.
    if (a.leidoPorEquipo === false && a.estado === 'activo') {
      var textoPrimero = E().hoy === a.publicado ? D.verificacion.primerAviso.conRuc : D.verificacion.primerAviso.conRucDespues;
      html += '<div class="caja-aviso info" role="status"><span aria-hidden="true">👤</span><div><p>' + h(textoPrimero) + '</p>' +
        notaDelEquipo() + '</div></div>';
    }
    if (a.estado === 'activo' && contratados > 0 && contratados < a.vacantes) {
      html += '<div class="caja-aviso info" role="status"><span aria-hidden="true">' + icono('usuarios') + '</span><p>' + h(rellenar(a.vacantes - contratados === 1 ? PA.panelUnaMas : PA.panel, { puesto: a.titulo, k: contratados, n: a.vacantes, m: a.vacantes - contratados })) + '</p></div>';
    }
    if (a.estado === 'activo' && contratados >= a.vacantes) {
      html += '<div class="caja-aviso bien"><span aria-hidden="true">✓</span><div><p>' + h(rellenar(Number(a.vacantes) === 1 ? PA.panelCompletoUna : PA.panelCompleto, { puesto: a.titulo, n: a.vacantes })) + ' Les avisaremos a los demás con un mensaje amable.</p><p><button class="boton-2" type="button" data-accion="cerrar-aviso" data-aviso="' + a.id + '">Cerrar y avisar</button></p></div></div>';
    }
    html += cifrasAvisoHtml(a);
    // Con varias opciones, cuántas personas postularon a cada una.
    if (A.opcionesDe(a).length > 1) {
      html += '<div class="fila" aria-label="Postulantes por opción">' + A.opcionesDe(a).map(function (o) {
        var n = ps.filter(function (x) { return A.opcionDe(a, x.p.opcionId).id === o.id; }).length;
        return '<span class="etiqueta">' + h(nombreOpcion(o)) + ': <strong class="cifra">' + n + '</strong> ' + (n === 1 ? 'postulante' : 'postulantes') + '</span>';
      }).join('') + '</div>';
    }

    if (ps.length) html += '<p class="nota">' + icono('info') + h(VTB.abrir) + '</p>';
    // Computadora: columnas.
    html += '<div class="tablero">' + ETAPAS_EMPRESA.map(function (et) {
      var lista = ps.filter(function (x) { return x.etapa === et.clave; });
      return '<section class="columna-tablero col-' + et.clave + '" aria-label="' + h(et.texto) + '"><h3><span><span class="punto-columna"></span>' + h(et.texto) + '</span><span class="cifra">' + lista.length + '</span></h3>' +
        (lista.length ? lista.map(mini).join('') : '<p class="vacio">' + (et.clave === 'nueva' ? 'Sin postulaciones nuevas.' : 'Nadie por ahora.') + '</p>') + '</section>';
    }).join('') + '</div>';

    // Celular: la lista de una columna. Nadie se abre solo: abrir gasta una lectura del día (RF-TAL-10).
    html += '<div class="tarjetero"><nav class="selector-columnas" aria-label="Columnas">' + ETAPAS_EMPRESA.map(function (et) {
      var n = ps.filter(function (x) { return x.etapa === et.clave; }).length;
      return '<a class="' + (et.clave === col ? 'boton-2' : 'boton-3') + '" href="#/empresa/aviso/' + a.id + '?col=' + et.clave + '"' + (et.clave === col ? ' aria-current="page"' : '') + '>' + h(et.texto) + ' (' + n + ')</a>';
    }).join('') + '</nav>';
    var deCol = ps.filter(function (x) { return x.etapa === col; });
    if (deCol.length) html += deCol.map(mini).join('');
    else html += col === 'nueva' ? '<div class="tarjeta"><p>Revisó a todos los nuevos.</p><p class="ayuda">Cuando llegue alguien más, aparecerá aquí.</p></div>' : '<p class="vacio">Nadie por ahora.</p>';
    html += '</div>';

    var cerradas = ps.filter(function (x) { return ['sin_respuesta', 'cerrada', 'aviso_vencido'].indexOf(x.etapa) !== -1; });
    if (cerradas.length) {
      html += '<details class="tarjeta"><summary>Cerradas (' + cerradas.length + ')</summary><table class="tabla-simple"><tbody>' + cerradas.map(function (x) {
        var p = x.p, desde = p.etapa === 'nueva' ? A.finDeLaEspera(p) : p.movida;
        return '<tr><td>' + h(A.postulante(p.postulanteId).nombre) + '</td><td>' + h({ sin_respuesta: 'Se cerró sin respuesta', cerrada: 'Aviso cerrado', aviso_vencido: 'El aviso venció' }[x.etapa]) + '</td><td>' + h(cuando(desde)) + '</td></tr>';
      }).join('') + '</tbody></table></details>';
    }
    return { html: html + '</div>' };
  }
  // Lo que se le manda a alguien de confianza: cuándo y dónde, no solo el lugar.
  function textoAvisoConfianza(p, l, e) {
    var en = p.entrevista;
    var cuandoEs = en ? ' el ' + new Date(en.dia + 'T00:00:00Z').toLocaleDateString(D.pais.idioma, { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }) + (en.hora ? ' a las ' + en.hora : '') : '';
    var donde = en && en.lugar ? en.lugar : l.direccion + ', ' + l.distrito;
    return 'Voy a una entrevista de trabajo' + cuandoEs + ' en ' + donde + ' (' + e.nombre + '). Te aviso cuando llegue y cuando salga.';
  }
  // La asistencia a citas, como la ve el negocio al que postuló, con su espejo al lado. Tono neutro.
  function bloqueAsistencia(per, emp) {
    var T = CITA.asistencia.textos, c = A.asistenciaDePersona(per.id);
    var suya = c.alcanza ? rellenar(T.persona, { x: c.x, n: c.n }) + (c.conRacha ? ' ' + rellenar(T.racha, { m: c.m }) : '') : T.pocas;
    var mia = '';
    if (emp) {
      var d = A.asistenciaDeNegocio(emp.id);
      mia = d.alcanza ? rellenar(T.espejo, { x: d.x, n: d.n }) + (d.conRacha ? ' ' + rellenar(T.espejoRacha, { m: d.m }) : '') : T.espejoPocas;
      // El espejo también dice los periodos de prueba cerrados poco después de un aviso con nombre.
      var k = A.cierresTrasAviso(emp.id), TP = P2.primeraSemana.textos;
      if (k) mia += ' ' + rellenar(k === 1 ? TP.espejoCierresUno : TP.espejoCierres, { k: k });
    }
    return '<div class="separado-chico"><p class="nota" style="margin:0">' + icono('calendario') + '<strong>Entrevistas en Talento:</strong> ' + h(suya) + '</p>' +
      (mia ? '<p class="nota" style="margin:0">' + h(mia) + '</p>' : '') +
      '<details class="nota"><summary>¿Cómo se cuenta?</summary><p style="margin:0">' + h(T.ayuda) + '</p></details></div>';
  }
  function fichaPostulante(p, per) {
    var a = A.aviso(p.avisoId);
    var emp = sesion().empresa, fav = !!(emp && (emp.favoritos || []).indexOf(per.id) !== -1);
    return '<div class="aviso-cabeza">' + avatar(per.nombre, true) + '<div><h2 style="margin:0">' + h(per.nombre) + '</h2><p class="ayuda" style="margin:0">' + icono('pin') + h(per.distrito) + '. Postuló ' + h(cuando(p.fecha)) + '.</p></div></div>' +
      '<div class="fila" style="margin:var(--espacio-3) 0"><span class="etiqueta">' + h(estudiosTexto(per.estudios)) + '</span><span class="etiqueta">' + h(experiencia(per.experiencia)) + '</span>' + disponibilidadDe(per).map(function (d) { return '<span class="etiqueta">' + h(d) + '</span>'; }).join('') + '</div>' +
      '<p class="nota">Busca: ' + h(per.oficios.map(function (o) { return oficio(o).nombre; }).join(', ')) + '</p>' +
      bloqueAsistencia(per, emp) +
      A.historialEnEmpresa(a.empresaId, per.id, p.id).map(function (x) { return '<p class="nota" style="margin:0">' + icono('reloj') + 'No siguió con esta persona para ' + h(A.aviso(x.avisoId).titulo) + ' el ' + h(fecha(x.movida)) + (x.motivo ? ': ' + h(A.textoMotivoParaElNegocio(x.motivo)) : '') + '.</p>'; }).join('') +
      (p.foco ? '<p class="foco-postulante">' + icono('ojo') + h(textoFoco(p.foco)) + '</p>' : '') +
      (p.foco && emp && !emp.vioNotaFoco ? '<div class="caja-aviso info"><span aria-hidden="true">💡</span><div><p>' + h(CR.notaPrimeraVez) + '</p><p><button class="boton-texto" type="button" data-accion="nota-foco-vista">Entendido</button></p></div></div>' : '') +
      bloqueExtra(per) + bloqueConfirmaciones(per) +
      '<p style="margin:var(--espacio-2) 0 0"><button class="boton-texto" type="button" data-accion="favorito" data-id="' + h(per.id) + '">' + icono('corazon') + (fav ? 'Guardada para volver a llamar. Quitar' : 'Guardar para volver a llamar') + '</button> <span class="nota">Solo usted lo ve.' + (fav ? ' <a href="#/empresa">Ver todas mis guardadas</a>' : '') + '</span></p>' +
      '<div class="separado-chico"><span class="rotulo">Postuló a</span>' + filaOpcion(A.opcionDe(a, p.opcionId)) + '</div>' +
      (p.mensaje ? '<blockquote class="tarjeta" style="margin:var(--espacio-3) 0;background:var(--superficie)">«' + h(p.mensaje) + '»</blockquote>' : '') +
      (a.preguntas.length ? '<div>' + a.preguntas.map(function (q, i) {
        // Solo lleva ✓ la respuesta que el negocio dijo buscar; si le da igual, va sin marca.
        var r = p.respuestas[i], bien = !!q.buena && r === q.buena;
        return '<div class="respuesta-filtro"><span>' + h(q.texto) + '</span><strong style="color:' + (bien ? 'var(--correcto)' : 'var(--texto-2)') + '">' + (bien ? '✓ ' : '') + (r === 'si' ? 'Sí' : r === CR.respuestaParaDespues.clave ? 'Lo contará en la entrevista' : 'No') + '</strong></div>';
      }).join('') + '</div>' : '') +
      cvHtml(p.cv || per.cv) + docsHtml(p.documentos);
  }
  // Los CV y documentos de ejemplo traen un PDF mínimo, armado al abrir el prototipo, para poder probar ver y descargar.
  function pdfDemo(titulo, lineas) {
    function txt(t) { return String(t).replace(/[\\()]/g, '\\$&').replace(/[\u0080-\u00ff]/g, function (c) { return '\\' + c.charCodeAt(0).toString(8); }).replace(/[^\u0000-\u00ff]/g, '?'); }
    var flujo = 'BT /F1 20 Tf 50 780 Td (' + txt(titulo) + ') Tj /F1 12 Tf' + lineas.map(function (l) { return ' 0 -22 Td (' + txt(l) + ') Tj'; }).join('') + ' ET';
    var objs = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
      '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
      '<< /Length ' + flujo.length + ' >>\nstream\n' + flujo + '\nendstream', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'];
    var salida = '%PDF-1.4\n', pos = [];
    objs.forEach(function (o, i) { pos.push(salida.length); salida += (i + 1) + ' 0 obj\n' + o + '\nendobj\n'; });
    var xref = salida.length;
    salida += 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n' + pos.map(function (p) { return ('0000000000' + p).slice(-10) + ' 00000 n \n'; }).join('') +
      'trailer\n<< /Size ' + (objs.length + 1) + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF';
    return new Blob([salida], { type: 'application/pdf' });
  }
  function sembrarArchivosDemo() {
    function falta(x) { return x && x.archivoId && /^demo-/.test(x.archivoId) && !Archivos.blob(x.archivoId); }
    E().postulantes.forEach(function (per) {
      if (falta(per.cv)) {
        Archivos.guardar(per.cv.archivoId, pdfDemo('CV de ' + per.nombre, ['Ejemplo del prototipo de Coddvisor Talento.', 'Vive en ' + per.distrito + '.',
          'Busca: ' + per.oficios.map(function (o) { return oficio(o).nombre; }).join(', ') + '.', 'Estudios: ' + estudiosTexto(per.estudios) + '.', 'Experiencia: ' + experiencia(per.experiencia) + '.']));
      }
      (per.documentos || []).forEach(function (d) {
        if (falta(d)) Archivos.guardar(d.archivoId, pdfDemo(tipoDoc(d.clase).texto, ['Documento de ejemplo del prototipo.', 'Titular: ' + per.nombre + '.']));
      });
    });
  }
  // El CV que se quiere ver: el que se está editando, el del perfil o el que vino en una postulación.
  function buscarCv(archivoId) {
    var s = sesion(), propio = cvVigente(s.postulante);
    if (!archivoId) return propio;
    var todos = [propio, cvPostulacion];
    E().postulantes.forEach(function (x) { todos.push(x.cv); });
    E().postulaciones.forEach(function (x) { todos.push(x.cv); });
    return todos.filter(function (c) { return c && c.archivoId === archivoId; })[0];
  }
  function cvHtml(cv) {
    if (!cv) return '<p class="nota separado">Sin CV: postuló con su perfil.</p>';
    return '<div class="separado">' + tarjetaArchivo(cv) + (tieneArchivo(cv) ? '' : '<p class="nota">En el prototipo no se guardó el archivo.</p>') + '</div>';
  }
  // ---------- Un postulante, visto por el negocio ----------
  function vistaPostulanteEmpresa(id) {
    var s = sesion();
    var p = A.postulacion(id);
    if (!p || s.papel !== 'empresa' || !s.empresa || A.aviso(p.avisoId).empresaId !== s.empresa.id) { ir('/empresa'); return ''; }
    if (!sigueALaVista(p)) { ir('/empresa/aviso/' + p.avisoId); return ''; }
    if (!p.vista) { p.vista = E().hoy; A.guardar(); }
    var per = A.postulante(p.postulanteId), a = A.aviso(p.avisoId);
    var conversan = ['interesa', 'entrevista', 'contratado'].indexOf(p.etapa) !== -1;
    var botones = {
      nueva: [['interesa', '♥ Me interesa', 'boton-2'], ['reserva', '★ Para la próxima', 'boton-3'], ['descartado', '✕ Esta vez no', 'boton-3']],
      interesa: [['entrevista', 'Invitar a entrevista', 'boton-2'], ['contratado', 'Contratar', 'boton-2'], ['reserva', '★ Para la próxima', 'boton-3'], ['descartado', '✕ Esta vez no', 'boton-3']],
      entrevista: [['contratado', 'Contratar', 'boton-2'], ['reserva', '★ Para la próxima', 'boton-3'], ['descartado', '✕ Esta vez no', 'boton-3']],
    }[A.lecturaDe(p)] || [];
    var estado = ETAPAS_EMPRESA.filter(function (x) { return x.clave === p.etapa; })[0];
    var huboEntrevista = p.historial.some(function (x) { return x.etapa === 'entrevista'; });
    // Mientras el primer día está en curso, su tarjeta va arriba: es lo que el negocio tiene que marcar.
    var pdEnCurso = p.etapa === 'contratado' && A.primerDiaEnCurso(p), antesDeLlegar = pdEnCurso && !A.yaLlego(p);
    return '<div class="pila"><a class="boton-texto" href="#/empresa/aviso/' + a.id + '">← ' + h(a.titulo) + '</a><div class="rejilla-2 lado-al-final"><div class="cuerpo pila">' +
      (pdEnCurso ? bloquePrimerDia(p) : '') + bloqueOfertaNegocio(p) +
      '<section class="tarjeta">' + (estado ? '<span class="etiqueta etiqueta-marca">' + h(estado.texto) + '</span>' : '') + fichaPostulante(p, per) +
      '<div class="fila separado">' + botones.map(function (b) { return '<button class="' + b[2] + '" type="button" data-accion="gesto" data-gesto="' + b[0] + '" data-pid="' + p.id + '">' + h(b[1]) + '</button>'; }).join('') + '</div>' +
      (p.etapa === 'descartado' && p.motivo ? '<p class="nota">Motivo que recibió: ' + h(A.textoMotivo(p.motivo)) + '.</p>' : '') +
      (p.etapa === 'reserva' ? '<p class="nota">' + h({ ofrecida: 'Le ofreció su lista de reserva: espera su respuesta.', aceptada: 'Está en su lista de reserva hasta el ' + fecha(p.reserva.hasta) + '. Cuando publique este puesto, le invitamos solos.', declinada: 'Prefirió no entrar a su lista de reserva.', salio: 'Salió de su lista de reserva.' }[p.reserva.estado]) + '</p>' : '') + '</section>' +
      (p.etapa === 'contratado' ? '<section class="tarjeta"><h2 class="titulo-seccion">' + icono('usuarios') + 'Mi gente de temporada</h2>' + botonMiGente(p) + '</section>' : '') +
      bloqueCitaNegocio(p) +
      bloqueDescarteAnticipado(p) +
      (p.etapa === 'contratado' ? (pdEnCurso ? '' : bloquePrimerDia(p)) + bloqueTrabajo(p) + (antesDeLlegar ? '' : bloqueConfirmarHabilidades(p, per)) : '') +
      (huboEntrevista && !(p.entrevista && p.entrevista.situacion) ? '<section class="tarjeta"><h2>Solo para su negocio</h2><p class="nota">Esto no se publica ni lo ven otros negocios.</p><span class="rotulo">¿Vino a la entrevista?</span><div class="fila">' +
        [['si', 'Sí vino'], ['no', 'No vino']].map(function (o) { return '<button class="' + (p.nota.asistio === o[0] ? 'boton-2' : 'boton-3') + '" type="button" data-accion="asistio" data-pid="' + p.id + '" data-valor="' + o[0] + '"' + (p.nota.asistio === o[0] ? ' aria-pressed="true"' : '') + '>' + h(o[1]) + '</button>'; }).join('') + '</div></section>' : '') +
      '</div><aside class="lado"><section class="tarjeta"><h2>Conversación</h2>' +
      chat(p, 'empresa') + '</section></aside></div></div>';
  }

  // ---------- Habilidades confirmadas (punto 7) ----------
  // Quién confirmó, con sus sellos y la fecha. Lo ve el negocio en la ficha de quien postula.
  function quienConfirmo(c) {
    var e = A.empresa(c.empresaId);
    if (!e) return 'Confirmado por un negocio que ya no está en Talento, el ' + fecha(c.fecha);
    var g = A.sellosGanados(e.id).length, nuevoAqui = e.verificacion && E().hoy - (e.verificacion.revisada || e.verificacion.enviada || 0) < CR.confirmaciones.mesesNuevoEnTalento * 30;
    return 'Confirmado por ' + e.nombre + (g ? ', con ' + g + (g === 1 ? ' Sello Talento' : ' Sellos Talento') : '') + (nuevoAqui ? ', en Talento desde el ' + fecha(e.verificacion.revisada || e.verificacion.enviada) : '') + ', el ' + fecha(c.fecha);
  }
  // Lo que ve el negocio en la ficha de quien postula: lo confirmado, con quién lo confirmó.
  function bloqueConfirmaciones(per) {
    var l = A.confirmacionesDe(per), negocios = l.filter(function (c) { return c.tipo === 'negocio'; }), comp = l.filter(function (c) { return c.tipo === 'companero' && c.situacion === 'confirmada'; });
    if (!negocios.length && !comp.length) return '';
    return '<div class="confirmaciones">' + negocios.map(function (c) {
      return '<div class="confirmacion"><div class="fila">' + c.habilidades.map(function (x) { return '<span class="etiqueta etiqueta-correcta">' + icono('check') + h(habilidadTexto(x)) + '</span>'; }).join('') + '</div><p class="nota" style="margin:var(--espacio-1) 0 0">' + icono('escudo') + h(quienConfirmo(c)) + '.</p></div>';
    }).join('') + comp.map(function (c) {
      return '<div class="confirmacion"><p style="margin:0">' + icono('usuarios') + '«Trabajamos juntos en ' + h(c.lugar) + ', de ' + h(c.desde) + ' a ' + h(c.hasta) + '»</p><p class="nota" style="margin:var(--espacio-1) 0 0">Confirmado por un compañero, ' + h(c.nombre) + ', el ' + h(fecha(c.fecha)) + '.</p></div>';
    }).join('') + '</div>';
  }
  // Lo que ve el negocio que contrató: confirmar hasta 3 habilidades que le vio.
  function bloqueConfirmarHabilidades(p, per) {
    if (!A.puedeConfirmar(p)) return '';
    var max = CR.confirmaciones.maxHabilidades;
    return '<form class="tarjeta" data-form="confirmar-habilidades" data-pid="' + p.id + '"><h2 class="titulo-seccion">' + icono('escudo') + 'Confirme lo que le vio hacer</h2><p class="nota" style="margin-top:0">Hasta ' + max + '. Lleva el nombre de su negocio, sus sellos y la fecha: pone su reputación en juego.</p>' +
      chips('habilidades', habilidadesPara(per.oficios, per.habilidades || []), []) + '<div class="error-campo" data-error hidden></div><div><button class="boton-2" type="submit">Confirmar</button></div></form>';
  }

  // ---------- Mi gente de temporada (punto 3) ----------
  var MG = CR.miGente;
  // Lo que ve el negocio: guardar a quien contrató y llamarla sin publicar.
  function botonMiGente(p) {
    if (p.etapa !== 'contratado') return '';
    var a = A.aviso(p.avisoId), g = A.enMiGente(a.empresaId, p.postulanteId);
    if (g) return '<p class="nota">' + icono('usuarios') + (g.situacion === 'ofrecida' ? 'Le ofreció entrar a Mi gente: espera su respuesta.' : 'Está en Mi gente hasta el ' + h(fechaCompleta(g.hasta)) + '.') + '</p>';
    return '<p><button class="boton-3" type="button" data-accion="ofrecer-mi-gente" data-pid="' + p.id + '">' + icono('usuarios') + 'Guardar en Mi gente</button></p><p class="nota" style="margin-top:0">Para llamarla en la próxima temporada sin publicar. Ella decide si acepta, por ' + MG.meses + ' meses.</p>';
  }

  // ---------- La cita (talento-postular-con-criterio-y-sellos.md, punto 4) ----------
  var CITA = D.criterio.cita;
  var smsCita = null; // { pid, celular }: el SMS simulado de la primera cita, mientras se escribe el código
  function horaTexto(hhmm) { var x = String(hhmm).split(':'); return new Date(Date.UTC(1970, 0, 1, +x[0], +x[1])).toLocaleTimeString(D.pais.idioma, { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' }); }
  function diaCorto(iso) {
    var d = new Date(iso + 'T00:00:00Z'), t = d.toLocaleDateString(D.pais.idioma, { weekday: 'long', timeZone: 'UTC' }) + ' ' + d.getUTCDate();
    return t.charAt(0).toUpperCase() + t.slice(1);
  }
  function diaTexto(iso) { return new Date(iso + 'T00:00:00Z').toLocaleDateString(D.pais.idioma, { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }); }
  function textoReservado(en) { return CITA.reservado.replace('{horas}', Math.max(1, Math.floor(A.horasSinCosto(en)))); }
  function lugarDeCita(en) { return '<p class="nota" style="margin:0">' + icono('pin') + h(en.lugar) + '. ' + (en.escalones ? 'El lugar tiene escalones.' : 'Sin escalones.') + '</p>'; }
  function mayuscula(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  // Cierra una frase con un solo punto: las horas («5:00 p. m.») y algunos textos ya lo traen.
  function punto(t) { return /\.$/.test(t) ? t : t + '.'; }
  function cuandoCita(en) { return diaTexto(en.dia) + (en.hora ? ', ' + horaTexto(en.hora) : ''); }


  // Lo que ve el negocio: qué ofreció, la hora que eligió la persona, el ajuste, el código y si llegó.
  function bloqueCitaNegocio(p) {
    var en = p.entrevista;
    if (!en || !en.situacion) return '';
    var per = A.postulante(p.postulanteId);
    var cab = '<section class="tarjeta"><h2 class="titulo-seccion">' + icono('reloj') + 'La entrevista</h2>';
    var otra = '<p style="margin:var(--espacio-2) 0 0"><button class="boton-2" type="button" data-accion="gesto" data-gesto="entrevista" data-pid="' + p.id + '">Proponer otros horarios</button></p>';
    var cancelar = '<p style="margin:var(--espacio-2) 0 0"><button class="boton-texto" type="button" data-accion="cancelar-cita-negocio" data-pid="' + p.id + '">Cancelar la cita</button></p><p class="nota" style="margin:0">' + (A.horasParaLaCita(en) < A.horasSinCosto(en) ? 'Si cancela ahora, cuenta para su sello «Cumple sus citas».' : 'Cancelar con menos de ' + Math.floor(A.horasSinCosto(en)) + ' horas cuenta para su sello «Cumple sus citas».') + '</p>';
    switch (en.situacion) {
      case 'propuesta':
        return cab + '<p style="margin:0">Le ofreció el ' + h(diaTexto(en.dia)) + ', de ' + h(horaTexto(en.desde)) + ' a ' + h(horaTexto(en.hasta)) + ', cada ' + en.cada + ' minutos.</p>' + lugarDeCita(en) + '<p class="nota">Espera que ' + h(per.nombre) + ' elija su hora.</p>' + cancelar + '</section>';
      case 'aceptada':
        return cab + '<p class="cita-hora">' + h(cuandoCita(en)) + '</p>' + lugarDeCita(en) +
          (en.confirmada ? '<p><span class="etiqueta etiqueta-correcta">' + icono('check') + 'Confirmó hoy que va</span></p>' : '') +
          (en.ajuste ? (en.ajusteRespuesta ? '<p class="nota">Pidió «' + h(en.ajuste) + '». Usted respondió: ' + h(en.ajusteRespuesta) + '.</p>'
            : '<div class="caja-aviso atencion"><span aria-hidden="true">🤝</span><div><p>Pide un ajuste: <strong>«' + h(en.ajuste) + '»</strong>. Respóndale antes de la cita.</p><div class="fila"><button class="boton-2" type="button" data-accion="ajuste-cita" data-valor="si" data-pid="' + p.id + '">Sí, lo preparamos</button><button class="boton-3" type="button" data-accion="ajuste-cita" data-valor="no" data-pid="' + p.id + '">No podemos: le escribo</button></div></div></div>') : '') +
          '<form data-form="llego-cita" data-pid="' + p.id + '" class="campo"><label for="cod">Cuando llegue, pídale su código de 4 cifras</label><div class="fila"><input id="cod" name="codigo" type="text" inputmode="numeric" maxlength="4" required style="max-width:8rem"><button class="boton-2" type="submit">Anotar que llegó</button></div><div class="error-campo" data-error hidden></div><p class="nota" style="margin:var(--espacio-1) 0 0">Funciona sin internet y se puede anotar hasta 24 horas después.</p></form>' +
          (A.citaYaPaso(en) ? '<p><button class="boton-3" type="button" data-accion="no-llego" data-pid="' + p.id + '">No llegó y no avisó</button></p>' : '<p class="nota">Si no llega, podrá marcarlo pasada la hora.</p>') + cancelar + '</section>';
      case 'cancelada': case 'cancelada_tarde':
        return cab + '<p style="margin:0">' + h(per.nombre) + ' avisó que no podrá ir' + (en.situacion === 'cancelada_tarde' ? ', tarde' : ', con tiempo') + '.</p>' + otra + '</section>';
      case 'cancelada_negocio': case 'cancelada_tarde_negocio':
        return cab + '<p style="margin:0">Usted canceló la cita' + (en.situacion === 'cancelada_tarde_negocio' ? ' con poca anticipación: cuenta para «Cumple sus citas».' : '.') + '</p>' + otra + '</section>';
      case 'llego':
        return cab + '<p style="margin:0"><span class="etiqueta etiqueta-correcta">' + icono('check') + 'Llegó</span> a su cita del ' + h(cuandoCita(en)) + '</p></section>';
      case 'no_recibida':
        return cab + '<p style="margin:0">' + h(CITA.noMeRecibieron.paraElNegocio.split('{persona}').join(per.nombre)) + '</p></section>';
      case 'no_llego':
        return cab + '<p style="margin:0">Anotó que no llegó y no avisó.' + (en.disputa ? ' La persona dice que sí fue: lo revisa una persona de Coddvisor y, mientras tanto, no cuenta.' : '') + '</p></section>';
    }
    return '';
  }

  // «No volver a recibir a esta persona»: honesto y privado, de un solo RUC, después de un trato real.
  function bloqueDescarteAnticipado(p) {
    var a = A.aviso(p.avisoId), d = A.descarteAnticipadoDe(a.empresaId, p.postulanteId), DA = CR.descarteAnticipado;
    var en = (E().descartesAnticipados || []).filter(function (x) { return x.empresaId === a.empresaId && x.postulanteId === p.postulanteId && x.situacion === 'en_revision'; })[0];
    if (d) return '<section class="tarjeta"><h2>No recibe sus postulaciones</h2><p class="nota" style="margin:0">Hasta el ' + h(fechaCompleta(d.vence)) + '. Solo vale para su negocio, la persona lo lee al tocar «Postular» y nadie más lo ve.</p></section>';
    if (en) return '<section class="tarjeta"><h2>En revisión</h2><p class="nota" style="margin:0">Pasó el tope de ' + DA.alAnio + ' al año: una persona de Coddvisor lo revisa antes de que valga.</p></section>';
    if (!A.huboTratoReal(p)) return '';
    return '<details class="tarjeta"><summary>No volver a recibir a esta persona</summary><p class="nota">Solo después de un trato real (una entrevista, un contrato o un mensaje suyo). Vale para su negocio y vence a los ' + DA.meses + ' meses. Puede usarlo ' + DA.alAnio + ' veces al año; le quedan ' + Math.max(0, DA.alAnio - A.descartesDelAnio(a.empresaId)) + '. No toca la calificación de la persona, y ella puede pedir que una persona de Coddvisor revise el motivo. No es una lista negra: ningún otro negocio lo ve.</p>' +
      '<form data-form="descarte-anticipado" data-pid="' + p.id + '"><div class="campo">' + DA.motivos.map(function (m, i) { return '<label class="check"><input type="radio" name="motivo" value="' + m.clave + '"' + (i === 0 ? ' required' : '') + '> ' + h(m.texto) + '</label>'; }).join('') + '</div>' +
      '<div class="error-campo" data-error hidden></div><button class="boton-3" type="submit">No volver a recibirla</button></form></details>';
  }

  // ---------- Su trabajo y su valoración (fase 1 de talento-valoracion.md) ----------
  // El mismo bloque lo ven los dos lados: yo = 'postulante' o 'empresa'. La relación empieza
  // al contratar; cuando termina, las dos partes se valoran con preguntas cerradas y sin ver
  // lo que puso la otra hasta que las dos terminan o vence el plazo.
  function motivoDeCierre(clave) { return D.valoracion.motivosDeCierre.filter(function (m) { return m.clave === clave; })[0] || { texto: '' }; }
  function respuestasEnLista(preguntas, respuestas) {
    return '<dl class="respuestas">' + preguntas.map(function (q) {
      return '<div><dt>' + h(q.texto) + '</dt><dd>' + h(respuestas[q.clave] || 'Sin responder') + '</dd></div>';
    }).join('') + '</dl>';
  }
  function formularioValoracion(p, yo) {
    var V = D.valoracion;
    var preguntas = yo === 'empresa' ? V.preguntasDelNegocio : D.preguntasDeOpinion;
    return '<form data-form="valoracion" data-pid="' + p.id + '" data-yo="' + yo + '">' +
      preguntas.map(function (q) { return '<div class="campo"><span class="rotulo">' + h(q.texto) + '</span>' + chips(q.clave, q.respuestas, [], 'radio') + '</div>'; }).join('') +
      (yo === 'empresa' ? '<div class="campo"><label for="vmsj">Un mensaje para la persona <span class="nota">(opcional)</span></label><textarea id="vmsj" name="mensaje" rows="3" maxlength="' + V.largoTexto + '" placeholder="Algo que le sirva: lo que hizo bien o lo que puede mejorar."></textarea>' +
        '<p class="nota" style="margin:var(--espacio-1) 0 0">Solo lo lee ella. No se publica ni lo ven otros negocios.</p></div>' : '') +
      '<div class="error-campo" data-error hidden></div><button class="boton" type="submit">Enviar mi valoración</button></form>';
  }
  // El trabajo como lo lee el negocio. Quien postuló lo ve en trabajoV, con las piezas de la maqueta.
  function bloqueTrabajo(p) {
    var r = A.relacionDe(p);
    if (!r) return '';
    // Antes de que llegue, la tarjeta del primer día dice todo: no hay «empieza aquí» ni salida de un trabajo
    // que no empezó (el negocio tiene «Ya no va a empezar»).
    if (A.primerDiaEnCurso(p) && !A.yaLlego(p)) return '';
    var per = A.postulante(p.postulanteId), V = D.valoracion, otro = per.nombre;
    var html = '<section class="tarjeta"><h2>Su trabajo en su negocio</h2>';
    if (r.estado === 'activa') {
      // Si el primer día todavía no llega, se dice cuándo empieza (la relación empieza ese día).
      var empieza = !A.yaLlego(p);
      return html + '<p style="margin:0">' + h(per.nombre) + (empieza ? ' empieza aquí el ' : ' trabaja aquí desde el ') + h(fecha(r.inicio)) + '.</p>' +
        '<p class="nota">Cuando termine, las dos partes se valoran. Nadie ve lo que puso la otra parte hasta que las dos terminan.</p>' +
        '<p><button class="boton-3" type="button" data-accion="cerrar-trabajo" data-pid="' + p.id + '" data-quien="negocio">Marcar que terminó</button></p></section>';
    }
    var dias = A.diasDeRelacion(r), mc = motivoDeCierre(r.motivo);
    html += '<p style="margin:0">Del ' + h(fecha(r.inicio)) + ' al ' + h(fecha(r.fin)) + ': ' + dias + (dias === 1 ? ' día' : ' días') + '. ' + h(mc.texto) + '.</p>';
    if (r.estado === 'pedida') return html + '<div class="caja-aviso atencion"><span aria-hidden="true">⏳</span><div><p>' + h(per.nombre) + ' dice que dejó de trabajar aquí. Confirme o dispute antes del ' + h(fecha(r.validaEl)) + '; si no hace nada, el cierre vale.</p>' +
      '<div class="fila"><button class="boton-2" type="button" data-accion="confirmar-cierre" data-pid="' + p.id + '">Confirmar</button><button class="boton-3" type="button" data-accion="disputar-cierre" data-pid="' + p.id + '">Disputar</button></div></div></div></section>';
    if (r.estado === 'disputada') {
      return html + '<div class="caja-aviso atencion"><span aria-hidden="true">⚖</span><div><p>El cierre está en disputa. Una persona de Coddvisor lo revisa.</p>' +
        notaDelEquipo() + '</div></div></section>';
    }
    // Cerrada: ¿se puede valorar?
    if (A.motivoSinValoracion(p) === 'corta') return html + '<p class="nota">Duró menos de ' + V.diasMinimosDeRelacion + ' días: no se valora. Así nadie inventa valoraciones entre amigos.</p></section>';
    var mia = A.valoracionDe(p.id, 'negocio'), suya = A.valoracionDe(p.id, 'persona');
    if (!mia) {
      if (E().hoy > r.ventanaHasta) return html + '<p class="nota">Venció el plazo para valorar (' + h(fecha(r.ventanaHasta)) + ').</p></section>';
      return html + '<h3>Valore su experiencia con ' + h(otro) + '</h3><p class="nota">Tiene hasta el ' + h(fecha(r.ventanaHasta)) + '. ' + h(otro) + ' no verá lo que usted ponga hasta que valore también o venza el plazo.</p>' + formularioValoracion(p, 'empresa') + '</section>';
    }
    if (!mia.publicada) {
      html += '<div class="caja-aviso info"><span aria-hidden="true">🔒</span><div><p><strong>Su valoración quedó guardada.</strong> Se publica cuando ' + h(otro) + ' valore, o el ' + h(fecha(r.ventanaHasta + 1)) + ' si no lo hace. Hasta entonces nadie la ve.</p>' +
        (suya ? '' : '<p><button class="boton-3" type="button" data-accion="otra-parte-valora" data-pid="' + p.id + '" data-lado="persona">Prototipo: que ' + h(otro) + ' valore ahora</button></p>') + '</div></div>' +
        '<h3>Lo que usted respondió</h3>' + respuestasEnLista(V.preguntasDelNegocio, mia.respuestas) + (mia.mensaje ? '<p class="nota">Su mensaje: «' + h(mia.mensaje) + '»</p>' : '');
      return html + '</section>';
    }
    html += '<h3>Lo que usted respondió</h3>' + respuestasEnLista(V.preguntasDelNegocio, mia.respuestas) + (mia.mensaje ? '<p class="nota">Su mensaje privado: «' + h(mia.mensaje) + '»</p>' : '');
    if (!suya) return html + '<p class="nota">' + h(otro) + ' no valoró dentro del plazo.</p></section>';
    html += '<h3>Lo que respondió ' + h(otro) + '</h3>' + respuestasEnLista(D.preguntasDeOpinion, suya.respuestas);
    if (suya.replica) html += '<p class="nota">La respuesta de ' + h(per.nombre) + ': «' + h(suya.replica.texto) + '»</p>';
    html += '<p class="nota">Esto se suma, sin el nombre de ' + h(per.nombre) + ', a las cifras públicas de su negocio. La valoración que usted dio solo la ven ella y usted.</p>';
    return html + '</section>';
  }
  // Lo que hay por valorar, para «Por resolver» del inicio del negocio y para «Mis postulaciones».
  function pendientesDeValorar(yo) {
    var s = sesion();
    return E().postulaciones.filter(function (p) {
      if (p.etapa !== 'contratado') return false;
      var a = A.aviso(p.avisoId);
      var mio = yo === 'empresa' ? s.empresa && a.empresaId === s.empresa.id : s.postulante && p.postulanteId === s.postulante.id;
      return mio && A.puedeValorar(p, yo === 'empresa' ? 'negocio' : 'persona');
    });
  }

  // ---------- Gestos del negocio ----------
  // Lo que se cancela al responder después de Me interesa: la entrevista que todavía no ocurre (RF-TAL-12, RF-TAL-14).
  function notaDeCitaQueSeCancela(p) {
    if (!A.citaVigente(p)) return '';
    var en = p.entrevista;
    return '<div class="caja-aviso atencion"><span aria-hidden="true">' + icono('calendario') + '</span><p>' +
      h(en.situacion === 'propuesta' ? VN.invitacionSeCancela : rellenar(VN.citaSeCancela, { cuando: cuandoCita(en).replace(',', '') })) + '</p></div>';
  }
  function gesto(pid, cual) {
    var p = A.postulacion(pid);
    var a = A.aviso(p.avisoId), e = A.empresa(a.empresaId), per = A.postulante(p.postulanteId);
    // Lo que ya se lee cerrado no recibe respuesta: otra pestaña, o el aviso terminó mientras la pantalla estaba abierta.
    if (A.TERMINADAS.indexOf(A.lecturaDe(p)) !== -1) { render(); return; }
    if (cual === 'entrevista') {
      dialogo('<form data-form="entrevista" data-pid="' + pid + '"><h2>Invitar a ' + h(per.nombre) + ' a una entrevista</h2>' +
        '<p class="nota">Ofrezca un rango y la persona elige la hora que le acomode. Así casi nadie falta.</p>' +
        '<div class="campo"><label for="ef">Día</label><input id="ef" name="dia" type="date" required min="' + new Date(E().hoy * 86400000).toISOString().slice(0, 10) + '" value="' + new Date((E().hoy + 2) * 86400000).toISOString().slice(0, 10) + '"></div>' +
        '<div class="fila"><div class="campo"><label for="ed">Desde</label><input id="ed" name="desde" type="time" required value="15:00"></div><div class="campo"><label for="eh">Hasta</label><input id="eh" name="hasta" type="time" required value="18:00"></div>' +
        '<div class="campo"><label for="ec">Cada</label><select id="ec" name="cada">' + CITA.cadaMinutos.map(function (m) { return '<option value="' + m + '"' + (m === 20 ? ' selected' : '') + '>' + m + ' minutos</option>'; }).join('') + '</select></div></div>' +
        (A.tipoDeLocal(e.tipoLocal).cuidado ? '<div class="caja-aviso atencion"><span aria-hidden="true">🏠</span><p>Su negocio funciona en una casa. Por seguridad, la primera entrevista es en un lugar público cercano o por videollamada, no en el domicilio.</p></div>' : '') +
        '<div class="campo"><label for="el">¿Dónde?</label><input id="el" name="lugar" type="text" required value="' + h(A.tipoDeLocal(e.tipoLocal).cuidado ? '' : lugarDe(a).direccion ? 'En ' + lugarDe(a).direccion + ', ' + lugarDe(a).distrito : 'En el local de ' + e.distrito) + '" placeholder="' + (A.tipoDeLocal(e.tipoLocal).cuidado ? 'Por ejemplo: cafetería frente al parque, o videollamada' : '') + '"></div>' +
        '<label class="check"><input type="checkbox" name="escalones"> El lugar tiene escalones</label>' +
        '<div class="error-campo" data-error hidden></div><div class="fila"><button class="boton-3" type="button" data-accion="cerrar-dialogo">Cancelar</button><button class="boton" type="submit">Enviar invitación</button></div></form>');
      return;
    }
    if (cual === 'descartado') {
      var ms = A.motivosPara(p);
      dialogo('<form data-form="descarte" data-pid="' + pid + '"><h2>✕ Esta vez no: ' + h(per.nombre) + '</h2><p class="nota">Elija el motivo. Le llega con un paso que puede dar y avisos parecidos, nunca con un texto suyo. Solo aparecen los motivos que su aviso publicó. Le llega al momento y no se puede deshacer.</p>' +
        notaDeCitaQueSeCancela(p) +
        '<fieldset class="campo"><legend class="rotulo">Motivo</legend>' + ms.map(function (m, i) {
          return '<label class="check"><input type="radio" name="motivo" value="' + m.clave + '"' + (i === 0 ? ' required' : '') + '> ' + h(m.texto) + '</label>' +
            (m.clave === 'requisito' ? '<div class="campo sangria"><label for="dreq">¿Cuál requisito?</label><select id="dreq" name="requisito">' + (a.requisitos.length ? a.requisitos.map(function (r) { return '<option>' + h(r) + '</option>'; }).join('') : '<option value="">El aviso no declaró requisitos</option>') + '</select></div>' : '');
        }).join('') + '</fieldset>' +
        '<div class="error-campo" data-error hidden></div><div class="fila"><button class="boton-3" type="button" data-accion="cerrar-dialogo">Cancelar</button><button class="boton" type="submit">Enviar</button></div></form>');
      return;
    }
    if (cual === 'contratado') { dialogoPrimerDia(p, a, e, per); return; }
    var cancela = cual === 'reserva' && A.citaVigente(p);
    A.cambiar(function () {
      if (!p.vista) p.vista = E().hoy;
      if (cual === 'reserva') { A.paraOtraOportunidad(p); return; }
      var texto = cual === 'interesa' ? D.mensajes.meInteresa : D.mensajes.contratado;
      A.moverEtapa(p, cual, A.plantilla(texto, a.titulo, e.nombre));
    });
    var aviso = {
      interesa: 'Le avisamos a ' + per.nombre + '. Ya pueden conversar. Tiene ' + CR.diasParaDecidirTrasMeInteresa + ' días para citar, contratar o decidir.',
      reserva: 'Le ofrecimos a ' + per.nombre + ' entrar a su lista de reserva.' + (cancela ? ' ' + VN.citaCancelada : ' Su cupo le vuelve.'),
      contratado: per.nombre + ' quedó contratado. Le avisamos.',
    }[cual];
    render();
    flotante(aviso);
  }

  // Contratar con su primer día (Su próximo paso, 6-dic-2026): día, hora, por quién preguntar, qué llevar y
  // cómo llega el sueldo. Lo que el negocio ya dejó en su libreta viene puesto; el dueño lo cambia.
  function dialogoPrimerDia(p, a, e, per) {
    var PD = P2.primerDia, F = D.formasDePagoDelSueldo, lib = A.libretaDe(e.id), plan = (lib && lib.primerDia) || {}, s = sesion();
    // Si ya está contratado, el mismo formulario corrige lo acordado: viene con lo de antes y la persona vuelve a confirmar.
    var antes = p.etapa === 'contratado' ? A.primerDiaDe(p) : null;
    var quien = antes ? antes.preguntarPor : plan.preguntarPor || (s.cuenta ? s.cuenta.nombre : '');
    var pago = A.textoDePago(e.id);
    var opciones = function (o) { return Object.keys(o).map(function (k) { return '<option value="' + k + '">' + h(o[k]) + '</option>'; }).join(''); };
    // Lo que se llena solo: el lugar y el sueldo del aviso, el horario de la opción y la fecha del primer pago según la libreta.
    var l = lugarDe(a), op = A.opcionDe(a, p.opcionId), dia = antes ? antes.dia : E().hoy + P2.diasHastaPrimerDia;
    var hora = antes ? antes.hora : plan.hora || P2.horaPrimerDiaPorDefecto;
    var v = antes || {
      direccion: l.direccion ? l.direccion + ', ' + l.distrito : e.direccion ? e.direccion + ', ' + e.distrito : '',
      referencia: l.referencia || '', sueldo: op && op.sueldo && op.sueldo.min > 0 ? sueldoPlano(op.sueldo) : '',
      horarioSemana: op && op.jornada ? rellenar(PD.horarioDeLaJornada, { jornada: op.jornada, hora: hora }) : '',
      primerPago: primerPagoPropuesto(e.id, dia), acompana: '',
    };
    var campo = function (id, nombre, rotulo, valor, ayuda, tipo) {
      return '<div class="campo"><label for="pd-' + id + '">' + h(rotulo) + '</label><input id="pd-' + id + '" name="' + nombre + '" type="' + (tipo || 'text') + '" maxlength="120" value="' + h(valor || '') + '"' + (ayuda ? ' placeholder="' + h(ayuda) + '"' : '') + '></div>';
    };
    dialogo('<form data-form="contratar" data-pid="' + p.id + '"><h2>' + h(rellenar(antes ? PD.tituloCorregir : PD.titulo, { persona: per.nombre })) + '</h2>' +
      '<p class="nota">' + h(rellenar(antes ? PD.explicaCorregir : PD.explica, { persona: per.nombre })) + '</p>' +
      '<div class="fila"><div class="campo"><label for="pd-dia">' + h(PD.dia) + '</label><input id="pd-dia" name="dia" type="date" required min="' + isoDeDia(E().hoy) + '" value="' + isoDeDia(dia) + '"></div>' +
      '<div class="campo"><label for="pd-hora">' + h(PD.hora) + '</label><input id="pd-hora" name="hora" type="time" required value="' + h(hora) + '"></div></div>' +
      campo('direccion', 'direccion', PD.direccion, v.direccion) + campo('referencia', 'referencia', PD.referencia, v.referencia) +
      '<div class="campo"><label for="pd-quien">' + h(PD.preguntarPor) + '</label><input id="pd-quien" name="preguntarPor" type="text" required maxlength="60" value="' + h(quien) + '"></div>' +
      campo('horario', 'horarioSemana', PD.horarioSemana, v.horarioSemana, PD.horarioSemanaAyuda) +
      '<div class="fila">' + campo('sueldo', 'sueldo', PD.sueldo, v.sueldo) + campo('primer-pago', 'primerPago', PD.primerPago, v.primerPago != null ? isoDeDia(v.primerPago) : '', '', 'date') + '</div>' +
      campo('acompana', 'acompana', PD.acompana, v.acompana, PD.acompanaAyuda) +
      '<fieldset class="campo"><legend class="rotulo">' + h(PD.llevar) + '</legend>' + (antes ? antes.llevar || [] : plan.llevar || []).map(function (x) {
        return '<label class="check"><input type="checkbox" name="llevar" value="' + h(x) + '" checked> ' + h(x) + '</label>';
      }).join('') + '<label for="pd-otro" class="nota">' + h(PD.llevarOtro) + '</label><input id="pd-otro" name="llevarOtro" type="text" maxlength="60" placeholder="' + h(PD.llevarOtroAyuda) + '"></fieldset>' +
      (antes || pago ? '<div class="campo"><span class="rotulo">' + h(PD.sueldoLlega) + '</span><p style="margin:0">' + h(antes ? antes.sueldoLlega || '' : pago) + '</p></div>'
        : '<fieldset class="campo"><legend class="rotulo">' + h(PD.comoPaga) + '</legend><div class="fila"><select name="pagoCada" aria-label="' + h(PD.comoPaga) + '">' + opciones(F.cada) + '</select><select name="pagoMedio" aria-label="' + h(PD.sueldoLlega) + '">' + opciones(F.medios) + '</select></div></fieldset>') +
      '<div class="error-campo" data-error hidden></div><div class="fila"><button class="boton-3" type="button" data-accion="cerrar-dialogo">' + h(PD.cancelar) + '</button><button class="boton" type="submit">' + h(PD.confirmar) + '</button></div></form>');
  }

  // ---------- Primer día y semana, Entrega 1 (talento-primer-dia-y-semana.md, 6-dic-2026) ----------
  // Lo que quedamos, la víspera, la mañana y la llegada, para la persona y para el negocio. Tono neutro:
  // un «no» o una falta nunca va en rojo. La marca del negocio manda; la persona tiene voz.
  var PS = P2.primeraSemana, TPD = PS.textos;
  function sueldoPlano(s) { return (s.tipo === 'rango' && s.max > s.min ? dinero.format(s.min) + ' a ' + dinero.format(s.max) : dinero.format(s.min)) + ' ' + periodo(s.periodo); }
  function llevarTexto(pd) { return unirConY((pd.llevar || []).map(function (x, i) { return i && /^\p{Lu}\p{Ll}/u.test(x) ? x.charAt(0).toLowerCase() + x.slice(1) : x; })); }
  function direccionDe(p) {
    var pd = A.primerDiaDe(p), a = A.aviso(p.avisoId), e = A.empresa(a.empresaId), l = lugarDe(a);
    return pd.direccion || (l.direccion ? l.direccion + ', ' + l.distrito : e.direccion + ', ' + e.distrito);
  }
  function momentoTexto(min) { return fecha(Math.floor(min / 1440)) + ', ' + horaTexto(A.hhmm(min)); }
  // El primer pago que se propone: con la libreta, la quincena o el fin de mes que sigue al primer día.
  function primerPagoPropuesto(empresaId, dia) {
    var lib = A.libretaDe(empresaId), cada = lib && lib.pago ? lib.pago.cada : 'mes', d = new Date(dia * 86400000);
    if (cada === 'semana') return dia + 7;
    var y = d.getUTCFullYear(), m = d.getUTCMonth(), finDeMes = Math.floor(Date.UTC(y, m + 1, 0) / 86400000), quince = Math.floor(Date.UTC(y, m, 15) / 86400000);
    if (cada === 'quincena' && dia < quince) return quince;
    return finDeMes > dia ? finDeMes : Math.floor(Date.UTC(y, m + 2, 0) / 86400000);
  }
  // Lo que quedamos, escrito para quien lo lee: a la persona («Pregunte por…»), al negocio («Preguntará por…»).
  function textoAcuerdo(p, lado) {
    var pd = A.primerDiaDe(p), partes = [], neg = lado === 'empresa';
    var v = { dia: diaTexto(isoDeDia(pd.dia)), hora: horaTexto(A.horaDelPrimerDia(p)), direccion: direccionDe(p), referencia: pd.referencia, persona: A.postulante(p.postulanteId).nombre };
    partes.push(rellenar(neg ? (pd.referencia ? TPD.acuerdoNegocioDiaReferencia : TPD.acuerdoNegocioDia) : (pd.referencia ? TPD.acuerdoDiaReferencia : TPD.acuerdoDia), v));
    if (pd.preguntarPor) partes.push(rellenar(neg ? TPD.acuerdoNegocioPregunte : TPD.acuerdoPregunte, { quien: pd.preguntarPor }));
    if ((pd.llevar || []).length) partes.push(rellenar(neg ? TPD.acuerdoNegocioLleve : TPD.acuerdoLleve, { llevar: llevarTexto(pd) }));
    if (pd.horarioSemana) partes.push(rellenar(neg ? TPD.acuerdoNegocioHorario : TPD.acuerdoHorario, { horarioSemana: pd.horarioSemana }));
    if (pd.sueldo) partes.push(rellenar(pd.sueldoLlega ? TPD.acuerdoSueldo : TPD.acuerdoSueldoSolo, { sueldo: pd.sueldo, comoPaga: enMinuscula(pd.sueldoLlega || '') }));
    if (pd.primerPago != null) partes.push(rellenar(neg ? TPD.acuerdoNegocioPrimerPago : TPD.acuerdoPrimerPago, { primerPago: fecha(pd.primerPago) }));
    return partes.join(' ');
  }
  function botonPd(accion, texto, clase, p, extra) { return '<button class="' + clase + '" type="button" data-accion="' + accion + '" data-pid="' + p.id + '"' + (extra || '') + '>' + h(texto) + '</button>'; }
  function lineaNeutra(texto) { return '<p class="pp-neutro">' + h(texto) + '</p>'; }
  // Lo dicho sin nombre: solo lo que alimenta un sello (dato en motivosNoCalza y respuestasDia1) promete contar.
  function textoAnotadoSinNombre(cuentaEnSello, negocio) { return rellenar(cuentaEnSello ? TPD.anotadoSinNombre : TPD.anotadoSinNombreSolo, { negocio: negocio }); }
  // Las personas guardadas que pueden empezar pronto. Ofrecer el puesto solo cuando ya no se espera a nadie.
  function listaReemplazos(p, puedeOfrecer) {
    var a = A.aviso(p.avisoId), l = A.reemplazosDe(a, p.postulanteId);
    if (!l.length) return '';
    return '<ul class="lista-limpia pp-reemplazos">' + l.map(function (x) {
      return '<li><div><strong>' + h(x.nombre) + '</strong><div class="nota">' + h(TPD.origenes[x.origen]) + '</div></div>' +
        (puedeOfrecer ? '<button class="boton-3" type="button" data-accion="pd-ofrecer" data-pid="' + p.id + '" data-persona="' + h(x.postulanteId) + '">' + h(TPD.ofrecer) + '</button>' : '') + '</li>';
    }).join('') + '</ul>';
  }
  // En qué va la oferta del puesto a otra persona, como lo lee el negocio. '' si no hay ninguna.
  function lineaOferta(l) {
    if (l.reemplazo) {
      var q = A.postulacion(l.reemplazo), o = A.ofertaDe(q), nombre = A.postulante(q.postulanteId).nombre;
      return lineaNeutra(rellenar(o && o.estado === 'aceptada' ? TPD.ofertaAceptada : TPD.ofrecido, { persona: nombre, fecha: fecha((o ? o.primerDia : q.primerDia).dia) }));
    }
    if (l.ultimaOferta) return lineaNeutra(rellenar(l.ultimaOferta.estado === 'vencida' ? TPD.ofertaVencida : TPD.ofertaDeclinada, { persona: A.postulante(l.ultimaOferta.postulanteId).nombre }));
    return '';
  }
  // El primer día como lo lee el negocio. Quien postuló lo ve en primerDiaV, con las piezas de la maqueta.
  function bloquePrimerDia(p) {
    if (p.etapa !== 'contratado' || !A.primerDiaEnCurso(p)) return '';
    return primerDiaNegocio(p);
  }
  function primerDiaNegocio(p) {
    var r = A.relacionDe(p), l = r.llegada, a = A.aviso(p.avisoId), per = A.postulante(p.postulanteId), pd = A.primerDiaDe(p);
    var ahora = A.ahoraEnMinutos(), ini = A.inicioEnMinutos(p), antes = ahora < ini, hora = horaTexto(A.horaDelPrimerDia(p)), v = { persona: per.nombre, hora: hora };
    var partes = [];
    var espera = A.esperaLlegada(p);
    if (espera && antes) {
      var nc = A.noCalzaPendiente(p);
      partes.push(nc ? '<p>' + h(rellenar(TPD.alNegocioNoCalza, { persona: per.nombre, motivo: A.motivoNoCalza(nc.motivo).enFrase, fecha: momentoTexto(nc.hasta) })) + '</p><div class="pp-acciones">' + botonPd('pd-corregir', TPD.corregir, 'boton-2', p) + '</div>'
        : lineaNeutra(rellenar(r.acuerdo.confirmadoEl ? TPD.alNegocioConfirmoAcuerdo : TPD.alNegocioEsperaAcuerdo, v)));
      partes.push('<p class="nota">' + h(textoAcuerdo(p, 'empresa')) + '</p>');
      if (ahora >= A.momentoVispera(p)) {
        if (l.situacion === 'confirmo') partes.push(lineaNeutra(rellenar(pd.dia === E().hoy ? TPD.alNegocioConfirmoVaHoy : TPD.alNegocioConfirmoVa, v)));
        else {
          var n = A.reemplazosDe(a, p.postulanteId).length;
          partes.push('<p>' + h(rellenar(n > 1 ? TPD.alNegocioSinConfirmar : n === 1 ? TPD.alNegocioSinConfirmarUna : TPD.alNegocioSinConfirmarNadie, { persona: per.nombre, n: n })) + '</p>' +
            (n ? '<details class="pp-quienes"><summary>' + h(TPD.verQuienes) + '</summary>' + listaReemplazos(p, false) + '<p class="nota">' + h(rellenar(TPD.soloSiNoLlega, v)) + '</p></details>' : ''));
        }
      }
      partes.push('<p>' + botonPd('cerrar-trabajo', TPD.cancelarPrimerDia, 'boton-texto', p, ' data-quien="negocio"') + '</p>');
    } else if (espera || l.situacion === 'marco_persona') {
      // Desde la hora: un toque. Si la persona ya marcó, se le pide confirmarlo; su respuesta manda igual.
      // «Llegó más tarde» desde minutosLlegoTarde y «No llegó» desde la gracia, salvo que la persona ya haya marcado.
      var marco = l.situacion === 'marco_persona';
      var opciones = [['si', TPD.llegoSi, 'boton-2']];
      if (marco || ahora >= ini + PS.minutosLlegoTarde) opciones.push(['tarde', TPD.llegoTarde, 'boton-3']);
      if (marco || ahora >= ini + PS.minutosDeGracia) opciones.push(['no', TPD.llegoNo, 'boton-3']);
      partes.push('<p>' + h(marco ? rellenar(TPD.alNegocioMarco, { persona: per.nombre, fecha: fecha(l.persona.dia), hora: horaTexto(l.persona.hora) }) : rellenar(TPD.preguntaLlego, v)) + '</p>' +
        '<div class="pp-acciones">' + opciones.map(function (b) {
          return '<button class="' + b[2] + '" type="button" data-accion="pd-llego" data-pid="' + p.id + '" data-cual="' + b[0] + '">' + h(b[1]) + '</button>';
        }).join('') + '</div>');
    } else if (A.yaLlego(p)) {
      partes.push('<p class="pp-cumplido">' + icono('check') + h(l.situacion === 'tarde' ? TPD.cumplidoTarde : TPD.cumplido) + '</p>');
      if (l.versionPersona) partes.push(lineaNeutra(TPD.alNegocioRecibioDistinto));
      if (l.porSilencio) partes.push(lineaNeutra(rellenar(TPD.porSilencioNegocio, v)));
      if (l.porPlazo) partes.push(lineaNeutra(rellenar(TPD.porPlazo, { dias: PS.diasSinMarcaValeLlego })));
      partes.push(r.alta ? lineaNeutra(rellenar(TPD.altaHecha, v)) : '<p>' + h(rellenar(TPD.alta, v)) + '</p><div class="pp-acciones">' + botonPd('pd-alta', TPD.darDeAlta, 'boton-2', p) + '</div>');
      (r.seguimiento || []).filter(function (x) { return x.conNombre; }).forEach(function (x) {
        var o = PS.respuestasDia1.filter(function (y) { return y.clave === x.respuesta; })[0];
        partes.push('<p>' + h(rellenar(TPD.alNegocioCambio, { persona: per.nombre, cambio: o.enFrase })) + '</p>');
      });
    } else if (l.situacion === 'no_llego') {
      if (l.versionPersona) partes.push(lineaNeutra(rellenar(TPD.alNegocioDistinto, v)));
      partes.push(reemplazoNegocio(p, ini));
    } else if (l.situacion === 'aviso_a_tiempo' || l.situacion === 'aviso_tarde') {
      // Con el puesto ya ofrecido a otra persona, no se acepta ni se propone otra fecha: no quedan dos para un puesto.
      partes.push('<p>' + h(rellenar(TPD.alNegocioNoPodra, v)) + '</p>' +
        (l.fechaPropuesta && !l.reemplazo ? '<p>' + h(rellenar(TPD.fechaPropuesta, { persona: per.nombre, fecha: fecha(l.fechaPropuesta) })) + '</p>' : '') +
        (l.reemplazo ? lineaOferta(l)
          : '<div class="pp-acciones">' + (l.fechaPropuesta ? botonPd('pd-aceptar-fecha', TPD.aceptarFecha, 'boton-2', p) : '') + botonPd('pd-proponer', TPD.proponerDia, l.fechaPropuesta ? 'boton-3' : 'boton-2', p, ' data-lado="negocio"') + '</div>' + lineaOferta(l) +
            '<details class="pp-quienes"><summary>' + h(TPD.verQuienes) + '</summary>' + (listaReemplazos(p, true) || '<p class="nota">' + h(TPD.sinReemplazos) + '</p>') + '</details>'));
    } else if (l.situacion === 'no_recibida') {
      partes.push('<p>' + h(rellenar(TPD.alNegocioNoRecibida, { persona: per.nombre, plazo: momentoTexto(l.plazoNegocio) })) + '</p>' +
        (A.puedeResponderNoRecibida(p) ? '<div class="pp-acciones">' + botonPd('pd-recibimos', TPD.recibimosSi, 'boton-2', p) + botonPd('pd-proponer', TPD.proponerDia, 'boton-3', p, ' data-lado="negocio"') + '</div>' : ''));
    }
    return '<section class="tarjeta pp-dia" id="pp-dia"><h2>' + h(rellenar(P2.primerDia.titulo, { persona: per.nombre })) + '</h2>' + partes.join('') + '</section>';
  }
  // No llegó: las personas guardadas, con un margen antes de ofrecer el puesto (a veces llega con retraso).
  // Si la persona ya dijo que sí llegó, ese margen no aplica: la marca del negocio manda.
  function reemplazoNegocio(p, ini) {
    var l = A.llegadaDe(p), a = A.aviso(p.avisoId);
    if (l.reemplazo) return lineaOferta(l);
    var desde = ini + PS.minutosNoLlegoTarde, puede = !!l.versionPersona || A.ahoraEnMinutos() >= desde, lista = listaReemplazos(p, puede);
    return lineaOferta(l) + '<p>' + h(lista ? TPD.alNegocioNoLlego : TPD.sinReemplazos) + '</p>' + lista +
      (lista && !puede ? '<p class="nota">' + h(rellenar(TPD.ofrecerDesde, { hora: horaTexto(A.hhmm(desde)) })) + '</p>' : '') +
      '<p><a class="boton-texto" href="#/empresa/aviso/' + a.id + '">' + h(TPD.volverAPublicar) + '</a></p>';
  }
  // En la ficha de quien recibió la oferta, el negocio ve en qué va.
  function bloqueOfertaNegocio(q) {
    var o = A.ofertaDe(q);
    if (!o || o.estado === 'aceptada') return '';
    var nombre = A.postulante(q.postulanteId).nombre;
    return '<section class="tarjeta pp-dia">' + lineaNeutra(rellenar(o.estado === 'espera' ? TPD.ofrecido : o.estado === 'vencida' ? TPD.ofertaVencida : TPD.ofertaDeclinada, { persona: nombre, fecha: fecha(o.primerDia.dia) })) + '</section>';
  }
  function dialogoNoCalza(p) {
    var e = A.empresa(A.aviso(p.avisoId).empresaId);
    dialogo('<form data-form="pd-no-calza" data-pid="' + p.id + '"><h2>' + h(TPD.noCalzaPregunta) + '</h2>' +
      '<fieldset class="campo"><legend class="rotulo">' + h(TPD.noCalza) + '</legend>' + PS.motivosNoCalza.map(function (m, i) {
        return '<label class="check"><input type="radio" name="motivo" value="' + m.clave + '"' + (i === 0 ? ' required' : '') + '> ' + h(m.texto) + '</label>';
      }).join('') + '</fieldset>' +
      '<fieldset class="campo"><label class="check"><input type="radio" name="nombre" value="si" checked> ' + h(rellenar(TPD.conNombre, { negocio: e.nombre })) + '</label>' +
      '<label class="check"><input type="radio" name="nombre" value="no"> ' + h(TPD.sinNombre) + '</label><p class="nota" style="margin:0">' + h(rellenar(TPD.sinNombreExplica, { negocio: e.nombre })) + '</p></fieldset>' +
      '<div class="error-campo" data-error hidden></div><div class="fila"><button class="boton-3" type="button" data-accion="cerrar-dialogo">' + h(TPD.cancelar) + '</button><button class="boton" type="submit">' + h(TPD.enviar) + '</button></div></form>');
  }
  function dialogoNoPodre(p) {
    var e = A.empresa(A.aviso(p.avisoId).empresaId);
    dialogo('<form data-form="pd-no-podre" data-pid="' + p.id + '"><h2>' + h(TPD.noPodreTitulo) + '</h2><p class="nota">' + h(rellenar(TPD.noPodreNota, { negocio: e.nombre })) + '</p>' +
      '<fieldset class="campo"><legend class="rotulo">' + h(TPD.noPodreIr) + '</legend>' + PS.motivosNoPodreIr.map(function (m, i) {
        return '<label class="check"><input type="radio" name="motivo" value="' + m.clave + '"' + (i === 0 ? ' required' : '') + '> ' + h(m.texto) + '</label>';
      }).join('') + '</fieldset>' +
      '<div class="error-campo" data-error hidden></div><div class="fila"><button class="boton-3" type="button" data-accion="cerrar-dialogo">' + h(TPD.cancelar) + '</button><button class="boton" type="submit">' + h(TPD.enviar) + '</button></div></form>');
  }
  function dialogoFecha(p, lado) {
    dialogo('<form data-form="pd-fecha" data-pid="' + p.id + '" data-lado="' + lado + '"><h2>' + h(lado === 'persona' ? TPD.proponerFecha : TPD.proponerDia) + '</h2>' +
      '<div class="campo"><label for="pdf-dia">' + h(TPD.fechaNueva) + '</label><input id="pdf-dia" name="dia" type="date" required min="' + isoDeDia(E().hoy + 1) + '" value="' + isoDeDia(E().hoy + 1) + '"></div>' +
      '<div class="error-campo" data-error hidden></div><div class="fila"><button class="boton-3" type="button" data-accion="cerrar-dialogo">' + h(TPD.cancelar) + '</button><button class="boton" type="submit">' + h(TPD.enviar) + '</button></div></form>');
  }
  // El día 1: la nota de «Sin mi nombre» va pegada a ese botón y dice lo que de verdad pasa con esa respuesta.
  function dialogoDia1(p, respuesta) {
    var e = A.empresa(A.aviso(p.avisoId).empresaId), o = PS.respuestasDia1.filter(function (x) { return x.clave === respuesta; })[0] || {};
    dialogo('<div class="pila-chica"><h2>' + h(rellenar(TPD.dia1ConNombre, { negocio: e.nombre })) + '</h2>' +
      '<div class="fila"><button class="boton" type="button" data-accion="pd-dia1-enviar" data-pid="' + p.id + '" data-respuesta="' + respuesta + '" data-nombre="si">' + h(TPD.dia1Envie) + '</button></div>' +
      '<div class="fila"><button class="boton-3" type="button" data-accion="pd-dia1-enviar" data-pid="' + p.id + '" data-respuesta="' + respuesta + '" data-nombre="no">' + h(TPD.sinNombre) + '</button></div>' +
      '<p class="nota" style="margin:0">' + h(rellenar(o.sueldoUHorario ? TPD.sinNombreSello : TPD.sinNombreSolo, { negocio: e.nombre })) + '</p>' +
      '<div class="fila"><button class="boton-texto" type="button" data-accion="cerrar-dialogo">' + h(TPD.cancelar) + '</button></div></div>');
  }

  // ---------- Cerrar un aviso (RF-TAL-23) ----------
  // Cerrar pregunta por qué. Si ya terminó, a quien sigue sin respuesta le llega que el aviso se cerró; si lo va a
  // corregir, no le llega nada a nadie. Le interesa y Entrevista siguen en los dos. El número que se ve antes sale de
  // la misma lista que después se avisa (A.sinRespuestaDeAviso), así que no puede decir otro.
  function botonCierre(a, motivo) { var V = VN.cerrarAviso; return motivo === 'corregir' ? V.siCorregir : A.sinRespuestaDeAviso(a).length ? V.siYAvisar : V.si; }
  function conFechaEnNegrita(texto, valores) {
    var b = {};
    Object.keys(valores).forEach(function (k) { b[k] = '<b>' + h(valores[k]) + '</b>'; });
    return rellenar(h(texto), b);
  }
  function lecturaCierre(a, motivo) {
    var V = VN.cerrarAviso, n = A.sinRespuestaDeAviso(a).length, m = A.enProcesoDeAviso(a).length;
    var siguen = m ? '<div class="aviso-s info">' + ic('estrella') + '<span><b>' + h(m === 1 ? V.sigueUna : rellenar(V.siguen, { n: m })) + '</b> ' + h(V.puede) + '</span></div>' : '';
    if (motivo === 'corregir') {
      var hasta = Math.min(E().hoy + P.diasParaCorregir, a.vence), alVencer = hasta === a.vence;
      return '<div class="aviso-s ok">' + ic('checkCirculo') + '<span><b>' + h(V.nadieRecibe) + '</b>' + (n ? ' ' + h(n === 1 ? V.leeCorrigiendoUna : rellenar(V.leeCorrigiendo, { n: n })) : '') + '</span></div>' +
        '<p>' + conFechaEnNegrita(alVencer ? V.hastaVence : V.hasta, { fecha: fechaDia(hasta) }) + ' ' + h(alVencer ? V.antesVence : rellenar(V.antes, { vence: fechaDia(a.vence) })) + '</p>' +
        siguen + '<p class="chico medio">' + h(V.aTiempo) + '</p>';
    }
    return (n ? '<div class="tarjeta lee"><span class="rotulo">' + h(n === 1 ? V.leeUna : rellenar(V.leen, { n: n })) + '</span><p>' + h(V.leeCerro) + '</p></div>' : '<p class="medio">' + h(V.nadie) + '</p>') +
      siguen + '<p class="chico medio">' + h(V.despues) + '</p>';
  }
  // fijo: «Ya no lo voy a publicar», para el aviso que se corrige. Ahí no hay nada que elegir: termina.
  function confirmarCierre(a, fijo) {
    if (!a || !(fijo ? A.seCorrige(a) : a.estado === 'activo')) return;
    var V = VN.cerrarAviso, motivo = fijo || 'termino';
    dialogoV({
      titulo: rellenar(fijo ? V.tituloTerminar : V.titulo, { aviso: a.titulo }),
      cuerpo: (fijo ? '' : '<p class="medio">' + h(V.porQue) + '</p><fieldset class="opciones" data-cambio="motivo-cierre"><legend class="oculto">' + h(V.porQue) + '</legend>' +
        V.motivos.map(function (x) { return '<label class="casilla"><input type="radio" name="motivo-cierre" value="' + x.clave + '"' + (x.clave === motivo ? ' checked' : '') + '><span>' + h(x.texto) + '</span></label>'; }).join('') + '</fieldset>') +
        '<div id="cierre-lee" data-aviso="' + a.id + '">' + lecturaCierre(a, motivo) + '</div>',
      pie: '<button class="btn btn-3" type="button" data-accion="cerrar-dialogo">' + h(V.volver) + '</button><button class="btn btn-1" type="button" id="cierre-si" data-accion="cerrar-aviso-si" data-aviso="' + a.id + '" data-motivo="' + motivo + '">' + h(botonCierre(a, motivo)) + '</button>',
    });
  }
  // El borrador que sale de un aviso, para corregirlo: cada opción guarda su id (decisión 7 del plan de R8).
  function borradorParaCorregir(a) {
    return { paso: 1, oficio: a.oficio, titulo: a.titulo, descripcion: a.descripcion || '', tareas: (a.tareas || []).join('\n'), requisitos: (a.requisitos || []).join('\n'),
      sinExperiencia: !!a.sinExperiencia, preguntas: (a.preguntas || []).map(function (q) { return { texto: q.texto, buena: q.buena || '' }; }),
      lugar: { modalidad: lugarDe(a).modalidad, direccion: lugarDe(a).direccion || '', distrito: lugarDe(a).distrito, referencia: lugarDe(a).referencia || '' },
      nocturno: !!a.nocturno, contrato: a.contrato || '', revisado: false, corrige: a.id,
      opciones: A.opcionesDe(a).map(function (o) { return { id: o.id, tipo: o.tipo, jornada: o.jornada, sueldoTipo: o.sueldo.tipo, min: String(o.sueldo.min), max: String(o.sueldo.max), periodo: o.sueldo.periodo, vacantes: o.vacantes }; }) };
  }
  function irACorregir(a) {
    borrador = borradorParaCorregir(a); guardarBorrador();
    ir('/empresa/publicar'); window.scrollTo(0, 0);
  }
  // Publicar otra vez lo que terminó es renovarlo: gasta una publicación, o se paga suelta.
  function volverAPublicar(a, pagada) {
    var e = A.empresa(a.empresaId);
    A.cambiar(function () { A.renovarAviso(a, pagada, A.cicloActual(e.id).id); });
    render();
    flotante(rellenar(VN.otraVez.listo, { dias: P.duracionAvisoDias }));
  }

  // ---------- Reportar ----------
  function abrirReporte(avisoId) {
    dialogo('<form data-form="reporte" data-aviso="' + avisoId + '"><h2>¿Qué pasa con este aviso?</h2>' +
      '<div class="campo">' + D.motivosDeReporte.map(function (m, i) { return '<label class="check"><input type="radio" name="motivo" value="' + h(m) + '"' + (i === 0 ? ' required' : '') + '> ' + h(m) + '</label>'; }).join('') + '</div>' +
      '<p class="nota">Lo revisa una persona de Coddvisor. Si le pidieron plata o algo grave, también puede denunciarlo a la policía.</p>' +
      '<div class="fila"><button class="boton-3" type="button" data-accion="cerrar-dialogo">Cancelar</button><button class="boton" type="submit">Enviar reporte</button></div></form>');
  }

  // ---------- Acciones (clics) ----------
  var acciones = {
    deshacer: function () {
      if (deshacerPropio) { var r = deshacerPropio; deshacerPropio = null; r(); flotante('Listo, se deshizo.'); return; }
      if (A.deshacer()) { render(); flotante('Listo, se deshizo.'); } },
    salir: function () { A.cambiar(function (e) { e.sesion = { papel: null, cuentaId: null }; }); olvidarLoDeLaPantalla(); ir('/'); },
    avanzar: function (el) {
      var n = Number(el.getAttribute('data-dias'));
      A.cambiar(function (e) { e.hoy += n; });
      render();
      flotante('Pasaron ' + n + (n === 1 ? ' día' : ' días') + '. Hoy es ' + fecha(E().hoy) + '.');
    },
    reiniciar: function () { A.reiniciar(); borrador = null; try { localStorage.removeItem(CLAVE_BORRADOR); } catch (err) { /* nada */ } ir('/'); flotante('Datos de ejemplo de nuevo.'); },
    'limpiar-filtros': function () { filtros = filtrosVacios(); filtrosAbiertos = false; render(); },
    'mas-filtros': function () { filtrosAbiertos = true; render(); },
    'cerrar-filtros': function () { cerrarFiltros(); },
    'cerrar-postular': function (el) { cerrarPostular(el.getAttribute('data-aviso')); },
    'guardar-aviso': function (el) {
      var s = sesion(), id = el.getAttribute('data-id');
      if (s.papel !== 'postulante' || !s.postulante) { flotante('Entre y complete su perfil para guardar avisos.'); ir(s.papel === 'postulante' ? '/perfil' : '/entrar/postulante'); return; }
      var r;
      A.cambiar(function () { r = A.alternarGuardado(s.postulante.id, id); });
      if (r === null) { flotante('No se pudo guardar el aviso.'); return; }
      if (/^#\/guardados/.test(location.hash)) { render(); } else {
        // El mismo aviso puede estar en la lista y al lado: los dos corazones cambian juntos.
        var txt = r ? 'Quitar de mis guardados' : 'Guardar este aviso';
        Array.prototype.forEach.call(document.querySelectorAll('[data-accion="guardar-aviso"][data-id="' + id + '"]'), function (b) {
          b.classList.toggle('activo', r); b.setAttribute('aria-pressed', String(r)); b.setAttribute('aria-label', txt); b.title = txt;
        });
      }
      flotante(r ? 'Guardado. Lo encuentra en «Guardados».' : 'Quitado de sus guardados.', function () { A.alternarGuardado(s.postulante.id, id); A.guardar(); render(); });
    },
    compartir: function (el) {
      var a = A.aviso(el.getAttribute('data-id'));
      if (!a) return;
      var url = location.href.split('#')[0] + '#/aviso/' + a.id;
      var texto = a.titulo + ' en ' + A.empresa(a.empresaId).nombre + ', ' + dondePublico(a);
      if (navigator.share) { navigator.share({ title: a.titulo, text: texto, url: url }).catch(function () { /* cerró el cuadro */ }); return; }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(function () { flotante('Enlace copiado. Pegue donde quiera compartirlo.'); }, function () { flotante('Copie este enlace: ' + url); });
      else flotante('Copie este enlace: ' + url);
    },
    'repetir-busqueda': function (el) {
      var b = A.busquedasRecientes()[Number(el.getAttribute('data-i'))];
      if (!b) return;
      filtros = Object.assign(filtrosVacios(), JSON.parse(JSON.stringify(b)));
      ir('/');
    },
    'olvidar-busqueda': function (el) { A.cambiar(function () { A.olvidarBusqueda(Number(el.getAttribute('data-i'))); }); render(); },
    'olvidar-busquedas': function () { A.cambiar(function () { A.olvidarBusquedas(); }); render(); flotante('Listo, se borraron sus búsquedas.'); },
    'cargo-nuevo': function () { var i = document.getElementById('buscar-cargo'); abrirCargoNuevo(i ? i.value.trim() : ''); },
    // ¿Qué busca hoy? Cada atajo pone o quita su filtro.
    'atajo-rapido': function (el) {
      var x = D.queBusca.atajos.filter(function (y) { return y.clave === el.getAttribute('data-clave'); })[0];
      if (x) { alternarAtajo(x); render(); }
    },
    google: function (el) {
      var papel = el.getAttribute('data-papel'), volver = el.getAttribute('data-volver');
      var demo = papel === 'empresa' ? A.cuenta('c-emp') : A.cuenta('c-post');
      dialogo('<h2>Elija una cuenta de Google</h2><p class="nota">Simulado en el prototipo.</p>' +
        '<button class="boton-proveedor" type="button" data-accion="google-cuenta" data-cuenta="' + demo.id + '" data-papel="' + papel + '" data-volver="' + h(volver) + '">' + h(demo.nombre) + ' <span class="nota">' + h(demo.contacto) + '</span></button>' +
        '<form data-form="google-otra" data-papel="' + papel + '" data-volver="' + h(volver) + '"><div class="campo"><label for="go">Otra cuenta: su nombre</label><input id="go" name="nombre" type="text" required></div>' +
        '<div class="campo"><label for="gc">Su correo de Google</label><input id="gc" name="correo" type="email" required></div>' +
        '<div class="fila"><button class="boton-3" type="button" data-accion="cerrar-dialogo">Cancelar</button><button class="boton" type="submit">Continuar</button></div></form>');
    },
    'otro-correo': function (el) {
      var volver = el.getAttribute('data-volver');
      A.cambiar(function (e) { e.sesion = { papel: null, cuentaId: null }; });
      olvidarLoDeLaPantalla();
      ir('/entrar/' + el.getAttribute('data-papel') + (volver ? '?volver=' + encodeURIComponent(volver) : ''));
    },
    'aceptar-trabajo': function () {
      var s = sesion(), e = A.empresa(s.cuenta.invitacion.empresaId);
      A.cambiar(function () { A.aceptarTrabajo(s.cuenta.id, e.id); });
      ir('/empresa');
      flotante(rellenar(VLA.aceptada, { negocio: e.nombre }));
    },
    'dejar-negocio': function () {
      var e = negocioDe(sesion());
      dialogoV({ titulo: rellenar(VLA.dejarTitulo, { negocio: e.nombre }), cuerpo: [enPausa(sesion()) ? VLA.dejarEnPausa : VLA.dejarAhora, VLA.dejarVuelve, VLA.dejarOtraVez].map(function (x) { return '<p>' + h(x) + '</p>'; }).join(''),
        pie: '<button class="btn btn-3" type="button" data-accion="cerrar-dialogo">' + h(VLA.dejarNo) + '</button><button class="btn btn-2" type="button" data-accion="dejar-negocio-si">' + h(VLA.dejarSi) + '</button>' });
    },
    'dejar-negocio-si': function () {
      var s = sesion(), e = negocioDe(s);
      A.cambiar(function () { A.dejarTrabajo(s.cuenta.id); });
      cerrarDialogo(); olvidarLoDeLaPantalla();
      ir('/perfil');
      flotante(rellenar(VLA.dejado, { negocio: e.nombre }));
    },
    'google-cuenta': function (el) { cerrarDialogo(); entrar(el.getAttribute('data-papel'), el.getAttribute('data-cuenta'), el.getAttribute('data-volver')); },
    'cerrar-dialogo': cerrarDialogo,
    'ver-cv': function (el) {
      var cv = buscarCv(el.getAttribute('data-archivo'));
      if (!esPdf(cv)) return;
      dialogo('<div class="dialogo-cv"><h2>' + h(cv.nombre) + '</h2><iframe class="visor-cv visor-grande" src="' + urlDeArchivo(cv) + '" title="Vista previa del CV ' + h(cv.nombre) + '"></iframe>' +
        '<div class="fila"><a class="boton-3" href="' + urlDeArchivo(cv) + '" download="' + h(cv.nombre) + '">' + icono('descargar') + 'Descargar</a><button class="boton-3" type="button" data-accion="cerrar-dialogo" autofocus>Cerrar</button></div></div>');
    },
    // Quitar no pregunta (EX-11): se hace y se ofrece Deshacer. El archivo sigue guardado hasta que se guarde el perfil.
    // Una ficha se prende y se apaga. Los trabajos que busca tienen tope.
    ficha: function (el) {
      var f = el.closest('form'), prender = el.getAttribute('aria-pressed') !== 'true';
      if (prender && el.getAttribute('data-grupo') === 'oficios' && f && valores(f, 'oficios').length >= P.maxOficiosPorPersona) { flotante(rellenar(VPF.maxOficios, { n: P.maxOficiosPorPersona })); return; }
      el.setAttribute('aria-pressed', prender ? 'true' : 'false');
      if (f && f.hasAttribute('data-vivo')) vivo(f);
    },
    'sumar-experiencia': function (el) {
      var f = el.closest('form'), c = document.getElementById('perfil-experiencias');
      if (c.querySelectorAll('[data-exp]').length >= P.maxExperiencias) { flotante(rellenar(VPF.maxTrabajos, { n: P.maxExperiencias })); return; }
      c.insertAdjacentHTML('beforeend', filaTrabajoV({}));
      var sel = c.querySelector('[data-exp]:last-child select'); if (sel) sel.focus();
      actualizarVistaPerfil(f);
    },
    'quitar-experiencia': function (el) {
      var f = el.closest('form');
      el.closest('[data-exp]').remove();
      actualizarVistaPerfil(f);
    },
    'descargar-cv-pdf': function () {
      var r = cvPdfDelFormulario();
      if (!r) return;
      var url = URL.createObjectURL(r.blob), a = document.createElement('a');
      a.href = url; a.download = r.nombre; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
      flotante('Descargamos su CV en PDF.');
    },
    'ver-cv-pdf': function () {
      var r = cvPdfDelFormulario();
      if (!r) return;
      var url = URL.createObjectURL(r.blob);
      dialogo('<div class="dialogo-cv"><h2>' + h(r.nombre) + '</h2><iframe class="visor-cv visor-grande" src="' + url + '" title="Vista previa de su CV en PDF"></iframe>' +
        '<div class="fila"><a class="boton-3" href="' + url + '" download="' + h(r.nombre) + '">' + icono('descargar') + 'Descargar</a><button class="boton-3" type="button" data-accion="cerrar-dialogo" autofocus>Cerrar</button></div></div>');
    },
    // Guardar o quitar a alguien de «Para volver a llamar». Se puede deshacer.
    favorito: function (el) {
      var emp = sesion().empresa, id = el.getAttribute('data-id');
      if (!emp) return;
      var estaba = (emp.favoritos || []).indexOf(id) !== -1;
      A.cambiar(function () {
        emp.favoritos = emp.favoritos || [];
        var i = emp.favoritos.indexOf(id);
        if (i === -1) emp.favoritos.push(id); else emp.favoritos.splice(i, 1);
      });
      render();
      flotante(estaba ? 'La quitamos de «Para volver a llamar».' : 'Guardada en «Para volver a llamar». Solo usted la ve.', true);
    },
    // Invitar a alguien guardado a un aviso activo en el que todavía no postuló.
    invitar: function (el) {
      var emp = sesion().empresa, per = A.postulante(el.getAttribute('data-id'));
      if (!emp || !per) return;
      var libres = E().avisos.filter(function (a) {
        return a.empresaId === emp.id && a.estado === 'activo' && !A.invitacionDe(per.id, a.id) &&
          !E().postulaciones.some(function (p) { return p.avisoId === a.id && p.postulanteId === per.id && p.etapa !== 'retirada'; });
      });
      if (!libres.length) {
        dialogo('<div><h2>No hay avisos para invitar</h2><p>' + h(per.nombre) + ' ya postuló o ya fue invitada a todos sus avisos activos. Puede <a href="#/empresa/publicar">publicar uno nuevo</a> e invitarla después.</p><div class="fila"><button class="boton-3" type="button" data-accion="cerrar-dialogo" autofocus>Cerrar</button></div></div>');
        return;
      }
      dialogo('<form data-form="invitar" data-id="' + h(per.id) + '"><h2>Invitar a ' + h(per.nombre) + ' a postular</h2>' +
        '<p class="nota">Ella decide si postula. Si lo hace, se abre el chat de Coddvisor. No se comparte su celular ni su correo.</p>' +
        '<div class="campo"><label for="inv-a">¿A cuál aviso?</label><select id="inv-a" name="aviso">' + libres.map(function (a) { return '<option value="' + h(a.id) + '">' + h(a.titulo) + '</option>'; }).join('') + '</select></div>' +
        '<div class="campo"><label for="inv-m">Mensaje <span class="nota">(opcional)</span></label><textarea id="inv-m" name="mensaje" rows="3" maxlength="' + P.largoMensajeInvitacion + '">' + h(D.mensajes.invitacionBase) + '</textarea></div>' +
        '<div class="error-campo" data-error hidden></div>' +
        '<div class="fila"><button class="boton-3" type="button" data-accion="cerrar-dialogo">Cancelar</button><button class="boton" type="submit">Enviar invitación</button></div></form>');
    },
    'no-invitacion': function (el) {
      var s = sesion(), id = el.getAttribute('data-aviso');
      if (!s.postulante) return;
      A.cambiar(function () { A.responderInvitacion(s.postulante.id, id, 'declinada'); });
      render();
      flotante('Listo. Le avisamos que ahora no le interesa.');
    },
    // «Ya llegué»: un mensaje del sistema en el chat, para quien llega a una entrevista.
    'no-me-recibieron': function (el) {
      var p = A.postulacion(el.getAttribute('data-pid'));
      if (!p || !p.entrevista) return;
      A.cambiar(function () { A.noMeRecibieron(p); });
      render();
      flotante(CITA.noMeRecibieron.paraLaPersona);
    },
    'ya-llegue': function (el) {
      var p = A.postulacion(el.getAttribute('data-pid'));
      if (!p) return;
      if (p.entrevista && p.entrevista.situacion) {
        A.cambiar(function () { A.marcarLlegada(p, 'persona'); });
        render();
        flotante('Le avisamos al negocio que llegó, con su código ' + p.entrevista.codigo + '.');
        return;
      }
      A.cambiar(function () {
        p.entrevista = p.entrevista || {};
        p.entrevista.llego = E().hoy;
        A.agregarMensaje(p.id, 'sistema', A.postulante(p.postulanteId).nombre + ' avisó que ya llegó a la entrevista.');
      });
      render();
      flotante('Le avisamos al negocio que ya llegó.');
    },
    'quitar-cv-extra': function () {
      var antes = cvPostulacion, f = document.querySelector('form[data-form="postular"]');
      cvPostulacion = null; pintarCvExtra(); if (f) actualizarResumenEnvio(f);
      flotante('Quitamos ese CV.', function () { cvPostulacion = antes; pintarCvExtra(); var g = document.querySelector('form[data-form="postular"]'); if (g) actualizarResumenEnvio(g); });
    },
    'ver-perfil-armado': function () {
      var per = sesion().postulante;
      if (per) dialogo('<div class="dialogo-cv"><h2>Así verá el negocio su perfil</h2>' + cvArmado(per) + '<div class="fila" style="margin-top:var(--espacio-3)"><button class="boton-3" type="button" data-accion="cerrar-dialogo" autofocus>Cerrar</button></div></div>');
    },
    'ver-doc': function (el) {
      var d = buscarDoc(el.getAttribute('data-id'));
      if (!d || !tieneArchivo(d)) return;
      var url = urlDeArchivo(d);
      dialogo('<div class="dialogo-cv"><h2>' + h(d.nombre) + '</h2>' +
        (esImagen(d) ? '<img class="visor-doc" src="' + url + '" alt="' + h(tipoDoc(d.clase).texto) + ': ' + h(d.nombre) + '">' : '<iframe class="visor-cv visor-grande" src="' + url + '" title="Vista previa de ' + h(d.nombre) + '"></iframe>') +
        '<div class="fila"><a class="boton-3" href="' + url + '" download="' + h(d.nombre) + '">' + icono('descargar') + 'Descargar</a><button class="boton-3" type="button" data-accion="cerrar-dialogo" autofocus>Cerrar</button></div></div>');
    },
    // Quitar no pregunta (EX-11): se hace y se ofrece Deshacer. El archivo sigue guardado hasta guardar el perfil.
    'quitar-doc': function (el) {
      var id = el.getAttribute('data-id'), antes = docsEditables().slice();
      var d = antes.filter(function (x) { return x.id === id; })[0];
      if (!d) return;
      docsEnEdicion = antes.filter(function (x) { return x.id !== id; });
      pintarDocs();
      flotante('Quitamos «' + d.nombre + '». Se guarda al tocar «Guardar cambios».', function () { docsEnEdicion = antes; pintarDocs(); });
    },
    'quitar-cv': function () {
      var anterior = cvVigente(sesion().postulante);
      if (!anterior) return;
      cvEnEdicion = null;
      var f = document.querySelector('form[data-form="perfil"]');
      var entrada = f && f.cv; if (entrada) entrada.value = '';
      if (f) actualizarVistaPerfil(f);
      flotante('Quitamos su CV. Se guarda al tocar «Guardar cambios».', function () {
        cvEnEdicion = anterior;
        var g = document.querySelector('form[data-form="perfil"]');
        if (g) actualizarVistaPerfil(g);
      });
    },
    plan: function (el) {
      var s = sesion(), e = s.empresa, hoy = E().hoy;
      var nuevo = A.planPorClave(el.getAttribute('data-plan'));
      var ciclo = A.cicloActual(e.id), actual = ciclo.plan;
      function anotar(desde, hasta, monto, tipo, aviso) {
        return function () {
          A.cambiar(function (est) { est.suscripciones.push({ id: A.nuevoId('s'), empresaId: e.id, plan: nuevo.clave, desde: desde, hasta: hasta, monto: monto, tipo: tipo, fecha: est.hoy }); });
          ir('/empresa/planes');
          flotante(aviso);
        };
      }
      if (!nuevo.precioMensual) {
        flotante(ciclo.pagado ? 'Su plan sigue hasta el ' + fecha(ciclo.hasta) + '. Si no lo renueva, ese día vuelve al gratis, sin cobros.' : 'Ya está en el plan gratis.');
        return;
      }
      if (!ciclo.pagado) {
        // Del gratis a un plan pagado: precio completo, 30 días desde hoy.
        pedirPago('Plan ' + nuevo.nombre + ', ' + P.diasDelPlanPagado + ' días', nuevo.precioMensual,
          anotar(hoy, hoy + P.diasDelPlanPagado, nuevo.precioMensual, 'nuevo', 'Listo: plan ' + nuevo.nombre + ' hasta el ' + fecha(hoy + P.diasDelPlanPagado) + '.'),
          'Del ' + fecha(hoy) + ' al ' + fecha(hoy + P.diasDelPlanPagado) + '. Sin cobros automáticos: le avisamos antes de que venza.',
          { tipo: 'plan', pedido: { clase: 'plan', plan: nuevo.clave, tipo: 'nuevo' } });
        return;
      }
      var dias = ciclo.hasta - hoy;
      if (nuevo.precioMensual > actual.precioMensual) {
        // Subir: solo la diferencia, por los días que le quedan. Las publicaciones usadas siguen contando.
        var diferencia = nuevo.precioMensual - actual.precioMensual;
        var monto = Math.round(diferencia * dias / P.diasDelPlanPagado);
        pedirPago('Subir a ' + nuevo.nombre, monto,
          anotar(hoy, ciclo.hasta, monto, 'mejora', 'Listo: ahora tiene ' + nuevo.nombre + ' hasta el ' + fecha(ciclo.hasta) + '.'),
          'Diferencia de ' + dinero.format(diferencia) + ' al mes, por los ' + dias + ' de ' + P.diasDelPlanPagado + ' días que le quedan. Su plan sigue venciendo el ' + fecha(ciclo.hasta) + '.', { tipo: 'plan' });
        return;
      }
      // Bajar: se compra para cuando termine el plan actual. Nada se devuelve.
      if (A.suscripcionSiguiente(e.id)) { flotante('Ya tiene un plan comprado para después del ' + fecha(ciclo.hasta) + '.'); return; }
      pedirPago('Plan ' + nuevo.nombre + ' desde el ' + fecha(ciclo.hasta), nuevo.precioMensual,
        anotar(ciclo.hasta, ciclo.hasta + P.diasDelPlanPagado, nuevo.precioMensual, 'cambio', 'Listo: desde el ' + fecha(ciclo.hasta) + ' tendrá ' + nuevo.nombre + '.'),
        'Empieza cuando termine su plan actual, el ' + fecha(ciclo.hasta) + ', y dura ' + P.diasDelPlanPagado + ' días.', { tipo: 'plan' });
    },
    'renovar-plan': function () {
      var s = sesion(), e = s.empresa;
      var ciclo = A.cicloActual(e.id);
      if (!ciclo.pagado || A.suscripcionSiguiente(e.id)) return;
      var plan = ciclo.plan;
      pedirPago('Renovar ' + plan.nombre, plan.precioMensual, function () {
        A.cambiar(function (est) { est.suscripciones.push({ id: A.nuevoId('s'), empresaId: e.id, plan: plan.clave, desde: ciclo.hasta, hasta: ciclo.hasta + P.diasDelPlanPagado, monto: plan.precioMensual, tipo: 'renovacion', fecha: est.hoy }); });
        render();
        flotante('Renovado: sigue con ' + plan.nombre + ' hasta el ' + fecha(ciclo.hasta + P.diasDelPlanPagado) + '.');
      }, 'Del ' + fecha(ciclo.hasta) + ' al ' + fecha(ciclo.hasta + P.diasDelPlanPagado) + '.', { tipo: 'plan', pedido: { clase: 'plan', plan: plan.clave, tipo: 'renovacion' } });
    },
    reportar: function (el) { abrirReporte(el.getAttribute('data-aviso')); },
    'quitar-postulacion': function (el) {
      var p = leida(A.postulacion(el.getAttribute('data-pid'))), TT = UP.termino;
      dialogoV({
        titulo: TT.quitarTitulo,
        cuerpo: '<p class="medio">' + h(TT.quitarNota + ' ' + TT.quitarOtraVez) + '</p>',
        pie: '<button class="btn btn-3" type="button" data-accion="cerrar-dialogo">' + h(TT.volver) + '</button><button class="btn btn-1" type="button" data-accion="quitar-postulacion-si" data-pid="' + p.id + '">' + h(TT.quitar) + '</button>',
      });
    },
    'quitar-postulacion-si': function (el) {
      var p = A.postulacion(el.getAttribute('data-pid')), listo;
      cerrarDialogo();
      A.cambiar(function () { listo = A.quitarDeLaLista(p); });
      if (!listo) { render(); return; }
      ir('/mis-postulaciones');
      flotante(UP.termino.quitada);
    },
    retirar: function (el) {
      var pid = el.getAttribute('data-pid');
      dialogo('<form data-form="retiro" data-pid="' + pid + '"><h2>¿Por qué la retira?</h2><p>El negocio deja de ver sus datos. No podrá volver a postular a este aviso.</p><p class="nota">El negocio no ve el motivo. Retirar no le castiga: el cupo le vuelve' +
        ' al instante, salvo con «Ya no me interesa», que vuelve en ' + CR.motivosDeRetiro.filter(function (m) { return m.diasCupo; })[0].diasCupo * 24 + ' horas.</p>' +
        '<div class="campo">' + CR.motivosDeRetiro.map(function (m, i) { return '<label class="check"><input type="radio" name="motivo" value="' + m.clave + '"' + (i === 0 ? ' required' : '') + '> ' + h(m.texto) + '</label>'; }).join('') + '</div>' +
        '<p class="nota">Si le pidieron dinero o no se sintió con seguridad, también se lo contamos a una persona de Coddvisor, en privado.</p>' +
        '<div class="fila"><button class="boton-3" type="button" data-accion="cerrar-dialogo">Cancelar</button><button class="boton" type="submit">Retirar</button></div></form>');
    },
    'tengo-requisito': function (el) {
      var s = sesion(), r = el.getAttribute('data-requisito');
      if (!s.postulante) return;
      A.cambiar(function () { A.tengoRequisito(s.postulante.id, r); });
      render();
      flotante(el.getAttribute('data-donde') === 'aviso' ? TA.anotado : 'Anotado. Ya puede volver a postular donde se lo pidieron.', true);
    },
    'pedir-revision-descarte': function () { flotante('Listo. Una persona de Coddvisor revisará el motivo y le responderá en su campana.'); },
    'reserva-si': function (el) { var p = A.postulacion(el.getAttribute('data-pid')); A.cambiar(function () { A.responderReserva(p, true); }); render(); flotante('Entró a su lista de reserva. Si vuelve a publicar este puesto, le invitamos.'); },
    'reserva-no': function (el) { var p = A.postulacion(el.getAttribute('data-pid')); A.cambiar(function () { A.responderReserva(p, false); }); render(); flotante('Listo. No entra a la lista de reserva.'); },
    // La cita: el SMS simulado, confirmar, no poder, cancelar, el ajuste, el plantón y su espejo.
    'plantilla-mensaje': function (el) { var i = el.closest('.chat').querySelector('input[name="texto"]'); if (i) { i.value = el.getAttribute('data-t'); i.focus(); } },
    'enviar-sms': function (el) {
      var f = el.closest('form'), cel = (f.celular.value || '').replace(/\D/g, '');
      if (!/^9\d{8}$/.test(cel)) return error(f, 'Escriba su celular de 9 cifras, empieza con 9.');
      // Pedir el código vuelve a pintar la tarjeta: la hora y el ajuste que ya eligió viajan con el SMS para no perderlos.
      smsCita = { pid: el.getAttribute('data-pid'), celular: cel, hora: valores(f, 'hora')[0] || '', ajuste: f.ajuste.value };
      render();
      var c = document.getElementById('csms'); if (c) c.focus();
    },
    'confirmar-cita': function (el) { var p = A.postulacion(el.getAttribute('data-pid')); A.cambiar(function () { A.confirmarCita(p); }); render(); flotante('Gracias. Le avisamos al negocio que va.'); },
    'cancelar-cita': function (el) {
      var p = A.postulacion(el.getAttribute('data-pid')), como;
      A.cambiar(function () { como = A.cancelarCita(p, 'persona'); });
      render();
      flotante({ gratis: 'Listo. Canceló sin costo y le avisamos al negocio.', emergencia: 'Listo. Usó una de sus emergencias del año: no le cuenta.', tarde: 'Listo. Fue tarde: cuenta como la mitad de no ir.' }[como]);
    },
    'cancelar-cita-negocio': function (el) {
      var p = A.postulacion(el.getAttribute('data-pid')), como;
      A.cambiar(function () { como = A.cancelarCita(p, 'negocio'); });
      render();
      flotante(como === 'tarde' ? 'Canceló con poca anticipación: cuenta para su sello «Cumple sus citas».' : 'Listo. Le avisamos a la persona.');
    },
    'ajuste-cita': function (el) {
      var p = A.postulacion(el.getAttribute('data-pid')), si = el.getAttribute('data-valor') === 'si';
      A.cambiar(function () { p.entrevista.ajusteRespuesta = si ? 'sí, lo preparamos' : 'no podemos, le escribimos por el chat'; A.agregarMensaje(p.id, 'sistema', si ? 'El negocio respondió a su pedido: sí, lo prepara.' : 'El negocio no puede con ese ajuste y le escribe por aquí para ver otra forma.'); });
      render();
    },
    'no-llego': function (el) {
      var p = A.postulacion(el.getAttribute('data-pid'));
      A.cambiar(function () { A.marcarNoLlego(p); });
      render();
      flotante('Anotado. La persona tiene ' + CITA.horasParaDisputar + ' horas para decir si fue.');
    },
    'entendi-planton': function () { var per = sesion().postulante; A.cambiar(function () { A.vioReglaPlanton(per); }); render(); },
    'disputar-planton': function (el) { var p = A.postulacion(el.getAttribute('data-pid')); A.cambiar(function () { A.disputarPlanton(p); }); render(); flotante('Lo revisa una persona de Coddvisor. Mientras tanto, no cuenta.'); },
    'no-me-senti-segura': function (el) {
      var p = A.postulacion(el.getAttribute('data-pid'));
      A.cambiar(function () { A.noMeSentiSegura(p); if (p.entrevista.situacion === 'aceptada' || p.entrevista.situacion === 'propuesta') { p.entrevista.situacion = 'cancelada'; A.agregarMensaje(p.id, 'sistema', A.postulante(p.postulanteId).nombre + ' no podrá ir a la entrevista.'); } });
      render();
      flotante('Gracias por contarnos. No cuenta en su contra y el negocio no lo ve.');
    },
    'olvidar-confirmacion': function (el) { var per = sesion().postulante; A.cambiar(function () { A.olvidarConfirmacion(per, el.getAttribute('data-id')); }); render(); flotante('Listo. Se borró de su perfil.', true); },
    'companero-confirma': function (el) { var per = sesion().postulante; A.cambiar(function () { A.confirmaCompanero(per, el.getAttribute('data-id')); }); render(); flotante('Su compañero lo confirmó.'); },
    'pedir-companero': function (el) {
      var f = el.closest('form'), per = sesion().postulante, err = f.querySelector('[data-error-companero]');
      var d = { nombre: f.cpNombre.value.trim(), lugar: f.cpLugar.value.trim(), desde: f.cpDesde.value.trim(), hasta: f.cpHasta.value.trim() };
      var mal = !d.nombre ? 'Escriba el nombre de su compañero.' : !d.lugar ? 'Escriba dónde trabajaron juntos.' : !/^\d{4}$/.test(d.desde) || !/^\d{4}$/.test(d.hasta) || d.hasta < d.desde ? 'Escriba los años con 4 cifras, el segundo igual o después del primero.' : '';
      if (mal) { err.innerHTML = ic('alerta', 'ic-16') + h(mal); err.hidden = false; return; }
      var r;
      A.cambiar(function () { r = A.pedirCompanero(per, d); });
      if (r.error) { err.innerHTML = ic('alerta', 'ic-16') + h('Ya pidió a ' + CR.confirmaciones.maxCompaneros + ' compañeros.'); err.hidden = false; return; }
      render();
      flotante('Le pedimos a ' + d.nombre + ' que lo confirme desde su cuenta.');
    },
    'ofrecer-mi-gente': function (el) { var p = A.postulacion(el.getAttribute('data-pid')); A.cambiar(function () { A.ofrecerMiGente(p); }); render(); flotante('Le preguntamos a ' + A.postulante(p.postulanteId).nombre + ' si quiere entrar a Mi gente.'); },
    'mi-gente-si': function (el) { A.cambiar(function () { A.responderMiGente(el.getAttribute('data-id'), true); }); render(); flotante('Listo. Le llamarán en la próxima temporada.'); },
    'mi-gente-no': function (el) { A.cambiar(function () { A.responderMiGente(el.getAttribute('data-id'), false); }); render(); flotante('Listo. No entra a la lista.'); },
    'mi-gente-renovar': function (el) { A.cambiar(function () { A.renovarMiGente(el.getAttribute('data-id')); }); render(); flotante('Renovado por ' + MG.meses + ' meses más.'); },
    'mi-gente-salir': function (el) { A.cambiar(function () { A.salirDeMiGente(el.getAttribute('data-id')); }); render(); flotante('Salió de la lista. El negocio no ve el motivo.'); },
    'llamado-si': function (el) { var per = sesion().postulante; A.cambiar(function () { A.responderLlamado(el.getAttribute('data-id'), per.id, 'si'); }); render(); flotante('Le avisamos al negocio que sí puede.'); },
    'llamado-no': function (el) { var per = sesion().postulante; A.cambiar(function () { A.responderLlamado(el.getAttribute('data-id'), per.id, 'no'); }); render(); flotante('Le avisamos que esta vez no puede. No le cuenta en contra.'); },
    'llamar-mi-gente': function () {
      var e = sesion().empresa, ofs = [];
      A.miGenteDe(e.id).forEach(function (g) { if (g.situacion === 'aceptada' && ofs.indexOf(g.oficio) === -1) ofs.push(g.oficio); });
      dialogo('<form data-form="llamar-mi-gente"><h2>Llamar a mi gente</h2><p class="nota">Les llega a quienes guardó para ese oficio. No se publica ni gasta publicación.</p>' +
        '<div class="campo"><label for="lg-o">¿Para qué?</label><select id="lg-o" name="oficio">' + ofs.map(function (o) { return '<option value="' + h(o) + '">' + h(oficio(o).nombre) + ' (' + A.miGenteDe(e.id).filter(function (g) { return g.oficio === o && g.situacion === 'aceptada'; }).length + ')</option>'; }).join('') + '</select></div>' +
        '<div class="campo"><label for="lg-c">¿Cuándo?</label><input id="lg-c" name="cuando" type="text" required maxlength="60" placeholder="Por ejemplo: del 15 al 31 de diciembre"></div>' +
        '<div class="campo"><label for="lg-m">Un mensaje <span class="nota">(opcional)</span></label><textarea id="lg-m" name="mensaje" rows="2" maxlength="200"></textarea></div>' +
        '<div class="error-campo" data-error hidden></div><div class="fila"><button class="boton-3" type="button" data-accion="cerrar-dialogo">Cancelar</button><button class="boton" type="submit">Llamar</button></div></form>');
    },
    'sus-derechos': function () {
      dialogo('<h2>Sus derechos</h2><ul>' + SE.derechos.map(function (d) { return '<li>' + h(d) + '</li>'; }).join('') + '</ul><p class="nota">' + h(SE.metodo) + '</p><div class="fila"><button class="boton" type="button" data-accion="cerrar-dialogo">Entendido</button></div>');
    },
    'reserva-salir': function (el) { var p = A.postulacion(el.getAttribute('data-pid')); A.cambiar(function () { A.salirDeReserva(p); }); render(); flotante('Salió de la lista de reserva. El negocio no ve el motivo.'); },
    'nota-foco-vista': function () {
      var emp = sesion().empresa;
      if (!emp) return;
      A.cambiar(function () { emp.vioNotaFoco = true; });
      render();
    },
    'alertas-perfil': function () {
      var s = sesion();
      A.cambiar(function (e) {
        s.postulante.oficios.forEach(function (o) {
          if (!e.alertas.some(function (x) { return x.postulanteId === s.postulante.id && x.oficio === o; })) e.alertas.push({ postulanteId: s.postulante.id, oficio: o, canal: 'pagina' });
        });
      });
      render();
      flotante('Le avisaremos de los avisos nuevos en la página.');
    },
    gesto: function (el) { gesto(el.getAttribute('data-pid'), el.getAttribute('data-gesto')); },
    ver: function (el) { ir('/empresa/postulante/' + el.getAttribute('data-pid')); },
    asistio: function (el) {
      var p = A.postulacion(el.getAttribute('data-pid'));
      A.cambiar(function () { p.nota.asistio = el.getAttribute('data-valor'); });
      render();
    },
    // Renovar lo que está por vencer, o lo que ya venció desde un pendiente. Con A.renovarAviso: lo que se leía
    // terminado queda así (RF-TAL-23).
    renovar: function (el) {
      var a = A.aviso(el.getAttribute('data-aviso'));
      var e = A.empresa(a.empresaId);
      if (motivoSinPublicar(e)) { flotante(motivoSinPublicar(e)); return; }
      if (a.estado !== 'activo' && !A.conRuc(e) && A.avisosActivosDe(e.id).length >= P.avisosActivosSinRuc) { flotante('Ya tiene ' + P.avisosActivosSinRuc + ' avisos activos. Registre su RUC o cierre uno.'); return; }
      function renovar(pagada) {
        A.cambiar(function () { A.renovarAviso(a, pagada, A.cicloActual(e.id).id); });
        render();
        flotante('Renovado hasta el ' + fecha(a.vence) + '.', !pagada);
      }
      if (A.cupoDelMes(e.id).quedan) renovar(false);
      else pedirPago('Renovar «' + a.titulo + '»', D.publicacionSuelta.precio, function () { renovar(true); }, null, { tipo: 'suelta' });
    },
    'cerrar-aviso': function (el) { confirmarCierre(A.aviso(el.getAttribute('data-aviso'))); },
    'terminar-correccion': function (el) { confirmarCierre(A.aviso(el.getAttribute('data-aviso')), 'termino'); },
    'corregir-aviso': function (el) { var a = A.aviso(el.getAttribute('data-aviso')); cerrarDialogo(); if (a && A.seCorrige(a)) irACorregir(a); else render(); },
    // Cerrar no se deshace (RF-TAL-23). Si el aviso ya no está para cerrarse así (otra pestaña, dos toques), no se
    // cierra ni se avisa otra vez.
    'cerrar-aviso-si': function (el) {
      var a = A.aviso(el.getAttribute('data-aviso')), motivo = el.getAttribute('data-motivo'), V = VN.cerrarAviso, avisadas;
      cerrarDialogo();
      A.cambiar(function () { avisadas = A.cerrarAviso(a, motivo); });
      if (!avisadas) { render(); return; }
      if (motivo === 'corregir') { irACorregir(a); flotante(rellenar(V.listoCorregir, { fecha: fechaDia(a.corregirHasta) })); return; }
      if (borrador && borrador.corrige === a.id) { borrador = null; try { localStorage.removeItem(CLAVE_BORRADOR); } catch (err) { /* nada */ } }
      render();
      flotante(avisadas.length ? rellenar(V.listoAvisados, { n: avisadas.length, personas: avisadas.length === 1 ? 'persona' : 'personas' }) : V.listo);
    },
    'volver-a-publicar': function (el) {
      var a = A.aviso(el.getAttribute('data-aviso')), e = A.empresa(a.empresaId), V = VN.otraVez;
      dialogoV({
        titulo: rellenar(V.titulo, { aviso: a.titulo }),
        cuerpo: '<p>' + h(A.cupoDelMes(e.id).quedan ? rellenar(V.usa, { dias: P.duracionAvisoDias }) : rellenar(V.cuesta, { dias: P.duracionAvisoDias, precio: dinero.format(D.publicacionSuelta.precio) })) + '</p>' +
          '<p class="chico medio">' + h(V.nota) + '</p>',
        pie: '<button class="btn btn-3" type="button" data-accion="cerrar-dialogo">' + h(VN.cerrarAviso.volver) + '</button><button class="btn btn-1" type="button" data-accion="volver-a-publicar-si" data-aviso="' + a.id + '">' + h(V.si) + '</button>',
      });
    },
    'volver-a-publicar-si': function (el) {
      var a = A.aviso(el.getAttribute('data-aviso')), e = A.empresa(a.empresaId);
      cerrarDialogo();
      if (a.estado !== 'cerrado' && a.estado !== 'vencido') { render(); return; }
      if (motivoSinPublicar(e)) { flotante(motivoSinPublicar(e)); return; }
      if (!A.conRuc(e) && A.avisosActivosDe(e.id).length >= P.avisosActivosSinRuc) { flotante('Ya tiene ' + P.avisosActivosSinRuc + ' avisos activos. Registre su RUC o cierre uno.'); return; }
      if (A.cupoDelMes(e.id).quedan) volverAPublicar(a, false);
      else pedirPago('Publicar otra vez «' + a.titulo + '»', D.publicacionSuelta.precio, function () { volverAPublicar(a, true); }, null, { tipo: 'suelta' });
    },
    // El celular del negocio, con el campo escrito. Si no tiene los dígitos, lo dice en el campo.
    'celular-whatsapp': function () {
      var cel = celularDelCampo(); if (!cel) return;
      if (celularConfirmadoPara(cel)) { pintarCelular(); return; }
      // En el sistema real este botón abre el WhatsApp de la persona con el mensaje ya escrito.
      // Abrirlo otra vez usa el mismo código: el mensaje que ya escribió sigue sirviendo.
      if (verifCel && verifCel.celular === cel && verifCel.por === 'whatsapp') { verifCel.otroNumero = false; pintarCelular(); flotante('Le abrimos WhatsApp otra vez.'); return; }
      verifCel = { celular: cel, codigo: codigoAlAzar(), por: 'whatsapp', vence: null, intentos: 0, enviadoEn: Date.now(), confirmado: false };
      pintarCelular();
    },
    // El servicio compara el número desde el que llegó el mensaje con el que escribió el negocio.
    'whatsapp-llega': function () {
      if (!verifCel || verifCel.por !== 'whatsapp') return;
      verifCel.confirmado = true; verifCel.codigo = null; // sirve una sola vez
      pintarCelular(); ocultarErrorDelNegocio();
      flotante('Celular confirmado.');
    },
    'whatsapp-otro': function () {
      if (!verifCel || verifCel.por !== 'whatsapp') return;
      verifCel.otroNumero = true; pintarCelular();
    },
    // Si no llega ni el WhatsApp ni el SMS, confirma una persona de Coddvisor (talento.md, punto 11).
    // El negocio queda en revisión hasta esa llamada.
    'celular-equipo': function () {
      var cel = celularDelCampo(); if (!cel) return;
      verifCel = { celular: cel, codigo: null, por: 'equipo', vence: null, intentos: 0, enviadoEn: Date.now(), confirmado: false };
      pintarCelular(); ocultarErrorDelNegocio();
    },
    'celular-sms': function () {
      var cel = celularDelCampo(); if (!cel) return;
      if (celularConfirmadoPara(cel)) { pintarCelular(); return; }
      if (verifCel && verifCel.celular === cel && verifCel.por === 'sms') {
        var falta = Math.ceil((verifCel.enviadoEn + P.esperaReenvioSegundos * 1000 - Date.now()) / 1000);
        if (falta > 0) { flotante('Espere ' + falta + (falta === 1 ? ' segundo' : ' segundos') + ' para pedir otro código.'); return; }
      }
      verifCel = { celular: cel, codigo: codigoAlAzar(), por: 'sms', vence: Date.now() + P.minutosCodigoSms * 60000, intentos: 0, enviadoEn: Date.now(), confirmado: false };
      pintarCelular();
      var cod = document.getElementById('ecelcod'); if (cod) cod.focus();
    },
    'confirmar-sms': function () {
      var campo = document.getElementById('ecelcod');
      function mal(msg) { campo.setCustomValidity(msg); campo.reportValidity(); campo.setCustomValidity(''); }
      if (!verifCel || verifCel.por !== 'sms' || !campo) return;
      if (Date.now() > verifCel.vence) { verifCel = null; pintarCelular(); flotante('Ese código venció. Pida uno nuevo.'); return; }
      if (campo.value.trim() !== verifCel.codigo) {
        verifCel.intentos += 1;
        if (verifCel.intentos >= P.intentosCodigoSms) { verifCel = null; pintarCelular(); flotante('Se acabaron los intentos. Pida un código nuevo.'); return; }
        mal('Ese código no es. Le quedan ' + (P.intentosCodigoSms - verifCel.intentos) + ' intentos.'); return;
      }
      verifCel.confirmado = true; verifCel.codigo = null; // sirve una sola vez
      pintarCelular(); ocultarErrorDelNegocio();
      flotante('Celular confirmado.');
    },
    // Lo que hace el equipo de Coddvisor, desde la cola de su panel (data-empresa dice de qué negocio).
    'aprobar-revision': function (el) {
      var e = empresaDe(el);
      var falta = senalesQueFaltan(e);
      if (falta) { flotante('Sin RUC, se aprueba con ' + D.verificacion.pruebas.senalesSinRuc.minimas + ' señales. ' + (falta === 1 ? 'Falta 1' : 'Faltan ' + falta) + '.'); return; }
      A.cambiar(function (est) {
        var v = e.verificacionPendiente || e.verificacion;
        v.estado = 'verificada'; v.revisada = est.hoy; v.como = v.como || 'revisado'; v.nota = null;
        if (v.celular && !v.celularConfirmado) { v.celularConfirmado = true; v.celularPor = 'equipo'; } // el equipo lo llamó
        if (e.verificacionPendiente) { e.verificacionesAnteriores = (e.verificacionesAnteriores || []).concat([e.verificacion]); e.verificacion = v; e.verificacionPendiente = null; }
        anotarEquipo('Aprobó la verificación de ' + e.nombre);
      });
      render();
      flotante('Aprobó ' + e.nombre + '. Ya puede publicar.');
    },
    // Las pruebas que suben de nivel. En el sistema real las resuelve el servidor: valida la firma de
    // SUNAT o la del DNI electrónico y guarda solo el resultado, nunca el PDF ni el DNI.
    'ficha-llego': function () {
      var e = sesion().empresa;
      var pausados = E().avisos.filter(function (a) { return a.empresaId === e.id && a.estado === 'pausado'; }).length;
      // Un cargo de apoyo en revisión queda verificado con la Ficha, salvo que falte confirmar el celular.
      var libera = A.enRevision(e) && e.verificacion.camino === 'ruc' && esCargoDeApoyo(e.verificacion) && e.verificacion.celularConfirmado;
      A.cambiar(function (est) {
        var v = e.verificacion;
        v.fichaRuc = { recibida: est.hoy };
        if (libera) { v.estado = 'verificada'; v.revisada = est.hoy; v.como = 'ficha'; v.nota = null; }
        A.reanudarAvisos(e);
      });
      render();
      flotante('Llegó su Ficha RUC: la firma es de SUNAT, es de su RUC y es de hoy.' + (libera ? ' Ya puede publicar, sin esperar la llamada.' : pausados ? ' Sus avisos pausados vuelven a verse.' : ' Sus avisos llevan «' + D.verificacion.insignias.sunat.texto + '».'));
    },
    'ficha-por-revisar': function () {
      var e = sesion().empresa;
      A.cambiar(function (est) { A.fichaPorRevisar(e, est.hoy); });
      render();
      flotante('Llegó su Ficha RUC. Una persona de Coddvisor la revisa' + (D.verificacion.pruebas.fichaRuc.obligatoria ? '; mientras tanto, su plazo no corre.' : ', normalmente en el día.'));
    },
    'ficha-otra': function () { flotante('Llegó una Ficha RUC de otro RUC. No la tomamos en cuenta: envíe la de su negocio.'); },
    'firma-ok': function () {
      var e = sesion().empresa;
      A.cambiar(function (est) { e.verificacion.firmaDnie = { fecha: est.hoy, como: A.esRucDePersona(e.verificacion.ruc) ? 'titular' : 'representante' }; });
      render();
      flotante('La firma es válida y es de ' + (A.esRucDePersona(e.verificacion.ruc) ? 'el titular' : 'un representante') + ' del RUC. No guardamos su DNI.');
    },
    'firma-otra': function () { flotante('La firma es válida, pero el DNI no es del titular ni de un representante del RUC. No guardamos ese DNI.'); },
    senal: function (el) { marcarSenal(el.getAttribute('data-senal'), empresaDe(el)); },
    // La Ficha que no se revisó sola: el equipo la acepta, o no la acepta con un motivo de la lista cerrada.
    'eq-aceptar-ficha': function (el) {
      var e = empresaDe(el);
      A.cambiar(function () { A.aceptarFicha(e); anotarEquipo('Aceptó la Ficha RUC de ' + e.nombre); });
      render();
      flotante('Aceptó la Ficha RUC de ' + e.nombre + '. Sus avisos llevan «' + D.verificacion.insignias.sunat.texto + '».');
    },
    'eq-no-aceptar-ficha': function (el) {
      var e = empresaDe(el), horas = D.verificacion.pruebas.fichaRuc.horasDeVigencia;
      dialogoV({
        titulo: 'No aceptarla',
        cuerpo: '<p class="medio">Elija el motivo de la lista. ' + h(e.nombre) + ' lo lee tal cual, con lo que puede hacer.</p><fieldset class="opciones"><legend class="oculto">Motivo para no aceptarla</legend>' + EQ.motivosFicha.map(function (m, i) {
          return '<label class="casilla"><input type="radio" name="motivo-eq" value="' + h(m.clave) + '"' + (i === 0 ? ' checked' : '') + '><span>' + h(rellenar(m.texto, { horas: horas })) + '</span></label>';
        }).join('') + '</fieldset>',
        pie: '<button class="btn btn-3" type="button" data-accion="cerrar-dialogo">Volver</button><button class="btn btn-1" type="button" data-accion="eq-no-aceptar-ficha-si" data-empresa="' + h(e.id) + '">No aceptarla</button>',
      });
    },
    'eq-no-aceptar-ficha-si': function (el) {
      var e = empresaDe(el), marcado = document.querySelector('#dialogo input[name="motivo-eq"]:checked');
      var m = EQ.motivosFicha.filter(function (x) { return marcado && x.clave === marcado.value; })[0] || EQ.motivosFicha[0];
      var texto = rellenar(m.texto, { horas: D.verificacion.pruebas.fichaRuc.horasDeVigencia });
      cerrarDialogo();
      A.cambiar(function () { A.noAceptarFicha(e, texto); anotarEquipo('No aceptó la Ficha RUC de ' + e.nombre + ': ' + texto); });
      render();
      flotante('No la aceptó. ' + e.nombre + ' verá el motivo y su plazo sigue.');
    },
    'equipo-leyo': function (el) {
      var id = el.getAttribute('data-aviso');
      A.cambiar(function () { var a = A.aviso(id); if (a) { a.leidoPorEquipo = true; anotarEquipo('Leyó el primer aviso de ' + A.empresa(a.empresaId).nombre); } });
      render();
      flotante('Listo: el primer aviso está en orden.');
    },
    // Sin RUC, el primer aviso se publica recién ahora, con el local de hoy: sus días cuentan desde hoy.
    'equipo-publica': function (el) {
      var e = empresaDe(el), espera = e && e.primerAvisoEnRevision;
      if (!espera) return;
      // Si el aviso usaba el local del negocio y el negocio se mudó mientras esperaba, sale con el de hoy.
      var b = espera.borrador;
      if (b.lugar && b.lugar.direccion === espera.direccionDelNegocio && e.direccion !== espera.direccionDelNegocio) {
        b.lugar.direccion = e.direccion || ''; b.lugar.distrito = e.distrito; b.lugar.referencia = e.referencia || '';
      }
      crearAviso(e, b, espera.pagada, true);
      A.cambiar(function () { e.primerAvisoEnRevision = null; anotarEquipo('Aprobó y publicó el primer aviso de ' + e.nombre); });
      render();
      flotante('El primer aviso de ' + e.nombre + ' ya está publicado.');
    },
    // Lo retira para corregirlo: vuelve a ser su borrador y no gasta nada.
    'retirar-primer-aviso': function () {
      var e = sesion().empresa, espera = e && e.primerAvisoEnRevision;
      if (!espera) return;
      borrador = espera.borrador; guardarBorrador();
      A.cambiar(function () { e.primerAvisoEnRevision = null; });
      ir('/empresa/publicar');
      flotante('Lo retiramos de la revisión. Corríjalo y vuelva a enviarlo.');
    },
    'aprobar-cambio-local': function (el) {
      var e = empresaDe(el);
      A.cambiar(function (est) { A.aplicarCambioDeLocal(e, e.cambioDeLocal, est.hoy); anotarEquipo('Aprobó el cambio de local de ' + e.nombre); });
      render();
      flotante('Aprobó el cambio. Los avisos de ' + e.nombre + ' ya muestran el local nuevo.');
    },
    'cancelar-cambio-local': function () {
      var e = sesion().empresa;
      A.cambiar(function () { e.cambioDeLocal = null; });
      render();
      flotante('Cancelamos el cambio. Sigue el local de antes.');
    },
    'cerrar-trabajo': function (el) {
      var p = A.postulacion(el.getAttribute('data-pid')), quien = el.getAttribute('data-quien'), r = A.relacionDe(p);
      var hoy = new Date(E().hoy * 86400000).toISOString().slice(0, 10), desde = new Date(r.inicio * 86400000).toISOString().slice(0, 10);
      // Antes de que la persona llegue, el único cierre es «No llegó a empezar»: así no hay un día mínimo después del máximo.
      if (!A.yaLlego(p)) {
        var ne = motivoDeCierre('no_empezo');
        dialogo('<form data-form="cierre" data-pid="' + p.id + '" data-quien="' + quien + '"><h2>' + h(quien === 'negocio' ? P2.primeraSemana.textos.cancelarPrimerDia : P2.primeraSemana.textos.dejarPuesto) + '</h2>' +
          '<input type="hidden" name="motivo" value="no_empezo"><p>' + h(ne.texto) + '.</p>' +
          '<div class="fila"><button class="boton-3" type="button" data-accion="cerrar-dialogo">Cancelar</button><button class="boton" type="submit">Guardar</button></div></form>');
        return;
      }
      dialogo('<form data-form="cierre" data-pid="' + p.id + '" data-quien="' + quien + '"><h2>' + (quien === 'negocio' ? 'Marcar que terminó' : 'Ya no trabajo aquí') + '</h2>' +
        '<div class="campo"><label for="cf">¿Qué día terminó?</label><input id="cf" name="fin" type="date" required min="' + desde + '" max="' + hoy + '" value="' + hoy + '"></div>' +
        '<div class="campo"><label for="cm">¿Por qué terminó?</label><select id="cm" name="motivo">' + D.valoracion.motivosDeCierre.filter(function (m) { return !m.antesDeEmpezar && (!m.soloPersona || quien === 'persona'); }).map(function (m) { return '<option value="' + m.clave + '">' + h(m.texto) + '</option>'; }).join('') + '</select></div>' +
        (quien === 'persona' ? '<p class="nota">El negocio tiene ' + D.valoracion.diasParaDisputar + ' días para disputarlo. Si no lo hace, el cierre vale.</p>' : '<p class="nota">Después, las dos partes tienen ' + D.valoracion.plazoDias + ' días para valorarse.</p>') +
        '<div class="fila"><button class="boton-3" type="button" data-accion="cerrar-dialogo">Cancelar</button><button class="boton" type="submit">Guardar</button></div></form>');
    },
    // Primer día y semana (6-dic-2026)
    'pd-acuerdo-si': function (el) { var p = A.postulacion(el.getAttribute('data-pid')); A.cambiar(function () { A.confirmarAcuerdo(p); }); render(); flotante(P2.primeraSemana.textos.acuerdoConfirmado); },
    'pd-no-calza': function (el) { dialogoNoCalza(A.postulacion(el.getAttribute('data-pid'))); },
    'pd-voy': function (el) { var p = A.postulacion(el.getAttribute('data-pid')), e = A.empresa(A.aviso(p.avisoId).empresaId); A.cambiar(function () { A.confirmarQueVa(p); }); render(); flotante(rellenar(P2.primeraSemana.textos.yaConfirmo, { negocio: e.nombre })); },
    'pd-no-podre': function (el) { dialogoNoPodre(A.postulacion(el.getAttribute('data-pid'))); },
    'pd-ya-llegue': function (el) {
      var p = A.postulacion(el.getAttribute('data-pid')), e = A.empresa(A.aviso(p.avisoId).empresaId);
      A.cambiar(function () { A.marcarLlegadaPersona(p); });
      var l = A.llegadaDe(p);
      render(); flotante(rellenar(P2.primeraSemana.textos.marcoPersona, { hora: horaTexto(l.persona.hora), negocio: e.nombre, plazo: momentoTexto(l.vence) }));
    },
    'pd-no-recibieron': function (el) {
      var p = A.postulacion(el.getAttribute('data-pid')), a = A.aviso(p.avisoId), of = oficio(a.oficio), e = A.empresa(a.empresaId), T = P2.primeraSemana.textos;
      // Después de un «No llegó» del negocio, es la versión de la persona: no cambia la marca del negocio.
      var respondeNoLlego = A.llegadaDe(p).situacion === 'no_llego';
      A.cambiar(function () { A.noMeRecibieronPrimerDia(p); });
      render(); flotante(respondeNoLlego ? rellenar(T.distinto, { negocio: e.nombre }) : rellenar(T.noRecibidaSinAvisos, { oficio: (of ? of.nombre : a.titulo).toLowerCase() }));
    },
    'pd-recibimos': function (el) {
      var p = A.postulacion(el.getAttribute('data-pid'));
      A.cambiar(function () { A.recibimosPrimerDia(p); });
      render(); flotante(P2.primeraSemana.textos.alNegocioRecibioDistinto);
    },
    'oferta-si': function (el) {
      var q = A.postulacion(el.getAttribute('data-pid'));
      A.cambiar(function () { A.responderOferta(q, true); });
      render(); flotante(P2.primeraSemana.textos.ofertaAceptadaPersona);
    },
    'oferta-no': function (el) {
      var q = A.postulacion(el.getAttribute('data-pid'));
      A.cambiar(function () { A.responderOferta(q, false); });
      render(); flotante(P2.primeraSemana.textos.ofertaDeclinadaPersona);
    },
    'pd-llego': function (el) {
      var p = A.postulacion(el.getAttribute('data-pid')), cual = el.getAttribute('data-cual'), T = P2.primeraSemana.textos;
      A.cambiar(function () { A.marcarLlegadaNegocio(p, cual); });
      render(); flotante(cual === 'no' ? T.sinReemplazos.split('.')[0] + '.' : T.cumplido);
    },
    'pd-yo-si-fui': function (el) { var p = A.postulacion(el.getAttribute('data-pid')), e = A.empresa(A.aviso(p.avisoId).empresaId); A.cambiar(function () { A.yoSiFui(p); }); render(); flotante(rellenar(P2.primeraSemana.textos.distinto, { negocio: e.nombre })); },
    'pd-alta': function (el) { var p = A.postulacion(el.getAttribute('data-pid')); A.cambiar(function () { A.darDeAlta(p); }); render(); flotante(rellenar(P2.primeraSemana.textos.altaHecha, { persona: A.postulante(p.postulanteId).nombre }), true); },
    'pd-ofrecer': function (el) {
      var p = A.postulacion(el.getAttribute('data-pid')), quien = el.getAttribute('data-persona'), q;
      A.cambiar(function () { q = A.ofrecerReemplazo(p, quien); });
      render(); flotante(rellenar(P2.primeraSemana.textos.ofrecido, { persona: A.postulante(quien).nombre, fecha: fecha(q.oferta.primerDia.dia) }));
    },
    'pd-proponer': function (el) { dialogoFecha(A.postulacion(el.getAttribute('data-pid')), el.getAttribute('data-lado')); },
    'pd-aceptar-fecha': function (el) {
      var p = A.postulacion(el.getAttribute('data-pid')), dia = A.llegadaDe(p).fechaPropuesta;
      A.cambiar(function () { A.reprogramarPrimerDia(p, dia); });
      render(); flotante(P2.primerDia.rotulo + ': ' + fecha(dia) + '.');
    },
    'pd-dejar': function (el) { var p = A.postulacion(el.getAttribute('data-pid')), e = A.empresa(A.aviso(p.avisoId).empresaId); A.cambiar(function () { A.cerrarSinEmpezar(p, 'persona'); }); render(); flotante(rellenar(motivoDeCierre('no_empezo').paraLaPersona, { negocio: e.nombre })); },
    'pd-corregir': function (el) { var p = A.postulacion(el.getAttribute('data-pid')), a = A.aviso(p.avisoId); dialogoPrimerDia(p, a, A.empresa(a.empresaId), A.postulante(p.postulanteId)); },
    'pd-dia1': function (el) {
      var p = A.postulacion(el.getAttribute('data-pid')), respuesta = el.getAttribute('data-respuesta');
      if (respuesta !== 'si') { dialogoDia1(p, respuesta); return; }
      A.cambiar(function () { A.responderDia1(p, 'si', false); });
      render(); flotante(P2.primeraSemana.textos.dia1Gracias);
    },
    'pd-dia1-enviar': function (el) {
      var p = A.postulacion(el.getAttribute('data-pid')), conNombre = el.getAttribute('data-nombre') === 'si', e = A.empresa(A.aviso(p.avisoId).empresaId), T = P2.primeraSemana.textos;
      var respuesta = el.getAttribute('data-respuesta'), o = P2.primeraSemana.respuestasDia1.filter(function (x) { return x.clave === respuesta; })[0] || {};
      cerrarDialogo();
      A.cambiar(function () { A.responderDia1(p, respuesta, conNombre); });
      render(); flotante(conNombre ? rellenar(T.dia1Enviado, { negocio: e.nombre }) : textoAnotadoSinNombre(!!o.sueldoUHorario, e.nombre));
    },
    'confirmar-cierre': function (el) {
      var p = A.postulacion(el.getAttribute('data-pid'));
      A.cambiar(function (est) { A.confirmarCierre(p, est.hoy); });
      render(); flotante('Cierre confirmado. Las dos partes ya pueden valorarse.');
    },
    'disputar-cierre': function (el) {
      var p = A.postulacion(el.getAttribute('data-pid'));
      A.cambiar(function () { A.disputarCierre(p); });
      render(); flotante('Lo revisa una persona de Coddvisor.');
    },
    'equipo-confirma-cierre': function (el) {
      var p = A.postulacion(el.getAttribute('data-pid'));
      A.cambiar(function (est) { A.confirmarCierre(p, est.hoy); anotarEquipo('Confirmó un cierre en disputa de ' + empresaDe(el).nombre); });
      render(); flotante('Confirmó el cierre.');
    },
    // En el prototipo, la otra parte no tiene cuenta: este botón hace que valore con respuestas de ejemplo.
    'otra-parte-valora': function (el) {
      var p = A.postulacion(el.getAttribute('data-pid')), lado = el.getAttribute('data-lado'), r = {};
      var preguntas = lado === 'negocio' ? D.valoracion.preguntasDelNegocio : D.preguntasDeOpinion;
      preguntas.forEach(function (q) { r[q.clave] = q.positiva; });
      A.cambiar(function () { A.valorar(p, lado, r, lado === 'negocio' ? 'Trabajó bien con nosotros. Gracias por todo.' : ''); });
      render(); flotante('La otra parte valoró: ya se publicaron las dos.');
    },
    'confirmar-pago': function (el) {
      var id = el.getAttribute('data-pago');
      A.cambiar(function () { A.confirmarPago(id); });
      render();
      flotante('El equipo confirmó la transferencia. Ya tiene su comprobante y su plan.');
    },
    'quitar-equipo': function (el) {
      A.cambiar(function () { A.quitarDelEquipo(el.getAttribute('data-miembro')); });
      render();
      flotante('La persona ya no revisa postulantes. Queda en el historial.', true);
    },
    'registrar-ruc': function () { registrandoRuc = true; render(); },
    'cambiar-celular': function () { cambiandoCelular = true; verifCel = null; pintarSeccionVerif(); ocultarErrorDelNegocio(); var c = document.getElementById('ecel'); if (c) c.focus(); },
    'cancelar-celular': function () { cambiandoCelular = false; verifCel = null; pintarSeccionVerif(); ocultarErrorDelNegocio(); },
    // En el prototipo no hay equipo que llame: este botón hace la llamada.
    'equipo-confirma-celular': function (el) {
      var e = empresaDe(el);
      A.cambiar(function () { var v = e.verificacion; v.celularConfirmado = true; v.celularPor = 'equipo'; v.nota = null; anotarEquipo('Confirmó el celular de ' + e.nombre); });
      render();
      flotante('Confirmó el celular de ' + e.nombre + '.');
    },
    'cancelar-ruc': function () { registrandoRuc = false; render(); },
    paso: function (el) { borrador.paso = Number(el.getAttribute('data-paso')); guardarBorrador(); render(); },
    'sumar-opcion': function () {
      if (borrador.opciones.length >= D.maximoOpcionesPorAviso) return;
      var of = oficio(borrador.oficio);
      borrador.opciones.push(opcionNueva(of ? of.tipos[0] : ''));
      guardarBorrador(); render();
    },
    'quitar-opcion': function (el) { borrador.opciones.splice(Number(el.getAttribute('data-i')), 1); guardarBorrador(); render(); },
    'sumar-pregunta': function () {
      if (borrador.preguntas.length >= P.maxPreguntasPorAviso) { flotante('Con ' + P.maxPreguntasPorAviso + ' preguntas basta.'); return; }
      borrador.preguntas.push({ texto: '', buena: 'si' }); guardarBorrador(); render();
    },
    'quitar-pregunta': function (el) { borrador.preguntas.splice(Number(el.getAttribute('data-i')), 1); guardarBorrador(); render(); },
  };

  // ---------- Formularios ----------
  function error(form, texto) {
    // El error va junto al botón que se tocó: dentro del formulario o, si el botón vive afuera (Mi perfil), a su lado.
    var el = form.querySelector('[data-error]') || (form.id ? document.querySelector('[data-error-de="' + form.id + '"]') : null);
    if (el) { el.textContent = texto; el.hidden = false; el.setAttribute('role', 'alert'); }
    // El botón puede estar lejos del error (el de postular va en el pie del panel): el error se trae a la vista.
    if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' });
  }
  var formularios = {
    buscar: function (f) {
      filtros.q = f.q.value.trim();
      // Lo escrito en «dónde» sin elegir de la lista se toma si coincide con un solo lugar.
      filtros.distrito = f.lugarTexto.value.trim() ? (f.distrito.value || resolverLugar(f.lugarTexto.value)) : '';
      A.cambiar(function () { A.registrarBusqueda(filtros); });
      cerrarPredicciones(); render();
    },
    'cargo-nuevo': function (f) {
      var e = sesion().empresa, b = borrador, nombre = f.nombre.value.trim();
      if (!e || !b) return;
      var tareas = lineas(f.tareas.value);
      if (nombre.length < 3) return error(f, 'Escriba el nombre del puesto.');
      if (!tareas.length) return error(f, 'Escriba al menos una tarea.');
      var q = f.q0.value.trim(), r;
      A.cambiar(function () {
        r = A.agregarCargoPropio(e.id, { nombre: nombre, area: f.area.value, tipos: valores(f, 'tipo'), descripcion: f.descripcion.value.trim(), tareas: tareas, requisitos: lineas(f.requisitos.value),
          preguntas: q ? [{ texto: q, buena: 'si' }] : [] });
      });
      if (!r.ok) return error(f, r.motivo === 'prohibido' ? 'Ese puesto no se puede publicar en Coddvisor.' : 'Escriba el nombre del puesto.');
      cerrarDialogo();
      aplicarOficioAlBorrador(b, r.clave); guardarBorrador(); render();
      flotante(r.yaEstaba ? 'Ese puesto ya estaba en la lista: lo elegimos.' : 'Listo. «' + nombre + '» quedó para su negocio y lo vamos a revisar para la lista de todos.');
    },
    'config-contacto': function (f) {
      var s = sesion(), m = f.mensaje.value.trim();
      if (m.length < 5) return error(f, 'Cuéntenos un poco más.');
      A.cambiar(function () { A.enviarContacto(s.cuenta.id, f.asunto.value, m); });
      render(); flotante('Recibimos su mensaje. Le respondemos al correo que dejó.');
    },
    'eliminar-cuenta': function (f) {
      var s = sesion();
      if (f.confirmo.value.trim().toUpperCase() !== 'ELIMINAR') return error(f, 'Escriba la palabra ELIMINAR para confirmar.');
      A.cambiar(function () { A.eliminarCuentaDePersona(s.cuenta.id); });
      ir('/'); flotante('Su cuenta se eliminó. Gracias por haber usado Talento.');
    },
    'olvidar-lo-mio': function (f) {
      var s = sesion();
      if (f.confirmo.value.trim().toUpperCase() !== 'ELIMINAR') return error(f, 'Escriba la palabra ELIMINAR para confirmar.');
      A.cambiar(function () { A.olvidarLoDePersona(s.cuenta.id); });
      render(); flotante(VLA.datosListo);
    },
    'google-otra': function (f) {
      cerrarDialogo();
      var id = cuentaNueva('google', f.nombre.value.trim(), f.correo.value.trim());
      entrar(f.getAttribute('data-papel'), id, f.getAttribute('data-volver'));
    },
    perfil: function (f) {
      var d = datosDelPerfil(f);
      if (!d.oficios.length) return error(f, 'Elija al menos un trabajo que busca.');
      if (!d.estudios) return error(f, 'Cuéntenos qué estudios tiene.');
      if (!d.experiencia) return error(f, 'Cuéntenos cuánta experiencia tiene.');
      if (d.oficios.length > P.maxOficiosPorPersona) return error(f, 'Elija hasta ' + P.maxOficiosPorPersona + ' trabajos.');
      var malEscrito = d.oficiosSugeridos.some(function (t) { var n = normalizarOficio(t); return D.frasesQueDiscriminan.some(function (x) { return n.indexOf(normalizarOficio(x)) !== -1; }); });
      if (malEscrito) return error(f, 'Escriba el nombre del trabajo sin decir sexo, edad ni estado civil.');
      var s = sesion();
      var cv = cvVigente(s.postulante);
      d.documentos = docsVigentes(s.postulante);
      // El permiso para comparar: con fecha y para qué (Ley 29733). Sin sueldo o sin la casilla, no hay permiso.
      var permiso = !!(f.permisoSueldoAnterior && f.permisoSueldoAnterior.checked && d.sueldoAnterior);
      A.cambiar(function (e) {
        d.disponibleDesde = d.disponibilidad.indexOf('Puedo empezar ya') !== -1 ? e.hoy : null;
        d.permisoSueldoAnterior = permiso ? ((s.postulante && s.postulante.permisoSueldoAnterior) || { dado: e.hoy, para: 'comparar' }) : null;
        if (s.postulante) {
          for (var k in d) s.postulante[k] = d[k];
          s.postulante.cv = cv || null;
        } else {
          d.id = A.nuevoId('p-'); d.cuentaId = s.cuenta.id; d.cv = cv || null; d.consentimiento = e.hoy;
          e.postulantes.push(d);
        }
        var quien = s.postulante ? s.postulante.id : d.id;
        d.oficiosSugeridos.forEach(function (t) { A.sugerir('oficio', t, null, quien); });
      });
      cvEnEdicion = undefined; docsEnEdicion = undefined;
      var volver = f.getAttribute('data-volver');
      flotante('Perfil guardado.');
      ir(volver || '/mis-postulaciones');
    },
    postular: function (f) {
      var a = A.aviso(f.getAttribute('data-aviso'));
      var elegida = f.querySelector('[name="opcion"]:checked') || f.querySelector('input[type="hidden"][name="opcion"]');
      if (!elegida) return error(f, 'Elija a cuál opción postula.');
      var respuestas = a.preguntas.map(function (q, i) { return valores(f, 'r' + i)[0]; });
      if (respuestas.some(function (r) { return !r; })) return error(f, 'Responda todas las preguntas. Puede elegir «' + CR.respuestaParaDespues.texto + '».');
      Promise.resolve(cvPostulacion).then(function (cvNuevo) {
        var s = sesion();
        var usar = f.usarCv && f.usarCv.checked ? s.postulante.cv : null;
        var docsEnviados = valores(f, 'docs').map(function (i) { return (s.postulante.documentos || []).filter(function (x) { return x.id === i; })[0]; }).filter(Boolean).map(function (x) { return JSON.parse(JSON.stringify(x)); });
        var r;
        A.cambiar(function () {
          r = A.crearPostulacion({ avisoId: a.id, postulanteId: s.postulante.id, respuestas: respuestas, mensaje: f.mensaje.value.trim(), cv: cvNuevo || usar, documentos: docsEnviados, opcionId: elegida.value });
        });
        if (r.freno) { render(); return; }
        cvPostulacion = null;
        ir('/postulacion/' + r.postulacion.id);
        flotante('¡Listo! Su postulación llegó a ' + A.empresa(a.empresaId).nombre + '.' + (r.postulacion.sinCupo ? ' No gastó cupo.' : ''));
      });
    },
    mensaje: function (f) {
      var texto = f.texto.value.trim();
      if (!texto) return;
      var m;
      A.cambiar(function () { m = A.agregarMensaje(f.getAttribute('data-pid'), f.getAttribute('data-de'), texto); });
      render();
      if (m.alerta && f.getAttribute('data-de') === 'empresa') flotante(m.alerta === 'canal' ? 'Su mensaje quiere pasar a otra aplicación o a un enlace. Hasta conocer a la persona, siga por aquí.' : 'Su mensaje habla de pagos. Recuerde: al postulante no se le cobra nada.');
      var campo = document.querySelector('[data-form="mensaje"] input');
      if (campo) campo.focus();
    },
    opinion: function (f) {
      var p = A.postulacion(f.getAttribute('data-pid'));
      var preguntas = D.preguntasDeOpinion.filter(function (q) { return !q.soloContratados || p.etapa === 'contratado'; });
      var r = {};
      for (var i = 0; i < preguntas.length; i++) {
        var v = valores(f, preguntas[i].clave)[0];
        if (!v) return error(f, 'Responda todas las preguntas.');
        r[preguntas[i].clave] = v;
      }
      A.cambiar(function (e) {
        e.opiniones.push({ id: A.nuevoId('o'), empresaId: A.aviso(p.avisoId).empresaId, postulacionId: p.id, fecha: e.hoy, respuestas: r });
        p.opinada = true;
      });
      render();
      flotante('Gracias por su opinión.');
    },
    empresa: function (f) {
      var s = sesion();
      var nuevo = !s.empresa;
      var datos = { nombre: f.nombre.value.trim(), rubro: f.rubro.value, rubroTexto: f.rubroOtro ? f.rubroOtro.value.trim() : '', distrito: f.distrito.value, direccion: f.direccion.value.trim(), referencia: f.referencia.value.trim(),
        descripcion: f.descripcion.value.trim(), desde: f.desde.value.replace(/\D/g, ''), tamano: f.tamano.value, contrataciones: f.contrataciones.value, tipoLocal: valores(f, 'tipoLocal')[0] || '' };
      if (datos.rubro === D.rubroOtro && datos.rubroTexto.length < 3) return error(f, 'Escriba a qué se dedica su negocio.');
      if (datos.rubro !== D.rubroOtro) datos.rubroTexto = '';
      if (!datos.tipoLocal) return error(f, 'Elija cómo es su local.');
      if (datos.desde && (Number(datos.desde) < 1900 || Number(datos.desde) > new Date().getFullYear())) return error(f, 'Revise el año en que empezó su negocio.');
      // La ubicación es opcional; si la escribe, tiene que servir y ser del distrito.
      var l = leerPuntoDelFormulario(f), ubicacion = null;
      if (l.error) return error(f, l.error);
      if (l.punto) ubicacion = { lat: l.punto.lat, lng: l.punto.lng, zona: A.sortearZona(l.punto, datos.tipoLocal, zonaEnCurso || (s.empresa && s.empresa.ubicacion)) };
      var verif = null, mensaje = 'Datos guardados.', sugerencias = [];
      if (datos.rubro === D.rubroOtro) sugerencias.push(['rubro', datos.rubroTexto]);
      if (pideVerificar(s.empresa)) {
        var camino = valores(f, 'camino')[0];
        if (!camino) return error(f, '¿Su negocio tiene RUC? Elija una opción para verificarlo.');
        var nombreTitular = f.nombreTitular.value.trim();
        var cargo = camino === 'ruc' ? cargoElegido(f) : D.verificacion.cargos[0];
        var cargoTexto = cargo.otro ? f.cargoOtro.value.trim() : cargo.texto;
        if (camino === 'ruc' && cargo.otro && cargoTexto.length < 3) return error(f, 'Escriba cuál es su cargo en el negocio.');
        var c = null;
        if (camino === 'ruc') {
          c = A.cotejarRuc(f.ruc.value, cargo);
          if (c.resultado === 'invalido') return error(f, 'Ese RUC no es válido. Revise los 11 dígitos.');
          if (c.resultado === 'no_publica') return error(f, 'En SUNAT este RUC figura como «' + c.consulta.estado.toLowerCase() + '» y «' + c.consulta.condicion.toLowerCase() + '». Solo publican negocios con RUC activo y habido. Si todavía no lo regulariza, elija «Todavía no tiene RUC».');
        } else if (!datos.direccion) return error(f, 'Sin RUC, la dirección del local es obligatoria: la revisamos para cuidar a quienes postulan.');
        if (!nombreTitular) return error(f, 'Escriba sus nombres y apellidos.');
        var correo = f.correo.value.trim().toLowerCase(), cel = celularLimpio(f.celular.value);
        if (cel.length !== D.pais.digitosCelular) return error(f, 'Escriba el celular del negocio, de ' + D.pais.digitosCelular + ' dígitos.');
        var porEquipo = llamadaPendiente(cel);
        if (!porEquipo && !celularConfirmadoPara(cel)) return error(f, faltaDelCelular(cel));
        if (!correo || !f.correo.checkValidity()) return error(f, 'Escriba un correo de contacto, por ejemplo nombre@correo.com.');
        if (!f.consiento.checked) return error(f, 'Para verificar su negocio, acepte cómo usamos sus datos.');
        verif = { camino: camino, estado: 'en_revision', ruc: null, nombre: nombreTitular, cargo: cargoTexto,
          correo: correo, celular: cel, celularConfirmado: !porEquipo, celularPor: porEquipo ? 'equipo' : medioDelCelular(cel), enviada: E().hoy, revisada: null, nota: null };
        if (camino === 'ruc' && cargo.otro) sugerencias.push(['cargo', cargoTexto]);
        if (c) {
          verif.ruc = c.consulta.ruc; verif.razon = c.consulta.razon; verif.estadoSunat = c.consulta.estado; verif.condicionSunat = c.consulta.condicion;
          if (c.resultado === 'verificada' && !porEquipo) { verif.estado = 'verificada'; verif.revisada = E().hoy; verif.como = c.como; mensaje = 'Listo: su RUC está activo y habido y su celular quedó confirmado. Ya puede publicar.'; }
          else {
            verif.nota = c.motivo === 'cargo_de_apoyo' ? 'Usted figura como «' + cargoTexto.toLowerCase() + '»: una persona de Coddvisor le escribe para confirmar con el titular que puede publicar en nombre del negocio.' + (porEquipo ? ' También lo llama para confirmar el celular.' : '')
              : porEquipo ? 'Su RUC está activo y habido. Una persona de Coddvisor lo llama al ' + celularBonito(cel) + ' para confirmar el celular.'
              : 'Una persona de Coddvisor revisa que usted pueda publicar en nombre del negocio.';
            mensaje = porEquipo && c.motivo !== 'cargo_de_apoyo' ? 'Recibimos sus datos. Una persona de Coddvisor lo llama para confirmar su celular.' : 'Recibimos sus datos. Revisamos que usted represente al negocio.';
          }
        } else {
          verif.nota = (A.tipoDeLocal(datos.tipoLocal).cuidado ? 'Una persona de Coddvisor revisa los datos del dueño y la dirección del local. Como funciona en una casa, también la confirma por teléfono.' : 'Una persona de Coddvisor revisa los datos del dueño y la dirección del local.') + (porEquipo ? ' También lo llama para confirmar el celular.' : '');
          mensaje = 'Recibimos sus datos. Una persona de Coddvisor los revisa.';
        }
      }
      if (!pideVerificar(s.empresa) && cambiandoCelular) {
        var correoN = f.correo.value.trim().toLowerCase(), celN = celularLimpio(f.celular.value);
        var equipoN = llamadaPendiente(celN), vAntes = s.empresa.verificacion;
        if (celN.length !== D.pais.digitosCelular) return error(f, 'Escriba el celular del negocio, de ' + D.pais.digitosCelular + ' dígitos.');
        if (!equipoN && !celularConfirmadoPara(celN)) return error(f, faltaDelCelular(celN));
        if (!correoN || !f.correo.checkValidity()) return error(f, 'Escriba un correo de contacto, por ejemplo nombre@correo.com.');
        var igual = celN === vAntes.celular && correoN === vAntes.correo && equipoN === (vAntes.celularPor === 'equipo' && !vAntes.celularConfirmado);
        if (!igual) verif = Object.assign({}, vAntes, { correo: correoN, celular: celN, celularConfirmado: !equipoN, celularPor: equipoN ? 'equipo' : medioDelCelular(celN),
          nota: equipoN ? 'Una persona de Coddvisor lo llama al ' + celularBonito(celN) + ' para confirmar el celular nuevo.' : null });
        if (!igual) mensaje = equipoN ? 'Guardamos el celular nuevo. Una persona de Coddvisor lo llama para confirmarlo.' : 'Listo: su celular y su correo de contacto quedaron guardados.';
      }
      var enRevisionElLocal = false;
      A.cambiar(function (est) {
        var emp = s.empresa;
        if (!emp) {
          emp = { id: A.nuevoId('e'), cuentaId: s.cuenta.id, verificacion: null, historico: { total: 0, respondidas: 0, dias: 0 } };
          est.empresas.push(emp);
        }
        // El local de un negocio ya verificado, si cambia de verdad, espera al equipo y no se
        // muestra; lo demás (nombre, frase, año) cambia al momento.
        var local = { direccion: datos.direccion, distrito: datos.distrito, referencia: datos.referencia, tipoLocal: datos.tipoLocal };
        var motivos = A.motivosDeCambioDeLocal(emp, { distrito: datos.distrito, direccion: datos.direccion, tipoLocal: datos.tipoLocal, ubicacion: ubicacion });
        if (motivos.length) {
          emp.cambioDeLocal = { fecha: est.hoy, motivos: motivos, datos: local, ubicacion: ubicacion };
          enRevisionElLocal = true;
          for (var k0 in local) delete datos[k0];
          for (var k1 in datos) emp[k1] = datos[k1];
        } else {
          for (var k in datos) emp[k] = datos[k];
          // Nada se borra: si quita o cambia el punto, el anterior queda en su historial.
          if (emp.ubicacion && (!ubicacion || ubicacion.lat !== emp.ubicacion.lat || ubicacion.lng !== emp.ubicacion.lng)) emp.ubicacionesAnteriores = (emp.ubicacionesAnteriores || []).concat([{ lat: emp.ubicacion.lat, lng: emp.ubicacion.lng, hasta: est.hoy }]);
          emp.ubicacion = ubicacion;
          emp.cambioDeLocal = null;
        }
        sugerencias.forEach(function (x) { A.sugerir(x[0], x[1], emp.id); });
        if (!verif) return;
        // Nada se borra: la verificación anterior queda en el historial del negocio.
        if (A.verificada(emp) && verif.estado !== 'verificada') { emp.verificacionPendiente = verif; return; }
        if (emp.verificacion) emp.verificacionesAnteriores = (emp.verificacionesAnteriores || []).concat([emp.verificacion]);
        emp.verificacion = verif;
        emp.verificacionPendiente = null;
      });
      verifCel = null; registrandoRuc = false; cambiandoCelular = false; zonaEnCurso = null;
      if (enRevisionElLocal) mensaje = 'Guardamos sus datos. El cambio de local lo revisa una persona de Coddvisor; mientras tanto se sigue mostrando el de antes.';
      flotante(mensaje);
      ir(nuevo && verif && verif.estado === 'verificada' ? '/empresa/publicar' : '/empresa');
    },
    equipo: function (f) {
      var e = sesion().empresa, m;
      A.cambiar(function () { m = A.invitarAlEquipo(e.id, f.nombre.value.trim(), f.correo.value.trim()); });
      if (!m) return error(f, 'Su plan no admite más personas.');
      render();
      flotante('Invitación enviada a ' + m.nombre + '. En el prototipo no se envía correo.');
    },
    canal: function (f) {
      var s = sesion(), activo = f.correo.checked, dir = f.direccion.value.trim();
      if (activo && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(dir)) return error(f, 'Escriba un correo válido, por ejemplo usted@correo.com.');
      A.guardarCanal(s.cuenta.id, activo, dir);
      // Mi cuenta pedía el correo de la persona aparte; ahora se pide aquí una sola vez, y su perfil dice el mismo.
      if (dir && s.postulante) A.cambiar(function () { var p = A.postulante(s.postulante.id); if (p) p.correo = dir; });
      render();
      flotante(activo ? 'Listo. Le avisaremos también por correo.' : 'Listo. Le avisamos solo en la página.');
    },
    // Primer día y semana (6-dic-2026)
    'pd-no-calza': function (f) {
      var p = A.postulacion(f.getAttribute('data-pid')), e = A.empresa(A.aviso(p.avisoId).empresaId), T = P2.primeraSemana.textos;
      var motivo = valores(f, 'motivo')[0], conNombre = valores(f, 'nombre')[0] !== 'no';
      if (!motivo) return error(f, T.noCalzaPregunta);
      cerrarDialogo();
      var n;
      A.cambiar(function () { n = A.algoNoCalza(p, motivo, conNombre); });
      render(); flotante(conNombre ? rellenar(T.acuerdoEnviado, { negocio: e.nombre, plazo: momentoTexto(n.hasta) }) : textoAnotadoSinNombre(A.motivoNoCalza(motivo).sello, e.nombre));
    },
    'pd-no-podre': function (f) {
      var p = A.postulacion(f.getAttribute('data-pid')), e = A.empresa(A.aviso(p.avisoId).empresaId), T = P2.primeraSemana.textos, como;
      var motivo = valores(f, 'motivo')[0];
      if (!motivo) return error(f, T.noPodreTitulo);
      cerrarDialogo();
      A.cambiar(function () { como = A.noPodreIr(p, motivo); });
      var k = Math.max(0, CITA.emergenciasSinCosto - A.emergenciasUsadas(A.postulante(p.postulanteId)));
      render(); flotante(rellenar(como === 'gratis' ? T.avisoConTiempo : como === 'emergencia' ? T.avisoEmergencia : T.avisoTarde, { negocio: e.nombre, k: k }));
    },
    'pd-fecha': function (f) {
      var p = A.postulacion(f.getAttribute('data-pid')), lado = f.getAttribute('data-lado'), T = P2.primeraSemana.textos;
      if (!f.dia.value || A.diaDeFecha(f.dia.value) <= E().hoy) return error(f, T.fechaPasada);
      var dia = A.diaDeFecha(f.dia.value);
      cerrarDialogo();
      A.cambiar(function () { if (lado === 'persona') A.proponerFechaPersona(p, dia); else A.reprogramarPrimerDia(p, dia); });
      render(); flotante(P2.primerDia.rotulo + ': ' + fecha(dia) + '.');
    },
    cierre: function (f) {
      var p = A.postulacion(f.getAttribute('data-pid')), quien = f.getAttribute('data-quien'), r = A.relacionDe(p);
      if (f.motivo.value === 'no_empezo') {
        cerrarDialogo();
        A.cambiar(function () { A.cerrarSinEmpezar(p, quien); });
        render(); flotante(motivoDeCierre('no_empezo').texto + '.');
        return;
      }
      var fin = Math.floor(new Date(f.fin.value + 'T00:00:00Z').getTime() / 86400000);
      if (isNaN(fin) || fin < r.inicio || fin > E().hoy) { flotante('Ese día no cuadra: tiene que estar entre el inicio del trabajo y hoy.'); return; }
      cerrarDialogo();
      A.cambiar(function () { A.pedirCierre(p, quien, fin, f.motivo.value); });
      render();
      flotante(quien === 'negocio' ? 'Listo. Las dos partes ya pueden valorarse.' : 'Avisamos al negocio. Tiene ' + D.valoracion.diasParaDisputar + ' días para disputarlo.');
    },
    valoracion: function (f) {
      var p = A.postulacion(f.getAttribute('data-pid')), yo = f.getAttribute('data-yo');
      var preguntas = yo === 'empresa' ? D.valoracion.preguntasDelNegocio : D.preguntasDeOpinion;
      var r = {};
      for (var i = 0; i < preguntas.length; i++) {
        var v = valores(f, preguntas[i].clave)[0];
        if (!v) return error(f, 'Responda todas las preguntas.');
        r[preguntas[i].clave] = v;
      }
      var mensaje = f.mensaje ? f.mensaje.value.trim() : '';
      // El mensaje privado pasa por el mismo revisor de frases de los avisos.
      var frases = mensaje ? (A.tieneFrase(mensaje, D.frasesQueDiscriminan) || A.tieneFrase(mensaje, D.frasesDeEstafa)) : null;
      if (frases) return error(f, 'Su mensaje dice «' + frases[0] + '». Una valoración habla de hechos del trabajo, no de la persona. Reescríbalo.');
      A.cambiar(function () { A.valorar(p, yo === 'empresa' ? 'negocio' : 'persona', r, mensaje); });
      render();
      flotante(A.valoracionDe(p.id, yo === 'empresa' ? 'negocio' : 'persona').publicada ? 'Gracias. Las dos valoraciones ya se publicaron.' : 'Gracias. Se publica cuando la otra parte valore o venza el plazo.');
    },
    replica: function (f) {
      var v = (E().valoraciones || []).filter(function (x) { return x.id === f.getAttribute('data-vid'); })[0];
      var texto = f.texto.value.trim();
      if (!texto) return;
      var frases = A.tieneFrase(texto, D.frasesQueDiscriminan) || A.tieneFrase(texto, D.frasesDeEstafa);
      if (frases) return error(f, 'Su respuesta dice «' + frases[0] + '». Cuente los hechos, sin juzgar a nadie.');
      A.cambiar(function () { A.responderValoracion(v, texto); });
      render(); flotante('Enviamos su respuesta.');
    },
    paso1: function (f) {
      if (!borrador.oficio || !borrador.titulo.trim()) return;
      borrador.paso = 2; guardarBorrador(); render(); window.scrollTo(0, 0);
    },
    paso2: function (f) {
      var b = borrador, mod = modalidad(b.lugar.modalidad);
      if (!b.lugar.distrito) return error(f, 'Elija el distrito donde se trabaja.');
      if (mod.pideDireccion && !b.lugar.direccion.trim()) return error(f, 'Escriba la dirección del local. Si el trabajo es ' + mod.texto.toLowerCase() + ', es obligatoria; quien postula la ve cuando lo invite a una entrevista.');
      function en(i, resto) { return b.opciones.length > 1 ? 'En la opción ' + (i + 1) + ', ' + resto : resto.charAt(0).toUpperCase() + resto.slice(1); }
      var vistas = {};
      for (var i = 0; i < b.opciones.length; i++) {
        var o = b.opciones[i], tp = tipoPuesto(o.tipo);
        if (!o.tipo) return error(f, en(i, 'elija a quién busca.'));
        if (!o.jornada) return error(f, en(i, 'elija el horario.'));
        if (!(Number(o.min) > 0)) return error(f, en(i, 'escriba ' + tp.elPago + '. Es obligatorio.'));
        if (o.sueldoTipo === 'rango' && !(Number(o.max) > Number(o.min))) return error(f, en(i, 'el «hasta» del rango debe ser mayor que el «desde».'));
        if (!(Number(o.vacantes) >= 1)) return error(f, en(i, 'diga cuántas personas necesita.'));
        var r = revisarMinimo(o, b.nocturno);
        if (r && r.nivel === 'error') return error(f, en(i, r.texto.charAt(0).toLowerCase() + r.texto.slice(1)));
        var clave = o.tipo + '|' + o.jornada;
        if (vistas[clave]) return error(f, 'Dos opciones buscan a la misma persona en el mismo horario. Júntelas en una y sume las personas que necesita.');
        vistas[clave] = true;
      }
      b.paso = 3; guardarBorrador(); render(); window.scrollTo(0, 0);
    },
    paso3: function () {
      var s = sesion(), e = s.empresa;
      if (!A.puedePublicar(e)) return;
      var corrige = borrador.corrige && A.aviso(borrador.corrige);
      if (corrige && A.seCorrige(corrige)) { publicarCorreccionDelBorrador(corrige); return; }
      if (e.primerAvisoEnRevision) return;
      if (!A.conRuc(e) && A.avisosActivosDe(e.id).length >= P.avisosActivosSinRuc) return;
      if (A.cupoDelMes(e.id).quedan) { publicarBorrador(false); return; }
      pedirPago('Una publicación más', D.publicacionSuelta.precio, function () { publicarBorrador(true); }, null, { tipo: 'suelta' });
    },
    pago: function (f) {
      var medio = valores(f, 'medio')[0];
      if (!medio) return error(f, 'Elija cómo quiere pagar.');
      var m = D.mediosDePago.filter(function (x) { return x.clave === medio; })[0], PR = D.pruebasDePago;
      var pp = pagoPendiente, sc = sesion(), emp = sc.empresa, tipoComp = valores(f, 'comprobante')[0] || 'boleta';
      var motivo = null;
      if (m.campos === 'celularYCodigo') {
        var cel = f.celular.value.replace(/\D/g, ''), cod = f.codigo.value.replace(/\D/g, '');
        if (cel.length !== D.pais.digitosCelular) return error(f, 'Escriba los ' + D.pais.digitosCelular + ' dígitos del celular de su ' + m.texto + '.');
        if (cod.length !== 6) return error(f, 'El código de aprobación tiene 6 dígitos.');
        if (cod === PR.codigoRechazado) motivo = 'El código venció o no es el de la app.';
      } else if (m.campos === 'tarjeta') {
        var num = f.tarjeta.value.replace(/\D/g, '');
        if (!luhn(num)) return error(f, 'Revise el número de la tarjeta.');
        if (!/^(0[1-9]|1[0-2])\/\d\d$/.test(f.vence.value.trim())) return error(f, 'Escriba el vencimiento como 09/28.');
        if (!/^\d{3,4}$/.test(f.cvv.value.trim())) return error(f, 'El código de seguridad tiene 3 o 4 dígitos.');
        if (num === PR.tarjetaRechazada) motivo = 'La tarjeta fue rechazada por el banco.';
      } else if (f.operacion.value.replace(/\D/g, '').length < 4) return error(f, 'Escriba el número de operación de su transferencia.');
      var base = { concepto: pp.concepto, monto: pp.monto, medio: medio, tipo: pp.opciones.tipo || 'suelta', comprobanteTipo: tipoComp };
      if (motivo) {
        // Un intento fallido queda anotado; el diálogo sigue abierto para probar con otro medio.
        A.cambiar(function () { A.registrarPago(emp.id, Object.assign({ estado: 'fallido', motivo: motivo }, base)); });
        return error(f, motivo + ' No se le cobró nada. Pruebe con otro medio.');
      }
      pagoPendiente = null;
      cerrarDialogo();
      if (m.seConfirmaDespues) {
        A.cambiar(function () { A.registrarPago(emp.id, Object.assign({ estado: 'pendiente', pedido: pp.opciones.pedido }, base)); });
        ir('/empresa/pagos');
        flotante('Recibimos su transferencia. La confirmamos en 1 día hábil y su plan empieza ese día.');
        return;
      }
      A.cambiar(function () { A.registrarPago(emp.id, Object.assign({ estado: 'pagado' }, base)); });
      pp.alPagar();
    },
  };

  // Publicar el borrador. Si se pagó suelta, no usa una publicación del plan.
  // El tercer filtro: el primer aviso de cada negocio lo lee una persona de Coddvisor el mismo día.
  // Con RUC sale al momento; sin RUC, espera esa lectura antes de publicarse. Mientras espera no es
  // un aviso: es el borrador guardado en el negocio, así que ninguna lista, enlace ni cupo lo ve.
  function publicarBorrador(pagada) {
    var s = sesion(), e = s.empresa, b = borrador;
    var primero = !E().avisos.some(function (x) { return x.empresaId === e.id; }) && !e.primerAvisoEnRevision;
    if (primero && !A.conRuc(e)) {
      A.cambiar(function (est) { e.primerAvisoEnRevision = { borrador: JSON.parse(JSON.stringify(b)), pagada: pagada, enviado: est.hoy, direccionDelNegocio: e.direccion || '' }; });
      borrador = null;
      try { localStorage.removeItem(CLAVE_BORRADOR); } catch (err) { /* nada */ }
      ir('/empresa');
      flotante('Recibimos su aviso. ' + D.verificacion.primerAviso.sinRuc);
      return;
    }
    var id = crearAviso(e, b, pagada, primero ? false : null);
    borrador = null;
    try { localStorage.removeItem(CLAVE_BORRADOR); } catch (err) { /* nada */ }
    ir('/empresa/aviso/' + id);
    flotante('¡Su aviso está publicado! Recibe postulaciones hasta el ' + fecha(A.aviso(id).vence) + '.' + (primero ? ' ' + D.verificacion.primerAviso.conRuc : ''));
  }
  // Publicar lo corregido: el mismo aviso, con su fecha y su vencimiento, sin gastar una publicación (RF-TAL-23).
  function publicarCorreccionDelBorrador(a) {
    var b = borrador, forma = avisoDelBorrador(b), listo;
    A.cambiar(function () {
      listo = A.publicarCorreccion(a, { titulo: forma.titulo, descripcion: b.descripcion.trim(), tareas: lineas(b.tareas), requisitos: lineas(b.requisitos),
        preguntas: b.preguntas.filter(function (q) { return q.texto.trim(); }).map(function (q) { return { texto: q.texto.trim(), buena: q.buena || null }; }),
        opciones: forma.opciones, lugar: forma.lugar, nocturno: forma.nocturno, sinExperiencia: forma.sinExperiencia, contrato: b.contrato || '' });
    });
    borrador = null;
    try { localStorage.removeItem(CLAVE_BORRADOR); } catch (err) { /* nada */ }
    filtroAv = 'abiertos';
    ir('/empresa/avisos');
    if (listo) flotante(rellenar(VN.corregir.listo, { fecha: fechaDia(a.vence) }));
  }
  // Arma el aviso desde un borrador y lo publica hoy. leidoPorEquipo: false si el equipo todavía
  // tiene que leerlo (el primero con RUC), true si ya lo leyó, null si no hace falta.
  function crearAviso(e, b, pagada, leidoPorEquipo) {
    var id = A.nuevoId('a');
    var forma = avisoDelBorrador(b);
    A.cambiar(function (est) {
      est.avisos.push(A.conPrimeraOpcion({
        id: id, empresaId: e.id, oficio: b.oficio, titulo: forma.titulo, descripcion: b.descripcion.trim(),
        tareas: lineas(b.tareas), requisitos: lineas(b.requisitos),
        preguntas: b.preguntas.filter(function (q) { return q.texto.trim(); }).map(function (q) { return { texto: q.texto.trim(), buena: q.buena || null }; }),
        opciones: forma.opciones, lugar: forma.lugar, nocturno: forma.nocturno, sinExperiencia: forma.sinExperiencia, contrato: b.contrato || '',
        publicado: est.hoy, vence: est.hoy + P.duracionAvisoDias, estado: 'activo', leidoPorEquipo: leidoPorEquipo, historial: [{ fecha: est.hoy, texto: leidoPorEquipo === true ? 'Publicado tras la revisión del equipo' : 'Publicado', publicacion: true, pagada: pagada, ciclo: A.cicloActual(e.id).id }],
      }));
      if (b.oficio === 'otro') A.sugerir('oficio', forma.titulo, e.id);
      A.invitarReserva(A.aviso(id));
    });
    return id;
  }

  // El pago simulado: elige el medio y confirma. En el prototipo no se cobra nada.
  var pagoPendiente = null;
  // El pago, con los cuatro medios. Yape y Plin piden el celular y el código de la app; la tarjeta, sus
  // datos; la transferencia queda esperando confirmación. En el prototipo no se cobra nada: ciertos
  // datos de prueba rechazan el pago para ver el camino malo (D.pruebasDePago).
  function pedirPago(concepto, monto, alPagar, detalle, opciones) {
    opciones = opciones || {};
    var s = sesion(), e = s.empresa, PR = D.pruebasDePago;
    pagoPendiente = { concepto: concepto, monto: monto, alPagar: alPagar, opciones: opciones };
    var medios = D.mediosDePago.filter(function (m) { return !m.seConfirmaDespues || opciones.pedido; });
    var conRuc = e && A.conRuc(e);
    var comp = D.comprobantes.filter(function (c) { return !c.pideRuc || conRuc; });
    dialogo('<form data-form="pago"><h2>' + h(concepto) + '</h2><p class="sueldo">' + h(dinero.format(monto)) + ' <small>IGV incluido</small></p>' +
      (detalle ? '<p class="nota">' + h(detalle) + '</p>' : '') +
      '<div class="campo"><span class="rotulo">¿Cómo quiere pagar?</span>' + chips('medio', medios, [], 'radio') + '</div>' +
      '<div data-medio="celularYCodigo" hidden><div class="campos-dos"><div class="campo"><label for="pcel">Celular de su Yape o Plin</label><input id="pcel" name="celular" type="tel" inputmode="numeric" maxlength="11" placeholder="987 654 321"></div>' +
      '<div class="campo"><label for="pcod">Código de aprobación</label><input id="pcod" name="codigo" type="text" inputmode="numeric" maxlength="6" placeholder="6 dígitos" autocomplete="one-time-code"></div></div>' +
      '<p class="nota">El código sale en la app, en «Pagar por internet». Prueba: <span class="codigo-prueba">' + h(PR.codigoRechazado) + '</span> lo rechaza; otro de 6 dígitos paga.</p></div>' +
      '<div data-medio="tarjeta" hidden><div class="campo"><label for="ptar">Número de la tarjeta</label><input id="ptar" name="tarjeta" type="text" inputmode="numeric" maxlength="19" autocomplete="cc-number" placeholder="4111 1111 1111 1111"></div>' +
      '<div class="campos-dos"><div class="campo"><label for="pven">Vence (MM/AA)</label><input id="pven" name="vence" type="text" maxlength="5" autocomplete="cc-exp" placeholder="09/28"></div>' +
      '<div class="campo"><label for="pcvv">Código de seguridad</label><input id="pcvv" name="cvv" type="text" inputmode="numeric" maxlength="4" autocomplete="cc-csc" placeholder="123"></div></div>' +
      '<p class="nota">Prueba: <span class="codigo-prueba">' + h(PR.tarjetaBuena) + '</span> paga y <span class="codigo-prueba">' + h(PR.tarjetaRechazada) + '</span> se rechaza. El número no se guarda.</p></div>' +
      '<div data-medio="operacion" hidden><p class="nota">Transfiera ' + h(dinero.format(monto)) + ' a ' + h(D.cuentaDeEjemplo.titular) + ', ' + h(D.cuentaDeEjemplo.banco) + ', CCI <span class="cifra">' + h(D.cuentaDeEjemplo.cci) + '</span> (cuenta de ejemplo: no existe). Después escriba el número de operación.</p>' +
      '<div class="campo"><label for="pope">Número de operación</label><input id="pope" name="operacion" type="text" inputmode="numeric" maxlength="12" placeholder="000123456"></div>' +
      '<p class="nota">Se confirma en 1 día hábil, y su plan empieza ese día.</p></div>' +
      '<div class="campo"><span class="rotulo">Comprobante</span>' + chips('comprobante', comp.map(function (c) { return { clave: c.clave, texto: c.texto + (c.pideRuc ? ' (con su RUC)' : '') }; }), ['boleta'], 'radio') + '</div>' +
      '<p class="nota">Prototipo: no se cobra nada. En el sistema real le llega su comprobante electrónico.</p>' +
      '<div class="error-campo" data-error hidden></div>' +
      '<div class="fila"><button class="boton-3" type="button" data-accion="cerrar-dialogo">Cancelar</button><button class="boton" type="submit">Pagar ' + h(dinero.format(monto)) + '</button></div></form>');
  }
  function luhn(n) {
    var suma = 0, alterna = false;
    for (var i = n.length - 1; i >= 0; i--) { var d = Number(n[i]); if (alterna) { d *= 2; if (d > 9) d -= 9; } suma += d; alterna = !alterna; }
    return n.length >= 13 && suma % 10 === 0;
  }

  var formulariosMas = {
    entrevista: function (f) {
      var p = A.postulacion(f.getAttribute('data-pid'));
      var emp = A.empresa(A.aviso(p.avisoId).empresaId);
      // Un negocio en una casa no cita en su domicilio a una persona que no conoce.
      if (A.tipoDeLocal(emp.tipoLocal).cuidado && emp.direccion && A.normalizar(f.lugar.value).indexOf(A.normalizar(emp.direccion)) !== -1) {
        flotante('Su negocio funciona en una casa: cite en un lugar público cercano o por videollamada, no en el domicilio.');
        return;
      }
      if (f.hasta.value <= f.desde.value) return error(f, 'La hora «Hasta» tiene que ser después de «Desde».');
      if (A.diaDeFecha(f.dia.value) < E().hoy) return error(f, 'Elija un día de hoy en adelante.');
      var texto = 'Le proponemos una entrevista el ' + diaTexto(f.dia.value) + ', de ' + horaTexto(f.desde.value) + ' a ' + horaTexto(f.hasta.value) + ', en ' + f.lugar.value.trim().replace(/^en /i, '') + '. Elija la hora que le acomode.';
      cerrarDialogo();
      A.cambiar(function () {
        if (p.etapa === 'entrevista') A.agregarMensaje(p.id, 'sistema', texto); else A.moverEtapa(p, 'entrevista', texto);
        A.proponerCita(p, { dia: f.dia.value, desde: f.desde.value, hasta: f.hasta.value, cada: f.cada.value, lugar: f.lugar.value.trim(), escalones: f.escalones.checked });
      });
      render();
      flotante('Le enviamos la invitación a ' + A.postulante(p.postulanteId).nombre + '.');
    },
    contratar: function (f) {
      var p = A.postulacion(f.getAttribute('data-pid'));
      var a = A.aviso(p.avisoId), e = A.empresa(a.empresaId), per = A.postulante(p.postulanteId), PD = P2.primerDia, F = D.formasDePagoDelSueldo;
      if (!f.dia.value || A.diaDeFecha(f.dia.value) < E().hoy) return error(f, PD.diaPasado);
      var quien = f.preguntarPor.value.trim();
      if (!quien) return error(f, PD.sinQuien);
      var llevar = valores(f, 'llevar'), otro = f.llevarOtro.value.trim();
      if (otro) llevar.push(otro);
      var antes = p.etapa === 'contratado' ? A.primerDiaDe(p) : null;
      var pd = {
        dia: A.diaDeFecha(f.dia.value), hora: f.hora.value || null, preguntarPor: quien, llevar: llevar,
        sueldoLlega: antes ? antes.sueldoLlega : A.textoDePago(e.id) || (f.pagoCada ? F.cada[f.pagoCada.value] + ', ' + F.medios[f.pagoMedio.value] : null),
        direccion: f.direccion.value.trim(), referencia: f.referencia.value.trim(), horarioSemana: f.horarioSemana.value.trim(),
        sueldo: f.sueldo.value.trim(), primerPago: f.primerPago.value ? A.diaDeFecha(f.primerPago.value) : null, acompana: f.acompana.value.trim(),
      };
      // Corregir lo acordado: la persona lo vuelve a confirmar.
      if (antes) {
        cerrarDialogo();
        A.cambiar(function () { A.corregirPrimerDia(p, pd); });
        render(); flotante(rellenar(P2.primerDia.explicaCorregir, { persona: per.nombre }));
        return;
      }
      var texto = A.plantilla(D.mensajes.contratado, a.titulo, e.nombre) + ' ' + rellenar(PD.mensaje, { cuando: cuandoPrimerDia(pd).replace(/\.$/, ''), quien: quien });
      cerrarDialogo();
      A.cambiar(function () {
        if (!p.vista) p.vista = E().hoy;
        A.contratar(p, pd, texto);
      });
      render();
      flotante(per.nombre + ' quedó contratado. Le avisamos.');
    },
    invitar: function (f) {
      var emp = sesion().empresa, per = A.postulante(f.getAttribute('data-id'));
      if (!emp || !per) return;
      var r;
      A.cambiar(function () { r = A.invitar(emp.id, f.aviso.value, per.id, f.mensaje.value); });
      if (r.error) {
        var txt = {
          aviso: 'Ese aviso ya no está activo.', repetida: 'Ya la invitó a ese aviso.', ya_postulo: 'Ella ya postuló a ese aviso.',
          limite: 'Llegó al máximo de ' + P.maxInvitacionesPorDia + ' invitaciones por día. Siga mañana.',
          alerta: D.mensajes[r.tipo === 'pago' ? 'alertaEstafa' : 'alertaCanal'], discrimina: 'Ese mensaje excluye a personas por algo que la ley no permite. Quítelo y vuelva a enviarlo.',
        }[r.error];
        return error(f, txt || 'No se pudo enviar.');
      }
      cerrarDialogo();
      render();
      flotante('Invitamos a ' + per.nombre + ' al aviso. Le llega a su campana de Coddvisor.');
    },
    descarte: function (f) {
      var p = A.postulacion(f.getAttribute('data-pid')), clave = valores(f, 'motivo')[0];
      if (!clave) return error(f, 'Elija el motivo.');
      var req = f.requisito ? f.requisito.value : '';
      if (clave === 'requisito' && !req) return error(f, 'El aviso no declaró requisitos: elija otro motivo.');
      var cancela = A.citaVigente(p);
      A.cambiar(function () { if (!p.vista) p.vista = E().hoy; A.descartar(p, clave, req); });
      cerrarDialogo();
      render();
      flotante('Le enviamos un mensaje amable a ' + A.postulante(p.postulanteId).nombre + ', con el motivo.' + (cancela ? ' ' + VN.citaCancelada : ' Su cupo le vuelve.'));
    },
    'confirmar-habilidades': function (f) {
      var p = A.postulacion(f.getAttribute('data-pid')), l = valores(f, 'habilidades');
      if (!l.length) return error(f, 'Marque al menos una.');
      if (l.length > CR.confirmaciones.maxHabilidades) return error(f, 'Puede confirmar hasta ' + CR.confirmaciones.maxHabilidades + '.');
      A.cambiar(function () { A.confirmarHabilidades(p, l); });
      render();
      flotante('Listo. Se ve en su perfil con el nombre de su negocio.');
    },
    'llamar-mi-gente': function (f) {
      var e = sesion().empresa, alerta = A.alertaDe ? A.alertaDe(f.mensaje.value) : null;
      if (alerta) return error(f, 'El mensaje no puede pedir dinero ni datos para salir de Talento.');
      var r;
      A.cambiar(function () { r = A.llamarMiGente(e.id, f.oficio.value, f.cuando.value.trim(), f.mensaje.value.trim()); });
      if (r.error) return error(f, 'No hay nadie guardado para ese oficio.');
      cerrarDialogo();
      render();
      flotante('Listo. Llamamos a ' + Object.keys(r.llamado.respuestas).length + ' personas de su gente.');
    },
    compromisos: function (f) {
      var e = sesion().empresa, l = valores(f, 'compromiso');
      if (!l.length) return error(f, 'Marque al menos un compromiso.');
      A.cambiar(function () { l.forEach(function (c) { A.firmarCompromiso(e, c); }); });
      render();
      flotante('Listo. Su ficha ya dice a qué se comprometió.');
    },
    'elegir-hora': function (f) {
      var p = A.postulacion(f.getAttribute('data-pid')), per = A.postulante(p.postulanteId);
      var hora = valores(f, 'hora')[0];
      if (!hora) return error(f, 'Elija una hora.');
      if (A.necesitaConfirmarCelular(per)) {
        if (!smsCita || smsCita.pid !== p.id) return error(f, 'Primero toque «Enviarme el código» para confirmar su celular.');
        if (f.codigo.value.trim() !== CITA.codigoDePrueba) return error(f, 'Ese no es el código del SMS. Revise el mensaje.');
      }
      A.cambiar(function () {
        if (smsCita && smsCita.pid === p.id) { per.celular = smsCita.celular; per.celularVerificado = E().hoy; }
        A.elegirHora(p, hora, f.ajuste.value);
      });
      smsCita = null;
      render();
      flotante('Listo. Anotamos su entrevista: ' + cuandoCita(p.entrevista));
    },
    'llego-cita': function (f) {
      var p = A.postulacion(f.getAttribute('data-pid'));
      if (f.codigo.value.trim() !== p.entrevista.codigo) return error(f, 'Ese código no es el de esta cita. Pídaselo de nuevo.');
      A.cambiar(function () { A.marcarLlegada(p, 'negocio'); });
      render();
      flotante('Anotado: llegó.');
    },
    'descarte-anticipado': function (f) {
      var p = A.postulacion(f.getAttribute('data-pid')), clave = valores(f, 'motivo')[0], r;
      if (!clave) return error(f, 'Elija el motivo.');
      A.cambiar(function () { r = A.descartarAnticipado(p, clave); });
      if (r.error) return error(f, { sin_trato: 'Solo se puede después de un trato real.', ya: 'Ya no recibe sus postulaciones.', represalia: 'Esta persona anotó que llegó a la cita y no le recibieron. Por eso no se puede usar aquí: si cree que es un error, escríbanos.' }[r.error]);
      render();
      flotante(r.descarte.situacion === 'vigente' ? 'Listo. Esta persona no podrá postular a su negocio hasta el ' + fechaCompleta(r.descarte.vence) + '.' : 'Pasó el tope del año: una persona de Coddvisor lo revisará antes de que valga.');
    },
    retiro: function (f) {
      var p = A.postulacion(f.getAttribute('data-pid')), clave = valores(f, 'motivo')[0], m;
      if (!p || !clave) return;
      A.cambiar(function () { m = A.retirarPostulacion(p, clave); });
      cerrarDialogo();
      render();
      flotante('Retiró su postulación. ' + (m.diasCupo ? 'El cupo le vuelve el ' + fecha(E().hoy + m.diasCupo) + '.' : 'El cupo ya le volvió.') + (m.reporte ? ' Una persona de Coddvisor lo revisará.' : ''));
    },
    reporte: function (f) {
      var motivo = valores(f, 'motivo')[0];
      A.cambiar(function (e) { e.reportes.push({ id: A.nuevoId('r'), avisoId: f.getAttribute('data-aviso'), motivo: motivo, fecha: e.hoy, cuentaId: e.sesion.cuentaId }); });
      cerrarDialogo();
      flotante('Gracias. Una persona de Coddvisor lo revisará.');
    },
  };

  for (var clave in formulariosMas) formularios[clave] = formulariosMas[clave];

  function actualizarVistaPrevia() {
    var caja = document.getElementById('vista-previa');
    var s = sesion();
    if (caja && borrador && s.empresa) caja.innerHTML = vistaPrevia(borrador, s.empresa);
  }

  // Lo que se escribe en el borrador se guarda al momento (nunca se pierde lo escrito).
  function vivo(f) {
    var nombre = f.getAttribute('data-vivo');
    if (nombre === 'perfil') { actualizarVistaPerfil(f); return; }
    if (nombre === 'empresa') { actualizarVistaNegocio(f); return; }
    var b = borrador;
    if (nombre === 'paso1') {
      b.sinExperiencia = !!(f.sinExperiencia && f.sinExperiencia.checked);
      var elegido = valores(f, 'oficio')[0];
      if (f.contrato) b.contrato = f.contrato.value;
      if (elegido && elegido !== b.oficio) { aplicarOficioAlBorrador(b, elegido); guardarBorrador(); render(); return; }
      ['titulo', 'descripcion', 'tareas', 'requisitos'].forEach(function (k) { if (f[k]) b[k] = f[k].value; });
      actualizarVistaPrevia();
    } else if (nombre === 'paso2') {
      var otraForma = false;
      var modo = valores(f, 'modalidad')[0];
      if (modo && modo !== b.lugar.modalidad) { b.lugar.modalidad = modo; otraForma = true; }
      if (f.direccion) b.lugar.direccion = f.direccion.value;
      if (f.referencia) b.lugar.referencia = f.referencia.value;
      b.lugar.distrito = f.distrito.value;
      b.nocturno = !!f.nocturno.checked;
      b.opciones.forEach(function (op, i) {
        var p = 'op' + i + '_';
        if (f[p + 'min']) op.min = f[p + 'min'].value;
        if (f[p + 'max']) op.max = f[p + 'max'].value;
        if (f[p + 'vac']) op.vacantes = f[p + 'vac'].value;
        op.periodo = valores(f, p + 'periodo')[0] || op.periodo;
        op.jornada = valores(f, p + 'jornada')[0] || op.jornada;
        var t = valores(f, p + 'tipo')[0];
        if (t && t !== op.tipo) {
          op.tipo = t; otraForma = true;
          if (tipoPuesto(t).jornadas.indexOf(op.jornada) === -1) op.jornada = '';
          if (tipoPuesto(t).practicas) op.periodo = 'mes';
        }
        var st = valores(f, p + 'st')[0];
        if (st && st !== op.sueldoTipo) { op.sueldoTipo = st; otraForma = true; }
      });
      guardarBorrador();
      if (otraForma) { render(); return; }
      b.opciones.forEach(function (op, i) { var el = document.getElementById('op' + i + '_minimo'); if (el) el.innerHTML = avisoMinimo(op, b.nocturno); });
      actualizarVistaPrevia();
    } else if (nombre === 'paso3') {
      b.preguntas.forEach(function (q, i) { if (f['q' + i]) { q.texto = f['q' + i].value; q.buena = f['b' + i].value; } });
      var antes = b.revisado;
      b.revisado = !!(f.revisado && f.revisado.checked);
      guardarBorrador();
      if (antes !== b.revisado) render();
      return;
    }
    guardarBorrador();
  }

  // ---------- Rutas ----------
  // ---------- El panel del equipo de Coddvisor ----------
  // Decidido por la fundadora el 10-dic-2026 (la ronda R13), con el diseño de la maqueta
  // (prototipos/talento-rediseno/equipo.js): las cifras y el tráfico, los negocios con su Ficha RUC (y su plazo, si es obligatoria),
  // la cola y quién ve el panel. Cada pantalla pide su parte del rol. Aquí el equipo hace lo que antes eran
  // botones «Prototipo: el equipo...» en las pantallas del negocio.
  var EQ = D.equipoCoddvisor;
  function personaDelEquipo(id) { return EQ.personas.filter(function (p) { return p.id === id; })[0] || null; }
  function rolDelEquipo(q) { return EQ.roles[q.rol]; }
  function equipoPuede(parte) { var s = sesion(); return s.papel === 'equipo' && !!s.equipo && rolDelEquipo(s.equipo).ve.indexOf(parte) >= 0; }
  function anotarEquipo(que) { var q = sesion().equipo; if (q) A.anotarDelEquipo(q.id, que); }
  // La empresa de un botón: la del panel (data-empresa) o la de la sesión.
  function empresaDe(el) { var id = el && el.getAttribute && el.getAttribute('data-empresa'); return id ? A.empresa(id) : sesion().empresa; }
  function paginaDelEquipo(parte, titulo, cuerpo) {
    var s = sesion(), T = EQ.textos, html;
    if (s.papel !== 'equipo') html = '<div class="pagina pagina-angosta"><div class="vacio">' + ic('escudo', 'ic-24') + '<p><b>' + h(T.soloEquipo) + '</b></p><p>' + h(T.soloEquipoPrueba) + '</p></div></div>';
    else if (!equipoPuede(parte)) html = '<div class="pagina pagina-angosta"><div class="vacio">' + ic('escudo', 'ic-24') + '<p><b>' + h(T.sinRol) + '</b></p><p>Su rol es «' + h(rolDelEquipo(s.equipo).nombre) + '»: ' + h(rolDelEquipo(s.equipo).texto.toLowerCase()) + '</p><a class="btn btn-2" href="#/equipo">Ver las cifras</a></div></div>';
    else html = '<div class="pagina">' + cuerpo() + '</div>';
    return { sinMarco: true, html: '<div class="vitrina">' + html + '</div>', montar: montarVitrina };
  }
  // La fecha en una tabla o junto a un registro (EX-19): «Hoy», «Ayer» o día, mes y año, con el día del país.
  function fechaCorta(dia) {
    if (dia === E().hoy) return 'Hoy';
    if (dia === E().hoy - 1) return 'Ayer';
    var d = new Date(dia * 86400000), dos = function (n) { return (n < 10 ? '0' : '') + n; };
    return dos(d.getUTCDate()) + '/' + dos(d.getUTCMonth() + 1) + '/' + d.getUTCFullYear();
  }
  // La misma fecha dentro de una frase, con su caso: «hoy», «ayer» o «el 08/12/2026».
  function elDia(dia) { return dia === E().hoy ? 'hoy' : dia === E().hoy - 1 ? 'ayer' : 'el ' + fechaCorta(dia); }
  function encDelEquipo(titulo, bajada) { return '<div class="enc"><div>' + lemaV('El equipo de Coddvisor') + '<h1>' + h(titulo) + '</h1><p class="enc__bajada">' + h(bajada) + '</p></div></div>'; }
  function listaConBarra(xs, unidad) {
    var max = Math.max.apply(null, xs.map(function (x) { return x.n; }));
    return '<ul class="lista-eq">' + xs.map(function (x) {
      return '<li><span>' + h(x.t) + '</span><span class="cifra">' + numero.format(x.n) + (unidad || '') + '</span><i style="width:' + Math.round((x.n / max) * 100) + '%" aria-hidden="true"></i></li>';
    }).join('') + '</ul>';
  }
  function barrasDeVisitas(xs, etiqueta) {
    var W = 560, H = 160, max = Math.max.apply(null, xs), ancho = W / xs.length;
    return '<svg class="grafico-eq" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + h(etiqueta) + ': ' + xs.length + ' barras. La última: ' + xs[xs.length - 1] + '. La más alta: ' + max + '.">' + xs.map(function (n, i) {
      var alto = Math.max(2, Math.round((n / max) * (H - 24)));
      return '<rect x="' + (i * ancho + 3).toFixed(1) + '" y="' + (H - alto) + '" width="' + (ancho - 6).toFixed(1) + '" height="' + alto + '" rx="3"' + (i === xs.length - 1 ? ' class="hoy"' : '') + '/>';
    }).join('') + '</svg>';
  }
  // Los negocios y su Ficha RUC: lo que espera al equipo y, si es obligatoria, lo que vence primero, arriba.
  function negociosDelEquipo() {
    return E().empresas.filter(function (e) { return e.verificacion; }).map(function (e) {
      var v = e.verificacion, pl = A.plazoFichaRuc(e);
      return { e: e, v: v, pl: pl, orden: v.fichaPorRevisar ? -999 : pl ? pl.quedan : A.conRuc(e) ? 900 : 999 };
    }).sort(function (a, b) { return a.orden - b.orden; });
  }
  // La cola: lo que espera la decisión de una persona del equipo, leído de los datos.
  function casosDelEquipo() {
    var casos = [];
    E().empresas.forEach(function (e) {
      var v = e.verificacion;
      if (!v) return;
      if (v.fichaPorRevisar) casos.push({ tipo: 'ficha', e: e, dia: v.fichaPorRevisar.llego });
      if (A.enRevision(e) || e.verificacionPendiente) casos.push({ tipo: 'revision', e: e, dia: (e.verificacionPendiente || v).enviada });
      if (A.verificada(e) && !e.verificacionPendiente && v.celularPor === 'equipo' && !v.celularConfirmado) casos.push({ tipo: 'celular', e: e, dia: v.revisada });
      if (e.cambioDeLocal) casos.push({ tipo: 'local', e: e, dia: E().hoy });
      if (e.primerAvisoEnRevision) casos.push({ tipo: 'primerSinRuc', e: e, dia: E().hoy });
    });
    E().avisos.forEach(function (a) {
      if (a.leidoPorEquipo === false && a.estado === 'activo') casos.push({ tipo: 'primerConRuc', e: A.empresa(a.empresaId), a: a, dia: a.publicado });
    });
    E().postulaciones.forEach(function (p) {
      if (p.relacion && p.relacion.estado === 'disputada') casos.push({ tipo: 'cierre', e: A.empresa(A.aviso(p.avisoId).empresaId), p: p, dia: p.relacion.disputada });
    });
    return casos;
  }
  var TIPOS_DE_CASO = {
    ficha: { t: 'Ficha RUC por revisar', ic: 'documento' },
    revision: { t: 'Revisar un negocio', ic: 'escudo' },
    celular: { t: 'Llamar para confirmar el celular', ic: 'celular' },
    local: { t: 'Cambio de local', ic: 'pin' },
    primerSinRuc: { t: 'Primer aviso de un negocio sin RUC', ic: 'maletin' },
    primerConRuc: { t: 'Leer el primer aviso', ic: 'maletin' },
    cierre: { t: 'Cierre de un trabajo en disputa', ic: 'alerta' },
  };
  function tarjetaDeCaso(k) {
    var T = TIPOS_DE_CASO[k.tipo], e = k.e, v = e.verificacion, datos = ' data-empresa="' + h(e.id) + '"', cuerpo = '', botones = '';
    var horas = D.verificacion.pruebas.fichaRuc.horasDeVigencia;
    if (k.tipo === 'ficha') {
      cuerpo = '<p>Llegó reenviada desde otro correo: su firma no se pudo revisar sola.</p><p class="chico medio">Revise que sea la Ficha RUC del RUC <span class="cifra">' + h(v.ruc) + '</span>, enviada desde SUNAT y de las últimas ' + horas + ' horas. No guardamos el documento.</p>';
      botones = '<button class="btn btn-3" type="button" data-accion="eq-no-aceptar-ficha"' + datos + '>' + ic('x') + 'No aceptarla</button><button class="btn btn-2" type="button" data-accion="eq-aceptar-ficha"' + datos + '>' + ic('check') + 'Aceptar la Ficha</button>';
    } else if (k.tipo === 'revision' && v.camino === 'ruc') {
      // Con RUC y un cargo de apoyo: el equipo confirma con el titular que figura en SUNAT (o llega la Ficha).
      cuerpo = '<p>Quien abrió el negocio dice ser «' + h(v.cargo) + '». Llame al titular del RUC <span class="cifra">' + h(v.ruc) + '</span> y confirme que publica con su permiso.</p><p class="chico medio">Si el negocio envía su Ficha RUC antes, queda verificado sin esta llamada.</p>';
      botones = '<button class="btn btn-2" type="button" data-accion="aprobar-revision"' + datos + '>' + ic('check') + 'Confirmé con el titular</button>';
    } else if (k.tipo === 'revision') {
      var S = D.verificacion.pruebas.senalesSinRuc, tiene = (e.verificacionPendiente || v).senales || {}, falta = senalesQueFaltan(e);
      cuerpo = '<p>Sin RUC, se aprueba con ' + S.minimas + ' señales.</p><ul class="lista-eq sin-barra">' + S.lista.map(function (x) {
        var hecha = tiene[x.clave] != null;
        return '<li><span>' + (hecha ? estadoV('ok', 'checkCirculo', h(rellenar(x.texto, { monto: S.montoPago }))) : estadoV('neutro', 'reloj', h(rellenar(x.texto, { monto: S.montoPago })))) + '</span>' +
          (!hecha && x.delEquipo ? '<button class="btn btn-3 btn-chico" type="button" data-accion="senal" data-senal="' + x.clave + '"' + datos + '>Ya la hice</button>' : '') + '</li>';
      }).join('') + '</ul>';
      botones = falta ? '<p class="chico medio">Para aprobarlo, ' + (falta === 1 ? 'falta 1 señal.' : 'faltan ' + falta + ' señales.') + '</p>' : '<button class="btn btn-2" type="button" data-accion="aprobar-revision"' + datos + '>' + ic('check') + 'Aprobar el negocio</button>';
    } else if (k.tipo === 'celular') {
      cuerpo = '<p>Llame al <span class="cifra">' + h(celularBonito(v.celular)) + '</span> y confirme que contesta el negocio.</p>';
      botones = '<button class="btn btn-2" type="button" data-accion="equipo-confirma-celular"' + datos + '>' + ic('check') + 'Confirmé el celular</button>';
    } else if (k.tipo === 'local') {
      cuerpo = '<ul class="lista-eq sin-barra">' + e.cambioDeLocal.motivos.map(function (m) { return '<li><span>' + h(D.ubicacion.cambioDeLocal.motivos[m]) + '</span></li>'; }).join('') + '</ul>';
      botones = '<button class="btn btn-2" type="button" data-accion="aprobar-cambio-local"' + datos + '>' + ic('check') + 'Aprobar el cambio</button>';
    } else if (k.tipo === 'primerSinRuc') {
      cuerpo = '<p><b>' + h(avisoDelBorrador(e.primerAvisoEnRevision.borrador).titulo) + '</b></p><p class="chico medio">Todavía no se publica: sale cuando usted lo apruebe.</p>';
      botones = '<button class="btn btn-2" type="button" data-accion="equipo-publica"' + datos + '>' + ic('check') + 'Aprobar y publicar</button>';
    } else if (k.tipo === 'primerConRuc') {
      cuerpo = '<p><a class="enlace" href="#/aviso/' + h(k.a.id) + '">' + h(k.a.titulo) + '</a></p><p class="chico medio">Ya está publicado: se lee mientras sigue a la vista.</p>';
      botones = '<button class="btn btn-2" type="button" data-accion="equipo-leyo" data-aviso="' + h(k.a.id) + '"' + datos + '>' + ic('check') + 'Leído: está en orden</button>';
    } else {
      cuerpo = '<p>' + h(A.postulante(k.p.postulanteId).nombre) + ' dice que dejó de trabajar aquí y el negocio lo disputa.</p>';
      botones = '<button class="btn btn-2" type="button" data-accion="equipo-confirma-cierre" data-pid="' + h(k.p.id) + '"' + datos + '>' + ic('check') + 'Confirmar el cierre</button>';
    }
    return '<section class="tarjeta bloque caso-eq"><div class="bloque__enc"><h2>' + ic(T.ic) + h(T.t) + '</h2><span class="chico medio">Llegó ' + h(elDia(k.dia)) + '</span></div>' +
      '<p class="chico medio">' + h(e.nombre) + ', ' + h(e.distrito) + '</p>' + cuerpo + '<div class="botones-eq">' + botones + '</div></section>';
  }
  // Por día, semana o mes (aclarado el 10-dic-2026): el período elegido vive solo en esta pantalla.
  var periodoDelEquipo = 'semana';
  // En Negocios, lo que vence o espera revisión, o todos (como la maqueta).
  var filtroDeNegocios = 'vencer';
  function vistaEquipoCifras() {
    return paginaDelEquipo('cifras', 'Cifras', function () {
      var es = E().empresas, hoy = E().hoy;
      var T = EQ.periodos.filter(function (x) { return x.clave === periodoDelEquipo; })[0] || EQ.periodos[0];
      var total = T.visitas.reduce(function (s, n) { return s + n; }, 0);
      var verificados = es.filter(function (e) { return A.verificada(e); }).length;
      var abiertos = E().avisos.filter(function (a) { return a.estado === 'activo'; }).length;
      var pausados = E().avisos.filter(function (a) { return a.estado === 'pausado'; }).length;
      // Las postulaciones del período, y cuántas recibieron respuesta dentro del plazo de RF-TAL-15.
      var delPeriodo = E().postulaciones.filter(function (p) { return p.fecha > hoy - T.dias; });
      var plazo = D.parametros.plazoRespuestaDias;
      // Solo cuentan las que ya se pueden juzgar: respondidas, o sin respuesta con el plazo vencido.
      var juzgables = delPeriodo.filter(function (p) { return p.etapa !== 'nueva' || hoy - p.fecha >= plazo; });
      var aTiempo = juzgables.filter(function (p) { return p.etapa !== 'nueva' && (p.movida == null || p.movida - p.fecha <= plazo); }).length;
      var casos = equipoPuede('cola') ? casosDelEquipo().length : 0;
      var F = D.verificacion.pruebas.fichaRuc;
      var porVencer = negociosDelEquipo().filter(function (n) { return n.v.fichaPorRevisar || (n.pl && n.pl.quedan <= F.avisarDesdeDias); }).length;
      var cifra = function (rotulo, valor, extra) { return '<div class="cifra-c"><span class="rotulo">' + h(rotulo) + '</span><b class="cifra">' + valor + '</b>' + (extra ? '<span class="chico medio">' + h(extra) + '</span>' : '') + '</div>'; };
      return encDelEquipo('Cifras', T.bajada + '. Son cifras sumadas: nunca una persona ni un negocio.') +
        '<fieldset class="pildoras" data-cambio="periodo-eq"><legend>Período</legend>' + EQ.periodos.map(function (x) {
          return '<label><input type="radio" name="periodo-eq" value="' + x.clave + '"' + (x.clave === T.clave ? ' checked' : '') + '>' + h(x.texto) + '</label>';
        }).join('') + '</fieldset>' +
        '<div class="cifras">' + cifra('Visitas', numero.format(total)) + cifra('Postulaciones', numero.format(delPeriodo.length)) +
        cifra('Respondidas a tiempo', juzgables.length ? Math.round((aTiempo / juzgables.length) * 100) + ' %' : '—', 'Dentro de los ' + plazo + ' días') +
        cifra('Negocios verificados', verificados) + cifra('Avisos abiertos', abiertos) + cifra('Avisos pausados', pausados) + '</div>' +
        (equipoPuede('cola') ? '<div class="tarjeta-plana lista pendientes-eq">' +
          pendienteV({ cl: casos ? 'aviso' : '', ic: 'bandeja', t: casos ? (casos === 1 ? '1 caso espera en la cola' : casos + ' casos esperan en la cola') : EQ.textos.colaVacia, d: 'Fichas que no se revisaron solas, negocios sin RUC, primeros avisos, cambios de local y cierres en disputa.', b: 'Ver la cola', href: '#/equipo/cola' }) +
          (F.obligatoria
            ? pendienteV({ cl: porVencer ? 'aviso' : '', ic: 'documento', t: porVencer ? (porVencer === 1 ? '1 negocio con la Ficha RUC por vencer o por revisar' : porVencer + ' negocios con la Ficha RUC por vencer o por revisar') : 'Ninguna Ficha RUC por vencer', d: 'Si vence, sus avisos se pausan hasta que la envíe.', b: 'Ver los negocios', href: '#/equipo/negocios' })
            : pendienteV({ cl: porVencer ? 'aviso' : '', ic: 'documento', t: porVencer ? (porVencer === 1 ? '1 Ficha RUC por revisar' : porVencer + ' Fichas RUC por revisar') : 'Ninguna Ficha RUC por revisar', d: EQ.textos.fichasPorRevisar, b: 'Ver los negocios', href: '#/equipo/negocios' })) + '</div>' : '') +
        '<div class="dos-col"><section class="tarjeta bloque"><div class="bloque__enc"><h2>' + h(T.grafico) + '</h2><span class="chico medio">' + h(T.hoy) + '</span></div>' + barrasDeVisitas(T.visitas, T.grafico) + '<p class="chico medio">' + h(EQ.textos.traficoDeEjemplo) + '</p></section>' +
        '<section class="tarjeta bloque"><h2>Desde qué equipo</h2>' + listaConBarra(EQ.dispositivos, ' %') + '</section></div>' +
        '<div class="dos-col dos-iguales"><section class="tarjeta bloque"><h2>Lo más visto</h2><p class="chico medio">' + h(EQ.textos.masVisto) + '</p>' + listaConBarra(EQ.paginas) + '</section><section class="tarjeta bloque"><h2>De dónde llegan</h2>' + listaConBarra(EQ.origenes) + '</section></div>';
    });
  }
  function vistaEquipoNegocios() {
    return paginaDelEquipo('negocios', 'Negocios', function () {
      var F = D.verificacion.pruebas.fichaRuc, todos = negociosDelEquipo();
      var porVencer = todos.filter(function (n) { return n.v.fichaPorRevisar || (n.pl && n.pl.quedan <= F.avisarDesdeDias); });
      var estado = function (n) {
        var v = n.v;
        if (!A.conRuc(n.e)) return estadoV('neutro', 'info', A.verificada(n.e) ? 'Sin RUC: no aplica' : 'En revisión');
        if (v.fichaRuc) return estadoV('ok', 'checkCirculo', 'Llegó ' + h(elDia(v.fichaRuc.recibida)));
        if (v.fichaPorRevisar) return '<a class="enlace" href="#/equipo/cola">' + estadoV('marca', 'documento', 'Llegó, por revisar') + '</a>';
        if (!n.pl) return estadoV('neutro', 'info', F.obligatoria ? 'Sin plazo' : 'No la envió');
        if (n.pl.vencido) return estadoV('error', 'alerta', 'Venció: avisos pausados');
        return estadoV(n.pl.quedan <= F.avisarDesdeDias ? 'aviso' : 'neutro', 'reloj', n.pl.quedan === 1 ? 'Queda 1 día' : 'Quedan ' + n.pl.quedan + ' días');
      };
      var conPlazo = F.obligatoria;
      return encDelEquipo('Negocios', conPlazo ? 'Todo negocio con RUC envía su Ficha RUC de SUNAT dentro de ' + F.diasDePlazo + ' días desde que verificó. Si vence, sus avisos se pausan hasta que la envíe.' : EQ.textos.fichaOpcional) +
        '<div class="aviso-s info">' + ic('info') + '<span>' + h(conPlazo ? EQ.textos.plazoParejo : EQ.textos.revisaSola) + '</span></div>' +
        '<fieldset class="pildoras" data-cambio="filtro-negocios"><legend>Mostrar</legend>' + [['vencer', conPlazo ? 'Por vencer o por revisar' : 'Por revisar', porVencer.length], ['todos', 'Todos', todos.length]].map(function (o) {
          return '<label><input type="radio" name="filtro-negocios" value="' + o[0] + '"' + (o[0] === filtroDeNegocios ? ' checked' : '') + '>' + h(o[1]) + ' <span class="cuenta">' + o[2] + '</span></label>';
        }).join('') + '</fieldset>' +
        '<div class="tabla-caja"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Negocio</th><th>RUC verificado</th><th>Ficha RUC</th>' + (conPlazo ? '<th>Vence</th>' : '') + '</tr></thead><tbody>' + (filtroDeNegocios === 'todos' ? todos : porVencer).map(function (n) {
          return '<tr><td><div class="doble"><b>' + h(n.e.nombre) + '</b><span>' + h(n.e.distrito) + (n.v.ruc ? ', RUC ' + h(n.v.ruc) : '') + '</span></div></td>' +
            '<td class="nw">' + (A.conRuc(n.e) ? h(fechaCorta(n.v.revisada != null ? n.v.revisada : n.v.enviada)) : '<span class="suave">No tiene</span>') + '</td>' +
            '<td>' + estado(n) + (n.v.fichaNoAceptada ? '<p class="chico medio">No se aceptó: ' + h(n.v.fichaNoAceptada.motivo) + '</p>' : '') + '</td>' +
            (conPlazo ? '<td><span class="nw">' + (n.pl ? h(fechaCorta(n.pl.vence)) : '<span class="suave">—</span>') + '</span></td>' : '') + '</tr>';
        }).join('') + ((filtroDeNegocios === 'todos' ? todos : porVencer).length ? '' : '<tr><td colspan="' + (conPlazo ? 4 : 3) + '"><p class="vacio">' + (conPlazo ? 'Ningún negocio tiene la Ficha por vencer.' : 'Ninguna Ficha espera revisión.') + '</p></td></tr>') + '</tbody></table></div></div>';
    });
  }
  function vistaEquipoCola() {
    return paginaDelEquipo('cola', 'La cola', function () {
      var casos = casosDelEquipo();
      return encDelEquipo('La cola', 'Lo que espera la decisión de una persona del equipo. Cada lectura y cada decisión quedan anotadas.') +
        (casos.map(tarjetaDeCaso).join('') || '<div class="vacio">' + ic('checkCirculo', 'ic-24') + '<p><b>' + h(EQ.textos.colaVacia) + '</b></p><p>' + h(EQ.textos.colaComo) + '</p></div>');
    });
  }
  function vistaEquipoQuienes() {
    return paginaDelEquipo('quienes', 'Quién lo ve', function () {
      var yo = sesion().equipo, partes = [['cifras', 'Cifras'], ['negocios', 'Negocios'], ['cola', 'La cola'], ['quienes', 'Quién lo ve']];
      var roles = Object.keys(EQ.roles).map(function (k) { return EQ.roles[k]; });
      var lecturas = (E().lecturasDelEquipo || []).slice().reverse();
      return encDelEquipo('Quién lo ve', 'Todos entran con Google y el código de su app de códigos. ' + EQ.textos.entro) +
        '<div class="aviso-s info">' + ic('info') + '<span>' + h(EQ.textos.listaFija) + '</span></div>' +
        '<div class="tabla-caja"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Persona</th><th>Rol</th><th>Última vez</th></tr></thead><tbody>' + EQ.personas.map(function (p) {
          return '<tr><td><div class="doble"><b>' + h(p.nombre) + '</b>' + (p.id === yo.id ? '<span>Usted</span>' : '') + '</div></td><td><div class="doble"><b>' + h(rolDelEquipo(p).nombre) + '</b><span>' + h(rolDelEquipo(p).texto) + '</span></div></td><td class="nw">' + h(fechaCorta(E().hoy - (p.id === yo.id ? 0 : p.ultima))) + '</td></tr>';
        }).join('') + '</tbody></table></div></div>' +
        '<section class="bloque"><h2>Qué ve cada rol</h2><div class="tabla-caja"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Parte</th>' + roles.map(function (r) { return '<th>' + h(r.nombre) + '</th>'; }).join('') + '</tr></thead><tbody>' + partes.map(function (pa) {
          return '<tr><td>' + h(pa[1]) + '</td>' + roles.map(function (r) { return '<td>' + (r.ve.indexOf(pa[0]) >= 0 ? estadoV('ok', 'check', 'Sí') : estadoV('neutro', 'x', 'No')); }).join('') + '</tr>';
        }).join('') + '</tbody></table></div></div></section>' +
        '<section class="bloque"><h2>Lo que leyó y decidió el equipo</h2><p class="chico medio">' + h(rellenar(EQ.textos.registro, { anios: EQ.registroAnios })) + '</p>' +
        '<div class="tabla-caja"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Qué</th><th>Quién</th><th>Cuándo</th></tr></thead><tbody>' + lecturas.map(function (l) {
          var q = personaDelEquipo(l.quien);
          return '<tr><td>' + h(l.que) + '</td><td>' + h(q ? q.nombre : '') + '</td><td class="nw">' + h(fechaCorta(l.fecha)) + '</td></tr>';
        }).join('') + '</tbody></table></div></div></section>';
    });
  }

  var rutas = [
    [/^\/?$/, vistaPortada],
    [/^\/sitio$/, vistaSitio],
    [/^\/aviso\/([\w-]+)$/, vistaAviso],
    [/^\/entrar\/(postulante|empresa)$/, vistaEntrar],
    [/^\/(?:avisos|novedades)$/, vistaAvisos],
    [/^\/mi-camino$/, vistaMiCamino],
    [/^\/perfil$/, vistaPerfil],
    [/^\/invitacion$/, vistaInvitacion],
    [/^\/postular\/([\w-]+)$/, vistaPostular],
    [/^\/mis-postulaciones$/, vistaMisPostulaciones],
    [/^\/guardados$/, vistaGuardados],
    [/^\/configuracion$/, vistaConfiguracion],
    [/^\/postulacion\/([\w-]+)$/, vistaPostulacion],
    [/^\/empresa$/, vistaPanelEmpresa],
    [/^\/empresa\/avisos$/, vistaMisAvisos],
    [/^\/empresa\/postulantes$/, irAPostulantes],
    [/^\/empresa\/datos$/, vistaDatosEmpresa],
    [/^\/empresa\/pagos$/, vistaPagos],
    [/^\/empresa\/equipo$/, vistaEquipo],
    [/^\/empresa\/publicar$/, vistaPublicar],
    [/^\/empresa\/planes$/, vistaPlanes],
    [/^\/empresa\/aviso\/([\w-]+)$/, vistaTablero],
    [/^\/empresa\/postulante\/([\w-]+)$/, vistaPostulanteEmpresa],
    [/^\/equipo$/, vistaEquipoCifras],
    [/^\/equipo\/negocios$/, vistaEquipoNegocios],
    [/^\/equipo\/cola$/, vistaEquipoCola],
    [/^\/equipo\/quienes$/, vistaEquipoQuienes],
  ];
  // ---------- Una página que no existe ----------
  // La vista de la maqueta (prototipos/talento-rediseno, #no-existe). Arriba, en un recuadro oscuro, la
  // escena de la página de error del sitio: el gato de la marca persigue un ovillo, se duerme y se va
  // detrás de una luciérnaga (gato-error.js la dibuja y la mueve). La muestra una ruta que no está y la
  // página de error del servidor.
  // Si gato-error.js no llegó a cargar, la página sale igual, sin el gato: el texto y el botón son lo que importa.
  var GATO = window.TalentoGatoError || { dibujo: '', iniciar: function () {} };
  function vistaNoExiste() {
    var N = D.noExiste;
    var html = '<div class="vitrina"><div class="pagina no-existe">' +
      (GATO.dibujo ? '<div class="no-existe__escena" data-tema="oscuro">' + GATO.dibujo + '</div>' : '') +
      '<h1>' + h(N.titulo) + '</h1>' +
      '<p class="no-existe__texto">' + h(N.texto) + '</p>' +
      '<div class="fila-botones"><a class="btn btn-1" href="#/">' + h(N.verAvisos) + '</a></div>' +
      '<p class="no-existe__nota">' + h(N.nota) + '</p>' +
      '</div></div>';
    return { html: html, montar: function () { GATO.iniciar(document.querySelector('.gato-error')); } };
  }
  // La página de error del servidor (404.html, que arma empaquetar.py) es esta misma aplicación,
  // con la marca data-no-existe: muestra la vista de una página que no existe en cualquier ruta.
  // Su dirección es la que no existe, así que ir a otra pantalla lleva a la raíz de Talento
  // («#/avisos» en /a/b/c sería /a/b/c#/avisos, que tampoco existe). Los enlaces ya van a la raíz
  // por su <base href="/">; esto cubre lo que cambia la ruta por código.
  var PAGINA_DE_ERROR = document.documentElement.hasAttribute('data-no-existe');

  var rutaAnterior = null;
  function paginaDe(camino) { return String(camino || '').replace(/^\/postular\//, '/aviso/'); }
  function render() {
    // Los CV de ejemplo se cargan antes de leer el estado: si llega un cambio de página en ese hueco, se espera.
    if (!A.estado) return;
    if (PAGINA_DE_ERROR && location.hash.length > 1) { location.replace('/' + location.hash); return; }
    sembrarArchivosDemo();
    var completo = PAGINA_DE_ERROR ? '' : location.hash.replace(/^#/, '') || '/';
    var partes = completo.split('?');
    var camino = partes[0], consulta = {};
    (partes[1] || '').split('&').forEach(function (par) {
      if (!par) return;
      var kv = par.split('=');
      consulta[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1] || '');
    });
    var resultado = vistaNoExiste();
    for (var i = 0; !PAGINA_DE_ERROR && i < rutas.length; i++) {
      var m = camino.match(rutas[i][0]);
      if (m) {
        var args = m.slice(1);
        args.push(consulta);
        resultado = rutas[i][1].apply(null, args);
        break;
      }
    }
    if (camino !== '/perfil') { cvEnEdicion = undefined; docsEnEdicion = undefined; }
    if (camino.indexOf('/postular/') !== 0) cvPostulacion = null;
    if (resultado === '') return; // la vista pidió ir a otra ruta
    var v = typeof resultado === 'string' ? { html: resultado } : resultado;
    // El aviso y su panel de postular son la misma página: abrir o cerrar el panel no la mueve.
    var desplazamiento = window.scrollY, otraRuta = paginaDe(camino) !== paginaDe(rutaAnterior);
    // Al cambiar de ruta se sube al instante y antes de dibujar: con scroll-behavior: smooth, la subida
    // animada dejaba la pantalla nueva medida desde abajo y en blanco en el celular.
    if (otraRuta) window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    var conBarra = hayBarra(v);
    raiz.innerHTML = (v.sinCabecera ? '' : cabecera(camino)) + (v.sinMarco || v.sinCabecera ? v.html : '<main class="marco">' + v.html + '</main>') + (v.sinCabecera ? '' : pie()) + (conBarra ? barraDeAbajo(camino) : '');
    document.body.classList.toggle('con-barra', conBarra);
    document.getElementById('prueba').innerHTML = modoPrueba();
    if (v.montar) v.montar();
    window.scrollTo({ top: otraRuta ? 0 : desplazamiento, left: 0, behavior: 'instant' });
    rutaAnterior = camino;
  }

  // ---------- Arranque ----------
  // Los menús que flotan, como el de la cuenta, son popovers del navegador con role="menu" que abre su
  // botón (popovertarget). Cada uno se abre bajo su botón. Se ubica al abrirse, porque la cabecera baja
  // junto con la barra de prueba hasta quedar fija arriba; se cierra si la página se mueve o si se elige
  // una de sus opciones (al tocar la pantalla en que ya está, la ruta no cambia y nada lo cerraría).
  // Un navegador anterior a 2023 no conoce el popover: no esconde el menú ni lo abre. Ahí lo esconde
  // la clase «sin-popover» (estilo.css) y lo abre y lo cierra este código, con la clase «abierto». Sin
  // esto, en ese teléfono el menú quedaría abierto encima de la página, sin forma de cerrarlo.
  var SIN_POPOVER = !Object.prototype.hasOwnProperty.call(HTMLElement.prototype, 'popover');
  if (SIN_POPOVER) document.documentElement.classList.add('sin-popover');
  var MENU = '[popover][role="menu"]';
  function ubicarMenu(m) {
    var b = document.querySelector('[popovertarget="' + m.id + '"]');
    if (!b) return;
    var r = b.getBoundingClientRect();
    m.style.top = Math.round(r.bottom + 6) + 'px';
    m.style.right = Math.round(document.documentElement.clientWidth - r.right) + 'px';
    m.style.maxHeight = '';
  }
  // Ya abierto, se mide: si no cabe bajo su botón (la última fila de Mis avisos), se abre hacia arriba; si
  // tampoco cabe arriba, se queda abajo con la altura que hay y lo demás se desplaza dentro.
  function acomodarMenu(m) {
    var b = document.querySelector('[popovertarget="' + m.id + '"]');
    if (!b) return;
    var alto = document.documentElement.clientHeight, r = b.getBoundingClientRect(), mr = m.getBoundingClientRect();
    if (mr.bottom <= alto - 8) return;
    if (r.top - 6 - mr.height >= 8) m.style.top = Math.round(r.top - 6 - mr.height) + 'px';
    else m.style.maxHeight = Math.max(120, Math.round(alto - mr.top - 8)) + 'px';
  }
  document.addEventListener('beforetoggle', function (ev) {
    var m = ev.target;
    if (ev.newState !== 'open' || !m.matches || !m.matches(MENU)) return;
    ubicarMenu(m);
  }, true);
  document.addEventListener('toggle', function (ev) {
    var m = ev.target;
    if (ev.newState === 'open' && m.matches && m.matches(MENU)) acomodarMenu(m);
  }, true);
  function cerrarMenus() {
    Array.prototype.forEach.call(document.querySelectorAll(MENU), function (m) {
      if (SIN_POPOVER) m.classList.remove('abierto');
      else if (m.matches(':popover-open')) m.hidePopover();
    });
  }
  window.addEventListener('scroll', cerrarMenus, { passive: true });
  // En la computadora, tocar un aviso de la lista lo abre al lado, sin dejar la búsqueda. En el celular, o con
  // Ctrl o la rueda para abrirlo en otra pestaña, el enlace lleva al aviso como siempre.
  document.addEventListener('click', function (ev) {
    var enlace = ev.target.closest && ev.target.closest('.maestro .av__puesto a[data-aviso]');
    if (!enlace || ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
    if (!window.matchMedia('(min-width: 60rem)').matches) return;
    ev.preventDefault();
    elegirAviso(enlace.getAttribute('data-aviso'));
  });
  function elegirAviso(id) {
    var a = A.aviso(id), lado = document.getElementById('det-lado');
    if (!a || !lado) return;
    avisoElegido = id;
    Array.prototype.forEach.call(document.querySelectorAll('.maestro .av'), function (t) {
      var x = t.querySelector('[data-aviso]');
      if (x && x.getAttribute('data-aviso') === id) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current');
    });
    lado.innerHTML = detalleDelAviso(a, sesion());
    lado.scrollTop = 0;
  }
  document.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Escape') return;
    // Un diálogo abierto encima (el perfil armado, sus derechos) se cierra solo; lo de atrás se queda abierto.
    if (document.querySelector('dialog[open]')) return;
    if (filtrosAbiertos && document.getElementById('panel-filtros')) { cerrarFiltros(); return; }
    var pp = document.getElementById('panel-postular');
    if (pp) { cerrarPostular(pp.getAttribute('data-aviso')); return; }
    if (SIN_POPOVER) cerrarMenus();
  });
  // Al cambiar el ancho, la marca de las píldoras vuelve bajo su opción.
  window.addEventListener('resize', function () { marcasDePildoras(document); });
  document.addEventListener('click', function (ev) {
    if (!ev.target.closest) return;
    if (ev.target.closest(MENU + ' [role="menuitem"]')) { cerrarMenus(); return; }
    if (!SIN_POPOVER) return;
    var b = ev.target.closest('[popovertarget]'), m = b && document.getElementById(b.getAttribute('popovertarget'));
    if (m && m.matches(MENU)) {
      var abierto = m.classList.contains('abierto');
      cerrarMenus();
      if (!abierto) { ubicarMenu(m); m.classList.add('abierto'); acomodarMenu(m); }
      return;
    }
    if (!ev.target.closest(MENU)) cerrarMenus();
  });
  document.addEventListener('click', function (ev) {
    var el = ev.target.closest('[data-accion]');
    if (!el) return;
    var fn = acciones[el.getAttribute('data-accion')];
    if (fn) { ev.preventDefault(); fn(el, ev); }
  });
  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Enter' && ev.target.id === 'ecelcod') { ev.preventDefault(); acciones['confirmar-sms'](); }
  });
  document.addEventListener('submit', function (ev) {
    var f = ev.target.closest('form[data-form]');
    if (!f) return;
    ev.preventDefault();
    var fn = formularios[f.getAttribute('data-form')];
    if (fn) fn(f);
  });
  document.addEventListener('input', function (ev) {
    if (ev.target.hasAttribute && ev.target.hasAttribute('data-predice')) {
      if (ev.target.getAttribute('data-predice') === 'lugar' && ev.target.form && ev.target.form.distrito) ev.target.form.distrito.value = '';
      mostrarPrediccion(ev.target); return;
    }
    if (ev.target.closest && ev.target.closest('form[data-form="cargo-nuevo"]') && ev.target.hasAttribute('data-plantilla')) ev.target.setAttribute('data-tocado', '1');
    if (ev.target.hasAttribute && ev.target.hasAttribute('data-calculadora')) {
      avisosCalculadora = Number(ev.target.value); calculadoraTocada = true;
      document.getElementById('calc-n').textContent = avisosCalculadora;
      ev.target.style.setProperty('--relleno', rellenoDeslizador(avisosCalculadora) + '%');
      document.getElementById('calc-opciones').innerHTML = filasCalculadora(avisosCalculadora);
      return;
    }
    // Cuántas letras lleva el mensaje de «Escríbanos», como en la maqueta.
    if (ev.target.hasAttribute && ev.target.hasAttribute('data-letras')) {
      var cuenta = ev.target.form && ev.target.form.querySelector('[data-cuenta]');
      if (cuenta) cuenta.textContent = rellenar(VCU.letras, { n: ev.target.value.length, maximo: D.contacto.maximo });
      return;
    }
    var f = ev.target.closest('form[data-vivo]');
    if (f && ev.target.type !== 'radio' && ev.target.type !== 'checkbox') vivo(f);
  });
  document.addEventListener('change', function (ev) {
    var t = ev.target;
    // La foto del local, una señal sin RUC: en el prototipo no se lee ni se guarda el archivo.
    if (t.hasAttribute && t.hasAttribute('data-senal-foto')) { if (t.files && t.files.length) marcarSenal('foto'); return; }
    if (t.closest && t.closest('.vitrina .pildoras')) marcasDePildoras(document);
    // La lista se vuelve a dibujar: el foco vuelve a la pestaña elegida, para seguir con el teclado.
    if (t.name === 'filtro-post' && t.closest('[data-cambio="filtro-post"]')) { filtroPost = t.value; focoAlVolver = 'input[name="filtro-post"][value="' + t.value + '"]'; render(); return; }
    if (t.name === 'filtro-negocios' && t.closest('[data-cambio="filtro-negocios"]')) { filtroDeNegocios = t.value; focoAlVolver = 'input[name="filtro-negocios"][value="' + t.value + '"]'; render(); return; }
    if (t.name === 'periodo-eq' && t.closest('[data-cambio="periodo-eq"]')) { periodoDelEquipo = t.value; focoAlVolver = 'input[name="periodo-eq"][value="' + t.value + '"]'; render(); return; }
    if (t.name === 'filtro-av' && t.closest('[data-cambio="filtro-av"]')) { filtroAv = t.value; focoAlVolver = 'input[name="filtro-av"][value="' + t.value + '"]'; render(); return; }
    if (t.getAttribute('data-cambio') === 'orden') {
      queBusca = t.value;
      try { if (queBusca) localStorage.setItem(CLAVE_QUE_BUSCA, queBusca); else localStorage.removeItem(CLAVE_QUE_BUSCA); } catch (err) { /* sin almacenamiento */ }
      render();
      return;
    }
    if (t.name === 'tipo' && t.closest('.filtros-fila')) { filtros.tipos = ATAJOS[Number(t.value)].tipos.slice(); render(); return; }
    // El motivo de cerrar: lo que se lee y el botón cambian con él.
    if (t.name === 'motivo-cierre' && t.closest('[data-cambio="motivo-cierre"]')) {
      var caja = document.getElementById('cierre-lee'), b = document.getElementById('cierre-si'), av = A.aviso(caja.getAttribute('data-aviso'));
      caja.innerHTML = lecturaCierre(av, t.value);
      b.setAttribute('data-motivo', t.value); b.textContent = botonCierre(av, t.value);
      return;
    }
    if (t.getAttribute('data-cambio') === 'momento') {
      A.cambiar(function () { A.irAlMomento(t.value); });
      render();
      return;
    }
    if (t.getAttribute('data-cambio') === 'caso-primer-dia') {
      if (!t.value) return;
      var r;
      A.cambiar(function () { r = A.sembrarCaso(t.value); });
      cerrarDialogo(); olvidarLoDeLaPantalla();
      ir(r.ver === 'persona' ? '/postulacion/' + r.postulacionId : '/empresa/postulante/' + r.postulacionId);
      render();
      return;
    }
    if (t.getAttribute('data-cambio') === 'caso-lado') {
      if (!t.value) return;
      var pantalla;
      A.cambiar(function () { pantalla = A.sembrarLado(t.value); });
      cerrarDialogo(); olvidarLoDeLaPantalla();
      ir(pantalla);
      return;
    }
    if (t.getAttribute('data-cambio') === 'ver-como') {
      var id = t.value, comoNegocio = !!(id && A.empresaDeCuenta(id));
      if (id.indexOf('equipo:') === 0) {
        A.cambiar(function (e) { e.sesion = { papel: 'equipo', cuentaId: null, equipoId: id.slice(7) }; });
        olvidarLoDeLaPantalla();
        ir('/equipo');
        return;
      }
      A.cambiar(function (e) { e.sesion = id ? { papel: comoNegocio ? 'empresa' : 'postulante', cuentaId: id } : { papel: null, cuentaId: null }; });
      olvidarLoDeLaPantalla();
      ir(!id ? '/' : comoNegocio ? '/empresa' : '/mis-postulaciones');
      return;
    }
    if (t.name === 'medio' && t.closest('form[data-form="pago"]')) {
      var m = D.mediosDePago.filter(function (x) { return x.clave === t.value; })[0];
      Array.prototype.forEach.call(t.closest('form').querySelectorAll('[data-medio]'), function (b) { b.hidden = b.getAttribute('data-medio') !== m.campos; });
      return;
    }
    if (t.name === 'cvExtra' && t.closest('form[data-form="postular"]')) {
      var f = t.form, arch = t.files[0]; t.value = '';
      if (!arch) return;
      if (!/\.(pdf|docx?)$/i.test(arch.name)) { flotante('Suba su CV en PDF o en Word.'); return; }
      leerArchivo(arch).then(function (cv) {
        if (!tieneArchivo(cv)) { flotante('Ese CV pesa más de ' + Math.round(P.pesoMaximoCvKb / 1024) + ' MB. Pruebe con uno más liviano.'); return; }
        cvPostulacion = cv; pintarCvExtra(); actualizarResumenEnvio(f);
      });
      return;
    }
    if ((t.name === 'usarCv' || t.name === 'docs') && t.closest('form[data-form="postular"]')) { actualizarResumenEnvio(t.form); return; }
    // «Vence el» se pide solo para lo que vence (un carné, una licencia).
    if (t.getAttribute('data-cambio') === 'doc-tipo') {
      var campoVence = document.getElementById('doc-vence-campo');
      if (campoVence) { campoVence.hidden = !tipoDoc(t.value).vence; if (campoVence.hidden) t.form.docVence.value = ''; }
      return;
    }
    if (t.type === 'file' && t.closest('form[data-form="perfil"]')) {
      if (t.name === 'doc') {
        var fd = t.form, venceDoc = fd.docVence.value ? Math.floor(Date.parse(fd.docVence.value) / 86400000) : null;
        elegirDocumentos(t.files, fd.docTipo.value, venceDoc); t.value = ''; fd.docVence.value = '';
      } else elegirCv(t.files[0]);
      return;
    }
    if (t.getAttribute('data-cambio') === 'area-cargo') {
      var ar = D.areas.filter(function (x) { return x.clave === t.value; })[0], fc = t.form;
      if (ar) {
        var valoresArea = { descripcion: ar.descripcion, tareas: ar.tareas.join('\n'), requisitos: ar.requisitos.join('\n'), q0: ar.preguntas[0].texto };
        Object.keys(valoresArea).forEach(function (k) { if (!fc[k].hasAttribute('data-tocado')) fc[k].value = valoresArea[k]; });
      }
      return;
    }
    if (t.name === 'quien' && t.closest('[data-cambio="entrar-tipo"]')) {
      var vuelve = t.closest('[data-cambio="entrar-tipo"]').getAttribute('data-volver');
      focoAlVolver = 'input[name="quien"][value="' + t.value + '"]';
      ir('/entrar/' + t.value + (vuelve ? '?volver=' + encodeURIComponent(vuelve) : '')); return;
    }
    if (t.name === 'apariencia' && t.closest('form[data-form="apariencia"]')) {
      try { localStorage.setItem(CLAVE_APARIENCIA, t.value); } catch (err) { /* sin almacenamiento */ }
      focoAlVolver = 'input[name="apariencia"][value="' + t.value + '"]';
      aplicarApariencia(); render(); return;
    }
    var vf = t.closest('form[data-vivo]');
    if (vf && (t.type === 'radio' || t.type === 'checkbox' || t.tagName === 'SELECT')) { vivo(vf); return; }
    var ff = t.closest('form[data-form="filtros"]');
    if (ff) {
      filtros.jornadas = valores(ff, 'jornada'); filtros.soloRuc = ff.soloRuc.checked; filtros.fecha = valores(ff, 'fecha')[0] || ''; filtros.categoria = ff.categoria.value;
      filtros.modalidades = valores(ff, 'modalidad'); filtros.exp = valores(ff, 'exp')[0] || ''; filtros.cerca = Number(valores(ff, 'cerca')[0] || 0);
      filtros.salario = valores(ff, 'salario')[0] || ''; filtros.contratos = valores(ff, 'contrato'); filtrosAbiertos = true; render();
    }
  });
  window.addEventListener('hashchange', function () {
    if (location.hash.indexOf('#/empresa/datos') !== 0) { cambiandoCelular = false; verifCel = null; }
    filtrosAbiertos = false;
    document.body.classList.remove('sin-scroll');
    render();
  });
  document.addEventListener('focusin', function (ev) { if (ev.target.hasAttribute && ev.target.hasAttribute('data-predice')) mostrarPrediccion(ev.target); });
  document.addEventListener('mousedown', function (ev) {
    var li = ev.target.closest && ev.target.closest('[data-elegir]');
    if (li) { ev.preventDefault(); elegirPrediccion(Number(li.getAttribute('data-elegir'))); return; }
    if (!(ev.target.closest && ev.target.closest('.predice'))) cerrarPredicciones();
  });
  document.addEventListener('keydown', function (ev) {
    var inp = ev.target;
    if (!inp.hasAttribute || !inp.hasAttribute('data-predice') || !prediccion.items.length) return;
    var sel = prediccion.items.map(function (it, i) { return it.tipo === 'titulo' ? -1 : i; }).filter(function (i) { return i >= 0; });
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
      ev.preventDefault();
      var pos = sel.indexOf(prediccion.activo), n = ev.key === 'ArrowDown' ? pos + 1 : pos - 1;
      prediccion.activo = sel[(n + sel.length) % sel.length]; pintarPrediccion();
    } else if (ev.key === 'Enter' && prediccion.activo >= 0) { ev.preventDefault(); elegirPrediccion(prediccion.activo); }
    else if (ev.key === 'Escape') cerrarPredicciones();
  });
  if (window.matchMedia) { var mq = window.matchMedia('(prefers-color-scheme: dark)'); if (mq.addEventListener) mq.addEventListener('change', aplicarApariencia); }
  document.addEventListener('dragover', function (ev) {
    var z = ev.target.closest && ev.target.closest('[data-zona-cv]');
    if (z) { ev.preventDefault(); z.classList.add('encima'); }
  });
  document.addEventListener('dragleave', function (ev) {
    var z = ev.target.closest && ev.target.closest('[data-zona-cv]');
    if (z) z.classList.remove('encima');
  });
  document.addEventListener('drop', function (ev) {
    var z = ev.target.closest && ev.target.closest('[data-zona-cv]');
    if (!z) return;
    ev.preventDefault(); z.classList.remove('encima');
    if (ev.dataTransfer && ev.dataTransfer.files.length) elegirCv(ev.dataTransfer.files[0]);
  });

  aplicarApariencia();
  Archivos.cargar().then(function () {
    A.leer();
    A.aplicarReglas();
    A.guardar();
    render();
  });
})();

/* Coddvisor ERP, maqueta: su equipo, roles y permisos, soporte y su cuenta.
   Sigue arquitectura/propuestas/identidad-y-membresia.md: solo el dueño invita;
   la invitación queda pendiente hasta que la persona entra con ese mismo correo;
   dar de baja corta la entrada al instante y sus ventas siguen firmadas; lo
   delicado pide un código al correo (RF-NEG-02); soporte entra solo con permiso
   y por las horas que el dueño elige (RF-NEG-11). Los roles y lo que puede cada
   uno son los de RF-NEG-05; los permisos de las pantallas de las olas 2 a 4
   están en el mismo catálogo, marcados como propuesta. «Quién vio qué» dibuja
   RNF-PRI-05 (ola 1): la deuda, el adelanto y la comisión de una persona los ve
   solo quien tiene el permiso, y queda anotado quién los abrió y cuándo. */

(function () {
  'use strict';
  var C = window.C, D = window.MAQUETA, e = C.e;
  var vista = { filtro: 'activas' };

  function persona(m) { return D.personas.find(function (p) { return p.id === m.id; }); }
  function nombre(m) { var p = persona(m); return p ? p.nombre : m.correo; }
  function correo(m) { var p = persona(m); return (p && p.correo) || m.correo || ''; }
  function sedesTexto(m) {
    if (C.rol(m.rol).ambito === 'negocio' || m.sedes === 'todas') return 'Todo el negocio';
    return m.sedes.map(function (s) { return C.sede(s).nombre; }).join(' y ');
  }
  function situacion(m) {
    if (m.situacion === 'activa') return { t: 'Activa', tono: 'ok', ic: 'circle-check' };
    if (m.situacion === 'pendiente') return m.vence < C.ahora() ? { t: 'La invitación venció', tono: 'error', ic: 'alert' } : { t: 'Invitación enviada, ' + C.cuando(m.vence, 'vence', 'venció'), tono: 'neutro', ic: 'mail' };
    if (m.situacion === 'suspendida') return { t: 'Suspendida', tono: 'aviso', ic: 'ban' };
    return { t: 'De baja desde el ' + C.fecha(m.baja), tono: 'neutro', ic: 'user-x' };
  }
  function avatar(m) {
    var p = persona(m);
    return p ? '<span class="avatar' + (m.situacion === 'baja' ? ' avatar-apagado' : '') + '">' + e(p.iniciales) + '</span>' : '<span class="avatar avatar-apagado">' + C.ic('mail', 'ic-16') + '</span>';
  }
  function duenosActivos() { return C.imprescindibles(null); }
  function quien() { return C.E.sesion.persona; }

  /* ---------- El dueño principal (RF-NEG-04) ----------
     Puede haber varios dueños, con los mismos permisos. Solo el principal da o
     quita el rol de dueño, cierra el negocio y cede su lugar. Siempre hay uno, y
     uno solo: ceder cambia a los dos a la vez y queda anotado con fecha y autor.
     El programa pregunta por el dato «principal» y por «soloPrincipal» del rol,
     nunca por el nombre del rol. */
  function rolTxt(m) { return C.nombreRol(m.rol, m.id).toLowerCase(); }
  function articulo(m) { var p = persona(m); return p && p.forma === 'a' ? 'la' : 'el'; }
  function otrosDuenos(salvo) {
    return C.E.equipo.filter(function (m) { return m.id !== salvo && m.situacion === 'activa' && C.rol(m.rol).soloPrincipal; });
  }
  // «Solo la dueña principal, Rosa Quispe, puede quitar a otro dueño.»
  function soloElPrincipal(que) { var p = C.principal(); return 'Solo ' + articulo(p) + ' ' + rolTxt(p) + ' principal, ' + nombre(p) + ', ' + que + '.'; }
  // Lo que impide suspender, dar de baja o reactivar a un dueño
  function bloqueoDueno(m) {
    if (!C.rol(m.rol).soloPrincipal) return '';
    if (m.principal) return 'No se puede suspender ni dar de baja a ' + nombre(m) + ': es ' + articulo(m) + ' ' + rolTxt(m) + ' principal. Primero tiene que ceder ese rol a otro dueño.';
    if (!C.soyPrincipal()) return soloElPrincipal('puede quitar o volver a sumar a otro dueño');
    return '';
  }
  function principalHTML(m) {
    if (!C.rol(m.rol).soloPrincipal || m.situacion === 'pendiente' || m.situacion === 'baja') return '';
    var p = C.principal(), yoP = C.soyPrincipal(), hist = (C.E.principalHistoria || []).slice().reverse();
    var txt = m.principal
      ? 'Da o quita el rol de dueño, cierra el negocio y puede ceder este rol a otro dueño. En todo lo demás, los dueños pueden lo mismo.'
      : 'Hoy es ' + nombre(p) + '. ' + persona(m).corto + ' puede lo mismo que ' + articulo(p) + ' ' + rolTxt(p) + ' principal, salvo dar o quitar el rol de dueño, cerrar el negocio y ceder ese rol.';
    var boton = m.principal && yoP ? (otrosDuenos(m.id).length ? '<button class="btn btn-2" data-accion="ceder-principal">' + C.ic('key-round') + 'Ceder el rol de principal</button>' : '<p class="campo__nota">Para cederlo, primero invite a otro dueño.</p>')
      : !m.principal && yoP && m.situacion === 'activa' ? '<button class="btn btn-2" data-accion="ceder-principal" data-id="' + e(m.id) + '">' + C.ic('key-round') + 'Cederle el rol de principal</button>' : '';
    return '<section class="tarjeta bloque" aria-labelledby="t-principal"><h2 id="t-principal">' + (m.principal ? C.nombreRol(m.rol, m.id) + ' principal' : 'Quién es principal') + '</h2>' +
      '<p class="medio">' + e(txt) + '</p>' + boton +
      '<div class="lista-simple historia-principal">' + hist.map(function (h) {
        return '<div class="fila-historia"><span class="chico">' + (h.de ? e(nombre(C.miembro(h.de))) + ' le cedió el rol de principal a ' + e(nombre(C.miembro(h.a))) : e(nombre(C.miembro(h.a))) + ' es principal desde que abrió el negocio') + '</span>' +
          '<span class="suave chico">' + e(C.persona(h.quien).nombre) + ', ' + C.diaHora(h.fecha).toLowerCase() + '</span></div>';
      }).join('') + '</div></section>';
  }
  function ceder(aId) {
    var yo = C.miembro(quien()), lista = otrosDuenos(yo.id), elegido = aId || (lista[0] && lista[0].id);
    if (!lista.length) { C.aviso('Para ceder el rol de principal, primero invite a otro dueño.', { icono: 'info' }); return; }
    C.panel({
      titulo: 'Ceder el rol de principal',
      html: '<p class="medio">Quien es principal da o quita el rol de dueño, cierra el negocio y puede ceder este rol. Usted sigue siendo ' + e(rolTxt(yo)) + ', con los mismos permisos de hoy.</p>' +
        '<div class="campo"><span class="campo__rotulo" id="r-ceder">¿A quién se lo cede?</span><div class="opciones opciones-lista" role="radiogroup" aria-labelledby="r-ceder">' + lista.map(function (m) {
          return '<button type="button" class="opcion opcion-alta" role="radio" aria-checked="' + (m.id === elegido) + '" data-id="' + e(m.id) + '">' + C.ic('user') +
            '<span class="opcion__texto"><b>' + e(nombre(m)) + '</b><span>' + e(correo(m)) + '</span></span></button>';
        }).join('') + '</div><span class="campo__nota">Solo aparecen los dueños activos. Queda anotado con su nombre y la hora.</span></div>',
      pie: '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" id="ok-ceder">' + C.ic('key-round') + 'Ceder el rol</button>',
      alMontar: function (el) {
        var grupo = el.querySelector('[aria-labelledby="r-ceder"]');
        grupo.addEventListener('click', function (ev) {
          var b = ev.target.closest('[data-id]'); if (!b) return;
          elegido = b.dataset.id;
          grupo.querySelectorAll('[data-id]').forEach(function (k) { k.setAttribute('aria-checked', String(k === b)); });
        });
        el.querySelector('#ok-ceder').addEventListener('click', function () {
          var a = C.miembro(elegido);
          C.dosPasos({ texto: 'Para ceder el rol de principal a ' + nombre(a) + ', escriba el código que le enviamos a su correo.', boton: 'Ceder el rol', fn: function () {
            var antes = C.copia(C.E.principalHistoria || []);
            // Los dos cambian juntos: nunca hay un negocio sin principal ni con dos
            yo.principal = false; a.principal = true;
            (C.E.principalHistoria = C.E.principalHistoria || []).push({ fecha: C.ahora(), de: yo.id, a: a.id, quien: yo.id });
            C.guardar(); C.cerrarTodo(); C.resolver();
            C.aviso(nombre(a) + ' es ahora ' + articulo(a) + ' ' + rolTxt(a) + ' principal. Quedó anotado con su nombre y la hora.', { icono: 'key-round', boton: 'Deshacer', fn: function () {
              a.principal = false; yo.principal = true; C.E.principalHistoria = antes; C.guardar(); C.resolver(); } });
          } });
        });
      }
    });
  }

  /* ---------- Lo delicado pide un código que llega al correo ---------- */
  function correoOculto() { var c = (C.persona(C.E.sesion.persona).correo || ''), i = c.indexOf('@'); return i > 1 ? c.charAt(0) + '•••' + c.slice(i) : c; }
  C.dosPasos = function (o) {
    var el = C.dialogo(
      '<div class="dialogo__cuerpo"><span class="sello-ok sello-neutro">' + C.ic('mail', 'ic-28') + '</span>' +
      '<h2 tabindex="-1">Confirme que es usted</h2>' +
      '<p class="medio">' + e(o.texto || 'Para hacer esto, escriba el código de 6 números que le enviamos a su correo.') + ' Llegó a <b class="peso">' + e(correoOculto()) + '</b> y vence a los 10 minutos.</p>' +
      '<form id="form-dos" class="bloque" novalidate>' + C.cajasCodigo('dos-codigo') + '<div id="dos-msg" aria-live="polite"></div>' +
      '<div class="botones"><button type="button" class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" type="submit" style="flex:1">' + e(o.boton || 'Confirmar') + '</button></div></form>' +
      '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>En la maqueta sirve cualquier código de 6 números.</span></p></div>', 'dialogo-chico');
    var grupo = el.querySelector('#dos-codigo');
    var cod = C.manejarCodigo(grupo, function () { enviar(); });
    grupo.querySelector('input').focus();
    function enviar() {
      var v = cod.valor(), msg = el.querySelector('#dos-msg');
      if (v.length < 6) { msg.innerHTML = '<p class="campo__error" role="alert">' + C.ic('alert', 'ic-16') + '<span>Escriba los 6 números del código.</span></p>'; return; }
      if (v === '000000') { grupo.classList.add('mal'); msg.innerHTML = '<p class="campo__error" role="alert">' + C.ic('alert', 'ic-16') + '<span>El código no coincide. Revise el último correo que le llegó.</span></p>'; cod.limpiar(); return; }
      C.cerrar();
      o.fn();
    }
    el.querySelector('#form-dos').addEventListener('submit', function (ev) { ev.preventDefault(); enviar(); });
  };

  // Adónde se vuelve desde una pantalla del equipo: quien no lleva el equipo vuelve a Inicio
  function volverEquipo() { return C.rutaSinPermiso('equipo') ? ['inicio', 'Inicio'] : ['equipo', 'Su equipo']; }

  /* ---------- Su equipo ---------- */
  C.ruta('equipo', function () {
    var E = C.E, lista = E.equipo;
    var cuenta = {
      activas: lista.filter(function (m) { return m.situacion === 'activa' || m.situacion === 'suspendida'; }).length,
      invitaciones: lista.filter(function (m) { return m.situacion === 'pendiente'; }).length,
      baja: lista.filter(function (m) { return m.situacion === 'baja'; }).length
    };
    var dias = Math.round((C.ahora() - E.cuenta.revision) / 86400000), toca = dias > D.revisarAccesos * 30 - 7;
    var html = '<div class="pagina">' +
      C.encabezado({ titulo: 'Su equipo', bajada: 'Quién entra a ' + e(C.negocio().nombre) + ' y qué puede hacer. Cada persona entra con su propia cuenta.',
        acciones: '<a class="btn btn-2" href="#roles">' + C.ic('shield-check') + 'Roles y permisos</a>' +
          (veRegistro() ? '<a class="btn btn-2" href="#consultas">' + C.ic('eye') + 'Quién vio qué</a>' : '') +
          '<button class="btn btn-principal" data-accion="invitar">' + C.ic('user-plus') + 'Invitar<span class="solo-compu"> a una persona</span></button>' }) +
      (E.soporte.pedido && !E.soporte.acceso ? '<div class="aviso aviso-fila">' + C.ic('headset', 'ic-16') + '<span><b>Soporte de Coddvisor pide entrar</b> para revisar el caso ' + e(E.soporte.pedido.caso) + '. Usted decide si entra y por cuánto tiempo.</span><a class="btn btn-2" href="#soporte">Responder</a></div>' : '') +
      (toca ? '<div class="aviso info aviso-fila">' + C.ic('history', 'ic-16') + '<span><b>Le toca revisar quién entra.</b> Lo hace cada ' + D.revisarAccesos + ' meses, para que nadie que ya no trabaja con usted siga entrando. La última vez fue el ' + C.fecha(E.cuenta.revision) + '.</span><button class="btn btn-2" data-accion="revision-lista">Ya lo revisé</button></div>' : '') +
      avisoRafaga(false) +
      '<div class="chips chips-desliza" role="group" aria-label="Mostrar">' +
        [['activas', 'Activas', cuenta.activas], ['invitaciones', 'Invitaciones', cuenta.invitaciones], ['baja', 'De baja', cuenta.baja], ['todas', 'Todas', lista.length]].map(function (f) {
          return '<button class="chip" aria-pressed="' + (vista.filtro === f[0]) + '" data-accion="filtro-equipo" data-valor="' + f[0] + '">' + f[1] + '<span class="cuenta">' + f[2] + '</span></button>';
        }).join('') + '</div>' +
      '<div id="equipo-lista"></div></div>';
    C.pantalla({ titulo: 'Su equipo', activo: 'equipo', html: html });
    pintarLista();
  });

  function filtradas() {
    return C.E.equipo.filter(function (m) {
      if (vista.filtro === 'activas') return m.situacion === 'activa' || m.situacion === 'suspendida';
      if (vista.filtro === 'invitaciones') return m.situacion === 'pendiente';
      if (vista.filtro === 'baja') return m.situacion === 'baja';
      return true;
    });
  }
  function pintarLista() {
    var lista = filtradas(), caja = document.getElementById('equipo-lista');
    if (!lista.length) {
      caja.innerHTML = '<div class="tabla-caja">' + C.vacio({ icono: vista.filtro === 'invitaciones' ? 'mail' : 'users',
        titulo: vista.filtro === 'invitaciones' ? 'No hay invitaciones por aceptar' : 'Nadie por aquí',
        texto: 'Invite a quien le ayuda a vender o a llevar las cuentas. Cada persona ve solo lo que su rol permite.',
        boton: '<button class="btn btn-2" data-accion="invitar">' + C.ic('user-plus') + 'Invitar a una persona</button>' }) + '</div>';
      return;
    }
    caja.innerHTML = '<div class="tabla-caja lista-cel"><div class="tabla-scroll"><table class="tabla"><thead><tr>' +
      '<th>Persona</th><th>Rol</th><th class="col-ancha">Dónde</th><th>Estado</th><th class="col-ancha">Última vez</th><th class="angosta"><span class="oculto">Acciones</span></th></tr></thead><tbody>' +
      lista.map(function (m) {
        return '<tr class="clic" data-accion="abrir-persona" data-id="' + e(m.id) + '">' +
          '<td><div class="persona-celda">' + avatar(m) + '<div class="doble"><a class="fila-enlace" href="#persona-' + e(m.id) + '">' + e(m.situacion === 'pendiente' ? 'Invitación' : nombre(m)) + '</a><span>' + e(correo(m)) + '</span></div></div></td>' +
          '<td>' + e(C.nombreRol(m.rol, m.id)) + (m.principal ? '<span class="suave chico"> principal</span>' : '') + '</td>' +
          '<td class="col-ancha">' + e(sedesTexto(m)) + '</td>' +
          '<td class="celda-estado">' + C.estadoHTML(situacion(m)) + '</td>' +
          '<td class="col-ancha num">' + (m.ultimo && m.situacion === 'activa' ? C.diaHora(m.ultimo) : '<span class="suave">No aplica</span>') + '</td>' +
          '<td class="angosta"><button class="btn-ico" data-accion="menu-miembro" data-id="' + e(m.id) + '" aria-haspopup="menu" aria-label="Más acciones para ' + e(nombre(m)) + '">' + C.ic('ellipsis') + '</button></td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<div class="filas">' + lista.map(function (m) {
        return '<a class="fila-movil fila-persona" href="#persona-' + e(m.id) + '">' + avatar(m) +
          '<b class="fila-movil__titulo">' + e(m.situacion === 'pendiente' ? correo(m) : nombre(m)) + '</b>' +
          '<span class="fila-movil__meta suave chico">' + e(C.nombreRol(m.rol, m.id)) + ', ' + e(sedesTexto(m).toLowerCase()) + '</span>' +
          '<span class="fila-movil__estado">' + C.estadoHTML(situacion(m)) + '</span></a>';
      }).join('') + '</div></div>';
  }

  /* ---------- La ficha de una persona ---------- */
  C.ruta(/^persona-(.+)$/, function (id) {
    var m = C.miembro(id);
    if (!m) { C.ir('equipo'); return; }
    // La ficha de otra persona la ve quien lleva el equipo. Cada quien ve la suya
    if (m.id !== quien() && !C.cumple(D.permisosRutas.equipo.pide)) { C.pantallaSinPermiso(D.permisosRutas.equipo.pide, D.permisosRutas.equipo); return; }
    var r = C.rol(m.rol), p = persona(m), yo = m.id === quien();
    var puede = [], noPuede = [];
    D.permisos.forEach(function (g) { g.items.forEach(function (it) {
      var txt = it.segun && it.segun[m.rol], exp = it.explica && it.explica[m.rol];
      if (txt === 'No aplica') return;
      if (txt) puede.push({ t: it.t + ': ', dato: txt.charAt(0).toLowerCase() + txt.slice(1), explica: exp });
      else (C.puede(m.rol, it.id) ? puede : noPuede).push(it.t);
    }); });
    var cajas = D.cajas.filter(function (c) { return m.sedes === 'todas' || m.sedes.indexOf(c.sede) >= 0; });
    var vende = C.puede(m.rol, 'vender');
    var hoy = C.E.ventas.filter(function (v) { return v.vendedor === m.id && !v.anulada && C.diasHasta(v.fecha) === 0; });
    var mes = C.E.ventas.filter(function (v) { return v.vendedor === m.id && !v.anulada && C.diasHasta(v.fecha) > -30; });
    var hechos = [];
    C.E.ventas.forEach(function (v) { v.historial.forEach(function (h) { if (h.quien === m.id) hechos.push({ fecha: h.fecha, t: h.texto + ', ' + v.id, ruta: 'venta-' + v.id }); }); });
    C.E.compras.forEach(function (c) { c.historial.forEach(function (h) { if (h.quien === m.id) hechos.push({ fecha: h.fecha, t: h.texto + ', compra a ' + C.proveedor(c.prov).nombre, ruta: 'compra-' + c.id }); }); });
    hechos.sort(function (a, b) { return b.fecha - a.fecha; });

    var acciones = m.situacion === 'pendiente'
      ? '<button class="btn btn-2" data-accion="reenviar-invitacion" data-id="' + e(m.id) + '">' + C.ic('send') + 'Reenviar</button>'
      : m.situacion === 'baja' ? '<button class="btn btn-2" data-accion="volver-invitar" data-id="' + e(m.id) + '">' + C.ic('user-plus') + 'Volver a invitar</button>'
      : '<button class="btn btn-2" data-accion="cambiar-rol" data-id="' + e(m.id) + '">' + C.ic('shield-check') + 'Cambiar rol o sedes</button>';
    var html = '<div class="pagina">' +
      C.encabezado({ volver: volverEquipo(), tituloHTML: e(m.situacion === 'pendiente' ? 'Invitación por aceptar' : nombre(m)) + (yo ? ' <span class="suave">(usted)</span>' : ''),
        acciones: acciones + '<button class="btn-ico btn-mas" data-accion="menu-miembro" data-id="' + e(m.id) + '" aria-haspopup="menu" aria-label="Más acciones">' + C.ic('ellipsis') + '</button>',
        bajada: C.estadoHTML(situacion(m)) + '<br>' + (m.situacion !== 'pendiente' ? e(correo(m)) + (m.desde ? '. Trabaja con usted desde el ' + C.fecha(m.desde) + '.' : '') : 'Se la mandamos a ' + e(correo(m)) + '. Le llegó un enlace que sirve una sola vez y debe entrar con este mismo correo para aceptar.') }) +
      '<div class="dos-col dos-col-par">' +
      '<div class="bloque">' +
        '<section class="tarjeta bloque"><div class="rol-cab"><span class="tarea__ico">' + C.ic(r.icono || 'user') + '</span><div><span class="rotulo">Rol</span><h2>' + e(C.nombreRol(m.rol, m.id)) + (m.principal ? ', principal' : '') + '</h2></div></div>' +
          '<p class="medio">' + e(r.texto) + '</p>' +
          '<dl class="resumen-filas resumen-izq"><dt>Dónde</dt><dd>' + e(sedesTexto(m)) + '</dd><dt>Al entrar</dt><dd>' + e(r.segundoPaso || 'Entra con su cuenta') + '</dd></dl>' +
          '<details class="desplegable"><summary>' + C.ic('list', 'ic-16') + 'Qué puede y qué no puede hacer' + C.ic('chevron-down', 'ic-16 chev') + '</summary>' +
            '<ul class="permisos-lista">' + puede.map(function (t) { return '<li class="si">' + C.ic('check', 'ic-16') + (typeof t === 'string' ? e(t) : '<span>' + e(t.t) + (t.explica ? C.datoExplica(t.dato, t.explica) : e(t.dato)) + '</span>') + '</li>'; }).join('') +
            noPuede.map(function (t) { return '<li class="no">' + C.ic('x', 'ic-16') + e(t) + '</li>'; }).join('') + '</ul></details>' +
        '</section>' + principalHTML(m) +
        (vende && m.situacion !== 'pendiente' ? '<section class="tarjeta bloque"><h2>Sus ventas</h2><div class="cifras cifras-dentro">' +
          '<div class="cifra"><span class="rotulo">Hoy</span><b>' + C.soles(hoy.reduce(function (a, v) { return a + C.totalVenta(v); }, 0)) + '</b><span class="suave chico">' + C.cuenta(hoy.length, 'venta', 'ventas') + '</span></div>' +
          '<div class="cifra"><span class="rotulo">Últimos 30 días</span><b>' + C.soles(mes.reduce(function (a, v) { return a + C.totalVenta(v); }, 0)) + '</b><span class="suave chico">' + C.cuenta(mes.length, 'venta', 'ventas') + '</span></div></div>' +
          '<a class="enlace chico" href="#ventas" data-accion="ver-ventas-de" data-id="' + e(m.id) + '">Ver sus ventas</a></section>' : '') +
        (hechos.length ? '<section class="tarjeta bloque"><h2>Lo último que hizo</h2><ul class="hechos">' + hechos.slice(0, 5).map(function (h) {
          return '<li><span class="num suave chico">' + C.diaHora(h.fecha) + '</span><a href="#' + e(h.ruta) + '">' + e(h.t) + '</a></li>'; }).join('') + '</ul></section>' : '') +
      '</div>' +
      '<div class="bloque">' +
        // Sin PIN para vender ni para autorizar (EX-27), la caja no usa el PIN y la sección no sale
        (vende && m.situacion === 'activa' && (C.conPin('vende') || C.conPin('autoriza')) ? '<section class="tarjeta bloque"><h2>PIN de caja</h2>' +
          // Si la tienda no pide el PIN para cambiar quién vende (EX-27), el PIN sirve para autorizar: no promete el turno
          '<p class="medio chico">Con su PIN de 6 números ' + (C.conPin('vende') ? 'cambia de turno' : 'autoriza lo que le toca') + ' en la caja, también sin internet. Coddvisor no lo muestra a nadie: si lo olvida, crea otro con internet.</p>' +
          '<div class="lista-simple">' + cajas.map(function (c) {
            var est = (m.pin || {})[c.id];
            var t = est === 'listo' ? { t: 'Listo', tono: 'ok', ic: 'circle-check' } : est === 'bloqueado' ? { t: 'Bloqueado: falló 5 veces', tono: 'error', ic: 'lock' } : { t: 'Todavía no lo crea', tono: 'neutro', ic: 'clock' };
            return '<div class="fila-ajuste"><span><b>' + e(c.nombre) + '</b><span class="suave chico">' + e(c.aparato) + '</span></span>' + C.estadoHTML(t) +
              (est === 'bloqueado' ? '<button class="btn btn-2" data-accion="desbloquear-pin" data-id="' + e(m.id) + '" data-caja="' + c.id + '">' + C.ic('key-round') + 'Desbloquear</button>' : '') + '</div>';
          }).join('') + '</div></section>' : '') +
        (m.situacion !== 'pendiente' && m.situacion !== 'baja' ? '<section class="tarjeta bloque"><h2>Dónde tiene abierta su sesión</h2>' +
          ((m.aparatos || []).length ? '<div class="lista-simple">' + m.aparatos.map(function (a) {
            return '<div class="fila-ajuste"><span class="tarea__ico">' + C.ic(/elular/.test(a.nombre) ? 'smartphone' : 'monitor') + '</span><span><b>' + e(a.nombre) + '</b><span class="suave chico">' + C.diaHora(a.ultimo) + '</span></span></div>';
          }).join('') + '</div>' + (yo ? '' : '<button class="btn btn-2" data-accion="cerrar-sesiones" data-id="' + e(m.id) + '">' + C.ic('log-out') + 'Cerrar todas sus sesiones</button>')
          : '<p class="medio chico">No tiene sesiones abiertas.</p>') +
          '<p class="campo__nota">' + e(C.rol(m.rol).sesion || D.sesionComun) + '</p></section>' : '') +
        delicadosHTML(m, vende) +
        (m.situacion === 'baja' ? '<section class="tarjeta bloque"><h2>Su historia queda</h2><p class="medio chico">Ya no entra a su negocio. Sus ventas y lo que hizo siguen firmados con su nombre, para que sepa siempre quién hizo qué.</p></section>' : '') +
      '</div></div></div>';
    C.pantalla({ titulo: nombre(m), activo: 'equipo', html: html });
  });

  /* ---------- Invitar y cambiar el rol ---------- */
  function formRol(o) {
    var rolActual = o.rol || D.rolSugerido, sedes = o.sedes === 'todas' ? D.sedes.map(function (s) { return s.id; }) : (o.sedes || [C.E.sesion.sede]).slice();
    return {
      html: (o.conCorreo ? '<div class="campo"><label for="inv-correo">Correo de la persona</label><div class="control-ico">' + C.ic('mail') +
          '<input class="control" id="inv-correo" type="email" inputmode="email" autocomplete="off" data-foco placeholder="nombre@correo.com" value="' + e(o.correo || '') + '"></div>' +
          '<span class="campo__nota">Le llega un enlace que sirve una sola vez y vence en ' + D.invitacionDias + ' días. Para aceptar, entra con este mismo correo. Si todavía no usa Coddvisor, crea su cuenta con él.</span><div id="inv-correo-error"></div></div>' : '') +
        '<div class="campo"><span class="campo__rotulo" id="r-rol">¿Qué rol le da?</span><div class="opciones opciones-lista" role="radiogroup" aria-labelledby="r-rol">' +
          C.roles().filter(function (r) { return r.estado !== 'eliminado'; }).map(function (r) {
            return '<button type="button" class="opcion opcion-alta" role="radio" aria-checked="' + (r.id === rolActual) + '" data-rol="' + e(r.id) + '">' + C.ic(r.icono || 'user') +
              '<span class="opcion__texto"><b>' + e(r.nombre) + '</b><span>' + e(r.texto) + '</span></span></button>';
          }).join('') + '</div><a class="enlace chico" href="#roles">Ver qué puede hacer cada rol</a></div>' +
        '<div class="campo" id="campo-sedes"><span class="campo__rotulo" id="r-sedes">¿En qué sedes trabaja?</span><div class="chips" role="group" aria-labelledby="r-sedes">' +
          D.sedes.map(function (s) { return '<button type="button" class="chip" aria-pressed="' + (sedes.indexOf(s.id) >= 0) + '" data-sede="' + s.id + '">' + C.ic('store', 'ic-16') + 'Sede ' + e(s.nombre) + '</button>'; }).join('') +
          '</div><span class="campo__nota">Vende y abre caja solo en estas sedes.</span><div id="inv-sedes-error"></div></div>' +
        '<p class="medio chico" id="nota-todo">Ve todo el negocio, en todas las sedes.</p>' +
        '<div id="aviso-dueno"></div>',
      montar: function (el, est) {
        est.rol = rolActual; est.sedes = sedes;
        function pintar() {
          var r = C.rol(est.rol);
          el.querySelectorAll('[data-rol]').forEach(function (b) { b.setAttribute('aria-checked', String(b.dataset.rol === est.rol)); });
          el.querySelector('#campo-sedes').hidden = r.ambito !== 'sedes';
          el.querySelector('#nota-todo').hidden = r.ambito === 'sedes';
          el.querySelector('#aviso-dueno').innerHTML = r.aviso ? '<p class="aviso">' + C.ic('alert', 'ic-16') + '<span>' + e(r.aviso) + '</span></p>' : '';
        }
        el.querySelector('[aria-labelledby="r-rol"]').addEventListener('click', function (ev) { var b = ev.target.closest('[data-rol]'); if (b) { est.rol = b.dataset.rol; pintar(); } });
        el.querySelector('[aria-labelledby="r-sedes"]').addEventListener('click', function (ev) {
          var b = ev.target.closest('[data-sede]'); if (!b) return;
          var i = est.sedes.indexOf(b.dataset.sede);
          if (i >= 0) est.sedes.splice(i, 1); else est.sedes.push(b.dataset.sede);
          b.setAttribute('aria-pressed', String(i < 0));
        });
        pintar();
      }
    };
  }

  C.invitar = function (pre) {
    pre = pre || {};
    var f = formRol({ conCorreo: true, rol: pre.rol, correo: pre.correo }), est = {};
    C.panel({
      titulo: 'Invitar a una persona',
      html: f.html,
      pie: '<button class="btn btn-principal" id="ok-invitar">' + C.ic('send') + 'Enviar la invitación</button>',
      alMontar: function (el) {
        f.montar(el, est);
        el.querySelector('#ok-invitar').addEventListener('click', function () {
          var inp = el.querySelector('#inv-correo'), c = inp.value.trim().toLowerCase(), err = '';
          var ya = C.E.equipo.find(function (m) { return correo(m).toLowerCase() === c && m.situacion !== 'baja'; });
          if (!c) err = 'Escriba el correo de la persona.';
          else if (!C.correoValido(c)) err = 'Ese correo no está completo. Revise que tenga una @ y lo que va después.';
          else if (ya && ya.situacion === 'pendiente') err = 'Ya invitó a ese correo. Puede reenviar la invitación desde la lista.';
          else if (ya) err = 'Esa persona ya es parte de su equipo. Para cambiar lo que hace, cambie su rol.';
          inp.setAttribute('aria-invalid', String(!!err));
          el.querySelector('#inv-correo-error').innerHTML = err ? '<p class="campo__error" role="alert">' + C.ic('alert', 'ic-16') + '<span>' + e(err) + '</span></p>' : '';
          var errSedes = C.rol(est.rol).ambito === 'sedes' && !est.sedes.length;
          el.querySelector('#inv-sedes-error').innerHTML = errSedes ? '<p class="campo__error" role="alert">' + C.ic('alert', 'ic-16') + '<span>Elija al menos una sede.</span></p>' : '';
          if (err) { inp.focus(); return; }
          if (errSedes) return;
          if (C.rol(est.rol).soloPrincipal && !C.soyPrincipal()) {
            el.querySelector('#aviso-dueno').innerHTML = '<p class="aviso error" role="alert">' + C.ic('lock', 'ic-16') + '<span>' + e(soloElPrincipal('puede sumar a otro dueño')) + '</span></p>';
            return;
          }
          C.dosPasos({ texto: 'Para invitar a alguien a su negocio, escriba el código de 6 números que le enviamos a su correo.', boton: 'Enviar la invitación', fn: function () {
            var m = { id: 'inv-' + Date.now(), correo: c, rol: est.rol, sedes: C.rol(est.rol).ambito === 'sedes' ? est.sedes.slice() : 'todas', situacion: 'pendiente', invitado: C.ahora(), vence: C.ahora() + D.invitacionDias * 86400000 };
            C.E.equipo.push(m); C.guardar(); C.cerrarTodo();
            vista.filtro = 'invitaciones';
            if (C.actual() === 'equipo') C.resolver(); else C.ir('equipo');
            // La respuesta es la misma tenga o no cuenta esa persona: así nadie averigua quién usa Coddvisor
            C.aviso('Invitación enviada a ' + c + '. Vence el ' + C.fecha(m.vence) + '.', { icono: 'send', boton: 'Deshacer', fn: function () {
              C.E.equipo.splice(C.E.equipo.indexOf(m), 1); C.guardar(); C.resolver(); } });
          } });
        });
      }
    });
  };

  function cambiarRol(m) {
    var f = formRol({ rol: m.rol, sedes: m.sedes }), est = {};
    C.panel({
      titulo: 'Rol de ' + nombre(m),
      html: f.html + '<div id="rol-error"></div>',
      pie: '<button class="btn btn-principal" id="ok-rol">' + C.ic('check') + 'Guardar el cambio</button>',
      alMontar: function (el) {
        f.montar(el, est);
        el.querySelector('#ok-rol').addEventListener('click', function () {
          var err = '', cambia = est.rol !== m.rol;
          if (cambia && m.principal) err = m.id === quien() ? 'Primero ceda el rol de principal a otro dueño. Su negocio siempre tiene uno.' : 'Primero ' + nombre(m) + ' tiene que ceder el rol de principal a otro dueño.';
          else if (cambia && (C.rol(m.rol).soloPrincipal || C.rol(est.rol).soloPrincipal) && !C.soyPrincipal()) err = soloElPrincipal('da o quita el rol de dueño');
          else if (C.rol(m.rol).imprescindible && !C.rol(est.rol).imprescindible && duenosActivos() <= 1) err = 'Su negocio siempre tiene al menos un dueño. Antes, dé el rol de dueño a otra persona.';
          else if (C.rol(est.rol).ambito === 'sedes' && !est.sedes.length) err = 'Elija al menos una sede.';
          el.querySelector('#rol-error').innerHTML = err ? '<p class="aviso error" role="alert">' + C.ic('alert', 'ic-16') + '<span>' + e(err) + '</span></p>' : '';
          if (err) return;
          C.dosPasos({ texto: 'Para cambiar lo que puede hacer una persona, escriba el código que le enviamos a su correo.', boton: 'Guardar el cambio', fn: function () {
            var antes = { rol: m.rol, sedes: m.sedes };
            m.rol = est.rol; m.sedes = C.rol(est.rol).ambito === 'sedes' ? est.sedes.slice() : 'todas';
            C.guardar(); C.cerrarTodo(); C.resolver();
            C.aviso(nombre(m) + ' ahora es ' + C.nombreRol(m.rol, m.id).toLowerCase() + '. Lo ve la próxima vez que toque algo.', { boton: 'Deshacer', fn: function () { m.rol = antes.rol; m.sedes = antes.sedes; C.guardar(); C.resolver(); } });
          } });
        });
      }
    });
  }

  function darDeBaja(m) {
    var el = C.dialogo('<div class="dialogo__cuerpo"><h2 tabindex="-1">¿Dar de baja a ' + e(nombre(m)) + '?</h2>' +
      '<p class="medio">Deja de entrar a ' + e(C.negocio().nombre) + ' desde ahora, en todos sus aparatos. Sus ventas y lo que hizo siguen firmados con su nombre.</p>' +
      '<p class="medio chico">Si solo se va unos días, mejor suspenda su acceso: lo reactiva con un toque.</p>' +
      '<div class="botones"><button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-2 btn-peligro" id="ok-baja" style="flex:1">' + C.ic('user-x') + 'Dar de baja</button></div></div>', 'dialogo-chico');
    el.querySelector('h2').focus();
    el.querySelector('#ok-baja').addEventListener('click', function () {
      C.cerrar();
      C.dosPasos({ texto: 'Para dar de baja a una persona, escriba el código que le enviamos a su correo.', boton: 'Dar de baja', fn: function () {
        var antes = C.copia(m);
        m.situacion = 'baja'; m.baja = C.ahora(); m.aparatos = [];
        C.guardar(); C.resolver();
        C.aviso(nombre(m) + ' ya no entra a su negocio.', { icono: 'user-x', boton: 'Deshacer', fn: function () { Object.assign(m, antes); C.guardar(); C.resolver(); } });
      } });
    });
  }

  Object.assign(C.acciones, {
    'invitar': function () { C.invitar(); },
    'filtro-equipo': function (el) { vista.filtro = el.dataset.valor; C.resolver(); },
    'abrir-persona': function (el, ev) { if (ev.target.closest('a, button')) return; C.ir('persona-' + el.dataset.id); },
    'cambiar-rol': function (el) { cambiarRol(C.miembro(el.dataset.id)); },
    'ceder-principal': function (el) { ceder(el.dataset.id); },
    'revision-lista': function () { C.E.cuenta.revision = C.ahora(); C.guardar(); C.resolver(); C.aviso('Listo. Se lo recordamos en ' + D.revisarAccesos + ' meses.'); },
    'desbloquear-pin': function (el) {
      var m = C.miembro(el.dataset.id), caja = el.dataset.caja;
      C.dosPasos({ texto: 'Para desbloquear el PIN de ' + nombre(m) + ', escriba el código que le enviamos a su correo.', boton: 'Desbloquear', fn: function () {
        m.pin[caja] = 'listo'; C.guardar(); C.resolver();
        C.aviso('Listo. ' + persona(m).corto + ' puede volver a usar su PIN en la ' + D.cajas.find(function (c) { return c.id === caja; }).nombre.toLowerCase() + '.', { icono: 'key-round' });
      } });
    },
    'cerrar-sesiones': function (el) {
      var m = C.miembro(el.dataset.id), antes = m.aparatos;
      m.aparatos = []; C.guardar(); C.resolver();
      C.aviso('Cerramos sus sesiones. Para volver a entrar, ' + persona(m).corto + ' escribe de nuevo su contraseña.', { icono: 'log-out', boton: 'Deshacer', fn: function () { m.aparatos = antes; C.guardar(); C.resolver(); } });
    },
    'reenviar-invitacion': function (el) {
      var m = C.miembro(el.dataset.id);
      m.invitado = C.ahora(); m.vence = C.ahora() + D.invitacionDias * 86400000; C.guardar(); C.resolver();
      C.aviso('Le enviamos otra invitación a ' + correo(m) + '. La anterior ya no sirve.', { icono: 'send' });
    },
    'volver-invitar': function (el) { var m = C.miembro(el.dataset.id); C.invitar({ rol: m.rol, correo: correo(m) }); },
    'ver-ventas-de': function (el) { Object.assign(C.E.filtros.ventas, { guardado: 'todas', vendedor: el.dataset.id, q: '', estado: 'todos', medio: 'todos', pagina: 1 }); C.guardar(); C.ir('ventas'); },
    'menu-miembro': function (el) {
      var m = C.miembro(el.dataset.id), items = [{ titulo: m.situacion === 'pendiente' ? correo(m) : nombre(m) }], yo = m.id === quien();
      if (!el.closest('.enc')) items.push({ t: 'Ver su ficha', icono: 'user', fn: function () { C.ir('persona-' + m.id); } });
      if (m.situacion === 'pendiente') {
        items.push({ t: 'Reenviar el correo', icono: 'send', accion: 'reenviar-invitacion', fn: function () { C.acciones['reenviar-invitacion']({ dataset: { id: m.id } }); } });
        items.push({ t: 'Copiar el enlace para enviarlo por WhatsApp', icono: 'link', accion: 'invitar', fn: function () { C.aviso('Enlace copiado. Solo sirve si la persona entra con ' + correo(m) + '.', { icono: 'link' }); } });
        items.push('-', { t: 'Cancelar la invitación', icono: 'x', accion: 'invitar', fn: function () {
          var i = C.E.equipo.indexOf(m); C.E.equipo.splice(i, 1); C.guardar();
          if (C.actual() !== 'equipo') C.ir('equipo'); else C.resolver();
          C.aviso('Cancelamos la invitación. El enlace ya no sirve.', { boton: 'Deshacer', fn: function () { C.E.equipo.splice(i, 0, m); C.guardar(); C.resolver(); } });
        } });
      } else if (m.situacion === 'baja') {
        items.push({ t: 'Volver a invitar', icono: 'user-plus', accion: 'invitar', fn: function () { C.invitar({ rol: m.rol, correo: correo(m) }); } });
      } else {
        items.push({ t: 'Cambiar rol o sedes', icono: 'shield-check', accion: 'cambiar-rol', fn: function () { cambiarRol(m); } });
        if (C.soyPrincipal() && C.rol(m.rol).soloPrincipal && m.situacion === 'activa') {
          if (m.principal && otrosDuenos(m.id).length) items.push({ t: 'Ceder el rol de principal', icono: 'key-round', fn: function () { ceder(); } });
          else if (!m.principal) items.push({ t: 'Cederle el rol de principal', icono: 'key-round', fn: function () { ceder(m.id); } });
        }
        // Un dueño solo lo quita el principal, y al principal no lo quita nadie (RF-NEG-04)
        var guarda = function (fn) { return function () { var msg = bloqueoDueno(m); if (msg) { C.aviso(msg, { icono: 'lock' }); return; } fn(); }; };
        if (!yo) {
          items.push(m.situacion === 'suspendida'
            ? { t: 'Reactivar el acceso', icono: 'circle-check', accion: 'cambiar-rol', fn: guarda(function () { m.situacion = 'activa'; C.guardar(); C.resolver(); C.aviso(nombre(m) + ' puede volver a entrar.'); }) }
            : { t: 'Suspender el acceso', icono: 'ban', accion: 'cambiar-rol', fn: guarda(function () {
                C.dosPasos({ texto: 'Para suspender el acceso de una persona, escriba el código que le enviamos a su correo.', boton: 'Suspender', fn: function () {
                  m.situacion = 'suspendida'; C.guardar(); C.resolver();
                  C.aviso(nombre(m) + ' no entra hasta que usted lo reactive.', { icono: 'ban', boton: 'Deshacer', fn: function () { m.situacion = 'activa'; C.guardar(); C.resolver(); } });
                } });
              }) });
          items.push('-', { t: 'Dar de baja', icono: 'user-x', accion: 'cambiar-rol', fn: guarda(function () { darDeBaja(m); }) });
        }
      }
      C.menu(el, items, 'der');
    }
  });

  /* ---------- Roles y permisos ---------- */
  C.ruta('roles', function () {
    var roles = C.roles().filter(function (r) { return r.estado !== 'eliminado'; });
    var cuantos = function (r) { return C.E.equipo.filter(function (m) { return m.rol === r.id && m.situacion !== 'baja'; }).length; };
    // Crear un rol y cambiar uno propio salen solo si el plan trae los roles a medida (D.funcionRoles)
    var aMedida = C.tieneFuncion(D.funcionRoles);
    var html = '<div class="pagina">' +
      C.encabezado({ titulo: 'Roles y permisos',
        bajada: 'Cada tienda nace con estos cuatro roles. Lo marcado con ' + C.ic('shield-check', 'ic-16 en-linea') + ' pide un código que llega a su correo. Pase el cursor por un texto, o tóquelo, para ver qué significa.',
        acciones: aMedida ? '<button class="btn btn-2" data-accion="crear-rol">' + C.ic('plus') + 'Crear un rol</button>' : '' }) +
      '<div class="roles-tarjetas">' + roles.map(function (r) {
        return '<section class="tarjeta rol-tarjeta"><div class="rol-cab"><span class="tarea__ico">' + C.ic(r.icono || 'user') + '</span><div><h2>' + e(r.nombre) + '</h2><span class="suave chico">' + C.cuenta(cuantos(r), 'persona', 'personas') + (r.propio ? ', hecho a medida' : '') + '</span></div></div>' +
          '<p class="medio chico">' + e(r.texto) + '</p>' +
          (r.propio && aMedida ? '<button class="enlace chico" data-accion="editar-rol" data-id="' + e(r.id) + '">Cambiar este rol</button>' : '') + '</section>';
      }).join('') + '</div>' +
      '<div class="tabla-caja"><div class="tabla-scroll"><table class="tabla tabla-permisos"><thead><tr><th>Qué puede hacer</th>' +
        roles.map(function (r) { return '<th class="cen">' + e(r.nombre) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        D.permisos.map(function (g) {
          return '<tr class="grupo"><th colspan="' + (roles.length + 1) + '" scope="colgroup"><span class="b7-grupo">' + e(g.grupo) + '</span></th></tr>' + g.items.map(function (it) {
            // El nombre del permiso también se explica: «que» dice qué significa. Los de las olas 2 a 4 y de RNF-PRI-05 son propuesta
            return '<tr><td>' + (it.que ? C.datoExplica(it.t, it.que) : e(it.t)) + (it.grave ? ' ' + C.ic('shield-check', 'ic-16 en-linea') + '<span class="oculto">, pide un código al correo</span>' : '') +
              (it.propuesto ? ' <span class="etiqueta">Propuesta</span>' : '') + '</td>' +
              roles.map(function (r) {
                var txt = it.segun && it.segun[r.id], exp = it.explica && it.explica[r.id], si = C.puede(r.id, it.id);
                return '<td class="cen">' + (txt ? (exp ? C.datoExplica(txt, exp, 'chico medio') : '<span class="chico medio">' + e(txt) + '</span>') : si ? '<span class="marca-si">' + C.ic('check', 'ic-16') + '<span class="oculto">Sí</span></span>' : '<span class="marca-no" aria-hidden="true">–</span><span class="oculto">No</span>') + '</td>';
              }).join('') + '</tr>';
          }).join('');
        }).join('') + '</tbody></table></div></div>' +
      (veRegistro() ? '<a class="enlace chico" href="#consultas">' + C.ic('eye', 'ic-16') + 'Ver quién abrió ' + e(nombrados('plural')) + '</a>' : '') +
      '<section class="tarjeta bloque"><h2>Roles que pone Coddvisor</h2><p class="medio chico">Usted no los da ni los quita. Los mostramos para que sepa quién más puede tocar su negocio.</p>' +
        '<div class="lista-simple">' + D.rolesSistema.map(function (r) { return '<div class="fila-ajuste"><span><b>' + e(r.nombre) + '</b><span class="suave chico">' + e(r.texto) + '</span></span></div>'; }).join('') +
        '</div><a class="enlace chico" href="#soporte">Ver quién de soporte entró y cuándo</a></section>' +
      '</div>';
    C.pantalla({ titulo: 'Roles y permisos', activo: 'roles', html: html });
  });

  function panelRol(r) {
    var nuevo = !r, est = { nombre: r ? r.nombre : '', base: D.rolSugerido, permisos: r ? r.permisos.slice() : C.rol(D.rolSugerido).permisos.slice(), ambito: r ? r.ambito : 'sedes' };
    function lista() {
      return D.permisos.map(function (g) {
        return '<fieldset class="grupo-permisos"><legend class="rotulo">' + e(g.grupo) + '</legend>' + g.items.map(function (it) {
          return '<label class="fila-casilla' + (it.soloDueno ? ' apagada' : '') + '"><input type="checkbox" data-permiso="' + it.id + '"' + (est.permisos.indexOf(it.id) >= 0 ? ' checked' : '') + (it.soloDueno ? ' disabled' : '') + '><span>' + e(it.t) + (it.soloDueno ? '<span class="suave chico"> Solo el dueño</span>' : '') + '</span></label>';
        }).join('') + '</fieldset>';
      }).join('');
    }
    C.panel({
      titulo: nuevo ? 'Crear un rol' : 'Cambiar el rol ' + r.nombre,
      html: '<div class="campo"><label for="rol-nombre">Nombre del rol</label><input class="control" id="rol-nombre" maxlength="40" data-foco placeholder="Por ejemplo: Almacenero" value="' + e(est.nombre) + '"><div id="rol-nombre-error"></div></div>' +
        (nuevo ? '<div class="campo"><span class="campo__rotulo" id="r-base">Empieza igual que</span><div class="segmento segmento-ancho" role="radiogroup" aria-labelledby="r-base">' +
          D.roles.filter(function (x) { return x.copiable; }).map(function (x) { return '<button type="button" role="radio" aria-checked="' + (x.id === est.base) + '" data-base="' + e(x.id) + '">' + e(x.nombre) + '</button>'; }).join('') + '</div></div>' : '') +
        '<div class="campo"><span class="campo__rotulo" id="r-ambito">¿Dónde trabaja?</span><div class="segmento segmento-ancho" role="radiogroup" aria-labelledby="r-ambito">' +
          '<button type="button" role="radio" aria-checked="' + (est.ambito === 'sedes') + '" data-ambito="sedes">En algunas sedes</button><button type="button" role="radio" aria-checked="' + (est.ambito === 'negocio') + '" data-ambito="negocio">En todo el negocio</button></div></div>' +
        '<div class="campo"><span class="campo__rotulo">Qué puede hacer</span><div id="rol-permisos" class="bloque">' + lista() + '</div></div>' +
        '<p class="campo__nota">Invitar, dar roles y cambiar dónde le pagan quedan solo para el dueño. Así nadie se da más permisos de los que usted le dio.</p>',
      pie: (!nuevo && !C.E.equipo.some(function (m) { return m.rol === r.id && m.situacion !== 'baja'; }) ? '<button class="btn btn-2" id="borrar-rol">Quitar el rol</button>' : '') +
        '<button class="btn btn-principal" id="ok-crear-rol">' + C.ic('check') + (nuevo ? 'Crear el rol' : 'Guardar el cambio') + '</button>',
      alMontar: function (el) {
        el.addEventListener('click', function (ev) {
          var b = ev.target.closest('[data-base]');
          if (b) { est.base = b.dataset.base; est.permisos = C.rol(est.base).permisos.slice(); est.ambito = C.rol(est.base).ambito;
            el.querySelectorAll('[data-base]').forEach(function (x) { x.setAttribute('aria-checked', String(x === b)); });
            el.querySelectorAll('[data-ambito]').forEach(function (x) { x.setAttribute('aria-checked', String(x.dataset.ambito === est.ambito)); });
            el.querySelector('#rol-permisos').innerHTML = lista(); }
          var a = ev.target.closest('[data-ambito]');
          if (a) { est.ambito = a.dataset.ambito; el.querySelectorAll('[data-ambito]').forEach(function (x) { x.setAttribute('aria-checked', String(x === a)); }); }
        });
        var borrar = el.querySelector('#borrar-rol');
        if (borrar) borrar.addEventListener('click', function () { r.estado = 'eliminado'; C.guardar(); C.cerrarTodo(); C.resolver(); C.aviso('Quitamos el rol ' + r.nombre + '.', { boton: 'Deshacer', fn: function () { delete r.estado; C.guardar(); C.resolver(); } }); });
        el.querySelector('#ok-crear-rol').addEventListener('click', function () {
          var n = el.querySelector('#rol-nombre').value.trim();
          var choca = C.roles().some(function (x) { return x !== r && x.estado !== 'eliminado' && C.norm(x.nombre) === C.norm(n); });
          var err = !n ? 'Póngale un nombre al rol.' : choca ? 'Ya tiene un rol con ese nombre.' : '';
          el.querySelector('#rol-nombre-error').innerHTML = err ? '<p class="campo__error" role="alert">' + C.ic('alert', 'ic-16') + '<span>' + e(err) + '</span></p>' : '';
          if (err) { el.querySelector('#rol-nombre').focus(); return; }
          var permisos = Array.prototype.map.call(el.querySelectorAll('[data-permiso]:checked'), function (x) { return x.dataset.permiso; });
          var nombres = []; D.permisos.forEach(function (g) { g.items.forEach(function (it) { if (permisos.indexOf(it.id) >= 0) nombres.push(it.t.toLowerCase()); }); });
          var texto = permisos.length ? 'Puede ' + (nombres.length > 1 ? nombres.slice(0, -1).join(', ') + ' y ' + nombres[nombres.length - 1] : nombres[0]) + '.' : 'Todavía no puede hacer nada.';
          var datos = { nombre: n, permisos: permisos, ambito: est.ambito, texto: texto, icono: 'user', propio: true,
            segundoPaso: 'Entra con su cuenta' };
          if (nuevo) C.E.rolesPropios.push(Object.assign({ id: 'propio-' + (C.E.rolesPropios.length + 1) }, datos));
          else Object.assign(r, datos);
          C.guardar(); C.cerrarTodo(); C.resolver();
          C.aviso(nuevo ? 'Creó el rol ' + n + '. Ya puede darlo al invitar a alguien.' : 'Guardamos el rol ' + n + '.');
        });
      }
    });
  }
  /* Armar un rol propio y cambiarlo es una función del plan (D.funcionRoles). Sin ella no se ofrece ni se
     menciona: los planes se comparan solo en Ajustes, «Su plan» (cambio del 8-dic-2026). Los roles a medida
     que ya tenía son datos: siguen a la vista y siguen funcionando, sin el botón para cambiarlos. */
  D.funcionRoles = 'roles-medida';
  C.acciones['crear-rol'] = function () { if (C.tieneFuncion(D.funcionRoles)) panelRol(null); };
  C.acciones['editar-rol'] = function (el) { if (C.tieneFuncion(D.funcionRoles)) panelRol(C.rol(el.dataset.id)); };

  /* ---------- Quién vio qué: los datos sensibles (RNF-PRI-05, ola 1) ----------
     La deuda y el adelanto de un cliente y la comisión de un vendedor son datos
     sensibles. Los ve solo quien tiene el permiso, y cada vez que alguien los
     abre queda anotado quién, qué y cuándo. El registro solo se anexa: nadie lo
     cambia ni lo borra. Lo ve quien tiene el permiso de «consultas.permiso».
     Las otras pantallas preguntan con C.veSensible(que), avisan con
     C.anotarConsulta(que, de, donde) y ponen el botón de C.quienVioHTML(que, de). */
  Object.assign(window.MAQUETA, {
    // Lo que se trata como dato sensible. «permiso»: quién lo ve. «de»: de quién es el dato.
    // «uno», «todos» y «varias»: cómo se dice en el registro; {n} es el nombre o la cantidad.
    // «ruta»: la pantalla de la función que produce el dato. Si el plan no la trae, el dato no se nombra ni se
    // ofrece (cambio del 8-dic-2026); lo que ya quedó anotado sigue en el registro. Sin «ruta», viene siempre.
    // «una», «las» y «deQuien»: cómo se nombra en las frases del registro («una deuda, un adelanto o una comisión»)
    datosSensibles: [
      { id: 'deuda', plural: 'Deudas', icono: 'hand-coins', permiso: 'ver-deudas', de: 'cliente',
        una: 'una deuda', las: 'las deudas', deQuien: 'de sus clientes',
        uno: 'La deuda de {n}', todos: 'Las deudas de todos sus clientes', varias: 'las deudas de {n} clientes' },
      { id: 'adelanto', plural: 'Adelantos', icono: 'wallet', permiso: 'ver-deudas', de: 'cliente', ruta: 'separaciones',
        una: 'un adelanto', las: 'los adelantos', deQuien: 'de sus clientes',
        uno: 'El adelanto de {n}', todos: 'Los adelantos de todos sus clientes', varias: 'los adelantos de {n} clientes' },
      { id: 'comision', plural: 'Comisiones', icono: 'percent', permiso: 'comisiones', de: 'persona', ruta: 'comisiones',
        una: 'una comisión', las: 'las comisiones', deQuien: 'de su equipo',
        uno: 'La comisión de {n}', todos: 'Las comisiones de todo su equipo', varias: 'las comisiones de {n} personas' }
    ],
    // El registro de consultas. RNF-PRI-05 pide anotar quién miró y cuándo; estos números son propuesta.
    // «permiso»: quién ve el registro. «junta»: en cuántos minutos volver a abrir lo mismo no anota otra fila.
    // «muchas» y «enMinutos»: desde cuántas personas distintas miradas en ese rato se le avisa al dueño.
    // «dias»: cuánto mira la pantalla hacia atrás. «guardaMeses»: cuánto se conserva. «porPagina»: filas de entrada.
    consultas: { permiso: 'ver-consultas', junta: 30, muchas: 5, enMinutos: 30, dias: 30, guardaMeses: 12, porPagina: 12 },
    // Consultas de ejemplo: [día, hora, quién, qué, de quién («todos» si fue una lista), desde dónde]
    consultasEjemplo: [
      [0, '10:12', 'dr', 'deuda', 'carmen', 'Ficha del cliente'],
      [0, '09:41', 'lc', 'deuda', 'juana', 'Al cobrar una venta'],
      [0, '08:20', 'rq', 'comision', 'todos', 'Comisiones'],
      [0, '08:14', 'rq', 'deuda', 'todos', 'Le deben'],
      [-1, '19:58', 'dr', 'deuda', 'ayni', 'Ficha del cliente'],
      [-1, '19:55', 'dr', 'deuda', 'ramirez', 'Ficha del cliente'],
      [-1, '19:51', 'dr', 'deuda', 'luis', 'Ficha del cliente'],
      [-1, '19:47', 'dr', 'deuda', 'juana', 'Ficha del cliente'],
      [-1, '19:44', 'dr', 'deuda', 'carmen', 'Ficha del cliente'],
      [-1, '19:40', 'dr', 'deuda', 'todos', 'Clientes'],
      [-2, '11:15', 'jq', 'deuda', 'ramirez', 'Ficha del cliente'],
      [-2, '10:28', 'dr', 'adelanto', 'milagros', 'Separación S-0009'],
      [-3, '18:20', 'lc', 'adelanto', 'carmen', 'Al cobrar la separación S-0008'],
      [-4, '20:10', 'rq', 'comision', 'lc', 'Comisiones'],
      [-4, '20:08', 'rq', 'comision', 'dr', 'Comisiones'],
      [-4, '20:05', 'rq', 'comision', 'todos', 'Comisiones'],
      [-6, '18:02', 'lc', 'adelanto', 'milagros', 'Al cobrar la separación S-0009'],
      [-6, '12:30', 'dr', 'deuda', 'luis', 'Ficha del cliente'],
      [-8, '09:15', 'jq', 'deuda', 'todos', 'Le deben'],
      [-9, '17:44', 'lc', 'adelanto', 'carmen', 'Al cobrar la separación S-0008'],
      [-12, '10:40', 'rq', 'deuda', 'ayni', 'Ficha del cliente'],
      [-12, '10:38', 'rq', 'deuda', 'todos', 'Clientes'],
      [-16, '16:33', 'lc', 'adelanto', 'juana', 'Al cobrar la separación S-0010'],
      [-19, '19:32', 'rq', 'comision', 'lc', 'Comisiones'],
      [-19, '19:30', 'rq', 'comision', 'todos', 'Comisiones'],
      [-20, '15:40', 'dr', 'adelanto', 'juana', 'Separación S-0007'],
      [-24, '10:05', 'rq', 'adelanto', 'carmen', 'Separación S-0004'],
      [-27, '11:20', 'dr', 'deuda', 'carmen', 'Ficha del cliente']
    ]
  });
  var vistaQ = { que: 'todo', quien: 'todas', n: 0 };
  function minus(t) { return t.charAt(0).toLowerCase() + t.slice(1); }
  function enLista(xs, y) { return xs.length > 1 ? xs.slice(0, -1).join(', ') + ' ' + (y || 'y') + ' ' + xs[xs.length - 1] : (xs[0] || ''); }
  function mayus(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  function sensible(id) { return D.datosSensibles.find(function (t) { return t.id === id; }) || D.datosSensibles[0]; }
  // Si el negocio tiene hoy la función que produce ese dato: su plan la trae y está prendida (D.datosSensibles, «ruta»)
  function vivo(t) { return !t.ruta || (C.existeRuta(t.ruta) && !C.rutaSinPlan(t.ruta) && !C.moduloApagado(t.ruta)); }
  // Los datos que nombran las frases del registro: los que dicen cómo se nombran y que el negocio tiene hoy.
  // «Las deudas y los adelantos de sus clientes y las comisiones de su equipo», o solo «Las deudas de sus clientes»
  function nombrados(campo, y) { return enLista(D.datosSensibles.filter(function (t) { return t.una && vivo(t); }).map(function (t) { return campo === 'plural' ? minus(t.plural) : t[campo]; }), y); }
  function delicadosTxt() {
    var grupos = [];
    D.datosSensibles.filter(function (t) { return t.una && vivo(t); }).forEach(function (t) {
      var g = grupos.find(function (x) { return x.de === t.deQuien; });
      if (!g) grupos.push(g = { de: t.deQuien, l: [] });
      g.l.push(t.las);
    });
    return mayus(enLista(grupos.map(function (g) { return enLista(g.l) + ' ' + g.de; })));
  }
  // El registro nace con las consultas de ejemplo; «Empezar de cero» lo vuelve a sembrar
  function registro() {
    var E = C.E;
    if (!E.consultas) {
      E.consultas = D.consultasEjemplo.map(function (x) { return { fecha: C.dia(x[0], x[1]), quien: x[2], que: x[3], de: x[4], donde: x[5] }; });
      C.guardar();
    }
    return E.consultas;
  }
  function recientes() {
    var desde = C.dia(-D.consultas.dias, '00:00');
    return registro().filter(function (x) { return x.fecha >= desde; }).sort(function (a, b) { return b.fecha - a.fecha; });
  }
  function veRegistro() { return C.yoPuedo(D.consultas.permiso); }
  function fraseConsulta(x) {
    var t = sensible(x.que);
    return x.de === 'todos' ? t.todos : t.uno.replace('{n}', t.de === 'cliente' ? C.cliente(x.de).nombre : t.de === 'trabajador' && C.trabajador && C.trabajador(x.de) ? C.trabajador(x.de).nombre : C.persona(x.de).nombre);
  }
  function rutaDelDato(x) { var de = sensible(x.que).de; return x.de === 'todos' ? '' : (de === 'cliente' ? 'cliente-' : de === 'trabajador' ? 'trabajador-' : 'persona-') + x.de; }

  // Si quien usa la sesión puede ver ese dato sensible. Lo preguntan las pantallas que lo muestran
  C.veSensible = function (que) { return C.yoPuedo(sensible(que).permiso); };
  // Anota que quien usa la sesión abrió un dato sensible. «de»: el cliente o la persona; sin él, fue una
  // lista con todos. Mirar lo propio no se anota, y volver a abrir lo mismo al rato no suma otra fila.
  C.anotarConsulta = function (que, de, donde) {
    var yo = quien(), l = registro(), ahora = C.ahora();
    de = de || 'todos';
    if (sensible(que).de !== 'cliente' && de === yo) return;
    if (l.some(function (x) { return x.quien === yo && x.que === que && x.de === de && Math.abs(ahora - x.fecha) < D.consultas.junta * 60000; })) return;
    l.push({ fecha: ahora, quien: yo, que: que, de: de, donde: donde || '' });
    C.guardar();
  };
  // El botón «Quién vio esto», para ponerlo junto a una deuda, un adelanto o una comisión.
  // Solo sale para quien puede ver el registro
  C.quienVioHTML = function (que, de, texto) {
    if (!veRegistro()) return '';
    return '<button type="button" class="enlace chico" data-accion="quien-vio" data-que="' + e(que) + '" data-de="' + e(de || 'todos') + '">' + C.ic('eye', 'ic-16') + e(texto || 'Quién vio esto') + '</button>';
  };
  function quienVio(que, de) {
    if (!veRegistro()) return;
    var l = recientes().filter(function (x) { return x.que === que && (x.de === de || x.de === 'todos'); });
    var gente = []; l.forEach(function (x) { if (gente.indexOf(x.quien) < 0) gente.push(x.quien); });
    C.panel({
      titulo: 'Quién vio esto',
      html: '<p class="medio"><b class="peso">' + e(fraseConsulta({ que: que, de: de })) + '.</b> ' +
          (l.length ? 'En los últimos ' + D.consultas.dias + ' días ' + (gente.length === 1 ? 'abrió este dato 1 persona' : 'abrieron este dato ' + gente.length + ' personas') + '.' : '') + '</p>' +
        (l.length ? '<div class="tabla-caja lista-simple">' + l.map(function (x) {
          var p = C.persona(x.quien);
          return '<div class="fila-movil fila-persona"><span class="avatar">' + e(p.iniciales) + '</span><b class="fila-movil__titulo">' + e(p.nombre) + (x.quien === quien() ? ' <span class="suave">(usted)</span>' : '') + '</b>' +
            '<span class="fila-movil__meta suave chico">' + C.diaHora(x.fecha) + '. ' + e(x.de === 'todos' && de !== 'todos' ? 'En una lista con todos: ' + minus(x.donde) : x.donde) + '</span></div>';
        }).join('') + '</div>'
        : '<div class="tabla-caja">' + C.vacio({ icono: 'eye', titulo: 'Nadie lo abrió', texto: 'En los últimos ' + D.consultas.dias + ' días nadie miró este dato.' }) + '</div>') +
        '<p class="campo__nota">Queda anotado cada vez que alguien lo abre. Nadie puede cambiar ni borrar este registro.</p>',
      pie: '<a class="btn btn-2" href="#consultas">' + C.ic('list') + 'Ver todo el registro</a>'
    });
  }

  // Una ráfaga: la misma persona abrió datos de «muchas» personas distintas en «enMinutos». Propuesta
  function rafagas(l) {
    var cfg = D.consultas, porQuien = {}, r = [];
    l.forEach(function (x) { if (x.de !== 'todos') (porQuien[x.quien] = porQuien[x.quien] || []).push(x); });
    Object.keys(porQuien).forEach(function (id) {
      var xs = porQuien[id].slice().sort(function (a, b) { return a.fecha - b.fecha; }), i = 0;
      while (i < xs.length) {
        var j = i, vistos = {}, tipos = {};
        while (j < xs.length && xs[j].fecha - xs[i].fecha <= cfg.enMinutos * 60000) { vistos[xs[j].de] = 1; tipos[xs[j].que] = 1; j++; }
        var n = Object.keys(vistos).length;
        if (n >= cfg.muchas) { r.push({ id: id + '-' + xs[i].fecha, quien: id, desde: xs[i].fecha, hasta: xs[j - 1].fecha, n: n, que: Object.keys(tipos).length === 1 ? xs[i].que : null }); i = j; }
        else i++;
      }
    });
    return r.sort(function (a, b) { return b.desde - a.desde; });
  }
  function rafagaPendiente() {
    var vistas = C.E.consultasRevisadas || {};
    return rafagas(recientes()).find(function (g) { return !vistas[g.id]; }) || null;
  }
  function fraseRafaga(g) {
    var dias = C.diasHasta(g.desde), dia = dias === 0 ? 'hoy' : dias === -1 ? 'ayer' : 'el ' + C.fecha(g.desde);
    return C.persona(g.quien).nombre + ' abrió ' + (g.que ? sensible(g.que).varias.replace('{n}', g.n) : 'datos delicados de ' + g.n + ' personas') +
      ' ' + dia + ', entre las ' + C.hora(g.desde) + ' y las ' + C.hora(g.hasta) + '.';
  }
  // El aviso de la ráfaga que el dueño todavía no revisó. En «Su equipo» lleva al registro; en el registro se da por revisada
  function avisoRafaga(enRegistro) {
    if (!veRegistro()) return '';
    var g = rafagaPendiente();
    if (!g) return '';
    return '<div class="aviso info aviso-fila b7-aviso">' + C.ic('eye', 'ic-16') + '<span><b>' + e(fraseRafaga(g)) + '</b> Puede ser parte de su trabajo, por ejemplo si estuvo cobrando. Si no le tocaba, convérselo. <span class="etiqueta">Propuesta</span></span>' +
      '<button class="btn btn-2" data-accion="consultas-de" data-id="' + e(g.quien) + '">Ver lo que abrió</button>' +
      (enRegistro ? '<button class="btn btn-2" data-accion="rafaga-revisada" data-id="' + e(g.id) + '">' + C.ic('check') + 'Ya lo revisé</button>' : '') + '</div>';
  }

  // En la ficha de una persona: lo que abrió y quién vio su comisión. Lo ve quien puede ver el registro
  function delicadosHTML(m, vende) {
    if (!veRegistro() || m.situacion === 'pendiente') return '';
    var l = recientes().filter(function (x) { return x.quien === m.id; }), ver = l.slice(0, 4);
    return '<section class="tarjeta bloque" aria-labelledby="t-delicados"><h2 id="t-delicados">Datos delicados que abrió</h2>' +
      (l.length ? '<ul class="hechos">' + ver.map(function (x) { return '<li><span class="num suave chico">' + C.diaHora(x.fecha) + '</span><span>' + e(fraseConsulta(x)) + '</span></li>'; }).join('') + '</ul>' +
          '<button type="button" class="enlace chico" data-accion="consultas-de" data-id="' + e(m.id) + '">' + C.ic('list', 'ic-16') + (l.length > ver.length ? 'Ver las ' + l.length + ' de los últimos ' + D.consultas.dias + ' días' : 'Verlas en el registro') + '</button>'
        : '<p class="medio chico">No abrió ' + e(nombrados('plural', 'ni')) + ' en los últimos ' + D.consultas.dias + ' días.</p>') +
      // Quién vio su comisión, solo si el negocio lleva comisiones hoy
      (vende && vivo(sensible('comision')) ? C.quienVioHTML('comision', m.id, 'Quién vio su comisión') : '') +
      '<p class="campo__nota">' + e(mayus(nombrados('las'))) + ' son datos delicados: queda anotado quién los abre.</p></section>';
  }

  // Quién tiene hoy cada permiso de estos datos, con nombre. Así el dueño no tiene que cruzar la tabla de roles con su equipo
  // Solo los permisos de los datos que el negocio tiene hoy (vivo)
  function quienPuedeHTML() {
    var ids = [];
    D.datosSensibles.filter(vivo).forEach(function (t) { if (ids.indexOf(t.permiso) < 0) ids.push(t.permiso); });
    ids.push(D.consultas.permiso);
    var activos = C.E.equipo.filter(function (m) { return m.situacion === 'activa'; });
    return '<section class="tarjeta bloque" aria-labelledby="t-qv-puede"><h2 id="t-qv-puede">Quién puede ver estos datos</h2><div class="lista-simple">' + ids.map(function (id) {
      var def = C.permisoDef(id), si = activos.filter(function (m) { return C.puede(m.rol, id); });
      var parte = activos.filter(function (m) { var s = def.segun && def.segun[m.rol]; return !C.puede(m.rol, id) && s && s !== 'No aplica'; });
      return '<div class="b7-puede"><b>' + e(def.t) + '</b><span class="medio chico">' + (si.length ? e(enLista(si.map(function (m) { return persona(m).corto; }))) : 'Nadie') + '.' +
        parte.map(function (m) { return ' ' + e(persona(m).corto) + ', ' + e(minus(def.segun[m.rol])) + '.'; }).join('') + '</span></div>';
    }).join('') + '</div><a class="enlace chico" href="#roles">' + C.ic('shield-check', 'ic-16') + 'Cambiarlo en Roles y permisos</a></section>';
  }

  C.ruta('consultas', function () {
    var cfg = D.consultas;
    if (!veRegistro()) {
      C.pantalla({ titulo: 'Quién vio qué', activo: 'equipo', html: '<div class="pagina">' + C.encabezado({ volver: volverEquipo(), titulo: 'Quién vio qué' }) +
        '<div class="tabla-caja">' + C.vacio({ icono: 'lock', titulo: 'Este registro lo ve ' + C.permisoDef(cfg.permiso).quien, texto: 'Aquí queda anotado quién abre ' + nombrados('una', 'o') + ', y cuándo.' }) + '</div></div>' });
      return;
    }
    var todas = recientes(), cuenta = {}, top = null, porPersona = {}, mas = null;
    todas.forEach(function (x) {
      porPersona[x.quien] = (porPersona[x.quien] || 0) + 1;
      if (!mas || porPersona[x.quien] > porPersona[mas]) mas = x.quien;
      if (x.de === 'todos') return;
      var k = x.que + '|' + x.de; cuenta[k] = (cuenta[k] || 0) + 1;
      if (!top || cuenta[k] > cuenta[top.k]) top = { k: k, x: x };
    });
    var html = '<div class="pagina">' +
      C.encabezado({ volver: volverEquipo(), titulo: 'Quién vio qué',
        bajada: e(delicadosTxt()) + ' son datos delicados. Cada vez que alguien los abre, queda anotado aquí con su nombre y la hora. Nadie puede cambiarlo ni borrarlo.',
        acciones: C.yoPuedo('exportar') ? '<button class="btn btn-2" data-accion="consultas-descargar">' + C.ic('download') + 'Descargar</button>' : '' }) +
      avisoRafaga(true) +
      '<section class="cifras" aria-label="Resumen de los últimos ' + cfg.dias + ' días">' +
        '<div class="cifra"><span class="rotulo">Consultas en ' + cfg.dias + ' días</span><b>' + C.numero(todas.length) + '</b></div>' +
        '<div class="cifra"><span class="rotulo">Quién abrió más</span><b class="b7-texto">' + (mas ? e(C.persona(mas).nombre) : 'Nadie todavía') + '</b>' + (mas ? '<span class="suave chico">' + C.cuenta(porPersona[mas], 'vez', 'veces') + '</span>' : '') + '</div>' +
        '<div class="cifra"><span class="rotulo">Lo más abierto</span><b class="b7-texto">' + (top ? e(fraseConsulta(top.x)) : 'Nada todavía') + '</b>' + (top ? '<span class="suave chico">' + C.cuenta(cuenta[top.k], 'vez', 'veces') + '</span>' : '') + '</div>' +
      '</section>' +
      '<div class="dos-col"><div class="bloque" id="qv-registro"></div><aside class="pegado">' + quienPuedeHTML() + '</aside></div>' +
      '<p class="suave chico">Aquí ve los últimos ' + cfg.dias + ' días. El registro se guarda ' + cfg.guardaMeses + ' meses. Lo que cada persona mira de sí misma' + (vivo(sensible('comision')) ? ', como su propia comisión,' : '') + ' no se anota. <span class="etiqueta">Propuesta</span></p>' +
      '</div>';
    C.pantalla({ titulo: 'Quién vio qué', activo: 'equipo', html: html });
    pintarRegistro();
  });
  // Los filtros y la lista se pintan aparte: al filtrar o pedir más, la pantalla no vuelve arriba
  function pintarRegistro() {
    var caja = document.getElementById('qv-registro'), cfg = D.consultas;
    if (!caja) return;
    var todas = recientes(), yo = quien(), gente = [];
    todas.forEach(function (x) { if (gente.indexOf(x.quien) < 0) gente.push(x.quien); });
    if (vistaQ.quien !== 'todas' && gente.indexOf(vistaQ.quien) < 0) gente.push(vistaQ.quien);
    var lista = todas.filter(function (x) { return (vistaQ.que === 'todo' || x.que === vistaQ.que) && (vistaQ.quien === 'todas' || x.quien === vistaQ.quien); });
    var ver = lista.slice(0, vistaQ.n || cfg.porPagina);
    var chip = function (accion, valor, texto, marcado, n) {
      return '<button class="chip" aria-pressed="' + marcado + '" data-accion="' + accion + '" data-valor="' + e(valor) + '">' + e(texto) + (n == null ? '' : '<span class="cuenta">' + n + '</span>') + '</button>';
    };
    var html = '<div class="chips chips-desliza" role="group" aria-label="Qué abrieron">' +
        chip('consultas-que', 'todo', 'Todo', vistaQ.que === 'todo', todas.length) +
        // Un tipo sale si el negocio lo tiene hoy o si ya quedó algo suyo anotado: lo registrado no se esconde
        D.datosSensibles.filter(function (t) { return vivo(t) || todas.some(function (x) { return x.que === t.id; }); }).map(function (t) {
          return chip('consultas-que', t.id, t.plural, vistaQ.que === t.id, todas.filter(function (x) { return x.que === t.id; }).length); }).join('') + '</div>' +
      '<div class="chips chips-desliza" role="group" aria-label="Quién los abrió">' +
        chip('consultas-quien', 'todas', 'Todas las personas', vistaQ.quien === 'todas') +
        gente.map(function (id) { return chip('consultas-quien', id, C.persona(id).corto + (id === yo ? ' (usted)' : ''), vistaQ.quien === id); }).join('') + '</div>';
    if (!lista.length) {
      var filtrado = vistaQ.que !== 'todo' || vistaQ.quien !== 'todas';
      html += '<div class="tabla-caja">' + C.vacio({ icono: 'eye', titulo: filtrado ? 'No hay consultas con ese filtro' : 'Nadie abrió estos datos',
        texto: filtrado ? 'Pruebe con otra persona o con todo.' : 'Cuando alguien abra ' + nombrados('una', 'o') + ', queda anotado aquí.',
        boton: filtrado ? '<button class="btn btn-2" data-accion="consultas-todo">Ver todo</button>' : '' }) + '</div>';
    } else {
      html += '<div class="tabla-caja lista-cel"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Cuándo</th><th>Quién</th><th>Qué abrió y desde dónde</th></tr></thead><tbody>' +
        ver.map(function (x) {
          // La fila lleva al dato solo si quien mira abre esa pantalla (C.abre). Si el plan ya no la trae, como la
          // ficha del trabajador de un sueldo, la consulta sigue en el registro como texto
          var p = C.persona(x.quien), m = C.miembro(x.quien), t = sensible(x.que), r = rutaDelDato(x);
          if (r && !C.abre(r)) r = '';
          return '<tr><td class="num nw">' + C.diaHora(x.fecha) + '</td>' +
            '<td class="nw"><div class="persona-celda"><span class="avatar">' + e(p.iniciales) + '</span><div class="doble"><a class="fila-enlace" href="#persona-' + e(x.quien) + '">' + e(p.nombre) + '</a><span>' + e(m ? C.nombreRol(m.rol, m.id) : '') + (x.quien === yo ? ' (usted)' : '') + '</span></div></div></td>' +
            '<td><div class="b7-que">' + C.ic(t.icono, 'ic-16') + '<div class="doble">' + (r ? '<a class="fila-enlace" href="#' + e(r) + '">' + e(fraseConsulta(x)) + '</a>' : '<b class="peso">' + e(fraseConsulta(x)) + '</b>') +
              (x.donde ? '<span>' + e(x.donde) + '</span>' : '') + '</div></div></td></tr>';
        }).join('') + '</tbody></table></div>' +
        '<div class="filas">' + ver.map(function (x) {
          var p = C.persona(x.quien);
          return '<div class="fila-movil fila-persona"><span class="avatar">' + e(p.iniciales) + '</span><b class="fila-movil__titulo">' + e(p.nombre) + (x.quien === yo ? ' <span class="suave">(usted)</span>' : '') + '</b>' +
            '<span class="fila-movil__meta">' + e(fraseConsulta(x)) + '</span>' +
            '<span class="fila-movil__meta suave chico">' + C.diaHora(x.fecha) + (x.donde ? '. ' + e(x.donde) : '') + '</span></div>';
        }).join('') + '</div>' +
        '<div class="paginas"><span>' + (ver.length < lista.length ? ver.length + ' de ' : '') + C.cuenta(lista.length, 'consulta', 'consultas') + '</span>' +
          (ver.length < lista.length ? '<button class="enlace chico" data-accion="consultas-mas">Ver más</button>' : '') + '</div></div>';
    }
    caja.innerHTML = html;
  }
  Object.assign(C.acciones, {
    'quien-vio': function (el) { quienVio(el.dataset.que, el.dataset.de); },
    'consultas-que': function (el) { vistaQ.que = el.dataset.valor; vistaQ.n = 0; pintarRegistro(); },
    'consultas-quien': function (el) { vistaQ.quien = el.dataset.valor; vistaQ.n = 0; pintarRegistro(); },
    'consultas-mas': function () { vistaQ.n = (vistaQ.n || D.consultas.porPagina) + D.consultas.porPagina; pintarRegistro(); },
    'consultas-todo': function () { vistaQ = { que: 'todo', quien: 'todas', n: 0 }; pintarRegistro(); },
    // Desde la ficha de una persona o desde un aviso: el registro, ya filtrado por ella
    'consultas-de': function (el) { vistaQ = { que: 'todo', quien: el.dataset.id, n: 0 }; C.ir('consultas'); },
    'consultas-descargar': function () { C.aviso('Descargamos el registro en una hoja de cálculo. En la maqueta no se baja ningún archivo.', { icono: 'download' }); },
    'rafaga-revisada': function (el) {
      var E = C.E, id = el.dataset.id;
      (E.consultasRevisadas = E.consultasRevisadas || {})[id] = { quien: quien(), fecha: C.ahora() };
      C.guardar(); C.resolver();
      C.aviso('Listo. Queda anotado que usted lo revisó.', { icono: 'check', boton: 'Deshacer', fn: function () { delete E.consultasRevisadas[id]; C.guardar(); C.resolver(); } });
    }
  });

  /* ---------- Soporte de Coddvisor ---------- */
  C.ruta('soporte', function () {
    var S = C.E.soporte, est = { como: 'ver', horas: D.soporte.horas[0] };
    var html = '<div class="pagina pagina-estrecha">' +
      C.encabezado({ volver: ['ajustes', 'Ajustes'], titulo: 'Soporte de Coddvisor', bajada: 'Soporte solo entra a su negocio si usted lo aprueba, por unas horas y casi siempre solo para ver. Usted ve todo lo que hizo.' });
    if (S.acceso) {
      var a = S.acceso;
      html += '<section class="tarjeta bloque"><div class="rol-cab"><span class="tarea__ico tono-ok">' + C.ic('headset') + '</span><div><span class="rotulo">Caso ' + e(a.caso) + '</span><h2>Soporte puede entrar</h2></div></div>' +
        C.estadoHTML({ t: (a.como === 'ver' ? 'Solo ver' : 'Ver y corregir') + ', hasta el ' + C.fecha(a.hasta) + ' a las ' + C.hora(a.hasta), tono: 'ok', ic: 'circle-check' }) +
        '<h3 class="rotulo">Lo que hizo soporte</h3><ul class="hechos">' + a.log.map(function (h) { return '<li><span class="num suave chico">' + C.diaHora(h.fecha) + '</span><span>' + e(h.t) + '</span></li>'; }).join('') + '</ul>' +
        '<button class="btn btn-2" data-accion="soporte-cortar">' + C.ic('ban') + 'Cortar el acceso ahora</button></section>';
    } else if (S.pedido) {
      var p = S.pedido, vence = p.pedida + D.soporte.venceHoras * 3600000;
      html += '<section class="tarjeta bloque"><div class="rol-cab"><span class="tarea__ico tono-aviso">' + C.ic('headset') + '</span><div><span class="rotulo">Caso ' + e(p.caso) + '</span><h2>' + e(p.quien) + ' pide entrar</h2></div></div>' +
        '<p>' + e(p.motivo) + '</p>' +
        '<div><span class="rotulo">Necesita ver</span><ul class="permisos-lista">' + p.ver.map(function (t) { return '<li class="si">' + C.ic('eye', 'ic-16') + e(t) + '</li>'; }).join('') + '</ul></div>' +
        '<p class="medio chico">Lo pidió ' + C.diaHora(p.pedida).toLowerCase() + '. Si no responde, el pedido vence el ' + C.fecha(vence) + ' a las ' + C.hora(vence) + '.</p>' +
        '<div class="campo"><span class="campo__rotulo" id="r-como">¿Qué puede hacer?</span><div class="opciones opciones-lista" role="radiogroup" aria-labelledby="r-como">' +
          '<button type="button" class="opcion opcion-alta" role="radio" aria-checked="true" data-como="ver">' + C.ic('eye') + '<span class="opcion__texto"><b>Solo ver</b><span>Mira lo que necesita, pero no cambia nada.</span></span></button>' +
          '<button type="button" class="opcion opcion-alta" role="radio" aria-checked="false" data-como="corregir">' + C.ic('pencil') + '<span class="opcion__texto"><b>Ver y corregir</b><span>Puede corregir lo que le pidió. Nunca toca su equipo, sus roles ni su correo, ni envía nada a SUNAT.</span></span></button></div></div>' +
        '<div class="campo"><span class="campo__rotulo" id="r-horas">¿Por cuánto tiempo?</span><div class="segmento segmento-ancho" role="radiogroup" aria-labelledby="r-horas">' +
          D.soporte.horas.map(function (h, i) { return '<button type="button" role="radio" aria-checked="' + (i === 0) + '" data-horas="' + h + '">' + h + ' horas</button>'; }).join('') + '</div></div>' +
        '<div class="botones"><button class="btn btn-2" data-accion="soporte-no">No dar acceso</button><button class="btn btn-principal" data-accion="soporte-si" style="flex:1">' + C.ic('check') + 'Dar acceso</button></div></section>';
    } else {
      html += '<div class="tabla-caja">' + C.vacio({ icono: 'headset', titulo: 'Nadie de soporte tiene acceso', texto: 'Cuando soporte pida entrar, lo verá aquí y en su equipo. Si necesita ayuda, escríbanos.',
        boton: '<a class="btn btn-2" href="#ayuda">' + C.ic('help') + 'Pedir ayuda</a>' }) + '</div>';
    }
    html += '<section class="bloque"><h2>Accesos anteriores</h2><div class="tabla-caja lista-simple">' + S.antes.map(function (a) {
      return '<div class="fila-ajuste"><span><b>Caso ' + e(a.caso) + ': ' + e(a.motivo) + '</b><span class="suave chico">' + e(a.quien) + ', ' + C.diaHora(a.desde).toLowerCase() + ' a ' + C.diaHora(a.hasta).toLowerCase() + '. ' + e(a.como) + '.</span></span></div>';
    }).join('') + '</div></section></div>';
    C.pantalla({ titulo: 'Soporte de Coddvisor', activo: 'ajustes', html: html, alMontar: function (raiz) {
      raiz.addEventListener('click', function (ev) {
        var c = ev.target.closest('[data-como]'), h = ev.target.closest('[data-horas]');
        if (c) { est.como = c.dataset.como; raiz.querySelectorAll('[data-como]').forEach(function (x) { x.setAttribute('aria-checked', String(x === c)); }); }
        if (h) { est.horas = +h.dataset.horas; raiz.querySelectorAll('[data-horas]').forEach(function (x) { x.setAttribute('aria-checked', String(x === h)); }); }
      });
      C.estSoporte = est;
    } });
  });
  Object.assign(C.acciones, {
    'soporte-si': function () {
      var S = C.E.soporte, est = C.estSoporte;
      C.dosPasos({ texto: 'Para dejar entrar a soporte, escriba el código que le enviamos a su correo.', boton: 'Dar acceso', fn: function () {
        var ahora = C.ahora();
        S.acceso = { caso: S.pedido.caso, motivo: S.pedido.motivo, quien: S.pedido.quien, como: est.como, desde: ahora, hasta: ahora + est.horas * 3600000,
          log: [{ fecha: ahora, t: 'Usted dio acceso por ' + est.horas + ' horas, ' + (est.como === 'ver' ? 'solo para ver' : 'para ver y corregir') }] };
        S.pedido = null; C.guardar(); C.resolver();
        C.aviso('Soporte puede entrar hasta el ' + C.fecha(S.acceso.hasta) + ' a las ' + C.hora(S.acceso.hasta) + '.', { icono: 'headset' });
      } });
    },
    'soporte-no': function () {
      var S = C.E.soporte, p = S.pedido; S.pedido = null; C.guardar(); C.resolver();
      C.aviso('Le dijimos a soporte que no. Si cambia de idea, ellos pueden pedirlo de nuevo.', { boton: 'Deshacer', fn: function () { S.pedido = p; C.guardar(); C.resolver(); } });
    },
    'soporte-cortar': function () {
      var S = C.E.soporte, a = S.acceso;
      S.antes.unshift({ caso: a.caso, motivo: a.motivo, desde: a.desde, hasta: C.ahora(), como: a.como === 'ver' ? 'Solo ver' : 'Ver y corregir', quien: a.quien });
      S.acceso = null; C.guardar(); C.resolver();
      C.aviso('Cortamos el acceso. Soporte ya no entra a su negocio.', { icono: 'ban' });
    }
  });

  /* ---------- Su cuenta y seguridad ---------- */
  C.ruta('seguridad', function () {
    var E = C.E, p = C.persona(E.sesion.persona), m = C.miembro(E.sesion.persona), cu = E.cuenta;
    var fila = function (ic, titulo, texto, extra) { return '<div class="fila-ajuste"><span class="tarea__ico">' + C.ic(ic) + '</span><span><b>' + titulo + '</b><span class="suave chico">' + texto + '</span></span>' + (extra || '') + '</div>'; };
    var html = '<div class="pagina pagina-estrecha">' +
      C.encabezado({ titulo: 'Su cuenta y seguridad', bajada: e(p.nombre) + ', ' + e(p.correo) + '. Entra a ' + e(C.negocio().nombre) + ' como ' + e(C.nombreRol(m.rol, m.id).toLowerCase()) + '.' }) +
      '<section class="tarjeta-plana lista-simple">' +
        fila(cu.como === 'google' ? 'google' : 'mail', 'Cómo entra', cu.como === 'google' ? 'Con su cuenta de Google, ' + e(p.correo) + '.' : 'Con su correo y su contraseña.') +
        fila('shield-check', 'Segundo paso', cu.como === 'google' ? 'Lo cuida su cuenta de Google. Si Google no responde, entra con su correo y su contraseña, y le enviamos un código a su correo.' : 'Cada vez que entra, le enviamos un código de 6 números a su correo. Vence a los 10 minutos.') +
        fila('mail', 'Lo delicado', 'Invitar o dar de baja a una persona, dejar entrar a soporte o cerrar su cuenta le pide un código que llega a su correo.') +
        fila('history', 'Revisar quién entra', 'La última vez revisó el ' + C.fecha(cu.revision) + '. Le toca cada ' + D.revisarAccesos + ' meses.', '<a class="btn btn-2" href="#equipo">Revisar ahora</a>') +
      '</section>' +
      '<section class="bloque"><h2>Dónde tiene abierta su sesión</h2><div class="tarjeta-plana lista-simple">' + (m.aparatos || []).map(function (a, i) {
        return '<div class="fila-ajuste"><span class="tarea__ico">' + C.ic(/elular/.test(a.nombre) ? 'smartphone' : 'monitor') + '</span><span><b>' + e(a.nombre) + (i === 0 ? ' <span class="suave chico">(este aparato)</span>' : '') + '</b><span class="suave chico">' + C.diaHora(a.ultimo) + '</span></span>' +
          (i === 0 ? '' : '<button class="btn btn-2" data-accion="cerrar-aparato" data-i="' + i + '">Cerrar</button>') + '</div>';
      }).join('') + '</div><p class="campo__nota">Si ve un aparato que no reconoce, ciérrelo y cambie su contraseña.</p></section>' +
      '</div>';
    C.pantalla({ titulo: 'Su cuenta y seguridad', activo: 'ajustes', html: html });
  });
  C.acciones['cerrar-aparato'] = function (el) {
    var m = C.miembro(C.E.sesion.persona), i = +el.dataset.i, a = m.aparatos.splice(i, 1)[0];
    C.guardar(); C.resolver();
    C.aviso('Cerramos la sesión en ' + a.nombre.toLowerCase() + '.', { icono: 'log-out', boton: 'Deshacer', fn: function () { m.aparatos.splice(i, 0, a); C.guardar(); C.resolver(); } });
  };
})();

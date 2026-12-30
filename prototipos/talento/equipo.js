/* Talento, la maqueta navegable: «Equipo de Coddvisor» y la invitación al equipo (ronda R44, RF-TAL-52).
   FA aprobó estas pantallas el 30-dic-2026, junto a lo construido en aplicaciones/talento. Reemplazan a «Quién lo ve»,
   que solo se miraba. Las dibuja con las piezas de esta maqueta (app.js le pasa sus ayudas) y sus datos de ejemplo:
   nada sale del navegador. Tocar un nombre abre su panel, y todo se hace ahí. Dar un acceso (invitar, enviar otra vez,
   dar un rol, devolver) pide un código nuevo de la app; quitar, cancelar y corregir un nombre, no.
   Los textos están en datos.js (equipoCoddvisor.panel) y son los del catálogo de la web (talento-equipo.json).
   «Confirmar su app» no está: la trae la función «Estrenar el segundo paso», y su dibujo sigue en
   prototipos/talento-rediseno/equipo.js. */
(function () {
  'use strict';
  window.TalentoEquipo = function (K) {
    var EQ = K.D.equipoCoddvisor, A = K.A, h = K.h, ic = K.ic;
    // Un texto de la pantalla, listo para poner en la página: lo que se llena (un nombre, un correo) va escapado.
    function t(clave, v) { return h(K.rellenar(EQ.panel[clave], v || {})); }

    // ---------- Los datos: quiénes están, quiénes faltan aceptar y qué cambió ----------
    // Se guardan con lo demás del prototipo. «hace» es en días, para que los ejemplos sigan siendo recientes.
    function eq() {
      var e = A.estado;
      if (!e.equipoInterno) {
        var hoy = e.hoy, dia = function (m) { return m ? { dia: hoy - m.hace, hora: m.hora } : null; };
        var copia = function (x, campos) { var r = {}, k; for (k in x) r[k] = campos.indexOf(k) >= 0 ? dia(x[k]) : x[k]; return r; };
        e.equipoInterno = {
          personas: EQ.personas.map(function (p) { return copia(p, ['ultima', 'desde']); }),
          invitaciones: EQ.invitaciones.map(function (v) { return copia(v, ['hecha', 'vence']); }),
          cambios: EQ.cambios.map(function (c) { return copia(c, ['cuando']); }),
        };
      }
      return e.equipoInterno;
    }
    function buscar(lista, id) { return lista.filter(function (x) { return x.id === id; })[0] || null; }
    function persona(id) { return buscar(eq().personas, id); }
    // Una invitación que ya venció no espera a nadie.
    function vigentes() { return eq().invitaciones.filter(function (v) { return v.vence.dia >= A.estado.hoy; }); }
    function invitacion(id) { return buscar(vigentes(), id); }
    function yo() { return K.sesion().equipo; }
    function nombreDelRol(clave) { return EQ.roles[clave].nombre; }
    function AHORA() {
      var x = A.estado.hora != null ? A.hhmm(A.estado.hora).split(':') : [new Date().getHours(), ('0' + new Date().getMinutes()).slice(-2)];
      return { dia: A.estado.hoy, hora: Number(x[0]) + ':' + x[1] };
    }
    function momento(m) { return K.fechaCorta(m.dia) + ', ' + m.hora; }
    function venceEn() { var a = AHORA(); return { dia: a.dia + EQ.invitar.dias, hora: a.hora }; }
    function venceEl(v) { return v.vence.dia === A.estado.hoy ? t('int.invitacion_vence_hoy', { hora: v.vence.hora }) : t('int.invitacion_vence', { fecha: K.fechaCorta(v.vence.dia) }); }
    // Un correo que no entra en su renglón se parte antes de la arroba, no a media palabra.
    function correoDe(x) { return h(x.correo).replace('@', '<wbr>@'); }
    function igualA(correo) { return function (x) { return x.correo.toLowerCase() === String(correo).trim().toLowerCase(); }; }
    function cambio(c) { c.cuando = AHORA(); if (!('quien' in c)) c.quien = yo().id; eq().cambios.unshift(c); }

    // Los casos que se abren por su dirección, con «?caso=» (LEEME.md): sin_correo, tope, en_espera, a_la_vez, sin_red,
    // apagado y solo. Sin caso, todo funciona.
    var caso = '';
    function encendido() { return caso !== 'apagado'; }

    // ---------- Piezas ----------
    function aviso(tono, icono, html) { return '<div class="aviso-s ' + tono + '">' + ic(icono) + '<span>' + html + '</span></div>'; }
    function datos(pares) { return '<dl class="datos">' + pares.map(function (p) { return '<div class="dato"><dt>' + p[0] + '</dt><dd>' + p[1] + '</dd></div>'; }).join('') + '</dl>'; }
    function boton(accion, id, icono, texto) { return '<button class="btn btn-2 btn-ancho" type="button" data-accion="' + accion + '" data-id="' + h(id) + '">' + (icono ? ic(icono) : '') + texto + '</button>'; }
    function discreto(accion, id, icono, texto) { return '<button class="btn-discreto" type="button" data-accion="' + accion + '" data-id="' + h(id) + '">' + ic(icono) + texto + '</button>'; }
    function suAcceso(p) { return p.situacion === 'activo' ? K.estadoV('ok', 'checkCirculo', t('int.situacion.activa')) : K.estadoV('neutro', 'x', t('sin_acceso')); }
    function comoVaElCorreo(v) {
      var c = { enviado: ['ok', 'check'], en_camino: ['neutro', 'reloj'], no_salio: ['aviso', 'alerta'] }[v.correoEstado];
      return K.estadoV(c[0], c[1], t('correo.' + v.correoEstado));
    }
    function elRol(clave) { return '<div class="doble"><b>' + h(nombreDelRol(clave)) + '</b><span class="chico medio">' + h(EQ.roles[clave].texto) + '</span></div>'; }

    // ---------- Las listas ----------
    // «Ver más»: cada lista crece por su lado, el foco va a la primera fila nueva, y en otra pantalla vuelve a empezar.
    var aLaVista = {}, enfocar = '';
    function primeras(cual, lista) { return lista.slice(0, aLaVista[cual] || EQ.filas[cual]); }
    function verMas(cual, lista, clave) {
      return lista.length > (aLaVista[cual] || EQ.filas[cual]) ? '<div class="ver-mas"><button class="btn btn-2" type="button" data-accion="eqp-ver-mas" data-lista="' + cual + '">' + ic('mas') + t(clave) + '</button></div>' : '';
    }
    function filaDePersona(p, i) {
      return '<tr data-fila="personas-' + i + '"><td><div class="persona-f"><span class="avatar" aria-hidden="true">' + h(K.iniciales(p.nombre)) + '</span><div class="doble">' +
        '<button class="abre" type="button" data-accion="eqp-persona" data-id="' + h(p.id) + '">' + h(p.nombre) + (p.id === yo().id ? ' (usted)' : '') + '</button><span>' + correoDe(p) + '</span>' +
        '<div class="solo-cel">' + suAcceso(p) + '</div><span class="solo-cel">' + t('entro', { cuando: momento(p.ultima) }) + '</span></div></div></td>' +
        '<td>' + h(nombreDelRol(p.rol)) + '</td><td class="ocultar-cel">' + suAcceso(p) + '</td><td class="ocultar-cel nw">' + h(momento(p.ultima)) + '</td></tr>';
    }
    function filaDeInvitacion(v, i) {
      return '<li class="fila-c" data-fila="invitaciones-' + i + '"><span class="cuadro">' + ic('correo') + '</span><div class="doble">' +
        '<button class="abre" type="button" data-accion="eqp-invitacion" data-id="' + h(v.id) + '">' + h(v.nombre) + '</button><span class="chico medio">' + correoDe(v) + '</span>' +
        '<span class="chico medio">' + h(nombreDelRol(v.rol)) + '. ' + venceEl(v) + '</span></div>' + comoVaElCorreo(v) + '</li>';
    }
    // Qué pasó, en una frase. Si la invitación ya se cerró, o pasaron los años que se guarda el nombre, no dice a quién.
    function quePaso(c) {
      var a = c.a && (persona(c.a) || invitacion(c.a)), rol = function (x) { return EQ.roles[x] ? nombreDelRol(x) : x; };
      return t('cambio.' + c.que, { nombre: a ? a.nombre : EQ.panel.una_persona, rol: rol(c.rol), antes: rol(c.antes), despues: rol(c.despues) });
    }
    function filaDeCambio(c, i) {
      var quien = c.quien ? h(persona(c.quien).nombre) : '<span class="suave">' + t('ya_no_se_guarda') + '</span>';
      return '<tr data-fila="cambios-' + i + '" tabindex="-1"><td><div class="doble"><b>' + quePaso(c) + '</b><span class="solo-cel">' + quien + '</span></div></td><td class="ocultar-cel">' + quien + '</td><td class="nw">' + h(momento(c.cuando)) + '</td></tr>';
    }
    function tabla(id, columnas, filas) {
      return '<div class="tabla-caja"><div class="tabla-scroll"><table class="tabla tabla-eq" aria-labelledby="' + id + '"><thead><tr>' + columnas.map(function (c) { return '<th scope="col"' + (c[1] ? ' class="ocultar-cel"' : '') + '>' + t(c[0]) + '</th>'; }).join('') + '</tr></thead><tbody>' + filas + '</tbody></table></div></div>';
    }
    function seccion(id, titulo, dentro) { return '<section class="bloque" aria-labelledby="' + id + '"><h2 id="' + id + '">' + t(titulo) + '</h2>' + dentro + '</section>'; }

    function vistaEquipo(consulta) {
      caso = consulta.caso || '';
      var v = K.paginaDelEquipo('quienes', EQ.panel.titulo, function () {
        var solo = caso === 'solo', personas = solo ? [persona(yo().id)] : eq().personas, sinAceptar = solo ? [] : vigentes(), cambios = solo ? [] : eq().cambios;
        return '<div class="enc"><div><h1>' + t('titulo') + '</h1><p class="enc__bajada">' + t('bajada') + '</p></div>' +
          (encendido() ? '<div class="enc__acciones"><button class="btn btn-2" type="button" data-accion="eqp-invitar">' + ic('mas') + t('int.invitar') + '</button></div>' : '') + '</div>' +
          (encendido() ? '' : aviso('info', 'info', t('apagado'))) +
          seccion('eq-personas', 'personas', tabla('eq-personas', [['int.persona'], ['rol'], ['acceso', true], ['ultima_vez', true]], primeras('personas', personas).map(filaDePersona).join('')) +
            (personas.length === 1 ? '<p class="medio">' + t('solo_usted') + '</p>' : '') + verMas('personas', personas, 'int.mas')) +
          (sinAceptar.length ? seccion('eq-invitaciones', 'int.invitaciones', '<ul class="tarjeta-plana lista lista-inv">' + primeras('invitaciones', sinAceptar).map(filaDeInvitacion).join('') + '</ul>' + verMas('invitaciones', sinAceptar, 'mas_invitaciones')) : '') +
          seccion('eq-cambios', 'historial', cambios.length
            ? '<p class="chico medio">' + t('historial_nota', { anos: EQ.registroAnios }) + '</p>' + tabla('eq-cambios', [['que_paso'], ['quien', true], ['cuando']], primeras('cambios', cambios).map(filaDeCambio).join('')) + verMas('cambios', cambios, 'mas_cambios')
            : '<p class="medio">' + t('historial_vacio') + '</p>') +
          K.loQueLeyoElEquipo() + K.queVeCadaRol();
      });
      var montar = v.montar;
      v.montar = function () {
        montar();
        var fila = enfocar && document.querySelector(enfocar);
        enfocar = '';
        if (fila) (fila.querySelector('.abre') || fila).focus();
      };
      return v;
    }

    // ---------- El panel: uno solo, que cambia por dentro ----------
    // Va en su propio <dialog>, encima de la página: el navegador guarda el foco adentro y Escape lo cierra. La pregunta
    // de quitar un acceso se abre encima, en el <dialog> de siempre.
    function capa() {
      var d = document.getElementById('eqp-panel');
      if (d) return d;
      d = document.createElement('dialog');
      d.id = 'eqp-panel'; d.className = 'capa-vitrina'; d.setAttribute('aria-labelledby', 'eqp-titulo');
      document.body.appendChild(d);
      return d;
    }
    function enPanel(titulo, cuerpo, pie) {
      var d = capa(), abierto = d.open;
      d.innerHTML = '<div class="vitrina"><div class="velo' + (abierto ? ' quieto' : '') + '" data-accion="eqp-cerrar"></div><section class="panel panel-eq' + (abierto ? ' quieto' : '') + '">' +
        '<header class="panel__enc"><h2 id="eqp-titulo" tabindex="-1">' + titulo + '</h2><button class="btn-ico" type="button" data-accion="eqp-cerrar" aria-label="' + t('int.cerrar') + '">' + ic('x') + '</button></header>' +
        '<div class="panel__cuerpo">' + cuerpo + '</div>' + (pie ? '<footer class="panel__pie">' + pie + '</footer>' : '') + '</section></div>';
      if (!abierto) d.showModal();
      d.querySelector('#eqp-titulo').focus();
    }
    function cerrar() { if (capa().open) capa().close(); }
    function guardarY(id, clave, v) {
      // Al terminar: se cierra, la lista se vuelve a leer, el foco va a la fila de esa persona y un mensaje dice qué pasó.
      cerrar();
      enfocar = id ? 'tr:has([data-accion="eqp-persona"][data-id="' + id + '"])' : '';
      K.render(); K.flotante(K.rellenar(EQ.panel[clave], v || {}));
    }
    function enviarCon(form, texto) { return '<button class="btn btn-2 btn-ancho" type="submit" form="' + form + '">' + texto + '</button>'; }
    function campo(id, nombre, etiqueta, ayuda, valor, extra) {
      return '<div class="campo"><label for="' + id + '">' + t(etiqueta) + '</label><input class="entrada" id="' + id + '" name="' + nombre + '" autocomplete="off" value="' + h(valor) + '"' + (extra || '') + '><p class="ayuda">' + t(ayuda) + '</p></div>';
    }
    function campoDelCodigo() {
      return '<div class="campo"><label for="eqp-codigo">' + t('codigo') + '</label><input class="entrada campo-corto" id="eqp-codigo" name="codigo" inputmode="numeric" autocomplete="one-time-code" maxlength="7"><p class="ayuda">' + t('codigo_ayuda') + '</p></div>';
    }
    function eligeRol(elegido) {
      return '<fieldset class="campo"><legend>' + t('int.rol') + '</legend><div class="opciones">' + Object.keys(EQ.roles).map(function (k) {
        var r = EQ.roles[k];
        return '<label class="casilla"><input type="radio" name="rol" value="' + k + '"' + (k === elegido ? ' checked' : '') + '><span class="doble"><b>' + h(r.nombre) + '</b><span class="chico medio">' + h(r.texto) + '</span><span class="chico suave">' + h(r.enElSitio) + '</span></span></label>';
      }).join('') + '</div></fieldset>';
    }

    // Un error va junto a su campo, con el foco en él. Lo que no es de un campo va al final del formulario.
    function limpiar(f) {
      Array.prototype.forEach.call(f.querySelectorAll('.error-campo, .aviso-s.error'), function (x) { x.remove(); });
      Array.prototype.forEach.call(f.querySelectorAll('[aria-invalid]'), function (x) { x.removeAttribute('aria-invalid'); x.removeAttribute('aria-describedby'); });
    }
    function errorEn(c, texto) {
      c.setAttribute('aria-invalid', 'true'); c.setAttribute('aria-describedby', c.id + '-error');
      c.insertAdjacentHTML('afterend', '<p class="error-campo" id="' + c.id + '-error">' + ic('alerta', 'ic-16') + texto + '</p>');
    }
    function errorDelEnvio(f, texto) {
      f.insertAdjacentHTML('beforeend', '<div class="aviso-s error" role="alert">' + ic('alerta') + '<span>' + texto + '</span></div>');
      f.lastElementChild.scrollIntoView({ block: 'nearest' });
    }
    // El código de la app, en un solo lugar: seis números, y uno que ya se usó no vale. Si algo lo impide, no se gasta.
    var codigoUsado = '';
    function daElCodigo(f, cuentaParaElTope) {
      var c = f.elements.codigo, v = c.value.replace(/\s/g, '');
      limpiar(f);
      var mal = !/^\d{6}$/.test(v) ? t('codigo_corto') : v === codigoUsado ? t('eq.codigo_no_vale') : '';
      if (mal) { errorEn(c, mal); c.focus(); return false; }
      if (caso === 'sin_red') { errorDelEnvio(f, t('id.sin_red')); return false; }
      if (caso === 'tope' && cuentaParaElTope) { var m = AHORA(); errorDelEnvio(f, t('id.tope', { fecha: K.fechaEntera(m.dia + 1), hora: m.hora })); return false; }
      codigoUsado = v;
      return true;
    }
    // Con la app de códigos recién preparada no se da ningún acceso: se dice al abrir, sin pedir un código que no serviría.
    function enEspera(titulo, volver) {
      if (caso !== 'en_espera') return false;
      enPanel(titulo, volver + aviso('aviso', 'reloj', t('id.en_espera', { fecha: K.fechaEntera(A.estado.hoy + 2), hora: '9:12' })));
      return true;
    }

    // ---------- Invitar: los datos, la revisión y el enlace ----------
    // Lo escrito queda hasta enviar, aunque se cierre el panel (EX-12).
    var borrador = {};
    function yaResuelto(correo) { if (borrador.correo && igualA(correo)(borrador)) borrador = {}; }
    function pideLosDatos() {
      if (enEspera(t('int.invitar'), '')) return;
      enPanel(t('int.invitar'), '<form id="eqp-datos" class="bloque" data-form="eqp-datos" novalidate>' +
        campo('eqp-nombre', 'nombre', 'nombre', 'nombre_ayuda', borrador.nombre || '', ' maxlength="80"') +
        campo('eqp-correo', 'correo', 'correo_de_google', 'correo_ayuda', borrador.correo || '', ' type="email" maxlength="254"') +
        eligeRol(borrador.rol || 'revisor') + '</form>', enviarCon('eqp-datos', t('revisar')));
    }
    function paraQuien(x) { return [t(caso === 'sin_correo' ? 'su_correo' : 'le_llegara_a'), '<b>' + correoDe(x) + '</b>']; }
    function revisa() {
      enPanel(t('revise'), discreto('eqp-invitar', '', 'izq', t('corregir')) + '<form id="eqp-mandar" class="bloque" data-form="eqp-mandar" novalidate>' +
        datos([paraQuien(borrador), [t('nombre'), h(borrador.nombre)], [t('rol'), h(nombreDelRol(borrador.rol))]]) + aviso('info', 'escudo', t('solo_con_google')) +
        (caso === 'sin_correo' ? aviso('aviso', 'alerta', t('hoy_sin_correo')) : '') + campoDelCodigo() + '</form>', enviarCon('eqp-mandar', t('enviar')));
    }
    // Ya tiene una invitación, ya es del equipo o estuvo: se dice antes de pedir el código, y se ofrece lo que toca.
    function yaEsta(correo) {
      var v = vigentes().filter(igualA(correo))[0], p = eq().personas.filter(igualA(correo))[0], dice = function (titulo, texto, sigue) {
        enPanel(t(titulo), discreto('eqp-invitar', '', 'izq', t('corregir')) + aviso('aviso', 'alerta', texto) + (sigue || ''));
        return true;
      };
      if (v) return dice('tiene_invitacion', t('ya_invitada', { nombre: v.nombre, rol: nombreDelRol(v.rol) }) + ' ' + venceEl(v) + '.', boton('eqp-reenviar', v.id, '', t('enviarla_otra_vez')));
      if (!p) return false;
      if (p.id === yo().id) return dice('es_del_equipo', t('es_su_correo'));
      if (p.situacion !== 'activo') return dice('estuvo', t('id.estuvo'), boton('eqp-devolver', p.id, '', t('int.reactivar')));
      return dice('es_del_equipo', t('ya_es', { nombre: p.nombre, rol: nombreDelRol(p.rol) }), p.fijo ? '' : boton('eqp-rol', p.id, '', t('int.cambiar_rol')));
    }
    function enlaceListo(v) {
      var enlace = 'https://' + K.D.productos.talentoDireccion + '/equipo/invitacion#' + v.id + '-7Kq2mXw9RtbVn4Hs';
      enPanel(t('lista'), (caso === 'sin_correo' ? aviso('aviso', 'alerta', t('correo_no_salio')) : aviso('ok', 'checkCirculo', t('correo_en_camino', { correo: v.correo }).replace('@', '<wbr>@'))) +
        '<div class="campo enlace-inv"><span class="rotulo-campo">' + t('int.enlace') + '</span><p class="enlace-inv__texto">' + h(enlace) + '</p>' +
        '<div class="enlace-inv__botones"><button class="btn btn-2" type="button" data-accion="eqp-copiar" data-enlace="' + h(enlace) + '">' + ic('copiar') + t('int.copiar') + '</button>' +
        '<button class="btn btn-2" type="button" data-accion="eqp-whatsapp">' + ic('chat') + t('int.whatsapp') + '</button></div><p class="ayuda" role="status" data-copiado></p></div>' +
        '<p class="medio">' + t('una_sola_vez') + '</p>' +
        datos([[t('para'), h(v.nombre)], [t('rol'), h(nombreDelRol(v.rol))], [t('vale_hasta'), t('vale_hasta_una_vez', { cuando: momento(v.vence) })]]) +
        discreto('eqp-invitar', '', 'mas', t('int.otra_invitacion')) +
        '<p class="chico medio">En el prototipo, <a href="#/equipo/invitacion" data-accion="eqp-ver-invitacion" data-id="' + h(v.id) + '">abra el enlace como ' + h(v.nombre) + '</a>.</p>');
    }

    // ---------- Una invitación sin aceptar ----------
    function abreInvitacion(id) {
      var v = invitacion(id);
      enPanel(h(v.nombre), (v.correoEstado === 'no_salio' && encendido() ? aviso('aviso', 'alerta', t('correo_no_salio_todavia')) : '') +
        datos([[t('su_correo'), correoDe(v)], [t('rol'), h(nombreDelRol(v.rol))], [t('quien_invito'), t('quien_y_cuando', { quien: persona(v.invito).nombre, cuando: momento(v.hecha) })], [t('vale_hasta'), h(momento(v.vence))], [t('como_va_el_correo'), comoVaElCorreo(v)]]) +
        (encendido() ? boton('eqp-reenviar', id, 'enviar', t('enviar_otra_vez')) : '') +
        '<div class="bloque botones-panel"><p class="chico medio">' + t('al_cancelar') + '</p>' + discreto('eqp-cancelar', id, 'x', t('int.cancelar_invitacion')) + '</div>');
    }
    function reenvia(id) {
      var v = invitacion(id), volver = discreto('eqp-invitacion', id, 'izq', t('volver'));
      if (enEspera(t('enviar_otra_vez'), volver)) return;
      enPanel(t('enviar_otra_vez'), volver + '<form id="eqp-otra-vez" class="bloque" data-form="eqp-otra-vez" data-id="' + h(id) + '" novalidate>' + datos([paraQuien(v)]) +
        '<p>' + t(caso === 'sin_correo' ? 'enlace_nuevo_sin_correo' : 'enlace_nuevo') + '</p>' + campoDelCodigo() + '</form>', enviarCon('eqp-otra-vez', t('enviar_otra_vez')));
    }
    // Las que envió quien deja de administrar dejan de valer con él.
    function lasQueEnvio(p) { return vigentes().filter(function (v) { return v.invito === p.id; }); }
    function sinLasQueEnvio(p) {
      lasQueEnvio(p).forEach(function (v) { quitarInvitacion(v); cambio({ que: 'cancelo' }); });
    }
    function quitarInvitacion(v) { var e = eq(); e.invitaciones = e.invitaciones.filter(function (x) { return x !== v; }); }
    // Quien acepta deja de ser una invitación y entra al equipo.
    function acepta(v) {
      var a = AHORA(), p = { id: v.id, nombre: v.nombre, correo: v.correo, rol: v.rol, situacion: 'activo', ultima: a, desde: a, invito: v.invito };
      quitarInvitacion(v); eq().personas.unshift(p); cambio({ que: 'acepto', quien: p.id });
      return p;
    }

    // ---------- Una persona del equipo ----------
    function abrePersona(id, nota) {
      var p = persona(id), usted = id === yo().id, tiene = p.situacion === 'activo';
      var porQueNo = usted ? t(p.fijo ? 'es_usted_fijo' : 'es_usted') : p.fijo ? t('es_fijo') : '';
      enPanel(h(p.nombre), (nota || '') +
        '<div class="persona-f"><span class="avatar avatar-56" aria-hidden="true">' + h(K.iniciales(p.nombre)) + '</span><div class="doble quiebra"><span>' + correoDe(p) + '</span>' + suAcceso(p) + '</div></div>' +
        datos([[t('rol'), elRol(p.rol)], [t('ultima_vez_que_entro'), h(momento(p.ultima))], [t('en_el_equipo_desde'), p.invito ? t('desde_e_invito', { fecha: K.fechaCorta(p.desde.dia), quien: persona(p.invito).nombre }) : h(K.fechaCorta(p.desde.dia))]]) +
        (porQueNo ? aviso('info', 'escudo', porQueNo) : '') + '<div class="bloque botones-panel">' +
        (!porQueNo && encendido() ? (tiene ? boton('eqp-rol', id, 'usuario', t('int.cambiar_rol')) : boton('eqp-devolver', id, 'usuario', t('int.reactivar'))) : '') +
        boton('eqp-nombre', id, 'nota', t(usted ? 'corregir_mi_nombre' : 'corregir_su_nombre')) +
        (!porQueNo && tiene ? discreto('eqp-quitar', id, 'x', t('quitar')) : '') +
        (!porQueNo && !encendido() ? '<p class="chico medio">' + t(tiene ? 'rol_todavia_no' : 'devolver_todavia_no') + '</p>' : '') + '</div>');
    }
    // Un paso de una persona: «Volver», el formulario y su botón. El título dice a quién: en el celular el panel tapa la lista.
    function paso(form, id, titulo, dentro, texto) {
      var volver = discreto('eqp-persona', id, 'izq', t('volver'));
      if (form !== 'eqp-nombre-nuevo' && enEspera(titulo, volver)) return;
      enPanel(titulo, volver + '<form id="' + form + '" class="bloque" data-form="' + form + '" data-id="' + h(id) + '" novalidate>' + dentro + '</form>', enviarCon(form, texto));
    }
    var acciones = {
      'eqp-cerrar': cerrar,
      'eqp-ver-mas': function (el) {
        var cual = el.getAttribute('data-lista'), antes = aLaVista[cual] || EQ.filas[cual];
        aLaVista[cual] = antes + EQ.filas[cual]; enfocar = '[data-fila="' + cual + '-' + antes + '"]';
        K.render();
      },
      'eqp-invitar': pideLosDatos,
      'eqp-invitacion': function (el) { abreInvitacion(el.getAttribute('data-id')); },
      'eqp-reenviar': function (el) { reenvia(el.getAttribute('data-id')); },
      'eqp-persona': function (el) { abrePersona(el.getAttribute('data-id')); },
      'eqp-rol': function (el) {
        var p = persona(el.getAttribute('data-id'));
        paso('eqp-rol-nuevo', p.id, t('rol_de', { nombre: p.nombre }), '<p>' + t('rol_de_hoy', { rol: nombreDelRol(p.rol) }) + '</p>' + eligeRol(p.rol) + (lasQueEnvio(p).length ? '<p class="medio">' + t('al_cambiar_de_rol') + '</p>' : '') + campoDelCodigo(), t('int.guardar_rol'));
      },
      'eqp-nombre': function (el) {
        var p = persona(el.getAttribute('data-id'));
        paso('eqp-nombre-nuevo', p.id, p.id === yo().id ? t('corregir_mi_nombre') : t('corregir_nombre_de', { nombre: p.nombre }), campo('eqp-nombre', 'nombre', 'nombre', 'nombre_nuevo_ayuda', p.nombre, ' maxlength="80"'), t('guardar_nombre'));
      },
      'eqp-devolver': function (el) {
        var p = persona(el.getAttribute('data-id'));
        paso('eqp-devolver-si', p.id, t('devolver_a', { nombre: p.nombre }), '<p>' + t('devolver_texto', { rol: nombreDelRol(p.rol) }) + '</p>' + campoDelCodigo(), t('int.reactivar'));
      },
      // Pregunta antes: volver a dar el acceso no es un toque, pide el código (EX-11).
      'eqp-quitar': function (el) {
        var p = persona(el.getAttribute('data-id'));
        K.dialogoV({
          titulo: K.rellenar(EQ.panel.quitar_titulo, { nombre: p.nombre }),
          cuerpo: '<p>' + t('quitar_texto') + '</p>' + (lasQueEnvio(p).length ? '<p>' + t('al_quitar') + '</p>' : '') + (encendido() ? '' : '<p class="medio">' + t('quitar_sin_devolver') + '</p>'),
          pie: '<button class="btn btn-3" type="button" data-accion="cerrar-dialogo">' + t('volver') + '</button><button class="btn btn-2" type="button" data-accion="eqp-quitar-si" data-id="' + h(p.id) + '">' + t('quitar') + '</button>',
        });
      },
      'eqp-quitar-si': function (el) {
        var p = persona(el.getAttribute('data-id'));
        K.cerrarDialogo();
        if (caso === 'sin_red') { abrePersona(p.id, aviso('error', 'alerta', t('id.sin_red'))); return; }
        A.cambiar(function () { p.situacion = 'sin_acceso'; cambio({ que: 'quito', a: p.id }); sinLasQueEnvio(p); });
        guardarY(p.id, 'quitado', { nombre: p.nombre });
      },
      'eqp-cancelar': function (el) {
        var v = invitacion(el.getAttribute('data-id')), p;
        if (caso === 'a_la_vez') {
          // Aceptó en el momento en que se cancelaba: vale una de las dos, entera, y quien llegó segundo ve cómo quedó.
          caso = '';
          A.cambiar(function () { p = acepta(v); });
          K.render(); abrePersona(p.id, aviso('error', 'alerta', t('acepto_antes', { nombre: p.nombre })));
          return;
        }
        A.cambiar(function () { quitarInvitacion(v); cambio({ que: 'cancelo' }); });
        guardarY('', 'invitacion_cancelada');
      },
      'eqp-copiar': function (el) {
        if (navigator.clipboard) navigator.clipboard.writeText(el.getAttribute('data-enlace')).catch(function () { /* el prototipo no lo necesita */ });
        capa().querySelector('[data-copiado]').innerHTML = K.estadoV('ok', 'check', t('int.copiado'));
      },
      'eqp-whatsapp': function () { capa().querySelector('[data-copiado]').textContent = 'En el prototipo no se abre WhatsApp. Ahí llega el enlace con un mensaje ya escrito.'; },
      'eqp-ver-invitacion': function (el) { salir(); invitada = el.getAttribute('data-id'); cerrar(); K.ir('/equipo/invitacion'); },
      'eqp-google': function () { K.ir('/equipo/invitacion/app'); },
      'eqp-preparar': function () { K.ir('/equipo/invitacion/clave'); },
      'eqp-abrir-app': function () { K.flotante('En el prototipo no se abre ninguna app. Escriba cualquier código de seis números.'); },
      'eqp-copiar-clave': function () { K.flotante(EQ.panel['eq.clave_copiada']); },
      'eqp-al-panel': function (el) {
        var id = el.getAttribute('data-id'), ruta = el.getAttribute('data-ruta');
        A.cambiar(function (e) { e.sesion = { papel: 'equipo', cuentaId: null, equipoId: id }; });
        K.ir(ruta);
      },
    };

    var formularios = {
      'eqp-datos': function (f) {
        var nombre = f.elements.nombre, correo = f.elements.correo;
        borrador = { nombre: nombre.value.trim(), correo: correo.value.trim(), rol: f.elements.rol.value };
        limpiar(f);
        if (!borrador.nombre) errorEn(nombre, t('nombre_falta')); else if (/[@:/]/.test(borrador.nombre)) errorEn(nombre, t('nombre_mal'));
        if (!/^\S+@\S+\.\S+$/.test(borrador.correo)) errorEn(correo, t('int.correo_falta'));
        var mal = f.querySelector('[aria-invalid]');
        if (mal) { mal.focus(); return; }
        if (!yaEsta(borrador.correo)) revisa();
      },
      'eqp-mandar': function (f) {
        if (!daElCodigo(f, true)) return;
        var v = { id: 'inv' + Date.now(), nombre: borrador.nombre, correo: borrador.correo, rol: borrador.rol, invito: yo().id, hecha: AHORA(), vence: venceEn(), correoEstado: caso === 'sin_correo' ? 'no_salio' : 'en_camino' };
        A.cambiar(function () { eq().invitaciones.push(v); cambio({ que: 'invito', a: v.id, rol: v.rol }); });
        borrador = {};
        K.render(); enlaceListo(v);
      },
      'eqp-otra-vez': function (f) {
        if (!daElCodigo(f, true)) return;
        var v = invitacion(f.getAttribute('data-id'));
        A.cambiar(function () {
          v.invito = yo().id; v.hecha = AHORA(); v.vence = venceEn(); v.correoEstado = caso === 'sin_correo' ? 'no_salio' : 'en_camino';
          quitarInvitacion(v); eq().invitaciones.push(v); cambio({ que: 'reenvio', a: v.id });
        });
        yaResuelto(v.correo);
        K.render(); enlaceListo(v);
      },
      'eqp-rol-nuevo': function (f) {
        var p = persona(f.getAttribute('data-id')), nuevo = f.elements.rol.value, antes = p.rol;
        if (nuevo === antes) { limpiar(f); errorDelEnvio(f, t('mismo_rol')); return; }
        if (!daElCodigo(f)) return;
        var otra = caso === 'a_la_vez' ? 'patricia' : '';
        // Otra persona que administra llegó primero: vale lo suyo, y esta ve cómo quedó.
        if (otra) { caso = ''; nuevo = nuevo === 'administrador' ? 'lector' : 'administrador'; }
        A.cambiar(function () {
          p.rol = nuevo; cambio({ que: 'rol', a: p.id, antes: antes, despues: nuevo, quien: otra || yo().id });
          if (nuevo !== 'administrador') sinLasQueEnvio(p);
        });
        if (otra) { K.render(); abrePersona(p.id, aviso('error', 'alerta', t('cambio_a_la_vez'))); return; }
        yaResuelto(p.correo);
        guardarY(p.id, 'rol_guardado', { nombre: p.nombre, rol: nombreDelRol(nuevo) });
      },
      'eqp-nombre-nuevo': function (f) {
        var p = persona(f.getAttribute('data-id')), c = f.elements.nombre, nuevo = c.value.trim(), antes = p.nombre;
        limpiar(f);
        if (!nuevo || /[@:/]/.test(nuevo)) { errorEn(c, t(nuevo ? 'nombre_mal' : 'nombre_falta')); c.focus(); return; }
        if (caso === 'sin_red') { errorDelEnvio(f, t('id.sin_red')); return; }
        if (nuevo !== antes) A.cambiar(function () { p.nombre = nuevo; cambio({ que: 'nombre', antes: antes, despues: nuevo }); });
        guardarY(p.id, 'nombre_guardado');
      },
      'eqp-devolver-si': function (f) {
        if (!daElCodigo(f)) return;
        var p = persona(f.getAttribute('data-id'));
        A.cambiar(function () { p.situacion = 'activo'; cambio({ que: 'devolvio', a: p.id }); });
        yaResuelto(p.correo);
        guardarY(p.id, 'int.reactivado', { nombre: p.nombre });
      },
      'eqp-aceptar': function (f) {
        if (!daElCodigo(f)) return;
        var p;
        A.cambiar(function () { p = acepta(laSuya()); });
        aceptada = p.id;
        K.ir('/equipo/invitacion/lista');
      },
    };

    // ---------- Lo que ve la persona invitada ----------
    // Sin haber entrado solo se dice que hay una invitación: ni quién invita, ni el rol, ni el correo. Entra con Google,
    // prepara su app o escribe su código, y acepta. Los demás casos se abren por su dirección (LEEME.md).
    var invitada = '', aceptada = '';
    function salir() { A.cambiar(function (e) { e.sesion = { papel: null, cuentaId: null }; }); }
    function laSuya() { return invitacion(invitada) || vigentes().filter(function (v) { return v.rol === 'revisor'; })[0] || vigentes()[0] || null; }
    function hoja(titulo, dentro) {
      return { sinMarco: true, html: '<div class="vitrina"><div class="pagina pagina-entrar"><div class="tarjeta bloque"><h1>' + titulo + '</h1>' + dentro + '</div></div></div>', montar: K.montarVitrina };
    }
    function conGoogle() { return '<button class="btn btn-3 btn-ancho" type="button" data-accion="eqp-google">' + ic('google') + t('ent.boton') + '</button>'; }
    function parrafo(clave, v) { return '<p class="medio">' + t(clave, v) + '</p>'; }
    function suInvitacion(v) { return datos([[t('inv.le_invita'), h(persona(v.invito).nombre)], [t('id.rol'), elRol(v.rol)], [t('id.vence'), h(momento(v.vence))]]); }
    function darElCodigo(texto) {
      return texto + '<form class="bloque" data-form="eqp-aceptar" novalidate><div class="campo"><label for="eqp-codigo">' + t('eq.codigo') + '</label><input class="entrada" id="eqp-codigo" name="codigo" inputmode="numeric" autocomplete="one-time-code" maxlength="7"></div>' +
        '<button class="btn btn-1 btn-ancho" type="submit">' + t('id.aceptar') + '</button></form>';
    }
    var CASOS = {
      entrar: function () { return hoja(t('inv.titulo'), parrafo('inv.entrar_texto') + conGoogle()); },
      app: function (v) {
        return hoja(t('inv.titulo'), suInvitacion(v) + '<h2>' + t('inv.primero_su_app') + '</h2><p>' + t('inv.por_que_su_app') + '</p>' + parrafo('inv.en_su_celular') +
          '<button class="btn btn-1 btn-ancho" type="button" data-accion="eqp-preparar">' + t('eq.anotar') + '</button>');
      },
      clave: function (v) {
        return hoja(t('inv.titulo'), suInvitacion(v) + darElCodigo('<h2>' + t('eq.anotar_titulo') + '</h2><p>' + t('eq.anotar_texto') + '</p>' +
          '<button class="btn btn-2 btn-ancho" type="button" data-accion="eqp-abrir-app">' + ic('celular') + t('eq.abrir_app') + '</button>' +
          '<div class="campo enlace-inv"><span class="rotulo-campo">' + t('eq.clave') + '</span><p class="enlace-inv__texto">JBSW Y3DP EHPK 3PXP</p><button class="btn btn-2 btn-ancho" type="button" data-accion="eqp-copiar-clave">' + ic('copiar') + t('eq.copiar_clave') + '</button></div>'));
      },
      codigo: function (v) { return hoja(t('inv.titulo'), suInvitacion(v) + darElCodigo('<p>' + t('eq.segundo_paso_texto') + '</p>')); },
      lista: function () {
        var p = persona(aceptada) || persona('diego'), revisa = EQ.roles[p.rol].ve.indexOf('cola') >= 0;
        return hoja(t('inv.lista', { nombre: p.nombre.split(' ')[0] }), '<p>' + t(revisa ? 'inv.puede_revisar' : 'inv.puede_ver_cifras') + '</p>' +
          '<button class="btn btn-1 btn-ancho" type="button" data-accion="eqp-al-panel" data-id="' + h(p.id) + '" data-ruta="' + (revisa ? '/equipo/cola' : '/equipo') + '">' + t(revisa ? 'inv.ir_a_revisar' : 'inv.ir_a_las_cifras') + '</button>');
      },
      otra: function () { return hoja(t('inv.otra.titulo'), parrafo('inv.otra.entro_con', { correo: EQ.cuentaDeAfuera }) + conGoogle()); },
      usada: function () { return hoja(t('inv.usada.titulo'), parrafo('inv.usada.texto') + conGoogle()); },
      'sin-acceso': function () { return hoja(t('inv.usada.titulo'), parrafo('inv.usada.sin_acceso')); },
      vencida: function () { return hoja(t('inv.vencida.titulo'), parrafo('inv.vencida.texto')); },
      cancelada: function () { return hoja(t('inv.cancelada.titulo'), parrafo('inv.cancelada.texto')); },
      'sin-efecto': function () { return hoja(t('inv.sin_efecto.titulo'), parrafo('inv.sin_efecto.texto')); },
      anterior: function () { return hoja(t('inv.anterior.titulo'), parrafo('inv.anterior.texto')); },
    };
    function vistaInvitacion(cual) {
      var v = laSuya();
      return (CASOS[!v && (cual === 'app' || cual === 'clave' || cual === 'codigo') ? 'vencida' : cual || 'entrar'] || CASOS.anterior)(v);
    }

    // En otra pantalla el panel se cierra y las listas vuelven a empezar.
    window.addEventListener('hashchange', function () { cerrar(); aLaVista = {}; }, { capture: true });
    // Lo que se escribe para invitar se guarda mientras se escribe.
    document.addEventListener('input', function (ev) {
      var f = ev.target.form;
      if (f && f.id === 'eqp-datos') borrador = { nombre: f.elements.nombre.value, correo: f.elements.correo.value, rol: f.elements.rol.value };
    });

    return { persona: persona, conAcceso: function () { return eq().personas.filter(function (p) { return p.situacion === 'activo'; }); }, vistaEquipo: vistaEquipo, vistaInvitacion: vistaInvitacion, acciones: acciones, formularios: formularios };
  };
})();

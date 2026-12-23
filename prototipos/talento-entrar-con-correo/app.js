// La entrada de Talento con el correo y un código (propuesta de la ronda R47). No hay servidor ni se
// envía nada: los controles de arriba deciden qué responde. El código que vale es el del correo.
(function () {
  'use strict';

  var CODIGO = '482913', ESPERA = 60, INTENTOS = 5;
  var T = {
    lados: {
      persona: { lema: 'Muestre su talento y consiga trabajo cerca de casa', bajada: 'Postular no le cuesta nada. Vea en qué va cada postulación.' },
      negocio: { lema: 'Encuentre talento cerca de su negocio', bajada: 'Publique sus avisos de trabajo y conozca a quienes postulan.' },
    },
    paraPostular: 'Entre para postular a Ayudante de cocina. Después vuelve al mismo aviso.',
    paraInvitacion: 'Pollería La Brasa le invita a su equipo. Entre con el correo al que le llegó la invitación.',
    desdeFacebook: 'Está dentro de Facebook, y desde ahí Google no deja entrar. Para usar Google, abra esta página en Chrome o en Safari.',
    errores: {
      vacio: 'Escriba su correo para enviarle el código.',
      incompleto: 'Al correo le falta una parte. Debe verse así: nombre@gmail.com.',
      corto: 'El código tiene 6 números. Escríbalos todos.',
      sinNombre: 'Escriba su nombre para seguir.',
      vencido: 'Ese código ya venció. Pida otro y escriba el nuevo.',
      sinIntentos: 'Ese código ya no sirve: se escribió mal 5 veces. Pida otro.',
      noSalio: 'No pudimos enviar el correo. Inténtelo otra vez en un momento o entre con Google.',
      noSalioFacebook: 'No pudimos enviar el correo. Inténtelo otra vez en un momento.',
      tope: 'Ya le enviamos varios códigos. Puede pedir otro en 40 minutos, o entrar con Google.',
      topeFacebook: 'Ya le enviamos varios códigos. Puede pedir otro en 40 minutos.',
      cerrado: 'Por ahora a Talento se entra con invitación. Si recibió una, entre con ese mismo correo.',
      suspendida: 'Su cuenta está suspendida y no puede entrar. Si cree que es un error, escríbanos a soporte.',
      googleNoAsegura: 'Para entrar con este correo, pídanos un código. Le llega ahí mismo.',
      sinRed: 'No hay internet. Lo que escribió sigue aquí. Vuelva a intentarlo cuando tenga conexión.',
    },
  };
  // Los errores de tecleo más comunes. En producción es una lista del catálogo, no del programa.
  var PARECIDOS = { 'gmial.com': 'gmail.com', 'gmai.com': 'gmail.com', 'gmail.con': 'gmail.com', 'gamil.com': 'gmail.com', 'hotmal.com': 'hotmail.com', 'hotmail.con': 'hotmail.com', 'outlok.com': 'outlook.com' };

  var app = document.getElementById('app'), caso = document.getElementById('caso'), origen = document.getElementById('origen');
  // Lo escrito sobrevive a que el celular cierre la página. En producción lo guarda la cookie del código.
  function guardado(k, v) { try { if (v === undefined) return sessionStorage.getItem('r47-' + k) || ''; sessionStorage.setItem('r47-' + k, v); } catch (e) { /* sin memoria, se sigue igual */ } return v || ''; }
  var lado = 'persona', correo = guardado('correo'), quedan = INTENTOS, faltan = 0, reloj = null, muerto = '', ultimo = '', preguntado = '';
  function enFacebook() { return origen.value === 'facebook'; }
  // Lo que tarda un servidor: el botón lo dice, no pierde el foco y no se toca dos veces.
  function esperando(boton, texto, despues) {
    if (boton.getAttribute('aria-disabled')) return;
    var antes = boton.textContent;
    boton.setAttribute('aria-disabled', 'true'); boton.setAttribute('aria-busy', 'true'); boton.textContent = texto;
    setTimeout(function () { boton.removeAttribute('aria-disabled'); boton.removeAttribute('aria-busy'); boton.textContent = antes; despues(); }, 600);
  }
  /** Lo que impide enviar un código, o nada si sale. */
  function porQueNoSale() {
    var e = T.errores, f = enFacebook();
    return { 'no-salio': f ? e.noSalioFacebook : e.noSalio, tope: f ? e.topeFacebook : e.tope, 'sin-red': e.sinRed }[caso.value] || '';
  }

  function h(x) { return String(x).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function ic(d) { return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>'; }
  var ICONO = {
    alerta: '<circle cx="12" cy="12" r="9"/><path d="M12 8v4.5M12 16h.01"/>',
    buscar: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    tienda: '<path d="M3 9 4.5 4h15L21 9"/><path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"/><path d="M5 12v9h14v-9"/>',
    entrar: '<path d="M14 4h5v16h-5"/><path d="M4 12h11m-4-4 4 4-4 4"/>',
  };
  function barra(icono, texto, href, actual) {
    return '<a href="' + href + '"' + (actual ? ' aria-current="page"' : '') + '><svg class="icono" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONO[icono] + '</svg><span>' + texto + '</span></a>';
  }
  function marco(dentro) {
    var L = '../../marca/logo/coddvisor-';
    return '<header class="cabecera" data-tema="oscuro"><p class="cabecera-privada">Servicio privado de Coddvisor. No es del Estado.</p><div class="cabecera-dentro">' +
      '<a class="marca" href="#entrar" aria-label="Coddvisor Talento, inicio"><span class="firma"><img class="marca-logotipo" src="' + L + 'logotipo-horizontal-fondo-oscuro.svg" alt=""><img class="marca-gato" src="' + L + 'isotipo-fondo-oscuro.svg" alt=""><span class="marca-divisor" aria-hidden="true"></span><span class="marca-nombre">Coddvisor</span><span class="marca-producto">Talento</span></span></a>' +
      '</div><div class="cabecera-franja" aria-hidden="true"></div></header><main class="vitrina"><div class="pagina pagina-entrar"><div class="tarjeta bloque-e">' + dentro + '</div></div></main>' +
      '<nav class="pp-barra" aria-label="Secciones">' + barra('buscar', 'Avisos', '#entrar') + barra('tienda', 'Para negocios', '#entrar') + barra('entrar', 'Entrar', '#entrar', true) + '</nav>';
  }
  function errorDelCampo(id) { return '<p class="error-campo" id="' + id + '" role="alert" hidden></p>'; }
  function decir(id, campo, texto) {
    var e = document.getElementById(id);
    e.hidden = !texto;
    e.innerHTML = texto ? ic(ICONO.alerta) + '<span>' + h(texto) + '</span>' : '';
    if (campo) { if (texto) campo.setAttribute('aria-invalid', 'true'); else campo.removeAttribute('aria-invalid'); }
  }

  // ---------- Paso 1: entrar ----------
  function verEntrar() {
    var l = T.lados[lado], fb = enFacebook();
    var google = '<button class="btn btn-3 btn-ancho btn-google" type="button" id="google"><img src="../../paquetes/ui-web/src/recursos/google-g.svg" alt="">Continuar con Google</button>';
    var conCorreo = '<form class="bloque-e" id="f-correo" novalidate><div class="campo"><label for="correo">Su correo</label>' +
      '<input class="entrada" id="correo" name="email" type="email" inputmode="email" autocomplete="email" autocapitalize="none" spellcheck="false" aria-describedby="correo-ayuda correo-error" value="' + h(correo) + '">' +
      errorDelCampo('correo-error') + '<p class="sugerencia" id="sugerencia" role="status"></p>' +
      '<p class="ayuda" id="correo-ayuda">Le llega un código de 6 números. No necesita contraseña.</p></div>' +
      '<div class="caja-e" id="no-salio" role="alert" hidden></div>' +
      '<button class="btn btn-1 btn-ancho" type="submit">Enviarme el código</button></form>';
    app.innerHTML = marco(
      '<div class="cabeza-e"><p class="ojo con-sello"><span class="sello-franja" aria-hidden="true"></span>' + h(l.lema) + '</p><h1 tabindex="-1">' + (origen.value === 'invitacion' ? 'Entre para ver su invitación' : 'Entre a Coddvisor Talento') + '</h1>' +
      '<p class="medio">' + h(origen.value === 'invitacion' ? T.paraInvitacion : origen.value === 'aviso' && lado === 'persona' ? T.paraPostular : l.bajada) + '</p></div>' +
      (origen.value === 'invitacion' ? '' : '<fieldset class="pildoras"><legend>¿Qué busca?</legend>' + pildora('persona', 'Busco trabajo') + pildora('negocio', 'Busco gente') + '</fieldset>') +
      // Dentro de Facebook, Google no deja entrar y el correo sí: va primero y solo.
      (fb ? conCorreo + '<p class="chico suave">' + h(T.desdeFacebook) + '</p>' : google + '<div class="o-sep"><span>o con su correo</span></div>' + conCorreo)
    );
    marcarPildora();
    var campo = document.getElementById('correo');
    campo.addEventListener('input', function () { correo = guardado('correo', campo.value); decir('correo-error', campo, ''); sugerir(); });
    document.getElementById('f-correo').addEventListener('submit', function (e) { e.preventDefault(); enviar(campo); });
    var g = document.getElementById('google');
    if (g) g.addEventListener('click', function () {
      if (caso.value === 'google') { avisar(T.errores.googleNoAsegura); return campo.focus({ preventScroll: true }); }
      location.hash = 'listo';
    });
    app.querySelectorAll('[name=quien]').forEach(function (r) {
      r.addEventListener('change', function () { lado = r.value; verEntrar(); app.querySelector('[name=quien]:checked').focus(); });
    });
    sugerir();
  }
  /** El aviso de la tarjeta, a la vista aunque la barra de abajo tape el final. */
  function avisar(texto) {
    var caja = document.getElementById('no-salio');
    caja.hidden = !texto;
    caja.innerHTML = texto ? ic(ICONO.alerta) + '<p>' + h(texto) + '</p>' : '';
    if (texto) caja.scrollIntoView({ block: 'center' });
  }
  function pildora(v, t) { return '<label><input type="radio" name="quien" value="' + v + '"' + (v === lado ? ' checked' : '') + '>' + t + '</label>'; }
  function marcarPildora() {
    var f = app.querySelector('.pildoras'); if (!f) return;
    var e = f.querySelector('label:has(input:checked)'), m = document.createElement('span');
    m.className = 'pildoras__marca'; m.setAttribute('aria-hidden', 'true');
    m.style.width = e.offsetWidth + 'px'; m.style.transform = 'translate(' + e.offsetLeft + 'px,' + e.offsetTop + 'px)';
    f.appendChild(m);
  }
  /** Pregunta mientras escribe, no al salir del campo: así el botón no se mueve bajo el dedo. */
  function sugerir() {
    var campo = document.getElementById('correo'), s = document.getElementById('sugerencia');
    var partes = campo.value.trim().split('@'), bien = PARECIDOS[(partes[1] || '').toLowerCase()];
    if (!bien) { s.innerHTML = ''; return false; }
    var completo = partes[0] + '@' + bien;
    s.innerHTML = '¿Quiso escribir <button class="enlace" type="button">' + h(completo) + '</button>?';
    s.querySelector('button').addEventListener('click', function () { campo.value = correo = guardado('correo', completo); s.innerHTML = ''; campo.focus(); });
    return true;
  }
  function enviar(campo) {
    correo = guardado('correo', campo.value.trim());
    var mal = !correo ? T.errores.vacio : /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(correo) ? '' : T.errores.incompleto;
    decir('correo-error', campo, mal); avisar('');
    if (mal) return campo.focus();
    // Un correo que parece mal escrito se pregunta una sola vez. El segundo toque lo envía como está.
    if (sugerir() && preguntado !== correo) { preguntado = correo; return document.querySelector('#sugerencia button').focus(); }
    esperando(document.querySelector('#f-correo [type=submit]'), 'Enviando…', function () {
      var falla = porQueNoSale();
      if (falla) return avisar(falla);
      nuevoCodigo(); location.hash = 'codigo';
    });
  }
  function nuevoCodigo() {
    quedan = INTENTOS; muerto = ''; ultimo = ''; faltan = ESPERA;
    clearInterval(reloj);
    reloj = setInterval(function () { faltan -= 1; if (faltan <= 0) clearInterval(reloj); pintarEspera(); }, 1000);
  }

  // ---------- Paso 2: el código ----------
  function verCodigo(aviso) {
    var casillas = ''; for (var i = 0; i < 6; i++) casillas += '<span aria-hidden="true"></span>';
    app.innerHTML = marco(
      '<div class="cabeza-e"><h1 tabindex="-1">Revise su correo</h1><p class="medio">Enviamos un código de 6 números a <span class="correo-e">' + h(correo || 'rosa.quispe@example.com') + '</span>.</p>' +
      '<p class="otro-listo" id="otro-listo" role="status"></p></div>' +
      '<form class="bloque-e" id="f-codigo" novalidate><div class="campo"><label for="codigo">Su código</label>' +
      '<div class="codigo-e" id="casillas">' + casillas + '<input id="codigo" name="codigo" type="text" inputmode="numeric" autocomplete="one-time-code" aria-describedby="codigo-ayuda codigo-error"></div>' +
      errorDelCampo('codigo-error') + '<p class="ayuda" id="codigo-ayuda">Vale 10 minutos. Si no lo ve, mire en «Spam» o «No deseado».</p></div>' +
      '<button class="btn btn-1 btn-ancho" type="submit" id="seguir">Entrar</button></form>' +
      '<div class="fila-e"><span id="otro"></span><a class="enlace chico" href="#entrar">Usar otro correo</a></div>'
    );
    var campo = document.getElementById('codigo');
    // El cursor va siempre al final: Retroceso borra la casilla marcada, y tocar otra no escribe en el medio.
    var alFinal = function () { campo.setSelectionRange(campo.value.length, campo.value.length); };
    ['focus', 'click', 'keyup'].forEach(function (x) { campo.addEventListener(x, alFinal); });
    campo.addEventListener('input', function () {
      var antes = campo.dataset.antes || '', v = campo.value.replace(/\D/g, '').slice(0, 6);
      campo.value = v; campo.dataset.antes = v;
      if (v === antes) return;
      pintarCodigo(campo);
      if (!muerto) decir('codigo-error', campo, '');
      if (v.length === 6) comprobar(campo);
    });
    document.getElementById('f-codigo').addEventListener('submit', function (e) { e.preventDefault(); if (muerto) pedirOtro(document.getElementById('seguir')); else comprobar(campo); });
    pintarCodigo(campo); pintarEspera(); campo.focus({ preventScroll: true });
    if (muerto) yaNoSirve(campo, muerto);
    if (aviso) setTimeout(function () { document.getElementById('otro-listo').textContent = aviso; }, 50);
  }
  function pintarCodigo(campo) {
    var caja = document.getElementById('casillas');
    caja.classList.remove('mal');
    caja.querySelectorAll('span').forEach(function (s, i) { s.textContent = campo.value[i] || ''; s.className = i === Math.min(campo.value.length, 5) ? 'aqui' : ''; });
  }
  function comprobar(campo) {
    var v = campo.value, e = T.errores;
    if (v.length < 6) { decir('codigo-error', campo, e.corto); return campo.focus(); }
    // El mismo código no gasta otro intento: el primero ya dijo que no.
    if (v === ultimo) return campo.focus();
    esperando(document.getElementById('seguir'), 'Revisando…', function () {
      if (caso.value === 'sin-red') return falla(campo, e.sinRed);
      if (caso.value === 'vencido') return yaNoSirve(campo, e.vencido);
      if (caso.value === 'equivocado' || v !== CODIGO) {
        ultimo = v; quedan -= 1;
        if (quedan <= 0) return yaNoSirve(campo, e.sinIntentos);
        return falla(campo, 'Ese no es el código que enviamos. ' + (quedan === 1 ? 'Le queda 1 intento.' : 'Le quedan ' + quedan + ' intentos.'));
      }
      if (caso.value === 'cerrado' || caso.value === 'suspendida') return falla(campo, e[caso.value]);
      clearInterval(reloj); faltan = 0; location.hash = 'nombre';
    });
  }
  function falla(campo, texto) {
    decir('codigo-error', campo, texto);
    document.getElementById('casillas').classList.add('mal');
    campo.focus({ preventScroll: true });
  }
  /** Un código muerto: lo que toca es pedir otro, así que eso pasa a ser el botón. */
  function yaNoSirve(campo, texto) {
    muerto = texto; faltan = 0; clearInterval(reloj);
    falla(campo, texto);
    document.getElementById('seguir').textContent = 'Enviarme otro código';
    document.getElementById('codigo-ayuda').hidden = true;
    pintarEspera();
  }
  function pedirOtro(boton) {
    esperando(boton, 'Enviando…', function () {
      var no = porQueNoSale();
      if (no) return falla(document.getElementById('codigo'), no);
      if (caso.value === 'vencido' || caso.value === 'equivocado') caso.value = 'bien';
      nuevoCodigo(); verCodigo('Le enviamos otro código. El anterior ya no vale.');
    });
  }
  function pintarEspera() {
    var o = document.getElementById('otro');
    if (!o) return;
    if (muerto) { o.innerHTML = ''; return; }
    if (faltan > 0) { o.innerHTML = '<span class="espera-e">Puede pedir otro en ' + (faltan >= 60 ? '1:00' : '0:' + (faltan < 10 ? '0' : '') + faltan) + '</span>'; return; }
    o.innerHTML = '<button class="enlace chico" type="button">Enviarme otro código</button>';
    o.firstChild.addEventListener('click', function (e) { pedirOtro(e.currentTarget); });
  }

  // ---------- Paso 3: el nombre, solo la primera vez ----------
  function verNombre() {
    app.innerHTML = marco(
      '<div class="cabeza-e"><h1 tabindex="-1">¿Cómo se llama?</h1><p class="medio">Así cada quien sabe con quién trata. Se lo preguntamos una sola vez.</p></div>' +
      '<form class="bloque-e" id="f-nombre" novalidate><div class="campo"><label for="nombre">Nombre y apellido</label>' +
      '<input class="entrada" id="nombre" name="name" type="text" autocomplete="name" autocapitalize="words" maxlength="120" aria-describedby="nombre-error" value="' + h(guardado('nombre')) + '">' + errorDelCampo('nombre-error') + '</div>' +
      '<button class="btn btn-1 btn-ancho" type="submit">Seguir</button></form>'
    );
    var campo = document.getElementById('nombre');
    campo.addEventListener('input', function () { guardado('nombre', campo.value); decir('nombre-error', campo, ''); });
    document.getElementById('f-nombre').addEventListener('submit', function (e) {
      e.preventDefault();
      if (!campo.value.trim()) { decir('nombre-error', campo, T.errores.sinNombre); return campo.focus(); }
      if (caso.value === 'sin-red') { decir('nombre-error', campo, T.errores.sinRed); return campo.focus(); }
      location.hash = 'listo';
    });
    campo.focus({ preventScroll: true });
  }

  // ---------- El correo, y después de entrar ----------
  function verCorreo() {
    app.innerHTML = '<main class="buzon"><h1 tabindex="-1">Su código para entrar a Coddvisor Talento</h1><div class="buzon__de"><img src="../../marca/logo/coddvisor-isotipo-fondo-oscuro.svg" alt=""><div><b>Coddvisor Talento</b>para ' + h(correo || 'rosa.quispe@example.com') + '</div></div><div class="buzon__carta" id="carta"></div></main>';
    fetch('correo.html').then(function (r) { return r.text(); }).then(function (t) {
      var d = new DOMParser().parseFromString(t, 'text/html'), carta = document.getElementById('carta');
      if (carta) carta.attachShadow({ mode: 'open' }).append.apply(carta.shadowRoot, Array.from(d.body.childNodes));
    });
  }
  function verListo() {
    app.innerHTML = marco('<div class="cabeza-e"><h1 tabindex="-1">Listo, ya entró</h1><p class="medio">' +
      (origen.value === 'invitacion' ? 'De aquí vuelve a la invitación, a aceptarla.' : origen.value === 'aviso' ? 'De aquí vuelve al aviso de Ayudante de cocina, a terminar de postular.' : lado === 'persona' ? 'De aquí pasa a Mi cuenta. Ahí completa su perfil, que sirve para todas sus postulaciones.' : 'De aquí pasa a Mi cuenta, a registrar su negocio.') +
      '</p></div><a class="btn btn-3 btn-ancho" href="#entrar">Ver la entrada otra vez</a>');
  }

  var TITULOS = { entrar: 'Entre a Coddvisor Talento', codigo: 'Revise su correo', correo: 'El correo que llega', nombre: '¿Cómo se llama?', listo: 'Listo, ya entró' };
  var PASOS = { entrar: verEntrar, codigo: verCodigo, correo: verCorreo, nombre: verNombre, listo: verListo };
  var primera = true;
  function pintar() {
    var paso = PASOS[location.hash.slice(1)] ? location.hash.slice(1) : 'entrar';
    document.querySelectorAll('#pasos a').forEach(function (a) { if (a.hash === '#' + paso) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current'); });
    document.title = TITULOS[paso] + ' (maqueta)';
    // La barra de abajo guarda su lugar: sin esto tapa el final de la pantalla.
    document.body.classList.toggle('con-barra', paso !== 'correo');
    PASOS[paso]();
    window.scrollTo(0, 0);
    // En un paso sin campo, el foco va al título, para que un lector diga dónde está.
    if (!primera && !app.contains(document.activeElement)) app.querySelector('h1').focus({ preventScroll: true });
    primera = false;
  }
  window.addEventListener('hashchange', pintar);
  origen.addEventListener('change', pintar);
  caso.addEventListener('change', function () { quedan = INTENTOS; muerto = ''; ultimo = ''; pintar(); });
  document.getElementById('tema').addEventListener('click', function (e) {
    var oscuro = document.documentElement.dataset.tema !== 'oscuro';
    document.documentElement.dataset.tema = oscuro ? 'oscuro' : 'claro';
    e.target.textContent = oscuro ? 'Ver en claro' : 'Ver en oscuro';
  });
  pintar();
})();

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
    desdeFacebook: 'Está dentro de Facebook, y desde ahí Google no deja entrar. Para usar Google, abra esta página en Chrome o en Safari.',
    errores: {
      vacio: 'Escriba su correo para enviarle el código.',
      incompleto: 'Al correo le falta una parte. Debe verse así: nombre@gmail.com.',
      corto: 'El código tiene 6 números. Escríbalos todos.',
      sinNombre: 'Escriba su nombre para seguir.',
      vencido: 'Ese código ya venció. Pida otro y escriba el nuevo.',
      sinIntentos: 'Ese código ya no sirve: se escribió mal 5 veces. Pida otro.',
      noSalio: 'No pudimos enviar el correo. Inténtelo otra vez en un momento o entre con Google.',
      sinRed: 'No hay internet. Lo que escribió sigue aquí. Vuelva a intentarlo cuando tenga conexión.',
    },
  };
  // Los errores de tecleo más comunes. En producción es una lista del catálogo, no del programa.
  var PARECIDOS = { 'gmial.com': 'gmail.com', 'gmai.com': 'gmail.com', 'gmail.con': 'gmail.com', 'gamil.com': 'gmail.com', 'hotmal.com': 'hotmail.com', 'hotmail.con': 'hotmail.com', 'outlok.com': 'outlook.com' };

  var app = document.getElementById('app'), caso = document.getElementById('caso'), origen = document.getElementById('origen');
  var lado = 'persona', correo = '', quedan = INTENTOS, faltan = 0, reloj = null, muerto = false;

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
    var l = T.lados[lado], fb = origen.value === 'facebook';
    var google = '<button class="btn btn-3 btn-ancho btn-google" type="button" id="google"><img src="../../paquetes/ui-web/src/recursos/google-g.svg" alt="">Continuar con Google</button>';
    var conCorreo = '<form class="bloque-e" id="f-correo" novalidate><div class="campo"><label for="correo">Su correo</label>' +
      '<input class="entrada" id="correo" name="email" type="email" inputmode="email" autocomplete="email" autocapitalize="none" spellcheck="false" aria-describedby="correo-ayuda correo-error" value="' + h(correo) + '">' +
      errorDelCampo('correo-error') + '<p class="sugerencia" id="sugerencia" hidden></p>' +
      '<p class="ayuda" id="correo-ayuda">Le llega un código de 6 números. No necesita contraseña.</p></div>' +
      '<div class="caja-e" id="no-salio" role="alert" hidden></div>' +
      '<button class="btn btn-1 btn-ancho" type="submit">Enviarme el código</button></form>';
    app.innerHTML = marco(
      '<div class="cabeza-e"><p class="ojo con-sello"><span class="sello-franja" aria-hidden="true"></span>' + h(l.lema) + '</p><h1 tabindex="-1">Entre a Coddvisor Talento</h1>' +
      '<p class="medio">' + h(origen.value === 'aviso' && lado === 'persona' ? T.paraPostular : l.bajada) + '</p></div>' +
      '<fieldset class="pildoras"><legend>¿Qué busca?</legend>' + pildora('persona', 'Busco trabajo') + pildora('negocio', 'Busco gente') + '</fieldset>' +
      // Dentro de Facebook, Google no deja entrar y el correo sí: va primero y solo.
      (fb ? conCorreo + '<p class="chico suave">' + h(T.desdeFacebook) + '</p>' : google + '<div class="o-sep"><span>o con su correo</span></div>' + conCorreo)
    );
    marcarPildora();
    var campo = document.getElementById('correo');
    campo.addEventListener('blur', sugerir);
    campo.addEventListener('input', function () { correo = campo.value; decir('correo-error', campo, ''); });
    document.getElementById('f-correo').addEventListener('submit', function (e) { e.preventDefault(); enviar(campo); });
    var g = document.getElementById('google');
    if (g) g.addEventListener('click', function () { location.hash = 'listo'; });
    app.querySelectorAll('[name=quien]').forEach(function (r) {
      r.addEventListener('change', function () { lado = r.value; verEntrar(); app.querySelector('[name=quien]:checked').focus(); });
    });
  }
  function pildora(v, t) { return '<label><input type="radio" name="quien" value="' + v + '"' + (v === lado ? ' checked' : '') + '>' + t + '</label>'; }
  function marcarPildora() {
    var f = app.querySelector('.pildoras'), e = f.querySelector('label:has(input:checked)'), m = document.createElement('span');
    m.className = 'pildoras__marca'; m.setAttribute('aria-hidden', 'true');
    m.style.width = e.offsetWidth + 'px'; m.style.transform = 'translate(' + e.offsetLeft + 'px,' + e.offsetTop + 'px)';
    f.appendChild(m);
  }
  function sugerir() {
    var campo = document.getElementById('correo'), s = document.getElementById('sugerencia');
    if (!campo || !s) return;
    var partes = campo.value.trim().split('@'), bien = PARECIDOS[(partes[1] || '').toLowerCase()];
    s.hidden = !bien;
    if (!bien) return;
    var completo = partes[0] + '@' + bien;
    s.innerHTML = '¿Quiso escribir <button class="enlace" type="button">' + h(completo) + '</button>?';
    s.querySelector('button').addEventListener('click', function () { campo.value = correo = completo; s.hidden = true; campo.focus(); });
  }
  function enviar(campo) {
    correo = campo.value.trim();
    var mal = !correo ? T.errores.vacio : /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(correo) ? '' : T.errores.incompleto;
    decir('correo-error', campo, mal);
    if (mal) return campo.focus();
    var falla = caso.value === 'no-salio' ? T.errores.noSalio : caso.value === 'sin-red' ? T.errores.sinRed : '', caja = document.getElementById('no-salio');
    caja.hidden = !falla;
    caja.innerHTML = falla ? ic(ICONO.alerta) + '<p>' + h(falla) + '</p>' : '';
    if (falla) return;
    nuevoCodigo();
    location.hash = 'codigo';
  }
  function nuevoCodigo() {
    quedan = INTENTOS; muerto = false; faltan = ESPERA;
    clearInterval(reloj);
    reloj = setInterval(function () { faltan -= 1; if (faltan <= 0) clearInterval(reloj); pintarEspera(); }, 1000);
  }

  // ---------- Paso 2: el código ----------
  function verCodigo() {
    if (!faltan && !muerto) nuevoCodigo();
    var casillas = ''; for (var i = 0; i < 6; i++) casillas += '<span aria-hidden="true"></span>';
    app.innerHTML = marco(
      '<div class="cabeza-e"><h1 tabindex="-1">Revise su correo</h1><p class="medio">Enviamos un código de 6 números a <span class="correo-e">' + h(correo || 'rosa.quispe@example.com') + '</span>.</p></div>' +
      '<form class="bloque-e" id="f-codigo" novalidate><div class="campo"><label for="codigo">Su código</label>' +
      '<div class="codigo-e" id="casillas">' + casillas + '<input id="codigo" name="codigo" type="text" inputmode="numeric" autocomplete="one-time-code" aria-describedby="codigo-ayuda codigo-error"></div>' +
      errorDelCampo('codigo-error') + '<p class="ayuda" id="codigo-ayuda">Vale 10 minutos. Si no lo ve, mire en «Spam» o «No deseado».</p></div>' +
      '<button class="btn btn-1 btn-ancho" type="submit">Entrar</button></form>' +
      '<div class="fila-e"><span id="otro"></span><a class="enlace chico" href="#entrar">Usar otro correo</a></div>'
    );
    var campo = document.getElementById('codigo');
    campo.addEventListener('input', function () {
      campo.value = campo.value.replace(/\D/g, '').slice(0, 6);
      pintarCodigo(campo); decir('codigo-error', campo, '');
      if (campo.value.length === 6) comprobar(campo);
    });
    document.getElementById('f-codigo').addEventListener('submit', function (e) { e.preventDefault(); comprobar(campo); });
    pintarCodigo(campo); pintarEspera(); campo.focus({ preventScroll: true });
  }
  function pintarCodigo(campo) {
    var caja = document.getElementById('casillas');
    caja.classList.remove('mal');
    caja.querySelectorAll('span').forEach(function (s, i) { s.textContent = campo.value[i] || ''; s.className = i === Math.min(campo.value.length, 5) ? 'aqui' : ''; });
  }
  function comprobar(campo) {
    var v = campo.value, e = T.errores, mal = '';
    if (caso.value === 'sin-red') mal = e.sinRed;
    else if (muerto) mal = e.sinIntentos;
    else if (v.length < 6) mal = e.corto;
    else if (caso.value === 'vencido') { mal = e.vencido; faltan = 0; pintarEspera(); }
    else if (caso.value === 'equivocado' || v !== CODIGO) {
      quedan -= 1;
      if (quedan <= 0) { muerto = true; faltan = 0; pintarEspera(); mal = e.sinIntentos; }
      else mal = 'Ese no es el código que enviamos. ' + (quedan === 1 ? 'Le queda 1 intento.' : 'Le quedan ' + quedan + ' intentos.');
    }
    if (!mal) { clearInterval(reloj); faltan = 0; location.hash = 'nombre'; return; }
    decir('codigo-error', campo, mal);
    document.getElementById('casillas').classList.add('mal');
    campo.focus(); campo.select();
  }
  function pintarEspera() {
    var o = document.getElementById('otro');
    if (!o) return;
    if (faltan > 0) { o.innerHTML = '<span class="espera-e">Puede pedir otro en 0:' + (faltan < 10 ? '0' : '') + Math.min(faltan, 59) + '</span>'; return; }
    o.innerHTML = '<button class="enlace chico" type="button">Enviar otro código</button>';
    o.firstChild.addEventListener('click', function () { nuevoCodigo(); verCodigo(); });
  }

  // ---------- Paso 3: el nombre, solo la primera vez ----------
  function verNombre() {
    app.innerHTML = marco(
      '<div class="cabeza-e"><h1 tabindex="-1">¿Cómo se llama?</h1><p class="medio">Así cada quien sabe con quién trata. Se lo preguntamos una sola vez.</p></div>' +
      '<form class="bloque-e" id="f-nombre" novalidate><div class="campo"><label for="nombre">Nombre y apellido</label>' +
      '<input class="entrada" id="nombre" name="name" type="text" autocomplete="name" autocapitalize="words" maxlength="120" aria-describedby="nombre-error">' + errorDelCampo('nombre-error') + '</div>' +
      '<button class="btn btn-1 btn-ancho" type="submit">Seguir</button></form>'
    );
    var campo = document.getElementById('nombre');
    campo.addEventListener('input', function () { decir('nombre-error', campo, ''); });
    document.getElementById('f-nombre').addEventListener('submit', function (e) {
      e.preventDefault();
      if (!campo.value.trim()) { decir('nombre-error', campo, T.errores.sinNombre); return campo.focus(); }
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
      (origen.value === 'aviso' ? 'De aquí vuelve al aviso de Ayudante de cocina, a terminar de postular.' : lado === 'persona' ? 'De aquí pasa a Mi cuenta. Ahí completa su perfil, que sirve para todas sus postulaciones.' : 'De aquí pasa a Mi cuenta, a registrar su negocio.') +
      '</p></div><a class="btn btn-3 btn-ancho" href="#entrar">Ver la entrada otra vez</a>');
  }

  var PASOS = { entrar: verEntrar, codigo: verCodigo, correo: verCorreo, nombre: verNombre, listo: verListo };
  function pintar() {
    var paso = PASOS[location.hash.slice(1)] ? location.hash.slice(1) : 'entrar';
    document.querySelectorAll('#pasos a').forEach(function (a) { if (a.hash === '#' + paso) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current'); });
    PASOS[paso]();
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', pintar);
  origen.addEventListener('change', pintar);
  caso.addEventListener('change', function () { quedan = INTENTOS; muerto = false; pintar(); });
  document.getElementById('tema').addEventListener('click', function (e) {
    var oscuro = document.documentElement.dataset.tema !== 'oscuro';
    document.documentElement.dataset.tema = oscuro ? 'oscuro' : 'claro';
    e.target.textContent = oscuro ? 'Ver en claro' : 'Ver en oscuro';
  });
  pintar();
})();

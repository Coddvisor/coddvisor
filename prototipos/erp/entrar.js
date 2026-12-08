/* Coddvisor ERP, maqueta: entrar, el código del correo y elegir negocio.
   Los textos siguen los del catálogo de sistema/diseno/textos/es-PE.json
   (entrar.*, negocios.*). En la maqueta todo correo y contraseña sirven. */

(function () {
  'use strict';
  var C = window.C, D = window.MAQUETA, e = C.e;

  // Datos de entrar (RF-NEG-01, RF-NEG-02 y RNF-SEG-03). En el sistema salen de la configuración
  // del acceso, no del programa.
  Object.assign(window.MAQUETA, {
    // El código que llega al correo: cuántos minutos vale y a los cuántos segundos se puede pedir otro.
    codigoCorreo: { venceMin: 10, otroEnSeg: 30 },
    // La contraseña: su largo mínimo. «robadasDePrueba» es solo de la maqueta: las que toma como
    // robadas. El sistema compara cada contraseña nueva con las listas de contraseñas robadas.
    clave: { minimo: 15, robadasDePrueba: ['123456789012345', 'contraseña123456', 'qwertyuiopasdfgh'] },
    // Solo de la maqueta: el código que simula cada caso. Cualquier otro de 6 números sirve.
    codigosDePrueba: { noCoincide: '000000', vencido: '999999' }
  });

  function marcoEntrar(cuerpo) {
    return '<div class="entrar">' +
      '<div class="franja" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>' +
      '<div class="entrar__cuerpo"><div class="entrar__caja">' + C.logotipo('entrar__logo') + cuerpo + '</div></div>' +
      '<footer class="entrar__pie"><a href="#privacidad">Privacidad</a><a href="#ayuda-entrar">Ayuda</a><span>Coddvisor, hecho en el Perú</span></footer>' +
      '</div>';
  }

  C.marcoEntrar = marcoEntrar;

  /* ---------- Entrar ---------- */
  C.ruta('entrar', function () {
    C.E.sesion.alta = null;
    C.pantallaSola({
      titulo: 'Entrar',
      html: marcoEntrar(
        '<div class="bloque" style="gap:8px"><h1 tabindex="-1">Entre a su negocio</h1><p class="bajada">Use su cuenta de Google o su correo.</p></div>' +
        '<div class="bloque" style="gap:12px">' +
          '<button class="btn btn-2 btn-ancho" data-accion="entrar-google">' + C.ic('google') + 'Continuar con Google</button>' +
          '<div id="google-caido" aria-live="polite"></div>' +
          '<p class="campo__nota">Con Google, Coddvisor recibe su nombre, su correo, el enlace a su foto y el número de su cuenta de Google. Google no ve sus ventas.</p>' +
        '</div>' +
        '<div class="separar">o con su correo</div>' +
        '<form class="bloque" id="form-entrar" novalidate>' +
          '<div id="entrar-error" aria-live="polite"></div>' +
          '<div class="campo"><label for="correo">Correo</label><div class="control-ico">' + C.ic('mail') +
            '<input class="control" id="correo" type="email" inputmode="email" autocomplete="username" value="' + e(C.E.sesion.correo || '') + '" placeholder="nombre@correo.com"></div></div>' +
          '<div class="campo"><div class="campo__fila"><label for="clave" class="campo__rotulo">Contraseña</label><a class="enlace chico" href="#olvide">Olvidé mi contraseña</a></div>' +
            '<div class="control-ico">' + C.ic('lock') + '<input class="control" id="clave" type="password" autocomplete="current-password" style="padding-right:96px">' +
            '<button type="button" class="btn-ico control-fin" data-accion="mostrar-clave" aria-pressed="false" style="width:auto;padding:0 12px;font-size:14px;font-weight:500;color:var(--enlace)">Mostrar</button></div></div>' +
          '<button class="btn btn-principal btn-ancho" type="submit">Entrar</button>' +
        '</form>' +
        '<p class="medio">¿Todavía no usa Coddvisor? <a class="enlace" href="#abrir">Abra su negocio</a></p>' +
        '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>En la maqueta sirve cualquier correo y contraseña. Escriba «error» como contraseña para ver el aviso.</span></p>'
      ),
      alMontar: function (raiz) {
        raiz.querySelector('#form-entrar').addEventListener('submit', function (ev) {
          ev.preventDefault();
          var correo = raiz.querySelector('#correo'), clave = raiz.querySelector('#clave'), caja = raiz.querySelector('#entrar-error');
          var msg = '';
          if (!correo.value.trim() || !clave.value) msg = 'Escriba su correo y su contraseña.';
          else if (clave.value === 'error') msg = 'El correo o la contraseña no coinciden. Revise los dos y vuelva a intentar.';
          correo.setAttribute('aria-invalid', String(!!msg && !correo.value.trim()));
          clave.setAttribute('aria-invalid', String(!!msg));
          if (msg) {
            caja.innerHTML = '<p class="aviso error" role="alert">' + C.ic('alert', 'ic-16') + '<span>' + e(msg) + '</span></p>';
            (correo.value.trim() ? clave : correo).focus();
            return;
          }
          var btn = ev.target.querySelector('[type="submit"]');
          btn.textContent = 'Entrando…'; btn.setAttribute('aria-disabled', 'true');
          C.E.sesion.correo = correo.value.trim(); C.guardar();
          setTimeout(function () { C.ir('codigo'); }, 450);
        });
      }
    });
  });

  C.ruta('olvide', function () {
    C.pantallaSola({
      titulo: 'Olvidé mi contraseña',
      html: marcoEntrar(
        '<a class="volver" href="#entrar">' + C.ic('arrow-left', 'ic-16') + 'Volver</a>' +
        '<div class="bloque" style="gap:8px"><h1 tabindex="-1">Cambie su contraseña</h1><p class="bajada">Le enviamos un enlace a su correo. Vale por 30 minutos.</p></div>' +
        '<form class="bloque" id="form-olvide" novalidate><div class="campo"><label for="correo-o">Correo</label>' +
        '<input class="control" id="correo-o" type="email" autocomplete="username" value="' + e(C.E.sesion.correo || '') + '"></div>' +
        '<div id="olvide-ok" class="bloque" aria-live="polite"></div>' +
        '<button class="btn btn-principal btn-ancho" type="submit">Enviar el enlace</button></form>'
      ),
      alMontar: function (raiz) {
        raiz.querySelector('#form-olvide').addEventListener('submit', function (ev) {
          ev.preventDefault();
          var c = raiz.querySelector('#correo-o').value.trim();
          raiz.querySelector('#olvide-ok').innerHTML = c
            ? '<p class="aviso ok">' + C.ic('circle-check', 'ic-16') + '<span>Listo. Si ' + e(c) + ' tiene un negocio en Coddvisor, el enlace ya va en camino. Revise también la carpeta de correo no deseado.</span></p>' +
              '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>En la maqueta no sale ningún correo. <a class="enlace" href="#clave-nueva">Abrir el enlace del correo</a></span></p>'
            : '<p class="aviso error" role="alert">' + C.ic('alert', 'ic-16') + '<span>Escriba el correo con el que entra a Coddvisor.</span></p>';
          if (c) { C.E.sesion.correo = c; C.guardar(); }
        });
      }
    });
  });

  /* ---------- La contraseña nueva ----------
     Ola 0. A esta pantalla llega quien abre el enlace de «Olvidé mi contraseña»: quien la cambia y
     quien entraba con Google y nunca puso una. La contraseña que aparece en una lista de
     contraseñas robadas se rechaza, al crearla y al cambiarla, y se explica por qué
     (RF-NEG-02 y RNF-SEG-03). */
  C.claveRobada = function (clave) { return D.clave.robadasDePrueba.indexOf(String(clave).trim().toLowerCase()) >= 0; };
  C.avisoClaveRobada = function () {
    return '<p class="aviso error" role="alert">' + C.ic('alert', 'ic-16') + '<span><b>Elija otra contraseña.</b> La que escribió aparece en una lista de contraseñas robadas que circula por internet. ' +
      'Son las primeras que prueba quien quiere entrar a un negocio ajeno. Si la usa en otro lugar, cámbiela también ahí.</span></p>';
  };
  // El medidor de una contraseña nueva: cuenta las letras. Si se rechazó por robada, lo marca hasta que la cambie.
  C.medirClave = function (clave, barra, nota) {
    var min = D.clave.minimo, vacia = nota.textContent;
    clave.addEventListener('input', function () {
      var n = clave.value.length;
      barra.style.width = Math.min(100, n / min * 100) + '%';
      barra.className = n >= min ? 'lleno' : '';
      nota.textContent = n === 0 ? vacia : n < min ? 'Lleva ' + n + ' de ' + min + '. Una frase es más fácil de recordar.' : 'Bien. Es larga y fácil de recordar.';
    });
    return { robada: function () { barra.style.width = '100%'; barra.className = 'mal'; nota.textContent = 'Pruebe con una frase suya, que no use en ningún otro lugar.'; } };
  };
  C.notaClaveMaqueta = function () { return 'Para ver una contraseña robada, escriba ' + D.clave.robadasDePrueba[0] + '.'; };

  C.ruta('clave-nueva', function () {
    var correo = C.E.sesion.correo || C.persona('rq').correo, oculto = correo.replace(/^(.)[^@]*/, '$1***');
    C.pantallaSola({
      titulo: 'Contraseña nueva',
      html: marcoEntrar(
        '<a class="volver" href="#entrar">' + C.ic('arrow-left', 'ic-16') + 'Volver a entrar</a>' +
        '<div class="bloque" style="gap:8px"><h1 tabindex="-1">Ponga su contraseña nueva</h1><p class="bajada">Es para entrar con <b class="peso">' + e(oculto) + '</b> cuando no usa Google.</p></div>' +
        '<form class="bloque" id="form-clave" novalidate>' +
          '<div id="clave-error" aria-live="polite"></div>' +
          '<div class="campo"><label for="clave">Contraseña nueva</label>' +
            '<div class="control-ico">' + C.ic('lock') + '<input class="control" id="clave" type="password" autocomplete="new-password" aria-describedby="clave-nota" data-foco style="padding-right:96px">' +
            '<button type="button" class="btn-ico control-fin" data-accion="mostrar-clave" aria-pressed="false" style="width:auto;padding:0 12px;font-size:14px;font-weight:500;color:var(--enlace)">Mostrar</button></div>' +
            '<div class="medidor" aria-hidden="true"><i id="clave-barra"></i></div>' +
            '<span class="campo__nota" id="clave-nota">Al menos ' + D.clave.minimo + ' letras. Puede ser una frase. Puede pegarla.</span></div>' +
          '<button class="btn btn-principal btn-ancho" type="submit">Guardar mi contraseña</button>' +
        '</form>' +
        '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>En la maqueta sirve cualquier contraseña larga. ' + e(C.notaClaveMaqueta()) + '</span></p>'
      ),
      alMontar: function (raiz) {
        var clave = raiz.querySelector('#clave'), caja = raiz.querySelector('#clave-error');
        var medidor = C.medirClave(clave, raiz.querySelector('#clave-barra'), raiz.querySelector('#clave-nota'));
        raiz.querySelector('#form-clave').addEventListener('submit', function (ev) {
          ev.preventDefault();
          var corta = clave.value.length < D.clave.minimo, robada = !corta && C.claveRobada(clave.value);
          clave.setAttribute('aria-invalid', String(corta || robada));
          if (corta) { caja.innerHTML = '<p class="aviso error" role="alert">' + C.ic('alert', 'ic-16') + '<span>La contraseña necesita al menos ' + D.clave.minimo + ' letras. Pruebe con una frase.</span></p>'; clave.focus(); return; }
          if (robada) { caja.innerHTML = C.avisoClaveRobada(); medidor.robada(); clave.select(); return; }
          C.ir('entrar');
          C.aviso('Guardamos su contraseña nueva. Ya puede entrar con ella.', { icono: 'lock' });
        });
      }
    });
  });

  C.acciones['mostrar-clave'] = function (b) {
    var i = document.getElementById('clave'), ver = i.type === 'password';
    i.type = ver ? 'text' : 'password';
    b.textContent = ver ? 'Ocultar' : 'Mostrar';
    b.setAttribute('aria-pressed', String(ver));
  };
  C.acciones['entrar-google'] = function () {
    var per = C.persona('rq');
    C.panel({
      titulo: 'Elija una cuenta de Google',
      html: '<p class="medio">Así entra a Coddvisor. En la maqueta, Google es un dibujo.</p>' +
        '<div class="lista-simple tarjeta-plana">' +
        '<button class="negocio" style="padding:16px;border-radius:0" data-accion="google-cuenta"><span class="avatar">' + e(per.iniciales) + '</span><span class="negocio__texto"><b>' + e(per.nombre) + '</b><span>' + e(per.correo) + '</span></span>' + C.ic('chevron-right', 'ic-16') + '</button>' +
        '<button class="negocio" style="padding:16px;border-radius:0" data-accion="google-otra"><span class="avatar" style="background:var(--superficie);color:var(--tinta)">' + C.ic('user', 'ic-16') + '</span><span class="negocio__texto"><b>Usar otra cuenta</b></span>' + C.ic('chevron-right', 'ic-16') + '</button>' +
        C.filaGoogleCaido('google-caido') +
        '</div>'
    });
  };
  // Solo de la maqueta: la fila del dibujo de Google que deja ver qué pasa si Google no responde.
  // La usan Entrar y Abra su negocio (alta.js), cada uno con su acción.
  C.filaGoogleCaido = function (accion) {
    return '<button class="negocio" style="padding:16px;border-radius:0" data-accion="' + accion + '"><span class="avatar" style="background:var(--superficie);color:var(--tinta)">' + C.ic('wifi-off', 'ic-16') + '</span>' +
      '<span class="negocio__texto"><b>Google no responde</b><span>Solo en la maqueta: vea cómo sigue sin Google.</span></span>' + C.ic('chevron-right', 'ic-16') + '</button>';
  };
  // RF-NEG-01: Google no responde. Se ofrece entrar con correo y contraseña (RF-NEG-02),
  // y el correo que la persona ya escribió sigue en su sitio.
  C.acciones['google-caido'] = function () {
    C.cerrarTodo();
    var caja = document.getElementById('google-caido'), correo = document.getElementById('correo');
    if (!caja || !correo) return;
    caja.innerHTML = '<p class="aviso" role="alert">' + C.ic('alert', 'ic-16') + '<span><b>Google no responde ahora.</b> No es su cuenta ni su internet. Entre con su correo y su contraseña, aquí abajo. ' +
      'Si nunca puso una, créela con «Olvidé mi contraseña».</span></p>';
    // Lo escrito se guarda: si pasa a «Olvidé mi contraseña», su correo ya está ahí
    if (correo.value.trim()) { C.E.sesion.correo = correo.value.trim(); C.guardar(); }
    (correo.value.trim() ? document.getElementById('clave') : correo).focus();
  };
  C.acciones['google-cuenta'] = function () { C.cerrarTodo(); C.E.sesion.correo = C.persona('rq').correo; C.guardar(); C.ir('negocios'); };
  C.acciones['google-otra'] = function () {
    C.cerrarTodo();
    var caja = document.getElementById('entrar-error');
    if (caja) caja.innerHTML = '<p class="aviso error" role="alert">' + C.ic('alert', 'ic-16') + '<span>Esa cuenta de Google no tiene un negocio en Coddvisor. Toque «Continuar con Google» y elija la cuenta con la que abrió su negocio. Si todavía no usa Coddvisor, toque «Abra su negocio».</span></p>';
  };

  /* ---------- El código del correo ---------- */
  C.ruta('codigo', function () {
    var alta = C.E.sesion.alta;
    var correo = (alta && alta.correo) || C.E.sesion.correo || 'rosa@correo.ejemplo';
    var oculto = correo.replace(/^(.)[^@]*/, '$1***');
    C.pantallaSola({
      titulo: 'Código del correo',
      html: marcoEntrar(
        '<a class="volver" href="#' + (alta ? 'abrir' : 'entrar') + '">' + C.ic('arrow-left', 'ic-16') + (alta ? 'Usar otro correo' : 'Usar otra cuenta') + '</a>' +
        '<div class="bloque" style="gap:8px"><h1 tabindex="-1">' + (alta ? 'Confirme que el correo es suyo' : 'Revise su correo') + '</h1><p class="bajada">Le enviamos un código de 6 números a <b class="peso">' + e(oculto) + '</b>. Vence en ' + D.codigoCorreo.venceMin + ' minutos.</p></div>' +
        '<form class="bloque" id="form-codigo" novalidate>' +
          '<fieldset style="border:0;margin:0;padding:0" class="bloque"><legend class="campo__rotulo" style="margin-bottom:8px;font-size:14px;font-weight:500">Código</legend>' +
          '<div class="codigo" id="codigo">' + [0, 1, 2, 3, 4, 5].map(function (i) {
            return '<input inputmode="numeric" autocomplete="' + (i ? 'off' : 'one-time-code') + '" maxlength="6" aria-label="Número ' + (i + 1) + ' de 6" data-i="' + i + '"' + (i ? '' : ' data-foco') + '>';
          }).join('') + '</div></fieldset>' +
          '<div id="codigo-msg" class="bloque" aria-live="polite"></div>' +
          '<button class="btn btn-principal btn-ancho" type="submit">Continuar</button>' +
          '<p class="medio" id="reenviar">¿No le llegó? Puede pedir otro en <span class="num">0:30</span>.</p>' +
        '</form>' +
        '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>En la maqueta sirve cualquier código de 6 números. Pruebe ' + D.codigosDePrueba.noCoincide + ' para ver uno que no coincide y ' + D.codigosDePrueba.vencido + ' para ver uno vencido.</span></p>'
      ),
      alMontar: function (raiz) {
        var cajas = Array.prototype.slice.call(raiz.querySelectorAll('.codigo input'));
        var form = raiz.querySelector('#form-codigo');
        function valor() { return cajas.map(function (c) { return c.value; }).join(''); }
        function llenar(txt, desde) {
          var dig = txt.replace(/\D/g, '').split('');
          for (var i = desde; i < 6 && dig.length; i++) cajas[i].value = dig.shift();
          var sig = cajas.find(function (c) { return !c.value; });
          (sig || cajas[5]).focus();
          if (valor().length === 6) enviar();
        }
        cajas.forEach(function (c, i) {
          c.addEventListener('input', function () {
            var v = c.value.replace(/\D/g, '');
            c.value = '';
            if (v) llenar(v, i);
          });
          c.addEventListener('keydown', function (ev) {
            if (ev.key === 'Backspace' && !c.value && i > 0) { cajas[i - 1].value = ''; cajas[i - 1].focus(); ev.preventDefault(); }
            if (ev.key === 'ArrowLeft' && i > 0) cajas[i - 1].focus();
            if (ev.key === 'ArrowRight' && i < 5) cajas[i + 1].focus();
          });
          c.addEventListener('paste', function (ev) { ev.preventDefault(); llenar((ev.clipboardData || window.clipboardData).getData('text'), 0); });
        });
        var msg = raiz.querySelector('#codigo-msg'), grupo = raiz.querySelector('#codigo'), re = raiz.querySelector('#reenviar'), continuar = form.querySelector('[type="submit"]');
        var P = D.codigosDePrueba, CC = D.codigoCorreo, t, tVence, caducado = false;
        function vaciar() { cajas.forEach(function (c) { c.value = ''; }); }
        function reloj(s) { return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
        function enviar() {
          var v = valor();
          if (v.length < 6) { msg.innerHTML = '<p class="aviso error" role="alert">' + C.ic('alert', 'ic-16') + '<span>Faltan números. El código tiene 6.</span></p>'; return; }
          if (caducado || v === P.vencido) { vencio(); return; } // vencido el plazo, ningún código abre hasta pedir otro
          if (v === P.noCoincide) {
            grupo.classList.add('mal');
            msg.innerHTML = '<p class="aviso error" role="alert">' + C.ic('alert', 'ic-16') + '<span>Ese código no coincide. Revise el último correo que le llegó o pida otro.</span></p>';
            vaciar(); cajas[0].focus();
            return;
          }
          grupo.classList.remove('mal');
          msg.innerHTML = '<p class="aviso ok">' + C.ic('circle-check', 'ic-16') + '<span>' + (alta ? 'Listo, el correo es suyo.' : 'Listo, ya entró.') + '</span></p>';
          setTimeout(function () { C.ir(alta ? 'abrir-preguntas' : 'negocios'); }, 350);
        }
        // RF-NEG-02 y RNF-SEG-03: un código vencido no abre la sesión. Se dice por qué y se pide otro ahí mismo, sin esperar.
        // Mientras no pida otro, lo único que hay que hacer es pedirlo: «Continuar» se quita.
        function vencio() {
          clearInterval(t); clearTimeout(tVence); caducado = true;
          grupo.classList.add('mal'); vaciar();
          msg.innerHTML = '<p class="aviso error" role="alert">' + C.ic('clock', 'ic-16') + '<span><b>Ese código ya venció.</b> Cada código vale ' + CC.venceMin + ' minutos. Pida otro y escriba el nuevo.</span></p>' +
            '<button class="btn btn-principal btn-ancho" type="button" data-accion="reenviar">' + C.ic('mail') + 'Enviar otro código</button>';
          re.hidden = true; continuar.hidden = true;
          msg.querySelector('button').focus();
        }
        // La cuenta para pedir otro código. Con la pantalla abierta, el código vence solo cuando pasa su plazo.
        function contar() {
          var s = CC.otroEnSeg;
          clearInterval(t); clearTimeout(tVence);
          re.hidden = false;
          re.innerHTML = '¿No le llegó? Puede pedir otro en <span class="num">' + reloj(s) + '</span>.';
          t = setInterval(function () {
            s--;
            if (s <= 0) {
              clearInterval(t);
              re.innerHTML = '¿No le llegó? <button class="enlace" type="button" data-accion="reenviar">Enviar otro código</button>';
              return;
            }
            re.querySelector('.num').textContent = reloj(s);
          }, 1000);
          tVence = setTimeout(vencio, CC.venceMin * 60000);
        }
        // Pedir otro código: el anterior deja de servir y el plazo empieza de nuevo
        otroCodigo = function () {
          caducado = false; grupo.classList.remove('mal'); vaciar(); continuar.hidden = false;
          msg.innerHTML = '<p class="aviso ok">' + C.ic('mail', 'ic-16') + '<span>Le enviamos un código nuevo a ' + e(oculto) + '. Vale ' + CC.venceMin + ' minutos. El anterior ya no sirve.</span></p>';
          contar(); cajas[0].focus();
        };
        form.addEventListener('submit', function (ev) { ev.preventDefault(); enviar(); });
        contar();
        C.alSalir = function () { clearInterval(t); clearTimeout(tVence); otroCodigo = null; };
      }
    });
  });
  // «Enviar otro código» lo atiende la pantalla del código, que es la que lleva la cuenta
  var otroCodigo = null;
  C.acciones['reenviar'] = function () { if (otroCodigo) otroCodigo(); else C.aviso('Le enviamos otro código. El anterior ya no sirve.', { icono: 'mail' }); };

  /* ---------- Elegir negocio ---------- */
  C.ruta('negocios', function () {
    var E = C.E;
    C.pantallaSola({
      titulo: 'Sus negocios',
      html: marcoEntrar(
        '<div class="bloque" style="gap:8px"><h1 tabindex="-1">¿A qué negocio entra?</h1><p class="bajada">Elija uno. Puede cambiar de negocio cuando quiera.</p></div>' +
        '<div class="negocios">' + E.negocios.map(function (n) {
          if (n.estado === 'invitacion') {
            return '<div class="tarjeta negocio-tarjeta"><span class="negocio__logo">' + C.ic('store') + '</span>' +
              '<span class="negocio__texto"><b>' + e(n.nombre) + '</b><span>Lo invitan como: ' + e(n.rol) + '</span>' +
              '<span class="estado neutro" style="margin-top:4px">' + C.ic('mail') + '<span>Invitación por aceptar</span></span></span>' +
              '<button class="btn btn-2" data-accion="aceptar-invitacion" data-id="' + n.id + '">Aceptar</button></div>';
          }
          return '<a class="tarjeta negocio-tarjeta" href="#inicio" data-accion="elegir-negocio" data-id="' + n.id + '"><span class="negocio__logo">' + (n.id === 'killa' ? C.logo() : C.ic('store')) + '</span>' +
            '<span class="negocio__texto"><b>' + e(n.nombre) + '</b><span>Entra como: ' + e(n.rol) + '</span><span>' + e(n.rubro) + '</span>' +
            // RF-TRI-01: el negocio que nació sin que SUNAT respondiera lo dice hasta que se compruebe su RUC
            (n.rucEstado === 'por-comprobar' ? '<span class="estado aviso" style="margin-top:4px">' + C.ic('clock') + '<span>RUC por comprobar</span></span>' : '') +
            '</span>' + C.ic('chevron-right') + '</a>';
        }).join('') + '</div>' +
        '<p class="medio">¿Tiene otro negocio? <a class="enlace" href="#abrir">Abra su negocio</a></p>'
      )
    });
  });
  C.acciones['elegir-negocio'] = function (el) { C.E.sesion.negocio = el.dataset.id; C.guardar(); C.ir('inicio'); };
  C.acciones['aceptar-invitacion'] = function (el) {
    var n = C.E.negocios.find(function (x) { return x.id === el.dataset.id; });
    n.estado = 'activo'; C.guardar(); C.resolver();
    C.aviso('Aceptó la invitación de ' + n.nombre + '.', { boton: 'Deshacer', fn: function () { n.estado = 'invitacion'; C.guardar(); C.resolver(); } });
  };
})();

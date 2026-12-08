/* Coddvisor ERP, maqueta: abrir un negocio.
   Los textos salen del catálogo de sistema/diseno/textos/es-PE.json
   (abrir.*, abrir.google.*, app.*). Lo que se pregunta es lo decidido en
   sistema/LEEME.md: RUC, régimen si tiene RUC, a qué se dedica y el nombre.
   Con el RUC, el sistema trae la razón social y el régimen y los pide confirmar
   (RF-TRI-01). El segundo paso del dueño es un código a su correo (RF-NEG-02). */

(function () {
  'use strict';
  var C = window.C, D = window.MAQUETA, e = C.e;

  // Datos del alta (RF-TRI-01). En el sistema salen de tablas con su vigencia, no del programa.
  Object.assign(window.MAQUETA, {
    // Qué comprobantes da cada régimen. De aquí salen las series que el alta deja listas: la serie
    // de cada comprobante está en «comprobantes» (datos.js). Es un dato de la ley: si cambia, se
    // agrega una fila. «nota»: lo que conviene decirle al dueño de ese régimen.
    comprobantesPorRegimen: [
      { regimen: 'Nuevo RUS', comprobantes: ['boleta'], nota: 'En el Nuevo RUS no se dan facturas.' },
      { regimen: 'Régimen Especial (RER)', comprobantes: ['boleta', 'factura'] },
      { regimen: 'Régimen MYPE Tributario', comprobantes: ['boleta', 'factura'] },
      { regimen: 'Régimen General', comprobantes: ['boleta', 'factura'] }
    ],
    // Solo de la maqueta: el RUC que trae sus datos de SUNAT, lo que trae, y el RUC con el que
    // el servicio que lo comprueba no responde.
    rucDePrueba: { responde: '10000000006', noResponde: '10000000014', razon: 'Quispe Huamán, Rosa', regimen: 'Nuevo RUS' }
  });

  /* ---------- Las series que el alta deja listas (RF-TRI-01) ---------- */
  // Los comprobantes de un régimen. Si todavía no se sabe el régimen, solo los que dan todos.
  function comprobantesDe(regimen) {
    var fila = D.comprobantesPorRegimen.find(function (x) { return x.regimen === regimen; });
    if (fila) return { ids: fila.comprobantes, nota: fila.nota || '' };
    var comunes = D.comprobantesPorRegimen[0].comprobantes.filter(function (id) { return D.comprobantesPorRegimen.every(function (x) { return x.comprobantes.indexOf(id) >= 0; }); });
    return { ids: comunes, nota: 'Si su régimen da más comprobantes, se los agregamos cuando lo sepamos.' };
  }
  // «enEspera»: el RUC está por comprobar; las series quedan separadas y todavía no se usan.
  function primerNumero(t) { return t.serie + '-' + String(1).padStart(t.digitos, '0'); }
  // Una fila por comprobante: su serie y el número con que empieza
  function seriesFilas(regimen, enEspera) {
    return comprobantesDe(regimen).ids.map(function (id) {
      var t = C.tipoComp(id);
      return '<dt>' + e(t.nombre) + '</dt><dd>Serie <span class="mono">' + e(t.serie) + '</span>. ' + (enEspera ? 'Empezará' : 'Empieza') + ' en <span class="mono nw">' + e(primerNumero(t)) + '</span></dd>';
    }).join('');
  }
  function seriesNota(regimen, enEspera) {
    var nota = comprobantesDe(regimen).nota;
    return '<p class="campo__nota">' + (nota ? e(nota) + ' ' : '') + (enEspera ? 'Las series se activan cuando comprobemos su RUC. ' : '') + 'Las puede cambiar después, en Ajustes, «Comprobantes».</p>';
  }
  function seriesHTML(regimen, enEspera, conAyuda) {
    var ej = C.tipoComp(comprobantesDe(regimen).ids[0]);
    return '<section class="bloque b3-series">' +
      '<h2 class="rotulo">' + (enEspera ? 'Las series que le separamos' : 'Las series que le dejamos listas') + '</h2>' +
      '<dl class="resumen-filas resumen-izq tarjeta-plana">' + seriesFilas(regimen, enEspera) + '</dl>' +
      seriesNota(regimen, enEspera) +
      (conAyuda ? '<details class="desplegable"><summary>' + C.ic('help', 'ic-16') + '¿Qué es una serie?' + C.ic('chevron-down', 'ic-16 chev') + '</summary>' +
        '<p>Es lo que va antes del número de cada comprobante: <span class="mono">' + e(ej.serie) + '</span> en <span class="mono nw">' + e(primerNumero(ej)) + '</span>. ' +
        'Si ya da comprobantes electrónicos con otro sistema, use aquí una serie distinta para no repetir números.</p></details>' : '') +
      '</section>';
  }

  function avisoError(txt) { return '<p class="aviso error" role="alert">' + C.ic('alert', 'ic-16') + '<span>' + e(txt) + '</span></p>'; }
  function errorCampo(txt) { return '<p class="campo__error" role="alert">' + C.ic('alert', 'ic-16') + '<span>' + e(txt) + '</span></p>'; }
  function correoValido(c) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c); }
  C.correoValido = correoValido;

  /* ---------- Seis cajas para un código: escribir, pegar y borrar ---------- */
  C.cajasCodigo = function (idGrupo) {
    return '<div class="codigo" id="' + idGrupo + '">' + [0, 1, 2, 3, 4, 5].map(function (i) {
      return '<input inputmode="numeric" autocomplete="' + (i ? 'off' : 'one-time-code') + '" maxlength="6" aria-label="Número ' + (i + 1) + ' de 6"' + (i ? '' : ' data-foco') + '>';
    }).join('') + '</div>';
  };
  C.manejarCodigo = function (grupo, alCompletar) {
    var cajas = Array.prototype.slice.call(grupo.querySelectorAll('input'));
    function valor() { return cajas.map(function (c) { return c.value; }).join(''); }
    function llenar(txt, desde) {
      var dig = txt.replace(/\D/g, '').split('');
      for (var i = desde; i < 6 && dig.length; i++) cajas[i].value = dig.shift();
      var sig = cajas.find(function (c) { return !c.value; });
      (sig || cajas[5]).focus();
      if (valor().length === 6) alCompletar(valor());
    }
    cajas.forEach(function (c, i) {
      c.addEventListener('input', function () { var v = c.value.replace(/\D/g, ''); c.value = ''; if (v) llenar(v, i); });
      c.addEventListener('keydown', function (ev) {
        if (ev.key === 'Backspace' && !c.value && i > 0) { cajas[i - 1].value = ''; cajas[i - 1].focus(); ev.preventDefault(); }
        if (ev.key === 'ArrowLeft' && i > 0) cajas[i - 1].focus();
        if (ev.key === 'ArrowRight' && i < 5) cajas[i + 1].focus();
      });
      c.addEventListener('paste', function (ev) { ev.preventDefault(); llenar((ev.clipboardData || window.clipboardData).getData('text'), 0); });
    });
    return {
      valor: valor,
      limpiar: function () { cajas.forEach(function (c) { c.value = ''; }); cajas[0].focus(); }
    };
  };

  /* ---------- Abra su negocio ---------- */
  C.ruta('abrir', function () {
    var alta = C.E.sesion.alta || {};
    C.pantallaSola({
      titulo: 'Abra su negocio',
      html: C.marcoEntrar(
        '<div class="bloque" style="gap:8px"><h1 tabindex="-1">Abra su negocio</h1><p class="bajada">Cuatro preguntas y listo. Toma unos cinco minutos.</p></div>' +
        '<a class="btn btn-2 btn-ancho" href="#abrir-google">' + C.ic('google') + 'Seguir con Google</a>' +
        '<div class="separar">o con su correo</div>' +
        '<form class="bloque" id="form-abrir" novalidate>' +
          // RF-NEG-01: si Google no respondió, se sigue con correo y contraseña y el correo ya está escrito
          '<div id="abrir-error" aria-live="polite">' + (alta.sinGoogle ? '<p class="aviso">' + C.ic('alert', 'ic-16') + '<span><b>Google no responde ahora.</b> Su correo ya está escrito. Elija una contraseña y siga.</span></p>' : '') + '</div>' +
          '<div class="campo"><label for="a-correo">Correo</label><div class="control-ico">' + C.ic('mail') +
            '<input class="control" id="a-correo" type="email" inputmode="email" autocomplete="email" value="' + e(alta.correo || '') + '" placeholder="nombre@correo.com"></div></div>' +
          '<div class="campo"><label for="clave">Contraseña</label>' +
            '<div class="control-ico">' + C.ic('lock') + '<input class="control" id="clave" type="password" autocomplete="new-password" aria-describedby="clave-nota" style="padding-right:96px">' +
            '<button type="button" class="btn-ico control-fin" data-accion="mostrar-clave" aria-pressed="false" style="width:auto;padding:0 12px;font-size:14px;font-weight:500;color:var(--enlace)">Mostrar</button></div>' +
            '<div class="medidor" aria-hidden="true"><i id="clave-barra"></i></div>' +
            '<span class="campo__nota" id="clave-nota">Al menos ' + D.clave.minimo + ' letras. Puede ser una frase, por ejemplo «mi tienda abre a las nueve». Puede pegarla.</span></div>' +
          '<button class="btn btn-principal btn-ancho" type="submit">Crear mi cuenta</button>' +
        '</form>' +
        '<p class="medio">¿Ya tiene una cuenta? <a class="enlace" href="#entrar">Entre aquí</a></p>' +
        '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>En la maqueta sirve cualquier correo. ' + e(C.notaClaveMaqueta()) + '</span></p>'
      ),
      alMontar: function (raiz) {
        var clave = raiz.querySelector('#clave'), barra = raiz.querySelector('#clave-barra'), nota = raiz.querySelector('#clave-nota');
        var medidor = C.medirClave(clave, barra, nota);
        if (alta.sinGoogle && alta.correo) clave.setAttribute('data-foco', '');
        raiz.querySelector('#form-abrir').addEventListener('submit', function (ev) {
          ev.preventDefault();
          var correo = raiz.querySelector('#a-correo'), caja = raiz.querySelector('#abrir-error'), msg = '', foco = null;
          var c = correo.value.trim();
          if (!c) { msg = 'Escriba su correo.'; foco = correo; }
          else if (!correoValido(c)) { msg = 'Ese correo no está completo. Revise que tenga una @ y lo que va después.'; foco = correo; }
          else if (clave.value.length < D.clave.minimo) { msg = 'La contraseña necesita al menos ' + D.clave.minimo + ' letras. Pruebe con una frase.'; foco = clave; }
          // RF-NEG-02 y RNF-SEG-03: la contraseña que está en una lista de contraseñas robadas se rechaza y se explica por qué
          var robada = !msg && C.claveRobada(clave.value);
          if (robada) foco = clave;
          correo.setAttribute('aria-invalid', String(foco === correo));
          clave.setAttribute('aria-invalid', String(foco === clave));
          if (robada) { caja.innerHTML = C.avisoClaveRobada(); medidor.robada(); clave.select(); return; }
          if (msg) { caja.innerHTML = avisoError(msg); foco.focus(); return; }
          C.E.sesion.alta = { correo: c, como: 'correo' }; C.guardar();
          C.ir('codigo');
        });
      }
    });
  });

  /* Con Google: primero el correo, así solo se crea la cuenta que la persona pidió */
  C.ruta('abrir-google', function () {
    var alta = C.E.sesion.alta || {};
    C.pantallaSola({
      titulo: 'Abra su negocio con Google',
      html: C.marcoEntrar(
        '<a class="volver" href="#abrir">' + C.ic('arrow-left', 'ic-16') + 'Volver</a>' +
        '<div class="bloque" style="gap:8px"><h1 tabindex="-1">Abra su negocio con Google</h1><p class="bajada">Primero escriba el correo de su cuenta de Google. Después lo llevamos a Google para que elija esa cuenta.</p></div>' +
        '<form class="bloque" id="form-google" novalidate>' +
          '<div id="google-error" aria-live="polite">' + (alta.errorGoogle ? avisoError('No pudimos crear su cuenta. Lo más probable es que en Google eligiera otro correo, o que pasara mucho tiempo. Revise el correo y vuelva a intentar.')
            // RF-NEG-01: Google no responde. Se ofrece seguir con correo y contraseña, con el correo que ya escribió
            : alta.sinGoogle ? '<div class="aviso aviso-fila" role="alert">' + C.ic('alert', 'ic-16') + '<span><b>Google no responde ahora.</b> No perdió nada: su correo sigue aquí. Abra su negocio con ese correo y una contraseña, o pruebe con Google en un rato.</span>' +
              '<a class="btn btn-2" href="#abrir">' + C.ic('mail') + 'Seguir con mi correo</a></div>' : '') + '</div>' +
          '<div class="campo"><label for="g-correo">Su correo de Google</label><div class="control-ico">' + C.ic('mail') +
            '<input class="control" id="g-correo" type="email" inputmode="email" autocomplete="email" data-foco value="' + e(alta.correo || '') + '" placeholder="nombre@gmail.com"></div>' +
            '<span class="campo__nota">En Google elija la cuenta de este mismo correo. Si elige otra, no se podrá crear.</span></div>' +
          '<details class="desplegable"><summary>' + C.ic('help', 'ic-16') + '¿Por qué le pedimos su correo?' + C.ic('chevron-down', 'ic-16 chev') + '</summary>' +
            '<p>Así solo se crea la cuenta que usted pidió. Si alguien usa Google sin pasar por aquí, no puede crear una cuenta a su nombre.</p></details>' +
          '<button class="btn btn-principal btn-ancho" type="submit">' + C.ic('google') + 'Seguir con Google</button>' +
          '<p class="campo__nota">Con su cuenta guardamos lo que nos da Google: su nombre, su correo, el enlace a su foto y el número de su cuenta. Google no ve sus ventas.</p>' +
        '</form>' +
        '<p class="medio">¿Ya tiene una cuenta? <a class="enlace" href="#entrar">Entre aquí</a></p>'
      ),
      alMontar: function (raiz) {
        raiz.querySelector('#form-google').addEventListener('submit', function (ev) {
          ev.preventDefault();
          var inp = raiz.querySelector('#g-correo'), c = inp.value.trim(), caja = raiz.querySelector('#google-error');
          var msg = !c ? 'Escriba el correo de su cuenta de Google.' : !correoValido(c) ? 'Ese correo no está completo. Revise que tenga una @ y lo que va después.' : '';
          inp.setAttribute('aria-invalid', String(!!msg));
          if (msg) { caja.innerHTML = avisoError(msg); inp.focus(); return; }
          C.E.sesion.alta = { correo: c, como: 'google' }; C.guardar();
          var ini = c.slice(0, 2).toUpperCase();
          C.panel({
            titulo: 'Elija una cuenta de Google',
            html: '<p class="medio">Así lo verá en Google. En la maqueta, Google es un dibujo.</p>' +
              '<div class="lista-simple tarjeta-plana">' +
              '<button class="negocio" style="padding:16px;border-radius:0" data-accion="google-alta-ok"><span class="avatar">' + e(ini) + '</span><span class="negocio__texto"><b>Su cuenta</b><span>' + e(c) + '</span></span>' + C.ic('chevron-right', 'ic-16') + '</button>' +
              '<button class="negocio" style="padding:16px;border-radius:0" data-accion="google-alta-otra"><span class="avatar" style="background:var(--superficie);color:var(--tinta)">' + C.ic('user', 'ic-16') + '</span><span class="negocio__texto"><b>Otra cuenta</b><span>otra.cuenta@correo.ejemplo</span></span>' + C.ic('chevron-right', 'ic-16') + '</button>' +
              C.filaGoogleCaido('google-alta-caido') +
              '</div>'
          });
        });
      }
    });
  });
  C.acciones['google-alta-ok'] = function () { C.cerrarTodo(); C.E.sesion.alta.errorGoogle = false; C.E.alta = null; C.guardar(); C.ir('abrir-preguntas'); };
  C.acciones['google-alta-otra'] = function () { C.cerrarTodo(); C.E.sesion.alta.errorGoogle = true; C.guardar(); C.resolver(); };
  // RF-NEG-01: Google no responde al abrir el negocio. El correo queda guardado para seguir con contraseña.
  C.acciones['google-alta-caido'] = function () { C.cerrarTodo(); C.E.sesion.alta.errorGoogle = false; C.E.sesion.alta.sinGoogle = true; C.guardar(); C.resolver(); };

  /* ---------- Las cuatro preguntas ---------- */
  function pasos(a) { return a.ruc === 'si' ? ['ruc', 'regimen', 'rubro', 'local'] : ['ruc', 'rubro', 'local']; }
  function rucValido(n) {
    if (!n) return 'Escriba el número de RUC de su negocio.';
    if (/\D/.test(n)) return 'El RUC lleva solo números. Revise lo que escribió.';
    if (n.length !== 11) return 'El RUC tiene 11 números. Revise que estén todos.';
    if (['10', '15', '17', '20'].indexOf(n.slice(0, 2)) < 0) return 'El RUC empieza con 10, 15, 17 o 20. Revise los primeros números.';
    var pesos = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2], s = 0;
    for (var i = 0; i < 10; i++) s += +n[i] * pesos[i];
    var r = 11 - (s % 11); if (r === 10) r = 0; if (r === 11) r = 1;
    if (r !== +n[10]) return 'Ese RUC no cuadra: algún número está cambiado. Compárelo con su ficha RUC.';
    return '';
  }
  C.rucValido = rucValido;
  function opcion(grupo, valor, actual, titulo, nota, ico) {
    return '<button type="button" class="opcion opcion-alta" role="radio" aria-checked="' + (valor === actual) + '" data-accion="alta-elegir" data-grupo="' + grupo + '" data-valor="' + e(valor) + '">' +
      (ico ? C.ic(ico) : '') + '<span class="opcion__texto"><b>' + e(titulo) + '</b>' + (nota ? '<span>' + e(nota) + '</span>' : '') + '</span></button>';
  }

  C.ruta('abrir-preguntas', function () {
    var E = C.E;
    if (!E.alta) E.alta = { paso: 0, ruc: null, numero: '', regimen: null, rubro: null, detalle: '', nombre: '', distrito: '' };
    var a = E.alta, lista = pasos(a);
    if (a.paso >= lista.length) a.paso = lista.length - 1;
    var cual = lista[a.paso], ultimo = a.paso === lista.length - 1, cuerpo = '', notaMaqueta = '';

    if (cual === 'ruc') {
      cuerpo = '<div class="bloque" style="gap:8px"><h1 tabindex="-1">¿Su negocio tiene RUC?</h1><p class="bajada">Con esto sabemos qué comprobantes puede entregar a sus clientes.</p></div>' +
        '<div class="opciones opciones-lista" role="radiogroup" aria-label="¿Su negocio tiene RUC?">' +
          opcion('ruc', 'si', a.ruc, 'Sí, tiene RUC', 'Entrega boletas y, según su régimen, facturas.', 'file-text') +
          opcion('ruc', 'no', a.ruc, 'Todavía no tiene RUC', 'Puede anotar sus ventas desde ya. Sin RUC no se entrega nada al cliente, ni boleta ni nota. El RUC se saca gratis en SUNAT.', 'receipt') + '</div>' +
        (a.ruc === 'si' ? '<div class="campo"><label for="a-ruc">Número de RUC</label><input class="control mono" id="a-ruc" inputmode="numeric" maxlength="11" autocomplete="off" value="' + e(a.numero) + '" aria-describedby="a-ruc-nota">' +
          '<span class="campo__nota" id="a-ruc-nota">Son 11 números. Están en su ficha RUC. En la maqueta pruebe ' + D.rucDePrueba.responde + '. Con ' + D.rucDePrueba.noResponde + ' verá qué pasa si SUNAT no responde.</span><div id="a-ruc-error"></div></div>' : '');
    } else if (cual === 'regimen' && a.rucEstado === 'por-comprobar') {
      // RF-TRI-01: el servicio que comprueba el RUC no respondió. El negocio nace igual, el RUC queda
      // «por comprobar», el sistema reintenta solo y no se emite nada hasta comprobarlo. Como SUNAT
      // no trajo el régimen, lo dice el dueño; las series quedan separadas según lo que diga.
      cuerpo = '<div class="bloque" style="gap:8px"><h1 tabindex="-1">Su RUC queda por comprobar</h1><p class="bajada">SUNAT no responde ahora. No es un problema de su RUC. Siga: su negocio se abre igual.</p></div>' +
        '<dl class="resumen-filas resumen-izq tarjeta-plana" style="padding:16px"><dt>RUC</dt><dd class="b3-dato"><span class="mono">' + e(a.numero) + '</span>' + C.estadoHTML({ t: 'Por comprobar', tono: 'aviso', ic: 'clock' }) + '</dd></dl>' +
        '<ul class="permisos-lista">' +
          '<li>' + C.ic('refresh', 'ic-16') + '<span>Lo volvemos a intentar solos. Usted no tiene que hacer nada.</span></li>' +
          '<li>' + C.ic('bell', 'ic-16') + '<span>Le avisamos apenas quede comprobado.</span></li>' +
          '<li>' + C.ic('ban', 'ic-16') + '<span>Hasta entonces no se emite ningún comprobante.</span></li></ul>' +
        '<div class="bloque" style="gap:8px"><h2 class="campo__rotulo" id="b3-regimen">Mientras tanto, díganos en qué régimen está</h2>' +
        '<div class="opciones opciones-lista" role="radiogroup" aria-labelledby="b3-regimen">' +
          D.regimenes.map(function (r) { return opcion('regimen', r, a.regimen, r, '', ''); }).join('') +
          opcion('regimen', 'no-se', a.regimen, 'No estoy seguro, lo veo con mi contador', '', 'help') + '</div>' +
          '<p class="campo__nota">Cuando SUNAT responda, lo comparamos con el suyo y le avisamos si no coincide.</p></div>' +
        (a.regimen ? seriesHTML(a.regimen, true, true) : '');
      notaMaqueta = '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>En la maqueta, SUNAT no responde con el RUC ' + D.rucDePrueba.noResponde + '. Vuelva y escriba ' + D.rucDePrueba.responde + ' para ver sus datos.</span></p>';
    } else if (cual === 'regimen') {
      // En el sistema real, estos datos llegan de SUNAT con el RUC. Si no responde, queda «RUC por comprobar» (arriba).
      var hallado = D.rucDePrueba;
      if (!a.regimen) a.regimen = hallado.regimen;
      cuerpo = '<div class="bloque" style="gap:8px"><h1 tabindex="-1">Confirme los datos de su RUC</h1><p class="bajada">Los trajimos de SUNAT con su número de RUC.</p></div>' +
        '<dl class="resumen-filas resumen-izq tarjeta-plana" style="padding:16px"><dt>RUC</dt><dd class="mono">' + e(a.numero) + '</dd><dt>A nombre de</dt><dd>' + e(hallado.razon) + '</dd><dt>Régimen</dt><dd>' + e(hallado.regimen) + '</dd></dl>' +
        '<div class="opciones opciones-lista" role="radiogroup" aria-label="Régimen">' +
          opcion('regimen', hallado.regimen, a.regimen, 'Sí, está en el ' + hallado.regimen, 'Es lo que dice SUNAT.', 'circle-check') +
          D.regimenes.filter(function (r) { return r !== hallado.regimen; }).map(function (r) { return opcion('regimen', r, a.regimen, 'Ahora está en el ' + r, 'Si lo cambió hace poco y SUNAT todavía no lo muestra.', ''); }).join('') +
          opcion('regimen', 'no-se', a.regimen, 'No estoy seguro, lo veo con mi contador', '', 'help') + '</div>' +
        // RF-TRI-01: las series que el alta propone según el régimen. Si no está seguro, valen las del régimen que dice SUNAT.
        seriesHTML(a.regimen === 'no-se' ? hallado.regimen : a.regimen, false, true) +
        '<p class="campo__nota">Nadie cambia las tasas de impuestos desde Coddvisor: salen de la ley, con la firma de un contador.</p>';
    } else if (cual === 'rubro') {
      cuerpo = '<div class="bloque" style="gap:8px"><h1 tabindex="-1">¿A qué se dedica?</h1><p class="bajada">Así le preparamos lo que más usa un negocio como el suyo.</p></div>' +
        '<div class="opciones opciones-rubros" role="radiogroup" aria-label="Rubro">' +
          D.rubros.map(function (r) { return '<button type="button" class="opcion" role="radio" aria-checked="' + (a.rubro === r) + '" data-accion="alta-elegir" data-grupo="rubro" data-valor="' + e(r) + '">' + e(r) + '</button>'; }).join('') + '</div>' +
        (a.rubro === 'Otro' ? '<div class="campo"><label for="a-detalle">¿A qué se dedica? (si quiere)</label><input class="control" id="a-detalle" maxlength="60" value="' + e(a.detalle) + '"><span class="campo__nota">Por ejemplo: lavandería, imprenta o vivero.</span><div id="a-detalle-error"></div></div>' : '') +
        (D.moldes[a.rubro] ? '<p class="aviso ok">' + C.ic('circle-check', 'ic-16') + '<span>' + e(D.moldes[a.rubro]) + '</span></p>' : '');
    } else {
      cuerpo = '<div class="bloque" style="gap:8px"><h1 tabindex="-1">¿Cómo se llama su negocio?</h1><p class="bajada">Su primer local llevará este mismo nombre. Después puede agregar más locales.</p></div>' +
        '<div class="campo"><label for="a-nombre">Nombre de su negocio</label><input class="control" id="a-nombre" maxlength="80" value="' + e(a.nombre) + '" data-foco>' +
          '<span class="campo__nota">Es el nombre con que lo conocen sus clientes. No tiene que ser el de su RUC.</span><div id="a-nombre-error"></div></div>' +
        '<div class="campo"><label for="a-distrito">Distrito de su local (si quiere)</label><input class="control" id="a-distrito" maxlength="60" value="' + e(a.distrito) + '"></div>';
    }

    C.pantallaSola({
      titulo: 'Abra su negocio',
      html: C.marcoEntrar(
        '<div class="avance"><span class="rotulo">Paso ' + (a.paso + 1) + ' de ' + lista.length + '</span><div class="avance__barra" aria-hidden="true">' +
          lista.map(function (x, i) { return '<i class="' + (i <= a.paso ? 'hecho' : '') + '"></i>'; }).join('') + '</div></div>' +
        '<form class="bloque" id="form-alta" novalidate>' + cuerpo +
          '<div id="alta-error" aria-live="polite"></div>' +
          '<div class="botones">' +
            (a.paso > 0 ? '<button type="button" class="btn btn-2" data-accion="alta-volver">' + C.ic('arrow-left') + 'Volver</button>' : '') +
            '<button type="submit" class="btn btn-principal" style="flex:1">' + (ultimo ? 'Crear mi negocio' : 'Seguir') + '</button></div>' +
        '</form>' + notaMaqueta
      ),
      alMontar: function (raiz) {
        raiz.querySelector('#form-alta').addEventListener('submit', function (ev) {
          ev.preventDefault();
          var err = '', foco = null, campoErr = null;
          if (cual === 'ruc') {
            if (!a.ruc) err = 'Elija si su negocio tiene RUC.';
            else if (a.ruc === 'si') {
              var inp = raiz.querySelector('#a-ruc'); a.numero = inp.value.trim();
              var m = rucValido(a.numero);
              inp.setAttribute('aria-invalid', String(!!m));
              if (m) { campoErr = ['#a-ruc-error', m]; foco = inp; }
            }
          } else if (cual === 'regimen') {
            if (!a.regimen) err = 'Elija su régimen. Si no lo sabe, elija «No estoy seguro».';
          } else if (cual === 'rubro') {
            if (!a.rubro) err = 'Elija a qué se dedica su negocio.';
            else if (a.rubro === 'Otro') {
              var d = raiz.querySelector('#a-detalle'); a.detalle = d.value.trim();
              if (a.detalle && a.detalle.length < 2) { campoErr = ['#a-detalle-error', 'Escriba al menos 2 letras sobre a qué se dedica, o deje el campo vacío.']; foco = d; }
            }
          } else {
            var n = raiz.querySelector('#a-nombre'); a.nombre = n.value.trim(); a.distrito = raiz.querySelector('#a-distrito').value.trim();
            n.setAttribute('aria-invalid', String(!a.nombre));
            if (!a.nombre) { campoErr = ['#a-nombre-error', 'Escriba el nombre de su negocio.']; foco = n; }
          }
          raiz.querySelector('#alta-error').innerHTML = err ? avisoError(err) : '';
          raiz.querySelectorAll('[id$="-error"]').forEach(function (x) { if (x.id !== 'alta-error') x.innerHTML = ''; });
          if (campoErr) raiz.querySelector(campoErr[0]).innerHTML = errorCampo(campoErr[1]);
          if (err || campoErr) { (foco || raiz.querySelector('.opcion')).focus(); C.guardar(); return; }
          // RF-TRI-01: el sistema comprueba el RUC. Si el servicio no responde, el alta sigue y el RUC queda «por comprobar».
          if (cual === 'ruc' && a.ruc === 'si') {
            var bt = raiz.querySelector('[type="submit"]');
            if (bt.getAttribute('aria-disabled') === 'true') return;
            bt.textContent = 'Comprobando su RUC…'; bt.setAttribute('aria-disabled', 'true');
            setTimeout(function () {
              if (a.rucVisto !== a.numero) a.regimen = null; // con otro RUC no vale el régimen del anterior
              a.rucVisto = a.numero; a.rucEstado = a.numero === D.rucDePrueba.noResponde ? 'por-comprobar' : 'comprobado';
              a.paso++; C.guardar(); C.resolver();
            }, 600);
            return;
          }
          if (!ultimo) { a.paso++; C.guardar(); C.resolver(); return; }
          var b = raiz.querySelector('[type="submit"]'); b.textContent = 'Creando su negocio…'; b.setAttribute('aria-disabled', 'true');
          setTimeout(function () {
            var id = 'nuevo-' + (C.E.negocios.length + 1);
            C.E.negocios.push({ id: id, nombre: a.nombre, rubro: a.rubro === 'Otro' && a.detalle ? a.detalle : a.rubro, rol: 'Dueña', estado: 'activo', nuevo: true, ruc: a.ruc === 'si' ? a.numero : '',
              // RF-TRI-01 y RF-TRI-02: cómo quedó su RUC, el régimen que rige y desde qué día
              rucEstado: a.ruc === 'si' ? a.rucEstado : null, regimen: a.ruc === 'si' ? a.regimen : null, desde: C.ahora() });
            C.E.ultimoNuevo = id; C.E.alta = null; C.E.sesion.alta = null; C.guardar();
            C.ir('abrir-listo');
          }, 700);
        });
      }
    });
  });
  C.acciones['alta-elegir'] = function (el) {
    var a = C.E.alta, g = el.dataset.grupo;
    a[g] = el.dataset.valor;
    if (g === 'ruc') { var inp = document.getElementById('a-ruc'); if (inp) a.numero = inp.value.trim(); }
    C.guardar(); C.resolver();
    var f = document.querySelector(g === 'ruc' && a.ruc === 'si' ? '#a-ruc' : g === 'rubro' && a.rubro === 'Otro' ? '#a-detalle' : '[data-valor="' + CSS.escape(a[g]) + '"]');
    if (f) f.focus();
  };
  C.acciones['alta-volver'] = function () { C.E.alta.paso = Math.max(0, C.E.alta.paso - 1); C.guardar(); C.resolver(); };

  /* ---------- Listo ---------- */
  C.ruta('abrir-listo', function () {
    var P = D.rucDePrueba;
    var n = C.E.negocios.find(function (x) { return x.id === C.E.ultimoNuevo; }) || { nombre: 'Novedades Sumaq', rubro: 'Ropa y calzado', ruc: P.responde, rucEstado: 'comprobado', regimen: P.regimen };
    var paso = function (ic, t, d) { return '<li class="primer-paso"><span class="tarea__ico">' + C.ic(ic) + '</span><span><b>' + e(t) + '</b><span class="medio chico">' + e(d) + '</span></span></li>'; };
    // RF-TRI-01 y RF-TRI-02: cómo quedaron su RUC, su régimen (con el día desde el que rige) y sus series.
    // «espera»: SUNAT no respondió y el RUC está por comprobar. «noSabe»: lo ve con su contador.
    var espera = n.rucEstado === 'por-comprobar', noSabe = n.regimen === 'no-se', hoy = 'desde hoy, ' + C.fecha(n.desde || C.ahora());
    var regimenSeries = noSabe ? (espera ? null : P.regimen) : n.regimen;
    var distinto = !espera && n.comprobadoDespues && !noSabe && n.regimen !== P.regimen;
    var comprobantes = '<div class="bloque b3-series"><h2 class="rotulo">Sus comprobantes</h2>' +
      (n.ruc === ''
        ? '<dl class="resumen-filas resumen-izq tarjeta-plana"><dt>RUC</dt><dd>Sin RUC, ' + hoy + '</dd><dt>Series</dt><dd>Todavía ninguna. Se las dejamos listas cuando agregue su RUC.</dd></dl>' +
          '<p class="campo__nota">Lo que venda antes de tener RUC queda como venta sin RUC, también después.</p>'
        : '<dl class="resumen-filas resumen-izq tarjeta-plana"><dt>RUC</dt><dd class="b3-dato"><span class="mono">' + e(n.ruc) + '</span>' +
            C.estadoHTML(espera ? { t: 'Por comprobar', tono: 'aviso', ic: 'clock' } : { t: 'Comprobado con SUNAT', tono: 'ok', ic: 'circle-check' }) + '</dd>' +
            '<dt>Régimen</dt><dd>' + (noSabe ? 'Lo ve con su contador.' + (espera ? '' : ' Mientras tanto vale el que dice SUNAT: ' + e(P.regimen) + ', ' + hoy + '.') : e(n.regimen) + ', ' + hoy) + '</dd>' +
            seriesFilas(regimenSeries, espera) + '</dl>' + seriesNota(regimenSeries, espera)) +
      '</div>';
    C.pantallaSola({
      titulo: 'Su negocio está abierto',
      html: C.marcoEntrar(
        '<div class="bloque" style="gap:8px"><span class="sello-ok">' + C.ic('circle-check', 'ic-28') + '</span><h1 tabindex="-1">Listo: ' + e(n.nombre) + ' ya está abierto</h1>' +
          '<p class="bajada">Entra como: Dueña. Le dejamos todo listo para ' + e((n.rubro || '').toLowerCase()) + '.</p></div>' +
        // RF-TRI-01: el negocio nació aunque SUNAT no respondió. Se dice qué falta, quién lo hace y qué no se puede todavía.
        (espera ? '<p class="aviso">' + C.ic('clock', 'ic-16') + '<span><b>Su RUC quedó por comprobar.</b> SUNAT no respondió. Lo volvemos a intentar solos y le avisamos. Hasta entonces no se emite ningún comprobante.</span></p>' : '') +
        (n.comprobadoDespues && !espera ? '<p class="aviso ok">' + C.ic('circle-check', 'ic-16') + '<span><b>SUNAT respondió: su RUC quedó comprobado.</b> Está a nombre de ' + e(P.razon) + '. Sus series ya se pueden usar.</span></p>' : '') +
        (distinto ? '<p class="aviso">' + C.ic('alert', 'ic-16') + '<span><b>Revise su régimen.</b> SUNAT dice ' + e(P.regimen) + ' y usted nos dijo ' + e(n.regimen) + '. Confirme cuál vale en Ajustes, «Su negocio».</span></p>' : '') +
        '<p class="aviso info">' + C.ic('shield-check', 'ic-16') + '<span>Su negocio nació con una empresa, una sede y una caja. Si entra con correo y contraseña, cada vez le enviamos un código a su correo.</span></p>' +
        comprobantes +
        '<div class="bloque" style="gap:12px"><h2 class="rotulo">Sus primeros pasos</h2><ol class="primeros-pasos">' +
          paso('package', 'Cargue sus productos', 'Uno por uno o desde una hoja de cálculo, con sus tallas y colores.') +
          (n.ruc === '' ? paso('file-text', 'Agregue su RUC cuando lo tenga', 'Se saca gratis en SUNAT. Mientras tanto, sus ventas quedan anotadas y no se entrega nada al cliente.') : '') +
          paso('receipt', 'Haga su primera venta', n.ruc === '' ? 'En efectivo, Yape, Plin o tarjeta. Queda anotada en su caja.' : espera ? 'Con su boleta, apenas comprobemos su RUC.' : 'Con su boleta, en efectivo, Yape, Plin o tarjeta.') +
          paso('user-plus', 'Invite a su equipo', 'Cada persona entra con su cuenta y ve solo lo que su rol permite.') + '</ol></div>' +
        '<a class="btn btn-principal btn-ancho" href="#inicio" data-accion="entrar-nuevo">Entrar a mi negocio</a>' +
        '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>En la maqueta, «Entrar a mi negocio» abre Moda Killa, que ya tiene ventas de ejemplo.' +
          (espera ? ' <button type="button" class="enlace" data-accion="alta-sunat-responde">Ver cuando SUNAT responde</button>' : '') + '</span></p>'
      )
    });
  });
  C.acciones['entrar-nuevo'] = function () { C.E.sesion.negocio = 'killa'; C.guardar(); C.ir('inicio'); };
  // Solo de la maqueta: el reintento sale bien y el RUC queda comprobado. Con «Deshacer» vuelve a estar por comprobar.
  C.acciones['alta-sunat-responde'] = function () {
    var n = C.E.negocios.find(function (x) { return x.id === C.E.ultimoNuevo; });
    if (!n) return;
    n.rucEstado = 'comprobado'; n.comprobadoDespues = true; C.guardar(); C.resolver();
    C.aviso('SUNAT respondió. Su RUC quedó comprobado.', { boton: 'Deshacer', fn: function () { n.rucEstado = 'por-comprobar'; n.comprobadoDespues = false; C.guardar(); C.resolver(); } });
  };

  /* ---------- Un código QR de dibujo ---------- */
  // Los tres cuadros de las esquinas y puntos fijos. No lleva ningún dato. Lo usa el equipo de piso.
  C.qrDibujo = function (etiqueta) {
    var n = 25, s = 20261204, r = function () { s = (s * 16807) % 2147483647; return s / 2147483647; }, celdas = '';
    function ojo(x, y) { return '<rect x="' + x + '" y="' + y + '" width="7" height="7" fill="none" stroke="currentColor" stroke-width="1" transform="translate(.5 .5)" />' +
      '<rect x="' + (x + 2) + '" y="' + (y + 2) + '" width="3" height="3" fill="currentColor"/>'; }
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
      var esq = (x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9);
      if (!esq && r() < 0.47) celdas += '<rect x="' + x + '" y="' + y + '" width="1" height="1"/>';
    }
    return '<svg class="qr" viewBox="-2 -2 ' + (n + 4) + ' ' + (n + 4) + '" role="img" aria-label="' + e(etiqueta || 'Código QR de la venta armada') + '" shape-rendering="crispEdges"><rect x="-2" y="-2" width="' + (n + 4) + '" height="' + (n + 4) + '" class="qr__fondo"/><g fill="currentColor">' + celdas + '</g>' + ojo(0, 0) + ojo(n - 7, 0) + ojo(0, n - 7) + '</svg>';
  };
})();

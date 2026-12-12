/* La entrada de la oficina: cómo se comporta cada paso de la maqueta.
   No hay servidor: «Qué responde el servidor», en el panel de la maqueta, decide la respuesta.
   Lo que aquí se resuelve es lo que pasará a la función «Entrar a la oficina»: qué se valida, qué
   dice cada error, a dónde va el foco, qué se conserva entre pasos y cuándo se puede pedir otro
   código. El gato (gato.js) solo escucha: si no carga, nada de esto cambia. */
(function () {
  'use strict';

  var texto = window.EntrarTextos.texto;
  var raiz = document.documentElement;
  var cuerpo = document.body;

  // El nombre de la pestaña de cada paso (WCAG 2.4.2).
  var PESTANA = {
    entrar: 'entrar', 'entrar-b': 'entrar', correo: 'correo', codigo: 'codigo', pedir: 'pedir',
    invitacion: 'invitacion', recuperar: 'recuperar', 'clave-nueva': 'clave_nueva', listo: 'listo',
  };
  // El orden de los pasos: dice si un cambio de vista va hacia adelante o hacia atrás.
  var ORDEN = ['entrar', 'entrar-b', 'pedir', 'correo', 'recuperar', 'invitacion', 'codigo', 'clave-nueva', 'listo'];
  // Las vistas que piden escribir: en el teléfono, la vitrina se hace una línea.
  var COMPACTAS = ['entrar-b', 'correo', 'recuperar', 'codigo', 'clave-nueva'];
  // Lo que en la función son datos de identidad, con su fecha (nunca escritos en una frase).
  var DATOS = { minimo: 15, minutosDelCodigo: 10, minutosDeBloqueo: 15, esperaReenvio: 45 };
  var LARGO_MINIMO = DATOS.minimo;
  var ESPERA_REENVIO = DATOS.esperaReenvio;
  var DEMORA = 800;
  var CODIGO_QUE_VALE = '246810';
  var CORREO_DE_MUESTRA = 'rosa@gmail.com';

  var estado = {
    vista: null,
    correo: '',
    para: 'entrar', // para qué es el código o la clave nueva: entrar, recuperar o invitacion
    respuesta: 'duena',
    sinRed: false,
    reenvio: null,
  };

  // ---------- Textos: toda frase sale del catálogo ----------
  document.querySelectorAll('[data-texto]').forEach(function (el) {
    el.textContent = texto(el.getAttribute('data-texto'), { minimo: DATOS.minimo });
  });
  document.querySelectorAll('[data-texto-alt]').forEach(function (el) {
    el.setAttribute('alt', texto(el.getAttribute('data-texto-alt')));
  });
  document.querySelectorAll('[data-mostrar]').forEach(function (boton) {
    boton.setAttribute('aria-label', texto('oficina.clave.mostrar_largo'));
  });
  // El reloj de arena de «ocupado», en cada botón que envía.
  document.querySelectorAll('form button[type="submit"]').forEach(function (boton) {
    boton.insertAdjacentHTML('afterbegin', '<svg class="icono icono--espera" aria-hidden="true"><use href="#i-espera"/></svg>');
  });

  function avisar(animo) {
    document.dispatchEvent(new CustomEvent('entrar:animo', { detail: { animo: animo } }));
  }

  // ---------- Las vistas ----------
  // La vista de la dirección; null si la dirección no es un paso (un ancla de la página), para
  // que nunca saque a la persona del paso en que está.
  function vistaDelHash() {
    var nombre = (location.hash || '#entrar').slice(1);
    if (nombre === 'entrar' && cuerpo.getAttribute('data-variante') === 'b') nombre = 'entrar-b';
    if (nombre === 'entrar-b' && cuerpo.getAttribute('data-variante') !== 'b') nombre = 'entrar';
    return document.querySelector('section[data-vista="' + nombre + '"]') ? nombre : null;
  }

  function prepararVista(nombre) {
    if (nombre === 'codigo') {
      var correo = estado.correo || CORREO_DE_MUESTRA;
      document.querySelector('[data-codigo-texto]').textContent =
        texto('oficina.codigo.texto', { correo: correo, minutos: DATOS.minutosDelCodigo }, DATOS.minutosDelCodigo);
      var otro = document.querySelector('[data-otro-correo]');
      otro.setAttribute('href', estado.para === 'recuperar' ? '#recuperar' : '#correo');
      document.getElementById('campo-codigo').value = '';
      document.querySelector('[data-reenviado]').textContent = '';
      empezarEspera();
    } else {
      pararEspera();
    }
    if (nombre === 'invitacion') {
      // En la función, el enlace del correo trae la invitación; aquí, el correo de muestra.
      estado.para = 'invitacion';
      estado.correo = estado.correo || CORREO_DE_MUESTRA;
      var vencida = estado.respuesta === 'invitacion-vencida';
      var vista = document.querySelector('section[data-vista="invitacion"]');
      vista.querySelector('h1').textContent = texto(vencida ? 'oficina.invitacion.titulo_vencida' : 'oficina.invitacion.titulo');
      vista.querySelector('[data-invitacion-texto]').textContent = vencida
        ? texto('oficina.invitacion.texto_vencida')
        : texto('oficina.invitacion.texto', { correo: estado.correo });
      vista.querySelector('[data-invitacion-acciones]').hidden = vencida;
      vista.querySelector('[data-invitacion-pedir]').hidden = !vencida;
    }
    if (nombre === 'clave-nueva') {
      document.querySelector('[data-correo-oculto]').value = estado.correo || CORREO_DE_MUESTRA;
      document.querySelector('[data-boton-clave-nueva]').textContent =
        texto(estado.para === 'recuperar' ? 'oficina.clave_nueva.guardar' : 'oficina.clave_nueva.crear');
      var campo = document.getElementById('campo-clave-nueva');
      campo.value = '';
      medirLargo(campo);
    }
    if (nombre === 'listo') avisar('contento');
    else avisar('normal');
  }

  function mostrarVista(nombre, enfocar) {
    var anterior = estado.vista;
    if (anterior === nombre) return;
    var ida = ORDEN.indexOf(nombre) >= ORDEN.indexOf(anterior || 'entrar');
    raiz.setAttribute('data-direccion', ida ? 'adelante' : 'atras');

    function cambiar() {
      document.querySelectorAll('.vista').forEach(function (v) {
        var es = v.getAttribute('data-vista') === nombre;
        v.hidden = !es;
        if (!es) limpiarErrores(v);
      });
      estado.vista = nombre;
      cuerpo.setAttribute('data-paso', nombre);
      document.title = texto('oficina.pestana.' + PESTANA[nombre]);
      cuerpo.toggleAttribute('data-compacta', COMPACTAS.indexOf(nombre) >= 0);
      document.querySelectorAll('[data-correo-compartido]').forEach(function (c) {
        if (estado.correo && !c.value) c.value = estado.correo;
      });
      prepararVista(nombre);
    }
    // El foco va al título del paso nuevo, para que el lector de pantalla diga dónde está. En el
    // código va directo al campo: así el teléfono ofrece el código que acaba de llegar.
    function enfocarTitulo() {
      if (!enfocar) return;
      var destino = nombre === 'codigo'
        ? document.getElementById('campo-codigo')
        : document.querySelector('[data-vista="' + nombre + '"] h1');
      if (destino) destino.focus();
      if (nombre !== 'listo') avisar('normal');
    }

    // El foco no espera a la animación: va apenas el paso nuevo está en la página.
    if (anterior && document.startViewTransition) {
      var transicion = document.startViewTransition(cambiar);
      transicion.updateCallbackDone.then(enfocarTitulo, enfocarTitulo);
    } else {
      cambiar();
      enfocarTitulo();
    }
  }

  window.addEventListener('hashchange', function () {
    var nombre = vistaDelHash();
    if (nombre) mostrarVista(nombre, true);
  });

  function ir(nombre) {
    if (('#' + nombre) === location.hash || (nombre === 'entrar-b' && location.hash === '#entrar')) {
      mostrarVista(nombre, true);
    } else {
      location.hash = nombre === 'entrar-b' ? 'entrar' : nombre;
    }
  }

  // ---------- Errores: el del campo, junto al campo; el del servidor, arriba, con el foco ----------
  function errorDeCampo(campo, clave) {
    var caja = campo.closest('.campo');
    var error = caja.querySelector('.campo__error');
    if (!error.id) error.id = campo.id + '-error';
    error.querySelector('span').textContent = texto(clave, { minimo: DATOS.minimo });
    error.hidden = false;
    campo.setAttribute('aria-invalid', 'true');
    var describe = (campo.getAttribute('aria-describedby') || '').split(' ').filter(Boolean);
    if (describe.indexOf(error.id) < 0) describe.push(error.id);
    campo.setAttribute('aria-describedby', describe.join(' '));
  }

  function quitarErrorDeCampo(campo) {
    var caja = campo.closest('.campo');
    if (!caja) return;
    var error = caja.querySelector('.campo__error');
    if (!error || error.hidden) return;
    error.hidden = true;
    campo.removeAttribute('aria-invalid');
    var describe = (campo.getAttribute('aria-describedby') || '').split(' ').filter(function (id) { return id && id !== error.id; });
    if (describe.length) campo.setAttribute('aria-describedby', describe.join(' '));
    else campo.removeAttribute('aria-describedby');
  }

  function avisoDe(vista) {
    return vista.querySelector('[data-aviso]');
  }

  function errorArriba(vista, clave, datos, cuenta) {
    var aviso = avisoDe(vista);
    aviso.querySelector('p').textContent = texto(clave, datos, cuenta);
    aviso.hidden = false;
    aviso.focus();
    avisar('duda');
  }

  function limpiarErrores(vista) {
    var aviso = avisoDe(vista);
    if (aviso) aviso.hidden = true;
    vista.querySelectorAll('input[aria-invalid]').forEach(quitarErrorDeCampo);
  }

  // ---------- Validar lo que se puede validar aquí ----------
  var FORMA_DE_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function revisarCorreo(campo) {
    var valor = campo.value.trim();
    campo.value = valor;
    if (!valor) return 'oficina.errores.correo_vacio';
    if (!FORMA_DE_CORREO.test(valor)) return 'oficina.errores.correo_forma';
    return null;
  }

  function revisarFormulario(form) {
    var primero = null;
    form.querySelectorAll('input:not([hidden])').forEach(function (campo) {
      quitarErrorDeCampo(campo);
      var clave = null;
      if (campo.type === 'email') clave = revisarCorreo(campo);
      else if (campo.getAttribute('data-mira') === 'clave' && !campo.value) clave = 'oficina.errores.clave_vacia';
      else if (campo.id === 'campo-codigo' && !/^\d{6}$/.test(campo.value)) clave = 'oficina.errores.codigo_incompleto';
      else if (campo.hasAttribute('data-largo') && campo.value.length < LARGO_MINIMO) clave = 'oficina.errores.clave_corta';
      if (clave) {
        errorDeCampo(campo, clave);
        if (!primero) primero = campo;
      }
    });
    if (primero) {
      primero.focus();
      avisar('duda');
    }
    return !primero;
  }

  // ---------- Ocupado: un solo envío a la vez ----------
  function ocupar(form) {
    var boton = form.querySelector('button[type="submit"]');
    boton.setAttribute('aria-busy', 'true');
    boton.setAttribute('aria-disabled', 'true');
    form.setAttribute('data-ocupado', '');
    return function soltar() {
      boton.removeAttribute('aria-busy');
      boton.removeAttribute('aria-disabled');
      form.removeAttribute('data-ocupado');
    };
  }

  function servidor(responder) {
    return new Promise(function (listo) {
      setTimeout(function () { listo(responder()); }, DEMORA);
    });
  }

  // ---------- Lo que hace cada formulario ----------
  var ACCIONES = {
    google: function (form, vista) {
      var deLaInvitacion = vista.getAttribute('data-vista') === 'invitacion';
      return servidor(function () {
        if (estado.respuesta === 'google-no') return 'no-responde';
        if (estado.respuesta === 'sin-acceso' && !deLaInvitacion) return 'sin-acceso';
        return 'bien';
      }).then(function (r) {
        if (r === 'bien') return ir('listo');
        // RF-NEG-01: sin invitación no se crea nada; se dice cómo pedir el acceso.
        if (r === 'sin-acceso') return errorArriba(vista, 'identidad.entrar.errores.sin_invitacion');
        if (deLaInvitacion) return errorArriba(vista, 'identidad.entrar.errores.google_no_responde_con_correo');
        // RF-NEG-01: si Google no responde, se ofrece el correo sin perder lo escrito.
        if (vista.getAttribute('data-vista') === 'correo') return errorArriba(vista, 'identidad.entrar.errores.google_no_responde_con_correo');
        var destino = cuerpo.getAttribute('data-variante') === 'b' ? 'entrar-b' : 'correo';
        ir(destino);
        setTimeout(function () {
          errorArriba(document.querySelector('[data-vista="' + destino + '"]'), 'identidad.entrar.errores.google_no_responde_con_correo');
        }, 260);
      });
    },

    entrar: function (form, vista) {
      estado.correo = form.querySelector('input[type="email"]').value;
      estado.para = 'entrar';
      return servidor(function () { return estado.respuesta; }).then(function (r) {
        var clave = form.querySelector('input[data-mira="clave"]');
        if (r === 'no-corresponde' || r === 'demasiados') {
          clave.value = '';
          if (r === 'no-corresponde') errorArriba(vista, 'identidad.entrar.errores.no_corresponde');
          else errorArriba(vista, 'identidad.entrar.errores.demasiados_intentos', { minutos: DATOS.minutosDeBloqueo }, DATOS.minutosDeBloqueo);
          return;
        }
        if (r === 'bien') return ir('listo');
        ir('codigo'); // RF-NEG-02: la dueña confirma con el código al correo
      });
    },

    'pedir-codigo': function (form) {
      estado.correo = form.querySelector('input[type="email"]').value;
      estado.para = form.getAttribute('data-para');
      return servidor(function () { return 'bien'; }).then(function () { ir('codigo'); });
    },

    codigo: function (form, vista) {
      var campo = form.querySelector('#campo-codigo');
      return servidor(function () {
        return estado.respuesta === 'codigo-no' || campo.value !== CODIGO_QUE_VALE ? 'no-vale' : 'bien';
      }).then(function (r) {
        if (r !== 'bien') {
          errorDeCampo(campo, 'identidad.entrar.errores.codigo_al_correo_no_vale');
          campo.select();
          campo.focus();
          avisar('duda');
          return;
        }
        ir(estado.para === 'entrar' ? 'listo' : 'clave-nueva');
      });
    },

    'clave-nueva': function (form) {
      var campo = form.querySelector('#campo-clave-nueva');
      return servidor(function () { return estado.respuesta === 'filtrada' ? 'filtrada' : 'bien'; }).then(function (r) {
        if (r === 'filtrada') {
          // RNF-SEG-03: una clave filtrada se rechaza, y se dice por qué sin asustar.
          errorDeCampo(campo, 'identidad.entrar.errores.clave_filtrada');
          campo.focus();
          avisar('duda');
          return;
        }
        ir('listo');
      });
    },
  };

  document.addEventListener('submit', function (e) {
    var form = e.target;
    var accion = ACCIONES[form.getAttribute('data-accion')];
    if (!accion) return;
    e.preventDefault();
    if (form.hasAttribute('data-ocupado')) return;
    var vista = form.closest('.vista');
    var aviso = avisoDe(vista);
    if (aviso) aviso.hidden = true;
    if (!revisarFormulario(form)) return;
    // Sin red, el aviso fijo ya lo dice: no se suma otro, se lleva el foco a él.
    if (estado.sinRed) {
      document.getElementById('aviso-red').focus();
      avisar('duda');
      return;
    }
    var soltar = ocupar(form);
    accion(form, vista).finally(soltar);
  });

  // ---------- Mientras escribe ----------
  document.addEventListener('input', function (e) {
    var campo = e.target;
    if (!(campo instanceof HTMLInputElement)) return;
    quitarErrorDeCampo(campo);
    if (campo.hasAttribute('data-correo-compartido')) estado.correo = campo.value;
    if (campo.id === 'campo-codigo') {
      var limpio = campo.value.replace(/\D/g, '').slice(0, 6);
      if (limpio !== campo.value) campo.value = limpio;
      // Pegó o el teléfono lo completó: se envía solo, una vez.
      if (limpio.length === 6 && campo.getAttribute('data-enviado') !== limpio) {
        campo.setAttribute('data-enviado', limpio);
        campo.form.requestSubmit();
      }
    }
    if (campo.hasAttribute('data-largo')) medirLargo(campo);
  });

  function medirLargo(campo) {
    var n = campo.value.length;
    var caja = campo.closest('.campo');
    var barra = caja.querySelector('.largo');
    barra.querySelector('[data-largo-barra]').style.setProperty('--avance', String(Math.min(1, n / LARGO_MINIMO)));
    barra.toggleAttribute('data-alcanza', n >= LARGO_MINIMO);
    var texto_largo = caja.querySelector('[data-largo-texto]');
    texto_largo.toggleAttribute('data-alcanza', n >= LARGO_MINIMO);
    texto_largo.querySelector('span').textContent = n >= LARGO_MINIMO
      ? texto('oficina.clave_nueva.alcanza')
      : texto('oficina.clave_nueva.faltan', { cuantas: LARGO_MINIMO - n }, LARGO_MINIMO - n);
  }

  // Mayúsculas activadas en un campo de clave.
  function revisarMayusculas(e) {
    var campo = e.target;
    if (!(campo instanceof HTMLInputElement) || campo.getAttribute('data-mira') !== 'clave' || !e.getModifierState) return;
    var nota = campo.closest('.campo').querySelector('[data-mayusculas]');
    nota.hidden = !e.getModifierState('CapsLock');
  }
  document.addEventListener('keydown', revisarMayusculas);
  document.addEventListener('keyup', revisarMayusculas);
  document.addEventListener('focusout', function (e) {
    var caja = e.target.closest && e.target.closest('.campo');
    var nota = caja && caja.querySelector('[data-mayusculas]');
    if (nota) nota.hidden = true;
  });

  // Mostrar u ocultar la clave. El nombre del botón no cambia; cambia si está presionado.
  document.addEventListener('click', function (e) {
    var boton = e.target.closest && e.target.closest('[data-mostrar]');
    if (!boton) return;
    var campo = document.getElementById(boton.getAttribute('aria-controls'));
    var ver = campo.type === 'password';
    campo.type = ver ? 'text' : 'password';
    boton.setAttribute('aria-pressed', String(ver));
  });

  // ---------- Enviar otro código, con su espera a la vista ----------
  function empezarEspera() {
    pararEspera();
    var boton = document.querySelector('[data-reenviar]');
    var cartel = document.querySelector('[data-espera]');
    var quedan = ESPERA_REENVIO;
    boton.disabled = true;
    cartel.textContent = texto('oficina.codigo.espere', { segundos: quedan }, quedan);
    estado.reenvio = setInterval(function () {
      quedan--;
      if (quedan <= 0) {
        pararEspera();
        boton.disabled = false;
        cartel.textContent = '';
        return;
      }
      cartel.textContent = texto('oficina.codigo.espere', { segundos: quedan }, quedan);
    }, 1000);
  }
  function pararEspera() {
    if (estado.reenvio) clearInterval(estado.reenvio);
    estado.reenvio = null;
  }
  document.querySelector('[data-reenviar]').addEventListener('click', function () {
    var campo = document.getElementById('campo-codigo');
    campo.value = '';
    campo.removeAttribute('data-enviado');
    quitarErrorDeCampo(campo);
    document.querySelector('[data-reenviado]').textContent = texto('oficina.codigo.reenviado');
    empezarEspera();
    campo.focus();
  });

  // ---------- Sin internet ----------
  function ponerSinRed(sin) {
    estado.sinRed = sin;
    document.getElementById('aviso-red').hidden = !sin;
  }
  window.addEventListener('offline', function () { ponerSinRed(true); });
  window.addEventListener('online', function () { ponerSinRed(false); });

  // Desde la invitación, «Crear con su correo» lleva a elegir la clave: el enlace ya probó el correo.
  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('[data-crear-con-correo]')) estado.para = 'invitacion';
  });

  // ---------- Salir (en la maqueta, volver a empezar) ----------
  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('[data-salir]')) {
      estado.correo = '';
      document.querySelectorAll('form').forEach(function (f) { f.reset(); });
    }
  });

  // ---------- El panel de la maqueta ----------
  var GUARDADO = 'coddvisor-maqueta-entrar';
  var ajustes = {};
  try { ajustes = JSON.parse(localStorage.getItem(GUARDADO) || '{}'); } catch (err) { ajustes = {}; }

  function aplicar(nombre, valor) {
    if (nombre === 'variante') {
      cuerpo.setAttribute('data-variante', valor || 'a');
      if (estado.vista === 'entrar' || estado.vista === 'entrar-b') mostrarVista(valor === 'b' ? 'entrar-b' : 'entrar', false);
    } else if (nombre === 'tema') {
      // La entrada abre de noche; el día queda a un toque y se recuerda en este equipo.
      var tema = valor === 'claro' ? 'claro' : 'oscuro';
      raiz.setAttribute('data-tema', tema);
      var boton = document.querySelector('[data-cambiar-tema]');
      boton.querySelector('[data-tema-texto]').textContent = texto(tema === 'claro' ? 'oficina.tema.a_noche' : 'oficina.tema.a_dia');
    } else if (nombre === 'respuesta') {
      estado.respuesta = valor || 'duena';
    } else if (nombre === 'menos') {
      raiz.classList.toggle('menos-movimiento', Boolean(valor));
      document.dispatchEvent(new CustomEvent('entrar:menos-movimiento'));
    } else if (nombre === 'sin-red') {
      ponerSinRed(Boolean(valor) || navigator.onLine === false);
    }
  }

  document.querySelectorAll('[data-ajuste]').forEach(function (control) {
    var nombre = control.getAttribute('data-ajuste');
    if (nombre in ajustes) {
      if (control.type === 'checkbox') control.checked = Boolean(ajustes[nombre]);
      else control.value = ajustes[nombre];
    }
    aplicar(nombre, control.type === 'checkbox' ? control.checked : control.value);
    control.addEventListener('change', function () {
      var valor = control.type === 'checkbox' ? control.checked : control.value;
      ajustes[nombre] = valor;
      try { localStorage.setItem(GUARDADO, JSON.stringify(ajustes)); } catch (err) { /* sin almacenamiento */ }
      aplicar(nombre, valor);
    });
  });

  // El botón de la cabecera cambia entre noche y día, igual que el panel de la maqueta.
  document.querySelector('[data-cambiar-tema]').addEventListener('click', function () {
    var control = document.querySelector('[data-ajuste="tema"]');
    control.value = raiz.getAttribute('data-tema') === 'claro' ? '' : 'claro';
    control.dispatchEvent(new Event('change'));
  });

  // ---------- Arranque: la vista de la dirección, sin mover el foco ----------
  if (navigator.onLine === false) ponerSinRed(true);
  mostrarVista(vistaDelHash() || (cuerpo.getAttribute('data-variante') === 'b' ? 'entrar-b' : 'entrar'), false);

  window.EntrarMaqueta = { estado: function () { return { vista: estado.vista, correo: estado.correo, para: estado.para }; } };
})();

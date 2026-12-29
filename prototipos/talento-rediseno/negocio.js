/* Talento, maqueta del rediseño: las pantallas de quien contrata (Rosa, Panadería Trigo Dorado).
   Inicio con lo que hay por resolver, Mis avisos en tabla, la bandeja de postulantes (lista y ficha, o columnas),
   Publicar en una pantalla con su vista previa, Mi gente, Mi negocio, Planes y pagos, Equipo y el cartel con código. */
(() => {
  'use strict';
  const D = window.D;
  const { esc, ic, soles } = C;
  // R29: con el negocio recién registrado (Pantallas, «Corregir mi RUC»), Rosa solo ve los avisos que manda desde entonces.
  const misAvisos = (C.misAvisos = () => C.E.avisos.filter((a) => a.negocio === D.negocioSesion && (!C.E.recien || a.deRecien)));
  // RF-TAL-02: el RUC se corrige mientras el negocio no envió ningún aviso.
  C.sePuedeCorregir = () => C.E.recien && !misAvisos().length;
  // Abierto es lo que recibe postulaciones, y el pausado por el RUC, que vuelve al regularizarlo. No lo son el
  // cerrado, el vencido ni el que se corrige (RF-TAL-23).
  const abierto = (a) => !a.estado || a.estado === 'pausado';
  const deAviso = (id) => C.E.postulantes.filter((x) => x.aviso === id);
  // La postulación de quien mira, de antes de sumarse al negocio. Cuenta en el total, que es uno solo en todas las
  // pantallas, y no entre los nuevos: la responde otra persona de su equipo.
  const suyaEn = (a) => (D.postulacionPropia.aviso === a.id && a.cifras.postulan > 0 ? D.postulacionPropia : null);
  const postularon = (a) => (a.id === 'a1' ? deAviso(a.id).length + (suyaEn(a) ? 1 : 0) : a.cifras.postulan);
  // Quien ya está contratada y quien ya recibió su respuesta no esperan otra (RF-TAL-12).
  const esperaRespuesta = (p) => !['contratado', 'no'].includes(p.etapa);
  const q = (id) => C.E.postulantes.find((x) => x.id === id);
  const primero = (s) => String(s).split(' ')[0];
  const ETQ = {
    nuevo: ['Nuevos', 'bandeja', 'neutro', 'Nuevo'],
    interesa: ['Le interesan', 'estrella', 'marca', 'Le interesa'],
    entrevista: ['Entrevista', 'calendario', 'ok', 'Tiene entrevista'],
    contratado: ['Contratados', 'checkCirculo', 'ok', 'Contratado'],
    no: ['No siguen', 'x', 'neutro', 'No sigue'],
  };
  const plan = () => D.planes.find((p) => p.clave === C.E.plan);
  // Cerrado lo cierra el negocio; pausado, el RUC que dejó de figurar activo y habido (RF-TAL-04); corrigiendo, el
  // negocio lo cerró para corregirlo y lo publica sin gastar hasta corregirHasta; vencido pasó su fecha (RF-TAL-23).
  const ESTADO_AVISO = { cerrado: ['neutro', 'x', 'Cerrado'], pausado: ['aviso', 'alerta', 'Pausado'] };
  const estadoAviso = (a) => {
    if (a.estado === 'vencido') return C.estado('neutro', 'reloj', C.frase(a.vence, { hoy: 'Venció hoy', ayer: 'Venció ayer', otro: (f) => `Venció el ${f}` }));
    if (a.estado === 'corrigiendo') return `<div class="doble">${C.estado('aviso', 'nota', 'Lo está corrigiendo')}<span>${C.frase(a.corregirHasta, { hoy: 'Publíquelo hoy y no gasta.', otro: (f) => `Publíquelo antes del ${f} y no gasta.` })}</span></div>`;
    return a.estado ? C.estado(...ESTADO_AVISO[a.estado]) : a.vence <= 5 ? C.estado('aviso', 'reloj', C.vence(a.vence)) : C.estado('ok', 'checkCirculo', 'Abierto');
  };
  // Quienes siguen sin respuesta: a quienes les llega el cierre. La confirmación y el cierre cuentan con esta misma
  // consulta, así que el número que se ve antes es el que se avisa. Solo el aviso a1 tiene postulantes en la maqueta:
  // los demás dicen cuántos en sus cifras.
  const sinRespuestaDe = (a) => (a.id === 'a1' ? deAviso(a.id).filter((x) => x.etapa === 'nuevo') : []);
  const sinRespuesta = (a) => (a.id === 'a1' ? sinRespuestaDe(a).length : a.cifras.sinRespuesta || 0);
  // Quienes siguen esperando su respuesta en un aviso que ya no recibe postulaciones: los de Le interesa y Entrevista,
  // y mientras se corrige, también los nuevos. Baja cada vez que el negocio responde (RF-TAL-12).
  const enProceso = (a) => (a.id === 'a1' ? deAviso(a.id).filter((x) => ['interesa', 'entrevista'].includes(x.etapa)).length : a.cifras.esperan || 0);
  const esperan = (a) => (a.estado === 'corrigiendo' ? enProceso(a) + sinRespuesta(a) : enProceso(a));
  const hastaCorregir = (a) => Math.min(D.diasParaCorregir, a.vence);
  const PAUSADO = 'Está pausado porque su RUC dejó de figurar activo y habido. Al regularizarlo, publíquelo otra vez.';

  // ---------- Inicio ----------
  function pendientes() {
    const E = C.E, out = [];
    const nuevos = E.postulantes.filter((x) => x.etapa === 'nuevo');
    if (nuevos.length) {
      const dl = Math.min(...nuevos.map((x) => D.plazoRespuesta - x.hace));
      out.push({ cl: 'aviso', ic: 'bandeja', t: `${nuevos.length} ${nuevos.length === 1 ? 'persona espera' : 'personas esperan'} su respuesta`, d: `Ayudante de panadería. ${C.frase(dl, { hoy: 'Tiene hasta hoy para responderles.', otro: (f) => `Tiene hasta el ${f} para responderles.` })}`, b: 'Revisar', accion: 'ir-pestana', datos: 'data-v="nuevo"' });
    }
    const ana = E.postulantes.find((x) => x.etapa === 'entrevista' && !x.citaOk);
    if (ana) out.push({ ic: 'calendario', t: `Confirme la entrevista con ${ana.nombre}`, d: `${C.cita(ana.cita)}. Si no puede, cámbiela desde su ficha.`, b: 'Confirmar', accion: 'cita-ok', datos: `data-id="${ana.id}"` });
    misAvisos().filter((a) => !a.estado && a.vence <= 5).forEach((a) => out.push({ cl: 'aviso', ic: 'reloj', t: `${a.puesto}: ${C.vence(a.vence).toLowerCase()}`, d: 'Renuévelo si sigue buscando o ciérrelo si ya encontró a alguien.', b: 'Renovar', accion: 'renovar', datos: `data-id="${a.id}"` }));
    E.miGente.forEach((g, i) => { if (g.grupo === 'volver') out.push({ ic: 'estrella', t: `Valore a ${g.nombre}`, d: `Dejó de trabajar con usted el ${C.fecha(-4)}. Se publica cuando las dos partes valoren.`, b: 'Valorar', accion: 'valorar-persona', datos: `data-i="${i}"` }); });
    return out;
  }
  C.V.panel = () => {
    const E = C.E, n = C.neg(D.negocioSesion), abiertos = misAvisos().filter(abierto);
    const nuevos = E.postulantes.filter((x) => x.etapa === 'nuevo').length;
    const cita = E.postulantes.find((x) => x.etapa === 'entrevista');
    const quedan = plan().publicaciones - E.usadas;
    const pend = pendientes();
    const conCartel = misAvisos().find((a) => !a.estado);
    const vistas = abiertos.reduce((s, a) => s + a.cifras.vistas, 0), postulan = abiertos.reduce((s, a) => s + postularon(a), 0);
    return {
      titulo: 'Inicio', corto: 'Inicio',
      banda: `<section class="banda-v portada-v" data-tema="oscuro"><div class="banda-v__dentro"><div class="portada-v__texto">
        ${C.lema('negocio')}<h1>Buenos días, <span class="resalte">${esc(primero(n.duena))}.</span></h1><p class="bajada">${esc(n.nombre)}, ${esc(n.distrito)}. Hoy es ${C.fecha(0)}.</p>
        <div class="acciones">
          <a class="tarjeta accion principal" href="#publicar"><span class="cuadro">${ic('mas')}</span><span class="doble"><b>Publicar un aviso</b><span class="chico">${quedan > 0 ? `Le ${quedan === 1 ? 'queda 1' : `quedan ${quedan}`} ${plan().precio ? 'de su plan' : 'sin costo'} este mes` : `Ya usó las de este mes. La siguiente cuesta ${soles(D.publicacionSuelta)}`}</span></span></a>
          <a class="tarjeta accion" href="#postulantes-a1"><span class="cuadro">${ic('bandeja')}</span><span class="doble"><b>Revisar postulantes</b><span class="chico medio">${nuevos ? `${nuevos} esperan respuesta` : 'Está al día'}</span></span></a>
          ${conCartel ? `<button class="tarjeta accion" data-accion="cartel" data-id="${conCartel.id}"><span class="cuadro">${ic('qr')}</span><span class="doble"><b>Imprimir el cartel</b><span class="chico medio">Para la puerta del local</span></span></button>` : ''}
          <a class="tarjeta accion" href="#mi-gente"><span class="cuadro">${ic('libro')}</span><span class="doble"><b>Llamar a mi gente</b><span class="chico medio">${E.miGente.filter((g) => g.grupo !== 'volver').length} personas en su lista</span></span></a>
        </div>
      </div></div></section>`,
      html: `<div class="pagina">
        <div class="cifras">
          <div class="cifra-c"><span class="rotulo">Avisos abiertos</span><b class="cifra">${abiertos.length}</b><a class="enlace" href="#mis-avisos">Ver avisos</a></div>
          <div class="cifra-c"><span class="rotulo">Postulantes nuevos</span><b class="cifra">${nuevos}</b>${nuevos ? C.estado('aviso', 'reloj', 'Esperan su respuesta') : C.estado('ok', 'checkCirculo', 'Al día')}</div>
          <div class="cifra-c"><span class="rotulo">Entrevistas esta semana</span><b class="cifra">${E.postulantes.filter((x) => x.etapa === 'entrevista').length}</b><span class="chico medio">${cita ? `${esc(C.cita(cita.cita))}, ${esc(primero(cita.nombre))}` : 'Ninguna'}</span></div>
          <div class="cifra-c"><span class="rotulo">Responde a tiempo</span><b class="cifra">${n.responde.pct} %</b>${C.estado('ok', 'rayo', 'Mantiene su sello')}</div>
        </div>
        <div class="dos-col">
          <section class="bloque"><h2>Por resolver</h2>
            <div class="tarjeta-plana lista">${pend.map((p) => `<div class="pendiente"><span class="cuadro ${p.cl || ''}">${ic(p.ic)}</span><div><b>${esc(p.t)}</b><p>${esc(p.d)}</p></div><button class="btn btn-3 btn-chico" data-accion="${p.accion}" ${p.datos}>${p.b}</button></div>`).join('') || `<div class="vacio">${ic('checkCirculo', 'ic-24')}<p>Está todo al día.</p></div>`}</div>
          </section>
          <aside class="pegado">
            <section class="tarjeta bloque"><h3>De dónde llega su gente</h3>
              <div class="mini-cifras"><div><b class="cifra">${C.num(vistas)}</b><span>vieron sus avisos</span></div><div><b class="cifra">${postulan}</b><span>postularon</span></div><div><b class="cifra">${E.hecho.cartel ? 0 : '—'}</b><span>por el cartel</span></div></div>
              <p class="chico medio">${E.hecho.cartel ? 'Su cartel está listo. Cuando alguien lo escanee, lo verá aquí.' : 'Pegue el cartel en la puerta: quien lo escanea llega directo al aviso y aquí verá cuántos vinieron por él.'}</p>
              ${conCartel ? `<button class="btn btn-2" data-accion="cartel" data-id="${conCartel.id}">${ic('qr')}${E.hecho.cartel ? 'Volver a imprimir' : 'Imprimir el cartel'}</button>` : ''}
            </section>
          </aside>
        </div>
      </div>`,
    };
  };

  // ---------- Mis avisos ----------
  // En el teléfono, «Postulantes» se esconde como «Vence», y lo que dice baja bajo el puesto (EX-29).
  const filaAviso = (a) => {
    const total = postularon(a);
    const nuevos = sinRespuesta(a), sigue = esperan(a);
    const linea = abierto(a) ? (nuevos ? `${nuevos} ${nuevos === 1 ? 'nuevo' : 'nuevos'}` : 'Sin nuevos') : sigue ? `${sigue} ${sigue === 1 ? 'sigue' : 'siguen'} esperando su respuesta` : 'Nadie espera su respuesta';
    return `<tr>
      <td><div class="doble"><a href="#postulantes-${a.id}">${esc(a.puesto)}</a><span>${C.sedes(a.negocio).length > 1 || C.lugar(a).estado ? `${esc(C.lugar(a).nombre)}${C.lugar(a).estado ? ' (quitado)' : ''}, ` : ''}${esc(C.donde(C.lugar(a)))}. ${esc(a.turno)}. ${C.pagoLargo(a)}</span><span class="solo-cel">${total} ${total === 1 ? 'postulante' : 'postulantes'}. ${linea}</span></div></td>
      <td class="ocultar-cel"><div class="doble"><span class="cuenta-t">${total}</span><span>${linea}</span></div></td>
      <td class="ocultar-cel">${a.estado === 'cerrado' ? '<span class="suave">—</span>' : `<span class="nw">${C.dia(a.vence)}</span>`}</td>
      <td>${estadoAviso(a)}</td>
      <td class="der"><button class="btn-ico" data-accion="menu-aviso" data-id="${a.id}" aria-label="Opciones de ${esc(a.puesto)}" aria-haspopup="menu">${ic('puntos')}</button></td>
    </tr>`;
  };
  // RF-TAL-40: Mis avisos trae una página y «Ver más avisos» hasta el último, del más nuevo al más viejo.
  // RF-TAL-51: se filtra por abiertos, por vencer, cerrados o todos, y cada filtro dice cuántos tiene, contados todos y no
  // solo los de la página. Un pausado sigue abierto: se puede terminar. «Por vencer» sale también en «Abiertos». (Cambio del
  // 23-dic-2026, R43: R31 los había quitado y preguntaba si se aprobaba así.) Las vistas de cada aviso esperan su ronda.
  const GRUPOS = {
    abiertos: { t: 'Abiertos', es: abierto, sin: 'No tiene avisos abiertos. Los que cerró o vencieron están en «Cerrados».' },
    por_vencer: { t: 'Por vencer', es: (a) => !a.estado && a.vence <= 5, sin: 'Ninguno de sus avisos está por vencer.' },
    cerrados: { t: 'Cerrados', es: (a) => !abierto(a), sin: 'No tiene avisos cerrados.' },
    todos: { t: 'Todos', es: () => true, sin: '' },
  };
  let grupo = ''; // el filtro tocado; vacío, los abiertos o, si no hay, todos
  const elElegido = (todos) => grupo || (todos.some(abierto) ? 'abiertos' : 'todos');
  const delGrupo = () => ordenados().filter(GRUPOS[elElegido(misAvisos())].es);
  // Al salir de Mis avisos, la próxima vez se abre con el filtro de entrada (nucleo.js vuelve a su primera página).
  window.addEventListener('hashchange', () => { if (C.leer().ruta !== 'mis-avisos') grupo = ''; });
  const ordenados = () => [...misAvisos()].sort((x, y) => x.hace - y.hace);
  // «Quienes postulan» abre con su portada también sin avisos (R36).
  const sinAvisos = (titulo, portada) => ({
    titulo, corto: titulo, angosta: !!portada, banda: portada,
    html: `<div class="pagina">
        ${portada ? '' : `<div class="enc"><div><h1>${titulo}</h1></div></div>`}
        <div class="vacio">${ic('maletin', 'ic-24')}<p><b>Todavía no tiene avisos</b><br>Cuente qué puesto busca y cuánto paga. Lo ven quienes buscan trabajo.</p><a class="btn btn-1" href="#publicar">Publicar un aviso</a></div>
      </div>`,
  });
  C.V['mis-avisos'] = () => {
    const E = C.E, todos = ordenados(), p = plan();
    const elegido = elElegido(todos), suyos = delGrupo();
    // Sin ningún aviso (no es un filtro sin resultados), la pantalla enseña qué hacer: el ícono, lo que verá aquí y
    // «Publicar un aviso» como su primer paso y su única acción principal, así que el encabezado no la repite
    // (EX-10, EX-14, RF-TAL-06). Es la misma forma que `Vacio` en producción (regla 4 de arquitectura/talento/CLAUDE.md,
    // un solo diseño): sin marco, sin ícono en el botón y sin bajada del plan, que solo acompaña a la tabla. Los datos de
    // la maqueta siempre traen avisos: este estado se ve con el negocio recién registrado, en Pantallas, «Corregir mi RUC».
    // (Cambio del 22-dic-2026: antes, solo borrando los de `negocioSesion` en `datos.js`.)
    if (!todos.length) return sinAvisos('Mis avisos');
    return {
      titulo: 'Mis avisos', corto: 'Mis avisos',
      html: `<div class="pagina">
        <div class="enc"><div><h1>Mis avisos</h1><p class="enc__bajada">Plan ${p.nombre}: usó ${E.usadas} de ${p.publicaciones} publicaciones de diciembre.</p></div>
          <div class="enc__acciones"><a class="btn btn-1" href="#publicar">${ic('mas')}Publicar un aviso</a></div></div>
        ${C.barraMeta(E.usadas, p.publicaciones, 'Publicaciones usadas')}
        ${C.pildoras('filtro-av', Object.entries(GRUPOS).map(([v, g]) => ({ v, t: g.t, n: todos.filter(g.es).length })), elegido, { leyenda: 'Mostrar', cambio: 'filtro-av' })}
        ${suyos.length ? '' : `<p class="medio">${GRUPOS[elegido].sin}</p>`}
        <div class="tabla-caja"${suyos.length ? '' : ' hidden'}><div class="tabla-scroll"><table class="tabla">
          <thead><tr><th>Aviso</th><th class="ocultar-cel">Postulantes</th><th class="ocultar-cel">Vence</th><th>Estado</th><th><span class="oculto">Opciones</span></th></tr></thead>
          <tbody>${C.aLaVista(suyos, D.paginaDeAvisos).map(filaAviso).join('')}</tbody>
        </table></div></div>
        ${C.verMas(suyos, D.paginaDeAvisos, 'mas-avisos', 'Ver más avisos')}
      </div>`,
      despues: (raiz) => C.enfocarLaNueva(raiz, (id) => `tbody a[href="#postulantes-${id}"]`),
    };
  };
  Object.assign(C.A, { 'mas-avisos': () => C.traerMas(delGrupo(), D.paginaDeAvisos) });

  // ---------- Postulantes: la bandeja ----------
  function ficha(p, a) {
    const E = C.E, reserva = (E.reserva || []).includes(p.id), [, icE, clE, txtE] = ETQ[p.etapa];
    const nom = primero(p.nombre);
    let acciones = '';
    if (p.etapa === 'nuevo' || p.etapa === 'interesa') {
      acciones = `<div class="tres">
        <button class="btn btn-3" data-accion="no-sigue" data-id="${p.id}">${ic('x')}No sigue</button>
        ${p.etapa === 'nuevo' ? `<button class="btn btn-2" data-accion="interesa" data-id="${p.id}">${ic('estrella')}Le interesa</button>` : `<button class="btn btn-2" data-accion="escribir-q">${ic('chat')}Escribir</button>`}
        <button class="btn btn-1" data-accion="invitar" data-id="${p.id}">${ic('calendario')}Invitar a entrevista</button></div>`;
      if (p.etapa === 'interesa') acciones = `<div class="aviso-s info">${ic('estrella')}<span>Le avisamos que le interesa. Invítele o decida antes del <b>${C.fecha(D.diasParaDecidir)}</b>.</span></div>` + acciones;
    } else if (p.etapa === 'entrevista') {
      acciones = `<div class="aviso-s ok">${ic('calendario')}<span><b>Entrevista: ${esc(C.cita(p.cita))}.</b> ${p.citaOk ? 'Confirmada.' : `${esc(nom)} ya la confirmó desde su celular.`}</span></div>
        <div class="tres"><button class="btn btn-3" data-accion="no-sigue" data-id="${p.id}">${ic('x')}No sigue</button><button class="btn btn-2" data-accion="invitar" data-id="${p.id}">${ic('reloj')}Cambiar la cita</button><button class="btn btn-1" data-accion="contratar" data-id="${p.id}">${ic('check')}Contratar</button></div>`;
    } else if (p.etapa === 'contratado') {
      acciones = `<div class="aviso-s ok">${ic('checkCirculo')}<span><b>${esc(empieza(p.primerDia))}</b> Ese día toca su alta en planilla (T-Registro): Coddvisor se lo recuerda en la mañana.</span></div>`;
    } else if (p.cerro) {
      // Lo que la persona ya leyó como cerrado queda cerrado: el negocio no le responde después (RF-TAL-23).
      acciones = `<div class="aviso-s info">${ic('info')}<span><b>No sigue en este aviso.</b> Le avisamos que cerró el aviso, con avisos parecidos para seguir buscando.</span></div>`;
    } else {
      const m = D.motivos.find((x) => x.texto === p.motivo) || D.motivos[3];
      acciones = `<div class="aviso-s info">${ic('info')}<span><b>No sigue en este aviso.</b> Le dijimos: «${esc(m.persona.replace('{requisito}', 'un requisito del aviso'))}»</span></div>`;
    }
    const chat = (E.chatsQ[p.id] || []).map((m) => `<div class="msg ${m.de === 'yo' ? 'mio' : ''}">${esc(m.t)}<small>${esc(C.pie(m.de === 'yo' ? 'Usted' : nom, m))}</small></div>`).join('') || `<p class="chico suave">Todavía no le escribe. Use una frase lista o escriba la suya.</p>`;
    return `<section class="tarjeta ficha" aria-label="Ficha de ${esc(p.nombre)}">
      <div class="ficha__cab"><span class="avatar avatar-56">${p.inicial}</span><div><h2>${esc(p.nombre)}</h2><p class="chico medio">${esc(p.distrito)}, a ${p.km} km del local. ${C.frase(-p.hace, { hoy: 'Postuló hoy.', ayer: 'Postuló ayer.', otro: (f) => `Postuló el ${f}.` })}</p>${C.estado(clE, icE, txtE)}</div>
        <button class="btn-ico" data-accion="reserva-q" data-id="${p.id}" aria-pressed="${reserva}" aria-label="${reserva ? 'Quitar de su reserva' : 'Guardar en su reserva'}" title="${reserva ? 'Está en su reserva' : 'Guardar en su reserva'}">${ic('guardar')}</button></div>
      ${acciones}
      ${p.foco ? `<div class="aviso-s info">${ic('info')}<span><b>Cuántas tenía abiertas.</b> ${esc(p.foco)}</span></div>` : ''}
      <dl class="datos">
        <div class="dato"><dt>Experiencia</dt><dd>${esc(p.exp)}</dd></div>
        <div class="dato"><dt>Estudios</dt><dd>${esc(p.estudios)}</dd></div>
        <div class="dato"><dt>Requisitos</dt><dd><ul class="req-lista">${C.nombresPedidos(a).map((r) => `<li>${p.tiene.includes(r) ? C.estado('ok', 'checkCirculo', esc(r)) : C.estado('neutro', 'reloj', `${esc(r)}, por confirmar`)}</li>`).join('')}</ul></dd></div>
        <div class="dato"><dt>CV</dt><dd>${p.cv ? '<button class="enlace" data-accion="ver-cv">Ver su CV</button>' : '<span class="suave">No envió CV</span>'}</dd></div>
      </dl>
      ${a.preguntas.length ? `<section class="bloque"><h3>Sus respuestas</h3>${a.preguntas.map((x, i) => `<div><p class="chico suave">${esc(x)}</p><p>${esc(p.respuestas[i] || 'Sin respuesta')}</p></div>`).join('')}</section>` : ''}
      <section class="bloque"><h3>Etiquetas</h3><div class="fichas">${D.etiquetasSugeridas.map((t) => `<button type="button" class="ficha-t" data-accion="etiqueta-q" data-id="${p.id}" data-t="${esc(t)}" aria-pressed="${(E.etiquetas[p.id] || []).includes(t)}">${esc(t)}</button>`).join('')}</div></section>
      <div class="campo"><label for="nota-${p.id}">Nota privada</label><textarea class="entrada" id="nota-${p.id}" data-entrada="nota-q" data-id="${p.id}" rows="2" placeholder="Por ejemplo: llamó para preguntar por el horario">${esc(E.notas[p.id] || '')}</textarea><p class="ayuda">Solo la ven usted y su equipo. Se guarda sola.</p></div>
      <section class="bloque chat"><h3>Conversación con ${esc(nom)}</h3>
        <div class="chat__msgs" id="msgs-q">${chat}</div>
        <div class="plantillas">${D.plantillas.map((x) => `<button type="button" class="ficha-t" data-accion="plantilla-q" data-m="${esc(x.m.replace('{nombre}', nom))}">${esc(x.t)}</button>`).join('')}</div>
        <form class="chat__escribir" data-enviar="msg-q" data-id="${p.id}"><label class="oculto" for="msg-q">Su mensaje</label><input class="entrada" id="msg-q" name="t" data-entrada="mensaje" aria-describedby="err-q" placeholder="Escriba a ${esc(nom)}" autocomplete="off"><button class="btn btn-2" type="submit" aria-label="Enviar">${ic('enviar')}</button></form>
        <p class="error-campo" id="err-q" role="alert" hidden></p>
      </section>
    </section>`;
  }
  C.fichaQ = ficha;
  // De la postulación más reciente a la más antigua: nada las ordena de otro modo ni les pone puntaje (RF-TAL-21).
  // La lista y el diálogo no dicen quién es: la llaman por su fecha (RF-TAL-10).
  const deCuando = (p) => C.frase(-p.hace, { hoy: 'Postulación de hoy', ayer: 'Postulación de ayer', otro: (f) => `Postulación del ${f}` });
  // Elegir varias para responderles juntas: las casillas salen al pedirlas y se van al cambiar de pantalla.
  let eligiendo = false;
  window.addEventListener('hashchange', () => { eligiendo = false; });
  const recientes = (l) => [...l].sort((x, y) => x.hace - y.hace || (y.hora || '').localeCompare(x.hora || ''));
  const elAviso = (id) => misAvisos().find((x) => x.id === id) || misAvisos()[0];
  C.V.postulantes = (id) => {
    if (!misAvisos().length) return sinAvisos('Quienes postulan', C.portada('<h1>Quienes postulan</h1>', { volver: ['mis-avisos', 'Volver a Mis avisos'] }));
    const E = C.E, a = elAviso(id), qs = recientes(deAviso(a.id)), pest = E.pestanaQ;
    const cuenta = (k) => qs.filter((x) => x.etapa === k).length;
    const lista = pest === 'todos' ? qs : qs.filter((x) => x.etapa === pest);
    // Ninguna ficha se abre sola: abrir una gasta una lectura del día, y eso lo decide la persona (RF-TAL-10).
    const sel = qs.find((x) => x.id === E.selQ);
    const nuevos = qs.filter((x) => x.etapa === 'nuevo');
    const limite = nuevos.length ? Math.min(...nuevos.map((x) => D.plazoRespuesta - x.hace)) : null;
    E.elegidosQ = E.elegidosQ.filter((x) => lista.some((y) => y.id === x && esperaRespuesta(y)));
    const el = E.elegidosQ.length, conCasillas = eligiendo || el > 0, puedeElegir = lista.some(esperaRespuesta);
    // La postulación de quien mira va en «Todos», por su fecha, y no se abre.
    const suya = suyaEn(a), total = postularon(a);
    const filas = recientes(suya && pest === 'todos' ? [...lista, suya] : lista);
    const modo = E.bandeja;
    // La lista no dice quién es nadie: el nombre y los datos salen al abrir la postulación (RF-TAL-10).
    // A qué opción de pago postuló: solo se dice si el aviso ofrece más de una, y no hace falta abrirla.
    const aCual = (p) => {
      const o = a.opciones?.length > 1 && a.opciones[p.opcion];
      return o ? `Postuló a ${C.pagoLargo({ pago: o })}, ${C.jornada(o.horasSemana, o.dias)}` : '';
    };
    const va = (icono, texto, clase) => `<span class="va ${clase}">${ic(icono)}${texto}</span>`;
    const enQueVa = (p) => (p.etapa === 'nuevo' ? va('reloj', 'Sin responder', 'va-espera')
      : p.etapa === 'interesa' ? va('checkCirculo', 'Me interesa', 'va-si')
        : p.etapa === 'entrevista' ? `${va('checkCirculo', 'Me interesa', 'va-si')}<small>${ic('calendario', 'ic-16')}Entrevista propuesta para el ${esc(C.cita(p.cita))}</small>`
          : p.etapa === 'contratado' ? va('checkCirculo', 'Contratado', 'va-si') : va('cerrado', 'Esta vez no', 'va-no'));
    const abiertaEl = (p) => (p.abierta == null ? va('correo', 'Sin abrir', '')
      : C.frase(-p.abierta, { hoy: 'Hoy', ayer: 'Ayer', otro: (f) => f }));
    const cual = (p) => `<span class="pl__texto"><b>${deCuando(p)}</b><span>${p.hora || ''}${(E.reserva || []).includes(p.id) ? `, en su reserva` : ''}</span>${aCual(p) ? `<span class="pl__opcion">${aCual(p)}</span>` : ''}</span>`;
    // Sin casilla donde no hay qué responder: queda su lugar, para que las filas sigan alineadas.
    const sinCasilla = conCasillas ? '<span class="pl__sin-casilla"></span>' : '';
    const NO_LA_ATIENDE = 'Usted postuló a este aviso antes de sumarse al negocio. La atiende otra persona de su equipo.';
    const filaSuya = (p) => `<div class="pl">${sinCasilla}<div class="pl__btn-suya pl-cap">${cual(p)}
          <span class="pl__va"><span class="oculto">En qué va: </span>${va('reloj', 'Sin responder', 'va-espera')}</span>
          <span class="pl__suya">${va('usuario', 'Es suya', '')}<small>${NO_LA_ATIENDE}</small></span></div></div>`;
    const fila = (p) => (p === suya ? filaSuya(p) : `<div class="pl"${p.id === E.selQ ? ' aria-current="true"' : ''}>
        ${conCasillas && esperaRespuesta(p) ? `<label class="casilla"><input type="checkbox" data-cambio="elegir-q" data-id="${p.id}"${E.elegidosQ.includes(p.id) ? ' checked' : ''} aria-label="Elegir la ${deCuando(p).toLowerCase()}, ${p.hora || ''}"></label>` : sinCasilla}
        <button type="button" class="pl__btn pl-cap" data-accion="ver-q" data-id="${p.id}">
          ${cual(p)}
          <span class="pl__va"><span class="oculto">En qué va: </span>${enQueVa(p)}</span>
          <span class="pl__abierta"><span class="pl__rotulo${p.abierta == null ? ' oculto' : ''}">Abierta por primera vez: </span>${abiertaEl(p)}</span>
          <span class="pl__abrir"><span>Abrir</span>${ic('der', 'ic-16')}</span>
        </button></div>`);
    const pestanas = `<div class="pestanas" role="tablist" aria-label="Etapas">${[['todos', 'Todos'], ['nuevo', 'Nuevos'], ['interesa', 'Le interesan'], ['entrevista', 'Entrevista'], ['contratado', 'Contratados'], ['no', 'No siguen']].map(([k, t]) => `<button type="button" role="tab" aria-selected="${k === pest}" data-accion="pestana-q" data-v="${k}">${t}<span class="cuenta">${k === 'todos' ? total : cuenta(k)}</span></button>`).join('')}</div>`;
    // Sin nadie en ninguna etapa no hay qué ordenar: solo se dice qué falta. Un aviso con cifras y sin personas es de la maqueta.
    const nadie = a.cifras.postulan ? 'Los postulantes de este aviso no están en la maqueta. Mire los de Ayudante de panadería.' : 'Todavía nadie postula a este aviso. Cuando alguien lo haga, aparecerá aquí.';
    const vacia = `<div class="vacio">${ic('bandeja', 'ic-24')}<p>${qs.length ? 'Nadie en esta etapa.' : nadie}</p></div>`;
    const bandeja = !qs.length ? vacia : `${pestanas}
      <div class="bandeja bandeja-cap${sel ? ' con-ficha' : ''}">
        <div class="lista-q${conCasillas ? ' con-casillas' : ''}">
          ${el ? `<div class="barra-lote"><b>${el} ${el === 1 ? 'elegida' : 'elegidas'}</b><span class="barra-lote__responder"><button class="btn btn-2 btn-chico" data-accion="lote-interesa">${ic('estrella')}Le interesan</button><button class="btn btn-3 btn-chico" data-accion="lote-no">${ic('x')}No siguen</button></span><button class="btn-ico" data-accion="lote-limpiar" aria-label="Quitar la selección">${ic('x')}</button></div>`
            : conCasillas ? `<div class="barra-lote"><label class="casilla"><input type="checkbox" data-cambio="elegir-todos"${puedeElegir ? '' : ' disabled'}><span>Todas las que ve</span></label><button class="btn-ico" data-accion="lote-limpiar" aria-label="Dejar de elegir">${ic('x')}</button></div>`
              : filas.length ? '<div class="pl-cab" aria-hidden="true"><span>Postulación</span><span>En qué va</span><span>Abierta por primera vez</span></div>' : ''}
          <div class="lista">${C.aLaVista(filas, D.paginaDePostulaciones).map(fila).join('') || vacia}</div>
          ${C.verMas(filas, D.paginaDePostulaciones, 'mas-postulaciones', 'Ver más postulaciones')}
        </div>
        ${sel ? `<div class="ficha-lado">${ficha(sel, a)}</div>` : ''}
      </div>`;
    // En las columnas no está la suya: se nombra debajo, para que el total cuadre con lo que se ve.
    const columnas = `<div class="cols">${['nuevo', 'interesa', 'entrevista', 'contratado'].map((k) => `<section class="col"><h3>${ETQ[k][0]}<span class="cuenta">${cuenta(k)}</span></h3>${qs.filter((x) => x.etapa === k).map((p) => `<button type="button" class="tarjeta tarjeta-q" data-accion="ver-q-panel" data-id="${p.id}"><b>${deCuando(p)}</b><span class="chico suave">${p.hora || ''}</span>${aCual(p) ? `<span class="chico suave">${aCual(p)}</span>` : ''}<span class="chico tarjeta-q__va">${enQueVa(p)}</span></button>`).join('') || '<p class="chico suave" style="padding:8px">Nadie aquí.</p>'}</section>`).join('')}</div>
      <div>${C.discreto('cerrado', `Ver a quienes no siguen (${cuenta('no')})`, { accion: 'pestana-lista', datos: 'data-v="no"' })}
        ${suya ? `<p class="nota-ico medio">${ic('usuario')}<span>Una postulación más es suya. ${NO_LA_ATIENDE}</span></p>` : ''}</div>`;
    return {
      titulo: `Quienes postulan: ${a.puesto}`, corto: 'Quienes postulan', angosta: true,
      banda: C.portada(`<h1>Quienes postulan</h1><p class="bajada">${esc(a.puesto)}</p>`, { volver: [`aviso-${a.id}`, 'Volver al aviso'] }),
      html: `<div class="pagina">
        ${qs.length ? `<p class="nota-ico postulan-nota">${ic('info')}<span>Aquí no ve datos personales. Abra una postulación para conocer a la persona. Abrir una postulación cuenta para el tope de hoy de su plan.</span></p>` : ''}
        <div class="enc">
          <div><p class="enc__bajada">${esc(a.turno)}.${qs.length ? ` ${total} ${total === 1 ? 'postulante' : 'postulantes'}, ${nuevos.length} ${nuevos.length === 1 ? 'nuevo' : 'nuevos'}.` : ''}${limite != null ? ` ${C.frase(limite, { hoy: 'Tiene hasta hoy para responder a los nuevos.', otro: (f) => `Tiene hasta el ${f} para responder a los nuevos.` })}` : ''}</p></div>
          <div class="enc__acciones postulan-acciones">${qs.length ? `${modo === 'lista' && puedeElegir && !conCasillas ? C.discreto('checkCirculo', 'Elegir varias', { accion: 'elegir-varias' }) : ''}<div class="seg seg-grande" role="group" aria-label="Cómo ver"><button type="button" data-accion="modo-bandeja" data-v="lista" aria-pressed="${modo === 'lista'}">${ic('lista', 'ic-16')}Lista</button><button type="button" data-accion="modo-bandeja" data-v="columnas" aria-pressed="${modo === 'columnas'}">${ic('columnas', 'ic-16')}Columnas</button></div>` : ''}${C.discreto('maletin', 'Mis avisos', { href: '#mis-avisos' })}</div></div>
        ${a.estado === 'pausado' ? `<div class="aviso-s">${ic('alerta')}<span>${PAUSADO}</span></div><div><button type="button" class="btn btn-1" data-accion="publicar-otra-vez" data-id="${a.id}">Publicar otra vez</button></div>` : ''}
        ${a.estado === 'cerrado' || a.estado === 'vencido' ? `<div class="aviso-s info">${ic('info')}<span>${a.estado === 'cerrado' ? 'Cerró este aviso.' : C.frase(a.vence, { hoy: 'Este aviso venció hoy.', ayer: 'Este aviso venció ayer.', otro: (f) => `Este aviso venció el ${f}.` })} Quienes le interesan siguen: puede conversar, invitar a una entrevista y responder.</span></div>` : ''}
        ${a.estado === 'corrigiendo' ? `<div class="aviso-s">${ic('nota')}<span>${C.frase(a.corregirHasta, { hoy: 'Lo está corrigiendo: publíquelo hoy y no gasta.', otro: (f) => `Lo está corrigiendo: publíquelo antes del ${f} y no gasta.` })} Nadie recibió nada.</span></div><div><button type="button" class="btn btn-1" data-accion="corregir-aviso" data-id="${a.id}">Corregir y publicar</button></div>` : ''}
        ${modo === 'columnas' && qs.length ? columnas : bandeja}
      </div>`,
      despues: (r) => {
        C.enfocarLaNueva(r, (id) => `.pl__btn[data-id="${id}"]`);
        const m = r.querySelector('#msgs-q'); if (m) m.scrollTop = m.scrollHeight;
      },
    };
  };

  // Diálogos de la bandeja
  function dialogoNoSigue(ids) {
    const E = C.E, a = C.aviso('a1'), ps = ids.map(q);
    const uno = ps.length === 1 ? ps[0] : null;
    // Sin abrir su postulación no se dice quién es ni qué le falta: eso cuenta para el tope del día (RF-TAL-10).
    const abierta = uno && uno.abierta != null;
    // RF-TAL-30: lo que suma o se enseña allí no deja a nadie fuera, así que no puede ser el motivo.
    const exigidos = C.nombresPedidos({ requisitos: a.requisitos.filter((x) => x.g === 'indispensable') });
    const faltan = abierta ? exigidos.filter((r) => !uno.tiene.includes(r)) : [];
    const elegido = faltan.length ? 'requisito' : 'otra';
    // Responder a quien ya tiene entrevista la cancela, igual que si el negocio la cancelara (RF-TAL-14).
    const citas = ps.filter((x) => x.etapa === 'entrevista');
    C.abrirDialogo({
      titulo: abierta ? `Responder a ${uno.nombre}` : uno ? `Responder a la ${deCuando(uno).toLowerCase()}` : `Responder a ${ps.length} personas`,
      cuerpo: `<p class="medio">Elija el motivo. ${uno ? 'La persona lee' : 'Cada persona lee'} el hecho y un paso que puede dar, nunca un juicio sobre ella.</p>
        ${citas.length ? `<div class="aviso-s">${ic('calendario')}<span>${uno ? C.frase(uno.cita.dias, { hoy: 'Su entrevista de hoy se cancela', ayer: 'Su entrevista de ayer se cancela', otro: (f) => `Su entrevista del ${f} se cancela` }) : `${citas.length === 1 ? 'Una entrevista se cancela' : `${citas.length} entrevistas se cancelan`}`} y cuenta como cancelada por usted.</span></div>` : ''}
        <fieldset class="opciones" data-cambio="motivo-q"><legend class="oculto">Motivo</legend>${D.motivos.map((m) => `<label class="casilla"><input type="radio" name="motivo" value="${m.clave}"${m.clave === elegido ? ' checked' : ''}${m.clave === 'requisito' && !faltan.length ? ' disabled' : ''}><span>${esc(m.texto)}</span></label>`).join('')}</fieldset>
        ${uno && !abierta ? '<p class="chico medio">Para responder por un requisito, abra antes su postulación.</p>' : ''}
        <div class="campo" id="campo-req" hidden><label for="req-q">¿Cuál requisito?</label><select class="entrada" id="req-q" data-cambio="motivo-q">${faltan.map((r) => `<option>${esc(r)}</option>`).join('')}</select></div>
        <div class="tarjeta lee"><span class="rotulo">Lo que ${abierta ? `leerá ${esc(primero(uno.nombre))}` : uno ? 'leerá la persona' : 'leerán'}</span><p id="lee-q"></p></div>
        <label class="casilla"><input type="checkbox" id="reserva-tb"><span>Guardar en mi reserva para otro puesto<br><span class="chico suave">Le pedimos permiso antes. Si acepta, aparece en «Mi gente».</span></span></label>`,
      pie: `<button class="btn btn-3" data-accion="cerrar">Volver</button><button class="btn btn-1" data-accion="no-sigue-si" data-ids="${ids.join(',')}">Enviar respuesta</button>`,
    });
    actualizarLee();
  }
  function actualizarLee() {
    const c = C.capaArriba(); if (!c || !c.querySelector('#lee-q')) return;
    const v = c.querySelector('input[name=motivo]:checked')?.value || 'otra', m = D.motivos.find((x) => x.clave === v);
    const campo = c.querySelector('#campo-req'); campo.hidden = v !== 'requisito';
    const r = c.querySelector('#req-q')?.value || '';
    c.querySelector('#lee-q').textContent = `«${m.persona.replace('{requisito}', r.charAt(0).toLowerCase() + r.slice(1))}»`;
  }
  // Los días que se pueden elegir, sin los domingos. El valor es cuántos días faltan; el texto, la fecha completa (EX-19).
  const opcionesDias = (desde, hasta) => Array.from({ length: hasta - desde + 1 }, (_, i) => desde + i).filter((d) => C.diaDeLaSemana(d) !== 0).map((d) => `<option value="${d}">${C.fecha(d)}</option>`).join('');
  // El primer día de quien se contrata, como una sola frase: «Empieza hoy a las 4:00.» o «Empieza el 14/12/2026 a las 4:00.».
  const empieza = (d) => C.frase(d.dias, { hoy: `Empieza hoy a las ${d.hora}.`, otro: (f) => `Empieza el ${f} a las ${d.hora}.` });

  // ---------- Publicar ----------
  // RF-TAL-30: los requisitos que se ofrecen son los comunes y los del oficio. El negocio no escribe los suyos.
  const requisitosDe = (oficio) => D.requisitos.filter((r) => !r.oficios.length || r.oficios.includes(oficio));
  const filasDeRequisitos = (b) => (b.oficio ? '' : '<p class="chico medio">Con el oficio elegido salen también los requisitos de ese trabajo.</p>') + requisitosDe(b.oficio).map((r) => {
    const grupo = b.requisitos.find((x) => x.r === r.codigo)?.g || '';
    return `<div class="req-fila"><label for="pb-req-${r.codigo}">${esc(r.nombre)}</label>
      <select class="entrada" id="pb-req-${r.codigo}" data-cambio="borr-req" data-k="${r.codigo}"><option value="">No lo pido</option>${D.gruposDeRequisito.filter((g) => r.grupos.includes(g.clave)).map((g) => `<option value="${g.clave}"${g.clave === grupo ? ' selected' : ''}>${g.texto}</option>`).join('')}</select>
      <p class="chico medio" id="pb-fuera-${r.codigo}"${grupo === 'indispensable' ? '' : ' hidden'}>Deja fuera a quien ${esc(r.dejaFuera)}.</p></div>`;
  }).join('');
  function decirDeRequisitos(mensaje, error = false) {
    document.getElementById('pub-reqs-aviso').innerHTML = mensaje ? `<div class="aviso-s ${error ? 'error' : 'info'}">${ic(error ? 'alerta' : 'info')}<span>${esc(mensaje)}</span></div>` : '';
  }
  const RESUMEN_MAX = 160; // el resumen se lee entero en la tarjeta de la lista: dos líneas
  // El borrador que viene de un local quitado no toma otro por su cuenta: se elige y se confirma (RF-TAL-32).
  const localQuitado = (b) => !!(b.sede && C.sede(b.sede)?.estado);
  const sedeElegida = (b) => {
    const activos = C.sedes(D.negocioSesion);
    return activos.length === 1 && !localQuitado(b) ? activos[0].id : activos.some((x) => x.id === b.sede) ? b.sede : '';
  };
  function dondeSeTrabaja(b) {
    const activos = C.sedes(D.negocioSesion), id = sedeElegida(b), quitado = localQuitado(b), hayQueElegir = activos.length > 1 || quitado;
    const eleccion = hayQueElegir
      ? `<div class="sedes-elegir">${activos.map((s) => `<label class="opcion-sede"><input type="radio" id="pb-sede-${s.id}" name="pb-sede" value="${s.id}" data-cambio="borr-sede"${s.id === id ? ' checked' : ''}><span><b>${esc(s.nombre)}</b><span class="chico medio">${esc(s.direccion)}. ${esc(C.donde(s))}</span></span></label>`).join('')}</div>`
      : `<p><b>${esc(activos[0].nombre)}</b></p>`;
    return `<fieldset class="campo" id="pub-donde"><legend class="rotulo-campo">${hayQueElegir ? '¿En qué local trabajará?' : 'Dónde trabajará'}</legend>
      ${quitado ? `<p class="chico medio">${esc(C.sede(b.sede).nombre)} está quitado. Elija dónde se trabajará.</p>` : ''}
      ${eleccion}
      <div id="pub-sede">${id ? detalleSede(C.sede(id)) : ''}</div>
      <div><button type="button" class="btn btn-3 btn-chico" data-accion="sede-nueva">${ic('mas')}Sumar otro local</button></div></fieldset>`;
  }
  const aFake = (b) => ({ id: 'borrador', sede: sedeElegida(b), negocio: D.negocioSesion, puesto: b.puesto.trim() || 'Nombre del puesto', turno: b.turno.trim() || b.jornada, jornada: b.jornada, pago: { min: +b.min || 0, ...(+b.max ? { max: +b.max } : {}), por: b.por }, horario: b.horario.trim() || 'Horario por definir', sinExperiencia: !b.experiencia, hace: 0, vence: 30, horasSemana: +b.horasSemana || 48, dias: +b.dias || 6, noche: b.noche, requisitos: b.requisitos, noPide: b.noPide, resumen: b.resumen.trim(), funciones: tareas(b.funciones), beneficios: b.beneficios });
  // Las tareas se escriben una por línea; se guardan como lista, sin líneas vacías y hasta seis.
  const tareas = (txt) => txt.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 6);
  // RF-TAL-48: elegir un puesto llena su nombre, su oficio y sus tareas. Las que el negocio escribió no se tocan: se ofrecen.
  const deLaLista = (txt) => D.puestos.some((p) => p.tareas.join('\n') === tareas(txt).join('\n'));
  function ofrecerTareas(p) {
    document.getElementById('pub-tareas').innerHTML = p ? `<button type="button" class="btn btn-3 btn-chico" data-accion="pub-usar-tareas" data-p="${esc(p.nombre)}">Usar las tareas de ${esc(p.nombre)}</button>` : '';
  }
  function ponerTareas(p) {
    C.E.borrador.funciones = p.tareas.join('\n'); document.getElementById('pb-funciones').value = C.E.borrador.funciones; ofrecerTareas(null);
  }
  function elegirPuesto(p) {
    const b = C.E.borrador, campo = document.getElementById('pb-puesto'), oficio = document.getElementById('pb-oficio');
    b.puesto = p.nombre; campo.value = p.nombre; campo.removeAttribute('aria-invalid');
    oficio.value = p.oficio; C.CAMBIOS['borr-oficio'](oficio);
    if (!b.funciones.trim() || deLaLista(b.funciones)) ponerTareas(p); else ofrecerTareas(p);
    actualizarPublicar(); C.guardar();
  }
  const PEDIDOS = (t) => D.pedidosDePago.filter((x) => C.norm(t).includes(C.norm(x)));
  function actualizarPublicar() {
    const r = document.getElementById('app');
    if (!r.querySelector('#form-pub')) return;
    const b = C.E.borrador;
    r.querySelector('#pub-prev').innerHTML = `${C.tarjetaAviso(aFake(b))}<div class="bloque"><p class="chico medio">Lo que hará</p>${tareas(b.funciones).length ? `<ul>${tareas(b.funciones).map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : '<p>—</p>'}<p class="chico medio">¿Pide experiencia?</p><p>${b.experiencia ? 'Sí, pide experiencia' : 'No, le enseñamos'}</p></div>`;
    r.querySelectorAll('input[name="frecuente"]').forEach((x) => { x.checked = x.value === b.puesto.trim(); });
    // Las horas y los días de la semana deciden el mínimo: sin ellos, o si no caben, no hay mínimo que mostrar.
    const h = +b.horasSemana, d = +b.dias, v = parseFloat(b.min);
    const jornadaBien = Number.isInteger(h) && h >= 1 && Number.isInteger(d) && d >= 1 && d <= 7;
    let m, min; // min: lo mira también la lista de «Antes de publicar»; sin jornada, no hay y el pago no se da por bueno
    if (!jornadaBien) m = `<div class="aviso-s info">${ic('info')}<span>Escriba las horas y los días de la semana para ver el mínimo legal.</span></div>`;
    else if (!C.horasCaben(h, d)) m = `<div class="aviso-s error" id="err-horas">${ic('alerta')}<span>En ${d} ${d === 1 ? 'día' : 'días'} caben hasta ${24 * d} horas.</span></div>`;
    else {
      min = C.minimo(b.por, h, d, b.noche);
      const de = `${C.jornada(h, d)}${b.noche ? ', de noche' : ''}`;
      // Si el mes sube el mínimo de la hora o del día, se dice por qué, con las palabras de producción.
      const porElMes = min > C.minimo(b.por, 0, d, b.noche) ? ' Con media jornada o más al día, lo que paga en el mes tampoco puede bajar del sueldo mínimo mensual.' : '';
      if (!b.min) m = `<div class="aviso-s info">${ic('info')}<span>Con ${de}, el mínimo legal es <b>${soles(min)} ${C.POR[b.por]}</b>, desde el ${D.minimo.desde}.${porElMes}</span></div>`;
      else if (v < min) m = `<div class="aviso-s error" id="err-min">${ic('alerta')}<span>${soles(v)} es menos que el mínimo legal con ${de}: <b>${soles(min)} ${C.POR[b.por]}</b>. Suba el pago a ${soles(min)} o más.${porElMes}</span></div>`;
      else m = `<div class="aviso-s ok">${ic('checkCirculo')}<span>Llega al mínimo legal: ${soles(min)} ${C.POR[b.por]} con ${de}.</span></div>`;
    }
    r.querySelector('#pub-min').innerHTML = m;
    const ref = D.sueldoReferencia[b.puesto.trim()];
    r.querySelector('#pub-ref').innerHTML = ref && b.por === 'mes'
      ? `<div class="aviso-s info">${ic('grafico')}<span>En ${esc(ref.donde)}, ${ref.avisos} avisos de ${esc(b.puesto.trim().toLowerCase())} pagan entre <b>${soles(ref.min)} y ${soles(ref.max)}</b> al mes.</span></div>`
      : b.puesto.trim() ? `<p class="chico suave">Aún no hay suficientes avisos de «${esc(b.puesto.trim())}» en la zona para comparar sueldos.</p>` : '';
    const txt = `${b.puesto} ${b.turno} ${b.resumen} ${b.funciones} ${b.beneficios.join(' ')} ${b.preguntas.join(' ')}`;
    const cuenta = r.querySelector('#pb-resumen-n'); if (cuenta) cuenta.textContent = `${b.resumen.length} de ${RESUMEN_MAX}`;
    const malas = D.frasesQueExcluyen.filter((x) => C.norm(txt).includes(C.norm(x.f)));
    const pagos = PEDIDOS(txt);
    r.querySelector('#pub-frases').innerHTML = malas.map((x) => `<div class="aviso-s">${ic('alerta')}<span>«${esc(x.f)}» puede dejar fuera a personas que sí pueden hacer el trabajo. Mejor: «${esc(x.cambio)}».</span><button type="button" class="btn btn-3 btn-chico fin" data-accion="frase-cambio" data-f="${esc(x.f)}" data-c="${esc(x.cambio)}">Cambiar</button></div>`).join('')
      + (pagos.length ? `<div class="aviso-s error">${ic('alerta')}<span><b>Un aviso no puede pedir pagos a quien postula.</b> Quite «${esc(pagos[0])}» para poder publicar.</span></div>` : '');
    const ok = (c, t) => C.estado(c ? 'ok' : 'neutro', c ? 'checkCirculo' : 'reloj', t);
    r.querySelector('#pub-chequeo').innerHTML = [ok(b.puesto.trim(), 'El puesto'), ok(b.oficio, 'El oficio'), ok(tareas(b.funciones).length, 'Lo que hará'), ok(b.min && min !== null && v >= min, 'Pago a la vista y sobre el mínimo'), ok(b.horario.trim(), 'Un horario claro'), ok(b.requisitos.length || b.noPide, 'Lo que pide'), ok(sedeElegida(b), 'Dónde se trabaja'), ok(!malas.length && !pagos.length, 'Sin frases que excluyen')].join('');
  }
  /** Vuelve a un paso conservando lo marcado en rojo y lo dicho de los requisitos y del local. */
  function volverAlPaso(n) {
    const marcados = [...document.querySelectorAll('#form-pub [aria-invalid="true"]')].map((x) => x.id);
    const dicho = document.getElementById('pub-reqs-aviso').innerHTML, sinLocal = document.querySelector('#pub-donde .error-campo')?.outerHTML;
    C.E.borrador.paso = n; C.guardar(); C.render();
    marcados.forEach((id) => document.getElementById(id)?.setAttribute('aria-invalid', 'true'));
    document.getElementById('pub-reqs-aviso').innerHTML = dicho;
    if (sinLocal) document.querySelector('#pub-donde .sedes-elegir')?.insertAdjacentHTML('afterend', sinLocal);
  }
  const PASOS_DE_PUBLICAR = [
    ['¿Qué puesto busca?', 'Cuente qué busca y qué hará la persona. En el paso siguiente pone dónde es, el horario y el pago.'],
    ['Dónde, horario y pago', 'El pago va siempre a la vista: así le escriben personas que ya aceptan sus condiciones.'],
    ['Revise su aviso', 'Léalo de corrido antes de publicarlo. Puede volver atrás y cambiar lo que quiera.'],
  ];
  C.V.publicar = () => {
    const E = C.E, b = E.borrador, p = plan(), quedan = p.publicaciones - E.usadas;
    const corrige = b.corrige ? C.aviso(b.corrige) : null;
    // Tres pasos, uno por vez (R12, cambio del 22-dic-2026). Los tres siguen en el formulario y se ve uno: ir y
    // volver no borra nada.
    const paso = b.paso || 1, oculto = (n) => (n === paso ? '' : ' hidden');
    const [pregunta, bajada] = PASOS_DE_PUBLICAR[paso - 1];
    const campo = (k, label, extra = '', ayuda = '') => `<div class="campo"><label for="pb-${k}">${label}</label><input class="entrada" id="pb-${k}" data-entrada="borr" data-k="${k}" value="${esc(b[k])}" ${extra}>${ayuda ? `<p class="ayuda">${ayuda}</p>` : ''}</div>`;
    return {
      titulo: 'Publicar un aviso', corto: 'Publicar',
      html: `<div class="pagina">
        <div class="enc"><a class="volver" href="#mis-avisos">${ic('izq', 'ic-16')}Mis avisos</a>
          <div class="pasos-pub"><span aria-hidden="true">${[1, 2, 3].map((n) => `<i${n <= paso ? ' class="h"' : ''}></i>`).join('')}</span><p class="chico medio">Paso ${paso} de 3</p></div>
          <div><h1 class="rotulo-pub">${corrige ? 'Corregir el aviso' : 'Publicar un aviso'}</h1><h2 class="pregunta-pub" id="pub-pregunta" tabindex="-1">${pregunta}</h2><p class="enc__bajada">${corrige ? `${C.frase(corrige.corregirHasta, { hoy: 'Publíquelo hoy y no gasta una publicación.', otro: (f) => `Publíquelo antes del ${f} y no gasta una publicación.` })} ${C.frase(corrige.vence, { hoy: 'Sigue venciendo hoy.', otro: (f) => `Sigue venciendo el ${f}.` })}` : bajada}</p>${corrige ? '' : `<p class="chico medio" id="pub-quedan">${quedan > 0 ? `Le ${quedan === 1 ? 'queda 1 publicación' : `quedan ${quedan} publicaciones`} este mes.` : 'Ya usó las publicaciones de su plan este mes. Puede preparar el aviso y guardarlo sin publicar.'}</p>`}</div></div>
        <div class="dos-col">
          <form id="form-pub" class="bloque" data-enviar="publicar" novalidate>
            <section class="tarjeta paso"${oculto(1)}>
              ${campo('puesto', 'Nombre del puesto', `maxlength="120" list="pb-lista" placeholder="Por ejemplo: cajero" autocomplete="off"`, 'Escriba unas letras y elija el suyo: le llenamos el oficio y las tareas.')}<datalist id="pb-lista">${D.puestos.map((x) => `<option value="${esc(x.nombre)}">`).join('')}</datalist>
              <div class="campo"><span class="rotulo-campo">Puestos frecuentes</span>${C.pildoras('frecuente', D.puestos.map((x) => ({ v: x.nombre, t: x.nombre })), b.puesto.trim(), { leyenda: 'Puestos frecuentes', cambio: 'pub-frecuente' })}</div>
              <div class="campo"><label for="pb-oficio">Oficio</label><select class="entrada" id="pb-oficio" data-cambio="borr-oficio"><option value="">Elija el oficio</option>${[...D.cv.oficios, D.cv.otro].map((o) => `<option value="${o.v}"${o.v === b.oficio ? ' selected' : ''}>${o.t}</option>`).join('')}</select></div>
              ${campo('turno', 'Turno o detalle <span class="suave">(opcional)</span>', 'placeholder="Por ejemplo: turno de madrugada"')}
              <div class="campo"><span class="rotulo-campo">Tipo de trabajo</span>${C.pildoras('tipo', D.tipos.filter((t) => t.clave).map((t) => ({ v: t.clave, t: t.texto })), b.tipo, { leyenda: 'Tipo de trabajo', cambio: 'borr-radio' })}</div>
              <div class="campo campo-corto"><label for="pb-personas">¿A cuántas personas busca?</label><input class="entrada" id="pb-personas" type="number" min="1" max="20" data-entrada="borr" data-k="personas" value="${esc(b.personas)}"></div>
              <div class="campo"><label for="pb-resumen">En pocas palabras</label><textarea class="entrada" id="pb-resumen" data-entrada="borr" data-k="resumen" rows="2" maxlength="${RESUMEN_MAX}" aria-describedby="pb-resumen-ayuda" placeholder="Por ejemplo: Buscamos a alguien que nos ayude con el pan de la mañana. Le enseñamos desde el primer día.">${esc(b.resumen)}</textarea>
                <p class="ayuda fila-ayuda" id="pb-resumen-ayuda"><span>Es lo primero que se lee del aviso, también en la lista.</span><span id="pb-resumen-n" class="nw">${b.resumen.length} de ${RESUMEN_MAX}</span></p></div>
              <div class="campo"><label for="pb-funciones">Lo que hará</label><textarea class="entrada" id="pb-funciones" data-entrada="borr" data-k="funciones" rows="4" placeholder="Preparar la masa del pan&#10;Sacar las bandejas del horno&#10;Ordenar el mostrador antes de abrir">${esc(b.funciones)}</textarea>
                <p class="ayuda">Una tarea por línea, hasta seis. Con tres ya se entiende el puesto.</p><div id="pub-tareas"></div></div>
              <fieldset class="campo"><legend class="rotulo-campo">Lo que pide</legend>
                <p class="ayuda">Marque solo lo que de verdad hace falta, con ${D.indispensablesPorAviso} indispensables como máximo. Cada requisito de más deja fuera a alguien.</p>
                <div class="req-editor" id="pb-reqs">${filasDeRequisitos(b)}</div>
                <label class="casilla"><input type="checkbox" id="pb-nopide" data-cambio="borr-nopide"${b.noPide ? ' checked' : ''}><span>No pido nada en especial</span></label>
                <div id="pub-reqs-aviso" role="status"></div></fieldset>
              <div class="campo"><label for="pb-experiencia">¿Pide experiencia?</label><select class="entrada" id="pb-experiencia" data-cambio="borr-experiencia"><option value="">No, le enseñamos</option><option value="si"${b.experiencia ? ' selected' : ''}>Sí, pide experiencia</option></select></div>
              <div class="campo"><span class="rotulo-campo">Preguntas para quien postula <span class="suave">(opcional)</span></span>
                ${[0, 1].map((i) => `<label class="oculto" for="pb-pq${i}">Pregunta ${i + 1}</label><input class="entrada" id="pb-pq${i}" data-entrada="borr-pregunta" data-i="${i}" value="${esc(b.preguntas[i] || '')}" placeholder="${i ? 'Otra pregunta' : 'Por ejemplo: ¿Puede llegar a las 4:00?'}">`).join('')}</div>
            </section>
            <section class="tarjeta paso"${oculto(2)}>
              ${dondeSeTrabaja(b)}
              <div class="rejilla-2">
                <div class="campo"><label for="pb-mod">Modalidad</label><select class="entrada" id="pb-mod" data-cambio="borr-select" data-k="modalidad">${['Presencial', 'Híbrido', 'Remoto'].map((x) => `<option${x === (b.modalidad || 'Presencial') ? ' selected' : ''}>${x}</option>`).join('')}</select></div>
              </div>
            </section>
            <section class="tarjeta paso"${oculto(2)}>
              <div class="campo"><span class="rotulo-campo">Cómo paga</span>${C.pildoras('por', [{ v: 'mes', t: 'Al mes' }, { v: 'dia', t: 'Por día' }, { v: 'hora', t: 'Por hora' }], b.por, { leyenda: 'Cómo paga', cambio: 'borr-radio' })}</div>
              <div class="rejilla-2">
                ${campo('horasSemana', 'Horas por semana', 'inputmode="numeric" maxlength="3"', 'Sume las horas de toda la semana, por ejemplo 48.')}
                ${campo('dias', 'Días por semana', 'inputmode="numeric" maxlength="1"')}
              </div>
              <div class="rejilla-2">
                <div class="campo"><label for="pb-min">Desde</label><div class="prefijo"><span>S/</span><input class="entrada" id="pb-min" inputmode="decimal" data-entrada="borr" data-k="min" value="${esc(b.min)}" placeholder="${C.minimo(b.por, +b.horasSemana || 48, +b.dias || 6, b.noche)}"></div></div>
                <div class="campo"><label for="pb-max">Hasta <span class="suave">(opcional)</span></label><div class="prefijo"><span>S/</span><input class="entrada" id="pb-max" inputmode="decimal" data-entrada="borr" data-k="max" value="${esc(b.max)}"></div></div>
              </div>
              <div id="pub-min"></div><div id="pub-ref"></div>
              <div class="campo"><label for="pb-jornada">Jornada</label><select class="entrada" id="pb-jornada" data-cambio="borr-select" data-k="jornada">${['Tiempo completo', 'Medio tiempo', 'Por días', 'Prácticas'].map((x) => `<option${x === b.jornada ? ' selected' : ''}>${x}</option>`).join('')}</select></div>
              ${campo('horario', 'Horario', 'placeholder="Por ejemplo: de 4:00 a 12:00, de lunes a sábado"')}
              <label class="casilla"><input type="checkbox" data-cambio="borr-check" data-k="noche"${b.noche ? ' checked' : ''}><span>Es de noche, entre las 22:00 y las 6:00<br><span class="chico suave">La ley pide 35 % más sobre el mínimo.</span></span></label>
            </section>
            <section class="tarjeta paso"${oculto(2)}>
              <div class="campo"><span class="rotulo-campo">Además del sueldo <span class="suave">(opcional)</span></span><p class="ayuda">Toque lo que da en este puesto. Se muestra junto al pago.</p>
                <div class="fichas" id="pb-bens">${[...new Set([...D.beneficiosComunes, ...b.beneficios])].map((x) => `<button type="button" class="ficha-t" data-accion="ben-toggle" data-v="${esc(x)}" aria-pressed="${b.beneficios.includes(x)}">${esc(x)}</button>`).join('')}</div>
                <div class="chat__escribir"><label class="oculto" for="pb-ben-nuevo">Otro beneficio</label><input class="entrada" id="pb-ben-nuevo" placeholder="Otro, por ejemplo: descuento en el pan"><button type="button" class="btn btn-3" data-accion="ben-agregar">${ic('mas')}Agregar</button></div></div>
            </section>
            <section class="tarjeta paso"${oculto(3)}>
              <div class="aviso-s info">${ic('reloj')}<span>Tiene ${D.plazoRespuesta} días para responder a cada postulante. Si no lo hace, la postulación se cierra sola y se lo decimos a la persona.</span></div>
              <p class="chico medio">${corrige ? 'Es una corrección: no gasta una publicación.' : quedan > 0 ? 'Publicar gasta una de sus publicaciones del mes. Desde que sale, el aviso se ve 30 días.' : `Ya usó las ${p.publicaciones} de diciembre. Esta cuesta ${soles(D.publicacionSuelta)}.`}</p>
            </section>
            <div id="pub-frases" class="bloque" style="gap:8px"></div>
            <button class="btn btn-3 btn-ancho" type="button" data-accion="borrador-guardar">Guardar borrador</button>
            ${paso < 3 ? '' : C.casillaTerminos('negocio')}
            <div id="pub-error" role="alert"></div>
            <div class="botones-pub">${paso > 1 ? `<button class="btn btn-3" type="button" data-accion="pub-paso" data-paso="${paso - 1}">Atrás</button>` : ''}${paso < 3 ? `<button class="btn btn-1" type="button" data-accion="pub-paso" data-paso="${paso + 1}">${paso === 1 ? 'Siguiente: dónde, horario y pago' : 'Siguiente: revisar'}</button>` : `<button class="btn btn-1" type="submit" form="form-pub">${corrige ? 'Publicar la corrección' : 'Publicar el aviso'}</button>`}</div>
          </form>
          <aside class="pegado">
            <section class="tarjeta bloque"><h3>Así se verá</h3><div id="pub-prev" inert></div></section>
            <section class="tarjeta bloque"><h3>Antes de publicar</h3><div class="lista-chequeo" id="pub-chequeo"></div></section>
          </aside>
        </div></div>`,
      despues: actualizarPublicar,
    };
  };
  // Los detalles de un local: la zona con el pin (solo lo ve el negocio) y los datos que ve la persona cuando
  // acepta una entrevista en el local.
  function detalleSede(s) {
    const t = C.tipoLocal(s.tipoLocal);
    return `<div class="sede-det">
      ${s.punto ? C.mapaZona({ radio: t.radio, local: s.zona, etiqueta: `Zona de ${t.radio} metros con ${s.nombre} adentro` }) : `<p class="aviso-s info">${ic('info')}<span>Este local no tiene punto en el mapa: quien postula verá solo el distrito. <a class="enlace" href="#locales">Agregarlo</a></span></p>`}
      <dl class="datos-sede"><div><dt>Dirección</dt><dd>${esc(s.direccion)}. ${esc(C.donde(s))}</dd></div><div><dt>Referencia</dt><dd>${esc(s.referencia || 'Sin referencia')}</dd></div><div><dt>Cómo es</dt><dd>${esc(t.texto)}</dd></div></dl>
      <p class="chico medio nota-ico">${ic('escudo', 'ic-16')}<span>Quien postula ve ${esc(C.donde(s))}${s.punto ? ` y una zona de ${t.radio} m` : ''}. La dirección y la referencia, solo quien usted invite a una entrevista.</span></p>
    </div>`;
  }
  // Lo que el borrador dice del puesto. Lo usan el aviso nuevo y la corrección.
  const datosDelBorrador = (b) => ({
    sede: sedeElegida(b), puesto: b.puesto.trim(), turno: b.turno.trim() || b.jornada, tipo: b.tipo, jornada: b.jornada,
    pago: { min: +b.min, ...(+b.max ? { max: +b.max } : {}), por: b.por }, horario: b.horario.trim(), modalidad: b.modalidad || 'Presencial',
    oficio: b.oficio, sinExperiencia: !b.experiencia, personas: +b.personas || 1, horasSemana: +b.horasSemana, dias: +b.dias, noche: b.noche,
    resumen: b.resumen.trim(), funciones: tareas(b.funciones), beneficios: [...b.beneficios],
    requisitos: b.requisitos.map((x) => ({ ...x })), noPide: b.noPide, preguntas: b.preguntas.filter((x) => x.trim()),
  });
  // Publicar lo corregido dentro del plazo no gasta y conserva su fecha de vencimiento: corregir no alarga el
  // aviso gratis. Quien esperaba sigue esperando (RF-TAL-05, RF-TAL-23).
  function publicarCorreccion(a) {
    const E = C.E;
    C.aceptarTerminos('negocio');
    Object.assign(a, datosDelBorrador(E.borrador));
    delete a.estado; delete a.corregirHasta;
    E.borrador = C.borradorVacio();
    C.cerrarTodo();
    C.ir('mis-avisos');
    C.toast(C.frase(a.vence, { hoy: 'Su aviso está otra vez a la vista. No gastó una publicación y vence hoy.', otro: (f) => `Su aviso está otra vez a la vista. No gastó una publicación y vence el ${f}.` }));
  }
  function crearAviso(pagado) {
    const E = C.E, b = E.borrador;
    C.aceptarTerminos('negocio');
    const id = 'a' + (100 + E.avisos.length);
    E.avisos.push({ id, negocio: D.negocioSesion, ...datosDelBorrador(b), area: b.puesto.trim(), hace: 0, vence: 30, cifras: { vistas: 0, postulan: 0 }, ...(E.recien ? { deRecien: true } : {}) });
    C.direccion(E.avisos.at(-1)); // las palabras de la dirección quedan con lo que se publicó primero
    if (pagado) E.pagos.unshift({ dias: 0, que: `Publicación suelta: ${b.puesto.trim()}`, medio: 'Yape', monto: D.publicacionSuelta, estado: 'Pagado', comprobante: 'Boleta B001-00000043' });
    else E.usadas++;
    E.borrador = C.borradorVacio();
    C.cerrarTodo();
    C.ir('mis-avisos');
    C.toast('Su aviso ya está publicado.', { accion: 'Imprimir el cartel', fn: () => C.A.cartel({ dataset: { id } }) });
  }

  // ---------- Mi gente ----------
  C.V['mi-gente'] = () => {
    const E = C.E, f = E.filtroGente;
    const g = { todos: E.miGente, gente: E.miGente.filter((x) => x.grupo === 'gente'), reserva: E.miGente.filter((x) => x.grupo === 'reserva'), volver: E.miGente.filter((x) => x.grupo === 'volver') };
    const lista = (g[f] || g.todos);
    return {
      titulo: 'Mi gente', corto: 'Mi gente',
      html: `<div class="pagina">
        <div class="enc"><div><h1>Mi gente</h1><p class="enc__bajada">Quienes ya trabajaron con usted y quienes guardó en su reserva, con su permiso. Antes de publicar, escríbales: responden más rápido.</p></div>
          <div class="enc__acciones"><button class="btn btn-1" data-accion="llamar-gente">${ic('chat')}Llamar a mi gente</button></div></div>
        ${C.pildoras('filtro-gente', [{ v: 'todos', t: 'Todos', n: g.todos.length }, { v: 'gente', t: 'Trabajaron con usted', n: g.gente.length }, { v: 'reserva', t: 'En reserva', n: g.reserva.length }, { v: 'volver', t: 'Por valorar', n: g.volver.length }], f, { leyenda: 'Mostrar', cambio: 'filtro-gente' })}
        <div class="tarjeta-plana lista">${lista.map((x) => { const i = E.miGente.indexOf(x); return `<div class="fila-c"><span class="avatar avatar-40">${x.inicial}</span><div><b>${esc(x.nombre)}</b><p class="chico medio">${esc(x.d)}</p><p class="chico suave">${x.grupo === 'volver' ? esc(x.acepto) + '.' : `Aceptó estar en su lista ${esc(x.acepto.toLowerCase())}.`}</p></div>${x.grupo === 'volver' ? `<button class="btn btn-3 btn-chico" data-accion="valorar-persona" data-i="${i}">Valorar</button>` : `<button class="btn btn-3 btn-chico" data-accion="escribir-gente" data-i="${i}">Escribir</button>`}</div>`; }).join('') || '<p class="vacio">Nadie aquí todavía.</p>'}</div>
      </div>`,
    };
  };

  // ---------- Mi negocio ----------
  const abiertosEn = (s) => C.E.avisos.filter((a) => a.sede === s.id && abierto(a)).length;
  // RF-TAL-32. Un aviso sin vencer (publicado, pausado o en corrección) sigue atado a su local, y una
  // entrevista en el local que aún no pasó, también. Las llamadas no ocurren en el local.
  const sinVencer = (a) => abierto(a) || a.estado === 'corrigiendo';
  const citasEn = (s) => C.E.postulantes.filter((x) => x.etapa === 'entrevista' && x.cita && x.cita.modo !== 'llamada' && x.cita.dias >= 0 && (x.cita.sede || C.aviso(x.aviso).sede) === s.id);
  const enCurso = (s) => C.E.postulantes.filter((x) => !['contratado', 'no', 'reserva'].includes(x.etapa) && C.aviso(x.aviso).sede === s.id).length;
  const mismoNombre = (a, b) => a.trim().replace(/\s+/g, ' ').toLocaleLowerCase('es') === b.trim().replace(/\s+/g, ' ').toLocaleLowerCase('es');
  const filaSede = (s) => {
    const t = C.tipoLocal(s.tipoLocal), k = abiertosEn(s);
    return `<div class="fila-c sede-fila"><span class="cuadro">${ic('pin')}</span>
      <div><p class="sede-fila__nom"><b>${esc(s.nombre)}</b>${s.estado ? '<span class="etiqueta">Quitado</span>' : ''}</p>
        <p class="chico medio">${esc(s.direccion)}. ${esc(C.donde(s))}.${s.estado ? '' : ` ${esc(t.texto)}.`}</p>
        ${s.estado ? '<p class="chico suave">Sus avisos cerrados y sus postulantes se siguen viendo.</p>' : `<p class="chico suave">${s.punto ? 'Con punto en el mapa' : 'Sin punto en el mapa'}. ${k ? `${k} ${k === 1 ? 'aviso abierto' : 'avisos abiertos'}` : 'Sin avisos abiertos'}.</p>`}</div>
      <button type="button" class="btn btn-3 btn-chico" data-accion="${s.estado ? 'sede-volver' : 'sede-editar'}" data-id="${s.id}">${s.estado ? 'Volver a activar' : 'Corregir'}</button></div>`;
  };
  C.V.locales = () => {
    const todos = C.E.sedes.filter((s) => s.negocio === D.negocioSesion), quitados = todos.filter((s) => s.estado && s.estado !== 'olvidado');
    return {
      titulo: 'Sus locales', corto: 'Locales',
      html: `<div class="pagina">
        <div class="enc"><div><h1>Sus locales</h1><p class="enc__bajada">Los sitios donde trabaja su gente. Cada aviso dice en cuál. Quien mira los avisos ve el distrito y una zona del mapa; la dirección, solo quien usted invite a una entrevista.</p></div>
          <div class="enc__acciones"><button class="btn btn-1" data-accion="sede-nueva">${ic('mas')}Sumar un local</button></div></div>
        <div class="lista-sedes">${C.sedes(D.negocioSesion).map(filaSede).join('')}</div>
        ${quitados.length ? `<section class="bloque" id="locales-quitados"><h2>Quitados</h2><div class="lista-sedes">${quitados.map(filaSede).join('')}</div></section>` : ''}
      </div>`,
    };
  };
  // La zona que se está armando en el panel: se sortea una vez y se conserva mientras el punto se mueva poco.
  let zonaEnCurso = null;
  function panelSede(s) {
    const nueva = !s, v = s || { nombre: '', tipoLocal: 'calle', direccion: '', distrito: '', provincia: '', referencia: '', punto: null, zona: null };
    zonaEnCurso = v.punto ? { punto: v.punto, radio: C.tipoLocal(v.tipoLocal).radio, zona: v.zona } : null;
    const distrito = D.distritos.find((x) => x.nombre === v.distrito && x.provincia === v.provincia);
    C.abrirPanel({
      titulo: nueva ? 'Sumar un local' : `Corregir ${v.nombre}`,
      cuerpo: `<form id="form-sede" class="bloque" data-enviar="sede" novalidate><input type="hidden" name="id" value="${nueva ? '' : v.id}">
        <div class="campo"><label for="sd-nombre">Nombre del local</label><input class="entrada" id="sd-nombre" name="nombre" value="${esc(v.nombre)}" placeholder="Por ejemplo: Tienda de Comas" maxlength="40" data-entrada="sede-campo" autofocus><p class="ayuda">Lo ven usted y su equipo, para no confundir un local con otro.</p></div>
        <fieldset class="campo"><legend class="rotulo-campo">¿Cómo es su local?</legend><div class="caminos">${D.tiposDeLocal.map((t) => `<label class="camino"><input type="radio" name="tipoLocal" value="${t.clave}" data-cambio="sede-mapa"${t.clave === v.tipoLocal ? ' checked' : ''}><span><b>${esc(t.texto)}</b><span class="chico medio">${esc(t.nota)}</span></span></label>`).join('')}</div></fieldset>
        <div id="sd-casa"${C.tipoLocal(v.tipoLocal).cuidado ? '' : ' hidden'}><div class="aviso-s aviso">${ic('info')}<span>Un negocio en una casa se cuida más, por usted y por quien va: la zona del mapa es más amplia y la primera entrevista se hace en un lugar público o por videollamada.</span></div></div>
        <div class="campo"><label for="sd-dir">Dirección</label><input class="entrada" id="sd-dir" name="direccion" maxlength="120" autocomplete="street-address" placeholder="Av. Los Trigales 245" value="${esc(v.direccion)}" data-entrada="sede-campo"></div>
        <div class="campo"><label for="sd-dist">Distrito</label><input class="entrada" id="sd-dist" autocomplete="off" placeholder="Escriba unas letras, por ejemplo: oliv" value="${distrito ? esc(C.donde(v)) : ''}" data-entrada="sede-distrito"><input type="hidden" name="distritoId" value="${distrito ? distrito.id : ''}"><div class="lista-distritos" id="sd-dist-lista" aria-live="polite"></div></div>
        <div class="campo"><label for="sd-ref">Referencia <span class="suave">(opcional)</span></label><input class="entrada" id="sd-ref" name="referencia" maxlength="120" placeholder="Frente al parque" value="${esc(v.referencia)}"></div>
        <div class="campo"><label for="sd-ubi">Ubicación en Google Maps <span class="suave">(opcional)</span></label><input class="entrada" id="sd-ubi" name="ubicacion" autocomplete="off" data-entrada="sede-mapa" placeholder="Pegue el enlace largo o las coordenadas: -11.9684, -77.0716" value="${esc(C.textoPunto(v.punto))}">
          <div id="sd-estado"></div>
          <details class="como"><summary>¿Cómo la consigo?</summary><p class="chico medio">En Google Maps, mantenga apretado el lugar de su local. Abajo aparecen dos números, las coordenadas: cópielos y péguelos aquí. También sirve el enlace largo de la barra del navegador. Si copia un enlace corto, ábralo primero y copie el largo.</p></details></div>
        <div id="sd-mapa"></div>
        <p class="chico medio nota-ico">${ic('escudo', 'ic-16')}<span>Quien mira los avisos ve el distrito y, si dejó la ubicación, una zona del mapa. La dirección exacta y la referencia las ve solo quien usted invite a una entrevista.</span></p>
        <div id="sd-antes" aria-live="polite"></div>
        ${nueva ? '' : `<div><button type="button" class="btn btn-3 btn-chico peligro" data-accion="sede-quitar" data-id="${v.id}">${ic('x')}Quitar este local</button></div>`}
      </form>`,
      pie: `<button class="btn btn-3" data-accion="cerrar">Cancelar</button><button class="btn btn-1" type="submit" form="form-sede">${nueva ? 'Sumar el local' : 'Guardar el local'}</button>`,
    });
    actualizarSede();
  }
  // Lee el panel y dibuja el estado del punto y la zona que verá el público.
  function actualizarSede() {
    const f = document.getElementById('form-sede'); if (!f) return;
    const tipo = C.tipoLocal(f.elements.tipoLocal.value), radio = tipo.radio, txt = f.elements.ubicacion.value.trim(), punto = C.leerPunto(txt);
    const est = f.querySelector('#sd-estado'), mapa = f.querySelector('#sd-mapa');
    f.querySelector('#sd-casa').hidden = !tipo.cuidado;
    f.elements.ubicacion.removeAttribute('aria-invalid');
    f.dataset.punto = '';
    if (!txt) { est.innerHTML = ''; mapa.innerHTML = ''; return; }
    if (!punto) { est.innerHTML = C.estado('aviso', 'info', 'No reconocemos esa ubicación. Pegue las dos coordenadas o el enlace largo.'); mapa.innerHTML = ''; return; }
    // Solo algunos distritos de la muestra tienen centro: en los demás no se compara la distancia.
    const elegido = D.distritos.find((x) => x.id === f.elements.distritoId.value), dist = elegido?.nombre;
    const centro = elegido?.provincia === 'Lima' ? D.centrosDeDistrito[dist] : null, km = centro ? C.metros(centro, punto) / 1000 : 0;
    if (km > D.ubicacion.kmMaximosDelDistrito) { est.innerHTML = C.estado('aviso', 'info', `Ese punto queda a ${Math.round(km)} km de ${esc(dist)}. Revise el distrito o la ubicación.`); mapa.innerHTML = ''; return; }
    zonaEnCurso = { punto, radio, zona: C.sortearZona(punto, radio, zonaEnCurso) };
    f.dataset.punto = 'ok';
    est.innerHTML = C.estado('ok', 'check', 'Punto encontrado');
    mapa.innerHTML = `<div class="tarjeta-plana bloque zona-vista"><p class="ojo">La zona que ve el público</p>${C.mapaZona({ radio, local: zonaEnCurso.zona, etiqueta: `Zona de ${radio} metros con su local adentro` })}
      <p class="chico medio">El círculo es de ${radio} m. El pin de color es su local: solo usted lo ve, y queda dentro pero no en el centro. El punto exacto lo ve quien usted invite a una entrevista.</p>
      <div><a class="btn btn-3 btn-chico" target="_blank" rel="noopener" href="${C.enlaceZona({ punto, zona: zonaEnCurso.zona, tipoLocal: tipo.clave })}">${ic('pin')}Ver la zona en Google Maps</a></div></div>`;
  }
  // Lo que dice un campo que falta se va al escribir (RF-TAL-32).
  function marcarCampo(campo, texto) {
    campo.setAttribute('aria-invalid', 'true');
    campo.closest('.campo').insertAdjacentHTML('beforeend', `<p class="error-campo">${ic('alerta', 'ic-16')}${esc(texto)}</p>`);
  }
  function limpiarCampo(campo) {
    campo.removeAttribute('aria-invalid');
    campo.closest('.campo')?.querySelector('.error-campo')?.remove();
  }
  // Lo que se dijo antes de guardar deja de valer en cuanto se cambia algo.
  function olvidarAntes(f) {
    delete f.dataset.confirma;
    f.querySelector('#sd-antes').innerHTML = '';
    const boton = document.querySelector('[form="form-sede"]');
    if (f.elements.id.value) boton.textContent = 'Guardar el local';
  }
  // RF-TAL-54 (R46): la ficha a la izquierda y, al lado, «Así ven su negocio quienes postulan», que es la misma pieza del aviso.
  // Lo de lista y el año se ven al momento; el nombre y la frase esperan al equipo. Vistas: «persona» es un negocio con RUC de
  // una persona, y «encargado», quien la ve sin cambiarla.
  const quienVe = (n) => (n.rucDePersonaNatural
    ? [['A qué se dedica, desde qué año y cuántas personas', true, true], ['Que es de una persona, y si su RUC está activo y habido', true, true], ['Su distrito', true, true], ['La dirección exacta', false, true], ['Su nombre y el número de su RUC', false, false]]
    : [['Nombre, a qué se dedica, año, personas y frase', true, true], ['Razón social y si su RUC está activo y habido', true, true], ['Su distrito', true, true], ['La dirección exacta', false, true], ['El número de su RUC', false, false]]);
  const negocioDe = (vista) => C.neg(vista === 'persona' ? 'tornillo' : D.negocioSesion);
  const opcion = (t, elegida) => `<option value="${esc(t)}"${t === elegida ? ' selected' : ''}>${esc(t)}</option>`;
  const letrasQueQuedan = (t) => { const k = D.letrasDeLaFrase - [...t].length; return `${k === 1 ? 'Le queda 1 letra' : `Le quedan ${k} letras`}.`; };
  function avisoDeEspera(n) {
    const e = C.E.fichaEspera, no = C.E.fichaNo, f = C.E.fichas[n.id];
    if (e) return `<div class="aviso-s aviso ficha-espera" role="status">${ic('reloj')}<div class="bloque"><p><b>El equipo de Coddvisor está leyendo su cambio.</b> Mientras tanto, sus avisos siguen como estaban.</p>
      <dl class="datos">${e.nombre ? `<div class="dato"><dt>Hoy ven</dt><dd>${esc(f.nombre)}</dd></div><div class="dato"><dt>Espera</dt><dd>${esc(e.nombre)}</dd></div>` : ''}${e.frase ? `<div class="dato"><dt>Frase de hoy</dt><dd>${f.frase ? esc(f.frase) : 'Ninguna'}</dd></div><div class="dato"><dt>Espera</dt><dd>${esc(e.frase)}</dd></div>` : ''}</dl>
      <div>${C.discreto('x', 'Cancelar el cambio', { accion: 'cancelar-ficha' })}</div></div></div>`;
    if (no) return `<div class="aviso-s aviso ficha-no" role="status">${ic('alerta')}<div><p><b>El equipo no aprobó su cambio.</b> ${esc(no.motivo)}</p><p class="chico medio">No se ve «${esc(no.nombre || no.frase)}». Puede escribir otro.</p></div></div>`;
    return '';
  }
  C.V['mi-negocio'] = (vista) => {
    const n = negocioDe(vista), f = C.E.fichas[n.id], persona = Boolean(n.rucDePersonaNatural), cambia = vista !== 'encargado';
    const espera = persona ? null : C.E.fichaEspera, sinRevisar = !persona && C.E.recien;
    const v = { ...f, nombre: (cambia && espera?.nombre) || f.nombre, frase: (cambia && espera?.frase) || f.frase };
    const ruc = persona ? n.numeroRuc : C.E.ruc;
    // Un aviso pausado lo está porque su RUC dejó de figurar activo y habido (RF-TAL-04).
    const noActivo = !persona && misAvisos().some((x) => x.estado === 'pausado');
    const datos = cambia
      ? `<div class="bloque">
          <div class="campo"><label for="mn-nombre">Nombre del negocio</label><input class="entrada" id="mn-nombre" name="nombre" maxlength="${D.letrasDelNombre}" value="${esc(v.nombre)}" data-entrada="ficha"></div>
          <div class="campo"><label for="mn-giro">¿A qué se dedica?</label><select class="entrada" id="mn-giro" name="giro" data-cambio="ficha"><option value="">Elija una opción</option>${D.giros.map((t) => opcion(t, v.giro)).join('')}</select></div>
          <div class="campo"><label for="mn-desde">Desde qué año <span class="suave">(opcional)</span></label><input class="entrada" id="mn-desde" name="desde" inputmode="numeric" maxlength="4" placeholder="Por ejemplo: 2014" value="${esc(v.desde)}" data-entrada="ficha"></div>
          <div class="campo"><label for="mn-personas">¿Cuántas personas trabajan? <span class="suave">(opcional)</span></label><select class="entrada" id="mn-personas" name="personas" data-cambio="ficha"><option value="">Prefiero no decirlo</option>${D.tamanos.map((t) => opcion(t, v.personas)).join('')}</select></div>
        </div>
        ${persona ? `<div class="aviso-s info">${ic('escudo')}<span>Su RUC es de una persona. Para cuidarla, sus avisos no muestran su nombre ni una frase.</span></div>`
          : `<div class="campo"><label for="mn-frase">En una frase, ¿cómo es su negocio? <span class="suave">(opcional)</span></label><textarea class="entrada" id="mn-frase" name="frase" rows="2" maxlength="${D.letrasDeLaFrase}" placeholder="Por ejemplo: panadería de barrio con veinte años en la zona." data-entrada="ficha">${esc(v.frase)}</textarea><p class="ayuda" id="mn-letras">${letrasQueQuedan(v.frase)}</p></div>
          <p class="chico medio nota-ico">${ic('info', 'ic-16')}<span>Un nombre o una frase nuevos los lee antes el equipo de Coddvisor. Lo demás se ve enseguida.</span></p>`}
        <div><button class="btn btn-1" type="submit">Guardar cambios</button></div>`
      : `<dl class="datos">${[['Nombre del negocio', f.nombre], ['A qué se dedica', f.giro], ['Desde qué año', f.desde], ['Cuántas personas trabajan', f.personas], ['Su frase', f.frase]].filter(([, t]) => t).map(([r, t]) => `<div class="dato"><dt>${r}</dt><dd>${esc(t)}</dd></div>`).join('')}</dl>
        <p class="chico medio">Solo quien administra el negocio cambia estos datos.</p>`;
    return {
      titulo: 'Mi negocio', corto: 'Mi negocio',
      html: `<div class="pagina">
        <div class="enc"><div><h1>Mi negocio</h1><p class="enc__bajada">Lo que lee de su negocio quien busca trabajo, en cada uno de sus avisos.</p></div></div>
        ${persona || !cambia ? '' : avisoDeEspera(n)}
        <div class="dos-col neg-cols">
          <div class="bloque">
            ${cambia ? `<form id="form-neg" class="tarjeta bloque" data-enviar="mi-negocio" data-negocio="${n.id}" novalidate><h2>Su negocio</h2>${datos}</form>` : `<section class="tarjeta bloque"><h2>Su negocio</h2>${datos}</section>`}
            <section class="tarjeta bloque neg-tras"><h2>Su RUC</h2>${sinRevisar ? C.estado('neutro', 'reloj', 'Todavía sin revisar') : noActivo ? C.estado('aviso', 'alerta', 'No figura activo y habido') : C.estado('ok', 'escudo', 'RUC activo y habido')}
              <dl class="datos">${cambia || !persona ? `<div class="dato"><dt>RUC</dt><dd>${esc(ruc)}</dd></div>` : ''}${n.razonSocial && !sinRevisar ? `<div class="dato"><dt>Razón social en la SUNAT</dt><dd>${esc(n.razonSocial)}</dd></div>` : ''}</dl>
              ${sinRevisar ? '<p class="chico medio">Lo revisamos en la SUNAT cuando publique un aviso.</p>' : ''}
              ${noActivo ? '<p class="chico medio">Sus avisos no se ven mientras siga así. Regularícelo en la SUNAT y vuelva a publicarlos.</p>' : ''}
              ${persona ? '<p class="chico medio">Este número lleva el DNI de una persona: lo ve solo quien administra el negocio, nunca quien postula.</p>' : ''}
              ${cambia && !persona && C.sePuedeCorregir() ? C.CORREGIR_RUC : ''}</section>
            <section class="tarjeta bloque neg-tras"><h2>Sus locales</h2>
              <div class="lista-neg">${C.sedes(n.id).map((s) => `<div class="local-neg"><b>${esc(s.nombre)}</b><p class="chico medio">${esc(s.direccion)}. ${esc(C.donde(s))}.</p></div>`).join('')}</div>
              <div><a class="btn btn-3 btn-chico" href="#locales">${ic('pin')}Sumar un local</a></div></section>
            <section class="tarjeta bloque neg-tras"><h2>Qué ve cada persona, y cuándo</h2>
              <table class="tabla tabla-ve"><thead><tr><th>Dato</th><th>Quien mira el aviso</th><th>Quien aceptó ir al local</th></tr></thead>
                <tbody>${quienVe(n).map(([d, mira, acepto]) => `<tr><td>${d}</td>${[mira, acepto].map((si) => `<td>${si ? C.estado('ok', 'check', 'Sí') : 'No'}</td>`).join('')}</tr>`).join('')}</tbody></table></section>
          </div>
          <aside class="bloque neg-vista"><p><b>${cambia && espera ? 'Así lo verán si el equipo lo aprueba' : 'Así ven su negocio quienes postulan'}</b></p>
            <section class="tarjeta bloque"><div class="quien-es" id="mn-vista">${C.quienEsElNegocio(n, v)}</div></section>
          </aside>
        </div></div>`,
    };
  };
  const fichaEscrita = (f) => { const t = (k) => (f.elements[k]?.value || '').trim(); return { nombre: t('nombre'), giro: t('giro'), desde: t('desde').replace(/\D/g, ''), personas: t('personas'), frase: t('frase') }; };
  function verFicha() {
    const f = document.getElementById('form-neg'); if (!f) return;
    document.getElementById('mn-vista').innerHTML = C.quienEsElNegocio(C.neg(f.dataset.negocio), fichaEscrita(f));
    const letras = document.getElementById('mn-letras'); if (letras) letras.textContent = letrasQueQuedan(f.elements.frase.value);
  }

  // ---------- El RUC: registrar el negocio y corregirlo (R29 y R36) ----------
  // Los mismos textos de producción (talento.abrir, talento.corregir_ruc e identidad.errores).
  // Un enlace suelto que solo es una palabra va subrayado (EX-18), como en la web.
  C.CORREGIR_RUC = '<div><a class="btn btn-3 btn-chico" href="#corregir-ruc">Corregir mi RUC</a></div>';
  const RUC_MAL_ESCRITO = 'Revise su RUC: son once números, sin espacios.';
  const RUC_DE_OTRO = 'Ese RUC ya tiene un negocio registrado. Pídale a quien lo maneja que le envíe una invitación a su equipo.';
  const errorS = (html) => `<div class="aviso-s error">${ic('alerta')}<span>${html}</span></div>`;
  // Se quitan los espacios, los guiones y los signos que no se ven y que trae copiar el número de una página.
  const limpiarRuc = (v) => v.replace(/[\s\-\u2010-\u2015\u2212\p{Cf}]/gu, '');
  // Once números, un prefijo conocido y su dígito. No dice si existe: eso lo dice la lista de la SUNAT al publicar.
  function esRuc(ruc) {
    const { largo, prefijos, pesos } = D.ruc;
    if (!/^\d+$/.test(ruc) || ruc.length !== largo || !prefijos.includes(ruc.slice(0, 2))) return false;
    const resto = 11 - (pesos.reduce((s, p, i) => s + p * ruc[i], 0) % 11);
    return resto % 10 === +ruc[largo - 1];
  }
  const deOtroNegocio = (ruc) => D.negocios.some((n) => n.id !== D.negocioSesion && n.numeroRuc === ruc);
  function recienRegistrado(ruc) {
    const E = C.E;
    E.avisos.forEach((a) => { delete a.deRecien; });
    Object.assign(E, { rol: 'negocio', recien: true, ruc, postulantes: [], elegidosQ: [], selQ: null, usadas: 0, borrador: C.borradorVacio() });
  }
  // La vuelta: Rosa tiene otra vez su RUC, sus avisos y sus postulantes de fábrica. El que publicó con el negocio recién
  // registrado se queda entre los suyos, porque alguien pudo postular.
  function negocioDeSiempre() {
    const E = C.E, { avisos, postulantes, ruc, usadas, borrador } = C.deFabrica();
    E.avisos = E.avisos.map((a) => (a.negocio === D.negocioSesion && avisos.find((x) => x.id === a.id)) || a);
    Object.assign(E, { recien: false, ruc, postulantes, elegidosQ: [], selQ: null, usadas, borrador });
  }
  const campoNegocio = (id, nombre, rotulo, ayuda, extra) => `<div class="campo"><label for="${id}">${rotulo}</label><input class="entrada" id="${id}" name="${nombre}" data-entrada="campo-del-negocio" aria-describedby="${id}-a" ${extra}><p class="ayuda" id="${id}-a">${ayuda}</p></div>`;
  const campoRuc = (id, rotulo) => campoNegocio(id, 'ruc', rotulo, 'Los once números de su RUC.', 'inputmode="numeric" autocomplete="off" maxlength="40"');
  C.V['corregir-ruc'] = () => {
    // A quien ya envió un aviso se le lleva a Mi negocio, como en producción (R46).
    if (!C.sePuedeCorregir()) { history.replaceState(null, '', '#mi-negocio'); return C.V['mi-negocio'](); }
    return {
      titulo: 'Corregir mi RUC', corto: 'Corregir mi RUC',
      html: `<div class="pagina pagina-entrar"><div class="tarjeta bloque">
        <div><h1>Corregir mi RUC</h1><p class="medio">Puede corregirlo mientras no haya enviado ningún aviso. Hoy tiene registrado el RUC ${esc(C.E.ruc)}.</p></div>
        <form class="bloque" data-enviar="corregir-ruc" novalidate>
          ${campoRuc('cr-ruc', 'RUC correcto')}
          <div id="ruc-error" role="alert"></div>
          <button class="btn btn-1 btn-ancho" type="submit">Guardar mi RUC</button>
        </form>
        <div>${C.discreto('flecha', 'Volver a Mi negocio', { href: '#mi-negocio' })}</div>
      </div></div>`,
    };
  };
  // Una sola pantalla para registrar: el dibujo de R36, con los dos grupos y la vista previa, y lo que revisa y dice R29.
  // El distrito se elige de la lista oficial (RF-TAL-32).
  C.V['abrir-negocio'] = () => ({
    titulo: 'Registre su negocio', corto: 'Registrar', angosta: true,
    banda: C.portada('<h1>Registre su negocio</h1><p class="bajada">Necesita su RUC y los datos de su local.</p>', { volver: ['cuenta', 'Volver a su cuenta'] }),
    html: `<div class="pagina"><form class="registro-cap" data-enviar="abrir-negocio" novalidate>
        <div class="registro-cap__campos">
          <p class="registro-cap__nota">${ic('tienda')}<span>Aquí registra un local. Los demás se suman después en «Sus locales».</span></p>
          <section><h2>Su empresa</h2>
            ${campoRuc('rn-ruc', 'RUC')}
            ${campoNegocio('rn-nombre', 'nombre', 'Nombre de su negocio', 'El nombre con que lo conoce la gente, por ejemplo «Panadería Trigo Dorado».', 'autocomplete="organization" maxlength="200"')}
          </section>
          <section><h2>Su primer local</h2>
            ${campoNegocio('rn-local', 'local', 'Nombre de su local', 'El que dice su letrero, por ejemplo «Pollería La Esquina». Si no tiene, déjelo así.', 'value="Mi local" autocomplete="off" maxlength="200"')}
            ${campoNegocio('rn-direccion', 'direccion', 'Dirección de su local', 'Calle o avenida, número y una referencia para llegar.', 'autocomplete="street-address" maxlength="200"')}
            <div class="campo"><label for="rn-distrito">Distrito</label><input class="entrada" id="rn-distrito" name="distrito" autocomplete="off" maxlength="200" data-entrada="registro-distrito" aria-describedby="rn-distrito-a"><p class="ayuda" id="rn-distrito-a">Por ejemplo, San Juan de Lurigancho.</p><div class="lista-distritos" id="rn-distrito-lista" aria-live="polite"></div></div>
          </section>
        </div>
        <aside class="registro-cap__vista"><h2>${ic('ojo')}Así lo verá quien busca trabajo</h2>
          <div class="tarjeta bloque"><p class="registro-cap__nombre sin-escribir" id="rn-ve-nombre">El nombre de su negocio</p><p class="chico nota-ico">${ic('pin', 'ic-16')}<span id="rn-ve-distrito">Su distrito</span></p>
            <p class="chico medio nota-ico registro-cap__candado">${ic('candado', 'ic-16')}<span>La dirección exacta solo la ve quien acepta una entrevista ahí.</span></p></div>
          <p class="chico suave">Si su RUC no empieza en ${D.ruc.deEmpresa}, en vez del nombre verán «${C.DE_PERSONA}».</p></aside>
        <div class="registro-cap__enviar"><div id="abrir-error" role="alert"></div><button class="btn btn-1" type="submit">Registrar mi negocio</button></div>
      </form></div>`,
  });
  // La vista previa cambia al escribir, sin pedirle nada al servidor. El RUC se lee limpio, como al registrarlo.
  function vistaDelRegistro(f) {
    const { ruc, nombre, distrito } = f.elements, comienzo = limpiarRuc(ruc.value).slice(0, 2), dice = nombre.value.trim();
    const persona = comienzo.length === 2 && comienzo !== D.ruc.deEmpresa, ve = f.querySelector('#rn-ve-nombre');
    ve.textContent = persona ? C.DE_PERSONA : dice || 'El nombre de su negocio';
    ve.classList.toggle('sin-escribir', !persona && !dice);
    f.querySelector('#rn-ve-distrito').textContent = distrito.value.trim() || 'Su distrito';
  }

  // ---------- Planes y pagos ----------
  // Cuánto pagaría con cada plan si publica n avisos al mes: el plan y, si no alcanza, sueltas.
  function calc(n) {
    return D.planes.map((p) => ({ p, costo: p.precio + Math.max(0, n - p.publicaciones) * D.publicacionSuelta, sueltas: Math.max(0, n - p.publicaciones) })).sort((a, b) => a.costo - b.costo || a.p.precio - b.p.precio);
  }
  // Desde cuántos avisos al mes un plan es lo más barato. Sale de los precios: no se escribe a mano.
  const convieneDesde = (pl) => { for (let n = 1; n <= 200; n++) if (calc(n)[0].p.clave === pl.clave) return n; return null; };
  const nombreCalc = (o) => o.p.nombre + (o.sueltas ? ` + ${o.sueltas} ${o.sueltas === 1 ? 'suelta' : 'sueltas'}` : '');
  // Las barras de la calculadora y su conclusión. Un solo dato por barra, así que un solo tono:
  // la opción que conviene en azul y las demás en gris.
  function filasCalc(n) {
    const E = C.E, orden = calc(n), mejor = orden[0], maximo = Math.max(...orden.map((o) => o.costo)) || 1;
    const gratis = orden.find((o) => !o.p.precio), ref = mejor === gratis ? orden[1] : gratis, ahorro = ref ? ref.costo - mejor.costo : 0;
    const barras = D.planes.map((pl) => orden.find((o) => o.p === pl)).map((o) => `<div class="calc-fila${o === mejor ? ' mejor' : ''}" role="listitem">
        <span class="calc-nombre">${esc(o.p.nombre)}${o.sueltas ? `<small>+ ${o.sueltas} ${o.sueltas === 1 ? 'suelta' : 'sueltas'}</small>` : ''}</span>
        <span class="calc-pista"><span class="calc-barra" style="width:${Math.max(3, Math.round((o.costo / maximo) * 100))}%"></span></span>
        <span class="cifra calc-monto">${soles(o.costo)}</span></div>`).join('');
    const accion = mejor.p.clave === E.plan ? C.estado('ok', 'checkCirculo', 'Es su plan de hoy') : `<button class="btn btn-2 btn-chico" data-accion="cambiar-plan" data-plan="${mejor.p.clave}">Elegir ${esc(mejor.p.nombre)}</button>`;
    return `<div class="calc-barras" role="list">${barras}</div>
      <div class="calc-consejo"><div><p>Con ${n} ${n === 1 ? 'aviso' : 'avisos'} al mes le conviene <b>${esc(nombreCalc(mejor))}</b>: ${soles(mejor.costo)}.</p>${ahorro > 0 ? `<p class="chico">Ahorra ${soles(ahorro)} al mes frente a ${esc(nombreCalc(ref))}.</p>` : ''}</div>${accion}</div>`;
  }
  // Las tarjetas de los planes. Se resalta la que conviene con los avisos de la calculadora,
  // no una fija: «el más elegido» pediría una cifra que hoy no tenemos.
  function tarjetasPlanes(n) {
    const E = C.E, mejor = calc(n)[0].p.clave;
    return D.planes.map((x) => {
      const conviene = x.clave === mejor, actual = x.clave === E.plan, desde = x.precio ? convieneDesde(x) : null;
      const boton = actual ? C.estado('ok', 'checkCirculo', 'Su plan actual')
        : `<button class="btn ${conviene ? 'btn-1' : x.precio ? 'btn-2' : 'btn-3'} btn-ancho" data-accion="cambiar-plan" data-plan="${x.clave}">${x.precio ? 'Elegir este plan' : 'Volver al gratis'}</button>`;
      return `<section class="tarjeta plan${conviene ? ' conviene' : ''}"${conviene ? ' data-tema="oscuro"' : ''} data-plan="${x.clave}">
        ${conviene ? `<span class="etiqueta marca plan__sello">${ic('estrella')}Le conviene con ${n} ${n === 1 ? 'aviso' : 'avisos'} al mes</span>` : ''}
        <h3>${esc(x.nombre)}</h3>
        <div class="precio"><b class="cifra">${x.precio ? soles(x.precio) : soles(0)}</b><span class="medio">${x.precio ? `por ${D.diasDelPlan} días` : 'siempre'}</span></div>
        <p class="chico">${x.precio ? `${soles(x.precio / x.publicaciones)} por publicación. Le conviene si publica ${desde} o más al mes.` : `${x.publicaciones} publicaciones cada mes, sin pagar nada. Vuelven el día 1.`}</p>
        <p class="chico medio">${esc(x.para)}</p>
        <ul>${x.incluye.map((i) => `<li>${ic('check', 'ic-16')}<span>${esc(i)}</span></li>`).join('')}</ul>
        <div class="plan__pie">${boton}</div>
      </section>`;
    }).join('');
  }
  C.V.planes = () => {
    const E = C.E, p = plan(), n = E.calc, quedan = p.publicaciones - E.usadas;
    const pagado = p.precio > 0;
    return {
      titulo: 'Planes y pagos', corto: 'Planes',
      html: `<div class="pagina">
        <div class="enc"><div><p class="ojo">Planes de Talento</p><h1>Pague solo por lo que publica</h1><p class="enc__bajada">Todos incluyen conocer y hablar con todos los que postulan. Ningún plan se cobra solo: usted decide cuándo renovar.</p></div></div>
        <div class="planes-arriba">
          <section class="estado-plan" data-tema="oscuro"><p class="ojo">Su plan hoy</p><h2>${esc(p.nombre)}</h2>
            <p class="medio">${pagado ? `Vigente hasta el ${C.fecha(D.diasDelPlan)}. Si no lo renueva, vuelve al gratis, sin cobros.` : `Sus publicaciones vuelven el ${C.inicioDelMesQueViene()}.`}</p>
            <ul class="estado-plan__datos"><li>${ic('usuarios', 'ic-16')}Conocer y hablar con quienes postulan: gratis</li><li>${ic('calendario', 'ic-16')}${pagado ? 'Usted decide si renueva' : 'Vuelven solas cada mes'}</li><li>${ic('moneda', 'ic-16')}Una más, si la necesita: ${soles(D.publicacionSuelta)}</li></ul>
            <div class="estado-plan__cupo"><span class="cifra">${E.usadas}<small> de ${p.publicaciones}</small></span><span>publicaciones usadas</span></div>
            ${C.barraMeta(E.usadas, p.publicaciones, 'Publicaciones usadas')}
            <div><a class="btn btn-2" href="#publicar">${quedan > 0 ? 'Publicar un aviso' : `Publicar uno más por ${soles(D.publicacionSuelta)}`}</a></div>
          </section>
          <section class="tarjeta calc-t"><p class="ojo">Calculadora</p>
            <div class="calc-cabeza"><h2>¿Cuántos avisos publica al mes?</h2><div class="calc-numero"><output class="cifra" id="calc-n" for="calc-rango">${n}</output><span>avisos</span></div></div>
            <input class="rango" id="calc-rango" type="range" min="1" max="40" value="${n}" data-entrada="calc" aria-label="Avisos al mes">
            <div class="calc-marcas" aria-hidden="true"><span>1</span><span>10</span><span>20</span><span>30</span><span>40</span></div>
            <div id="calc-opciones">${filasCalc(n)}</div>
            <p class="chico medio">Si se le acaban las publicaciones de su plan, cada una más cuesta ${soles(D.publicacionSuelta)}.</p>
          </section>
        </div>
        <div class="planes" id="planes-lista">${tarjetasPlanes(n)}</div>
        <div class="planes-dos">
          <section class="tarjeta bloque"><p class="ojo">Sin cambiar de plan</p><h3>¿Solo necesita uno más?</h3><div class="precio"><b class="cifra">${soles(D.publicacionSuelta)}</b><span class="medio">por publicación</span></div><p class="chico medio">Cuando se le acaban las de su plan, publica o renueva un aviso más. Dura 30 días.</p></section>
          <section class="tarjeta bloque tarjeta-filete"><p class="ojo">Para quien ya es cliente</p><h3>¿Ya usa ${esc(D.productos.erp)}?</h3><div class="precio"><b class="cifra">+${D.conCoddvisorERP.publicacionesExtraPorMes}</b><span class="medio">publicaciones al mes</span></div><p class="chico medio">${esc(D.productos.erp)} es ${esc(D.productos.erpExplicado)}. Si su negocio lo usa, suma ${D.conCoddvisorERP.publicacionesExtraPorMes} publicaciones al mes a su plan, sin pagar aparte.</p></section>
        </div>
        <div class="planes-dos">
          <section class="bloque"><h2>Mis pagos</h2><div class="tabla-caja"><div class="tabla-scroll"><table class="tabla">
            <thead><tr><th>Fecha</th><th>Qué pagó</th><th class="ocultar-cel">Medio</th><th class="der">Monto</th><th>Comprobante</th></tr></thead>
            <tbody>${E.pagos.map((x) => `<tr><td class="nw">${C.dia(x.dias)}</td><td>${esc(x.que)}</td><td class="ocultar-cel">${esc(x.medio)}</td><td class="der num">${soles(x.monto)}</td><td><button class="enlace chico" data-accion="no-maqueta">${esc(x.comprobante)}</button></td></tr>`).join('')}</tbody>
          </table></div></div></section>
          <section class="tarjeta bloque"><h2>Cómo se cobra</h2><ul class="tareas">${[`Un plan pagado dura ${D.diasDelPlan} días desde el día en que paga.`, 'Si sube de plan, paga solo la diferencia por los días que le quedan.', 'Si baja de plan o vuelve al gratis, el cambio empieza cuando termina el suyo.', 'Nada se cobra solo: le avisamos antes de que venza y usted decide si renueva.', 'Los precios incluyen IGV y cada pago lleva su comprobante: boleta, o factura si tiene RUC.'].map((x) => `<li>${ic('check', 'ic-16')}<span>${x}</span></li>`).join('')}</ul>
            <p class="chico medio">¿Un problema con un pago? Escríbanos o use el <a class="enlace" href="${D.enlaces.libro}" target="_blank" rel="noopener">libro de reclamaciones</a>.</p></section>
        </div>
      </div>`,
    };
  };

  // ---------- Equipo ----------
  C.V.equipo = () => {
    const E = C.E, p = plan(), n = C.neg(D.negocioSesion);
    return {
      titulo: 'Equipo', corto: 'Equipo',
      html: `<div class="pagina">
        <div class="enc"><div><h1>Equipo</h1><p class="enc__bajada">Quién más puede ver a quienes postulan y publicar avisos de ${esc(n.corto)}. Su plan ${p.nombre} permite ${p.personas === 1 ? '1 persona' : `hasta ${p.personas} personas`}.</p></div>
          <div class="enc__acciones"><button class="btn btn-2" data-accion="invitar-equipo">${ic('mas')}Invitar a alguien</button></div></div>
        <div class="tabla-caja"><div class="tabla-scroll"><table class="tabla">
          <thead><tr><th>Persona</th><th>Qué puede hacer</th><th class="ocultar-cel">Última vez</th></tr></thead>
          <tbody>${E.equipo.map((x) => `<tr><td><div class="persona-f"><span class="avatar">${x.inicial}</span><div class="doble"><b>${esc(x.nombre)}</b><span class="chico suave">${esc(x.correo)}</span></div></div></td><td><div class="doble"><span>${esc(x.papel)}</span><span class="chico suave">${esc(x.revisa)}</span></div></td><td class="ocultar-cel">${esc(x.ultima)}</td></tr>`).join('')}</tbody>
        </table></div></div>
        <p class="chico medio">Los sitios donde trabaja su equipo están en <a class="enlace" href="#locales">Sus locales</a>.</p>
      </div>`,
    };
  };

  // ---------- El cartel para la puerta ----------
  function dibujarQR(caja, texto) {
    try {
      if (!window.qrcode) throw new Error('sin librería');
      const qr = window.qrcode(0, 'M');
      qr.addData(texto); qr.make();
      caja.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
    } catch {
      caja.innerHTML = '<div class="qr-falta">El código aparece al abrir la maqueta con internet.</div>';
    }
  }
  C.A.cartel = (el) => {
    // RF-TAL-31: lo que viaja en el papel no se puede retirar. Si el puesto trae un celular, un documento, un
    // correo o un enlace, sale el oficio; el distrito que los traiga no sale. Con RUC de persona natural (empieza con 10), sin nombre.
    const a = C.aviso(el.dataset.id) || C.aviso('a1');
    if (a.estado) { C.toast('Ese aviso no está a la vista: no tiene cartel.', { icono: 'info' }); return; }
    const n = C.neg(a.negocio), direccion = C.direccion(a);
    const oficio = D.cv.oficios.find((o) => o.v === a.oficio), distrito = C.lugar(a).distrito;
    const puesto = C.puedeViajar(a.puesto) ? a.puesto : oficio ? oficio.t : 'Se necesita personal';
    C.abrirDialogo({
      titulo: 'El cartel para su puerta', clase: 'dialogo-ancho',
      cuerpo: `<div class="cartel-dlg">
        <div class="cartel" id="cartel" data-tam="a5">
          <p class="cartel__se">Buscamos gente</p>
          <p class="cartel__puesto">${esc(puesto)}</p>
          <p class="cartel__pago">${esc(C.pagoPartes(a).monto)}<small>${esc(C.pagoPartes(a).por)}</small></p>
          <p class="cartel__dato">${C.jornada(a.horasSemana || 48, a.dias || 6)}</p>
          ${C.puedeViajar(distrito) ? `<p class="cartel__dato">${esc(C.donde(C.lugar(a)))}</p>` : ''}
          <div class="cartel__qr"><div class="qr" id="qr"></div><p><b>Postule desde su celular</b>Abra la cámara y apunte al código, o escriba la dirección.</p></div>
          <p class="cartel__dir">${esc(direccion).replace('/aviso/', '/aviso/<wbr>')}</p>
          <p class="cartel__legal">Postular no le cuesta nada. Servicio privado de Coddvisor. No es del Estado. La dirección verdadera empieza con talento.coddvisor.com.</p>
          <div class="cartel__franja"></div>
          <div class="cartel__pie">${n.rucDePersonaNatural ? '<span>Coddvisor Talento</span>' : `<span class="cartel__nombre">${esc(n.nombre)}</span>`}</div>
        </div>
        <div class="cartel-op">
          <p>Péguelo en la puerta o en la vitrina. Quien lo escanea llega directo a este aviso. El papel no cambia solo: si corrige el aviso, imprímalo otra vez.</p>
          <div class="campo"><span class="rotulo-campo">Tamaño</span>${C.pildoras('tam', [{ v: 'a5', t: 'Media hoja (A5)' }, { v: 'a4', t: 'Hoja entera (A4)' }], 'a5', { leyenda: 'Tamaño', cambio: 'cartel-tam' })}</div>
          <div class="aviso-s aviso">${ic('info')}<span>Quien vea el cartel sabrá que el aviso es de este local. Si su local es también su casa, piénselo antes de pegarlo.</span></div>
          <div class="aviso-s info">${ic('grafico')}<span>En Inicio verá cuántas personas llegaron por el cartel.</span></div>
        </div></div>`,
      pie: `<button class="btn btn-3" data-accion="compartir" data-id="${a.id}">${ic('compartir')}Compartir el enlace</button><button class="btn btn-1" data-accion="imprimir-cartel">${ic('imprimir')}Imprimir</button>`,
    });
    dibujarQR(document.getElementById('qr'), `https://${direccion}?de=cartel`);
    ajustarCartel();
    document.fonts?.ready.then(ajustarCartel); // la letra del cartel puede llegar después
  };
  // Las medidas del cartel son proporcionales: lo que cabe en la vista cabe en A4 y en A5.
  function ajustarCartel() {
    const c = document.getElementById('cartel'); if (!c) return;
    const puesto = c.querySelector('.cartel__puesto'), pie = c.querySelector('.cartel__pie');
    const sale = () => pie.getBoundingClientRect().bottom - c.getBoundingClientRect().bottom > 1;
    puesto.style.fontSize = '';
    for (let t = 9; t >= 3.4 && sale(); t -= 0.4) puesto.style.fontSize = `${t}cqw`;
  }

  // El borrador que sale de un aviso: para duplicarlo o para corregirlo.
  const borradorDe = (a) => ({ ...C.borradorVacio(), sede: a.sede, puesto: a.puesto, turno: a.turno, tipo: a.tipo, personas: a.personas, resumen: a.resumen || '', funciones: (a.funciones || []).join('\n'), oficio: a.oficio || '', experiencia: !a.sinExperiencia, requisitos: a.requisitos.map((x) => ({ ...x })), noPide: !!a.noPide, preguntas: [...a.preguntas, '', ''].slice(0, 2), por: a.pago.por, min: String(a.pago.min), max: a.pago.max ? String(a.pago.max) : '', noche: !!a.noche, horario: a.horario, horasSemana: String(a.horasSemana || 48), dias: String(a.dias || 6), jornada: a.jornada, distrito: C.neg(a.negocio).distrito, modalidad: a.modalidad, beneficios: [...(a.beneficios || [])] });

  // ---------- Cerrar un aviso (RF-TAL-23) ----------
  // Cerrar pregunta por qué. Si ya terminó, a quien sigue sin respuesta le llega «El negocio cerró este aviso», sin el
  // motivo. Si lo va a corregir, no le llega nada a nadie y tiene unos días para publicarlo otra vez sin gastar.
  // Quien está en Le interesa o Entrevista sigue su proceso en los dos casos.
  const MOTIVOS_CIERRE = [{ v: 'termino', t: 'Ya encontré a alguien o ya no lo necesito' }, { v: 'corregir', t: 'Lo voy a corregir' }];
  const botonCierre = (a, motivo) => (motivo === 'corregir' ? 'Cerrar para corregir' : sinRespuesta(a) ? 'Cerrar y avisar' : 'Cerrar el aviso');
  function lecturaCierre(a, motivo) {
    const n = sinRespuesta(a), m = enProceso(a);
    const siguen = m ? `<div class="aviso-s info">${ic('estrella')}<span><b>${m === 1 ? 'La persona que le interesa sigue' : `Las ${m} personas que le interesan siguen`}.</b> Puede conversar, invitar a una entrevista y responder como hasta hoy.</span></div>` : '';
    if (motivo === 'corregir') {
      const hasta = hastaCorregir(a);
      return `<div class="aviso-s ok">${ic('checkCirculo')}<span><b>Nadie recibe nada.</b>${n ? ` ${n === 1 ? 'La persona que espera respuesta lee' : `Las ${n} personas que esperan respuesta leen`} «El negocio está corrigiendo este aviso».` : ''}</span></div>
        <p>${C.frase(hasta, { hoy: `Tiene hasta <b>hoy</b> para publicarlo otra vez${hasta === a.vence ? ', el día en que vence' : ''}.`, otro: (f) => `Tiene hasta el <b>${f}</b> para publicarlo otra vez${hasta === a.vence ? ', el día en que vence' : ''}.` })} ${hasta === a.vence ? 'Si lo publica antes, no gasta una publicación.' : C.frase(a.vence, { hoy: 'Si lo publica antes, no gasta una publicación y sigue venciendo hoy.', otro: (f) => `Si lo publica antes, no gasta una publicación y sigue venciendo el ${f}.` })}</p>
        ${siguen}<p class="chico medio">Si no lo publica a tiempo, quienes esperan leen que el aviso se cerró.</p>`;
    }
    return `${n ? `<div class="tarjeta lee"><span class="rotulo">Lo que ${n === 1 ? 'leerá la persona que sigue sin respuesta' : `leerán las ${n} personas que siguen sin respuesta`}</span><p>«El negocio cerró este aviso.» Con avisos parecidos para seguir buscando.</p></div>` : '<p class="medio">Nadie sigue sin respuesta: el cierre no le llega a nadie.</p>'}
      ${siguen}<p class="chico medio">El aviso deja de recibir postulaciones. Cerrar no se deshace: si lo necesita otra vez, lo publica de nuevo.</p>`;
  }
  // fijo: «Ya no lo voy a publicar», para el aviso que se corrige. Ahí no hay nada que elegir: termina.
  function dialogoCierre(a, fijo) {
    const motivo = fijo || 'termino';
    C.abrirDialogo({
      titulo: fijo ? `¿Ya no va a publicar «${a.puesto}»?` : `¿Cerrar «${a.puesto}»?`,
      cuerpo: `${fijo ? '' : `<p class="medio">¿Por qué lo cierra?</p><fieldset class="opciones" data-cambio="motivo-cierre"><legend class="oculto">Por qué lo cierra</legend>${MOTIVOS_CIERRE.map((x) => `<label class="casilla"><input type="radio" name="motivo-c" value="${x.v}"${x.v === motivo ? ' checked' : ''}><span>${x.t}</span></label>`).join('')}</fieldset>`}
        <div id="cierre-lee" data-id="${a.id}">${lecturaCierre(a, motivo)}</div>`,
      pie: `<button class="btn btn-3" data-accion="cerrar">Volver</button><button class="btn btn-1" id="cierre-si" data-accion="cerrar-aviso-si" data-id="${a.id}" data-motivo="${motivo}">${botonCierre(a, motivo)}</button>`,
    });
  }

  // ---------- Acciones ----------
  Object.assign(C.A, {
    'ir-pestana': (el) => { C.E.pestanaQ = el.dataset.v; C.E.bandeja = 'lista'; C.ir('postulantes-a1'); },
    'cita-ok': (el) => { const p = q(el.dataset.id); p.citaOk = true; C.render(); C.toast(`Entrevista confirmada. ${primero(p.nombre)} recibe un recordatorio el día anterior.`); },
    // Pausado por el RUC: la maqueta da el RUC por regularizado y lo vuelve a mostrar sin gastar otra publicación.
    'publicar-otra-vez': (el) => {
      // Si falta aceptar los términos, primero se piden (R21).
      const casilla = C.casillaTerminos('negocio');
      if (!casilla) { C.A['publicar-otra-vez-si'](el); return; }
      C.cerrarTodo();
      C.abrirDialogo({
        titulo: `¿Publicar otra vez «${C.aviso(el.dataset.id).puesto}»?`,
        cuerpo: casilla,
        pie: `<button class="btn btn-3" data-accion="cerrar">Volver</button><button class="btn btn-1" data-accion="publicar-otra-vez-si" data-id="${el.dataset.id}">Publicar otra vez</button>`,
      });
    },
    'publicar-otra-vez-si': (el) => {
      const dialogo = C.capaArriba();
      if (dialogo && !C.pedirTerminos(dialogo, 'publicar')) return;
      C.aceptarTerminos('negocio');
      delete C.aviso(el.dataset.id).estado;
      C.cerrarTodo(); C.render(); C.toast('Su aviso está otra vez a la vista.');
    },
    // Para ver el estado: el RUC del negocio deja de figurar activo y habido, y sus avisos abiertos se pausan. Un negocio recién
    // registrado no tiene avisos que pausar: antes vuelve a ser el de siempre.
    // RF-TAL-54: las dos vistas de un cambio que lee el equipo.
    'ver-ficha-en-espera': () => { if (C.E.recien) negocioDeSiempre(); Object.assign(C.E, { rol: 'negocio', fichaEspera: { ...D.fichaNueva }, fichaNo: null }); C.ir('mi-negocio'); },
    'ver-ficha-no-aprobada': () => { if (C.E.recien) negocioDeSiempre(); Object.assign(C.E, { rol: 'negocio', fichaEspera: null, fichaNo: { nombre: D.fichaNueva.nombre, motivo: D.motivosDeLaFicha[1] } }); C.ir('mi-negocio'); },
    'cancelar-ficha': () => { C.E.fichaEspera = null; C.render(); C.toast('Cambio cancelado. Sus avisos siguen como estaban.'); },
    'ver-pausado': () => { if (C.E.recien) negocioDeSiempre(); misAvisos().filter((a) => !a.estado).forEach((a) => { a.estado = 'pausado'; }); C.E.rol = 'negocio'; C.ir('postulantes-a1'); },
    // R29. Para ver lo que ve un negocio recién registrado, que no envió ningún aviso y se equivocó en su RUC. Cambia solo el lado
    // de Rosa: sus avisos y sus postulantes se apartan hasta «Empezar de cero» o hasta «Un aviso pausado por el RUC», que los necesita.
    'ver-corregir-ruc': () => { recienRegistrado(D.ruc.noFigura); C.ir('corregir-ruc'); },
    'ver-publicar-sin-aceptar': () => {
      C.E.rol = 'negocio';
      C.E.terminos.acepto.negocio = 0;
      C.E.borrador = { ...borradorDe(C.aviso('a1')), paso: 3 };
      C.ir('publicar');
    },
    'ver-ruc-no-figura': () => {
      recienRegistrado(D.ruc.noFigura);
      // Solo el último paso publica (R12), y el RUC se revisa al publicar.
      C.E.borrador = { ...borradorDe(C.aviso('a1')), paso: 3 };
      C.ir('publicar');
      setTimeout(() => document.getElementById('form-pub')?.requestSubmit(), 60);
    },
    'ver-tope-negocios': () => { C.E.rol = 'negocio'; C.E.negociosAbiertos = D.negociosPorCuenta.tope; C.ir('abrir-negocio'); },
    renovar: (el) => { const a = C.aviso(el.dataset.id), antes = a.vence; a.vence += 30; C.render(); C.toast('Renovado por 30 días más. No gasta una publicación.', { accion: 'Deshacer', fn: () => { a.vence = antes; C.render(); } }); },
    'menu-aviso': (el) => {
      const a = C.aviso(el.dataset.id), d = `data-id="${a.id}"`;
      C.abrirMenu(el, [
        a.estado === 'pausado' ? C.itemMenu({ t: 'Publicar otra vez', ic: 'subir', accion: 'publicar-otra-vez', datos: d }) : '',
        a.estado === 'corrigiendo' ? C.itemMenu({ t: 'Corregir y publicar', ic: 'nota', accion: 'corregir-aviso', datos: d }) : '',
        a.estado === 'cerrado' || a.estado === 'vencido' ? C.itemMenu({ t: 'Publicar otra vez', ic: 'subir', accion: 'volver-a-publicar', datos: d }) : '',
        C.itemMenu({ t: 'Ver a quienes postulan', ic: 'bandeja', ir: 'postulantes-' + a.id }),
        C.itemMenu({ t: 'Cómo lo ven', ic: 'ojo', ir: 'aviso-' + a.id }),
        !a.estado ? C.itemMenu({ t: 'Imprimir el cartel', ic: 'qr', accion: 'cartel', datos: d }) : '',
        C.itemMenu({ t: 'Copiar el enlace', ic: 'copiar', accion: 'compartir', datos: d }),
        C.itemMenu({ t: 'Duplicar', ic: 'documento', accion: 'duplicar', datos: d }),
        ...(abierto(a) ? [!a.estado && a.vence <= 5 ? C.itemMenu({ t: 'Renovar 30 días', ic: 'reloj', accion: 'renovar', datos: d }) : '', '<hr>', C.itemMenu({ t: 'Cerrar el aviso', ic: 'x', accion: 'cerrar-aviso', datos: d, peligro: true })]
          : a.estado === 'corrigiendo' ? ['<hr>', C.itemMenu({ t: 'Ya no lo voy a publicar', ic: 'x', accion: 'terminar-correccion', datos: d, peligro: true })] : []),
      ].join(''));
    },
    duplicar: (el) => {
      C.E.borrador = borradorDe(C.aviso(el.dataset.id));
      C.cerrarTodo(); C.ir('publicar'); C.toast('Copiamos el aviso. Revíselo y publíquelo.');
    },
    'corregir-aviso': (el) => { const a = C.aviso(el.dataset.id); C.E.borrador = { ...borradorDe(a), corrige: a.id }; C.cerrarTodo(); C.ir('publicar'); },
    'cerrar-aviso': (el) => dialogoCierre(C.aviso(el.dataset.id)),
    'terminar-correccion': (el) => dialogoCierre(C.aviso(el.dataset.id), 'termino'),
    // Cerrar no se deshace: si el negocio se equivocó, lo publica otra vez (RF-TAL-23). Si el aviso ya no está para
    // cerrarse (se cerró en otra pestaña, o se tocó dos veces), no se cierra ni se avisa otra vez.
    'cerrar-aviso-si': (el) => {
      const a = C.aviso(el.dataset.id), motivo = el.dataset.motivo;
      if (motivo === 'corregir' ? !abierto(a) : !(abierto(a) || a.estado === 'corrigiendo')) { C.cerrarTodo(); C.render(); return; }
      if (motivo === 'corregir') {
        a.estado = 'corrigiendo'; a.corregirHasta = hastaCorregir(a);
        C.E.borrador = { ...borradorDe(a), corrige: a.id };
        C.cerrarTodo(); C.ir('publicar');
        C.toast(C.frase(a.corregirHasta, { hoy: 'Lo cerró para corregir. Publíquelo hoy y no gasta.', otro: (f) => `Lo cerró para corregir. Publíquelo antes del ${f} y no gasta.` }));
        return;
      }
      const avisadas = sinRespuesta(a);
      sinRespuestaDe(a).forEach((x) => { x.etapa = 'no'; x.cerro = true; delete x.motivo; });
      a.estado = 'cerrado'; delete a.corregirHasta; a.cifras.sinRespuesta = 0;
      if (C.E.borrador.corrige === a.id) C.E.borrador = C.borradorVacio();
      C.cerrarTodo(); C.render();
      C.toast(avisadas ? `Aviso cerrado. Les avisamos a ${avisadas} ${avisadas === 1 ? 'persona' : 'personas'}.` : 'Aviso cerrado.');
    },
    // Publicar otra vez un aviso que terminó es una renovación: gasta una publicación. Lo que se leía cerrado queda
    // cerrado; quien lo recibió sin respuesta puede postular otra vez (RF-TAL-08, RF-TAL-23).
    'volver-a-publicar': (el) => {
      const a = C.aviso(el.dataset.id), quedan = plan().publicaciones - C.E.usadas;
      if (C.lugar(a).estado) {
        // RF-TAL-32: ningún aviso vuelve a la vista en un local quitado.
        C.abrirDialogo({
          titulo: `No puede publicar otra vez «${a.puesto}» ahí`,
          cuerpo: `<p>${esc(C.lugar(a).nombre)} está quitado. Copie el aviso y elija otro local, o vuelva a activar ese local en <a class="enlace" href="#locales">Sus locales</a>.</p>`,
          pie: `<button class="btn btn-3" data-accion="cerrar">Volver</button><button class="btn btn-1" data-accion="duplicar" data-id="${a.id}">Elegir otro local</button>`,
        });
        return;
      }
      C.abrirDialogo({
        titulo: `¿Publicar otra vez «${a.puesto}»?`,
        cuerpo: `<p>Vuelve a la vista por 30 días y ${quedan > 0 ? 'usa una publicación de su plan' : `cuesta ${soles(D.publicacionSuelta)}`}.</p>
          <p class="chico medio">Quienes ya leyeron que el aviso se cerró no vuelven a esperar. Si postularon sin respuesta, pueden postular otra vez.</p>${C.casillaTerminos('negocio')}`,
        pie: `<button class="btn btn-3" data-accion="cerrar">Volver</button><button class="btn btn-1" data-accion="volver-a-publicar-si" data-id="${a.id}">Publicar otra vez</button>`,
      });
    },
    'volver-a-publicar-si': (el) => {
      const E = C.E, a = C.aviso(el.dataset.id);
      if (a.estado !== 'cerrado' && a.estado !== 'vencido') { C.cerrarTodo(); C.render(); return; }
      if (C.lugar(a).estado) { C.cerrarTodo(); C.A['volver-a-publicar'](el); return; }
      if (!C.pedirTerminos(C.capaArriba(), 'publicar')) return;
      C.aceptarTerminos('negocio');
      if (E.usadas < plan().publicaciones) E.usadas++;
      else E.pagos.unshift({ dias: 0, que: `Publicación suelta: ${a.puesto}`, medio: 'Yape', monto: D.publicacionSuelta, estado: 'Pagado', comprobante: 'Boleta B001-00000044' });
      sinRespuestaDe(a).forEach((x) => { x.etapa = 'no'; x.cerro = true; });
      delete a.estado; a.vence = 30; a.hace = 0; a.cifras.sinRespuesta = 0;
      C.cerrarTodo(); C.render();
      C.toast('Su aviso está otra vez a la vista por 30 días.');
    },
    'elegir-varias': () => { eligiendo = true; C.render(); document.querySelector('[data-cambio="elegir-todos"]')?.focus({ preventScroll: true }); },
    'mas-postulaciones': () => {
      const E = C.E, a = elAviso(C.leer().param), suya = suyaEn(a);
      C.traerMas(recientes(E.pestanaQ === 'todos' ? [...deAviso(a.id), ...(suya ? [suya] : [])] : deAviso(a.id).filter((x) => x.etapa === E.pestanaQ)), D.paginaDePostulaciones);
    },
    'pestana-q': (el) => { C.E.pestanaQ = el.dataset.v; C.E.selQ = null; C.E.elegidosQ = []; C.render(); },
    'pestana-lista': (el) => { C.E.pestanaQ = el.dataset.v; C.E.selQ = null; C.E.bandeja = 'lista'; C.render(); },
    'modo-bandeja': (el) => { C.E.bandeja = el.dataset.v; C.render(); },
    'ver-q': (el) => {
      C.E.selQ = el.dataset.id;
      q(el.dataset.id).abierta ??= 0;
      if (C.ancho() < 980) { C.A['ver-q-panel'](el); return; } // sin lugar para la ficha al lado, se abre en un panel
      C.render();
      // Si estaba leyendo abajo, la ficha nueva se muestra desde su nombre.
      const f = document.querySelector('.ficha-lado');
      if (f && f.getBoundingClientRect().top < 100) f.scrollIntoView({ block: 'start', behavior: C.reducido() ? 'auto' : 'smooth' });
    },
    'ver-q-panel': (el) => {
      const p = q(el.dataset.id); C.E.selQ = p.id;
      p.abierta ??= 0;
      C.render(); // la lista o la columna ya no dice «Sin abrir»
      C.abrirPanel({ titulo: 'Ficha de quien postula', cuerpo: ficha(p, C.aviso('a1')), clase: 'panel-ficha' });
    },
    // Responder no ofrece «Deshacer»: el mensaje ya le llegó a la persona (RF-TAL-12).
    interesa: (el) => {
      const p = q(el.dataset.id); p.etapa = 'interesa';
      refrescar();
      C.toast(`Le avisamos a ${primero(p.nombre)} que le interesa.`);
    },
    'no-sigue': (el) => dialogoNoSigue([el.dataset.id]),
    'no-sigue-si': (el) => {
      const E = C.E, ids = el.dataset.ids.split(','), c = C.capaArriba();
      const v = c.querySelector('input[name=motivo]:checked')?.value || 'otra', m = D.motivos.find((x) => x.clave === v);
      const reserva = c.querySelector('#reserva-tb')?.checked;
      ids.forEach((id) => { const p = q(id); p.etapa = 'no'; p.motivo = m.texto; if (reserva) { E.reserva = E.reserva || []; if (!E.reserva.includes(id)) E.reserva.push(id); } });
      E.elegidosQ = []; eligiendo = false;
      C.cerrarTodo(); C.render();
      C.toast(ids.length === 1 ? (q(ids[0]).abierta == null ? 'Respuesta enviada.' : `Respuesta enviada a ${primero(q(ids[0]).nombre)}.`) : `Respuesta enviada a ${ids.length} personas.`);
    },
    invitar: (el) => {
      const p = q(el.dataset.id), nom = primero(p.nombre);
      C.abrirDialogo({
        titulo: `Invitar a ${p.nombre} a una entrevista`,
        cuerpo: `<div class="rejilla-2"><div class="campo"><label for="iv-dia">Día</label><select class="entrada" id="iv-dia">${opcionesDias(1, 6)}</select></div>
            <div class="campo"><label for="iv-hora">Hora</label><select class="entrada" id="iv-hora">${['8:00', '9:00', '10:00', '11:00', '15:00', '16:00'].map((h) => `<option${h === '10:00' ? ' selected' : ''}>${h}</option>`).join('')}</select></div></div>
          ${(() => {
            // La primera entrevista es por llamada (decisión del 12-dic-2026): en el
            // local solo si Coddvisor revisó la dirección del local de una persona
            // jurídica. Desde la segunda (ya hubo una realizada), como antes: el negocio
            // elige libre. Así lo hace el sistema (RF-TAL-14).
            const s = C.lugar(C.aviso(p.aviso)), primera = !(p.realizadas > 0), enLocal = !primera || !!s.direccionRevisada; return `<div class="campo"><span class="rotulo-campo">Cómo</span><div class="fichas-casillas">
              <label class="casilla"><input type="radio" name="iv-modo" value="llamada" checked> Por llamada o videollamada a su celular</label>
              ${enLocal ? `<label class="casilla"><input type="radio" name="iv-modo" value="local"> En el local: ${esc(s.nombre)}, ${esc(C.donde(s))}</label>` : ''}</div>
            ${primera ? '<p class="ayuda">Conviene conocerse primero por llamada o videollamada, antes de que la persona vaya a su local.</p>' : ''}
            ${enLocal ? '' : '<p class="ayuda">Para invitar a su local en la primera entrevista, Coddvisor debe revisar antes su dirección. Mientras tanto, es por llamada.</p>'}
            <p class="ayuda">La persona ve cómo será antes de aceptar. La dirección exacta y su celular se ven recién cuando acepta.</p></div>`; })()}
          <div class="campo"><label for="iv-msg">Mensaje</label><textarea class="entrada" id="iv-msg" rows="3">${esc(D.plantillas[0].m.replace('{nombre}', nom))}</textarea></div>`,
        pie: `<button class="btn btn-3" data-accion="cerrar">Cancelar</button><button class="btn btn-1" data-accion="invitar-si" data-id="${p.id}">Enviar invitación</button>`,
      });
    },
    'invitar-si': (el) => {
      const E = C.E, p = q(el.dataset.id), c = C.capaArriba();
      p.etapa = 'entrevista'; p.cita = { dias: +c.querySelector('#iv-dia').value, hora: c.querySelector('#iv-hora').value, modo: c.querySelector('input[name="iv-modo"]:checked')?.value === 'llamada' ? 'llamada' : 'local', sede: C.aviso(p.aviso).sede }; p.citaOk = false;
      (E.chatsQ[p.id] = E.chatsQ[p.id] || []).push({ de: 'yo', t: c.querySelector('#iv-msg').value.trim(), ahora: true });
      C.cerrarTodo(); C.render();
      C.toast(`Invitación enviada. ${primero(p.nombre)} la confirma desde su celular.`);
    },
    contratar: (el) => {
      const p = q(el.dataset.id), a = C.aviso('a1'), ya = C.E.postulantes.filter((x) => x.etapa === 'contratado').length;
      C.abrirDialogo({
        titulo: `Contratar a ${p.nombre}`,
        cuerpo: `<div class="rejilla-2"><div class="campo"><label for="ct-dia">Primer día</label><select class="entrada" id="ct-dia">${opcionesDias(7, 14)}</select></div>
            <div class="campo"><label for="ct-hora">Hora de entrada</label><input class="entrada" id="ct-hora" value="4:00"></div></div>
          <div class="campo"><label for="ct-sueldo">Sueldo acordado al mes</label><div class="prefijo"><span>S/</span><input class="entrada" id="ct-sueldo" inputmode="decimal" value="${a.pago.min}"></div><p class="error-campo" id="ct-err" hidden></p></div>
          <label class="casilla"><input type="checkbox" id="ct-avisar"${ya + 1 >= a.personas ? ' checked' : ''}><span>Avisar a quienes siguen esperando que el puesto se cubrió<br><span class="chico suave">${ya + 1 >= a.personas ? `Con esta persona completa las ${a.personas} que buscaba.` : `Busca ${a.personas} personas: le quedaría ${a.personas - ya - 1}.`}</span></span></label>
          <div class="aviso-s info">${ic('documento')}<span>El primer día toca su alta en planilla (T-Registro). Coddvisor se lo recuerda esa mañana.</span></div>`,
        pie: `<button class="btn btn-3" data-accion="cerrar">Cancelar</button><button class="btn btn-1" data-accion="contratar-si" data-id="${p.id}">Confirmar contratación</button>`,
      });
    },
    'contratar-si': (el) => {
      const E = C.E, p = q(el.dataset.id), a = C.aviso('a1'), c = C.capaArriba();
      const v = parseFloat(c.querySelector('#ct-sueldo').value.replace(',', '')), min = C.minimo(a.pago.por, a.horasSemana, a.dias, a.noche);
      const err = c.querySelector('#ct-err');
      if (!(v >= min)) { err.hidden = false; err.innerHTML = `${ic('alerta', 'ic-16')}No puede ser menos de ${soles(min)} ${C.POR[a.pago.por]}, el mínimo desde el ${D.minimo.desde}.`; c.querySelector('#ct-sueldo').setAttribute('aria-invalid', 'true'); c.querySelector('#ct-sueldo').focus(); return; }
      const dias = +c.querySelector('#ct-dia').value, hora = c.querySelector('#ct-hora').value;
      p.etapa = 'contratado'; p.primerDia = { dias, hora };
      E.miGente.unshift({ nombre: p.nombre, inicial: p.inicial, grupo: 'gente', d: C.frase(dias, { hoy: `Empieza hoy como ${a.puesto.toLowerCase()}.`, otro: (f) => `Empieza el ${f} como ${a.puesto.toLowerCase()}.` }), acepto: 'Hasta diciembre de 2027' });
      C.cerrarTodo(); C.render();
      C.toast(C.frase(dias, { hoy: `${primero(p.nombre)} empieza hoy. Le recordamos el alta en planilla.`, otro: (f) => `${primero(p.nombre)} empieza el ${f}. Le recordamos el alta en planilla ese día.` }));
    },
    'reserva-q': (el) => { const E = C.E, id = el.dataset.id; E.reserva = E.reserva || []; const i = E.reserva.indexOf(id); if (i >= 0) E.reserva.splice(i, 1); else E.reserva.push(id); refrescar(); C.toast(i >= 0 ? 'Lo quitó de su reserva.' : 'Guardado en su reserva. Le pedimos permiso a la persona.'); },
    'etiqueta-q': (el) => { const E = C.E, l = (E.etiquetas[el.dataset.id] = E.etiquetas[el.dataset.id] || []), t = el.dataset.t, i = l.indexOf(t); if (i >= 0) l.splice(i, 1); else l.push(t); el.setAttribute('aria-pressed', i < 0); C.guardar(); },
    'plantilla-q': (el) => { const i = C.capaArriba()?.querySelector('#msg-q') || document.getElementById('msg-q'); if (i) { i.value = el.dataset.m; C.ENTRADAS.mensaje(i); i.focus(); } },
    'escribir-q': () => (C.capaArriba()?.querySelector('#msg-q') || document.getElementById('msg-q'))?.focus(),
    'ver-cv': () => C.toast('En la maqueta no se abre el CV.', { icono: 'info' }),
    // El aviso le llega solo a quien no lo sabía: el mensaje cuenta a esas personas, no a todas las elegidas (RF-TAL-12).
    'lote-interesa': () => {
      const E = C.E, elegidas = E.elegidosQ.length, nuevas = E.elegidosQ.map(q).filter((p) => p.etapa === 'nuevo');
      nuevas.forEach((p) => { p.etapa = 'interesa'; });
      E.elegidosQ = []; eligiendo = false;
      C.render();
      if (!nuevas.length) C.toast(`${elegidas === 1 ? 'Ya sabía que le interesa.' : 'Ya sabían que le interesan.'} No enviamos nada nuevo.`, { icono: 'info' });
      else C.toast(nuevas.length === 1 ? 'Le avisamos a 1 persona que le interesa.' : `Les avisamos a ${nuevas.length} personas que le interesan.`);
    },
    'lote-no': () => dialogoNoSigue([...C.E.elegidosQ]),
    'lote-limpiar': () => { C.E.elegidosQ = []; eligiendo = false; C.render(); },
    'frase-cambio': (el) => {
      const b = C.E.borrador, f = el.dataset.f, c = el.dataset.c, re = new RegExp(f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
      // Se cambia en todo lo que la revisión mira: los campos escritos, los beneficios y las preguntas.
      ['puesto', 'turno', 'resumen', 'funciones'].forEach((k) => { b[k] = b[k].replace(re, c); const inp = document.getElementById('pb-' + k); if (inp) inp.value = b[k]; });
      const habia = b.beneficios.join('\n');
      b.beneficios = [...new Set(b.beneficios.map((r) => r.replace(re, c)))];
      b.preguntas = b.preguntas.map((r, i) => { const nueva = r.replace(re, c), inp = document.getElementById('pb-pq' + i); if (inp) inp.value = nueva; return nueva; });
      C.guardar();
      if (b.beneficios.join('\n') === habia) actualizarPublicar(); else C.render();
      C.toast('Cambiado.');
    },
    'ben-toggle': (el) => { const b = C.E.borrador, v = el.dataset.v, i = b.beneficios.indexOf(v); if (i >= 0) b.beneficios.splice(i, 1); else b.beneficios.push(v); el.setAttribute('aria-pressed', i < 0); actualizarPublicar(); C.guardar(); },
    // Del paso 1 no se pasa sin el puesto; lo demás se revisa al publicar, que vuelve al paso de lo que falta.
    'pub-usar-tareas': (el) => {
      ponerTareas(D.puestos.find((p) => p.nombre === el.dataset.p)); actualizarPublicar(); C.guardar();
      document.getElementById('pb-funciones').focus();
    },
    'pub-paso': (el) => {
      const b = C.E.borrador, n = +el.dataset.paso, puesto = document.getElementById('pb-puesto');
      if (n === 2 && !b.puesto.trim()) { puesto.setAttribute('aria-invalid', 'true'); puesto.focus(); return; }
      b.paso = n; C.guardar(); C.render(); window.scrollTo(0, 0); document.getElementById('pub-pregunta')?.focus({ preventScroll: true });
    },
    'ben-agregar': () => {
      const inp = document.getElementById('pb-ben-nuevo'), v = inp.value.trim(); if (!v) { inp.focus(); return; }
      const b = C.E.borrador; if (!b.beneficios.includes(v)) b.beneficios.push(v);
      C.guardar(); C.render(); document.getElementById('pb-ben-nuevo')?.focus();
    },
    'sede-nueva': () => panelSede(null),
    'ir-mis-avisos': () => { C.cerrarTodo(); C.ir('mis-avisos'); },
    'sede-editar': (el) => panelSede(C.sede(el.dataset.id)),
    'sede-quitar': (el) => {
      const s = C.sede(el.dataset.id), avisos = C.E.avisos.filter((a) => a.sede === s.id && sinVencer(a)), impide = [];
      if (C.sedes(s.negocio).length < 2) impide.push('Es su único local activo. Sume otro antes de quitar este.');
      if (avisos.length) impide.push(`Tiene ${avisos.length === 1 ? '1 aviso abierto' : `${avisos.length} avisos abiertos`} aquí: ${C.yLista(avisos.map((a) => a.puesto))}. ${avisos.length === 1 ? 'Ciérrelo o páselo' : 'Ciérrelos o páselos'} a otro local.`);
      citasEn(s).forEach((x) => impide.push(`${x.nombre} tiene una entrevista aquí: ${C.cita(x.cita)}. Espere a que pase o cancélela desde su ficha.`));
      if (impide.length) {
        C.abrirDialogo({ titulo: 'Todavía no puede quitar este local', cuerpo: `<ul class="lista-impide">${impide.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`, pie: '<button class="btn btn-3" data-accion="ir-mis-avisos">Ver mis avisos</button><button class="btn btn-2" data-accion="cerrar">Entendido</button>' });
        return;
      }
      s.estado = 'inactivo'; C.cerrarTodo(); C.guardar(); C.render();
      C.toast(`Quitamos ${s.nombre}.`, { accion: 'Deshacer', fn: () => { delete s.estado; C.guardar(); C.render(); } });
    },
    'sede-volver': (el) => {
      const s = C.sede(el.dataset.id), otro = C.sedes(s.negocio).find((x) => mismoNombre(x.nombre, s.nombre));
      if (otro) { C.abrirDialogo({ titulo: 'Ya tiene un local con ese nombre', cuerpo: `<p>Cambie primero el nombre de ${esc(otro.nombre)} y vuelva a activar este.</p>`, pie: '<button class="btn btn-2" data-accion="cerrar">Entendido</button>' }); return; }
      delete s.estado; C.guardar(); C.render(); C.toast(`Volvimos a activar ${s.nombre}.`);
    },
    'distrito-elegir': (el) => {
      const f = document.getElementById('form-sede'), d = D.distritos.find((x) => x.id === el.dataset.id), campo = f.querySelector('#sd-dist');
      campo.value = `${d.nombre}, ${d.provincia}`; f.elements.distritoId.value = d.id;
      limpiarCampo(campo); olvidarAntes(f);
      f.querySelector('#sd-dist-lista').innerHTML = '';
      actualizarSede();
    },
    'registro-distrito-elegir': (el) => {
      const campo = document.getElementById('rn-distrito'), d = D.distritos.find((x) => x.id === el.dataset.id);
      campo.value = `${d.nombre}, ${d.provincia}`; campo.dataset.id = d.id;
      limpiarCampo(campo); vistaDelRegistro(campo.form);
      document.getElementById('rn-distrito-lista').innerHTML = '';
      campo.focus();
    },
    'borrador-guardar': () => { C.guardar(); C.toast('Borrador guardado. Lo encuentra aquí mismo cuando vuelva.'); },
    'publicar-suelta': () => crearAviso(true),
    'llamar-gente': () => {
      const E = C.E, abiertos = misAvisos().filter((a) => !a.estado), gente = E.miGente.map((g, i) => ({ g, i })).filter((x) => x.g.grupo !== 'volver');
      C.abrirDialogo({
        titulo: 'Llamar a mi gente',
        cuerpo: `<div class="campo"><label for="lg-aviso">¿Para qué aviso?</label><select class="entrada" id="lg-aviso">${abiertos.map((a) => `<option value="${a.id}">${esc(a.puesto)}, ${esc(a.turno.toLowerCase())}</option>`).join('')}</select></div>
          <div class="campo"><span class="rotulo-campo">A quién</span>${gente.map((x) => `<label class="casilla"><input type="checkbox" checked data-i="${x.i}"><span>${esc(x.g.nombre)} <span class="chico suave">${x.g.grupo === 'reserva' ? 'en reserva' : 'trabajó con usted'}</span></span></label>`).join('')}</div>
          <div class="tarjeta lee"><span class="rotulo">Lo que reciben</span><p>«Hola. En ${esc(C.neg(D.negocioSesion).nombre)} buscamos gente y pensamos en usted. Si le interesa, postule con un toque en el enlace.»</p></div>`,
        pie: '<button class="btn btn-3" data-accion="cerrar">Cancelar</button><button class="btn btn-1" data-accion="llamar-si">Enviar mensaje</button>',
      });
    },
    'llamar-si': () => { const n = C.capaArriba().querySelectorAll('input[type=checkbox]:checked').length; C.cerrar(); C.toast(n ? `Mensaje enviado a ${n} ${n === 1 ? 'persona' : 'personas'}.` : 'No eligió a nadie. No se envió nada.', { icono: n ? 'checkCirculo' : 'info' }); },
    'escribir-gente': (el) => { const g = C.E.miGente[+el.dataset.i]; C.toast(`En la maqueta no se abre el chat con ${primero(g.nombre)}.`, { icono: 'info' }); },
    'valorar-persona': (el) => {
      const i = +el.dataset.i, g = C.E.miGente[i];
      C.abrirDialogo({
        titulo: `Valorar a ${g.nombre}`,
        cuerpo: `<p class="medio">Confirme lo que hacía bien. Aparece en su perfil con el nombre de su negocio y le ayuda a conseguir su próximo trabajo.</p>
          <div class="fichas">${D.confirmables.map((x) => `<button type="button" class="ficha-t" data-accion="ficha" aria-pressed="false">${esc(x)}</button>`).join('')}</div>
          <div class="campo"><span class="rotulo-campo">¿Volvería a llamarle? <span class="suave">Solo lo ve usted.</span></span>${C.pildoras('volveria', [{ v: 'si', t: 'Sí' }, { v: 'no', t: 'No' }, { v: 'ns', t: 'No sé' }], 'si', { leyenda: '¿Volvería a llamarle?' })}</div>
          <p class="chico suave">Se publica cuando las dos partes valoren, o en 14 días.</p>`,
        pie: `<button class="btn btn-3" data-accion="cerrar">Volver</button><button class="btn btn-1" data-accion="valorar-persona-si" data-i="${i}">Guardar valoración</button>`,
      });
    },
    'valorar-persona-si': (el) => { const g = C.E.miGente[+el.dataset.i]; g.grupo = 'gente'; g.d = 'Trabajó con usted. Usted ya lo valoró.'; g.acepto = 'Hasta junio de 2027'; C.cerrar(); C.render(); C.toast('Valoración guardada. Gracias.'); },
    'cambiar-plan': (el) => {
      const x = D.planes.find((p) => p.clave === el.dataset.plan);
      C.abrirDialogo({
        titulo: `Cambiar a ${x.nombre}`,
        cuerpo: `<p>${x.precio ? `${soles(x.precio)} al mes. Paga con Yape, tarjeta o depósito, y recibe su boleta por correo.` : 'Vuelve al plan sin costo desde el próximo mes. Sus avisos abiertos siguen igual.'}</p>
          <ul class="sellos"><li>${ic('check', 'ic-16')}${x.publicaciones} avisos al mes</li><li>${ic('check', 'ic-16')}${x.personas === 1 ? '1 persona' : `Hasta ${x.personas} personas`} en su equipo</li></ul>
          <div class="aviso-s info">${ic('info')}<span>En la maqueta no se cobra nada.</span></div>`,
        pie: `<button class="btn btn-3" data-accion="cerrar">Volver</button><button class="btn btn-1" data-accion="cambiar-plan-si" data-plan="${x.clave}">${x.precio ? `Pagar ${soles(x.precio)}` : 'Cambiar de plan'}</button>`,
      });
    },
    'cambiar-plan-si': (el) => {
      const E = C.E, x = D.planes.find((p) => p.clave === el.dataset.plan);
      E.plan = x.clave;
      if (x.precio) E.pagos.unshift({ dias: 0, que: `Plan ${x.nombre}, diciembre`, medio: 'Yape', monto: x.precio, estado: 'Pagado', comprobante: 'Boleta B001-00000044' });
      C.cerrar(); C.render(); C.toast(`Listo. Su plan ahora es ${x.nombre}.`);
    },
    'invitar-equipo': () => {
      const E = C.E, p = plan();
      if (E.equipo.length >= p.personas) {
        C.abrirDialogo({
          titulo: `Su plan permite ${p.personas === 1 ? '1 persona' : `${p.personas} personas`}`,
          cuerpo: `<p>Para que alguien más revise postulantes, cambie a ${D.planes.find((x) => x.personas > p.personas).nombre}: hasta ${D.planes.find((x) => x.personas > p.personas).personas} personas.</p>`,
          pie: '<button class="btn btn-3" data-accion="cerrar">Volver</button><a class="btn btn-1" href="#planes">Ver planes</a>',
        });
        return;
      }
      C.abrirPanel({
        titulo: 'Invitar a alguien',
        cuerpo: `<form id="form-eq" class="bloque" data-enviar="equipo">
          <div class="campo"><label for="eq-nombre">Nombre</label><input class="entrada" id="eq-nombre" name="nombre" autocomplete="off"></div>
          <div class="campo"><label for="eq-correo">Correo o celular</label><input class="entrada" id="eq-correo" name="correo" autocomplete="off"></div>
          <fieldset class="opciones"><legend class="rotulo-campo">Qué puede hacer</legend><label class="casilla"><input type="radio" name="papel" value="Revisa postulantes" checked><span>Revisar postulantes</span></label><label class="casilla"><input type="radio" name="papel" value="Publica y revisa"><span>Publicar avisos y revisar postulantes</span></label></fieldset>
        </form>`,
        pie: '<button class="btn btn-3" data-accion="cerrar">Cancelar</button><button class="btn btn-1" type="submit" form="form-eq">Enviar invitación</button>',
      });
    },
    'imprimir-cartel': () => { C.E.hecho.cartel = true; C.cerrar(); C.render(); C.toast('En la maqueta no se imprime. En el sistema se abre la ventana para imprimir.', { icono: 'info' }); },
  });
  // Tras un cambio en la ficha: si está en un panel, se vuelve a pintar el panel; la pantalla de atrás, siempre.
  function refrescar() {
    const top = C.capaArriba();
    if (top && top.classList.contains('panel-ficha')) {
      const p = q(C.E.selQ);
      top.querySelector('.panel__cuerpo').innerHTML = ficha(p, C.aviso('a1'));
      C.marcas(top);
    }
    C.render();
  }
  Object.assign(C.CAMBIOS, {
    ficha: () => verFicha(),
    'filtro-av': (el, e) => { grupo = e.target.value; C.primeraPagina(); C.render(); },
    'filtro-gente': (el, e) => { C.E.filtroGente = e.target.value; C.render(); },
    'elegir-q': (el) => { const E = C.E, id = el.dataset.id, i = E.elegidosQ.indexOf(id); if (el.checked && i < 0) E.elegidosQ.push(id); if (!el.checked && i >= 0) E.elegidosQ.splice(i, 1); C.render(); },
    // Elige las que están a la vista: nadie responde a una postulación que todavía no salió con «Ver más».
    'elegir-todos': (el) => { C.E.elegidosQ = el.checked ? [...document.querySelectorAll('#app [data-cambio="elegir-q"]')].map((x) => x.dataset.id) : []; C.render(); },
    'motivo-q': () => actualizarLee(),
    'motivo-cierre': (el, e) => {
      const c = C.capaArriba(), caja = c.querySelector('#cierre-lee'), a = C.aviso(caja.dataset.id), b = c.querySelector('#cierre-si');
      caja.innerHTML = lecturaCierre(a, e.target.value);
      b.dataset.motivo = e.target.value; b.textContent = botonCierre(a, e.target.value);
    },
    'borr-radio': (el, e) => { C.E.borrador[e.target.name] = e.target.value; actualizarPublicar(); C.guardar(); },
    'borr-select': (el) => { C.E.borrador[el.dataset.k] = el.value; actualizarPublicar(); C.guardar(); },
    'borr-check': (el) => { C.E.borrador[el.dataset.k] = el.checked; actualizarPublicar(); C.guardar(); },
    // RF-TAL-30: cada requisito va en un solo grupo, con un tope de indispensables; marcar quita «No pido».
    'borr-req': (el) => {
      const b = C.E.borrador, r = el.dataset.k, otros = b.requisitos.filter((x) => x.r !== r);
      if (el.value === 'indispensable' && otros.filter((x) => x.g === 'indispensable').length >= D.indispensablesPorAviso) {
        el.value = b.requisitos.find((x) => x.r === r)?.g || '';
        decirDeRequisitos(`Como máximo ${D.indispensablesPorAviso} indispensables. Pase uno a «Suma» o quítelo.`, true);
        return;
      }
      b.requisitos = el.value ? [...otros, { r, g: el.value }].sort((x, y) => D.requisitos.indexOf(C.requisito(x.r)) - D.requisitos.indexOf(C.requisito(y.r))) : otros;
      if (el.value) { b.noPide = false; const n = document.getElementById('pb-nopide'); n.checked = false; n.removeAttribute('aria-invalid'); }
      document.getElementById(`pb-fuera-${r}`).hidden = el.value !== 'indispensable';
      decirDeRequisitos('');
      actualizarPublicar(); C.guardar();
    },
    'borr-nopide': (el) => {
      const b = C.E.borrador, habia = el.checked && b.requisitos.length;
      b.noPide = el.checked; el.removeAttribute('aria-invalid');
      if (el.checked) { b.requisitos = []; document.getElementById('pb-reqs').innerHTML = filasDeRequisitos(b); }
      decirDeRequisitos(habia ? 'Desmarcamos lo que había marcado.' : '');
      actualizarPublicar(); C.guardar();
    },
    'borr-oficio': (el) => {
      const b = C.E.borrador; b.oficio = el.value; el.removeAttribute('aria-invalid');
      const delOficio = requisitosDe(b.oficio).map((x) => x.codigo), fuera = b.requisitos.filter((x) => !delOficio.includes(x.r));
      b.requisitos = b.requisitos.filter((x) => delOficio.includes(x.r));
      document.getElementById('pb-reqs').innerHTML = filasDeRequisitos(b);
      decirDeRequisitos(fuera.length ? `Desmarcamos lo que no es de este oficio: ${C.yLista(fuera.map((x) => C.requisito(x.r).nombre))}.` : '');
      actualizarPublicar(); C.guardar();
    },
    'pub-frecuente': (el, e) => elegirPuesto(D.puestos.find((p) => p.nombre === e.target.value)),
    'borr-experiencia': (el) => { C.E.borrador.experiencia = el.value === 'si'; actualizarPublicar(); C.guardar(); },
    'borr-sede': (el) => { C.E.borrador.sede = el.value; document.querySelector('#pub-donde .error-campo')?.remove(); document.getElementById('pub-sede').innerHTML = detalleSede(C.sede(el.value)); actualizarPublicar(); C.guardar(); },
    'sede-mapa': () => actualizarSede(),
    'cartel-tam': (el, e) => { document.getElementById('cartel').dataset.tam = e.target.value; },
  });
  Object.assign(C.ENTRADAS, {
    ficha: (el) => { limpiarCampo(el); verFicha(); },
    'campo-del-negocio': (el) => { limpiarCampo(el); if (el.form.matches('.registro-cap')) vistaDelRegistro(el.form); },
    'registro-distrito': (el) => {
      delete el.dataset.id;
      limpiarCampo(el); vistaDelRegistro(el.form);
      const letras = el.value.trim(), hallados = C.buscarDistritos(letras);
      el.form.querySelector('#rn-distrito-lista').innerHTML = !letras ? '' : hallados.length
        ? hallados.map((d) => `<button type="button" class="btn btn-3 btn-ancho" data-accion="registro-distrito-elegir" data-id="${d.id}">${esc(d.nombre)}, ${esc(d.provincia)}</button>`).join('')
        : '<p class="chico medio">No hallamos ese distrito. Pruebe con otra parte del nombre.</p>';
    },
    'sede-campo': (el) => { limpiarCampo(el); olvidarAntes(el.form); },
    'sede-distrito': (el) => {
      const f = el.form, lista = f.querySelector('#sd-dist-lista'), letras = el.value.trim();
      limpiarCampo(el); olvidarAntes(f);
      f.elements.distritoId.value = '';
      const hallados = C.buscarDistritos(letras);
      lista.innerHTML = !letras ? '' : hallados.length
        ? hallados.map((d) => `<button type="button" class="btn btn-3 btn-ancho" data-accion="distrito-elegir" data-id="${d.id}">${esc(d.nombre)}, ${esc(d.provincia)}</button>`).join('')
        : '<p class="chico medio">No hallamos ese distrito. Pruebe con otra parte del nombre.</p>';
    },
    borr: (el) => {
      C.E.borrador[el.dataset.k] = el.value; el.removeAttribute('aria-invalid'); actualizarPublicar(); C.guardar();
      const p = el.dataset.k === 'puesto' && D.puestos.find((x) => x.nombre === el.value);
      if (p) elegirPuesto(p);
    },
    'sede-mapa': () => actualizarSede(),
    'borr-pregunta': (el) => { C.E.borrador.preguntas[+el.dataset.i] = el.value; actualizarPublicar(); C.guardar(); },
    'nota-q': (el) => { C.E.notas[el.dataset.id] = el.value; C.guardar(); },
    calc: (el) => {
      const n = +el.value; C.E.calc = n;
      document.getElementById('calc-n').textContent = n;
      document.getElementById('calc-opciones').innerHTML = filasCalc(n);
      document.getElementById('planes-lista').innerHTML = tarjetasPlanes(n);
      C.guardar();
    },
  });
  Object.assign(C.ENVIOS, {
    // RF-TAL-32. Sumar o corregir un local. Cambiar la dirección o el distrito se dice antes de guardar.
    sede: (f) => {
      const E = C.E, el = f.elements, txt = el.ubicacion.value.trim(), punto = C.leerPunto(txt);
      const id = el.id.value, s = id && C.sede(id), campoDistrito = f.querySelector('#sd-dist');
      const elegido = D.distritos.find((x) => x.id === el.distritoId.value);
      const nombre = el.nombre.value.trim(), direccion = el.direccion.value.trim();
      [el.nombre, el.direccion, campoDistrito].forEach(limpiarCampo);
      const faltas = [];
      if (!nombre) faltas.push([el.nombre, 'Complete este dato.']);
      else if (C.sedes(D.negocioSesion).some((x) => x.id !== id && mismoNombre(x.nombre, nombre))) faltas.push([el.nombre, 'Ya tiene un local con ese nombre. Póngale otro.']);
      if (!direccion) faltas.push([el.direccion, 'Complete este dato.']);
      if (!elegido) faltas.push([campoDistrito, 'Elija su distrito de la lista.']);
      faltas.forEach(([campo, texto]) => marcarCampo(campo, texto));
      if (txt && f.dataset.punto !== 'ok') { el.ubicacion.setAttribute('aria-invalid', 'true'); faltas.push([el.ubicacion]); }
      if (faltas.length) { faltas[0][0].focus(); return; }
      const datos = { nombre, tipoLocal: el.tipoLocal.value, direccion, distrito: elegido.nombre, provincia: elegido.provincia, referencia: el.referencia.value.trim() };
      const radio = C.tipoLocal(datos.tipoLocal).radio, zona = punto ? C.sortearZona(punto, radio, zonaEnCurso) : null;
      if (!s) {
        const nuevo = { id: 's' + (E.sedes.length + 1) + Date.now().toString(36).slice(-3), negocio: D.negocioSesion, ...datos, punto, zona };
        // El negocio que quedó sin locales vuelve a tener uno: los de antes ya no cuentan (RF-TAL-32).
        if (E.sinLocales) { C.sedes(D.negocioSesion).forEach((x) => { x.estado = 'olvidado'; }); E.sinLocales = false; }
        E.sedes.push(nuevo);
        if (C.leer().ruta === 'publicar') E.borrador.sede = nuevo.id;
        C.cerrar(); C.guardar(); C.render(); C.toast(`Sumamos ${nombre}.`);
        return;
      }
      const otroDistrito = datos.distrito !== s.distrito || datos.provincia !== s.provincia;
      // Poner un punto donde no había también cuenta: si no, quitarlo y poner otro se saltaría el control.
      const otroPunto = !!punto && (!s.punto || C.metros(punto, s.punto) > D.ubicacion.metrosQueSeRevisan);
      if (otroDistrito || otroPunto || datos.direccion !== s.direccion) {
        const antes = f.querySelector('#sd-antes'), citas = citasEn(s);
        if (citas.length) {
          antes.innerHTML = `<div class="aviso-s error">${ic('alerta')}<span><b>Todavía no puede cambiar la dirección, el distrito ni el punto del mapa.</b> ${citas.map((x) => `${esc(x.nombre)} tiene una entrevista en este local: ${esc(C.cita(x.cita))}.`).join(' ')} Espere a que pase o cancélela desde su ficha; cancelarla cuenta como cualquier cancelación. El nombre sí lo puede cambiar.</span></div>`;
          antes.scrollIntoView({ block: 'nearest' });
          return;
        }
        if (f.dataset.confirma !== 'si') {
          const k = E.avisos.filter((a) => a.sede === s.id && sinVencer(a)).length, m = enCurso(s);
          const pierde = s.direccionRevisada ? ' Este local deja de estar revisado por Coddvisor: la primera entrevista aquí será por llamada o videollamada.' : '';
          antes.innerHTML = `<div class="aviso-s aviso">${ic('info')}<span><b>Antes de guardar.</b>${pierde} Este cambio se verá en ${k} ${k === 1 ? 'aviso abierto' : 'avisos abiertos'} y lo ${m === 1 ? 'verá 1 postulante' : `verán ${m} postulantes`} en curso.${k ? ' Vuelva a imprimir el cartel.' : ''}</span></div>`;
          f.dataset.confirma = 'si';
          document.querySelector('[form="form-sede"]').textContent = 'Sí, guardar el cambio';
          antes.scrollIntoView({ block: 'nearest' });
          return;
        }
        s.direccionRevisada = false;
        if (otroDistrito) s.antes = s.antes || { distrito: s.distrito, provincia: s.provincia };
      }
      Object.assign(s, datos, { punto, zona });
      if (s.antes && s.antes.distrito === s.distrito && s.antes.provincia === s.provincia) delete s.antes;
      C.cerrar(); C.guardar(); C.render(); C.toast('Local guardado.');
    },
    'msg-q': (f) => {
      const E = C.E, t = f.t.value.trim();
      if (!t) { C.errorDelMensaje(f, C.ESCRIBA_ALGO); return; }
      if (PEDIDOS(t).length) { C.errorDelMensaje(f, `Talento no deja pedir pagos a quien postula. Quite «${esc(PEDIDOS(t)[0])}» del mensaje.`); return; }
      (E.chatsQ[f.dataset.id] = E.chatsQ[f.dataset.id] || []).push({ de: 'yo', t, ahora: true });
      refrescar();
      const i = C.capaArriba()?.querySelector('#msg-q') || document.getElementById('msg-q'); i?.focus();
    },
    publicar: (f) => {
      const E = C.E, b = E.borrador, errores = [];
      // «Ir» en un campo hace lo del botón de su paso: solo el último publica.
      if ((b.paso || 1) < 3) { C.A['pub-paso']({ dataset: { paso: (b.paso || 1) + 1 } }); return; }
      document.getElementById('pub-error').innerHTML = '';
      const marcar = (id) => { const i = document.getElementById(id); i?.setAttribute('aria-invalid', 'true'); errores.push(i); };
      if (!b.puesto.trim()) marcar('pb-puesto');
      if (!b.oficio) marcar('pb-oficio');
      if (!b.requisitos.length && !b.noPide) { marcar('pb-nopide'); decirDeRequisitos('Marque al menos un requisito o toque «No pido nada en especial».', true); }
      const h = +b.horasSemana, d = +b.dias;
      const horasBien = Number.isInteger(h) && h >= 1, diasBien = Number.isInteger(d) && d >= 1 && d <= 7;
      if (!horasBien || (diasBien && !C.horasCaben(h, d))) marcar('pb-horasSemana');
      if (!diasBien) marcar('pb-dias');
      if (!b.min || !horasBien || !diasBien || parseFloat(b.min) < C.minimo(b.por, h, d, b.noche)) marcar('pb-min');
      if (!b.horario.trim()) marcar('pb-horario');
      if (!sedeElegida(b)) {
        marcar(`pb-sede-${C.sedes(D.negocioSesion)[0].id}`);
        if (!document.querySelector('#pub-donde .error-campo')) document.querySelector('#pub-donde .sedes-elegir').insertAdjacentHTML('afterend', `<p class="error-campo">${ic('alerta', 'ic-16')}Elija el local donde se trabajará.</p>`);
      }
      if (PEDIDOS(`${b.puesto} ${b.turno} ${b.extra} ${b.preguntas.join(' ')}`).length) marcar('pb-extra');
      if (errores.length) {
        // Se vuelve al paso de lo primero que falta, sin dibujar otra vez: lo marcado sigue marcado.
        const donde = document.getElementById('pb-puesto').closest('section').contains(errores[0]) ? 1 : 2;
        const primero = errores[0]?.id;
        volverAlPaso(donde);
        document.getElementById(primero)?.focus(); C.toast('Revise lo marcado en rojo antes de publicar.', { icono: 'alerta' }); return;
      }
      // R21: publicar pide al negocio haber aceptado sus términos.
      if (!C.pedirTerminos(f, 'publicar')) return;
      const corrige = b.corrige && C.aviso(b.corrige);
      if (corrige && corrige.estado === 'corrigiendo') { publicarCorreccion(corrige); return; }
      // R29 (RF-TAL-04): un RUC bien escrito que no está en la lista de la SUNAT. El enlace, solo si todavía lo puede corregir.
      if (E.ruc === D.ruc.noFigura) {
        const aviso = document.getElementById('pub-error');
        aviso.innerHTML = errorS(`No encontramos su RUC en la lista de la SUNAT. Revise que esté bien escrito.${C.sePuedeCorregir() ? '<br><a class="enlace" href="#corregir-ruc">Corregir mi RUC</a>' : ''}`);
        // En la computadora la columna va pegada y más alta que la ventana: su final solo se ve al final del formulario.
        f.scrollIntoView({ block: 'end' });
        aviso.scrollIntoView({ block: 'center' });
        return;
      }
      const p = plan();
      if (E.usadas >= p.publicaciones) {
        C.abrirDialogo({
          titulo: `Ya usó sus ${p.publicaciones} publicaciones de diciembre`,
          cuerpo: `<p>Puede pagar solo esta publicación (${soles(D.publicacionSuelta)}, dura 30 días) o cambiar de plan si publica seguido.</p><div class="aviso-s info">${ic('info')}<span>En la maqueta no se cobra nada.</span></div>`,
          pie: `<a class="btn btn-3" href="#planes">Ver planes</a><button class="btn btn-1" data-accion="publicar-suelta">Pagar ${soles(D.publicacionSuelta)} y publicar</button>`,
        });
        return;
      }
      crearAviso(false);
    },
    // RF-TAL-02 (R29). El error que se arregla cambiando el número va junto al campo, y el foco vuelve a él.
    'corregir-ruc': (f) => {
      const campo = f.elements.ruc, ruc = limpiarRuc(campo.value);
      const alCampo = (texto) => { marcarCampo(campo, texto); campo.focus(); };
      limpiarCampo(campo); f.querySelector('#ruc-error').innerHTML = '';
      if (!ruc) return alCampo('Complete este dato.');
      if (!navigator.onLine) { f.querySelector('#ruc-error').innerHTML = errorS('No hay internet y su RUC no se cambió. Vuelva a intentarlo cuando tenga señal.'); return; }
      if (!esRuc(ruc)) return alCampo(RUC_MAL_ESCRITO);
      if (deOtroNegocio(ruc)) return alCampo(RUC_DE_OTRO);
      C.E.ruc = ruc; C.ir('mi-negocio');
    },
    'abrir-negocio': (f) => {
      const E = C.E, campos = ['ruc', 'nombre', 'local', 'direccion', 'distrito'].map((k) => f.elements[k]);
      const caja = f.querySelector('#abrir-error'), decir = (texto) => { caja.innerHTML = errorS(texto); };
      campos.forEach(limpiarCampo); caja.innerHTML = '';
      const vacios = campos.filter((c) => !c.value.trim());
      vacios.forEach((c) => marcarCampo(c, 'Complete este dato.'));
      if (vacios.length) decir('Faltan datos. Complete los campos marcados.');
      const { distrito } = f.elements, sinElegir = distrito.value.trim() && !distrito.dataset.id;
      if (sinElegir) marcarCampo(distrito, 'Elija su distrito de la lista.');
      if (vacios.length || sinElegir) { (vacios[0] || distrito).focus(); return; }
      if (!navigator.onLine) return decir('No hay internet y su negocio no se registró. Sus datos siguen aquí: vuelva a intentarlo cuando tenga señal.');
      const ruc = limpiarRuc(f.elements.ruc.value);
      if (!esRuc(ruc)) { marcarCampo(f.elements.ruc, RUC_MAL_ESCRITO); f.elements.ruc.focus(); return; }
      if (E.negociosAbiertos >= D.negociosPorCuenta.tope) return decir('Ya registró los negocios que se permiten por cuenta. Si necesita otro, escríbanos a soporte.');
      if (deOtroNegocio(ruc)) return decir(RUC_DE_OTRO);
      E.negociosAbiertos += 1; recienRegistrado(ruc); C.ir('cuenta');
      C.toast('Negocio registrado. En la maqueta sigue viendo Panadería Trigo Dorado, sin avisos.');
    },
    'mi-negocio': (f) => {
      const E = C.E, id = f.dataset.negocio, n = C.neg(id), hoy = E.fichas[id], x = fichaEscrita(f), faltas = [];
      f.querySelectorAll('[aria-invalid]').forEach(limpiarCampo);
      if (!x.nombre) faltas.push([f.elements.nombre, 'Escriba el nombre de su negocio.']);
      if (x.desde && (x.desde.length !== 4 || +x.desde > new Date().getFullYear())) faltas.push([f.elements.desde, x.desde.length === 4 ? 'Ese año todavía no llega. Escriba el año en que empezó su negocio.' : 'Escriba el año con sus cuatro números, como 2014.']);
      if (/@|www\.|https?:|(\d[\s.-]?){7}/i.test(x.frase)) faltas.push([f.elements.frase, 'La frase no puede llevar un teléfono, un correo ni un enlace. Quien postula le escribe por Talento.']);
      if (faltas.length) { faltas.forEach(([c, t]) => marcarCampo(c, t)); faltas[0][0].focus(); return; }
      // Con el primer aviso ya aprobado, el nombre y la frase nuevos esperan. Los de una persona no se muestran: no esperan.
      const espera = !n.rucDePersonaNatural && !E.recien, nuevo = { nombre: x.nombre !== hoy.nombre ? x.nombre : '', frase: x.frase && x.frase !== hoy.frase ? x.frase : '' };
      Object.assign(hoy, { giro: x.giro, desde: x.desde, personas: x.personas, ...(espera ? (x.frase ? {} : { frase: '' }) : { nombre: x.nombre, frase: x.frase }) });
      if (!n.rucDePersonaNatural) { E.fichaEspera = espera && (nuevo.nombre || nuevo.frase) ? nuevo : null; E.fichaNo = null; }
      C.render(); C.toast(E.fichaEspera && espera ? 'Guardado. Lo nuevo espera al equipo de Coddvisor.' : 'Guardado. Ya se ve en sus avisos.');
    },
    equipo: (f) => {
      const fd = new FormData(f), nombre = fd.get('nombre').trim(), correo = fd.get('correo').trim();
      if (!nombre || !correo) { (f.querySelector(nombre ? '#eq-correo' : '#eq-nombre')).setAttribute('aria-invalid', 'true'); (f.querySelector(nombre ? '#eq-correo' : '#eq-nombre')).focus(); return; }
      C.E.equipo.push({ nombre, inicial: C.iniciales(nombre), correo, papel: fd.get('papel'), revisa: 'Invitación enviada', ultima: 'Aún no entra' });
      C.cerrar(); C.render(); C.toast(`Invitación enviada a ${nombre}.`);
    },
  });

  // ---------- Notas de cada pantalla ----------
  Object.assign(C.NOTAS, {
    panel: {
      mejora: ['Lo urgente arriba, en «Por resolver», con un botón por fila.', 'Las cifras en una franja con divisiones: se leen de un vistazo.'],
      nuevo: ['Arriba del saludo, la frase de producción para los negocios: «Encuentre talento cerca de su negocio».', 'Cuatro acciones rápidas; la principal, publicar, en ámbar.', '«De dónde llega su gente»: cuántas personas vieron, postularon y llegaron por el cartel de la puerta.'],
      decidir: ['¿Qué cifra mira primero la dueña: postulantes nuevos o tiempo de respuesta?'],
    },
    'mis-avisos': {
      mejora: ['Tabla con filas de 56 px: aviso, postulantes, vencimiento y estado.', 'RF-TAL-51: cuatro filtros con su número, Abiertos, Por vencer, Cerrados y Todos. Al entrar se ven los abiertos.', 'Un menú por fila con todo lo que se hace con un aviso.', 'RF-TAL-40: trae una página de avisos y «Ver más avisos» hasta el último, del más nuevo al más viejo. Antes se cortaba en 200 sin decirlo. La maqueta trae 3 por página para que se vea «Ver más» con 5 avisos; en producción es el tamaño de las demás listas.'],
      nuevo: ['Imprimir el cartel, copiar el enlace y duplicar.', 'Renovar con «Deshacer».', 'Cerrar pregunta por qué. Si ya terminó, avisa solo a quien sigue sin respuesta; si lo va a corregir, no avisa a nadie y lo publica sin gastar antes de su plazo. No se deshace.', 'Lo que no recibe postulaciones dice cuántas personas siguen esperando su respuesta.', 'El uso del plan arriba, como barra.', 'Pausado por el RUC: el aviso lo dice y ofrece «Publicar otra vez». Se ve en Pantallas, «Un aviso pausado por el RUC».'],
      decidir: ['¿Renovar gasta una publicación del plan? La maqueta dice que no.'],
    },
    postulantes: {
      mejora: ['La lista no muestra nombres ni datos: cada fila dice cuándo postuló, en qué va y si ya se abrió. Ninguna ficha se abre sola: abrir una usa una lectura del día, y la pantalla lo dice antes.', 'Tres decisiones por persona: No sigue, Le interesa e Invitar a entrevista.'],
      nuevo: ['Las postulaciones más recientes van primero. No hay otro orden, ni se cuentan los requisitos de nadie.', 'Responder no se deshace: le llega a la persona.', 'Vista en columnas por etapa.', '«Elegir varias» saca las casillas para responder a varias personas juntas. Solo elige las que están a la vista y todavía esperan una respuesta, y nadie sin abrir sale con su nombre.', '«Es suya»: la postulación que hizo quien mira antes de sumarse al negocio. La ve, pero la atiende otra persona de su equipo.', 'Trae una página y «Ver más postulaciones» hasta la última.', 'Si el aviso tiene más de una opción de pago, cada fila dice a cuál postuló.', 'Notas privadas y etiquetas.', '«Cuántas tenía abiertas»: dice qué tan enfocada está la persona.', 'El motivo de «No sigue» sale de una lista y se ve la frase exacta que leerá.', 'El chat frena cualquier pedido de pago.'],
      decidir: ['¿Las notas privadas las ve todo el equipo o solo quien las escribe?'],
    },
    publicar: {
      mejora: ['Tres pasos, uno por vez, como en producción: qué puesto busca; dónde, horario y pago; y revisar. El aviso se arma a la derecha mientras escribe.', 'El resumen, las tareas y los beneficios se escriben aquí y salen igual en el aviso.'],
      nuevo: ['Elegir el local donde se trabajará: con dos o más, ninguno viene marcado. Se puede sumar otro ahí mismo sin perder lo escrito.', 'El sueldo de referencia de la zona.', 'El mínimo legal se calcula solo, como en producción: por mes, por día y por hora; con 4 horas o más al día en promedio, también lo del mes; y de noche.', 'La revisión de frases que excluyen, con su cambio sugerido.', 'Freno a cualquier pedido de pago a quien postula.', 'Si se acabaron las publicaciones, ofrece pagar solo esa o cambiar de plan.', 'RF-TAL-04 (R29): con un RUC que no está en la lista de la SUNAT no se publica, y el mensaje lleva a corregirlo si todavía puede. Se ve en Pantallas, «Publicar con un RUC que no figura».'],
      decidir: ['Las frases que se frenan: las confirma un abogado antes de salir.'],
    },
    'mi-gente': {
      nuevo: ['Pantalla nueva: quienes ya trabajaron con usted y su reserva, con su permiso y hasta cuándo.', '«Llamar a mi gente»: un mensaje a todos antes de publicar.', 'Valorar confirma lo que la persona hacía bien; lo negativo no se publica.'],
      decidir: ['¿Cuánto dura el permiso de estar en la reserva? Hoy, seis meses.'],
    },
    'mi-negocio': {
      mejora: ['La ficha a la izquierda y, al lado, cómo se ve en el aviso: es la misma pieza, y cambia al escribir.', 'Salieron las fotos, los sellos, «Un día de trabajo» y la tarjeta de Coddvisor ERP: Talento todavía no los tiene (R46).'],
      nuevo: ['RF-TAL-54 (R46): a qué se dedica, el año y las personas se ven enseguida; el nombre y la frase nuevos los lee antes el equipo.', 'En Pantallas: con RUC de una persona, con un cambio en espera, con uno que no se aprobó y como lo ve el encargado.', 'RF-TAL-02 (R29): su RUC a la vista y, solo mientras no envió ningún aviso, el enlace «Corregir mi RUC».'],
      decidir: ['¿Las entrevistas en el local muestran algo más de la ficha?'],
    },
    'corregir-ruc': {
      nuevo: ['RF-TAL-02 (R29): un solo campo, con el error junto a él. Quien ya envió un aviso no llega aquí: vuelve a su cuenta.', `Para probar: <b>${D.ruc.noFigura.slice(0, 10)}8</b> está mal escrito, <b>${C.neg('pancho').numeroRuc}</b> ya es de otro negocio y <b>${C.neg(D.negocioSesion).numeroRuc}</b> es el correcto. Entiende espacios y guiones.`],
    },
    'abrir-negocio': {
      nuevo: ['Dos grupos, «Su empresa» y «Su primer local», y al lado cómo lo verá quien busca trabajo, que cambia al escribir (R36).', 'RF-TAL-02 (R29): el RUC se revisa al registrar y su error sale junto al campo; el nombre es el que conoce la gente, porque la razón social la trae la SUNAT.', `Una cuenta registra hasta ${D.negociosPorCuenta.tope} negocios. Se ve en Pantallas, «Registrar con el tope de negocios», con un RUC bien escrito, como <b>${C.neg(D.negocioSesion).numeroRuc}</b>.`],
    },
    locales: {
      mejora: ['Antes, el segundo local estaba escondido y ninguno se podía corregir ni quitar.'],
      nuevo: ['Sumar, corregir, quitar y volver a activar. Lo quitado se sigue viendo.', 'El distrito se elige de la lista, con su provincia; entiende «gamarra», «sjl» o «surco».', 'Cambiar la dirección dice antes lo que trae; con una entrevista en el local, no se puede.', 'Quitar dice todo lo que lo impide.'],
      decidir: ['¿Las entrevistas por llamada dejan corregir y quitar? La maqueta dice que sí.', '¿Se quedan el mapa, el tipo de local y la referencia? R20 no los construye.', '¿Quién revisa las direcciones de los locales nuevos y cuándo? Va en la ronda siguiente.'],
    },
    planes: {
      mejora: ['Los planes, los precios y la calculadora de hoy, con la estética del sitio.', 'Su plan y su uso del mes arriba, con barra.'],
      nuevo: ['La tarjeta oscura sigue a la calculadora: marca el plan que le conviene con sus avisos, no «el más elegido».', '«¿Solo necesita uno más?» y la tarjeta de Coddvisor ERP, lado a lado.', 'Mis pagos con su comprobante, y el libro de reclamaciones junto a «Cómo se cobra».'],
      decidir: ['¿El cambio de plan vale desde hoy o desde el próximo mes?'],
    },
    equipo: {
      mejora: ['Tabla con qué puede hacer cada persona y su última vez.'],
      nuevo: ['El límite del plan se explica antes de invitar.'],
      decidir: ['¿Hace falta un papel que solo vea postulantes, sin publicar?'],
    },
  });
})();

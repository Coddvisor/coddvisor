/* Talento, maqueta del rediseño: las pantallas de quien busca trabajo (y de la visita).
   Avisos con su detalle al lado, el aviso en seis bloques, postular en un panel, el camino de cinco hitos,
   Mi camino, Guardados, Mi perfil, Mi cuenta, la página pública del negocio y Entrar. */
(() => {
  'use strict';
  const D = window.D;
  const { esc, ic, soles } = C;
  // La postulación que cuenta para un aviso. La que se cerró sin respuesta porque el aviso terminó no cuenta: si el
  // aviso se publica otra vez, puede postular de nuevo (RF-TAL-08). A quien el negocio ya respondió, no.
  const suPostulacion = (aid) => C.E.postulaciones.find((x) => x.aviso === aid && !['cerro', 'vencio'].includes(C.lectura(x)));
  const abierto = (a) => !a.estado && a.vence >= 0;

  // ---------- Dibujos del local: planos, en los colores de marca ----------
  C.dibujo = (texto) => {
    const t = C.norm(texto);
    const f = (c) => `style="fill:var(--${c})"`;
    let d;
    if (t.includes('horno') || t.includes('cocina')) {
      d = `<path d="M40 120V62a60 50 0 0 1 120 0v58z" ${f('azul-real')}/><path d="M62 120V72a38 32 0 0 1 76 0v48z" ${f('cobalto')}/><path d="M78 120c0-14 10-16 10-28 8 8 6 14 10 20 4-8 8-10 8-18 8 10 14 18 14 26z" ${f('ambar')}/><rect x="24" y="112" width="152" height="8" ${f('celeste-oscuro')}/>`;
    } else if (t.includes('mesa') || t.includes('salon')) {
      d = `<rect x="18" y="72" width="164" height="10" rx="3" ${f('celeste-oscuro')}/><rect x="30" y="82" width="8" height="38" ${f('azul-real')}/><rect x="162" y="82" width="8" height="38" ${f('azul-real')}/>${[40, 70, 100, 130, 160].map((x, i) => `<ellipse cx="${x}" cy="${62 - (i % 2) * 2}" rx="13" ry="10" ${f('ambar-claro')}/>`).join('')}`;
    } else if (t.includes('caja')) {
      d = `<rect x="58" y="58" width="84" height="44" rx="6" ${f('azul-real')}/><rect x="70" y="32" width="60" height="30" rx="4" ${f('celeste')}/><rect x="78" y="40" width="44" height="14" rx="2" ${f('cobalto')}/><rect x="40" y="102" width="120" height="18" ${f('celeste-oscuro')}/>${[0, 1, 2].map((i) => `<rect x="${72 + i * 20}" y="70" width="14" height="8" rx="2" ${f('ambar')}/>`).join('')}`;
    } else {
      d = [30, 62, 94].map((y) => `<rect x="20" y="${y + 18}" width="160" height="5" ${f('celeste-oscuro')}/>` + [0, 1, 2, 3, 4].map((i) => `<rect x="${30 + i * 30}" y="${y}" width="20" height="18" rx="${t.includes('mostrador') ? 9 : 2}" ${f(i % 2 ? 'ambar' : 'ambar-claro')}/>`).join('')).join('');
    }
    return `<svg class="dibujo" viewBox="0 0 200 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="200" height="120" ${f('cobalto')}/>${d}</svg>`;
  };
  C.fotos = (n) => `<div class="fotos">${n.fotos.slice(0, 3).map((x) => `<div class="foto">${C.dibujo(x)}<span>${esc(x)}</span></div>`).join('')}</div>`;

  // ---------- La lista pública: se busca por oficio y por distrito (RF-TAL-40) ----------
  // Son los dos únicos filtros de R31, y los dos se eligen de su lista: el oficio, del catálogo de Talento (los nueve
  // del CV y «Otro oficio»); el distrito, de la lista oficial (RF-TAL-32). Nunca se escriben a mano. El texto libre, «Toda
  // Lima», «Cerca de mi casa», los atajos, «Más filtros» y «Ordenar por» salieron de la pantalla: la especificación los deja
  // fuera, y la fundadora no debe aprobar lo que no se hará. Las distancias y los distritos cercanos de la maqueta son de
  // Lima: un nombre repetido en otra provincia no vale.
  const kmDe = (s) => (s.provincia === 'Lima' ? D.kmDesdeCasa[s.distrito] ?? null : null);
  const estaCerca = (a, cerca) => C.lugar(a).provincia === 'Lima' && cerca.includes(C.lugar(a).distrito);
  const oficios = () => [...D.cv.oficios, { v: 'otro', t: 'Otro oficio' }];
  const oficioDe = (v) => oficios().find((o) => o.v === v);
  const distritoDe = (id) => D.distritos.find((d) => d.id === id);
  // El distrito de la lista al que pertenece el local de un aviso. Un local sin distrito de la lista sale sin filtro y
  // no sale al filtrar por distrito.
  const distritoDelAviso = (a) => { const s = C.lugar(a); return D.distritos.find((d) => d.nombre === s.distrito && d.provincia === s.provincia)?.id ?? null; };
  // La lista, del más nuevo al más viejo. Un código que no es de la lista no trae ningún aviso: quien lo suelta es la pantalla.
  function filtrar(f = {}) {
    let l = C.E.avisos.filter((a) => !a.estado);
    if (f.oficio) l = l.filter((a) => a.oficio === f.oficio);
    if (f.distrito) l = l.filter((a) => distritoDelAviso(a) === f.distrito);
    return l.sort((a, b) => a.hace - b.hace);
  }
  C.filtrar = filtrar;
  // El filtro vive en la dirección de la página, como en producción (?oficio=…&distrito=…): quien la comparte por WhatsApp
  // manda la lista ya filtrada y «Atrás» vuelve a ella. Aquí: #avisos-oficio=cocina&distrito=comas.
  const leerFiltro = (param) => { const p = new URLSearchParams(param); return { oficio: p.get('oficio') || '', distrito: p.get('distrito') || '' }; };
  const direccionDe = (f) => { const p = new URLSearchParams(); if (f.oficio) p.set('oficio', f.oficio); if (f.distrito) p.set('distrito', f.distrito); const q = p.toString(); return q ? `avisos-${q}` : 'avisos'; };
  // Lo que la dirección de ahora pide, ya sin lo que no existe: de ahí parte cada cambio del filtro.
  const filtroActual = () => {
    const { ruta, param } = C.leer(), f = leerFiltro(ruta === 'avisos' ? param : '');
    return { oficio: oficioDe(f.oficio) ? f.oficio : '', distrito: distritoDe(f.distrito) ? f.distrito : '' };
  };
  const nombreDistrito = (d) => C.donde({ distrito: d.nombre, provincia: d.provincia });
  // Qué enfocar al volver a dibujar la lista: el filtro la dibuja de nuevo y el foco no se pierde.
  let enfocar = '';

  // ---------- La tarjeta de un aviso ----------
  // No dice qué negocio está detrás, y la búsqueda tampoco lo delata: su nombre y su insignia salen al
  // abrir el aviso (RF-TAL-07).
  C.tarjetaAviso = (a, { sel = false } = {}) => {
    const E = C.E, n = C.neg(a.negocio), p = C.pagoCorto(a);
    const post = E.rol === 'persona' && suPostulacion(a.id);
    const guardado = E.guardados.includes(a.id);
    const senal = [];
    if (a.sinExperiencia) senal.push(`<span class="etiqueta ok">${ic('check')}Sin experiencia</span>`);
    if (a.noche) senal.push(`<span class="etiqueta">${ic('luna')}De noche</span>`);
    if (a.vence <= 5) senal.push(`<span class="etiqueta aviso">${ic('reloj')}${C.vence(a.vence)}</span>`);
    if (post) senal.push(`<span class="etiqueta marca">${ic('enviar')}Ya postuló</span>`);
    const meta = a.turno === a.jornada ? esc(a.turno) : `${esc(a.turno)}, ${esc(a.jornada.toLowerCase())}`;
    return `<article class="av"${sel ? ' aria-current="true"' : ''}>
      <div class="av__pago"><b class="cifra">${p.monto}</b><span>${p.por.replace(/ (?=\S+$)/, '&nbsp;')}</span></div>
      <h3 class="av__puesto"><a href="#aviso-${a.id}" data-accion="sel" data-id="${a.id}">${esc(a.puesto)}</a></h3>
      ${a.resumen ? `<p class="av__resumen">${esc(a.resumen)}</p>` : ''}
      ${n.responde ? `<p class="av__neg"><span class="sello-mini">${ic('rayo', 'ic-16')}Responde en ${n.responde.dias} días</span></p>` : ''}
      <p class="av__meta"><span>${esc(C.donde(C.lugar(a)))}. ${meta}</span><span>${C.hace(a.hace)}</span></p>
      ${senal.length ? `<div class="av__senal">${senal.join('')}</div>` : ''}
      ${E.rol === 'negocio' ? '' : `<div class="av__acc"><button class="btn-ico" data-accion="guardar" data-id="${a.id}" aria-pressed="${guardado}" aria-label="${guardado ? 'Quitar de guardados' : 'Guardar el aviso'}">${ic('corazon')}</button></div>`}
    </article>`;
  };

  // ---------- La tarjeta de la lista de trabajos ----------
  // Lo que se paga, forma por forma. Un aviso sin `opciones` tiene una sola: la de siempre.
  const opcionesDe = (a) => a.opciones || [{ ...a.pago, horasSemana: a.horasSemana, dias: a.dias, personas: a.personas }];
  const cifra = (n) => `<b class="cifra">${Math.trunc(n).toLocaleString('en-US')}</b><small>.${(n % 1).toFixed(2).slice(2)}</small>`;
  // Cada cuánto se paga va siempre en el renglón de su importe: si uno que va de uno a otro no entra, se parte antes del segundo.
  const monto = (o) => `<span class="op__monto"><span class="nw"><small>S/</small> ${cifra(o.min)}${o.max ? ` <small>a</small></span> <span class="nw">${cifra(o.max)}` : ''} <small>${C.POR[o.por]}</small></span></span>`;
  // El renglón se parte entre las horas, los días y las personas, nunca por la mitad de uno.
  const detalleDe = (o) => `${o.horasSemana ? `${C.jornada(o.horasSemana, o.dias).replace(/, (.+)$/, ', <span class="nw">$1,</span>')} ` : ''}<span class="nw">para ${o.personas === 1 ? '1 persona' : `${o.personas} personas`}</span>`;
  const opsDe = (lista) => `<ul class="ops">${lista.map((o) => `<li class="op">${monto(o)}<span class="op__detalle">${detalleDe(o)}</span></li>`).join('')}</ul>`;
  const publicado = (a) => C.frase(-a.hace, { hoy: 'Publicado hoy', ayer: 'Publicado ayer', otro: (f) => `Publicado el ${f}` });
  // Como C.tarjetaAviso, no dice qué negocio está detrás (RF-TAL-07). Las opciones que no entran se cuentan.
  C.tarjetaTrabajo = (a) => {
    const E = C.E, post = E.rol === 'persona' && suPostulacion(a.id), guardado = E.guardados.includes(a.id);
    const ops = opcionesDe(a), demas = ops.length - D.opcionesALaVista, responde = C.neg(a.negocio).responde;
    const senal = [];
    if (a.sinExperiencia) senal.push(`<span class="etiqueta ok">${ic('check')}Sin experiencia</span>`);
    if (a.noche) senal.push(`<span class="etiqueta">${ic('luna')}De noche</span>`);
    if (a.vence <= 5) senal.push(`<span class="etiqueta aviso">${ic('reloj')}${C.vence(a.vence)}</span>`);
    if (post) senal.push(`<span class="etiqueta marca">${ic('enviar')}Ya postuló</span>`);
    if (responde) senal.push(`<span class="av-cap__responde">${ic('rayo', 'ic-16')}Responde en ${responde.dias} días</span>`);
    return `<article class="av av-cap">
      <div class="av-cap__cab"><h3 class="av__puesto"><a href="#aviso-${a.id}" data-id="${a.id}">${esc(a.puesto)}</a></h3>
        <p class="av-cap__donde"><span>${ic('pin', 'ic-16')}<b>${esc(C.donde(C.lugar(a)))}</b></span><span>${esc(oficioDe(a.oficio)?.t || a.area)}</span></p>
        ${E.rol === 'persona' ? `<div class="av__acc"><button class="btn-ico" data-accion="guardar" data-id="${a.id}" aria-pressed="${guardado}" aria-label="${guardado ? 'Quitar de guardados' : 'Guardar el aviso'}">${ic('corazon')}</button></div>` : ''}</div>
      ${opsDe(ops.slice(0, D.opcionesALaVista))}
      ${demas > 0 ? `<p class="av-cap__mas">${demas === 1 ? 'y 1 opción más' : `y ${demas} opciones más`}</p>` : ''}
      ${senal.length ? `<div class="av__senal">${senal.join('')}</div>` : ''}
      <p class="av-cap__pie"><span>${publicado(a)}</span><span class="av-cap__ver" aria-hidden="true">Ver el aviso${ic('der', 'ic-16')}</span></p>
    </article>`;
  };

  // ---------- El aviso en seis bloques ----------
  const bloque = (icono, titulo, cuerpo) => `<section class="bl">${ic(icono)}<div><h3>${titulo}</h3>${cuerpo}</div></section>`;
  function llevaACasa(a) {
    const p = a.pago, h = a.horasSemana || 48, d = a.dias || 6, alDia = h / d;
    let t;
    if (p.subvencion) t = `<p>${soles(p.min)} de subvención al mes. La subvención de prácticas no tiene descuento de pensión.</p>`;
    else if (p.por === 'mes') { const d = p.min * D.pension; t = `<p>Si gana ${soles(p.min)}, se descuentan ${soles(d)} para su pensión en la ONP (13 %). <b>Recibe unos ${soles(p.min - d)} al mes.</b> Con una AFP, el descuento es parecido.</p>`; }
    else if (p.por === 'dia') t = `<p>${Number.isInteger(alDia) ? `${soles(p.min)} por un día de ${alDia} horas: ${soles(p.min / alDia)} por hora.` : `${soles(p.min)} por día, con ${C.jornada(h, d)}.`} Pregunte en la entrevista cómo se paga su aporte a la pensión.</p>`;
    else t = `<p>${soles(p.min)} por hora.</p>`;
    if (a.noche) t += '<p class="chico medio">Incluye el 35 % adicional que la ley pide para el trabajo de noche.</p>';
    if (a.beneficios.length) t += `<div class="etiquetas">${a.beneficios.map((x) => `<span class="etiqueta">${ic('check')}${esc(x)}</span>`).join('')}</div>`;
    return t;
  }
  function trato(n) {
    const sellos = Object.entries(n.sellos).map(([k, v]) => {
      const s = D.sellos[k];
      return `<li>${ic(s.icono, 'ic-16')}<span><b>${s.nombre}.</b> ${esc(s.base.replace(/\{(\w+)\}/g, (_, x) => v[x]))}.</span></li>`;
    });
    return `${n.ruc ? C.estado('ok', 'escudo', 'RUC verificado con SUNAT') : C.estado('neutro', 'escudo', 'Aún sin RUC verificado')}
      ${sellos.length ? `<ul class="sellos">${sellos.join('')}</ul>` : '<p class="chico medio">Todavía no tiene sellos. Los sellos salen de lo que confirman las personas que trabajaron aquí.</p>'}
      ${C.discreto('tienda', n.rucDePersonaNatural ? 'Ver la página del negocio' : `Ver la página de ${esc(n.corto)}`, { href: `#negocio-${n.id}` })}`;
  }
  // RF-TAL-30: lo que pide el aviso, en sus tres grupos, sin cruzarlo con la persona (RF-TAL-21). «No pido nada
  // en especial» se dice; lo publicado antes, sin respuesta, no dice nada.
  function requisitos(a) {
    if (a.noPide) return '<p class="medio">No pide requisitos en especial.</p>';
    return D.gruposDeRequisito.map((g) => {
      const suyos = a.requisitos.filter((x) => x.g === g.clave);
      return suyos.length ? `<div class="req-grupo"><h4>${g.texto}</h4><ul class="req-lista">${suyos.map((x) => `<li>${esc(C.requisito(x.r).nombre)}</li>`).join('')}</ul></div>` : '';
    }).join('');
  }
  function zona(a) {
    const s = C.lugar(a), persona = C.E.rol === 'persona', k = kmDe(s), radio = C.tipoLocal(s.tipoLocal).radio;
    const cerca = `${esc(C.donde(s))}${persona && k != null ? `, a unos ${k} km de su casa en ${esc(C.E.persona.distrito)}` : ''}.`;
    if (!s.punto) return `<p class="chico medio">${cerca} La dirección exacta se ve cuando usted acepta una entrevista en el local.</p>`;
    return `<div class="zona-caja">${C.mapaZona({ radio, etiqueta: `Zona aproximada del local, en ${s.distrito}, de ${radio} metros a la redonda` })}
      <div class="bloque" style="gap:8px"><p><b>${cerca}</b></p><p class="chico medio">El local queda dentro del círculo de ${radio} m, no necesariamente en el centro. Así usted ve si le queda cerca sin que se publique la puerta del negocio. La dirección exacta se ve cuando usted acepta una entrevista en el local.</p>
        <div><a class="btn btn-3 btn-chico" href="${C.enlaceZona(s)}" target="_blank" rel="noopener">${ic('pin')}Ver la zona en Google Maps</a></div></div></div>`;
  }
  // RF-TAL-04 (R29): debajo del nombre que escribió el negocio, la razón social que da la SUNAT. Solo la de una empresa: del RUC
  // de una persona natural no se dice nada.
  const razonSocial = (n, clase) => (n.ruc && n.razonSocial ? `<p class="${clase}">Razón social en la SUNAT: ${esc(n.razonSocial)}</p>` : '');
  // El aviso abierto: la portada con el puesto y el negocio, los datos a la izquierda y las opciones de pago a la
  // derecha, con «Postular» siempre a la vista. Lo demás que el aviso cuenta sigue debajo.
  C.detalle = (a) => {
    const E = C.E, n = C.neg(a.negocio), rol = E.rol;
    const post = rol === 'persona' ? suPostulacion(a.id) : null;
    const guardado = E.guardados.includes(a.id), suyo = rol === 'negocio' && a.negocio === D.negocioSesion;
    const escalera = a.escalera
      ? `<div class="escalera"><span>${esc(a.puesto)}</span><i></i><b>${esc(a.escalera.a)}, ${soles(a.escalera.sueldo)}</b></div><p class="chico medio">${a.escalera.casos} personas de este negocio lo lograron, en ${a.escalera.meses} meses en promedio.</p>`
      : '<p class="chico medio">Este negocio todavía no tiene ascensos registrados en Talento.</p>';
    const responde = n.responde
      ? `<p>Responde al ${n.responde.pct} % de las postulaciones, en ${n.responde.dias} días en promedio.</p><p class="chico medio">Si en ${D.plazoRespuesta} días no le responde, la postulación se cierra sola y le avisamos.</p>`
      : `<p>Es nuevo en Talento y aún no tiene promedio.</p><p class="chico medio">Igual tiene ${D.plazoRespuesta} días para responderle. Si no lo hace, la postulación se cierra sola y le avisamos.</p>`;
    // Guardar y compartir acompañan, como reportar: van juntos y discretos. «Postular» queda solo en su panel.
    const discretos = `${rol === 'negocio' || !abierto(a) ? '' : `${C.discreto('corazon', guardado ? 'Guardado' : 'Guardar', { accion: 'guardar', datos: `data-id="${a.id}"`, clase: guardado ? 'lleno' : '' })}${C.discreto('compartir', 'Compartir', { accion: 'compartir', datos: `data-id="${a.id}"` })}`}${suyo ? '' : C.discreto('bandera', 'Reportar este aviso', { accion: 'reportar-aviso' })}`;
    let accion;
    if (rol === 'negocio') accion = suyo ? `<p class="chico medio">Así ven su aviso quienes buscan trabajo.</p><a class="btn btn-2 btn-ancho" href="#postulantes-${a.id}">Ver a quienes postulan</a>` : '<p class="chico medio">Este aviso es de otro negocio.</p>';
    else if (!abierto(a)) {
      const mia = E.postulaciones.find((x) => x.aviso === a.id);
      accion = `<p class="chico medio">${a.estado === 'corrigiendo' ? 'El negocio está corrigiendo este aviso. Vuelve a recibir postulaciones cuando lo publique.' : 'Este aviso ya no recibe postulaciones.'}</p>${mia ? `<a class="btn btn-2 btn-ancho" href="#postulacion-${mia.id}">Ver mi postulación</a>` : ''}`;
    } else accion = `${post ? `<p>${C.estado('marca', 'enviar', 'Ya postuló a este aviso')}</p>` : ''}
      ${post ? `<a class="btn btn-2 btn-ancho" href="#postulacion-${post.id}">Ver mi postulación</a>` : `<button class="btn btn-1 btn-ancho" data-accion="postular" data-id="${a.id}">Postular</button>`}`;
    const nota = (icono, texto) => `<p class="nota-ico chico medio">${ic(icono, 'ic-16')}<span>${texto}</span></p>`;
    const notas = rol !== 'negocio' && abierto(a) && !post ? `<div class="det__notas">${nota('checkCirculo', 'Postular no le cuesta nada.')}
      ${nota('reloj', C.frase(a.vence, { hoy: 'Puede postular hasta hoy.', otro: (f) => `Puede postular hasta el ${f}.` }))}
      ${nota('candado', 'Antes de enviar, usted acepta lo que el negocio verá.')}</div>` : '';
    const dato = (icono, texto, clase = '') => `<span class="${clase}">${ic(icono, 'ic-16')}${texto}</span>`;
    return `<div class="det">
      ${C.portada(`<h1>${esc(a.puesto)}</h1><p class="bajada">${esc(C.nombreDe(n))}</p>${razonSocial(n, 'chico medio')}`, { volver: suyo ? ['mis-avisos', 'Volver a Mis avisos'] : ['avisos', 'Volver a los trabajos'] })}
      <div class="pagina det-cap">
        <div class="det-cap__izq">
          <p class="det__datos">${n.ruc ? dato('escudo', 'RUC activo y habido', 'ok') : ''}${dato('pin', esc(C.donde(C.lugar(a))))}${dato('calendario', publicado(a))}</p>
          <div class="det__exp">${ic('libro', 'ic-24')}<p><small>Experiencia</small><b>${a.sinExperiencia ? 'No la piden. Aquí le enseñan.' : 'Sí, la piden.'}</b></p></div>
          <div class="bloques det__hara"><h2>Qué hará</h2><ul class="tareas">${a.funciones.map((x) => `<li>${ic('check', 'ic-16')}<span>${esc(x)}</span></li>`).join('')}</ul><p class="medio">${esc(a.turno)}. ${esc(a.horario)}. ${esc(a.modalidad)}, en ${esc(C.donde(C.lugar(a)))}.</p></div>
          <dl class="det__oficio"><dt>Oficio</dt><dd>${esc(oficioDe(a.oficio)?.t || a.area)}</dd></dl>
          ${discretos ? `<div class="det__discretos">${discretos}</div>` : ''}
          <div class="det__mas">
            <div class="det__cab">
              <a class="neg-mini" href="#negocio-${n.id}"><span class="avatar avatar-40">${C.marcaDe(n)}</span><span><b>${esc(C.nombreDe(n))}</b><small>${esc(n.rubro)}, ${esc(C.donde(C.lugar(a)))}${n.ruc ? ', RUC verificado' : ''}</small></span></a>
              ${a.resumen ? `<p class="det__resumen">${esc(a.resumen)}</p>` : ''}
            </div>
            ${C.fotos(n)}
            <div class="bloques">
              ${bloque('moneda', 'Lo que se lleva a casa', llevaACasa(a))}
              ${requisitos(a) ? bloque('checkCirculo', 'Qué le piden', requisitos(a)) : ''}
              ${bloque('rayo', 'Cuándo le responden', responde)}
              ${bloque('subir', 'Su próximo paso aquí', escalera)}
              ${bloque('escudo', 'Cómo trata a su gente', trato(n))}
            </div>
            <section class="bloque"><h3>Dónde queda</h3>${zona(a)}</section>
          </div>
        </div>
        <aside class="det-cap__der">
          <section class="det__opciones" aria-labelledby="op-t"><h2 id="op-t">Opciones de sueldo</h2><p class="chico medio">${opcionesDe(a).length > D.opcionesALaVista ? `Son ${opcionesDe(a).length} opciones. ` : ''}${opcionesDe(a).length > 1 ? 'Usted elige la opción al postular.' : 'Esto es lo que paga el puesto.'}</p>
            <div class="det__ops"${opcionesDe(a).length > D.opcionesALaVista ? ' tabindex="0" role="group" aria-label="Todas las opciones de sueldo"' : ''}>${opsDe(opcionesDe(a))}</div></section>
          <div class="pie-det">${accion}</div>
          ${notas}
        </aside>
      </div>
    </div>`;
  };

  // ---------- Avisos ----------
  C.V.avisos = (param) => {
    const E = C.E, persona = E.rol === 'persona';
    // Lo que trae la dirección. Un oficio o un distrito que no es de la lista (una dirección vieja o mal copiada) no rompe la
    // página: se muestra la lista sin él, se dice, y la dirección se limpia al terminar de dibujar.
    const bruto = leerFiltro(param);
    const f = { oficio: oficioDe(bruto.oficio) ? bruto.oficio : '', distrito: distritoDe(bruto.distrito) ? bruto.distrito : '' };
    const sueltos = [bruto.oficio && !f.oficio ? 'oficio' : '', bruto.distrito && !f.distrito ? 'distrito' : ''].filter(Boolean);
    const l = filtrar(f);
    const oficio = f.oficio ? oficioDe(f.oficio) : null, distrito = f.distrito ? distritoDe(f.distrito) : null;
    const dondeT = distrito ? nombreDistrito(distrito) : '';
    // El título dice la verdad y confirma el filtro; el resultado dice con cuál está. No dice cuántos hay en total:
    // contarlos costaría una lectura más en cada búsqueda.
    const tituloLista = distrito ? `Trabajos en ${dondeT}` : 'Trabajos publicados';
    const resultado = oficio || distrito ? `${oficio ? oficio.t : 'Todos los oficios'}${distrito ? ` en ${dondeT}` : ''}` : '';
    const cerca = D.distritosCerca[E.persona.distrito] || [];
    const nuevosCerca = E.avisos.filter((a) => !a.estado && a.hace <= 3 && estaCerca(a, cerca)).length;
    // Dos campos con su nombre. El oficio se elige de su lista; el distrito se busca en la lista oficial al escribir unas
    // letras, como al registrar un local (RF-TAL-32). Los dos son optativos y se combinan.
    const buscador = `<form class="buscador buscador-lista" id="buscador-avisos" role="search" aria-label="Buscar avisos" data-enviar="buscar-lista">
        <div class="campo"><label for="bl-oficio">Oficio</label>
          <select class="entrada" id="bl-oficio" name="oficio" data-cambio="lista-oficio"><option value="">Todos los oficios</option>${oficios().map((o) => `<option value="${o.v}"${o.v === f.oficio ? ' selected' : ''}>${esc(o.t)}</option>`).join('')}</select></div>
        <div class="campo"><label for="bl-distrito">Distrito</label>
          <div class="campo-con-salida"><input class="entrada" id="bl-distrito" name="distrito" type="text" autocomplete="off" placeholder="Escriba unas letras" value="${distrito ? esc(dondeT) : ''}" data-entrada="lista-distrito">${distrito ? `<button type="button" class="btn-ico" data-accion="quitar-distrito" aria-label="Quitar el distrito">${ic('x')}</button>` : ''}</div>
          <div class="lista-distritos" id="bl-distrito-lista" aria-live="polite"></div></div>
      </form>`;
    const abiertas = C.abiertas();
    const cita = E.postulaciones.find((p) => p.etapa === 'entrevista');
    const cifrasV = `<div class="cifras-v"><div><b class="cifra">${abiertas.length} de ${D.cupo}</b><span>postulaciones abiertas</span></div>${cita ? `<div><b class="cifra">${esc(C.dia(cita.cita.dias))}</b><span>su entrevista, a las ${esc(cita.cita.hora)}</span></div>` : ''}<div><b class="cifra">${E.guardados.length}</b><span>avisos guardados</span></div></div>`;
    // La puerta del CV a toques (RF-TAL-29): para quien no tiene CV y no quiere hacer una cuenta.
    const puertaCv = `<section class="tarjeta puerta-cv" aria-labelledby="puerta-cv-t"><span class="puerta-cv__ico" aria-hidden="true">${ic('documento')}</span><div class="puerta-cv__texto"><h2 id="puerta-cv-t">Arme su CV sin cuenta. No le cuesta nada.</h2><p class="medio">Responda unas preguntas, toque lo que ha hecho y baje su CV en PDF.</p></div><a class="btn btn-3" href="#cv">Armar mi CV</a></section>`;
    const quitar = `<button class="btn btn-3 btn-chico" data-accion="quitar-filtros">Quitar los filtros</button>`;
    const aviso = sueltos.length
      ? `<div class="aviso-s info" id="lista-aviso">${ic('info')}<span>${sueltos.length === 2 ? 'Ese oficio y ese distrito no están en la lista.' : sueltos[0] === 'oficio' ? 'Ese oficio no está en la lista.' : 'Ese distrito no está en la lista.'} Le mostramos los avisos ${sueltos.length === 2 ? 'sin ellos' : 'sin él'}.</span></div>`
      : '';
    const vacio = `<div class="vacio tarjeta" id="lista-vacia">${ic('buscar', 'ic-24')}<p><b>Todavía no hay avisos con ese filtro.</b><br>Pruebe con otro oficio o con otro distrito.</p>${quitar}</div>`;
    const cuerpo = `
      <section class="bloque" aria-labelledby="lista-titulo">
        <div class="resultado"><h2 id="lista-titulo" tabindex="-1">${esc(tituloLista)}</h2></div>
        ${buscador}
        ${resultado ? `<div class="resultado" id="lista-resultado" role="status"><p><b>${esc(resultado)}</b></p>${l.length ? quitar : ''}</div>` : '<div id="lista-resultado" hidden></div>'}
        ${aviso}
        <div class="lista-av">${C.aLaVista(l, D.paginaDeTrabajos).map((a) => C.tarjetaTrabajo(a)).join('') || vacio}</div>
        ${C.verMas(l, D.paginaDeTrabajos, 'mas-trabajos', 'Ver más avisos')}
      </section>
      ${E.rol === 'negocio' ? '' : puertaCv}`;
    // Para quien tiene un negocio, la portada dice cómo encontrar gente. A quien busca trabajo lo saluda. Quien no entró
    // va a «Para negocios», como desde el menú; quien ya entró, a su cuenta, y entonces nada va en ámbar.
    const pasos = [['Registre su negocio', 'Con su RUC y la dirección de su local.'], ['Publique su aviso', 'Diga el puesto, el sueldo y las horas.'], ['Responda a quienes postulan', 'Invite a una entrevista a quien le interese.']];
    const aSuCuenta = '<div><a class="btn btn-2" href="#cuenta">Ir a su cuenta</a></div>';
    const banda = persona
      ? `<div class="portada-v__rejilla"><div class="portada-v__texto">${C.lema('persona')}<h1>Buenos días, <span class="resalte">${esc(E.persona.nombre.split(' ')[0])}.</span></h1>
        <p class="bajada">Hay ${nuevosCerca} avisos nuevos cerca de ${esc(E.persona.distrito)} desde el ${C.fecha(-3)}. Postular no le cuesta nada.</p>${cifrasV}${aSuCuenta}</div>
        ${C.tarjetaFlotante(persona)}</div>`
      : `<div class="portada-pasos"><div class="portada-v__texto"><h1>Encuentre gente para su negocio.</h1>
          ${E.rol === 'negocio' ? `<p class="bajada">Si tiene un negocio, publique aquí sus avisos de trabajo.</p>${aSuCuenta}`
      : '<p class="bajada">Si tiene un negocio, publique aquí sus avisos de trabajo.</p><div><a class="btn btn-1" href="#entrar-negocio">Entrar o crear su cuenta</a></div>'}</div>
        <ol class="pasos-cap">${pasos.map(([t, d], i) => `<li><span aria-hidden="true">${i + 1}</span><p><b>${t}</b><br>${d}</p></li>`).join('')}</ol></div>`;
    return {
      titulo: 'Avisos', corto: 'Avisos', angosta: true,
      banda: C.portada(banda, { clase: 'portada-v' }),
      html: `<div class="pagina">${cuerpo}</div>`,
      despues: (raiz) => {
        C.enfocarLaNueva(raiz, (id) => `.av__puesto a[data-id="${id}"]`);
        // La dirección guarda solo lo que existe: lo suelto se quita sin dejar otra entrada en el historial.
        if (sueltos.length) history.replaceState(null, '', `#${direccionDe(f)}`);
        if (!enfocar) return;
        raiz.querySelector(enfocar)?.focus({ preventScroll: true });
        enfocar = '';
        // Los campos están arriba y la lista abajo: si lo que acaba de cambiar quedó fuera de la vista, se baja hasta ahí. Va después
        // de dibujar, porque `C.render` devuelve la pantalla a donde estaba al terminar.
        requestAnimationFrame(() => {
          const t = document.getElementById('lista-titulo'), marco = document.getElementById('marco').getBoundingClientRect();
          if (t && t.getBoundingClientRect().top > marco.top + marco.height * 0.55) t.scrollIntoView({ block: 'start', behavior: C.reducido() ? 'auto' : 'smooth' });
        });
      },
    };
  };

  C.V.aviso = (id) => {
    const a = C.aviso(id) || C.E.avisos[0];
    return { titulo: a.puesto, corto: a.puesto, angosta: true, html: C.detalle(a) };
  };

  // ---------- Postular: un panel, sin salir del aviso ----------
  function abrirPostular(id) {
    const E = C.E, a = C.aviso(id), n = C.neg(a.negocio), p = E.persona;
    if (E.rol !== 'persona') {
      E.despues = 'postular-' + id;
      C.ir('entrar');
      C.toast('Entre con su celular para postular. Le toma un minuto.', { icono: 'info' });
      return;
    }
    const abiertas = C.abiertas().length;
    if (abiertas >= D.cupo) {
      C.abrirDialogo({
        titulo: 'Tiene sus 12 postulaciones abiertas',
        cuerpo: `<p>Para postular aquí, espere a que un negocio le responda o retire una postulación. Así cada negocio recibe a quien de verdad quiere el puesto.</p>`,
        pie: '<button class="btn btn-3" data-accion="cerrar">Volver</button><a class="btn btn-1" href="#postulaciones">Ver mis postulaciones</a>',
      });
      return;
    }
    // La versión de los términos la dice su casilla; si no sale, la línea del consentimiento (EX-31).
    const casilla = C.casillaTerminos('persona');
    C.abrirPanel({
      titulo: `Postular a ${a.puesto}`,
      cuerpo: `
        <div class="aviso-s info">${ic('info')}<span>${n.rucDePersonaNatural ? `${C.DE_PERSONA}. Le` : `${esc(n.duena)}, de ${esc(n.nombre)}, le`} responde a más tardar el <b>${C.fecha(D.plazoRespuesta)}</b>.</span></div>
        ${a.opciones?.length > 1 ? `<fieldset class="opciones" id="opciones-postular"><legend class="rotulo-campo opciones-cap">¿Qué opción le interesa?</legend>${a.opciones.map((o, i) => `<label class="casilla"><input type="radio" name="opcion-pago" value="${i}"><span>${soles(o.min)}${o.max ? ` a ${soles(o.max)}` : ''} ${C.POR[o.por]}<br><span class="chico suave">${detalleDe(o)}</span></span></label>`).join('')}</fieldset>` : ''}
        ${requisitos(a) ? `<section class="bloque pide"><h3>Lo que pide el aviso</h3>${requisitos(a)}${a.noPide ? '' : '<p class="chico medio">Puede postular aunque no tenga alguno.</p>'}</section>` : ''}
        <section class="bloque">
          <div class="bloque__enc"><h3>Así le verá el negocio</h3><a class="enlace chico" href="#perfil">Cambiar en mi perfil</a></div>
          <div class="tarjeta espejo">
            <div class="persona-f"><span class="avatar avatar-40">${p.inicial}</span><div class="doble"><b>${esc(p.nombre)}</b><span class="chico suave">${esc(p.distrito)}${kmDe(C.lugar(a)) != null ? `, a ${kmDe(C.lugar(a))} km del local` : ''}</span></div></div>
            <dl>
              <div class="dato"><dt>Experiencia</dt><dd>${p.trabajos.length ? esc(C.textoTrabajos(p)) : 'Busca su primer trabajo'}</dd></div>
              <div class="dato"><dt>Estudios</dt><dd>${esc(p.estudios)}</dd></div>
              <div class="dato"><dt>Requisitos</dt><dd>${C.nombresPedidos(a).map((r) => (p.tiene.includes(r) ? esc(r) : `<span class="suave">${esc(r)}, por confirmar</span>`)).join(', ')}</dd></div>
              ${docsVivos(p).length ? `<div class="dato"><dt>Documentos</dt><dd>${esc(docsVivos(p).map((d) => d.tipo).join(', '))}</dd></div>` : ''}
              ${p.verSueldo ? `<div class="dato"><dt>Último sueldo</dt><dd>${soles(p.sueldoAnterior)} al mes</dd></div>` : ''}
            </dl>
          </div>
        </section>
        ${a.preguntas.length ? `<section class="bloque"><h3>${a.preguntas.length === 1 ? 'Una pregunta' : `${a.preguntas.length === 2 ? 'Dos' : a.preguntas.length} preguntas`} del negocio</h3>
          ${a.preguntas.map((q, i) => `<div class="campo"><label for="rp${i}">${esc(q)}</label><textarea class="entrada" id="rp${i}" data-pregunta rows="2" placeholder="Una o dos líneas bastan"></textarea></div>`).join('')}</section>` : ''}
        <div><label class="casilla"><input type="checkbox" id="mandar-cv" checked><span>Enviar mi CV<br><span class="chico suave">${p.cv ? esc(p.cv.nombre) : 'El que Coddvisor arma con su perfil'}</span></span></label></div>
        <div><label class="casilla"><input type="checkbox" id="acepta-postular"><span>Acepto que el negocio vea mi nombre, mi distrito, mis oficios y lo que cuento de mí, solo para este aviso.</span></label>
          <p class="chico medio version-consentimiento">Consentimiento: versión ${D.legales.consentimiento} de su texto.${casilla ? '' : ` Términos ${D.legales.persona.de}: versión ${E.terminos.rigen.persona}.`}</p></div>
        ${casilla}
        <p class="chico medio">Tendrá ${abiertas + 1} de ${D.cupo} postulaciones abiertas. Cuando una se cierre, se libera un lugar.</p>`,
      pie: `<button class="btn btn-3" data-accion="cerrar">Cancelar</button><button class="btn btn-1" data-accion="enviar-postulacion" data-id="${a.id}">Enviar postulación</button>`,
    });
  }

  // ---------- Postulaciones: el camino de cinco hitos ----------
  const ETAPA = {
    enviada: ['neutro', 'enviar', 'Enviada', 0],
    vista: ['neutro', 'ojo', 'El negocio la vio', 1],
    interesa: ['marca', 'corazon', 'Le interesa al negocio', 2],
    entrevista: ['ok', 'calendario', 'Tiene entrevista', 3],
    quedo: ['ok', 'checkCirculo', '¡Quedó!', 4],
    cerrada: ['neutro', 'x', 'Cerrada', -1],
    cerro: ['neutro', 'x', 'El aviso se cerró', -1],
    vencio: ['neutro', 'reloj', 'Terminó su plazo', -1],
  };
  // Lo que cambió del aviso entre lo que aceptó al postular y lo que dice ahora (RF-TAL-23).
  const CAMBIABLE = [['puesto', 'Puesto'], ['turno', 'Turno'], ['horario', 'Horario'], ['pago', 'Sueldo']];
  const cambios = (p) => {
    if (!p.acepto) return [];
    const a = C.aviso(p.aviso), texto = (x, k) => (k === 'pago' ? C.pagoLargo(x) : x[k]);
    return CAMBIABLE.filter(([k]) => k in p.acepto).map(([k, que]) => ({ que, antes: texto({ ...a, noche: false, ...p.acepto }, k), ahora: texto(a, k) })).filter((c) => c.antes !== c.ahora);
  };
  const corrigiendo = (p) => ['enviada', 'vista'].includes(C.lectura(p)) && C.aviso(p.aviso).estado === 'corrigiendo';
  // El aviso que terminó volvió a publicarse y la persona todavía no postula de nuevo.
  const puedeOtraVez = (p) => ['cerro', 'vencio'].includes(C.lectura(p)) && abierto(C.aviso(p.aviso)) && !suPostulacion(p.aviso);
  const LEE = { cerro: 'El negocio cerró este aviso.', vencio: 'Este aviso terminó su plazo.' };
  const hitosMini = (k) => {
    if (k < 0) return '';
    let s = '<span class="hitos-mini" aria-hidden="true">';
    for (let i = 0; i < 5; i++) { s += `<i class="${i < k ? 'h' : i === k ? 'a' : ''}"></i>`; if (i < 4) s += `<b class="${i < k ? 'h' : ''}"></b>`; }
    return s + '</span>';
  };

  // ---------- La tarjeta que flota en la portada (solo en computadora) ----------
  // A quien visita le muestra un ejemplo de cómo se sigue una postulación; es decorativa y no se lee en voz alta.
  // A quien ya postuló le muestra la suya más avanzada, con sus datos, y lleva a ella.
  const HITOS = ['Enviada', 'Vista', 'Le interesa', 'Entrevista', 'Respuesta'];
  C.tarjetaFlotante = (persona) => {
    const E = C.E;
    const abiertas = persona ? C.abiertas().filter((p) => ETAPA[C.lectura(p)][3] >= 0) : [];
    const real = abiertas.length ? abiertas.reduce((m, p) => (ETAPA[C.lectura(p)][3] > ETAPA[C.lectura(m)][3] ? p : m)) : null;
    const p = real || { aviso: 'a1', etapa: 'interesa', chat: [{ de: 'negocio', t: 'Hola, gracias por postular. ¿Podría venir a conocernos el jueves?' }] };
    const a = C.aviso(p.aviso), n = C.neg(a.negocio), [cl, icono, txt, k] = ETAPA[C.lectura(p)], pg = C.pagoCorto(a);
    const pasos = HITOS.map((t, i) => `<li class="${i < k ? 'h' : i === k ? 'a' : ''}"><i>${i < k ? ic('check') : ''}</i><span>${t}</span></li>`).join('');
    const msg = [...p.chat].reverse().find((m) => m.de === 'negocio');
    const pie = p.cita ? `${ic('calendario', 'ic-16')}<span>Su entrevista: <b>${esc(C.cita(p.cita))}</b></span>`
      : n.responde ? `${ic('rayo', 'ic-16')}<span>Responde al <b class="cifra">${n.responde.pct} %</b> en ${n.responde.dias} días</span>` : '';
    // El ejemplo sale de un aviso de la lista, y la lista no dice de qué negocio es (RF-TAL-07).
    const quien = real ? C.nombreDe(n) : 'El negocio';
    const cuerpo = `<div class="flota__cab"><i></i><i></i><i></i><span>${real ? 'Su postulación más avanzada' : 'Así ve su postulación'}</span></div>
      <div class="flota__cuerpo">
        <div class="neg-mini"><span class="avatar avatar-40">${real ? C.marcaDe(n) : ic('tienda')}</span><span><b>${esc(quien)}</b><small>${esc(C.donde(C.lugar(a)))}</small></span></div>
        <h3>${esc(a.puesto)}</h3>
        <p class="flota__pago"><b class="cifra">${pg.monto}</b> <span>${pg.por}</span></p>
        <span class="etiqueta ${cl === 'neutro' ? '' : cl}">${ic(icono)}${txt}</span>
        <ol class="pasos-h">${pasos}</ol>
        ${msg ? `<div class="msg">${esc(msg.t)}<small>${esc(quien)}</small></div>` : ''}
        ${pie ? `<p class="flota__pie">${pie}</p>` : ''}
      </div>`;
    return real
      ? `<a class="flota" href="#postulacion-${p.id}" data-tema="${C.temaVisto()}">${cuerpo}</a>`
      : `<div class="flota" aria-hidden="true" data-tema="${C.temaVisto()}">${cuerpo}</div>`;
  };
  // Lo que la fila pide hacer, una sola línea y en este orden (RF-TAL-09, R30): la entrevista por responder, el
  // mensaje del negocio y la entrevista aceptada.
  const pideHacer = (p) => {
    const cita = p.etapa === 'entrevista' && p.cita;
    const cuando = (antes, despues) => C.frase(cita.dias, { hoy: `${antes} hoy a las ${cita.hora}.${despues}`, otro: (f) => `${antes} el ${f} a las ${cita.hora}.${despues}` });
    if (cita && !p.confirmada) return `<b>${cuando('Le proponen una entrevista', ' Respóndala.')}</b>`;
    if (p.chat.length && p.chat[p.chat.length - 1].de === 'negocio') return 'El negocio le escribió.';
    return cita ? cuando('Entrevista', '') : '';
  };
  const siguePost = (p) => {
    const lee = C.lectura(p);
    if (lee === 'cerrada') return `${esc(p.cierre)} ${esc(p.paso || '')}`;
    if (LEE[lee]) return `${LEE[lee]} ${puedeOtraVez(p) ? 'Lo publicaron otra vez: puede postular de nuevo.' : 'Le mostramos avisos parecidos.'}`;
    if (corrigiendo(p)) return '<b>El negocio está corrigiendo este aviso.</b> Usted sigue esperando: no tiene que hacer nada.';
    if (cambios(p).length) return '<b>El negocio cambió el aviso.</b> Mire qué cambió de lo que usted aceptó.';
    return pideHacer(p) || `<b>Lo que sigue:</b> ${esc(p.sigue)}`;
  };
  const filaPost = (p) => {
    const a = C.aviso(p.aviso), n = C.neg(a.negocio), [cl, icono, txt, k] = ETAPA[C.lectura(p)];
    return `<a class="fila-p" href="#postulacion-${p.id}">
      <div><b>${esc(a.puesto)}</b><p class="chico medio">${esc(C.nombreDe(n))}, ${esc(C.donde(C.lugar(a)))}. ${C.frase(-p.hace, { hoy: 'Postuló hoy.', ayer: 'Postuló ayer.', otro: (f) => `Postuló el ${f}.` })}</p></div>
      <div class="fila-p__fin">${C.estado(cl, icono, txt)}${hitosMini(k)}</div>
      <p class="sigue">${siguePost(p)}</p></a>`;
  };
  C.V.postulaciones = () => {
    const E = C.E, ab = C.abiertas(), f = E.filtroP;
    const mias = E.postulaciones.filter((p) => !p.quitada);
    const grupos = { abiertas: ab, entrevista: mias.filter((p) => p.etapa === 'entrevista'), cerradas: mias.filter((p) => ['cerrada', 'cerro', 'vencio'].includes(C.lectura(p))), todas: mias };
    const lista = [...grupos[f]].sort((a, b) => a.hace - b.hace);
    const ya = new Set(E.postulaciones.map((p) => p.aviso));
    const cerca = D.distritosCerca[E.persona.distrito] || [];
    const paraUsted = E.avisos.filter((a) => !a.estado && !ya.has(a.id) && estaCerca(a, cerca)).sort((a, b) => a.hace - b.hace).slice(0, 2);
    return {
      titulo: 'Mis postulaciones', corto: 'Postulaciones',
      html: `<div class="pagina">
        <div class="enc"><div><h1>Mis postulaciones</h1><p class="enc__bajada">Tiene ${ab.length} abiertas de ${D.cupo}. Cada negocio tiene ${D.plazoRespuesta} días para responderle.</p></div>
          <div class="enc__acciones"><a class="btn btn-2" href="#avisos">${ic('buscar')}Buscar más avisos</a></div></div>
        ${C.barraMeta(ab.length, D.cupo, 'Postulaciones abiertas')}
        ${C.pildoras('filtro-p', [{ v: 'abiertas', t: 'Abiertas', n: grupos.abiertas.length }, { v: 'entrevista', t: 'Con entrevista', n: grupos.entrevista.length }, { v: 'cerradas', t: 'Cerradas', n: grupos.cerradas.length }, { v: 'todas', t: 'Todas', n: grupos.todas.length }], f, { leyenda: 'Mostrar', cambio: 'filtro-p' })}
        <div class="tarjeta-plana lista">${lista.map(filaPost).join('') || `<div class="vacio">${ic('bandeja', 'ic-24')}<p>No tiene postulaciones aquí.</p></div>`}</div>
        ${paraUsted.length ? `<section class="bloque"><div><h2>Para usted</h2><p class="chico medio">Están cerca de ${esc(E.persona.distrito)} y todavía no postula a ellos.</p></div><div class="rejilla-av">${paraUsted.map((a) => C.tarjetaAviso(a)).join('')}</div></section>` : ''}
      </div>`,
    };
  };

  C.V.postulacion = (id) => {
    const E = C.E, p = E.postulaciones.find((x) => x.id === id) || E.postulaciones[0];
    const a = C.aviso(p.aviso), n = C.neg(a.negocio), k = ETAPA[C.lectura(p)][3];
    const hito = (i, titulo, texto) => `<div class="hito ${i < k ? 'h' : i === k ? 'a' : ''}"><span class="hito__punto">${i < k ? ic('check') : ''}</span><div><b>${titulo}</b><p class="suave">${texto}</p></div></div>`;
    const lee = C.lectura(p), cb = cambios(p);
    const hitos = `<section class="tarjeta bloque"><h2>Dónde va su postulación</h2><div class="hitos">
          ${hito(0, 'Enviada', `${C.hace(p.hace)}.`)}
          ${hito(1, 'Vista', p.vista != null ? C.frase(-p.vista, { hoy: 'El negocio la vio hoy.', ayer: 'El negocio la vio ayer.', otro: (f) => `El negocio la vio el ${f}.` }) : 'Todavía no la abren. Le avisamos cuando pase.')}
          ${hito(2, 'Le interesa', k >= 2 ? 'Marcó que le interesa su perfil.' : 'Si le interesa, se lo avisamos aquí y en su celular.')}
          ${hito(3, 'Entrevista', p.cita ? esc(C.cita(p.cita)) + '.' : 'Si le invitan, verá aquí el día y la hora.')}
          ${hito(4, 'Respuesta', C.frase(D.plazoRespuesta - p.hace, { hoy: 'A más tardar hoy.', otro: (f) => `A más tardar el ${f}.` }))}
        </div></section>`;
    const parecidos = E.avisos.filter((x) => abierto(x) && x.id !== a.id && x.area === a.area && !suPostulacion(x.id)).slice(0, 2);
    const terminada = `<section class="tarjeta bloque"><h2>${LEE[lee] ? LEE[lee].slice(0, -1) : ''}</h2>
        <p>${lee === 'cerro' ? 'Lo cerró antes de responderle.' : 'Venció antes de que el negocio le respondiera.'} No es una respuesta sobre usted. Ya no ocupa uno de sus ${D.cupo} lugares.</p>
        ${puedeOtraVez(p) ? `<div class="aviso-s info">${ic('info')}<span><b>El negocio publicó este aviso otra vez.</b> Puede postular de nuevo. Lo de antes queda en su historia.</span></div><div><a class="btn btn-1" href="#aviso-${a.id}">Postular otra vez</a></div>` : ''}</section>
      <section class="bloque"><div><h2>Avisos parecidos</h2><p class="chico medio">Del mismo oficio, para seguir buscando.</p></div>
        ${parecidos.length ? `<div class="rejilla-av">${parecidos.map((x) => C.tarjetaAviso(x)).join('')}</div>` : `<p>Hoy no hay otros de ${esc(a.area.toLowerCase())}. <a class="enlace" href="#avisos">Ver todos los avisos</a></p>`}</section>`;
    const corrige = corrigiendo(p)
      ? `<div class="aviso-s">${ic('nota')}<span><b>El negocio está corrigiendo este aviso.</b> Usted sigue esperando su respuesta: no tiene que hacer nada. ${C.frase(a.corregirHasta, { hoy: 'Si no lo publica hoy, le avisamos aquí.', otro: (f) => `Si no lo publica antes del ${f}, le avisamos aquí.` })}</span></div>` : '';
    const ladoALado = cb.length
      ? `<section class="tarjeta bloque"><h2>El negocio cambió el aviso</h2><p>Lo corrigió después de que usted postuló. Sigue esperando su respuesta sin hacer nada. Si ya no le sirve, puede retirarse.</p>
        <div class="tabla-caja"><div class="tabla-scroll"><table class="tabla"><thead><tr><th><span class="oculto">Qué cambió</span></th><th>Lo que aceptó</th><th>Lo que dice ahora</th></tr></thead>
        <tbody>${cb.map((c) => `<tr><th scope="row">${c.que}</th><td>${esc(c.antes)}</td><td><b>${esc(c.ahora)}</b></td></tr>`).join('')}</tbody></table></div></div></section>` : '';
    const camino = lee === 'cerrada'
      ? `<section class="tarjeta bloque"><h2>Esta postulación se cerró</h2><p><b>Lo que pasó.</b> ${esc(p.cierre)}</p>${p.paso ? `<p><b>Lo que puede hacer.</b> ${esc(p.paso)}</p>` : ''}<div><a class="btn btn-2" href="#avisos">${ic('buscar')}Ver los avisos</a></div></section>`
      : LEE[lee] ? terminada : corrige + ladoALado + hitos;
    const msgs = p.chat.map((m) => `<div class="msg ${m.de === 'yo' ? 'mio' : ''}">${esc(m.t)}<small>${esc(C.pie(m.de === 'yo' ? 'Usted' : 'El negocio', m))}</small></div>`).join('')
      || '<p class="chico suave">Todavía no hay mensajes. Si el negocio le escribe, lo verá aquí y en su celular.</p>';
    const chat = `<section class="tarjeta bloque chat">
        <h2>Conversación con el negocio</h2>
        <div class="aviso-s">${ic('escudo')}<span><b>Nunca pague para postular ni para empezar.</b> Ningún negocio puede pedirle dinero. Si se lo piden, <button class="enlace" data-accion="reportar">repórtelo</button>.</span></div>
        <div class="chat__msgs" id="msgs">${msgs}</div>
        ${C.TERMINADAS.includes(lee) ? '' : `<div class="plantillas">${['Gracias, ahí estaré.', '¿Podemos cambiar la hora?', 'Tengo una pregunta sobre el horario.'].map((t) => `<button type="button" class="ficha-t" data-accion="plantilla-p" data-t="${esc(t)}">${esc(t)}</button>`).join('')}</div>
        <form class="chat__escribir" data-enviar="mensaje-p" data-id="${p.id}"><label class="oculto" for="msg-p">Su mensaje</label><input class="entrada" id="msg-p" name="t" data-entrada="mensaje" aria-describedby="err-p" placeholder="Escriba su mensaje" autocomplete="off"><button class="btn btn-2" type="submit" aria-label="Enviar">${ic('enviar')}</button></form>
        <p class="error-campo" id="err-p" role="alert" hidden></p>`}
      </section>`;
    const citaT = p.etapa === 'entrevista'
      ? `<section class="tarjeta bloque"><h3>${ic('calendario')} Su entrevista</h3><p class="cifra" style="font-size:20px">${esc(C.cita(p.cita))}</p><p class="chico medio">${esc(C.nombreDe(n))}, ${esc(C.donde(C.lugar(a)))}. Lleve su DNI.</p>
          ${p.confirmada ? C.estado('ok', 'checkCirculo', 'Confirmó que va. El negocio ya lo sabe.') : `<button class="btn btn-1 btn-ancho" data-accion="confirmar-cita" data-id="${p.id}">Confirmar que voy</button><button class="btn btn-3 btn-ancho" data-accion="no-puedo" data-id="${p.id}">No puedo ir ese día</button>`}</section>` : '';
    return {
      titulo: a.puesto, corto: 'Postulación',
      html: `<div class="pagina">
        <div class="enc"><a class="volver" href="#postulaciones">${ic('izq', 'ic-16')}Mis postulaciones</a>
          <div><h1>${esc(a.puesto)}</h1><p class="enc__bajada"><a class="enlace" href="#negocio-${n.id}">${esc(C.nombreDe(n))}</a>, ${esc(C.donde(C.lugar(a)))}. ${C.estado(...ETAPA[C.lectura(p)].slice(0, 3))}</p></div></div>
        <div class="dos-col">
          <div class="bloque">${C.lugar(a).antes && !C.TERMINADAS.includes(lee) ? `<div class="aviso-s aviso">${ic('pin')}<span><b>El distrito de este puesto cambió.</b> Antes: ${esc(C.donde(C.lugar(a).antes))}. Ahora: ${esc(C.donde(C.lugar(a)))}.</span></div>` : ''}${camino}${chat}</div>
          <aside class="pegado">
            ${citaT}
            <section class="tarjeta bloque"><h3>El aviso</h3><p class="cifra" style="font-size:20px">${C.pagoLargo({ ...a, pago: a.opciones?.[p.opcion ?? 0] || a.pago })}</p><p class="chico medio">${esc(a.horario)}.</p><a class="enlace chico" href="#aviso-${a.id}">Ver el aviso${ic('der', 'ic-16')}</a></section>
            ${lee === 'quedo' || lee === 'cerrada' || p.quitada ? '' : ['cerro', 'vencio'].includes(lee) ? `<button class="enlace enlace-peligro" data-accion="quitar-p" data-id="${p.id}">Quitar de mi lista</button>` : `<button class="enlace enlace-peligro" data-accion="retirar" data-id="${p.id}">Retirar mi postulación</button>`}
          </aside>
        </div></div>`,
      despues: (r) => { const m = r.querySelector('#msgs'); if (m) m.scrollTop = m.scrollHeight; },
    };
  };

  // ---------- Mi camino ----------
  C.V.camino = () => {
    const E = C.E, c = D.camino, p = E.persona;
    const completo = completitud(p);
    return {
      titulo: 'Mi camino', corto: 'Mi camino',
      html: `<div class="pagina">
        <div class="enc"><div><h1>Mi camino</h1><p class="enc__bajada">Lo que ya logró, lo que hicieron otros como usted y el paso que sigue.</p></div></div>
        <div class="dos-col">
          <div class="bloque">
            <section class="tarjeta bloque">
              <div class="bloque__enc"><h2>Dónde está hoy</h2><span class="etiqueta">${ic('maletin')}Su último trabajo</span></div>
              <div class="escalera grande"><div><span class="rotulo">Hoy</span><b>${esc(c.hoy.puesto)}</b><span class="cifra">${soles(c.hoy.sueldo)}</span></div><i></i><div><span class="rotulo">El paso que sigue</span><b>${esc(c.otros.puesto)}</b><span class="cifra">${soles(c.otros.sueldo)}</span></div></div>
              <p class="medio">${c.otros.casos} personas que empezaron en almacén pasaron a caja en ${c.otros.meses} meses en promedio.</p>
            </section>
            <section class="tarjeta bloque"><h2>Lo que le acerca</h2>
              <div class="lista">${c.acerca.map((x) => `<div class="fila-c"><span class="cuadro">${ic('libro')}</span><div><b>${esc(x.t)}</b><p class="chico medio">${esc(x.d)}</p></div><button class="btn btn-3 btn-chico" data-accion="curso">Ver curso</button></div>`).join('')}
              ${c.pidieron.map((x) => `<div class="fila-c"><span class="cuadro">${ic('documento')}</span><div><b>${esc(x.t)}</b><p class="chico medio">${esc(x.d)}</p></div><a class="btn btn-3 btn-chico" href="#${x.ir}">Ver aviso</a></div>`).join('')}</div>
            </section>
            <section class="tarjeta bloque"><h2>Lo que ya confirmaron de usted</h2><p class="chico medio">Lo confirmó un negocio donde trabajó. Aparece en cada postulación con su nombre.</p>
              <div class="lista">${p.confirmado.map((x) => `<div class="fila-c">${C.estado('ok', 'checkCirculo', `<b>${esc(x.que)}</b>`)}<span class="chico suave">${esc(x.quien)}</span></div>`).join('')}</div>
            </section>
          </div>
          <aside class="pegado">
            <section class="tarjeta bloque">${E.hecho.valoro ? C.estado('ok', 'checkCirculo', '<b>Valoró al Minimarket Don Pancho.</b> Se publica cuando el negocio también valore.')
              : `<h3>Valore su último trabajo</h3><p class="chico medio">Terminó en el Minimarket Don Pancho. Su valoración ayuda a quien postule después y queda guardada hasta que el negocio también valore.</p><button class="btn btn-1 btn-ancho" data-accion="valorar-negocio">Valorar</button>`}</section>
            <section class="tarjeta bloque"><h3>Su perfil</h3>${C.barraMeta(completo.con, completo.de, 'Perfil completo')}<p class="chico">${completo.falta ? `<b>Ya completó ${completo.con} de ${completo.de}.</b> Lo que sigue: ${completo.falta}.` : '<b>Su perfil está completo.</b>'}</p><a class="enlace chico" href="#perfil">Ir a mi perfil${ic('der', 'ic-16')}</a></section>
          </aside>
        </div></div>`,
    };
  };

  // ---------- Guardados ----------
  C.V.guardados = () => {
    const E = C.E, g = E.guardados.map(C.aviso).filter(Boolean);
    return {
      titulo: 'Guardados', corto: 'Guardados',
      html: `<div class="pagina">
        <div class="enc"><div><h1>Guardados</h1><p class="enc__bajada">Los avisos que guardó y las búsquedas que le avisan de avisos nuevos.</p></div></div>
        <section class="bloque"><h2>Avisos guardados</h2>
          ${g.length ? `<div class="rejilla-av">${g.map((a) => C.tarjetaAviso(a)).join('')}</div>` : `<div class="vacio tarjeta">${ic('corazon', 'ic-24')}<p>Todavía no guarda avisos. Toque el corazón de un aviso para verlo aquí.</p><a class="btn btn-2" href="#avisos">Ver avisos</a></div>`}
        </section>
        <section class="bloque"><div class="bloque__enc"><div><h2>Búsquedas que le avisan</h2><p class="chico medio">Cuando sale un aviso que coincide, le avisamos.</p></div><button class="btn btn-2" data-accion="nueva-busqueda">${ic('mas')}Crear una búsqueda</button></div>
          <div class="tarjeta-plana lista">${E.alertas.map((x, i) => `<div class="fila-c"><span class="cuadro">${ic('campana')}</span><div><b>${esc(x.que)}</b><p class="chico medio">${esc(x.donde)}. ${esc(x.cada)}. ${esc(x.canal)}.${x.pausa ? ' <b>En pausa.</b>' : ''}</p></div><button class="btn-ico" data-accion="menu-busqueda" data-i="${i}" aria-label="Opciones de la búsqueda" aria-haspopup="menu">${ic('puntos')}</button></div>`).join('') || '<p class="vacio">No tiene búsquedas guardadas.</p>'}</div>
        </section></div>`,
    };
  };

  // ---------- Mi perfil ----------
  const docsVivos = (p) => p.documentos.filter((d) => d.estado !== 'eliminado');
  C.textoTrabajos = (p) => p.trabajos.map((x) => `${x.puesto}, ${x.tiempo.toLowerCase()}, en ${x.rubro.toLowerCase()}`).join('. ');
  const opciones = (lista, v) => lista.map((x) => `<option${x === v ? ' selected' : ''}>${esc(x)}</option>`).join('');
  const filaTrabajo = (x, oficios) => `<div class="trabajo">
      <label class="campo"><span class="rotulo-campo">Qué hizo</span><select class="entrada" data-t="puesto">${opciones(oficios, x.puesto)}</select></label>
      <label class="campo"><span class="rotulo-campo">En qué negocio</span><select class="entrada" data-t="rubro">${opciones(D.rubros, x.rubro)}</select></label>
      <label class="campo"><span class="rotulo-campo">Cuánto tiempo</span><select class="entrada" data-t="tiempo">${opciones(D.tiempos, x.tiempo)}</select></label>
      <button type="button" class="btn btn-3 btn-chico" data-accion="trabajo-quitar">Quitar</button></div>`;
  const kb = (n) => (n >= 1024 ? `${(n / 1024).toFixed(1)} MB` : `${n} KB`);
  const venceDoc = (d) => (d.vence == null ? '' : d.vence < 0 ? `<span class="etiqueta error">${ic('alerta')}Venció</span>`
    : d.vence <= D.documentos.avisarDias ? `<span class="etiqueta aviso">${ic('reloj')}${C.vence(d.vence)}</span>` : `<span class="etiqueta">Vence el ${C.fecha(d.vence)}</span>`);
  function htmlDocs(p) {
    const ds = docsVivos(p);
    if (!ds.length) return '<p class="chico suave">Todavía no subió documentos.</p>';
    return `<div class="lista-sedes">${ds.map((d) => `<div class="fila-c doc"><span class="cuadro">${ic('documento')}</span>
      <div><p class="sede-fila__nom"><b>${esc(d.tipo)}</b>${venceDoc(d)}</p><p class="chico medio">${esc(d.nombre)}, ${kb(d.kb)}</p></div>
      <div class="doc__acc"><button type="button" class="btn-ico" data-accion="no-maqueta" aria-label="Ver ${esc(d.tipo)}">${ic('ojo')}</button><button type="button" class="btn-ico" data-accion="no-maqueta" aria-label="Descargar ${esc(d.tipo)}">${ic('descargar')}</button><button type="button" class="btn btn-3 btn-chico" data-accion="doc-quitar" data-id="${d.id}">Quitar</button></div></div>`).join('')}</div>`;
  }
  const htmlCv = (p) => (p.cv ? `<div class="lista-sedes"><div class="fila-c doc"><span class="cuadro">${ic('documento')}</span><div><b>${esc(p.cv.nombre)}</b><p class="chico medio">${esc(p.cv.formato)}, ${kb(p.cv.kb)}. Se envía cuando usted lo elige al postular.</p></div>
      <div class="doc__acc"><button type="button" class="btn-ico" data-accion="no-maqueta" aria-label="Ver su CV">${ic('ojo')}</button><button type="button" class="btn btn-3 btn-chico" data-accion="cv-quitar">Quitar</button></div></div></div>` : '');
  // Un archivo se acepta si su formato está en la lista y no pasa del peso. Devuelve el problema o ''.
  const problemaArchivo = (file, regla) => {
    const ext = file.name.split('.').pop().toLowerCase();
    if (!regla.formatos.includes(ext)) return `Ese archivo es ${ext.toUpperCase()}. Suba un ${regla.formatos.map((x) => x.toUpperCase()).join(', ')}.`;
    if (file.size > regla.maxMb * 1024 * 1024) return `Pesa ${(file.size / 1048576).toFixed(1)} MB. El máximo es ${regla.maxMb} MB.`;
    return '';
  };
  function subirCv(file) {
    const p = C.E.persona, mal = problemaArchivo(file, D.cv);
    if (mal) { C.toast(mal, { icono: 'alerta' }); return; }
    const antes = p.cv;
    p.cv = { nombre: file.name, kb: Math.max(1, Math.round(file.size / 1024)), formato: file.name.split('.').pop().toUpperCase() === 'PDF' ? 'PDF' : 'Word' };
    C.guardar(); document.getElementById('pf-cv').innerHTML = htmlCv(p);
    C.toast('Su CV quedó guardado.', { accion: 'Deshacer', fn: () => { p.cv = antes; C.guardar(); const el = document.getElementById('pf-cv'); if (el) el.innerHTML = htmlCv(p); } });
  }
  function completitud(p) {
    const items = [
      [p.nombre && p.celular, 'sus datos'], [p.oficios.length, 'lo que sabe hacer'], [p.horarios.length, 'cuándo puede trabajar'],
      [p.trabajos.length, 'dónde trabajó antes'], [p.tiene.length >= 3, 'marque lo que ya tiene: carné, licencias o cursos'],
    ];
    return { con: items.filter((i) => i[0]).length, de: items.length, falta: (items.find((i) => !i[0]) || [])[1] };
  }
  C.V.perfil = () => {
    const E = C.E, p = E.persona;
    // Lo que solo se enseña en el local no es algo que la persona pueda traer (RF-TAL-30).
    const seTrae = (x) => C.requisito(x.r).grupos.some((g) => g !== 'ensena');
    const reqs = [...new Set(E.avisos.flatMap((a) => C.nombresPedidos({ requisitos: a.requisitos.filter(seTrae) })))].sort();
    const oficios = [...new Set([...p.oficios, ...D.masPedidos])];
    const horarios = ['Mañanas', 'Tardes', 'Noches', 'Madrugadas', 'Fines de semana'];
    const distritos = [...new Set([...D.negocios.map((n) => n.distrito), 'Ate', 'Los Olivos'])].sort();
    const ficha = (grupo, v, on) => `<button type="button" class="ficha-t" data-accion="ficha" data-grupo="${grupo}" data-v="${esc(v)}" aria-pressed="${on}">${esc(v)}</button>`;
    const comp = completitud(p);
    return {
      titulo: 'Mi perfil', corto: 'Mi perfil',
      html: `<div class="pagina">
        <div class="enc"><div><h1>Mi perfil</h1><p class="enc__bajada">Cuando usted postula, el negocio ve lo que guardó de «Así le ven los negocios». Su celular, solo si usted acepta una entrevista.</p></div></div>
        <div class="dos-col">
          <form id="perfil-form" class="bloque" data-enviar="perfil">
            <section class="tarjeta bloque"><h2>Sus datos</h2><div class="rejilla-2">
              <div class="campo"><label for="pf-nombre">Nombre y apellido</label><input class="entrada" id="pf-nombre" name="nombre" value="${esc(p.nombre)}" autocomplete="name"></div>
              <div class="campo"><label for="pf-dist">Distrito donde vive</label><select class="entrada" id="pf-dist" name="distrito">${distritos.map((d) => `<option${d === p.distrito ? ' selected' : ''}>${d}</option>`).join('')}</select></div>
              <div class="campo"><label for="pf-cel">Celular</label><div class="prefijo"><span>+51</span><input class="entrada" id="pf-cel" name="celular" value="${esc(p.celular)}" inputmode="numeric" autocomplete="tel-national"></div></div>
              <div class="campo"><label for="pf-correo">Correo <span class="suave">(opcional)</span></label><input class="entrada" id="pf-correo" name="correo" type="email" value="${esc(p.correo)}" autocomplete="email"></div>
            </div></section>
            <section class="tarjeta bloque"><h2>Lo que sabe hacer</h2><p class="chico medio">Toque los oficios que conoce. Le mostramos primero esos avisos.</p>
              <div class="fichas">${oficios.map((o) => ficha('oficios', o, p.oficios.includes(o))).join('')}</div>
              <div class="rejilla-2"><div class="campo"><label for="pf-est">Estudios</label><select class="entrada" id="pf-est" name="estudios">${['Primaria completa', 'Secundaria en curso', 'Secundaria completa', 'Técnica en curso', 'Técnica completa', 'Universitaria en curso', 'Universitaria completa'].map((x) => `<option${x === p.estudios ? ' selected' : ''}>${x}</option>`).join('')}</select></div></div>
              <div class="campo"><label for="pf-propio">¿No ve su trabajo? Escríbalo</label><input class="entrada" id="pf-propio" name="oficioPropio" value="${esc(p.oficioPropio)}" placeholder="Por ejemplo: electricista" maxlength="40"><p class="ayuda">Lo revisamos. Si muchas personas lo piden, lo sumamos a la lista.</p></div>
            </section>
            <section class="tarjeta bloque"><h2>Dónde trabajó antes</h2><p class="chico medio">Con uno o dos basta. Elija qué hizo, en qué negocio y cuánto tiempo estuvo.</p>
              <div class="trabajos" id="pf-trabajos">${p.trabajos.map((x) => filaTrabajo(x, oficios)).join('')}</div>
              <div><button type="button" class="btn btn-3 btn-chico" data-accion="trabajo-sumar">${ic('mas')}Sumar un trabajo anterior</button></div>
            </section>
            <section class="tarjeta bloque"><h2>Cuándo puede trabajar</h2><div class="fichas">${horarios.map((h) => ficha('horarios', h, p.horarios.includes(h))).join('')}</div></section>
            <section class="tarjeta bloque"><h2>Lo que ya tiene</h2><p class="chico medio">Lo marca una vez y sirve para todos los avisos. Si un negocio lo confirma, aparece con su nombre.</p>
              <div class="rejilla-2">${reqs.map((r) => `<label class="casilla"><input type="checkbox" name="tiene" value="${esc(r)}"${p.tiene.includes(r) ? ' checked' : ''}><span>${esc(r)}</span></label>`).join('')}</div></section>
            <section class="tarjeta bloque"><h2>Sus documentos <span class="suave">(opcional)</span></h2><p class="chico medio">El carné de sanidad, una licencia o un certificado. Los negocios donde postula los ven si usted los manda.</p>
              <div id="pf-docs">${htmlDocs(p)}</div>
              <div class="rejilla-2">
                <div class="campo"><label for="pf-doc-tipo">Qué es</label><select class="entrada" id="pf-doc-tipo">${D.tiposDocumento.map((x) => `<option>${x}</option>`).join('')}</select></div>
                <div class="campo"><label for="pf-doc-vence">Vence el <span class="suave">(opcional)</span></label><input class="entrada" id="pf-doc-vence" type="date" min="${C.fechaISO(0)}"></div>
              </div>
              <div class="fila-boton"><input class="oculto" id="pf-doc-archivo" type="file" accept=".pdf,image/jpeg,image/png" data-cambio="doc-subir"><label class="btn btn-3" for="pf-doc-archivo">${ic('nube')}Subir un documento</label>
                <p class="ayuda">PDF o foto de hasta ${D.documentos.maxMb} MB. Lo subió usted: Coddvisor no lo verifica.</p></div>
              <label class="casilla"><input type="checkbox" name="avisarVence"${p.avisarVence ? ' checked' : ''}><span>Avisarme por correo ${D.documentos.avisarDias} días antes de que venza un documento</span></label>
            </section>
            <section class="tarjeta bloque"><h2>Su CV <span class="suave">(opcional)</span></h2>
              <input class="oculto" id="pf-cv-archivo" type="file" accept=".pdf,.doc,.docx" data-cambio="cv-subir"><label class="soltar" for="pf-cv-archivo" id="pf-soltar">${ic('nube')}<span><b>Arrastre su CV aquí</b> o elija un archivo</span></label>
              <p class="ayuda">PDF o Word. Si no tiene, su perfil basta: Coddvisor le arma uno.</p>
              <div id="pf-cv">${htmlCv(p)}</div>
            </section>
            <section class="tarjeta bloque"><h2>Su sueldo anterior</h2>
              <label class="casilla"><input type="checkbox" name="verSueldo"${p.verSueldo ? ' checked' : ''}><span>Mostrar mi último sueldo (${soles(p.sueldoAnterior)}) a los negocios donde postulo<br><span class="chico suave">Le ayuda a pedir lo justo. Solo lo ven los negocios donde usted postula.</span></span></label>
            </section>
          </form>
          <aside class="pegado">
            <section class="tarjeta bloque"><h3>Así le ven los negocios</h3>
              <div class="persona-f"><span class="avatar avatar-56">${p.inicial}</span><div class="doble"><b>${esc(p.nombre)}</b><span class="chico suave">${esc(p.distrito)}. ${esc(p.estudios)}.</span></div></div>
              <div class="etiquetas">${p.oficios.map((o) => `<span class="etiqueta">${esc(o)}</span>`).join('')}</div>
              <p class="chico medio">Puede trabajar: ${esc(p.horarios.join(', ').toLowerCase() || 'sin marcar')}. Tiene ${p.tiene.length} requisitos marcados.</p>
              <p class="chico medio">Dónde trabajó antes: ${p.trabajos.length ? esc(C.textoTrabajos(p)) : 'Busca su primer trabajo'}.</p>
            </section>
            <section class="tarjeta bloque">${C.barraMeta(comp.con, comp.de, 'Perfil completo')}<p class="chico">${comp.falta ? `<b>Ya completó ${comp.con} de ${comp.de}.</b> Lo que sigue: ${comp.falta}.` : '<b>Su perfil está completo.</b>'}</p>
              <button class="btn btn-1 btn-ancho" type="submit" form="perfil-form">Guardar cambios</button></section>
          </aside>
        </div></div>`,
      despues: () => {
        const z = document.getElementById('pf-soltar'); if (!z) return;
        z.addEventListener('dragover', (e) => { e.preventDefault(); z.classList.add('encima'); });
        z.addEventListener('dragleave', () => z.classList.remove('encima'));
        z.addEventListener('drop', (e) => { e.preventDefault(); z.classList.remove('encima'); const f = e.dataTransfer.files[0]; if (f) subirCv(f); });
      },
    };
  };

  // ---------- Mi cuenta ----------
  // Conserva el diseño de producción: una columna, una tarjeta por tema, sin portada (FA, 2026-12-23, R39).
  // Cómo se ve Talento en este dispositivo: la elige toda cuenta, con negocio y sin él (RF-TAL-43).
  const apariencia = () => `<section class="tarjeta bloque"><h2>Apariencia</h2>
    ${C.pildoras('apariencia', [{ v: 'claro', t: 'Claro' }, { v: 'oscuro', t: 'Oscuro' }, { v: 'dispositivo', t: 'Igual que mi dispositivo' }], C.E.tema, { leyenda: 'Cómo quiere ver Talento', cambio: 'apariencia' })}
    <p class="chico medio">${{ claro: 'Fondo claro.', oscuro: 'Fondo oscuro.', dispositivo: 'Cambia cuando su dispositivo pasa de claro a oscuro.' }[C.E.tema]} Se guarda en este dispositivo.</p>
  </section>`;
  // RF-TAL-16 (R21): la segunda pregunta, aparte, después de olvidar y solo para la única persona de su negocio. Dice antes
  // lo que se va, lo que queda y que no se deshace.
  function preguntaPorLocales(n) {
    if (!C.E.pideOlvido || C.E.sinLocales || C.E.equipo.length !== 1) return '';
    const locales = C.sedes(n.id).map((l) => l.nombre);
    const suyos = C.E.avisos.filter((a) => a.negocio === n.id && a.estado !== 'cerrado' && a.estado !== 'vencido');
    const citas = C.E.postulantes.filter((x) => x.etapa === 'entrevista' && x.cita && x.cita.modo !== 'llamada' && x.cita.dias >= 0 && suyos.some((a) => a.id === x.aviso)).length;
    return `<section class="tarjeta bloque olvidar-locales"><h2 id="olvidar-locales-titulo" tabindex="-1">¿Borrar también la dirección de sus locales?</h2>
      <p>Usted es la única persona de su negocio. Puede borrar la dirección de: ${esc(C.yLista(locales))}.</p>
      <p>${suyos.length === 1 ? 'Se cierra 1 aviso' : `Se cierran ${suyos.length} avisos`} y ${citas === 1 ? 'se cancela 1 cita' : `se cancelan ${citas} citas`} en el local.</p>
      <p>Quedan el nombre de su negocio, ${esc(n.nombre)}, su razón social y su RUC, ${esc(C.E.ruc)}.</p>
      <p>La dirección sigue en las copias de cada noche, unos ${D.diasEnLasCopias} días. Puede ser más si dejan de salir. También sigue en lo ya impreso o compartido.</p>
      <p><b>Esto no se puede deshacer.</b></p>
      <div class="fila-botones"><button class="btn btn-3" data-accion="locales-borrar">Sí, borrar la dirección</button><button class="btn btn-3" data-accion="locales-dejar">No, dejarla</button></div></section>`;
  }
  // Con un negocio, lo mismo que la web: sus tarjetas, en su orden y con sus textos (talento.cuenta y talento.olvidarme).
  // «Escríbanos» todavía no está ahí: la suma R39. «Salir» es discreto (EX-18); en la web todavía es un enlace.
  // Lo que aparece o queda tras responder se trae a la vista y recibe el foco: el botón que se tocó ya no está (EX-18).
  function llevarA(selector) {
    const el = document.querySelector(selector);
    el?.focus({ preventScroll: true });
    el?.scrollIntoView({ block: 'start' });
  }
  function cuentaDelNegocio() {
    const n = C.neg(D.negocioSesion), duena = C.E.equipo.find((x) => x.nombre === n.duena), sinLocales = C.E.sinLocales;
    const dato = (rotulo, valor) => `<div class="dato"><dt>${rotulo}</dt><dd>${esc(valor)}</dd></div>`;
    return {
      titulo: 'Mi cuenta', corto: 'Mi cuenta',
      html: `<div class="pagina pagina-angosta cuenta-negocio">
        <div class="enc"><div><h1>Mi cuenta</h1><p class="enc__bajada">Cómo entra, su negocio, cómo se ve Talento y sus datos.</p></div></div>
        <section class="tarjeta bloque"><h2>Cómo entra</h2><div class="fila-c"><span class="cuadro">${ic('entrar')}</span><div><b>Con su cuenta de Google</b><p class="chico">${esc(duena.nombre)}</p><p class="chico medio">${esc(duena.correo)}</p><p class="chico medio">No usa contraseña: menos cosas que olvidar y menos que le puedan robar. Su correo de Google se cambia en Google.</p></div></div></section>
        <section class="tarjeta bloque"><h2 id="su-negocio-titulo" tabindex="-1">Su negocio</h2>
          <dl class="datos">${dato('Razón social', n.nombre)}${dato('RUC', C.E.ruc)}${sinLocales ? '' : C.sedes(n.id).map((l) => dato('Local', `${l.nombre}, ${l.direccion}`) + dato('Distrito', C.donde(l))).join('')}</dl>
          ${C.sePuedeCorregir() ? C.CORREGIR_RUC : ''}
          <p class="chico medio">${sinLocales ? 'Su negocio no tiene locales. Sume un local para publicar avisos.' : 'Su negocio ya está registrado. Publique sus avisos de trabajo desde «Mis avisos».'}</p>
          <div class="fila-botones">${sinLocales ? `<button class="btn btn-1" data-accion="sede-nueva">${ic('mas')}Sumar un local</button><a class="btn btn-2" href="#mis-avisos">Mis avisos</a>` : '<a class="btn btn-1" href="#mis-avisos">Mis avisos</a>'}</div></section>
        <section class="tarjeta bloque"><h2>Si busca trabajo</h2><p>Arme su perfil una vez y postule a los trabajos que le interesen.</p>
          <div class="fila-botones"><a class="btn btn-2" href="#perfil">${ic('usuario')}Mi perfil</a><a class="btn btn-2" href="#postulaciones">${ic('enviar')}Mis postulaciones</a></div></section>
        ${apariencia()}
        <section class="tarjeta bloque"><h2>Olvidar mis datos de Talento</h2><p>Borramos su perfil y lo que envió en sus postulaciones. Los negocios dejan de ver sus datos.</p>
          <div class="fila-botones"><button class="btn btn-2" data-accion="olvidarme">Olvidar mis datos</button></div></section>
        ${preguntaPorLocales(n)}
        <div>${C.discreto('salir', 'Salir de su cuenta', { accion: 'salir' })}</div>
      </div>`,
    };
  }
  C.V.cuenta = () => {
    if (C.E.rol === 'negocio') return cuentaDelNegocio();
    const E = C.E, a = (E.ajustes = E.ajustes || { msgWa: true, msgCorreo: true, nuevosCorreo: true, nuevosWa: false, quien: 'postulo' });
    const casilla = (k, t) => `<label class="casilla"><input type="checkbox" data-cambio="ajuste" data-k="${k}"${a[k] ? ' checked' : ''}><span>${t}</span></label>`;
    return {
      titulo: 'Mi cuenta', corto: 'Mi cuenta',
      html: `<div class="pagina pagina-angosta">
        <div class="enc"><div><h1>Mi cuenta</h1><p class="enc__bajada">Los cambios se guardan solos.</p></div></div>
        <section class="tarjeta bloque"><h2>Cómo le avisamos</h2>
          <div class="campo"><span class="rotulo-campo">Cuando un negocio le escribe o le invita a una entrevista</span><div class="fichas-casillas">${casilla('msgWa', 'Por WhatsApp')}${casilla('msgCorreo', 'Por correo')}</div></div>
          <div class="campo"><span class="rotulo-campo">Cuando sale un aviso de sus búsquedas</span><div class="fichas-casillas">${casilla('nuevosCorreo', 'Por correo')}${casilla('nuevosWa', 'Por WhatsApp')}</div></div>
        </section>
        <section class="tarjeta bloque"><h2>Quién ve su perfil</h2>
          ${C.pildoras('quien-ve', [{ v: 'postulo', t: 'Solo donde postulo' }, { v: 'verificados', t: 'Negocios verificados' }], a.quien, { leyenda: 'Quién ve su perfil', cambio: 'quien-ve' })}
          <p class="chico medio">${a.quien === 'postulo' ? 'Su perfil solo lo ven los negocios donde usted postula.' : 'Los negocios verificados que buscan gente pueden verlo e invitarle a postular.'}</p>
        </section>
        <section class="tarjeta bloque"><h2>Cómo entra</h2><div class="fila-c"><span class="cuadro">${ic('telefono')}</span><div><b>Con su celular, ${esc(E.persona.celular)}</b><p class="chico medio">Le llega un código cada vez. No usa contraseña.</p></div><button class="btn btn-3 btn-chico" data-accion="no-maqueta">Cambiar</button></div></section>
        ${apariencia()}
        <section class="tarjeta bloque"><h2>Escríbanos</h2>${C.formContacto('cuenta-contacto')}</section>
        <section class="tarjeta bloque"><h2>Sus datos</h2><p class="chico medio">Puede pedir una copia de todo lo que Talento guarda de usted, o cerrar su cuenta.</p>
          <div class="fila-botones"><button class="btn btn-3" data-accion="descargar-datos">${ic('documento')}Pedir mis datos</button><button class="enlace enlace-peligro" data-accion="cerrar-cuenta">Cerrar mi cuenta</button></div></section>
      </div>`,
    };
  };

  // ---------- Una página que no existe ----------
  // Producción la muestra con estado 404 a quien entra a una dirección que no existe
  // (prototipos/talento/empaquetar.py arma 404.html) y dentro de Talento, en una ruta que no
  // está. No culpa a la persona: lo más probable es un enlace que llegó cortado por WhatsApp o
  // una letra de más. Arriba va la escena de la página de error del sitio, en un recuadro oscuro:
  // el gato de la marca persigue un ovillo, se duerme y se va detrás de una luciérnaga. La dibuja
  // y la mueve prototipos/talento/gato-error.js, el mismo archivo que usa producción.
  C.V['no-existe'] = () => ({
    titulo: 'Esta página no existe',
    html: `<div class="pagina no-existe">
        <div class="no-existe__escena" data-tema="oscuro">${window.TalentoGatoError.dibujo}</div>
        <h1>Esta página no existe</h1>
        <p class="no-existe__texto">Puede que el enlace le haya llegado cortado o que a la dirección le sobre una letra. Los avisos siguen en su lugar.</p>
        <div class="fila-botones"><a class="btn btn-1" href="#avisos">Ver los avisos</a></div>
        <p class="no-existe__nota">Si un negocio le mandó este enlace, pídale que se lo vuelva a enviar.</p>
      </div>`,
    despues: (raiz) => window.TalentoGatoError.iniciar(raiz.querySelector('.gato-error')),
  });

  // ---------- La página pública de un negocio ----------
  C.V.negocio = (id) => {
    const E = C.E, n = C.neg(id) || D.negocios[0];
    const abiertos = E.avisos.filter((a) => a.negocio === n.id && !a.estado);
    const sellos = Object.keys(n.sellos).length, sigue = E.sigue.includes(n.id);
    const cab = `<div class="neg-cab"><span class="avatar avatar-56">${C.marcaDe(n)}</span><div><h1>${esc(C.nombreDe(n))}</h1><p class="bajada">${esc(n.rubro)} en ${esc(C.yLista([...new Set(C.sedes(n.id).map((x) => x.distrito))]))}. En Talento desde ${esc(n.desde)}.</p>${razonSocial(n, 'bajada')}
      <div class="etiquetas">${n.ruc ? `<span class="etiqueta ok">${ic('escudo')}RUC verificado</span>` : `<span class="etiqueta">${ic('escudo')}Aún sin RUC verificado</span>`}<span class="etiqueta">${ic('usuarios')}${n.gente} personas trabajan aquí</span></div></div>
      ${E.rol === 'persona' ? `<button class="btn ${sigue ? 'btn-3' : 'btn-2'}" data-accion="seguir" data-id="${n.id}" aria-pressed="${sigue}">${ic(sigue ? 'check' : 'campana')}${sigue ? 'Lo sigue' : 'Seguir'}</button>` : ''}</div>`;
    const sellosLista = Object.entries(n.sellos).map(([k, v]) => { const s = D.sellos[k]; return `<li>${ic(s.icono, 'ic-16')}<span><b>${s.nombre}.</b> ${esc(s.base.replace(/\{(\w+)\}/g, (_, x) => v[x]))}.</span></li>`; }).join('');
    const puestos = n.sellos.puestos;
    return {
      titulo: C.nombreDe(n), corto: C.nombreDe(n),
      banda: `<section class="banda-v" data-tema="oscuro"><div class="banda-v__dentro">${cab}</div></section>`,
      html: `<div class="pagina">
        
        <div class="cifras">
          <div class="cifra-c"><span class="rotulo">Responde</span><b class="cifra">${n.responde ? n.responde.pct + ' %' : 'Nuevo'}</b><span class="chico medio">${n.responde ? `en ${n.responde.dias} días en promedio` : 'aún sin promedio'}</span></div>
          <div class="cifra-c"><span class="rotulo">Avisos con contratación</span><b class="cifra">${puestos ? `${puestos.con} de ${puestos.de}` : '—'}</b><span class="chico medio">${puestos ? 'terminaron en una contratación' : 'aún sin datos'}</span></div>
          <div class="cifra-c"><span class="rotulo">Sellos</span><b class="cifra">${sellos}</b><span class="chico medio">confirmados por su gente</span></div>
          <div class="cifra-c"><span class="rotulo">Avisos abiertos</span><b class="cifra">${abiertos.length}</b><span class="chico medio">hoy</span></div>
        </div>
        <div class="dos-col">
          <div class="bloque">
            ${C.fotos(n)}
            <section class="tarjeta bloque"><h2>Quiénes son</h2><p>${esc(n.historia)}</p></section>
            <section class="tarjeta bloque"><h2>Un día de trabajo</h2><p>${esc(n.dia)}</p>${n.extra.length ? `<div class="etiquetas">${n.extra.map((x) => `<span class="etiqueta">${ic('check')}${esc(x)}</span>`).join('')}</div>` : ''}</section>
            <section class="bloque"><h2>Avisos abiertos</h2>${abiertos.length ? `<div class="rejilla-av">${abiertos.map((a) => C.tarjetaAviso(a)).join('')}</div>` : '<p class="vacio tarjeta">Hoy no tiene avisos abiertos.</p>'}</section>
          </div>
          <aside class="pegado"><section class="tarjeta bloque"><h3>Cómo trata a su gente</h3>${sellosLista ? `<ul class="sellos">${sellosLista}</ul>` : '<p class="chico medio">Todavía no tiene sellos.</p>'}<p class="chico suave">Los sellos salen de lo que confirman las personas que trabajaron aquí. No se compran.</p></section></aside>
        </div></div>`,
    };
  };

  // ---------- Entrar ----------
  // Con Google o con el correo y un código (R47), en tres pasos: el correo, el código y, la primera vez, el nombre.
  // Los errores y la espera se prueban en ../talento-entrar-con-correo/. Aquí cualquier código de 6 números entra.
  const entrada = { tipo: 'persona', correo: '' };
  const campoDeEntrada = (id, etiqueta, atributos, ayuda = '') => `<div class="campo"><label for="${id}">${etiqueta}</label><input class="entrada" id="${id}" data-entrada="entrar-escribe" ${atributos}>${ayuda ? `<p class="ayuda">${ayuda}</p>` : ''}</div>`;
  const PASOS_DE_ENTRAR = {
    codigo: () => ({
      titulo: 'Revise su correo', corto: 'Entrar',
      html: `<div class="pagina pagina-entrar"><div class="tarjeta bloque">
        <div><h1>Revise su correo</h1><p class="medio">Enviamos un código de 6 números a ${esc(entrada.correo || 'carlos@example.com')}.</p></div>
        <form class="bloque" data-enviar="entrar-codigo" novalidate>
          <div class="campo"><label for="en-codigo">Su código</label>
            <div class="codigo-e">${'<span aria-hidden="true"></span>'.repeat(6)}<input id="en-codigo" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" data-entrada="entrar-codigo" aria-describedby="en-codigo-ayuda"></div>
            <p class="ayuda" id="en-codigo-ayuda">Vale 10 minutos. Si no lo ve, mire en «Spam» o «No deseado».</p></div>
          <button class="btn btn-1 btn-ancho" type="submit">Entrar</button>
        </form>
        <div class="entrar-otro"><span class="medio">Puede pedir otro en 0:42</span><a class="enlace" href="#${entrada.tipo === 'negocio' ? 'entrar-negocio' : 'entrar'}">Usar otro correo</a></div>
      </div></div>`,
    }),
    nombre: () => ({
      titulo: '¿Cómo se llama?', corto: 'Entrar',
      html: `<div class="pagina pagina-entrar"><div class="tarjeta bloque">
        <div><h1>¿Cómo se llama?</h1><p class="medio">Así cada quien sabe con quién trata. Se lo preguntamos una sola vez.</p></div>
        <form class="bloque" data-enviar="entrar-nombre" novalidate>
          ${campoDeEntrada('en-nombre', 'Nombre y apellido', 'autocomplete="name" autocapitalize="words" maxlength="120"')}
          <button class="btn btn-1 btn-ancho" type="submit">Seguir</button>
        </form>
      </div></div>`,
    }),
  };
  C.V.entrar = (param) => {
    if (PASOS_DE_ENTRAR[param]) return PASOS_DE_ENTRAR[param]();
    const tipo = param === 'negocio' ? 'negocio' : 'persona';
    entrada.tipo = tipo;
    return {
      titulo: 'Entrar', corto: 'Entrar',
      html: `<div class="pagina pagina-entrar"><div class="tarjeta bloque">
        <div>${C.lema(tipo)}<h1>Entre a Coddvisor Talento</h1><p class="medio">${tipo === 'negocio' ? 'Publique sus avisos de trabajo y conozca a quienes postulan.' : 'Postular no le cuesta nada. Vea en qué va cada postulación.'}</p></div>
        ${C.pildoras('quien', [{ v: 'persona', t: 'Busco trabajo' }, { v: 'negocio', t: 'Busco gente' }], tipo, { leyenda: '¿Qué busca?', cambio: 'entrar-tipo' })}
        <div><p class="chico medio">Antes de entrar, lea cómo usamos sus datos.</p>${C.discreto('candado', 'Aviso de privacidad', { href: D.enlaces.privacidad, datos: 'target="_blank" rel="noopener"' })}</div>
        <button class="btn btn-3 btn-ancho" data-accion="entrar-google" data-tipo="${tipo}">${ic('google')}Continuar con Google</button>
        <div class="o-sep"><span>o con su correo</span></div>
        <form class="bloque" data-enviar="entrar" novalidate>
          ${campoDeEntrada('en-correo', 'Su correo', `type="email" inputmode="email" autocomplete="email" autocapitalize="none" spellcheck="false" value="${esc(entrada.correo)}"`, 'Le llega un código de 6 números. No necesita contraseña.')}
          <button class="btn btn-1 btn-ancho" type="submit">Enviarme el código</button>
        </form>
      </div></div>`,
    };
  };
  /** Lo que falta en un paso de la entrada se dice debajo de su campo, y el foco va a él. */
  const faltaEnLaEntrada = (campo, texto) => {
    const caja = campo.closest('.campo');
    caja.querySelector('.error-campo')?.remove();
    campo.setAttribute('aria-invalid', 'true');
    caja.insertAdjacentHTML('beforeend', `<p class="error-campo" role="alert">${ic('alerta', 'ic-16')}${texto}</p>`);
    campo.focus();
  };

  // ---------- Acciones ----------
  const entrarComo = (tipo) => {
    const E = C.E;
    E.rol = tipo;
    const d = E.despues; E.despues = '';
    if (tipo === 'persona' && d.startsWith('postular-')) { const id = d.slice(9); C.ir('aviso-' + id); setTimeout(() => abrirPostular(id), 80); }
    else C.ir(tipo === 'negocio' ? 'panel' : 'avisos');
    C.toast(tipo === 'negocio' ? 'Entró como Rosa, de Panadería Trigo Dorado.' : 'Entró como Carlos. En la maqueta no se envía ningún código.');
  };
  Object.assign(C.A, {
    sel: (el) => { if (C.ancho() >= 980 && C.leer().ruta === 'avisos') { C.E.sel = el.dataset.id; C.render(); } else C.ir('aviso-' + el.dataset.id); },
    guardar: (el) => {
      const E = C.E, id = el.dataset.id;
      if (E.rol !== 'persona') { C.toast('Entre para guardar avisos y verlos desde cualquier celular.', { accion: 'Entrar', fn: () => C.ir('entrar'), icono: 'info' }); return; }
      const i = E.guardados.indexOf(id);
      if (i >= 0) { E.guardados.splice(i, 1); C.render(); C.toast('Lo quitó de guardados.', { accion: 'Deshacer', fn: () => { E.guardados.push(id); C.render(); } }); }
      else { E.guardados.push(id); C.render(); C.toast('Guardado. Le avisamos si está por vencer.'); }
    },
    compartir: (el) => { const url = C.direccion(C.aviso(el.dataset.id)); try { navigator.clipboard?.writeText('https://' + url); } catch { /* sin portapapeles */ } C.toast(`Enlace copiado: ${url}. Péguelo en WhatsApp.`); },
    postular: (el) => abrirPostular(el.dataset.id),
    'enviar-postulacion': (el) => {
      const E = C.E, panel = C.capaArriba(), a = C.aviso(el.dataset.id);
      panel.querySelectorAll('.error-campo').forEach((x) => x.remove());
      panel.querySelectorAll('[aria-invalid]').forEach((x) => x.removeAttribute('aria-invalid'));
      // Lo que falta, de arriba abajo: la opción, las respuestas y aceptar lo que el negocio verá. Nada viene elegido.
      const falta = [], pedir = (campo, junto, texto) => {
        campo.setAttribute('aria-invalid', 'true');
        junto.insertAdjacentHTML('afterend', `<p class="error-campo">${ic('alerta', 'ic-16')}${texto}</p>`);
        falta.push(campo);
      };
      const opciones = panel.querySelector('#opciones-postular'), acepta = panel.querySelector('#acepta-postular');
      if (opciones && !opciones.querySelector('input:checked')) pedir(opciones.querySelector('input'), opciones, 'Elija una opción.');
      panel.querySelectorAll('[data-pregunta]').forEach((t) => { if (!t.value.trim()) pedir(t, t, 'Escriba una respuesta corta. Ayuda al negocio a decidir.'); });
      if (!acepta.checked) pedir(acepta, acepta.closest('label'), 'Para postular, marque que acepta.');
      const acepto = C.pedirTerminos(panel, 'postular');
      if (falta.length) { falta[0].focus(); return; }
      if (!acepto) return;
      C.aceptarTerminos('persona');
      const id = 'p' + (E.postulaciones.length + 1 + Math.floor(Math.random() * 900));
      const opcion = Number(panel.querySelector('input[name=opcion-pago]:checked')?.value ?? 0);
      E.postulaciones.push({ id, aviso: a.id, opcion, etapa: 'enviada', hace: 0, sigue: `Le responden a más tardar el ${C.fecha(D.plazoRespuesta)}.`, chat: [] });
      C.cerrar();
      C.render();
      C.toast(C.neg(a.negocio).rucDePersonaNatural ? 'Postulación enviada.' : `Postulación enviada a ${C.neg(a.negocio).corto}.`, { accion: 'Ver', fn: () => C.ir('postulacion-' + id) });
    },
    'mas-trabajos': () => C.traerMas(filtrar(filtroActual()), D.paginaDeTrabajos),
    // RF-TAL-40: cada cambio del filtro cambia la dirección, y la lista se dibuja desde ella.
    'quitar-filtros': () => { enfocar = '#lista-titulo'; C.ir('avisos'); },
    'quitar-distrito': () => { enfocar = '#bl-distrito'; C.ir(direccionDe({ ...filtroActual(), distrito: '' })); },
    'lista-distrito': (el) => { enfocar = '#lista-titulo'; C.ir(direccionDe({ ...filtroActual(), distrito: el.dataset.id })); },
    olvidarme: () => C.abrirDialogo({
      titulo: '¿Olvidar sus datos de Talento?',
      cuerpo: '<p>Se borra: su perfil, lo que envió a cada negocio y la historia de sus postulaciones.</p><p>No se borra: si es parte de un negocio, su nombre y su correo siguen en los registros de ese negocio.</p><p><b>Esto no se puede deshacer.</b></p>',
      pie: '<button class="btn btn-3" data-accion="cerrar">Volver</button><button class="btn btn-3" data-accion="olvidarme-si">Sí, olvidar mis datos</button>',
    }),
    'olvidarme-si': () => { C.cerrar(); if (C.E.rol === 'negocio') { C.E.pideOlvido = true; C.render(); llevarA(document.querySelector('#olvidar-locales-titulo') ? '#olvidar-locales-titulo' : '[data-accion="olvidarme"]'); } C.toast('En la maqueta no se borra nada. En el sistema, aquí se borran sus datos de Talento.', { icono: 'info' }); },
    'locales-dejar': () => { C.E.pideOlvido = false; C.render(); llevarA('#su-negocio-titulo'); },
    'locales-borrar': () => { C.E.pideOlvido = false; C.E.sinLocales = true; C.render(); llevarA('#su-negocio-titulo'); C.toast('En la maqueta no se borra nada. Así queda Mi cuenta de un negocio sin locales.', { icono: 'info' }); },
    'confirmar-cita': (el) => { const p = C.E.postulaciones.find((x) => x.id === el.dataset.id); p.confirmada = true; C.render(); C.toast('Confirmado. El negocio ya sabe que va.'); },
    'no-puedo': (el) => C.abrirDialogo({
      titulo: 'Proponer otro día',
      cuerpo: `<p class="medio">Le enviamos su propuesta al negocio. La cita se mantiene hasta que respondan.</p>
        <div class="rejilla-2"><div class="campo"><label for="np-dia">Día</label><select class="entrada" id="np-dia">${[2, 3, 4, 5].map((d) => `<option value="${d}">${C.fecha(d)}</option>`).join('')}</select></div>
        <div class="campo"><label for="np-hora">Hora</label><select class="entrada" id="np-hora">${['9:00', '10:00', '11:30', '15:00', '16:00'].map((h) => `<option>${h}</option>`).join('')}</select></div></div>`,
      pie: `<button class="btn btn-3" data-accion="cerrar">Volver</button><button class="btn btn-1" data-accion="proponer" data-id="${el.dataset.id}">Enviar propuesta</button>`,
    }),
    proponer: (el) => {
      const p = C.E.postulaciones.find((x) => x.id === el.dataset.id), c = C.capaArriba();
      p.chat.push({ de: 'yo', t: `¿Podemos pasar la entrevista al ${C.fecha(+c.querySelector('#np-dia').value)} a las ${c.querySelector('#np-hora').value}?`, ahora: true });
      C.cerrar(); C.render(); C.toast('Propuesta enviada. Le avisamos cuando respondan.');
    },
    'plantilla-p': (el) => { const i = document.getElementById('msg-p'); if (i) { i.value = el.dataset.t; C.ENTRADAS.mensaje(i); i.focus(); } },
    reportar: () => C.abrirDialogo({
      titulo: 'Reportar un pedido de dinero',
      cuerpo: `<p>Revisamos el caso en un día hábil. Mientras tanto, no pague nada ni envíe sus datos bancarios.</p>
        <div class="campo"><label for="rep-t">Qué pasó <span class="suave">(opcional)</span></label><textarea class="entrada" id="rep-t" rows="3" placeholder="Por ejemplo: me pidieron pagar el uniforme por Yape"></textarea></div>`,
      pie: '<button class="btn btn-3" data-accion="cerrar">Volver</button><button class="btn btn-1" data-accion="reporte-ok">Enviar reporte</button>',
    }),
    // Reportar un aviso (RF-TAL-17), como el de producción (R12, T55): sus textos (talento.reportes.*), sin cuenta también, con
    // un motivo de la lista cerrada en píldoras y sin texto libre. El diálogo no lleva botón ámbar: el de la página es «Postular» (EX-10).
    'reportar-aviso': () => C.abrirDialogo({
      titulo: '¿Por qué reporta este aviso?',
      cuerpo: `<p>El negocio no sabrá quién lo reportó. Nuestro equipo lo va a revisar.</p>
        <p class="error-campo" id="rep-err" role="alert" hidden>${ic('alerta', 'ic-16')}Elija el motivo que mejor lo describe.</p>
        ${C.pildoras('motivo-reporte', D.motivosDeReporte.map((m) => ({ v: m.clave, t: m.texto })), '', { leyenda: 'Motivo del reporte' })}`,
      pie: '<button class="btn btn-3" data-accion="cerrar">Volver</button><button class="btn btn-2" data-accion="reportar-aviso-si">Enviar el reporte</button>',
    }),
    'reportar-aviso-si': () => {
      const c = C.capaArriba();
      if (!c.querySelector('input[name="motivo-reporte"]:checked')) { c.querySelector('#rep-err').hidden = false; c.querySelector('input').focus(); return; }
      C.cerrar(); C.toast('Recibimos su reporte. Gracias por avisarnos.');
    },
    'reporte-ok': () => { C.cerrar(); C.toast('Reporte enviado. Gracias por avisar.'); },
    retirar: (el) => C.abrirDialogo({
      titulo: '¿Retirar su postulación?',
      cuerpo: `<p class="medio">El negocio deja de ver sus datos y se libera un lugar de sus ${D.cupo}. No podrá volver a postular a este aviso.</p>
        <div class="campo"><span class="rotulo-campo">¿Por qué la retira? (opcional)</span>${C.pildoras('motivo-r', [{ v: 'otro', t: 'Encontré otro trabajo' }, { v: 'horario', t: 'El horario ya no me sirve' }, { v: 'lejos', t: 'Me queda lejos' }, { v: 'nodecir', t: 'Prefiero no decir' }], 'nodecir', { leyenda: 'Motivo' })}</div>`,
      pie: `<button class="btn btn-3" data-accion="cerrar">Volver</button><button class="btn btn-1" data-accion="retirar-si" data-id="${el.dataset.id}">Retirar postulación</button>`,
    }),
    'retirar-si': (el) => {
      const p = C.E.postulaciones.find((x) => x.id === el.dataset.id);
      p.etapa = 'cerrada'; p.cierre = 'Usted la retiró.'; p.paso = `Se liberó un lugar: tiene ${C.abiertas().length} de ${D.cupo} abiertas.`;
      C.cerrar(); C.render();
      // Retirar revoca el permiso sobre sus datos: no se deshace (RF-TAL-09).
      C.toast('Retiró su postulación.');
    },
    // Quitar de su lista lo que ya terminó (RF-TAL-09). No le quita volver a postular si el aviso vuelve (RF-TAL-08).
    'quitar-p': (el) => {
      const p = C.E.postulaciones.find((x) => x.id === el.dataset.id);
      C.abrirDialogo({
        titulo: '¿Quitarla de su lista?',
        cuerpo: `<p class="medio">Borramos la copia de lo que envió y su celular.${['cerro', 'vencio'].includes(C.lectura(p)) ? ' Si el aviso se publica otra vez, puede postular de nuevo.' : ''}</p>`,
        pie: `<button class="btn btn-3" data-accion="cerrar">Volver</button><button class="btn btn-1" data-accion="quitar-p-si" data-id="${p.id}">Quitar de mi lista</button>`,
      });
    },
    'quitar-p-si': (el) => { C.E.postulaciones.find((x) => x.id === el.dataset.id).quitada = true; C.cerrar(); C.ir('postulaciones'); C.toast('La quitamos de su lista.'); },
    curso: () => C.toast('En la maqueta no se abre el curso.', { icono: 'info' }),
    'valorar-negocio': () => {
      const q = (k, t) => `<div class="campo"><span class="rotulo-campo">${t}</span>${C.pildoras(k, [{ v: 'si', t: 'Sí' }, { v: 'no', t: 'No' }, { v: 'ns', t: 'No sé' }], 'si', { leyenda: t })}</div>`;
      C.abrirDialogo({
        titulo: 'Valorar al Minimarket Don Pancho',
        cuerpo: `${q('v1', '¿Le pagaron completo y a tiempo?')}${q('v2', '¿Estuvo en planilla desde el primer día?')}${q('v3', '¿Se cumplió el horario acordado?')}${q('v4', '¿Le enseñaron algo nuevo o le subieron de puesto?')}
          <div class="campo"><label for="v-t">Algo más <span class="suave">(opcional)</span></label><textarea class="entrada" id="v-t" rows="2"></textarea></div>
          <p class="chico medio">Se publica cuando el negocio también valore, o en 14 días. Nadie ve su nombre junto a sus respuestas.</p>`,
        pie: '<button class="btn btn-3" data-accion="cerrar">Volver</button><button class="btn btn-1" data-accion="valorar-ok">Guardar valoración</button>',
      });
    },
    'valorar-ok': () => { C.E.hecho.valoro = true; C.cerrar(); C.render(); C.toast('Valoración guardada. Gracias.'); },
    'nueva-busqueda': () => C.abrirPanel({
      titulo: 'Crear una búsqueda',
      cuerpo: `<form id="form-busq" class="bloque" data-enviar="busqueda">
        <div class="campo"><label for="nb-que">Qué busca</label><input class="entrada" id="nb-que" name="que" placeholder="Por ejemplo: caja" list="nb-lista"><datalist id="nb-lista">${D.masPedidos.map((x) => `<option value="${x}">`).join('')}</datalist></div>
        <div class="campo"><label for="nb-donde">Dónde</label><select class="entrada" id="nb-donde" name="donde"><option>Los Olivos y alrededores</option><option>Toda Lima</option></select></div>
        <div class="campo"><span class="rotulo-campo">Cada cuánto</span>${C.pildoras('cada', [{ v: 'Apenas salga', t: 'Apenas salga' }, { v: 'Una vez al día', t: 'Una vez al día' }, { v: 'Una vez a la semana', t: 'Una vez a la semana' }], 'Una vez al día', { leyenda: 'Cada cuánto' })}</div>
        <div class="campo"><span class="rotulo-campo">Por dónde</span><label class="casilla"><input type="checkbox" name="canal" value="En la página" checked disabled><span>En Talento</span></label><label class="casilla"><input type="checkbox" name="canal" value="Por correo" checked><span>Por correo</span></label><label class="casilla"><input type="checkbox" name="canal" value="Por WhatsApp"><span>Por WhatsApp</span></label></div>
      </form>`,
      pie: '<button class="btn btn-3" data-accion="cerrar">Cancelar</button><button class="btn btn-1" type="submit" form="form-busq">Guardar búsqueda</button>',
    }),
    'menu-busqueda': (el) => { const x = C.E.alertas[+el.dataset.i]; C.abrirMenu(el, C.itemMenu({ t: x.pausa ? 'Reanudar' : 'Pausar', ic: 'reloj', accion: 'pausar-busqueda', datos: `data-i="${el.dataset.i}"` }) + C.itemMenu({ t: 'Quitar', ic: 'x', accion: 'quitar-busqueda', datos: `data-i="${el.dataset.i}"`, peligro: true })); },
    'pausar-busqueda': (el) => { const x = C.E.alertas[+el.dataset.i]; x.pausa = !x.pausa; C.render(); C.toast(x.pausa ? 'Búsqueda en pausa.' : 'Búsqueda reanudada.'); },
    'quitar-busqueda': (el) => { const E = C.E, i = +el.dataset.i, x = E.alertas.splice(i, 1)[0]; C.render(); C.toast('Búsqueda quitada.', { accion: 'Deshacer', fn: () => { E.alertas.splice(i, 0, x); C.render(); } }); },
    ficha: (el) => el.setAttribute('aria-pressed', el.getAttribute('aria-pressed') !== 'true'),
    'trabajo-sumar': () => {
      const caja = document.getElementById('pf-trabajos');
      if (caja.children.length >= D.trabajosMax) { C.toast(`Con ${D.trabajosMax} trabajos ya se entiende su camino.`, { icono: 'info' }); return; }
      const oficios = [...new Set([...C.E.persona.oficios, ...D.masPedidos])];
      caja.insertAdjacentHTML('beforeend', filaTrabajo({ puesto: oficios[0], rubro: D.rubros[0], tiempo: D.tiempos[0] }, oficios));
      caja.lastElementChild.querySelector('select').focus();
    },
    'trabajo-quitar': (el) => el.closest('.trabajo').remove(),
    'doc-quitar': (el) => {
      const p = C.E.persona, d = p.documentos.find((x) => x.id === el.dataset.id);
      d.estado = 'eliminado'; C.guardar(); document.getElementById('pf-docs').innerHTML = htmlDocs(p);
      C.toast(`Quitamos ${d.tipo.toLowerCase()}.`, { accion: 'Deshacer', fn: () => { delete d.estado; C.guardar(); const el2 = document.getElementById('pf-docs'); if (el2) el2.innerHTML = htmlDocs(p); } });
    },
    'cv-quitar': () => {
      const p = C.E.persona, antes = p.cv; p.cv = null; C.guardar(); document.getElementById('pf-cv').innerHTML = htmlCv(p);
      C.toast('Quitamos su CV. Al postular, el negocio ve su perfil.', { accion: 'Deshacer', fn: () => { p.cv = antes; C.guardar(); const el = document.getElementById('pf-cv'); if (el) el.innerHTML = htmlCv(p); } });
    },
    'descargar-datos': () => C.toast('En la maqueta no se descarga. En el sistema, el archivo llega a su correo en un día.', { icono: 'info' }),
    'cerrar-cuenta': () => C.abrirDialogo({
      titulo: '¿Cerrar su cuenta?',
      cuerpo: `<p>Se retiran sus ${C.abiertas().length} postulaciones abiertas y los negocios dejan de ver su perfil. Puede volver a entrar con su celular durante 30 días y recuperar todo.</p>`,
      pie: '<button class="btn btn-3" data-accion="cerrar">Volver</button><button class="btn btn-1" data-accion="cerrar-cuenta-si">Cerrar mi cuenta</button>',
    }),
    'cerrar-cuenta-si': () => { C.cerrar(); C.toast('En la maqueta no se cierra nada. En el sistema, aquí se cierra su cuenta.', { icono: 'info' }); },
    seguir: (el) => { const E = C.E, id = el.dataset.id, i = E.sigue.indexOf(id); if (i >= 0) E.sigue.splice(i, 1); else E.sigue.push(id); C.render(); C.toast(i >= 0 ? 'Dejó de seguir a este negocio.' : 'Le avisamos cuando publique un aviso nuevo.'); },
    'entrar-google': (el) => entrarComo(el.dataset.tipo),
  });
  Object.assign(C.CAMBIOS, {
    'lista-oficio': (el) => { enfocar = '#bl-oficio'; C.ir(direccionDe({ ...filtroActual(), oficio: el.value })); },
    'filtro-p': (el, e) => { C.E.filtroP = e.target.value; C.render(); },
    'entrar-tipo': (el, e) => C.ir(e.target.value === 'negocio' ? 'entrar-negocio' : 'entrar'),
    ajuste: (el) => { C.E.ajustes[el.dataset.k] = el.checked; C.guardar(); C.toast('Guardado.'); },
    'doc-subir': (el) => {
      const file = el.files[0]; el.value = ''; if (!file) return;
      const p = C.E.persona, mal = problemaArchivo(file, D.documentos);
      if (mal) { C.toast(mal, { icono: 'alerta' }); return; }
      if (docsVivos(p).length >= D.documentos.max) { C.toast(`Ya tiene ${D.documentos.max} documentos. Quite uno para subir otro.`, { icono: 'info' }); return; }
      const fecha = document.getElementById('pf-doc-vence').value;
      p.documentos.push({ id: 'd' + Date.now().toString(36), nombre: file.name, tipo: document.getElementById('pf-doc-tipo').value, kb: Math.max(1, Math.round(file.size / 1024)), vence: fecha ? C.diasHasta(fecha) : null });
      C.guardar(); document.getElementById('pf-docs').innerHTML = htmlDocs(p); document.getElementById('pf-doc-vence').value = '';
      C.toast('Documento guardado.');
    },
    'cv-subir': (el) => { const file = el.files[0]; el.value = ''; if (file) subirCv(file); },
    // Pintar rehace la página: el foco vuelve a la elegida, para seguir con las flechas.
    apariencia: (el, e) => { C.ponerTema(e.target.value); document.querySelector('[name="apariencia"]:checked')?.focus(); },
    'quien-ve': (el, e) => { C.E.ajustes.quien = e.target.value; C.render(); C.toast('Guardado.'); },
  });
  Object.assign(C.ENTRADAS, {
    // Al escribir se va el error.
    'entrar-escribe': (el) => { el.removeAttribute('aria-invalid'); el.closest('.campo').querySelector('.error-campo')?.remove(); },
    // Un solo campo con sus casillas dibujadas detrás: se pega entero. Al sexto número entra solo.
    'entrar-codigo': (el) => {
      el.value = el.value.replace(/\D/g, '').slice(0, 6);
      el.parentElement.querySelectorAll('span').forEach((s, i) => { s.textContent = el.value[i] ?? ''; });
      if (el.value.length === 6) C.ENVIOS['entrar-codigo']();
    },
    // El distrito se busca en la lista oficial al escribir unas letras. Escribir no cambia la lista: la cambia elegir uno. Borrar
    // todo el campo quita el distrito.
    'lista-distrito': (el) => {
      const letras = el.value.trim(), lista = document.getElementById('bl-distrito-lista');
      if (!letras) {
        lista.innerHTML = '';
        if (filtroActual().distrito) { enfocar = '#bl-distrito'; C.ir(direccionDe({ ...filtroActual(), distrito: '' })); }
        return;
      }
      const hallados = C.buscarDistritos(letras);
      lista.innerHTML = hallados.length
        ? hallados.map((d) => `<button type="button" class="btn btn-3 btn-ancho" data-accion="lista-distrito" data-id="${d.id}">${esc(nombreDistrito(d))}</button>`).join('')
        : '<p class="chico medio">No hallamos ese distrito. Pruebe con otra parte del nombre.</p>';
    },
  });
  Object.assign(C.ENVIOS, {
    // Enter en el campo de distrito elige el primero que la lista ofrece, como tocarlo.
    'buscar-lista': (f) => {
      const primero = C.buscarDistritos(f.distrito.value)[0];
      if (primero) { enfocar = '#lista-titulo'; C.ir(direccionDe({ ...filtroActual(), distrito: primero.id })); }
    },
    'mensaje-p': (f) => {
      const t = f.t.value.trim();
      if (!t) { C.errorDelMensaje(f, C.ESCRIBA_ALGO); return; }
      C.E.postulaciones.find((x) => x.id === f.dataset.id).chat.push({ de: 'yo', t, ahora: true });
      C.render(); document.getElementById('msg-p')?.focus();
    },
    perfil: (f) => {
      const p = C.E.persona, fd = new FormData(f);
      Object.assign(p, { nombre: fd.get('nombre').trim() || p.nombre, distrito: fd.get('distrito'), celular: fd.get('celular'), correo: fd.get('correo'), estudios: fd.get('estudios'), oficioPropio: fd.get('oficioPropio').trim(), avisarVence: fd.get('avisarVence') === 'on', verSueldo: fd.get('verSueldo') === 'on', tiene: fd.getAll('tiene') });
      p.oficios = [...f.querySelectorAll('[data-grupo="oficios"][aria-pressed="true"]')].map((b) => b.dataset.v);
      p.horarios = [...f.querySelectorAll('[data-grupo="horarios"][aria-pressed="true"]')].map((b) => b.dataset.v);
      p.trabajos = [...f.querySelectorAll('.trabajo')].map((r) => ({ puesto: r.querySelector('[data-t="puesto"]').value, rubro: r.querySelector('[data-t="rubro"]').value, tiempo: r.querySelector('[data-t="tiempo"]').value }));
      p.inicial = C.iniciales(p.nombre);
      C.render(); C.toast('Perfil guardado.');
    },
    busqueda: (f) => {
      const fd = new FormData(f), que = (fd.get('que') || '').trim();
      if (!que) { const i = f.querySelector('#nb-que'); i.setAttribute('aria-invalid', 'true'); i.focus(); return; }
      C.E.alertas.push({ que, donde: fd.get('donde'), cada: fd.get('cada'), canal: ['En la página', ...fd.getAll('canal')].join(' y ').replace('En la página y ', 'En la página, ') });
      C.cerrar(); C.render(); C.toast('Búsqueda guardada. Le avisamos cuando salga algo.');
    },
    entrar: () => {
      const campo = document.getElementById('en-correo');
      entrada.correo = campo.value.trim();
      if (!entrada.correo) return faltaEnLaEntrada(campo, 'Escriba su correo para enviarle el código.');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(entrada.correo)) return faltaEnLaEntrada(campo, 'Revise el correo: va sin espacios, comas ni tildes. Debe verse así: nombre@gmail.com.');
      C.ir('entrar-codigo');
    },
    'entrar-codigo': () => {
      const campo = document.getElementById('en-codigo');
      if (campo.value.length < 6) return faltaEnLaEntrada(campo, 'El código tiene 6 números. Escríbalos todos.');
      C.ir('entrar-nombre');
    },
    'entrar-nombre': () => {
      const campo = document.getElementById('en-nombre');
      if (!campo.value.trim()) return faltaEnLaEntrada(campo, 'Escriba su nombre para seguir.');
      entrarComo(entrada.tipo);
    },
  });

  // ---------- Notas de cada pantalla ----------
  Object.assign(C.NOTAS, {
    'no-existe': {
      mejora: ['Antes, una dirección que no existe en talento.coddvisor.com quedaba en blanco, y una ruta que no existe dentro de Talento mostraba una sola línea de texto.'],
      nuevo: ['Una sola vista para los dos casos, con la cabecera y el pie de siempre. El servidor responde 404, para que los buscadores no la guarden.', 'La escena de la página de error del sitio: el gato persigue un ovillo, se duerme y se va detrás de una luciérnaga. Con «reducir movimiento», se queda dormido y quieto.'],
    },
    avisos: {
      mejora: ['Los avisos van en tarjetas, con cada forma de pago en su fila y las horas al lado. Si hay más de tres, dice cuántas más.', 'La portada le habla a quien tiene un negocio: tres pasos y un botón, que lleva a «Para negocios». A quien ya entró lo lleva a su cuenta.', 'Trae una página y «Ver más avisos» hasta el último.', 'Dos campos con su nombre, «Oficio» y «Distrito», en lugar de un cuadro de texto, un filtro más y un menú de filtros: quien busca no tiene que adivinar qué escribir.'],
      nuevo: ['RF-TAL-40: el oficio se elige de la lista de oficios de Talento y el distrito se busca en la lista oficial al escribir unas letras (entiende «sjl» o «surco»). Los dos son optativos y se combinan; el distrito lleva su provincia, porque hay dos Independencia.', 'El título dice «Trabajos publicados» y, con un distrito, «Trabajos en Comas, Lima»; debajo, con qué filtro está («Cocina en Comas, Lima»). No dice cuántos avisos hay en total.', 'El filtro queda en la dirección de la página: se comparte por WhatsApp y «Atrás» vuelve a la lista como estaba. Un oficio o un distrito que no existe se quita y se dice.', 'Sin avisos con ese filtro, la página lo dice y ofrece «Quitar los filtros».', 'La tarjeta no dice qué negocio está detrás, y buscar su nombre no trae sus avisos: se sabe al abrir el aviso.', 'La portada queda quieta: conserva la luz y la tarjeta de hoy, sin brillo, sin flotar y sin cifras que cuentan.', 'Arriba del título, la frase de producción con el sello de la franja: «Muestre su talento y consiga trabajo cerca de casa».', 'La lista sale completa al instante, sin aparecer al bajar.'],
      decidir: ['R31 deja fuera de esta pantalla el texto libre, «Toda Lima», «Cerca de mi casa», los atajos, «Más filtros» y «Ordenar por», que antes dibujaba la maqueta: no se aprueba lo que no se hará. ¿Se aprueba así, o alguno se deja marcado como futuro?', '¿El título y el resultado llevan «Distrito, Provincia» (Comas, Lima), como todo Talento, o solo el distrito (Comas), como pone la especificación de ejemplo?', '¿Los avisos de negocios sin RUC verificado salen al mismo nivel?'],
    },
    aviso: {
      mejora: ['Las opciones de sueldo van a un lado, con el botón «Postular» junto a ellas.', 'La experiencia y lo que hará se leen primero; el resto del aviso sigue debajo.', 'En el celular, «Postular» queda a la vista mientras se lee.'],
      nuevo: ['El negocio de una persona con RUC no dice su nombre: dice «Negocio de una persona con RUC».', 'Al postular, ninguna opción viene elegida, y la persona acepta lo que el negocio verá.', '«Guardar», «Compartir» y «Reportar este aviso», juntos y discretos: el único botón en ámbar es «Postular».', '«Reportar este aviso» pide un motivo de una lista cerrada, también sin cuenta. No hay dónde escribir y el negocio no sabe quién reportó.', '«Lo que hará»: las tareas del día, una por línea, con el horario y el distrito.', '«Lo que se lleva a casa»: el sueldo, el pago por hora y los beneficios.', '«Qué le piden»: lo indispensable, lo que suma y lo que se enseña allí. Puede postular siempre.', 'La zona de la sede en un mapa: el círculo, nunca la dirección exacta.', 'RF-TAL-04 (R29): debajo del nombre, «Razón social en la SUNAT» si el RUC es de una empresa. Con RUC de persona natural (Ferretería El Tornillo Feliz) no sale nada.'],
      decidir: ['¿El descuento de pensión muestra ONP y AFP, o solo ONP como referencia?', 'Las fotos del local: ¿las sube el negocio o se toman en la verificación?'],
    },
    postulaciones: {
      mejora: ['Cada fila dice el estado con ícono y palabra, y «Lo que sigue» con fecha.', 'El cupo de 12 se ve como barra.'],
      nuevo: ['Cinco hitos iguales para todas: Enviada, Vista, Le interesa, Entrevista y Respuesta.', '«Para usted» dice por qué se le muestra cada aviso.', 'Si el aviso terminó sin respuesta, lo dice sin juicio y libera su lugar: «El negocio cerró este aviso» o «Este aviso terminó su plazo».'],
      decidir: ['¿Las postulaciones cerradas se esconden después de 30 días?'],
    },
    postulacion: {
      mejora: ['Una sola pantalla con el camino, la conversación y la cita.'],
      nuevo: ['Confirmar la entrevista con un toque, o proponer otro día.', 'Una advertencia fija contra pedidos de dinero, con «Reportar».', 'Retirar la postulación pregunta antes y no se deshace: el negocio deja de ver sus datos y no se puede volver a postular a ese aviso.', 'Si el aviso terminó: avisos parecidos, postular otra vez si vuelve y quitarla de su lista.', 'Si el negocio corrigió el aviso, lo que aceptó y lo que dice ahora, lado a lado.'],
      decidir: ['¿El negocio ve el motivo cuando la persona retira? Hoy, no.'],
    },
    camino: {
      mejora: ['Dónde está hoy y el paso que dieron otros como usted, con sueldo y meses.'],
      nuevo: ['Lo que ya confirmaron los negocios de usted, con su nombre.', 'Cursos gratuitos que acercan el paso que sigue.', 'Valorar el último trabajo desde aquí.'],
      decidir: ['¿Quién ofrece los cursos y quién los avala?'],
    },
    guardados: {
      mejora: ['Avisos y búsquedas en una sola pantalla.'],
      nuevo: ['Búsquedas que le avisan, con frecuencia y canal: Talento, correo o WhatsApp.', 'Pausar o quitar una búsqueda, con «Deshacer».'],
      decidir: ['¿WhatsApp como canal desde el primer día? Cada mensaje tiene costo.'],
    },
    perfil: {
      mejora: ['El formulario a la izquierda y «Así le ven los negocios» a la derecha.', 'Oficios y horarios con fichas de un toque, sin listas largas.'],
      nuevo: ['«Lo que ya tiene»: los requisitos se marcan una vez y sirven para todos los avisos.', 'Si su oficio no está en la lista, lo escribe.', '«Dónde trabajó antes»: hasta cinco trabajos, con qué hizo, en qué negocio y cuánto tiempo.', 'Sus documentos y su CV, opcionales, como hoy: con su fecha de vencimiento y un recordatorio por correo.', 'La línea «Ya completó 4 de 5. Lo que sigue: …» la ve solo usted: el negocio no recibe ninguna cuenta.'],
      decidir: ['¿Se pide foto? Puede abrir la puerta a que se elija por la apariencia. La maqueta no la pide.', '¿Coddvisor revisa los documentos o solo los guarda? La maqueta dice que no los verifica.'],
    },
    cuenta: {
      mejora: ['Los ajustes se guardan solos, sin botón.'],
      nuevo: ['Quién ve su perfil, en dos opciones.', '«Apariencia»: claro, oscuro o igual que su dispositivo. Cambia al tocarla y se guarda en ese dispositivo (RF-TAL-43).', 'Pedir sus datos y cerrar la cuenta, como pide la ley de datos personales.', '«Escríbanos»: un mensaje a Coddvisor sin salir de Talento. También está en el pie de cada página.', 'El libro de reclamaciones, enlazado en el pie de todas las páginas.', 'Con un negocio lleva las tarjetas de la web, en su orden y con sus textos. «Escríbanos» llega ahí con la ronda R39.'],
      decidir: ['¿Cuánto tiempo se guardan los datos después de cerrar la cuenta?', '¿«Salir de su cuenta» queda como botón discreto también en la web? Hoy, ahí es un enlace azul subrayado.', '¿«Escríbanos» va antes o después de «Apariencia»? Aquí va después; la especificación de R39 dice antes.'],
    },
    negocio: {
      mejora: ['Se llega desde cada aviso tocando el nombre del negocio.'],
      nuevo: ['La página pública de cada negocio: quiénes son, cómo responden, sus sellos y sus avisos abiertos.', 'Los sellos dicen de dónde salen.', '«Seguir» a un negocio para saber cuándo publica.', 'RF-TAL-04 (R29): la razón social de la SUNAT debajo del nombre, solo si es una empresa.'],
      decidir: ['¿Las fotos pasan por revisión antes de publicarse?'],
    },
    entrar: {
      mejora: ['Una sola pantalla para los dos lados: «Busco trabajo» o «Busco gente».'],
      nuevo: ['Entrar con Google o con el correo y un código de 6 números, sin contraseña (R47). Antes esta maqueta proponía el celular.', 'La primera vez que alguien entra con su correo, dice su nombre.', 'Si iba a postular, vuelve al aviso con el panel abierto.'],
    },
  });
})();

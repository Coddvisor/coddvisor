/* Talento, maqueta del rediseño: el panel del equipo de Coddvisor.
   Decidido por la fundadora el 10-dic-2026: cuatro pantallas (las cifras y el tráfico, los negocios con
   su Ficha RUC, la cola y quién ve el panel) y tres roles. Desde el 23-dic-2026 (R50) se revisa entrando con
   Google; el código de la app queda para administrar, y como segunda opción a las 12 horas.
   La lista de quién ve el panel la cambia un administrador del repositorio, no esta pantalla. Desde el
   11-dic-2026 la Ficha es opcional y no hay plazo; con «obligatoria: true», el plazo es parejo para todos
   y el equipo no lo alarga. */
(() => {
  'use strict';
  const D = window.D, C = window.C, Q = D.equipoCoddvisor;
  const esc = C.esc, ic = C.ic;

  // ---------- Ayudantes ----------
  const eq = () => C.E.eq;
  const yo = () => Q.personas.find((p) => p.id === eq().como) || Q.personas[0];
  const rol = () => Q.roles[yo().rol];
  C.equipoPuede = (parte) => rol().ve.includes(parte);
  C.equipoYo = yo;
  // Con el código se abre todo lo de su rol; con una entrada reciente, solo lo de la lista (R50).
  const conGoogle = (parte) => eq().entrada === 'reciente' && Q.sinCodigo.partes.includes(parte);
  C.equipoAdentro = () => eq().codigo || (eq().entrada === 'reciente' && rol().ve.some((p) => Q.sinCodigo.partes.includes(p)));
  const neg = (id) => C.neg(id) || Q.nuevos.find((n) => n.id === id);
  const persona = (id) => Q.personas.find((p) => p.id === id);
  const resuelto = (id) => eq().resueltos[id];
  C.casosPendientes = () => Q.casos.filter((k) => !resuelto(k.id));
  // La verificación de un negocio, con lo que decidió el equipo en esta maqueta.
  const verif = (v) => {
    const k = Q.casos.find((x) => x.tipo === 'ficha' && x.negocio === v.negocio), r = k && resuelto(k.id);
    if (r && r.decision === 'aprobar') return { ...v, ficha: 0, fichaPorRevisar: false };
    if (r) return { ...v, fichaPorRevisar: false, fichaNoAceptada: r.motivo };
    return v;
  };
  // Cuántos días le quedan para enviar su Ficha RUC. null si no aplica: sin RUC o ya la envió.
  const quedan = (v) => (!Q.fichaRuc.obligatoria || v.sinRuc || v.ficha != null ? null : Q.fichaRuc.diasDePlazo - v.verifico);
  const conPlazo = () => Q.fichaRuc.obligatoria;
  const anotar = (que) => { eq().lecturas.unshift({ quien: yo().id, hace: 0, que }); };

  // Pasaron las horas de su entrada: vuelve a entrar con Google o, si prefiere, escribe su código.
  function otraVez() {
    return {
      titulo: 'Entre otra vez',
      html: `<div class="pagina pagina-angosta"><div class="enc"><div><h1>Entre otra vez con Google</h1><p class="enc__bajada">Para cuidar a los negocios, cada cierto tiempo se vuelve a entrar. Sigue donde estaba.</p></div></div>
        <div class="tarjeta bloque">
          <button class="btn btn-3 btn-ancho" data-accion="eq-google">${ic('google')}Seguir con Google</button>
          <button class="btn btn-2 btn-ancho" data-accion="eq-con-codigo">Prefiero usar mi app de códigos</button>
        </div></div>`,
    };
  }
  // Entró con un Google que no tiene lugar en el equipo: se le dice con cuál.
  function otraCuenta() {
    return {
      titulo: 'Esta cuenta no está en el equipo',
      html: `<div class="pagina pagina-angosta"><div class="enc"><div><h1>Esta cuenta no está en el equipo</h1><p class="enc__bajada">Entró con ${esc(Q.cuentaDeAfuera)}, y esa cuenta no está en el equipo de Coddvisor.</p></div></div>
        <div class="tarjeta bloque"><button class="btn btn-3 btn-ancho" data-accion="eq-google">${ic('google')}Entrar con otra cuenta</button></div></div>`,
    };
  }
  // Lo que se muestra sin el código, o sin el rol que hace falta.
  function codigo() {
    return {
      titulo: 'Su código de la app',
      html: `<div class="pagina pagina-angosta"><div class="enc"><div><h1>Su código de la app</h1><p class="enc__bajada">Entró con Google como ${esc(yo().nombre)}. Escriba el código de ${Q.segundoPaso.digitos} números que muestra su app de códigos.</p></div></div>
        <form class="tarjeta bloque" data-enviar="codigo-eq" novalidate>
          <div class="campo"><label for="codigo-eq">Código</label><input class="entrada cifra" id="codigo-eq" name="codigo" inputmode="numeric" autocomplete="one-time-code" maxlength="${Q.segundoPaso.digitos}" autofocus><p class="ayuda">Vale ${Q.segundoPaso.horas} horas en esta sesión. En la maqueta, cualquier código de ${Q.segundoPaso.digitos} números sirve.</p></div>
          <div><button class="btn btn-1" type="submit">${ic('escudo')}Entrar al panel</button></div>
        </form></div>`,
    };
  }
  function sinRol(titulo) {
    return {
      titulo,
      html: `<div class="pagina pagina-angosta"><div class="vacio">${ic('escudo', 'ic-24')}<p><b>Esta parte no está en su rol.</b></p><p>Su rol es «${esc(rol().nombre)}»: ${esc(rol().texto.toLowerCase())}</p><a class="btn btn-2" href="#cifras">Ver las cifras</a></div></div>`,
    };
  }
  // Cada pantalla pide su parte del rol. Lo de revisar se abre con Google; lo de administrar, con el código.
  const pantalla = (parte, titulo, fn) => (param) => {
    if (eq().entrada === 'afuera') return otraCuenta();
    if (!C.equipoPuede(parte)) return sinRol(titulo);
    if (eq().codigo || conGoogle(parte)) return fn(param);
    return Q.sinCodigo.partes.includes(parte) && !eq().prefiereCodigo ? otraVez() : codigo();
  };

  // ---------- Las cifras y el tráfico ----------
  function barras(xs, etiqueta) {
    const W = 560, H = 160, max = Math.max(...xs), ancho = W / xs.length;
    const cols = xs.map((n, i) => {
      const h = Math.max(2, Math.round((n / max) * (H - 24)));
      return `<rect x="${(i * ancho + 3).toFixed(1)}" y="${H - h}" width="${(ancho - 6).toFixed(1)}" height="${h}" rx="3" class="${i === xs.length - 1 ? 'hoy' : ''}"/>`;
    }).join('');
    return `<svg class="grafico-eq" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(etiqueta)}: ${xs.length} barras. La última: ${xs[xs.length - 1]}. La más alta: ${max}.">${cols}</svg>`;
  }
  const lista = (xs, unidad = '') => {
    const max = Math.max(...xs.map((x) => x.n));
    return `<ul class="lista-eq">${xs.map((x) => `<li><span>${esc(x.t)}</span><span class="cifra">${C.num(x.n)}${unidad}</span><i style="width:${Math.round((x.n / max) * 100)}%" aria-hidden="true"></i></li>`).join('')}</ul>`;
  };
  C.V.cifras = pantalla('cifras', 'Cifras', () => {
    // Por día, semana o mes (aclarado el 10-dic-2026). Después de las visitas, primero las postulaciones.
    const clave = eq().periodo || 'semana', T = Q.periodos[clave], P = Q.producto;
    const total = T.visitas.reduce((s, n) => s + n, 0);
    const pend = C.casosPendientes().length;
    const porVencer = Q.verificacion.map(verif).filter((v) => quedan(v) != null && quedan(v) <= Q.fichaRuc.avisarDesdeDias).length;
    const porRevisar = Q.verificacion.map(verif).filter((v) => v.fichaPorRevisar).length;
    return {
      titulo: 'Cifras',
      html: `<div class="pagina">
        <div class="enc"><div><p class="ojo con-sello"><span class="sello-franja" aria-hidden="true"></span>El equipo de Coddvisor</p><h1>Cifras</h1><p class="enc__bajada">${esc(T.bajada)}. Son cifras sumadas: nunca una persona ni un negocio.</p></div></div>
        ${C.pildoras('periodo-eq', Object.entries(Q.periodos).map(([v, x]) => ({ v, t: x.t })), clave, { leyenda: 'Período', cambio: 'periodo-eq' })}
        <div class="cifras">
          <div class="cifra-c"><span class="rotulo">Visitas</span><b class="cifra">${C.num(total)}</b></div>
          <div class="cifra-c"><span class="rotulo">Postulaciones</span><b class="cifra">${C.num(T.postulaciones)}</b></div>
          <div class="cifra-c"><span class="rotulo">Respondidas a tiempo</span><b class="cifra">${T.aTiempo} %</b><span class="chico medio">Dentro de los ${D.plazoRespuesta} días</span></div>
          <div class="cifra-c"><span class="rotulo">Negocios verificados</span><b class="cifra">${P.negociosVerificados}</b></div>
          <div class="cifra-c"><span class="rotulo">Avisos abiertos</span><b class="cifra">${P.avisosAbiertos}</b></div>
          <div class="cifra-c"><span class="rotulo">Avisos pausados</span><b class="cifra">${P.avisosPausados}</b></div>
        </div>
        ${C.equipoPuede('cola') ? `<div class="tarjeta-plana lista pendientes-eq">
          <div class="pendiente"><span class="cuadro${pend ? ' aviso' : ''}">${ic('bandeja')}</span><div><b>${pend ? `${pend} ${pend === 1 ? 'caso espera' : 'casos esperan'} en la cola` : 'La cola está al día'}</b><p>Primeros avisos, reportes, cancelaciones y Fichas que no se revisaron solas.</p></div><a class="btn btn-3 btn-chico" href="#cola">Ver la cola</a></div>
          ${conPlazo()
            ? `<div class="pendiente"><span class="cuadro${porVencer ? ' aviso' : ''}">${ic('documento')}</span><div><b>${porVencer ? `${porVencer} ${porVencer === 1 ? 'negocio' : 'negocios'} con la Ficha RUC por vencer` : 'Ninguna Ficha RUC por vencer'}</b><p>Si vence, sus avisos se pausan hasta que la envíe.</p></div><a class="btn btn-3 btn-chico" href="#verificacion">Ver los negocios</a></div>`
            : `<div class="pendiente"><span class="cuadro${porRevisar ? ' aviso' : ''}">${ic('documento')}</span><div><b>${porRevisar ? `${porRevisar} ${porRevisar === 1 ? 'Ficha RUC' : 'Fichas RUC'} por revisar` : 'Ninguna Ficha RUC por revisar'}</b><p>Fichas que llegaron y esperan al equipo.</p></div><a class="btn btn-3 btn-chico" href="#verificacion">Ver los negocios</a></div>`}
        </div>` : ''}
        <div class="dos-col">
          <section class="tarjeta bloque"><div class="bloque__enc"><h2>${esc(T.grafico)}</h2><span class="chico medio">${esc(T.hoy)}</span></div>${barras(T.visitas, T.grafico)}
            <p class="chico medio">Las cuenta Talento, solo en la web real: una entrada a un tipo de página, por día, sin cookies ni direcciones. No cuenta robots, recargas ni este panel.</p></section>
          <aside class="pegado"><section class="tarjeta bloque"><h2>Desde qué equipo</h2>${lista(Q.dispositivos, ' %')}</section></aside>
        </div>
        <div class="dos-col dos-iguales">
          <section class="tarjeta bloque"><h2>Lo más visto</h2><p class="chico medio">Por tipo de página: nunca un aviso ni un negocio.</p>${lista(Q.paginas)}</section>
          <section class="tarjeta bloque"><h2>De dónde llegan</h2>${lista(Q.origenes)}</section>
        </div>
      </div>`,
    };
  });

  // ---------- Los negocios y su Ficha RUC ----------
  function estadoFicha(v) {
    if (v.sinRuc) return C.estado('neutro', 'info', 'Sin RUC: no aplica');
    if (v.ficha != null) return C.estado('ok', 'checkCirculo', `Llegó ${C.elDia(-v.ficha)}`);
    if (v.fichaPorRevisar) return `<a class="enlace" href="#cola">${C.estado('marca', 'documento', 'Llegó, por revisar')}</a>`;
    const q = quedan(v);
    if (q == null) return C.estado('neutro', 'info', 'No la envió');
    if (q <= 0) return C.estado('error', 'alerta', 'Venció: avisos pausados');
    return C.estado(q <= Q.fichaRuc.avisarDesdeDias ? 'aviso' : 'neutro', 'reloj', q === 1 ? 'Queda 1 día' : `Quedan ${q} días`);
  }
  C.V.verificacion = pantalla('verificacion', 'Negocios', () => {
    const todos = Q.verificacion.map(verif);
    const orden = (v) => (quedan(v) == null ? (v.fichaPorRevisar ? -999 : 999) : quedan(v));
    const porVencer = todos.filter((v) => v.fichaPorRevisar || (quedan(v) != null && quedan(v) <= Q.fichaRuc.avisarDesdeDias));
    const filas = (eq().filtroV === 'todos' ? todos : porVencer).slice().sort((a, b) => orden(a) - orden(b));
    return {
      titulo: 'Negocios',
      html: `<div class="pagina">
        <div class="enc"><div><h1>Negocios</h1><p class="enc__bajada">${conPlazo() ? `Todo negocio con RUC envía su Ficha RUC de SUNAT dentro de ${Q.fichaRuc.diasDePlazo} días desde que verificó. Si vence, sus avisos se pausan hasta que la envíe.` : 'La Ficha RUC de SUNAT es opcional: da su insignia, y un cargo de apoyo que la envía queda verificado sin la llamada. No hay plazo ni avisos pausados.'}</p></div></div>
        <div class="aviso-s info">${ic('info')}<span>La firma de SUNAT se revisa sola. Aquí llega solo la Ficha que no se pudo revisar así.${conPlazo() ? ' El plazo es el mismo para todos: no se alarga.' : ''}</span></div>
        ${C.pildoras('filtro-v', [{ v: 'vencer', t: conPlazo() ? 'Por vencer o por revisar' : 'Por revisar', n: porVencer.length }, { v: 'todos', t: 'Todos', n: todos.length }], eq().filtroV, { leyenda: 'Mostrar', cambio: 'filtro-v' })}
        <div class="tabla-caja"><div class="tabla-scroll"><table class="tabla">
          <thead><tr><th>Negocio</th><th>RUC verificado</th><th>Ficha RUC</th>${conPlazo() ? '<th>Vence</th>' : ''}</tr></thead>
          <tbody>${filas.map((v) => {
            const n = neg(v.negocio), q = quedan(v);
            return `<tr><td><div class="doble"><b>${esc(n.nombre)}</b><span>${esc(n.distrito)}</span></div></td>
              <td>${v.sinRuc ? '<span class="suave">No tiene</span>' : esc(C.dia(-v.verifico))}</td>
              <td>${estadoFicha(v)}${v.fichaNoAceptada ? `<p class="chico medio">No se aceptó: ${esc(v.fichaNoAceptada)}</p>` : ''}</td>
              ${conPlazo() ? `<td>${q == null ? '<span class="suave">—</span>' : `<span class="nw">${C.dia(q)}</span>`}</td>` : ''}</tr>`;
          }).join('') || `<tr><td colspan="${conPlazo() ? 4 : 3}"><p class="vacio">${conPlazo() ? 'Ningún negocio tiene la Ficha por vencer.' : 'Ninguna Ficha espera revisión.'}</p></td></tr>`}</tbody>
        </table></div></div>
      </div>`,
    };
  });

  // ---------- La cola ----------
  // R29 (RF-TAL-06): en el primer aviso de una empresa, el nombre que escribió junto a su RUC y su razón social, para compararlos.
  // Nada decide solo. Mientras la carga diaria de la SUNAT no pasa por su RUC, el caso espera y no se puede aprobar.
  const esperaRazonSocial = (k) => !!k.empresa && !k.empresa.mirada;
  function quienEs(k) {
    const e = k.empresa;
    const razon = e.razonSocial ? esc(e.razonSocial) : e.mirada ? C.estado('aviso', 'alerta', 'No se pudo leer') : C.estado('neutro', 'reloj', 'Todavía no llega');
    const nota = !e.mirada ? 'La razón social llega una vez al día. Podrá aprobar este aviso cuando llegue; no publicarlo se puede desde ahora.'
      : e.razonSocial ? 'Compare los dos nombres. No tienen que ser iguales, pero deben poder ser del mismo negocio.'
        : 'Busque el RUC en la consulta pública de la SUNAT y compare los nombres antes de aprobar.';
    return `<section class="bloque"><h3>Quién es el negocio</h3>
      <dl class="datos"><div class="dato"><dt>Nombre que escribió</dt><dd>${esc(neg(k.negocio).nombre)}</dd></div><div class="dato"><dt>RUC</dt><dd>${esc(e.ruc)}</dd></div><div class="dato"><dt>Razón social en la SUNAT</dt><dd>${razon}</dd></div></dl>
      <div class="aviso-s info">${ic('info')}<span>${nota}</span></div></section>`;
  }
  function cuerpoCaso(k) {
    const n = neg(k.negocio);
    if (k.tipo === 'ficha') return `<p>${esc(k.detalle)}</p><p class="chico medio">Revise que sea la Ficha RUC de ${esc(n.nombre)}, enviada desde SUNAT y de las últimas ${Q.fichaRuc.horasDeVigencia} horas. No guardamos el documento.</p>`;
    // RF-TAL-54: lo de antes y lo nuevo, uno al lado del otro. Se aprueba lo que se leyó.
    if (k.tipo === 'cambio_de_ficha') {
      const f = C.E.fichas[k.negocio], par = (que, antes, nuevo) => (nuevo ? `<section class="bloque"><h3>${que}</h3><dl class="datos"><div class="dato"><dt>Hoy se ve</dt><dd>${antes ? esc(antes) : '<span class="suave">Nada</span>'}</dd></div><div class="dato"><dt>Lo nuevo</dt><dd><b>${esc(nuevo)}</b></dd></div></dl></section>` : '');
      return `${par('El nombre', f.nombre, k.nuevo.nombre)}${par('La frase', f.frase, k.nuevo.frase)}
        <dl class="datos"><div class="dato"><dt>RUC</dt><dd>${esc(k.empresa.ruc)}</dd></div><div class="dato"><dt>Razón social en la SUNAT</dt><dd>${esc(k.empresa.razonSocial)}</dd></div></dl>
        <p class="chico medio">Mientras espera, el público sigue viendo lo de antes.</p>`;
    }
    if (k.tipo === 'primer_aviso') return `<dl class="datos"><div class="dato"><dt>Puesto</dt><dd>${esc(k.puesto)}</dd></div><div class="dato"><dt>Tareas</dt><dd>${esc(k.tareas)}</dd></div><div class="dato"><dt>Sueldo</dt><dd>${esc(k.pago)}</dd></div>${C.E.fichas[k.negocio]?.frase ? `<div class="dato"><dt>Su frase</dt><dd>${esc(C.E.fichas[k.negocio].frase)}</dd></div>` : ''}</dl>${k.empresa ? quienEs(k) : ''}`;
    if (k.tipo === 'reporte') return `${k.reportado ? '' : `<p><b>${esc(k.puesto)}</b></p>`}${C.E.fichas[k.negocio]?.frase ? `<p class="chico medio">Su frase: ${esc(C.E.fichas[k.negocio].frase)}</p>` : ''}<ul class="lista-eq sin-barra">${k.reportes.map((r) => `<li><span>${esc(r.t)}</span><span class="cifra">${r.n}</span></li>`).join('')}</ul><p class="chico medio">Nadie ve quién reportó. Si lo desestima, el aviso queda como está. Si lo retira, el público ya no lo ve, el negocio ya no abre sus postulaciones y se cancelan sus entrevistas pendientes.</p>`;
    return `<p>Canceló ${k.veces} entrevistas ya aceptadas: ${C.yLista(k.fechas.map((d) => C.elDia(d)))}.</p><p class="chico medio">Solo se marca como revisado. Si sigue, llámelo.</p>`;
  }
  const motivosDe = (k) => (k.tipo === 'ficha' ? Q.motivos.ficha : k.tipo === 'cambio_de_ficha' ? D.motivosDeLaFicha : Q.motivos.aviso);
  // R34 (RF-TAL-17): primero lo que se reportó, aunque el negocio lo haya cambiado después; el que aceptó quien postuló va
  // aparte, solo si es otro. Cada texto dice si así está hoy; el de hoy va al final solo si no es ninguno de ellos. Con el
  // aviso cerrado, desestimar no dice que sigue a la vista.
  const texto = (a, marca = '') => `${marca}<dl class="datos"><div class="dato"><dt>Puesto</dt><dd>${esc(a.puesto)}</dd></div><div class="dato"><dt>Tareas</dt><dd>${esc(a.tareas)}</dd></div><div class="dato"><dt>Sueldo</dt><dd>${esc(a.pago)}</dd></div></dl>`;
  function loReportado(k) {
    if (!k.reportado) return '';
    const esHoy = (a) => a.puesto === k.puesto && a.tareas === k.tareas && a.pago === k.pago;
    const conMarca = (a) => texto(a, esHoy(a) ? C.estado('neutro', 'reloj', 'Así está hoy') : C.estado('aviso', 'alerta', 'El negocio ya cambió este texto'));
    const aceptados = k.aceptado ? [k.aceptado] : [];
    return `${k.cerrado ? `<div class="aviso-s info">${ic('info')}<span>El negocio ya cerró este aviso. Lo puede retirar igual.</span></div>` : ''}
      <section class="bloque"><h3>Lo que se reportó</h3>${k.reportado.map(conMarca).join('')}</section>
      ${aceptados.map((a) => `<section class="bloque"><h3>Lo que aceptó quien postuló y lo reportó</h3>${conMarca(a)}</section>`).join('')}
      ${[...k.reportado, ...aceptados].some(esHoy) ? '' : `<section class="bloque"><h3>Así está hoy</h3>${texto(k)}</section>`}`;
  }
  // Lo que dicen el botón y el resultado de aprobar: en un reporte, según si el aviso está a la vista.
  const alAprobar = (k, que) => (k.cerrado && Q.tipos[k.tipo].sinVista ? Q.tipos[k.tipo].sinVista[que] : Q.tipos[k.tipo][que]);
  function tarjetaCaso(k) {
    const T = Q.tipos[k.tipo], n = neg(k.negocio);
    return `<section class="tarjeta bloque caso-eq" aria-labelledby="caso-${k.id}">
      <div class="bloque__enc"><h2 id="caso-${k.id}">${ic(T.ic)}${esc(T.t)}</h2><span class="chico medio">Llegó ${esc(C.elDia(-k.entro))}</span></div>
      <p class="chico medio">${k.empresa ? '' : `${esc(n.nombre)}, `}${esc(n.distrito)}</p>
      ${loReportado(k)}${cuerpoCaso(k)}
      <div class="botones-eq">${T.rechazar ? `<button class="btn btn-3" data-accion="rechazar-caso" data-id="${k.id}">${ic('x')}${esc(T.rechazar)}</button>` : ''}${esperaRazonSocial(k) ? '' : `<button class="btn btn-2" data-accion="aprobar-caso" data-id="${k.id}">${ic('check')}${esc(alAprobar(k, 'aprobar'))}</button>`}</div>
    </section>`;
  }
  C.V.cola = pantalla('cola', 'La cola', () => {
    const pend = C.casosPendientes(), hechos = Q.casos.filter((k) => resuelto(k.id));
    return {
      titulo: 'La cola',
      html: `<div class="pagina pagina-angosta">
        <div class="enc"><div><h1>La cola</h1><p class="enc__bajada">Lo que espera la decisión de una persona del equipo. Cada lectura y cada decisión quedan anotadas.</p></div></div>
        ${pend.map(tarjetaCaso).join('') || `<div class="vacio">${ic('checkCirculo', 'ic-24')}<p>La cola está al día.</p></div>`}
        ${hechos.length ? `<section class="bloque"><h2>Resueltos en esta sesión</h2><div class="tarjeta-plana lista">${hechos.map((k) => {
          const r = resuelto(k.id), T = Q.tipos[k.tipo];
          return `<div class="pendiente"><span class="cuadro">${ic(r.decision === 'aprobar' ? 'checkCirculo' : 'x')}</span><div><b>${esc(T.t)}: ${esc(neg(k.negocio).nombre)}</b><p>${esc(r.decision === 'aprobar' ? alAprobar(k, 'hecho') : `${T.noHecho} ${r.motivo}`)} Lo decidió ${esc(persona(r.quien).nombre)}.</p></div></div>`;
        }).join('')}</div></section>` : ''}
      </div>`,
    };
  });

  // ---------- Quién ve el panel ----------
  C.V.quienes = pantalla('quienes', 'Quién lo ve', () => {
    const partes = [['cifras', 'Cifras'], ['verificacion', 'Negocios'], ['cola', 'La cola'], ['quienes', 'Quién lo ve']];
    const lecturas = [...eq().lecturas, ...Q.lecturas];
    return {
      titulo: 'Quién lo ve',
      html: `<div class="pagina">
        <div class="enc"><div><h1>Quién lo ve</h1><p class="enc__bajada">Todos entran con Google. Para ver esto y para dar accesos hace falta además el código de su app.</p></div></div>
        <div class="aviso-s info">${ic('info')}<span>Esta lista la cambia un administrador del repositorio, con una solicitud revisada. Aquí solo se ve.</span></div>
        <div class="tabla-caja"><div class="tabla-scroll"><table class="tabla">
          <thead><tr><th>Persona</th><th>Rol</th><th>Última vez</th></tr></thead>
          <tbody>${Q.personas.map((p) => `<tr><td><div class="doble"><b>${esc(p.nombre)}</b>${p.id === yo().id ? '<span>Usted</span>' : ''}</div></td><td><div class="doble"><b>${esc(Q.roles[p.rol].nombre)}</b><span>${esc(Q.roles[p.rol].texto)}</span></div></td><td class="nw">${esc(C.dia(p.id === yo().id ? 0 : -p.ultima))}</td></tr>`).join('')}</tbody>
        </table></div></div>
        <section class="bloque"><h2>Qué ve cada rol</h2>
          <div class="tabla-caja"><div class="tabla-scroll"><table class="tabla">
            <thead><tr><th>Parte</th>${Object.values(Q.roles).map((r) => `<th>${esc(r.nombre)}</th>`).join('')}</tr></thead>
            <tbody>${partes.map(([k, t]) => `<tr><td>${esc(t)}</td>${Object.values(Q.roles).map((r) => `<td>${r.ve.includes(k) ? C.estado('ok', 'check', 'Sí') : C.estado('neutro', 'x', 'No')}</td>`).join('')}</tr>`).join('')}</tbody>
          </table></div></div></section>
        <section class="bloque"><h2>Lo que leyó y decidió el equipo</h2><p class="chico medio">Se anota lo que nombra a un negocio o a una persona; mirar las cifras, no. El nombre se guarda ${Q.registroAnios} años; después la anotación sigue, sin quién.</p>
          <div class="tabla-caja"><div class="tabla-scroll"><table class="tabla">
            <thead><tr><th>Qué</th><th>Quién</th><th>Cuándo</th></tr></thead>
            <tbody>${lecturas.map((l) => `<tr><td>${esc(l.que)}</td><td>${esc(persona(l.quien).nombre)}</td><td class="nw">${esc(C.dia(-l.hace))}</td></tr>`).join('')}</tbody>
          </table></div></div></section>
      </div>`,
    };
  });

  // ---------- Acciones ----------
  function decidir(id, decision, motivo = null) {
    const k = Q.casos.find((x) => x.id === id), T = Q.tipos[k.tipo], n = neg(k.negocio);
    eq().resueltos[id] = { decision, motivo, quien: yo().id };
    if (k.tipo === 'cambio_de_ficha' && decision === 'aprobar') Object.assign(C.E.fichas[k.negocio], Object.fromEntries(Object.entries(k.nuevo).filter(([, v]) => v)));
    const hecho = alAprobar(k, 'hecho');
    anotar(`${n.nombre}: ${decision === 'aprobar' ? hecho : T.noHecho}`);
    C.cerrarTodo(); C.render();
    C.toast(decision === 'aprobar' ? hecho : `${T.noHecho} ${n.nombre} verá el motivo.`);
  }
  Object.assign(C.A, {
    'aprobar-caso': (el) => decidir(el.dataset.id, 'aprobar'),
    'rechazar-caso': (el) => {
      const k = Q.casos.find((x) => x.id === el.dataset.id), T = Q.tipos[k.tipo];
      const motivos = motivosDe(k);
      C.abrirDialogo({
        titulo: T.rechazar,
        cuerpo: `<p class="medio">Elija el motivo de la lista. ${esc(neg(k.negocio).nombre)} lo lee tal cual, con lo que puede hacer.</p>
          <fieldset class="opciones"><legend class="oculto">${esc(T.motivo)}</legend>${motivos.map((m, i) => `<label class="casilla"><input type="radio" name="motivo-eq" value="${i}"><span>${esc(m)}</span></label>`).join('')}</fieldset>`,
        pie: `<button class="btn btn-3" data-accion="cerrar">Volver</button><button class="btn btn-1" data-accion="rechazar-caso-si" data-id="${k.id}">${esc(T.rechazar)}</button>`,
      });
    },
    'rechazar-caso-si': (el) => {
      const k = Q.casos.find((x) => x.id === el.dataset.id), motivos = motivosDe(k);
      const elegido = C.capaArriba().querySelector('input[name="motivo-eq"]:checked');
      if (!elegido) { C.toast('Elija el motivo de la lista.', { icono: 'info' }); return; }
      decidir(k.id, 'rechazar', motivos[Number(elegido.value)]);
    },
  });
  Object.assign(C.A, {
    'eq-google': () => { eq().entrada = 'reciente'; eq().prefiereCodigo = false; C.render(); C.toast('Entró con Google.'); },
    'eq-con-codigo': () => { eq().prefiereCodigo = true; C.render(); },
  });
  Object.assign(C.CAMBIOS, {
    'filtro-v': (el, e) => { eq().filtroV = e.target.value; C.render(); },
    'periodo-eq': (el, e) => { eq().periodo = e.target.value; C.render(); },
  });
  Object.assign(C.ENVIOS, {
    'codigo-eq': (f) => {
      const v = f.elements.codigo.value.trim();
      if (!new RegExp(`^\\d{${Q.segundoPaso.digitos}}$`).test(v)) { f.elements.codigo.setAttribute('aria-invalid', 'true'); f.elements.codigo.focus(); C.toast(`Escriba los ${Q.segundoPaso.digitos} números que muestra su app.`, { icono: 'info' }); return; }
      eq().codigo = true; eq().prefiereCodigo = false; C.render(); C.toast('Entró al panel del equipo.');
    },
  });

  // ---------- Notas ----------
  Object.assign(C.NOTAS, {
    cifras: {
      nuevo: ['Pantalla nueva: el tráfico y las cifras de Talento, como las del panel del sitio, pero de Talento. Por día, semana o mes, y después de las visitas, las postulaciones (aclarado el 10-dic-2026).', 'Lo más visto va por tipo de página: ninguna cifra nombra a un negocio.', 'El tráfico sale de un contador propio, sin cookies ni direcciones: no hace falta un servicio de afuera.', 'Las cifras son sumadas: nunca una persona ni un negocio.', 'Quien revisa ve arriba lo que espera en la cola y las Fichas por revisar.', 'Desde el 11-dic-2026 la Ficha RUC es opcional (RNF-SEG-07): no hay plazo, y «Avisos pausados» cuenta los pausados por cualquier razón, como pide RF-TAL-24.'],
    },
    verificacion: {
      nuevo: ['Pantalla nueva: cada negocio con su Ficha RUC: si llegó, si espera revisión o si no la envió. Por revisar, lleva a la cola.', 'Desde el 11-dic-2026 la Ficha es opcional (RNF-SEG-07): no hay plazo ni avisos pausados. Con «obligatoria: true» en los datos vuelven el plazo de 30 días, lo vencido primero y «avisos pausados».'],
    },
    cola: {
      mejora: ['La cola de producción (/equipo) con la estética del sitio: primeros avisos, reportes y cancelaciones.'],
      nuevo: ['La Ficha RUC que no se pudo revisar sola entra a la cola, con su lista cerrada de motivos.', 'No aceptar o no publicar pide un motivo de la lista: el negocio lo lee tal cual.', 'Lo resuelto no vuelve a la cola: vale la primera decisión, y queda anotada.', 'RF-TAL-06 (R29): el primer aviso de una empresa trae «Quién es el negocio»: el nombre que escribió, su RUC y su razón social. Hay uno de cada caso: todavía no llega (no se puede aprobar, sí «No publicar»), llegó y no se pudo leer. El de un negocio sin RUC de empresa no la trae.', 'RF-TAL-17 (R34): el reporte trae primero lo que se reportó y, si el negocio lo cambió después, cómo está hoy. Con el aviso cerrado se retira igual, y desestimar no dice que sigue a la vista.'],
      decidir: ['Aclarado el 10-dic-2026: R13 trae el primer aviso, los reportes y las cancelaciones. El celular, el cambio de local, la revisión sin RUC y el cierre en disputa llegan con la ronda que los construya.'],
    },
    quienes: {
      nuevo: ['Pantalla nueva: quién ve el panel, con qué rol, y lo que leyó y decidió cada uno.', 'Solo se ve: la lista la cambia un administrador del repositorio, con una solicitud revisada (RF-TAL-06).'],
      decidir: ['Aclarado el 10-dic-2026: se anota lo que nombra a alguien, no mirar las cifras, y el nombre se guarda 2 años; después la anotación sigue, sin quién.'],
    },
  });
})();

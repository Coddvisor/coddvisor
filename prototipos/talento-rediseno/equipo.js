/* Talento, maqueta del rediseño: el panel del equipo de Coddvisor.
   Decidido por la fundadora el 10-dic-2026: cuatro pantallas (las cifras y el tráfico, los negocios con
   su Ficha RUC, la cola y quién ve el panel) y tres roles. Desde el 23-dic-2026 (R50) se revisa entrando con
   Google; el código de la app queda para administrar, y como segunda opción a las 12 horas.
   «Equipo de Coddvisor» (R44, RF-TAL-52): se invita por correo, se cambia el nombre o el rol, y se quita o se
   devuelve el acceso. Al final, lo que ve la persona invitada. Desde el
   11-dic-2026 la Ficha es opcional y no hay plazo; con «obligatoria: true», el plazo es parejo para todos
   y el equipo no lo alarga. */
(() => {
  'use strict';
  const D = window.D, C = window.C, Q = D.equipoCoddvisor;
  const esc = C.esc, ic = C.ic;

  // ---------- Ayudantes ----------
  const eq = () => C.E.eq;
  const yo = () => persona(eq().como) || eq().personas[0];
  const rol = () => Q.roles[yo().rol];
  C.equipoPuede = (parte) => rol().ve.includes(parte);
  C.equipoYo = yo;
  // Con el código se abre todo lo de su rol; con una entrada reciente, solo lo de la lista (R50).
  const conGoogle = (parte) => eq().entrada === 'reciente' && Q.sinCodigo.partes.includes(parte);
  const sinAcceso = () => yo().situacion === 'sin_acceso';
  C.equipoAdentro = () => !sinAcceso() && (eq().codigo || (eq().entrada === 'reciente' && rol().ve.some((p) => Q.sinCodigo.partes.includes(p))));
  const neg = (id) => C.neg(id) || Q.nuevos.find((n) => n.id === id);
  const persona = (id) => eq().personas.find((p) => p.id === id);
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
  function otraCuenta(correo = Q.cuentaDeAfuera) {
    return {
      titulo: 'Esta cuenta no está en el equipo',
      html: `<div class="pagina pagina-angosta"><div class="enc"><div><h1>Esta cuenta no está en el equipo</h1><p class="enc__bajada">Entró con ${esc(correo)}, y esa cuenta no está en el equipo de Coddvisor.</p></div></div>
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
      html: `<div class="pagina pagina-angosta"><div class="vacio">${ic('escudo', 'ic-24')}<p><b>Esta parte no está en su rol.</b></p><p>Su rol es «${esc(rol().nombre)}»: ${esc(rol().texto.charAt(0).toLowerCase() + rol().texto.slice(1))}</p><a class="btn btn-2" href="#cifras">Ver las cifras</a></div></div>`,
    };
  }
  // Aceptó su invitación y falta que otra persona confirme su app: lee qué falta y quién lo da (R44).
  function faltaConfirmar(titulo) {
    return {
      titulo,
      html: `<div class="pagina pagina-angosta"><div class="enc"><div><h1>Falta un paso para abrir esto</h1></div></div>${loQueFalta(yo())}
        <div><a class="btn btn-2" href="#cifras">Ver las cifras</a></div></div>`,
    };
  }
  // Cada pantalla pide su parte del rol. Lo de revisar se abre con Google; lo de administrar, con el código.
  const pantalla = (parte, titulo, fn) => (param) => {
    if (eq().entrada === 'afuera') return otraCuenta();
    // Le quitaron el acceso con el panel abierto: lo siguiente que pide ya no trae nada (R44).
    if (sinAcceso()) return otraCuenta(yo().correo);
    if (!C.equipoPuede(parte)) return sinRol(titulo);
    if (yo().situacion !== 'activo' && !Q.sinCodigo.partes.includes(parte)) return faltaConfirmar(titulo);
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

  // ---------- Equipo de Coddvisor (R44, RF-TAL-52) ----------
  // Tres listas: las personas, las invitaciones sin aceptar y el historial de cambios. Tocar un nombre abre su panel, y todo
  // se hace ahí. Dar un acceso (invitar, enviar otra vez, dar un rol, devolver) pide un código nuevo; quitar y cancelar, no.
  const caso = () => eq().caso;
  const delCaso = (id) => !Q.salenEn[caso()] || Q.salenEn[caso()].includes(id);
  // Nace apagada: hasta que se encienda, se mira, se corrige un nombre y se quita un acceso.
  const encendida = () => caso() !== 'apagado';
  const lasPersonas = () => eq().personas.filter((p) => delCaso(p.id));
  const lasInvitaciones = () => (Q.salenEn[caso()] ? [] : eq().invitaciones);
  const losCambios = () => (caso() === 'solo' ? [] : eq().cambios.filter((x) => encendida() || ['nombre', 'quito'].includes(x.que)));
  const invitacion = (id) => eq().invitaciones.find((v) => v.id === id);
  const nombreDelRol = (clave) => Q.roles[clave].nombre;
  const momento = (m) => C.momento(-m.hace, m.hora);
  // Un correo que no entra en su renglón se parte antes de la arroba, no a media palabra.
  const correoDe = (x) => esc(x.correo).replace('@', '<wbr>@');
  // Dentro de una frase: «hoy a las 8:42», «el 04/12/2026 a las 10:20».
  const aLas = (m) => C.frase(-m.hace, { hoy: `hoy a las ${m.hora}`, ayer: `ayer a las ${m.hora}`, otro: (f) => `el ${f} a las ${m.hora}` });
  const AHORA = () => ({ hace: 0, hora: Q.ahora });
  const venceEl = (m) => C.frase(-m.hace, { hoy: `Vence hoy a las ${m.hora}`, otro: (f) => `Vence el ${f}` });
  const cambio = (x) => eq().cambios.unshift({ ...x, quien: x.quien || yo().id, cuando: AHORA() });

  // La persona invitada acepta: deja de ser una invitación y entra al equipo, con su app por confirmar.
  function acepta(v) {
    const p = { id: v.id, nombre: v.nombre, correo: v.correo, rol: v.rol, situacion: 'por_confirmar', ultima: AHORA(), desde: AHORA(), invito: v.invito, app: AHORA() };
    eq().invitaciones = eq().invitaciones.filter((x) => x.id !== v.id);
    eq().personas = [p, ...eq().personas.filter((x) => x.id !== v.id)];
    cambio({ que: 'acepto', quien: v.id });
    return p;
  }

  const SITUACION = {
    activo: ['ok', 'checkCirculo', 'Con acceso'],
    por_confirmar: ['aviso', 'reloj', 'Falta confirmar su app'],
    sin_app: ['aviso', 'celular', 'Falta que prepare su app'],
    sin_acceso: ['neutro', 'cerrado', 'Sin acceso'],
  };
  const CORREO = {
    en_camino: ['neutro', 'reloj', 'El correo va en camino'],
    enviado: ['ok', 'check', 'Correo enviado'],
    no_salio: ['aviso', 'alerta', 'El correo no salió'],
  };
  const aviso = (tono, icono, texto) => `<div class="aviso-s ${tono}">${ic(icono)}<span>${texto}</span></div>`;

  // Lo que su rol ya abre entrando con Google, mientras nadie confirma su app (R50). Cuando esa regla se cierre, nada.
  const abierto = (clave) => ['cola', 'cifras'].find((x) => Q.roles[clave].ve.includes(x) && Q.sinCodigo.partes.includes(x));
  const yaPuede = (clave) => ({ cola: 'revisar los avisos', cifras: 'ver las cifras' }[abierto(clave)]);
  // Lo que lee quien aceptó y espera: qué falta y quién lo da.
  const quienesConfirman = (p) => C.yLista(eq().personas.filter((x) => x.rol === 'administrador' && x.situacion === 'activo' && x.id !== p.id).map((x) => esc(x.nombre))).replace(/ y ([^,]*)$/, ' o $1');
  // No dice la hora en que se preparó: es lo que le van a preguntar, y podría leerla quien usa la sesión de otra persona.
  const loQueFalta = (p) => aviso('aviso', 'reloj', `Falta que ${quienesConfirman(p)} confirme que la app de códigos es de usted. Le va a llamar para preguntarle a qué hora la preparó.`);

  // «Ver más»: cada lista crece por su lado, y al ir a otra pantalla vuelve a sus primeras filas.
  let aLaVista = {}, enfocar = '';
  window.addEventListener('hashchange', () => { aLaVista = {}; }, { capture: true });
  const primeras = (clave, lista) => lista.slice(0, aLaVista[clave] || Q.filas[clave]);
  const verMas = (clave, lista, texto) => (lista.length > (aLaVista[clave] || Q.filas[clave]) ? `<div class="ver-mas"><button class="btn btn-2" data-accion="eq-ver-mas" data-lista="${clave}">${ic('mas')}${texto}</button></div>` : '');

  function filaDePersona(p, i) {
    const estado = C.estado(...SITUACION[p.situacion]);
    return `<tr data-fila="personas-${i}"><td><div class="persona-f"><span class="avatar" aria-hidden="true">${C.iniciales(p.nombre)}</span><div class="doble">
        <button class="abre" data-accion="eq-persona" data-id="${p.id}">${esc(p.nombre)}${p.id === yo().id ? ' (usted)' : ''}</button><span>${correoDe(p)}</span>
        <div class="solo-cel">${estado}</div><span class="solo-cel">Entró: ${esc(momento(p.ultima))}</span></div></div></td>
      <td>${esc(nombreDelRol(p.rol))}</td><td class="ocultar-cel">${estado}</td><td class="ocultar-cel nw">${esc(momento(p.ultima))}</td></tr>`;
  }
  const filaDeInvitacion = (v, i) => `<li class="fila-c" data-fila="invitaciones-${i}"><span class="cuadro">${ic('correo')}</span><div class="doble">
      <button class="abre" data-accion="eq-invitacion" data-id="${v.id}">${esc(v.nombre)}</button><span class="chico medio">${correoDe(v)}</span><span class="chico medio">${esc(nombreDelRol(v.rol))}. ${esc(venceEl(v.vence))}</span></div>
      ${C.estado(...CORREO[v.correoEstado])}</li>`;
  // Qué pasó, en una frase. Si la invitación ya se cerró, o pasaron los años que se guarda el nombre, no dice a quién.
  function quePaso(x) {
    const p = x.a && (persona(x.a) || invitacion(x.a)), a = p ? esc(p.nombre) : '';
    return {
      invito: () => `Invitó a ${a || 'una persona'} como ${esc(nombreDelRol(x.rol))}`,
      reenvio: () => (a ? `Envió otra vez la invitación de ${a}` : 'Envió otra vez una invitación'),
      cancelo: () => 'Canceló una invitación',
      acepto: () => 'Aceptó su invitación',
      nombre: () => `Cambió un nombre: de ${esc(x.de)} a ${esc(x.al)}`,
      rol: () => `Cambió el rol de ${a || 'una persona'}: de ${esc(nombreDelRol(x.de))} a ${esc(nombreDelRol(x.al))}`,
      quito: () => `Le quitó el acceso a ${a || 'una persona'}`,
      devolvio: () => `Le devolvió el acceso a ${a || 'una persona'}`,
    }[x.que]();
  }
  const filaDeCambio = (x, i) => {
    const quien = x.quien ? esc(persona(x.quien).nombre) : '<span class="suave">Ya no se guarda</span>';
    return `<tr data-fila="cambios-${i}" tabindex="-1"><td><div class="doble"><b>${quePaso(x)}</b><span class="solo-cel">${quien}</span></div></td><td class="ocultar-cel">${quien}</td><td class="nw">${esc(momento(x.cuando))}</td></tr>`;
  };

  C.V.quienes = pantalla('quienes', 'Equipo de Coddvisor', () => {
    const partes = [['cifras', 'Cifras'], ['verificacion', 'Negocios'], ['cola', 'La cola'], ['quienes', 'Equipo de Coddvisor']];
    const lecturas = [...eq().lecturas, ...Q.lecturas].filter((l) => delCaso(l.quien));
    const personas = lasPersonas(), invitaciones = lasInvitaciones(), cambios = losCambios();
    return {
      titulo: 'Equipo de Coddvisor',
      html: `<div class="pagina">
        <div class="enc"><div><h1>Equipo de Coddvisor</h1><p class="enc__bajada">Quién entra a este panel y qué puede hacer.</p></div>
          ${encendida() ? `<div class="enc__acciones"><button class="btn btn-2" data-accion="eq-invitar">${ic('mas')}Invitar a alguien</button></div>` : ''}</div>
        ${encendida() ? '' : aviso('info', 'info', 'Invitar, cambiar un rol y devolver un acceso todavía no se pueden hacer desde aquí. Corregir un nombre y quitar un acceso, sí.')}
        <section class="bloque" aria-labelledby="eq-personas"><h2 id="eq-personas">Personas</h2>
          <div class="tabla-caja"><div class="tabla-scroll"><table class="tabla tabla-eq" aria-labelledby="eq-personas">
            <thead><tr><th scope="col">Persona</th><th scope="col">Rol</th><th scope="col" class="ocultar-cel">Acceso</th><th scope="col" class="ocultar-cel">Última vez</th></tr></thead>
            <tbody>${primeras('personas', personas).map(filaDePersona).join('')}</tbody>
          </table></div></div>
          ${personas.length === 1 ? `<p class="medio">Por ahora solo está usted. Invite a alguien para que le ayude a revisar los avisos.</p>` : ''}
          ${verMas('personas', personas, 'Ver más personas')}</section>
        ${invitaciones.length ? `<section class="bloque" aria-labelledby="eq-invitaciones"><h2 id="eq-invitaciones">Invitaciones sin aceptar</h2>
          <ul class="tarjeta-plana lista lista-inv">${primeras('invitaciones', invitaciones).map(filaDeInvitacion).join('')}</ul>
          ${verMas('invitaciones', invitaciones, 'Ver más invitaciones')}</section>` : ''}
        <section class="bloque" aria-labelledby="eq-cambios"><h2 id="eq-cambios">Historial de cambios</h2>
          ${cambios.length ? `<p class="chico medio">Los nombres se guardan ${Q.registroAnios} años. Después queda qué pasó y cuándo.</p>
          <div class="tabla-caja"><div class="tabla-scroll"><table class="tabla tabla-eq" aria-labelledby="eq-cambios">
            <thead><tr><th scope="col">Qué pasó</th><th scope="col" class="ocultar-cel">Quién</th><th scope="col">Cuándo</th></tr></thead>
            <tbody>${primeras('cambios', cambios).map(filaDeCambio).join('')}</tbody>
          </table></div></div>
          ${verMas('cambios', cambios, 'Ver más cambios')}` : '<p class="medio">Todavía no hay ningún cambio. Aquí queda quién invitó, cambió o quitó a cada persona.</p>'}</section>
        <section class="bloque"><h2>Lo que leyó y decidió el equipo</h2><p class="chico medio">Se anota lo que nombra a un negocio o a una persona; mirar las cifras, no. El nombre se guarda ${Q.registroAnios} años; después la anotación sigue, sin quién.</p>
          ${lecturas.length ? `<div class="tabla-caja"><div class="tabla-scroll"><table class="tabla">
            <thead><tr><th>Qué</th><th>Quién</th><th>Cuándo</th></tr></thead>
            <tbody>${lecturas.map((l) => `<tr><td>${esc(l.que)}</td><td>${esc(persona(l.quien).nombre)}</td><td class="nw">${esc(C.dia(-l.hace))}</td></tr>`).join('')}</tbody>
          </table></div></div>` : '<p class="medio">Todavía no hay nada anotado.</p>'}</section>
        <section class="bloque"><h2 id="eq-roles">Qué ve cada rol</h2>
          <div class="tabla-caja"><div class="tabla-scroll" tabindex="0" role="region" aria-labelledby="eq-roles"><table class="tabla">
            <thead><tr><th>Parte</th>${Object.values(Q.roles).map((r) => `<th>${esc(r.nombre)}</th>`).join('')}</tr></thead>
            <tbody>${partes.map(([k, t]) => `<tr><td>${esc(t)}</td>${Object.values(Q.roles).map((r) => `<td>${r.ve.includes(k) ? C.estado('ok', 'check', 'Sí') : C.estado('neutro', 'x', 'No')}</td>`).join('')}</tr>`).join('')}</tbody>
          </table></div></div></section>
      </div>`,
      despues: (raiz) => { const fila = enfocar && raiz.querySelector(`[data-fila="${enfocar}"]`); enfocar = ''; if (fila) (fila.querySelector('.abre') || fila).focus(); },
    };
  });

  // ---------- Su panel: uno solo, que cambia por dentro ----------
  // Como en producción, ni el panel ni sus preguntas llevan el botón ámbar (R12, decisión 9).
  function enPanel(titulo, cuerpo, pie = '') {
    const capa = C.capaArriba();
    if (!capa?.classList.contains('panel-eq')) { C.abrirPanel({ titulo, cuerpo, pie, clase: 'panel-eq' }); return; }
    const h2 = capa.querySelector('.panel__enc h2'), dentro = capa.querySelector('.panel__cuerpo');
    h2.textContent = titulo;
    dentro.innerHTML = cuerpo;
    dentro.scrollTop = 0;
    capa.querySelector('.panel__pie')?.remove();
    if (pie) capa.append(C.h(`<footer class="panel__pie">${pie}</footer>`));
    h2.tabIndex = -1;
    h2.focus({ preventScroll: true });
  }
  // Al terminar: se cierra, la lista se vuelve a leer, el foco vuelve a la fila y un mensaje dice qué pasó.
  function terminar(mensaje, id) {
    C.cerrarTodo(); C.render(); C.toast(mensaje);
    (document.querySelector(`#app .abre[data-id="${id}"]`) || document.querySelector('#app [data-accion="eq-invitar"]'))?.focus({ preventScroll: true });
  }
  const volverA = (texto, accion, id = '') => C.discreto('flecha', texto, { accion, datos: `data-id="${id}"` });
  const enviarCon = (form, texto) => `<button class="btn btn-2 btn-ancho" type="submit" form="${form}">${texto}</button>`;
  const campoDelCodigo = `<div class="campo"><label for="eq-codigo">Su código de la app</label><input class="entrada campo-corto" id="eq-codigo" name="codigo" inputmode="numeric" autocomplete="one-time-code" maxlength="7"><p class="ayuda">Los ${Q.segundoPaso.digitos} números que usted ve ahora en su celular. Cada código sirve una sola vez.</p></div>`;
  const eligeRol = (elegido) => `<fieldset class="campo"><legend>Qué podrá hacer</legend><div class="opciones">${Object.entries(Q.roles).filter(([clave, r]) => r.ofrecible || clave === elegido).map(([clave, r]) => `<label class="casilla"><input type="radio" name="rol" value="${clave}"${clave === elegido ? ' checked' : ''}><span class="doble"><b>${esc(r.nombre)}</b><span class="chico medio">${esc(r.texto)}</span><span class="chico suave">Como «${esc(r.enElSitio)}» en el panel del sitio.</span></span></label>`).join('')}</div></fieldset>`;
  const datos = (pares) => `<dl class="datos">${pares.map(([t, d]) => `<div class="dato"><dt>${t}</dt><dd>${d}</dd></div>`).join('')}</dl>`;

  // Un error va junto a su campo, con el foco en él. Lo que no es de un campo va al final del formulario.
  function errorEn(campo, texto) {
    campo.setAttribute('aria-invalid', 'true');
    campo.insertAdjacentHTML('afterend', `<p class="error-campo" id="${campo.id}-error">${ic('alerta', 'ic-16')}${texto}</p>`);
    campo.setAttribute('aria-describedby', `${campo.id}-error`);
  }
  function limpiar(f) {
    f.querySelectorAll('.error-campo, .aviso-s.error').forEach((x) => x.remove());
    f.querySelectorAll('[aria-invalid]').forEach((x) => { x.removeAttribute('aria-invalid'); x.removeAttribute('aria-describedby'); });
  }
  // Se lleva a la vista: en un teléfono quedaba debajo del pie, y el botón parecía no hacer nada.
  function errorDelEnvio(f, texto) {
    f.insertAdjacentHTML('beforeend', `<div class="aviso-s error" role="alert">${ic('alerta')}<span>${texto}</span></div>`);
    f.lastElementChild.scrollIntoView({ block: 'nearest' });
  }
  const SIN_RED = 'No hay internet. Revise su conexión y vuelva a intentarlo.';
  // El código de la app, en un solo lugar: seis números, y uno que ya se usó no vale (RF-TAL-52). Si algo lo impide (sin
  // internet, el tope del día), no se hizo nada y el código no se gasta.
  function daElCodigo(f, loImpide = () => false) {
    const campo = f.elements.codigo, v = campo.value.replace(/\s/g, '');
    limpiar(f);
    const mal = !new RegExp(`^\\d{${Q.segundoPaso.digitos}}$`).test(v) ? `Escriba los ${Q.segundoPaso.digitos} números que muestra su app.` : v === eq().codigoUsado ? 'Ese código no corresponde o ya se usó. Espere el siguiente y escríbalo.' : '';
    if (mal) { errorEn(campo, mal); campo.focus(); return false; }
    if (caso() === 'sin_red') { errorDelEnvio(f, SIN_RED); return false; }
    if (loImpide(f)) return false;
    eq().codigoUsado = v;
    return true;
  }

  // Con la app de códigos recién preparada no se da ningún acceso: ni invitar, ni enviar otra vez, ni un rol, ni devolver,
  // ni confirmar la app de otra persona («Estrenar el segundo paso»). Lo dice en vez de pedir un código que no serviría.
  function enEspera(titulo, volver = '') {
    if (caso() !== 'en_espera') return false;
    enPanel(titulo, `${volver}${aviso('aviso', 'reloj', `Su app de códigos es nueva. Por seguridad, podrá dar accesos desde ${aLas({ hace: -2, hora: '9:12' })}. Lo demás lo puede hacer como siempre.`)}`);
    return true;
  }

  // ---------- Invitar: los datos, la revisión y el enlace ----------
  // Lo escrito queda hasta enviar, aunque se cierre el panel (EX-12).
  let borrador = {};
  const INVITAR = 'Invitar a alguien';
  // Lo que se escribió sobre alguien que ya se resolvió por otro lado (enviarle otra vez, cambiarle el rol o devolverle el
  // acceso) no espera en «Invitar a alguien».
  const yaResuelto = (correo) => { if (C.norm(borrador.correo) === C.norm(correo)) borrador = {}; };
  function pideLosDatos() {
    if (enEspera(INVITAR)) return;
    enPanel(INVITAR, `<form id="eq-invitar" class="bloque" data-enviar="eq-revisar" data-entrada="eq-borrador" novalidate>
        <div class="campo"><label for="eq-nombre">Nombre</label><input class="entrada" id="eq-nombre" name="nombre" autocomplete="off" maxlength="80" value="${esc(borrador.nombre)}"><p class="ayuda">Con este nombre saldrá en el panel.</p></div>
        <div class="campo"><label for="eq-correo">Correo de Google de la persona</label><input class="entrada" id="eq-correo" name="correo" type="email" autocomplete="off" maxlength="254" value="${esc(borrador.correo)}"><p class="ayuda">Uno que use solo esa persona, no uno compartido: cada decisión queda con un nombre.</p></div>
        ${eligeRol(borrador.rol || 'revisor')}
      </form>`, enviarCon('eq-invitar', 'Revisar la invitación'));
  }
  function revisa() {
    enPanel('Revise antes de enviar', `${volverA('Corregir', 'eq-corregir')}
      <form id="eq-mandar" class="bloque" data-enviar="eq-mandar" novalidate>
        <div class="correo-escrito"><span class="rotulo">Le llegará a</span><b>${correoDe(borrador)}</b></div>
        ${datos([['Nombre', esc(borrador.nombre)], ['Rol', esc(nombreDelRol(borrador.rol))]])}
        ${aviso('info', 'info', 'Se entra solo con Google. Si este correo no abre una cuenta de Google, o no está escrito igual, la persona no podrá aceptar.')}
        ${campoDelCodigo}
      </form>`, enviarCon('eq-mandar', 'Enviar la invitación'));
  }
  // Ya tiene una invitación, ya es del equipo o estuvo: se dice antes de pedir el código, con lo que la pantalla ya cargó. Si
  // todavía no cargó a esa persona, lo dice el servidor al enviar, con esta misma respuesta.
  function yaEsta(correo) {
    const igual = (x) => C.norm(x.correo) === C.norm(correo), v = lasInvitaciones().find(igual), p = eq().personas.find(igual);
    if (v) return [`${esc(v.nombre)} ya tiene una invitación sin aceptar, como ${esc(nombreDelRol(v.rol))}. ${esc(venceEl(v.vence))}.`, `<button class="btn btn-2 btn-ancho" data-accion="eq-reenviar" data-id="${v.id}">Enviarla otra vez</button>`];
    if (!p) return null;
    if (p.id === yo().id) return ['Ese correo es el suyo. Usted ya es del equipo.', ''];
    if (p.situacion === 'sin_acceso') return [`${esc(p.nombre)} ya estuvo en el equipo y se le quitó el acceso. No hace falta invitar otra vez.`, `<button class="btn btn-2 btn-ancho" data-accion="eq-devolver" data-id="${p.id}">Devolverle el acceso</button>`];
    return [`${esc(p.nombre)} ya es del equipo, como ${esc(nombreDelRol(p.rol))}.`, p.fijo ? '' : `<button class="btn btn-2 btn-ancho" data-accion="eq-rol" data-id="${p.id}">Cambiar su rol</button>`];
  }
  const hayTope = (f) => {
    if (caso() !== 'tope') return false;
    errorDelEnvio(f, `Hoy ya salieron ${Q.invitar.porDia} invitaciones, contando las que se enviaron otra vez. Es el tope de un día. Podrá enviar otra desde ${aLas({ hace: -1, hora: Q.ahora })}.`);
    return true;
  };
  function enlaceListo(v) {
    const enlace = `https://talento.coddvisor.com/equipo/invitacion#${v.id}-7Kq2mXw9RtbVn4Hs`;
    const noSalio = v.correoEstado === 'no_salio';
    enPanel('La invitación está lista', `
      ${noSalio ? aviso('aviso', 'alerta', 'El correo no salió. La invitación vale igual: mándele usted este enlace.') : aviso('ok', 'checkCirculo', `Va un correo en camino a ${correoDe(v)}. Si no le llega en unos minutos, mándele este enlace.`)}
      <div class="campo enlace-inv"><span class="rotulo-campo">Enlace de la invitación</span><p class="enlace-inv__texto">${esc(enlace)}</p>
        <div class="enlace-inv__botones"><button class="btn btn-2" data-accion="eq-copiar" data-enlace="${esc(enlace)}">${ic('copiar')}Copiar el enlace</button><button class="btn btn-2" data-accion="eq-whatsapp">${ic('chat')}Enviar por WhatsApp</button></div>
        <p class="ayuda" role="status" data-copiado></p></div>
      <p class="medio">Cópielo ahora: no se vuelve a mostrar. Si lo pierde, envíe la invitación otra vez.</p>
      ${datos([['Para', esc(v.nombre)], ['Rol', esc(nombreDelRol(v.rol))], ['Vale hasta', `${esc(momento(v.vence))}, una sola vez`]])}
      ${C.discreto('mas', 'Invitar a otra persona', { accion: 'eq-invitar' })}`);
  }

  // ---------- Una invitación sin aceptar ----------
  function abreInvitacion(id) {
    const v = invitacion(id);
    enPanel(v.nombre, `
      ${v.correoEstado === 'no_salio' ? aviso('aviso', 'alerta', 'El correo no salió. Envíe la invitación otra vez y mándele el enlace por WhatsApp.') : ''}
      ${datos([['Correo', correoDe(v)], ['Rol', esc(nombreDelRol(v.rol))], ['Quién invitó', `${esc(persona(v.invito).nombre)}, ${esc(aLas(v.hecha))}`], ['Vale hasta', esc(momento(v.vence))], ...(v.correoEstado === 'no_salio' ? [] : [['Cómo va el correo', C.estado(...CORREO[v.correoEstado])]])])}
      <div class="bloque botones-panel"><button class="btn btn-2 btn-ancho" data-accion="eq-reenviar" data-id="${id}">${ic('enviar')}Enviar otra vez</button></div>
      <div class="bloque botones-panel"><p class="chico medio">Si la cancela, el enlace deja de servir y de aquí se borran el nombre y el correo de esta persona.</p>
      ${C.discreto('cerrado', 'Cancelar la invitación', { accion: 'eq-cancelar', datos: `data-id="${id}"` })}</div>`);
  }
  function reenvia(id) {
    const v = invitacion(id), volver = volverA('Volver', 'eq-invitacion', id);
    if (enEspera('Enviar otra vez', volver)) return;
    enPanel('Enviar otra vez', `${volver}
      <form id="eq-reenviar" class="bloque" data-enviar="eq-reenviar" data-id="${id}" novalidate>
        <div class="correo-escrito"><span class="rotulo">Le llegará a</span><b>${correoDe(v)}</b></div>
        <p>Sale un correo con un enlace nuevo. El anterior deja de servir.</p>${campoDelCodigo}
      </form>`, enviarCon('eq-reenviar', 'Enviar otra vez'));
  }

  // ---------- Una persona del equipo ----------
  function abrePersona(id, nota = '') {
    const p = persona(id), usted = id === yo().id, primer = esc(p.nombre.split(' ')[0]);
    const fijo = usted ? (p.fijo ? 'Este es usted, y su lugar en el equipo es fijo. Su rol y su acceso no se cambian desde aquí.' : 'Este es usted. Su rol y su acceso los cambia otra persona que administra.')
      : p.fijo ? 'Su lugar en el equipo es fijo: así siempre queda alguien que administre. No se cambia desde aquí.' : '';
    const boton = (accion, icono, texto) => `<button class="btn btn-2" data-accion="${accion}" data-id="${id}">${ic(icono)}${texto}</button>`;
    const fuera = p.situacion === 'sin_acceso';
    enPanel(p.nombre, `${nota}
      <div class="persona-f"><span class="avatar avatar-56" aria-hidden="true">${C.iniciales(p.nombre)}</span><div class="doble quiebra"><span>${correoDe(p)}</span>${C.estado(...SITUACION[p.situacion])}</div></div>
      ${p.situacion === 'por_confirmar' && !usted ? `<div class="bloque">${aviso('aviso', 'reloj', `${primer} preparó su app de códigos ${aLas(p.app)}. Falta confirmar que la app es de ${primer}. Hasta entonces, lo que pide el código sigue cerrado.`)}${boton('eq-confirmar', 'escudo', 'Confirmar su app')}</div>` : ''}
      ${p.situacion === 'sin_app' ? aviso('aviso', 'celular', `La app que había se quitó. ${primer} tiene que entrar y preparar otra en su propio celular.`) : ''}
      ${datos([['Rol', `<div class="doble"><b>${esc(nombreDelRol(p.rol))}</b><span class="chico medio">${esc(Q.roles[p.rol].texto)}</span></div>`], ['Última vez que entró', esc(momento(p.ultima))], ['En el equipo desde', `${esc(C.dia(-p.desde.hace))}${p.invito ? `. Invitó ${esc(persona(p.invito).nombre)}` : ''}`]])}
      ${fijo ? aviso('info', 'info', fijo) : ''}
      <div class="bloque botones-panel">
        <div class="botones-par">${fuera && encendida() ? boton('eq-devolver', 'deshacer', 'Devolverle el acceso') : ''}${!fijo && !fuera && encendida() ? boton('eq-rol', 'usuario', 'Cambiar su rol') : ''}${boton('eq-nombre', 'nota', usted ? 'Corregir mi nombre' : 'Corregir su nombre')}</div>
        ${fijo || fuera ? '' : C.discreto('cerrado', 'Quitarle el acceso', { accion: 'eq-quitar', datos: `data-id="${id}"` })}
        ${!encendida() && !fijo ? `<p class="chico medio">${fuera ? 'Devolverle el acceso' : 'Cambiar su rol'} todavía no se puede hacer desde aquí.</p>` : ''}
      </div>`);
  }
  function cambiaRol(id) {
    const p = persona(id), titulo = `Cambiar el rol de ${p.nombre}`, volver = volverA('Volver', 'eq-persona', id);
    if (enEspera(titulo, volver)) return;
    enPanel(titulo, `${volver}
      <form id="eq-rol" class="bloque" data-enviar="eq-rol" data-id="${id}" novalidate>
        <p>Hoy su rol es «${esc(nombreDelRol(p.rol))}». El cambio vale desde lo próximo que abra.</p>${eligeRol(p.rol)}${campoDelCodigo}
      </form>`, enviarCon('eq-rol', 'Guardar el rol'));
  }
  function cambiaNombre(id) {
    enPanel(id === yo().id ? 'Corregir mi nombre' : `Corregir el nombre de ${persona(id).nombre}`, `${volverA('Volver', 'eq-persona', id)}
      <form id="eq-nombre-nuevo" class="bloque" data-enviar="eq-nombre" data-id="${id}" novalidate>
        <div class="campo"><label for="eq-nombre">Nombre</label><input class="entrada" id="eq-nombre" name="nombre" autocomplete="off" maxlength="80" value="${esc(persona(id).nombre)}"><p class="ayuda">Así se verá en el panel. El anterior queda en el historial.</p></div>
      </form>`, enviarCon('eq-nombre-nuevo', 'Guardar el nombre'));
  }
  function devuelve(id) {
    const p = persona(id), titulo = `Devolverle el acceso a ${p.nombre}`, volver = volverA('Volver', 'eq-persona', id);
    if (enEspera(titulo, volver)) return;
    enPanel(titulo, `${volver}
      <form id="eq-devolver" class="bloque" data-enviar="eq-devolver" data-id="${id}" novalidate>
        <p>Vuelve con el rol que tenía, «${esc(nombreDelRol(p.rol))}». No necesita otra invitación.</p>
        <p class="medio">Después, usted u otra persona que administra confirma otra vez la app de ${esc(p.nombre.split(' ')[0])}.</p>${campoDelCodigo}
      </form>`, enviarCon('eq-devolver', 'Devolverle el acceso'));
  }
  function confirmaApp(id) {
    const p = persona(id), primer = esc(p.nombre.split(' ')[0]), titulo = `Confirmar la app de ${p.nombre}`, volver = volverA('Volver', 'eq-persona', id);
    if (enEspera(titulo, volver)) return;
    enPanel(titulo, `${volver}
      <p>La preparó <b>${aLas(p.app)}</b>.</p>
      <ol class="pasos-eq"><li>Llame a ${primer}.</li><li>Pregúntele a qué hora la preparó. No le diga usted la hora.</li><li>Si le dice la misma, confirme.</li></ol>
      <form id="eq-confirmar" class="bloque" data-enviar="eq-confirmar" data-id="${id}" novalidate>${campoDelCodigo}</form>`,
    // Uno solo envía el formulario: con Enter sale la respuesta que no quita nada.
      `<button class="btn btn-3" data-accion="eq-no-es">No es la misma</button><button class="btn btn-2" type="submit" form="eq-confirmar">Sí, es la misma</button>`);
  }

  Object.assign(C.A, {
    'ver-equipo': (el) => {
      const c = el.dataset.caso || '';
      borrador = {};
      Object.assign(eq(), { caso: c, como: Q.salenEn[c] ? 'patricia' : 'lucia', entrada: 'reciente', codigo: true, prefiereCodigo: false });
      C.E.rol = 'equipo'; C.cerrarTodo(); C.ir('quienes');
      // Los casos de invitar llegan con lo que ya se habría escrito.
      if (['tope', 'sin_correo', 'en_espera', 'sin_red'].includes(c)) setTimeout(() => {
        borrador = { nombre: 'Rocío Salinas', correo: 'rocio.salinas.ejemplo@gmail.com', rol: 'revisor' };
        eq().invitaciones = eq().invitaciones.filter((v) => v.correo !== borrador.correo);
        pideLosDatos();
      }, 60);
    },
    'ver-invitacion': (el) => { C.E.rol = ['codigo', 'otra'].includes(el.dataset.caso) ? 'persona' : 'visita'; C.ir(`invitacion-equipo-${el.dataset.caso}`); },
    'eq-ver-mas': (el) => {
      const { lista } = el.dataset, antes = aLaVista[lista] || Q.filas[lista];
      aLaVista[lista] = antes + Q.filas[lista]; enfocar = `${lista}-${antes}`;
      C.render();
    },
    'eq-invitar': pideLosDatos,
    'eq-corregir': pideLosDatos,
    'eq-invitacion': (el) => abreInvitacion(el.dataset.id),
    'eq-reenviar': (el) => reenvia(el.dataset.id),
    'eq-cancelar': (el) => {
      if (caso() === 'sin_red') { C.toast(SIN_RED, { icono: 'alerta' }); return; }
      if (caso() === 'a_la_vez') {
        // Aceptó en el momento en que se cancelaba: vale una de las dos, entera, y quien llegó segundo ve cómo quedó.
        eq().caso = '';
        const p = acepta(invitacion(el.dataset.id));
        C.render(); C.volverA(document.querySelector(`#app .abre[data-id="${p.id}"]`));
        abrePersona(p.id, aviso('aviso', 'alerta', `${esc(p.nombre)} aceptó hace un momento, así que la invitación no se canceló. Así quedó:`));
        return;
      }
      eq().invitaciones = eq().invitaciones.filter((v) => v.id !== el.dataset.id);
      cambio({ que: 'cancelo' });
      terminar('La invitación ya no vale, aunque el correo haya llegado.');
    },
    'eq-copiar': (el) => {
      navigator.clipboard?.writeText(el.dataset.enlace).catch(() => { /* la maqueta no lo necesita */ });
      C.capaArriba().querySelector('[data-copiado]').innerHTML = C.estado('ok', 'check', 'Enlace copiado');
    },
    'eq-whatsapp': () => C.toast('En la maqueta no se abre WhatsApp. Ahí llega el enlace con un mensaje ya escrito.', { icono: 'info' }),
    'eq-persona': (el) => abrePersona(el.dataset.id),
    'eq-rol': (el) => cambiaRol(el.dataset.id),
    'eq-nombre': (el) => cambiaNombre(el.dataset.id),
    'eq-devolver': (el) => devuelve(el.dataset.id),
    'eq-confirmar': (el) => confirmaApp(el.dataset.id),
    'eq-no-es': () => { const f = document.getElementById('eq-confirmar'); f.dataset.noEs = ''; f.requestSubmit(); },
    // Pregunta antes: volver a darle el acceso no es un toque (pide el código y confirmar su app).
    'eq-quitar': (el) => {
      const p = persona(el.dataset.id);
      C.abrirDialogo({
        titulo: `¿Quitarle el acceso a ${p.nombre}?`,
        cuerpo: `<p>Sale del panel en este momento, aunque lo tenga abierto. Su cuenta de Talento sigue igual y lo que hizo queda anotado.</p><p class="medio">${encendida() ? `Si después se lo devuelve, habrá que confirmar otra vez la app de ${esc(p.nombre.split(' ')[0])}.` : 'Devolvérselo todavía no se puede hacer desde aquí.'}</p>`,
        pie: `<button class="btn btn-3" data-accion="cerrar">Volver</button><button class="btn btn-2 btn-ancho" data-accion="eq-quitar-si" data-id="${p.id}">Quitarle el acceso</button>`,
      });
    },
    'eq-quitar-si': (el) => {
      if (caso() === 'sin_red') { C.cerrar(); C.toast(SIN_RED, { icono: 'alerta' }); return; }
      const p = persona(el.dataset.id);
      p.situacion = 'sin_acceso';
      cambio({ que: 'quito', a: p.id });
      terminar(`${p.nombre} ya no tiene acceso.`, p.id);
    },
  });

  C.ENTRADAS['eq-borrador'] = (f) => { borrador = { nombre: f.elements.nombre.value, correo: f.elements.correo.value, rol: f.elements.rol.value }; };
  Object.assign(C.ENVIOS, {
    'eq-revisar': (f) => {
      const { nombre, correo } = f.elements;
      borrador = { nombre: nombre.value.trim(), correo: correo.value.trim(), rol: f.elements.rol.value };
      limpiar(f);
      if (!borrador.nombre) errorEn(nombre, 'Escriba el nombre de la persona.');
      if (!/^\S+@\S+\.\S+$/.test(borrador.correo)) errorEn(correo, 'Escriba un correo, por ejemplo nombre@gmail.com.');
      const mal = f.querySelector('[aria-invalid]');
      if (mal) { mal.focus(); return; }
      const esta = yaEsta(borrador.correo);
      if (esta) enPanel(INVITAR, `${volverA('Corregir el correo', 'eq-corregir')}${aviso('info', 'info', esta[0])}`, esta[1]); else revisa();
    },
    'eq-mandar': (f) => {
      if (!daElCodigo(f, hayTope)) return;
      const v = { ...borrador, id: `inv${eq().invitaciones.length}${eq().cambios.length}`, invito: yo().id, hecha: AHORA(), vence: { hace: -Q.invitar.dias, hora: Q.ahora }, correoEstado: caso() === 'sin_correo' ? 'no_salio' : 'en_camino' };
      eq().invitaciones.push(v);
      cambio({ que: 'invito', a: v.id, rol: v.rol });
      borrador = {};
      C.render(); enlaceListo(v);
    },
    'eq-reenviar': (f) => {
      if (!daElCodigo(f, hayTope)) return;
      const v = invitacion(f.dataset.id);
      Object.assign(v, { hecha: AHORA(), vence: { hace: -Q.invitar.dias, hora: Q.ahora }, correoEstado: caso() === 'sin_correo' ? 'no_salio' : 'en_camino' });
      eq().invitaciones.sort((a, b) => b.vence.hace - a.vence.hace);
      cambio({ que: 'reenvio', a: v.id });
      yaResuelto(v.correo);
      C.render(); enlaceListo(v);
    },
    'eq-rol': (f) => {
      const p = persona(f.dataset.id), nuevo = f.elements.rol.value;
      if (nuevo === p.rol) { limpiar(f); errorDelEnvio(f, 'Ya tiene ese rol. Elija otro o vuelva.'); return; }
      if (!daElCodigo(f)) return;
      if (caso() === 'a_la_vez') {
        // Otra persona que administra llegó primero: vale lo suyo, y esta ve cómo quedó.
        eq().caso = '';
        const otro = nuevo === 'administrador' ? 'lector' : 'administrador';
        cambio({ que: 'rol', a: p.id, de: p.rol, al: otro, quien: 'patricia' });
        p.rol = otro;
        C.render(); abrePersona(p.id, aviso('aviso', 'alerta', `${esc(persona('patricia').nombre)} cambió a esta persona hace un momento. Lo que usted eligió no se guardó. Así quedó:`));
        return;
      }
      cambio({ que: 'rol', a: p.id, de: p.rol, al: nuevo });
      p.rol = nuevo;
      yaResuelto(p.correo);
      terminar(`Listo. El rol de ${p.nombre} ahora es ${nombreDelRol(nuevo)}.`, p.id);
    },
    'eq-nombre': (f) => {
      const p = persona(f.dataset.id), campo = f.elements.nombre, nuevo = campo.value.trim();
      limpiar(f);
      if (!nuevo) { errorEn(campo, 'Escriba el nombre de la persona.'); campo.focus(); return; }
      if (caso() === 'sin_red') { errorDelEnvio(f, SIN_RED); return; }
      if (nuevo !== p.nombre) { cambio({ que: 'nombre', de: p.nombre, al: nuevo }); p.nombre = nuevo; }
      terminar('Listo. El nombre quedó guardado.', p.id);
    },
    'eq-devolver': (f) => {
      if (!daElCodigo(f)) return;
      const p = persona(f.dataset.id);
      p.situacion = 'por_confirmar';
      cambio({ que: 'devolvio', a: p.id });
      yaResuelto(p.correo);
      const primer = esc(p.nombre.split(' ')[0]), ya = yaPuede(p.rol);
      C.render(); abrePersona(p.id, aviso('ok', 'checkCirculo', ya ? `Listo. ${primer} ya puede entrar con su Google y ${ya}.` : `Listo. ${primer} podrá entrar cuando se confirme que la app es de ${primer}.`));
    },
    'eq-confirmar': (f) => {
      const p = persona(f.dataset.id), si = !('noEs' in f.dataset);
      delete f.dataset.noEs;
      if (!daElCodigo(f)) return;
      p.situacion = si ? 'activo' : 'sin_app';
      terminar(si ? `Listo. ${p.nombre} ya puede hacer todo lo de su rol.` : `Esa app se quitó. ${p.nombre} tiene que preparar otra.`, p.id);
    },
  });

  // ---------- Lo que ve la persona invitada ----------
  // El correo, y el enlace en cada caso. Sin haber entrado solo se dice cómo está la invitación: ni quién invita, ni el rol,
  // ni el correo. Entra con Google, prepara su app o escribe su código, y acepta.
  const laDeEjemplo = () => invitacion('camila') || eq().invitaciones[0] || { ...Q.invitaciones.find((v) => v.id === 'camila') };
  const hoja = (titulo, dentro) => ({ titulo, html: `<div class="pagina pagina-entrar"><div class="tarjeta bloque">${dentro}</div></div>` });
  const privacidad = `<div><p class="chico medio">Antes de entrar, lea cómo usamos sus datos.</p>${C.discreto('candado', 'Aviso de privacidad', { href: D.enlaces.privacidad, datos: 'target="_blank" rel="noopener"' })}</div>`;
  const conGoogleDe = (texto) => `<button class="btn btn-3 btn-ancho" data-accion="inv-google">${ic('google')}${texto}</button>`;
  const suInvitacion = (v) => datos([['Le invita', esc(persona(v.invito).nombre)], ['Su rol', `<div class="doble"><b>${esc(nombreDelRol(v.rol))}</b><span class="chico medio">${esc(Q.roles[v.rol].texto)}</span></div>`], ['Vale hasta', esc(momento(v.vence))]]);
  const suCodigo = (texto) => `<form class="bloque" data-enviar="inv-aceptar" novalidate><div class="campo"><label for="eq-codigo">Código</label><input class="entrada campo-corto" id="eq-codigo" name="codigo" inputmode="numeric" autocomplete="one-time-code" maxlength="7"><p class="ayuda">${texto}</p></div>
      <button class="btn btn-1 btn-ancho" type="submit">Aceptar la invitación</button></form>`;
  // Lo que ya no sirve: qué pasó y qué hacer (EX-04).
  const yaNo = (titulo, texto, paso = '') => hoja(titulo, `<h1>${titulo}</h1><p class="medio">${texto}</p>${paso}`);
  const INVITACION = {
    correo: () => {
      const v = laDeEjemplo();
      return {
        titulo: 'El correo de la invitación',
        html: `<div class="pagina pagina-entrar"><p class="chico medio">Así le llega el correo a ${esc(v.nombre)}.</p>
          <article class="tarjeta correo-inv"><header><b>${esc(persona(v.invito).nombre)} le invita al equipo de Coddvisor</b><span class="chico medio">De: Coddvisor Talento</span><span class="chico medio quiebra">Para: ${correoDe(v)}</span></header>
            <div class="bloque"><p>Hola, ${esc(v.nombre)}:</p>
              <p>${esc(persona(v.invito).nombre)} le invita a ayudar en Coddvisor Talento con el rol «${esc(nombreDelRol(v.rol))}».</p>
              <div><a class="btn btn-1" href="#invitacion-equipo-entrar">Ver la invitación</a></div>
              <p>Entre con la cuenta de Google de este correo. La invitación sirve una sola vez y vale hasta el ${esc(C.fecha(-v.vence.hace))}.</p>
              <p class="chico medio">¿No la esperaba? No haga nada: si nadie la acepta, deja de valer sola.</p></div></article></div>`,
      };
    },
    entrar: () => hoja('Le invitan al equipo de Coddvisor', `<h1>Le invitan al equipo de Coddvisor</h1><p class="medio">Entre con la cuenta de Google del correo que recibió la invitación. Después volverá aquí.</p>${privacidad}${conGoogleDe('Seguir con Google')}`),
    app: () => {
      const v = laDeEjemplo();
      return hoja('Le invitan al equipo de Coddvisor', `<h1>Le invitan al equipo de Coddvisor</h1>${suInvitacion(v)}
        <h2>Primero, prepare su app de códigos</h2><p>Es una segunda llave: un código que cambia solo en su celular. Lo muestra una app gratuita, por ejemplo Google Authenticator.</p>
        <p class="medio">Use su propio celular, no el de quien le ayuda.</p>
        <button class="btn btn-1 btn-ancho" data-accion="ir" data-ir="invitacion-equipo-clave">Preparar mi app de códigos</button>`);
    },
    clave: () => hoja('Prepare su app de códigos', `${C.discreto('flecha', 'Volver a la invitación', { href: '#invitacion-equipo-app' })}<h1>Prepare su app de códigos</h1>
        <ol class="pasos-eq"><li>Abra su app de códigos. Si está en este celular, toque el botón.</li><li>Si la clave no entró sola, cópiela y péguela en la app.</li><li>Escriba aquí el código que le muestre.</li></ol>
        <button class="btn btn-2 btn-ancho" data-accion="inv-app">${ic('celular')}Abrir mi app de códigos</button>
        <div class="campo enlace-inv"><span class="rotulo-campo">Clave para la app</span><p class="enlace-inv__texto">JBSW Y3DP EHPK 3PXP</p><button class="btn btn-2 btn-ancho" data-accion="inv-copiar">${ic('copiar')}Copiar la clave</button></div>
        ${suCodigo(`Los ${Q.segundoPaso.digitos} números que ve ahora. Cambian solos.`)}`),
    codigo: () => hoja('Le invitan al equipo de Coddvisor', `<h1>Le invitan al equipo de Coddvisor</h1>${suInvitacion(laDeEjemplo())}${suCodigo(`Los ${Q.segundoPaso.digitos} números que muestra la app de códigos que ya tiene. Cambian solos.`)}`),
    lista: () => {
      const p = persona(eq().aceptada) || eq().personas.find((x) => x.situacion === 'por_confirmar') || Q.personas.find((x) => x.situacion === 'por_confirmar');
      const ya = abierto(p.rol);
      const queda = { cola: ['Mientras tanto, ya puede revisar los avisos.', 'Ir a revisar los avisos'], cifras: ['Mientras tanto, ya puede ver las cifras.', 'Ver las cifras'] }[ya];
      return hoja('Ya es del equipo', `<h1>Ya es del equipo, ${esc(p.nombre.split(' ')[0])}</h1>${loQueFalta(p)}
        ${queda ? `<p>${queda[0]}</p><button class="btn btn-1 btn-ancho" data-accion="inv-panel" data-id="${p.id}" data-ir="${ya}">${queda[1]}</button>` : '<p>Cuando la confirmen, vuelva a entrar con su Google.</p>'}`);
    },
    otra: () => yaNo('Esta invitación es para otro correo', `Entró con ${esc(Q.cuentaDeAfuera)}. Entre con la cuenta de Google del correo que recibió la invitación.`, conGoogleDe('Entrar con otra cuenta')),
    // Un Google que nunca entró a Talento no tiene cuenta, y esta invitación no se la da: vuelve sin haber entrado.
    sin_cuenta: () => yaNo('Esta invitación es para otro correo', 'Entre con la cuenta de Google del correo que recibió la invitación.', conGoogleDe('Entrar con otra cuenta')),
    vencida: () => yaNo('Esta invitación venció', `Valía ${Q.invitar.dias} días. Pida otra a la persona que le invitó.`),
    cancelada: () => yaNo('Esta invitación se canceló', 'Ya no sirve para entrar. Si cree que es un error, hable con la persona que le invitó.'),
    usada: () => yaNo('Esta invitación ya se usó', 'Si la aceptó usted, entre al panel con la misma cuenta de Google. Si no fue usted, avísele a la persona que le invitó.', conGoogleDe('Entrar al panel')),
    anterior: () => yaNo('Este enlace ya no sirve', 'Quizás le enviaron la invitación otra vez: abra el correo más nuevo. Si no lo encuentra, pida otra a la persona que le invitó.'),
  };
  C.V['invitacion-equipo'] = (param) => (INVITACION[param] || INVITACION.anterior)();

  Object.assign(C.A, {
    // En la maqueta no se abre Google: sigue como si hubiera entrado con la cuenta correcta.
    'inv-google': () => { if (C.leer().param === 'usada') { C.A['inv-panel']({ dataset: { id: 'ines', ir: 'cola' } }); return; } C.E.rol = 'persona'; C.ir('invitacion-equipo-app'); },
    'inv-app': () => C.toast('En la maqueta no se abre ninguna app. Escriba cualquier código de 6 números.', { icono: 'info' }),
    'inv-copiar': () => C.toast('Clave copiada.'),
    'inv-panel': (el) => { Object.assign(eq(), { como: el.dataset.id, codigo: false, entrada: 'reciente', prefiereCodigo: false, caso: '' }); C.E.rol = 'equipo'; C.ir(el.dataset.ir); },
  });
  C.ENVIOS['inv-aceptar'] = (f) => {
    if (!daElCodigo(f)) return;
    eq().aceptada = acepta(laDeEjemplo()).id;
    C.ir('invitacion-equipo-lista');
  };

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
      mejora: ['Era «Quién lo ve», y solo se miraba. Ahora se llama «Equipo de Coddvisor» y se cambia desde aquí, sin pedírselo a un administrador del repositorio (R44, RF-TAL-52).'],
      nuevo: ['Invitar: nombre, correo y rol; después, el correo tal como se escribió, y un código de la app. Al final, el enlace, una sola vez.', 'Tocar un nombre abre su panel: corregir el nombre, cambiar el rol, quitar o devolver el acceso.', 'Nadie se cambia el rol ni se quita a sí mismo, y un lugar fijo no se mueve: el panel dice por qué.', 'Quitar pregunta antes, porque devolver el acceso pide un código y confirmar la app otra vez.', 'Una invitación que venció o se canceló se va de la lista, y el historial ya no dice a quién era.', 'Los casos se abren desde Pantallas: antes de encender, recién empieza, dos cambian lo mismo a la vez (el rol de Diego, o cancelar a quien justo aceptó), el tope del día, el correo apagado, su app recién preparada y sin internet.', 'Al escribir un correo que ya está (camila.soto.ejemplo, diego.salas.ejemplo o tomas.arce.ejemplo, de gmail.com) se dice antes de pedir el código. Si la pantalla todavía no cargó a esa persona, lo dice el servidor al enviar, y el código no se gasta.', 'Para construir: «Eleccion», del catálogo, necesita una línea de detalle por opción (qué puede cada rol). Cargando, la lista que no carga y el botón mientras envía son los de toda la web.', 'Confirmar la app de otra persona es de la función «Estrenar el segundo paso»: aquí se ve dónde entra, y su propia maqueta puede cambiarla.', '«Lo que leyó y decidió el equipo» y «Qué ve cada rol» siguen como en R13.'],
    },
    'invitacion-equipo': {
      nuevo: ['Lo que ve la persona invitada: el correo, entrar con Google, su app de códigos y aceptar.', 'Sin haber entrado solo se dice que hay una invitación: ni quién invita, ni el rol, ni el correo.', 'Con otra cuenta lee con cuál entró, y no a qué correo se invitó.', 'La espera no dice a qué hora se preparó la app: es lo que se pregunta por teléfono.', 'Cuando exista «Estrenar el segundo paso», preparar la app pide antes entrar otra vez con Google.', 'Al aceptar lee qué falta y quién lo da. Revisar avisos ya se abre con Google, hasta antes de abrir Talento (R50).', 'Vencida, cancelada, ya usada y un enlace anterior se abren desde Pantallas.'],
    },
  });
})();

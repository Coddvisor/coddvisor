/* Talento, maqueta del rediseño: el CV a toques (RF-TAL-29, ronda R17).
   Sin cuenta: lo que la persona escribe vive en la página y, solo si ella lo toca, en este teléfono.
   Una pregunta por pantalla, tarjetas de tareas que ella toca, «Mi primer trabajo» para quien todavía
   no trabajó, la revisión, el PDF y el guardado. Ninguna pantalla manda nada: el CV no sale del teléfono.
   Las tarjetas, las opciones y los topes son datos (D.cv): en producción vienen de paises/pe/cv.json. */
(() => {
  'use strict';
  const D = window.D;
  const { esc, ic } = C;

  // ---------- Los datos: tarjetas por oficio, las cuatro preguntas, tiempos, estudios, horarios y topes ----------
  // Las tarjetas dicen lo que se hizo, nunca para quién (ni a quién se cuidó). Se tocan: salen sin marcar.
  D.cv = {
    topes: { trabajos: 3, tareas: 6, propias: 2, letrasPropia: 120, nombre: 120, lugar: 60, celular: 15 },
    oficios: [
      { v: 'tienda', t: 'Tienda o bodega' }, { v: 'cocina', t: 'Cocina' }, { v: 'mesas', t: 'Atención en mesas' },
      { v: 'caja', t: 'Caja' }, { v: 'reparto', t: 'Reparto' }, { v: 'almacen', t: 'Almacén' },
      { v: 'limpieza', t: 'Limpieza' }, { v: 'panaderia', t: 'Panadería' }, { v: 'ventas', t: 'Ventas' },
    ],
    otro: { v: 'otro', t: 'Otro oficio' },
    tiempos: ['Menos de 3 meses', 'De 3 a 6 meses', 'De 6 meses a 1 año', 'De 1 a 3 años', 'Más de 3 años'],
    estudios: ['Primaria', 'Secundaria incompleta', 'Secundaria completa', 'Técnico, en curso o terminado', 'Universitario, en curso o terminado'],
    horarios: ['Mañanas', 'Tardes', 'Noches', 'Madrugadas', 'Fines de semana'],
    tarjetas: {
      tienda: ['Atendí a los clientes en el mostrador', 'Cobré y di el vuelto', 'Acomodé la mercadería en los estantes', 'Recibí los pedidos y los revisé', 'Conté el stock y avisé lo que faltaba', 'Puse los precios en cada producto', 'Mantuve limpia y ordenada la tienda', 'Abrí y cerré el local'],
      cocina: ['Piqué y preparé ingredientes', 'Cociné platos del menú', 'Lavé vajilla y ollas', 'Mantuve limpia la cocina', 'Recibí y guardé los productos', 'Armé los pedidos para llevar', 'Respeté la higiene al manipular alimentos', 'Serví y presenté los platos'],
      mesas: ['Recibí a los clientes y les busqué mesa', 'Tomé los pedidos', 'Serví platos y bebidas', 'Limpié y preparé las mesas', 'Cobré la cuenta', 'Expliqué la carta y respondí dudas', 'Llevé los pedidos a la cocina', 'Atendí varias mesas a la vez'],
      caja: ['Cobré en efectivo, con tarjeta y con billeteras digitales', 'Di el vuelto sin errores', 'Cuadré la caja al cerrar', 'Entregué boletas y facturas', 'Respondí consultas de precios', 'Revisé que los billetes fueran buenos', 'Anoté las ventas del día', 'Atendí a los clientes en la fila'],
      reparto: ['Entregué pedidos a domicilio', 'Conocí las rutas y los distritos', 'Repartí en moto, en bicicleta o a pie', 'Cobré contra entrega', 'Revisé que el pedido estuviera completo', 'Llevé la mercadería sin dañarla', 'Cumplí los horarios de entrega', 'Anoté lo que entregué'],
      almacen: ['Recibí la mercadería y la revisé con la guía', 'Ordené los productos por tipo y por fecha', 'Cargué y descargué camiones', 'Hice el conteo de inventario', 'Preparé los pedidos para despachar', 'Rotulé las cajas', 'Usé carretilla o montacargas', 'Mantuve limpio el almacén'],
      limpieza: ['Limpié pisos, vidrios y baños', 'Ordené y desinfecté los ambientes', 'Usé productos de limpieza con precaución', 'Recogí y saqué la basura', 'Repuse jabón, papel y otros insumos', 'Limpié cocinas y equipos', 'Dejé el local listo antes de abrir', 'Seguí una lista de tareas por turno'],
      panaderia: ['Amasé y formé el pan', 'Horneé pan y pasteles', 'Preparé masas y rellenos', 'Atendí el mostrador de la panadería', 'Empaqué el pan y los pedidos', 'Limpié el horno y los equipos', 'Controlé el tiempo y el calor del horno', 'Recibí y pesé los insumos'],
      ventas: ['Ofrecí productos a los clientes', 'Expliqué precios y características', 'Cerré ventas y cobré', 'Atendí clientes por mensaje o por teléfono', 'Visité clientes para ofrecerles productos', 'Llevé el registro de mis ventas', 'Armé vitrinas y exhibidores', 'Volví a contactar a clientes'],
    },
    // Para «Otro»: las tareas que sirven en cualquier trabajo.
    generales: ['Atendí a las personas con amabilidad', 'Cumplí mis horarios y mis turnos', 'Trabajé en equipo con mis compañeros', 'Seguí las indicaciones de mi encargado', 'Ordené y limpié mi lugar de trabajo', 'Mantuve en buen estado las herramientas y los materiales', 'Cargué y moví cosas pesadas', 'Aprendí tareas nuevas con rapidez'],
    // «Mi primer trabajo»: cuatro preguntas de hechos. Cada «sí» abre sus tarjetas. No se pregunta por estudios.
    primer: [
      { k: 'vender', pregunta: '¿Ha vendido algo?', titulo: '¿Qué hizo al vender?', tarjetas: ['Vendí cosas en un puesto o en la calle', 'Vendí por mensajes o por redes', 'Vendí comida o postres', 'Vendí ropa o artículos usados', 'Cobré y di el vuelto', 'Llevé la cuenta de lo que vendí'] },
      { k: 'atender', pregunta: '¿Ha atendido a personas?', titulo: '¿Qué hizo al atender?', tarjetas: ['Atendí a clientes o a visitas', 'Recibí y orienté a las personas', 'Contesté llamadas o mensajes', 'Ayudé a encontrar lo que buscaban', 'Atendí en mesas o en un mostrador', 'Resolví reclamos con calma'] },
      { k: 'organizar', pregunta: '¿Ha organizado, ordenado o llevado cuentas?', titulo: '¿Qué hizo al organizar o llevar cuentas?', tarjetas: ['Ordené mercadería o materiales', 'Llevé las cuentas de lo que entraba y salía', 'Anoté pedidos y entregas', 'Armé listas y horarios', 'Organicé el espacio de un local', 'Guardé boletas y papeles en orden'] },
      { k: 'preparar', pregunta: '¿Ha preparado, limpiado, reparado o armado algo?', titulo: '¿Qué hizo al preparar, limpiar o armar?', tarjetas: ['Preparé comidas o bebidas', 'Limpié y desinfecté ambientes', 'Reparé aparatos, ropa o muebles', 'Armé muebles o productos', 'Pinté o arreglé paredes', 'Usé herramientas manuales o eléctricas'] },
    ],
  };
  const T = D.cv.topes;
  const tarjetasDe = (oficio) => (D.cv.tarjetas[oficio] || D.cv.generales).map((t, i) => ({ id: `${D.cv.tarjetas[oficio] ? oficio : 'otro'}:${i}`, t }));
  const tarjetasPrimer = (k) => D.cv.primer.find((p) => p.k === k).tarjetas.map((t, i) => ({ id: `${k}:${i}`, t }));
  const textoDe = (id) => {
    const [g, i] = id.split(':');
    return (D.cv.tarjetas[g] || (g === 'otro' ? D.cv.generales : (D.cv.primer.find((p) => p.k === g) || { tarjetas: [] }).tarjetas))[+i] || '';
  };
  const oficioT = (v) => (D.cv.oficios.find((o) => o.v === v) || D.cv.otro).t;

  // ---------- El estado: vive en la página. Solo si la persona lo toca, también en este teléfono ----------
  const GUARDADO = 'talento-maqueta-cv-guardado';
  const trabajoVacio = () => ({ oficio: '', lugar: '', tiempo: '', tareas: [], propias: ['', ''] });
  const vacio = () => ({ antes: '', trabajos: [trabajoVacio()], pn: { vender: '', atender: '', organizar: '', preparar: '' }, pnTareas: [], propias: ['', ''], estudios: '', nombre: '', distrito: '', celular: '', busca: [], horarios: [], guardado: false, bajado: false });
  let cv = vacio();
  try { const g = JSON.parse(localStorage.getItem(GUARDADO) || 'null'); if (g) cv = Object.assign(vacio(), g, { guardado: true }); } catch { /* dato dañado: se empieza de cero */ }
  C.cvEstado = () => cv;
  const persistir = () => {
    if (!cv.guardado) return true;
    try { localStorage.setItem(GUARDADO, JSON.stringify(cv)); return true; } catch {
      cv.guardado = false;
      C.toast('No hay espacio para guardarlo en este teléfono. Puede bajar su CV igual.', { icono: 'alerta' });
      return false;
    }
  };
  const tomar = (ruta) => ruta.split('.').reduce((o, k) => o?.[k], cv);
  const poner = (ruta, v) => { const ks = ruta.split('.'); const o = ks.slice(0, -1).reduce((x, k) => x[k], cv); o[ks.at(-1)] = v; };
  /** Desde la revisión se corrige una parte entera y se vuelve a ella: la parte que se corrige, o nada. */
  let corrige = '';
  const llenas = (xs) => xs.filter((x) => x.trim()).length;

  // ---------- El camino: qué pantallas siguen, según lo que respondió ----------
  function pasos() {
    const p = ['inicio', 'antes'];
    // Antes de responder cuenta como quien ya trabajó: así lo que falta no crece de golpe.
    if (cv.antes !== 'no') {
      cv.trabajos.forEach((_, i) => p.push(`oficio-${i}`, `lugar-${i}`, `tiempo-${i}`, `tareas-${i}`));
      if (cv.trabajos.length < T.trabajos) p.push('otro');
      p.push('estudios');
    } else {
      for (const q of D.cv.primer) { p.push(q.k); if (cv.pn[q.k] === 'si') p.push(`tareas-${q.k}`); }
      p.push('propias');
    }
    p.push('nombre', 'distrito', 'celular', 'oficios', 'horarios', 'revisa', 'listo');
    return p;
  }
  /** La parte del CV de la que es una pregunta. */
  const parteDe = (id) => (/-\d+$/.test(id) ? `trabajo-${id.split('-')[1]}` : id === 'propias' || D.cv.primer.some((q) => id === q.k || id === `tareas-${q.k}`) ? 'primer' : ['nombre', 'distrito', 'celular'].includes(id) ? 'datos' : id);
  const preguntas = () => pasos().filter((s) => s !== 'inicio' && s !== 'listo' && s !== 'revisa');
  const idBase = (id) => (/^(oficio|lugar|tiempo|tareas)-\d+$/.test(id) ? id.split('-')[0] : /^tareas-/.test(id) ? 'tareas-pn' : id);

  // ---------- Piezas ----------
  const AVISO_TEXTO = 'Cuente lo que hizo, no para quién. No ponga salud, religión ni su DNI.';
  const opcion = (tipo, nombre, ruta, valor, texto, marcado, extra = '') => `<label class="casilla cv-op"><input type="${tipo}" name="${nombre}" value="${esc(valor)}" data-k="${ruta}" data-cambio="cv"${extra}${marcado ? ' checked' : ''}><span>${esc(texto)}</span></label>`;
  const total = (ctx) => (ctx === 'pn' ? cv.pnTareas.length + llenas(cv.propias) : cv.trabajos[+ctx].tareas.length + llenas(cv.trabajos[+ctx].propias));
  const cuentaT = (ctx) => `<p class="chico medio" data-cv-cuenta="${ctx}" aria-live="polite">Lleva ${total(ctx)} de ${T.tareas}.</p>`;
  const propias = (ruta, lista, ctx) => `<div class="bloque"><div class="campo"><span class="rotulo-campo">¿Hizo algo más?</span><p class="medio">Escríbalo con sus palabras, si quiere.</p><p class="ayuda">${AVISO_TEXTO}</p>
      ${lista.map((v, i) => `<label for="cv-propia-${i}">Algo más que hizo ${i + 1}</label><input class="entrada" id="cv-propia-${i}" type="text" maxlength="${T.letrasPropia}" value="${esc(v)}" data-k="${ruta}.${i}" data-entrada="cv" data-ctx="${ctx}" autocomplete="off">`).join('')}
      </div></div>`;
  const cabecera = (id, i) => {
    const q = preguntas(), n = q.indexOf(id) + 1;
    const final = id === 'revisa' || id === 'listo';
    const atras = pasos()[Math.max(0, pasos().indexOf(id) - 1)];
    return `<div class="cv-cab">${C.discreto('izq', 'Atrás', { href: `#cv-${corrige && parteDe(atras) !== parteDe(id) ? 'revisa' : atras}` })}
      ${id === 'listo' ? '' : final ? `<p class="rotulo">Último paso</p>` : `<p class="rotulo">Pregunta ${n} de ${q.length}</p>${C.barraMeta(n, q.length, `Pregunta ${n} de ${q.length}`)}`}</div>`;
  };
  /** Si ya respondió algo que se puede saltar: el botón dice que lo deja en blanco. */
  const hayAlgo = (id) => ({ lugar: () => cv.trabajos[+id.split('-')[1]].lugar.trim(), estudios: () => cv.estudios, propias: () => llenas(cv.propias), celular: () => cv.celular.trim(), oficios: () => cv.busca.length, horarios: () => cv.horarios.length })[idBase(id)]?.();
  const boton2 = (accion, texto) => `<button class="btn btn-3" type="button" data-accion="${accion}">${texto}</button>`;
  const marco = (id, { titulo, ayuda = '', cuerpo = '', sigue = 'Seguir', salta = false, otro = '' }) => `<div class="pagina pagina-cv"><form class="cv-paso" data-enviar="cv" data-paso="${id}" novalidate>
      ${cabecera(id)}
      <div class="cv-pregunta"><h1>${esc(titulo)}</h1>${ayuda ? `<p class="medio">${esc(ayuda)}</p>` : ''}</div>
      ${cuerpo}
      <div class="fila-botones"><button class="btn btn-1" type="submit">${corrige && parteDe(siguiente(id)) !== parteDe(id) ? 'Volver a mi CV' : esc(sigue)}</button>${salta ? boton2('cv-saltar', hayAlgo(id) ? 'Dejar en blanco' : 'Saltar') : otro || (corrige && parteDe(siguiente(id)) === parteDe(id) ? boton2('cv-a-revisar', 'Volver a mi CV') : '')}</div>
    </form></div>`;

  // ---------- La hoja del CV: lo que se ve al revisar y lo que baja en el PDF ----------
  // Sin tildes ni eñes, solo en el nombre del archivo: hay teléfonos que no las admiten ahí.
  const nombreArchivo = () => `CV-${cv.nombre.normalize('NFD').replace(/\p{M}/gu, '').trim().replace(/[^A-Za-z0-9]+/g, '-')}.pdf`;
  const tareasTexto = (t) => [...t.tareas.map(textoDe), ...t.propias.filter((x) => x.trim())];
  const lista = (xs) => (xs.length ? `<ul class="cv-lista">${xs.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '');
  const corregir = (paso, que) => C.discreto('editar', 'Corregir', { accion: 'cv-corregir', datos: `data-paso="${paso}" aria-label="Corregir: ${esc(que)}"` });
  const seccion = (titulo, paso, cuerpo) => `<section class="cv-seccion"><h3>${titulo}</h3>${cuerpo}${corregir(paso, titulo)}</section>`;
  // En el orden del PDF: sus datos, lo que busca, sus horarios, lo que hizo y sus estudios.
  function hoja() {
    const trabajos = cv.trabajos.map((t, i) => ({ t, i })).filter(({ t }) => t.oficio);
    let h = `<article class="tarjeta cv-hoja" aria-label="Su CV"><header class="cv-quien"><h2 class="cv-nombre">${esc(cv.nombre) || '<span class="suave">Todavía no escribió su nombre</span>'}</h2>${cv.distrito ? `<p>${esc(cv.distrito)}</p>` : ''}${cv.celular.trim() ? `<p>Celular: ${esc(cv.celular.trim())}</p>` : ''}${corregir('nombre', 'Su nombre y sus datos')}</header>`;
    if (cv.busca.length) h += seccion('Trabajo que busca', 'oficios', `<p>${esc(cv.busca.map(oficioT).join(', '))}</p>`);
    if (cv.horarios.length) h += seccion('Horarios en que puede trabajar', 'horarios', `<p>${esc(cv.horarios.join(', '))}</p>`);
    if (cv.antes === 'si' && trabajos.length) {
      h += `<section class="cv-seccion"><h3>Experiencia</h3>${trabajos.map(({ t, i }) => {
        const que = `${oficioT(t.oficio)}${t.lugar.trim() ? `, ${t.lugar.trim()}` : ''}`;
        return `<div class="cv-trabajo"><b>${esc(que)}</b>${t.tiempo ? `<span class="chico suave">${esc(t.tiempo)}</span>` : ''}${lista(tareasTexto(t))}
        ${corregir(`oficio-${i}`, que)}${C.discreto('basura', 'Quitar este trabajo', { accion: 'cv-quitar-trabajo', datos: `data-i="${i}" aria-label="Quitar este trabajo: ${esc(que)}"` })}</div>`;
      }).join('')}</section>`;
    }
    if (cv.antes === 'no') {
      const todas = [...cv.pnTareas.map(textoDe), ...cv.propias.filter((x) => x.trim())];
      if (todas.length) h += seccion('Mi primer trabajo', 'vender', lista(todas));
    }
    if (cv.antes === 'si' && cv.estudios) h += seccion('Estudios', 'estudios', `<p>${esc(cv.estudios)}</p>`);
    // Lo que se saltó se agrega desde aquí, sin repasar todo.
    const primeras = [...cv.pnTareas, ...cv.propias.filter((x) => x.trim())];
    const faltan = [
      !cv.celular.trim() && ['Su celular', 'celular'], !cv.busca.length && ['Trabajo que busca', 'oficios'], !cv.horarios.length && ['Horarios en que puede trabajar', 'horarios'],
      cv.antes === 'si' && (cv.trabajos.length < T.trabajos || cv.trabajos.some((t) => !t.oficio)) && ['Otro trabajo', 'otro'], cv.antes === 'si' && !cv.estudios && ['Estudios', 'estudios'],
      cv.antes === 'no' && !primeras.length && ['Mi primer trabajo', 'vender'],
    ].filter(Boolean);
    if (faltan.length) h += `<section class="cv-seccion"><h3>¿Quiere agregar algo?</h3>${faltan.map(([que, paso]) => C.discreto('mas', que, { accion: paso === 'otro' ? 'cv-agregar-trabajo' : 'cv-corregir', datos: `data-paso="${paso}"` })).join('')}</section>`;
    return `${h}</article>`;
  }

  // ---------- Las pantallas ----------
  const PANTALLAS = {
    inicio: () => {
      const g = cv.guardado;
      return {
        titulo: 'Arme su CV sin cuenta',
        html: `<div class="pagina pagina-cv"><div class="cv-paso">
          <div class="cv-pregunta"><h1>Arme su CV sin cuenta</h1>
            <p class="medio">No le cuesta nada. Responda una pregunta por pantalla, toque lo que hizo y baje su CV en PDF.</p></div>
          <ul class="cv-puntos">
            <li>${ic('check', 'ic-16')}<span>No necesita cuenta ni contraseña.</span></li>
            <li>${ic('check', 'ic-16')}<span>No lleva foto, edad ni DNI.</span></li>
            <li>${ic('check', 'ic-16')}<span>Lo que escribe no sale de su teléfono. Usted decide a quién le da su CV.</span></li>
            <li>${ic('check', 'ic-16')}<span>Si cierra la página, se borra. Al final puede guardarlo en este teléfono.</span></li>
          </ul>
          ${g ? `<div class="aviso-s info">${ic('info')}<span>Tiene un CV guardado en este teléfono. Puede seguir con él o borrarlo.</span></div>` : ''}
          <div class="fila-botones">${g ? `<a class="btn btn-1" href="#cv-revisa">Seguir con mi CV</a><button class="btn btn-3" type="button" data-accion="cv-borrar-y-empezar">Borrar</button>` : '<a class="btn btn-1" href="#cv-antes">Empezar</a>'}</div>
        </div></div>`,
      };
    },
    antes: () => ({
      titulo: '¿Ha trabajado antes?',
      html: marco('antes', {
        titulo: '¿Ha trabajado antes?', ayuda: 'Si solo trabajó en casa o por su cuenta, toque «Todavía no».',
        cuerpo: `<fieldset class="opciones"><legend class="oculto">¿Ha trabajado antes?</legend>${opcion('radio', 'antes', 'antes', 'si', 'Sí', cv.antes === 'si')}${opcion('radio', 'antes', 'antes', 'no', 'Todavía no', cv.antes === 'no')}</fieldset>`,
      }),
    }),
    oficio: (i) => ({
      titulo: '¿En qué trabajó?',
      html: marco(`oficio-${i}`, {
        titulo: i ? '¿En qué más trabajó?' : '¿En qué trabajó?', ayuda: 'Elija el que más se parezca.',
        otro: i && !corrige ? `<button class="btn btn-3" type="button" data-accion="cv-quitar-este" data-i="${i}">Quitar este trabajo</button>` : '',
        cuerpo: `<fieldset class="opciones"><legend class="oculto">Su trabajo</legend>${[...D.cv.oficios, D.cv.otro].map((o) => opcion('radio', 'oficio', `trabajos.${i}.oficio`, o.v, o.t, cv.trabajos[i].oficio === o.v)).join('')}</fieldset>`,
      }),
    }),
    lugar: (i) => ({
      titulo: '¿Cómo se llama el lugar?',
      html: marco(`lugar-${i}`, {
        titulo: '¿Cómo se llama el lugar?', ayuda: 'Puede saltar esta pregunta.', salta: true,
        cuerpo: `<div class="campo"><label for="cv-lugar">Nombre del lugar</label><input class="entrada" id="cv-lugar" type="text" maxlength="${T.lugar}" value="${esc(cv.trabajos[i].lugar)}" data-k="trabajos.${i}.lugar" data-entrada="cv" autocomplete="off"><p class="ayuda">${AVISO_TEXTO}</p></div>`,
      }),
    }),
    tiempo: (i) => ({
      titulo: '¿Cuánto tiempo estuvo ahí?',
      html: marco(`tiempo-${i}`, {
        titulo: '¿Cuánto tiempo estuvo ahí?', ayuda: 'Elija lo que más se acerque.',
        cuerpo: `<fieldset class="opciones"><legend class="oculto">Tiempo en ese trabajo</legend>${D.cv.tiempos.map((t) => opcion('radio', 'tiempo', `trabajos.${i}.tiempo`, t, t, cv.trabajos[i].tiempo === t)).join('')}</fieldset>`,
      }),
    }),
    tareas: (i) => ({
      titulo: '¿Qué hacía ahí?',
      html: marco(`tareas-${i}`, {
        titulo: '¿Qué hacía ahí?', ayuda: `Toque lo que hizo. Puede elegir hasta ${T.tareas}. Puede saltar esta pregunta.`,
        cuerpo: `<fieldset class="opciones"><legend class="oculto">Tareas que hizo</legend>${tarjetasDe(cv.trabajos[i].oficio).map((c) => opcion('checkbox', 'tarea', `trabajos.${i}.tareas`, c.id, c.t, cv.trabajos[i].tareas.includes(c.id), ` data-ctx="${i}"`)).join('')}</fieldset>${cuentaT(String(i))}${propias(`trabajos.${i}.propias`, cv.trabajos[i].propias, String(i))}`,
      }),
    }),
    otro: () => ({
      titulo: '¿Trabajó en otro lugar?',
      html: `<div class="pagina pagina-cv"><form class="cv-paso" data-enviar="cv" data-paso="otro" novalidate>${cabecera('otro')}
        <div class="cv-pregunta"><h1>¿Trabajó en otro lugar?</h1><p class="medio">Lleva ${cv.trabajos.length} de ${T.trabajos} trabajos.</p></div>
        <div class="fila-botones"><button class="btn btn-1" type="submit">No, seguir</button><button class="btn btn-3" type="button" data-accion="cv-otro-trabajo">Sí, agregar otro</button></div></form></div>`,
    }),
    estudios: () => ({
      titulo: '¿Hasta qué grado estudió?',
      html: marco('estudios', {
        titulo: '¿Hasta qué grado estudió?', ayuda: 'Puede saltar esta pregunta.', salta: true,
        cuerpo: `<fieldset class="opciones"><legend class="oculto">Estudios</legend>${D.cv.estudios.map((t) => opcion('radio', 'estudios', 'estudios', t, t, cv.estudios === t)).join('')}</fieldset>`,
      }),
    }),
    primer: (k) => {
      const q = D.cv.primer.find((p) => p.k === k);
      return {
        titulo: q.pregunta,
        html: marco(k, {
          titulo: q.pregunta, ayuda: 'Si dice que sí, en la siguiente pantalla toca lo que hizo.',
          cuerpo: `<fieldset class="opciones"><legend class="oculto">${esc(q.pregunta)}</legend>${opcion('radio', k, `pn.${k}`, 'si', 'Sí', cv.pn[k] === 'si')}${opcion('radio', k, `pn.${k}`, 'no', 'No', cv.pn[k] === 'no')}</fieldset>`,
        }),
      };
    },
    tareasPrimer: (k) => {
      const q = D.cv.primer.find((p) => p.k === k);
      return {
        titulo: q.titulo,
        html: marco(`tareas-${k}`, {
          titulo: q.titulo, ayuda: `Toque lo que hizo. Puede elegir hasta ${T.tareas} en total. Puede saltar esta pregunta.`,
          cuerpo: `<fieldset class="opciones"><legend class="oculto">${esc(q.titulo)}</legend>${tarjetasPrimer(k).map((c) => opcion('checkbox', 'tarea', 'pnTareas', c.id, c.t, cv.pnTareas.includes(c.id), ' data-ctx="pn"')).join('')}</fieldset>${cuentaT('pn')}`,
        }),
      };
    },
    propias: () => ({
      titulo: '¿Quiere agregar algo más?',
      html: marco('propias', {
        titulo: '¿Quiere agregar algo más?', ayuda: 'Puede saltar esta pregunta.', salta: true,
        cuerpo: `${cuentaT('pn')}${propias('propias', cv.propias, 'pn')}`,
      }),
    }),
    nombre: () => ({
      titulo: '¿Cómo se llama?',
      html: marco('nombre', {
        titulo: '¿Cómo se llama?', ayuda: 'Escríbalo como quiere que lo lean.',
        cuerpo: `<div class="campo"><label for="cv-nombre">Nombre y apellido</label><input class="entrada" id="cv-nombre" type="text" maxlength="${T.nombre}" value="${esc(cv.nombre)}" data-k="nombre" data-entrada="cv" autocomplete="off"></div>`,
      }),
    }),
    distrito: () => ({
      titulo: '¿En qué distrito vive?',
      html: marco('distrito', {
        titulo: '¿En qué distrito vive?', ayuda: 'Así quien lea su CV sabe si vive cerca.',
        cuerpo: `<div class="campo"><label for="cv-distrito">Su distrito</label><input class="entrada" id="cv-distrito" type="text" maxlength="${T.nombre}" value="${esc(cv.distrito)}" data-k="distrito" data-entrada="cv" autocomplete="off"></div>`,
      }),
    }),
    celular: () => ({
      titulo: '¿Quiere poner su celular?',
      html: marco('celular', {
        titulo: '¿Quiere poner su celular?', ayuda: 'Puede saltar esta pregunta. Quien reciba su CV verá este número.', salta: true,
        cuerpo: `<div class="campo"><label for="cv-celular">Su celular</label><input class="entrada" id="cv-celular" type="tel" inputmode="tel" maxlength="${T.celular}" value="${esc(cv.celular)}" data-k="celular" data-entrada="cv" autocomplete="off"></div>`,
      }),
    }),
    oficios: () => ({
      titulo: '¿Qué trabajo busca?',
      html: marco('oficios', {
        titulo: '¿Qué trabajo busca?', ayuda: 'Puede elegir los que quiera. Puede saltar esta pregunta.', salta: true,
        cuerpo: `<fieldset class="opciones"><legend class="oculto">Trabajo que busca</legend>${D.cv.oficios.map((o) => opcion('checkbox', 'busca', 'busca', o.v, o.t, cv.busca.includes(o.v))).join('')}</fieldset>`,
      }),
    }),
    horarios: () => ({
      titulo: '¿En qué horarios puede trabajar?',
      html: marco('horarios', {
        titulo: '¿En qué horarios puede trabajar?', ayuda: 'Elija todos los que le sirvan. Puede saltar esta pregunta.', salta: true, sigue: 'Ver mi CV',
        cuerpo: `<fieldset class="opciones"><legend class="oculto">Horarios</legend>${D.cv.horarios.map((h) => opcion('checkbox', 'horario', 'horarios', h, h, cv.horarios.includes(h))).join('')}</fieldset>`,
      }),
    }),
    revisa: () => ({
      titulo: 'Revise su CV',
      html: `<div class="pagina pagina-cv"><form class="cv-paso" data-enviar="cv" data-paso="revisa" novalidate>${cabecera('revisa')}
        <div class="cv-pregunta"><h1>Revise su CV</h1><p class="medio">Así saldrá en el PDF. Toque «Corregir» en lo que quiera cambiar.</p></div>
        ${hoja()}
        <div class="fila-botones"><button class="btn btn-1" type="submit">Está bien, seguir</button><a class="btn btn-3" href="#cv-antes">Repasar las preguntas</a></div></form></div>`,
    }),
    listo: () => {
      const bajo = cv.bajado;
      return {
        titulo: 'Su CV está listo',
        html: `<div class="pagina pagina-cv"><div class="cv-paso">${cabecera('listo')}
          <div class="cv-pregunta"><h1>Su CV está listo</h1><p class="medio">Es un archivo PDF de una hoja, sin foto, edad ni DNI. Puede enviarlo por mensaje o imprimirlo.</p></div>
          <div class="bloque"><div class="fila-botones"><button class="btn btn-1" type="button" data-accion="cv-bajar">${ic('descargar')}Bajar mi CV en PDF</button></div>
            ${bajo ? `<div class="aviso-s ok" role="status">${ic('checkCirculo')}<span>Su CV se llama «${esc(nombreArchivo())}». Búsquelo en las descargas de su teléfono. Si el celular es prestado, borre ese archivo cuando ya lo haya enviado. En la maqueta no se baja ningún archivo.</span></div>` : ''}</div>
          ${bajo ? `<section class="tarjeta bloque"><h2>¿No se bajó?</h2><ul class="cv-lista"><li>Toque otra vez «Bajar mi CV en PDF». Lo que escribió sigue aquí.</li><li>Revise que su teléfono tenga espacio libre.</li><li>Si abrió esta página dentro de otra aplicación, ábrala en el navegador de su teléfono. Ahí tendrá que responder otra vez.</li></ul></section>` : ''}
          <section class="tarjeta bloque"><h2>¿Quiere guardarlo para otro día?</h2>
            ${cv.guardado ? '' : '<p>Si el celular es prestado, no lo guarde.</p>'}
            ${cv.guardado ? `<div class="aviso-s ok" role="status">${ic('checkCirculo')}<span>Guardado en este teléfono. Cada cambio se guarda solo.</span></div>` : ''}
            <div class="fila-botones">${cv.guardado ? '' : `<button class="btn btn-3" type="button" data-accion="cv-guardar">Guardar en este teléfono</button>`}${cv.guardado ? boton2('cv-borrar', 'Borrar') : ''}</div></section>
          <section class="bloque"><h2>Ya tiene su CV</h2><p class="medio">Cuando quiera, postule en Talento. Su CV no se envía solo: llévelo a la entrevista.</p><p class="medio">Los trabajos se abren en otra pestaña.${bajo || cv.guardado ? '' : ' Antes, baje su CV o guárdelo en este teléfono.'}</p>
            <p><a class="enlace" href="#avisos" target="_blank" rel="noopener">Postule con su CV en Coddvisor Talento</a></p></section>
        </div></div>`,
      };
    },
  };

  C.V.cv = (param) => {
    const p = pasos();
    const id = p.includes(param) ? param : 'inicio';
    if (id === 'revisa' || id === 'inicio' || id === 'listo') corrige = '';
    // Sin haber elegido nada, una dirección a media ruta lleva al principio: no se muestra una pantalla sin sentido.
    const v = (() => {
      const [a, i] = id.split('-');
      if (id === 'inicio') return PANTALLAS.inicio();
      if (/^(oficio|lugar|tiempo|tareas)-\d+$/.test(id)) return PANTALLAS[a](+i);
      if (id.startsWith('tareas-')) return PANTALLAS.tareasPrimer(id.slice(7));
      if (D.cv.primer.some((q) => q.k === id)) return PANTALLAS.primer(id);
      return PANTALLAS[id]();
    })();
    return { titulo: v.titulo, corto: 'Armar mi CV', html: v.html };
  };

  // ---------- Lo que escribe y toca: se guarda al instante, sin volver a dibujar ----------
  const actualizarCuentas = () => document.querySelectorAll('[data-cv-cuenta]').forEach((el) => { el.textContent = `Lleva ${total(el.dataset.cvCuenta)} de ${T.tareas}.`; });
  // En «Mi primer trabajo» las seis son entre todas las preguntas.
  const EN_TOTAL = `Ya lleva ${T.tareas}, contando las de las otras preguntas. Quite una para agregar otra.`;
  function campo(el) {
    const ruta = el.dataset.k;
    if (!ruta) return;
    if (el.type === 'checkbox') {
      const l = tomar(ruta);
      if (el.checked) {
        if (el.dataset.ctx && total(el.dataset.ctx) >= T.tareas) { el.checked = false; C.toast(el.dataset.ctx === 'pn' ? EN_TOTAL : `Ya lleva ${T.tareas}. Quite una para elegir otra.`, { icono: 'info' }); return; }
        if (!l.includes(el.value)) l.push(el.value);
      } else if (l.includes(el.value)) l.splice(l.indexOf(el.value), 1);
    } else if (el.dataset.entrada && /\.propias\.\d$|^propias\.\d$/.test(ruta)) {
      const antes = tomar(ruta);
      if (!antes.trim() && el.value.trim() && total(el.dataset.ctx) >= T.tareas) { el.value = ''; C.toast(el.dataset.ctx === 'pn' ? EN_TOTAL : `Ya lleva ${T.tareas}. Quite una para elegir otra.`, { icono: 'info' }); return; }
      poner(ruta, el.value.slice(0, T.letrasPropia));
    } else if (ruta === 'celular') {
      const s = el.value.replace(/[^\d ]/g, '').slice(0, T.celular);
      if (s !== el.value) el.value = s;
      poner(ruta, s);
    } else {
      const antes = tomar(ruta);
      poner(ruta, el.value);
      // Cambiar de trabajo cambia las tarjetas: las tocadas del otro oficio ya no valen. Si lo tocó por error y vuelve al
      // suyo, siguen: se recuerdan mientras no salga de la pregunta. Lo escrito no se pierde.
      if (/\.oficio$/.test(ruta) && antes !== el.value) {
        const suyas = ruta.replace(/oficio$/, 'tareas');
        const recuerda = (el.form.tocadas ??= {});
        recuerda[antes] = tomar(suyas);
        poner(suyas, recuerda[el.value] ?? []);
      }
    }
    actualizarCuentas();
    persistir();
  }
  C.ENTRADAS.cv = campo;
  C.CAMBIOS.cv = campo;

  const error = (f, texto) => {
    f.querySelectorAll('.error-campo').forEach((x) => x.remove());
    const e = C.h(`<p class="error-campo" role="alert">${ic('alerta', 'ic-16')}${esc(texto)}</p>`);
    (f.querySelector('.fila-botones') || f).before(e);
    (f.querySelector('input, select') || e).focus?.();
  };
  const siguiente = (id) => { const p = pasos(); return p[p.indexOf(id) + 1] || 'listo'; };
  /** Si corregía una parte y ya la terminó, de vuelta a la revisión. */
  const haciaDonde = (id) => (corrige && parteDe(siguiente(id)) !== parteDe(id) ? 'revisa' : siguiente(id));
  C.ENVIOS.cv = (f) => {
    const id = f.dataset.paso;
    const base = idBase(id);
    const falta = {
      antes: 'Elija una opción para seguir.', nombre: 'Escriba su nombre para seguir.', distrito: 'Escriba su distrito para seguir.',
      oficio: 'Elija en qué trabajó para seguir.', tiempo: 'Elija cuánto tiempo estuvo para seguir.',
    };
    const ok = {
      antes: () => !!cv.antes, nombre: () => !!cv.nombre.trim(), distrito: () => !!cv.distrito.trim(),
      oficio: () => !!cv.trabajos[+id.split('-')[1]].oficio, tiempo: () => !!cv.trabajos[+id.split('-')[1]].tiempo,
    };
    if (D.cv.primer.some((q) => q.k === id)) { if (!cv.pn[id]) { error(f, 'Elija «Sí» o «No» para seguir.'); return; } }
    else if (ok[base] && !ok[base]()) { error(f, falta[base]); return; }
    C.ir(`cv-${haciaDonde(id)}`);
  };

  // ---------- Acciones ----------
  /** «Deshacer» devuelve solo ese trabajo a su lugar: lo que cambió después en los demás se queda. */
  function quitarTrabajo(i) {
    const [suyo] = cv.trabajos.splice(i, 1);
    const enBlanco = cv.trabajos.length ? null : trabajoVacio();
    if (enBlanco) cv.trabajos.push(enBlanco);
    C.toast('Quitamos ese trabajo de su CV.', { accion: 'Deshacer', fn: () => {
      if (enBlanco && !enBlanco.oficio) cv.trabajos = cv.trabajos.filter((t) => t !== enBlanco);
      cv.trabajos.splice(i, 0, suyo);
      persistir();
      C.render();
    } });
    persistir();
  }
  Object.assign(C.A, {
    // Saltar deja la pregunta en blanco, también si ya había respondido.
    'cv-saltar': (el) => {
      const id = el.closest('form').dataset.paso;
      ({ lugar: () => { cv.trabajos[+id.split('-')[1]].lugar = ''; }, estudios: () => { cv.estudios = ''; }, propias: () => { cv.propias = ['', '']; }, celular: () => { cv.celular = ''; }, oficios: () => { cv.busca = []; }, horarios: () => { cv.horarios = []; } })[idBase(id)]?.();
      persistir();
      C.ir(`cv-${haciaDonde(id)}`);
    },
    'cv-a-revisar': () => C.ir('cv-revisa'),
    'cv-agregar-trabajo': () => {
      let i = cv.trabajos.findIndex((t) => !t.oficio);
      if (i < 0) i = cv.trabajos.push(trabajoVacio()) - 1;
      persistir();
      corrige = `trabajo-${i}`;
      C.ir(`cv-oficio-${i}`);
    },
    'cv-corregir': (el) => { corrige = parteDe(el.dataset.paso); C.ir(`cv-${el.dataset.paso}`); },
    // Se arrepintió de agregar otro: vuelve a donde estaba.
    'cv-quitar-este': (el) => { quitarTrabajo(+el.dataset.i); C.ir('cv-otro'); },
    'cv-otro-trabajo': () => {
      if (cv.trabajos.length >= T.trabajos) return;
      cv.trabajos.push(trabajoVacio());
      persistir();
      C.ir(`cv-oficio-${cv.trabajos.length - 1}`);
    },
    'cv-quitar-trabajo': (el) => {
      quitarTrabajo(+el.dataset.i);
      C.render();
    },
    'cv-bajar': () => {
      if (!cv.nombre.trim()) { C.toast('Escriba su nombre para bajar su CV.', { icono: 'alerta' }); C.ir('cv-nombre'); return; }
      cv.bajado = true;
      C.render();
    },
    'cv-guardar': () => { cv.guardado = true; if (persistir()) C.toast('Guardado en este teléfono.'); C.render(); },
    // Al final, borra la copia del teléfono: lo que está a la vista sigue hasta cerrar la página.
    'cv-borrar': () => {
      try { localStorage.removeItem(GUARDADO); } catch { /* nada que borrar */ }
      cv.guardado = false;
      C.render();
      C.toast('Borramos la copia de este teléfono. Lo que ve aquí se va al cerrar la página.', { icono: 'info' });
    },
    // En la entrada, borrar es empezar de cero, y se puede deshacer.
    'cv-borrar-y-empezar': () => {
      const suyo = cv;
      try { localStorage.removeItem(GUARDADO); } catch { /* nada que borrar */ }
      cv = vacio();
      C.render();
      C.toast('Borramos su CV de este teléfono.', { accion: 'Deshacer', fn: () => { cv = suyo; persistir(); C.render(); } });
    },
  });

  C.NOTAS.cv = {
    nuevo: ['El CV sin cuenta: una pregunta por pantalla, tarjetas de tareas que se tocan y un PDF de una hoja.', '«Mi primer trabajo»: cuatro preguntas de sí o no para quien todavía no trabajó. Se guarda la tarea, nunca para quién.', 'Se guarda en el teléfono solo si la persona lo toca, y «Borrar» está siempre a la vista.'],
    mejora: ['Quien no sabe qué poner en un CV elige entre cosas que sí hizo, en vez de mirar una hoja en blanco.'],
    decidir: ['Las tarjetas de los nueve oficios, las generales y las de «Mi primer trabajo» las revisa la fundadora.'],
  };
})();

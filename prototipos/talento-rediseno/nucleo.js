/* Talento, maqueta del rediseño: el armazón.
   Estado guardado en este navegador, rutas con «#nombre», el armazón del sitio para los dos lados,
   la franja de la maqueta y las capas: menús, paneles, diálogos y mensajes.
   persona.js, negocio.js y equipo.js agregan sus pantallas a C.V y sus acciones a C.A. */
(() => {
  'use strict';
  const D = window.D;
  const C = (window.C = { V: {}, A: {}, CAMBIOS: {}, ENTRADAS: {}, ENVIOS: {}, NOTAS: {} });
  const MARCA = (C.MARCA = '../../marca/');
  // v2 (7-dic-2026): el aviso trae resumen, lo que hará y lo que ofrece; el perfil, documentos y trabajos anteriores.
  // Cambiar la clave empieza de cero a quien ya había probado la maqueta, en vez de mezclar datos de dos versiones.
  // Sube de número cuando cambia la forma de los datos (la 3 trae las sedes; la 4, las horas y los días por semana de cada aviso;
  // la 6, las entrevistas, los mensajes y los pagos con su día contado desde hoy, por EX-19): así lo guardado por una versión anterior no rompe esta.
  // La 7 marca la dirección revisada de cada sede y las entrevistas que ya tuvo cada persona.
  // La 14 trae las personas del equipo de Coddvisor, sus invitaciones y su historial (R44).
  const CLAVE = 'talento-maqueta-14';

  // ---------- Ayudantes ----------
  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  C.esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]);
  C.ic = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${window.ICONOS[n] || ''}</svg>`;
  C.h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  C.norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  C.mayus = (s) => String(s).charAt(0).toUpperCase() + String(s).slice(1);
  // «Los Olivos y Comas», «Comas, Ate y Surco»: una lista como se dice.
  C.yLista = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}`);
  C.iniciales = (s) => String(s).split(/\s+/).filter((p) => p.length > 2 || /^[A-ZÁÉÍÓÚ]/.test(p)).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
  const nf0 = new Intl.NumberFormat('es-PE', { maximumFractionDigits: 0 });
  const nf2 = new Intl.NumberFormat('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  C.num = (n) => nf0.format(n);
  // Espacio que no se corta: «S/» nunca queda al final de una línea y el monto en la siguiente.
  // La frase de arriba de una pantalla de inicio, con el sello de la franja de marca delante.
  C.lema = (lado) => `<p class="ojo con-sello"><span class="sello-franja" aria-hidden="true"></span>${C.esc(D.lemas[lado])}</p>`;
  C.soles = (n) => 'S/\u00a0' + (Math.round(n * 100) % 100 ? nf2.format(n) : nf0.format(n));
  const POR = { mes: 'al mes', dia: 'por día', hora: 'por hora' };
  C.POR = POR;
  C.pagoCorto = (a) => ({ monto: a.pago.max ? `${C.soles(a.pago.min)} a ${C.num(a.pago.max)}` : C.soles(a.pago.min), por: a.pago.subvencion ? 'de subvención al mes' : POR[a.pago.por] });
  // El monto y su periodo por separado: el cartel los pone en dos líneas para que «al mes» no se corte.
  C.pagoPartes = (a) => ({ monto: a.pago.max ? `${C.soles(a.pago.min)} a ${C.soles(a.pago.max)}` : C.soles(a.pago.min), por: a.pago.subvencion ? 'de subvención al mes' : POR[a.pago.por] });
  C.pagoLargo = (a) => { const p = C.pagoPartes(a); return `${p.monto} ${p.por}`; };
  // Las fechas, como pide EX-19 (arquitectura/bases/04-experiencia.md): en el Perú, 07/12/2026, con el día y el
  // mes en dos cifras y el año en cuatro. El «hoy» es un dato de la maqueta (D.hoy), nunca la hora del aparato.
  // Cada fecha es un número de días desde hoy: 0 es hoy, -1 es ayer, 3 es dentro de tres días.
  const HOY = new Date(D.hoy[0], D.hoy[1], D.hoy[2]);
  const fmtFecha = new Intl.DateTimeFormat('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric' });
  const elDia = (dias) => { const d = new Date(HOY); d.setDate(d.getDate() + dias); return d; };
  // Siempre con día, mes y año: dentro de una frase, en un campo y en lo que sale del sistema (una boleta, un mensaje).
  C.fecha = (dias) => fmtFecha.format(elDia(dias));
  // En una tabla o junto a un registro: «Hoy», «Ayer» o la fecha completa, pasada o futura.
  C.dia = (dias) => (dias === 0 ? 'Hoy' : dias === -1 ? 'Ayer' : C.fecha(dias));
  // Una frase con fecha se elige entera, nunca se pega un pedazo: { hoy, ayer, otro: (fecha) => … }. Sin «ayer», va «otro».
  C.frase = (dias, f) => (dias === 0 ? f.hoy : dias === -1 && f.ayer ? f.ayer : f.otro(C.fecha(dias)));
  // Un día con su hora, junto a un registro: «Hoy, 9:12», «Ayer, 17:40» o «05/12/2026, 9:12».
  C.momento = (dias, hora) => C.frase(dias, { hoy: `Hoy, ${hora}`, ayer: `Ayer, ${hora}`, otro: (f) => `${f}, ${hora}` });
  // Una entrevista: { dias, hora, modo }, con modo «local» o «llamada» si ya se eligió.
  C.cita = (c) => `${C.momento(c.dias, c.hora)}${c.modo === 'llamada' ? ', por llamada' : c.modo === 'local' ? ', en el local' : ''}`;
  // Quién escribió un mensaje y cuándo, como una sola frase: «Elena, hoy, 9:12» o «Usted, ahora».
  C.pie = (quien, m) => (m.ahora ? `${quien}, ahora` : C.frase(m.dias, { hoy: `${quien}, hoy, ${m.hora}`, ayer: `${quien}, ayer, ${m.hora}`, otro: (f) => `${quien}, ${f}, ${m.hora}` }));
  // El día de la semana (0 es domingo), para dejar fuera los domingos al elegir un día.
  C.diaDeLaSemana = (dias) => elDia(dias).getDay();
  // El primer día del mes que viene: cuando vuelven las publicaciones del plan gratis.
  C.inicioDelMesQueViene = () => fmtFecha.format(new Date(HOY.getFullYear(), HOY.getMonth() + 1, 1));
  // Para los campos de fecha: «2026-12-07» de hoy más n días, y cuántos días faltan para una fecha así.
  C.fechaISO = (dias) => { const d = new Date(HOY); d.setDate(d.getDate() + dias); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  C.diasHasta = (iso) => { const [y, m, d] = iso.split('-').map(Number); return Math.round((new Date(y, m - 1, d) - HOY) / 86400000); };
  // El día de hace n días, junto a un registro: «Hoy», «Ayer» o la fecha (EX-19), nunca «Hace 4 días».
  C.hace = (n) => C.dia(-n);
  // La misma fecha dentro de una frase, con su caso: «hoy», «ayer» o «el 08/12/2026».
  C.elDia = (dias) => C.frase(dias, { hoy: 'hoy', ayer: 'ayer', otro: (f) => `el ${f}` });
  C.vence = (n) => (n <= 0 ? 'Vence hoy' : n === 1 ? 'Vence mañana' : `Vence en ${n} días`);
  // Lo que da un pago en un mes, con la cuenta de RF-TAL-03. Al mes, el pago. Por hora o por día,
  // lo de la semana (las horas o los días) llevado al mes con 30/7; si el promedio llega a 4 horas
  // al día sobre la semana laboral D (los días del aviso, entre 5 y 6), con el día de descanso
  // pagado: × (D + 1) / D. La usan el mínimo y el filtro por pago, para que los dos digan lo mismo.
  const laSemana = (dias) => Math.min(Math.max(dias, D.minimo.semana.desde), D.minimo.semana.hasta);
  const conDescanso = (horasSemana, dias) => horasSemana >= D.minimo.umbral * laSemana(dias);
  C.alMes = (sueldo, por, horasSemana = 48, dias = 6) => {
    const m = D.minimo, f = m.fraccionSemana, d = laSemana(dias);
    const cantidad = por === 'hora' ? horasSemana : por === 'dia' ? dias : 0;
    if (!cantidad) return sueldo;
    return (sueldo * cantidad * f.b * (conDescanso(horasSemana, dias) ? (d + m.descanso) / d : 1)) / f.a;
  };
  // El mínimo legal de un aviso, con la regla de producción (RF-TAL-03). Por unidad: al mes, el
  // mínimo; por día, 1/30; por hora, 1/240. Con media jornada o más al día, lo que da en el mes
  // (C.alMes) tampoco baja del mínimo mensual. De noche, 35 % más. Se redondea hacia arriba al
  // céntimo: es el pago más bajo que se puede publicar.
  C.minimo = (por, horasSemana = 48, dias = 6, noche = false) => {
    const m = D.minimo;
    let v = por === 'dia' ? m.mensual / m.dias : por === 'hora' ? m.mensual / m.dias / m.horas : m.mensual;
    if (conDescanso(horasSemana, dias)) v = Math.max(v, m.mensual / C.alMes(1, por, horasSemana, dias));
    if (noche) v = v * (1 + m.nocturno);
    return Math.ceil(Math.round(v * 1e6) / 1e4) / 100;
  };
  // Las horas y los días de la semana, como los dice producción: «40 horas por semana, en 5 días».
  C.jornada = (horasSemana, dias) => `${horasSemana} ${horasSemana === 1 ? 'hora' : 'horas'} por semana, en ${dias} ${dias === 1 ? 'día' : 'días'}`;
  // Las horas caben en los días: un día tiene 24.
  C.horasCaben = (horasSemana, dias) => horasSemana <= 24 * dias;
  C.neg = (id) => D.negocios.find((n) => n.id === id);
  // Cómo se nombra un negocio ante quien busca trabajo. El RUC de una persona lleva su nombre: no se publica (RF-TAL-07).
  C.DE_PERSONA = 'Negocio de una persona con RUC';
  C.nombreDe = (n) => (n.rucDePersonaNatural ? C.DE_PERSONA : n.nombre);
  C.marcaDe = (n) => (n.rucDePersonaNatural ? C.ic('tienda') : C.iniciales(n.corto));
  // RF-TAL-54: «Quién es el negocio», una sola pieza para el aviso y para la vista previa de Mi negocio. Lo que no se llenó no
  // se nota, y el de una persona no dice su nombre ni una frase.
  C.quienEsElNegocio = (n, f) => {
    const nombre = n.rucDePersonaNatural ? C.DE_PERSONA : f.nombre || 'El nombre de su negocio';
    const dato = (icono, t) => (t ? `<li>${C.ic(icono, 'ic-16')}<span>${C.esc(t)}</span></li>` : '');
    const frase = n.rucDePersonaNatural ? '' : f.frase;
    return `<h2>Quién es el negocio</h2>
      <div class="quien-es__cab"><span class="cuadro-neg" aria-hidden="true">${n.rucDePersonaNatural ? C.ic('tienda') : C.iniciales(nombre)}</span><div><b>${C.esc(nombre)}</b>${n.ruc && n.razonSocial ? `<p class="chico medio">Razón social en la SUNAT: ${C.esc(n.razonSocial)}</p>` : ''}</div></div>
      ${n.ruc ? C.estado('ok', 'escudo', 'RUC activo y habido') : ''}
      ${frase ? `<p>${C.esc(frase)}</p>` : ''}
      <ul class="quien-es__datos">${dato('maletin', f.giro === D.giroSinMostrar ? '' : f.giro)}${dato('calendario', f.desde && `Desde ${f.desde}`)}${dato('usuarios', f.personas)}</ul>`;
  };
  C.llenoSuFicha = (f) => Boolean((f.giro && f.giro !== D.giroSinMostrar) || f.desde || f.personas || f.frase);
  C.aviso = (id) => C.E.avisos.find((a) => a.id === id);
  // RF-TAL-30: un aviso guarda el código de cada requisito y su grupo; el nombre sale del catálogo.
  C.requisito = (codigo) => D.requisitos.find((r) => r.codigo === codigo);
  C.nombresPedidos = (a) => a.requisitos.map((x) => C.requisito(x.r).nombre);
  // RF-TAL-31: lo que puede salir de Talento en un enlace o un cartel. La misma regla que la base
  // (empleo.puede_viajar): no sale un texto vacío, ni con 7 cifras o más (una hora no cuenta), un correo,
  // una cuenta o un enlace.
  C.puedeViajar = (texto) => {
    const v = String(texto || '').normalize('NFKC');
    const sinHoras = v.replace(/(?<![0-9])([01]?[0-9]|2[0-3]):[0-5][0-9](?![0-9])/g, ' h ').replace(/[^\p{L}\p{N}]+/gu, ' ');
    return v.trim() !== '' && !/([0-9] ?){6}[0-9]/.test(sinHoras) && !v.includes('@')
      && !/(https?:|www\.|wa\.me|[a-z0-9]\.[a-z]{2,}\/|[a-z0-9]\.(com|pe|net|org|me|ly|io|app|info|biz|gl|co|link|site|online|store|xyz|ee|gle|be|gy|tv)($|[^a-z]))/i.test(v);
  };
  const enDireccion = (texto, largo) => {
    const v = String(texto || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    return (v.length <= largo || v[largo] === '-' ? v.slice(0, largo) : v.slice(0, largo).replace(/-[^-]*$/, '')).replace(/^-+|-+$/g, '');
  };
  // Seis letras y cifras, sin 0, o, 1, l ni i. En producción salen al azar; aquí, del id, para no cambiar al recargar.
  const codigoDe = (id) => {
    const letras = '23456789abcdefghjkmnpqrstuvwxyz';
    let h = [...id].reduce((n, c) => Math.imul(n ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
    return Array.from({ length: 6 }, (_, i) => letras[(h = Math.imul(h ^ (i + 1), 16777619) >>> 0) % letras.length]).join('');
  };
  // La dirección que se lee, /aviso/<puesto y distrito>-<código>. Nace una vez: corregir el aviso no la cambia.
  C.direccion = (a) => {
    if (!a.direccion) {
      const distrito = C.lugar(a).distrito;
      let palabras = C.puedeViajar(a.puesto) ? enDireccion(a.puesto, 28) : '';
      if (!palabras) palabras = !a.oficio || a.oficio === 'otro' ? 'personal' : enDireccion(a.oficio, 28);
      if (C.puedeViajar(distrito) && C.puedeViajar(`${palabras}-${enDireccion(distrito, 22)}`.replace(/-/g, ' '))) palabras += `-${enDireccion(distrito, 22)}`;
      a.direccion = `talento.coddvisor.com/aviso/${palabras}-${codigoDe(a.id)}`;
    }
    return a.direccion;
  };
  // ---------- Sedes y mapa ----------
  // RF-TAL-32. Un local quitado no se borra: queda «inactivo», se sigue viendo y se puede volver a activar.
  C.sedes = (negocio) => C.E.sedes.filter((s) => s.negocio === negocio && !s.estado);
  C.sede = (id) => C.E.sedes.find((s) => s.id === id);
  // Dónde se trabaja. Solo un borrador puede no tener local: con dos o más, ninguno viene marcado.
  const SIN_LOCAL = { distrito: 'Falta elegir el local', provincia: '', tipoLocal: 'calle' };
  C.lugar = (a) => C.sede(a.sede) || SIN_LOCAL;
  // El distrito va siempre con su provincia: hay nombres que se repiten.
  C.donde = (s) => (s.provincia ? `${s.distrito}, ${s.provincia}` : s.distrito);
  // Busca en la lista de distritos sin mirar tildes ni mayúsculas, por una parte del nombre o por un nombre
  // conocido; los que empiezan por lo escrito van primero.
  C.buscarDistritos = (letras) => {
    const q = C.norm(letras).trim();
    if (!q) return [];
    const nivel = (d) => Math.min(...[d.nombre, ...(d.conocidos || [])].map((n) => { const x = C.norm(n); return x.startsWith(q) ? 0 : x.includes(q) ? 1 : 2; }));
    return D.distritos.filter((d) => nivel(d) < 2 || C.norm(`${d.nombre}, ${d.provincia}`).includes(q)).sort((a, b) => nivel(a) - nivel(b)).slice(0, 8);
  };
  C.tipoLocal = (clave) => D.tiposDeLocal.find((t) => t.clave === clave) || D.tiposDeLocal[0];
  const M_GRADO = 111320; // metros por grado de latitud
  C.metros = (a, b) => {
    const r = Math.PI / 180, dLat = (b[0] - a[0]) * r, dLng = (b[1] - a[1]) * r;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLng / 2) ** 2;
    return 6371000 * 2 * Math.asin(Math.sqrt(h));
  };
  // Lee lo que pega el negocio: las coordenadas («-11.9684, -77.0716») o el enlace largo de
  // Google Maps (lleva «@lat,lng» o «query=lat,lng»). Devuelve [lat, lng] o null.
  C.leerPunto = (txt) => {
    const m = String(txt || '').replace(/%2C/gi, ',').match(/(-?\d{1,2}\.\d{3,})\s*,\s*(-?\d{1,3}\.\d{3,})/);
    if (!m) return null;
    const lat = +m[1], lng = +m[2];
    return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? [lat, lng] : null;
  };
  C.textoPunto = (p) => (p ? `${p[0].toFixed(6)}, ${p[1].toFixed(6)}` : '');
  // El centro del círculo se corre al azar, una vez. Si el punto se movió poco y el radio es el
  // mismo, se conserva la zona anterior.
  C.sortearZona = (punto, radio, antes) => {
    if (antes && antes.zona && antes.punto && antes.radio === radio && C.metros(antes.punto, punto) < D.ubicacion.metrosParaCambiarLaZona) return antes.zona;
    const { desde, hasta } = D.ubicacion.desplazamiento, d = radio * (desde + Math.random() * (hasta - desde)), ang = Math.random() * 2 * Math.PI;
    return { n: Math.round(d * Math.cos(ang)), e: Math.round(d * Math.sin(ang)) };
  };
  C.centroZona = (punto, zona) => [punto[0] + zona.n / M_GRADO, punto[1] + zona.e / (M_GRADO * Math.cos(punto[0] * Math.PI / 180))];
  C.enlaceZona = (s) => { const c = C.centroZona(s.punto, s.zona), r = C.tipoLocal(s.tipoLocal).radio; return `https://www.google.com/maps/@?api=1&map_action=map&center=${c[0].toFixed(5)}%2C${c[1].toFixed(5)}&zoom=${r >= 600 ? 15 : 16}`; };
  // El mapa dibujado: calles de fondo, el círculo de la zona y, solo para el negocio, su local.
  C.mapaZona = ({ radio, local = null, etiqueta }) => {
    const W = 320, H = 190, cx = W / 2, cy = H / 2, r = 70, px = r / radio;
    let calles = '';
    for (let i = -3; i <= 3; i++) calles += `<line x1="${cx + i * 52}" y1="0" x2="${cx + i * 52 + 16}" y2="${H}"/>`;
    for (let j = -2; j <= 2; j++) calles += `<line x1="0" y1="${cy + j * 44}" x2="${W}" y2="${cy + j * 44 - 9}"/>`;
    const pin = local ? `<g class="mapa-pin" transform="translate(${(cx + local.e * -px).toFixed(1)} ${(cy + local.n * px).toFixed(1)})"><path d="M0 0C-7-9-11-14-11-19a11 11 0 0 1 22 0C11-14 7-9 0 0Z"/><circle cy="-19" r="4"/></g>` : '';
    return `<svg class="mapa" viewBox="0 0 ${W} ${H}" role="img" aria-label="${C.esc(etiqueta)}"><rect class="mapa-fondo" width="${W}" height="${H}" rx="12"/><g class="mapa-calles">${calles}</g>
      <circle class="mapa-zona" cx="${cx}" cy="${cy}" r="${r}"/>${pin}
      <g class="mapa-escala"><line x1="16" y1="${H - 16}" x2="${(16 + 100 * px).toFixed(1)}" y2="${H - 16}"/><text x="${(22 + 100 * px).toFixed(1)}" y="${H - 12}">100 m</text></g></svg>`;
  };
  // Lo que la persona lee de su postulación (RF-TAL-23). La que sigue sin respuesta se lee con su aviso y con la
  // hora, sin nada que corra: si el negocio lo cerró, si su plazo para corregirlo pasó o si venció, se lee terminada
  // y deja de ocupar su cupo. fin: lo que ya leyó cerrado y queda así aunque el aviso vuelva a publicarse.
  C.TERMINADAS = ['cerrada', 'quedo', 'cerro', 'vencio'];
  C.lectura = (p) => {
    if (p.fin) return p.fin;
    if (!['enviada', 'vista'].includes(p.etapa)) return p.etapa;
    const a = C.aviso(p.aviso);
    if (a.estado === 'cerrado' || (a.estado === 'corrigiendo' && a.corregirHasta < 0)) return 'cerro';
    if (a.estado === 'vencido' || a.vence < 0) return 'vencio';
    return p.etapa;
  };
  C.abiertas = () => C.E.postulaciones.filter((p) => !p.quitada && !C.TERMINADAS.includes(C.lectura(p)));
  C.ancho = () => document.getElementById('marco').clientWidth;
  C.reducido = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- «Ver más»: una página de la lista y el botón que trae la siguiente ----------
  // hasta: cuántas lleva a la vista quien lo pidió. enfocar: la primera que trajo el último toque; el foco sigue ahí.
  // Al ir a otra pantalla o a otro filtro se vuelve a la primera página: C.render lo olvida antes de dibujar.
  const PRIMERA = { hasta: 0, enfocar: '' };
  let pagina = PRIMERA;
  C.aLaVista = (lista, tamano) => lista.slice(0, Math.max(pagina.hasta, tamano));
  C.verMas = (lista, tamano, accion, texto) => (lista.length > Math.max(pagina.hasta, tamano) ? `<div class="ver-mas"><button class="btn btn-2" data-accion="${accion}">${C.ic('mas')}${texto}</button></div>` : '');
  C.traerMas = (lista, tamano) => {
    const antes = Math.max(pagina.hasta, tamano);
    pagina = { hasta: antes + tamano, enfocar: lista[antes]?.id || '' };
    C.render();
  };
  // Un filtro que no va en la dirección vuelve a la primera página al cambiar.
  C.primeraPagina = () => { pagina = PRIMERA; };
  C.enfocarLaNueva = (raiz, selectorDe) => {
    if (pagina.enfocar) raiz.querySelector(selectorDe(pagina.enfocar))?.focus();
    pagina = { ...pagina, enfocar: '' };
  };

  // Píldoras: un selector de pocas opciones con una marca que viaja.
  C.pildoras = (nombre, opciones, elegida, { leyenda = nombre, cambio = '' } = {}) =>
    `<fieldset class="pildoras"${cambio ? ` data-cambio="${cambio}"` : ''}><legend>${C.esc(leyenda)}</legend>${opciones
      .map((o) => `<label><input type="radio" name="${nombre}" value="${C.esc(o.v)}"${o.v === elegida ? ' checked' : ''}>${C.esc(o.t)}${o.n != null ? ` <span class="cuenta">${o.n}</span>` : ''}</label>`)
      .join('')}</fieldset>`;
  C.estado = (cl, icono, texto) => `<span class="estado ${cl}">${C.ic(icono)}<span>${texto}</span></span>`;
  // El mensaje de una conversación que no puede salir: por qué, debajo de su campo, y el foco en él.
  C.errorDelMensaje = (f, porQue) => {
    const err = f.parentElement.querySelector('.error-campo');
    err.hidden = false; err.innerHTML = `${C.ic('alerta', 'ic-16')}${porQue}`;
    f.t.setAttribute('aria-invalid', 'true'); f.t.focus();
  };
  // La misma frase de la web (talento.conversacion.escriba_algo, en el catálogo de textos).
  C.ESCRIBA_ALGO = 'Escriba su mensaje antes de enviarlo.';
  C.barraMeta = (v, de, etiqueta) => `<div class="barra-meta" role="meter" aria-valuemin="0" aria-valuemax="${de}" aria-valuenow="${v}" aria-label="${C.esc(etiqueta)}"><i style="width:${Math.min(100, (v / de) * 100)}%"></i></div>`;

  // ---------- Estado: se guarda en este navegador ----------
  const copia = (x) => JSON.parse(JSON.stringify(x));
  // El aviso en blanco de «Publicar». Un solo lugar: lo usan el estado inicial y el aviso recién publicado.
  C.borradorVacio = () => ({ puesto: '', turno: '', tipo: 'oficio', personas: 1, resumen: '', funciones: '', oficio: '', experiencia: false, requisitos: [], noPide: false, preguntas: ['', ''], por: 'mes', min: '', max: '', noche: false, horario: '', horasSemana: '48', dias: '6', jornada: 'Tiempo completo', sede: '', modalidad: 'Presencial', beneficios: [] });
  function inicial() {
    return {
      rol: 'visita', tema: 'claro', vista: 'compu', bienvenida: true, despues: '',
      avisos: copia(D.avisos), guardados: copia(D.guardados), postulaciones: copia(D.postulaciones), postulantes: copia(D.postulantes),
      persona: copia(D.persona), alertas: copia(D.alertas), plan: D.planActual, usadas: D.publicacionesUsadas,
      // R29: el RUC que Rosa tiene registrado, cuántos negocios registró su cuenta y si su negocio es recién registrado (sin avisos enviados).
      ruc: C.neg(D.negocioSesion).numeroRuc, negociosAbiertos: D.negociosPorCuenta.abiertos, recien: false,
      equipo: copia(D.equipo), pagos: copia(D.pagos), miGente: copia(D.miGente), sedes: copia(D.sedes),
      // RF-TAL-54: la ficha de cada negocio, lo que espera al equipo y lo último que no aprobó.
      fichas: copia(D.fichas), fichaEspera: null, fichaNo: null,
      notas: {}, etiquetas: {}, chatsQ: {}, leidas: {}, hecho: {}, sigue: [],
      sel: 'a1', selQ: null, bandeja: 'lista', pestanaQ: 'todos', filtroP: 'abiertas', filtroGente: 'todos', calc: 5,
      borrador: C.borradorVacio(),
      // R21: la versión de cada parte de los términos que pide aceptar y la que ya se aceptó. De fábrica están aceptadas:
      // la casilla y el cambio se ven desde «Pantallas».
      terminos: { rigen: { persona: 1, negocio: 1 }, acepto: { persona: 1, negocio: 1 } },
      // RF-TAL-16: ya pidió que olviden sus datos y falta responder por sus locales. Y un negocio que quedó sin locales.
      pideOlvido: false, sinLocales: false,
      // El panel del equipo de Coddvisor: quién del equipo mira, si dio el código de su app y lo que decidió.
      // R44: quiénes están en él, las invitaciones sin aceptar y el historial; el caso que se abrió desde «Pantallas» y el último
      // código usado, que no sirve dos veces.
      eq: { como: D.equipoCoddvisor.personas[0].id, codigo: false, entrada: 'reciente', prefiereCodigo: false, resueltos: {}, lecturas: [], filtroV: 'vencer',
        personas: copia(D.equipoCoddvisor.personas), invitaciones: copia(D.equipoCoddvisor.invitaciones), cambios: copia(D.equipoCoddvisor.cambios), caso: '', codigoUsado: '' },
    };
  }
  C.deFabrica = inicial;
  let E;
  try { E = Object.assign(inicial(), JSON.parse(localStorage.getItem(CLAVE) || '{}')); } catch { E = inicial(); }
  // Nadie queda abierto de la vez pasada: abrir una ficha usa una lectura (RF-TAL-10).
  E.selQ = null;
  Object.defineProperty(C, 'E', { get: () => E });
  C.guardar = () => { try { localStorage.setItem(CLAVE, JSON.stringify(E)); } catch { /* sin almacenamiento: la maqueta sigue, sin recordar */ } };

  // ---------- Los términos (R21, RF-TAL-34) ----------
  const faltaAceptar = (parte) => E.terminos.acepto[parte] < E.terminos.rigen[parte];
  // La casilla sale solo si falta aceptar, sin marcar y aparte del consentimiento. Si ya había aceptado, una línea dice qué cambió.
  C.casillaTerminos = (parte) => {
    if (!faltaAceptar(parte)) return '';
    const t = D.legales[parte], version = E.terminos.rigen[parte];
    return `<div class="terminos">
      ${E.terminos.acepto[parte] ? `<p class="aviso-s info">${C.ic('info')}<span>Qué cambió: ${C.esc(t.cambio)} Es la versión ${version}.</span></p>` : ''}
      <label class="casilla"><input type="checkbox" data-terminos="${parte}"><span>Acepto los términos ${t.de}, versión ${version}.</span></label>
      <div>${C.discreto('documento', 'Leer los términos', { href: D.enlaces.terminos, datos: 'target="_blank" rel="noopener"' })}</div>
    </div>`;
  };
  // Lo que falta antes de enviar: marcar la casilla que esté a la vista. Devuelve false y lo dice si no la marcó.
  C.pedirTerminos = (donde, para) => {
    const c = donde.querySelector('[data-terminos]');
    if (!c) return true;
    donde.querySelector('.terminos .error-campo')?.remove();
    c.removeAttribute('aria-invalid');
    if (c.checked) return true;
    c.setAttribute('aria-invalid', 'true');
    c.closest('label').insertAdjacentHTML('afterend', `<p class="error-campo">${C.ic('alerta', 'ic-16')}Para ${para}, acepte los términos.</p>`);
    c.focus();
    return false;
  };
  C.aceptarTerminos = (parte) => { E.terminos.acepto[parte] = E.terminos.rigen[parte]; };

  // ---------- Rutas ----------
  const R = (C.RUTAS = {
    // filtros: lo que sigue a «avisos-» es el filtro de la lista (RF-TAL-40), no otra pantalla: al elegirlo, la pantalla no sube ni vuelve a entrar.
    avisos: { roles: ['visita', 'persona', 'negocio'], t: 'Avisos', filtros: true },
    aviso: { roles: ['visita', 'persona', 'negocio'], t: 'Un aviso', p: 'a1' },
    negocio: { roles: ['visita', 'persona', 'negocio'], t: 'La página de un negocio', p: 'trigo' },
    entrar: { roles: ['visita'], t: 'Entrar', p: 'persona' },
    cv: { roles: ['visita', 'persona'], t: 'Armar mi CV', p: 'inicio' },
    postulaciones: { roles: ['persona'], t: 'Mis postulaciones' },
    postulacion: { roles: ['persona'], t: 'Una postulación', p: 'p1' },
    camino: { roles: ['persona'], t: 'Mi camino' },
    guardados: { roles: ['persona'], t: 'Guardados' },
    perfil: { roles: ['persona'], t: 'Mi perfil' },
    cuenta: { roles: ['persona', 'negocio'], t: 'Mi cuenta' },
    'abrir-negocio': { roles: ['persona', 'negocio'], t: 'Registre su negocio' },
    panel: { roles: ['negocio'], t: 'Inicio del negocio' },
    'mis-avisos': { roles: ['negocio'], t: 'Mis avisos' },
    postulantes: { roles: ['negocio'], t: 'Postulantes', p: 'a1' },
    publicar: { roles: ['negocio'], t: 'Publicar un aviso' },
    'mi-gente': { roles: ['negocio'], t: 'Mi gente' },
    'mi-negocio': { roles: ['negocio'], t: 'Mi negocio', vistas: true },
    'corregir-ruc': { roles: ['negocio'], t: 'Corregir mi RUC' },
    locales: { roles: ['negocio'], t: 'Sus locales' },
    planes: { roles: ['negocio'], t: 'Planes y pagos' },
    equipo: { roles: ['negocio'], t: 'Equipo' },
    // El panel del equipo de Coddvisor (equipo.js): cada pantalla pide además su parte del rol.
    cifras: { roles: ['equipo'], t: 'Cifras' },
    verificacion: { roles: ['equipo'], t: 'Negocios' },
    cola: { roles: ['equipo'], t: 'La cola' },
    quienes: { roles: ['equipo'], t: 'Equipo de Coddvisor' },
    // R44: lo que abre la persona invitada, con cada caso en la dirección (equipo.js). Con «persona» ya entró con su Google.
    'invitacion-equipo': { roles: ['visita', 'persona'], t: 'La invitación al equipo de Coddvisor', p: 'entrar' },
    'no-existe': { roles: ['visita', 'persona', 'negocio', 'equipo'], t: 'Una página que no existe' },
  });
  const INICIO = { visita: 'avisos', persona: 'avisos', negocio: 'panel', equipo: 'cifras' };
  const NOMBRES = Object.keys(R).sort((a, b) => b.length - a.length);
  C.leer = (hash = location.hash.slice(1)) => {
    // Una dirección mal copiada («%» suelto) no rompe la maqueta: se lee como viene.
    let h = hash;
    try { h = decodeURIComponent(hash); } catch { /* se lee tal cual */ }
    for (const n of NOMBRES) if (h === n || h.startsWith(n + '-')) return { ruta: n, param: h.slice(n.length + 1) || R[n].p || '' };
    return { ruta: INICIO[E.rol], param: R[INICIO[E.rol]].p || '' };
  };
  C.ir = (hash) => { if (location.hash.slice(1) === hash) C.render(); else location.hash = hash; };

  // ---------- Menús de cada lado ----------
  // En el celular, la última pestaña es siempre la cuenta (EX-26): lleva a lo que no tiene pestaña propia
  // y queda marcada ahí.
  const NAV = {
    visita: {
      menu: [['avisos', 'Avisos', 'buscar']],
      pie: [['entrar-negocio', 'Para negocios', 'tienda'], ['entrar', 'Entrar', 'usuario']],
      cel: [['avisos', 'Avisos', 'buscar'], ['entrar-negocio', 'Negocios', 'tienda'], ['entrar', 'Entrar', 'usuario']],
    },
    persona: {
      menu: [['avisos', 'Avisos', 'buscar'], ['postulaciones', 'Mis postulaciones', 'enviar', 'abiertas'], ['camino', 'Mi camino', 'camino'], ['guardados', 'Guardados', 'corazon', 'guardados'], ['perfil', 'Mi perfil', 'usuario']],
      pie: [['cuenta', 'Mi cuenta', 'ajustes'], ['!salir', 'Salir', 'salir']],
      // Cuatro como máximo: «Postulaciones» mide 82 px y un quinto de un celular de 360 px da 72. «Mi camino» y
      // «Mi perfil» están en la cuenta.
      cel: [['avisos', 'Avisos', 'buscar'], ['postulaciones', 'Postulaciones', 'enviar'], ['guardados', 'Guardados', 'corazon'], ['!menu-cuenta', 'Cuenta', 'usuario']],
    },
    negocio: {
      menu: [['panel', 'Inicio', 'casa'], ['mis-avisos', 'Mis avisos', 'maletin', 'avisos'], ['postulantes-a1', 'Postulantes', 'bandeja', 'nuevos'], ['mi-gente', 'Mi gente', 'libro'], ['mi-negocio', 'Mi negocio', 'tienda'], ['locales', 'Sus locales', 'pin'], ['planes', 'Planes y pagos', 'moneda'], ['equipo', 'Equipo', 'usuarios']],
      pie: [['negocio-trigo', 'Su página pública', 'ojo'], ['!salir', 'Salir', 'salir']],
      cel: [['panel', 'Inicio', 'casa'], ['mis-avisos', 'Avisos', 'maletin'], ['postulantes-a1', 'Postulantes', 'bandeja'], ['mi-gente', 'Mi gente', 'libro'], ['!menu-cuenta', 'Cuenta', 'usuario']],
    },
    // Solo lo que ve su rol: navEquipo() lo filtra.
    equipo: {
      menu: [['cifras', 'Cifras', 'grafico'], ['verificacion', 'Negocios', 'escudo'], ['cola', 'La cola', 'bandeja', 'casos'], ['quienes', 'Equipo de Coddvisor', 'usuarios']],
      pie: [['!salir', 'Salir', 'salir']],
      cel: [['cifras', 'Cifras', 'grafico'], ['verificacion', 'Negocios', 'escudo'], ['cola', 'La cola', 'bandeja'], ['quienes', 'Equipo', 'usuarios'], ['!menu-cuenta', 'Cuenta', 'usuario']],
    },
  };
  const navEquipo = (items) => items.filter(([d]) => d.startsWith('!') || C.equipoPuede(d));
  const PADRE = { cv: { visita: 'avisos', persona: 'avisos' }, publicar: { negocio: 'mis-avisos' }, negocio: { persona: 'avisos', visita: 'avisos' }, 'abrir-negocio': { persona: 'cuenta', negocio: 'cuenta' }, 'corregir-ruc': { negocio: 'cuenta' }, aviso: { persona: 'avisos', visita: 'avisos', negocio: 'mis-avisos' }, postulacion: { persona: 'postulaciones' } };
  function activo(item, ruta) {
    if (item.startsWith('!')) return false;
    const d = C.leer(item);
    // «Entrar» y «Para negocios» son la misma ruta: las distingue para quién es.
    if (d.ruta === 'entrar' && ruta === 'entrar') return (d.param === 'negocio') === (C.leer().param === 'negocio');
    return d.ruta === ruta || (PADRE[ruta] && PADRE[ruta][E.rol] === d.ruta);
  }
  // Una sola marcada, siempre: la de la pantalla o, si no tiene pestaña, la última, que es la cuenta (EX-26).
  function pestanasCel(items, ruta) {
    const suya = items.findIndex(([destino]) => activo(destino, ruta));
    const marcada = suya === -1 ? items.length - 1 : suya;
    return items.map(([destino, texto, icono], i) => {
      const aqui = i === marcada ? ' aria-current="page"' : '', dentro = `${C.ic(icono)}<span>${texto}</span>`;
      return destino.startsWith('!') ? `<button type="button" data-accion="${destino.slice(1)}" aria-haspopup="menu"${aqui}>${dentro}</button>` : `<a href="#${destino}"${aqui}>${dentro}</a>`;
    }).join('');
  }
  function novedadesSinLeer() {
    const N = E.rol === 'negocio' ? D.novedadesNegocio : D.novedades;
    if (!N || E.rol === 'visita' || E.rol === 'equipo') return 0;
    return N.hacer.length + (E.leidas[E.rol] ? 0 : N.nuevas.length);
  }
  const campana = () => { const n = novedadesSinLeer(); return E.rol === 'visita' || E.rol === 'equipo' ? '' : `<button class="btn-ico" data-accion="novedades" aria-label="Novedades${n ? `, ${n} sin leer` : ''}">${C.ic('campana')}${n ? `<span class="punto">${n}</span>` : ''}</button>`; };
  const yo = () => (E.rol === 'persona'
    ? `<button class="btn-ico" data-accion="menu-cuenta" aria-label="Su cuenta" aria-haspopup="menu"><span class="avatar">${E.persona.inicial}</span></button>`
    : E.rol === 'negocio' ? `<button class="btn-ico" data-accion="menu-cuenta" aria-label="Su cuenta" aria-haspopup="menu"><span class="avatar">RQ</span></button>`
      : E.rol === 'equipo' ? `<button class="btn-ico" data-accion="menu-cuenta" aria-label="Su cuenta" aria-haspopup="menu"><span class="avatar">${C.iniciales(C.equipoYo().nombre)}</span></button>` : '');

  // La firma de Talento, elegida por la fundadora el 7-dic-2026 (propuesta A): el logotipo entero, una
  // línea fina y «Talento» con la letra del sitio, en el color del texto. Ya no va en ámbar: ese color es
  // del gato y del botón principal, y sobre blanco no se lee. En celular el logotipo no cabe junto a los
  // botones: van el gato y el nombre entero en texto, «Coddvisor Talento», porque cada página lo dice
  // completo (RF-TAL-19, decidido el 10-dic-2026). Los dos logos salen de sus archivos; la hoja de
  // estilos elige cuál se ve.
  const FIRMA_TALENTO = `<img class="marca-logotipo" src="${MARCA}logo/coddvisor-logotipo-horizontal-fondo-oscuro.svg" alt=""><img class="marca-gato" src="${MARCA}logo/coddvisor-isotipo-fondo-oscuro.svg" alt=""><span class="marca-divisor" aria-hidden="true"></span><span class="marca-nombre">Coddvisor</span><span class="marca-producto">Talento</span>`;
  // La misma frase de la web (talento.marco.linea_privada, en el catálogo de textos).
  const LINEA_PRIVADA = 'Servicio privado de Coddvisor. No es del Estado.';
  // El botón discreto (EX-18): su ícono y su palabra, sin relleno ni subrayado, 48 px de alto. Con `href`, un enlace.
  C.discreto = (icono, texto, { href, accion, datos = '', clase = '' } = {}) => (href
    ? `<a class="btn-discreto ${clase}" href="${href}" ${datos}>${C.ic(icono)}${texto}</a>`
    : `<button type="button" class="btn-discreto ${clase}" data-accion="${accion}" ${datos}>${C.ic(icono)}${texto}</button>`);
  // La portada de las cuatro pantallas de primer nivel (R36): lisa, con «Volver», y la franja debajo de ella.
  C.portada = (dentro, { volver, clase = '' } = {}) => `<section class="banda-v portada-cap ${clase}" data-tema="oscuro"><div class="banda-v__dentro">${volver ? C.discreto('flecha', volver[1], { href: `#${volver[0]}` }) : ''}${dentro}</div></section><div class="franja-v"></div>`;

  // ---------- El armazón: el del sitio, para los dos lados ----------
  const AFUERA = 'target="_blank" rel="noopener"';
  function armazon(ruta, v) {
    const nav = E.rol === 'equipo' ? { ...NAV.equipo, cel: navEquipo(NAV.equipo.cel) } : NAV[E.rol];
    const enlaces = (E.rol === 'visita' ? [['avisos', 'Avisos'], ['entrar-negocio', 'Para negocios']]
      : E.rol === 'persona' ? [['avisos', 'Avisos'], ['postulaciones', 'Mis postulaciones'], ['camino', 'Mi camino'], ['guardados', 'Guardados']]
        : E.rol === 'equipo' ? (C.equipoAdentro() ? navEquipo(NAV.equipo.menu).map(([h, t]) => [h, t]) : [])
          : [['panel', 'Inicio'], ['mis-avisos', 'Mis avisos'], ['postulantes-a1', 'Postulantes'], ['mi-gente', 'Mi gente']]);
    const inicio = INICIO[E.rol];
    const fin = E.rol === 'visita' ? `<a class="btn btn-2 btn-chico" href="#entrar" aria-label="Entrar">${C.ic('entrar')}<span>Entrar</span></a>`
      : E.rol === 'negocio' ? `${campana()}<a class="btn btn-2 btn-chico btn-publicar" href="#publicar" aria-label="Publicar un aviso">${C.ic('mas')}<span>Publicar</span></a>${yo()}` : `${campana()}${yo()}`;
    return `<div class="shell-v${v.angosta ? ' shell-cap' : ''}">
      <div class="rollo" data-rollo>
        <header class="cab-v" data-tema="oscuro">
          <p class="cab-v__privada">${LINEA_PRIVADA}</p>
          <div class="cab-v__dentro">
            <a class="cab-v__marca" href="#${inicio}" aria-label="Coddvisor Talento, inicio">${FIRMA_TALENTO}</a>
            <nav class="cab-v__nav" aria-label="Menú principal">${enlaces.map(([h, t]) => `<a href="#${h}"${activo(h, ruta) ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>
            <div class="cab-v__fin"><button class="btn-ico" data-accion="paleta" aria-label="Buscar">${C.ic('buscar')}</button>${fin}</div>
          </div>
          <div class="franja-v"></div>
        </header>
        ${v.banda || ''}
        <main id="principal">${v.html}</main>
        <footer class="pie-v" data-tema="oscuro"><div class="pie-v__dentro">
          <span><b>Talento</b>, trabajo cerca de su casa. Una parte de Coddvisor.</span>
          <span class="fin">${E.rol === 'negocio' || E.rol === 'equipo' ? '' : C.discreto('tienda', 'Para negocios', { href: '#entrar-negocio' })}${C.discreto('correo', 'Escríbanos', { accion: 'escribanos' })}${C.discreto('documento', 'Términos', { href: D.enlaces.terminos, datos: AFUERA })}${C.discreto('candado', 'Privacidad', { href: D.enlaces.privacidad, datos: AFUERA })}${C.discreto('libro', 'Libro de reclamaciones', { href: D.enlaces.libro, datos: AFUERA, clase: 'libro' })}</span>
        </div></footer>
      </div>
      ${E.rol === 'equipo' && !C.equipoAdentro() ? '' : `<nav class="tabs-cel" aria-label="Menú">${pestanasCel(nav.cel, ruta)}</nav>`}
    </div>`;
  }

  // ---------- La franja de la maqueta ----------
  const seg = (campo, ops, val, titulo) => `<div class="seg" role="group" aria-label="${titulo}">${ops.map(([v, t, tip]) => `<button type="button" data-accion="prueba" data-campo="${campo}" data-valor="${v}" aria-pressed="${v === val}"${tip ? ` title="${tip}"` : ''}>${t}</button>`).join('')}</div>`;
  function pintarPrueba() {
    document.getElementById('prueba').innerHTML = `
      <div class="prueba__marca"><img src="${MARCA}logo/coddvisor-isotipo-fondo-oscuro.svg" alt=""><span>Maqueta de Talento</span></div>
      <div class="prueba__grupo"><span class="prueba__texto suave">Ver como</span>${seg('rol', [['visita', 'Visita'], ['persona', 'Carlos, busca trabajo'], ['negocio', 'Rosa, contrata'], ['equipo', 'Equipo de Coddvisor']], E.rol, 'Ver como')}</div>
      ${E.rol === 'equipo' ? `<div class="prueba__grupo"><span class="prueba__texto suave">Quién</span>${seg('equipo-como', E.eq.personas.filter((p) => p.enLaBarra).map((p) => [p.id, p.nombre.split(' ')[0], D.equipoCoddvisor.roles[p.rol].nombre]), E.eq.como, 'Quién del equipo')}</div><div class="prueba__grupo">${seg('equipo-entrada', [['reciente', 'Recién entró'], ['vieja', 'Hace 13 horas'], ['afuera', 'Otra cuenta']], E.eq.entrada, 'Cuándo entró')}</div>` : ''}
      ${seg('vista', [['compu', 'Computadora'], ['cel', 'Celular']], E.vista, 'Pantalla')}
      <div class="prueba__fin">
        <button class="btn btn-3" data-accion="pantallas" aria-haspopup="menu">${C.ic('pantallas')}<span class="prueba__texto">Pantallas</span></button>
        <button class="btn btn-3" data-accion="notas" title="Qué mejora, qué es nuevo y qué falta decidir en esta pantalla">${C.ic('nota')}<span class="prueba__texto">Notas</span></button>
        <button class="btn-ico" data-accion="tema" aria-label="${C.temaVisto() === 'oscuro' ? 'Pasar a claro' : 'Pasar a oscuro'}" title="${C.temaVisto() === 'oscuro' ? 'Claro' : 'Oscuro'}">${C.ic(C.temaVisto() === 'oscuro' ? 'sol' : 'luna')}</button>
        <button class="btn-ico" data-accion="reiniciar" aria-label="Empezar de cero" title="Empezar de cero">${C.ic('deshacer')}</button>
      </div>`;
  }
  // El modo que se ve: el elegido o, con «Igual que mi dispositivo», el del equipo (RF-TAL-43).
  const equipoOscuro = matchMedia('(prefers-color-scheme: dark)');
  C.temaVisto = () => (E.tema === 'dispositivo' ? (equipoOscuro.matches ? 'oscuro' : 'claro') : E.tema);
  equipoOscuro.addEventListener('change', () => { if (E.tema === 'dispositivo') { aplicar(); C.render(); } });
  function aplicar() {
    document.documentElement.dataset.tema = C.temaVisto();
    document.body.classList.toggle('ver-celular', E.vista === 'cel');
  }

  C.ponerTema = (tema) => { E.tema = tema; aplicar(); C.render(); };

  // ---------- Pintar ----------
  let rutaAnterior = '', lugarAnterior = '';
  const app = () => document.getElementById('app');
  const rollo = () => { const a = app(); const r = a.querySelector('[data-rollo]'); if (!r) return null; return r.scrollHeight > r.clientHeight + 1 || getComputedStyle(r).overflowY === 'auto' ? r : a.querySelector('.shell-v') || r; };
  C.render = () => {
    const { ruta, param } = C.leer();
    const r = R[ruta];
    if (!r.roles.includes(E.rol)) { E.rol = r.roles.includes('persona') ? 'persona' : r.roles[0]; C.guardar(); }
    const clave = ruta + '-' + (r.filtros ? '' : param) + '-' + E.rol;
    const misma = clave === rutaAnterior;
    const antes = misma ? rollo() : null;
    const y = antes ? antes.scrollTop : 0;
    const lugar = `${ruta}-${param}-${E.rol}`;
    if (lugar !== lugarAnterior) { pagina = PRIMERA; lugarAnterior = lugar; }
    let v;
    try { v = C.V[ruta](param); } catch (err) {
      console.error(err);
      v = { titulo: 'Algo falló', html: `<div class="pagina"><div class="aviso-s error">${C.ic('alerta')}<span>Esta pantalla de la maqueta falló: ${C.esc(err.message)}</span></div></div>` };
    }
    // La entrada de la pantalla corre solo al llegar a una ruta nueva, no cada vez que se vuelve a dibujar
    // (al marcar un filtro, por ejemplo). El CSS decide dónde se ve: solo en computadora.
    const raiz = app();
    clearTimeout(C.finEntrada);
    if (misma) raiz.removeAttribute('data-entrada');
    else { raiz.setAttribute('data-entrada', ''); C.finEntrada = setTimeout(() => raiz.removeAttribute('data-entrada'), 400); }
    // Dibujar otra vez la misma pantalla no borra lo que ya se escribió en «Escríbanos»: su formulario pasa entero a la nueva (EX-12).
    const CARTA = 'form[data-enviar="contacto"]', carta = misma && raiz.querySelector(CARTA);
    raiz.innerHTML = armazon(ruta, v);
    if (carta) raiz.querySelector(CARTA)?.replaceWith(carta);
    pintarPrueba();
    try { v.despues?.(app()); } catch (err) { console.error(err); }
    C.marcas(app());
    const s = rollo(); if (s) s.scrollTop = y;
    rutaAnterior = clave;
    document.title = `${v.titulo} | Talento, maqueta`;
    C.guardar();
  };

  // ---------- Marcas que viajan: píldoras y pestañas ----------
  C.marcas = (raiz = document) => {
    raiz.querySelectorAll('.pildoras').forEach((p) => {
      let m = p.querySelector(':scope > .pildoras__marca');
      const nueva = !m;
      if (nueva) { m = document.createElement('span'); m.className = 'pildoras__marca'; m.setAttribute('aria-hidden', 'true'); p.append(m); }
      const lab = [...p.querySelectorAll('label')].find((l) => l.querySelector('input:checked'));
      if (!lab || !lab.offsetWidth) { m.style.opacity = 0; return; }
      if (nueva) m.style.transition = 'none';
      m.style.opacity = 1; m.style.width = lab.offsetWidth + 'px'; m.style.height = lab.offsetHeight + 'px';
      m.style.transform = `translate(${lab.offsetLeft}px, ${lab.offsetTop}px)`;
      if (nueva) { void m.offsetWidth; m.style.transition = ''; }
    });
    raiz.querySelectorAll('.pestanas').forEach((p) => {
      let m = p.querySelector(':scope > .pestanas__marca');
      const nueva = !m;
      if (nueva) { m = document.createElement('span'); m.className = 'pestanas__marca'; m.setAttribute('aria-hidden', 'true'); p.append(m); }
      const b = p.querySelector('[aria-selected="true"]');
      if (!b) { m.style.opacity = 0; return; }
      if (nueva) m.style.transition = 'none';
      m.style.opacity = 1; m.style.width = b.offsetWidth + 'px'; m.style.transform = `translateX(${b.offsetLeft}px)`;
      if (nueva) { void m.offsetWidth; m.style.transition = ''; }
    });
  };

  // ---------- Escríbanos ----------
  // Pide el correo solo si no lo tenemos: la visita, o quien no lo dejó en su perfil.
  C.formContacto = (idf, boton = 'btn-2') => {
    const pideCorreo = E.rol === 'visita' || (E.rol === 'persona' && !E.persona.correo);
    return `<form id="${idf}" class="bloque" data-enviar="contacto" novalidate>
      <div class="campo"><label for="${idf}-asunto">¿Sobre qué?</label><select class="entrada" id="${idf}-asunto" name="asunto">${D.contacto.asuntos.map((x) => `<option>${C.esc(x)}</option>`).join('')}</select></div>
      ${pideCorreo ? `<div class="campo"><label for="${idf}-correo">Su correo</label><input class="entrada" id="${idf}-correo" name="correo" type="email" autocomplete="email" placeholder="nombre@correo.com"><p class="ayuda">Ahí le respondemos.</p></div>` : ''}
      <div class="campo"><label for="${idf}-msg">Su mensaje</label><textarea class="entrada" id="${idf}-msg" name="mensaje" rows="4" maxlength="${D.contacto.maximo}" data-entrada="contacto-cuenta"></textarea><p class="ayuda fila-ayuda"><span>Cuéntenos qué pasó o qué necesita.</span><span class="nw" data-cuenta>0 de ${D.contacto.maximo}</span></p></div>
      <p class="chico medio">Para un reclamo formal, use el <a class="enlace" href="${D.enlaces.libro}" target="_blank" rel="noopener">libro de reclamaciones</a>.</p>
      <div><button class="btn ${boton}" type="submit">${C.ic('enviar')}Enviar mensaje</button></div></form>`;
  };
  // ---------- Capas ----------
  const pila = [];
  let menu = null;
  let cuenta = 0;
  const raizCapa = (fuera) => document.getElementById(fuera ? 'fuera' : 'capas');
  function montar(el, fuera) {
    C.cerrarMenu();
    const velo = C.h('<div class="velo" data-accion="cerrar"></div>');
    raizCapa(fuera).append(velo, el);
    pila.push({ el, velo, volver: document.activeElement });
    C.marcas(el);
    requestAnimationFrame(() => {
      const f = el.querySelector('[autofocus]') || el.querySelector('.panel__cuerpo input:not([type=radio]):not([type=checkbox]), .panel__cuerpo textarea') || el.querySelector('h2');
      if (f) { if (f.tagName === 'H2') f.setAttribute('tabindex', '-1'); f.focus({ preventScroll: true }); }
      C.marcas(el);
    });
    return el;
  }
  function capa(tipo, { titulo, cuerpo, pie = '', fuera = false, clase = '' }) {
    const id = 'capa-' + ++cuenta;
    const el = C.h(`<section class="${tipo} ${clase}" role="dialog" aria-modal="true" aria-labelledby="${id}">
      <header class="panel__enc"><h2 id="${id}">${C.esc(titulo)}</h2><button class="btn-ico" data-accion="cerrar" aria-label="Cerrar">${C.ic('x')}</button></header>
      <div class="panel__cuerpo">${cuerpo}</div>${pie ? `<footer class="panel__pie">${pie}</footer>` : ''}</section>`);
    return montar(el, fuera);
  }
  C.abrirPanel = (o) => capa('panel', o);
  C.abrirDialogo = (o) => capa('dialogo', o);
  // Si la pantalla se volvió a dibujar debajo del panel, el foco va al mismo botón, ya redibujado.
  const elMismo = (el) => (el.dataset.accion ? [...app().querySelectorAll('[data-accion]')].find((x) => x.dataset.accion === el.dataset.accion && x.dataset.id === el.dataset.id) : null);
  C.cerrar = () => {
    const c = pila.pop();
    if (!c) return false;
    c.velo.remove();
    if (c.el.classList.contains('panel') && !C.reducido()) {
      c.el.classList.add('cerrando');
      const quitar = () => c.el.remove();
      c.el.addEventListener('animationend', quitar, { once: true });
      setTimeout(quitar, 160);
    } else c.el.remove();
    const volver = c.volver && (document.contains(c.volver) ? c.volver : elMismo(c.volver));
    if (volver) volver.focus({ preventScroll: true });
    return true;
  };
  // El foco, al cerrar, va a otro lugar: lo que abrió la capa ya no existe.
  C.volverA = (el) => { if (el && pila.length) pila[pila.length - 1].volver = el; };
  C.cerrarTodo = () => { while (pila.length) C.cerrar(); };
  C.capaArriba = () => pila[pila.length - 1]?.el;

  C.abrirMenu = (ancla, html) => {
    if (menu && menu.ancla === ancla) { C.cerrarMenu(); return; }
    C.cerrarMenu();
    const marco = document.getElementById('marco');
    const dentro = marco.contains(ancla);
    const el = C.h(`<div class="menu" role="menu">${html}</div>`);
    raizCapa(!dentro).append(el);
    const base = dentro ? marco.getBoundingClientRect() : { left: 0, top: 0, width: innerWidth, height: innerHeight };
    const r = ancla.getBoundingClientRect();
    let left = r.right - base.left - el.offsetWidth;
    if (left < 8) left = Math.min(Math.max(8, r.left - base.left), base.width - el.offsetWidth - 8);
    let top = r.bottom - base.top + 6;
    if (top + el.offsetHeight > base.height - 8) top = Math.max(8, r.top - base.top - el.offsetHeight - 6);
    el.style.left = left + 'px'; el.style.top = top + 'px';
    el.querySelectorAll('a, button').forEach((b) => b.setAttribute('role', 'menuitem'));
    menu = { el, ancla };
    ancla.setAttribute('aria-expanded', 'true');
    el.querySelector('a, button')?.focus({ preventScroll: true });
  };
  C.cerrarMenu = () => { if (!menu) return; menu.el.remove(); menu.ancla.setAttribute('aria-expanded', 'false'); menu = null; };
  C.itemMenu = ({ t, ic, ir, accion, datos = '', peligro = false }) => ir
    ? `<a href="#${ir}">${C.ic(ic)}${C.esc(t)}</a>`
    : `<button type="button" data-accion="${accion}" ${datos}${peligro ? ' class="enlace-peligro"' : ''}>${C.ic(ic)}${C.esc(t)}</button>`;

  let tTimer;
  C.toast = (msg, { accion, fn, icono = 'checkCirculo' } = {}) => {
    document.querySelector('#capas .toast')?.remove();
    clearTimeout(tTimer);
    const el = C.h(`<div class="toast" role="status">${C.ic(icono)}<span>${C.esc(msg)}</span>${accion ? `<button type="button">${C.esc(accion)}</button>` : ''}</div>`);
    if (accion) el.querySelector('button').onclick = () => { el.remove(); fn?.(); };
    raizCapa(false).append(el);
    tTimer = setTimeout(() => el.remove(), accion ? 7000 : 4500);
  };

  // ---------- Acciones del armazón ----------
  Object.assign(C.A, {
    cerrar: () => C.cerrar(),
    prueba: (el) => {
      const { campo, valor } = el.dataset;
      // Otra persona del equipo: entra con su cuenta de Google, sin haber dado ningún código.
      if (campo === 'equipo-entrada') { if (E.eq.entrada !== valor) { E.eq.entrada = valor; E.eq.codigo = false; E.eq.prefiereCodigo = false; aplicar(); C.cerrarTodo(); C.ir(INICIO.equipo); } return; }
      if (campo === 'equipo-como') { if (E.eq.como !== valor) { E.eq.como = valor; E.eq.codigo = false; E.eq.entrada = 'reciente'; E.eq.prefiereCodigo = false; C.cerrarTodo(); C.ir(INICIO.equipo); } return; }
      if (E[campo] === valor) return;
      E[campo] = valor;
      aplicar();
      if (campo === 'rol') { C.cerrarTodo(); C.ir(INICIO[valor]); return; }
      C.render();
    },
    tema: () => C.ponerTema(C.temaVisto() === 'oscuro' ? 'claro' : 'oscuro'),
    reiniciar: () => C.abrirDialogo({
      titulo: '¿Empezar de cero?', fuera: true,
      cuerpo: '<p>Se borra lo que cambió en la maqueta: postulaciones, avisos publicados, notas y ajustes. Vuelve a los datos de ejemplo.</p>',
      pie: '<button class="btn btn-3" data-accion="cerrar">Volver</button><button class="btn btn-1" data-accion="reiniciar-si">Empezar de cero</button>',
    }),
    'reiniciar-si': () => {
      try { localStorage.removeItem(CLAVE); } catch { /* nada que borrar */ }
      const vista = E.vista, tema = E.tema;
      E = inicial(); E.bienvenida = false; E.vista = vista; E.tema = tema;
      C.cerrarTodo(); aplicar(); C.ir('avisos');
      C.toast('Volvió a los datos de ejemplo.');
    },
    salir: () => { E.rol = 'visita'; E.eq.codigo = false; C.cerrarTodo(); C.ir('avisos'); C.toast('Salió de su cuenta.'); },
    'no-maqueta': () => C.toast('Esta página no está en la maqueta.', { icono: 'info' }),
    escribanos: () => C.abrirDialogo({ titulo: 'Escríbanos', cuerpo: C.formContacto('dlg-contacto', 'btn-1') }),
    pantallas: (el) => {
      const g = (titulo, items) => `<p class="menu__titulo">${titulo}</p>` + items.map((i) => C.itemMenu(i)).join('');
      C.abrirMenu(el, g('Quien busca trabajo', [
        { t: 'Avisos', ic: 'buscar', accion: 'ver-como', datos: `data-rol="${E.rol === 'visita' ? 'visita' : 'persona'}" data-ir="avisos"` }, { t: 'Un aviso', ic: 'documento', ir: 'aviso-a1' },
        { t: 'Postular', ic: 'enviar', accion: 'ir-postular' }, { t: 'Mis postulaciones', ic: 'lista', ir: 'postulaciones' },
        { t: 'Una postulación', ic: 'chat', ir: 'postulacion-p5' }, { t: 'Mi camino', ic: 'camino', ir: 'camino' },
        { t: 'Guardados', ic: 'corazon', ir: 'guardados' }, { t: 'Mi perfil', ic: 'usuario', ir: 'perfil' },
        { t: 'Mi cuenta', ic: 'ajustes', accion: 'ver-como', datos: 'data-rol="persona" data-ir="cuenta"' }, { t: 'La página de un negocio', ic: 'tienda', ir: 'negocio-trigo' },
        { t: 'Entrar', ic: 'salir', ir: 'entrar' },
        { t: 'Postular sin haber aceptado los términos', ic: 'enviar', accion: 'ver-postular-sin-aceptar' },
        { t: 'Postular con un cambio en los términos', ic: 'info', accion: 'ver-cambio-terminos' },
      ]) + '<hr>' + g('Quien contrata', [
        { t: 'Inicio', ic: 'casa', ir: 'panel' }, { t: 'Mis avisos', ic: 'maletin', ir: 'mis-avisos' },
        { t: 'Postulantes', ic: 'bandeja', ir: 'postulantes-a1' }, { t: 'Un aviso pausado por el RUC', ic: 'alerta', accion: 'ver-pausado' }, { t: 'Publicar un aviso', ic: 'mas', ir: 'publicar' },
        { t: 'El cartel para la puerta', ic: 'qr', accion: 'cartel', datos: 'data-id="a1"' }, { t: 'Mi gente', ic: 'libro', ir: 'mi-gente' },
        { t: 'Mi negocio', ic: 'tienda', ir: 'mi-negocio' },
        { t: 'Mi negocio, con RUC de una persona', ic: 'tienda', ir: 'mi-negocio-persona' }, { t: 'Mi negocio, con un cambio en espera', ic: 'reloj', accion: 'ver-ficha-en-espera' },
        { t: 'Mi negocio, con un cambio que no se aprobó', ic: 'alerta', accion: 'ver-ficha-no-aprobada' }, { t: 'Mi negocio, como lo ve el encargado', ic: 'usuarios', ir: 'mi-negocio-encargado' },
        { t: 'Registrar mi negocio', ic: 'tienda', ir: 'abrir-negocio' }, { t: 'Registrar con el tope de negocios', ic: 'alerta', accion: 'ver-tope-negocios' },
        { t: 'Corregir mi RUC', ic: 'nota', accion: 'ver-corregir-ruc' }, { t: 'Publicar con un RUC que no figura', ic: 'alerta', accion: 'ver-ruc-no-figura' },
        { t: 'Sus locales', ic: 'pin', ir: 'locales' }, { t: 'Planes y pagos', ic: 'moneda', ir: 'planes' }, { t: 'Equipo', ic: 'usuarios', ir: 'equipo' },
        { t: 'Mi cuenta, con un negocio', ic: 'ajustes', accion: 'ver-como', datos: 'data-rol="negocio" data-ir="cuenta"' },
        { t: 'Mi cuenta, de un negocio sin locales', ic: 'pin', accion: 'ver-sin-locales' },
        { t: 'Publicar sin haber aceptado los términos', ic: 'mas', accion: 'ver-publicar-sin-aceptar' },
      ]) + '<hr>' + g('El equipo de Coddvisor', [
        { t: 'Cifras', ic: 'grafico', ir: 'cifras' }, { t: 'Negocios', ic: 'escudo', ir: 'verificacion' },
        { t: 'La cola', ic: 'bandeja', ir: 'cola' }, { t: 'Equipo de Coddvisor', ic: 'usuarios', accion: 'ver-equipo' },
        { t: 'Equipo, antes de encender invitar', ic: 'candado', accion: 'ver-equipo', datos: 'data-caso="apagado"' },
        { t: 'Equipo, cuando recién empieza', ic: 'usuario', accion: 'ver-equipo', datos: 'data-caso="solo"' },
        { t: 'Equipo, dos cambian lo mismo a la vez', ic: 'usuarios', accion: 'ver-equipo', datos: 'data-caso="a_la_vez"' },
        { t: 'Invitar, con el tope del día cumplido', ic: 'alerta', accion: 'ver-equipo', datos: 'data-caso="tope"' },
        { t: 'Invitar, con el correo apagado', ic: 'correo', accion: 'ver-equipo', datos: 'data-caso="sin_correo"' },
        { t: 'Invitar, con su app recién preparada', ic: 'reloj', accion: 'ver-equipo', datos: 'data-caso="en_espera"' },
        { t: 'Invitar, sin internet', ic: 'nube', accion: 'ver-equipo', datos: 'data-caso="sin_red"' },
      ]) + '<hr>' + g('La invitación al equipo', [
        { t: 'El correo que llega', ic: 'correo', accion: 'ver-invitacion', datos: 'data-caso="correo"' },
        { t: 'Abrir la invitación', ic: 'entrar', accion: 'ver-invitacion', datos: 'data-caso="entrar"' },
        { t: 'Con una app que ya tenía', ic: 'escudo', accion: 'ver-invitacion', datos: 'data-caso="codigo"' },
        { t: 'Con otra cuenta de Google', ic: 'usuario', accion: 'ver-invitacion', datos: 'data-caso="otra"' },
        { t: 'Con un Google sin cuenta en Talento', ic: 'usuario', accion: 'ver-invitacion', datos: 'data-caso="sin_cuenta"' },
        { t: 'Vencida', ic: 'reloj', accion: 'ver-invitacion', datos: 'data-caso="vencida"' },
        { t: 'Cancelada', ic: 'cerrado', accion: 'ver-invitacion', datos: 'data-caso="cancelada"' },
        { t: 'Ya usada', ic: 'check', accion: 'ver-invitacion', datos: 'data-caso="usada"' },
        { t: 'Con un enlace anterior', ic: 'alerta', accion: 'ver-invitacion', datos: 'data-caso="anterior"' },
      ]));
    },
    // Una pantalla que ven dos papeles, abierta como el que se pidió.
    'ver-como': (el) => { E.rol = el.dataset.rol; C.ir(el.dataset.ir); },
    'ir-postular': () => { E.rol = 'persona'; C.ir('aviso-a2'); setTimeout(() => C.A.postular({ dataset: { id: 'a2' } }), 60); },
    'ver-postular-sin-aceptar': () => { E.terminos = { rigen: { persona: 1, negocio: 1 }, acepto: { ...E.terminos.acepto, persona: 0 } }; C.A['ir-postular'](); },
    'ver-cambio-terminos': () => { E.terminos = { rigen: { persona: 2, negocio: 2 }, acepto: { persona: 1, negocio: 1 } }; C.A['ir-postular'](); },
    'ver-sin-locales': () => { E.rol = 'negocio'; E.sinLocales = true; C.ir('cuenta'); },
    // Cada lado con lo suyo (RF-TAL-59, R52): el negocio no lleva a buscar trabajo, ni al revés.
    'menu-cuenta': (el) => C.abrirMenu(el, E.rol === 'equipo'
      ? `<p class="menu__titulo">${C.esc(C.equipoYo().nombre)}, ${C.esc(D.equipoCoddvisor.roles[C.equipoYo().rol].nombre.toLowerCase())}</p>` + C.itemMenu({ t: 'Salir', ic: 'salir', accion: 'salir' })
      : E.rol === 'persona'
      ? [{ t: 'Mi perfil', ic: 'usuario', ir: 'perfil' }, { t: 'Mi camino', ic: 'camino', ir: 'camino' }, { t: 'Mi cuenta', ic: 'ajustes', ir: 'cuenta' }].map(C.itemMenu).join('') + '<hr>' + C.itemMenu({ t: 'Salir', ic: 'salir', accion: 'salir' })
      : [{ t: 'Mi negocio', ic: 'tienda', ir: 'mi-negocio' }, { t: 'Sus locales', ic: 'pin', ir: 'locales' }, { t: 'Equipo', ic: 'usuarios', ir: 'equipo' }, { t: 'Planes y pagos', ic: 'moneda', ir: 'planes' }, { t: 'Su página pública', ic: 'ojo', ir: 'negocio-trigo' }, { t: 'Mi cuenta', ic: 'ajustes', ir: 'cuenta' }].map(C.itemMenu).join('') + '<hr>' + C.itemMenu({ t: 'Salir', ic: 'salir', accion: 'salir' })),
    novedades: () => {
      const N = E.rol === 'negocio' ? D.novedadesNegocio : D.novedades;
      const fila = (x) => `<a class="fila-p" href="#${x.ir}"><div><b>${C.esc(x.t)}</b><p class="chico medio">${C.esc(x.d)}</p></div>${x.h ? `<span class="chico suave nw">${x.h}</span>` : C.ic('der', 'suave')}</a>`;
      C.abrirPanel({
        titulo: 'Novedades',
        cuerpo: `<section class="bloque"><h3>Por hacer</h3><div class="tarjeta-plana lista">${N.hacer.map(fila).join('')}</div></section>
          <section class="bloque"><h3>Nuevas</h3><div class="tarjeta-plana lista">${N.nuevas.map(fila).join('')}</div></section>`,
        pie: E.leidas[E.rol] ? '' : '<button class="btn btn-3" data-accion="leidas">Marcar las nuevas como leídas</button>',
      });
    },
    leidas: () => { E.leidas[E.rol] = true; C.cerrar(); C.render(); C.toast('Marcadas como leídas.'); },
    notas: () => {
      const { ruta } = C.leer();
      const n = C.NOTAS[ruta] || {};
      const lista = (titulo, icono, items) => items && items.length ? `<section class="bloque"><h3>${C.ic(icono)}${titulo}</h3><ul>${items.map((i) => `<li>${i}</li>`).join('')}</ul></section>` : '';
      C.abrirPanel({
        titulo: `Notas: ${R[ruta].t}`, fuera: true,
        cuerpo: `<div class="notas-d">
          ${lista('Lo que mejora', 'subir', n.mejora)}${lista('Lo nuevo', 'rayo', n.nuevo)}${lista('Por decidir', 'alerta', n.decidir)}
        </div>`,
      });
    },
    paleta: () => abrirPaleta(),
    ir: (el) => C.ir(el.dataset.ir),
    bienvenida: () => { E.bienvenida = false; C.guardar(); C.cerrar(); },
  });

  // ---------- Buscar (Ctrl K) ----------
  function itemsPaleta() {
    const pant = Object.entries(R).filter(([k, r]) => r.roles.includes(E.rol) && !r.p && (k !== 'corregir-ruc' || C.sePuedeCorregir()) && (E.rol !== 'equipo' || k === 'no-existe' || C.equipoPuede(k))).map(([k, r]) => ({ t: r.t, d: 'Pantalla', ic: 'pantallas', ir: k }));
    if (E.rol === 'equipo') return pant.filter((x) => x.ir !== 'no-existe');
    if (E.rol === 'negocio') {
      return [...pant,
        ...C.misAvisos().map((a) => ({ t: a.puesto, d: 'Su aviso', ic: 'maletin', ir: 'postulantes-' + a.id }))];
    }
    return [...pant,
      ...E.avisos.filter((a) => !a.estado).map((a) => ({ t: a.puesto, d: `Aviso, ${C.donde(C.lugar(a))}`, ic: 'maletin', ir: 'aviso-' + a.id })),
      ...D.negocios.filter((n) => !n.rucDePersonaNatural).map((n) => ({ t: n.nombre, d: `Negocio, ${n.distrito}`, ic: 'tienda', ir: 'negocio-' + n.id }))];
  }
  function abrirPaleta() {
    const todos = itemsPaleta();
    const el = C.h(`<section class="dialogo paleta" role="dialog" aria-modal="true" aria-label="Buscar">
      <div class="paleta__campo">${C.ic('buscar')}<input type="search" placeholder="${E.rol === 'negocio' ? 'Busque un aviso o una pantalla' : 'Busque un puesto, un negocio o una pantalla'}" aria-label="Buscar" autocomplete="off" autofocus><kbd>Esc</kbd></div>
      <div class="paleta__lista" role="listbox"></div></section>`);
    montar(el, false);
    const input = el.querySelector('input'), lista = el.querySelector('.paleta__lista');
    let vis = [], i = 0;
    const pintar = () => {
      const q = C.norm(input.value);
      vis = todos.filter((x) => !q || C.norm(x.t + ' ' + x.d).includes(q)).slice(0, 8);
      i = Math.min(i, Math.max(0, vis.length - 1));
      lista.innerHTML = vis.length ? vis.map((x, k) => `<button type="button" class="paleta__item" role="option" aria-selected="${k === i}" data-k="${k}">${C.ic(x.ic)}<span>${C.esc(x.t)}</span><span class="fin">${C.esc(x.d)}</span></button>`).join('')
        : `<p class="vacio">No encontramos «${C.esc(input.value)}». Pruebe con otra palabra.</p>`;
    };
    const elegir = (x) => { if (!x) return; C.cerrar(); if (x.fn) x.fn(); else C.ir(x.ir); };
    input.addEventListener('input', () => { i = 0; pintar(); });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); i = Math.min(vis.length - 1, i + 1); pintar(); }
      if (e.key === 'ArrowUp') { e.preventDefault(); i = Math.max(0, i - 1); pintar(); }
      if (e.key === 'Enter') { e.preventDefault(); elegir(vis[i]); }
    });
    lista.addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (b) elegir(vis[+b.dataset.k]); });
    pintar();
  }

  // ---------- Eventos: uno por tipo, para toda la maqueta ----------
  document.addEventListener('click', (e) => {
    if (menu) {
      if (menu.ancla.contains(e.target)) { e.preventDefault(); C.cerrarMenu(); return; }
      const enMenu = menu.el.contains(e.target);
      if (!enMenu || e.target.closest('a, button')) C.cerrarMenu();
    }
    // Un enlace a la pantalla donde ya se está no cambia la dirección, y nada más cerraría el panel que lo trae.
    if (e.target.closest('a[href^="#"]')?.hash === location.hash) C.cerrarTodo();
    const el = e.target.closest('[data-accion]');
    if (!el) return;
    const f = C.A[el.dataset.accion];
    if (f) { e.preventDefault(); f(el, e); }
  });
  document.addEventListener('change', (e) => {
    const p = e.target.closest('.pildoras');
    if (p) C.marcas(p.parentElement);
    const el = e.target.closest('[data-cambio]');
    if (el && C.CAMBIOS[el.dataset.cambio]) C.CAMBIOS[el.dataset.cambio](el, e);
  });
  document.addEventListener('input', (e) => {
    const el = e.target.closest('[data-entrada]');
    if (el && C.ENTRADAS[el.dataset.entrada]) C.ENTRADAS[el.dataset.entrada](el, e);
  });
  document.addEventListener('submit', (e) => {
    const f = e.target.closest('form[data-enviar]');
    e.preventDefault();
    if (f && C.ENVIOS[f.dataset.enviar]) C.ENVIOS[f.dataset.enviar](f, e);
  });
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (!document.querySelector('.paleta')) abrirPaleta(); return; }
    if (e.key === 'Escape') {
      if (menu) { const a = menu.ancla; C.cerrarMenu(); a.focus(); return; }
      C.cerrar();
      return;
    }
    if (menu && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault();
      const items = [...menu.el.querySelectorAll('a, button')];
      const k = items.indexOf(document.activeElement);
      items[(k + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus();
      return;
    }
    if (e.key === 'Tab' && pila.length) {
      const top = C.capaArriba();
      const f = [...top.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex="0"]')].filter((x) => x.offsetParent !== null);
      if (!f.length) return;
      const [a, z] = [f[0], f[f.length - 1]];
      if (!top.contains(document.activeElement)) { e.preventDefault(); a.focus(); } else if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    }
  });
  // Al salir de Postulantes se cierra la ficha: al volver, no se abre sola (RF-TAL-10).
  window.addEventListener('hashchange', () => { if (C.leer().ruta !== 'postulantes') E.selQ = null; C.cerrarTodo(); C.cerrarMenu(); C.render(); });

  // ---------- Arranque ----------
  window.addEventListener('DOMContentLoaded', () => {
    aplicar();
    if (!location.hash) history.replaceState(null, '', '#' + INICIO[E.rol]);
    C.render();
    new ResizeObserver(() => C.marcas(app())).observe(document.getElementById('marco'));
    if (E.bienvenida) {
      C.abrirDialogo({
        titulo: 'Maqueta del rediseño de Talento', fuera: true,
        cuerpo: `<div class="notas-d"><ul>
          <li><b>Ver como</b>: una visita, Carlos, que busca trabajo, Rosa, la dueña de una panadería que contrata, o el equipo de Coddvisor, con su panel.</li>
          <li>Las dos partes usan la estética del sitio: cabecera cobalto, la franja de siete tonos y las letras de la marca.</li>
          <li><b>Pantallas</b> lleva a cualquier pestaña. <b>Notas</b> dice qué mejora, qué es nuevo y qué falta decidir.</li>
          <li>Todo es de ejemplo. Nada se envía, se cobra ni se imprime, y lo que cambie se guarda solo en este navegador.</li>
        </ul></div>`,
        pie: '<button class="btn btn-1" data-accion="bienvenida" autofocus>Empezar</button>',
      });
    }
  });
  // Escríbanos: se valida, se confirma y, en la maqueta, no sale a ningún lado.
  Object.assign(C.ENVIOS, {
    contacto: (f) => {
      const el = f.elements, msg = el.mensaje.value.trim(), correo = el.correo ? el.correo.value.trim() : '';
      if (el.correo && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(correo)) { el.correo.setAttribute('aria-invalid', 'true'); el.correo.focus(); C.toast('Escriba su correo para poder responderle.', { icono: 'info' }); return; }
      if (msg.length < 5) { el.mensaje.setAttribute('aria-invalid', 'true'); el.mensaje.focus(); C.toast('Cuéntenos un poco más: con una frase basta.', { icono: 'info' }); return; }
      if (f.closest('.dialogo')) C.cerrar(); else { f.reset(); f.querySelector('[data-cuenta]').textContent = `0 de ${D.contacto.maximo}`; }
      C.toast('Recibimos su mensaje. Le respondemos al correo que dejó.');
    },
  });
  Object.assign(C.ENTRADAS, {
    // Al escribir otra cosa, lo que decía el error ya no es cierto.
    mensaje: (el) => { el.removeAttribute('aria-invalid'); el.form.parentElement.querySelector('.error-campo').hidden = true; },
    'contacto-cuenta': (el) => { el.removeAttribute('aria-invalid'); el.closest('.campo').querySelector('[data-cuenta]').textContent = `${el.value.length} de ${D.contacto.maximo}`; },
  });
})();

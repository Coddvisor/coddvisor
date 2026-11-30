/* Coddvisor Talento, prototipo: el estado y sus reglas.
   Todo vive en el navegador (localStorage). Nada se borra: un aviso se cierra,
   una postulación se retira o se cierra, un mensaje queda. El reloj es simulado
   para poder probar plazos: el modo de prueba lo adelanta.
   Las fechas son días enteros (días desde 1970), sin horas. */

(function () {
  'use strict';
  var D = window.TALENTO_DATOS;
  var CLAVE = 'coddvisor-talento-prototipo-v2'; // v2: verificación del negocio, lugar y opciones del aviso (28-nov-2026)
  var DIA_MS = 86400000;

  function hoyReal() { return Math.floor(Date.now() / DIA_MS); }

  // ---------- Datos de ejemplo ----------
  // Negocios y personas inventados para el prototipo. No representan a nadie.
  function sembrar() {
    var h = hoyReal();
    var e = {
      version: 1,
      hoy: h,
      siguiente: 100,
      // Oficios que la gente escribe cuando no encuentra el suyo: se cuentan personas y negocios distintos.
      sugerencias: {
        electricidad: { texto: 'Electricista', personas: ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9', 's10', 's11', 's12'], negocios: ['n1', 'n2', 'n3', 'n4'] },
        recepcion: { texto: 'Recepcionista', personas: ['s1', 's2', 's3', 's4', 's5', 's6'], negocios: ['n1', 'n2'] },
        'ayudante de costura': { texto: 'Ayudante de costura', personas: ['s1', 's2'], negocios: ['n1'] },
      },
      sesion: { papel: null, cuentaId: null },
      cuentas: [
        { id: 'c-post', metodo: 'google', nombre: 'Carlos Mendoza', contacto: 'carlos.ejemplo@gmail.com' },
        { id: 'c-emp', metodo: 'google', nombre: 'Rosa Huamán', contacto: 'rosa.ejemplo@gmail.com' },
      ],
      postulantes: [
        conExtra(persona('p-demo', 'c-post', 'Carlos Mendoza', 'Los Olivos', ['panaderia', 'almacen', 'ferreteria'], '1a3', ['Madrugadas', 'Mañanas', 'Puedo empezar ya'], '987654321', true, { nombre: 'CV-Carlos-Mendoza.pdf', kb: 120, datos: null, tipo: 'application/pdf', archivoId: 'demo-cv-p-demo' }, 'secundaria'),
          { habilidades: ['yape', 'vuelto', 'peso'], jornadaBusca: ['Tiempo completo'], distritosPosibles: ['Los Olivos', 'Comas', 'San Martín de Porres'], experiencias: [{ oficio: 'panaderia', negocio: 'Panadería', tiempo: '1a3' }],
            documentos: [{ id: 'd-demo1', clase: 'sanidad', nombre: 'Carne-de-sanidad.pdf', kb: 310, tipo: 'application/pdf', archivoId: 'demo-doc-1', vence: h + 20 }] }),
        persona('p-ana', null, 'Ana Torres', 'Comas', ['panaderia', 'tienda'], 'mas3', ['Madrugadas', 'Fines de semana'], '912345678', true, null, 'tecnico'),
        persona('p-jorge', null, 'Jorge Rojas', 'San Martín de Porres', ['panaderia', 'cocina'], 'menos1', ['Madrugadas', 'Noches'], '923456789', false, { nombre: 'Jorge_Rojas_CV.pdf', kb: 210, datos: null, tipo: 'application/pdf', archivoId: 'demo-cv-p-jorge' }, 'tecnico_curso'),
        persona('p-maria', null, 'María Flores', 'Los Olivos', ['panaderia'], 'ninguna', ['Mañanas', 'Puedo empezar ya'], '934567890', true, null, 'secundaria'),
        persona('p-kevin', null, 'Kevin Salazar', 'Independencia', ['panaderia', 'reparto'], '1a3', ['Madrugadas'], '945678901', false, null, 'secundaria'),
        persona('p-lucia', null, 'Lucía Paredes', 'Comas', ['tienda', 'caja', 'contabilidad'], '1a3', ['Fines de semana', 'Tardes'], '956789012', true, { nombre: 'Lucia-Paredes.pdf', kb: 95, datos: null, tipo: 'application/pdf', archivoId: 'demo-cv-p-lucia' }, 'univ_curso'),
        persona('p-diego', null, 'Diego Ramos', 'Los Olivos', ['panaderia', 'limpieza'], 'mas3', ['Madrugadas', 'Puedo empezar ya'], '967890123', true, null, 'secundaria'),
        persona('p-mila', null, 'Milagros Chávez', 'Ate', ['tienda', 'redes'], 'ninguna', ['Fines de semana'], '978901234', false, null, 'univ_curso'),
      ],
      // Cuatro negocios verificados con su RUC y dos sin RUC, ya revisados por el equipo.
      // Direcciones y RUC inventados.
      empresas: [
        empresa('e1', 'c-emp', 'Panadería Trigo Dorado', 'Panadería', 'Los Olivos', 'Av. Los Trigales 245', 'Frente al parque Las Flores', porRuc('20609182734', 'Rosa Huamán Quispe', 'Titular o dueño', 60), 'Panadería de barrio con veinte años en la zona. Hacemos pan, tortas y bocaditos.', { total: 38, respondidas: 36, dias: 2 }),
        empresa('e2', null, 'Ferretería El Tornillo Feliz', 'Ferretería', 'Comas', 'Av. Los Metales 1180', 'A media cuadra del mercado', porRuc('20608456121', 'Julio Paredes Soto', 'Gerente general', 90), 'Ferretería familiar: materiales, herramientas y consejo.', { total: 22, respondidas: 19, dias: 3 }),
        empresa('e3', null, 'Pollería La Brasa de Oro', 'Restaurante o pollería', 'San Juan de Lurigancho', 'Jr. Las Brasas 312', 'Paradero 8', porRevision('Martín Salas Vega', 20), 'Pollería con reparto en la zona.', { total: 6, respondidas: 2, dias: 8 }),
        empresa('e4', null, 'Minimarket Don Pancho', 'Bodega o minimarket', 'Santiago de Surco', 'Calle Los Olivares 456', 'Esquina con la avenida principal', porRuc('20607334197', 'Francisco Ríos León', 'Titular o dueño', 120), 'Minimarket abierto todos los días.', { total: 30, respondidas: 29, dias: 1 }),
        empresa('e5', null, 'Restaurante Sabores del Norte', 'Restaurante o pollería', 'Cercado de Lima', 'Jr. Los Algarrobos 789', 'Segundo piso', porRuc('20606225874', 'Elena Castro Díaz', 'Administrador', 45), 'Comida norteña para el almuerzo.', { total: 15, respondidas: 12, dias: 4 }),
        empresa('e6', null, 'Lavandería Burbujas', 'Lavandería', 'Miraflores', 'Calle Las Burbujas 150', 'Al lado de la farmacia', porRevision('Sofía Mendoza Ruiz', 8), 'Lavado y planchado al peso.', { total: 0, respondidas: 0, dias: 0 }),
      ],
      avisos: [],
      postulaciones: [],
      mensajes: [],
      opiniones: [],
      reportes: [],
      compras: [], // libro: lo que pagó cada negocio, nunca se borra
      suscripciones: [], // libro: cada plan pagado, con su desde y su hasta; nunca se borra
      alertas: [{ postulanteId: 'p-demo', oficio: 'panaderia', canal: 'whatsapp' }],
    };

    // Un aviso de ejemplo. Si no trae «opciones», tiene una sola con su tipo, horario, sueldo
    // y vacantes. El lugar sale del local del negocio.
    function av(id, empresaId, oficio, titulo, sueldo, jornada, distrito, vacantes, haceDias, extra) {
      var o = D.oficios.filter(function (x) { return x.clave === oficio; })[0];
      var neg = e.empresas.filter(function (x) { return x.id === empresaId; })[0];
      var a = {
        id: id, empresaId: empresaId, oficio: oficio, tipo: o.tipos[0], sinExperiencia: false, titulo: titulo,
        descripcion: o.descripcion, tareas: o.tareas.slice(), requisitos: o.requisitos.slice(),
        preguntas: o.preguntas.map(function (p) { return { texto: p.texto, buena: p.buena }; }),
        sueldo: sueldo, jornada: jornada, distrito: distrito, vacantes: vacantes, nocturno: false,
        lugar: { modalidad: 'presencial', direccion: neg.direccion, distrito: distrito, referencia: neg.referencia, ubicacion: neg.ubicacion || null },
        publicado: h - haceDias, vence: h - haceDias + D.parametros.duracionAvisoDias,
        estado: 'activo', historial: [{ fecha: h - haceDias, texto: 'Publicado', publicacion: true }],
      };
      if (extra) for (var k in extra) a[k] = extra[k];
      if (!a.opciones) a.opciones = [{ id: 'o1', tipo: a.tipo, jornada: a.jornada, sueldo: a.sueldo, vacantes: a.vacantes }];
      conPrimeraOpcion(a);
      e.avisos.push(a);
      return a;
    }
    function op1(id, tipo, jornada, sueldo, vacantes) { return { id: id, tipo: tipo, jornada: jornada, sueldo: sueldo, vacantes: vacantes }; }
    function porRuc(ruc, nombre, cargo, haceDias) {
      var p = D.padronDePrueba.filter(function (x) { return x.ruc === ruc; })[0];
      return { camino: 'ruc', estado: 'verificada', ruc: ruc, razon: p.razon, estadoSunat: p.estado, condicionSunat: p.condicion, nombre: nombre, cargo: cargo,
        correoConfirmado: true, enviada: h - haceDias, revisada: h - haceDias, como: ruc.slice(0, 2) === '10' ? 'titular' : 'padron', nota: null };
    }
    function porRevision(nombre, haceDias) {
      return { camino: 'sinRuc', estado: 'verificada', ruc: null, nombre: nombre, cargo: 'Titular o dueño',
        correoConfirmado: true, enviada: h - haceDias - 1, revisada: h - haceDias, nota: null };
    }
    av('a1', 'e1', 'panaderia', 'Ayudante de panadería (turno de madrugada)', { tipo: 'rango', min: 1250, max: 1450, periodo: 'mes' }, 'Tiempo completo', 'Los Olivos', 2, 4, { sinExperiencia: true,
      opciones: [op1('o1', 'oficio', 'Tiempo completo', { tipo: 'rango', min: 1250, max: 1450, periodo: 'mes' }, 2), op1('o2', 'oficio', 'Fines de semana', { tipo: 'fijo', min: 60, max: 60, periodo: 'dia' }, 1)] });
    av('a2', 'e1', 'tienda', 'Atención en tienda los fines de semana', { tipo: 'fijo', min: 70, max: 70, periodo: 'dia' }, 'Fines de semana', 'Los Olivos', 1, 33, { vence: h - 3, sinExperiencia: true });
    av('a3', 'e2', 'ferreteria', 'Ayudante de ferretería', { tipo: 'fijo', min: 1300, max: 1300, periodo: 'mes' }, 'Tiempo completo', 'Comas', 1, 6);
    av('a4', 'e3', 'reparto', 'Reparto en moto para pollería', { tipo: 'rango', min: 50, max: 70, periodo: 'dia' }, 'Por turnos', 'San Juan de Lurigancho', 3, 2);
    av('a5', 'e3', 'mesas', 'Atención en mesas, turno noche', { tipo: 'fijo', min: 1700, max: 1700, periodo: 'mes' }, 'Por turnos', 'San Juan de Lurigancho', 1, 9, { nocturno: true });
    av('a6', 'e4', 'caja', 'Caja en minimarket, medio tiempo', { tipo: 'fijo', min: 750, max: 750, periodo: 'mes' }, 'Medio tiempo', 'Santiago de Surco', 1, 1);
    av('a7', 'e5', 'cocina', 'Ayudante de cocina para el almuerzo', { tipo: 'rango', min: 1300, max: 1500, periodo: 'mes' }, 'Tiempo completo', 'Cercado de Lima', 1, 12);
    av('a8', 'e6', 'limpieza', 'Limpieza y planchado por horas', { tipo: 'fijo', min: 10, max: 10, periodo: 'hora' }, 'Por horas', 'Miraflores', 2, 3, { sinExperiencia: true });
    av('a10', 'e2', 'contabilidad', 'Técnico en contabilidad', { tipo: 'rango', min: 1500, max: 1800, periodo: 'mes' }, 'Tiempo completo', 'Comas', 1, 5, {
      opciones: [op1('o1', 'tecnico', 'Tiempo completo', { tipo: 'rango', min: 1500, max: 1800, periodo: 'mes' }, 1), op1('o2', 'tecnico', 'Por horas', { tipo: 'fijo', min: 12, max: 12, periodo: 'hora' }, 1),
        op1('o3', 'practicas_pro', 'Tiempo completo', { tipo: 'fijo', min: 1230, max: 1230, periodo: 'mes' }, 1)] });
    av('a11', 'e4', 'contabilidad', 'Prácticas de contabilidad para estudiantes', { tipo: 'fijo', min: 1230, max: 1230, periodo: 'mes' }, 'Hasta 6 horas al día', 'Santiago de Surco', 1, 2, { tipo: 'practicas_pre', sinExperiencia: true });
    av('a12', 'e5', 'administracion', 'Administración del restaurante', { tipo: 'rango', min: 2500, max: 3000, periodo: 'mes' }, 'Tiempo completo', 'Cercado de Lima', 1, 7, { tipo: 'profesional' });
    av('a9', 'e4', 'almacen', 'Almacén para la campaña de fiestas', { tipo: 'fijo', min: 1400, max: 1400, periodo: 'mes' }, 'Tiempo completo', 'Santiago de Surco', 1, 45,
      { estado: 'cerrado', vence: h - 15, historial: [{ fecha: h - 45, texto: 'Publicado', publicacion: true }, { fecha: h - 25, texto: 'Cerrado: puesto cubierto' }] });

    function po(id, avisoId, postulanteId, haceDias, etapa, vistaHace, respuestas, mensaje, extra) {
      var p = {
        id: id, avisoId: avisoId, postulanteId: postulanteId, fecha: h - haceDias,
        respuestas: respuestas, mensaje: mensaje || '', etapa: etapa,
        vista: vistaHace === null ? null : h - vistaHace,
        movida: h - (vistaHace === null ? haceDias : vistaHace),
        historial: [{ fecha: h - haceDias, etapa: 'nueva' }], nota: { asistio: null }, opinada: false,
        cv: null, opcionId: 'o1',
      };
      if (etapa !== 'nueva') p.historial.push({ fecha: p.movida, etapa: etapa });
      if (extra) for (var k in extra) p[k] = extra[k];
      e.postulaciones.push(p);
      return p;
    }
    // El tablero de la panadería de ejemplo: postulantes en cada columna.
    po('q1', 'a1', 'p-demo', 3, 'interesa', 2, ['si', 'si'], 'Trabajé dos años en una panadería en Comas. Vivo cerca.');
    po('q2', 'a1', 'p-ana', 4, 'entrevista', 1, ['si', 'si'], 'Tengo experiencia en panadería y pastelería.');
    po('q3', 'a1', 'p-jorge', 3, 'nueva', null, ['si', 'no'], '');
    po('q4', 'a1', 'p-maria', 2, 'nueva', null, ['si', 'no'], 'No tengo experiencia pero aprendo rápido.', { opcionId: 'o2' });
    po('q5', 'a1', 'p-kevin', 1, 'nueva', null, ['no', 'si'], '', { opcionId: 'o2' });
    po('q6', 'a1', 'p-diego', 1, 'nueva', null, ['si', 'si'], 'Puedo empezar mañana mismo.');
    po('q7', 'a1', 'p-mila', 4, 'descartado', 3, ['no', 'no'], '');
    po('q8', 'a2', 'p-lucia', 20, 'nueva', 19, ['si', 'si'], '');
    // Las postulaciones de Carlos en otros negocios.
    po('q9', 'a3', 'p-demo', 2, 'nueva', 1, ['si'], '');
    po('q10', 'a7', 'p-demo', 8, 'descartado', 5, ['no', 'no'], '');
    po('q11', 'a9', 'p-demo', 40, 'contratado', 30, ['si'], '');

    function msj(postulacionId, de, haceDias, texto) {
      e.mensajes.push({ id: 'm' + (e.mensajes.length + 1), postulacionId: postulacionId, de: de, fecha: h - haceDias, texto: texto, alerta: tieneFrase(texto, D.frasesDeEstafa) });
    }
    msj('q1', 'sistema', 2, plantilla(D.mensajes.meInteresa, 'Ayudante de panadería (turno de madrugada)', 'Panadería Trigo Dorado'));
    msj('q1', 'empresa', 2, 'Hola Carlos, gracias por postular. ¿Podría venir a conocernos esta semana?');
    msj('q1', 'postulante', 1, 'Claro que sí. ¿El jueves en la mañana le parece bien?');
    msj('q2', 'sistema', 1, 'Entrevista: martes a las 10:00 a. m. en el local de Los Olivos.');
    msj('q7', 'sistema', 3, plantilla(D.mensajes.noEstaVez, 'Ayudante de panadería (turno de madrugada)', 'Panadería Trigo Dorado'));
    msj('q10', 'sistema', 5, plantilla(D.mensajes.noEstaVez, 'Ayudante de cocina para el almuerzo', 'Restaurante Sabores del Norte'));
    msj('q11', 'sistema', 30, plantilla(D.mensajes.contratado, 'Almacén para la campaña de fiestas', 'Minimarket Don Pancho'));

    // Opiniones ya hechas por personas que postularon o trabajaron.
    function op(empresaId, n, r) {
      for (var i = 0; i < n; i++) e.opiniones.push({ id: 'o' + empresaId + i, empresaId: empresaId, postulacionId: null, fecha: h - 10 - i, respuestas: r(i) });
    }
    op('e1', 6, function (i) { return { coincidia: i === 5 ? 'En parte' : 'Sí', sueldo: 'Sí', respeto: 'Sí', pago: i < 3 ? 'Sí' : null }; });
    op('e2', 4, function (i) { return { coincidia: 'Sí', sueldo: i === 0 ? 'No llegué a saberlo' : 'Sí', respeto: 'Sí', pago: i < 2 ? 'Sí' : null }; });
    op('e4', 5, function (i) { return { coincidia: 'Sí', sueldo: 'Sí', respeto: i === 4 ? 'No' : 'Sí', pago: i < 3 ? (i === 2 ? 'A veces' : 'Sí') : null }; });
    op('e5', 3, function (i) { return { coincidia: i === 0 ? 'No' : 'Sí', sueldo: 'Sí', respeto: 'Sí', pago: null }; });
    op('e3', 1, function () { return { coincidia: 'No', sueldo: 'No', respeto: 'Sí', pago: null }; });

    return e;
  }

  function conExtra(p, extra) { for (var k in extra) p[k] = extra[k]; return p; }
  function persona(id, cuentaId, nombre, distrito, oficios, experiencia, disponibilidad, celular, whatsapp, cv, estudios) {
    return { id: id, cuentaId: cuentaId, nombre: nombre, distrito: distrito, oficios: oficios, experiencia: experiencia, disponibilidad: disponibilidad, celular: celular, whatsapp: whatsapp, cv: cv, estudios: estudios, consentimiento: hoyReal() - 30 };
  }
  function empresa(id, cuentaId, nombre, rubro, distrito, direccion, referencia, verificacion, descripcion, historico) {
    return { id: id, cuentaId: cuentaId, nombre: nombre, rubro: rubro, distrito: distrito, direccion: direccion, referencia: referencia, verificacion: verificacion, descripcion: descripcion, historico: historico,
      // Punto de ejemplo: solo la panadería de Rosa lo tiene marcado.
      ubicacion: id === 'e1' ? { lat: -11.9703, lng: -77.0702, precision: 12 } : null };
  }
  // El aviso guarda arriba los datos de su primera opción: así lo leen las piezas que
  // muestran un solo sueldo (la tarjeta de ejemplo de la portada, el aviso por WhatsApp).
  function conPrimeraOpcion(a) {
    var o = a.opciones[0];
    a.tipo = o.tipo; a.jornada = o.jornada; a.sueldo = o.sueldo;
    a.vacantes = a.opciones.reduce(function (t, x) { return t + (Number(x.vacantes) || 0); }, 0);
    a.distrito = a.lugar.distrito;
    return a;
  }

  // ---------- Ayudas puras ----------
  function plantilla(texto, puesto, nombreEmpresa) {
    return texto.split('{puesto}').join(puesto).split('{empresa}').join(nombreEmpresa);
  }
  function normalizar(t) {
    return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  }
  function tieneFrase(texto, lista) {
    var t = normalizar(texto);
    var halladas = [];
    for (var i = 0; i < lista.length; i++) if (t.indexOf(normalizar(lista[i])) !== -1) halladas.push(lista[i].trim());
    return halladas.length ? halladas : null;
  }
  // La forma del RUC: once dígitos, empieza en 10, 15, 17 o 20, y su dígito verificador cuadra.
  function rucConFormaValida(ruc) {
    var r = String(ruc || '').replace(/\D/g, '');
    if (r.length !== D.pais.digitosRuc) return false;
    if (['10', '15', '17', '20'].indexOf(r.slice(0, 2)) === -1) return false;
    var suma = 0;
    for (var i = 0; i < D.pais.factoresRuc.length; i++) suma += Number(r[i]) * D.pais.factoresRuc[i];
    var dv = 11 - (suma % 11);
    if (dv === 10) dv = 0;
    if (dv === 11) dv = 1;
    return dv === Number(r[10]);
  }

  // ---------- La verificación del negocio ----------
  function verificada(e) { return !!(e && e.verificacion && e.verificacion.estado === 'verificada'); }
  function conRuc(e) { return verificada(e) && e.verificacion.camino === 'ruc'; }
  function enRevision(e) { return !!(e && e.verificacion && e.verificacion.estado === 'en_revision'); }
  // Lo que diría SUNAT de un RUC. En el prototipo, del padrón de prueba; un RUC con forma
  // válida que no está en él se toma como activo y habido.
  function consultarRuc(ruc) {
    var r = String(ruc || '').replace(/\D/g, '');
    if (!rucConFormaValida(r)) return null;
    var p = D.padronDePrueba.filter(function (x) { return x.ruc === r; })[0];
    if (p) return { ruc: r, razon: p.razon, estado: p.estado, condicion: p.condicion, enPadron: true };
    return { ruc: r, razon: null, estado: D.verificacion.estadoQuePublica, condicion: D.verificacion.condicionQuePublica, enPadron: false };
  }
  // El RUC 10 es de una persona: empieza con «10». Su razón social en el padrón es su nombre.
  function esRucDePersona(ruc) { return String(ruc).slice(0, 2) === '10'; }
  function palabrasDeNombre(t) {
    return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z ]/g, ' ').split(' ').filter(function (w) { return w.length > 2; });
  }
  // El nombre escrito tiene que estar dentro de la razón social, en cualquier orden y sin tildes.
  function nombreCoincide(escrito, razon) {
    var w = palabrasDeNombre(escrito), r = palabrasDeNombre(razon);
    return w.length >= 2 && w.every(function (x) { return r.indexOf(x) !== -1; });
  }
  // Coteja el RUC con quien publica. Dice si se verifica al momento, si el nombre no
  // coincide con el titular de un RUC de persona, o si no se puede publicar con ese RUC.
  function cotejarRuc(ruc, nombre) {
    var c = consultarRuc(ruc);
    if (!c) return { resultado: 'invalido' };
    if (c.estado !== D.verificacion.estadoQuePublica || c.condicion !== D.verificacion.condicionQuePublica) return { resultado: 'no_publica', consulta: c };
    // RUC de persona: el nombre de quien publica tiene que ser el del titular, que sale del padrón.
    if (esRucDePersona(c.ruc)) return nombreCoincide(nombre, c.razon) ? { resultado: 'verificada', consulta: c, como: 'titular' } : { resultado: 'nombre_distinto', consulta: c };
    // RUC de empresa: se comprueba que esté activo y habido. No hay fuente gratuita de representantes.
    return { resultado: 'verificada', consulta: c, como: 'padron' };
  }

  // ---------- Las opciones de un aviso y el mínimo legal ----------
  function opcionesDe(a) {
    return a.opciones && a.opciones.length ? a.opciones : [{ id: 'o1', tipo: a.tipo, jornada: a.jornada, sueldo: a.sueldo, vacantes: a.vacantes }];
  }
  function opcionDe(a, id) { var l = opcionesDe(a); return l.filter(function (o) { return o.id === id; })[0] || l[0]; }
  // El pago más bajo que permite la ley para un tipo de puesto, un horario y un periodo.
  // Devuelve null cuando no se puede comparar (un sueldo al mes por horas sueltas).
  // En prácticas, la subvención mínima es el sueldo mínimo en la jornada máxima de esa
  // modalidad y proporcional si son menos horas.
  function minimoLegal(tipoClave, jornada, periodo, nocturno) {
    var M = D.sueldoMinimo;
    var tp = D.tiposDePuesto.filter(function (t) { return t.clave === tipoClave; })[0] || D.tiposDePuesto[0];
    var j = D.horasPorJornada[jornada];
    if (!j) return null;
    var horasBase = tp.practicas ? D.horasPorJornada[tp.jornadas[0]].horas : M.horasDelDia;
    var mensual = M.mensual * (nocturno && !tp.practicas ? 1 + M.recargoNocturno : 1);
    var porHora = mensual / M.diasDelMes / horasBase;
    if (periodo === 'hora') return porHora;
    if (!j.horas) return null;
    if (periodo === 'dia') return porHora * j.horas;
    if (periodo === 'mes') return j.porMes ? mensual * Math.min(j.horas, horasBase) / horasBase : null;
    return null;
  }

  // ---------- Guardar y leer ----------
  var estado = null;
  var anterior = null; // para «Deshacer»: la foto de antes del último cambio

  function leer() {
    try {
      var t = localStorage.getItem(CLAVE);
      if (t) { estado = JSON.parse(t); return; }
    } catch (err) { /* sin almacenamiento: se trabaja en memoria */ }
    estado = sembrar();
    guardar();
  }
  function guardar() {
    try { localStorage.setItem(CLAVE, JSON.stringify(estado)); return true; }
    catch (err) { return false; }
  }
  function cambiar(fn) {
    anterior = JSON.stringify(estado);
    fn(estado);
    aplicarReglas();
    return guardar();
  }
  function deshacer() {
    if (!anterior) return false;
    estado = JSON.parse(anterior);
    anterior = null;
    guardar();
    return true;
  }
  function reiniciar() {
    estado = sembrar();
    anterior = null;
    guardar();
  }
  function nuevoId(prefijo) { estado.siguiente += 1; return prefijo + estado.siguiente; }

  // ---------- Las reglas que corren solas ----------
  // 1. El aviso vence a los N días. Sus postulaciones abiertas se cierran con mensaje.
  // 2. La postulación nueva que nadie movió en el plazo se cierra con un mensaje amable.
  function aplicarReglas() {
    var h = estado.hoy;
    estado.avisos.forEach(function (a) {
      if (a.estado === 'activo' && a.vence <= h) {
        a.estado = 'vencido';
        a.historial.push({ fecha: a.vence, texto: 'Venció' });
      }
    });
    estado.postulaciones.forEach(function (p) {
      if (p.etapa !== 'nueva') return;
      var a = aviso(p.avisoId);
      if (a.estado === 'cerrado') {
        moverEtapa(p, 'cerrada', plantilla(D.mensajes.avisoCerrado, a.titulo, empresa_(a.empresaId).nombre));
      } else if (h - p.fecha >= D.parametros.plazoRespuestaDias) {
        moverEtapa(p, 'sin_respuesta', D.mensajes.sinRespuesta);
      }
    });
  }
  function moverEtapa(p, etapa, textoSistema) {
    p.etapa = etapa;
    p.movida = estado.hoy;
    p.historial.push({ fecha: estado.hoy, etapa: etapa });
    if (textoSistema) agregarMensaje(p.id, 'sistema', textoSistema);
  }
  function agregarMensaje(postulacionId, de, texto) {
    var m = { id: nuevoId('m'), postulacionId: postulacionId, de: de, fecha: estado.hoy, texto: texto, alerta: de === 'sistema' ? null : tieneFrase(texto, D.frasesDeEstafa) };
    estado.mensajes.push(m);
    return m;
  }

  // ---------- Consultas ----------
  function aviso(id) { return estado.avisos.filter(function (a) { return a.id === id; })[0]; }
  function empresa_(id) { return estado.empresas.filter(function (x) { return x.id === id; })[0]; }
  function postulante(id) { return estado.postulantes.filter(function (x) { return x.id === id; })[0]; }
  function postulacion(id) { return estado.postulaciones.filter(function (x) { return x.id === id; })[0]; }
  function cuenta(id) { return estado.cuentas.filter(function (x) { return x.id === id; })[0]; }
  function postulanteDeCuenta(cuentaId) { return estado.postulantes.filter(function (x) { return x.cuentaId === cuentaId; })[0]; }
  function empresaDeCuenta(cuentaId) { return estado.empresas.filter(function (x) { return x.cuentaId === cuentaId; })[0]; }
  function mensajesDe(postulacionId) { return estado.mensajes.filter(function (m) { return m.postulacionId === postulacionId; }); }
  function postulacionesDeAviso(avisoId) { return estado.postulaciones.filter(function (p) { return p.avisoId === avisoId; }); }

  // Cómo responde una empresa: lo de antes del prototipo más lo de aquí.
  // Responder es mover la postulación (me interesa, entrevista, contratar o no esta vez)
  // o cerrar el aviso, que le manda a cada postulante su mensaje. Lo que se cerró
  // solo por el plazo cuenta como sin respuesta.
  function cifraDeRespuesta(empresaId) {
    var e = empresa_(empresaId);
    var total = e.historico.total, respondidas = e.historico.respondidas, dias = e.historico.dias * e.historico.respondidas;
    estado.postulaciones.forEach(function (p) {
      var a = aviso(p.avisoId);
      if (a.empresaId !== empresaId || p.etapa === 'retirada') return;
      var respondida = ['interesa', 'entrevista', 'contratado', 'descartado', 'cerrada'].indexOf(p.etapa) !== -1;
      if (!respondida && p.etapa === 'nueva') return; // todavía dentro del plazo: no cuenta
      total += 1;
      if (respondida) { respondidas += 1; dias += Math.max(0, (p.historial[1] ? p.historial[1].fecha : p.movida) - p.fecha); }
    });
    if (total < D.parametros.minimoPostulacionesParaCifra) return null;
    return { porcentaje: Math.round((respondidas / total) * 100), dias: respondidas ? Math.max(1, Math.round(dias / respondidas)) : null, total: total };
  }
  function resumenDeOpiniones(empresaId) {
    var lista = estado.opiniones.filter(function (o) { return o.empresaId === empresaId; });
    var resultado = { total: lista.length, suficientes: lista.length >= D.parametros.minimoOpinionesParaMostrar, lineas: [] };
    if (!resultado.suficientes) return resultado;
    D.preguntasDeOpinion.forEach(function (pr) {
      var conRespuesta = lista.filter(function (o) { return o.respuestas[pr.clave] && o.respuestas[pr.clave] !== 'No llegué a saberlo'; });
      if (conRespuesta.length < D.parametros.minimoOpinionesParaMostrar) return;
      var positivas = conRespuesta.filter(function (o) { return o.respuestas[pr.clave] === pr.positiva; }).length;
      resultado.lineas.push({ positivas: positivas, de: conRespuesta.length, texto: pr.resumen });
    });
    return resultado;
  }
  // El cupo del mes: cuántas publicaciones (publicar o renovar) usó el negocio en el
  // mes de hoy, según su plan. Las publicaciones vuelven el día 1. Cerrar un aviso no
  // devuelve la publicación: así no se gana cupo cerrando y volviendo a publicar.
  function mesDe(dia) { var d = new Date(dia * DIA_MS); return d.getUTCFullYear() * 12 + d.getUTCMonth(); }
  function primerDiaDelMesSiguiente(dia) {
    var d = new Date(dia * DIA_MS);
    return Math.floor(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1) / DIA_MS);
  }
  // El ciclo vigente del negocio. Un plan pagado dura 30 días desde que se paga; si sube de
  // plan a mitad de camino, la mejora se anota con el mismo «hasta» y el ciclo sigue siendo
  // el mismo (las publicaciones usadas siguen contando). Sin plan pagado vigente, el ciclo es
  // el mes calendario del plan gratis.
  function cicloActual(empresaId) {
    var h = estado.hoy;
    var vigentes = estado.suscripciones.filter(function (x) { return x.empresaId === empresaId && x.desde <= h && h < x.hasta; })
      .sort(function (x, y) { return y.desde - x.desde || estado.suscripciones.indexOf(y) - estado.suscripciones.indexOf(x); });
    if (vigentes.length) {
      var v = vigentes[0];
      return { id: 'pago-' + v.hasta, pagado: true, plan: planPorClave(v.plan), desde: v.desde, hasta: v.hasta, vuelven: v.hasta };
    }
    return { id: 'mes-' + mesDe(h), pagado: false, plan: planPorClave(D.parametros.planInicial), desde: null, hasta: null, vuelven: primerDiaDelMesSiguiente(h) };
  }
  // Un plan pagado que ya está comprado para después del vigente (renovó antes de que venza).
  function suscripcionSiguiente(empresaId) {
    var h = estado.hoy;
    return estado.suscripciones.filter(function (x) { return x.empresaId === empresaId && x.desde > h; }).sort(function (x, y) { return x.desde - y.desde; })[0] || null;
  }
  function planPorClave(clave) { return D.planes.filter(function (p) { return p.clave === clave; })[0]; }
  function cicloDe(x) { return x.ciclo || ('mes-' + mesDe(x.fecha)); }
  function cupoDelMes(empresaId) {
    var ciclo = cicloActual(empresaId);
    var usadas = 0;
    estado.avisos.forEach(function (a) {
      if (a.empresaId !== empresaId) return;
      a.historial.forEach(function (x) { if (x.publicacion && !x.pagada && cicloDe(x) === ciclo.id) usadas += 1; });
    });
    var total = ciclo.plan.publicacionesPorMes;
    return { plan: ciclo.plan, ciclo: ciclo, usadas: usadas, total: total, quedan: Math.max(0, total - usadas), vuelven: ciclo.vuelven };
  }
  function avisosActivosDe(empresaId) {
    return estado.avisos.filter(function (a) { return a.empresaId === empresaId && a.estado === 'activo'; });
  }

  window.TalentoAlmacen = {
    leer: leer, guardar: guardar, cambiar: cambiar, deshacer: deshacer, reiniciar: reiniciar,
    get estado() { return estado; }, nuevoId: nuevoId, aplicarReglas: aplicarReglas,
    moverEtapa: moverEtapa, agregarMensaje: agregarMensaje,
    aviso: aviso, empresa: empresa_, postulante: postulante, postulacion: postulacion, cuenta: cuenta,
    postulanteDeCuenta: postulanteDeCuenta, empresaDeCuenta: empresaDeCuenta, mensajesDe: mensajesDe,
    postulacionesDeAviso: postulacionesDeAviso, cifraDeRespuesta: cifraDeRespuesta,
    resumenDeOpiniones: resumenDeOpiniones, avisosActivosDe: avisosActivosDe, cupoDelMes: cupoDelMes,
    cicloActual: cicloActual, suscripcionSiguiente: suscripcionSiguiente, planPorClave: planPorClave,
    plantilla: plantilla, tieneFrase: tieneFrase, rucConFormaValida: rucConFormaValida, normalizar: normalizar,
    verificada: verificada, conRuc: conRuc, enRevision: enRevision, consultarRuc: consultarRuc, cotejarRuc: cotejarRuc, esRucDePersona: esRucDePersona,
    opcionesDe: opcionesDe, opcionDe: opcionDe, minimoLegal: minimoLegal, conPrimeraOpcion: conPrimeraOpcion,
  };
})();

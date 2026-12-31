/* Coddvisor Talento, prototipo: el estado y sus reglas.
   Todo vive en el navegador (localStorage). Nada se borra: un aviso se cierra,
   una postulación se retira o se cierra, un mensaje queda. El reloj es simulado
   para poder probar plazos: el modo de prueba lo adelanta.
   Las fechas son días enteros (días desde 1970), sin horas. */

(function () {
  'use strict';
  var D = window.TALENTO_DATOS;
  var CLAVE = 'coddvisor-talento-prototipo-v15'; // v15: la Ficha RUC vuelve a ser opcional, sin plazo ni avisos pausados (11-dic-2026). v14: el panel del equipo de Coddvisor, la Ficha RUC que espera su revisión y lo que leyó el equipo (10-dic-2026). v13: la Ficha RUC es obligatoria, con un mes de plazo; al vencer, los avisos se pausan (10-dic-2026). v12: las pruebas que suben de nivel: Ficha RUC, firma con DNI electrónico y señales sin RUC (10-dic-2026). v11: primer día y semana, Entrega 1: lo acordado, la víspera, la mañana y la llegada (6-dic-2026). v10: Su próximo paso, la libreta del negocio, ¿Qué busca hoy?, primer día y Mi camino (6-dic-2026). v9: las palabras del 6-dic-2026: todo «no» lleva motivo y paso, «Llegué y no me recibieron», la asistencia con espejo y el periodo de prueba. v8: postular con criterio, los tres toques, la cita, los sellos y Mi gente (5-dic-2026). v7: el celular se confirma por WhatsApp, sin entrar por correo ni cotejar el nombre de un RUC 10 (1-dic-2026). v6: planes con derechos, pagos con estados y datos más grandes (1-dic-2026). v5: la campana de avisos, por la página y por correo (30-nov-2026). v4: valoración de quien trabajó con un negocio (30-nov-2026). v3: mapa con zona aproximada, tipo de local y cargos (30-nov-2026). v2: verificación del negocio, lugar y opciones del aviso (28-nov-2026)
  var DIA_MS = 86400000;
  var PS = D.proximoPaso.primeraSemana; // primer día y semana (6-dic-2026)

  function hoyReal() { return Math.floor(Date.now() / DIA_MS); }

  // ---------- Datos de ejemplo ----------
  // Negocios y personas inventados para el prototipo. No representan a nadie.
  function sembrar() {
    var h = hoyReal();
    var e = {
      version: 1,
      hoy: h,
      siguiente: 100,
      // La cola de sugerencias: rubros, cargos y oficios que se escribieron y no están en la lista.
      // Una sola cola para los negocios y para las personas que buscan trabajo.
      invitaciones: [],
      sugerencias: [
        { id: 's1', tipo: 'oficio', clave: 'tapiceria', textos: ['Tapicería'], empresas: ['n1', 'n2', 'n3', 'n4'], personas: ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8', 'p9', 'p10', 'p11', 'p12'], descartada: false },
        { id: 's2', tipo: 'oficio', clave: 'paseo mascotas', textos: ['Paseo de mascotas'], empresas: ['n1', 'n2'], personas: ['p1', 'p2', 'p3', 'p4', 'p5', 'p6'], descartada: false },
      ],
      sesion: { papel: null, cuentaId: null },
      cuentas: [
        { id: 'c-post', metodo: 'google', nombre: 'Carlos Mendoza', contacto: 'carlos.ejemplo@gmail.com' },
        { id: 'c-emp', metodo: 'google', nombre: 'Rosa Huamán', contacto: 'rosa.ejemplo@gmail.com' },
        { id: 'c-emp2', metodo: 'google', nombre: 'Julio Paredes', contacto: 'julio.ejemplo@gmail.com' },
        { id: 'c-emp3', metodo: 'google', nombre: 'Martín Salas', contacto: 'martin.ejemplo@gmail.com' },
        { id: 'c-emp4', metodo: 'google', nombre: 'Francisco Ríos', contacto: 'francisco.ejemplo@gmail.com' },
        { id: 'c-emp5', metodo: 'google', nombre: 'Elena Castro', contacto: 'elena.ejemplo@gmail.com' },
      ],
      postulantes: [
        conExtra(persona('p-demo', 'c-post', 'Carlos Mendoza', 'Los Olivos', ['panaderia', 'almacen', 'ferreteria'], '1a3', ['Madrugadas', 'Mañanas', 'Puedo empezar ya'], '987654321', true, { nombre: 'CV-Carlos-Mendoza.pdf', kb: 120, datos: null, tipo: 'application/pdf', archivoId: 'demo-cv-p-demo' }, 'secundaria'),
          { habilidades: ['yape', 'vuelto', 'peso'], jornadaBusca: ['Tiempo completo'], distritosPosibles: ['Los Olivos', 'Comas', 'San Martín de Porres'], experiencias: [{ oficio: 'panaderia', negocio: 'Panadería', tiempo: '1a3' }],
            documentos: [{ id: 'd-demo1', clase: 'sanidad', nombre: 'Carne-de-sanidad.pdf', kb: 310, tipo: 'application/pdf', archivoId: 'demo-doc-1', vence: h + 20 }],
            // Su sueldo anterior, solo para comparar con cada aviso: lo ve solo él y dio su permiso (Ley 29733).
            sueldoAnterior: 1130, permisoSueldoAnterior: { dado: h - 30, para: 'comparar' } }),
        persona('p-bruno', null, 'Bruno Silva', 'Los Olivos', ['tienda'], '1a3', ['Fines de semana'], '911223344', true, null, 'secundaria'),
        persona('p-sara', null, 'Sara Quispe', 'Comas', ['panaderia'], 'mas3', ['Madrugadas'], '922334455', true, null, 'secundaria'),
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
        empresa('e2', null, 'Ferretería El Tornillo Feliz', 'Ferretería', 'Comas', 'Av. Los Metales 1180', 'A media cuadra del mercado', porRuc('20608456121', 'Julio Paredes Soto', 'Gerente general', 90, { ficha: 80, firma: 80 }), 'Ferretería familiar: materiales, herramientas y consejo.', { total: 22, respondidas: 19, dias: 3 }),
        empresa('e3', null, 'Pollería La Brasa de Oro', 'Restaurante o pollería', 'San Juan de Lurigancho', 'Jr. Las Brasas 312', 'Paradero 8', porRevision('Martín Salas Vega', 20), 'Pollería con reparto en la zona.', { total: 6, respondidas: 2, dias: 8 }),
        empresa('e4', null, 'Minimarket Don Pancho', 'Bodega o minimarket', 'Santiago de Surco', 'Calle Los Olivares 456', 'Esquina con la avenida principal', porRuc('20607334197', 'Francisco Ríos León', 'Titular o dueño', 120, { ficha: 110 }), 'Minimarket abierto todos los días.', { total: 30, respondidas: 29, dias: 1 }),
        empresa('e5', null, 'Restaurante Sabores del Norte', 'Restaurante o pollería', 'Cercado de Lima', 'Jr. Los Algarrobos 789', 'Segundo piso', porRuc('20606225874', 'Elena Castro Díaz', 'Administrador', 45, { porRevisar: 0 }), 'Comida norteña para el almuerzo.', { total: 15, respondidas: 12, dias: 4 }),
        empresa('e6', null, 'Lavandería Burbujas', 'Lavandería', 'Miraflores', 'Calle Las Burbujas 150', 'Al lado de la farmacia', porRevision('Sofía Mendoza Ruiz', 8), 'Lavado y planchado al peso.', { total: 0, respondidas: 0, dias: 0 }),
      ],
      avisos: [],
      postulaciones: [],
      mensajes: [],
      opiniones: [],
      valoraciones: [],
      reportes: [],
      pagos: [],   // libro: cada intento de pago de cada negocio (pagado, pendiente o fallido); nunca se borra
      equipo: [],  // las personas que un negocio invitó a revisar postulantes; quitar archiva, no borra
      correlativos: { boleta: 0, factura: 0 }, // el número del último comprobante de ejemplo de cada serie
      suscripciones: [], // libro: cada plan pagado, con su desde y su hasta; nunca se borra
      alertas: [{ postulanteId: 'p-demo', oficio: 'panaderia', canal: 'pagina' }],
      // Desde cuándo la Ficha RUC es obligatoria. Quien ya estaba verificado cuenta su plazo desde aquí. En el
      // prototipo, unos días antes de hoy, para ver el plazo corriendo; en el sistema real, la fecha de la regla.
      fichaRucObligatoriaDesde: h - 5,
      // Lo que leyó y decidió el equipo de Coddvisor en su panel: un libro, solo se anexa.
      lecturasDelEquipo: [
        { quien: 'diego', fecha: h - 1, que: 'Leyó el primer aviso de Ferretería El Tornillo Feliz' },
        { quien: 'lucia', fecha: h - 2, que: 'Revisó la verificación de Lavandería Burbujas' },
      ],
      leidos: {},   // por cuenta: las claves de los avisos que ya abrió
      canales: {},  // por cuenta: si quiere el correo y a qué dirección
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
        lugar: { modalidad: 'presencial', direccion: neg.direccion, distrito: distrito, referencia: neg.referencia },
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
    // Cada negocio de ejemplo confirmó un celular inventado por WhatsApp. El contador vive en la
    // función porque los negocios se arman antes de que se lea cualquier «var» de aquí abajo.
    function celularDeEjemplo() { celularDeEjemplo.n = (celularDeEjemplo.n || 0) + 1; return '9870000' + ('0' + celularDeEjemplo.n).slice(-2); }
    // «pruebas»: las que suben de nivel, con los días desde que llegaron. Nunca guardan el DNI ni el PDF.
    function porRuc(ruc, nombre, cargo, haceDias, pruebas) {
      var p = D.padronDePrueba.filter(function (x) { return x.ruc === ruc; })[0];
      var v = { camino: 'ruc', estado: 'verificada', ruc: ruc, razon: p.razon, estadoSunat: p.estado, condicionSunat: p.condicion, nombre: nombre, cargo: cargo,
        celular: celularDeEjemplo(), celularConfirmado: true, celularPor: 'whatsapp', enviada: h - haceDias, revisada: h - haceDias, como: 'padron', nota: null };
      if (pruebas && pruebas.ficha != null) v.fichaRuc = { recibida: h - pruebas.ficha };
      if (pruebas && pruebas.firma != null) v.firmaDnie = { fecha: h - pruebas.firma, como: 'representante' };
      // Sabores del Norte envió hoy su Ficha reenviada desde otro correo: espera al equipo de Coddvisor.
      if (pruebas && pruebas.porRevisar != null) v.fichaPorRevisar = { llego: h - pruebas.porRevisar };
      return v;
    }
    // Sin RUC, el equipo aprobó con dos señales: un pago desde la billetera del dueño y una llamada.
    function porRevision(nombre, haceDias) {
      return { camino: 'sinRuc', estado: 'verificada', ruc: null, nombre: nombre, cargo: 'Titular o dueño',
        celular: celularDeEjemplo(), celularConfirmado: true, celularPor: 'whatsapp', enviada: h - haceDias - 1, revisada: h - haceDias, nota: null,
        senales: { pago: h - haceDias - 1, llamada: h - haceDias } };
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
      { estado: 'cerrado', cerradoEl: h - 25, vence: h - 15, historial: [{ fecha: h - 45, texto: 'Publicado', publicacion: true }, { fecha: h - 25, texto: 'Cerrado: puesto cubierto' }] });
    // Los avisos que se corrigen, se cerraron o volvieron (RF-TAL-23). a24: Rosa lo cerró hace 3 días para corregirlo y
    // tiene hasta corregirHasta para publicarlo sin gastar. a25: el minimarket lo cerró porque ya encontró a alguien.
    // a26: venció hace 3 días y la ferretería lo publicó otra vez ayer.
    av('a24', 'e1', 'limpieza', 'Limpieza del local', { tipo: 'fijo', min: 41, max: 41, periodo: 'dia' }, 'Medio tiempo', 'Los Olivos', 1, 12,
      { sinExperiencia: true, estado: 'corrigiendo', corregirHasta: h + 7, historial: [{ fecha: h - 12, texto: 'Publicado', publicacion: true }, { fecha: h - 3, texto: 'Cerrado para corregir' }] });
    av('a25', 'e4', 'reparto', 'Reparto de pedidos a domicilio', { tipo: 'fijo', min: 50, max: 50, periodo: 'dia' }, 'Medio tiempo', 'Santiago de Surco', 1, 15,
      { sinExperiencia: true, estado: 'cerrado', cerradoEl: h - 2, historial: [{ fecha: h - 15, texto: 'Publicado', publicacion: true }, { fecha: h - 2, texto: 'Cerrado' }] });
    av('a26', 'e2', 'reparto', 'Reparto de materiales en triciclo', { tipo: 'fijo', min: 55, max: 55, periodo: 'dia' }, 'Medio tiempo', 'Comas', 1, 33,
      { sinExperiencia: true, vence: h + 29, historial: [{ fecha: h - 33, texto: 'Publicado', publicacion: true }, { fecha: h - 3, texto: 'Venció' }, { fecha: h - 1, texto: 'Renovado', publicacion: true }] });

    // Un aviso sin preguntas y con una sola opción: sirve para probar «Postular en un toque».
    av('a13', 'e2', 'ferreteria', 'Ayudante de ferretería, medio tiempo', { tipo: 'fijo', min: 900, max: 900, periodo: 'mes' }, 'Medio tiempo', 'Comas', 1, 1, { preguntas: [], sinExperiencia: true });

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
    po('q2', 'a1', 'p-ana', 4, 'entrevista', 1, ['si', 'si'], 'Tengo experiencia en panadería y pastelería.', {
      // Rosa ofreció el jueves de 3 a 5 y Ana eligió las 3:40. Pide ir acompañada.
      entrevista: { situacion: 'aceptada', dia: new Date((h + 2) * 86400000).toISOString().slice(0, 10), desde: '15:00', hasta: '17:00', cada: 20, lugar: 'En Av. Los Trigales 245, Los Olivos', escalones: false, codigo: '4821', invitada: h - 1, hora: '15:40', aceptada: h - 1, ajuste: 'Ir con alguien que me acompañe', ajusteRespuesta: null } });
    po('q3', 'a1', 'p-jorge', 3, 'nueva', null, ['si', 'no'], '');
    po('q4', 'a1', 'p-maria', 2, 'nueva', null, ['si', 'no'], 'No tengo experiencia pero aprendo rápido.', { opcionId: 'o2' });
    po('q5', 'a1', 'p-kevin', 1, 'nueva', null, ['no', 'si'], '', { opcionId: 'o2' });
    po('q6', 'a1', 'p-diego', 1, 'nueva', null, ['si', 'si'], 'Puedo empezar mañana mismo.');
    po('q7', 'a1', 'p-mila', 4, 'descartado', 3, ['no', 'no'], '');
    po('q8', 'a2', 'p-lucia', 20, 'nueva', 19, ['si', 'si'], '');
    // Las postulaciones de Carlos en otros negocios.
    po('q9', 'a3', 'p-demo', 2, 'nueva', 1, ['si'], '');
    po('q10', 'a7', 'p-demo', 8, 'descartado', 5, ['no', 'no'], '');
    // Quienes ya trabajaron con un negocio: Carlos terminó en el minimarket hace 6 días; Bruno
    // terminó en la panadería hace 4; Sara sigue trabajando ahí. Las ventanas para valorar
    // están abiertas; Don Pancho y Bruno no tienen cuenta: un botón hace de la otra parte.
    po('q11', 'a9', 'p-demo', 70, 'contratado', 60, ['si'], '', { relacion: { estado: 'cerrada', inicio: h - 60, fin: h - 6, motivo: 'fin_contrato', pidio: 'negocio', pedida: h - 6, cerrada: h - 6, ventanaHasta: h + 8 } });
    po('q12', 'a2', 'p-bruno', 55, 'contratado', 50, ['si', 'si'], '', { relacion: { estado: 'cerrada', inicio: h - 50, fin: h - 4, motivo: 'renuncia', pidio: 'negocio', pedida: h - 4, cerrada: h - 4, ventanaHasta: h + 10 } });
    po('q13', 'a1', 'p-sara', 45, 'contratado', 40, ['si', 'si'], '');
    // En a24, que se corrige, Ana está en Le interesa y dos siguen esperando respuesta: Carlos y Kevin. En a25 Carlos
    // recibió «El aviso se cerró»; en a26 lo suyo se leía «terminó su plazo» y quedó así cuando el aviso volvió.
    po('qe1', 'a24', 'p-ana', 7, 'interesa', 2, ['si'], '');
    po('qe2', 'a24', 'p-demo', 4, 'nueva', 3, ['si'], '');
    po('qe3', 'a24', 'p-kevin', 6, 'nueva', null, ['si'], '');
    po('qe4', 'a25', 'p-demo', 9, 'cerrada', 2, ['si'], '', { vista: null });
    po('qe5', 'a26', 'p-demo', 8, 'aviso_vencido', 3, ['si'], '', { vista: h - 7 });

    function msj(postulacionId, de, haceDias, texto) {
      e.mensajes.push({ id: 'm' + (e.mensajes.length + 1), postulacionId: postulacionId, de: de, fecha: h - haceDias, texto: texto, alerta: alertaDe(texto) });
    }
    msj('q1', 'sistema', 2, plantilla(D.mensajes.meInteresa, 'Ayudante de panadería (turno de madrugada)', 'Panadería Trigo Dorado'));
    msj('q1', 'empresa', 2, 'Hola Carlos, gracias por postular. ¿Podría venir a conocernos esta semana?');
    msj('q1', 'postulante', 1, 'Claro que sí. ¿El jueves en la mañana le parece bien?');
    msj('q2', 'sistema', 1, 'Entrevista: martes a las 10:00 a. m. en el local de Los Olivos.');
    msj('q12', 'sistema', 50, plantilla(D.mensajes.contratado, 'Atención en tienda los fines de semana', 'Panadería Trigo Dorado'));
    msj('q13', 'sistema', 40, plantilla(D.mensajes.contratado, 'Ayudante de panadería (turno de madrugada)', 'Panadería Trigo Dorado'));
    msj('q11', 'sistema', 60, plantilla(D.mensajes.contratado, 'Almacén para la campaña de fiestas', 'Minimarket Don Pancho'));
    msj('qe1', 'sistema', 2, plantilla(D.mensajes.meInteresa, 'Limpieza del local', 'Panadería Trigo Dorado'));
    msj('qe4', 'sistema', 2, plantilla(D.mensajes.avisoCerrado, 'Reparto de pedidos a domicilio', 'Minimarket Don Pancho'));

    // Opiniones ya hechas por personas que postularon o trabajaron.
    function op(empresaId, n, r) {
      for (var i = 0; i < n; i++) e.opiniones.push({ id: 'o' + empresaId + i, empresaId: empresaId, postulacionId: null, fecha: h - 10 - i, respuestas: r(i) });
    }
    op('e1', 6, function (i) { return { coincidia: i === 5 ? 'En parte' : 'Sí', sueldo: 'Sí', respeto: 'Sí', pago: i < 3 ? 'Sí' : null }; });
    op('e2', 4, function (i) { return { coincidia: 'Sí', sueldo: i === 0 ? 'No llegué a saberlo' : 'Sí', respeto: 'Sí', pago: i < 2 ? 'Sí' : null }; });
    op('e4', 5, function (i) { return { coincidia: 'Sí', sueldo: 'Sí', respeto: i === 4 ? 'No' : 'Sí', pago: i < 3 ? (i === 2 ? 'A veces' : 'Sí') : null }; });
    op('e5', 3, function (i) { return { coincidia: i === 0 ? 'No' : 'Sí', sueldo: 'Sí', respeto: 'Sí', pago: null }; });
    op('e3', 1, function () { return { coincidia: 'No', sueldo: 'No', respeto: 'Sí', pago: null }; });

    // El tipo de local y, en la mayoría, el punto exacto con su zona. Los puntos son
    // inventados, cerca del centro de cada distrito. Lavandería Burbujas no dejó punto: sus
    // avisos solo dicen el distrito.
    var locales = {
      e1: { tipoLocal: 'calle', desde: 2006, tamano: '4 a 10 personas', punto: [-11.9684, -77.0716] },
      e2: { tipoLocal: 'calle', desde: 2014, tamano: '1 a 3 personas', punto: [-11.9402, -77.0463] },
      e3: { tipoLocal: 'casa', desde: 2022, tamano: '4 a 10 personas', punto: [-11.9871, -77.0132] },
      e4: { tipoLocal: 'galeria', desde: 2018, tamano: '11 a 50 personas', punto: [-12.1388, -76.9951] },
      e5: { tipoLocal: 'calle', desde: 2011, tamano: '4 a 10 personas', punto: [-12.0471, -77.0419] },
      e6: { tipoLocal: 'calle', desde: 2024, tamano: '1 a 3 personas', punto: null },
    };
    e.empresas.forEach(function (n) {
      var l = locales[n.id];
      if (!l) return;
      n.tipoLocal = l.tipoLocal; n.desde = l.desde; n.tamano = l.tamano;
      if (l.punto) n.ubicacion = { lat: l.punto[0], lng: l.punto[1], zona: sortearZona({ lat: l.punto[0], lng: l.punto[1] }, l.tipoLocal, null) };
    });

    // ---------- Datos más grandes, para probar planes, pagos, equipo y volumen ----------
    // Cinco negocios que se pueden «ver como», cada uno en una situación distinta:
    //   Rosa (Panadería Trigo Dorado)   plan gratis, con un pago suelto y un intento fallido.
    //   Julio (Ferretería)              Contrata seguido vigente, pagado con Yape, con equipo.
    //   Martín (Pollería)               gratis y sin RUC: dos avisos y nada más.
    //   Francisco (Minimarket)          Varias sedes, vence en 2 días, pagado con tarjeta.
    //   Elena (Restaurante)             el plan venció hace 3 días y espera una transferencia.
    var cuentasDe = { e1: 'c-emp', e2: 'c-emp2', e3: 'c-emp3', e4: 'c-emp4', e5: 'c-emp5' };
    e.empresas.forEach(function (n) { if (cuentasDe[n.id]) n.cuentaId = cuentasDe[n.id]; });

    var sem = 20261201;
    function az() { sem = (sem * 1103515245 + 12345) % 2147483648; return sem / 2147483648; }
    function elige(l) { return l[Math.floor(az() * l.length)]; }
    var nombres = ['Luis', 'Marta', 'Pedro', 'Rosa', 'Jesús', 'Karina', 'Walter', 'Diana', 'César', 'Milagros', 'Óscar', 'Yesenia', 'Raúl', 'Lourdes', 'Hugo', 'Patricia', 'Iván', 'Noemí', 'Alex', 'Flor', 'Mario', 'Giovanna', 'Teófilo', 'Camila', 'Renzo', 'Estefany', 'Jhon', 'Brenda'];
    var apellidos = ['Quispe', 'Flores', 'Huamán', 'Rojas', 'Mamani', 'Condori', 'Vargas', 'Chávez', 'Ramos', 'Soto', 'Paredes', 'Salazar', 'Ríos', 'León', 'Díaz', 'Castro', 'Vega', 'Ruiz', 'Cruz', 'Torres'];
    var oficiosTodos = ['tienda', 'cocina', 'mesas', 'reparto', 'caja', 'almacen', 'panaderia', 'ferreteria', 'limpieza'];
    var turnos = ['Madrugadas', 'Mañanas', 'Tardes', 'Noches', 'Fines de semana', 'Puedo empezar ya'];
    var pool = [];
    for (var gi = 0; gi < nombres.length; gi++) {
      var ofi = [elige(oficiosTodos), elige(oficiosTodos)].filter(function (x, i, l) { return l.indexOf(x) === i; });
      e.postulantes.push(persona('p-g' + gi, null, nombres[gi] + ' ' + elige(apellidos), elige(D.distritos.slice(0, 12)), ofi, elige(['ninguna', 'menos1', '1a3', 'mas3']),
        [elige(turnos), elige(turnos)].filter(function (x, i, l) { return l.indexOf(x) === i; }), '9' + String(10000000 + Math.floor(az() * 89999999)), false, null, elige(['secundaria', 'secundaria', 'tecnico', 'univ_curso'])));
      pool.push('p-g' + gi);
    }

    // a21: hasta el 7-dic-2026 se llamaba «a13», igual que el ayudante de ferretería, y no se podía abrir.
    av('a21', 'e2', 'almacen', 'Almacenero para ferretería', { tipo: 'fijo', min: 1350, max: 1350, periodo: 'mes' }, 'Tiempo completo', 'Comas', 1, 6);
    av('a14', 'e2', 'tienda', 'Vendedor de mostrador', { tipo: 'rango', min: 1300, max: 1500, periodo: 'mes' }, 'Tiempo completo', 'Comas', 2, 12);
    // a15 vence mañana: con el reloj un día adelante, la postulación de Carlos se lee «terminó su plazo» (RF-TAL-23).
    av('a15', 'e2', 'reparto', 'Reparto de pedidos en moto', { tipo: 'fijo', min: 60, max: 60, periodo: 'dia' }, 'Por turnos', 'Comas', 1, 29);
    av('a16', 'e4', 'caja', 'Cajero de turno noche', { tipo: 'fijo', min: 1500, max: 1500, periodo: 'mes' }, 'Por turnos', 'Santiago de Surco', 2, 3);
    av('a17', 'e4', 'almacen', 'Reponedor de góndolas', { tipo: 'fijo', min: 1300, max: 1300, periodo: 'mes' }, 'Tiempo completo', 'Santiago de Surco', 3, 9);
    av('a18', 'e4', 'limpieza', 'Limpieza del local', { tipo: 'fijo', min: 800, max: 800, periodo: 'mes' }, 'Medio tiempo', 'Santiago de Surco', 1, 14);
    av('a19', 'e5', 'mesas', 'Mozo para el almuerzo', { tipo: 'rango', min: 1300, max: 1600, periodo: 'mes' }, 'Tiempo completo', 'Cercado de Lima', 2, 5);
    av('a20', 'e5', 'cocina', 'Cocinero de menú', { tipo: 'rango', min: 1800, max: 2200, periodo: 'mes' }, 'Tiempo completo', 'Cercado de Lima', 1, 20, { estado: 'vencido', vence: h - 2 });
    // Otro aviso de cocina del restaurante: Carlos está en pausa ahí hasta que tenga el requisito que le faltó.
    av('a23', 'e5', 'cocina', 'Ayudante de cocina para la cena', { tipo: 'rango', min: 1300, max: 1450, periodo: 'mes' }, 'Tiempo completo', 'Cercado de Lima', 1, 3);
    av('a22', 'e1', 'panaderia', 'Repostero para tortas', { tipo: 'rango', min: 1500, max: 1800, periodo: 'mes' }, 'Tiempo completo', 'Los Olivos', 1, 40, { estado: 'cerrado', cerradoEl: h - 12, vence: h - 10 });

    // Postulaciones en volumen: de 4 a 10 por aviso, repartidas en todas las etapas.
    var usados = {};
    var titulos = {};
    e.avisos.forEach(function (a) { titulos[a.id] = a; });
    ['a3', 'a4', 'a5', 'a6', 'a7', 'a10', 'a12', 'a21', 'a14', 'a15', 'a16', 'a17', 'a18', 'a19', 'a20'].forEach(function (aid) {
      var a = titulos[aid], n = 4 + Math.floor(az() * 7), vistos = {};
      for (var k = 0; k < n; k++) {
        var pid = elige(pool);
        if (vistos[pid]) continue;
        vistos[pid] = true;
        var r = az(), et = r < 0.38 ? 'nueva' : r < 0.55 ? 'interesa' : r < 0.67 ? 'entrevista' : r < 0.74 ? 'contratado' : 'descartado';
        if (et === 'contratado' && (usados[aid] || a.vacantes < 1)) et = 'entrevista';
        if (et === 'contratado') usados[aid] = true;
        // Tras ♥ el negocio tiene 5 días para decidir: las de ejemplo están dentro de ese plazo.
        var hace = et === 'nueva' ? 1 + Math.floor(az() * 7) : et === 'interesa' ? 2 + Math.floor(az() * 3) : 3 + Math.floor(az() * 12);
        usados.n = (usados.n || 0) + 1;
        var id = 'qg' + usados.n;
        var po_ = po(id, aid, pid, hace, et, et === 'nueva' ? null : Math.max(0, hace - 1), a.preguntas.map(function () { return az() < 0.75 ? 'si' : 'no'; }), az() < 0.35 ? 'Tengo experiencia y vivo cerca.' : '');
        var emp = e.empresas.filter(function (x) { return x.id === a.empresaId; })[0];
        if (et === 'interesa') msj(id, 'sistema', Math.max(0, hace - 1), plantilla(D.mensajes.meInteresa, a.titulo, emp.nombre));
        else if (et === 'entrevista') msj(id, 'sistema', Math.max(0, hace - 1), 'Entrevista: mañana a las 10:00 a. m., en el local.');
        else if (et === 'contratado') msj(id, 'sistema', Math.max(0, hace - 1), plantilla(D.mensajes.contratado, a.titulo, emp.nombre));
      }
    });
    // Los tres toques y sus motivos en los datos de ejemplo. Carlos no tenía el carné de sanidad que
    // pedía el restaurante: está en pausa en ese local para cocina, hasta que marque que ya lo tiene.
    e.postulaciones.forEach(function (p) {
      if (p.id === 'q10') p.motivo = { clave: 'requisito', requisito: titulos.a7.requisitos[0] };
      else if (p.id === 'q7') p.motivo = { clave: 'disponibilidad' };
      else if (p.etapa === 'descartado') {
        // Se sortea igual que antes (el mismo número de sorteos), y el motivo queda dentro de lo que el aviso respalda.
        var sorteo = elige(['experiencia', 'disponibilidad', 'otra']);
        p.motivo = { clave: p.historial.some(function (x) { return x.etapa === 'entrevista'; }) ? 'otra' : sorteo === 'experiencia' && !titulos[p.avisoId].sinExperiencia ? 'experiencia' : 'disponibilidad' };
      }
      // Todo «no» lleva su motivo y su paso: el mensaje de ejemplo se arma con el motivo.
      if (p.etapa === 'descartado') {
        var av_ = titulos[p.avisoId], neg_ = e.empresas.filter(function (x) { return x.id === av_.empresaId; })[0];
        msj(p.id, 'sistema', h - p.movida, mensajeDeDescarte(p.motivo, av_, neg_.nombre));
      }
    });
    // Diego está en la lista de reserva de la panadería: entró con ★ cuando postuló a repostero.
    po('qr1', 'a22', 'p-diego', 42, 'reserva', 38, ['si', 'si'], '', { reserva: { estado: 'aceptada', desde: h - 37, hasta: h - 38 + D.criterio.diasListaDeReserva } });
    msj('qr1', 'sistema', 38, plantilla(D.mensajes.otraOportunidad, 'Repostero para tortas', 'Panadería Trigo Dorado'));
    // La pollería no recibe postulaciones de Carlos: no vino a una entrevista y no avisó. Es honesto y
    // privado: él lo lee al tocar «Postular» y nadie más lo ve.
    po('qx1', 'a5', 'p-demo', 50, 'descartado', 40, ['si'], '', { nota: { asistio: 'no' }, motivo: { clave: 'no_respondio' } });
    e.postulaciones.filter(function (p) { return p.id === 'qx1'; })[0].historial.splice(1, 0, { fecha: h - 45, etapa: 'entrevista' });
    e.descartesAnticipados = [{ id: 'da1', empresaId: 'e3', postulanteId: 'p-demo', motivo: 'no_vino', fecha: h - 40, vence: h - 40 + D.criterio.descarteAnticipado.meses * 30, situacion: 'vigente', postulacionId: 'qx1' }];

    // Carlos tiene seis postulaciones abiertas en otros negocios: le quedan 6 de 12. Así se ve el
    // foco («4 de ventas y caja») y el cupo que vuelve cuando el negocio responde o a los 10 días.
    [['qc1', 'a14', 3], ['qc2', 'a17', 2], ['qc3', 'a6', 1], ['qc4', 'a16', 4], ['qc5', 'a15', 5]].forEach(function (x) {
      po(x[0], x[1], 'p-demo', x[2], 'nueva', null, titulos[x[1]].preguntas.map(function () { return 'si'; }), '');
    });
    // Lo que aceptó cada persona al postular: en la vida real lo guarda A.crearPostulacion; aquí, el aviso de hoy.
    e.postulaciones.forEach(function (p) { if (!p.acepto) p.acepto = loQueAcepta(titulos[p.avisoId], p.opcionId); });
    // El minimarket corrigió ayer el aviso de reponedor: cambió el horario y subió el pago. Carlos lo ve lado a lado.
    var qc2 = e.postulaciones.filter(function (p) { return p.id === 'qc2'; })[0];
    qc2.acepto = loQueAcepta(titulos.a17, 'o1');
    qc2.acepto.jornada = 'Por turnos'; qc2.acepto.sueldo.min = qc2.acepto.sueldo.max = 1200;
    titulos.a17.historial.push({ fecha: h - 1, texto: 'Corregido y publicado', publicacion: false });

    // El foco de cada postulación de ejemplo: cuántas tenía abiertas al postular, por área. En la
    // vida real se congela al postular (A.crearPostulacion); aquí se reconstruye con las fechas.
    var plazo = D.parametros.plazoRespuestaDias;
    e.postulaciones.forEach(function (p) {
      var abiertas = e.postulaciones.filter(function (q) {
        if (q.postulanteId !== p.postulanteId || q.fecha > p.fecha || p.fecha - q.fecha >= plazo) return false;
        var respondida = q.historial[1] ? q.historial[1].fecha : null;
        return q === p || respondida === null || respondida > p.fecha;
      });
      var n = {};
      abiertas.forEach(function (q) { var k = areaCorta(titulos[q.avisoId].oficio); n[k] = (n[k] || 0) + 1; });
      p.foco = { abiertas: abiertas.length, fecha: p.fecha, areas: Object.keys(n).map(function (k) { return { area: k, n: n[k] }; }).sort(function (a, b) { return b.n - a.n || (a.area < b.area ? -1 : 1); }) };
    });

    // La ficha de cada negocio: su historia, un día de trabajo, lo que da además de la ley y hasta
    // dónde se puede llegar. Es lo que más pregunta quien postula a un oficio.
    var fichas = {
      e1: { historia: 'Abrimos en 2006 con un horno y una vitrina. Hoy somos ocho personas y horneamos tres veces al día para el barrio.',
        dia: { horario: 'De 4:00 a. m. a 12:00 m., con 45 minutos para desayunar', uniforme: 'Mandil y gorro, los damos nosotros', comida: 'Desayuno en el local', descanso: 'Un cuarto con mesa y casilleros' },
        beneficios: ['comida', 'uniforme', 'capacitacion'], carrera: 'Quien entra de ayudante aprende a amasar y hornear. En un año puede quedar a cargo de un turno.',
        fotos: [{ texto: 'El horno', dia: h - 4 }, { texto: 'El mostrador', dia: h - 4 }, { texto: 'Quienes trabajan aquí', dia: h - 10 }],
        unDia: 'Entra a las 4 a. m., arma la masa con el maestro panadero y a las 6 a. m. sale la primera hornada. Desayuna en el local. Sale a las 12 m.' },
      e2: { historia: 'Ferretería familiar desde 2014. Atendemos a maestros de obra y a vecinos que arreglan su casa.',
        dia: { horario: 'De 8:00 a. m. a 6:00 p. m., con una hora de almuerzo', uniforme: 'Polo con el nombre del negocio', comida: 'Cada uno trae su almuerzo; hay microondas', descanso: 'Trastienda con sillas' },
        beneficios: ['uniforme', 'movilidad'], carrera: 'Se aprende a conocer los materiales y a asesorar. Quien sabe vender pasa a encargado de tienda.',
        fotos: [{ texto: 'El mostrador', dia: h - 7 }, { texto: 'Los estantes de herramientas', dia: h - 7 }, { texto: 'Quienes trabajan aquí', dia: h - 15 }],
        unDia: 'Abre la tienda a las 8 a. m. con el encargado, atiende el mostrador y ordena lo que llega del proveedor los jueves. Almuerza a la 1 p. m. Sale a las 6 p. m.' },
      e3: { historia: 'Pollería con reparto en la zona desde 2022.', dia: { horario: 'De 5:00 p. m. a 11:00 p. m.', uniforme: 'Polo y gorra', comida: 'Cena en el local', descanso: 'Patio interior' }, beneficios: ['comida', 'propinas'], carrera: '',
        fotos: [{ texto: 'La cocina', dia: h - 20 }],
        unDia: 'Entra a las 5 p. m., prepara los pedidos de reparto y atiende hasta el cierre. Cena en el local. Sale a las 11 p. m.' },
      e4: { historia: 'Minimarket abierto todos los días desde 2018, en una galería de Surco.',
        dia: { horario: 'Turnos de 8 horas, rotan cada semana', uniforme: 'Chaleco, lo damos nosotros', comida: 'Refrigerio en cada turno', descanso: 'Sala de descanso con casilleros' },
        beneficios: ['uniforme', 'comida', 'descanso', 'capacitacion'], carrera: 'Reponedor, cajero y encargado de turno. Cada año capacitamos en atención y en manejo de caja.',
        fotos: [{ texto: 'Las cajas', dia: h - 3 }, { texto: 'El almacén', dia: h - 3 }, { texto: 'La sala de descanso', dia: h - 12 }],
        unDia: 'Entra al turno, recibe la caja contada y atiende. A media jornada toma su refrigerio. Al salir, cuenta la caja con el encargado.' },
      e5: { historia: 'Comida norteña para el almuerzo, en el Centro de Lima desde 2011.',
        dia: { horario: 'De 9:00 a. m. a 5:00 p. m.', uniforme: 'Mandil y malla para el cabello', comida: 'Almuerzo del día', descanso: 'Comedor del personal' },
        beneficios: ['comida', 'uniforme', 'propinas'], carrera: 'De ayudante de cocina a cocinero de menú, aprendiendo los platos de la casa.',
        fotos: [{ texto: 'La cocina', dia: h - 5 }, { texto: 'El comedor', dia: h - 5 }, { texto: 'Quienes trabajan aquí', dia: h - 9 }],
        unDia: 'Entra a las 9 a. m., pica y prepara con el cocinero, y a las 12 m. empieza lo fuerte. Almuerza en el local. Sale a las 5 p. m.' },
    };
    e.empresas.forEach(function (n) { if (fichas[n.id]) n.ficha = fichas[n.id]; });

    // Los compromisos que firmó cada negocio y los hechos de antes del prototipo que dan sus sellos.
    // gente: quienes trabajaron ahí confirman, a favor o en contra; un papel (constancia o boleta) cuenta como una persona.
    var sellosDeEjemplo = {
      e1: { compromisos: ['responde', 'planilla', 'cumple'], puestos: { cerrados: 4, con: 3 }, citas: { con: 6, de: 6 },
        gente: { planilla: { aFavor: 3, enContra: 0, papeles: 2 }, sueldo: { aFavor: 1, enContra: 0, papeles: 0 }, capacita: { aFavor: 0, enContra: 0, papeles: 0 } } },
      e2: { compromisos: ['responde', 'cumple'], puestos: { cerrados: 6, con: 5 }, citas: { con: 9, de: 10 },
        gente: { planilla: { aFavor: 1, enContra: 1, papeles: 0 }, sueldo: { aFavor: 4, enContra: 0, papeles: 1 }, capacita: { aFavor: 2, enContra: 0, papeles: 2 } } },
      e3: { compromisos: ['responde'], puestos: { cerrados: 1, con: 0 }, citas: { con: 1, de: 2 }, gente: {} },
      e4: { compromisos: ['responde', 'planilla', 'cumple'], puestos: { cerrados: 8, con: 6 }, citas: { con: 14, de: 15 },
        gente: { planilla: { aFavor: 6, enContra: 1, papeles: 3 }, sueldo: { aFavor: 5, enContra: 1, papeles: 0 }, capacita: { aFavor: 3, enContra: 0, papeles: 1 } } },
      e5: { compromisos: ['planilla', 'cumple'], puestos: { cerrados: 0, con: 0 }, citas: { con: 0, de: 0 }, gente: {} },
    };
    // La «libreta» de cada negocio: lo que sabe Coddvisor porque el negocio lleva su planilla aquí.
    // escaleras: por oficio, de lo que se entra a lo que se puede llegar (el primer paso es donde entra el aviso).
    // ascensos: quién subió, hasta qué paso, cuántos meses tardó y el día en que subió. Es un ejemplo:
    // en el sistema real sale de la planilla, no se escribe. Pollería y lavandería no la llevan.
    var libretas = {
      e1: { escaleras: { panaderia: [{ puesto: 'Ayudante de panadería', sueldo: 1350 }, { puesto: 'Maestro panadero', sueldo: 1700 }, { puesto: 'Encargado de turno', sueldo: 2100 }] },
        ascensos: [{ oficio: 'panaderia', hasta: 1, tardo: 8, dia: h - 120 }, { oficio: 'panaderia', hasta: 1, tardo: 11, dia: h - 200 }],
        pagos: { meses: 12, aTiempo: 12 }, siguen: { de: 5, siguen: 4 }, planillaDesdeDia1: true, pago: { cada: 'quincena', medios: ['yape', 'cuenta'] },
        primerDia: { hora: '04:00', preguntarPor: 'Rosa, encargada', llevar: ['DNI', 'Carné de sanidad'] } },
      e2: { escaleras: { ferreteria: [{ puesto: 'Ayudante de ferretería', sueldo: 1300 }, { puesto: 'Encargado de tienda', sueldo: 1900 }] },
        // Un solo ascenso: no llega al mínimo, así que el aviso muestra su mejor señal y no el paso.
        ascensos: [{ oficio: 'ferreteria', hasta: 1, tardo: 14, dia: h - 150 }],
        pagos: { meses: 2, aTiempo: 2 }, siguen: { de: 1, siguen: 1 }, planillaDesdeDia1: true, pago: { cada: 'mes', medios: ['cuenta'] },
        primerDia: { hora: '08:00', preguntarPor: 'Julio, el dueño', llevar: ['DNI'] } },
      e4: { escaleras: { almacen: [{ puesto: 'Reponedor', sueldo: 1300 }, { puesto: 'Cajero', sueldo: 1450 }, { puesto: 'Encargado de turno', sueldo: 1900 }],
          caja: [{ puesto: 'Cajero', sueldo: 1450 }, { puesto: 'Encargado de turno', sueldo: 1900 }] },
        ascensos: [{ oficio: 'almacen', hasta: 1, tardo: 6, dia: h - 100 }, { oficio: 'almacen', hasta: 1, tardo: 9, dia: h - 180 }, { oficio: 'almacen', hasta: 1, tardo: 7, dia: h - 250 }],
        pagos: { meses: 12, aTiempo: 12 }, siguen: { de: 9, siguen: 7 }, planillaDesdeDia1: true, pago: { cada: 'mes', medios: ['cuenta'] },
        primerDia: { hora: '07:30', preguntarPor: 'Sandra, encargada de turno', llevar: ['DNI'] } },
      e5: { escaleras: { cocina: [{ puesto: 'Ayudante de cocina', sueldo: 1300 }, { puesto: 'Cocinero de menú', sueldo: 1650 }] },
        ascensos: [{ oficio: 'cocina', hasta: 1, tardo: 7, dia: h - 90 }, { oficio: 'cocina', hasta: 1, tardo: 10, dia: h - 210 }],
        pagos: { meses: 12, aTiempo: 11 }, siguen: { de: 3, siguen: 2 }, planillaDesdeDia1: true, pago: { cada: 'quincena', medios: ['yape'] },
        primerDia: { hora: '09:00', preguntarPor: 'Elena, la administradora', llevar: ['DNI', 'Carné de sanidad'] } },
    };
    // Cuántas personas postularon el mes pasado y a cuántas respondió, de antes del prototipo.
    var mesPasado = { e1: { total: 12, respondidas: 12 }, e2: { total: 18, respondidas: 17 }, e3: { total: 6, respondidas: 2 }, e4: { total: 20, respondidas: 20 }, e5: { total: 9, respondidas: 8 } };
    e.empresas.forEach(function (n) {
      if (libretas[n.id]) n.libreta = libretas[n.id];
      if (mesPasado[n.id]) n.historicoMesPasado = mesPasado[n.id];
    });
    // Lo que confirmaron de Carlos: el minimarket donde trabajó la campaña y un compañero de antes.
    var carlos = e.postulantes.filter(function (x) { return x.id === 'p-demo'; })[0];
    carlos.confirmaciones = [
      { id: 'cf1', tipo: 'negocio', empresaId: 'e4', habilidades: ['yape', 'vuelto'], fecha: h - 6 },
      { id: 'cf2', tipo: 'companero', nombre: 'Luis Ramos', lugar: 'Panadería San Juan, en Comas', desde: '2023', hasta: '2025', situacion: 'confirmada', fecha: h - 30 },
    ];
    // Mi gente: Rosa guarda a quienes la ayudaron la Navidad pasada; Francisco le ofreció a Carlos entrar al cerrar la campaña.
    e.miGente = [
      { id: 'mg1', empresaId: 'e1', postulanteId: 'p-ana', oficio: 'panaderia', situacion: 'aceptada', desde: h - 300, hasta: h + 65 },
      { id: 'mg2', empresaId: 'e1', postulanteId: 'p-jorge', oficio: 'panaderia', situacion: 'aceptada', desde: h - 300, hasta: h + 65 },
      { id: 'mg3', empresaId: 'e4', postulanteId: 'p-demo', oficio: 'almacen', situacion: 'ofrecida', desde: h - 6, hasta: null, postulacionId: 'q11' },
    ];
    e.llamados = [];
    e.empresas.forEach(function (n) {
      var x = sellosDeEjemplo[n.id];
      if (!x) return;
      n.compromisos = {};
      x.compromisos.forEach(function (c) { n.compromisos[c] = { situacion: 'vigente', firmado: h - 60 }; });
      n.hechosSellos = { puestos: x.puestos, citas: x.citas, gente: x.gente };
    });
    // Citas de antes del prototipo, para ver la asistencia y su espejo: Ana fue a sus últimas citas
    // salvo una vieja; la panadería recibió a la hora a casi todos. Cada una: el día y si se cumplió.
    function citas(dias, faltas) { return dias.map(function (d, i) { return { dia: h - d, fue: faltas.indexOf(i) === -1 }; }); }
    e.postulantes.forEach(function (x) { if (x.id === 'p-ana') x.citasDeAntes = citas([12, 30, 51, 77, 110, 160, 240], [5]); });
    e.empresas.forEach(function (n) { if (n.id === 'e1') n.citasDeAntes = citas([3, 9, 15, 22, 34, 47, 60, 75, 90, 120, 150, 200], [8]); });

    // Vistas de cada aviso: sirven para las cifras del aviso, que solo muestran los planes pagados.
    e.avisos.forEach(function (a) {
      var ps = e.postulaciones.filter(function (p) { return p.avisoId === a.id; }).length;
      a.vistas = ps * (8 + Math.floor(az() * 14)) + Math.floor(az() * 30);
    });

    // Planes y pagos. Cada compra de plan es una suscripción y su pago, con su comprobante.
    function suscribir(empresaId, plan, desde, hasta, monto, tipo, medio, pidioFactura, pagoId) {
      e.suscripciones.push({ id: 's' + (e.suscripciones.length + 1), empresaId: empresaId, plan: plan, desde: desde, hasta: hasta, monto: monto, tipo: tipo, fecha: desde, pagoId: pagoId || null });
    }
    function pagar(empresaId, concepto, monto, medio, estadoPago, fecha, tipo, comprobanteTipo, extra) {
      var pg = { id: 'pg' + (e.pagos.length + 1), empresaId: empresaId, fecha: fecha, concepto: concepto, monto: monto, medio: medio, estado: estadoPago, tipo: tipo, pedido: null, comprobante: null, comprobanteTipo: comprobanteTipo || 'boleta', motivo: null };
      if (estadoPago === 'pagado') { e.correlativos[pg.comprobanteTipo] += 1; pg.comprobante = { tipo: pg.comprobanteTipo, serie: pg.comprobanteTipo === 'factura' ? 'F001' : 'B001', numero: String(e.correlativos[pg.comprobanteTipo]).padStart(8, '0') }; }
      if (extra) for (var k in extra) pg[k] = extra[k];
      e.pagos.push(pg);
      return pg;
    }
    // Rosa: un aviso extra pagado suelto hace 33 días (el de «Atención en tienda»), tras un intento de tarjeta rechazada.
    pagar('e1', 'Publicación suelta: «Atención en tienda los fines de semana»', 19, 'tarjeta', 'fallido', h - 33, 'suelta', 'boleta', { motivo: 'La tarjeta fue rechazada por el banco.' });
    pagar('e1', 'Publicación suelta: «Atención en tienda los fines de semana»', 19, 'yape', 'pagado', h - 33, 'suelta', 'boleta');
    e.avisos.filter(function (a) { return a.id === 'a2'; })[0].historial[0].pagada = true;
    // Julio: Contrata seguido, dos meses, con Yape y factura.
    var j1 = pagar('e2', 'Plan Contrata seguido, 30 días', 49, 'yape', 'pagado', h - 45, 'plan', 'factura');
    var j2 = pagar('e2', 'Renovar Contrata seguido', 49, 'yape', 'pagado', h - 15, 'plan', 'factura');
    suscribir('e2', 'seguido', h - 45, h - 15, 49, 'nuevo', 'yape', true, j1.id);
    suscribir('e2', 'seguido', h - 15, h + 15, 49, 'renovacion', 'yape', true, j2.id);
    // Francisco: Varias sedes, tarjeta, vence en 2 días: el panel ofrece renovar.
    pagar('e4', 'Plan Varias sedes, 30 días', 99, 'tarjeta', 'fallido', h - 58, 'plan', 'factura', { motivo: 'Fondos insuficientes.' });
    var f1 = pagar('e4', 'Plan Varias sedes, 30 días', 99, 'tarjeta', 'pagado', h - 58, 'plan', 'factura');
    var f2 = pagar('e4', 'Renovar Varias sedes', 99, 'tarjeta', 'pagado', h - 28, 'plan', 'factura');
    suscribir('e4', 'sedes', h - 58, h - 28, 99, 'nuevo', 'tarjeta', true, f1.id);
    suscribir('e4', 'sedes', h - 28, h + 2, 99, 'renovacion', 'tarjeta', true, f2.id);
    // Elena: el plan venció hace 3 días, volvió al gratis, y tiene una transferencia esperando confirmación.
    var l1 = pagar('e5', 'Plan Contrata seguido, 30 días', 49, 'plin', 'pagado', h - 63, 'plan', 'boleta');
    var l2 = pagar('e5', 'Renovar Contrata seguido', 49, 'plin', 'pagado', h - 33, 'plan', 'boleta');
    suscribir('e5', 'seguido', h - 63, h - 33, 49, 'nuevo', 'plin', false, l1.id);
    suscribir('e5', 'seguido', h - 33, h - 3, 49, 'renovacion', 'plin', false, l2.id);
    pagar('e5', 'Renovar Contrata seguido', 49, 'transferencia', 'pendiente', h - 1, 'plan', 'boleta', { pedido: { clase: 'plan', plan: 'seguido', tipo: 'renovacion' } });
    // Las publicaciones hechas dentro de cada plan pagado cuentan en su ciclo.
    e.suscripciones.forEach(function (sb) {
      e.avisos.forEach(function (a) {
        if (a.empresaId !== sb.empresaId) return;
        a.historial.forEach(function (x) { if (x.publicacion && !x.pagada && x.fecha >= sb.desde && x.fecha < sb.hasta) x.ciclo = 'pago-' + sb.hasta; });
      });
    });
    // El equipo que revisa postulantes.
    e.equipo.push({ id: 'm1', empresaId: 'e2', nombre: 'Lucía Paredes', correo: 'lucia.ejemplo@correo.com', estado: 'activo', desde: h - 40 });
    e.equipo.push({ id: 'm2', empresaId: 'e2', nombre: 'Diego Paredes', correo: 'diego.ejemplo@correo.com', estado: 'invitado', desde: h - 2 });
    ['Sandra Ríos', 'Pablo Ríos', 'Julia León', 'Mateo Vega', 'Irene Soto'].forEach(function (nm, i) {
      e.equipo.push({ id: 'm' + (3 + i), empresaId: 'e4', nombre: nm, correo: nm.split(' ')[0].toLowerCase() + '.ejemplo@correo.com', estado: i === 4 ? 'invitado' : 'activo', desde: h - 50 + i * 5 });
    });

    migrar(e);
    return e;
  }
  // v10 a v11: una relación sin llegada cuyo primer día ya pasó queda como cumplida (era de antes del primer
  // día con llegada), y su acuerdo como confirmado. Así q11 a q13 siguen igual. Si el primer día es hoy o
  // después, todavía no ocurrió: la llegada queda pendiente y se sigue como cualquier primer día nuevo.
  var CLAVE_ANTERIOR = 'coddvisor-talento-prototipo-v10';
  function migrar(e) {
    // Hasta el 7-dic-2026 dos avisos de ejemplo se llamaban «a13» y el segundo, el almacenero, no se podía
    // abrir. En lo ya guardado pasa a «a21». Las postulaciones no se mueven: las que dicen «a13» siguen en
    // el ayudante de ferretería, donde se veían.
    var repetidos = (e.avisos || []).filter(function (a) { return a.id === 'a13'; });
    if (repetidos.length > 1 && !e.avisos.some(function (a) { return a.id === 'a21'; })) repetidos[1].id = 'a21';
    (e.postulaciones || []).forEach(function (p) {
      if (p.etapa !== 'contratado') return;
      if (!p.relacion) p.relacion = { estado: 'activa', inicio: p.primerDia ? p.primerDia.dia : p.movida };
      var r = p.relacion, yaPaso = r.estado !== 'activa' || r.inicio < e.hoy;
      if (!r.llegada) r.llegada = yaPaso ? { situacion: 'cumplido', origen: 'antes' } : { situacion: 'pendiente' };
      if (!r.acuerdo) r.acuerdo = yaPaso ? { confirmadoEl: r.inicio, noCalza: [], origen: 'antes' } : { confirmadoEl: e.hoy, noCalza: [] };
      if (!r.avisos) r.avisos = [];
    });
    return e;
  }

  function conExtra(p, extra) { for (var k in extra) p[k] = extra[k]; return p; }
  function persona(id, cuentaId, nombre, distrito, oficios, experiencia, disponibilidad, celular, whatsapp, cv, estudios) {
    return { id: id, cuentaId: cuentaId, nombre: nombre, distrito: distrito, oficios: oficios, experiencia: experiencia, disponibilidad: disponibilidad, celular: celular, whatsapp: whatsapp, cv: cv, estudios: estudios, consentimiento: hoyReal() - 30 };
  }
  function empresa(id, cuentaId, nombre, rubro, distrito, direccion, referencia, verificacion, descripcion, historico) {
    return { id: id, cuentaId: cuentaId, nombre: nombre, rubro: rubro, distrito: distrito, direccion: direccion, referencia: referencia, verificacion: verificacion, descripcion: descripcion, historico: historico };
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
  // El plazo de la Ficha RUC obligatoria: null si no aplica (sin RUC, ya la envió o no es obligatoria). Corre desde
  // que verificó o desde que empezó la regla, lo que pase después (10-dic-2026).
  function plazoFichaRuc(e) {
    var F = D.verificacion.pruebas.fichaRuc;
    // La Ficha que llegó y espera al equipo llegó a tiempo: mientras la revisan, el plazo no corre.
    if (!F.obligatoria || !conRuc(e) || e.verificacion.fichaRuc || e.verificacion.fichaPorRevisar) return null;
    var v = e.verificacion, base = Math.max(v.revisada != null ? v.revisada : v.enviada, estado.fichaRucObligatoriaDesde || 0);
    var vence = base + F.diasDePlazo;
    return { vence: vence, quedan: vence - estado.hoy, vencido: vence <= estado.hoy };
  }
  function fichaRucVencida(e) { var p = plazoFichaRuc(e); return !!(p && p.vencido); }
  // Publicar, renovar y corregir piden un negocio verificado y, con RUC, la Ficha a tiempo.
  function puedePublicar(e) { return verificada(e) && !fichaRucVencida(e); }
  // Al llegar la Ficha, sus avisos pausados vuelven. Los que vencieron mientras tanto quedan vencidos.
  function reanudarAvisos(e) {
    var h = estado.hoy;
    estado.avisos.forEach(function (a) {
      if (a.empresaId !== e.id || a.estado !== 'pausado') return;
      if (a.vence <= h) { a.estado = 'vencido'; a.historial.push({ fecha: a.vence, texto: 'Venció' }); return; }
      a.estado = 'activo'; a.pausadoEl = null;
      a.historial.push({ fecha: h, texto: 'Volvió: llegó la Ficha RUC' });
    });
  }
  // La Ficha que no se pudo revisar sola (llegó reenviada, por ejemplo) espera a una persona del equipo. Aceptarla
  // es como si la firma se hubiera revisado sola el día que llegó; no aceptarla deja su motivo, de la lista
  // cerrada, y el plazo vuelve a correr desde donde estaba. El plazo no se alarga (decidido el 10-dic-2026).
  function fichaPorRevisar(e, dia) { var v = e.verificacion; v.fichaPorRevisar = { llego: dia }; v.fichaNoAceptada = null; }
  function aceptarFicha(e) {
    var v = e.verificacion;
    v.fichaRuc = { recibida: v.fichaPorRevisar ? v.fichaPorRevisar.llego : estado.hoy };
    v.fichaPorRevisar = null; v.fichaNoAceptada = null;
    reanudarAvisos(e);
  }
  function noAceptarFicha(e, motivo) { var v = e.verificacion; v.fichaPorRevisar = null; v.fichaNoAceptada = { motivo: motivo, fecha: estado.hoy }; }
  // Lo que leyó y decidió una persona del equipo: queda anotado, con quién, cuándo y qué. Solo se anexa.
  function anotarDelEquipo(quien, que) { estado.lecturasDelEquipo = (estado.lecturasDelEquipo || []).concat([{ quien: quien, fecha: estado.hoy, que: que }]); }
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
  // El RUC 10 es de una persona: empieza con «10» y lleva su DNI dentro. Por eso no se muestra,
  // y el padrón no guarda su nombre.
  function esRucDePersona(ruc) { return String(ruc).slice(0, 2) === '10'; }
  // Coteja el RUC: dice si se verifica al momento, si pasa al equipo o si no se puede publicar
  // con ese RUC. No compara nombres (1-dic-2026): un nombre que está en un registro no prueba
  // que quien escribe sea esa persona, y el padrón no guarda los de las personas.
  function cotejarRuc(ruc, cargo) {
    var c = consultarRuc(ruc);
    if (!c) return { resultado: 'invalido' };
    if (c.estado !== D.verificacion.estadoQuePublica || c.condicion !== D.verificacion.condicionQuePublica) return { resultado: 'no_publica', consulta: c };
    // Quien administra o encarga el local no es quien firma por el negocio: una persona de Coddvisor
    // confirma con el titular que puede publicar en su nombre.
    if (cargo && cargo.representa === false) return { resultado: 'en_revision', consulta: c, motivo: 'cargo_de_apoyo' };
    // Se comprueba que esté activo y habido. No hay fuente gratuita de titulares ni representantes.
    return { resultado: 'verificada', consulta: c, como: 'padron' };
  }


  // ---------- El mapa: la zona que se muestra y lo que se oculta ----------
  // El negocio puede dejar el punto de su local. Se guarda exacto, pero el público y quien
  // postula solo ven una zona: un círculo que contiene el local sin estar centrado en él.
  // El punto exacto se entrega desde la entrevista (puedeVerExacta). En el sistema real esta
  // regla corre en la base: el navegador de quien no puede verlo nunca recibe el punto.
  var METROS_POR_GRADO = 111320;
  function metrosEntre(a, b) {
    var rad = Math.PI / 180, dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
    var x = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 6371000 * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
  }
  function tipoDeLocal(clave) { return D.tiposDeLocal.filter(function (t) { return t.clave === clave; })[0] || D.tiposDeLocal[0]; }
  function centroDelDistrito(distrito) {
    var c = D.centrosDeDistrito[distrito];
    return c ? { lat: c[0], lng: c[1] } : null;
  }
  function enPeru(lat, lng) {
    var c = D.ubicacion.caja;
    return lat >= c.latMin && lat <= c.latMax && lng >= c.lngMin && lng <= c.lngMax;
  }
  // Lee un punto de lo que el dueño pegó: un enlace largo de Google Maps o dos coordenadas.
  function leerUbicacion(texto) {
    var t = String(texto || '').trim();
    if (!t) return { ok: false, motivo: 'vacio' };
    try { t = decodeURIComponent(t); } catch (err) { /* se lee tal cual */ }
    if (D.ubicacion.dominiosCortos.some(function (d) { return t.indexOf(d) !== -1; })) return { ok: false, motivo: 'corto' };
    var NUM = '(-?\\d{1,3}\\.\\d{3,})';
    var patrones = [
      new RegExp('!3d' + NUM + '!4d' + NUM),           // el pin del lugar
      new RegExp('[?&](?:q|ll|query|center|destination)=' + NUM + '\\s*,\\s*' + NUM),
      new RegExp('@' + NUM + ',' + NUM),               // el centro de la vista
      new RegExp('^\\(?\\s*' + NUM + '\\s*[,; ]\\s*' + NUM + '\\s*\\)?$'),
    ];
    for (var i = 0; i < patrones.length; i++) {
      var m = t.match(patrones[i]);
      if (m) {
        var lat = Number(m[1]), lng = Number(m[2]);
        return enPeru(lat, lng) ? { ok: true, lat: lat, lng: lng } : { ok: false, motivo: 'fuera' };
      }
    }
    return { ok: false, motivo: 'ilegible' };
  }
  // El punto tiene que ser del distrito que el negocio dice: si cae lejos, algo no cuadra.
  function puntoCuadraConDistrito(punto, distrito) {
    var c = centroDelDistrito(distrito);
    return !c || metrosEntre(punto, c) / 1000 <= D.ubicacion.kmMaximosDelDistrito;
  }
  function azar() {
    try { var v = new Uint32Array(1); crypto.getRandomValues(v); return v[0] / 4294967296; } catch (err) { return Math.random(); }
  }
  // Sortea la zona: un círculo de ese radio cuyo centro se corre del local entre el 20 % y el
  // 55 % del radio, en una dirección al azar. Se sortea una vez y se guarda. Si el punto casi
  // no se movió, se conserva la zona anterior.
  function sortearZona(punto, tipoClave, previa) {
    var radio = tipoDeLocal(tipoClave).radio;
    if (previa && previa.zona && previa.zona.radio === radio && metrosEntre(previa, punto) < D.ubicacion.metrosParaCambiarLaZona) return previa.zona;
    var d = radio * (D.ubicacion.desplazamiento.desde + azar() * (D.ubicacion.desplazamiento.hasta - D.ubicacion.desplazamiento.desde));
    var ang = azar() * 2 * Math.PI;
    var dn = d * Math.cos(ang), de = d * Math.sin(ang);
    return { lat: punto.lat + dn / METROS_POR_GRADO, lng: punto.lng + de / (METROS_POR_GRADO * Math.cos(punto.lat * Math.PI / 180)), radio: radio };
  }
  // Lo que ve cualquiera: la zona, nunca el punto.
  function zonaPublica(e) { return e && e.ubicacion && e.ubicacion.zona ? e.ubicacion.zona : null; }
  function puedeVerExacta(p) { return !!(p && D.ubicacion.verExactaDesde.indexOf(p.etapa) !== -1); }
  // Lo que ve quien postuló: el punto exacto solo desde la etapa que dice la regla.
  function ubicacionExacta(e, p) {
    return puedeVerExacta(p) && e && e.ubicacion ? { lat: e.ubicacion.lat, lng: e.ubicacion.lng } : null;
  }

  // ---------- El cambio de local de un negocio ya verificado ----------
  // Los motivos por los que un cambio de local se revisa antes de mostrarse. Vacío si se puede
  // aplicar al momento. «nuevo» trae distrito, direccion, tipoLocal y ubicacion (o null).
  function motivosDeCambioDeLocal(e, nuevo) {
    if (!verificada(e)) return [];
    var m = [];
    if (nuevo.distrito !== e.distrito) m.push('distrito');
    if (e.ubicacion && nuevo.ubicacion && metrosEntre(e.ubicacion, nuevo.ubicacion) > D.ubicacion.cambioDeLocal.metrosQueSeRevisan) m.push('lejos');
    if (!conRuc(e) && normalizar(nuevo.direccion) !== normalizar(e.direccion)) m.push('direccion');
    if (e.tipoLocal && tipoDeLocal(e.tipoLocal).cuidado && !tipoDeLocal(nuevo.tipoLocal).cuidado) m.push('cuidado');
    return m;
  }
  // Pone el local nuevo como el del negocio. Lo anterior queda en su historial (nada se borra)
  // y los avisos activos que mostraban el local anterior pasan al nuevo.
  function aplicarCambioDeLocal(e, c, hoy) {
    var antes = { direccion: e.direccion, distrito: e.distrito, referencia: e.referencia, tipoLocal: e.tipoLocal };
    e.cambiosDeLocal = (e.cambiosDeLocal || []).concat([{ fecha: hoy, de: antes, a: c.datos, motivos: c.motivos }]);
    if (e.ubicacion && (!c.ubicacion || c.ubicacion.lat !== e.ubicacion.lat || c.ubicacion.lng !== e.ubicacion.lng)) e.ubicacionesAnteriores = (e.ubicacionesAnteriores || []).concat([{ lat: e.ubicacion.lat, lng: e.ubicacion.lng, hasta: hoy }]);
    for (var k in c.datos) e[k] = c.datos[k];
    e.ubicacion = c.ubicacion;
    estado.avisos.forEach(function (a) {
      if (a.empresaId !== e.id || a.estado !== 'activo' || !a.lugar || a.lugar.direccion !== antes.direccion) return;
      a.lugar.direccion = c.datos.direccion; a.lugar.distrito = c.datos.distrito; a.lugar.referencia = c.datos.referencia; a.distrito = c.datos.distrito;
    });
    e.cambioDeLocal = null;
  }

  // ---------- Las sugerencias: lo que el negocio escribe cuando no está en la lista ----------
  // Qué tipo de alerta merece un mensaje: pide plata, o quiere llevar la conversación a otro canal.
  function alertaDe(texto) {
    if (tieneFrase(texto, D.frasesDeEstafa)) return 'pago';
    if (tieneFrase(texto, D.frasesDeOtroCanal)) return 'canal';
    return null;
  }
  function claveDeSugerencia(texto) {
    return normalizar(texto).replace(/[^a-z0-9 ]/g, ' ').split(' ').filter(Boolean).map(function (w) { w = D.sinonimosOficio[w] || w; return w.length > 3 ? w.replace(/(es|s)$/, '') : w; }).join(' ');
  }
  function sugerir(tipo, texto, empresaId, personaId) {
    var t = String(texto || '').trim().replace(/\s+/g, ' ').slice(0, 60);
    var clave = claveDeSugerencia(t);
    if (clave.length < 3) return null;
    var catalogo = tipo === 'rubro' ? D.rubros : tipo === 'oficio' ? D.oficios.filter(function (o) { return o.clave !== 'otro'; }).map(function (o) { return o.nombre; }) : D.verificacion.cargos.map(function (c) { return c.texto; });
    var palabras = clave.split(' ');
    var yaEsta = catalogo.some(function (x) {
      var c = claveDeSugerencia(x);
      // «Costurera» ya está en «Confección y costura»: las palabras de lo escrito están dentro del nombre.
      return c === clave || (tipo === 'oficio' && palabras.every(function (w) { return c.split(' ').indexOf(w) !== -1; }));
    });
    if (yaEsta) return { duplicado: true, texto: t };
    if (!estado.sugerencias) estado.sugerencias = [];
    var s = estado.sugerencias.filter(function (x) { return x.tipo === tipo && x.clave === clave; })[0];
    if (!s) {
      s = { id: nuevoId('s'), tipo: tipo, clave: clave, textos: [], empresas: [], personas: [], descartada: !!tieneFrase(t, D.sugerencias.prohibidas) };
      estado.sugerencias.push(s);
    }
    if (s.textos.indexOf(t) === -1) s.textos.push(t);
    if (empresaId && s.empresas.indexOf(empresaId) === -1) s.empresas.push(empresaId);
    if (personaId) { s.personas = s.personas || []; if (s.personas.indexOf(personaId) === -1) s.personas.push(personaId); }
    return s;
  }
  // La cola del equipo: lo que ya lo piden varios negocios distintos, y lo que se descartó solo.
  function colaDeSugerencias() {
    return (estado.sugerencias || []).map(function (s) {
      var personas = (s.personas || []).length;
      return { id: s.id, tipo: s.tipo, textos: s.textos, negocios: s.empresas.length, personas: personas, descartada: s.descartada,
        paraRevisar: !s.descartada && s.empresas.length >= D.sugerencias.negociosParaRevisar && (s.tipo !== 'oficio' || personas >= D.sugerencias.personasParaRevisar) };
    });
  }


  // ---------- La valoración de quien trabajó con un negocio (fase 1) ----------
  // La relación empieza el día que se contrata y la cierra el negocio, o la persona con un
  // plazo para que el negocio la dispute. Solo se valora una relación de al menos 30 días,
  // dentro de los 14 días desde que el cierre vale. Las dos valoraciones se publican a la vez,
  // o la que haya cuando vence el plazo: nadie ve lo que puso la otra parte antes (doble ciego).
  function relacionDe(p) {
    if (!p || p.etapa !== 'contratado') return null;
    // La relación empieza el primer día de trabajo que quedó al contratar (Su próximo paso, 6-dic-2026).
    // Desde v11 se guarda al contratar, con lo acordado y la llegada; una de antes queda como cumplida.
    if (!p.relacion) migrar({ postulaciones: [p] });
    return p.relacion;
  }
  function diasDeRelacion(r) { return (r.fin != null ? r.fin : estado.hoy) - r.inicio; }
  function valoracionDe(postulacionId, lado) {
    return (estado.valoraciones || []).filter(function (v) { return v.postulacionId === postulacionId && v.lado === lado; })[0] || null;
  }
  // Quien pide el cierre es «negocio» (vale al momento) o «persona» (espera el plazo para disputar).
  function pedirCierre(p, quien, fin, motivo) {
    var V = D.valoracion, base = relacionDe(p);
    var r = { estado: 'pedida', inicio: base.inicio, fin: fin, motivo: motivo, pidio: quien, pedida: estado.hoy, validaEl: estado.hoy + V.diasParaDisputar };
    // Lo del primer día (lo acordado, la llegada, los avisos) sigue con la relación.
    ['acuerdo', 'llegada', 'avisos', 'alta', 'seguimiento'].forEach(function (k) { if (base[k] !== undefined) r[k] = base[k]; });
    if (quien === 'negocio') { r.estado = 'cerrada'; r.cerrada = estado.hoy; r.ventanaHasta = estado.hoy + V.plazoDias; delete r.validaEl; }
    p.relacion = r;
    return r;
  }
  function confirmarCierre(p, dia) {
    var r = p.relacion; r.estado = 'cerrada'; r.cerrada = dia; r.ventanaHasta = dia + D.valoracion.plazoDias; delete r.validaEl;
  }
  function disputarCierre(p) { p.relacion.estado = 'disputada'; p.relacion.disputada = estado.hoy; }
  // Lo que impide valorar, si algo: «corta», «vencida» o null si se puede.
  function motivoSinValoracion(p) {
    var r = relacionDe(p);
    if (!r || r.estado !== 'cerrada') return 'sin_cerrar';
    if (diasDeRelacion(r) < D.valoracion.diasMinimosDeRelacion) return 'corta';
    return null;
  }
  function puedeValorar(p, lado) {
    var r = relacionDe(p);
    return !motivoSinValoracion(p) && estado.hoy <= r.ventanaHasta && !valoracionDe(p.id, lado);
  }
  function publicar(v) {
    if (v.publicada) return;
    v.publicada = true; v.publicadaEl = estado.hoy;
    // Lo que la persona dice del negocio se suma, sin su nombre, a las cifras públicas del negocio.
    if (v.lado === 'persona') {
      var p = postulacion(v.postulacionId);
      estado.opiniones.push({ id: nuevoId('o'), empresaId: aviso(p.avisoId).empresaId, postulacionId: p.id, fecha: estado.hoy, respuestas: v.respuestas });
    }
  }
  function publicarSiCorresponde(p) {
    var r = relacionDe(p);
    if (!r || r.estado !== 'cerrada') return;
    var a = valoracionDe(p.id, 'negocio'), b = valoracionDe(p.id, 'persona');
    if ((a && b) || estado.hoy > r.ventanaHasta) { if (a) publicar(a); if (b) publicar(b); }
  }
  function valorar(p, lado, respuestas, mensaje) {
    var v = { id: nuevoId('v'), postulacionId: p.id, lado: lado, fecha: estado.hoy, respuestas: respuestas, mensaje: lado === 'negocio' ? (mensaje || '') : '', publicada: false, replica: null };
    estado.valoraciones.push(v);
    publicarSiCorresponde(p);
    return v;
  }
  // La respuesta de la persona a lo que el negocio dijo de ella. Solo cuando ya se publicó.
  function responderValoracion(v, texto) { if (v.publicada && !v.replica) v.replica = { texto: texto, fecha: estado.hoy }; }
  // Pasa de día: lo que esperaba un plazo, vale; lo que venció, se publica.
  function aplicarReglasDeValoracion() {
    estado.postulaciones.forEach(function (p) {
      var r = p.relacion;
      if (!r) return;
      if (r.estado === 'pedida' && estado.hoy >= r.validaEl) confirmarCierre(p, r.validaEl);
      publicarSiCorresponde(p);
    });
  }


  // ---------- La campana: los avisos de cada cuenta ----------
  // Se arman del estado, no se guardan: cambia una etapa, llega un mensaje, hay algo que hacer.
  // Dos niveles: «accion» (algo que hacer; sigue ahí mientras esté pendiente) y «novedad».
  // Lo único que se guarda es qué avisos ya abrió cada cuenta y a qué correo quiere que le avisen.
  function fmt(texto, v) { return String(texto).replace(/\{(\w+)\}/g, function (_, k) { return v[k] != null ? v[k] : ''; }); }
  function fechaCorta(dia) { return new Date(dia * DIA_MS).toLocaleDateString(D.pais.idioma, { day: 'numeric', month: 'long', timeZone: 'UTC' }); }
  // 08/01/2027: como se escriben las fechas en todo Coddvisor (EX-19).
  function fechaDelPais(dia) { return new Date(dia * DIA_MS).toLocaleDateString(D.pais.idioma, { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' }); }
  function avisosDe(papel, cuentaId) {
    var V = D.avisos, hoy = estado.hoy, desde = hoy - V.diasQueSeMuestran, lista = [];
    function poner(clave, nivel, tpl, vars, href, fecha, porCorreo) {
      lista.push({ clave: clave, nivel: nivel, titulo: fmt(tpl.titulo, vars), texto: fmt(tpl.texto, vars), href: href, fecha: fecha, correo: nivel === 'accion' || !!porCorreo });
    }
    if (papel === 'postulante') {
      var per = postulanteDeCuenta(cuentaId);
      if (!per) return [];
      estado.postulaciones.filter(function (p) { return p.postulanteId === per.id; }).forEach(function (p) {
        var a = aviso(p.avisoId), e = empresa_(a.empresaId), vars = { empresa: e.nombre, puesto: a.titulo }, href = '#/postulacion/' + p.id;
        p.historial.forEach(function (x) {
          var t = V.etapas[x.etapa];
          if (t && x.fecha >= desde) poner('e:' + p.id + ':' + x.etapa + ':' + x.fecha, 'novedad', t, vars, href, x.fecha, t.correo);
        });
        estado.mensajes.filter(function (m) { return m.postulacionId === p.id && m.de === 'empresa' && m.fecha >= desde; })
          .forEach(function (m) { poner('m:' + m.id, 'novedad', V.persona.mensaje, vars, href, m.fecha, false); });
        if (puedeValorar(p, 'persona')) { var r = relacionDe(p); poner('v:' + p.id, 'accion', V.persona.valorar, { empresa: e.nombre, fecha: fechaCorta(r.ventanaHasta) }, href, r.cerrada); }
        avisosDePrimerDia(p, 'persona', poner);
        avisosDeOferta(p, 'persona', poner);
        var vn = valoracionDe(p.id, 'negocio');
        if (vn && vn.publicada && vn.publicadaEl >= desde) poner('vp:' + vn.id, 'novedad', V.persona.publicada, vars, href, vn.publicadaEl, false);
      });
      // Una empresa la invitó a postular: es algo para hacer hasta que responde o el aviso cierra.
      (estado.invitaciones || []).filter(function (i) { return i.postulanteId === per.id && i.estado === 'enviada'; }).forEach(function (i) {
        var av = aviso(i.avisoId);
        if (!av || av.estado !== 'activo') return;
        poner('i:' + i.id, 'accion', V.persona.invitacion, { empresa: empresa_(av.empresaId).nombre, puesto: av.titulo }, '#/aviso/' + av.id, i.fecha);
      });
    } else {
      var emp = empresaDeCuenta(cuentaId), porAviso = {};
      if (!emp) return [];
      estado.postulaciones.forEach(function (p) {
        var a = aviso(p.avisoId);
        if (a.empresaId !== emp.id) return;
        var pe = postulante(p.postulanteId), vars = { persona: pe.nombre, puesto: a.titulo }, href = '#/empresa/postulante/' + p.id;
        // Quienes esperan y quienes escribieron van en una fila por aviso, sin nombres, como en «Por resolver» del
        // Inicio (R56, decisión de FA del 30-dic-2026).
        var suyo = porAviso[a.id] || (porAviso[a.id] = { aviso: a, esperan: 0, limite: null, escribieron: 0 });
        if (p.etapa === 'nueva') {
          var limite = p.fecha + D.parametros.plazoRespuestaDias;
          if (limite >= hoy) { suyo.esperan++; if (suyo.limite === null || limite < suyo.limite) suyo.limite = limite; }
        }
        if (p.etapa === 'interesa' && hoy - desdeQueInteresa(p) >= C.diasParaDecidirTrasMeInteresa - 1) poner('d:' + p.id, 'accion', V.empresa.decidir, { persona: pe.nombre, puesto: a.titulo, fecha: fechaCorta(desdeQueInteresa(p) + C.diasParaDecidirTrasMeInteresa) }, href, hoy);
        var ultimo = estado.mensajes.filter(function (m) { return m.postulacionId === p.id; }).pop();
        if (ultimo && ultimo.de === 'postulante') suyo.escribieron++;
        if (puedeValorar(p, 'negocio')) { var r = relacionDe(p); poner('v:' + p.id, 'accion', V.empresa.valorar, { persona: pe.nombre, fecha: fechaCorta(r.ventanaHasta) }, href, r.cerrada); }
        var r2 = p.relacion;
        if (r2 && r2.estado === 'pedida' && r2.pidio === 'persona') poner('c:' + p.id, 'accion', V.empresa.cierre, { persona: pe.nombre, fecha: fechaCorta(r2.validaEl) }, href, r2.pedida);
        avisosDePrimerDia(p, 'negocio', poner);
        avisosDeOferta(p, 'negocio', poner);
        var vp = valoracionDe(p.id, 'persona');
        if (vp && vp.publicada && vp.publicadaEl >= desde) poner('vp:' + vp.id, 'novedad', V.empresa.publicada, vars, href, vp.publicadaEl, false);
      });
      Object.keys(porAviso).forEach(function (id) {
        var x = porAviso[id], ver = '#/empresa/aviso/' + id;
        if (x.esperan) poner('n:' + id, 'accion', x.esperan === 1 ? V.empresa.espera : V.empresa.esperan, { n: x.esperan, puesto: x.aviso.titulo, fecha: fechaDelPais(x.limite) }, ver, hoy);
        if (x.escribieron) poner('m:' + id, 'accion', x.escribieron === 1 ? V.empresa.escribio : V.empresa.escribieron, { n: x.escribieron, puesto: x.aviso.titulo }, ver, hoy);
      });
      if (emp.cambioDeLocal) poner('l:' + emp.id + ':' + emp.cambioDeLocal.fecha, 'novedad', V.empresa.local, {}, '#/empresa/datos', emp.cambioDeLocal.fecha, false);
      if (enRevision(emp)) poner('r:' + emp.id + ':' + emp.verificacion.enviada, 'novedad', V.empresa.verificacion, {}, '#/empresa/datos', emp.verificacion.enviada, false);
      var ciclo = cicloActual(emp.id);
      if (ciclo.pagado && ciclo.hasta - hoy <= D.parametros.avisoAntesDeVencerDias) poner('pl:' + emp.id + ':' + ciclo.hasta, 'accion', V.empresa.plan, { fecha: fechaCorta(ciclo.hasta) }, '#/empresa/planes', hoy);
    }
    return lista.sort(function (a, b) { return (a.nivel === 'accion' ? 0 : 1) - (b.nivel === 'accion' ? 0 : 1) || b.fecha - a.fecha; });
  }
  // ---------- Invitar a una persona guardada a un aviso ----------
  function invitacionDe(postulanteId, avisoId) {
    return (estado.invitaciones || []).filter(function (i) { return i.postulanteId === postulanteId && i.avisoId === avisoId; })[0] || null;
  }
  function invitacionesDeEmpresa(empresaId, postulanteId) {
    return (estado.invitaciones || []).filter(function (i) { return i.empresaId === empresaId && i.postulanteId === postulanteId; });
  }
  // Devuelve {ok} o {error}: aviso, repetida, ya_postulo, limite, alerta o discrimina.
  function invitar(empresaId, avisoId, postulanteId, mensaje) {
    var av = aviso(avisoId), texto = String(mensaje || '').trim().slice(0, D.parametros.largoMensajeInvitacion);
    if (!av || av.empresaId !== empresaId || av.estado !== 'activo') return { error: 'aviso' };
    if (invitacionDe(postulanteId, avisoId)) return { error: 'repetida' };
    if (estado.postulaciones.some(function (p) { return p.avisoId === avisoId && p.postulanteId === postulanteId && p.etapa !== 'retirada'; })) return { error: 'ya_postulo' };
    var hoy = (estado.invitaciones || []).filter(function (i) { return i.empresaId === empresaId && i.fecha === estado.hoy; }).length;
    if (hoy >= D.parametros.maxInvitacionesPorDia) return { error: 'limite' };
    var alerta = alertaDe(texto);
    if (alerta) return { error: 'alerta', tipo: alerta };
    if (tieneFrase(texto, D.frasesDeContactoDirecto)) return { error: 'alerta', tipo: 'canal' };
    if (tieneFrase(texto, D.frasesQueDiscriminan)) return { error: 'discrimina' };
    if (!estado.invitaciones) estado.invitaciones = [];
    var inv = { id: nuevoId('i'), empresaId: empresaId, avisoId: avisoId, postulanteId: postulanteId, fecha: estado.hoy, mensaje: texto, estado: 'enviada' };
    estado.invitaciones.push(inv);
    return { ok: true, invitacion: inv };
  }
  // Al postular, la invitación se cumple. Devuelve si había una.
  function consumirInvitacion(postulanteId, avisoId) {
    var i = invitacionDe(postulanteId, avisoId);
    if (!i || i.estado !== 'enviada') return false;
    i.estado = 'postulo';
    return true;
  }
  function responderInvitacion(postulanteId, avisoId, nuevoEstado) {
    var i = invitacionDe(postulanteId, avisoId);
    if (i && i.estado === 'enviada') i.estado = nuevoEstado;
  }
  function leidosDe(cuentaId) { return (estado.leidos && estado.leidos[cuentaId]) || []; }
  function sinLeer(lista, cuentaId) { var l = leidosDe(cuentaId); return lista.filter(function (x) { return x.nivel === 'accion' || l.indexOf(x.clave) === -1; }); }
  function marcarLeidos(cuentaId, claves) {
    if (!estado.leidos) estado.leidos = {};
    var l = estado.leidos[cuentaId] || [];
    claves.forEach(function (c) { if (l.indexOf(c) === -1) l.push(c); });
    estado.leidos[cuentaId] = l;
    guardar();
  }
  function canalDe(cuentaId) { return (estado.canales && estado.canales[cuentaId]) || { activo: false, correo: '' }; }
  function guardarCanal(cuentaId, activo, correo) {
    if (!estado.canales) estado.canales = {};
    estado.canales[cuentaId] = { activo: !!activo, correo: correo || '' };
    guardar();
  }


  // ---------- Planes, derechos, pagos, equipo y cifras de cada aviso ----------
  // Lo que cada plan permite es un derecho (un dato del plan): el programa pregunta por el
  // derecho, nunca por el nombre del plan. Lo que ningún plan cobra no es un derecho: es regla.
  function derecho(empresaId, clave) {
    var plan = cicloActual(empresaId).plan;
    return plan.derechos ? plan.derechos[clave] : undefined;
  }
  function planDeLaEmpresa(empresaId) { return cicloActual(empresaId).plan; }
  // Anota un intento de pago. Solo un pago «pagado» lleva comprobante; uno «pendiente» lo recibe al
  // confirmarse, y uno «fallido» nunca. Nada se borra: un intento fallido queda a la vista.
  function siguienteComprobante(tipo) {
    var c = D.comprobantes.filter(function (x) { return x.clave === tipo; })[0] || D.comprobantes[0];
    estado.correlativos[c.clave] = (estado.correlativos[c.clave] || 0) + 1;
    return { tipo: c.clave, serie: c.serie, numero: String(estado.correlativos[c.clave]).padStart(8, '0') };
  }
  function registrarPago(empresaId, o) {
    var pago = { id: nuevoId('pg'), empresaId: empresaId, fecha: o.fecha != null ? o.fecha : estado.hoy, concepto: o.concepto, monto: o.monto, medio: o.medio,
      estado: o.estado, tipo: o.tipo || 'suelta', pedido: o.pedido || null, comprobante: null, comprobanteTipo: o.comprobanteTipo || 'boleta', motivo: o.motivo || null };
    if (o.estado === 'pagado') pago.comprobante = siguienteComprobante(pago.comprobanteTipo);
    estado.pagos.push(pago);
    return pago;
  }
  function pagosDe(empresaId) {
    return estado.pagos.filter(function (x) { return x.empresaId === empresaId; }).sort(function (a, b) { return b.fecha - a.fecha || estado.pagos.indexOf(b) - estado.pagos.indexOf(a); });
  }
  // Una transferencia se confirma después: recién ahí empieza el plan que se pagó.
  function confirmarPago(pagoId) {
    var pago = estado.pagos.filter(function (x) { return x.id === pagoId; })[0];
    if (!pago || pago.estado !== 'pendiente') return null;
    pago.estado = 'pagado'; pago.confirmado = estado.hoy; pago.comprobante = siguienteComprobante(pago.comprobanteTipo);
    var ped = pago.pedido;
    if (ped && ped.clase === 'plan') {
      var ciclo = cicloActual(pago.empresaId);
      var desde = ped.tipo === 'renovacion' && ciclo.pagado ? ciclo.hasta : estado.hoy;
      estado.suscripciones.push({ id: nuevoId('s'), empresaId: pago.empresaId, plan: ped.plan, desde: desde, hasta: desde + D.parametros.diasDelPlanPagado, monto: pago.monto, tipo: ped.tipo, fecha: estado.hoy, pagoId: pago.id });
    }
    return pago;
  }
  // El equipo: quien abrió el negocio cuenta como una persona. Invitar usa un lugar del derecho; quitar
  // lo archiva y libera el lugar.
  function equipoDe(empresaId) {
    return estado.equipo.filter(function (m) { return m.empresaId === empresaId; });
  }
  function cupoDeEquipo(empresaId) {
    var total = derecho(empresaId, 'personasQueRevisan') || 1;
    var usados = 1 + equipoDe(empresaId).filter(function (m) { return m.estado !== 'quitado'; }).length;
    return { usados: usados, total: total, quedan: Math.max(0, total - usados) };
  }
  function invitarAlEquipo(empresaId, nombre, correo) {
    if (!cupoDeEquipo(empresaId).quedan) return null;
    var m = { id: nuevoId('m'), empresaId: empresaId, nombre: nombre, correo: correo, estado: 'invitado', desde: estado.hoy };
    estado.equipo.push(m);
    return m;
  }
  function quitarDelEquipo(id) { var m = estado.equipo.filter(function (x) { return x.id === id; })[0]; if (m) { m.estado = 'quitado'; m.hasta = estado.hoy; } return m; }
  // Cuenta una visita al aviso. Fuera del ciclo de «cambiar»: no es algo que se deshaga.
  function registrarVista(avisoId) { var a = aviso(avisoId); if (a) { a.vistas = (a.vistas || 0) + 1; guardar(); } }
  // Las cifras de un aviso: de las vistas a las postulaciones y cuánto tardó la primera respuesta.
  function cifrasDelAviso(avisoId) {
    var a = aviso(avisoId), ps = postulacionesDeAviso(avisoId);
    var vistas = a.vistas || 0;
    var respondidas = ps.filter(function (p) { return p.movida > p.fecha && ['interesa', 'entrevista', 'contratado', 'descartado', 'reserva'].indexOf(p.etapa) !== -1; });
    var dias = respondidas.length ? respondidas.reduce(function (t, p) { return t + (p.movida - p.fecha); }, 0) / respondidas.length : null;
    var cuenta = function (e) { return ps.filter(function (p) { return p.etapa === e; }).length; };
    return { vistas: vistas, postulaciones: ps.length, porcentaje: vistas ? Math.round(ps.length / vistas * 100) : 0, diasARespuesta: dias, interesa: cuenta('interesa'), entrevista: cuenta('entrevista'), contratado: cuenta('contratado'), sinRespuesta: cuenta('sin_respuesta') };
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

  // ---------- Postular con criterio (talento-postular-con-criterio-y-sellos.md) ----------
  // La persona tiene pocos cupos y elige bien; el negocio que responde le devuelve el cupo.
  // Todo se cuenta al postular, con las fechas de cada postulación: no hay un trabajo de fondo.
  var C = D.criterio;
  function postulacionesDe(postulanteId) { return estado.postulaciones.filter(function (p) { return p.postulanteId === postulanteId; }); }
  // Ocupa un cupo la postulación que el negocio todavía no respondió y no se cerró sola, salvo la
  // que entró a un aviso que esperaba. Un retiro con «Ya no me interesa» lo devuelve a los 2 días.
  // La que se lee terminada por su aviso (vencido, o fuera del plazo para corregir) ya no ocupa: se lee
  // con la hora, sin que nada corra (RF-TAL-23).
  function ocupaCupo(p) {
    if (p.sinCupo) return false;
    if (p.etapa === 'nueva') return lecturaDe(p) === 'nueva' && estado.hoy - p.fecha < D.parametros.plazoRespuestaDias;
    if (p.etapa === 'retirada' && p.retiro) return p.retiro.cupoVuelve > estado.hoy;
    return false;
  }
  // Lo primero que llegue: el plazo de respuesta, el vencimiento del aviso o el fin del plazo para corregir.
  function cuandoVuelve(p) {
    if (p.etapa === 'retirada') return p.retiro.cupoVuelve;
    var a = aviso(p.avisoId);
    return Math.min(p.fecha + D.parametros.plazoRespuestaDias, a.vence, a.estado === 'corrigiendo' ? a.corregirHasta : Infinity);
  }
  function cuposDe(postulanteId) {
    var abiertas = postulacionesDe(postulanteId).filter(ocupaCupo);
    var vuelve = abiertas.map(cuandoVuelve).sort(function (a, b) { return a - b; })[0];
    return { usados: abiertas.length, total: C.cuposActivos, quedan: Math.max(0, C.cuposActivos - abiertas.length), vuelve: vuelve == null ? null : vuelve, abiertas: abiertas };
  }
  // «Este negocio todavía le espera»: a los 2 días de publicado tiene menos de 3 postulantes.
  // Postular ahí no gasta cupo: es lo que lleva gente al negocio nuevo de una ciudad chica.
  function avisoQueEspera(a) {
    if (!a || a.estado !== 'activo' || estado.hoy - a.publicado < C.diasAvisoQueEspera) return false;
    return postulacionesDeAviso(a.id).filter(function (p) { return p.etapa !== 'retirada'; }).length < C.minimoPostulantesAviso;
  }
  function areaCorta(oficioClave) {
    var o = oficioPorClave(oficioClave);
    if (!o) return 'otros';
    var ar = areaDe(o);
    return C.areaCorta[ar.clave] || ar.nombre.toLowerCase();
  }
  // El foco: cuántas postulaciones abiertas tenía y de qué áreas, contando la que envía. Se congela
  // en la copia de la postulación: nunca nombres de empresas ni distritos, nunca el total de cupos.
  function focoCon(abiertas, oficioNuevo) {
    var n = {};
    abiertas.map(function (p) { return aviso(p.avisoId).oficio; }).concat(oficioNuevo ? [oficioNuevo] : []).forEach(function (o) { var k = areaCorta(o); n[k] = (n[k] || 0) + 1; });
    var areas = Object.keys(n).map(function (k) { return { area: k, n: n[k] }; }).sort(function (a, b) { return b.n - a.n || (a.area < b.area ? -1 : 1); });
    return { abiertas: abiertas.length + (oficioNuevo ? 1 : 0), areas: areas, fecha: estado.hoy };
  }
  function focoAlPostular(postulanteId, avisoId) { return focoCon(cuposDe(postulanteId).abiertas, aviso(avisoId).oficio); }
  // Lo que impide postular a un aviso, si algo. Las partes que siguen suman la pausa y el descarte anticipado.
  var frenosDePostular = [];
  function frenoParaPostular(postulanteId, avisoId) {
    for (var i = 0; i < frenosDePostular.length; i++) { var f = frenosDePostular[i](postulanteId, avisoId); if (f) return f; }
    if (gastaCupo(postulanteId, avisoId) && !cuposDe(postulanteId).quedan) return { clase: 'sin_cupo', vuelve: cuposDe(postulanteId).vuelve };
    return null;
  }
  var noGastanCupo = [function (postulanteId, avisoId) { return avisoQueEspera(aviso(avisoId)); }];
  function gastaCupo(postulanteId, avisoId) { return !noGastanCupo.some(function (f) { return f(postulanteId, avisoId); }); }
  // Crea la postulación con su foco congelado. Devuelve {postulacion} o {freno}.
  function crearPostulacion(o) {
    var freno = frenoParaPostular(o.postulanteId, o.avisoId);
    if (freno) return { freno: freno };
    var p = {
      id: nuevoId('q'), avisoId: o.avisoId, postulanteId: o.postulanteId, fecha: estado.hoy, respuestas: o.respuestas || [],
      mensaje: o.mensaje || '', etapa: 'nueva', vista: null, movida: estado.hoy, historial: [{ fecha: estado.hoy, etapa: 'nueva' }],
      nota: { asistio: null }, opinada: false, cv: o.cv || null, documentos: o.documentos || [], opcionId: o.opcionId,
      foco: focoAlPostular(o.postulanteId, o.avisoId), sinCupo: !gastaCupo(o.postulanteId, o.avisoId),
      acepto: loQueAcepta(aviso(o.avisoId), o.opcionId),
    };
    estado.postulaciones.push(p);
    consumirInvitacion(o.postulanteId, o.avisoId);
    return { postulacion: p };
  }
  // Retirar no castiga: el cupo vuelve al instante, salvo «Ya no me interesa».
  function retirarPostulacion(p, motivoClave) {
    var m = C.motivosDeRetiro.filter(function (x) { return x.clave === motivoClave; })[0] || C.motivosDeRetiro[C.motivosDeRetiro.length - 1];
    // Retirar cancela también la entrevista que todavía no ocurre (RF-TAL-09).
    if (citaVigente(p)) cancelarCita(p, 'persona');
    p.retiro = { motivo: m.clave, fecha: estado.hoy, cupoVuelve: estado.hoy + m.diasCupo };
    moverEtapa(p, 'retirada', null);
    if (m.reporte) estado.reportes.push({ id: nuevoId('r'), avisoId: p.avisoId, motivo: m.texto, fecha: estado.hoy, cuentaId: estado.sesion.cuentaId, privado: true });
    return m;
  }

  // ---------- Los tres toques, la pausa y el descarte anticipado ----------
  function desdeQueInteresa(p) {
    var x = p.historial.filter(function (y) { return y.etapa === 'interesa'; }).pop();
    return x ? x.fecha : p.movida;
  }
  function motivoPorClave(clave) { return C.motivosAntes.concat(C.motivosDespues).filter(function (m) { return m.clave === clave; })[0] || null; }
  function huboEntrevista(p) { return p.historial.some(function (x) { return x.etapa === 'entrevista'; }); }
  // Solo los motivos que el aviso respalda: un requisito publicado, la experiencia (si el aviso no
  // acepta personas sin experiencia) o el horario, que todo aviso publica.
  function respaldaElAviso(m, a) {
    if (m.respaldo === 'requisito') return !!(a.requisitos && a.requisitos.length);
    if (m.respaldo === 'experiencia') return !a.sinExperiencia;
    return true;
  }
  function motivosPara(p) {
    var a = aviso(p.avisoId);
    return (huboEntrevista(p) ? C.motivosDespues : C.motivosAntes).filter(function (m) { return respaldaElAviso(m, a); });
  }
  function enMinuscula(t) { return t ? t.charAt(0).toLowerCase() + t.slice(1) : ''; }
  // Lo que lee la persona: el motivo, escrito para ella, y un paso que puede dar. Nunca un rasgo suyo.
  function motivoDichoALaPersona(m, a) {
    var x = m && motivoPorClave(m.clave);
    if (!x) return '';
    var of = oficioPorClave(a.oficio);
    return (x.paraLaPersona || x.texto).split('{requisito}').join(enMinuscula(m.requisito || 'un requisito del aviso')).split('{oficio}').join(enMinuscula(of ? of.nombre : a.titulo));
  }
  function pasoDichoALaPersona(m) { var x = m && motivoPorClave(m.clave); return x && x.paso ? x.paso : ''; }
  function motivoParaLaPersona(p) { return motivoDichoALaPersona(p.motivo, aviso(p.avisoId)); }
  function pasoDelMotivo(p) { return pasoDichoALaPersona(p.motivo); }
  function mensajeDeDescarte(m, a, nombreNegocio) {
    return plantilla(D.mensajes.noEstaVezConMotivo, a.titulo, nombreNegocio).split('{motivo}').join(motivoDichoALaPersona(m, a)).split('{paso}').join(pasoDichoALaPersona(m));
  }
  // El motivo como lo eligió el negocio, para su propio historial.
  function textoMotivo(m) {
    var x = m && motivoPorClave(m.clave);
    if (!x) return '';
    return x.texto + (m.clave === 'requisito' && m.requisito ? ': ' + m.requisito.charAt(0).toLowerCase() + m.requisito.slice(1) : '');
  }
  // El mismo motivo en tercera persona, para el historial que ve el dueño.
  function textoMotivoParaElNegocio(m) {
    var x = m && motivoPorClave(m.clave);
    if (!x) return '';
    return (x.paraElNegocio || x.texto) + (m.clave === 'requisito' && m.requisito ? ': ' + m.requisito.charAt(0).toLowerCase() + m.requisito.slice(1) : '');
  }
  // La entrevista que todavía no ocurre: la propuesta y la aceptada cuya hora no llegó. La que ya pasó queda como está.
  function citaVigente(p) {
    var en = p.entrevista;
    return !!en && (en.situacion === 'propuesta' || (en.situacion === 'aceptada' && !citaYaPaso(en)));
  }
  // Responder después de Me interesa cancela la entrevista vigente igual que cuando la cancela el negocio: si es
  // tarde, cuenta para su sello «Cumple sus citas» (RF-TAL-12, RF-TAL-14). Devuelve cómo se canceló, o null.
  function cancelarCitaVigente(p) { return citaVigente(p) ? cancelarCita(p, 'negocio', D.mensajes.citaCanceladaAlResponder) : null; }
  // ✕ Esta vez no, con su motivo en el mismo gesto. El cupo de la persona vuelve.
  function descartar(p, motivoClave, requisito) {
    var a = aviso(p.avisoId), e = empresa_(a.empresaId);
    cancelarCitaVigente(p);
    p.motivo = { clave: motivoClave, requisito: motivoClave === 'requisito' ? requisito : null };
    moverEtapa(p, 'descartado', mensajeDeDescarte(p.motivo, a, e.nombre));
  }
  // ★ Para la próxima: la persona decide si entra a la lista de reserva. No deja pausa.
  function paraOtraOportunidad(p) {
    var a = aviso(p.avisoId);
    cancelarCitaVigente(p);
    p.reserva = { estado: 'ofrecida', desde: estado.hoy, hasta: estado.hoy + C.diasListaDeReserva };
    moverEtapa(p, 'reserva', plantilla(D.mensajes.otraOportunidad, a.titulo, empresa_(a.empresaId).nombre));
  }
  function responderReserva(p, acepta) { if (p.reserva) { p.reserva.estado = acepta ? 'aceptada' : 'declinada'; p.reserva.respondida = estado.hoy; } }
  function salirDeReserva(p) { if (p.reserva) { p.reserva.estado = 'salio'; p.reserva.salio = estado.hoy; } }
  // La reserva vigente del negocio: solo nombre, oficio y fecha. No es un banco de CV.
  function reservaDe(empresaId) {
    return estado.postulaciones.filter(function (p) { return p.reserva && p.reserva.estado === 'aceptada' && p.reserva.hasta > estado.hoy && aviso(p.avisoId).empresaId === empresaId; });
  }
  // Al publicar el mismo oficio, el sistema invita a toda la reserva vigente. Postular desde ahí no gasta cupo.
  function invitarReserva(a) {
    var n = 0;
    reservaDe(a.empresaId).forEach(function (p) {
      if (aviso(p.avisoId).oficio !== a.oficio || invitacionDe(p.postulanteId, a.id)) return;
      if (!estado.invitaciones) estado.invitaciones = [];
      estado.invitaciones.push({ id: nuevoId('i'), empresaId: a.empresaId, avisoId: a.id, postulanteId: p.postulanteId, fecha: estado.hoy, mensaje: 'Usted está en nuestra lista de reserva. Volvimos a publicar este puesto.', estado: 'enviada', origen: 'reserva' });
      p.reserva.invitada = (p.reserva.invitada || 0) + 1;
      n++;
    });
    return n;
  }
  noGastanCupo.push(function (postulanteId, avisoId) { var i = invitacionDe(postulanteId, avisoId); return !!(i && i.origen === 'reserva' && i.estado === 'enviada'); });

  // La pausa después de un descarte: por oficio y por local, y solo con «más experiencia» o un
  // requisito que falta. Se calcula de los eventos de la postulación, sin una tabla propia.
  function pausasDe(postulanteId) {
    var per = postulante(postulanteId), tiene = (per && per.requisitosQueTiene) || [];
    return postulacionesDe(postulanteId).filter(function (p) { return p.etapa === 'descartado' && p.motivo; }).map(function (p) {
      var a = aviso(p.avisoId), m = motivoPorClave(p.motivo.clave);
      if (!m || m.pausa === 'ninguna') return null;
      if (m.pausa === 'dias') { var hasta = p.movida + C.pausaMismoOficioDias; return hasta > estado.hoy ? { clase: 'pausa', empresaId: a.empresaId, oficio: a.oficio, hasta: hasta, postulacionId: p.id } : null; }
      return tiene.indexOf(p.motivo.requisito) === -1 ? { clase: 'pausa_requisito', empresaId: a.empresaId, oficio: a.oficio, requisito: p.motivo.requisito, postulacionId: p.id } : null;
    }).filter(Boolean);
  }
  frenosDePostular.push(function (postulanteId, avisoId) {
    var a = aviso(avisoId);
    return pausasDe(postulanteId).filter(function (x) { return x.empresaId === a.empresaId && x.oficio === a.oficio && x.postulacionId && aviso(postulacion(x.postulacionId).avisoId).id !== avisoId; })[0] || null;
  });
  function tengoRequisito(postulanteId, requisito) {
    var per = postulante(postulanteId);
    per.requisitosQueTiene = (per.requisitosQueTiene || []).concat([requisito]);
  }
  // «Lo que le pidieron, y cómo conseguirlo»: sus propios motivos, en privado.
  function loQueFrena(postulanteId) {
    var tiene = (postulante(postulanteId).requisitosQueTiene || []), req = {}, exp = 0;
    postulacionesDe(postulanteId).forEach(function (p) {
      if (p.etapa !== 'descartado' || !p.motivo) return;
      if (p.motivo.clave === 'requisito' && p.motivo.requisito && tiene.indexOf(p.motivo.requisito) === -1) req[p.motivo.requisito] = (req[p.motivo.requisito] || 0) + 1;
      if (p.motivo.clave === 'experiencia') exp++;
    });
    return { requisitos: Object.keys(req).map(function (k) { return { requisito: k, n: req[k] }; }), experiencia: exp };
  }

  // El negocio que no quiere volver a recibir a alguien. Solo después de un trato real, de una lista
  // cerrada, vence a los 12 meses y tiene tope por año. No es una lista negra: vale para un solo RUC.
  function huboTratoReal(p) {
    if (p.etapa === 'contratado' || (p.nota && p.nota.asistio)) return true;
    if (p.entrevista && ['llego', 'no_llego'].indexOf(p.entrevista.situacion) !== -1) return true;
    return estado.mensajes.some(function (m) { return m.postulacionId === p.id && m.de === 'postulante'; });
  }
  function descarteAnticipadoDe(empresaId, postulanteId) {
    return (estado.descartesAnticipados || []).filter(function (d) { return d.empresaId === empresaId && d.postulanteId === postulanteId && d.situacion === 'vigente' && d.vence > estado.hoy; })[0] || null;
  }
  function descartesDelAnio(empresaId) { return (estado.descartesAnticipados || []).filter(function (d) { return d.empresaId === empresaId && estado.hoy - d.fecha < 365; }).length; }
  // Devuelve {ok} o {error}: sin_trato, ya, tope.
  function descartarAnticipado(p, motivoClave) {
    var a = aviso(p.avisoId);
    if (!huboTratoReal(p)) return { error: 'sin_trato' };
    if (descarteAnticipadoDe(a.empresaId, p.postulanteId)) return { error: 'ya' };
    // Contra represalias: quien marcó «Llegué y no me recibieron» no puede quedar fuera por eso.
    if (estado.postulaciones.some(function (x) { return x.postulanteId === p.postulanteId && x.entrevista && x.entrevista.situacion === 'no_recibida' && aviso(x.avisoId).empresaId === a.empresaId; })) return { error: 'represalia' };
    var enRevision = descartesDelAnio(a.empresaId) >= C.descarteAnticipado.alAnio;
    if (!estado.descartesAnticipados) estado.descartesAnticipados = [];
    var d = { id: nuevoId('da'), empresaId: a.empresaId, postulanteId: p.postulanteId, motivo: motivoClave, fecha: estado.hoy, vence: estado.hoy + C.descarteAnticipado.meses * 30, situacion: enRevision ? 'en_revision' : 'vigente', postulacionId: p.id };
    estado.descartesAnticipados.push(d);
    return { ok: true, descarte: d };
  }
  // Al vencer cambia de situación: la fila queda.
  function vencerDescartes() { (estado.descartesAnticipados || []).forEach(function (d) { if (d.situacion === 'vigente' && d.vence <= estado.hoy) d.situacion = 'vencido'; }); }
  frenosDePostular.unshift(function (postulanteId, avisoId) {
    var d = descarteAnticipadoDe(aviso(avisoId).empresaId, postulanteId);
    return d ? { clase: 'no_recibe', hasta: d.vence } : null;
  });
  // Lo que el negocio ya decidió antes sobre la persona: «La descartó para Cajero el 12-oct».
  function historialEnEmpresa(empresaId, postulanteId, menos) {
    return postulacionesDe(postulanteId).filter(function (p) { return p.id !== menos && aviso(p.avisoId).empresaId === empresaId && p.etapa === 'descartado'; });
  }

  // ---------- Los compromisos y los seis Sellos Talento (punto 5) ----------
  // Un compromiso es lo que el negocio dice de sí; un sello, lo que mide el sistema o confirma su gente.
  function compromisoDe(e, clave) { return (e.compromisos || {})[clave] || null; }
  function puedeComprometerse(e, clave) {
    var c = compromisoDe(e, clave);
    return !c || c.situacion === 'retirado' && estado.hoy - c.retirado >= D.sellos.mesesParaVolverAComprometerse * 30;
  }
  function firmarCompromiso(e, clave) { e.compromisos = e.compromisos || {}; e.compromisos[clave] = { situacion: 'vigente', firmado: estado.hoy }; }
  // Si lo rompe, se retira de la ficha y no puede volver a firmarlo por 6 meses. Hoy se mide la deuda de respuesta.
  function romperCompromisos() {
    estado.empresas.forEach(function (e) {
      var c = compromisoDe(e, 'responde');
      if (!c || c.situacion !== 'vigente') return;
      var debe = estado.postulaciones.some(function (p) { return p.etapa === 'sin_respuesta' && p.movida >= c.firmado && aviso(p.avisoId).empresaId === e.id; });
      if (debe) { c.situacion = 'retirado'; c.retirado = estado.hoy; c.motivo = 'Dejó postulaciones sin responder en 10 días'; }
    });
  }
  function relleno(t, v) { return t.replace(/\{(\w+)\}/g, function (m, k) { return v[k] === undefined ? '' : v[k]; }); }
  // Cada sello: si se ganó, el hecho y su base; si no, el avance que solo ve el dueño.
  function sellosDe(empresaId) {
    var e = empresa_(empresaId), R = D.sellos.reglas, L = D.sellos.lista, hs = e.hechosSellos || {}, r = {};
    var c = cifraDeRespuesta(empresaId);
    r.responde = c && c.total >= R.respondeMinimo && c.porcentaje >= R.respondeProporcion * 100
      ? { ganado: true, base: relleno(L.responde.base, { dias: c.dias || 1 }) }
      : { ganado: false, avance: c ? 'Responde al ' + c.porcentaje + '%: el sello pide 9 de cada 10.' : 'Todavía hay pocas postulaciones para medirlo.' };
    var pu = hs.puestos || { cerrados: 0, con: 0 };
    r.puestos = pu.cerrados >= R.puestosMinimoCerrados && pu.con / pu.cerrados >= R.puestosProporcion
      ? { ganado: true, base: relleno(L.puestos.base, { con: pu.con, de: pu.cerrados }) }
      : { ganado: false, avance: pu.cerrados < R.puestosMinimoCerrados ? 'Lleva ' + pu.cerrados + ' de ' + R.puestosMinimoCerrados + ' avisos cerrados para medirlo.' : pu.con + ' de ' + pu.cerrados + ' avisos terminaron en contratación: el sello pide la mitad.' };
    // Las citas de antes más las del prototipo: cuenta cuando recibió a la persona y cuando canceló tarde.
    var ci = { con: (hs.citas || {}).con || 0, de: (hs.citas || {}).de || 0 };
    estado.postulaciones.forEach(function (p) {
      if (!p.entrevista || aviso(p.avisoId).empresaId !== empresaId) return;
      if (p.entrevista.situacion === 'llego') { ci.con += 1; ci.de += 1; }
      if (p.entrevista.situacion === 'cancelada_tarde_negocio' || p.entrevista.situacion === 'no_recibida') ci.de += 1;
    });
    // El primer día también es una cita que el negocio cumple o no (Primer día y semana, 6-dic-2026).
    estado.postulaciones.forEach(function (p) {
      if (!p.relacion || aviso(p.avisoId).empresaId !== empresaId) return;
      llegadasDe(p.relacion).forEach(function (l) {
        if (['cumplido', 'tarde'].indexOf(l.situacion) !== -1) { ci.con += 1; ci.de += 1; }
        if (l.situacion === 'no_recibida') ci.de += 1;
      });
    });
    r.citas = ci.de >= R.citasMinimo && ci.con / ci.de >= R.citasProporcion
      ? { ganado: true, base: relleno(L.citas.base, ci) }
      : { ganado: false, avance: ci.de < R.citasMinimo ? 'Lleva ' + ci.de + ' de ' + R.citasMinimo + ' citas para medirlo.' : 'Recibió a la hora a ' + ci.con + ' de ' + ci.de + ': el sello pide 9 de cada 10.' };
    ['planilla', 'sueldo', 'capacita'].forEach(function (k) {
      var x = (hs.gente || {})[k] || { aFavor: 0, enContra: 0, papeles: 0 };
      // Lo que las personas anotaron sin su nombre sobre el sueldo o el horario cuenta solo desde el mínimo de personas.
      if (k === 'sueldo') { var sn = sinNombreDe(empresaId); if (sn >= PS.minimoPersonasSinNombre) x = { aFavor: x.aFavor, enContra: x.enContra + sn, papeles: x.papeles, sinResolver: x.sinResolver }; }
      var de = x.aFavor + x.enContra;
      r[k] = x.aFavor >= R.minimoPersonas && x.aFavor / de >= R.proporcionAFavor && !x.sinResolver
        ? { ganado: true, base: relleno(L[k].base, { con: x.aFavor, papeles: x.papeles ? ', ' + x.papeles + ' con su constancia o su boleta' : '' }) }
        : { ganado: false, avance: x.aFavor < R.minimoPersonas ? 'Van ' + x.aFavor + ' de ' + R.minimoPersonas + ' personas.' : 'Van ' + x.aFavor + ' a favor de ' + de + ': el sello pide 4 de cada 5.' };
    });
    return r;
  }
  function sellosGanados(empresaId) {
    var r = sellosDe(empresaId);
    return D.sellos.filas.reduce(function (l, f) { return l.concat(f.sellos.filter(function (k) { return r[k].ganado; })); }, []);
  }

  // ---------- «Para usted» y el buscador: reglas fijas y explicables (punto 9) ----------
  // Ordenan avisos, nunca personas, y cada aviso dice por qué sale. Ningún pago cambia el orden.
  function respondeATiempo(empresaId) { return sellosDe(empresaId).responde.ganado; }
  function dejaSinRespuesta(empresaId) {
    var desde = estado.hoy - C.orden.diasDeuda;
    return estado.postulaciones.some(function (p) { return p.etapa === 'sin_respuesta' && p.movida > desde && aviso(p.avisoId).empresaId === empresaId; });
  }
  function porQueSale(a, per) {
    var O = C.orden, pts = 0, razones = [], primero = null, l = a.lugar || {};
    if (per.oficios.indexOf(a.oficio) !== -1) { pts += O.puntos.oficio; razones.push(O.razones.oficio); }
    if ([per.distrito].concat(per.distritosPosibles || []).indexOf(l.distrito || a.distrito) !== -1) { pts += O.puntos.cerca; razones.push(O.razones.cerca); }
    var jornadas = opcionesDe(a).map(function (o) { return o.jornada; });
    if ((per.jornadaBusca || []).some(function (j) { return jornadas.indexOf(j) !== -1; })) { pts += O.puntos.horario; razones.push(O.razones.horario); }
    if (avisoQueEspera(a)) { pts += O.puntos.espera; razones.push(O.razones.espera); }
    if (respondeATiempo(a.empresaId)) { var c = cifraDeRespuesta(a.empresaId); pts += O.puntos.responde; primero = relleno(O.primero, { dias: c.dias + (c.dias === 1 ? ' día' : ' días') }); }
    if (dejaSinRespuesta(a.empresaId)) pts += O.puntos.deuda;
    return { puntos: pts, razones: razones, primero: primero };
  }
  // El buscador: el registro tributario activo, que suela responder y la última renovación, en ese orden.
  function ordenDelBuscador(lista) {
    var memo = {};
    function datos(a) {
      if (!memo[a.empresaId]) memo[a.empresaId] = { ruc: conRuc(empresa_(a.empresaId)) ? 1 : 0, responde: respondeATiempo(a.empresaId) ? 1 : 0, deuda: dejaSinRespuesta(a.empresaId) ? 1 : 0 };
      return memo[a.empresaId];
    }
    return lista.slice().sort(function (x, y) {
      var dx = datos(x), dy = datos(y);
      return dy.ruc - dx.ruc || dy.responde - dx.responde || dx.deuda - dy.deuda || y.publicado - x.publicado;
    });
  }

  // ---------- Habilidades confirmadas (punto 7) ----------
  // Las confirma solo quien la vio trabajar: un negocio que la contrató por Talento, hasta 3 por vez.
  // Un compañero confirma el hecho, no el nivel: «Trabajamos juntos en tal lugar».
  function confirmacionesDe(per) { return per.confirmaciones || []; }
  function puedeConfirmar(p) { return p.etapa === 'contratado' && !confirmacionesDe(postulante(p.postulanteId)).some(function (c) { return c.tipo === 'negocio' && c.empresaId === aviso(p.avisoId).empresaId; }); }
  function confirmarHabilidades(p, habilidades) {
    var per = postulante(p.postulanteId);
    per.confirmaciones = confirmacionesDe(per).concat([{ id: nuevoId('cf'), tipo: 'negocio', empresaId: aviso(p.avisoId).empresaId, habilidades: habilidades.slice(0, D.criterio.confirmaciones.maxHabilidades), fecha: estado.hoy }]);
  }
  function companerosDe(per) { return confirmacionesDe(per).filter(function (c) { return c.tipo === 'companero'; }); }
  function pedirCompanero(per, datos) {
    if (companerosDe(per).length >= D.criterio.confirmaciones.maxCompaneros) return { error: 'tope' };
    var c = { id: nuevoId('cf'), tipo: 'companero', nombre: datos.nombre, lugar: datos.lugar, desde: datos.desde, hasta: datos.hasta, situacion: 'pedida', fecha: estado.hoy };
    per.confirmaciones = confirmacionesDe(per).concat([c]);
    return { ok: true, confirmacion: c };
  }
  // En el prototipo, el compañero confirma desde aquí. En el sistema, desde su propia cuenta con historia.
  function confirmaCompanero(per, id) { confirmacionesDe(per).forEach(function (c) { if (c.id === id) { c.situacion = 'confirmada'; c.fecha = estado.hoy; } }); }
  // Se borra si cualquiera de los dos pide que lo olviden.
  function olvidarConfirmacion(per, id) { per.confirmaciones = confirmacionesDe(per).filter(function (c) { return c.id !== id; }); }

  // ---------- Mi gente de temporada (punto 3) ----------
  function miGenteDe(empresaId) { return (estado.miGente || []).filter(function (g) { return g.empresaId === empresaId && ['ofrecida', 'aceptada'].indexOf(g.situacion) !== -1; }); }
  function miGenteDePersona(postulanteId) { return (estado.miGente || []).filter(function (g) { return g.postulanteId === postulanteId && ['ofrecida', 'aceptada'].indexOf(g.situacion) !== -1; }); }
  function enMiGente(empresaId, postulanteId) { return miGenteDe(empresaId).filter(function (g) { return g.postulanteId === postulanteId; })[0] || null; }
  function ofrecerMiGente(p) {
    var a = aviso(p.avisoId);
    (estado.miGente = estado.miGente || []).push({ id: nuevoId('mg'), empresaId: a.empresaId, postulanteId: p.postulanteId, oficio: a.oficio, situacion: 'ofrecida', desde: estado.hoy, hasta: null, postulacionId: p.id });
  }
  function responderMiGente(id, acepta) {
    (estado.miGente || []).forEach(function (g) {
      if (g.id !== id) return;
      g.situacion = acepta ? 'aceptada' : 'declinada';
      if (acepta) g.hasta = estado.hoy + D.criterio.miGente.meses * 30;
    });
  }
  function renovarMiGente(id) { (estado.miGente || []).forEach(function (g) { if (g.id === id) g.hasta = estado.hoy + D.criterio.miGente.meses * 30; }); }
  function salirDeMiGente(id) { (estado.miGente || []).forEach(function (g) { if (g.id === id) g.situacion = 'salio'; }); }
  function vencerMiGente() { (estado.miGente || []).forEach(function (g) { if (g.situacion === 'aceptada' && g.hasta <= estado.hoy) g.situacion = 'vencida'; }); }
  // «Llamar a mi gente»: una invitación sin publicar, sin gastar publicación ni cupo.
  function llamarMiGente(empresaId, oficioClave, cuando, mensaje) {
    var gente = miGenteDe(empresaId).filter(function (g) { return g.situacion === 'aceptada' && g.oficio === oficioClave; });
    if (!gente.length) return { error: 'nadie' };
    var l = { id: nuevoId('ll'), empresaId: empresaId, oficio: oficioClave, cuando: cuando, mensaje: mensaje, fecha: estado.hoy, respuestas: {} };
    gente.forEach(function (g) { l.respuestas[g.postulanteId] = 'espera'; });
    (estado.llamados = estado.llamados || []).push(l);
    return { ok: true, llamado: l };
  }
  function llamadosDe(empresaId) { return (estado.llamados || []).filter(function (l) { return l.empresaId === empresaId; }); }
  function llamadosParaPersona(postulanteId) { return (estado.llamados || []).filter(function (l) { return l.respuestas[postulanteId] !== undefined; }); }
  function responderLlamado(id, postulanteId, respuesta) { (estado.llamados || []).forEach(function (l) { if (l.id === id) l.respuestas[postulanteId] = respuesta; }); }

  // ---------- La cita (talento-postular-con-criterio-y-sellos.md, punto 4) ----------
  // El negocio ofrece un día, un rango y cada cuántos minutos; la persona elige la hora.
  // Las horas se cuentan en minutos desde el día 0, con «ahora» a la hora fija del reloj del prototipo.
  function minutosDe(hhmm) { var x = String(hhmm || '0:0').split(':'); return Number(x[0]) * 60 + Number(x[1]); }
  function diaDeFecha(iso) { return Math.round(new Date(iso + 'T00:00:00Z').getTime() / 86400000); }
  // estado.hora: los minutos del día que eligió el panel de prueba («Momento»). Sin ella, la hora fija del reloj.
  function ahoraEnMinutos() { return estado.hoy * 1440 + (estado.hora != null ? estado.hora : D.criterio.cita.horaDelRelojDelPrototipo * 60); }
  function horariosDe(en) {
    var l = [], fin = minutosDe(en.hasta), paso = Number(en.cada) || 30;
    for (var m = minutosDe(en.desde); m + paso <= fin || (m < fin && !l.length); m += paso) l.push(('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + m % 60).slice(-2));
    return l;
  }
  // Una hora que ya eligió otra persona para el mismo negocio y el mismo día no se ofrece de nuevo.
  function horariosLibres(p) {
    var en = p.entrevista, emp = aviso(p.avisoId).empresaId;
    var tomadas = estado.postulaciones.filter(function (x) { return x.id !== p.id && x.entrevista && x.entrevista.hora && x.entrevista.dia === en.dia && ['aceptada', 'llego'].indexOf(x.entrevista.situacion) !== -1 && aviso(x.avisoId).empresaId === emp; }).map(function (x) { return x.entrevista.hora; });
    return horariosDe(en).filter(function (hh) { return tomadas.indexOf(hh) === -1; });
  }
  function momentoDeCita(en) { return diaDeFecha(en.dia) * 1440 + minutosDe(en.hora || en.desde); }
  // Cancelar sin costo: hasta 24 horas antes, o hasta la mitad del tiempo entre la invitación y la
  // cita, lo que sea menor. Así «venga mañana a las 9» no queda siempre «tarde».
  function horasSinCosto(en) {
    var invitada = en.invitada * 1440 + D.criterio.cita.horaDelRelojDelPrototipo * 60;
    return Math.min(D.criterio.cita.horasParaCancelarSinCosto, (momentoDeCita(en) - invitada) / 2 / 60);
  }
  function horasParaLaCita(en) { return (momentoDeCita(en) - ahoraEnMinutos()) / 60; }
  function emergenciasUsadas(per) { return (per.emergencias || []).filter(function (d) { return d > estado.hoy - 365; }).length; }
  function codigoDeLlegada() { return String(1000 + Math.floor(Math.random() * 9000)); }
  function proponerCita(p, datos) {
    p.entrevista = { situacion: 'propuesta', dia: datos.dia, desde: datos.desde, hasta: datos.hasta, cada: Number(datos.cada), lugar: datos.lugar, escalones: !!datos.escalones, codigo: codigoDeLlegada(), invitada: estado.hoy };
    return p.entrevista;
  }
  function necesitaConfirmarCelular(per) { return !per.celularVerificado; }
  function elegirHora(p, hora, ajuste) {
    var en = p.entrevista, per = postulante(p.postulanteId);
    en.hora = hora; en.situacion = 'aceptada'; en.aceptada = estado.hoy; en.ajuste = ajuste || null;
    if (ajuste) en.ajusteRespuesta = null;
    agregarMensaje(p.id, 'sistema', per.nombre + ' eligió su hora: las ' + hora + '.' + (ajuste ? ' Pide un ajuste: «' + ajuste + '».' : ''));
  }
  function confirmarCita(p) { p.entrevista.confirmada = estado.hoy; agregarMensaje(p.id, 'sistema', postulante(p.postulanteId).nombre + ' confirmó que va a la entrevista.'); }
  // Devuelve cómo se canceló: 'gratis', 'emergencia' o 'tarde' (pesa la mitad de no ir).
  // texto: el mensaje para la persona, si no es el de siempre (al responderle, no hay otros horarios que proponer).
  function cancelarCita(p, quien, texto) {
    var en = p.entrevista, per = postulante(p.postulanteId), como;
    if (quien === 'negocio') {
      como = en.hora && horasParaLaCita(en) < horasSinCosto(en) ? 'tarde' : 'gratis';
      en.situacion = como === 'tarde' ? 'cancelada_tarde_negocio' : 'cancelada_negocio';
      en.alResponder = !!texto;
      agregarMensaje(p.id, 'sistema', texto || 'El negocio canceló la cita. Le propondrá otros horarios o le escribirá por aquí.');
      return como;
    }
    if (!en.hora || horasParaLaCita(en) >= horasSinCosto(en)) como = 'gratis';
    else if (emergenciasUsadas(per) < D.criterio.cita.emergenciasSinCosto) { como = 'emergencia'; per.emergencias = (per.emergencias || []).concat([estado.hoy]); }
    else como = 'tarde';
    en.situacion = como === 'tarde' ? 'cancelada_tarde' : 'cancelada';
    en.cancelada = estado.hoy;
    agregarMensaje(p.id, 'sistema', per.nombre + ' avisó que no podrá ir a la entrevista. El negocio puede proponerle otros horarios.');
    return como;
  }
  function citaYaPaso(en) { return en && en.hora && horasParaLaCita(en) <= 0; }
  function marcarLlegada(p, quien) {
    var en = p.entrevista;
    en.situacion = 'llego'; en.llego = estado.hoy; en.llegoPor = quien;
    p.nota.asistio = 'si';
    agregarMensaje(p.id, 'sistema', quien === 'negocio' ? 'El negocio anotó que ' + postulante(p.postulanteId).nombre + ' llegó a la entrevista.' : postulante(p.postulanteId).nombre + ' llegó a la entrevista con su código.');
  }
  // El plantón: nada se aplica sin que la persona haya visto antes la regla, y eso queda anotado.
  // La segunda y la tercera falta se cuentan dentro de la reincidencia (D.criterio.cita.asistencia).
  function plantonesDe(per) {
    var desde = estado.hoy - AS.reincidenciaMeses * AS.diasPorMes;
    return estado.postulaciones.filter(function (p) { return p.postulanteId === per.id && p.entrevista && p.entrevista.situacion === 'no_llego' && !p.entrevista.disputa && !p.entrevista.insegura && p.entrevista.marcada > desde; });
  }
  function marcarNoLlego(p) {
    var en = p.entrevista, per = postulante(p.postulanteId);
    en.situacion = 'no_llego'; en.marcada = estado.hoy;
    p.nota.asistio = 'no';
    var n = plantonesDe(per).length;
    en.consecuencia = !per.vioReglaPlanton ? 'aviso' : n >= 3 ? 'revision' : n >= 2 ? 'senal' : 'aviso';
    if (en.consecuencia === 'revision') (estado.reportes = estado.reportes || []).push({ id: nuevoId('r'), tipo: 'plantones', postulanteId: per.id, fecha: estado.hoy, situacion: 'en_revision' });
    return en.consecuencia;
  }
  function vioReglaPlanton(per) { per.vioReglaPlanton = estado.hoy; }
  function disputarPlanton(p) { p.entrevista.disputa = { fecha: estado.hoy, situacion: 'en_revision' }; }
  // «No fui porque no me sentí segura»: nunca es plantón, el negocio no lo ve y abre un reporte privado.
  function noMeSentiSegura(p) {
    p.entrevista.insegura = estado.hoy;
    (estado.reportes = estado.reportes || []).push({ id: nuevoId('r'), tipo: 'cita_insegura', postulacionId: p.id, empresaId: aviso(p.avisoId).empresaId, fecha: estado.hoy, situacion: 'en_revision' });
  }
  function asistenciaDe(per) {
    var citas = estado.postulaciones.filter(function (p) { return p.postulanteId === per.id && p.entrevista && ['llego', 'no_llego'].indexOf(p.entrevista.situacion) !== -1 && !p.entrevista.disputa && !p.entrevista.insegura; });
    return { fue: citas.filter(function (p) { return p.entrevista.situacion === 'llego'; }).length, de: citas.length };
  }
  // La asistencia que ve el negocio (decidido el 6-dic-2026). Se guarda todo; se miran solo las últimas
  // citas dentro del tope de meses, lo que llegue primero. Cada cita cumplida reemplaza a la más vieja.
  // Los números son datos (D.criterio.cita.asistencia). Nunca filtra ni ordena personas.
  var AS = D.criterio.cita.asistencia;
  function diaDeLaCita(en) { return en.llego || en.marcada || en.noRecibida || en.cancelada || diaDeFecha(en.dia); }
  function cifraDeCitas(lista, regla) {
    var desde = estado.hoy - AS.topeMeses * AS.diasPorMes;
    var u = lista.filter(function (c) { return c.dia > desde; }).sort(function (x, y) { return y.dia - x.dia; }).slice(0, regla.ultimas), racha = 0;
    while (racha < u.length && u[racha].fue) racha++;
    // Cada falta pesa lo suyo (cancelar tarde, AS.pesoCancelarTarde); la fracción se redondea a favor de quien se mide.
    var x = u.filter(function (c) { return c.fue; }).length;
    var faltas = Math.floor(u.reduce(function (t, c) { return t + (c.fue ? 0 : (c.peso === undefined ? 1 : c.peso)); }, 0));
    return { x: x, n: x + faltas, m: racha, alcanza: u.length >= regla.minimo, conRacha: racha >= regla.racha };
  }
  function asistenciaDePersona(postulanteId) {
    var per = postulante(postulanteId);
    // Cancelar tarde cuenta como media falta, igual que en el espejo del negocio. Las emergencias no
    // llegan aquí: quedan como 'cancelada', sin costo.
    var lista = estado.postulaciones.filter(function (p) { return p.postulanteId === postulanteId && p.entrevista && ['llego', 'no_llego', 'cancelada_tarde'].indexOf(p.entrevista.situacion) !== -1 && !p.entrevista.disputa && !p.entrevista.insegura; })
      .map(function (p) { var sit = p.entrevista.situacion; return { dia: diaDeLaCita(p.entrevista), fue: sit === 'llego', peso: sit === 'cancelada_tarde' ? AS.pesoCancelarTarde : 1 }; });
    // El primer día entra en la cifra que ven otros negocios solo si el dato lo permite (Ley 29733, por revisar).
    if (PS.contarPrimerDiaFuera) lista = lista.concat(citasDePrimerDia(postulanteId));
    return cifraDeCitas(lista.concat((per && per.citasDeAntes) || []), AS.persona);
  }
  // La cifra propia de la persona: sus entrevistas y sus primeros días. Solo la ven ella (y cada negocio, su parte).
  function asistenciaPropia(postulanteId) {
    var per = postulante(postulanteId);
    var lista = estado.postulaciones.filter(function (p) { return p.postulanteId === postulanteId && p.entrevista && ['llego', 'no_llego', 'cancelada_tarde'].indexOf(p.entrevista.situacion) !== -1 && !p.entrevista.disputa && !p.entrevista.insegura; })
      .map(function (p) { var sit = p.entrevista.situacion; return { dia: diaDeLaCita(p.entrevista), fue: sit === 'llego', peso: sit === 'cancelada_tarde' ? AS.pesoCancelarTarde : 1 }; });
    return cifraDeCitas(lista.concat(citasDePrimerDia(postulanteId)).concat((per && per.citasDeAntes) || []), AS.persona);
  }
  // El espejo: el negocio vive la misma regla. Le cuenta no recibir a la hora y cancelar tarde.
  function asistenciaDeNegocio(empresaId) {
    var neg = empresa_(empresaId);
    var lista = estado.postulaciones.filter(function (p) { return p.entrevista && aviso(p.avisoId).empresaId === empresaId && ['llego', 'no_recibida', 'cancelada_tarde_negocio'].indexOf(p.entrevista.situacion) !== -1; })
      .map(function (p) { var sit = p.entrevista.situacion; return { dia: diaDeLaCita(p.entrevista), fue: sit === 'llego', peso: sit === 'cancelada_tarde_negocio' ? AS.pesoCancelarTarde : 1 }; });
    // El primer día cuenta dentro de ese negocio: recibir a la persona, o «no me recibieron».
    estado.postulaciones.forEach(function (p) {
      if (!p.relacion || aviso(p.avisoId).empresaId !== empresaId) return;
      llegadasDe(p.relacion).forEach(function (l) {
        if (['cumplido', 'tarde'].indexOf(l.situacion) !== -1) lista.push({ dia: l.dia != null ? l.dia : p.relacion.inicio, fue: true, peso: 1 });
        if (l.situacion === 'no_recibida') lista.push({ dia: l.dia != null ? l.dia : p.relacion.inicio, fue: false, peso: 1 });
      });
    });
    return cifraDeCitas(lista.concat((neg && neg.citasDeAntes) || []), AS.negocio);
  }
  // «Llegué y no me recibieron»: lo marca la persona pasada la hora. Le cuenta al negocio, nunca a ella.
  function noMeRecibieron(p) {
    var en = p.entrevista;
    en.situacion = 'no_recibida'; en.noRecibida = estado.hoy;
    agregarMensaje(p.id, 'sistema', D.criterio.cita.noMeRecibieron.paraElNegocio.split('{persona}').join(postulante(p.postulanteId).nombre));
  }

  // ---------- Primer día y semana, Entrega 1 (talento-primer-dia-y-semana.md, 6-dic-2026) ----------
  // «El acuerdo de los dos». relacion.acuerdo {confirmadoEl, noCalza[]} y relacion.llegada {situacion,
  // marcoQuien, hora}. Situaciones de la llegada: pendiente, confirmo, aviso_a_tiempo, aviso_tarde,
  // marco_persona, cumplido, tarde, no_llego y no_recibida. La marca del negocio manda; la persona tiene voz:
  // si marca «Ya llegué» y el negocio no responde en horasParaDisputar, vale lo que marcó ella (callar es
  // estar de acuerdo). Si nadie marca nada, a los diasSinMarcaValeLlego vale como llegó.
  // Los momentos se cuentan en minutos desde el día 0, como la cita.
  var CITA_ = D.criterio.cita;
  function hhmm(min) { var m = ((min % 1440) + 1440) % 1440; return ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + m % 60).slice(-2); }
  function horaDelPrimerDia(p) { var pd = primerDiaDe(p); return (pd && pd.hora) || D.proximoPaso.horaPrimerDiaPorDefecto; }
  function inicioEnMinutos(p) { var pd = primerDiaDe(p); return pd.dia * 1440 + minutosDe(horaDelPrimerDia(p)); }
  // Ningún mensaje sale de noche: fuera de la ventana se adelanta al último momento permitido.
  function enVentana(m) {
    var d = Math.floor(m / 1440), min = m - d * 1440;
    var desde = minutosDe(PS.ventanaDeMensajes.desde), hasta = minutosDe(PS.ventanaDeMensajes.hasta);
    if (min > hasta) return d * 1440 + hasta;
    if (min < desde) return (d - 1) * 1440 + hasta;
    return m;
  }
  function momentoVispera(p) { return enVentana(inicioEnMinutos(p) - PS.horasAntesVispera * 60); }
  function momentoManana(p) { return enVentana(inicioEnMinutos(p) - PS.horasAntesManana * 60); }
  function llegadaDe(p) { var r = relacionDe(p); return r ? r.llegada : null; }
  function yaLlego(p) { var l = llegadaDe(p); return !!l && ['cumplido', 'tarde'].indexOf(l.situacion) !== -1; }
  // Un primer día que se sigue: con relación activa y llegada nueva (no las de antes de v11).
  function primerDiaEnCurso(p) { var r = relacionDe(p); return !!(r && r.estado === 'activa' && r.llegada && r.llegada.origen !== 'antes'); }
  function esperaLlegada(p) { var l = llegadaDe(p); return !!l && ['pendiente', 'confirmo'].indexOf(l.situacion) !== -1; }
  // Las llegadas que cuentan para el negocio: la de hoy y las que quedaron atrás al cambiar el primer día
  // (un «no me recibieron» no se borra proponiendo otro día). Las de antes de v11 no cuentan.
  function llegadasDe(r) { return [r.llegada].concat(r.llegadasAnteriores || []).filter(function (l) { return l && l.origen !== 'antes'; }); }
  function noSeVe(r) { var m = D.valoracion.motivosDeCierre.filter(function (x) { return x.clave === r.motivo; })[0]; return !!(r.estado !== 'activa' && m && m.noSeVe); }
  function marcaAhora() { var a = ahoraEnMinutos(); return { minutos: a, dia: estado.hoy, hora: hhmm(a) }; }
  function nombreDe(p) { return postulante(p.postulanteId).nombre; }

  // Contratar con su primer día: la relación empieza ese día, con lo acordado por confirmar y la llegada pendiente.
  function nuevaRelacion(pd) { return { estado: 'activa', inicio: pd.dia, acuerdo: { confirmadoEl: null, noCalza: [] }, llegada: { situacion: 'pendiente' }, avisos: [] }; }
  // El negocio corrige lo acordado o propone otro día: la persona vuelve a confirmar. Lo de antes queda anotado.
  function corregirPrimerDia(p, pd) {
    var r = relacionDe(p), l = r.llegada, antesInicio = r.inicio;
    p.primerDia = pd; r.inicio = pd.dia;
    r.acuerdo.confirmadoEl = null; r.acuerdo.corregido = estado.hoy;
    r.acuerdo.noCalza.forEach(function (n) { if (!n.corregido) n.corregido = estado.hoy; });
    if (['pendiente', 'confirmo', 'aviso_a_tiempo', 'aviso_tarde', 'no_recibida'].indexOf(l.situacion) !== -1) {
      l.dia = l.dia != null ? l.dia : antesInicio;
      (r.llegadasAnteriores = r.llegadasAnteriores || []).push(l);
      r.llegada = { situacion: 'pendiente' };
    }
    agregarMensaje(p.id, 'sistema', fmt(PS.textos.msjCorregido, { negocio: empresa_(aviso(p.avisoId).empresaId).nombre, fecha: fechaCorta(pd.dia), hora: pd.hora || horaDelPrimerDia(p) }), 'postulante');
  }
  function confirmarAcuerdo(p) {
    relacionDe(p).acuerdo.confirmadoEl = estado.hoy;
    agregarMensaje(p.id, 'sistema', fmt(PS.textos.alNegocioConfirmoAcuerdo, { persona: nombreDe(p) }), 'empresa');
  }
  function momentoCorto(min) { return fechaCorta(Math.floor(min / 1440)) + ', ' + hhmm(min); }
  function motivoNoCalza(clave) { return PS.motivosNoCalza.filter(function (m) { return m.clave === clave; })[0] || PS.motivosNoCalza[0]; }
  // Con su nombre (por defecto), le llega al negocio para que lo corrija. Sin su nombre, el negocio no lo ve:
  // solo cuenta en su sello desde minimoPersonasSinNombre personas.
  function algoNoCalza(p, motivo, conNombre) {
    // El plazo para corregir nunca pasa del inicio: lo que se promete es corregirlo antes de que empiece.
    var ahora = ahoraEnMinutos(), hasta = Math.min(ahora + PS.horasParaCorregirAcuerdo * 60, inicioEnMinutos(p));
    var r = relacionDe(p), n = { motivo: motivo, conNombre: !!conNombre, fecha: estado.hoy, minutos: ahora, hasta: hasta };
    r.acuerdo.noCalza.push(n);
    if (conNombre) agregarMensaje(p.id, 'sistema', fmt(PS.textos.alNegocioNoCalza, { persona: nombreDe(p), motivo: motivoNoCalza(motivo).enFrase, fecha: momentoCorto(n.hasta) }), 'empresa');
    return n;
  }
  function noCalzaPendiente(p) { var r = relacionDe(p); return (r && r.acuerdo ? r.acuerdo.noCalza : []).filter(function (n) { return n.conNombre && !n.corregido; }).pop() || null; }
  function confirmarQueVa(p) {
    var l = llegadaDe(p);
    l.situacion = 'confirmo'; l.confirmoEl = marcaAhora();
    agregarMensaje(p.id, 'sistema', fmt(PS.textos.alNegocioConfirmoVaEl, { persona: nombreDe(p), fecha: fechaCorta(primerDiaDe(p).dia), hora: horaDelPrimerDia(p) }), 'empresa');
  }
  // «No podré ir»: reusa las reglas de la cita. Con tiempo no cuenta; tarde, dentro de sus emergencias del año,
  // tampoco; tarde sin emergencias pesa asistencia.pesoCancelarTarde. Devuelve 'gratis', 'emergencia' o 'tarde'.
  function noPodreIr(p, motivo) {
    var r = relacionDe(p), l = r.llegada, per = postulante(p.postulanteId), como;
    var horas = (inicioEnMinutos(p) - ahoraEnMinutos()) / 60;
    if (horas >= CITA_.horasParaCancelarSinCosto) como = 'gratis';
    else if (emergenciasUsadas(per) < CITA_.emergenciasSinCosto) { como = 'emergencia'; per.emergencias = (per.emergencias || []).concat([estado.hoy]); }
    else como = 'tarde';
    l.situacion = como === 'gratis' ? 'aviso_a_tiempo' : 'aviso_tarde'; l.como = como; l.motivo = motivo; l.avisoEl = marcaAhora();
    (r.avisos = r.avisos || []).push({ dia: estado.hoy, como: como });
    agregarMensaje(p.id, 'sistema', fmt(PS.textos.alNegocioNoPodra, { persona: per.nombre }), 'empresa');
    return como;
  }
  function proponerFechaPersona(p, dia) {
    llegadaDe(p).fechaPropuesta = dia;
    agregarMensaje(p.id, 'sistema', fmt(PS.textos.fechaPropuesta, { persona: nombreDe(p), fecha: fechaCorta(dia) }), 'empresa');
  }
  function reprogramarPrimerDia(p, dia) {
    var pd = JSON.parse(JSON.stringify(primerDiaDe(p))); pd.dia = dia;
    corregirPrimerDia(p, pd);
  }
  // Cerrar antes de empezar: no hubo trabajo, así que vale al momento y no se ve en el perfil de la persona.
  // quien: 'persona', 'negocio' o 'regla' (lo cerró un plazo, no una de las partes).
  function cerrarSinEmpezar(p, quien) {
    var r = relacionDe(p);
    if (!r || r.estado !== 'activa') return;
    r.estado = 'cerrada'; r.motivo = 'no_empezo'; r.pidio = quien; r.fin = r.inicio; r.pedida = estado.hoy; r.cerrada = estado.hoy; r.ventanaHasta = estado.hoy;
    agregarMensaje(p.id, 'sistema', PS.textos.noEmpezo);
  }
  // «Ya llegué»: no es solo un aviso. Le crea al negocio un pendiente de un toque.
  function marcarLlegadaPersona(p) {
    var l = llegadaDe(p), m = marcaAhora();
    if (!esperaLlegada(p)) return;
    l.situacion = 'marco_persona'; l.persona = m; l.vence = m.minutos + CITA_.horasParaDisputar * 60;
    agregarMensaje(p.id, 'sistema', fmt(PS.textos.alNegocioMarco, { persona: nombreDe(p), fecha: fechaCorta(m.dia), hora: m.hora }), 'empresa');
  }
  function nombreNegocio(p) { return empresa_(aviso(p.avisoId).empresaId).nombre; }
  // La marca del negocio manda, marque primero o responda a la de la persona. cual: 'si', 'tarde' o 'no'.
  // «No llegó» cierra la relación como no_empezo pasado horasParaDisputar, haya o no versión de la persona:
  // las dos versiones quedan anotadas en la llegada.
  function marcarLlegadaNegocio(p, cual) {
    var l = llegadaDe(p), m = marcaAhora(), antes = l.situacion;
    if (!esperaLlegada(p) && antes !== 'marco_persona') return;
    l.situacion = cual === 'si' ? 'cumplido' : cual === 'tarde' ? 'tarde' : 'no_llego';
    l.marcoQuien = 'negocio'; l.negocio = m; l.hora = m.hora;
    if (cual === 'no') {
      l.cierraEl = m.minutos + CITA_.horasParaDisputar * 60;
      // Si la persona ya había marcado que llegó, quedan las dos versiones: no hace falta un «Yo sí fui».
      if (antes === 'marco_persona') l.versionPersona = { cual: 'llegue', minutos: l.persona.minutos };
      else l.plazoPersona = l.cierraEl;
    }
    agregarMensaje(p.id, 'sistema', fmt(cual === 'no' ? PS.textos.msjAnotoNoLlego : PS.textos.msjAnotoLlego, { negocio: nombreNegocio(p) }), 'postulante');
  }
  // La respuesta de la persona a un «No llegó» del negocio, dentro del plazo: «Yo sí fui» o «Llegué y no me
  // recibieron». Queda como su versión junto a la del negocio; la marca del negocio no cambia.
  function puedeResponderNoLlego(p) { var l = llegadaDe(p); return !!l && l.situacion === 'no_llego' && !l.versionPersona && !!l.plazoPersona && ahoraEnMinutos() < l.plazoPersona; }
  function versionDeLaPersona(p, cual) {
    if (!puedeResponderNoLlego(p)) return;
    llegadaDe(p).versionPersona = { cual: cual, minutos: ahoraEnMinutos() };
    agregarMensaje(p.id, 'sistema', fmt(PS.textos.alNegocioDistinto, { persona: nombreDe(p) }), 'empresa');
  }
  function yoSiFui(p) { versionDeLaPersona(p, 'fui'); }
  // «Llegué y no me recibieron»: si el negocio todavía no marcó, cuenta de su lado y tiene horasParaDisputar
  // para responder. Si ya marcó «No llegó», es la versión de la persona y no cambia su marca.
  function noMeRecibieronPrimerDia(p) {
    var l = llegadaDe(p), m = marcaAhora();
    if (l.situacion === 'no_llego') { versionDeLaPersona(p, 'no_recibieron'); return; }
    if (!esperaLlegada(p)) return;
    l.situacion = 'no_recibida'; l.noRecibida = m; l.plazoNegocio = m.minutos + CITA_.horasParaDisputar * 60;
    agregarMensaje(p.id, 'sistema', fmt(PS.textos.alNegocioNoRecibida, { persona: nombreDe(p), plazo: momentoCorto(l.plazoNegocio) }), 'empresa');
  }
  // La respuesta del negocio a «no me recibieron», dentro del plazo: «Sí, le recibimos». Su respuesta manda
  // y la versión de la persona queda anotada. (Proponer otro día también responde: ver corregirPrimerDia.)
  function puedeResponderNoRecibida(p) { var l = llegadaDe(p); return !!l && l.situacion === 'no_recibida' && ahoraEnMinutos() < l.plazoNegocio; }
  function recibimosPrimerDia(p) {
    if (!puedeResponderNoRecibida(p)) return;
    var l = llegadaDe(p), m = marcaAhora();
    l.situacion = 'cumplido'; l.marcoQuien = 'negocio'; l.negocio = m; l.hora = l.noRecibida.hora;
    l.versionPersona = { cual: 'no_recibieron', minutos: l.noRecibida.minutos };
    agregarMensaje(p.id, 'sistema', fmt(PS.textos.msjRecibimos, { negocio: nombreNegocio(p) }), 'postulante');
  }
  function darDeAlta(p) { relacionDe(p).alta = estado.hoy; }
  // El día 1, la persona responde. Un cambio va con su nombre salvo que elija «Sin mi nombre».
  function responderDia1(p, respuesta, conNombre) {
    var r = relacionDe(p), o = PS.respuestasDia1.filter(function (x) { return x.clave === respuesta; })[0];
    (r.seguimiento = r.seguimiento || []).push({ dia: 1, lado: 'persona', respuesta: respuesta, conNombre: respuesta !== 'si' && !!conNombre, fecha: estado.hoy });
    if (respuesta !== 'si' && conNombre && o) agregarMensaje(p.id, 'sistema', fmt(PS.textos.alNegocioCambio, { persona: nombreDe(p), cambio: o.enFrase }), 'empresa');
  }
  function respuestaDia1(p) { var r = relacionDe(p); return ((r && r.seguimiento) || []).filter(function (x) { return x.dia === 1 && x.lado === 'persona'; })[0] || null; }
  // Los reemplazos: primero las ★ de este aviso, después su lista de reserva y Mi gente del mismo oficio.
  function reemplazosDe(a, menos) {
    var vistos = {}, l = [];
    function sumar(pid, origen, postulacionId) {
      if (!pid || pid === menos || vistos[pid]) return;
      var yaEsta = estado.postulaciones.some(function (x) { return x.avisoId === a.id && x.postulanteId === pid && x.etapa === 'contratado' && x.relacion && x.relacion.estado === 'activa'; });
      // A quien ya se le ofreció este puesto (lo tiene en espera, no aceptó o no respondió) no se le vuelve a ofrecer.
      var yaSeLeOfrecio = estado.postulaciones.some(function (x) { return x.avisoId === a.id && x.postulanteId === pid && x.oferta && x.oferta.estado !== 'aceptada'; });
      if (yaEsta || yaSeLeOfrecio) return;
      vistos[pid] = 1; l.push({ postulanteId: pid, nombre: postulante(pid).nombre, origen: origen, postulacionId: postulacionId || null });
    }
    estado.postulaciones.filter(function (x) { return x.avisoId === a.id && x.etapa === 'reserva' && x.reserva && ['ofrecida', 'aceptada'].indexOf(x.reserva.estado) !== -1; })
      .forEach(function (x) { sumar(x.postulanteId, 'estrella', x.id); });
    reservaDe(a.empresaId).forEach(function (x) { sumar(x.postulanteId, 'reserva', x.id); });
    miGenteDe(a.empresaId).filter(function (g) { return g.situacion === 'aceptada' && g.oficio === a.oficio; }).forEach(function (g) { sumar(g.postulanteId, 'migente'); });
    return l.slice(0, PS.reemplazosSugeridos);
  }
  // Ofrecerle el puesto: reusa el primer día ya escrito y solo cambia la fecha. No contrata: la otra persona
  // recibe la oferta con lo acordado y acepta con un toque hasta la hora de ese primer día. Mientras espera,
  // no se ofrece a nadie más. Al aceptar, la relación de quien no empezó se cierra como no_empezo.
  function ofrecerReemplazo(pFalta, postulanteId) {
    var a = aviso(pFalta.avisoId), e = empresa_(a.empresaId), l = llegadaDe(pFalta);
    if (l.reemplazo) return postulacion(l.reemplazo);
    var pd = JSON.parse(JSON.stringify(primerDiaDe(pFalta))); pd.dia = estado.hoy + PS.diasHastaReemplazo;
    var q = estado.postulaciones.filter(function (x) { return x.avisoId === a.id && x.postulanteId === postulanteId && ['retirada', 'contratado'].indexOf(x.etapa) === -1; })[0];
    if (!q) {
      q = { id: nuevoId('q'), avisoId: a.id, postulanteId: postulanteId, fecha: estado.hoy, respuestas: [], mensaje: '', etapa: 'interesa', vista: estado.hoy, movida: estado.hoy,
        historial: [{ fecha: estado.hoy, etapa: 'interesa' }], nota: { asistio: null }, opinada: false, cv: null, documentos: [], opcionId: pFalta.opcionId, origen: 'reemplazo',
        acepto: loQueAcepta(a, pFalta.opcionId) };
      estado.postulaciones.push(q);
    }
    var hora = pd.hora || D.proximoPaso.horaPrimerDiaPorDefecto;
    q.oferta = { de: pFalta.id, primerDia: pd, estado: 'espera', fecha: estado.hoy, hasta: pd.dia * 1440 + minutosDe(hora) };
    l.reemplazo = q.id;
    agregarMensaje(q.id, 'sistema', fmt(PS.textos.msjOferta, { negocio: e.nombre, puesto: a.titulo.toLowerCase(), fecha: fechaCorta(pd.dia), hora: hora }), 'postulante');
    return q;
  }
  function ofertaDe(q) { return (q && q.oferta) || null; }
  function responderOferta(q, acepta) {
    var o = ofertaDe(q);
    if (!o || o.estado !== 'espera' || ahoraEnMinutos() >= o.hasta) return;
    var pFalta = postulacion(o.de), a = aviso(q.avisoId), e = empresa_(a.empresaId), pd = o.primerDia, l = pFalta && llegadaDe(pFalta);
    o.estado = acepta ? 'aceptada' : 'declinada'; o.respondida = estado.hoy;
    if (acepta) {
      if (q.reserva) q.reserva.estado = 'salio';
      contratar(q, pd, plantilla(D.mensajes.contratado, a.titulo, e.nombre) + ' ' + fmt(D.proximoPaso.primerDia.mensaje, { cuando: fechaCorta(pd.dia) + (pd.hora ? ', a las ' + pd.hora : ''), quien: pd.preguntarPor }));
      agregarMensaje(q.id, 'sistema', fmt(PS.textos.msjOfertaAceptada, { persona: nombreDe(q), fecha: fechaCorta(pd.dia) }), 'empresa');
      if (pFalta) cerrarSinEmpezar(pFalta, 'negocio');
    } else if (l && l.reemplazo === q.id) { l.reemplazo = null; l.ultimaOferta = { postulanteId: q.postulanteId, estado: 'declinada' }; }
  }
  // Una oferta sin respuesta vence a la hora de su primer día: el negocio puede ofrecerla a otra persona.
  function vencerOfertas() {
    var ahora = ahoraEnMinutos();
    estado.postulaciones.forEach(function (q) {
      var o = q.oferta;
      if (!o || o.estado !== 'espera' || ahora < o.hasta) return;
      o.estado = 'vencida';
      var pFalta = postulacion(o.de), l = pFalta && llegadaDe(pFalta);
      if (l && l.reemplazo === q.id) { l.reemplazo = null; l.ultimaOferta = { postulanteId: q.postulanteId, estado: 'vencida' }; }
    });
  }
  // Los primeros días de la persona, para su cifra propia. «No me recibieron» no le cuenta a ella; las dos
  // versiones tampoco cuentan como falta. Avisar tarde pesa como cancelar tarde una cita.
  function citasDePrimerDia(postulanteId) {
    var l = [];
    estado.postulaciones.forEach(function (p) {
      var r = p.relacion;
      if (p.postulanteId !== postulanteId || !r || !r.llegada || r.llegada.origen === 'antes') return;
      var ll = r.llegada;
      (r.avisos || []).forEach(function (x) { if (x.como === 'tarde') l.push({ dia: x.dia, fue: false, peso: AS.pesoCancelarTarde }); });
      if (['cumplido', 'tarde'].indexOf(ll.situacion) !== -1) l.push({ dia: r.inicio, fue: true, peso: 1 });
      if (ll.situacion === 'no_llego' && !ll.versionPersona) l.push({ dia: r.inicio, fue: false, peso: 1 });
    });
    return l;
  }
  // Lo que ve la persona de cada primer día suyo, con el negocio. clave: cumplido, no_llego, distinto o aviso_tarde.
  function primerosDiasDe(postulanteId) {
    var l = [];
    estado.postulaciones.forEach(function (p) {
      var r = p.relacion;
      if (p.postulanteId !== postulanteId || !r || !r.llegada || r.llegada.origen === 'antes') return;
      var ll = r.llegada, neg = empresa_(aviso(p.avisoId).empresaId).nombre;
      if ((r.avisos || []).some(function (x) { return x.como === 'tarde'; })) l.push({ clave: 'aviso_tarde', negocio: neg, dia: r.inicio });
      if (['cumplido', 'tarde'].indexOf(ll.situacion) !== -1) l.push({ clave: ll.versionPersona ? 'distinto' : 'cumplido', negocio: neg, dia: r.inicio });
      else if (ll.situacion === 'no_llego') l.push({ clave: ll.versionPersona ? 'distinto' : 'no_llego', negocio: neg, dia: r.inicio });
    });
    return l;
  }
  // Lo que dijeron sin su nombre sobre el sueldo o el horario de un negocio: personas distintas. Qué cuenta
  // lo dicen los datos: motivosNoCalza[].sello y respuestasDia1[].sueldoUHorario.
  function sinNombreDe(empresaId) {
    var quienes = {};
    estado.postulaciones.forEach(function (p) {
      var r = p.relacion;
      if (!r || aviso(p.avisoId).empresaId !== empresaId) return;
      var dijo = ((r.acuerdo && r.acuerdo.noCalza) || []).some(function (n) { return !n.conNombre && !!motivoNoCalza(n.motivo).sello; }) ||
        (r.seguimiento || []).some(function (x) { var o = PS.respuestasDia1.filter(function (y) { return y.clave === x.respuesta; })[0]; return !x.conNombre && o && o.sueldoUHorario; });
      if (dijo) quienes[p.postulanteId] = 1;
    });
    return Object.keys(quienes).length;
  }
  // El espejo del negocio: los periodos de prueba que cerró poco después de un aviso con nombre. Un puesto que
  // no llegó a empezar no tuvo periodo de prueba: no cuenta.
  function cierresTrasAviso(empresaId) {
    var L = D.leyDelTrabajo.periodoDePrueba;
    return estado.postulaciones.filter(function (p) {
      var r = p.relacion;
      if (!r || r.estado === 'activa' || r.pidio !== 'negocio' || r.motivo === 'no_empezo' || aviso(p.avisoId).empresaId !== empresaId) return false;
      if (r.pedida - r.inicio > L.meses * L.diasPorMes) return false;
      var avisos = ((r.acuerdo && r.acuerdo.noCalza) || []).filter(function (n) { return n.conNombre; }).map(function (n) { return n.fecha; })
        .concat((r.seguimiento || []).filter(function (x) { return x.conNombre; }).map(function (x) { return x.fecha; }));
      return avisos.some(function (d) { return r.pedida >= d && r.pedida - d <= PS.diasProteccionTrasAviso; });
    }).length;
  }
  // Lo que corre solo: la marca de la persona vale si el negocio calla; «No llegó» cierra con no_empezo pasado
  // su plazo (quedan anotadas las dos versiones, si las hay); «no me recibieron» sin respuesta del negocio
  // también cierra, y la falta le sigue contando al negocio; sin marca de nadie, a los diasSinMarcaValeLlego
  // vale como llegó. Las ofertas sin respuesta vencen a la hora de su primer día.
  function aplicarReglasDePrimerDia() {
    var ahora = ahoraEnMinutos();
    vencerOfertas();
    estado.postulaciones.forEach(function (p) {
      if (p.etapa !== 'contratado' || !primerDiaEnCurso(p)) return;
      var r = p.relacion, l = r.llegada;
      if (l.situacion === 'marco_persona' && ahora >= l.vence) {
        l.situacion = l.persona.minutos > inicioEnMinutos(p) + PS.minutosLlegoTarde ? 'tarde' : 'cumplido';
        l.marcoQuien = 'persona'; l.porSilencio = true; l.hora = l.persona.hora;
      } else if (l.situacion === 'no_llego' && ahora >= (l.cierraEl || l.plazoPersona || (l.negocio ? l.negocio.minutos + CITA_.horasParaDisputar * 60 : 0))) {
        cerrarSinEmpezar(p, 'regla');
      } else if (l.situacion === 'no_recibida' && ahora >= l.plazoNegocio) {
        cerrarSinEmpezar(p, 'regla');
      } else if (esperaLlegada(p) && estado.hoy >= r.inicio + PS.diasSinMarcaValeLlego) {
        l.situacion = 'cumplido'; l.porPlazo = true;
      }
    });
  }
  // La campana: la víspera y la mañana a la persona; al negocio, lo que tiene que marcar o responder.
  function avisosDePrimerDia(p, lado, poner) {
    if (p.etapa !== 'contratado' || !primerDiaEnCurso(p)) return;
    var T = PS.textos, K = PS.campana, r = p.relacion, l = r.llegada, a = aviso(p.avisoId), e = empresa_(a.empresaId), per = postulante(p.postulanteId), pd = primerDiaDe(p);
    var ahora = ahoraEnMinutos(), ini = inicioEnMinutos(p), hoy = estado.hoy, hora = horaDelPrimerDia(p);
    var href = lado === 'persona' ? '#/postulacion/' + p.id : '#/empresa/postulante/' + p.id;
    var v = { empresa: e.nombre, persona: per.nombre, hora: hora, fecha: fechaCorta(pd.dia) };
    var antes = ahora < ini;
    if (lado === 'persona') {
      if (antes && esperaLlegada(p) && !r.acuerdo.confirmadoEl && !noCalzaPendiente(p)) poner('pa:' + p.id + ':' + r.inicio, 'accion', r.acuerdo.corregido ? K.corregido : K.acuerdo, v, href, hoy);
      if (l.situacion === 'pendiente' && antes && ahora >= momentoVispera(p) && ahora < momentoManana(p)) poner('pv:' + p.id + ':' + r.inicio, 'accion', K.vispera, { empresa: e.nombre, vispera: fmt(T.vispera, { negocio: e.nombre, hora: hora, quien: pd.preguntarPor }) }, href, hoy);
      if (esperaLlegada(p) && ahora >= momentoManana(p) && ahora < ini + PS.minutosDeGracia) poner('pm:' + p.id + ':' + r.inicio, 'accion', K.manana, { manana: fmt(T.manana, { hora: hora, direccion: pd.direccion || '', quien: pd.preguntarPor }) }, href, hoy);
      if (l.situacion === 'no_llego' && !l.versionPersona && l.plazoPersona && ahora < l.plazoPersona) poner('pn:' + p.id, 'accion', K.noLlego, { empresa: e.nombre, fecha: fechaCorta(Math.floor(l.plazoPersona / 1440)) }, href, hoy);
      return;
    }
    var nc = noCalzaPendiente(p);
    if (nc && antes) poner('nc:' + p.id + ':' + nc.minutos, 'accion', K.noCalza, { persona: per.nombre, fecha: momentoCorto(nc.hasta) }, href, nc.fecha);
    if (r.acuerdo.confirmadoEl && antes) poner('ca:' + p.id + ':' + r.acuerdo.confirmadoEl, 'novedad', K.confirmoAcuerdo, v, href, r.acuerdo.confirmadoEl, false);
    if (l.situacion === 'pendiente' && antes && ahora >= momentoVispera(p)) {
      var n = reemplazosDe(a, p.postulanteId).length;
      var cuando = [fmt(pd.dia === hoy ? K.sinConfirmarHoy : K.sinConfirmarManana, v)].concat(n > 1 ? [fmt(K.guardadasVarias, { n: n })] : n === 1 ? [K.guardadasUna] : []).join(' ');
      poner('sc:' + p.id + ':' + r.inicio, 'accion', K.sinConfirmar, { persona: per.nombre, cuando: cuando }, href, hoy);
    }
    if (l.situacion === 'confirmo' && antes) poner('cv:' + p.id + ':' + r.inicio, 'novedad', K.confirmoVa, v, href, l.confirmoEl.dia, false);
    if (['aviso_a_tiempo', 'aviso_tarde'].indexOf(l.situacion) !== -1) poner('np:' + p.id + ':' + r.inicio, 'accion', K.noPodra, v, href, l.avisoEl.dia);
    if (esperaLlegada(p) && ahora >= ini + PS.minutosDeGracia) poner('ll:' + p.id + ':' + r.inicio, 'accion', K.llego, v, href, hoy);
    if (l.situacion === 'marco_persona') poner('mp:' + p.id, 'accion', K.marco, { persona: per.nombre, hora: l.persona.hora }, href, l.persona.dia);
    if (yaLlego(p) && !r.alta) poner('al:' + p.id, 'accion', K.alta, v, href, hoy);
    if (l.situacion === 'no_recibida' && ahora < l.plazoNegocio) poner('nr:' + p.id, 'accion', K.noRecibida, { persona: per.nombre, fecha: momentoCorto(l.plazoNegocio) }, href, l.noRecibida.dia);
    (r.seguimiento || []).filter(function (x) { return x.conNombre; }).forEach(function (x) { poner('cb:' + p.id + ':' + x.fecha, 'novedad', K.cambio, v, href, x.fecha, false); });
  }

  // La campana de una oferta de puesto: a quien la recibe, para responder; al negocio, cuando responde.
  function avisosDeOferta(q, lado, poner) {
    var o = ofertaDe(q);
    if (!o) return;
    var K = PS.campana, a = aviso(q.avisoId), e = empresa_(a.empresaId), pd = o.primerDia;
    if (lado === 'persona') {
      if (o.estado === 'espera' && ahoraEnMinutos() < o.hasta) poner('of:' + q.id + ':' + o.fecha, 'accion', K.oferta, { empresa: e.nombre, fecha: momentoCorto(o.hasta) }, '#/postulacion/' + q.id, o.fecha);
      return;
    }
    var v = { persona: postulante(q.postulanteId).nombre, fecha: fechaCorta(pd.dia) }, href = '#/empresa/postulante/' + (o.estado === 'aceptada' ? q.id : o.de);
    if (o.estado === 'aceptada') poner('oa:' + q.id + ':' + o.fecha, 'novedad', K.ofertaAceptada, v, href, o.respondida, false);
    if (o.estado === 'declinada') poner('od:' + q.id + ':' + o.fecha, 'novedad', K.ofertaDeclinada, v, href, o.respondida, false);
  }

  // ---------- El panel de prueba: el reloj y los casos del primer día ----------
  // «Momento» mueve el día y la hora respecto del primer día del caso (o del primer día en curso más cercano).
  function postulacionDeReferencia() {
    var caso = estado.casoPrimerDia && postulacion(estado.casoPrimerDia);
    if (caso && caso.etapa === 'contratado') return caso;
    return estado.postulaciones.filter(function (p) { return p.etapa === 'contratado' && primerDiaEnCurso(p); })
      .sort(function (x, y) { return Math.abs(x.relacion.inicio - estado.hoy) - Math.abs(y.relacion.inicio - estado.hoy); })[0] || null;
  }
  function irAlMomento(clave) {
    var p = postulacionDeReferencia(), m = PS.momentos.filter(function (x) { return x.clave === clave; })[0];
    if (!m) { estado.hora = null; return null; }
    var dia = p ? primerDiaDe(p).dia : estado.hoy + 1, ini = p ? minutosDe(horaDelPrimerDia(p)) : minutosDe(D.proximoPaso.horaPrimerDiaPorDefecto);
    if (m.hora) { estado.hoy = dia - m.diaAntes; estado.hora = minutosDe(m.hora); }
    else { estado.hoy = dia; estado.hora = ini + (clave === 'gracia' ? PS.minutosDeGracia : clave === 'tarde' ? PS.minutosNoLlegoTarde : 0); }
    estado.momento = clave;
    return p;
  }
  // Siembra un caso desde los datos de ejemplo: Carlos queda contratado en la panadería, en el aviso donde
  // postuló (q1 pasa a llamarse como el caso). Devuelve a quién mirar: 'persona' o 'negocio'.
  function sembrarCaso(clave) {
    estado = sembrar();
    var p = postulacion('q1'), a = aviso(p.avisoId), e = empresa_(a.empresaId), h = estado.hoy, hora = '09:00';
    p.id = clave;
    estado.mensajes.forEach(function (m) { if (m.postulacionId === 'q1') m.postulacionId = clave; });
    var desfase = { q14: 2, q15: 1, q16: 0, q17: 0, q18: 2, q19: 0, q20: 0 }[clave];
    var pd = { dia: h + desfase, hora: hora, preguntarPor: 'Rosa, encargada', llevar: ['DNI', 'Carné de sanidad'], sueldoLlega: textoDePago(e.id),
      direccion: lugarDe(a).direccion ? lugarDe(a).direccion + ', ' + lugarDe(a).distrito : e.direccion + ', ' + e.distrito, referencia: e.referencia || '',
      horarioSemana: 'seis días a la semana, de 9:00 a 17:00, con un día de descanso', sueldo: 'S/ 1,250 al mes', primerPago: h + desfase + 14, acompana: 'Don Lucho, el maestro panadero' };
    p.vista = p.vista || h - 2;
    contratar(p, pd, plantilla(D.mensajes.contratado, a.titulo, e.nombre));
    p.historial[p.historial.length - 1].fecha = h - 1; p.movida = h - 1;
    var r = p.relacion, l = r.llegada;
    // Diego queda ★ Para la próxima en este aviso: es el primer reemplazo que se ofrece. Se le abre una cuenta
    // para poder verlo con «Ver como» y aceptar la oferta del puesto con un toque.
    var diego = postulacion('q6'); paraOtraOportunidad(diego);
    estado.cuentas.push({ id: 'c-diego', metodo: 'google', nombre: 'Diego Ramos', contacto: 'diego.ejemplo@gmail.com' });
    postulante('p-diego').cuentaId = 'c-diego';
    estado.hora = minutosDe('10:00');
    if (clave !== 'q14') r.acuerdo.confirmadoEl = h - 1;
    if (clave === 'q15') { estado.hora = minutosDe('18:00'); }
    if (clave === 'q16' || clave === 'q20') { l.situacion = 'confirmo'; l.confirmoEl = { minutos: (h - 1) * 1440 + minutosDe('18:10'), dia: h - 1, hora: '18:10' };
      l.situacion = 'marco_persona'; l.persona = { minutos: h * 1440 + minutosDe('08:55'), dia: h, hora: '08:55' }; l.vence = l.persona.minutos + CITA_.horasParaDisputar * 60;
      estado.hora = minutosDe('09:30'); }
    if (clave === 'q17') estado.hora = minutosDe(hora) + PS.minutosNoLlegoTarde;
    if (clave === 'q18') { estado.hora = minutosDe('09:00'); noPodreIr(p, 'imprevisto'); }
    if (clave === 'q19') estado.hora = minutosDe(hora) + PS.minutosDeGracia;
    estado.casoPrimerDia = clave;
    estado.momento = null;
    var ver = { q14: 'persona', q15: 'persona', q16: 'negocio', q17: 'negocio', q18: 'negocio', q19: 'persona', q20: 'persona' }[clave];
    estado.sesion = ver === 'persona' ? { papel: 'postulante', cuentaId: 'c-post' } : { papel: 'empresa', cuentaId: e.cuentaId };
    aplicarReglas();
    guardar();
    return { ver: ver, postulacionId: clave };
  }
  function lugarDe(a) { return a.lugar || { modalidad: 'presencial', direccion: '', distrito: a.distrito, referencia: '' }; }

  // ---------- Guardar y leer ----------
  var estado = null;
  var anterior = null; // para «Deshacer»: la foto de antes del último cambio

  function leer() {
    try {
      var t = localStorage.getItem(CLAVE);
      if (t) { estado = migrar(JSON.parse(t)); return; }
      // Lo guardado con la versión anterior se migra, no se pierde.
      var v = localStorage.getItem(CLAVE_ANTERIOR);
      if (v) { estado = migrar(JSON.parse(v)); guardar(); return; }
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
  // 1. El aviso vence a los N días. Lo que sus postulaciones sin respuesta leen no lo escribe esta regla: se lee
  //    con la hora (lecturaDe), para que nada dependa de que algo corra (RF-TAL-23).
  // 2. La postulación nueva que nadie movió en el plazo se cierra con un mensaje amable, salvo que su aviso haya
  //    terminado antes: entonces ya se lee terminada.
  function aplicarReglas() {
    var h = estado.hoy;
    estado.avisos.forEach(function (a) {
      if ((a.estado === 'activo' || a.estado === 'pausado') && a.vence <= h) {
        a.estado = 'vencido';
        a.historial.push({ fecha: a.vence, texto: 'Venció' });
      }
      // Pasó el plazo de la Ficha RUC: el aviso se pausa. Nadie lo ve ni postula; quien ya postuló sigue
      // esperando, y el negocio puede responderle.
      if (a.estado === 'activo' && fichaRucVencida(empresa_(a.empresaId))) {
        a.estado = 'pausado'; a.pausadoEl = h;
        a.historial.push({ fecha: h, texto: 'Pausado: falta la Ficha RUC' });
      }
      // Lo cerrado para corregir que no se publicó en su plazo queda cerrado desde ese día. A quien esperaba no se
      // le escribe: su postulación ya se lee cerrada (lecturaDe).
      if (a.estado === 'corrigiendo' && a.corregirHasta <= h) {
        a.estado = 'cerrado'; a.cerradoEl = a.corregirHasta;
        a.historial.push({ fecha: a.corregirHasta, texto: 'No se publicó a tiempo' });
      }
    });
    aplicarReglasDePrimerDia();
    aplicarReglasDeValoracion();
    borrarPerfilesVencidos();
    romperCompromisos();
    vencerMiGente();
    vencerDescartes();
    estado.postulaciones.forEach(function (p) {
      // Tras ♥, el negocio tiene unos días para citar, contratar o decidir. Al vencer, se cierra con un mensaje amable.
      if (p.etapa === 'interesa' && h - desdeQueInteresa(p) >= C.diasParaDecidirTrasMeInteresa) {
        var ai = aviso(p.avisoId);
        moverEtapa(p, 'sin_decision', plantilla(D.mensajes.sinDecision, ai.titulo, empresa_(ai.empresaId).nombre));
      }
      if (p.etapa !== 'nueva' || h - p.fecha < D.parametros.plazoRespuestaDias) return;
      var fin = finDeLaEspera(p);
      if (fin === null || p.fecha + D.parametros.plazoRespuestaDias < fin) moverEtapa(p, 'sin_respuesta', D.mensajes.sinRespuesta);
    });
  }
  // ---------- Cerrar, corregir y volver a publicar un aviso (RF-TAL-23) ----------
  // Lo que se lee terminado por su aviso: el negocio lo cerró, o el aviso venció, sin haberle respondido.
  var TERMINADAS = ['cerrada', 'aviso_vencido'];
  // Se corrige mientras no pasa su plazo: quien postuló sigue esperando y nadie recibe nada.
  function seCorrige(a) { return a.estado === 'corrigiendo' && a.corregirHasta > estado.hoy; }
  // El día en que terminó el aviso de una postulación, o null si sigue abierto o se está corrigiendo.
  function finDeLaEspera(p) {
    var a = aviso(p.avisoId), h = estado.hoy;
    if (a.estado === 'cerrado') return a.cerradoEl != null ? a.cerradoEl : a.vence;
    if (a.estado === 'corrigiendo') return a.corregirHasta <= h ? a.corregirHasta : null;
    return a.vence <= h ? a.vence : null;
  }
  // Lo que se lee de una postulación con la hora: la que espera respuesta de un aviso que terminó se lee terminada,
  // sin que nada la mueva. Si su plazo de respuesta acabó antes que el aviso, se lee sin respuesta.
  function lecturaDe(p) {
    if (p.etapa !== 'nueva') return p.etapa;
    var fin = finDeLaEspera(p);
    if (fin === null) return 'nueva';
    if (p.fecha + D.parametros.plazoRespuestaDias < fin) return 'sin_respuesta';
    return aviso(p.avisoId).estado === 'vencido' ? 'aviso_vencido' : 'cerrada';
  }
  // Lo leído se fija cuando el aviso vuelve a publicarse o la persona lo quita de su lista: con la fecha en que terminó.
  function fijarLectura(p) {
    var lee = lecturaDe(p);
    if (p.etapa !== 'nueva' || lee === 'nueva') return;
    var fin = finDeLaEspera(p);
    p.etapa = lee; p.movida = fin;
    p.historial.push({ fecha: fin, etapa: lee });
  }
  // Quienes siguen esperando la respuesta del negocio, y quienes están en Le interesa o Entrevista.
  function sinRespuestaDeAviso(a) { return postulacionesDeAviso(a.id).filter(function (p) { return lecturaDe(p) === 'nueva'; }); }
  function enProcesoDeAviso(a) { return postulacionesDeAviso(a.id).filter(function (p) { return p.etapa === 'interesa' || p.etapa === 'entrevista'; }); }
  // Cerrar pide el motivo. 'termino': quienes esperan respuesta reciben «El aviso se cerró» y su cupo vuelve; Le
  // interesa y Entrevista siguen. 'corregir': nadie recibe nada y se publica otra vez sin gastar hasta corregirHasta,
  // que nunca pasa del vencimiento. La confirmación y el cierre cuentan con la misma lista (sinRespuestaDeAviso).
  // Devuelve a quiénes se avisó, o null si el aviso ya no se podía cerrar así (otra pestaña, dos toques).
  function cerrarAviso(a, motivo) {
    var h = estado.hoy;
    if (motivo === 'corregir') {
      if (a.estado !== 'activo') return null;
      a.estado = 'corrigiendo';
      a.corregirHasta = Math.min(h + D.parametros.diasParaCorregir, a.vence);
      a.historial.push({ fecha: h, texto: 'Cerrado para corregir' });
      return [];
    }
    if (a.estado !== 'activo' && !seCorrige(a)) return null;
    var e = empresa_(a.empresaId), avisadas = sinRespuestaDeAviso(a);
    a.estado = 'cerrado'; a.cerradoEl = h;
    a.historial.push({ fecha: h, texto: 'Cerrado' });
    avisadas.forEach(function (p) { moverEtapa(p, 'cerrada', plantilla(D.mensajes.avisoCerrado, a.titulo, e.nombre)); });
    return avisadas;
  }
  // Publicar lo corregido dentro del plazo no gasta una publicación y conserva su fecha y su vencimiento: quien
  // esperaba sigue esperando. Las opciones guardan su id, y así se compara lo que aceptó cada persona.
  function publicarCorreccion(a, datos) {
    if (!seCorrige(a)) return false;
    ['titulo', 'descripcion', 'tareas', 'requisitos', 'preguntas', 'opciones', 'lugar', 'nocturno', 'sinExperiencia', 'contrato'].forEach(function (k) { if (k in datos) a[k] = datos[k]; });
    conPrimeraOpcion(a);
    a.estado = 'activo'; a.corregirHasta = null;
    a.historial.push({ fecha: estado.hoy, texto: 'Corregido y publicado', publicacion: false });
    return true;
  }
  // Volver a publicar un aviso que terminó es renovarlo: lo que ya se leía terminado queda así, y esas personas pueden
  // postular de nuevo. Lo que se corrige dentro de su plazo no se renueva: se publica con publicarCorreccion.
  function renovarAviso(a, pagada, ciclo) {
    postulacionesDeAviso(a.id).forEach(fijarLectura);
    a.estado = 'activo'; a.vence = estado.hoy + D.parametros.duracionAvisoDias; a.corregirHasta = null;
    a.historial.push({ fecha: estado.hoy, texto: 'Renovado', publicacion: true, pagada: pagada, ciclo: ciclo });
  }
  // La postulación de la persona que todavía cuenta en el aviso. Lo que se leyó terminado no cuenta: si el aviso se
  // publica otra vez, puede postular de nuevo (decisión 5 del plan de R8).
  function postulacionVigente(postulanteId, avisoId) {
    return estado.postulaciones.filter(function (p) { return p.avisoId === avisoId && p.postulanteId === postulanteId && TERMINADAS.indexOf(lecturaDe(p)) === -1; }).pop() || null;
  }
  // Quitar de su lista lo que su aviso terminó: conserva lo que se leyó, vacía lo que envió y no impide postular otra vez.
  function quitarDeLaLista(p) {
    if (TERMINADAS.indexOf(lecturaDe(p)) === -1 || p.quitada) return false;
    fijarLectura(p);
    p.quitada = estado.hoy; p.cv = null; p.documentos = []; p.mensaje = '';
    return true;
  }
  // Lo que aceptó al postular: el aviso y la opción que eligió, tal como estaban ese día.
  function loQueAcepta(a, opcionId) {
    var o = opcionDe(a, opcionId);
    return { titulo: a.titulo, opcionId: o.id, tipo: o.tipo, jornada: o.jornada, sueldo: JSON.parse(JSON.stringify(o.sueldo)), distrito: a.lugar.distrito, modalidad: a.lugar.modalidad };
  }
  // Lo que cambió del aviso desde que postuló, por la opción que eligió (decisión 7). Una opción que ya no está
  // se dice entera: ahora es null.
  function cambiosDesdeQuePostulo(p) {
    if (!p.acepto) return [];
    var a = aviso(p.avisoId), o = opcionesDe(a).filter(function (x) { return x.id === p.acepto.opcionId; })[0], antes = p.acepto;
    if (!o) return [{ clave: 'opcion', antes: antes, ahora: null }];
    var ahora = loQueAcepta(a, o.id);
    return ['titulo', 'tipo', 'jornada', 'sueldo', 'distrito', 'modalidad'].filter(function (k) { return JSON.stringify(antes[k]) !== JSON.stringify(ahora[k]); })
      .map(function (k) { return { clave: k, antes: antes[k], ahora: ahora[k] }; });
  }

  function moverEtapa(p, etapa, textoSistema) {
    p.etapa = etapa;
    p.movida = estado.hoy;
    p.historial.push({ fecha: estado.hoy, etapa: etapa });
    if (textoSistema) agregarMensaje(p.id, 'sistema', textoSistema);
  }
  // «para»: un aviso de Coddvisor que es solo para un lado ('empresa' o 'postulante'). Sin «para», lo ven los dos.
  function agregarMensaje(postulacionId, de, texto, para) {
    var m = { id: nuevoId('m'), postulacionId: postulacionId, de: de, fecha: estado.hoy, texto: texto, alerta: de === 'sistema' ? null : alertaDe(texto) };
    if (para) m.para = para;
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
  // El negocio de una cuenta: el que abrió, o donde trabaja y no está en pausa (R53, RF-TAL-60).
  function empresaDeCuenta(cuentaId) {
    var suyo = estado.empresas.filter(function (x) { return x.cuentaId === cuentaId; })[0], t = trabajoDeCuenta(cuentaId);
    return suyo || (t && !t.enPausa ? estado.empresas.filter(function (x) { return x.id === t.empresaId; })[0] : undefined);
  }
  // ---------- Una cuenta para cada lado (R53, RF-TAL-60) ----------
  function trabajoDeCuenta(cuentaId) { var c = cuenta(cuentaId); return c && c.trabaja || null; }
  function esDuena(cuentaId) { return estado.empresas.some(function (x) { return x.cuentaId === cuentaId; }); }
  function trabajaEnUnNegocio(cuentaId) { return esDuena(cuentaId) || !!trabajoDeCuenta(cuentaId); }
  // En curso: la que espera respuesta y la que ya le interesa a un negocio, con o sin entrevista.
  function enCursoDe(postulanteId) {
    return postulacionesDe(postulanteId).filter(function (p) { return ['nueva', 'interesa', 'entrevista'].indexOf(lecturaDe(p)) !== -1; });
  }
  // Lo que pasa con lo suyo si acepta trabajar en ese negocio.
  function alAceptar(cuentaId, empresaId) {
    var per = postulanteDeCuenta(cuentaId), todas = per ? enCursoDe(per.id).concat(postulacionesDe(per.id).filter(function (p) { return p.etapa === 'reserva'; })) : [];
    var otras = todas.filter(function (p) { return aviso(p.avisoId).empresaId !== empresaId; });
    return { otras: otras, suyas: todas.length - otras.length, perfil: !!per,
      entrevistas: otras.filter(function (p) { return p.entrevista && ['propuesta', 'aceptada'].indexOf(p.entrevista.situacion) !== -1; }).length };
  }
  function aceptarTrabajo(cuentaId, empresaId) {
    alAceptar(cuentaId, empresaId).otras.forEach(function (p) { retirarPostulacion(p, null); });
    cuenta(cuentaId).trabaja = { empresaId: empresaId, enPausa: false };
    cuenta(cuentaId).invitacion = null;
    estado.sesion = { papel: 'empresa', cuentaId: cuentaId };
  }
  function dejarTrabajo(cuentaId) {
    cuenta(cuentaId).trabaja = null;
    estado.sesion = { papel: 'postulante', cuentaId: cuentaId };
  }
  // Los 30 días corren desde que lo lee, y solo cuando ya no queda nada en curso.
  function leerQueSeBorra(cuentaId) {
    var c = cuenta(cuentaId), per = postulanteDeCuenta(cuentaId);
    if (!per || !esDuena(cuentaId) || enCursoDe(per.id).length) return null;
    if (!c.seBorraEl) { c.seBorraEl = estado.hoy + D.parametros.diasParaBorrarElPerfil; guardar(); }
    return c.seBorraEl;
  }
  // Llegó el día: el perfil se vacía, y lo que envió en sus postulaciones queda.
  function borrarPerfilesVencidos() {
    estado.cuentas.forEach(function (c) {
      if (!c.seBorraEl) return;
      var per = postulanteDeCuenta(c.id);
      if (!per || !esDuena(c.id) || enCursoDe(per.id).length) { c.seBorraEl = null; return; }
      if (c.seBorraEl <= estado.hoy) { vaciarPersona(per); c.seBorraEl = null; }
    });
  }
  // Los casos de la franja de prueba: arma los datos de cada uno y dice qué pantalla se abre.
  function sembrarLado(clave) {
    estado = sembrar();
    var h = estado.hoy, dosDias = new Date((h + 2) * 86400000).toISOString().slice(0, 10);
    var comoCarlos = ['registrar', 'invitacion', 'cambio', 'trabaja', 'pausa'].indexOf(clave) !== -1;
    estado.sesion = comoCarlos ? { papel: 'postulante', cuentaId: 'c-post' } : { papel: 'empresa', cuentaId: 'c-emp' };
    function conEntrevista(p) {
      p.entrevista = Object.assign(JSON.parse(JSON.stringify(postulacion('q2').entrevista)), { situacion: 'propuesta', dia: dosDias });
      // Todavía no eligió su hora: la del ejemplo es de otra persona.
      ['hora', 'aceptada', 'ajuste', 'ajusteRespuesta'].forEach(function (k) { delete p.entrevista[k]; });
      p.etapa = 'entrevista'; p.vista = p.vista || h - 1;
    }
    var ver = '/configuracion';
    if (clave === 'postular') ver = '/aviso/' + estado.avisos.filter(function (a) { return a.empresaId !== 'e1' && a.estado === 'activo' && !frenoParaPostular('p-demo', a.id) && !postulacionVigente('p-demo', a.id); })[0].id;
    if (clave === 'perfil') ver = '/perfil';
    if (clave === 'registrar') ver = '/empresa/datos';
    if (clave === 'invitacion' || clave === 'cambio') {
      conEntrevista(postulacion('q9'));
      cuenta('c-post').invitacion = { empresaId: 'e1', vence: h + 7, cambio: clave === 'cambio' };
      ver = '/invitacion';
    }
    if (clave === 'trabaja' || clave === 'pausa') {
      aceptarTrabajo('c-post', 'e1');
      cuenta('c-post').trabaja.enPausa = clave === 'pausa';
    }
    if (clave === 'en-curso' || clave === 'se-borra') {
      // Rosa buscaba trabajo con la misma cuenta de su panadería, de antes de la regla.
      var carlos = postulante('p-demo');
      estado.postulantes.push(Object.assign(JSON.parse(JSON.stringify(carlos)), { id: 'p-rosa', cuentaId: 'c-emp', nombre: 'Rosa Huamán', celular: '912345678', cv: Object.assign({}, carlos.cv, { nombre: 'CV-Rosa-Huaman.pdf' }), documentos: [] }));
      if (clave === 'en-curso') {
        // La segunda, a otro negocio que tampoco es el suyo.
        var otra = enCursoDe('p-demo').filter(function (p) { return p.id !== 'q9' && aviso(p.avisoId).empresaId !== 'e1' && aviso(p.avisoId).estado === 'activo'; })[0];
        [postulacion('q9'), otra].forEach(function (p) { p.postulanteId = 'p-rosa'; });
        conEntrevista(postulacion('q9'));
      }
    }
    estado.casoLado = clave;
    aplicarReglas();
    guardar();
    return ver;
  }
  function mensajesDe(postulacionId) { return estado.mensajes.filter(function (m) { return m.postulacionId === postulacionId; }); }
  function postulacionesDeAviso(avisoId) { return estado.postulaciones.filter(function (p) { return p.avisoId === avisoId; }); }

  // Cómo responde una empresa: lo de antes del prototipo más lo de aquí.
  // Responder es mover la postulación (me interesa, entrevista, contratar o no esta vez).
  // Cerrar el aviso sin contestar, o dejar que se cierre solo por el plazo, cuenta
  // como sin respuesta (RF-TAL-65, 30-dic-2026).
  function cifraDeRespuesta(empresaId) {
    var e = empresa_(empresaId);
    var total = e.historico.total, respondidas = e.historico.respondidas, dias = e.historico.dias * e.historico.respondidas;
    estado.postulaciones.forEach(function (p) {
      var a = aviso(p.avisoId);
      if (a.empresaId !== empresaId || p.etapa === 'retirada') return;
      var respondida = ['interesa', 'entrevista', 'contratado', 'descartado', 'reserva', 'sin_decision'].indexOf(p.etapa) !== -1;
      if (!respondida && p.etapa === 'nueva') return; // todavía dentro del plazo: no cuenta
      total += 1;
      if (respondida) { respondidas += 1; dias += Math.max(0, (p.historial[1] ? p.historial[1].fecha : p.movida) - p.fecha); }
    });
    if (total < D.parametros.minimoPostulacionesParaCifra) return null;
    return { porcentaje: Math.floor((respondidas / total) * 100), dias: respondidas ? Math.max(1, Math.round(dias / respondidas)) : null, total: total };
  }
  // Lo que se le muestra a los demás: con RUC de una persona, los números no salen (RF-TAL-65).
  function numerosPublicos(empresaId) {
    var v = empresa_(empresaId).verificacion;
    return v && v.ruc && esRucDePersona(v.ruc) ? null : cifraDeRespuesta(empresaId);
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

  // ---------- El catálogo de cargos y la búsqueda que predice ----------
  // Los cargos de datos.js más los que un negocio sumó por su cuenta (solo suyos al elegir, de todos al verse).
  function oficiosTodos() { return D.oficios.concat((estado && estado.cargosPropios) || []); }
  function oficioPorClave(clave) { return oficiosTodos().filter(function (o) { return o.clave === clave; })[0]; }
  function areaDe(o) { return D.areas.filter(function (a) { return a.clave === o.area; })[0] || D.areas[D.areas.length - 1]; }
  // Qué tanto coincide lo escrito con un cargo: 0 si no coincide. Se leen las palabras sin tildes y por el comienzo,
  // así «caj» ya encuentra «Cajero» y «vend tienda» encuentra «Vendedor de tienda».
  function puntajeDeCargo(o, palabras, texto) {
    var nombre = normalizar(o.nombre), alias = (o.alias || []).map(normalizar), area = normalizar(areaDe(o).nombre);
    var total = 0;
    for (var i = 0; i < palabras.length; i++) {
      var w = palabras[i], mejor = 0;
      var enNombre = nombre.split(/[^a-z0-9]+/).filter(Boolean);
      if (enNombre.some(function (x) { return x === w; })) mejor = 40;
      else if (enNombre.some(function (x) { return x.indexOf(w) === 0; })) mejor = 30;
      else if (alias.some(function (a) { return a.split(/[^a-z0-9]+/).some(function (x) { return x.indexOf(w) === 0; }); })) mejor = 22;
      else if (nombre.indexOf(w) !== -1) mejor = 14;
      else if (w.length > 2 && area.indexOf(w) !== -1) mejor = 5;
      if (!mejor) return 0;
      total += mejor;
    }
    if (nombre === texto) total += 100; else if (nombre.indexOf(texto) === 0) total += 50;
    return total;
  }
  // Cuántos avisos se publicaron de cada cargo en la ventana de días (un dato), activos o no. Es la demanda real de Talento.
  function avisosPorCargo() {
    var desde = estado.hoy - D.busqueda.ventanaDias, n = {};
    estado.avisos.forEach(function (a) { if (a.publicado >= desde && a.oficio && a.oficio !== 'otro') n[a.oficio] = (n[a.oficio] || 0) + 1; });
    return n;
  }
  // Los más pedidos: salen de los avisos publicados. Si todavía hay pocos (menos de «minimoParaOrdenar»), se completa con la lista
  // de arranque de cargos.js, que es una hipótesis.
  function masPedidos(cuantos, empresaId) {
    var n = avisosPorCargo(), vistos = {}, r = [];
    function puede(o) { return o && o.clave !== 'otro' && (!o.propio || o.empresaId === empresaId); }
    Object.keys(n).filter(function (k) { return n[k] >= D.busqueda.minimoParaOrdenar; }).sort(function (a, b) { return n[b] - n[a] || (a < b ? -1 : 1); }).forEach(function (k) {
      var o = oficioPorClave(k); if (puede(o) && !vistos[k]) { vistos[k] = 1; r.push(o); }
    });
    D.masComunes.forEach(function (k) { var o = oficioPorClave(k); if (puede(o) && !vistos[k]) { vistos[k] = 1; r.push(o); } });
    return r.slice(0, cuantos);
  }
  // Los cargos que usan la plantilla general de su área y más se publican: a esos conviene escribirles su plantilla propia.
  function cargosSinPlantillaPropia(cuantos) {
    var n = avisosPorCargo();
    return Object.keys(n).map(function (k) { return { o: oficioPorClave(k), n: n[k] }; })
      .filter(function (x) { return x.o && x.o.deArea; }).sort(function (a, b) { return b.n - a.n || (a.o.nombre < b.o.nombre ? -1 : 1); }).slice(0, cuantos || 10);
  }
  // Los cargos que van con lo escrito, de mejor a peor. Sin texto, los más comunes.
  function buscarCargos(texto, cuantos, empresaId) {
    var t = normalizar(texto).replace(/\s+/g, ' ').trim();
    var todos = oficiosTodos().filter(function (o) { return o.clave !== 'otro' && (!o.propio || o.empresaId === empresaId); });
    if (!t) return masPedidos(cuantos || 10, empresaId);
    var palabras = t.split(' ');
    return todos.map(function (o) { return { o: o, p: puntajeDeCargo(o, palabras, t) }; })
      .filter(function (x) { return x.p > 0; })
      .sort(function (a, b) { return b.p - a.p || a.o.nombre.length - b.o.nombre.length || (a.o.nombre < b.o.nombre ? -1 : 1); })
      .slice(0, cuantos || D.busqueda.sugerencias).map(function (x) { return x.o; });
  }
  // Un negocio suma un cargo que no está, con todo lo que se pide en un aviso. Queda en la cola de sugerencias
  // para que el equipo lo revise y, si se repite, lo sume a la lista de todos.
  function agregarCargoPropio(empresaId, d) {
    var nombre = String(d.nombre || '').trim().replace(/\s+/g, ' ').slice(0, 60);
    if (nombre.length < 3) return { ok: false, motivo: 'nombre' };
    var igual = buscarCargos(nombre, 1, empresaId)[0];
    if (igual && normalizar(igual.nombre) === normalizar(nombre)) return { ok: true, clave: igual.clave, yaEstaba: true };
    if (tieneFrase(nombre, D.sugerencias.prohibidas)) return { ok: false, motivo: 'prohibido' };
    var o = {
      clave: 'c-' + nuevoId('x'), nombre: nombre, area: d.area || 'otros', tipos: d.tipos && d.tipos.length ? d.tipos : ['oficio'],
      alias: [], descripcion: d.descripcion, tareas: d.tareas, requisitos: d.requisitos, preguntas: d.preguntas,
      propio: true, empresaId: empresaId,
    };
    if (!estado.cargosPropios) estado.cargosPropios = [];
    estado.cargosPropios.push(o);
    sugerir('oficio', nombre, empresaId);
    return { ok: true, clave: o.clave };
  }

  // ---------- Lo que guarda la persona que busca trabajo ----------
  function guardadosDe(postulanteId) {
    var p = postulante(postulanteId);
    return p && p.guardados ? p.guardados : [];
  }
  function estaGuardado(postulanteId, avisoId) { return guardadosDe(postulanteId).indexOf(avisoId) !== -1; }
  // Guarda o quita un aviso. Devuelve true si quedó guardado, false si se quitó, null si no se pudo.
  function alternarGuardado(postulanteId, avisoId) {
    var p = postulante(postulanteId);
    if (!p || !aviso(avisoId)) return null;
    if (!p.guardados) p.guardados = [];
    var i = p.guardados.indexOf(avisoId);
    if (i !== -1) { p.guardados.splice(i, 1); return false; }
    if (p.guardados.length >= D.busqueda.guardadosMaximo) return null;
    p.guardados.unshift(avisoId);
    return true;
  }
  // Las búsquedas recientes son del dispositivo, no de la cuenta: sirven también sin entrar.
  function busquedasRecientes() { return (estado.busquedas || []); }
  function clavDeBusqueda(b) { return JSON.stringify([normalizar(b.q), b.distrito || '', b.cerca || 0, (b.jornadas || []).slice().sort(), b.categoria || '', b.fecha || '', b.salario || '', (b.contratos || []).slice().sort(), (b.modalidades || []).slice().sort(), b.exp || '']); }
  function registrarBusqueda(b) {
    var hay = normalizar(b.q).trim() || b.distrito || b.cerca || (b.jornadas || []).length || b.categoria || b.fecha || b.salario || (b.contratos || []).length || (b.modalidades || []).length || b.exp;
    if (!hay) return;
    if (!estado.busquedas) estado.busquedas = [];
    var k = clavDeBusqueda(b);
    estado.busquedas = estado.busquedas.filter(function (x) { return clavDeBusqueda(x) !== k; });
    estado.busquedas.unshift(JSON.parse(JSON.stringify(b)));
    estado.busquedas = estado.busquedas.slice(0, D.busqueda.recientes);
  }
  function olvidarBusqueda(i) { if (estado.busquedas) estado.busquedas.splice(i, 1); }
  function olvidarBusquedas() { estado.busquedas = []; }

  // ---------- Cuánto cuesta ir: la distancia entre dos distritos, en kilómetros ----------
  function kmEntreDistritos(a, b) {
    if (a === b) return 0;
    var x = centroDelDistrito(a), y = centroDelDistrito(b);
    if (!x || !y) return null;
    return metrosEntre(x, y) / 1000;
  }
  // El pago mínimo de una opción, llevado al mes, para poder comparar. Con «por día» y «por hora» es una cuenta gruesa.
  function sueldoAlMes(s) {
    var F = D.filtrosDeBusqueda;
    if (s.periodo === 'dia') return s.min * F.diasAlMes;
    if (s.periodo === 'hora') return s.min * F.horasAlDia * F.diasAlMes;
    return s.min;
  }
  function contratoDe(a) {
    if (a.contrato) return a.contrato;
    var tipo = (opcionesDe(a)[0] || {}).tipo;
    var c = D.contratos.filter(function (x) { return x.paraTipos.indexOf(tipo) !== -1; })[0];
    return c ? c.clave : D.contratos[0].clave;
  }

  // ---------- La cuenta de quien busca trabajo ----------
  // Un mensaje del formulario de contacto. Queda en el libro de mensajes; en el prototipo no sale a ningún lado.
  function enviarContacto(cuentaId, asunto, mensaje) {
    if (!estado.contactos) estado.contactos = [];
    var c = { id: nuevoId('ct'), cuentaId: cuentaId, asunto: asunto, mensaje: String(mensaje).slice(0, 1000), fecha: estado.hoy };
    estado.contactos.push(c);
    return c;
  }
  // Borra la cuenta de la persona: su perfil, lo que guardó y sus postulaciones. Las postulaciones que ya vio una empresa
  // quedan sin nombre (ver N-18: lo personal no vive donde no se puede editar).
  function eliminarCuentaDePersona(cuentaId) {
    var p = postulanteDeCuenta(cuentaId);
    if (p) vaciarPersona(p);
    estado.cuentas = estado.cuentas.filter(function (c) { return c.id !== cuentaId; });
    if (estado.sesion && estado.sesion.cuentaId === cuentaId) estado.sesion = { papel: null, cuentaId: null };
  }
  function vaciarPersona(p) {
    // La persona queda como «Cuenta eliminada»: las empresas conservan la postulación, sin ningún dato suyo.
    ['correo', 'celular', 'cv', 'documentos', 'experiencias', 'habilidades', 'jornadaBusca', 'distritosPosibles', 'guardados'].forEach(function (k) { delete p[k]; });
    p.nombre = 'Cuenta eliminada'; p.cuentaId = null; p.distrito = ''; p.oficios = []; p.experiencia = ''; p.estudios = ''; p.disponibilidad = []; p.whatsapp = false; p.eliminada = true;
    estado.alertas = estado.alertas.filter(function (x) { return x.postulanteId !== p.id; });
  }
  // «Olvidar mis datos» de quien trabaja en un negocio: se borra lo suyo de buscar trabajo y la cuenta sigue (RF-TAL-16).
  function olvidarLoDePersona(cuentaId) {
    var p = postulanteDeCuenta(cuentaId);
    if (!p) return;
    enCursoDe(p.id).forEach(function (x) { retirarPostulacion(x, null); });
    vaciarPersona(p);
  }

  // ---------- Su próximo paso, con pruebas (arquitectura/talento/propuestas/talento-su-proximo-paso.md) ----------
  // Lo que el aviso promete se comprueba con la «libreta»: la planilla que el negocio lleva en Coddvisor.
  // Sin libreta no se inventa nada: se dice que el negocio todavía no la lleva.
  var P2 = D.proximoPaso;
  function libretaDe(empresaId) { var e = empresa_(empresaId); return (e && e.libreta) || null; }
  // Un ascenso cuenta si pasó dentro de la ventana («este año») y la persona lleva el mínimo en el puesto nuevo.
  function ascensoCuenta(x) {
    var meses = (estado.hoy - x.dia) / P2.diasPorMes;
    return meses >= P2.mesesMinimosEnPuestoNuevo && meses <= P2.ventanaAscensosMeses;
  }
  // El pago mensual de una opción, si es por mes; si no, null.
  function sueldoMensualDe(o) { return o && o.sueldo && o.sueldo.periodo === 'mes' ? o.sueldo.min : null; }
  // La escalera del aviso: dónde entra la persona, a qué puede pasar y con qué pruebas. El primer paso
  // lleva el sueldo del aviso (lo que ofrece hoy), no el de la libreta.
  function escaleraDe(a) {
    var lib = libretaDe(a.empresaId), o = opcionesDe(a)[0];
    var base = lib && lib.escaleras && lib.escaleras[a.oficio];
    var pasos = (base || [{ puesto: a.titulo, sueldo: null }]).map(function (x, i) {
      return { puesto: x.puesto, sueldo: i === 0 ? (sueldoMensualDe(o) != null ? sueldoMensualDe(o) : x.sueldo) : x.sueldo, aqui: i === 0, siguiente: i === 1 };
    });
    var subieron = lib ? (lib.ascensos || []).filter(function (x) { return x.oficio === a.oficio && ascensoCuenta(x); }) : [];
    var alSiguiente = subieron.filter(function (x) { return x.hasta === 1; });
    var comprobado = !!base && pasos.length > 1 && alSiguiente.length >= P2.minimoCasosAscenso;
    return {
      pasos: pasos, casos: subieron.length, alSiguiente: alSiguiente.length, comprobado: comprobado, conLibreta: !!lib,
      // Cuánto tardaron, solo con el mínimo de casos: con uno solo se reconoce a quien subió.
      meses: comprobado ? alSiguiente.map(function (x) { return x.tardo; }).sort(function (x, y) { return x - y; }) : [],
      puestoSiguiente: pasos[1] ? pasos[1].puesto : null,
    };
  }
  // «Aquí N personas pasaron a … este año», o null si no está comprobado.
  function pasoComprobado(a) {
    var x = escaleraDe(a);
    return x.comprobado ? { n: x.alSiguiente, puesto: x.puestoSiguiente } : null;
  }
  // La mejor señal del negocio para la tarjeta, en orden: el pago a tiempo (con su planilla), que
  // contesta rápido, que la gente se queda y un sello ganado. Si no hay ninguna, nada: no se inventa.
  function mejorSenal(empresaId) {
    var T = P2.textos, lib = libretaDe(empresaId);
    if (lib && lib.pagos && lib.pagos.meses >= P2.mesesSenalPago) {
      var pg = lib.pagos;
      return { clave: 'pago', texto: pg.aTiempo === pg.meses ? fmt(T.senalPagoCompleto, { n: pg.meses }) : fmt(T.senalPagoParte, { x: pg.aTiempo, n: pg.meses }) };
    }
    var c = cifraDeRespuesta(empresaId), R = D.parametros.respondeRapido;
    if (c && c.dias != null && c.porcentaje >= R.porcentaje && c.dias <= R.dias) return { clave: 'contesta', texto: fmt(T.senalContesta, { dias: c.dias + (c.dias === 1 ? ' día' : ' días') }) };
    if (lib && lib.siguen && lib.siguen.de >= P2.minimoPersonasSiguen) return { clave: 'siguen', texto: fmt(T.senalSiguen, { s: lib.siguen.siguen, d: lib.siguen.de }) };
    var sellos = sellosDe(empresaId), ganado = sellosGanados(empresaId)[0];
    if (ganado) return { clave: 'sello', texto: sellos[ganado].base };
    return null;
  }
  // «Respondió a X de las Y personas que postularon en {mes}»: el mes calendario anterior. Lo de antes
  // del prototipo (historicoMesPasado) más lo de aquí. Con pocas postulaciones no se dice.
  function respondioElMesPasado(empresaId) {
    if (!numerosPublicos(empresaId)) return null;
    var e = empresa_(empresaId), mes = mesDe(estado.hoy) - 1, hm = e.historicoMesPasado || { total: 0, respondidas: 0 };
    var x = hm.respondidas, y = hm.total;
    estado.postulaciones.forEach(function (p) {
      if (mesDe(p.fecha) !== mes || p.etapa === 'retirada' || p.etapa === 'nueva' || aviso(p.avisoId).empresaId !== empresaId) return;
      y += 1;
      if (['interesa', 'entrevista', 'contratado', 'descartado', 'reserva', 'sin_decision'].indexOf(p.etapa) !== -1) x += 1;
    });
    if (y < D.parametros.minimoPostulacionesParaCifra) return null;
    var nombreMes = new Date(Date.UTC(Math.floor(mes / 12), mes % 12, 1)).toLocaleDateString(D.pais.idioma, { month: 'long', timeZone: 'UTC' }).toLowerCase();
    return { x: x, y: y, mes: nombreMes };
  }
  // El plazo que se promete. Hoy el del compromiso «responde» y el general son el mismo: 10 días.
  function plazoDeRespuesta(empresaId) { return D.parametros.plazoRespuestaDias; }
  // Un pago por hora o por día llevado al mes, con las horas y los días que se usaron para la cuenta.
  function alMesAproximado(opcion) {
    var s = opcion.sueldo, j = D.horasPorJornada[opcion.jornada] || {}, finDeSemana = opcion.jornada === 'Fines de semana';
    var horas = j.horas || P2.horasDeReferenciaPorHoras, dias = finDeSemana ? P2.diasFinDeSemanaAlMes : D.filtrosDeBusqueda.diasAlMes;
    var mes = s.periodo === 'hora' ? s.min * horas * dias : s.periodo === 'dia' ? s.min * dias : s.min;
    return { mes: Math.round(mes * 100) / 100, horas: horas, dias: dias, periodo: s.periodo, finDeSemana: finDeSemana };
  }
  // La línea que aclara un pago que no es un sueldo mensual de tiempo completo. Devuelve la clave del
  // texto (D.proximoPaso.textos) y los números; la pantalla pone el formato del dinero.
  function pagoClaro(opcion) {
    var s = opcion.sueldo, x = alMesAproximado(opcion), medio = opcion.jornada === 'Medio tiempo';
    if (s.periodo === 'hora') return { clave: medio ? 'medioTiempoHora' : x.finDeSemana ? 'porHoraFinDeSemana' : 'porHora', horas: x.horas, dias: x.dias, mes: x.mes };
    if (s.periodo === 'dia') return { clave: 'porDia', horas: x.horas, dias: x.dias, mes: x.mes };
    if (medio) return { clave: 'medioTiempoMes', horas: x.horas, sueldo: s.min };
    return null;
  }
  // «Cada quincena, por Yape o a su cuenta», desde la libreta.
  function textoDePago(empresaId) {
    var lib = libretaDe(empresaId), F = D.formasDePagoDelSueldo;
    if (!lib || !lib.pago) return null;
    return F.cada[lib.pago.cada] + ', ' + lib.pago.medios.map(function (m) { return F.medios[m]; }).join(F.unir);
  }
  // Lo que se lleva a casa con una opción del aviso. Cada fila: { texto, monto } (número, en soles),
  // { texto, monto, menos: true } para un descuento, { texto, monto, aprox: true } o { texto, valor } (texto).
  // Se cuenta en céntimos para no arrastrar decimales. Nunca cambia el mínimo legal: solo lo explica.
  function loQueSeLleva(a, opcion) {
    var o = opcion || opcionesDe(a)[0], s = o.sueldo, T = P2.textos, DL = D.descuentosDeLey, filas = [];
    var e = empresa_(a.empresaId), cuando = textoDePago(a.empresaId);
    // La subvención de prácticas no lleva aporte de pensión (Ley 28518): se muestra tal cual.
    var practica = D.queBusca.tiposPracticas.indexOf(o.tipo) !== -1;
    if (s.periodo === 'mes' && practica) {
      filas.push({ texto: T.filaSubvencion, monto: s.min });
    } else if (s.periodo === 'mes') {
      var pension = DL.pension.filter(function (x) { return x.clave === DL.porDefecto; })[0];
      var cent = Math.round(s.min * 100), desc = Math.round(cent * pension.tasa);
      filas.push({ texto: s.tipo === 'rango' ? T.filaSueldoDesde : T.filaSueldo, monto: cent / 100 });
      filas.push({ texto: pension.texto, monto: desc / 100, menos: true });
      filas.push({ texto: T.filaDeposito, monto: (cent - desc) / 100 });
    } else {
      var x = alMesAproximado(o);
      filas.push({ texto: s.periodo === 'hora' ? T.filaPorHora : T.filaPorDia, monto: s.min });
      filas.push({ texto: s.periodo === 'hora' ? fmt(T.filaAlMesHoras, { horas: x.horas }) : fmt(T.filaAlMesDias, { dias: x.dias }), monto: x.mes, aprox: true });
    }
    if (cuando) filas.push({ texto: T.filaCuando, valor: cuando });
    var ben = (e.ficha && e.ficha.beneficios) || [];
    if (ben.length) filas.push({ texto: T.filaAdemas, valor: ben.map(function (k) { var b = D.criterio.beneficios.filter(function (y) { return y.clave === k; })[0]; return b ? b.texto : k; }).join(', ') });
    return { filas: filas, aproximado: DL.aproximado, siAfp: s.periodo === 'mes' && !practica ? DL.siAfp : null, variasOpciones: opcionesDe(a).length > 1 ? DL.variasOpciones : null };
  }
  // Cómo trata a su gente, con los datos de su planilla. Sin libreta, null.
  function comoTrataASuGente(empresaId) {
    var lib = libretaDe(empresaId), T = P2.textos, filas = [];
    if (!lib) return null;
    if (lib.pagos && lib.pagos.meses) filas.push([T.filaPago, fmt(T.valorPago, { x: lib.pagos.aTiempo, n: lib.pagos.meses })]);
    if (lib.siguen && lib.siguen.de >= P2.minimoPersonasSiguen) filas.push([T.filaSiguen, fmt(T.valorSiguen, { s: lib.siguen.siguen, d: lib.siguen.de })]);
    if (lib.planillaDesdeDia1) filas.push([T.filaPlanilla, T.valorPlanilla]);
    return filas;
  }
  // Cuánto más paga una opción que el trabajo anterior de la persona. Solo con su permiso y si es más:
  // nunca se muestra en la ficha que ve el negocio.
  function diferenciaConAnterior(per, opcion) {
    if (!per || !per.permisoSueldoAnterior || !per.sueldoAnterior || !opcion) return null;
    // Una subvención de prácticas no se compara con un sueldo.
    if (D.queBusca.tiposPracticas.indexOf(opcion.tipo) !== -1) return null;
    var mes = opcion.sueldo.periodo === 'mes' ? opcion.sueldo.min : alMesAproximado(opcion).mes;
    var d = Math.round(mes - per.sueldoAnterior);
    return d > 0 ? d : null;
  }
  // ¿Qué busca hoy? Ordena avisos, nunca personas. El desempate es el orden del buscador.
  function ordenarPorLoQueBusca(lista, clave, per) {
    var base = ordenDelBuscador(lista), Q = D.queBusca;
    function puntaje(a) {
      var ops = opcionesDe(a), jornadas = ops.map(function (o) { return o.jornada; }), r = [0, 0];
      if (clave === 'sueldo') r = [Math.max.apply(null, ops.map(function (o) { return o.sueldo.periodo === 'mes' ? o.sueldo.min : alMesAproximado(o).mes; })), 0];
      else if (clave === 'crecer') { var x = escaleraDe(a); r = [x.casos, x.pasos.length]; }
      else if (clave === 'horario') {
        var marcadas = per ? (per.jornadaBusca || []).concat(per.disponibilidad || []) : [];
        r = marcadas.length ? [jornadas.filter(function (j) { return marcadas.indexOf(j) !== -1; }).length, 0]
          : [jornadas.some(function (j) { return Q.jornadasFlexibles.indexOf(j) !== -1; }) ? 1 : 0, 0];
      } else if (clave === 'primero') r = [a.sinExperiencia ? 1 : 0, ops.some(function (o) { return Q.tiposPracticas.indexOf(o.tipo) !== -1; }) ? 1 : 0];
      return r;
    }
    // El puntaje se calcula una vez por aviso; a igual puntaje, queda el orden de la lista.
    var indice = base.map(function (a, i) { return { a: a, i: i, p: puntaje(a) }; });
    return indice.sort(function (x, y) {
      return y.p[0] - x.p[0] || y.p[1] - x.p[1] || x.i - y.i;
    }).map(function (x) { return x.a; });
  }
  // El primer día: lo que se acordó al contratar o, si la contratación es de antes, la plantilla de la
  // libreta con el día en que empezó la relación (así el primer día y la relación dicen lo mismo).
  function primerDiaDe(p) {
    if (p.primerDia) return p.primerDia;
    if (p.etapa !== 'contratado') return null;
    var a = aviso(p.avisoId), lib = libretaDe(a.empresaId), pd = (lib && lib.primerDia) || {};
    var e = empresa_(a.empresaId), dueno = e.cuentaId ? cuenta(e.cuentaId) : null;
    return { dia: relacionDe(p).inicio, hora: pd.hora || null, preguntarPor: pd.preguntarPor || (dueno ? dueno.nombre : e.verificacion.nombre), llevar: (pd.llevar || []).slice(), sueldoLlega: textoDePago(a.empresaId) };
  }
  // Contratar con su primer día: la relación empieza ese día.
  function contratar(p, primerDia, textoSistema) {
    p.primerDia = primerDia;
    p.relacion = nuevaRelacion(primerDia);
    moverEtapa(p, 'contratado', textoSistema);
  }
  // Mi camino: hacia dónde va la persona. «hoy» sale de su trabajo más reciente en Talento o de su
  // experiencia; el sueldo, el del puesto en Talento o, si viene de su experiencia, solo con su permiso. «otros» es el promedio
  // de los ascensos de todas las libretas desde ese oficio, solo con el mínimo de casos.
  function caminoDe(per) {
    // Solo lo que ya empezó: lo que empieza después lo dice loQueYaProbo («Empieza en…»).
    var conRelacion = postulacionesDe(per.id).filter(function (p) { var r = relacionDe(p); return r && yaLlego(p) && !noSeVe(r); })
      .sort(function (x, y) { return relacionDe(y).inicio - relacionDe(x).inicio; });
    var hoy = null;
    if (conRelacion.length) {
      var p = conRelacion[0], a = aviso(p.avisoId), r = relacionDe(p), o = opcionDe(a, p.opcionId), of = oficioPorClave(a.oficio);
      var activa = r.estado === 'activa';
      // El sueldo es el de ese puesto, activo o cerrado: el sueldo anterior que escribió la persona es de otro trabajo.
      hoy = { puesto: of ? of.nombre : a.titulo, oficio: a.oficio, sueldo: sueldoMensualDe(o), activa: activa };
    } else if ((per.experiencias || [])[0]) {
      var ex = per.experiencias[0], of2 = oficioPorClave(ex.oficio);
      hoy = { puesto: of2 ? of2.nombre : ex.negocio, oficio: ex.oficio, sueldo: per.permisoSueldoAnterior ? per.sueldoAnterior : null, activa: false };
    }
    var otros = null;
    if (hoy) {
      var casos = [];
      estado.empresas.forEach(function (e) {
        var lib = e.libreta;
        if (!lib || !lib.escaleras || !lib.escaleras[hoy.oficio]) return;
        (lib.ascensos || []).forEach(function (x) {
          var paso = lib.escaleras[hoy.oficio][x.hasta];
          if (x.oficio === hoy.oficio && paso && ascensoCuenta(x)) casos.push({ puesto: paso.puesto, sueldo: paso.sueldo, tardo: x.tardo });
        });
      });
      if (casos.length >= P2.minimoCasosCamino) {
        var cuenta_ = {};
        casos.forEach(function (c) { cuenta_[c.puesto] = (cuenta_[c.puesto] || 0) + 1; });
        var puesto = Object.keys(cuenta_).sort(function (x, y) { return cuenta_[y] - cuenta_[x]; })[0];
        var suma = casos.reduce(function (t, c) { return t + c.sueldo; }, 0), meses = casos.reduce(function (t, c) { return t + c.tardo; }, 0);
        otros = { puesto: puesto, sueldo: Math.round(suma / casos.length), meses: Math.round(meses / casos.length), casos: casos.length };
      }
    }
    var oficios = (per.oficios || []).concat(hoy ? [hoy.oficio] : []);
    var cursos = (D.cursos || []).filter(function (c) { return c.oficios.some(function (o) { return oficios.indexOf(o) !== -1; }); });
    return { hoy: hoy, otros: otros, cursos: cursos };
  }

  window.TalentoAlmacen = {
    leer: leer, guardar: guardar, cambiar: cambiar, deshacer: deshacer, reiniciar: reiniciar,
    get estado() { return estado; }, nuevoId: nuevoId, aplicarReglas: aplicarReglas,
    plazoFichaRuc: plazoFichaRuc, fichaRucVencida: fichaRucVencida, puedePublicar: puedePublicar, reanudarAvisos: reanudarAvisos,
    fichaPorRevisar: fichaPorRevisar, aceptarFicha: aceptarFicha, noAceptarFicha: noAceptarFicha, anotarDelEquipo: anotarDelEquipo,
    moverEtapa: moverEtapa, agregarMensaje: agregarMensaje,
    aviso: aviso, empresa: empresa_, postulante: postulante, postulacion: postulacion, cuenta: cuenta,
    postulanteDeCuenta: postulanteDeCuenta, empresaDeCuenta: empresaDeCuenta, mensajesDe: mensajesDe,
    postulacionesDeAviso: postulacionesDeAviso, cifraDeRespuesta: cifraDeRespuesta, numerosPublicos: numerosPublicos,
    resumenDeOpiniones: resumenDeOpiniones, avisosActivosDe: avisosActivosDe, cupoDelMes: cupoDelMes,
    cicloActual: cicloActual, suscripcionSiguiente: suscripcionSiguiente, planPorClave: planPorClave,
    invitar: invitar, invitacionDe: invitacionDe, invitacionesDeEmpresa: invitacionesDeEmpresa, consumirInvitacion: consumirInvitacion, responderInvitacion: responderInvitacion,
    TERMINADAS: TERMINADAS, seCorrige: seCorrige, finDeLaEspera: finDeLaEspera, lecturaDe: lecturaDe, sinRespuestaDeAviso: sinRespuestaDeAviso, enProcesoDeAviso: enProcesoDeAviso,
    cerrarAviso: cerrarAviso, publicarCorreccion: publicarCorreccion, renovarAviso: renovarAviso, postulacionVigente: postulacionVigente, quitarDeLaLista: quitarDeLaLista,
    cambiosDesdeQuePostulo: cambiosDesdeQuePostulo, citaVigente: citaVigente, cancelarCitaVigente: cancelarCitaVigente,
    plantilla: plantilla, tieneFrase: tieneFrase, rucConFormaValida: rucConFormaValida, normalizar: normalizar,
    verificada: verificada, conRuc: conRuc, enRevision: enRevision, consultarRuc: consultarRuc, cotejarRuc: cotejarRuc, esRucDePersona: esRucDePersona,
    opcionesDe: opcionesDe, opcionDe: opcionDe, minimoLegal: minimoLegal, conPrimeraOpcion: conPrimeraOpcion,
    metrosEntre: metrosEntre, tipoDeLocal: tipoDeLocal, centroDelDistrito: centroDelDistrito, leerUbicacion: leerUbicacion,
    puntoCuadraConDistrito: puntoCuadraConDistrito, sortearZona: sortearZona, zonaPublica: zonaPublica, puedeVerExacta: puedeVerExacta,
    ubicacionExacta: ubicacionExacta, sugerir: sugerir, colaDeSugerencias: colaDeSugerencias,
    motivosDeCambioDeLocal: motivosDeCambioDeLocal, aplicarCambioDeLocal: aplicarCambioDeLocal,
    derecho: derecho, planDeLaEmpresa: planDeLaEmpresa, registrarPago: registrarPago, pagosDe: pagosDe, confirmarPago: confirmarPago,
    trabajoDeCuenta: trabajoDeCuenta, esDuena: esDuena, trabajaEnUnNegocio: trabajaEnUnNegocio, enCursoDe: enCursoDe, alAceptar: alAceptar, aceptarTrabajo: aceptarTrabajo, dejarTrabajo: dejarTrabajo, leerQueSeBorra: leerQueSeBorra, olvidarLoDePersona: olvidarLoDePersona, sembrarLado: sembrarLado,
    equipoDe: equipoDe, cupoDeEquipo: cupoDeEquipo, invitarAlEquipo: invitarAlEquipo, quitarDelEquipo: quitarDelEquipo, registrarVista: registrarVista, cifrasDelAviso: cifrasDelAviso,
    oficiosTodos: oficiosTodos, oficioPorClave: oficioPorClave, areaDe: areaDe, buscarCargos: buscarCargos, masPedidos: masPedidos, cargosSinPlantillaPropia: cargosSinPlantillaPropia, avisosPorCargo: avisosPorCargo, agregarCargoPropio: agregarCargoPropio,
    guardadosDe: guardadosDe, estaGuardado: estaGuardado, alternarGuardado: alternarGuardado, busquedasRecientes: busquedasRecientes, registrarBusqueda: registrarBusqueda,
    olvidarBusqueda: olvidarBusqueda, olvidarBusquedas: olvidarBusquedas, kmEntreDistritos: kmEntreDistritos, sueldoAlMes: sueldoAlMes, contratoDe: contratoDe,
    enviarContacto: enviarContacto, eliminarCuentaDePersona: eliminarCuentaDePersona,
    avisosDe: avisosDe, sinLeer: sinLeer, marcarLeidos: marcarLeidos, fechaDelPais: fechaDelPais, canalDe: canalDe, guardarCanal: guardarCanal,
    cuposDe: cuposDe, ocupaCupo: ocupaCupo, avisoQueEspera: avisoQueEspera, areaCorta: areaCorta, focoAlPostular: focoAlPostular, frenoParaPostular: frenoParaPostular,
    gastaCupo: gastaCupo, motivosPara: motivosPara, textoMotivo: textoMotivo, textoMotivoParaElNegocio: textoMotivoParaElNegocio, motivoParaLaPersona: motivoParaLaPersona, pasoDelMotivo: pasoDelMotivo, descartar: descartar, paraOtraOportunidad: paraOtraOportunidad,
    responderReserva: responderReserva, salirDeReserva: salirDeReserva, reservaDe: reservaDe, invitarReserva: invitarReserva, pausasDe: pausasDe, tengoRequisito: tengoRequisito,
    loQueFrena: loQueFrena, huboTratoReal: huboTratoReal, descarteAnticipadoDe: descarteAnticipadoDe, descartesDelAnio: descartesDelAnio, descartarAnticipado: descartarAnticipado,
    porQueSale: porQueSale, ordenDelBuscador: ordenDelBuscador, respondeATiempo: respondeATiempo,
    confirmacionesDe: confirmacionesDe, puedeConfirmar: puedeConfirmar, confirmarHabilidades: confirmarHabilidades, companerosDe: companerosDe, pedirCompanero: pedirCompanero, confirmaCompanero: confirmaCompanero, olvidarConfirmacion: olvidarConfirmacion,
    miGenteDe: miGenteDe, miGenteDePersona: miGenteDePersona, enMiGente: enMiGente, ofrecerMiGente: ofrecerMiGente, responderMiGente: responderMiGente, renovarMiGente: renovarMiGente, salirDeMiGente: salirDeMiGente, llamarMiGente: llamarMiGente, llamadosDe: llamadosDe, llamadosParaPersona: llamadosParaPersona, responderLlamado: responderLlamado,
    compromisoDe: compromisoDe, puedeComprometerse: puedeComprometerse, firmarCompromiso: firmarCompromiso, sellosDe: sellosDe, sellosGanados: sellosGanados,
    horariosDe: horariosDe, horariosLibres: horariosLibres, horasSinCosto: horasSinCosto, horasParaLaCita: horasParaLaCita, emergenciasUsadas: emergenciasUsadas, proponerCita: proponerCita, necesitaConfirmarCelular: necesitaConfirmarCelular, elegirHora: elegirHora, confirmarCita: confirmarCita, cancelarCita: cancelarCita, citaYaPaso: citaYaPaso, marcarLlegada: marcarLlegada, plantonesDe: plantonesDe, marcarNoLlego: marcarNoLlego, vioReglaPlanton: vioReglaPlanton, disputarPlanton: disputarPlanton, noMeSentiSegura: noMeSentiSegura, asistenciaDe: asistenciaDe, asistenciaDePersona: asistenciaDePersona, asistenciaDeNegocio: asistenciaDeNegocio, noMeRecibieron: noMeRecibieron, diaDeFecha: diaDeFecha,
    historialEnEmpresa: historialEnEmpresa, desdeQueInteresa: desdeQueInteresa, huboEntrevista: huboEntrevista, crearPostulacion: crearPostulacion, retirarPostulacion: retirarPostulacion, postulacionesDe: postulacionesDe,
    relacionDe: relacionDe, diasDeRelacion: diasDeRelacion, valoracionDe: valoracionDe, pedirCierre: pedirCierre, confirmarCierre: confirmarCierre,
    disputarCierre: disputarCierre, motivoSinValoracion: motivoSinValoracion, puedeValorar: puedeValorar, valorar: valorar, responderValoracion: responderValoracion,
    libretaDe: libretaDe, escaleraDe: escaleraDe, pasoComprobado: pasoComprobado, mejorSenal: mejorSenal, respondioElMesPasado: respondioElMesPasado, plazoDeRespuesta: plazoDeRespuesta,
    alMesAproximado: alMesAproximado, pagoClaro: pagoClaro, textoDePago: textoDePago, loQueSeLleva: loQueSeLleva, comoTrataASuGente: comoTrataASuGente, diferenciaConAnterior: diferenciaConAnterior,
    ordenarPorLoQueBusca: ordenarPorLoQueBusca, primerDiaDe: primerDiaDe, contratar: contratar, caminoDe: caminoDe,
    // Primer día y semana, Entrega 1
    ahoraEnMinutos: ahoraEnMinutos, hhmm: hhmm, minutosDe: minutosDe, horaDelPrimerDia: horaDelPrimerDia, inicioEnMinutos: inicioEnMinutos, momentoVispera: momentoVispera, momentoManana: momentoManana,
    llegadaDe: llegadaDe, yaLlego: yaLlego, primerDiaEnCurso: primerDiaEnCurso, esperaLlegada: esperaLlegada, noSeVe: noSeVe,
    corregirPrimerDia: corregirPrimerDia, confirmarAcuerdo: confirmarAcuerdo, algoNoCalza: algoNoCalza, noCalzaPendiente: noCalzaPendiente, motivoNoCalza: motivoNoCalza,
    confirmarQueVa: confirmarQueVa, noPodreIr: noPodreIr, proponerFechaPersona: proponerFechaPersona, reprogramarPrimerDia: reprogramarPrimerDia, cerrarSinEmpezar: cerrarSinEmpezar,
    marcarLlegadaPersona: marcarLlegadaPersona, marcarLlegadaNegocio: marcarLlegadaNegocio, yoSiFui: yoSiFui, noMeRecibieronPrimerDia: noMeRecibieronPrimerDia, darDeAlta: darDeAlta,
    responderDia1: responderDia1, respuestaDia1: respuestaDia1, reemplazosDe: reemplazosDe, ofrecerReemplazo: ofrecerReemplazo,
    puedeResponderNoLlego: puedeResponderNoLlego, puedeResponderNoRecibida: puedeResponderNoRecibida, recibimosPrimerDia: recibimosPrimerDia, ofertaDe: ofertaDe, responderOferta: responderOferta,
    asistenciaPropia: asistenciaPropia, primerosDiasDe: primerosDiasDe, sinNombreDe: sinNombreDe, cierresTrasAviso: cierresTrasAviso,
    irAlMomento: irAlMomento, sembrarCaso: sembrarCaso, postulacionDeReferencia: postulacionDeReferencia,
  };
})();

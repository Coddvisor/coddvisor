// Recibe una hoja del libro de reclamaciones (/libro-de-reclamaciones/) y la guarda.
//
// Qué promete:
//   1. Responde «ok» SOLO cuando la hoja ya quedó guardada, con su número correlativo, su fecha y
//      hora y su plazo (Supabase, función sitio_registrar_reclamacion:
//      web/supabase/migraciones/20261128235000_sitio_libro_de_reclamaciones.sql).
//   2. La misma hoja enviada dos veces queda UNA sola vez, con el mismo número: el navegador le pone
//      un número único y lo guarda hasta que la hoja entra.
//   3. La copia al correo de la persona la encola la base en la misma transacción que la hoja. Aquí
//      solo se avisa al equipo, después y por separado: si ese aviso falla, la hoja sigue guardada
//      y se ve en el panel /equipo/.
//   4. Si lo llenó un robot (el campo trampa), la hoja se guarda igual, pero no sale ningún correo:
//      nunca se pierde un reclamo, y nadie usa el libro para mandar correos.
//   5. El proveedor no viaja desde aquí: la base pone el suyo (sitio.libro_proveedor).
//   6. Si la base rechaza un dato (una regla de la hoja), responde 400 con qué revisar, no 503.
//   7. Cada hoja va con el sello del sitio y la IP que da Cloudflare (servidor/sello.js). Sin el
//      sello (falta SITIO_SELLO o no es el de la bóveda), la hoja se guarda igual, con su número,
//      pero su copia no sale; el aviso al equipo lo dice y explica qué revisar.
//   8. Si un tope de copias retiene la copia, el equipo recibe UN aviso por día de ese tope, con la
//      primera hoja que retuvo ese día: tres como mucho (las copias del día, las de un mismo correo y
//      las de un mismo grupo de direcciones). La base marca esa hoja (aviso_de_tope, en
//      web/supabase/migraciones/20261129010000_sitio_libro_aviso_de_tope.sql). Las demás no avisan
//      por correo: las cuenta el panel. Así un robot que pasa los topes no llena equipo@ ni gasta
//      la cuota de Resend, y gastar temprano el aviso del tope de un correo no apaga el de las
//      copias del día, que es el que deja sin copia a las personas.
// Qué asume: la hoja de servidor/libro.js, el titular de servidor/titular.js, la base de
// servidor/supabase.js y el sello `SITIO_SELLO`, igual al de la bóveda. La clave de Resend
// (`RESEND_API_KEY`) es opcional: sin ella, el equipo no recibe el aviso, pero el panel muestra
// la hoja igual.
// Si la base no responde (503), el navegador muestra la hoja completa para mandarla por correo.

import { llamar } from '../../servidor/supabase.js';
import { encabezadosDelSello } from '../../servidor/sello.js';
import { validar, tipos, importeTexto } from '../../servidor/libro.js';
import { titular } from '../../servidor/titular.js';
import { AVISO_VERSION } from '../../servidor/privacidad.js';

function respuesta(estado, cuerpo) {
  return new Response(JSON.stringify(cuerpo), {
    status: estado,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}

// Lo que dice el aviso al equipo de cada tope de copias, por el ajuste que se pasó. Sale por la
// primera hoja del día que retiene cada uno, la que la base marca con aviso_de_tope. Las cifras de
// los topes no se repiten aquí: son ajustes de la base.
const UNICO = 'Es el único aviso de hoy por este tope: las demás hojas que retenga las cuenta el panel, arriba de la pestaña Reclamaciones.';
const QUE_HACER = 'Si una hoja es de una persona, use «Enviar otra vez» en el panel. Si la dejó un robot, márquela «No es un reclamo».';
const AVISO_DE_TOPE = {
  copias_por_dia: {
    asunto: 'Se acabaron las copias de hoy: ',
    texto: [
      'Hoy ya salieron todas las copias del día, así que la copia de esta hoja no le salió a la persona.',
      'Hasta mañana, las hojas se guardan, pero sin copia, también las de personas.',
      UNICO, QUE_HACER,
      'Si hoy llegan muchas hojas de personas, quien administra puede subir las copias por día en Configuración.',
    ],
  },
  copias_por_correo_dia: {
    asunto: 'Tope de copias: ',
    texto: [
      'El correo de quien dejó esta hoja ya recibió hoy todas las copias que se le pueden mandar, así que esta no salió.',
      'Este tope frena a quien manda muchas hojas a un mismo correo. Las demás personas siguen recibiendo su copia.',
      UNICO, QUE_HACER,
    ],
  },
  copias_por_ip_dia: {
    asunto: 'Tope de copias: ',
    texto: [
      'Desde la conexión a internet de quien dejó esta hoja ya salieron hoy todas las copias que se permiten, así que esta no salió.',
      'Este tope frena a quien manda muchas hojas desde un mismo lugar.',
      'Si varias personas comparten esa conexión, como pasa con los datos del celular, alguna puede quedarse sin copia.',
      UNICO, QUE_HACER,
    ],
  },
};

// El aviso al equipo lleva lo necesario para saber de qué se trata y cuándo vence. El documento,
// el domicilio y el teléfono se quedan en el panel: el buzón del equipo no los necesita.
async function avisarAlEquipo(env, h, recibo) {
  if (!env.RESEND_API_KEY) return false;
  const tipo = tipos.find((t) => t.codigo === h.tipo).texto;
  const motivo = recibo.copia && recibo.copia.motivo;
  const sinSello = motivo === 'sin_sello';
  const tope = motivo === 'tope' && Object.hasOwn(AVISO_DE_TOPE, recibo.tope) ? AVISO_DE_TOPE[recibo.tope] : null;
  const lineas = [
    `Llegó la hoja de reclamación N.° ${recibo.numero} (${tipo.toLowerCase()}).`,
    '',
    ...(sinSello ? [
      'Llegó sin el sello del sitio, así que la copia no le salió a la persona. Si la dejó una persona, revise que SITIO_SELLO (Cloudflare) y sitio_sello (bóveda de Supabase) sean iguales, y después use «Enviar otra vez» en el panel. Si la dejó un robot o fue una prueba, márquela «No es un reclamo».',
      '',
    ] : []),
    ...(tope ? [...tope.texto, ''] : []),
    `Responder a más tardar el ${recibo.responder_hasta_texto}, en ${recibo.plazo_dias_habiles} días hábiles. El plazo no se puede ampliar.`,
    '',
    `De: ${h.nombre}`,
    `Sobre: ${h.bien_descripcion}${h.monto !== null ? ', ' + importeTexto(h.monto) : ''}`,
    '',
    'Lo que pasó:',
    h.detalle,
    '',
    'Lo que pide:',
    h.pedido,
    '',
    'Respóndala en https://www.coddvisor.com/equipo/#reclamaciones (ahí están sus datos de contacto).',
  ];
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: 'Bearer ' + env.RESEND_API_KEY, 'content-type': 'application/json' },
    body: JSON.stringify({
      from: env.AVISO_DE || 'Coddvisor <avisos@coddvisor.com>',
      to: [env.AVISO_PARA || titular.correo],
      subject: `${sinSello ? 'Sin sello: ' : tope ? tope.asunto : ''}Hoja de reclamación N.° ${recibo.numero}: responder hasta el ${recibo.responder_hasta_texto}`,
      text: lineas.join('\n'),
    }),
  });
  return r.ok;
}

export async function onRequestPost({ request, env, waitUntil }) {
  // Solo se aceptan envíos desde el propio sitio.
  const origen = request.headers.get('origin');
  if (origen && origen !== new URL(request.url).origin) return respuesta(403, { error: 'Origen no permitido.' });

  let datos;
  try {
    const cuerpo = await request.text();
    if (cuerpo.length > 16000) return respuesta(413, { error: 'Su hoja es demasiado larga. Acorte lo que pasó o lo que pide.' });
    datos = JSON.parse(cuerpo);
  } catch {
    return respuesta(400, { error: 'No pudimos leer su hoja. Recargue la página e intente otra vez.' });
  }

  const { hoja: h, error, campo } = validar(datos);
  if (error) return respuesta(400, { error, campo });

  // Campo trampa: invisible para las personas, los robots lo llenan.
  const sospecha = typeof datos.sitio_web === 'string' && datos.sitio_web.trim() !== '';

  // Sin el sello, la hoja se guarda igual y la base retiene su copia: un error de configuración no
  // deja ningún reclamo fuera del libro.
  const sello = encabezadosDelSello(env, request);
  if (!sello) console.error('libro: falta SITIO_SELLO en Cloudflare, o tiene menos de 32 letras: la hoja se guarda, pero su copia no sale');

  let r;
  try {
    r = await llamar(env, 'sitio_registrar_reclamacion', {
      p: { ...h, sospecha, aviso_version: AVISO_VERSION },
    }, sello || {});
  } catch (e) {
    console.error('libro: no se guardó la hoja', e);
    return respuesta(503, { error: 'sin-base' });
  }
  // Un dato que la base no acepta (una regla de la hoja): se dice que lo revise, no que falló todo.
  if (r.estado === 400 && r.cuerpo && /^(23514|23502|22P02|22001)$/.test(r.cuerpo.code || '')) {
    return respuesta(400, { error: 'Revise lo que escribió: algún dato no tiene la forma que pide la hoja. Si sigue igual, escríbanos a ' + titular.correo + '.' });
  }
  if (r.estado !== 200 || !r.cuerpo) {
    console.error('libro: Supabase respondió ' + r.estado, JSON.stringify(r.cuerpo));
    return respuesta(503, { error: 'sin-base' });
  }
  if (r.cuerpo.lleno) {
    return respuesta(429, { error: `Hoy recibimos demasiadas hojas. Escríbanos su reclamo a ${titular.correo} y lo anotamos en el libro con la fecha de hoy.` });
  }

  const recibo = r.cuerpo;
  // Si la llenó un robot (el campo trampa), no se avisa. Si un tope retuvo la copia, avisa solo la
  // primera hoja del día que retuvo ese tope, que la base marca con aviso_de_tope; las demás las
  // cuenta el panel. Una base sin la migración del aviso no manda aviso_de_tope: no avisa, como antes.
  const motivo = recibo.copia && recibo.copia.motivo;
  const callada = sospecha || motivo === 'sospecha' || (motivo === 'tope' && recibo.aviso_de_tope !== true);
  if (recibo.nuevo && !callada) {
    const avisar = avisarAlEquipo(env, h, recibo).catch((e) => console.error('libro: hoja guardada, pero el aviso al equipo falló', e));
    if (waitUntil) waitUntil(avisar); else await avisar;
  }
  return respuesta(200, {
    ok: true,
    id: recibo.id,
    numero: recibo.numero,
    fecha_hora: recibo.fecha_hora,
    responder_hasta: recibo.responder_hasta,
    responder_hasta_texto: recibo.responder_hasta_texto,
    plazo_dias_habiles: recibo.plazo_dias_habiles,
    monto_texto: h.monto !== null ? importeTexto(h.monto) : null,
    copia: recibo.copia,
  });
}

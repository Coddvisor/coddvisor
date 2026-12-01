// Las preguntas de ejemplo, leídas del documento aprobado.
//
// Promete: cada pregunta de «Las preguntas, por tema» de
// arquitectura/propuestas/comunidad-contenido-inicial.md, en el orden del
// documento, con su código, su tema, el rubro que nombra (si nombra uno), la
// pregunta, la respuesta en texto simple y sus fuentes: la dirección de cada
// guía de «Sale de», en orden, con la fecha en que se verificó (null si «Sale de»
// no la dice). La respuesta lleva sus párrafos y, al final, las normas y
// «Revísela con su contador», sin enlaces. La parte «Por revisar con el
// contador» no va: no se publica hasta resolverla.
// Asume: el formato del documento («#### código «pregunta»», la línea en
// cursiva con el subtema y el rubro, los párrafos y «Sale de:»). Lo que no
// reconoce lo dice, con el código de la pregunta; nunca adivina.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const DOCUMENTO = fileURLToPath(new URL('../../../arquitectura/propuestas/comunidad-contenido-inicial.md', import.meta.url));

const MESES = { ene: '01', feb: '02', mar: '03', abr: '04', may: '05', jun: '06', jul: '07', ago: '08', set: '09', sep: '09', oct: '10', nov: '11', dic: '12' };
const POR_REVISAR = '**Por revisar con el contador**';
const ENLACE = /\[([^\]]+)\]\((?:https:\/\/www\.coddvisor\.com)?(\/[^)\s]*)\)/g;
// «verificada», en singular, vale para la guía que va justo antes; «verificadas», para todas las que esperan.
const FECHA = /verificada(s?) el (\d{1,2})-([a-z]{3})-(\d{4})/g;
// Lo que el documento podría usar para una lista, una cita o una cursiva: la comunidad lo mostraría tal cual.
// Como en Markdown (CommonMark): un guion, un asterisco, un más o un «>» arman una lista o una
// cita en cualquier línea; un número, solo si empieza el párrafo o es «1.».
const MARCA_AL_EMPEZAR = /^\s*([-*+>]\s|1[.)]\s)/;
const NUMERO_AL_EMPEZAR = /^\s*\d+[.)]\s/;

const unaLinea = (parrafo) => parrafo.split('\n').map((l) => l.trim()).join(' ').replace(/\s+/g, ' ').trim();

function fechaIso(dia, mes, anio, codigo) {
  const m = MESES[mes];
  if (m === undefined) throw new Error(`${codigo}: «${mes}» no es un mes que el programa conozca.`);
  const iso = `${anio}-${m}-${dia.padStart(2, '0')}`;
  // Que el día exista: el 31-nov no.
  const d = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== iso) throw new Error(`${codigo}: «${dia}-${mes}-${anio}» no es un día que exista.`);
  return iso;
}

// «Sale de: [Guía](dirección), verificada el 19-nov-2026; [Otra](...), ... Ley 1. Revísela con su contador.»
// Cada fecha vale para las guías que la preceden desde la fecha anterior.
export function leerSaleDe(parrafo, codigo) {
  const texto = unaLinea(parrafo).replace(/^Sale de:\s*/, '');
  const enlaces = [...texto.matchAll(ENLACE)].map((m) => ({ ruta: m[2], fin: m.index + m[0].length, inicio: m.index }));
  if (enlaces.length === 0) throw new Error(`${codigo}: «Sale de» no enlaza ninguna guía.`);
  // Un enlace que no es a una guía del sitio, en cualquier parte, no se pierde en silencio.
  if (/\]\(|https?:|www\./i.test(texto.replace(ENLACE, ''))) throw new Error(`${codigo}: «Sale de» trae un enlace que no es a una guía del sitio.`);
  const fechas = [...texto.matchAll(FECHA)].map((m) => ({ fecha: fechaIso(m[2], m[3], m[4], codigo), plural: m[1] === 's', en: m.index, fin: m.index + m[0].length }));
  // Toda «verificad…» tiene que ser una fecha que el programa lee: si no, se perdería o la heredaría otra guía.
  if (/verificad/i.test(texto.replace(FECHA, ''))) throw new Error(`${codigo}: «Sale de» trae una fecha de verificación que el programa no lee (va como «verificada el 19-nov-2026»).`);
  // En el orden del texto: cada fecha vale para las guías que esperan desde la fecha anterior.
  const fuentes = [];
  let esperan = [];
  for (const x of [...enlaces.map((e) => ({ ...e, es: 'guia' })), ...fechas.map((f) => ({ ...f, inicio: f.en, es: 'fecha' }))]
    .sort((a, b) => a.inicio - b.inicio)) {
    if (x.es === 'guia') {
      const f = { ruta: x.ruta, fecha: null };
      fuentes.push(f);
      esperan.push(f);
    } else {
      if (esperan.length === 0) throw new Error(`${codigo}: «Sale de» trae una fecha que no sigue a ninguna guía.`);
      if (!x.plural && esperan.length > 1) throw new Error(`${codigo}: «verificada», en singular, sigue a varias guías: dé una fecha a cada una, o escriba «verificadas».`);
      for (const f of esperan) f.fecha = x.fecha;
      esperan = [];
    }
  }
  // Lo que sigue a la última guía o a la última fecha: las normas y «Revísela con su contador».
  const ultimoFin = Math.max(enlaces.at(-1).fin, ...fechas.map((f) => f.fin));
  const normas = texto.slice(ultimoFin).replace(/^[\s.,;]+/, '').trim();
  if (/\]\(|https?:|www\./.test(normas)) throw new Error(`${codigo}: después de las guías, «Sale de» trae un enlace.`);
  // Lo que sigue a las guías se publica como el último párrafo: tiene que leerse solo.
  if (normas !== '' && !/^[A-ZÁÉÍÓÚÑ0-9«(]/.test(normas)) throw new Error(`${codigo}: lo que sigue a las guías en «Sale de» empieza a media frase: «${normas.slice(0, 40)}».`);
  if (/\bver «|este documento|en el documento/i.test(normas)) throw new Error(`${codigo}: «Sale de» remite a una parte del documento, que la comunidad no muestra.`);
  return { fuentes, normas };
}

export function leerPregunta(bloque) {
  const [encabezado, ...resto] = bloque.split('\n');
  const m = /^([a-z]+)-(\d{2}) «(.+)»$/.exec(encabezado.trim());
  if (m === null) throw new Error(`«${encabezado}»: el encabezado no es «código «pregunta»».`);
  const codigo = `${m[1]}-${m[2]}`;
  const parrafos = resto.join('\n').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const [cursiva, ...cuerpo] = parrafos;
  const c = /^\*([^*]+)\*$/.exec(cursiva ?? '');
  if (c === null) throw new Error(`${codigo}: falta la línea en cursiva con el subtema.`);
  const rubro = /Rubro: ([^.]+)\./.exec(c[1])?.[1] ?? null;
  const saleDe = cuerpo.filter((p) => p.startsWith('Sale de:'));
  if (saleDe.length !== 1) throw new Error(`${codigo}: tiene ${saleDe.length} párrafos «Sale de»; va uno.`);
  // «Sale de» cierra la pregunta: un párrafo que lo sigue (una nota, la presentación de otro
  // tema) se publicaría en medio de la respuesta. Solo «Por revisar» puede ir después.
  const despues = cuerpo.slice(cuerpo.indexOf(saleDe[0]) + 1).find((p) => !p.startsWith(POR_REVISAR));
  if (despues !== undefined) throw new Error(`${codigo}: después de «Sale de» sigue un párrafo, que se publicaría con la respuesta: «${despues.slice(0, 60)}».`);
  const crudos = cuerpo.filter((p) => !p.startsWith('Sale de:') && !p.startsWith(POR_REVISAR));
  for (const p of crudos) {
    const linea = p.split('\n').find((l, i) => MARCA_AL_EMPEZAR.test(l) || (i === 0 && NUMERO_AL_EMPEZAR.test(l)) || /^\s*[|#]/.test(l));
    if (linea !== undefined) throw new Error(`${codigo}: la respuesta trae una lista, una cita o una tabla, que la comunidad mostraría tal cual: «${linea.trim().slice(0, 60)}». Escríbala en prosa.`);
  }
  const respuesta = crudos.map(unaLinea);
  if (respuesta.length === 0) throw new Error(`${codigo}: no tiene respuesta.`);
  const { fuentes, normas } = leerSaleDe(saleDe[0], codigo);
  const texto = [...respuesta, ...(normas ? [normas] : [])].join('\n\n');
  // Lo que se publica es texto simple: un enlace, un título, un código, una cursiva, un
  // tachado, una tabla o un comentario oculto del documento se verían tal cual, en
  // cualquier parte del texto. También en las normas de «Sale de»: ahí se coló, el
  // 29-nov-2026, el título del tema siguiente.
  for (const [donde, t] of [['la pregunta', m[3]], ['la respuesta', texto]]) {
    const marca = /\]\(|[#`*_~<>[\]\\|]/.exec(t);
    if (marca !== null) {
      throw new Error(`${codigo}: ${donde} trae una marca del documento («${marca[0]}»), que la comunidad mostraría tal cual: «${t.slice(Math.max(0, marca.index - 30), marca.index + 30)}».`);
    }
  }
  return {
    codigo,
    tema: m[1],
    rubro,
    pregunta: m[3],
    respuesta: texto,
    fuentes,
    porRevisar: cuerpo.some((p) => p.startsWith(POR_REVISAR)),
  };
}

// Todas, desde «## Las preguntas, por tema» hasta la sección siguiente. Cada
// pregunta termina donde empieza la otra o el tema siguiente, y va bajo el título
// de su tema: si un título se pierde (por ejemplo, pegado al párrafo de antes),
// sus preguntas quedan bajo el tema anterior, y eso falla en vez de publicarse.
export function leerContenido(texto) {
  const inicio = texto.indexOf('\n## Las preguntas, por tema');
  const fin = texto.indexOf('\n## ', inicio + 1);
  if (inicio < 0 || fin < 0) throw new Error('El documento no tiene «## Las preguntas, por tema».');
  const [antes, ...temas] = texto.slice(inicio, fin).split(/\n### /);
  if (antes.includes('\n#### ')) throw new Error('Hay una pregunta antes del primer tema: va bajo el título de su tema.');
  const preguntas = [];
  for (const tema of temas) {
    const titulo = tema.split('\n')[0];
    const t = /\(`([a-z]+)`\)\s*$/.exec(titulo);
    if (t === null) throw new Error(`«### ${titulo}»: el título de un tema termina con su código, como «(\`caja\`)».`);
    for (const bloque of tema.split(/\n#### /).slice(1)) {
      const p = leerPregunta(bloque);
      if (p.tema !== t[1]) throw new Error(`${p.codigo}: está bajo el tema «${t[1]}». Falta el título de su tema, o quedó pegado a otro párrafo.`);
      preguntas.push(p);
    }
  }
  const vistos = new Set();
  for (const p of preguntas) {
    if (vistos.has(p.codigo)) throw new Error(`${p.codigo}: el código se repite.`);
    vistos.add(p.codigo);
  }
  return preguntas;
}

export const contenidoInicial = (documento = DOCUMENTO) => leerContenido(readFileSync(documento, 'utf8'));

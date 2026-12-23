// Las herramientas de luz del taller: con ellas se dibuja una sombra que decrece, una luz suave o una pieza que
// aparece de a pocos. Las usan el gato entero (gato/), los íconos de las apps (icono-app/, icono-talento/), el logo
// (logo/) y la exploración (exploracion-luz/). Las reglas están en gato/LEEME.md, «Las reglas de la luz».
// No dibujan nada por sí solas ni escriben ningún color. «p» es el prefijo de los nombres de un dibujo, para que
// varios dibujos puedan vivir en una misma hoja.
const idDif = (n) => String(n).replace('.', '_');
// Una forma difuminada: su borde decrece solo. Un degradado que termina en transparente igual deja borde; esto no.
export const dif = (p, n) => `filter="url(#${p}d${idDif(n)})"`;
export const forma = (p, d, color, op, n, mas = '') => `<path d="${d}" fill="${color}" opacity="${op}" ${dif(p, n)} ${mas}/>`;
export const banda = (p, d, color, op, ancho, n) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${ancho}" stroke-linecap="round" opacity="${op}" ${dif(p, n)}/>`;
export const mancha = (p, cx, cy, rx, ry, color, op, n, giro = 0) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${color}" opacity="${op}" ${dif(p, n)} transform="rotate(${giro} ${cx} ${cy})"/>`;
// Se difumina primero y se recorta después: así el difuminado no se sale de la pieza.
export const dentro = (p, recorte, d, mascara = '') => `<g clip-path="url(#${p}${recorte})"${mascara && ` mask="url(#${p}${mascara})"`}>${d}</g>`;
// Una máscara que va de nada a todo entre dos puntos: con ella una sombra o una pieza aparece de a pocos.
// «huecos» son las piezas que van delante: debajo de ellas la sombra no se dibuja, para que no se transparente.
export const aparece = (p, nombre, [x1, y1], [x2, y2], minimo = 0, huecos = []) =>
  `<linearGradient id="${p}${nombre}g" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="white" stop-opacity="${minimo}"/><stop offset="1" stop-color="white"/></linearGradient>` +
  `<mask id="${p}${nombre}" maskUnits="userSpaceOnUse" x="-20" y="-20" width="300" height="300"><rect x="-20" y="-20" width="300" height="300" fill="url(#${p}${nombre}g)"/>${huecos.map((d) => `<path d="${d}" fill="black"/>`).join('')}</mask>`;
// Lo mismo, pero alejándose de un punto: nada en él y todo a partir de «radio». Para una pieza que nace en un lugar y
// se va hacia cualquier lado, como un brazo levantado: una máscara de dos puntos la borraría también lejos del hombro.
export const apareceDesde = (p, nombre, [cx, cy], radio, desde = 0.25) =>
  `<radialGradient id="${p}${nombre}g" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="${radio}"><stop offset="${desde}" stop-color="white" stop-opacity="0"/><stop offset="1" stop-color="white"/></radialGradient>` +
  `<mask id="${p}${nombre}" maskUnits="userSpaceOnUse" x="-20" y="-20" width="300" height="300"><rect x="-20" y="-20" width="300" height="300" fill="url(#${p}${nombre}g)"/></mask>`;
export const recorte = (p, nombre, ...ds) => `<clipPath id="${p}${nombre}">${ds.map((d) => `<path d="${d}"/>`).join('')}</clipPath>`;
// Los filtros de difuminado que usa un dibujo, uno por medida. Cada uno se nombra con «p» y su medida.
export const filtros = (p, medidas) => medidas.map((n) => `<filter id="${p}d${idDif(n)}" filterUnits="userSpaceOnUse" x="-40" y="-40" width="340" height="340"><feGaussianBlur stdDeviation="${n}"/></filter>`).join('');
// Lo que queda de una pieza al quitarle su propia copia, corrida. Corrida hacia la luz, queda el lado que no la mira;
// corrida al otro lado, el que sí. Sirve para una pieza larga y curva, como una cola: el filo sale ancho donde la pieza
// va de través a la luz y se pierde solo donde va hacia ella. Dos franjas de corrimiento fijo se cruzan en las curvas.
export const sinCopia = (p, nombre, d, [dx, dy]) =>
  `<mask id="${p}${nombre}" maskUnits="userSpaceOnUse" x="-20" y="-20" width="300" height="300"><rect x="-20" y="-20" width="300" height="300" fill="white"/><path d="${d}" fill="black" transform="translate(${dx} ${dy})"/></mask>`;
// Un grupo entero difuminado: para la sombra de un objeto hecho de varias piezas.
export const difuso = (p, n, op, d, mas = '') => `<g opacity="${op}" filter="url(#${p}d${idDif(n)})" ${mas}>${d}</g>`;

// El gato del ícono, entero: la mascota, dibujada desde el ícono de la app (C26). Es una propuesta para calcar y
// corregir; el dibujo final lo hace la persona que lleva la app (C25 de la brújula).
// Uso, desde la raíz del repositorio: node marca/taller/gato/mascota.mjs
// Escribe mascota.svg, la hoja del proceso, y caras.svg, la de las caras. Lienzo del gato: 240 x 260. Las reglas de
// luz y de unión están en LEEME.md.
// Ningún color se escribe aquí: salen de marca/colores.css, de la paleta del ícono y de paleta.json. El blanco y el
// negro de las máscaras no son colores: dicen qué se ve y qué no.
import { readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CABEZA, CABEZA_CAJA, OJOS, OJO, LUZ, ojoConLuz } from '../icono-app/fuente.mjs';
import { forma, banda, mancha, dentro, aparece, apareceDesde, recorte, filtros, difuso, sinCopia } from '../luz.mjs';

const leer = (ruta) => readFileSync(new URL(ruta, import.meta.url), 'utf8');
const icono = JSON.parse(leer('../icono-app/paleta.json'));
const propia = JSON.parse(leer('./paleta.json')).mascota;
const css = leer('../../colores.css');
const oscuroCss = css.slice(css.indexOf('[data-tema="oscuro"] {'));
const marca = (nombre, texto = css) => {
  const m = texto.match(new RegExp(`--${nombre}:\\s*(#[0-9A-Fa-f]{6})`));
  if (!m) throw new Error(`Falta --${nombre} en marca/colores.css`);
  return m[1];
};
const COBALTO = marca('cobalto');
const BLANCO = marca('blanco');
const AZUL = marca('azul-real');
const HOJA = { guia: AZUL, texto2: marca('texto-2'), borde: marca('borde'), superficie: marca('superficie'), tintaOscuro: marca('tinta', oscuroCss) };

// Los valores del gato. La base es el degradado del ícono. La sombra y la oclusión no son la base con gris: son más
// oscuras y tiran al rojo. La luz es más clara y tira al amarillo. La sombra sobre el ojo es la que le echa el párpado.
const BASE = icono.gato.claro;
const { sombra: SOMBRA, oclusion: OCLUSION, luz: BRILLO, sombraSobreElOjo: SOMBRA_DEL_OJO } = propia;

const LIENZO = [240, 260];
// Todo lo que pisa termina cerca de aquí. Lo de más lejos pisa un poco más arriba.
const SUELO = 245;
// El gato se dibuja 8 a la derecha y se corre, para que quede centrado con la cola.
const CORRE = -8;

const [CX0, CY0, CX1, CY1] = CABEZA_CAJA;
const CENTRO = [(CX0 + CX1) / 2, (CY0 + CY1) / 2];
// La cabeza del ícono: dónde va, cuánto mide y cuánto se ladea.
const CAB = { x: 108, y: 91, escala: 1.45, giro: 3 };
// El cuello: el punto sobre el que la cabeza se ladea, para que al ladearse no se despegue del pecho.
const CUELLO = [108, 132];
const redondo = (n) => +n.toFixed(2);
const ladeada = (giro) => {
  const a = (giro - CAB.giro) * Math.PI / 180, [dx, dy] = [CAB.x - CUELLO[0], CAB.y - CUELLO[1]];
  return { ...CAB, giro, x: redondo(CUELLO[0] + dx * Math.cos(a) - dy * Math.sin(a)), y: redondo(CUELLO[1] + dx * Math.sin(a) + dy * Math.cos(a)) };
};
const enCabeza = (cab, dx = 0, dy = 0) => `translate(${cab.x + dx} ${cab.y + dy}) rotate(${cab.giro}) scale(${cab.escala}) translate(${-CENTRO[0]} ${-CENTRO[1]})`;

// Las piezas. Todas llevan el mismo relleno, así que donde no hay sombra no se ve dónde termina una y empieza otra.
// El tronco: el pecho se adelanta bajo la barbilla y el lomo nace detrás de la mejilla.
const TRONCO = 'M80 120C66 134 60 152 64 172C68 194 70 216 72 236Q73 242 80 242H186C204 242 212 232 210 212C208 186 194 162 172 146C160 136 154 128 150 118Z';
// El anca: un huevo apoyado atrás, con el frente levantado para dejar salir la pata.
const ANCA = 'M146 176C158 158 188.5 158 198.5 175.25C205 186.5 211 200 211 214C211 226 208 236 203 241Q199 245 194 245H188C181 243 175 238 169 235C162 232 154 231 150 226C139 211 138 192 146 176Z';
// La pata de atrás asoma por debajo del anca.
const PATA_ATRAS = 'M160 245C156 245 153 242 153 239C153 235 155 233 158 231C165 227 176 229 184 234C190 238 192 242 190 245Z';
// Las patas de adelante, de una pieza con su pie: finas en la muñeca, anchas en el pie. Arriba se pierden en el pecho.
const PATA_LEJOS = 'M68 160C68 186 71 206 71 220C71 229 68 231 68 236C68 240 71 243 75 243H98C102 243 105 240 105 236C105 231 102 229 102 220C102 206 101 188 105 166Z';
const PATA_CERCA = 'M106 150C104 178 108 205 108 222C108 231 105 233 105 239C105 243 108 246 112 246H145C149 246 152 243 152 239C152 233 149 231 149 222C149 205 150 180 146 152Z';
// La cola nace debajo del anca, corre pegada a ella y sube afinándose.
const COLA = 'M170 238C192 244 220 242 230 222C238 204 236 184 228 172C223 165 216 166 217 173C218 178 222 184 223 196C225 214 216 230 196 232C186 233 178 232 170 230Z';

// La cabeza del ícono con las orejas giradas hacia afuera. Giran desde su base: la sien sigue recta hasta donde nace
// la oreja, la punta se corre hacia el costado y baja un poco, la oreja se angosta y el llano entre las dos se ensancha.
// De las orejas para abajo es el mismo trazo. Si la oreja se abre desde la altura de los ojos, la cabeza se ensancha y
// ya parece otro animal. Giradas así, apenas, son de un gato que duda; aplastadas o hacia atrás ya es miedo, y eso no
// se dibuja (LEEME.md, «Las caras»).
// Las orejas son un trazo propio, con sus medidas. De ahí para abajo no se repite nada: se toma el trazo del ícono. Si
// el ícono cambia de modo que las orejas ya no calzan con él, la fuente se detiene y lo dice.
const DE_LAS_OREJAS_ABAJO = CABEZA.slice(CABEZA.lastIndexOf('V'));
const OREJAS_AFUERA = 'M15 59.5V37C15 33 13.2 30 12.6 27C11.8 22.4 15.8 19.8 19.8 22.4L35.5 33.2C38.6 35.4 40.5 36.3 43.5 36.3H56.5C59.5 36.3 61.4 35.4 64.5 33.2L80.2 22.4C84.2 19.8 88.2 22.4 87.4 27C86.8 30 85 33 85 37';
if (!CABEZA.startsWith('M15 59.5V') || !DE_LAS_OREJAS_ABAJO.startsWith('V59.5C85 ')) throw new Error('La cabeza del ícono cambió: las orejas giradas de preocupado ya no calzan con ella');
const CABEZA_OREJAS_AFUERA = OREJAS_AFUERA + DE_LAS_OREJAS_ABAJO;

// Una cola o un brazo a partir de su línea del medio: cada nudo lleva su ancho. Así el grosor no salta y la pieza se
// corrige moviendo nudos. Devuelve su contorno, con la punta redonda. Su arranque queda recto: va escondido detrás del
// cuerpo o dentro de él.
const cinta = (nudos) => {
  const ultimo = nudos.length - 1;
  const rumbo = (dx, dy) => { const largo = Math.hypot(dx, dy); return [dx / largo, dy / largo]; };
  const hacia = nudos.map((_, i) => rumbo(nudos[Math.min(i + 1, ultimo)][0] - nudos[Math.max(i - 1, 0)][0], nudos[Math.min(i + 1, ultimo)][1] - nudos[Math.max(i - 1, 0)][1]));
  // En la punta no hay nudo siguiente: su rumbo sigue girando lo que venía girando, para que el remate no haga quiebre.
  const [antes, fin] = [nudos[ultimo - 1], nudos[ultimo]], previo = nudos[ultimo - 2];
  hacia[ultimo] = rumbo(1.5 * (fin[0] - antes[0]) - 0.5 * (antes[0] - previo[0]), 1.5 * (fin[1] - antes[1]) - 0.5 * (antes[1] - previo[1]));
  const lado = (signo) => nudos.map(([x, y, ancho], i) => [x - signo * hacia[i][1] * ancho / 2, y + signo * hacia[i][0] * ancho / 2]);
  const xy = ([x, y]) => `${redondo(x)} ${redondo(y)}`;
  // Una curva suave que pasa por todos los puntos.
  const curva = (pts) => pts.slice(0, -1).map((p1, i) => {
    const p0 = pts[Math.max(i - 1, 0)], p2 = pts[i + 1], p3 = pts[Math.min(i + 2, pts.length - 1)];
    return `C${xy([p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6])} ${xy([p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6])} ${xy(p2)}`;
  }).join('');
  const afuera = lado(1), adentro = lado(-1).reverse(), punta = redondo(nudos[ultimo][2] / 2);
  return `M${xy(afuera[0])}${curva(afuera)}A${punta} ${punta} 0 0 0 ${xy(adentro[0])}${curva(adentro)}Z`;
};
// El recorrido de una cola, por tramos, desde un punto y un rumbo (en grados; 0 es hacia la derecha y los negativos
// giran hacia arriba). Cada tramo dice cuánto mide, cuántos grados gira por unidad al empezar y al terminar, y su ancho
// al terminar. El giro de un tramo empieza donde terminó el del anterior: si salta, la cola hace un quiebre, y un
// tramo casi recto seguido de un gancho se ve como un bastón. Da un nudo cada cuatro unidades.
const recorrido = (x, y, rumbo, ancho, tramos, cada = 4) => {
  const nudos = [[x, y, ancho]];
  let andado = 0;
  for (const [largo, giroAlEmpezar, giroAlTerminar, anchoAlTerminar] of tramos) {
    const anchoAlEmpezar = ancho;
    for (let i = 1; i <= largo; i++) {
      rumbo += giroAlEmpezar + (giroAlTerminar - giroAlEmpezar) * (i - 0.5) / largo;
      x += Math.cos(rumbo * Math.PI / 180);
      y += Math.sin(rumbo * Math.PI / 180);
      ancho = anchoAlEmpezar + (anchoAlTerminar - anchoAlEmpezar) * i / largo;
      if (++andado % cada === 0) nudos.push([x, y, ancho]);
    }
  }
  // Guarda un nudo cada «cada» pasos. Si los tramos no suman un múltiplo, lo que sobra no se dibujaría y el ancho
  // final no sería el que dice el último tramo.
  if (andado % cada) throw new Error(`Los tramos suman ${andado} y se guarda un nudo cada ${cada}: los últimos ${andado % cada} no se dibujarían`);
  return nudos;
};
// La cola en alto, con la punta curvada. Es la cola de siempre, levantada: nace en el suelo, detrás del anca, sube en
// una sola curva, se afina a lo largo de todo el tramo alto y la punta se inclina hacia el cuerpo, sin gancho.
const COLA_EN_ALTO = cinta(recorrido(180, 235, 18, 14, [[12, 0, -3, 15], [20, -3, -1.6, 15.5], [24, -1.6, -0.8, 14.5], [40, -0.8, -0.8, 10.5], [24, -0.8, -1.9, 6]]));

// Los ánimos: lo que cambia de una cara a otra. El cuerpo sentado no cambia: cambian los ojos, la cola, cuánto se
// ladea la cabeza y, en preocupado, las orejas. Qué hace un gato de verdad en cada ánimo está en LEEME.md, «Las
// caras».
// De la cola: su contorno, dónde oscurece el suelo y, en la de la pose principal, la franja de sombra de su lado de
// afuera. Las demás sacan su luz y su sombra de su propio contorno (../luz.mjs, «sinCopia»), y dicen entre qué dos
// puntos aparece su luz («luz»): del primero para atrás la cola está en la sombra que le echa el cuerpo, y luz sobre
// sombra se ve sucia.
// La cola baja: corre por el suelo, se afina de a pocos y apenas levanta la punta. Suelta, no metida debajo: metida o
// apretada contra el cuerpo ya es miedo. Con la punta bien levantada se ve alegre, y contradice el ánimo.
const COLA_BAJA = cinta(recorrido(180, 234.5, 18, 15, [[12, 0, -3, 16], [24, 0, -0.3, 15], [16, -0.3, -1.2, 12], [8, -1.2, -1.68, 9.2]]));
const COLA_SUELTA = { d: COLA, sombra: 'M170 241C192 247 223 245 233 223C241 205 239 185 231 172', suelo: [[204, 244.5, 8, 1.5, 0.26, 1.5], [220, 245.5, 13, 3, 0.1, 3.5]] };
export const ANIMOS = {
  atento: { giro: CAB.giro, ojos: 'abiertos', cola: COLA_SUELTA },
  // Contento: los ojos se cierran en un arco, la cabeza se ladea un poco y la cola sube, con la punta curvada. Con la
  // cabeza más ladeada que esto hacia la izquierda, asoma por la derecha la esquina de arriba del tronco.
  contento: {
    giro: -5, ojos: 'contentos',
    cola: { d: COLA_EN_ALTO, luz: [[0, 206], [0, 182]], suelo: [[206, 245.5, 8, 1.5, 0.14, 1.5], [214, 245.5, 12, 3, 0.1, 3.5]] },
  },
  // Pensando: la mirada se va arriba y a un lado. La cabeza no se ladea: ladeada se leyó como «¿eh?», como si no
  // hubiera entendido, y eso es lo último que debe decir mientras la app calcula. La cola es la de atento, quieta: una
  // cola que se sacude es fastidio.
  pensando: { giro: CAB.giro, ojos: 'pensando', cola: COLA_SUELTA },
  // Preocupado, sin asustar: las orejas giran hacia afuera, los párpados bajan por fuera y la cola queda en el suelo.
  // Nada de lo que en un gato es miedo: ni orejas aplastadas, ni ojos más grandes, ni el cuerpo agazapado.
  preocupado: { giro: 0, ojos: 'preocupado', cabeza: CABEZA_OREJAS_AFUERA, cola: { d: COLA_BAJA, luz: [[206, 0], [222, 0]], suelo: [[204, 245.5, 10, 1.5, 0.22, 1.5], [220, 245.5, 14, 2.5, 0.18, 3]] } },
};
// Dormido y celebrando llevan otra pose. Sus piezas están más abajo, en «El gato echado» y «El gato erguido».
ANIMOS.dormido = { pose: 'echado', ojos: 'dormidos' };
ANIMOS.celebrando = { pose: 'erguido', ojos: 'contentos' };
const piezas = (animo) => [ANIMOS[animo].cola.d, TRONCO, PATA_LEJOS, PATA_ATRAS, ANCA, PATA_CERCA];

// Los difuminados que usa el gato. Las herramientas de luz están en ../luz.mjs.
const DIFUMINADOS = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 5, 6, 7];
// La luz del ícono, de arriba a la izquierda hacia abajo, extendida al gato entero para que todas las piezas la compartan.
const luzDelIcono = (id, vuelve = '') => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${LIENZO[0] * LUZ.x1}" y1="${LIENZO[1] * LUZ.y1}" x2="${LIENZO[0] * LUZ.x2}" y2="${LIENZO[1] * LUZ.y2}"${vuelve && ` gradientTransform="${vuelve}"`}>` +
  BASE.map((c, i) => `<stop offset="${i / (BASE.length - 1)}" stop-color="${c}"/>`).join('') + '</linearGradient>';
const vuelveCabeza = (cab) => `translate(${CENTRO[0]} ${CENTRO[1]}) scale(${1 / cab.escala}) rotate(${-cab.giro}) translate(${-cab.x} ${-cab.y})`;

const defs = (p, cab, cola) => '<defs>' + luzDelIcono(`${p}base`) + luzDelIcono(`${p}cab`, vuelveCabeza(cab)) + filtros(p, DIFUMINADOS) +
  recorte(p, 'tronco', TRONCO) + recorte(p, 'cuerpo', TRONCO, ANCA, PATA_ATRAS) + recorte(p, 'anca', ANCA) + recorte(p, 'atras', PATA_ATRAS) +
  recorte(p, 'lejos', PATA_LEJOS) + recorte(p, 'pecho', TRONCO, PATA_LEJOS) + recorte(p, 'cerca', PATA_CERCA) + recorte(p, 'cola', cola.d) +
  // El lado de la cola que no mira a la luz y el que sí: lo que queda de ella al correr su copia hacia la luz o al revés.
  (cola.sombra ? '' : sinCopia(p, 'colaLejos', cola.d, [-5, -3.5]) + sinCopia(p, 'colaCerca', cola.d, [4.5, 3.2]) + aparece(p, 'colaClara', ...cola.luz)) +
  // Las patas de adelante aparecen de a pocos desde el hombro; la sombra entre ellas y la que echa la de cerca, también.
  aparece(p, 'barbilla', [68, 0], [100, 0], 0.35) + aparece(p, 'hombroLejos', [0, 164], [0, 204]) + aparece(p, 'hombroCerca', [0, 158], [0, 178]) +
  aparece(p, 'entre', [0, 166], [0, 214], 0, [PATA_LEJOS, PATA_CERCA]) + aparece(p, 'echada', [0, 160], [0, 184], 0, [PATA_CERCA]) + aparece(p, 'despacio', [0, 166], [0, 214]) +
  // El pliegue del anca va abajo y adelante. Arriba, donde el anca mira a la luz, no hay pliegue.
  aparece(p, 'pliegue', [176, 172], [146, 212]) +
  // Abajo, el tronco se oscurece de a pocos: gira hacia el suelo.
  `<linearGradient id="${p}panza" gradientUnits="userSpaceOnUse" x1="0" y1="176" x2="0" y2="${SUELO}"><stop offset="0" stop-color="${SOMBRA}" stop-opacity="0"/><stop offset="1" stop-color="${SOMBRA}" stop-opacity=".18"/></linearGradient>` +
  '</defs>';

const base = (p, d, mas = '') => `<path d="${d}" fill="url(#${p}base)" ${mas}/>`;
// Los dedos: dos rayitas finas, una curvada hacia cada lado y sin difuminar. Son el único trazo del gato.
const dedos = (p, xs, y, alto) => xs.map((x, i) => `<path d="M${x} ${y}q${i ? 1.2 : -1.2} ${alto / 2} 0 ${alto}" fill="none" stroke="${OCLUSION}" stroke-width="1.3" stroke-linecap="round" opacity=".28"/>`).join('');
// La luz de la cara: luz arriba a la izquierda y sombra abajo a la derecha, las dos suaves. El párpado la vuelve a
// pintar sobre sí mismo: sin ella deja un parche de otro tono.
const luzDeLaCara = (p) => mancha(p, 33, 41, 9, 13, BRILLO, 0.22, 5) + banda(p, 'M82 38V60C82 74 72 82 60 82H42', SOMBRA, 0.26, 9, 4);
const LUZ_CABEZA = (p, trazo) => `<clipPath id="${p}cabeza"><path d="${trazo}"/></clipPath>${OJOS.map((x, i) => `<clipPath id="${p}ojo${i}"><circle cx="${x}" cy="${OJO.y}" r="${OJO.r}"/></clipPath>`).join('')}<g clip-path="url(#${p}cabeza)">` +
  luzDeLaCara(p) + '</g>';
// Los ojos de cada ánimo, en el lienzo de la cabeza.
// El ojo cerrado es el del gato de la entrada (prototipos/entrar/gato.js): una línea pareja, de puntas redondas, que
// se arquea poco. Hacia arriba, contento; hacia abajo, cerrado sin más: dormido. Lleva sus mismas proporciones, apenas
// más grande: con sus puntas mide lo que mide de ancho el ojo abierto, para que cerrado ocupe el mismo lugar.
const MAS_GRANDE = 1.08;
const LINEA = { medio: redondo(7 * MAS_GRANDE), ancho: redondo(2.7 * MAS_GRANDE), baja: redondo(2.7 * MAS_GRANDE), sube: redondo(-5.4 * MAS_GRANDE), cae: redondo(4.8 * MAS_GRANDE) };
const linea = (x, dy = 0) => `M${redondo(x - LINEA.medio)} ${redondo(OJO.y + LINEA.baja + dy)}q${LINEA.medio} ${LINEA.sube} ${2 * LINEA.medio} 0`;
const lineaHaciaAbajo = (x, dy = 0) => `M${redondo(x - LINEA.medio)} ${redondo(OJO.y - 0.6 + dy)}q${LINEA.medio} ${LINEA.cae} ${2 * LINEA.medio} 0`;
// Cerrados no son una línea encima: la línea está grabada en la cara. Alrededor la cara se oscurece apenas, sin
// correrse hacia ningún lado; el borde de abajo del surco recoge un filo de luz; el párpado y la mejilla llevan una
// luz muy tenue, menor que la de la frente; y la línea misma recoge algo de luz abajo, como el ojo abierto.
const cerrados = (trazo, mejilla) => (p, conLuz) => OJOS.map((x) =>
  (conLuz ? dentro(p, 'cabeza',
    mancha(p, x - 1.5, OJO.y - 4.6, 6.4, 3, BRILLO, 0.15, 2) +
    banda(p, trazo(x), OCLUSION, 0.36, redondo(LINEA.ancho + 2.4), 1.5) +
    (mejilla ? mancha(p, x - 0.5, OJO.y + 7, 7.6, 2.6, BRILLO, 0.14, 2) : '') +
    banda(p, trazo(x, redondo(LINEA.ancho / 2 + 0.7)), BRILLO, 0.5, 0.9, 0.5)) : '') +
  `<path d="${trazo(x)}" fill="none" stroke="${COBALTO}" stroke-width="${LINEA.ancho}" stroke-linecap="round"/>` +
  (conLuz ? banda(p, trazo(x, 0.5), AZUL, 0.32, 1, 0.5) : '')).join('');
// Los ojos abiertos que miran hacia algún lado. Correr solo el punto blanco, como hace el gato de la entrada, aquí no
// alcanza: en un dibujo quieto se lee como una luz que cambió de lado, y el gato sigue mirando de frente. Se corren
// los ojos enteros («ojos») y, dentro de ellos, el punto blanco hasta su tope («punto», desde el centro del ojo; no
// pasa de 5,5). Las dos medidas van en el lienzo de la cabeza, que gira con ella.
const mirando = ({ ojos: [ox, oy] = [0, 0], punto: [mx, my], parpados }) => (p, conLuz) => `<g transform="translate(${ox} ${oy})">` + OJOS.map((x, i) =>
  ojoConLuz(p, x, i, conLuz, false) + (parpados && conLuz ? sombraDelParpado(p, x, i, parpados[i]) : '') +
  `<circle cx="${redondo(x + mx)}" cy="${redondo(OJO.y + my)}" r="${OJO.luz.r}" fill="${BLANCO}"/>` + (parpados ? parpado(p, x, i, parpados[i], conLuz) : '')).join('') + '</g>';
// El párpado de arriba: cuánto baja a la izquierda y a la derecha del ojo, desde su borde de arriba (0 es abierto y 18,
// cerrado). Es la misma cara: lleva su relleno y su luz. Su borde se comba, porque cubre un bulto; su canto recoge un
// filo de luz, y echa sobre el ojo una sombra corta y clara: oscura y ancha se lee como una ceja pesada.
const bordeDelParpado = (x, [izq, der], dy = 0) => { const arriba = OJO.y - OJO.r; return `M${redondo(x - 11)} ${redondo(arriba + izq + dy)}Q${x} ${redondo(arriba + (izq + der) / 2 + 2.2 + dy)} ${redondo(x + 11)} ${redondo(arriba + der + dy)}`; };
const sombraDelParpado = (p, x, i, baja) => dentro(p, `ojo${i}`, banda(p, bordeDelParpado(x, baja, 0.8), SOMBRA_DEL_OJO, 0.38, 1.8, 1));
const parpado = (p, x, i, baja, conLuz) => { const arriba = OJO.y - OJO.r - 3; return `<clipPath id="${p}parpado${i}"><circle cx="${x}" cy="${OJO.y}" r="${OJO.r + 0.5}"/></clipPath><clipPath id="${p}tapa${i}"><path d="${bordeDelParpado(x, baja)}V${arriba}H${redondo(x - 11)}Z"/></clipPath>` +
  `<g clip-path="url(#${p}parpado${i})"><g clip-path="url(#${p}tapa${i})"><rect x="${redondo(x - 11)}" y="${arriba}" width="22" height="24" fill="url(#${p}cab)"/>${conLuz ? luzDeLaCara(p) : ''}</g>${conLuz ? banda(p, bordeDelParpado(x, baja, -0.5), BRILLO, 0.35, 0.8, 0.5) : ''}</g>`; };
const MIRADAS = {
  // Los ojos de los íconos de las apps (C30): echan una sombra muy chica sobre la cara y recogen algo de luz abajo.
  abiertos: (p, conLuz) => OJOS.map((x, i) => ojoConLuz(p, x, i, conLuz, true)).join(''),
  // Pensando: mira hacia arriba y algo a la izquierda, lejos de quien lo ve. Más hacia arriba que hacia el lado: de
  // costado el ojo se pega al borde de la cara. El punto de luz de atento descansa arriba a la derecha, así que hacia
  // ese lado la mirada no se distinguiría.
  pensando: mirando({ ojos: [-3.4, -4.8], punto: [-3.2, -4.5] }),
  // Preocupado: el párpado de arriba baja solo por el lado de afuera; hacia la nariz el ojo queda abierto. Al revés,
  // bajo hacia la nariz, es enojo. Si baja también hacia la nariz, en chico se ve parejo, y parejo es aburrimiento. Más
  // caído por fuera ya es tristeza. Mira a quien lo ve, con el punto blanco cerca de su lugar: le está avisando.
  preocupado: mirando({ punto: [2.2, -1.4], parpados: [[3.8, 0.2], [0.2, 3.8]] }),
  // Contento: la línea se arquea hacia arriba y la mejilla sube. Dormido: hacia abajo, sin mejilla.
  contentos: cerrados(linea, true),
  dormidos: cerrados(lineaHaciaAbajo, false),
};
const cabeza = (p, conLuz = false, cab = CAB, ojos = 'abiertos', trazo = CABEZA) => `<g transform="${enCabeza(cab)}"><path d="${trazo}" fill="url(#${p}cab)"/>${conLuz ? LUZ_CABEZA(p, trazo) : ''}` +
  MIRADAS[ojos](p, conLuz) + '</g>';

// El suelo: una sombra ancha y suave, y bajo cada apoyo una corta que cae a la derecha con un núcleo fino justo debajo.
const apoyo = (p, cx, y, rx) => mancha(p, cx + 3, y, rx, 1.8, COBALTO, 0.3, 1.5) + mancha(p, cx + 1, y - 0.6, rx * 0.8, 0.9, COBALTO, 0.4, 0.5);
const suelo = (p, cola) => mancha(p, 148, SUELO + 1.5, 88, 5, COBALTO, 0.16, 4) +
  apoyo(p, 87, 243.5, 17) + apoyo(p, 129, 246.5, 21) + apoyo(p, 176, 245.5, 19) +
  // La cola solo toca el suelo donde nace; más allá, su sombra es ancha y tenue.
  cola.suelo.map(([cx, cy, rx, ry, op, n]) => mancha(p, cx, cy, rx, ry, COBALTO, op, n)).join('');

// El gato terminado. «p» separa los nombres cuando hay varios gatos en una misma hoja.
export const gato = (p = 'g', { cabezaConLuz = true, animo = 'atento' } = {}) => {
  if (ANIMOS[animo].pose) return POSES[ANIMOS[animo].pose].dibuja(p, { cabezaConLuz, animo });
  const { cola, ojos, cabeza: trazo = CABEZA } = ANIMOS[animo], cab = ladeada(ANIMOS[animo].giro);
  return `<g transform="translate(${CORRE} 0)">${defs(p, cab, cola)}${suelo(p, cola)}` +
  // 1. La cola, detrás de todo. El cuerpo le echa sombra donde nace, y esa sombra se pierde al alejarse.
  base(p, cola.d) + dentro(p, 'cola',
    (cola.sombra ? '' : difuso(p, 2.5, 0.36, `<path d="${cola.d}" fill="${SOMBRA}" mask="url(#${p}colaLejos)"/>`)) +
    forma(p, TRONCO, SOMBRA, 0.5, 4, 'transform="translate(6 2)"') + forma(p, ANCA, SOMBRA, 0.5, 4, 'transform="translate(6 2)"') +
    (cola.sombra ? banda(p, cola.sombra, SOMBRA, 0.36, 7, 2.5) : '')) +
  (cola.sombra ? '' : dentro(p, 'cola', difuso(p, 2.5, 0.22, `<path d="${cola.d}" fill="${BRILLO}" mask="url(#${p}colaCerca)"/>`), 'colaClara')) +
  // 2. El tronco. Abajo gira hacia el suelo, el lomo se aleja de la luz y la cabeza le echa su sombra.
  base(p, TRONCO) + dentro(p, 'tronco',
    `<rect x="96" y="170" width="150" height="80" fill="url(#${p}panza)"/>` +
    banda(p, 'M158 136C174 146 188 160 196 176', SOMBRA, 0.3, 14, 6)) +
  dentro(p, 'tronco', forma(p, CABEZA, SOMBRA, 0.46, 5, `transform="${enCabeza(cab, 4, 9)}"`) + forma(p, CABEZA, OCLUSION, 0.34, 2, `transform="${enCabeza(cab, 1.5, 3.5)}"`), 'barbilla') +
  // 3. Entre las dos patas de adelante, la panza queda a oscuras. Arriba esa sombra se pierde: las patas salen del pecho.
  dentro(p, 'tronco', forma(p, 'M99 150C98 190 99 220 101 244H114C111 220 110 190 112 150Z', OCLUSION, 0.38, 3) + mancha(p, 153, 240, 6, 7, OCLUSION, 0.36, 2.5), 'entre') +
  // 4. La pata de lejos, con su lado derecho en sombra.
  `<g mask="url(#${p}hombroLejos)">` + base(p, PATA_LEJOS) + dentro(p, 'lejos',
    banda(p, 'M105 168C101 190 100 208 102 224', SOMBRA, 0.32, 12, 3.5) +
    dedos(p, [81, 91], 235.5, 5)) + '</g>' +
  dentro(p, 'pecho', mancha(p, 78, 176, 7, 34, BRILLO, 0.28, 7)) +
  // 5. La pata de atrás: el anca le echa sombra encima.
  base(p, PATA_ATRAS) + dentro(p, 'atras', forma(p, ANCA, OCLUSION, 0.4, 3, 'transform="translate(1 4)"') + mancha(p, 166, 239, 9, 3, BRILLO, 0.1, 2.5) + dedos(p, [164], 237.5, 4.5)) +
  // 6. El pliegue donde el anca se apoya en el tronco.
  dentro(p, 'tronco', forma(p, ANCA, SOMBRA, 0.44, 5, 'transform="translate(-5 -2)"'), 'pliegue') +
  // 7. El anca: luz arriba, y una banda de sombra metida un poco hacia adentro, para que el borde recoja luz del suelo.
  base(p, ANCA) + dentro(p, 'anca',
    mancha(p, 176, 186, 20, 10, BRILLO, 0.2, 7, 20) +
    banda(p, 'M195 170C203 182 207 200 205 216C203 230 196 237 186 239C177 240 168 235 160 231', SOMBRA, 0.34, 16, 6)) +
  // 8. La sombra que la pata de cerca echa a su derecha, sobre el anca y la pata de atrás.
  dentro(p, 'cuerpo', forma(p, PATA_CERCA, SOMBRA, 0.42, 4, 'transform="translate(7 3)"') + forma(p, PATA_CERCA, OCLUSION, 0.2, 1.5, 'transform="translate(2.5 1)"'), 'echada') +
  // 9. La pata de cerca: luz a la izquierda, sombra a la derecha, la muñeca apenas marcada.
  `<g mask="url(#${p}hombroCerca)">` + base(p, PATA_CERCA) + '</g>' + dentro(p, 'cerca',
    banda(p, 'M108 168C107 188 109 206 110 224', BRILLO, 0.26, 8, 4) + banda(p, 'M148 164C151 184 150 206 150 226', SOMBRA, 0.3, 13, 4), 'despacio') +
  dedos(p, [121, 135], 238, 5.5) +
  // 10. La cabeza del ícono, con los ojos y las orejas de su ánimo; recibe la misma luz suave que el cuerpo.
  cabeza(p, cabezaConLuz, cab, ojos, trazo) + '</g>';
};

// --- El gato echado ---
// Echado sobre la panza, visto como el sentado: la cabeza adelante y a la izquierda, hundida en las dos manos, y el
// cuerpo que se aleja hacia la derecha. Es el mismo gato, así que su cuerpo mide lo que el del sentado: el tronco es
// largo, y el muslo, casi del ancho del anca. Va suelto, no hecho una bola. El lomo tiene dos bultos, que se ven a la
// derecha de la cabeza: el hombro y, más alta y más ancha, la cadera; entre los dos se hunde apenas. El pecho llena
// el hueco bajo el mentón, y de él salen las manos. Por debajo del muslo asoma el pie de atrás. La cola nace en la
// grupa, sale por su derecha y cae al suelo, afinándose: queda a un lado del cuerpo, suelta, y no lo rodea.
const CAB_ECHADO = { x: 94, y: 188, escala: 1.45, giro: 5 };
const TRONCO_ECHADO = 'M86 245C86 225 98 200 120 190C135 184 148 176 162 176C172 176 182 180 192 178C202 176 212 165 224 166C244 168 258 190 258 218C258 234 252 245 240 245Z';
// El muslo de cerca es el contorno de la grupa de la mitad para abajo: si queda apenas por dentro, hace doble borde.
const MUSLO_ECHADO = 'M190 220C188 197 205 182 227 183C247 184 260 199 259 219C258 235 250 245 236 245H206C196 245 190 236 190 220Z';
// La cola cae de la grupa al suelo como una coma: su punta se apoya en el piso, a un costado, sin volver al cuerpo.
// Si vuelve y lo toca, las dos puntas quedan pegadas a él y se ve como un aro o un asa.
// El último tramo se pensó de 7 pasos, hasta un giro de 4 y un ancho de 6, y se dibuja hasta el sexto: así se aprobó.
// Sus números dicen dónde termina de verdad, sin redondear, para que el trazo no cambie.
const COLA_ECHADA = cinta(recorrido(242, 214, 15, 14, [[18, 0, 1.2, 14], [20, 1.2, 6.2, 11], [6, 6.2, 6.2 - 2.2 * 6 / 7, 11 - 5 * 6 / 7]]));
// El pie de atrás asoma por debajo del muslo, adelante: sin él, el muslo se lee como un almohadón pegado.
const PIE_ECHADO = 'M178 245C174 245 172 242.5 172 240C172 236 176 233.5 181 233.5H202C207 233.5 210 237 210 241C210 243.5 208 245 206 245Z';
// Cada mano: redonda adelante, con sus dos dedos. «y» es su borde de arriba y «largo», cuánto mide su parte recta.
const mano = (x, y, largo) => `M${x} ${y + 17}C${x - 3} ${y + 17} ${x - 5} ${y + 14} ${x - 5} ${y + 10.5}C${x - 5} ${y + 4.5} ${x - 1} ${y} ${x + 7} ${y}H${x + largo - 6}C${x + largo + 1} ${y} ${x + largo + 5} ${y + 4.5} ${x + largo + 5} ${y + 10.5}C${x + largo + 5} ${y + 14} ${x + largo + 3} ${y + 17} ${x + largo} ${y + 17}Z`;
// La de lejos asoma más adelante, más corta y algo más arriba; la de cerca la pisa un poco. Detrás está el pecho.
const MANOS_ECHADAS = [mano(56, 227.5, 26), mano(86, 228, 34)];
const piezasEchado = [TRONCO_ECHADO, MUSLO_ECHADO, PIE_ECHADO, COLA_ECHADA, ...MANOS_ECHADAS];
// Echado es más ancho que sentado: se corre más, para que quede centrado.
const CORRE_ECHADO = -40;

const defsEchado = (p) => '<defs>' + luzDelIcono(`${p}base`) + luzDelIcono(`${p}cab`, vuelveCabeza(CAB_ECHADO)) + filtros(p, DIFUMINADOS) +
  recorte(p, 'tronco', TRONCO_ECHADO) + recorte(p, 'muslo', MUSLO_ECHADO) + recorte(p, 'cuerpo', TRONCO_ECHADO, MUSLO_ECHADO) + recorte(p, 'cola', COLA_ECHADA) + recorte(p, 'pie', PIE_ECHADO) +
  MANOS_ECHADAS.map((d, i) => recorte(p, `mano${i}`, d)).join('') +
  // La cola nace detrás de la grupa: de ella no se ve lo que queda dentro del cuerpo. Así sale de atrás de su
  // contorno, con un borde nítido. El cuerpo le echa sombra solo ahí, donde nace.
  `<mask id="${p}colaNace" maskUnits="userSpaceOnUse" x="-20" y="-20" width="320" height="300"><rect x="-20" y="-20" width="320" height="300" fill="white"/><g clip-path="url(#${p}cuerpo)"><rect x="150" y="150" width="150" height="82" fill="black"/></g></mask>` +
  aparece(p, 'colaTapada', [264, 236], [252, 214]) +
  sinCopia(p, 'colaLejos', COLA_ECHADA, [-4, -3.5]) + sinCopia(p, 'colaCerca', COLA_ECHADA, [3.5, 3]) +
  // El pliegue donde el muslo se apoya en el tronco: fuerte abajo y adelante, y se pierde arriba.
  aparece(p, 'pliegue', [214, 186], [196, 240]) +
  `<linearGradient id="${p}panza" gradientUnits="userSpaceOnUse" x1="0" y1="200" x2="0" y2="${SUELO}"><stop offset="0" stop-color="${SOMBRA}" stop-opacity="0"/><stop offset="1" stop-color="${SOMBRA}" stop-opacity=".2"/></linearGradient>` +
  '</defs>';

const gatoEchado = (p, { cabezaConLuz = true, animo }) => `<g transform="translate(${CORRE_ECHADO} 0)">${defsEchado(p)}` +
  // El suelo: una sombra ancha y suave, y una corta bajo cada apoyo. La del cuerpo es una sola, de las manos a la grupa.
  mancha(p, 166, SUELO + 1.5, 116, 5, COBALTO, 0.16, 4) + mancha(p, 158, 246.5, 104, 1.8, COBALTO, 0.28, 2) + mancha(p, 268, 246, 7, 1.4, COBALTO, 0.2, 2) +
  // 1. El tronco: el hombro y la cadera recogen luz; entre los dos, el lomo se hunde apenas; abajo gira hacia el suelo.
  base(p, TRONCO_ECHADO) + dentro(p, 'tronco',
    `<rect x="60" y="196" width="210" height="54" fill="url(#${p}panza)"/>` +
    mancha(p, 214, 180, 26, 9, BRILLO, 0.2, 7, -6) + mancha(p, 160, 187, 13, 6, BRILLO, 0.16, 5) +
    banda(p, 'M188 180C191 192 191 206 188 222', SOMBRA, 0.12, 12, 6) +
    banda(p, 'M236 170C252 180 260 200 259 220C258 236 252 245 240 247', SOMBRA, 0.3, 14, 6)) +
  // 2. La sombra que la cabeza echa sobre el cuerpo: nítida junto a ella, y se pierde hacia atrás.
  dentro(p, 'tronco', forma(p, CABEZA, SOMBRA, 0.4, 5, `transform="${enCabeza(CAB_ECHADO, 6, 6)}"`) + forma(p, CABEZA, OCLUSION, 0.3, 2, `transform="${enCabeza(CAB_ECHADO, 2.5, 3)}"`)) +
  // 3. El pliegue y el muslo de cerca: luz arriba, sombra abajo y atrás.
  dentro(p, 'tronco', forma(p, MUSLO_ECHADO, SOMBRA, 0.3, 5, 'transform="translate(-5 -2)"'), 'pliegue') +
  base(p, MUSLO_ECHADO) + dentro(p, 'muslo',
    mancha(p, 221, 201, 21, 9, BRILLO, 0.2, 7, 12) +
    banda(p, 'M257 205C261 218 259 233 249 241C241 247 220 247 204 244', SOMBRA, 0.32, 14, 6)) +
  // El pie de atrás, bajo el muslo: el muslo le echa su sombra encima.
  base(p, PIE_ECHADO) + dentro(p, 'pie', forma(p, MUSLO_ECHADO, OCLUSION, 0.3, 3, 'transform="translate(-3 4)"') + mancha(p, 184, 237, 8, 2.4, BRILLO, 0.12, 2)) + dedos(p, [181], 237, 4.5) +
  // 4. La cola, a un lado de la grupa: sale de atrás de su contorno, y el cuerpo le echa sombra donde nace.
  `<g mask="url(#${p}colaNace)">` + base(p, COLA_ECHADA) + dentro(p, 'cola',
    difuso(p, 2.5, 0.36, `<path d="${COLA_ECHADA}" fill="${SOMBRA}" mask="url(#${p}colaLejos)"/>`) +
    difuso(p, 2.5, 0.2, `<path d="${COLA_ECHADA}" fill="${BRILLO}" mask="url(#${p}colaCerca)"/>`)) +
  dentro(p, 'cola', forma(p, MUSLO_ECHADO, SOMBRA, 0.5, 4, 'transform="translate(6 3)"'), 'colaTapada') + '</g>' +
  // 5. Las manos, bajo el mentón: la de lejos primero. La cabeza les echa su sombra encima, y la de cerca, a la otra.
  MANOS_ECHADAS.map((d, i) => (i ? dentro(p, 'mano0', forma(p, d, OCLUSION, 0.32, 2, 'transform="translate(-2.5 -1)"')) : '') + base(p, d) + dentro(p, `mano${i}`,
    forma(p, CABEZA, OCLUSION, 0.42, 2.5, `transform="${enCabeza(CAB_ECHADO, 2, 5)}"`))).join('') +
  dedos(p, [58, 66], 236.5, 5.5) + dedos(p, [88, 97], 237, 5.5) +
  // 6. La cabeza del ícono, hundida en las manos y algo ladeada, con los ojos de su ánimo.
  cabeza(p, cabezaConLuz, CAB_ECHADO, ANIMOS[animo].ojos, ANIMOS[animo].cabeza ?? CABEZA) + '</g>';

// --- El gato erguido ---
// Erguido sobre las patas de atrás, con las dos manos en alto: lo que hace un gato cuando se para en dos patas para
// alcanzar algo o para pedir juego. El cuerpo no es el del gato sentado con los brazos arriba: se ve de frente, es
// más alto que ancho y el peso cae entre los dos pies. Es un bolo: el pecho, del ancho del pecho del gato sentado, y
// cada costado en una sola curva hasta las ancas, que son lo más ancho y miden lo que la cabeza. Los muslos van a los
// lados de la panza, con la rodilla hacia adelante, y bajo cada uno asoma su pie. Los brazos son las patas de
// adelante. Como la cabeza es tan ancha, tienen que abrirse para pasar por fuera de ella: es lo que más recuerda a
// una persona.
const CAB_ERGUIDO = { x: 120, y: 68, escala: 1.45, giro: -4 };
// El tronco. Abajo, entre los dos pies, su borde se levanta apenas del suelo.
const TRONCO_ERGUIDO = 'M92 100C86 106 82 120 81 134C80 160 71 186 69 212C68 230 76 243 92 243Q120 233 148 243C164 243 172 230 171 212C169 186 160 160 159 134C158 120 154 106 148 100Z';
// Los muslos, a los lados de la panza: son relieve del tronco, que los recorta. Por eso su trazo se pasa un poco del
// contorno: justo sobre él, en la cadera quedaba un borde doble. El de la izquierda es algo más chico.
const MUSLO_LEJOS = 'M95 183C84 177 68 186 66 201C64 216 66 232 73 240C79 245 92 245 98 240C105 232 107 215 104 202C102 193 99 187 95 183Z';
const MUSLO_CERCA = 'M146 180C158 174 173 184 175 200C177 216 175 232 167 240C162 245 148 245 142 240C134 232 132 214 135 200C137 191 141 184 146 180Z';
// Los pies miran al frente, uno bajo cada rodilla, del ancho de los del gato sentado.
const PIES_ERGUIDO = [mano(71, 229, 24), mano(141, 229, 26)];
// La cola en alto. Nace en la grupa, detrás de la cadera, no en el suelo: saliendo de detrás del pie parecía nacer
// del talón. Sube en una sola curva y se afina hasta la punta.
const COLA_DEL_ERGUIDO = {
  d: cinta(recorrido(158, 214, -6, 15, [[14, 0, -2.2, 15.5], [16, -2.2, -1.6, 15], [20, -1.6, -0.5, 13.5], [26, -0.5, -0.3, 9.5], [12, -0.3, -1.2, 6]])),
  luz: [[172, 0], [188, 0]],
};
// Una mano abierta: la palma y tres dedos, que le dan al contorno su borde de dedos. Va unida a su brazo en un solo trazo.
const redonda = (cx, cy, rx, ry = rx) => `M${redondo(cx - rx)} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`;
const manoAbierta = (cx, cy, k) => redonda(cx, cy, redondo(17 * k), redondo(14 * k)) + [-11, 0, 11].map((dx, i) => redonda(redondo(cx + dx * k), redondo(cy - (i === 1 ? 14 : 10) * k), redondo(6.6 * k))).join('');
// Cada brazo arranca escondido detrás del pecho: sale del hombro, bajo la quijada, se abre hasta el codo y de ahí
// sube casi derecho. La mano va en la punta, más ancha que la muñeca: el brazo termina en el centro de la palma,
// para que no quede un escalón entre los dos. El de la derecha es apenas más grueso.
const BRAZO_LEJOS = cinta([[106, 150, 31], [92, 136, 31.5], [77, 124.5, 31.5], [62, 117.5, 30.5], [50, 106, 28.5], [43.5, 92, 27], [40, 78, 26], [37.5, 64, 25.5]]) + manoAbierta(37, 58, 1);
const BRAZO_CERCA = cinta([[134, 150, 33], [148, 134, 34], [163, 119.5, 34.5], [178, 114, 32.5], [190, 104.5, 30.5], [196.5, 91, 29], [200, 77, 28], [203, 63, 27]]) + manoAbierta(203.5, 57, 1.1);
const piezasErguido = [COLA_DEL_ERGUIDO.d, BRAZO_LEJOS, BRAZO_CERCA, TRONCO_ERGUIDO, ...PIES_ERGUIDO];

const defsErguido = (p, cola) => '<defs>' + luzDelIcono(`${p}base`) + luzDelIcono(`${p}cab`, vuelveCabeza(CAB_ERGUIDO)) + filtros(p, DIFUMINADOS) +
  recorte(p, 'tronco', TRONCO_ERGUIDO) + recorte(p, 'muslo0', MUSLO_LEJOS) + recorte(p, 'muslo1', MUSLO_CERCA) + PIES_ERGUIDO.map((d, i) => recorte(p, `pie${i}`, d)).join('') +
  recorte(p, 'cola', cola.d) + recorte(p, 'brazo0', BRAZO_LEJOS) + recorte(p, 'brazo1', BRAZO_CERCA) + recorte(p, 'frente', TRONCO_ERGUIDO, BRAZO_LEJOS, BRAZO_CERCA) +
  sinCopia(p, 'colaLejos', cola.d, [-5, -3.5]) + sinCopia(p, 'colaCerca', cola.d, [4.5, 3.2]) + aparece(p, 'colaClara', ...cola.luz) +
  [BRAZO_LEJOS, BRAZO_CERCA].map((d, i) => sinCopia(p, `brazo${i}Lejos`, d, [-6, -4]) + sinCopia(p, `brazo${i}Cerca`, d, [5, 3.5])).join('') +
  [MUSLO_LEJOS, MUSLO_CERCA].map((d, i) => sinCopia(p, `muslo${i}Lejos`, d, [-7, -6]) + sinCopia(p, `muslo${i}Cerca`, d, [6, 5])).join('') +
  // La sombra de la cabeza sobre el pecho se pierde hacia la izquierda. Cada muslo nace de la cadera sin borde: su
  // forma aparece de a poco, en redondo, desde la cadera hacia la rodilla.
  aparece(p, 'barbilla', [88, 0], [114, 0], 0.35) + apareceDesde(p, 'muslo0Nace', [84, 184], 38, 0.2) + apareceDesde(p, 'muslo1Nace', [157, 181], 38, 0.2) +
  apareceDesde(p, 'brazo0Nace', [90, 138], 44, 0.3) + apareceDesde(p, 'brazo1Nace', [150, 136], 46, 0.3) +
  `<linearGradient id="${p}panza" gradientUnits="userSpaceOnUse" x1="0" y1="176" x2="0" y2="${SUELO}"><stop offset="0" stop-color="${SOMBRA}" stop-opacity="0"/><stop offset="1" stop-color="${SOMBRA}" stop-opacity=".18"/></linearGradient>` +
  '</defs>';
// La luz y la sombra de un brazo o de un muslo salen de su contorno, como las de la cola.
const luzPropia = (p, clave, d, sombra = 0.34, brillo = 0.24) => difuso(p, 3, sombra, `<path d="${d}" fill="${SOMBRA}" mask="url(#${p}${clave}Lejos)"/>`) + difuso(p, 3, brillo, `<path d="${d}" fill="${BRILLO}" mask="url(#${p}${clave}Cerca)"/>`);

const gatoErguido = (p, { cabezaConLuz = true, animo }) => {
  const cola = COLA_DEL_ERGUIDO;
  const sombraDeLaCabeza = forma(p, CABEZA, SOMBRA, 0.46, 5, `transform="${enCabeza(CAB_ERGUIDO, 4, 9)}"`) + forma(p, CABEZA, OCLUSION, 0.34, 2, `transform="${enCabeza(CAB_ERGUIDO, 1.5, 3.5)}"`);
  return `<g>${defsErguido(p, cola)}` +
  mancha(p, 122, SUELO + 1.5, 62, 5, COBALTO, 0.16, 4) + apoyo(p, 83, 246, 15) + apoyo(p, 154, 246, 16) +
  // 1. La cola en alto: la cadera le echa sombra donde nace.
  base(p, cola.d) + dentro(p, 'cola',
    difuso(p, 2.5, 0.36, `<path d="${cola.d}" fill="${SOMBRA}" mask="url(#${p}colaLejos)"/>`) + forma(p, TRONCO_ERGUIDO, SOMBRA, 0.5, 4, 'transform="translate(6 2)"')) +
  dentro(p, 'cola', difuso(p, 2.5, 0.22, `<path d="${cola.d}" fill="${BRILLO}" mask="url(#${p}colaCerca)"/>`), 'colaClara') +
  // 2. Los dos brazos, detrás del pecho: visto de frente, cada hombro queda a un lado. Su luz y su sombra propias
  // aparecen recién lejos del hombro: junto al pecho, el brazo y él son una sola masa.
  base(p, BRAZO_LEJOS) + dentro(p, 'brazo0', luzPropia(p, 'brazo0', BRAZO_LEJOS), 'brazo0Nace') + dedos(p, [31.5, 42.5], 46, 4.8) +
  base(p, BRAZO_CERCA) + dentro(p, 'brazo1', luzPropia(p, 'brazo1', BRAZO_CERCA), 'brazo1Nace') + dedos(p, [197.4, 209.6], 43.8, 5.2) +
  // 3. El tronco, de frente: la luz le da en el costado izquierdo, y abajo gira hacia el suelo.
  base(p, TRONCO_ERGUIDO) + dentro(p, 'tronco',
    `<rect x="60" y="176" width="130" height="76" fill="url(#${p}panza)"/>` +
    // La sombra del costado empieza bien abajo de la axila: más arriba, el pecho y el brazo son una sola masa.
    banda(p, 'M162 164C163 174 166 186 168 200C169 210 169 218 167 226', SOMBRA, 0.28, 13, 6) +
    mancha(p, 108, 194, 13, 22, BRILLO, 0.1, 7) + mancha(p, 120, 239, 20, 4, OCLUSION, 0.24, 4)) +
  // El pecho y los dos brazos son una sola masa: la luz del pecho no se corta en su borde, la cabeza les echa una sola
  // sombra a los tres y cada axila guarda algo de sombra.
  dentro(p, 'frente', mancha(p, 99, 150, 9, 20, BRILLO, 0.22, 7)) +
  dentro(p, 'frente', sombraDeLaCabeza + mancha(p, 80, 150, 4, 8, OCLUSION, 0.1, 3.5) + mancha(p, 160, 151, 6, 10, OCLUSION, 0.16, 4), 'barbilla') +
  // El muslo de la izquierda le echa su sombra a la panza; el de la derecha le deja su pliegue.
  dentro(p, 'tronco', forma(p, MUSLO_LEJOS, SOMBRA, 0.24, 5, 'transform="translate(4 3)"'), 'muslo0Nace') +
  dentro(p, 'tronco', forma(p, MUSLO_CERCA, OCLUSION, 0.26, 3, 'transform="translate(-3 -1)"'), 'muslo1Nace') +
  // 4. Los muslos y, delante de cada uno, su pie, que le deja su sombra de contacto.
  [MUSLO_LEJOS, MUSLO_CERCA].map((d, i) => dentro(p, 'tronco', base(p, d) + dentro(p, `muslo${i}`, luzPropia(p, `muslo${i}`, d, 0.26, 0.16) + forma(p, PIES_ERGUIDO[i], OCLUSION, 0.26, 3, 'transform="translate(0 -2.5)"')), `muslo${i}Nace`) +
    base(p, PIES_ERGUIDO[i]) + dentro(p, `pie${i}`, mancha(p, [80, 151][i], 233, 9, 2.6, BRILLO, 0.2, 2) + mancha(p, [93, 165][i], 241, 9, 4.5, SOMBRA, 0.26, 2.5))).join('') +
  dedos(p, [78.5, 87.5], 237.5, 5) + dedos(p, [149, 159], 237.5, 5.5) +
  // 5. La cabeza del ícono, arriba, con los ojos de contento.
  cabeza(p, cabezaConLuz, CAB_ERGUIDO, ANIMOS[animo].ojos, ANIMOS[animo].cabeza ?? CABEZA) + '</g>';
};

// Las poses que no son la sentada: sus piezas, dónde va la cabeza, cuánto se corren y quién las dibuja.
const POSES = {
  echado: { piezas: piezasEchado, cab: CAB_ECHADO, corre: CORRE_ECHADO, dibuja: gatoEchado },
  erguido: { piezas: piezasErguido, cab: CAB_ERGUIDO, corre: 0, dibuja: gatoErguido },
};

// Los pasos del proceso, para la hoja.
const todas = (color, animo) => { const pose = POSES[ANIMOS[animo].pose]; return (pose ? pose.piezas : piezas(animo)).map((d) => `<path d="${d}" fill="${color}"/>`).join('') +
  `<path d="${ANIMOS[animo].cabeza ?? CABEZA}" transform="${enCabeza(pose ? pose.cab : ladeada(ANIMOS[animo].giro))}" fill="${color}"/>`; };
export const silueta = (color = COBALTO, animo = 'atento') => `<g transform="translate(${POSES[ANIMOS[animo].pose]?.corre ?? CORRE} 0)">${todas(color, animo)}</g>`;
export const plano = (p = 'pl') => `<g transform="translate(${CORRE} 0)"><defs>${luzDelIcono(`${p}base`)}${luzDelIcono(`${p}cab`, vuelveCabeza(CAB))}</defs>` +
  piezas('atento').map((d) => base(p, d)).join('') + cabeza(p) + '</g>';
export const construccion = () => silueta(HOJA.borde) +
  `<g fill="none" stroke="${HOJA.guia}" stroke-width="1.2" stroke-dasharray="4 3" transform="translate(${CORRE} 0)">` +
  `<rect x="${CAB.x - 51}" y="${CAB.y - 47}" width="102" height="94" rx="20" transform="rotate(${CAB.giro} ${CAB.x} ${CAB.y})"/>` +
  '<ellipse cx="86" cy="184" rx="24" ry="58"/><ellipse cx="176" cy="206" rx="34" ry="36"/>' +
  `<ellipse cx="87" cy="${SUELO - 8}" rx="18" ry="7"/><ellipse cx="128" cy="${SUELO - 7}" rx="22" ry="9"/><ellipse cx="176" cy="${SUELO - 6}" rx="20" ry="6"/>` +
  `<path d="M108 30C112 100 120 170 128 ${SUELO}" stroke-dasharray="0"/><path d="M172 238C214 242 236 206 222 170" stroke-dasharray="0"/></g>`;
// Solo las sombras y las luces, sobre blanco: se ve cómo decrece cada una.
export const soloLuz = (p = 'sl') => gato(p).replaceAll(`url(#${p}base)`, BLANCO).replaceAll(`url(#${p}cab)`, BLANCO);

// --- La hoja ---
const LETRA = 'Geist, system-ui, sans-serif';
const texto = (x, y, t, { tam = 16, peso = 400, color = COBALTO, ancla = 'start' } = {}) =>
  `<text x="${x}" y="${y}" font-family="${LETRA}" font-size="${tam}" font-weight="${peso}" fill="${color}" text-anchor="${ancla}">${t}</text>`;
const en = (x, y, escala, d) => `<g transform="translate(${x} ${y}) scale(${escala})">${d}</g>`;
const ventana = (x, y, ancho, alto, caja, d) => `<svg x="${x}" y="${y}" width="${ancho}" height="${alto}" viewBox="${caja}">${d}</svg>`;

const hoja = () => {
  const W = 1440, H = 2010;
  let d = `<rect width="${W}" height="${H}" fill="${BLANCO}"/>`;
  d += texto(60, 70, 'El gato del ícono, entero', { tam: 36, peso: 700 });
  d += texto(60, 102, 'Propuesta para calcar y corregir (C25). La cabeza es la del ícono de la app (C26): el mismo trazo y los mismos ojos.', { tam: 18, color: HOJA.texto2 });
  const pasos = [
    ['1. Construcción', 'Óvalos y líneas de postura', construccion()],
    ['2. Silueta', 'Se lee sin ningún detalle', silueta()],
    ['3. Un solo color', 'Todas las piezas, el mismo relleno', plano()],
    ['4. Solo la luz', 'Cada sombra decrece y se pierde', soloLuz()],
  ];
  pasos.forEach(([titulo, nota, dibujo], i) => {
    const x = 40 + i * 345;
    d += `<rect x="${x}" y="140" width="325" height="400" rx="20" fill="${HOJA.superficie}"/>` + en(x + 18, 160, 1.25, dibujo) +
      texto(x + 20, 512, titulo, { peso: 700, tam: 18 }) + texto(x + 20, 532, nota, { tam: 14, color: HOJA.texto2 });
  });
  d += `<defs><linearGradient id="azul" x1="${LUZ.x1}" y1="${LUZ.y1}" x2="${LUZ.x2}" y2="${LUZ.y2}">${icono.fondo.claro.map((c, i) => `<stop offset="${i}" stop-color="${c}"/>`).join('')}</linearGradient></defs>`;
  d += `<rect x="40" y="580" width="520" height="560" rx="28" fill="url(#azul)"/>` + en(60, 600, 2, gato('az')) + texto(300, 1120, 'Sobre el azul del ícono', { ancla: 'middle', color: HOJA.tintaOscuro, peso: 600 });
  d += `<rect x="600" y="580" width="520" height="560" rx="28" fill="none" stroke="${HOJA.borde}" stroke-width="2"/>` + en(620, 600, 2, gato('bl')) + texto(860, 1120, 'Sobre blanco', { ancla: 'middle', peso: 600 });
  [[120, 700], [60, 880], [40, 1010]].forEach(([lado, y], i) => {
    d += ventana(1230 - lado / 2, y, lado, lado * LIENZO[1] / LIENZO[0], `0 0 ${LIENZO[0]} ${LIENZO[1]}`, gato(`ch${i}`)) + texto(1230, y + lado * LIENZO[1] / LIENZO[0] + 18, `${lado} px`, { ancla: 'middle', tam: 14, peso: 600 });
  });
  // De cerca: dónde se une cada parte.
  d += texto(60, 1200, 'De cerca: cómo se une cada parte', { tam: 26, peso: 700 });
  const cerca = [
    ['La cabeza y el pecho', 'La sombra es nítida junto a la barbilla y se pierde hacia abajo', '40 96 130 100'],
    ['Las patas y el pecho', 'Arriba no hay borde: las patas salen del pecho', '46 150 130 100'],
    ['El anca, la pata y la cola', 'El pliegue es fuerte abajo y se pierde arriba', '120 160 130 100'],
  ];
  cerca.forEach(([titulo, nota, caja], i) => {
    const x = 40 + i * 460;
    d += `<rect x="${x}" y="1230" width="440" height="${440 * 100 / 130}" rx="20" fill="${HOJA.superficie}"/>` + ventana(x, 1230, 440, 440 * 100 / 130, caja, gato(`c${i}`)) +
      texto(x + 4, 1600, titulo, { peso: 700, tam: 18 }) + texto(x + 4, 1622, nota, { tam: 14, color: HOJA.texto2 });
  });
  // Las reglas, cortas. Las largas están en LEEME.md.
  const reglas = [
    ['Una sola luz', 'Arriba a la izquierda, la del ícono. Todas las piezas comparten el mismo degradado.'],
    ['Tres valores', 'La base, la sombra y la oclusión. La sombra tira al rojo; nunca es gris ni marrón.'],
    ['La sombra decrece', 'Nítida junto a lo que la echa, se ablanda y se pierde al alejarse.'],
    ['La oclusión es chica', 'Lo más oscuro va solo donde dos partes se tocan o tocan el suelo.'],
    ['Bordes que se pierden', 'Donde no hay sombra no hay borde: así las partes son un solo cuerpo.'],
    ['Difuminar y después recortar', 'Cada sombra es una forma difuminada, recortada a la pieza que la recibe.'],
  ];
  d += texto(60, 1700, 'Las reglas', { tam: 26, peso: 700 });
  reglas.forEach(([titulo, nota], i) => {
    const x = 60 + (i % 2) * 690, y = 1746 + Math.floor(i / 2) * 76;
    d += `<circle cx="${x + 14}" cy="${y - 6}" r="14" fill="${COBALTO}"/>` + texto(x + 14, y - 0.5, String(i + 1), { tam: 15, peso: 700, color: BLANCO, ancla: 'middle' }) +
      texto(x + 42, y, titulo, { tam: 19, peso: 700 }) + texto(x + 42, y + 25, nota, { tam: 15, color: HOJA.texto2 });
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><title>El gato del ícono, entero: proceso, uniones y reglas</title>${d}</svg>\n`;
};

// --- La hoja de las caras ---
// Una lista en una frase: «uno, dos y tres». Un nombre que trae coma la pierde, para que no cuente como dos.
const enLista = (nombres) => `${nombres.slice(0, -1).join(', ')} y ${nombres.at(-1)}`;
// Cada cara: su ánimo, su nombre, cuándo la pone la app (05-hoja-de-expresiones.svg) y qué cambia en el dibujo.
const CARAS = [
  ['atento', 'Atento', 'Esperando: mira a la persona.', ['Es la pose principal: ojos abiertos,', 'orejas arriba y cola suelta.']],
  ['contento', 'Contento', 'Algo salió bien.', ['Ojos cerrados en un arco, cabeza algo ladeada', 'y cola en alto, con la punta curvada.']],
  ['pensando', 'Pensando', 'Mientras carga o calcula.', ['Los ojos se corren hacia arriba y a un lado:', 'mira lejos de quien lo ve. La cola, quieta.']],
  ['preocupado', 'Preocupado, sin asustar', 'Un aviso. Nunca miedo ni culpa.', ['Las orejas giran hacia afuera, el párpado', 'baja por fuera y la cola queda en el suelo.']],
  ['dormido', 'Dormido', 'Sin internet: la venta igual se guarda.', ['Echado sobre la panza, con la cabeza en las', 'manos, los ojos cerrados y la cola suelta.']],
  ['celebrando', 'Celebrando', 'Un hito que pasa pocas veces.', ['Erguido sobre las patas de atrás, con el cuerpo', 'derecho y las dos manos en alto.']],
];
// Cada ampliación: su título, su nota y lo que muestra. Con dos vistas, van lado a lado, para comparar.
const DE_CERCA = [
  ['Contento: los ojos', 'La línea está grabada en la cara, no puesta encima', [['contento', '50 60 104 80']]],
  ['Contento: la cola', 'Nace en el suelo, detrás del anca, y se afina hasta la punta', [['contento', '112 140 143 110']]],
  ['Pensando: la mirada', 'A la izquierda, atento. A la derecha, pensando: los ojos se corren', [['atento', '42 22 116 180'], ['pensando', '42 22 116 180']]],
  ['Preocupado: las orejas y los párpados', 'A la izquierda, atento. A la derecha, preocupado', [['atento', '42 22 116 180'], ['preocupado', '39 22 116 180']]],
  ['Preocupado: la cola', 'En el suelo, suelta, con la punta apenas levantada', [['preocupado', '104 140 143 110']]],
  ['Dormido: la cabeza sobre las manos', 'La línea del ojo se arquea hacia abajo; la cabeza echa su sombra', [['dormido', '-8 136 152 117']]],
  ['Dormido: el lomo, el muslo y la cola', 'El hombro, la cadera, el pie que asoma y la cola, a un lado', [['dormido', '92 136 152 117']]],
  ['Celebrando: el brazo y la mano', 'Sale del hombro, dobla en el codo y la mano se abre', [['celebrando', '4 38 150 115']]],
  ['Celebrando: el cuerpo y los pies', 'Más alto que ancho, con el peso entre los dos pies', [['celebrando', '19 96 202 155']]],
];
const DE_VERDAD = [
  ['Atento', 'Orejas al frente y ojos abiertos. Los ojos más grandes que de costumbre ya son miedo.'],
  ['Contento', 'Orejas arriba y al frente, ojos entrecerrados o cerrados y cola en alto, con la punta curvada.'],
  ['Preocupado', 'Las orejas giran hacia afuera. Aplastadas o hacia atrás ya es miedo, y eso no se dibuja.'],
  ['Pensando', 'Mira a un lado, con las orejas al frente y la cola quieta. Una cola que se sacude es fastidio.'],
  ['Dormido', 'Suelto, con las patas y la cola sin apretar. Hecho una bolita apretada se lee como enfermo.'],
  ['Celebrando', 'Se yergue sobre las patas de atrás y alcanza con las manos. Nunca arquea el lomo.'],
];
const hojaDeCaras = () => {
  const W = 1440, alto = LIENZO[1] / LIENZO[0], enFila = 3, paso = 460, filas = Math.ceil(CARAS.length / enFila);
  const lugar = (i) => [40 + (i % enFila) * paso, Math.floor(i / enFila)];
  let d = texto(60, 70, 'Las caras del gato del ícono', { tam: 36, peso: 700 });
  d += texto(60, 102, 'Propuesta para calcar y corregir (C25). Cambian los ojos, la cola, cuánto se ladea la cabeza, las orejas en preocupado y la pose en dormido y en celebrando.', { tam: 18, color: HOJA.texto2 });
  let y = 140;
  CARAS.forEach(([animo, nombre, cuando, cambia], i) => {
    const [x, fila] = lugar(i), arriba = y + fila * 580;
    d += `<rect x="${x}" y="${arriba}" width="440" height="560" rx="20" fill="${HOJA.superficie}"/>` + en(x + 28, arriba + 14, 1.6, gato(`g${i}`, { animo })) +
      texto(x + 24, arriba + 468, nombre, { peso: 700, tam: 22 }) + texto(x + 24, arriba + 492, cuando, { tam: 15, color: HOJA.texto2 }) +
      cambia.map((renglon, n) => texto(x + 24, arriba + 516 + n * 20, renglon, { tam: 15, color: HOJA.texto2 })).join('');
  });
  y += filas * 580 + 50;
  // En chico y en silueta: si la cara no se lee ahí, la luz no la salva.
  d += texto(60, y, 'En silueta y en chico', { tam: 26, peso: 700 });
  CARAS.forEach(([animo], i) => {
    const [x, fila] = lugar(i), abajo = y + 190 + fila * 210;
    d += en(x + 10, abajo - 143, 0.55, silueta(COBALTO, animo));
    [[120, 170], [60, 310], [40, 385]].forEach(([lado, dx], n) => {
      d += ventana(x + dx, abajo - lado * alto, lado, lado * alto, `0 0 ${LIENZO[0]} ${LIENZO[1]}`, gato(`ch${i}${n}`, { animo })) + texto(x + dx + lado / 2, abajo + 20, `${lado} px`, { ancla: 'middle', tam: 13, color: HOJA.texto2 });
    });
    d += texto(x + 76, abajo + 20, 'Silueta', { ancla: 'middle', tam: 13, color: HOJA.texto2 });
  });
  y += filas * 210 + 60;
  // Sobre el azul del ícono, donde más va a vivir.
  d += texto(60, y, 'Sobre el azul del ícono', { tam: 26, peso: 700 });
  d += `<defs><linearGradient id="azul" x1="${LUZ.x1}" y1="${LUZ.y1}" x2="${LUZ.x2}" y2="${LUZ.y2}">${icono.fondo.claro.map((c, i) => `<stop offset="${i}" stop-color="${c}"/>`).join('')}</linearGradient></defs>`;
  CARAS.forEach(([animo], i) => {
    const [x, fila] = lugar(i), arriba = y + 30 + fila * 320;
    d += `<rect x="${x}" y="${arriba}" width="440" height="300" rx="20" fill="url(#azul)"/>` + en(x + 100, arriba + 20, 1, gato(`az${i}`, { animo }));
  });
  y += 30 + filas * 320 + 50;
  // De cerca: lo nuevo de cada cara.
  d += texto(60, y, 'De cerca', { tam: 26, peso: 700 });
  DE_CERCA.forEach(([titulo, nota, vistas], i) => {
    const [x, fila] = lugar(i), arriba = y + 30 + fila * 420, h = 338, ancho = (440 - 4 * (vistas.length - 1)) / vistas.length;
    d += `<clipPath id="cerca${i}"><rect x="${x}" y="${arriba}" width="440" height="${h}" rx="20"/></clipPath><rect x="${x}" y="${arriba}" width="440" height="${h}" rx="20" fill="${BLANCO}"/>` +
      `<g clip-path="url(#cerca${i})">${vistas.map(([animo, caja], n) => `<rect x="${x + n * (ancho + 4)}" y="${arriba}" width="${ancho}" height="${h}" fill="${HOJA.superficie}"/>` + ventana(x + n * (ancho + 4), arriba, ancho, h, caja, gato(`c${i}${n}`, { animo }))).join('')}</g>` +
      texto(x + 4, arriba + 370, titulo, { peso: 700, tam: 18 }) + texto(x + 4, arriba + 392, nota, { tam: 14, color: HOJA.texto2 });
  });
  y += 30 + Math.ceil(DE_CERCA.length / enFila) * 420 + 40;
  // Lo que se estudió antes de dibujar. Lo largo y las fuentes están en LEEME.md.
  d += texto(60, y, 'Lo que hace un gato de verdad', { tam: 26, peso: 700 });
  DE_VERDAD.forEach(([titulo, nota], i) => {
    const x = 60 + (i % 2) * 690, yy = y + 46 + Math.floor(i / 2) * 76;
    d += texto(x, yy, titulo, { tam: 19, peso: 700 }) + texto(x, yy + 25, nota, { tam: 15, color: HOJA.texto2 });
  });
  y += 46 + Math.ceil(DE_VERDAD.length / 2) * 76 + 40;
  const H = y - 20;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><title>Las caras del gato del ícono: ${enLista(CARAS.map(([, nombre]) => nombre.toLowerCase().replace(',', '')))}</title><rect width="${W}" height="${H}" fill="${BLANCO}"/>${d}</svg>\n`;
};

// Una sombra que pide un difuminado, un recorte o una máscara que no existe sale sólida y nadie avisa: se comprueba
// antes de escribir.
const comprobada = (svg) => {
  const definidos = new Set([...svg.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]));
  for (const [, nombre] of svg.matchAll(/url\(#([^)]+)\)/g)) if (!definidos.has(nombre)) throw new Error(`La hoja usa «${nombre}» y no lo define`);
  return svg;
};

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  writeFileSync(new URL('./mascota.svg', import.meta.url), comprobada(hoja()));
  writeFileSync(new URL('./caras.svg', import.meta.url), comprobada(hojaDeCaras()));
}

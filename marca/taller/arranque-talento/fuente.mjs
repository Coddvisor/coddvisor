// La pantalla de arranque de Coddvisor Talento: el ícono de Talento (el gato con su maletín) y, debajo, el nombre
// entero en texto, «Coddvisor Talento».
// Uso, desde la raíz del repositorio: node marca/taller/arranque-talento/fuente.mjs
// Escribe la imagen quieta en claro y en oscuro (lo que el teléfono muestra mientras la app abre, y el primer cuadro
// de la animación), los colores de fondo y la vista previa de los movimientos. Los PNG salen de los SVG (LEEME).
// Sigue el sistema del arranque de la app del negocio: el mismo lienzo, la misma curva, la misma espera y la misma
// salida, para que las dos pantallas se sientan hechas por la misma mano.
import { readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CABEZA, CABEZA_CAJA, EN_CABEZA, LUZ, OJO, OJOS } from '../icono-app/fuente.mjs';
import { ASA, BLANCO, CAJA, CAJA_BORDES, CIERRE, COBALTO, EN_MALETIN, FILO, FONDO_ERP, MALETIN, TAPA } from '../icono-talento/fuente.mjs';

const leer = (ruta) => readFileSync(new URL(ruta, import.meta.url), 'utf8');
const erp = JSON.parse(leer('../icono-app/paleta.json'));
const p = JSON.parse(leer('./paleta.json'));
const css = leer('../../colores.css');
const desdeOscuro = css.indexOf('[data-tema="oscuro"] {');
const marca = (nombre, desde = 0) => {
  const m = css.slice(desde).match(new RegExp(`--${nombre}:\\s*(#[0-9A-Fa-f]{6})`));
  if (!m) throw new Error(`Falta --${nombre} en marca/colores.css`);
  return m[1];
};
const num = (n) => +n.toFixed(3);

// El fondo de la pantalla y el color del nombre, en cada modo. La baldosa del ícono va en claro también de noche,
// como en el arranque de la app del negocio: la del ícono oscuro se pierde sobre el fondo oscuro.
export const FONDO = { claro: marca('fondo'), oscuro: marca('fondo', desdeOscuro) };
const TINTA = { claro: marca('tinta'), oscuro: marca('tinta', desdeOscuro) };

// ---------- El dibujo ----------
// Lienzo de 1024. Android lo muestra a 288 dp, dentro de un círculo de dos tercios del ancho, y todo cabe en él.
// Por qué el nombre en texto y no la firma con la palabra «coddvisor»: a 288 dp, la palabra entra en el círculo solo
// si mide unos 13 dp de alto, y su mínimo es 24 px. Para eso la marca dice: el gato y el nombre entero en texto,
// «Coddvisor Talento» (marca/LEEME.md, regla 4). El gato va en el ícono.
export const LADO = 1024;
const DP = 288 / LADO;
const BALDOSA = 330;
const ENTRE = 52;
const NOMBRE = { texto: 'Coddvisor Talento', tam: 60, mayuscula: 0.7 };
const ANCHO_NOMBRE = p.nombre.ancho * NOMBRE.tam;
const ALTO_TODO = BALDOSA + ENTRE + NOMBRE.mayuscula * NOMBRE.tam;
const Y0 = (LADO - ALTO_TODO) / 2;
const BASE = Y0 + ALTO_TODO;
// Que el nombre entre en el círculo de Android, con sus esquinas de abajo, y que se lea (EX-17: nada menor de 13).
if (Math.hypot(ANCHO_NOMBRE / 2, BASE - LADO / 2) > LADO / 3) throw new Error('El nombre se sale del círculo de Android');
if (NOMBRE.tam * DP < 13) throw new Error('El nombre queda bajo 13 dp en el teléfono');

const nombre = (modo) => `<text id="nombre" x="${LADO / 2}" y="${num(BASE)}" text-anchor="middle" font-family="Space Grotesk" font-weight="500" font-size="${NOMBRE.tam}" letter-spacing="${num(-0.01 * NOMBRE.tam)}" fill="${TINTA[modo]}">${NOMBRE.texto}</text>`;

// Cada pieza que se mueve va en dos grupos: el de afuera la pone en su punto de giro, y el de adentro, con nombre,
// es el que se mueve. Rive pone el origen de cada grupo en el centro de su dibujo: donde el punto de giro es otro, el
// LEEME dice cómo moverlo en Rive.
const pivote = (id, [x, y], contenido) => `<g transform="translate(${num(x)} ${num(y)})"><g id="${id}"><g transform="translate(${num(-x)} ${num(-y)})">${contenido}</g></g></g>`;
// Los puntos, en el lienzo de 100 del ícono. Los del gato y el maletín son los que Rive les puso al importar el SVG
// (el centro de la caja de su dibujo), para que la vista previa gire igual que Rive.
const PUNTOS = {
  gato: [43.5, 45.26],
  maletin: [70.64, 75.54],
  asa: [68.9, 58.8], // arriba del asa: de ahí cuelga cuando se mece (camino C, solo en la vista previa)
  cierre: [71, 77.5], // el centro del cierre, en el dibujo del maletín
  aviso: [71, 76], // el aviso que asoma, en el dibujo del maletín (camino B)
};
// Los ojos, del ícono de la app: su lugar y su tamaño pasan por la misma escala que la cabeza.
const [cx, cy, k, ox, oy] = EN_CABEZA.match(/-?[\d.]+/g).map(Number);
const enCabeza = (x, y) => [cx + k * (x + ox), cy + k * (y + oy)];
PUNTOS.ojos = [cx, enCabeza(0, OJO.y)[1]];
const OJO_X = OJOS.map((x) => enCabeza(x, 0)[0] - cx);
// Los degradados, con sus puntos en el dibujo de cada pieza y la luz del ícono: Rive los importa así.
const degradado = (id, [x0, y0, x1, y1], tonos) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${num(x0 + LUZ.x1 * (x1 - x0))}" y1="${num(y0 + LUZ.y1 * (y1 - y0))}" x2="${num(x0 + LUZ.x2 * (x1 - x0))}" y2="${num(y0 + LUZ.y2 * (y1 - y0))}">${tonos.map((c, i) => `<stop offset="${num(i / (tonos.length - 1))}" stop-color="${c}"/>`).join('')}</linearGradient>`;

const iconoPorPiezas = (id, camino) => {
  const m = MALETIN('claro');
  const filo = FILO('claro');
  const ojos = OJO_X.map((x, i) => `<circle id="ojo-${i ? 'der' : 'izq'}" cx="${num(x)}" r="${num(k * OJO.r)}" fill="${COBALTO}"/>`).join('');
  const brillos = OJO_X.map((x, i) => `<circle id="brillo-${i ? 'der' : 'izq'}" cx="${num(x + k * OJO.luz.dx)}" cy="${num(k * OJO.luz.dy)}" r="${num(k * OJO.luz.r)}" fill="${BLANCO}"/>`).join('');
  const mirada = `<g transform="translate(${PUNTOS.ojos.join(' ')})"><g id="parpado-espera"><g id="parpado"><g id="mira">${ojos}<g id="brillos-mira">${brillos}</g></g></g></g></g>`;
  const gato = `<path id="cabeza" transform="${EN_CABEZA}" d="${CABEZA}" fill="url(#${id}luz-gato)"/>${mirada}`;
  // El aviso va detrás del maletín, escondido entero: en el primer cuadro no se ve.
  const aviso = camino === 'aviso'
    ? pivote('aviso', PUNTOS.aviso, `<rect x="59" y="69.5" width="24" height="19" rx="2" fill="${BLANCO}" stroke="${filo}" stroke-width="2.2"/><rect x="63" y="73.5" width="12" height="3.2" rx="1.6" fill="${marca('azul-real')}"/><rect x="63" y="79" width="16" height="3.2" rx="1.6" fill="${erp.boleta.renglon}"/>`)
    : '';
  const maletin = `<g transform="${EN_MALETIN}">${aviso}<path id="asa" d="${ASA}" fill="none" stroke="${filo}" stroke-width="4.6" stroke-linecap="round"/>` +
    `<path id="filo" d="${CAJA}" fill="none" stroke="${filo}" stroke-width="6" stroke-linejoin="round"/><path id="caja" d="${CAJA}" fill="url(#${id}luz-maletin)"/>` +
    `<path id="tapa" d="${TAPA}" stroke="${filo}" stroke-width="2.4"/>${pivote('cierre', PUNTOS.cierre, `<rect ${CIERRE} rx="1.8" fill="${m.cierre}" stroke="${filo}" stroke-width="2"/>`)}</g>`;
  const giro = camino === 'camino' ? PUNTOS.asa : PUNTOS.maletin;
  // Sin recorte: Rive no importa máscaras, y en «Listo para salir» nada sale de la baldosa. El maletín que se mece
  // del camino C sí sale un poco: ese lleva recorte, porque solo vive en la vista previa.
  const dentro = `<rect id="baldosa" width="100" height="100" rx="22.4" fill="url(#${id}luz-fondo)"/>${pivote('gato', PUNTOS.gato, gato)}${pivote('maletin', giro, maletin)}`;
  const recorte = camino === 'camino';
  return `<defs>${degradado(`${id}luz-fondo`, [0, 0, 100, 100], FONDO_ERP.claro)}${degradado(`${id}luz-gato`, CABEZA_CAJA, erp.gato.claro)}${degradado(`${id}luz-maletin`, CAJA_BORDES, m.cuerpo)}` +
    `${recorte ? `<clipPath id="${id}recorte"><rect width="100" height="100" rx="22.4"/></clipPath>` : ''}</defs>` +
    (recorte ? `<g clip-path="url(#${id}recorte)">${dentro}</g>` : dentro);
};

export const arranque = (modo, camino = ELEGIDO, id = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${LADO} ${LADO}" width="${LADO}" height="${LADO}"><title>Pantalla de arranque de Coddvisor Talento, ${modo}</title>` +
  `<style>@font-face { font-family: "Space Grotesk"; font-weight: 300 700; src: url("../../fuentes/space-grotesk-latin.woff2") format("woff2"); }</style>` +
  `<g id="todo"><g id="icono" transform="translate(${num((LADO - BALDOSA) / 2)} ${num(Y0)}) scale(${num(BALDOSA / 100)})">${iconoPorPiezas(id, camino)}</g>${nombre(modo)}</g></svg>\n`;

// ---------- El movimiento ----------
// Tiempos en milisegundos; medidas en el lienzo de 100 del ícono (el aviso y el cierre, en el del maletín).
// Todo con la curva de la marca, --ease-ui. Ninguno pasa de un segundo, y todos terminan donde empezaron.
export const CURVA = [0.2, 0.8, 0.2, 1];
const ESPERA = { duracion: 3200, repite: true, claves: { 'parpado-espera': { encoge: [[0, 1], [2400, 1], [2480, 0.1], [2600, 1], [3200, 1]] } } };
const SALIDA = { duracion: 200, claves: { todo: { opacidad: [[0, 1], [200, 0]] } } };
const parpadeo = (desde) => ({ encoge: [[0, 1], [desde, 1], [desde + 80, 0.1], [desde + 200, 1]] });

export const CAMINOS = {
  listo: {
    letra: 'A', nombre: 'Listo para salir',
    dice: 'El gato mira su maletín, lo levanta, el cierre hace clic y vuelve a mirarla.',
    entrada: {
      duracion: 1000,
      claves: {
        gato: { gira: [[0, 0], [120, 0], [340, 2], [620, 2], [800, 0]] },
        mira: { mueve: [[0, 0, 0], [120, 0, 0], [340, 2.2, 1.8], [620, 2.2, 1.8], [800, 0, 0]] },
        'brillos-mira': { mueve: [[0, 0, 0], [120, 0, 0], [340, 0.6, 0.5], [620, 0.6, 0.5], [800, 0, 0]] },
        // Toma impulso (baja un poco), sube, y al bajar se pasa apenas y se acomoda.
        // A 288 dp, una unidad del ícono es casi 1 dp: el impulso y el rebote miden 1,8 y 1 para que se vean.
        maletin: { mueve: [[0, 0, 0], [220, 0, 0], [300, 0, 1.8], [470, -0.5, -4], [560, -0.5, -4], [700, 0, 1], [800, 0, 0]], gira: [[0, 0], [220, 0], [300, 0], [470, -3], [560, -3], [720, 1.5], [800, 0]] },
        cierre: { escala: [[0, 1], [560, 1], [610, 0.7], [700, 1]] },
        parpado: parpadeo(800),
      },
    },
  },
  aviso: {
    letra: 'B', nombre: 'El aviso',
    dice: 'Del maletín asoma un aviso de trabajo. El gato lo mira, el aviso vuelve a entrar y el gato parpadea.',
    entrada: {
      duracion: 1000,
      claves: {
        aviso: { mueve: [[0, 0, 0], [150, 0, 0], [420, 0, -15], [620, 0, -15], [820, 0, 0]] },
        maletin: { mueve: [[0, 0, 0], [150, 0, 0], [260, 0, 0.7], [420, 0, 0], [820, 0, 0]] },
        gato: { gira: [[0, 0], [200, 0], [420, 1.5], [620, 1.5], [800, 0]] },
        mira: { mueve: [[0, 0, 0], [200, 0, 0], [420, 2.4, -0.2], [620, 2.4, -0.2], [800, 0, 0]] },
        'brillos-mira': { mueve: [[0, 0, 0], [200, 0, 0], [420, 0.6, 0], [620, 0.6, 0], [800, 0, 0]] },
        parpado: parpadeo(800),
      },
    },
  },
  camino: {
    letra: 'C', nombre: 'En camino',
    dice: 'El gato da dos pasos con su maletín: la cabeza sube y baja, y el maletín se mece desde el asa.',
    entrada: {
      duracion: 1000,
      claves: {
        // Se mece como un péndulo que se calma: cada vaivén, más corto.
        maletin: { gira: [[0, 0], [120, 0], [300, 6], [480, -4], [640, 2], [780, -0.8], [880, 0]] },
        gato: { mueve: [[0, 0, 0], [120, 0, 0], [260, 0, 1.2], [400, 0, 0], [540, 0, 1.2], [680, 0, 0]] },
        parpado: parpadeo(800),
      },
    },
  },
};
export const ELEGIDO = 'listo';

// ---------- El movimiento como dato ----------
// Lo que la app lee para animar el arranque con Reanimated, sin escribir ningún valor a mano: el mismo movimiento que
// la vista previa y que el archivo de Rive. Tiempos en milisegundos; medidas en el lienzo de 100 del ícono, salvo el
// cierre, que va en el dibujo del maletín. «encoge» es la escala vertical; «escala», la de los dos ejes.
export const movimiento = () => ({
  descripcion: 'El movimiento del arranque de Coddvisor Talento, «Listo para salir». Sale de fuente.mjs; no se edita a mano.',
  curva: CURVA,
  lienzo: { lado: LADO, icono: { x: (LADO - BALDOSA) / 2, y: num(Y0), lado: BALDOSA, unidades: 100 }, nombre: { base: num(BASE), tam: NOMBRE.tam } },
  puntosDeGiro: Object.fromEntries(Object.entries(PUNTOS).filter(([k]) => ['gato', 'maletin', 'ojos'].includes(k)).map(([k, v]) => [k, v.map(num)])),
  etapas: { entrada: CAMINOS[ELEGIDO].entrada, espera: ESPERA, salida: SALIDA },
  reglas: {
    salidaAparte: 'La salida corre aparte de la entrada y la espera: si la app está lista antes, el gesto sigue mientras todo se desvanece.',
    reducirMovimiento: 'Con «reducir movimiento» no se anima nada: queda la imagen quieta y la salida se desvanece.',
  },
});

// ---------- La vista previa ----------
// La misma imagen, movida con CSS según cada camino. Sirve para elegir y revisar los tiempos antes de Rive. No es la app.
const curva = `cubic-bezier(${CURVA.join(', ')})`;
const fotograma = (props, t) => {
  const en = (lista) => lista?.find(([ms]) => ms === t)?.slice(1);
  const [mueve, gira, encoge, escala, opacidad] = ['mueve', 'gira', 'encoge', 'escala', 'opacidad'].map((k) => en(props[k]));
  const partes = [mueve && `translate(${mueve[0]}px, ${mueve[1]}px)`, gira && `rotate(${gira[0]}deg)`, encoge && `scale(1, ${encoge[0]})`, escala && `scale(${escala[0]})`].filter(Boolean);
  return [partes.length ? `transform: ${partes.join(' ')};` : '', opacidad ? `opacity: ${opacidad[0]};` : ''].join(' ');
};
const reglas = (camino) => {
  const etapas = { entrada: CAMINOS[camino].entrada, espera: ESPERA, salida: SALIDA };
  return Object.entries(etapas).map(([etapa, { duracion, repite, claves }]) => Object.entries(claves).map(([pieza, props]) => {
    const tiempos = [...new Set(Object.values(props).flatMap((l) => l.map(([ms]) => ms)))].sort((a, b) => a - b);
    const cuadros = tiempos.map((t) => `${num((t / duracion) * 100)}% { ${fotograma(props, t)} animation-timing-function: ${curva}; }`).join(' ');
    const nombre = `${camino}-${etapa}-${pieza}`;
    const antes = etapa === 'espera' ? CAMINOS[camino].entrada.duracion : 0;
    const quien = etapa === 'salida' ? `.lista[data-camino="${camino}"] .${pieza}` : `.anima[data-camino="${camino}"] .${pieza}`;
    return `@keyframes ${nombre} { ${cuadros} }\n${quien} { animation: ${nombre} calc(var(--lento) * ${duracion}ms) calc(var(--lento) * ${antes}ms) ${repite ? 'infinite' : '1 both'}; }`;
  }).join('\n')).join('\n');
};
// En la página van seis dibujos: los nombres pasan a clases y los ids de los degradados llevan prefijo.
const enPagina = (modo, camino) => arranque(modo, camino, `${camino}-${modo}-`).replace(/<title>.*?<\/title>/, '').replace(/<style>.*?<\/style>/, '').replace(/ id="(?![a-z]+-(claro|oscuro)-)/g, ' class="');

export const vistaPrevia = () => `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Arranque de Coddvisor Talento: vista previa</title>
<!-- Sale de fuente.mjs. No es la app: sirve para elegir el movimiento y revisar sus tiempos antes de armarlo en Rive.\n     Lleva la letra Space Grotesk dentro (marca/fuentes/, licencia OFL), para verse igual abierta desde cualquier carpeta. -->
<style>
  @font-face { font-family: "Space Grotesk"; font-weight: 300 700; src: url("data:font/woff2;base64,${readFileSync(new URL('../../fuentes/space-grotesk-latin.woff2', import.meta.url)).toString('base64')}") format("woff2"); }
  :root { --lento: 1; }
  body { margin: 0; padding: 28px 32px; font-family: "Space Grotesk", system-ui, sans-serif; background: ${p.vista.mesa}; color: ${COBALTO}; }
  h1 { font-size: 24px; font-weight: 500; margin: 0; }
  p { margin: 6px 0 14px; max-width: 70ch; }
  .controles { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
  button { font: inherit; padding: 8px 14px; border-radius: 10px; border: 1px solid ${marca('borde-control')}; background: ${BLANCO}; color: ${COBALTO}; cursor: pointer; }
  .telefonos { display: flex; gap: 28px; margin-top: 22px; flex-wrap: wrap; }
  figure { margin: 0; width: 300px; }
  .telefono { width: 300px; height: 650px; border-radius: 46px; display: grid; place-items: center; box-shadow: 0 0 0 8px ${p.vista.marco}; }
  .telefono svg { width: 300px; height: 300px; }
  figcaption { margin-top: 18px; font-size: 15px; }
  figcaption b { font-weight: 500; display: block; font-size: 17px; }
  svg * { transform-box: view-box; }
  .pantalla { border-radius: 46px; width: 100%; height: 100%; display: grid; place-items: center; }
  .pantalla.claro { background: ${FONDO.claro}; } .pantalla.oscuro { background: ${FONDO.oscuro}; }
  .oscuro .pantalla.claro, .claro-solo .pantalla.oscuro { display: none; }
${Object.keys(CAMINOS).map(reglas).join('\n')}
  /* Con «reducir movimiento» queda la imagen quieta, y la salida igual se desvanece. */
  @media (prefers-reduced-motion: reduce) { .anima *:not(.todo) { animation: none !important; } }
</style></head><body>
<h1>La pantalla de arranque de Coddvisor Talento: tres movimientos</h1>
<p>Los tres empiezan en la imagen quieta que muestra el teléfono mientras la app abre, duran un segundo y terminan donde empezaron. Si la app tarda, el gato espera y parpadea. Cuando está lista, todo se desvanece en 200 ms.</p>
<div class="controles"><button id="repetir">Repetir</button><button id="lista">La app está lista</button><button id="modo">Ver de noche</button><label><input type="checkbox" id="lento"> Cuatro veces más lento</label></div>
<div class="telefonos claro-solo" id="telefonos">
${Object.entries(CAMINOS).map(([c, { letra, nombre, dice }]) => `<figure><div class="telefono anima" data-camino="${c}"><div class="pantalla claro">${enPagina('claro', c)}</div><div class="pantalla oscuro">${enPagina('oscuro', c)}</div></div><figcaption><b>${letra}. ${nombre}</b>${dice}</figcaption></figure>`).join('\n')}
</div>
<script>
  const tels = [...document.querySelectorAll('.telefono')];
  const caja = document.getElementById('telefonos');
  const repetir = () => tels.forEach((t) => { t.classList.remove('anima', 'lista'); void t.offsetWidth; t.classList.add('anima'); });
  document.getElementById('repetir').onclick = repetir;
  document.getElementById('lista').onclick = () => tels.forEach((t) => t.classList.add('lista'));
  document.getElementById('modo').onclick = (e) => { const noche = caja.classList.toggle('oscuro'); caja.classList.toggle('claro-solo', !noche); e.target.textContent = noche ? 'Ver de día' : 'Ver de noche'; repetir(); };
  document.getElementById('lento').onchange = (e) => { document.documentElement.style.setProperty('--lento', e.target.checked ? 4 : 1); repetir(); };
</script></body></html>
`;

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const guardar = (nombre, texto) => writeFileSync(new URL(`./${nombre}`, import.meta.url), texto);
  guardar('vista-previa.html', vistaPrevia());
  for (const modo of ['claro', 'oscuro']) guardar(`arranque-${modo}.svg`, arranque(modo));
  guardar('movimiento.json', `${JSON.stringify(movimiento(), null, 2)}\n`);
  guardar('fondos.json', `${JSON.stringify({ descripcion: 'El color de fondo de la pantalla de arranque de Talento, en cada modo. Sale de marca/colores.css.', ...FONDO }, null, 2)}\n`);
}

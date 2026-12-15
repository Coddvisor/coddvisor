// La pantalla de arranque de Coddvisor Talento: el ícono de Talento (el gato con su maletín) y, debajo, la firma
// del producto: «coddvisor», una línea fina y «Talento» (marca/LEEME.md, regla 4).
// Uso, desde la raíz del repositorio: node marca/taller/arranque-talento/fuente.mjs
// Escribe la imagen quieta en claro y en oscuro (lo que el teléfono muestra mientras la app abre, y el primer cuadro
// de la animación), los colores de fondo y la vista previa de los movimientos. Los PNG salen de los SVG (LEEME).
// Sigue el sistema del arranque de la app del negocio: el mismo lienzo, la misma curva, la misma espera y la misma
// salida, para que las dos pantallas se sientan hechas por la misma mano.
import { readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CABEZA, EN_CABEZA } from '../icono-app/fuente.mjs';
import { ASA, BLANCO, CAJA, CIERRE, COBALTO, EN_MALETIN, FILO, FONDO_ERP, MALETIN, TAPA } from '../icono-talento/fuente.mjs';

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
const num = (n) => +n.toFixed(2);

// El fondo de la pantalla y la firma, en cada modo. La baldosa del ícono va en claro también de noche, como en el
// arranque de la app del negocio: la del ícono oscuro se pierde sobre el fondo oscuro.
export const FONDO = { claro: marca('fondo'), oscuro: marca('fondo', desdeOscuro) };
const FIRMA = {
  claro: { nombre: marca('tinta'), linea: marca('borde-fuerte'), palabra: 'coddvisor-palabra.svg' },
  oscuro: { nombre: marca('tinta', desdeOscuro), linea: marca('texto-3', desdeOscuro), palabra: 'coddvisor-palabra-fondo-oscuro.svg' },
};

// ---------- El dibujo ----------
// Lienzo de 1024. Desde Android 12, el teléfono muestra la imagen dentro de un círculo de dos tercios del ancho: la
// baldosa y la firma caben en él.
export const LADO = 1024;
const BALDOSA = 330;
const ENTRE = 46;
// La firma, con las medidas de la guía de marca («La firma de un producto»), en altos del logotipo (67).
const ALTO = 48;
const F = (u) => (ALTO * u) / 67;
const PALABRA = { ancho: (375.61 * ALTO) / 67, alto: ALTO };
const LINEA = { antes: F(22), despues: F(25), arriba: F(8), alto: F(56), grueso: 3 };
const NOMBRE = { tam: F(57), sube: F(3), ancho: p.firma.anchoTalento * F(57) };
const ANCHO_FIRMA = PALABRA.ancho + LINEA.antes + LINEA.grueso + LINEA.despues + NOMBRE.ancho;

// La palabra oficial, sin tocar su dibujo: solo se ubica y se escala (marca/LEEME.md, reglas 2 y 3).
const palabra = (modo, x, y) => {
  const s = leer(`../../logo/${FIRMA[modo].palabra}`);
  const ancho = Number(s.match(/viewBox="[^"]*?\s([\d.]+)\s[\d.]+"/)[1]);
  const cuerpo = s.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/<title>.*?<\/title>/, '');
  return `<g id="palabra" transform="translate(${num(x)} ${num(y)}) scale(${num(PALABRA.ancho / ancho)})">${cuerpo}</g>`;
};
const firma = (modo, y) => {
  const x = (LADO - ANCHO_FIRMA) / 2;
  const xLinea = x + PALABRA.ancho + LINEA.antes;
  const xNombre = xLinea + LINEA.grueso + LINEA.despues;
  // La línea de base del nombre es la de la palabra: el pie de sus letras redondas, a 64 de 67.
  const base = y + F(64) - NOMBRE.sube;
  return `<g id="firma">${palabra(modo, x, y)}<rect id="linea" x="${num(xLinea)}" y="${num(y + LINEA.arriba)}" width="${LINEA.grueso}" height="${num(LINEA.alto)}" fill="${FIRMA[modo].linea}"/>` +
    `<text id="talento" x="${num(xNombre)}" y="${num(base)}" font-family="Space Grotesk" font-weight="500" font-size="${num(NOMBRE.tam)}" letter-spacing="${num(-0.01 * NOMBRE.tam)}" fill="${FIRMA[modo].nombre}">Talento</text></g>`;
};

// Cada pieza que se mueve va en dos grupos: el de afuera la pone en su punto de giro, y el de adentro, con nombre,
// es el que se mueve. Rive pone el origen de cada grupo en el centro de su dibujo: donde el punto de giro es otro, el
// LEEME dice cómo moverlo en Rive.
const pivote = (id, [x, y], contenido) => `<g transform="translate(${num(x)} ${num(y)})"><g id="${id}"><g transform="translate(${num(-x)} ${num(-y)})">${contenido}</g></g></g>`;
// Los puntos, en el lienzo de 100 del ícono.
const PUNTOS = {
  gato: [43.5, 46.2], // el centro de la cabeza
  ojos: [43.5, 47.95], // entre los dos ojos
  maletin: [71.1, 76.3], // el centro del dibujo del maletín, con su asa: donde Rive pone su origen
  asa: [68.9, 58.8], // arriba del asa: de ahí cuelga cuando se mece
  cierre: [71, 77.5], // el centro del cierre, en el dibujo del maletín
  aviso: [71, 76], // el aviso que asoma, en el dibujo del maletín
};
// Los degradados, con sus puntos en el dibujo de cada pieza (de arriba a la izquierda hacia abajo a la derecha, como
// la luz del ícono): Rive los importa así, sin depender del tamaño de la caja.
const degradado = (id, [x1, y1, x2, y2], tonos) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${tonos.map((c, i) => `<stop offset="${num(i / (tonos.length - 1))}" stop-color="${c}"/>`).join('')}</linearGradient>`;
const OJO_X = 0.98 * 13.8;
const OJO_R = 0.98 * 9;

const iconoPorPiezas = (id, camino) => {
  const m = MALETIN('claro');
  const filo = FILO('claro');
  const ojos = [-OJO_X, OJO_X].map((x, i) => `<circle id="ojo-${i ? 'der' : 'izq'}" cx="${num(x)}" r="${num(OJO_R)}" fill="${COBALTO}"/>`).join('');
  const brillos = [-OJO_X, OJO_X].map((x, i) => `<circle id="brillo-${i ? 'der' : 'izq'}" cx="${num(x + 0.98 * 2.88)}" cy="${num(-0.98 * 3.06)}" r="${num(0.98 * 2.3)}" fill="${BLANCO}"/>`).join('');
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
  return `<defs>${degradado(`${id}luz-fondo`, [15, 0, 80, 100], FONDO_ERP.claro)}${degradado(`${id}luz-gato`, [25.5, 19.9, 71, 84.5], erp.gato.claro)}${degradado(`${id}luz-maletin`, [57.7, 68, 82.4, 90], m.cuerpo)}` +
    `${recorte ? `<clipPath id="${id}recorte"><rect width="100" height="100" rx="22.4"/></clipPath>` : ''}</defs>` +
    (recorte ? `<g clip-path="url(#${id}recorte)">${dentro}</g>` : dentro);
};

export const arranque = (modo, camino = ELEGIDO, id = '') => {
  const alto = BALDOSA + ENTRE + ALTO;
  const y0 = (LADO - alto) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${LADO} ${LADO}" width="${LADO}" height="${LADO}"><title>Pantalla de arranque de Coddvisor Talento, ${modo}</title>` +
    `<style>@font-face { font-family: "Space Grotesk"; font-weight: 300 700; src: url("../../fuentes/space-grotesk-latin.woff2") format("woff2"); }</style>` +
    `<g id="todo"><g id="icono" transform="translate(${num((LADO - BALDOSA) / 2)} ${num(y0)}) scale(${num(BALDOSA / 100)})">${iconoPorPiezas(id, camino)}</g>${firma(modo, y0 + BALDOSA + ENTRE)}</g></svg>\n`;
};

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
        maletin: { mueve: [[0, 0, 0], [220, 0, 0], [300, 0, 0.8], [470, -0.5, -4], [560, -0.5, -4], [700, 0, 0.5], [800, 0, 0]], gira: [[0, 0], [220, 0], [300, 0], [470, -3], [560, -3], [720, 0.6], [800, 0]] },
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
  button { font: inherit; padding: 8px 14px; border-radius: 10px; border: 1px solid ${p.vista.borde}; background: ${BLANCO}; color: ${COBALTO}; cursor: pointer; }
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
  @media (prefers-reduced-motion: reduce) { .anima * { animation: none !important; } }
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
  guardar('fondos.json', `${JSON.stringify({ descripcion: 'El color de fondo de la pantalla de arranque de Talento, en cada modo. Sale de marca/colores.css.', ...FONDO }, null, 2)}\n`);
}

// Las imágenes PNG del logo: las de marca/logo/png/, las fotos de perfil, las vistas previas de enlace, los
// respaldos de la pestaña, la hoja de logos y los íconos de las apps. Salen de los SVG de marca/logo/, así que
// primero se corren fuente.mjs y, si cambiaron, las fuentes de los íconos (icono-app/ e icono-talento/).
// Uso, desde la raíz del repositorio: node marca/taller/logo/imagenes.mjs
// Necesita Chrome: lo busca donde lo instala macOS, o en la variable CHROME.
// Cada imagen conserva el tamaño y el lugar que tenía; solo cambia la cabeza del gato. La hoja de logos se arma
// de nuevo, con las mismas versiones.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CABEZA_PLANA, CAJA, PESTANA, iconoConLuz } from './fuente.mjs';

const LOGO = fileURLToPath(new URL('../../logo/', import.meta.url));
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const css = readFileSync(new URL('../../colores.css', import.meta.url), 'utf8');
const marca = (nombre) => {
  const m = css.match(new RegExp(`--${nombre}:\\s*(#[0-9A-Fa-f]{6})`));
  if (!m) throw new Error(`Falta --${nombre} en marca/colores.css`);
  return m[1];
};
const COBALTO = marca('cobalto'), AMBAR = marca('ambar'), BLANCO = marca('blanco'), CLARO = marca('fondo');
const HOJA = { texto2: marca('texto-2'), borde: marca('borde') };

// Un SVG de marca/logo/, listo para ponerlo dentro de otra imagen.
const archivo = (nombre) => {
  const texto = readFileSync(join(LOGO, nombre), 'utf8');
  const [, ancho, alto] = texto.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
  return { ancho: +ancho, alto: +alto, cuerpo: texto.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/<title>.*?<\/title>/, '') };
};
const poner = (a, x, y, ancho) => `<svg x="${x}" y="${y}" width="${ancho}" height="${ancho * a.alto / a.ancho}" viewBox="0 0 ${a.ancho} ${a.alto}">${a.cuerpo}</svg>`;
const centrado = (a, W, H, ancho) => poner(a, (W - ancho) / 2, (H - ancho * a.alto / a.ancho) / 2, ancho);
// El gato solo y plano, de un color, con el ancho que se pida y su centro en (cx, cy).
const [X0, Y0, X1, Y1] = CAJA;
const gato = (color, cx, cy, ancho) => {
  const k = ancho / (X1 - X0);
  return `<path fill="${color}" fill-rule="evenodd" transform="translate(${cx - k * (X0 + X1) / 2} ${cy - k * (Y0 + Y1) / 2}) scale(${k})" d="${CABEZA_PLANA}"/>`;
};
const lienzo = (W, H, fondo, dentro) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${fondo ? `<rect width="${W}" height="${H}" fill="${fondo}"/>` : ''}${dentro}</svg>`;

const temporal = mkdtempSync(join(tmpdir(), 'logo-'));
let cuenta = 0;
// Saca la foto de un SVG a su tamaño exacto. Sin fondo, queda transparente.
const foto = (destino, W, H, svg) => {
  const origen = join(temporal, `${cuenta++}.svg`);
  writeFileSync(origen, svg);
  // Con su propio perfil, para no chocar con otro Chrome que esté abierto en la computadora.
  const opciones = ['--headless=new', `--user-data-dir=${join(temporal, 'perfil')}`, '--hide-scrollbars', '--default-background-color=00000000', `--window-size=${W},${H}`, '--force-device-scale-factor=1', `--screenshot=${join(LOGO, destino)}`, `file://${origen}`];
  // Chrome a veces se cierra con error sin motivo: se intenta hasta tres veces antes de detenerse.
  for (let intento = 1; ; intento++) {
    try { execFileSync(CHROME, opciones, { stdio: 'ignore' }); return; } catch (error) { if (intento === 3) throw new Error(`No se pudo sacar ${destino}: ${error.message}`); }
  }
};

// 0. Los íconos de las apps (marca/logo/app/), a 1024: los tres del iPhone y las dos capas de Android que llevan
// luz. La de un solo color es una tinta plana y no cambia: su PNG se deja como está.
for (const app of ['coddvisor-app', 'coddvisor-talento-app']) {
  for (const pieza of ['iphone-claro', 'iphone-oscuro', 'iphone-tenido', 'android-delante', 'android-fondo']) {
    foto(`app/${app}-${pieza}.png`, 1024, 1024, lienzo(1024, 1024, '', poner(archivo(`app/${app}-${pieza}.svg`), 0, 0, 1024)));
  }
}

// 1. Los PNG de marca/logo/png/: cada SVG, a su tamaño de siempre y sin fondo.
const COLORES = ['', '-fondo-oscuro', '-negativo', '-un-color'];
const desde = (nombre, W) => { const a = archivo(`${nombre}.svg`); foto(`png/${nombre}.png`, W, Math.round(W * a.alto / a.ancho), lienzo(W, Math.round(W * a.alto / a.ancho), '', poner(a, 0, 0, W))); };
desde('coddvisor-icono', 1024);
for (const c of COLORES.slice(0, 3)) desde(`coddvisor-isotipo${c}`, 1024);
for (const c of COLORES) { desde(`coddvisor-logotipo-horizontal${c}`, 2000); desde(`coddvisor-logotipo-vertical${c}`, 1500); }

// 2. El logotipo sobre un color, con su margen de siempre.
const sobre = (destino, W, H, fondo, nombre, margen) => { const a = archivo(`${nombre}.svg`); foto(destino, W, H, lienzo(W, H, fondo, centrado(a, W, H, W - 2 * margen))); };
sobre('png/coddvisor-logotipo-horizontal-sobre-ambar.png', 1840, 481, AMBAR, 'coddvisor-logotipo-horizontal-un-color', 120);
sobre('png/coddvisor-logotipo-horizontal-sobre-cobalto.png', 1840, 481, COBALTO, 'coddvisor-logotipo-horizontal-fondo-oscuro', 120);
sobre('png/coddvisor-logotipo-vertical-sobre-cobalto.png', 2010, 1229, COBALTO, 'coddvisor-logotipo-vertical-fondo-oscuro', 205);

// 3. El gato solo, para foto de perfil y para portada: plano, en sus cuatro parejas de color.
const PAREJAS = [['ambar-sobre-cobalto', AMBAR, COBALTO], ['blanco-sobre-cobalto', BLANCO, COBALTO], ['cobalto-sobre-ambar', COBALTO, AMBAR], ['cobalto-sobre-claro', COBALTO, CLARO]];
for (const [nombre, tinta, fondo] of PAREJAS) {
  foto(`whatsapp/coddvisor-gato-horizontal-${nombre}.png`, 2400, 1260, lienzo(2400, 1260, fondo, gato(tinta, 1200, 630, 461)));
  foto(`whatsapp/coddvisor-gato-perfil-${nombre}.png`, 2048, 2048, lienzo(2048, 2048, fondo, gato(tinta, 1024, 1024, 1064)));
}

// 4. Las vistas previas al compartir un enlace.
sobre('redes/coddvisor-vista-previa-enlace.png', 1200, 630, COBALTO, 'coddvisor-logotipo-horizontal-fondo-oscuro', 228.15);
foto('redes/coddvisor-vista-previa-enlace-gato.png', 1200, 630, lienzo(1200, 630, COBALTO, gato(AMBAR, 600, 315, 232)));

// 5. La pestaña, de respaldo para los navegadores que no leen el SVG, y el ícono de inicio del iPhone: la cara con
// luz, a todo el cuadrado, porque el teléfono le pone las esquinas.
const pestana = (color) => lienzo(32, 32, '', `<path fill="${color}" fill-rule="evenodd" transform="scale(2)" d="${PESTANA}"/>`);
foto('favicon-32-claro.png', 32, 32, pestana(COBALTO));
foto('favicon-32-oscuro.png', 32, 32, pestana(AMBAR));
foto('favicon-180.png', 180, 180, lienzo(180, 180, '', `<svg width="180" height="180" viewBox="0 0 100 100">${iconoConLuz('f')}</svg>`));

// 6. La hoja de logos: cada versión sobre el fondo para el que fue hecha.
const LETRA = 'Geist, system-ui, sans-serif', MONO = 'Space Mono, ui-monospace, Menlo, monospace';
const texto = (x, y, t, { tam = 16, peso = 400, color = COBALTO, letra = LETRA } = {}) => `<text x="${x}" y="${y}" font-family="${letra}" font-size="${tam}" font-weight="${peso}" fill="${color}">${t}</text>`;
const FONDOS = { '-fondo-oscuro': COBALTO, '-negativo': COBALTO, '-un-color': CLARO, '': CLARO };
const FILAS = [
  ['Logotipo horizontal', 'coddvisor-logotipo-horizontal', COLORES, 300],
  ['Logotipo vertical', 'coddvisor-logotipo-vertical', COLORES, 208],
  ['Solo la palabra', 'coddvisor-palabra', COLORES, 320],
  ['Solo el gato', 'coddvisor-isotipo', COLORES.slice(0, 3), 68],
  ['Ícono', 'coddvisor-icono', [''], 64],
];
const hoja = () => {
  const W = 1600, ANCHO = 366, ALTO = 194, PASO = 384;
  let d = texto(40, 68, 'Coddvisor: logos y versiones', { tam: 30, peso: 700 }) + texto(40, 98, 'Cada versión, sobre el fondo para el que fue hecha. Los nombres son los de los archivos, en SVG y en PNG.', { tam: 15, color: HOJA.texto2 });
  let y = 150;
  for (const [titulo, base, colores, ancho] of FILAS) {
    d += texto(40, y, titulo, { tam: 17, peso: 700 });
    colores.forEach((c, i) => {
      const x = 40 + i * PASO, a = archivo(`${base}${c}.svg`), fondo = FONDOS[c];
      d += `<rect x="${x}" y="${y + 16}" width="${ANCHO}" height="${ALTO}" rx="10" fill="${fondo}" stroke="${HOJA.borde}"/>` +
        poner(a, x + (ANCHO - ancho) / 2, y + 16 + (ALTO - ancho * a.alto / a.ancho) / 2, ancho) +
        texto(x, y + 16 + ALTO + 18, `${base}${c}`, { tam: 12, color: HOJA.texto2, letra: MONO });
    });
    y += 281;
  }
  return lienzo(W, y - 20, BLANCO, d);
};
const laHoja = hoja();
foto('hoja-de-logos.png', 1600, +laHoja.match(/height="(\d+)"/)[1], laHoja);

rmSync(temporal, { recursive: true, force: true });

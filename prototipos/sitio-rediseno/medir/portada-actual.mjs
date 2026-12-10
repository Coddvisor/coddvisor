// Mide la portada del sitio de hoy con medidor.js y la compara con la columna
// «Hoy» de la tabla de prototipos/sitio-rediseno/especificacion.md.
//
// Uso, desde la raíz del repositorio, con la copia del sitio ya armada:
//   npm run traer-sitio                 (dentro de sistema/; deja la copia en web/)
//   cd web && npm ci && npm run build   (arma web/dist)
//   node prototipos/sitio-rediseno/medir/portada-actual.mjs [carpeta-armada]
//
// No arma el sitio por su cuenta: armarlo baja paquetes y tarda. Si la carpeta
// no está, lo dice y se detiene. Solo lee: no toca el sitio.
//
// Mide a 375 y a 1080 px de ancho (celular y computadora). Los números de la
// especificación salieron de otras mediciones, hechas con otros scripts y fuera
// del repositorio; si aquí salen distintos, lo que cuenta es la meta: esta
// herramienta mide igual la portada de hoy y la maqueta nueva.

import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { abrirChrome, servirCarpeta } from '../../../sistema/herramientas/navegador-de-prueba.mjs';

const RAIZ = fileURLToPath(new URL('../../../', import.meta.url));
const MEDIDOR = readFileSync(join(RAIZ, 'prototipos/sitio-rediseno/medir/medidor.js'), 'utf8');
const carpeta = resolve(process.argv[2] ?? join(process.env.CODDVISOR_SITIO ?? join(RAIZ, 'web'), 'dist'));

if (!existsSync(join(carpeta, 'index.html'))) {
  console.error(`No hay una portada armada en ${carpeta}.\nArme la copia del sitio (cd web && npm ci && npm run build) o diga dónde está: node medir/portada-actual.mjs <carpeta>.`);
  process.exit(1);
}

// Lo que dice la especificación que mide la portada de hoy, para ver qué tan cerca queda este medidor.
const ESPECIFICACION = {
  'tamaños de letra distintos': 37,
  'piezas con sombra en reposo': 25,
  'espacios distintos': 40,
  'esquinas distintas': 15,
  'duraciones distintas': 23,
  'anchos donde cambia el diseño': 20,
  'alto en pantallas (celular)': 14.1,
};

const servidor = await servirCarpeta(carpeta);
const filas = [];
try {
  for (const [ancho, alto] of [
    [375, 812],
    [1080, 800],
  ]) {
    const pagina = await abrirChrome({ ancho, alto });
    try {
      await pagina.ir(`${servidor.origen}/`);
      await new Promise((r) => setTimeout(r, 1500));
      const m = await pagina.evaluar((fuente) => (0, eval)(fuente), MEDIDOR);
      filas.push({ ancho, m });
    } finally {
      await pagina.cerrar();
    }
  }
} finally {
  await servidor.cerrar();
}

const celular = filas[0].m;
const hoy = {
  'tamaños de letra distintos': celular.tamanosDeLetra.distintos,
  'piezas con sombra en reposo': celular.sombras.piezas,
  'espacios distintos': celular.espacios.distintos,
  'esquinas distintas': celular.esquinas.distintas,
  'duraciones distintas': celular.duraciones.distintas,
  'anchos donde cambia el diseño': celular.anchosDeCorte.distintos,
  'alto en pantallas (celular)': celular.pagina.altoEnPantallas,
};

console.log(`Portada de hoy (${carpeta}), a 375 px\n`);
console.log('| Qué | Mide este medidor | La especificación dice |');
console.log('|---|---|---|');
for (const [que, valor] of Object.entries(hoy)) console.log(`| ${que} | ${valor} | ${ESPECIFICACION[que]} |`);
console.log(`\nTextos de menos de 13 px: ${celular.tamanosDeLetra.menoresDe13}`);
console.log(`Espacios fuera de la escala: ${celular.espacios.fueraDeLaEscala.join(', ') || 'ninguno'}`);
console.log(`Bucles que corren a la vez a la vista (máximo): ${celular.animaciones.infinitasEnVistaMax}`);
console.log(`Bucles distintos que corren sin verse: ${celular.animaciones.infinitasFueraDeVista}`);
console.log(`Animaciones de sombra, desenfoque o fondo: ${celular.animaciones.deSombraDesenfoqueFondo}`);
console.log(`Objetivos de menos de 24 px: ${celular.objetivos.menosDe24}`);
console.log(`Botones ámbar a la vez (máximo): ${celular.botonesAmbarMax}`);
for (const { ancho, m } of filas) {
  console.log(`\nA ${ancho} px: ${m.tamanosDeLetra.distintos} tamaños de letra, ${m.sombras.piezas} sombras, ${m.animaciones.infinitasEnVistaMax} bucles a la vez, ${m.botonesAmbarMax} botones ámbar.`);
  for (const aviso of m.avisos) console.log(`Aviso: ${aviso}`);
}

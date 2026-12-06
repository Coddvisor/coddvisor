// Busca valores fijos en el código del sistema.
// Uso: npm run verificar:valores-fijos

import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

import { EXTENSIONES, IGNORADOS, MARCA_DE_EXCEPCION, reglas } from './valores-fijos.reglas.mjs';

const RAIZ = fileURLToPath(new URL('../', import.meta.url));

// Una declaración partida en varias líneas termina en la línea que trae «;», una llave o una comilla doble.
const CIERRA_DECLARACION = /[;{}"]/;
// Una línea de comentario no abre una declaración, aunque nombre una transición o una animación.
const ES_COMENTARIO = /^\s*(\/\/|\/\*|\*)/;
// Una línea que empieza con otra propiedad («escala: 'linear',») ya no es parte de la declaración:
// en un objeto de programa partido en varias líneas, cada propiedad va en la suya.
const EMPIEZA_OTRA = /^\s*['"]?[\w$-]+['"]?\s*:(?!:)/;
// Cuántas líneas se unen como mucho, para que un archivo sin cierres no se revise sin fin.
export const LINEAS_POR_DECLARACION = 40;

// Revisa el texto de un archivo. `ruta` va relativa a sistema/ y con barras «/».
export function revisarTexto(ruta, contenido) {
  if (IGNORADOS.some((patron) => patron.test(ruta))) return [];
  const hallazgos = [];
  const lineas = contenido.split('\n');
  const coincide = (regla, texto) => regla.patrones.some((patron) => patron.test(texto));
  for (const regla of reglas) {
    if (regla.exentos?.some((patron) => patron.test(ruta))) continue;
    const atrapadas = new Set();
    lineas.forEach((linea, indice) => {
      if (!MARCA_DE_EXCEPCION.test(linea) && coincide(regla, linea)) atrapadas.add(indice);
    });
    // Si la regla lo pide, une la línea que abre una declaración sin cerrarla con las que siguen,
    // hasta la que la cierra. El aviso va en la primera línea con la que el texto unido coincide.
    if (regla.abreDeclaracion) {
      for (let indice = 0; indice < lineas.length; indice += 1) {
        const linea = lineas[indice];
        if (atrapadas.has(indice) || MARCA_DE_EXCEPCION.test(linea) || ES_COMENTARIO.test(linea) || !regla.abreDeclaracion.test(linea)) continue;
        // Las líneas que siguen, hasta la que cierra la declaración, la que empieza otra propiedad o el tope.
        const resto = [];
        for (let siguiente = indice + 1; siguiente < lineas.length && resto.length < LINEAS_POR_DECLARACION; siguiente += 1) {
          if (EMPIEZA_OTRA.test(lineas[siguiente])) break;
          resto.push(lineas[siguiente]);
          if (CIERRA_DECLARACION.test(lineas[siguiente])) break;
        }
        // Una línea con la marca de excepción no cuenta, para que no tape las líneas que la siguen.
        const revisables = resto.map((l) => (MARCA_DE_EXCEPCION.test(l) ? '' : l));
        // Se revisa la declaración unida una vez; solo si coincide se busca en qué línea.
        if (coincide(regla, [linea, ...revisables].join(' '))) {
          const donde = revisables.findIndex((_, cuantas) => coincide(regla, [linea, ...revisables.slice(0, cuantas + 1)].join(' ')));
          const siguiente = indice + 1 + donde;
          if (!MARCA_DE_EXCEPCION.test(lineas[siguiente])) atrapadas.add(siguiente);
        }
        // Las líneas unidas ya se revisaron como parte de esta declaración. La que la cierra
        // puede abrir otra después del «;», así que se vuelve a mirar.
        const cerro = resto.length > 0 && CIERRA_DECLARACION.test(resto.at(-1));
        indice += cerro ? resto.length - 1 : resto.length;
      }
    }
    for (const indice of [...atrapadas].sort((a, b) => a - b)) {
      const linea = lineas[indice];
      hallazgos.push({ id: regla.id, titulo: regla.titulo, donde: regla.donde, ruta, linea: indice + 1, texto: linea.trim() });
    }
  }
  return hallazgos;
}

async function* archivos(carpeta) {
  for (const entrada of await readdir(carpeta, { withFileTypes: true })) {
    if (entrada.name.startsWith('.') || entrada.name === 'node_modules') continue;
    const completa = path.join(carpeta, entrada.name);
    if (entrada.isDirectory()) yield* archivos(completa);
    else if (EXTENSIONES.includes(entrada.name.split('.').pop())) yield completa;
  }
}

export async function revisarCarpeta(raiz = RAIZ) {
  const hallazgos = [];
  let revisados = 0;
  for await (const archivo of archivos(raiz)) {
    const ruta = path.relative(raiz, archivo).split(path.sep).join('/');
    hallazgos.push(...revisarTexto(ruta, await readFile(archivo, 'utf8')));
    revisados += 1;
  }
  return { hallazgos, revisados };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { hallazgos, revisados } = await revisarCarpeta();
  if (hallazgos.length === 0) {
    console.log(`Valores fijos: ${revisados} archivos revisados, ninguno encontrado.\n`);
  } else {
    for (const h of hallazgos) {
      console.error(`✘ ${h.id}  ${h.titulo}\n      ${h.ruta}:${h.linea}\n        ${h.texto}\n        Debe vivir en: ${h.donde}`);
    }
    console.error(`\n${hallazgos.length} valor${hallazgos.length === 1 ? '' : 'es'} fijo${hallazgos.length === 1 ? '' : 's'}. Las reglas están en arquitectura/bases/03-nada-fijo-en-el-codigo.md.\n`);
    process.exit(1);
  }
}

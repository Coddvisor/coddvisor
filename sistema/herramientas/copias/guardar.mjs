// Guarda una copia ya cifrada en el repositorio privado de las copias y destruye
// las que pasaron su plazo. La corre el flujo «Copias de respaldo» después de
// copiar.mjs, con un token que solo puede escribir en ese repositorio.
//
// Uso: node herramientas/copias/guardar.mjs --carpeta <carpeta>
//
// El orden protege lo que ya está guardado (Vogels: se diseña como si lo de
// afuera fallara ahora mismo):
//   0. Comprueba que el repositorio sea privado. Si no, no sube nada.
//   1. Sube la copia como una publicación («release») del repositorio privado,
//      con sus notas: las dos huellas y cuántas filas trae.
//   2. La vuelve a bajar y compara la huella. Si GitHub no la tiene entera,
//      borra esa publicación, se detiene aquí y no destruye nada más.
//   3. Solo entonces destruye las copias de esa base que pasaron el plazo, nunca
//      las más nuevas (configuracion.mjs, LIMITES).
// Si GitHub no responde en cualquier paso, la corrida falla en rojo y las copias
// que ya estaban siguen ahí: lo peor que pasa es que esa semana no quede copia
// nueva, y la de la semana que viene la reemplaza.

import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LIMITES, VARIABLES } from './configuracion.mjs';
import { cualesSeDestruyen, notasDeLaCopia, textoPublico } from './copia.mjs';
import { huella } from './copiar.mjs';

// El que habla con GitHub de verdad: la herramienta gh, que trae el runner. El
// token viaja en GH_TOKEN, nunca en la línea de órdenes.
export function crearGh(token, heredado = process.env) {
  const entorno = { ...heredado, GH_TOKEN: token, GH_PROMPT_DISABLED: '1', NO_COLOR: '1' };
  delete entorno[VARIABLES.token];
  delete entorno.GITHUB_TOKEN;
  return (argumentos) => {
    const r = spawnSync('gh', argumentos, { env: entorno, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
    if (r.error) throw r.error;
    if (r.status !== 0) {
      const detalle = textoPublico(r.stderr || r.stdout, LIMITES.lineasDeErrorEnElRegistro);
      throw new Error(`gh ${argumentos[0]} ${argumentos[1] ?? ''} terminó con el código ${String(r.status)}.${detalle ? `\n${detalle}` : ''}`);
    }
    return r.stdout;
  };
}

// `gh` es la función que corre «gh <argumentos>» y devuelve lo que escribe;
// `huellaDe` calcula la huella de un archivo bajado. Las pruebas pasan las suyas.
export function guardar({ carpeta, repositorio, ahora = new Date(), gh, huellaDe = huella, carpetaTemporal }) {
  const resumen = JSON.parse(readFileSync(join(carpeta, 'resumen.json'), 'utf8'));
  const archivo = join(carpeta, resumen.archivo);
  const notas = join(carpeta, 'notas.md');
  writeFileSync(notas, notasDeLaCopia(resumen), { mode: 0o600 });

  // 0. Que el repositorio sea privado. Una copia cifrada no se publica nunca: si
  // alguien lo volvió público, o la variable apunta a otro, no se sube nada.
  const { visibility, nameWithOwner } = JSON.parse(gh(['repo', 'view', repositorio, '--json', 'visibility,nameWithOwner']));
  if (visibility !== 'PRIVATE') {
    throw new Error(`${nameWithOwner ?? repositorio} no es privado (es ${String(visibility).toLowerCase()}). Las copias se guardan solo en un repositorio privado: no se sube nada.`);
  }

  // 1. Subir.
  gh([
    'release', 'create', resumen.etiqueta, archivo,
    '--repo', repositorio,
    '--title', `${resumen.proyecto}, ${resumen.creada.slice(0, 10)}`,
    '--notes-file', notas,
  ]);

  // 2. Bajar otra vez y comparar. Si no coincide, o no se puede bajar, esa
  // publicación se borra: sus notas dicen que la copia está entera, y entre las
  // más nuevas sería la que se baja en la prueba de cada trimestre.
  const bajada = carpetaTemporal ?? mkdtempSync(join(tmpdir(), 'copia-bajada-'));
  try {
    gh(['release', 'download', resumen.etiqueta, '--repo', repositorio, '--pattern', resumen.archivo, '--dir', bajada]);
    if (huellaDe(join(bajada, resumen.archivo)) !== resumen.huellaCifrada) {
      throw new Error(`La copia ${resumen.etiqueta} no quedó entera en ${repositorio}: la huella de lo bajado no es la de lo subido. No se destruye ninguna copia vieja.`);
    }
  } catch (error) {
    try {
      gh(['release', 'delete', resumen.etiqueta, '--repo', repositorio, '--cleanup-tag', '--yes']);
    } catch {
      throw new Error(`${error.message}\nTampoco se pudo borrar esa publicación: bórrela a mano en ${repositorio} → Releases (${resumen.etiqueta}).`);
    }
    throw error;
  } finally {
    if (!carpetaTemporal) rmSync(bajada, { recursive: true, force: true });
  }
  console.log(`✔ Guardada en ${repositorio} como ${resumen.etiqueta}, y comprobada: lo bajado es idéntico.`);

  // 3. Destruir las que pasaron su plazo.
  const lista = JSON.parse(gh(['release', 'list', '--repo', repositorio, '--limit', '1000', '--json', 'tagName,createdAt']));
  const copias = lista.map((r) => ({ etiqueta: r.tagName, creada: r.createdAt }));
  if (!copias.some((c) => c.etiqueta === resumen.etiqueta)) {
    throw new Error(`La lista de ${repositorio} no trae la copia que se acaba de guardar: no se destruye ninguna.`);
  }
  const destruir = cualesSeDestruyen(copias, resumen.base, ahora, LIMITES).filter((e) => e !== resumen.etiqueta);
  for (const etiqueta of destruir) {
    gh(['release', 'delete', etiqueta, '--repo', repositorio, '--cleanup-tag', '--yes']);
  }
  console.log(destruir.length === 0
    ? `Ninguna copia de ${resumen.base} pasó los ${LIMITES.diasQueSeGuarda} días.`
    : `Se destruyeron ${destruir.length} copia${destruir.length === 1 ? '' : 's'} de ${resumen.base} de más de ${LIMITES.diasQueSeGuarda} días: ${destruir.join(', ')}.`);
  return { resumen, destruidas: destruir };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const argumentos = process.argv.slice(2);
    const i = argumentos.indexOf('--carpeta');
    if (i < 0 || !argumentos[i + 1]) throw new Error('Diga en qué carpeta está la copia: --carpeta <carpeta>.');
    const repositorio = process.env[VARIABLES.repositorio];
    const token = process.env[VARIABLES.token];
    if (!repositorio || !/^[A-Za-z0-9-]+\/[A-Za-z0-9._-]+$/.test(repositorio)) {
      throw new Error(`${VARIABLES.repositorio} tiene que ser dueño/nombre del repositorio privado (por ejemplo, Coddvisor/coddvisor-copias).`);
    }
    if (!token) throw new Error(`Falta ${VARIABLES.token}.`);
    guardar({ carpeta: resolve(argumentos[i + 1]), repositorio, gh: crearGh(token) });
  } catch (error) {
    console.error(`\n✘ ${error.message}\n`);
    process.exit(1);
  }
}

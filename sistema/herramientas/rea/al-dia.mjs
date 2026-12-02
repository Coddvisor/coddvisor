// Pone REA al día: la versión de .mcp.json y la lista de .claude/hooks/rea.json.
//
// Uso a mano, dentro de sistema/:
//   npm run rea:al-dia                  la más nueva publicada hace al menos los días de
//                                       min-release-age (sistema/.npmrc), si es más nueva que la fijada
//   npm run rea:al-dia -- 7.1.0         una versión dada (también la misma, para rehacer la lista)
// Deja los dos archivos cambiados y escribe qué cambió. Después va en una
// solicitud, como todo cambio de .claude/.
//
// El flujo semanal (.github/workflows/rea-al-dia.yml) lo corre por partes, para
// que REA nunca corra con permiso de escribir:
//   revisar                             imprime version=, actual= y hay_nueva= (para GITHUB_OUTPUT)
//   lista <versión>                     arranca esa versión y escribe su lista en una línea de JSON
//   aplicar <archivo> --cuerpo <md>     revisa esa lista, cambia los dos archivos y escribe el texto de la solicitud

import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

import {
  PAQUETE, aplicar, compararVersiones, cuerpoDeLaSolicitud, diasDeEspera, esVersionFija, herramientasDestructivas,
  pedirHerramientas, ultimaConEspera, validarListaNueva, versionFijada,
} from './rea.mjs';

const npmView = (...campos) => JSON.parse(execFileSync('npm', ['view', ...campos, '--json'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], shell: process.platform === 'win32' }));

// La más nueva que ya cumplió la espera de sistema/.npmrc. Si ninguna la
// cumple todavía, la fijada: no hay nada que proponer.
function ultimaQueEsperó(actual) {
  return ultimaConEspera(npmView(PAQUETE, 'time'), new Date(), diasDeEspera()) ?? actual;
}

async function lista(version) {
  if (!esVersionFija(version)) throw new Error(`«${version}» no es una versión fija (X.Y.Z)`);
  const node = npmView(`${PAQUETE}@${version}`, 'engines.node');
  console.error(`Arrancando ${PAQUETE}@${version} para leer su lista de herramientas (la primera vez baja unos 200 MB)...`);
  const datos = { version, node, preguntan: herramientasDestructivas(await pedirHerramientas(version)) };
  const errores = validarListaNueva(datos);
  if (errores.length) throw new Error(`la lista de ${version} no sirve: ${errores.join('; ')}`);
  return datos;
}

function contar(cambio) {
  const partes = [`REA ${cambio.anterior} → ${cambio.nueva}.`];
  partes.push(cambio.agregadas.length ? `Nuevas que la pared pregunta: ${cambio.agregadas.join(', ')}.` : 'Ninguna destructiva nueva.');
  if (cambio.quitadas.length) partes.push(`Dejan de preguntarse: ${cambio.quitadas.join(', ')}.`);
  partes.push(`Pide Node ${cambio.node}.`);
  return partes.join(' ');
}

const [orden, ...resto] = process.argv.slice(2);
try {
  if (orden === 'revisar') {
    const actual = versionFijada().version;
    const ultima = ultimaQueEsperó(actual);
    const hayNueva = compararVersiones(ultima, actual) > 0;
    console.error(hayNueva ? `Hay una versión nueva de REA, publicada hace al menos ${diasDeEspera()} días: ${ultima} (fijada: ${actual}).` : `REA está al día: ${actual}, o lo más nuevo todavía no cumple ${diasDeEspera()} días.`);
    console.log(`version=${hayNueva ? ultima : actual}\nactual=${actual}\nhay_nueva=${hayNueva}`);
  } else if (orden === 'lista') {
    console.log(JSON.stringify(await lista(resto[0])));
  } else if (orden === 'aplicar') {
    const [archivo, marca, cuerpo] = resto;
    if (!archivo || marca !== '--cuerpo' || !cuerpo) throw new Error('uso: aplicar <archivo.json> --cuerpo <archivo.md>');
    const datos = JSON.parse(readFileSync(archivo, 'utf8'));
    const cambio = aplicar(datos);
    writeFileSync(cuerpo, cuerpoDeLaSolicitud(cambio, datos.preguntan.length, diasDeEspera()));
    console.error(contar(cambio));
  } else if (orden === undefined || esVersionFija(orden)) {
    const actual = versionFijada().version;
    const version = orden ?? ultimaQueEsperó(actual);
    if (orden === undefined && compararVersiones(version, actual) <= 0) {
      console.log(`REA está al día: ${actual}, o lo más nuevo todavía no cumple ${diasDeEspera()} días. No cambió nada.`);
    } else {
      const datos = await lista(version);
      console.log(contar(aplicar(datos)));
      console.log('Cambiaron .mcp.json y .claude/hooks/rea.json: van en una solicitud.');
    }
  } else {
    throw new Error(`no conozco «${orden}». Uso: npm run rea:al-dia [-- <versión>]`);
  }
} catch (error) {
  console.error(`\n✘ ${error.message}\n`);
  process.exit(1);
}

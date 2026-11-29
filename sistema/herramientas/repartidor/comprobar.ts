// Comprueba, después de publicar, que el panel responde como el panel en la
// dirección con que se publicó el Worker, y, si se publicó con la comunidad,
// hace las comprobaciones del paso 8.6 de la guía y dice un veredicto. Lo corre
// el paso «Comprobar» del flujo «Desplegar el repartidor», sin ningún secreto:
// pide como cualquiera desde afuera. Lo que mira y cuánto espera está en
// despliegue.ts (COMPROBACION); qué hacer si falla, en LEEME.md, «Si el paso
// Comprobar termina en rojo» y paso 8.6.
//
// Uso (dentro de sistema/):
//   node herramientas/repartidor/comprobar.ts --config <wrangler.json>
//     Lo que corre el flujo después de publicar. Si el panel no responde, termina
//     en rojo. Lo de la comunidad nunca: su veredicto queda como nota o aviso en
//     el resumen de la corrida.
//   node herramientas/repartidor/comprobar.ts --comunidad https://comunidad.coddvisor.com
//     Solo la comunidad, sin publicar nada: las mismas comprobaciones, para
//     correrlas cuando se quiera (paso 8.6). No espera a ninguna publicación,
//     pero sí vuelve a pedir la página si no responde (hasta unos 200 segundos).
//     Solo lee. Termina con 1 si la comunidad no está lista.

import { readFile } from 'node:fs/promises';
import { anotacionDeGitHub, comprobarLaComunidad, comprobarLoPublicado, direccionDeLaComunidadParaComprobar } from './despliegue.ts';

const argumentos = process.argv.slice(2);
const opcion = (nombre: string): string | null => {
  const i = argumentos.indexOf(nombre);
  return i >= 0 ? argumentos[i + 1] ?? '' : null;
};
const TITULO = 'La comunidad';

try {
  const comunidad = opcion('--comunidad');
  if (comunidad !== null) {
    const { lista, veredicto } = await comprobarLaComunidad({ comunidad: direccionDeLaComunidadParaComprobar(comunidad) });
    console.log(`\n${lista ? '✔' : '✘'} ${veredicto}`);
    process.exitCode = lista ? 0 : 1;
  } else {
    const archivo = opcion('--config') ?? '';
    if (archivo === '') throw new Error('Falta --config <wrangler.json> (la configuración que se acaba de publicar), o --comunidad <origen> para comprobar solo la comunidad.');
    const configuracion: unknown = JSON.parse(await readFile(archivo, 'utf8'));
    const { comunidad: deLaComunidad } = await comprobarLoPublicado({ configuracion });
    console.log('Listo: el panel responde como el panel.');
    // El veredicto va al final, y GitHub lo muestra arriba, en el resumen de la corrida, sin hacerla fallar.
    if (deLaComunidad !== null) console.log(anotacionDeGitHub(deLaComunidad.lista ? 'notice' : 'warning', TITULO, deLaComunidad.veredicto));
  }
} catch (error) {
  console.error(`\n✘ ${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
}

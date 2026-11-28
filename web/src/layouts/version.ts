// La dirección de un archivo de public/ con su huella: /estilos.css?v=3f9a1c2b7e.
//
// Sin huella, el navegador o la red pueden seguir usando el estilos.css de ayer con el HTML de hoy,
// y la página se ve rota (le pasó al enlace del libro de reclamaciones del pie). La huella sale del
// contenido del archivo al armar el sitio: si el archivo cambia, cambia la dirección y todos bajan
// el nuevo; si no cambia, se sigue usando el guardado. Nadie tiene que acordarse de subir un número.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const huellas = new Map<string, string>();

/** Recibe una dirección de public/ como «/estilos.css» y la devuelve con «?v=» y su huella. */
export function conVersion(ruta: string): string {
  let huella = huellas.get(ruta);
  if (!huella) {
    // Astro arma el sitio desde web/, así que public/ está ahí.
    const contenido = readFileSync(join(process.cwd(), 'public', ruta));
    huella = createHash('sha256').update(contenido).digest('hex').slice(0, 10);
    huellas.set(ruta, huella);
  }
  return `${ruta}?v=${huella}`;
}

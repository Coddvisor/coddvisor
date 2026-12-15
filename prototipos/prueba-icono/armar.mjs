// Pone en index.html los datos de la ronda y los dos íconos, para que la página funcione sola en un teléfono.
// Uso, desde la raíz del repositorio: node prototipos/prueba-icono/armar.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const aqui = (ruta) => new URL(ruta, import.meta.url);
const ronda = JSON.parse(readFileSync(aqui('./ronda.json'), 'utf8'));
const imagen = ({ svg, recorte }) => {
  let texto = readFileSync(aqui(`../../${svg}`), 'utf8').trim();
  if (recorte) texto = texto.replace(/viewBox="[^"]*"/, `viewBox="${recorte}"`);
  return `data:image/svg+xml,${encodeURIComponent(texto)}`;
};
const datos = {
  numero: ronda.numero,
  prueba: ronda.prueba.nombre,
  comparado: ronda.comparado.nombre,
  metas: ronda.metas,
  antes: ronda.antes ?? null,
  img: { nuevo: imagen(ronda.prueba), hoy: imagen(ronda.comparado) },
};
const pagina = readFileSync(aqui('./index.html'), 'utf8');
const linea = /^const RONDA=.*$/m;
if (!linea.test(pagina)) throw new Error('index.html no tiene la línea «const RONDA=»');
writeFileSync(aqui('./index.html'), pagina.replace(linea, () => `const RONDA=${JSON.stringify(datos)};`));

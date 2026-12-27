// Vuelve a guardar pruebas/clases-congeladas.json con lo que arma hoy cada
// receta. Se corre a propósito, con «pnpm --filter @coddvisor/ui-recetas
// congelar», solo cuando una receta cambia de verdad: el archivo cambiado va en
// la solicitud, y quien revisa ve ahí qué clases entraron y cuáles salieron.
import { writeFile } from "node:fs/promises";
import * as recetas from "../publico.ts";
import { clasesQueArman, congelar } from "./clases-de-las-recetas.ts";

const congeladas = congelar(clasesQueArman(recetas));
await writeFile(
  new URL("./clases-congeladas.json", import.meta.url),
  `${JSON.stringify(congeladas, null, 2)}\n`,
);
console.log(
  `pruebas/clases-congeladas.json: ${Object.keys(congeladas.recetas).length} recetas y ${Object.keys(congeladas.clases).length} juegos de clases`,
);

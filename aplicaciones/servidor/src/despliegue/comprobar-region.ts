// Lo corre el flujo desplegar-talento-real.yml antes de guardar un secreto o
// publicar algo: se niega, con un error visible, si el proyecto de Supabase no
// está en la región de los datos (RNF-PRI-04). Lo que pasa se prueba en
// region.ts; aquí solo se lee el entorno y se sale con el código que toca.
import { comprobarLaRegion } from "./region.ts";

try {
  const region = await comprobarLaRegion({ entorno: process.env });
  console.log(`El proyecto de Supabase de Talento está en ${region}.`);
} catch (error) {
  console.error(`::error::${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}

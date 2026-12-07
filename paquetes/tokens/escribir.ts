// Escribe en generado/ lo que arma generar.ts. Se corre con
// «pnpm --filter @coddvisor/tokens generar» cada vez que cambia fuente/.
import { mkdir, writeFile } from "node:fs/promises";
import { generar } from "./generar.ts";

const destino = new URL("./generado/", import.meta.url);
await mkdir(destino, { recursive: true });
for (const [nombre, contenido] of await generar()) {
  await writeFile(new URL(nombre, destino), contenido);
  console.log(`generado/${nombre}`);
}

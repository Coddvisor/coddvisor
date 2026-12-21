// Sella las migraciones nuevas en migraciones.candado.json. Uso: pnpm candado
// (en la raíz). Solo agrega: si una migración ya sellada cambió, se detiene y
// lo dice. Una migración que todavía no está en main se corrige quitando su
// línea del candado y volviendo a sellar; una ya unida no se edita (BD-15).
import { writeFile } from "node:fs/promises";
import { migracionesDe } from "./bases.ts";
import { ARCHIVO_CANDADO, type Candado, leerJson, sellar, textoDelCandado } from "./candado.ts";

const antes = await leerJson<Candado>(ARCHIVO_CANDADO, {});
const { candado, cambiadas } = sellar(await migracionesDe("talento-comunidad"), antes);
if (cambiadas.length > 0) {
  console.error(
    `\nEstas migraciones ya estaban selladas y cambiaron:\n  ${cambiadas.join("\n  ")}`,
  );
  console.error(
    "\nUna migración aceptada no se edita: deshaga el cambio y escriba una migración nueva.\n",
  );
  process.exit(1);
}
await writeFile(ARCHIVO_CANDADO, textoDelCandado(candado));
const nuevas = Object.keys(candado).filter((n) => antes[n] === undefined);
console.log(
  nuevas.length > 0 ? `Selladas: ${nuevas.join(", ")}` : "No hay migraciones nuevas que sellar.",
);

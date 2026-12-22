// Sella las migraciones nuevas de cada base en su sello (BD-15; plan del paso
// 7, D2): migraciones.candado.json, el de la base pública, y
// migraciones-gestion.candado.json, el de la base del ERP. Uso: pnpm candado
// (en la raíz). Solo agrega: si una migración ya sellada cambió, se detiene, lo
// dice y no escribe ningún sello. Un cambio común queda en los dos, con la
// misma huella. Una migración que todavía no está en main se corrige quitando
// su línea de cada sello y volviendo a sellar; una ya unida no se edita.
import { writeFile } from "node:fs/promises";
import { archivoDe, BASES, migracionesDe, NOMBRES_DE_BASES } from "./bases.ts";
import { type Candado, leerCandado, sellar, textoDelCandado } from "./candado.ts";

const sellos: { archivo: string; antes: Candado; candado: Candado }[] = [];
const cambiadas = new Set<string>();
for (const base of NOMBRES_DE_BASES) {
  const antes = await leerCandado(base);
  const r = sellar(await migracionesDe(base), antes);
  for (const c of r.cambiadas) cambiadas.add(c);
  sellos.push({ archivo: BASES[base].sello, antes, candado: r.candado });
}
if (cambiadas.size > 0) {
  console.error(
    `\nEstas migraciones ya estaban selladas y cambiaron:\n  ${[...cambiadas].sort().join("\n  ")}`,
  );
  console.error(
    "\nUna migración aceptada no se edita: deshaga el cambio y escriba una migración nueva.\n",
  );
  process.exit(1);
}
for (const { archivo, antes, candado } of sellos) {
  await writeFile(archivoDe(archivo), textoDelCandado(candado));
  const nuevas = Object.keys(candado).filter((n) => antes[n] === undefined);
  console.log(
    nuevas.length > 0
      ? `${archivo}: selladas ${nuevas.join(", ")}`
      : `${archivo}: no hay migraciones nuevas que sellar.`,
  );
}

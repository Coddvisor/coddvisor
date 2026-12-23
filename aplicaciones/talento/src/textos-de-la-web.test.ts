// RF-TAL-27: la web de Talento no baja los textos de la caja del sistema (vite.config.ts), así que ninguna pantalla
// puede pedirlos. Que no bajan lo prueba peso.e2e.ts.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";

it("RF-TAL-27: ninguna pantalla de Talento pide un texto de la caja del sistema", () => {
  const carpeta = import.meta.dirname;
  const queLosPiden = readdirSync(carpeta, { recursive: true, encoding: "utf8" })
    .filter((f) => /\.tsx?$/u.test(f) && !/\.test\.tsx?$/u.test(f))
    .filter((f) => readFileSync(join(carpeta, f), "utf8").includes('"tesoreria.'));
  expect(queLosPiden).toEqual([]);
});

// Las pruebas del monorepo. Solo las de las carpetas nuevas: sistema/ tiene las
// suyas y corren con npm run verificar dentro de sistema/.
//
// Además del informe de siempre, herramientas/pruebas-corridas.ts deja en
// .resultados/ lo que corrió y cómo terminó: de ahí sale el informe por ola de
// los requerimientos (arquitectura/requerimientos/LEEME.md).
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["herramientas/**/*.test.ts"],
    // Varias lanzan otros programas (turbo, git, dependency-cruiser): tardan 1 a 3 s con la máquina
    // libre y hasta diez veces más con ella cargada, y con los 5 s de fábrica «verificar» fallaba sin que
    // nada estuviera roto. Un solo límite para toda la carpeta, no uno por archivo.
    testTimeout: 60_000,
    reporters: ["default", "./herramientas/pruebas-corridas.ts"],
  },
});

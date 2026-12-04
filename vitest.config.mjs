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
    reporters: ["default", "./herramientas/pruebas-corridas.ts"],
  },
});

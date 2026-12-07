// Las pruebas de los tokens. Además del informe de siempre, pruebas-corridas.ts
// deja en .resultados/paquetes-tokens.json lo que corrió y cómo terminó: de ahí
// sale el informe por ola de los requerimientos.
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["pruebas/**/*.test.ts"],
    reporters: ["default", "../../herramientas/pruebas-corridas.ts"],
  },
});

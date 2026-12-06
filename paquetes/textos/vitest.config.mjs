// Las pruebas del catálogo de textos. pruebas-corridas.ts deja en
// .resultados/paquetes-textos.json lo que corrió, para el informe por ola.
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["pruebas/**/*.test.ts"],
    reporters: ["default", "../../herramientas/pruebas-corridas.ts"],
  },
});

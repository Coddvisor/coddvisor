// Las pruebas de lo que las webs piden al servidor. pruebas-corridas.ts deja en
// .resultados/paquetes-cliente-web.json lo que corrió, para el informe por ola.
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["pruebas/**/*.test.ts"],
    reporters: ["default", "../../herramientas/pruebas-corridas.ts"],
  },
});

// Las pruebas de los componentes de la web: los dibujan como HTML y revisan lo
// que se anuncia. pruebas-corridas.ts deja en .resultados/paquetes-ui-web.json
// lo que corrió, para el informe por ola.
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["pruebas/**/*.test.tsx"],
    reporters: ["default", "../../herramientas/pruebas-corridas.ts"],
  },
});

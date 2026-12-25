// Las pruebas de la web que no necesitan el navegador. pruebas-corridas.ts deja
// en .resultados/aplicaciones-web.json lo que corrió, para el informe por ola.
// Las de punta a punta van aparte, con Playwright (pnpm e2e).
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["src/**/*.test.ts", "src/**/*.test.tsx", "pruebas/**/*.test.ts"],
    reporters: ["default", "../../herramientas/pruebas-corridas.ts"],
  },
});

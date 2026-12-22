// Las pruebas de la web de Talento que no necesitan el navegador (como el
// contador de visitas). pruebas-corridas.ts deja en
// .resultados/aplicaciones-talento.json lo que corrió, para el informe por ola.
// Las de punta a punta van aparte, con Playwright (pnpm e2e).
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["src/**/*.test.ts", "src/**/*.test.tsx"],
    reporters: ["default", "../../herramientas/pruebas-corridas.ts"],
  },
});

// Las pruebas de empleo. pruebas-corridas.ts deja en
// .resultados/modulos-empleo.json lo que corrió, para el informe por ola.
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["pruebas/**/*.test.ts"],
    reporters: ["default", "../../herramientas/pruebas-corridas.ts"],
    // Cada archivo levanta su PostgreSQL en PGlite con todas las migraciones.
    testTimeout: 30_000,
    hookTimeout: 30_000,
  },
});

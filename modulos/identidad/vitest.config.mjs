// Las pruebas de identidad. Además del informe de siempre, pruebas-corridas.ts
// deja en .resultados/modulos-identidad.json lo que corrió y cómo terminó: de
// ahí sale el informe por ola de los requerimientos.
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

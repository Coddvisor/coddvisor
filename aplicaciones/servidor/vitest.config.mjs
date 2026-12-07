// Las pruebas del servidor. pruebas-corridas.ts deja en
// .resultados/aplicaciones-servidor.json lo que corrió, para el informe por ola.
// La prueba de RNF-SEG-01 levanta PostgreSQL 17 en Docker (Testcontainers).
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["pruebas/**/*.test.ts"],
    reporters: ["default", "../../herramientas/pruebas-corridas.ts"],
    testTimeout: 60_000,
    hookTimeout: 180_000,
  },
});

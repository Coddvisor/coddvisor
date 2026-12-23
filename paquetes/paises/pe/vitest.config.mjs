// Las pruebas del paquete del Perú. pruebas-corridas.ts deja en
// .resultados/paquetes-paises-pe.json lo que corrió, para el informe por ola.
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["pruebas/**/*.test.ts"],
    reporters: ["default", "../../../herramientas/pruebas-corridas.ts"],
    // Las que siembran el país levantan su PostgreSQL en PGlite y aplican todas
    // las migraciones; con varias a la vez, 5 segundos no alcanzan (igual que en
    // paquetes/base).
    testTimeout: 30_000,
    hookTimeout: 30_000,
  },
});

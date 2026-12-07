// Las pruebas de la base. Además del informe de siempre, pruebas-corridas.ts
// deja en .resultados/paquetes-base.json lo que corrió y cómo terminó: de ahí
// sale el informe por ola de los requerimientos.
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["pruebas/**/*.test.ts"],
    reporters: ["default", "../../herramientas/pruebas-corridas.ts"],
    // Cada archivo levanta su PostgreSQL en PGlite y aplica todas las
    // migraciones; con varios a la vez, 5 segundos no alcanzan.
    testTimeout: 30_000,
    hookTimeout: 30_000,
  },
});

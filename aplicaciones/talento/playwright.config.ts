// La prueba de punta a punta de Coddvisor Talento: Chromium a 375 px, contra
// la web construida y el servidor de verdad sobre PGlite, con el Google falso
// (pruebas-e2e/servidor.ts). Una sola base, así que corre de a una prueba. «pnpm
// e2e» la corre en dos trozos a la vez, cada uno con su servidor y su base
// (herramientas/e2e-en-trozos.ts): un archivo no puede contar con lo que otro dejó.
// Lo que corrió lo deja herramientas/reporter-playwright.ts en .resultados/,
// para el informe por ola.
import { defineConfig, devices } from "@playwright/test";
import { puertoDeLaPrueba } from "../../herramientas/puerto-libre.ts";

// Antes de leer el origen: dos copias del repositorio no chocan en el mismo puerto.
puertoDeLaPrueba("TALENTO_E2E_PUERTO");
const { ORIGEN } = await import("./pruebas-e2e/personas.ts");

export default defineConfig({
  testDir: "pruebas-e2e",
  testMatch: "**/*.e2e.ts",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  forbidOnly: true,
  reporter: [["list"], ["../../herramientas/reporter-playwright.ts"]],
  use: {
    ...devices["Desktop Chrome"],
    baseURL: ORIGEN,
    viewport: { width: 375, height: 812 },
    locale: "es-PE",
    timezoneId: "America/Lima",
    trace: "retain-on-failure",
  },
  webServer: {
    command: "node pruebas-e2e/servidor.ts",
    url: `${ORIGEN}/api/salud`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});

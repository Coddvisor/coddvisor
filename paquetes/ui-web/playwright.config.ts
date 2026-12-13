// Las pruebas de los componentes de la web en un navegador de verdad: Chromium contra las historias de
// Storybook ya armadas (pruebas-navegador/servir.ts). Revisan lo que un HTML suelto no puede: el foco y
// el teclado, el tamaño pintado, «reducir movimiento», la pestaña oculta y axe con los colores ya
// pintados. Lo que corrió lo deja herramientas/reporter-playwright.ts en .resultados/, para el informe
// por ola.
import { defineConfig, devices } from "@playwright/test";
import { puertoDeLaPrueba } from "../../herramientas/puerto-libre.ts";

// Antes de leer el origen: dos copias del repositorio no chocan en el mismo puerto.
const puerto = puertoDeLaPrueba("UI_WEB_E2E_PUERTO");

export default defineConfig({
  testDir: "pruebas-navegador",
  testMatch: "**/*.e2e.ts",
  fullyParallel: true,
  retries: 0,
  forbidOnly: true,
  reporter: [["list"], ["../../herramientas/reporter-playwright.ts"]],
  use: {
    ...devices["Desktop Chrome"],
    baseURL: `http://localhost:${puerto}`,
    viewport: { width: 375, height: 812 },
    locale: "es-PE",
    timezoneId: "America/Lima",
    trace: "retain-on-failure",
  },
  webServer: {
    command: "pnpm construir-historias && node pruebas-navegador/servir.ts",
    url: `http://localhost:${puerto}/index.json`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});

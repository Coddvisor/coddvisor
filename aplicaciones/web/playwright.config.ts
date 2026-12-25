// La prueba de punta a punta de la web del sistema, contra la web construida y
// el servidor del sistema sobre PGlite, con el Google falso (ensayo/servidor.ts), en
// la computadora (1280 px) y en el navegador del celular (375 px). De fábrica
// corre en el Chromium de Playwright, el motor de Chrome y de Edge (RNF-POR-01).
// En el Chrome o el Edge de esta computadora, sin bajar nada:
//   WEB_E2E_NAVEGADOR=chrome pnpm --filter @coddvisor/web e2e    (o msedge) Lo que corrió lo deja
// herramientas/reporter-playwright.ts en .resultados/, para el informe por ola.
import { defineConfig, devices } from "@playwright/test";
import { puertoDeLaPrueba } from "../../herramientas/puerto-libre.ts";

// Dos copias del repositorio no chocan en el mismo puerto.
const PUERTO = puertoDeLaPrueba("WEB_E2E_PUERTO");
const NAVEGADOR = process.env.WEB_E2E_NAVEGADOR;
const ORIGEN = `http://localhost:${PUERTO}`;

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
    ...(NAVEGADOR ? { channel: NAVEGADOR } : {}),
    baseURL: ORIGEN,
    locale: "es-PE",
    timezoneId: "America/Lima",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "computadora", use: { viewport: { width: 1280, height: 800 } } },
    { name: "celular", use: { viewport: { width: 375, height: 812 } } },
  ],
  webServer: {
    command: "node pruebas-e2e/ensayo/servidor.ts",
    url: `${ORIGEN}/api/salud`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});

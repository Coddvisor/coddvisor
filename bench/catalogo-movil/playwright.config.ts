// Las pruebas del catálogo del teléfono en un navegador de verdad: Chromium
// contra las historias de Storybook ya construidas, como en paquetes/ui-web.
// Son dos proyectos, uno por cada escritura del tema: la resuelta (la que
// decidió el plan) y la encadenada (la que mide si Uniwind entiende
// «@theme inline reference» y las variables que leen otras variables).
import { execFileSync } from "node:child_process";
import { defineConfig, devices } from "@playwright/test";

// Un puerto libre, pedido en otro proceso porque esta configuración se lee sin
// await. Queda en la variable para que el servidor y los trabajadores usen el mismo.
function puertoDeLaPrueba(): number {
  const dado = Number(process.env.CATALOGO_MOVIL_PUERTO);
  if (Number.isInteger(dado) && dado > 0) return dado;
  const pedirUno =
    "const s=require('node:net').createServer();s.listen(0,'127.0.0.1',()=>{process.stdout.write(String(s.address().port));s.close()})";
  const puerto = Number(execFileSync(process.execPath, ["-e", pedirUno], { encoding: "utf8" }));
  process.env.CATALOGO_MOVIL_PUERTO = String(puerto);
  return puerto;
}

const origen = `http://127.0.0.1:${puertoDeLaPrueba()}/catalogo-movil`;

export default defineConfig({
  testDir: "pruebas-navegador",
  testMatch: "**/*.e2e.ts",
  fullyParallel: true,
  retries: 0,
  forbidOnly: true,
  // Más espera que la de fábrica (30 y 5 segundos): esta prueba se corre en la
  // computadora de quien la repite, que puede estar ocupada con otra cosa. Con
  // la máquina saturada, las pruebas se cortaban por tiempo, no por lo que miden.
  timeout: 180_000,
  expect: { timeout: 30_000 },
  reporter: [["list"], ["json", { outputFile: ".corridas/navegador.json" }]],
  use: {
    ...devices["Desktop Chrome"],
    viewport: { width: 375, height: 812 },
    locale: "es-PE",
    timezoneId: "America/Lima",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "resuelto", use: { baseURL: `${origen}/.storybook-construido/` } },
    { name: "encadenado", use: { baseURL: `${origen}/.storybook-construido-encadenado/` } },
  ],
  webServer: {
    // Una construcción después de la otra: Uniwind reescribe su hoja en cada una.
    command: "npm run construir && npm run construir:encadenado && node pruebas-navegador/servir.mjs",
    url: `${origen}/.storybook-construido-encadenado/index.json`,
    reuseExistingServer: false,
    timeout: 600_000,
  },
});

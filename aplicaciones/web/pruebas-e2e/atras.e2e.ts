// «Atrás» después de salir (RF-NEG-01), con la memoria del navegador prendida: Chrome guarda la página como
// estaba y la muestra tal cual. Playwright la apaga de fábrica, por eso esto va en su archivo.
//
// El Chromium sin ventana que trae Playwright no tiene esa memoria: esto corre en el Chrome o el Edge de la
// computadora (WEB_E2E_NAVEGADOR). En GitHub cuida lo mismo «al irse, la página se tapa», de entrar.e2e.ts.
import { expect, test } from "@playwright/test";
import { entrarComo } from "./ayudas.ts";
import { PERSONAS } from "./ensayo/personas.ts";

test.use({
  launchOptions: { ignoreDefaultArgs: ["--disable-back-forward-cache"] },
  trace: "off",
});

test.skip(
  !process.env.WEB_E2E_NAVEGADOR,
  "El Chromium de Playwright no guarda páginas: corra con WEB_E2E_NAVEGADOR=chrome",
);

test("RF-NEG-01: al volver con «atrás» a una página guardada, nada de la persona se ve, ni con la red lenta", async ({
  page,
  context,
}) => {
  // Cada página anota qué se ve apenas la muestran, antes de que alcance a cargar otra vez.
  const visto: string[] = [];
  page.on("console", (m) => {
    if (m.text().startsWith("VISTO ")) visto.push(m.text());
  });
  await page.addInitScript(() => {
    addEventListener("pageshow", (e) => {
      if (e.persisted)
        console.log(`VISTO ${location.pathname} ${document.title} ${document.body.textContent}`);
    });
  });
  await entrarComo(page, "rosa");
  await expect(page.getByRole("button", { name: "Salir" })).toBeVisible();
  await page.goto("/no-existe");
  await page.goto("/");
  await page.getByRole("button", { name: "Salir" }).click();
  await expect(page).toHaveURL(/\/entrar$/);

  const red = await context.newCDPSession(page);
  await red.send("Network.enable");
  await red.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: 1_000,
    downloadThroughput: -1,
    uploadThroughput: -1,
  });
  await page.evaluate(() => history.go(-2));
  // Si no llegó de la memoria, esta prueba no prueba nada: tiene que haber una.
  await expect.poll(() => visto.filter((v) => v.startsWith("VISTO / ")).length).toBe(1);
  const dicho = visto.join("\n");
  expect(dicho).not.toContain(PERSONAS.rosa.nombre);
  expect(dicho).not.toContain(PERSONAS.rosa.negocios[0].nombre);
  await expect(page).toHaveURL(/\/entrar$/, { timeout: 15_000 });
});

// El ensayo entero: la web armada, el servidor del sistema y el Google falso, en
// el mismo origen. Aquí se comprueba el escenario; la entrada, en entrar.e2e.ts.
import { expect, test } from "@playwright/test";

test("RNF-POR-01: el ensayo sirve la web y el servidor del sistema en el mismo origen", async ({
  page,
}) => {
  await page.goto("/entrar");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Entre a su negocio");
  const salud = await page.request.get("/api/salud");
  expect(await salud.json()).toEqual({ ok: true });
  // Es el del sistema: Talento no tiene esta ruta.
  expect(await (await page.request.get("/api/entrada")).json()).toHaveProperty("pedirAcceso");
});

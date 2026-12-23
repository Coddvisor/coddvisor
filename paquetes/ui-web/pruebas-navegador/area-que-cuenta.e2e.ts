// El área que cuenta sus letras en un navegador (EX-08, RF-TAL-47): «12 de 1000» cambia al escribir, se lee con la
// ayuda al entrar al campo y no es una región que se anuncie en cada tecla.
import { expect, test } from "@playwright/test";
import { ANCHOS, abrir, sinFaltasDeAxe } from "./historias.ts";

test("EX-08, RF-TAL-47: el área dice cuántas letras lleva, sin anunciarlo en cada tecla", async ({
  page,
}) => {
  await abrir(page, "Campos/CampoDeTexto", "UnAreaQueCuenta");
  const area = page.getByRole("textbox", { name: "Su mensaje" });
  await expect(area).toHaveAccessibleDescription(/Cuéntenos qué pasó.* 0 de 1000/);
  await area.pressSequentially("Hola, gente!");
  await expect(page.getByText("12 de 1000")).toBeVisible();
  // Un emoji es una letra, como en el servidor.
  await area.fill("😀😀");
  await expect(area).toHaveAccessibleDescription(/2 de 1000/);
  await expect(page.locator("[aria-live], [role=status], [role=alert]")).toHaveCount(0);
});

for (const ancho of ANCHOS)
  for (const modo of ["claro", "oscuro"])
    test(`EX-08: el área que cuenta no tiene faltas de axe a ${ancho.width} px en ${modo}`, async ({
      page,
    }) => {
      await page.setViewportSize(ancho);
      await abrir(page, "Campos/CampoDeTexto", "UnAreaQueCuenta", { modo });
      await sinFaltasDeAxe(page, "el área que cuenta");
    });

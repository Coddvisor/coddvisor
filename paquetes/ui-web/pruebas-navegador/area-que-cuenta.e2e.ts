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

test("RF-TAL-19: a 375 px la cuenta va al lado de la ayuda, y con la letra al doble baja sin salirse", async ({
  page,
}) => {
  await page.setViewportSize(ANCHOS[0]);
  await abrir(page, "Campos/CampoDeTexto", "UnAreaQueCuenta");
  const cajas = async () => {
    const ayuda = await page.getByText("Cuéntenos qué pasó").boundingBox();
    const cuenta = await page.getByText("0 de 1000").boundingBox();
    if (!ayuda || !cuenta) throw new Error("no están a la vista");
    return { ayuda, cuenta };
  };
  const normal = await cajas();
  expect(normal.cuenta.y).toBeCloseTo(normal.ayuda.y, 0);
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  const grande = await cajas();
  expect(grande.cuenta.x + grande.cuenta.width).toBeLessThanOrEqual(375);
});

test("EX-08, EX-18: las letras que quedan se leen sin interrumpir a quien escribe", async ({
  page,
}) => {
  await page.setViewportSize(ANCHOS[0]);
  await abrir(page, "Campos/CampoDeTexto", "UnAreaQueDiceLoQueQueda");
  const area = page.getByRole("textbox", { name: "En una frase, ¿cómo es su negocio?" });
  await expect(area).toHaveAccessibleDescription("Le quedan 160 letras");
  await area.pressSequentially("Pan 😀");
  await expect(area).toHaveAccessibleDescription("Le quedan 155 letras");
  await expect(page.locator("[aria-live], [role=status], [role=alert]")).toHaveCount(0);
  await sinFaltasDeAxe(page, "el área que dice lo que queda");
});

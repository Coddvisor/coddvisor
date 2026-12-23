// El botón con los colores forzados del sistema (EX-10, EX-18): el navegador quita los fondos y las sombras, y sin
// un borde el botón lleno se lee como un texto suelto.
import { expect, type Page, test } from "@playwright/test";
import { abrir } from "./historias.ts";

const bordeDe = async (page: Page, historia: string) => {
  await abrir(page, "Botones/Boton", historia);
  return page
    .getByRole("button")
    .first()
    .evaluate((b) => getComputedStyle(b).borderTopWidth);
};

test("EX-10, EX-18: con los colores forzados, el principal y el secundario llevan su borde", async ({
  page,
}) => {
  await page.emulateMedia({ forcedColors: "active" });
  for (const historia of ["Principal", "Secundario", "ConIcono"])
    expect(await bordeDe(page, historia), historia).toBe("1px");
  // Los que no llevan relleno siguen sin caja: se reconocen por su ícono o su subrayado.
  for (const historia of ["Discreto", "Enlace"])
    expect(await bordeDe(page, historia), historia).toBe("0px");
});

test("EX-17: sin los colores forzados, ninguno lleva borde", async ({ page }) => {
  for (const historia of ["Principal", "Secundario", "Discreto", "Enlace"])
    expect(await bordeDe(page, historia), historia).toBe("0px");
});

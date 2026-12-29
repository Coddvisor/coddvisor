// Las piezas de Mi perfil (R45), en un navegador (EX-08, EX-18): el campo con prefijo, los campos de dos en
// dos, las fichas con máximo, las etiquetas, las filas que se suman y se quitan, y el distrito. A 375 y a
// 1280, en claro y en oscuro, sin faltas de axe; con el teclado, el foco nunca se pierde.
import { expect, type Page, test } from "@playwright/test";
import { ANCHOS, abrir, sinFaltasDeAxe } from "./historias.ts";

const CAMPOS = "Campos/CampoDeTexto";
const FILAS = "Campos/Filas de campos";
const ETIQUETAS = "Listas/Etiquetas";
const SUGIERE = "Campos/Campo con sugerencias";

const sinCorrerDeLado = async (page: Page) =>
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
  ).toBeLessThanOrEqual(0);

for (const ancho of ANCHOS)
  for (const modo of ["claro", "oscuro"])
    test(`EX-18: sin faltas de axe, en ${modo}, a ${ancho.width}`, async ({ page }) => {
      await page.setViewportSize(ancho);
      for (const [titulo, nombre] of [
        [CAMPOS, "ConPrefijo"],
        [CAMPOS, "FichasConMaximo"],
        [FILAS, "TrabajosAnteriores"],
        [FILAS, "CamposDeDosEnDos"],
        [ETIQUETAS, "ParaLeer"],
        [ETIQUETAS, "QueSeQuitan"],
        [SUGIERE, "ConDistritos"],
      ] as const) {
        await abrir(page, titulo, nombre, { modo });
        await sinFaltasDeAxe(page, `${nombre}, en ${modo}, a ${ancho.width}`);
        await sinCorrerDeLado(page);
      }
    });

test("EX-18: el prefijo se lee con el campo, que mide lo que un control", async ({ page }) => {
  await abrir(page, CAMPOS, "ConPrefijo");
  const campo = page.getByLabel("Celular");
  await expect(campo).toHaveAccessibleDescription(/^\+51 Solo lo ve/);
  expect((await campo.boundingBox())?.height).toBeGreaterThanOrEqual(48);
  await page.getByText("+51", { exact: true }).click();
  await expect(campo).toBeFocused();
});

test("EX-08: los campos van de dos en dos en la computadora y de uno en uno en el teléfono", async ({
  page,
}) => {
  await abrir(page, FILAS, "CamposDeDosEnDos");
  const arriba = async (nombre: string) => (await page.getByLabel(nombre).boundingBox())?.y ?? 0;
  expect(await arriba("Distrito")).toBeGreaterThan((await arriba("Nombre y apellido")) + 48);
  await page.setViewportSize({ width: 1280, height: 800 });
  expect(await arriba("Distrito")).toBe(await arriba("Nombre y apellido"));
});

test("EX-08, EX-18: en el máximo las demás fichas se apagan, se dice, y al quitar una vuelven", async ({
  page,
}) => {
  await abrir(page, CAMPOS, "FichasConMaximo");
  const reparto = page.getByRole("checkbox", { name: "Reparto" });
  const cocina = page.getByRole("checkbox", { name: "Cocina" });
  await reparto.focus();
  await page.keyboard.press("Space");
  await expect(reparto).toBeChecked();
  await expect(reparto).toBeFocused();
  await expect(page.getByRole("status")).toHaveText("Eligió 3 de 3. Para cambiar, quite uno.");
  await expect(page.getByRole("checkbox", { name: "Limpieza" })).toBeDisabled();
  await expect(cocina).toBeEnabled();
  await cocina.uncheck();
  await expect(page.getByRole("checkbox", { name: "Limpieza" })).toBeEnabled();
  await expect(page.getByRole("status")).toHaveText("Eligió 2 de 3.");
});

test("EX-18: al quitar una etiqueta con el teclado, el foco pasa a la que sigue, y con la última no se pierde", async ({
  page,
}) => {
  await abrir(page, ETIQUETAS, "QueSeQuitan");
  const quitar = (d: string) => page.getByRole("button", { name: `Quitar ${d}` });
  expect((await quitar("Comas, Lima").boundingBox())?.height).toBeGreaterThanOrEqual(48);
  await quitar("Comas, Lima").focus();
  await page.keyboard.press("Enter");
  await expect(quitar("Ate, Lima")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(quitar("San Juan de Lurigancho, Lima")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Sumar un distrito")).toBeFocused();
});

test("EX-18: al sumar una fila el foco va a su primer campo, y al quitar no se pierde", async ({
  page,
}) => {
  await abrir(page, FILAS, "TrabajosAnteriores");
  const fila = (n: number) => page.getByRole("group", { name: `Trabajo ${n}` });
  const quitar = (n: number) => page.getByRole("button", { name: `Quitar: Trabajo ${n}` });
  const sumar = page.getByRole("button", { name: "Sumar un trabajo" });
  // En la computadora mide lo que su texto, no toda la tarjeta.
  await page.setViewportSize({ width: 1280, height: 800 });
  expect((await sumar.boundingBox())?.width).toBeLessThan(300);
  await page.setViewportSize({ width: 375, height: 812 });
  await sumar.focus();
  await page.keyboard.press("Enter");
  await expect(fila(3).getByLabel("Qué hizo")).toBeFocused();
  // En el máximo no ofrece otra, y dice por qué.
  await expect(sumar).toHaveCount(0);
  await expect(page.getByRole("status")).toHaveText("Ya puso los 3 trabajos que caben.");
  await quitar(2).focus();
  await page.keyboard.press("Enter");
  await expect(quitar(2)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(quitar(1)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(sumar).toBeFocused();
});

test("RF-TAL-32, EX-18: dos distritos del mismo nombre se distinguen por su provincia, y Enter elige sin enviar", async ({
  page,
}) => {
  await abrir(page, SUGIERE, "ConDistritos");
  const campo = page.getByRole("combobox", { name: "Distrito donde vive" });
  await campo.fill("mira");
  await expect(page.getByRole("option")).toHaveText(["MirafloresLima", "MirafloresArequipa"]);
  await campo.press("ArrowDown");
  await campo.press("ArrowDown");
  await campo.press("Enter");
  await expect(campo).toHaveValue("Miraflores, Arequipa");
  await expect(page.getByText("Enviado 0 veces")).toBeVisible();
  // Sin marcar ninguna, Enter elige la primera: lo escrito a medias no se envía.
  await campo.fill("mari");
  await campo.press("Enter");
  await expect(campo).toHaveValue("Mariano Melgar, Arequipa");
  await expect(page.getByText("Enviado 0 veces")).toBeVisible();
});

test("RF-TAL-32: si la lista no bajó, el distrito se escribe y se envía", async ({ page }) => {
  await abrir(page, SUGIERE, "SinLaLista");
  const campo = page.getByRole("combobox", { name: "Distrito donde vive" });
  await campo.fill("Miraflores");
  await expect(page.getByRole("listbox")).toHaveCount(0);
  await expect(campo).toHaveValue("Miraflores");
  await campo.press("Enter");
  await expect(page.getByText("Enviado 1 veces")).toBeVisible();
});

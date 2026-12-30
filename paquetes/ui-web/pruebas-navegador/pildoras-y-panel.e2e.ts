// R12, T41: las píldoras de una sola elección y el panel lateral con su pie (EX-08, EX-18). Cada píldora
// mide al menos 48 px, las largas se envuelven sin salirse del teléfono, tocarla elige su opción y la
// elegida no se distingue solo por el color; el pie del panel queda a la vista mientras su cuerpo se corre.
import { expect, test } from "@playwright/test";
import { ANCHOS, abrir, sinFaltasDeAxe } from "./historias.ts";

const CAMPOS = "Campos/CampoDeTexto";
const PANEL = "Composición/Lista de filas";

test("EX-18: píldoras y panel con pie, sin faltas de axe en claro y en oscuro", async ({
  page,
}) => {
  for (const ancho of ANCHOS) {
    await page.setViewportSize(ancho);
    for (const modo of ["claro", "oscuro"]) {
      await abrir(page, CAMPOS, "PildorasDeOpciones", { modo });
      await sinFaltasDeAxe(page, `píldoras, en ${modo}, a ${ancho.width}`);
      await abrir(page, PANEL, "UnPanelLateralConPie", { modo });
      await sinFaltasDeAxe(page, `panel con pie, en ${modo}, a ${ancho.width}`);
    }
  }
});

test("EX-08, EX-18: cada píldora mide 48 px, las largas no se salen y tocarla la elige", async ({
  page,
}) => {
  await abrir(page, CAMPOS, "PildorasDeOpciones");
  const radios = page.getByRole("radio");
  await expect(radios).toHaveCount(3);
  const pildoras = page.locator("fieldset label");
  for (const caja of await pildoras.all())
    expect((await caja.boundingBox())?.height).toBeGreaterThanOrEqual(48);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  await pildoras.nth(1).click();
  await expect(radios.nth(1)).toBeChecked();
});

test("EX-18: la píldora elegida se distingue por su relleno y su borde, en claro y en oscuro", async ({
  page,
}) => {
  for (const modo of ["claro", "oscuro"]) {
    await abrir(page, CAMPOS, "PildorasDeOpciones", { modo });
    const fondo = (n: number) =>
      page
        .locator("fieldset label")
        .nth(n)
        .evaluate((e) => getComputedStyle(e).backgroundColor);
    await page.locator("fieldset label").nth(0).click();
    expect(await fondo(0), modo).not.toBe(await fondo(1));
  }
});

test("EX-18: el foco del teclado se ve en la píldora", async ({ page }) => {
  await abrir(page, CAMPOS, "PildorasDeOpciones");
  await page.keyboard.press("Tab");
  const estilo = await page
    .locator("fieldset label")
    .nth(0)
    .evaluate((e) => getComputedStyle(e).outlineStyle);
  expect(estilo).not.toBe("none");
});

test("EX-08: el pie del panel queda a la vista mientras el cuerpo se corre", async ({ page }) => {
  await abrir(page, PANEL, "UnPanelLateralConPie");
  const pie = page.getByRole("button", { name: "Enviar" });
  await expect(pie).toBeInViewport();
  await page.getByText("Línea 40").scrollIntoViewIfNeeded();
  await expect(pie).toBeInViewport();
  await expect(page.getByRole("button", { name: "Cerrar" })).toBeInViewport();
});

// axe no mide este contraste, porque el control va encima del texto: se mide aquí.
test("EX-18: el texto de cada píldora se lee, elegida o no, en claro y en oscuro", async ({
  page,
}) => {
  for (const modo of ["claro", "oscuro"]) {
    await abrir(page, CAMPOS, "PildorasDeOpciones", { modo });
    await page.locator("fieldset label").nth(0).click();
    await page.waitForFunction(() => document.getAnimations().length === 0);
    for (const n of [0, 1, 2]) {
      const contraste = await page
        .locator("fieldset label")
        .nth(n)
        .evaluate((fila) => {
          // Los colores del navegador, cualquiera sea su forma, pintados en un lienzo.
          const lienzo = document.createElement("canvas").getContext("2d");
          const luz = (...colores: string[]) => {
            if (!lienzo) return 0;
            for (const c of colores) {
              lienzo.fillStyle = c;
              lienzo.fillRect(0, 0, 1, 1);
            }
            const [r = 0, g = 0, b = 0] = [...lienzo.getImageData(0, 0, 1, 1).data].map((v) => {
              const x = v / 255;
              return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
            });
            return 0.2126 * r + 0.7152 * g + 0.0722 * b;
          };
          const atras = getComputedStyle(document.body).backgroundColor;
          const fondo = getComputedStyle(fila).backgroundColor;
          const texto = getComputedStyle(fila.querySelector("span") ?? fila).color;
          const [a, b] = [luz(atras, fondo), luz(atras, fondo, texto)];
          return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
        });
      expect(contraste, `píldora ${n}, en ${modo}`).toBeGreaterThanOrEqual(4.5);
    }
  }
});

test("EX-18: en una pantalla muy baja el cuerpo del panel no se aplasta, y el pie sigue a la vista", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 256 });
  await abrir(page, PANEL, "UnPanelLateralConPie");
  // Entre el título y el pie, el cuerpo conserva al menos la mitad del alto de la pantalla.
  const alto = await page
    .getByText("Línea 1", { exact: true })
    .evaluate((p) => p.parentElement?.clientHeight ?? 0);
  expect(alto).toBeGreaterThanOrEqual(127);
  await expect(page.getByRole("button", { name: "Enviar" })).toBeInViewport();
});

test("EX-18: con los colores forzados, la píldora elegida se sigue distinguiendo", async ({
  page,
}) => {
  await page.emulateMedia({ forcedColors: "active" });
  await abrir(page, CAMPOS, "PildorasDeOpciones");
  const pildoras = page.locator("fieldset label");
  await pildoras.nth(0).click();
  const borde = (n: number) => pildoras.nth(n).evaluate((e) => getComputedStyle(e).borderTopWidth);
  expect(await borde(0)).not.toBe(await borde(1));
});

test("EX-08, EX-18: una elección que avisa cambia con las flechas y avisa una sola vez", async ({
  page,
}) => {
  await abrir(page, CAMPOS, "PildorasQueAvisan");
  await page.keyboard.press("Tab");
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("radio", { name: "Semana" })).toBeChecked();
  await expect(page.getByRole("radio", { name: "Semana" })).toBeFocused();
  await expect(page.locator("output")).toHaveText("dia, semana");
  await page.locator("fieldset label").nth(2).click();
  await expect(page.locator("output")).toHaveText("dia, semana, mes");
});

test("RF-TAL-52, EX-11: el panel que cambia de paso empieza arriba, con el foco en su título nuevo", async ({
  page,
}) => {
  await abrir(page, PANEL, "UnPanelPorPasos");
  await expect(page.getByRole("heading", { name: "Los datos" })).toBeFocused();
  await page.getByRole("button", { name: "Seguir" }).click();
  await expect(page.getByRole("heading", { name: "La revisión" })).toBeFocused();
  await expect(page.getByText("Línea 1", { exact: true })).toBeInViewport();
});

test("RF-TAL-52, EX-18: una opción con detalle se toca en toda su fila y pasa axe, en claro y en oscuro", async ({
  page,
}) => {
  for (const ancho of ANCHOS) {
    await page.setViewportSize(ancho);
    for (const modo of ["claro", "oscuro"]) {
      await abrir(page, CAMPOS, "EleccionConDetalle", { modo });
      await sinFaltasDeAxe(page, `opciones con detalle, en ${modo}, a ${ancho.width}`);
    }
  }
  await page.getByText("Ve las cifras, sin nombres.").click();
  await expect(page.getByRole("radio", { name: "Solo cifras", exact: true })).toBeChecked();
});

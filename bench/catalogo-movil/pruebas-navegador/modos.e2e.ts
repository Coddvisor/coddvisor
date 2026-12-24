// Claro y oscuro (plan, decisión 4): cada pieza del catálogo se pinta con el
// color y la medida que dan los tokens, en los dos modos, y el modo pedido
// manda sobre el del equipo (decisión 7).
import { expect, test } from "@playwright/test";
import { abrir, esperarColor, esperarMedida, tema, valorDe } from "./historias.ts";

for (const modo of tema.modos) {
  test.describe(`en ${modo.nombre}`, () => {
    test.beforeEach(async ({ page }) => {
      await abrir(page, "Teléfono/Muestra", "Todo", { modo: modo.nombre });
    });

    test("la raíz lleva el nombre que Uniwind le da al modo", async ({ page }) => {
      await expect(page.locator("html")).toHaveClass(modo.uniwind);
    });

    test("cada pieza se pinta con el color de los tokens", async ({ page }) => {
      const m = modo.nombre;
      await esperarColor(page.getByTestId("fondo"), "background-color", m, "--color-background");
      const tarjeta = page.getByTestId("tarjeta");
      await esperarColor(tarjeta, "background-color", m, "--color-card");
      await esperarColor(tarjeta, "border-top-color", m, "--color-border");
      await esperarColor(page.getByText("Productos", { exact: true }), "color", m, "--color-foreground");
      await esperarColor(
        page.getByText("Se guarda en su teléfono", { exact: false }),
        "color",
        m,
        "--color-muted-foreground",
      );
      const guardar = page.getByTestId("guardar");
      await esperarColor(guardar, "background-color", m, "--color-primary");
      await esperarColor(guardar.getByText("Guardar"), "color", m, "--color-primary-foreground");
      const cancelar = page.getByTestId("cancelar");
      await esperarColor(cancelar, "background-color", m, "--color-secondary");
      await esperarColor(cancelar.getByText("Cancelar"), "color", m, "--color-secondary-foreground");
      const campo = page.getByTestId("campo");
      await esperarColor(campo, "background-color", m, "--color-card");
      await esperarColor(campo, "border-top-color", m, "--color-border-control");
      await esperarColor(campo, "color", m, "--color-foreground");
    });

    test("cada medida es la de los tokens", async ({ page }) => {
      const guardar = page.getByTestId("guardar");
      await esperarMedida(guardar, "min-height", "--spacing-control");
      await esperarMedida(guardar, "padding-left", "--spacing-6");
      await esperarMedida(guardar, "padding-right", "--spacing-6");
      const letra = guardar.getByText("Guardar");
      await esperarMedida(letra, "font-size", "--text-body");
      const { pixeles: cuerpo } = valorDe(modo.nombre, "--text-body");
      const renglon = Number(valorDe(modo.nombre, "--leading-body").valor);
      await expect(letra).toHaveCSS("line-height", `${(cuerpo ?? 0) * renglon}px`);
      await expect(letra).toHaveCSS("font-weight", valorDe(modo.nombre, "--font-weight-medium").valor);
      // El nombre solo de la letra es el del teléfono; en el navegador va primero en la lista.
      const familia = valorDe(modo.nombre, "--font-sans").valor.replaceAll('"', "");
      await expect(letra).toHaveCSS("font-family", new RegExp(`^"?${familia}"?,`));
      const tarjeta = page.getByTestId("tarjeta");
      await esperarMedida(tarjeta, "padding-top", "--spacing-6");
      await esperarMedida(tarjeta, "row-gap", "--spacing-4");
      await esperarMedida(page.getByTestId("campo"), "min-height", "--spacing-control");
      // Lo principal se toca sin esfuerzo: 48 por 48 como mínimo (EX-18).
      const caja = await guardar.boundingBox();
      const toque = valorDe(modo.nombre, "--spacing-touch").pixeles ?? Number.POSITIVE_INFINITY;
      expect(caja?.height).toBeGreaterThanOrEqual(toque);
      expect(caja?.width).toBeGreaterThanOrEqual(toque);
    });
  });
}

test("caso de control: la hoja de cada catálogo es la de su escritura del tema", async ({
  page,
}, prueba) => {
  // Si el catálogo «encadenado» cargara el tema resuelto, todo lo demás seguiría
  // pasando. Aquí se lee la regla de la clase: en la encadenada lee la variable
  // con su nombre de la web; en la resuelta, la clave de Tailwind.
  await abrir(page, "Teléfono/Boton", "Principal");
  const leida = await page.evaluate(() => {
    const buscar = (reglas: CSSRuleList): string | undefined => {
      for (const regla of Array.from(reglas)) {
        if (regla instanceof CSSStyleRule && regla.selectorText === ".bg-primary") {
          return regla.style.getPropertyValue("background-color");
        }
        const dentro = "cssRules" in regla ? buscar(regla.cssRules as CSSRuleList) : undefined;
        if (dentro) return dentro;
      }
      return undefined;
    };
    return Array.from(document.styleSheets)
      .map((hoja) => buscar(hoja.cssRules))
      .find(Boolean);
  });
  expect(leida).toBe(
    prueba.project.name === "encadenado" ? "var(--primary)" : "var(--color-primary)",
  );
});

const [claro, oscuro] = tema.modos.map((modo) => modo.nombre) as [string, string];

test("con el equipo en oscuro, el catálogo pedido en claro sigue en claro", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await abrir(page, "Teléfono/Muestra", "Todo", { modo: claro });
  await esperarColor(page.getByTestId("fondo"), "background-color", claro, "--color-background");
  await esperarColor(page.getByTestId("tarjeta"), "background-color", claro, "--color-card");
});

test("con el equipo en claro, el catálogo pedido en oscuro se ve oscuro", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await abrir(page, "Teléfono/Muestra", "Todo", { modo: oscuro });
  await esperarColor(page.getByTestId("fondo"), "background-color", oscuro, "--color-background");
  await esperarColor(page.getByTestId("tarjeta"), "background-color", oscuro, "--color-card");
});

for (const modo of tema.modos) {
  test(`las cadenas de variables llegan a su color en ${modo.nombre}`, async ({ page }) => {
    await abrir(page, "Teléfono/Cadenas", "DeVariables", { modo: modo.nombre });
    const m = modo.nombre;
    await esperarColor(page.getByTestId("franja"), "background-color", m, "--color-brand-stripe-line");
    await esperarColor(page.getByTestId("flota"), "background-color", m, "--color-popover");
    await esperarColor(page.getByTestId("sobre-lo-que-flota"), "color", m, "--color-popover-foreground");
  });
}

// El marco de cada página en un navegador (RF-TAL-19, EX-17, EX-18): la cabecera y el pie son oscuros
// en los dos modos; la firma dice «Coddvisor Talento» en texto en el teléfono y lleva el logotipo y el
// producto desde la tableta; nada se sale a 320 px; lo que se toca mide 48; y axe no encuentra faltas,
// en claro ni en oscuro, a 375 ni a 1280.
import { expect, type Page, test } from "@playwright/test";
import { ANCHOS, abrir, sinFaltasDeAxe, sinPopover } from "./historias.ts";

const TITULO = "Marco/Marco";

/** Lo que se toca y mide menos de 48 de alto; lo oculto hasta el foco mide 1 px y no cuenta. */
const bajos = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll("#storybook-root a, #storybook-root button")]
      .map((e) => ({ texto: e.textContent?.trim(), caja: e.getBoundingClientRect() }))
      .filter((e) => e.caja.width > 1 && e.caja.height > 1 && e.caja.height < 48)
      .map((e) => `${e.texto}: ${e.caja.height}`),
  );

test("RF-TAL-19: sin faltas de axe, en claro y en oscuro, a 375 y a 1280, y lo que se toca mide 48", async ({
  page,
}) => {
  for (const ancho of ANCHOS) {
    await page.setViewportSize(ancho);
    for (const modo of ["claro", "oscuro"]) {
      await abrir(page, TITULO, "ConContenido", { modo });
      await sinFaltasDeAxe(page, `en ${modo}, a ${ancho.width}`);
      expect(await bajos(page), `en ${modo}, a ${ancho.width}`).toEqual([]);
    }
  }
});

test("EX-17: la cabecera y el pie son oscuros también en el modo claro, y la franja mide su línea", async ({
  page,
}) => {
  await abrir(page, TITULO, "ConContenido", { modo: "claro" });
  const fondo = (selector: string) =>
    page.locator(selector).evaluate((e) => getComputedStyle(e).backgroundColor);
  const pagina = await page.evaluate(
    () => getComputedStyle(document.documentElement).backgroundColor,
  );
  expect(await fondo("header")).not.toBe(pagina);
  expect(await fondo("footer")).toBe(await fondo("header"));
  const franja = page.locator("header > [aria-hidden='true']");
  expect((await franja.boundingBox())?.height).toBe(4);
  await expect(franja.locator("span")).toHaveCount(7);
});

test("EX-17, RF-TAL-19: hay una sola franja a la vista: la de la cabecera o, si la página tiene portada, la de la portada", async ({
  page,
}) => {
  const aLaVista = page.locator("[aria-hidden='true']:has(> span:nth-child(7)):visible");
  for (const ancho of ANCHOS) {
    await page.setViewportSize(ancho);
    await abrir(page, TITULO, "ConContenido");
    await expect(aLaVista).toHaveCount(1);
    await abrir(page, TITULO, "ConPortada");
    await expect(aLaVista).toHaveCount(1);
    // La cabecera y la portada quedan como un solo bloque, sin nada en medio.
    const cabecera = await page.locator("header").boundingBox();
    const portada = await page.locator("[data-portada]").boundingBox();
    expect(portada?.y).toBe((cabecera?.y ?? 0) + (cabecera?.height ?? 0));
    const franja = await aLaVista.boundingBox();
    expect(franja?.y ?? 0).toBeGreaterThan(portada?.y ?? 0);
  }
});

test("EX-17, RF-TAL-19: al salir de una página con portada, mientras la otra carga, la franja es la de la cabecera", async ({
  page,
}) => {
  const aLaVista = page.locator("[aria-hidden='true']:has(> span:nth-child(7)):visible");
  const portada = page.locator("[data-portada]");
  await abrir(page, TITULO, "AlSalirDeUnaPortada");
  await expect(portada).toBeVisible();
  await expect(aLaVista).toHaveCount(1);
  await page.getByRole("button", { name: "Ir a otra página" }).click();
  await expect(page.getByText("Cargando")).toBeVisible();
  // La página anterior sigue en el documento, escondida por React: su portada no cuenta.
  await expect(portada).toHaveCount(1);
  await expect(portada).toBeHidden();
  await expect(aLaVista).toHaveCount(1);
  await expect(page.locator("header > [aria-hidden='true']")).toBeVisible();
});

test("RF-TAL-66, EX-33: la cabecera y el pie van de lado a lado de la pantalla y empiezan en el mismo borde; la portada y la página, centradas, en el suyo", async ({
  page,
}) => {
  /** Dónde empieza una caja, dónde empieza lo de adentro y cuánto mide. */
  const bordes = (selector: string) =>
    page
      .locator(selector)
      .first()
      .evaluate((e) => {
        const { left, right } = e.getBoundingClientRect();
        const aire = Number.parseFloat(getComputedStyle(e).paddingLeft);
        return { desde: left, adentro: left + aire, mide: Math.round(right - left) };
      });
  const DE_LADO_A_LADO = {
    "la línea privada": "header > div:has(> p)",
    "la firma": "header > div:has(> a)",
    "el pie": "footer > div",
  };
  const CENTRADAS = {
    "la portada": "[data-portada] [data-tema='oscuro'] > div",
    "la página": "[data-portada] + div",
  };
  for (const ancho of [320, 375, 800, 1100, 1280, 1440, 1920]) {
    await page.setViewportSize({ width: ancho, height: 800 });
    await abrir(page, TITULO, "ConPortada");
    const deLaFirma = (await bordes(DE_LADO_A_LADO["la firma"])).adentro;
    for (const [cual, selector] of Object.entries(DE_LADO_A_LADO))
      expect(await bordes(selector), `a ${ancho}: ${cual}`).toEqual({
        desde: 0,
        adentro: deLaFirma,
        mide: ancho,
      });
    const titulo = await page.getByRole("heading", { level: 1 }).boundingBox();
    for (const [cual, selector] of Object.entries(CENTRADAS)) {
      const b = await bordes(selector);
      expect([b.adentro, b.mide], `a ${ancho}: ${cual}`).toEqual([
        titulo?.x,
        Math.min(ancho, 1240),
      ]);
    }
  }
});

test("RF-TAL-66, RF-TAL-19: el pie dice qué es el producto, y sus enlaces van subrayados, a la derecha en la computadora", async ({
  page,
}) => {
  await abrir(page, TITULO, "ConContenido");
  const pie = page.getByRole("contentinfo");
  await expect(pie).toContainText("Talento, trabajo cerca de su casa. Una parte de Coddvisor.");
  const enlaces = pie.getByRole("listitem").getByRole("link");
  await expect(enlaces).toHaveText(["Para negocios", "Libro de reclamaciones"]);
  for (const e of await pie.getByRole("link").all())
    await expect(e).toHaveCSS("text-decoration-line", "underline");
  // Lo que se toca de un enlace no se mete en el de al lado (EX-18), ni en el teléfono más angosto.
  await page.setViewportSize({ width: 320, height: 640 });
  const deLaFrase = await pie.getByRole("link", { name: "Coddvisor", exact: true }).boundingBox();
  const debajo = await enlaces.first().boundingBox();
  expect((deLaFrase?.y ?? 0) + (deLaFrase?.height ?? 0)).toBeLessThanOrEqual(debajo?.y ?? 0);
  await page.setViewportSize({ width: 1440, height: 900 });
  const frase = await pie.getByText("trabajo cerca de su casa").boundingBox();
  const primero = await enlaces.first().boundingBox();
  expect(primero?.x ?? 0).toBeGreaterThan((frase?.x ?? 0) + (frase?.width ?? 0));
});

test("RF-TAL-66: del pie, lo de la misma web cambia de página sin recargarla y lo de afuera es un enlace común", async ({
  page,
}) => {
  await abrir(page, TITULO, "LaVisita");
  const pie = page.getByRole("contentinfo");
  await pie.getByRole("link", { name: "Para negocios" }).click();
  await expect(page.getByText("Fue a #para-negocios")).toBeVisible();
  await pie.getByRole("link", { name: "Libro de reclamaciones" }).click();
  await expect.poll(() => new URL(page.url()).hash).toBe("#libro");
});

test("RF-TAL-19: la firma dice «Coddvisor Talento» en texto en el teléfono, y el logotipo y «Talento» en la computadora", async ({
  page,
}) => {
  await abrir(page, TITULO, "ConContenido");
  const firma = page.getByRole("link", { name: "Coddvisor Talento", exact: true });
  await expect(firma).toBeVisible();
  await expect(firma.getByText("Coddvisor Talento", { exact: true })).toBeVisible();
  await expect(firma.getByText("Talento", { exact: true })).toBeHidden();
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(firma.getByText("Coddvisor Talento", { exact: true })).toBeHidden();
  await expect(firma.getByText("Talento", { exact: true })).toBeVisible();
  await expect(firma.locator("img").first()).toBeVisible();
});

test("RF-TAL-19: la línea privada va arriba de la firma, en la cabecera", async ({ page }) => {
  for (const ancho of ANCHOS) {
    await page.setViewportSize(ancho);
    await abrir(page, TITULO, "ConContenido");
    const banner = page.getByRole("banner");
    const linea = await banner.getByText("Servicio privado de Coddvisor.").boundingBox();
    const firma = await banner.getByRole("link", { name: "Coddvisor Talento" }).boundingBox();
    expect((linea?.y ?? 0) + (linea?.height ?? 0), `a ${ancho.width}`).toBeLessThanOrEqual(
      firma?.y ?? 0,
    );
  }
});

test("EX-18: a 320 px nada se sale de la pantalla", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await abrir(page, TITULO, "ConContenido");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

// Los tres lados, y mientras no se sabe quién mira, con su menú (T28; EX-10, EX-18, EX-26).
const LADOS = ["LaVisita", "MientrasNoSeSabeQuienMira", "QuienBuscaTrabajo", "ElNegocio"] as const;

test("EX-26: cada lado, en claro y en oscuro, a 375 y a 1280: un solo menú a la vista, una sola pestaña marcada en el teléfono, lo que se toca mide 48 y sin faltas de axe", async ({
  page,
}) => {
  for (const lado of LADOS)
    for (const ancho of ANCHOS) {
      await page.setViewportSize(ancho);
      for (const modo of ["claro", "oscuro"]) {
        const donde = `${lado}, en ${modo}, a ${ancho.width}`;
        await abrir(page, TITULO, lado, { modo });
        const menu = page.getByRole("navigation", { name: "Menú" });
        await expect(menu, donde).toHaveCount(1);
        const marcadas = await menu.locator('[aria-current="page"]').count();
        if (ancho.width < 980) expect(marcadas, donde).toBe(1);
        else expect(marcadas, donde).toBeLessThanOrEqual(1);
        expect(await bajos(page), donde).toEqual([]);
        await sinFaltasDeAxe(page, donde);
      }
    }
});

test("EX-26: en el teléfono, la cuenta es la última pestaña y va marcada si la página no tiene la suya; sin cuenta, la última es la acción", async ({
  page,
}) => {
  await abrir(page, TITULO, "QuienBuscaTrabajo");
  const barra = page.getByRole("navigation", { name: "Menú" });
  const ultima = barra.locator(":scope > a, :scope > div > button").last();
  await expect(ultima).toHaveText("Cuenta");
  await expect(ultima).toHaveAttribute("aria-current", "page");
  await abrir(page, TITULO, "LaVisita");
  const deLaVisita = page.getByRole("navigation", { name: "Menú" }).locator(":scope > a").last();
  await expect(deLaVisita).toHaveText("Entrar");
  // «Entrar» va también arriba, como en la maqueta (RF-TAL-66): en el teléfono, solo su ícono, y se lee igual.
  const arriba = page.getByRole("banner").getByRole("link", { name: "Entrar", exact: true });
  for (const width of [320, 375, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await expect(arriba, `a ${width}`).toBeVisible();
    const caja = await arriba.boundingBox();
    expect(caja?.height ?? 0, `a ${width}`).toBeGreaterThanOrEqual(48);
    expect(caja?.width ?? 0, `a ${width}`).toBeGreaterThanOrEqual(48);
    if (width < 980) expect(caja?.width ?? 0, `a ${width}: solo el ícono`).toBeLessThanOrEqual(52);
  }
});

test("EX-10: «Publicar» es secundario y cabe, con la firma y las iniciales, en una fila a 360 px", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await abrir(page, TITULO, "ElNegocio");
  const banner = page.getByRole("banner");
  const publicar = banner.getByRole("link", { name: "Publicar" });
  await expect(publicar).toHaveClass(/\bbg-secondary\b/);
  await expect(publicar).not.toHaveClass(/\bbg-primary\b/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  const centro = async (l: ReturnType<typeof banner.getByRole>) => {
    const c = await l.boundingBox();
    return Math.round((c?.y ?? 0) + (c?.height ?? 0) / 2);
  };
  const firma = await centro(banner.getByRole("link", { name: "Coddvisor Talento" }));
  expect(await centro(publicar)).toBe(firma);
  expect(await centro(banner.getByRole("button", { name: "Su cuenta" }))).toBe(firma);
});

test("EX-18: la barra de abajo no tapa lo último de la página", async ({ page }) => {
  await abrir(page, TITULO, "ElNegocio");
  const libro = page.getByRole("link", { name: "Libro de reclamaciones" });
  await libro.scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  const caja = await libro.boundingBox();
  const barra = await page.getByRole("navigation", { name: "Menú" }).boundingBox();
  expect((caja?.y ?? 0) + (caja?.height ?? 0)).toBeLessThanOrEqual(barra?.y ?? 0);
  await libro.focus();
  const conFoco = await libro.boundingBox();
  expect((conFoco?.y ?? 0) + (conFoco?.height ?? 0)).toBeLessThanOrEqual(barra?.y ?? 0);
});

test("EX-26: las pestañas cambian de página con lo que da la web, sin recargar", async ({
  page,
}) => {
  for (const ancho of ANCHOS) {
    await page.setViewportSize(ancho);
    await abrir(page, TITULO, "ElNegocio");
    const antes = page.url();
    await page
      .getByRole("navigation", { name: "Menú" })
      .getByRole("link", { name: "Postulantes" })
      .click();
    await expect(page.getByText("Fue a #postulantes")).toBeVisible();
    expect(page.url()).toBe(antes);
  }
});

test("EX-18: la cuenta de la barra abre su menú hacia arriba, y Escape devuelve el foco", async ({
  page,
}) => {
  await abrir(page, TITULO, "QuienBuscaTrabajo");
  const cuenta = page
    .getByRole("navigation", { name: "Menú" })
    .getByRole("button", { name: "Cuenta" });
  await cuenta.click();
  await expect(cuenta).toHaveAttribute("aria-expanded", "true");
  const lista = page.locator(`[id="${await cuenta.getAttribute("aria-controls")}"]`);
  await expect(lista.getByRole("link", { name: "Mi perfil" })).toBeVisible();
  const deLaLista = await lista.boundingBox();
  const delBoton = await cuenta.boundingBox();
  expect((deLaLista?.y ?? 0) + (deLaLista?.height ?? 0)).toBeLessThanOrEqual(delBoton?.y ?? 0);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Escape");
  await expect(cuenta).toBeFocused();
  await expect(cuenta).toHaveAttribute("aria-expanded", "false");
});

for (const caso of ["con popover", "sin popover"] as const) {
  test(`RF-TAL-59, EX-08, EX-18: ${caso}, el panel de la cuenta tiene los colores de la página y no los de la cabecera, y se maneja con el teclado y con el dedo`, async ({
    page,
  }) => {
    if (caso === "sin popover") await sinPopover(page);
    for (const ancho of ANCHOS) {
      await page.setViewportSize(ancho);
      for (const modo of ["claro", "oscuro"]) {
        const donde = `a ${ancho.width}, en ${modo}`;
        await abrir(page, TITULO, "ElNegocio", { modo });
        const boton = page.getByRole("banner").getByRole("button", { name: "Su cuenta" });
        const panel = page.locator(`[id="${await boton.getAttribute("aria-controls")}"]`);
        await boton.focus();
        await page.keyboard.press("Enter");
        await expect(panel, donde).toBeVisible();
        // El fondo de una tarjeta de la página, tomado de una pieza puesta ahí mismo.
        const [suyo, deLaPagina] = await panel.evaluate((e) => {
          const muestra = document.createElement("div");
          muestra.className = "bg-popover";
          document.querySelector("main")?.append(muestra);
          const fondo = getComputedStyle(muestra).backgroundColor;
          muestra.remove();
          return [getComputedStyle(e).backgroundColor, fondo];
        });
        expect(suyo, donde).toBe(deLaPagina);
        // Abierto flota, y su sombra lo dice.
        await expect(panel, donde).not.toHaveCSS("box-shadow", "none");
        // Bajo su botón y dentro de la pantalla.
        const caja = await panel.boundingBox();
        const delBoton = await boton.boundingBox();
        if (!caja || !delBoton) throw new Error("No se pintó el panel");
        expect(caja.y, donde).toBeGreaterThanOrEqual(delBoton.y + delBoton.height);
        expect(caja.x + caja.width, donde).toBeLessThanOrEqual(ancho.width);
        await sinFaltasDeAxe(page, `el panel de la cuenta, ${donde}`);
        // Tab entra a la lista, y Escape la cierra y devuelve el foco.
        await page.keyboard.press("Tab");
        await expect(panel.locator(":focus"), donde).toHaveCount(1);
        await page.keyboard.press("Escape");
        await expect(panel, donde).toBeHidden();
        await expect(boton, donde).toBeFocused();
        // Tocar una fila la abre; tocar fuera cierra.
        await boton.click();
        await page.mouse.click(5, 400);
        await expect(panel, donde).toBeHidden();
        await boton.click();
        await panel.getByRole("link", { name: "Mi cuenta" }).click();
        await expect(page.getByText("Fue a #cuenta"), donde).toBeVisible();
        await expect(panel, donde).toBeHidden();
      }
    }
  });
}

test("EX-18: el mensaje pasajero queda sobre la barra de abajo en el teléfono, sin tapar sus pestañas, y al pie en la computadora", async ({
  page,
}) => {
  for (const ancho of ANCHOS) {
    await page.setViewportSize(ancho);
    await abrir(page, TITULO, "ConMensaje");
    await page.getByRole("button", { name: "Renovar" }).click();
    const mensaje = page.getByRole("status").getByRole("button", { name: "Deshacer" });
    await expect(mensaje).toBeVisible();
    const caja = await page.getByRole("status").locator("div").first().boundingBox();
    const barra = await page.getByRole("navigation", { name: "Menú" }).last().boundingBox();
    if (!caja || !barra) throw new Error("No se pintó el mensaje o la barra");
    if (ancho.width < 1024) {
      expect(caja.y + caja.height, `a ${ancho.width}`).toBeLessThanOrEqual(barra.y);
    } else {
      expect(caja.y + caja.height, `a ${ancho.width}`).toBeLessThanOrEqual(ancho.height - 16);
    }
  }
});

test("RF-TAL-63, EX-18, EX-26: la campana dice su nombre entero, mide 48, y en Novedades la marca es solo suya", async ({
  page,
}) => {
  for (const ancho of [{ width: 320, height: 700 }, { width: 360, height: 740 }, ...ANCHOS]) {
    await page.setViewportSize(ancho);
    for (const modo of ["claro", "oscuro"]) {
      const donde = `a ${ancho.width}, en ${modo}`;
      await abrir(page, TITULO, "ConCampana", { modo });
      const campana = page
        .getByRole("banner")
        .getByRole("link", { name: "Novedades, más de 9 pendientes", exact: true });
      await expect(campana, donde).toHaveText("9+");
      expect(await bajos(page), donde).toEqual([]);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        donde,
      ).toBeLessThanOrEqual(ancho.width);
      await sinFaltasDeAxe(page, donde);
      await campana.focus();
      await page.keyboard.press("Enter");
      await expect(page.getByText("Fue a #novedades"), donde).toBeVisible();

      await abrir(page, TITULO, "EnNovedades", { modo });
      const marcadas = page.locator('[aria-current="page"]:visible');
      await expect(marcadas, donde).toHaveCount(1);
      await expect(marcadas, donde).toHaveAccessibleName("Novedades");
      await sinFaltasDeAxe(page, `en Novedades, ${donde}`);
    }
  }
});

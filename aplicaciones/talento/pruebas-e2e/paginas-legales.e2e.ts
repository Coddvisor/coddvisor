// RF-TAL-34: la privacidad y los términos se leen sin cuenta, en HTML fijo
// armado al compilar. Aquí se sirven con los documentos de prueba del paquete de
// textos (servidor.ts); hasta que el abogado entregue los suyos, el registro real
// está vacío y esas páginas no se publican.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("RF-TAL-34: el marco de la entrada se pinta al compilar, sin programa", async ({
  request,
}) => {
  // Lo que llega, sin abrirlo en un navegador: el marco y el texto ya vienen escritos.
  const html = await (await request.get("/privacidad/")).text();
  expect(html).toContain('data-tema="oscuro"');
  expect(html).toContain('data-fondo="quieto"');
  expect(html).toContain("Documento de prueba de la privacidad");
  expect(html).not.toContain("<script");
  // Sin programa no hay botón que funcione: no se ofrece ninguno.
  expect(html).not.toContain("<button");
});

for (const ruta of ["/privacidad/", "/terminos/"]) {
  test(`RF-TAL-34: ${ruta} se lee sin cuenta, sin JavaScript y sin faltas de axe`, async ({
    page,
  }) => {
    const programas: string[] = [];
    page.on("request", (r) => {
      if (r.resourceType() === "script") programas.push(r.url());
    });
    await page.goto(ruta);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.waitForLoadState("networkidle");
    expect(programas).toEqual([]);
    expect(await page.context().cookies()).toEqual([]);
    // La hoja llegó: el texto lleva la letra del producto, no la de fábrica del navegador.
    await expect(page.locator("body > div").first()).toHaveCSS("font-family", /Space Grotesk/);
    // Nada se desliza de lado en el teléfono (EX-18).
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      375,
    );
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });
}

test("RF-TAL-34: la privacidad dice su versión y su fecha, y la que viene, desde cuándo rige", async ({
  page,
}) => {
  await page.goto("/privacidad/");
  await expect(page).toHaveTitle("Aviso de privacidad");
  await expect(page.getByText("Versión 1, rige desde 01/12/2026")).toBeVisible();
  await expect(page.getByText("Versión 2, rige desde 01/01/2099")).toBeVisible();
  await expect(
    page.getByRole("listitem").filter({ hasText: "El correo de prueba." }),
  ).toBeVisible();
  // Lo que no es título, párrafo ni lista sale escrito como texto.
  await expect(page.getByText('<script>alert("no corre")</script>')).toBeVisible();
});

test("RF-TAL-34: los términos tienen sus dos secciones, persona y negocio, cada una con su versión", async ({
  page,
}) => {
  await page.goto("/terminos/");
  const persona = page.getByRole("region", { name: "Para quien busca trabajo" });
  await expect(persona.getByText("Versión 1, rige desde 02/12/2026")).toBeVisible();
  await expect(persona.getByText("Primera cláusula de prueba.")).toBeVisible();
  const negocio = page.getByRole("region", { name: "Para quien publica avisos" });
  await expect(negocio.getByText("Versión 1, rige desde 03/12/2026")).toBeVisible();
  await expect(negocio.getByText("Solo para las pruebas.")).toBeVisible();
});

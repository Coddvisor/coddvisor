// «Publicar un aviso» con el armado de la maqueta (R12, T64 a T66): una pantalla con sus tres pasos
// numerados y «Así se verá» al lado, con la misma tarjeta de la lista pública; y lo publicado, de solo
// lectura, con la misma muestra (EX-08). Sus datos al límite, en datos-al-limite.e2e.ts.
import { texto } from "@coddvisor/textos";
import { expect, test } from "@playwright/test";
import { irAPublicar, vista } from "./publicar-ayudas.ts";
import { revisarConAxe } from "./revisar.ts";

test("RF-TAL-03, EX-08: tres pasos en una pantalla, y «Así se verá» cambia mientras se escribe", async ({
  page,
}) => {
  await irAPublicar(page, "duenaPublicarPasos");
  for (const paso of ["paso_puesto", "paso_pago", "paso_donde"]) {
    await expect(page.getByRole("region", { name: texto(`talento.editor.${paso}`) })).toBeVisible();
  }
  await expect(vista(page)).toContainText(texto("talento.editor.puesto_por_definir"));
  await expect(vista(page)).toContainText(texto("talento.editor.sueldo_por_definir"));
  // La muestra no es un enlace: no lleva a ningún lado.
  await expect(vista(page).getByRole("link")).toHaveCount(0);

  await page.getByLabel(texto("talento.editor.puesto")).fill("Ayudante de panadería");
  await page.getByLabel(texto("talento.editor.sueldo")).fill("1500");
  await expect(vista(page)).toContainText("Ayudante de panadería");
  await expect(vista(page)).toContainText("S/\u00a01,500.00");
  await expect(vista(page)).toContainText("San Juan de Lurigancho");
  // RF-TAL-07: la tarjeta pública nunca dice qué negocio está detrás.
  await expect(vista(page)).not.toContainText("La Espiga");
  await revisarConAxe(page, "publicar un aviso con la muestra");
});

test("RF-TAL-06, EX-08: lo publicado se ve de solo lectura, con su muestra al lado", async ({
  page,
}) => {
  await irAPublicar(page, "duenaPublicarLectura");
  await page.getByLabel(texto("talento.editor.puesto")).fill("Ayudante de panadería");
  await page.getByLabel(texto("talento.editor.sueldo")).fill("1500");
  await page.getByLabel(texto("talento.editor.horas")).fill("48");
  await page.getByLabel(texto("talento.editor.dias")).fill("6");
  await page.getByRole("button", { name: texto("talento.editor.publicar") }).click();
  await page.getByRole("link", { name: "Ayudante de panadería" }).click();

  const muestra = page.getByRole("complementary", { name: texto("talento.editor.asi_se_vera") });
  await expect(muestra).toContainText("S/\u00a01,500.00");
  await expect(muestra.getByRole("link")).toHaveCount(0);
  await expect(page.getByLabel(texto("talento.editor.sueldo"))).toHaveCount(0);
  await revisarConAxe(page, "aviso en revisión, de solo lectura");
});

test("RF-TAL-03, EX-04, EX-12: lo que pasó al guardar se ve junto a los botones, y la barra no tapa el campo con el foco", async ({
  page,
}) => {
  await irAPublicar(page, "duenaPublicarMensajes");
  await page.getByLabel(texto("talento.editor.puesto")).fill("Ayudante de panadería");

  // Con Tab, ningún campo queda tapado del todo por la barra fija (WCAG 2.4.11, el mínimo).
  await page.getByLabel(texto("talento.editor.oficio")).focus();
  for (let i = 0; i < 9; i++) {
    await page.keyboard.press("Tab");
    const tapado = await page.evaluate(() => {
      const barra = document.querySelector("[data-barra-de-accion]");
      const campo = document.activeElement;
      if (!barra || !campo || barra.contains(campo)) return false;
      return campo.getBoundingClientRect().top >= barra.getBoundingClientRect().top;
    });
    expect(tapado, `Tab número ${i + 1}`).toBe(false);
  }

  await page.getByRole("button", { name: texto("talento.editor.guardar") }).click();
  await expect(page.getByText(texto("talento.editor.guardado"))).toBeInViewport();
});

test("RF-TAL-03, EX-13: la muestra no enseña lo que no se puede publicar, y un sueldo con signo no se acepta", async ({
  page,
}) => {
  await irAPublicar(page, "duenaPublicarMuestra");
  const sueldos = page.getByLabel(texto("talento.editor.sueldo"));
  await sueldos.first().fill("0");
  await page.getByLabel(texto("talento.editor.horas")).fill("999");
  await expect(vista(page)).toContainText(texto("talento.editor.sueldo_por_definir"));
  await expect(vista(page)).not.toContainText("999");

  // La primera sin sueldo no deja que la segunda pase por principal.
  await page.getByRole("button", { name: texto("talento.editor.agregar_opcion") }).click();
  await sueldos.nth(1).fill("2000");
  await expect(vista(page)).toContainText(texto("talento.editor.sueldo_por_definir"));

  await sueldos.first().fill("-1500");
  await page.getByRole("button", { name: texto("talento.editor.guardar") }).click();
  await expect(page.getByText(texto("talento.editor.sueldo_no_se_entiende"))).toBeVisible();
});

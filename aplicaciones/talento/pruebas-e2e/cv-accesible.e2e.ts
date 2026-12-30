// RF-TAL-19, RF-TAL-29, EX-18 (R17, T14): cada pantalla del CV a toques, en sus dos caminos, sin faltas de axe ni de las
// reglas visuales. Se recorre a 360 px, el teléfono más angosto que se promete: ahí se mide lo que se toca y que nada se
// salga de lado. axe mira cada una en claro y en oscuro, a 375 y a 1280 px (revisar.ts). Donde no se puede seguir sin responder, se mira también con el error a la vista.
import { texto } from "@coddvisor/textos/cv";
import { expect, type Page, test } from "@playwright/test";
import { boton, datos, empezar } from "./cv-ayudas.ts";
import { revisar } from "./revisar.ts";

const titulo = (page: Page) => page.getByRole("heading", { level: 2 }).first();

/** La pantalla que se ve: sin faltas, y sin que nada pida moverla de lado. */
async function mirar(page: Page, donde: string) {
  await revisar(page, donde);
  const seSale = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(seSale, `${donde}: lo que se sale de lado`).toBe(0);
}

/** Responde lo que hay en la pantalla, como lo haría la persona. */
async function responder(page: Page, antes: string) {
  const radios = page.getByRole("radio");
  if ((await radios.count()) > 0) {
    const suya = page.getByRole("radio", { name: antes, exact: true });
    await ((await suya.count()) > 0 ? suya : radios.first()).check();
  }
  // Una por pregunta: en «Mi primer trabajo» las seis son entre todas.
  const casillas = page.getByRole("checkbox");
  if ((await casillas.count()) > 0) await casillas.first().check();
  for (const campo of await page.getByRole("textbox").all()) {
    const esCelular = (await campo.getAttribute("type")) === "tel";
    await campo.fill(esCelular ? "987 654 321" : "Rosa Quispe Huamán");
  }
}

/** Recorre el camino entero y devuelve las preguntas que vio, con cuántas pidieron una respuesta. */
async function recorrer(page: Page, antes: string) {
  const listo = texto("talento.cv.listo.pregunta");
  const vistas: string[] = [];
  let conError = 0;
  await empezar(page);
  for (let i = 0; i < 40; i++) {
    const pregunta = (await titulo(page).textContent()) ?? "";
    vistas.push(pregunta);
    await mirar(page, pregunta);
    if (pregunta === listo) return { vistas, conError };
    const seguir = page.locator('main button[type="submit"]');
    // Sin responder: o pasa, porque se puede saltar, o dice qué falta. En ese caso se mira así.
    if ((await page.locator("main :is(input[type=radio], input[type=text])").count()) > 0) {
      await seguir.click();
      const error = page.locator('main [aria-invalid="true"], main fieldset [id$="-error"]');
      await expect(async () =>
        expect((await titulo(page).textContent()) !== pregunta || (await error.count()) > 0).toBe(
          true,
        ),
      ).toPass();
      if ((await titulo(page).textContent()) !== pregunta) continue;
      conError += 1;
      await mirar(page, `${pregunta}, sin responder`);
    }
    await responder(page, antes);
    await seguir.click();
    await expect(titulo(page)).not.toHaveText(pregunta);
  }
  throw new Error(`El CV no terminó: ${vistas.join(" | ")}`);
}

for (const [camino, antes, preguntas] of [
  // Trabajó antes: el trabajo (4), si hubo otro, estudios, los datos (3), lo que busca y horarios; revisar y el final.
  ["quien ya trabajó", "talento.cv.antes.si", 14],
  // Las cuatro de «Mi primer trabajo», cada una con sus tarjetas, y algo más; sin estudios.
  ["quien todavía no ha trabajado", "talento.cv.antes.todavia", 17],
] as const)
  test(`RF-TAL-19, RF-TAL-29, EX-18: a 360 px, cada pantalla de ${camino} se lee y se toca sin faltas`, async ({
    page,
  }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width: 360, height: 780 });
    const { vistas, conError } = await recorrer(page, texto(antes));
    expect(new Set(vistas).size, vistas.join(" | ")).toBe(preguntas);
    // Las que no se pueden saltar se vieron también con su error.
    expect(conError).toBeGreaterThanOrEqual(5);
    await expect(boton(page, "talento.cv.listo.bajar")).toBeVisible();
    if (antes === "talento.cv.antes.todavia")
      for (const p of datos.primerTrabajo) expect(vistas).toContain(p.pregunta);
  });

// RF-TAL-27 y EX-20: lo que pesa cada página. Abre cada página sin caché y suma el JavaScript que baja, sin comprimir:
// el teléfono lee todos los bytes aunque la red lleve menos. El techo es el peso de main el 10-dic-2026 más
// 100 KiB para las piezas de R12 (plan, decisión 13; eran 60 hasta el 17-dic-2026). Bajar a los 300 KiB de EX-20 es otra ronda: la que
// saca Zod de la web, antes de abrir. Si una página pesa más, la prueba dice cuánto y de qué archivo.
import { expect, type Page, test } from "@playwright/test";

/** Lo que pesaba el JavaScript de main el 10-dic-2026, sin comprimir, en bytes: un solo archivo. */
export const PESO_DE_MAIN = 862_156;
/** Lo que se les deja a las piezas de R12 por encima de main: 100 KiB (60 hasta el 17-dic-2026). */
const MARGEN_DE_R12 = 100 * 1024;
export const TECHO = PESO_DE_MAIN + MARGEN_DE_R12;

/** Las páginas que se abren sin cuenta. Toda la web sale de un solo archivo: las demás pesan lo mismo. */
const PAGINAS = ["/", "/entrar", "/no-existe"] as const;

/** El JavaScript que baja una página, sin comprimir, con el peso de cada archivo. */
async function jsDe(page: Page, ruta: string): Promise<{ total: number; archivos: string[] }> {
  const pesos = new Map<string, number>();
  const pendientes: Promise<void>[] = [];
  page.on("response", (r) => {
    const tipo = r.headers()["content-type"] ?? "";
    if (r.request().resourceType() !== "script" && !tipo.includes("javascript")) return;
    pendientes.push(
      r.body().then((cuerpo) => {
        pesos.set(r.url(), cuerpo.length);
      }),
    );
  });
  await page.goto(ruta);
  await page.waitForLoadState("networkidle");
  await Promise.all(pendientes);
  const total = [...pesos.values()].reduce((suma, n) => suma + n, 0);
  return {
    total,
    archivos: [...pesos].map(([url, n]) => `${new URL(url).pathname} ${(n / 1024).toFixed(0)} KiB`),
  };
}

const dentroDelTecho = (total: number) => total <= TECHO;

for (const ruta of PAGINAS) {
  test(`RF-TAL-27 y EX-20: ${ruta} baja menos JavaScript que el techo (${(TECHO / 1024).toFixed(0)} KiB sin comprimir)`, async ({
    browser,
  }) => {
    // Un contexto nuevo: sin caché, como la primera visita.
    const contexto = await browser.newContext();
    const page = await contexto.newPage();
    const { total, archivos } = await jsDe(page, ruta);
    await contexto.close();
    expect(total, `${ruta}: ${archivos.join(", ")}`).toBeGreaterThan(100 * 1024);
    expect(
      dentroDelTecho(total),
      `${ruta} baja ${(total / 1024).toFixed(0)} KiB: ${archivos.join(", ")}`,
    ).toBe(true);
  });
}

test("RF-TAL-27 y EX-20: 70 KiB de JavaScript de más pasan el techo, así que la prueba frena el peso", async ({
  browser,
}) => {
  const contexto = await browser.newContext();
  const page = await contexto.newPage();
  // Al archivo de la web se le suman 70 KiB de comentario, como si alguien sumara una librería.
  await page.route("**/assets/*.js", async (ruta) => {
    const respuesta = await ruta.fetch();
    const cuerpo = `${await respuesta.text()}\n/*${"x".repeat(70 * 1024)}*/`;
    await ruta.fulfill({ response: respuesta, body: cuerpo });
  });
  const { total } = await jsDe(page, "/");
  await contexto.close();
  expect(dentroDelTecho(total), `con 70 KiB de más baja ${(total / 1024).toFixed(0)} KiB`).toBe(
    false,
  );
});

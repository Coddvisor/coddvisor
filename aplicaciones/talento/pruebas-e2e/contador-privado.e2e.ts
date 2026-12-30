// RF-TAL-24: lo que el navegador manda de verdad con cada visita, en Chromium
// contra el servidor de la prueba (salió de la revisión de privacidad de R13,
// solicitud 4a): sin la cookie de la sesión, sin la dirección de la página, y
// sin contar el panel del equipo aunque su dirección venga con mayúsculas.
import { expect, type Page, type Request, test } from "@playwright/test";
import { entrarComo, perfilDe } from "./escenario.ts";
import { ORIGEN, PERSONAS } from "./personas.ts";

/** Un aviso cualquiera: lo que importa es que su id no salga con la visita. */
const AVISO = crypto.randomUUID();

/** Playwright marca navigator.webdriver; el contador no contaría nada. Se apaga para ver lo que sale. */
async function comoPersona(page: Page) {
  await page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, "webdriver", { get: () => false });
  });
}

/** Junta cada visita que sale de la página. */
function visitas(page: Page): Request[] {
  const vistas: Request[] = [];
  page.on("request", (r) => {
    if (r.url().endsWith("/api/talento/visitas") && r.method() === "POST") vistas.push(r);
  });
  return vistas;
}

test("RF-TAL-24: la visita sale sin la cookie de la sesión", async ({ page }) => {
  await comoPersona(page);
  await entrarComo(page, perfilDe(PERSONAS.visitaConSesion));
  const vistas = visitas(page);
  await page.goto(`/trabajos/${AVISO}?de=cartel`);
  await expect.poll(() => vistas.length).toBeGreaterThan(0);
  const encabezados = (await vistas[0]?.allHeaders()) ?? {};
  // Con la cookie de la sesión, el pedido de la visita dice quién la hizo.
  expect(encabezados.cookie ?? "").not.toContain("coddvisor-talento");
});

test("RF-TAL-24: la visita sale sin la dirección de la página (qué aviso, qué búsqueda)", async ({
  page,
}) => {
  await comoPersona(page);
  const vistas = visitas(page);
  await page.goto(`/trabajos/${AVISO}?de=cartel&q=rosa-quispe`);
  await expect.poll(() => vistas.length).toBeGreaterThan(0);
  const encabezados = (await vistas[0]?.allHeaders()) ?? {};
  const referer = encabezados.referer ?? "";
  // El cuerpo dice «aviso» sin decir cuál; el encabezado Referer no debe decirlo.
  expect(referer).not.toContain(AVISO);
  expect(referer).not.toContain("rosa-quispe");
});

/** Junta cada vista de un aviso que sale de la página (RF-TAL-61). */
function vistasDeAvisos(page: Page): Request[] {
  const salidas: Request[] = [];
  page.on("request", (r) => {
    if (/\/api\/talento\/publico\/avisos\/[^/]+\/vista$/.test(r.url())) salidas.push(r);
  });
  return salidas;
}

test("RF-TAL-61: la vista de un aviso dice qué aviso, y nada de quién lo abrió", async ({
  page,
}) => {
  await comoPersona(page);
  await entrarComo(page, perfilDe(PERSONAS.abreUnAviso));
  const salidas = vistasDeAvisos(page);
  await page.goto(`/trabajos/${AVISO}?de=cartel&q=rosa-quispe`);
  await expect.poll(() => salidas.length).toBe(1);
  const pedido = salidas[0] as Request;
  expect(new URL(pedido.url()).pathname).toBe(`/api/talento/publico/avisos/${AVISO}/vista`);
  expect(pedido.postData()).toBeNull();
  const encabezados = await pedido.allHeaders();
  expect(encabezados.cookie ?? "").not.toContain("coddvisor-talento");
  expect(encabezados.referer ?? "").not.toContain("rosa-quispe");
  // Recargar no la cuenta otra vez.
  await page.reload();
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(500);
  expect(salidas).toHaveLength(1);
});

test("RF-TAL-61: quien está del lado de un negocio abre un aviso y no cuenta", async ({ page }) => {
  await comoPersona(page);
  await entrarComo(page, perfilDe(PERSONAS.duenaQueMira));
  // La cuenta responde como la de una dueña: lo que se prueba es lo que la web manda con eso.
  await page.route("**/api/cuenta", async (ruta) => {
    const r = await ruta.fetch();
    await ruta.fulfill({
      response: r,
      json: { ...(await r.json()), negocioActivo: crypto.randomUUID() },
    });
  });
  await page.route("**/api/negocio/permisos", (ruta) => ruta.fulfill({ json: { permisos: [] } }));
  const salidas = vistasDeAvisos(page);
  const deTalento = visitas(page);
  await page.goto(`/trabajos/${AVISO}`);
  await expect.poll(() => deTalento.length).toBeGreaterThan(0);
  await page.waitForTimeout(500);
  expect(salidas).toHaveLength(0);
});

test("RF-TAL-24: el panel del equipo no se cuenta aunque su dirección venga con mayúsculas", async ({
  page,
}) => {
  await comoPersona(page);
  const perfil = perfilDe(PERSONAS.equipoContador);
  await entrarComo(page, perfil);
  await fetch(`${ORIGEN}/__prueba/equipo`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ correo: perfil.email }),
  });
  // La visita de la cuenta sale después de pintarse: se espera antes de escuchar, para no tomarla
  // por una del panel.
  await page.waitForLoadState("networkidle");
  const vistas = visitas(page);
  await page.goto("/Equipo");
  // Es el panel: la misma página que /equipo, que le pide anotar el segundo paso.
  await expect(page).toHaveURL(/\/Equipo$/);
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(500);
  const cuerpos = vistas.map((r) => r.postDataJSON());
  expect(cuerpos).toEqual([]);
});

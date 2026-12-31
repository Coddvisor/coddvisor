// Los planes del negocio (RF-TAL-62, R55): qué lee Rosa de su plan y de los otros, sin ningún precio; cómo pide otro;
// quién no entra; y «Ver planes» en Postulantes. El primer recorrido va contra el servidor de verdad; en los demás se
// simula lo que responde, para que salga cada caso.
import type { PlanesDelNegocio } from "@coddvisor/empleo/contratos";
import { rucDePrueba } from "@coddvisor/pais-pe";
import { texto as delNegocio } from "@coddvisor/textos/negocio";
import { texto } from "@coddvisor/textos/pruebas";
import { expect, type Page, test } from "@playwright/test";
import { simularUso, usoDelPlan } from "./avisos-simulados.ts";
import { entrarComo, entrarComoEquipo, perfilDe } from "./escenario.ts";
import { PERSONAS } from "./personas.ts";
import { PUESTO, postulante, servirPostulantes } from "./postulantes-simulados.ts";
import { revisar } from "./revisar.ts";

const PUBLICA = "talento.publicar_avisos";
const REVISA = "talento.revisar_postulantes";
const CUENTA = crypto.randomUUID();
const LOCAL = crypto.randomUUID();
const CORREO = "rosa@ejemplo.pe";
type Plan = PlanesDelNegocio["planes"][number];
const plan = (codigo: string, cuantos: readonly number[], mas: Partial<Plan> = {}): Plan => ({
  codigo,
  clave: `talento.planes.${codigo}`,
  esElSuyo: false,
  esDeFabrica: codigo === "gratis",
  valeHasta: null,
  trae: [
    "talento.publicaciones_al_mes",
    "identidad.integrantes_por_negocio",
    "talento.opciones_por_aviso",
    "talento.lecturas_al_dia",
    "talento.dias_publicado",
  ].map((derecho, i) => ({ derecho, cuanto: cuantos[i] ?? 0 })),
  ...mas,
});
const LOS_TRES = (suyo = "gratis", mas: Partial<Plan> = {}): Plan[] =>
  [
    plan("gratis", [3, 1, 3, 30, 30]),
    plan("contrata_seguido", [12, 3, 5, 120, 30]),
    plan("varias_sedes", [30, 10, 5, 300, 30]),
  ].map((p) => (p.codigo === suyo ? { ...p, esElSuyo: true, ...mas } : p));

async function simular(page: Page, planes = LOS_TRES(), permisos = [PUBLICA, REVISA]) {
  await page.clock.setFixedTime(new Date("2026-12-28T09:00:00-05:00"));
  await page.route("**/api/cuenta", (r) =>
    r.fulfill({
      json: {
        id: CUENTA,
        nombre: "Rosa Quispe",
        correo: CORREO,
        negocioActivo: LOCAL,
        partesDelEquipo: [],
      },
    }),
  );
  await page.route("**/api/negocio/permisos", (r) =>
    r.fulfill({ json: { permisos: permisos.map((codigo) => ({ codigo, locales: null })) } }),
  );
  await page.route("**/api/negocio", (r) =>
    r.fulfill({
      json: {
        id: LOCAL,
        nombre: "Panadería Trigo Dorado",
        empresa: { identificadorTributario: null, paisCodigo: "PE" },
        locales: [],
      },
    }),
  );
  await page.route("**/api/talento/negocio/planes", (r) => r.fulfill({ json: { planes } }));
  await simularUso(page, usoDelPlan(2));
}
const suPlan = (page: Page) => page.getByRole("region", { name: "Su plan hoy" });
const tarjeta = (page: Page, nombre: string) =>
  page.getByRole("region", { name: nombre, exact: true });
const meInteresa = (page: Page, nombre: string) =>
  page.getByRole("button", { name: `Me interesa este plan: ${nombre}` });
const dialogo = (page: Page) => page.getByRole("dialog");
const enviar = (page: Page) =>
  dialogo(page).getByRole("button", { name: texto("talento.escribanos.enviar") });
const titulo = (page: Page) => page.getByRole("heading", { level: 1, name: "Planes" });

test("RF-TAL-62, RF-TAL-47, RF-TAL-05: Rosa ve su plan, pide otro, el equipo lee cuál y su plan sigue igual", async ({
  page,
  browser,
}) => {
  test.setTimeout(90_000);
  const rosa = perfilDe(PERSONAS.duenaDeLosPlanes);
  await entrarComo(page, rosa);
  await page.getByRole("link", { name: texto("talento.cuenta.abrir_negocio") }).click();
  await page.getByLabel(texto("talento.abrir.ruc")).fill(rucDePrueba());
  await page.getByLabel(texto("talento.abrir.razon_social")).fill("Trigo Dorado S.A.C.");
  await page.getByLabel(texto("talento.abrir.direccion")).fill("Calle de Prueba 123");
  await page.getByLabel(texto("talento.abrir.distrito")).fill("Los Olivos");
  await page.getByRole("button", { name: texto("talento.abrir.enviar") }).click();
  await expect(
    page.getByRole("region", { name: texto("talento.cuenta.su_negocio") }),
  ).toBeVisible();
  // En el celular, desde su cuenta.
  await page
    .getByRole("navigation", { name: texto("talento.menu.nombre") })
    .getByRole("button", { name: texto("talento.menu.cuenta") })
    .click();
  await page.getByRole("link", { name: "Planes", exact: true }).click();
  await expect(titulo(page)).toBeVisible();
  await expect(suPlan(page)).toContainText("Gratis");
  await expect(suPlan(page)).toContainText(/0\s*de 3 publicaciones usadas este mes/u);

  await meInteresa(page, "Contrata seguido").click();
  await expect(dialogo(page)).toContainText("Su plan no cambia todavía");
  await dialogo(page).getByRole("textbox").fill("Publico unos ocho avisos al mes.");
  await enviar(page).click();
  await expect(dialogo(page)).toHaveCount(0);
  await expect(
    tarjeta(page, "Contrata seguido").getByText(
      texto("talento.escribanos.recibido", { correo: rosa.email }),
    ),
  ).toBeVisible();
  await expect(meInteresa(page, "Contrata seguido")).toBeFocused();
  await page.reload();
  await expect(suPlan(page)).toContainText("Gratis");

  const equipo = await entrarComoEquipo(browser, PERSONAS.equipoDeLosPlanes);
  await equipo.goto("/equipo");
  await equipo.getByRole("link", { name: "Quiere otro plan" }).click();
  const main = equipo.getByRole("main");
  await expect(main).toContainText("Me interesa el plan Contrata seguido para Trigo Dorado S.A.C.");
  await expect(main).toContainText("Publico unos ocho avisos al mes.");
  await equipo.context().close();
});

test("RF-TAL-62, RF-PLA-02, EX-08, EX-10, EX-18, EX-19: su plan con lo que usó, los otros con lo que traen y ningún precio, a 375 y a 1440", async ({
  page,
}) => {
  test.setTimeout(90_000);
  await simular(page);
  for (const ancho of [375, 1440]) {
    await page.setViewportSize({ width: ancho, height: 900 });
    await page.goto("/negocio/planes");
    await expect(titulo(page)).toBeVisible();
    await expect(suPlan(page)).toContainText(/2\s*de 3 publicaciones usadas este mes/u);
    await expect(suPlan(page)).toContainText(/Sus publicaciones vuelven el .*1 de enero/u);
    // Una sola acción principal, la de publicar.
    await expect(page.locator("main .bg-primary")).toHaveCount(1);
    await expect(
      suPlan(page).getByRole("link", { name: delNegocio("talento.avisos.nuevo") }),
    ).toHaveAttribute("href", "/avisos/nuevo");

    await expect(tarjeta(page, "Gratis")).toContainText("Su plan");
    await expect(tarjeta(page, "Gratis").getByRole("button")).toHaveCount(0);
    for (const [otro, alMes] of [
      ["Contrata seguido", /12\s*publicaciones al mes/u],
      ["Varios locales", /30\s*publicaciones al mes/u],
    ] as const) {
      await expect(tarjeta(page, otro)).toContainText(alMes);
      await expect(tarjeta(page, otro)).toContainText("Todavía no se puede contratar");
      await expect(meInteresa(page, otro)).toBeVisible();
    }
    const tabla = page.getByRole("table", { name: "Comparación de los planes" });
    await expect(tabla.getByRole("row")).toHaveCount(6);
    await expect(tabla.getByRole("row", { name: /Postulaciones que puede abrir/ })).toContainText(
      /30.*120.*300/u,
    );
    await expect(page.getByRole("main")).not.toContainText(/S\/|IGV|precio/iu);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      ancho,
    );
  }
  await revisar(page, "los planes");
  await page.setViewportSize({ width: 375, height: 812 });
  await meInteresa(page, "Contrata seguido").click();
  await revisar(page, "pedir un plan");
});

test("RF-TAL-62, RF-TAL-05, EX-10: con todas usadas lo dice, y publicar deja de ser la acción principal", async ({
  page,
}) => {
  await simular(page);
  await simularUso(page, usoDelPlan(3));
  await page.goto("/negocio/planes");
  await expect(suPlan(page)).toContainText("Ya usó todas las de este mes.");
  await expect(suPlan(page)).toContainText(/vuelven el .*1 de enero/u);
  await expect(page.locator("main .bg-primary")).toHaveCount(0);
});

test("RF-TAL-62, RF-TAL-47: pedir un plan y después abrir otro no borra que el primero se recibió", async ({
  page,
}) => {
  await simular(page);
  await page.route("**/api/talento/mensajes", (r) =>
    r.fulfill({ status: 201, json: { recibido: true } }),
  );
  await page.goto("/negocio/planes");
  await meInteresa(page, "Contrata seguido").click();
  await enviar(page).click();
  const recibido = page.getByText(texto("talento.escribanos.recibido", { correo: CORREO }));
  await expect(recibido).toHaveCount(1);
  await meInteresa(page, "Varios locales").click();
  await dialogo(page).getByRole("button", { name: "Volver" }).click();
  await expect(recibido).toHaveCount(1);
});

test("RF-TAL-62, RF-TAL-47, EX-04: si se corta la red al enviar y vuelve a tocar, va el mismo pedido", async ({
  page,
}) => {
  await simular(page);
  const pedidos: { opId: string; texto: string }[] = [];
  await page.route("**/api/talento/mensajes", async (r) => {
    pedidos.push(r.request().postDataJSON());
    if (pedidos.length === 1) return r.abort("connectionreset");
    await r.fulfill({ status: 201, json: { recibido: true } });
  });
  await page.goto("/negocio/planes");
  await meInteresa(page, "Contrata seguido").click();
  await enviar(page).click();
  await expect(dialogo(page).getByRole("alert")).toContainText(texto("identidad.errores.sin_red"));
  await enviar(page).click();
  await expect(dialogo(page)).toHaveCount(0);
  expect(pedidos).toHaveLength(2);
  expect(pedidos[1]).toEqual(pedidos[0]);
  // Sin escribir nada más, dice el plan y para qué negocio.
  expect(pedidos[0]?.texto).toBe(
    "Me interesa el plan Contrata seguido para Panadería Trigo Dorado.",
  );
});

test("RF-TAL-62, RF-PLA-02: un plan que la web todavía no sabe nombrar no tumba la página, y uno que trae menos que el de fábrica se puede pedir", async ({
  page,
}) => {
  await simular(page, [
    { ...plan("contrata_seguido", [1, 3, 5, 120, 30]) },
    ...LOS_TRES().filter((p) => p.codigo === "gratis"),
    plan("uno_nuevo", [50, 3, 5, 120, 30]),
  ]);
  await page.goto("/negocio/planes");
  await expect(titulo(page)).toBeVisible();
  await expect(meInteresa(page, "Contrata seguido")).toBeVisible();
  await expect(tarjeta(page, "Gratis").getByRole("button")).toHaveCount(0);
  await expect(
    page.getByRole("list", { name: "Los planes de Talento" }).locator("> li"),
  ).toHaveCount(2);
});

test("RF-TAL-62, EX-18: con la letra al doble no se sale a 375 px", async ({ page }) => {
  await simular(page);
  await page.goto("/negocio/planes");
  await expect(titulo(page)).toBeVisible();
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});

test("RF-TAL-62, RF-PLA-02: con otro plan dice hasta cuándo vale, y el gratis no se pide ni dice que no se contrata", async ({
  page,
}) => {
  await simular(page, LOS_TRES("contrata_seguido", { valeHasta: "2027-01-28" }));
  await page.goto("/negocio/planes");
  await expect(suPlan(page)).toContainText("Su plan vale hasta el");
  await expect(suPlan(page)).toContainText("28 de enero");
  await expect(tarjeta(page, "Gratis").getByRole("button")).toHaveCount(0);
  await expect(tarjeta(page, "Gratis")).not.toContainText("Todavía no se puede contratar");
  await expect(meInteresa(page, "Contrata seguido")).toHaveCount(0);
  await expect(meInteresa(page, "Varios locales")).toBeVisible();
});

test("RF-TAL-62, RF-TAL-51, EX-04: si no se sabe cuánto usó, lo dice sin inventar un cero; si no cargan los planes, deja reintentar", async ({
  page,
}) => {
  await simular(page);
  await page.route("**/api/talento/publicaciones-del-mes", (r) => r.abort());
  await page.goto("/negocio/planes");
  await expect(suPlan(page)).toContainText(delNegocio("talento.planes.sin_uso"));
  await expect(suPlan(page)).not.toContainText("usadas");
  await expect(tarjeta(page, "Contrata seguido")).toBeVisible();

  await page.route("**/api/talento/negocio/planes", (r) => r.abort());
  await page.reload();
  await expect(page.getByRole("alert")).toContainText(texto("identidad.errores.sin_red"));
  await page.unroute("**/api/talento/negocio/planes");
  await page.route("**/api/talento/negocio/planes", (r) =>
    r.fulfill({ json: { planes: LOS_TRES() } }),
  );
  await page.getByRole("button", { name: texto("talento.error.reintentar") }).click();
  await expect(titulo(page)).toBeVisible();
});

test("RF-TAL-62, RF-TAL-47, EX-04: con el tope del día, el diálogo lo dice y no pierde lo escrito", async ({
  page,
}) => {
  await simular(page);
  await page.route("**/api/talento/mensajes", (r) =>
    r.fulfill({
      status: 429,
      json: {
        clave: "talento.errores.tope_de_mensajes_a_coddvisor",
        status: 429,
        detalle: ["2026-12-29T09:00:00-05:00"],
      },
    }),
  );
  await page.goto("/negocio/planes");
  await meInteresa(page, "Varios locales").click();
  await dialogo(page).getByRole("textbox").fill("Tengo dos locales.");
  await enviar(page).click();
  await expect(dialogo(page).getByRole("alert")).toBeVisible();
  await expect(dialogo(page).getByRole("textbox")).toHaveValue("Tengo dos locales.");
  await dialogo(page).getByRole("button", { name: "Volver" }).click();
  // Cada plan guarda lo suyo.
  await meInteresa(page, "Contrata seguido").click();
  await expect(dialogo(page).getByRole("textbox")).toHaveValue("");
  await dialogo(page).getByRole("button", { name: "Volver" }).click();
  await meInteresa(page, "Varios locales").click();
  await expect(dialogo(page).getByRole("textbox")).toHaveValue("Tengo dos locales.");
});

test("RF-TAL-62, RF-TAL-18: quien solo revisa no entra ni escribiendo la dirección, y no la ve en el menú", async ({
  page,
}) => {
  await simular(page, LOS_TRES(), [REVISA]);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/negocio/planes");
  await expect(page.getByRole("alert")).toContainText(texto("identidad.errores.sin_permiso"));
  await expect(titulo(page)).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Planes", exact: true })).toHaveCount(0);
});

test("RF-TAL-62, RF-TAL-59, EX-26: en la computadora «Planes» es la última pestaña, y va marcada", async ({
  page,
}) => {
  await simular(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/negocio/planes");
  const pestanas = page
    .getByRole("navigation", { name: texto("talento.menu.nombre") })
    .getByRole("link");
  await expect(pestanas).toHaveText(["Inicio", "Mis avisos", "Postulantes", "Planes"]);
  await expect(pestanas.last()).toHaveAttribute("aria-current", "page");
});

test("RF-TAL-62, RF-TAL-18: en Postulantes dice cuántas abre por día y lleva a Planes; si el dato falla o no publica, se ve sin eso", async ({
  page,
}) => {
  const frase = page.getByText("Cada una que abre cuenta para las 30 por día de su plan.");
  const s = await servirPostulantes(page, [postulante("Ana Torres", "nuevos")]);
  const planes = (r: Parameters<Parameters<Page["route"]>[1]>[0]) =>
    r.fulfill({ json: { planes: LOS_TRES() } });
  await page.route("**/api/talento/negocio/planes", planes);
  await page.goto(`/avisos/${s.aviso}/postulaciones`);
  await expect(frase).toBeVisible();
  await expect(frase.getByRole("link", { name: "Ver planes" })).toHaveAttribute(
    "href",
    "/negocio/planes",
  );
  await revisar(page, "Postulantes con «Ver planes»");

  await page.route("**/api/talento/negocio/planes", (r) => r.abort());
  await page.reload();
  await expect(page.getByText(PUESTO).first()).toBeVisible();
  await expect(page.getByText(texto("talento.postulantes.texto"))).toBeVisible();
  await expect(frase).toHaveCount(0);

  // A quien solo revisa, el servidor no se lo dice.
  await page.route("**/api/talento/negocio/planes", (r) =>
    r.fulfill({ status: 403, json: { clave: "talento.errores.sin_permiso", status: 403 } }),
  );
  await page.route("**/api/negocio/permisos", (r) =>
    r.fulfill({ json: { permisos: [{ codigo: REVISA, locales: null }] } }),
  );
  await page.reload();
  await expect(page.getByText(texto("talento.postulantes.texto"))).toBeVisible();
  await expect(frase).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Ver planes" })).toHaveCount(0);
});

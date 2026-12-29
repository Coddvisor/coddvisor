// Lo que halló la revisión adversaria de las pantallas de R46 (RF-TAL-54): lo que se escribe mientras algo espera, y la
// pestaña donde ya entró otra persona o se eligió otro negocio.
import type { FichaDelNegocio } from "@coddvisor/empleo/contratos";
import { rucDePrueba } from "@coddvisor/pais-pe";
import { texto } from "@coddvisor/textos/pruebas";
import { expect, type Page, test } from "@playwright/test";
import { api, entrarComo, perfilDe } from "./escenario.ts";
import { PERSONAS } from "./personas.ts";

const RUTA = "/api/talento/negocio/ficha";
const campo = (p: Page, c: string) => p.getByLabel(texto(`talento.negocio.${c}`), { exact: true });
const guardar = (p: Page) =>
  p.getByRole("button", { name: texto("talento.negocio.guardar") }).click();
const abrirNegocio = async (p: Page, nombre: string) => {
  const r = await api(p, "/api/negocios", "POST", {
    opId: crypto.randomUUID(),
    nombre,
    empresa: { identificadorTributario: rucDePrueba(), paisCodigo: "PE" },
    local: {
      nombre: "Local principal",
      direccion: "Jr. Los Pinos 880",
      distrito: "Comas",
      zonaHoraria: "America/Lima",
    },
  });
  expect(r.estado, JSON.stringify(r.datos)).toBe(201);
};
const titulo = (p: Page) =>
  expect(p.getByRole("heading", { level: 1, name: texto("talento.negocio.titulo") })).toBeVisible();

test("RF-TAL-54: lo que se escribe mientras se guarda no se pierde", async ({ page }) => {
  await entrarComo(page, perfilDe(PERSONAS.fichaEscribeAlGuardar));
  await abrirNegocio(page, "Negocio A1");
  await page.goto("/negocio");
  await titulo(page);
  await page.route(`**${RUTA}`, async (r) => {
    if (r.request().method() === "PUT") await new Promise((s) => setTimeout(s, 1500));
    await r.continue();
  });
  await campo(page, "desde_anio").fill("2014");
  await guardar(page);
  await campo(page, "frase").fill("Escrita mientras guardaba.");
  await expect(page.getByText(texto("talento.negocio.guardado"))).toBeVisible();
  await expect(campo(page, "frase")).toHaveValue("Escrita mientras guardaba.", { timeout: 1000 });
});

test("RF-TAL-54: lo que se escribe mientras se cancela no se pierde", async ({ page }) => {
  await entrarComo(page, perfilDe(PERSONAS.fichaEscribeAlCancelar));
  await abrirNegocio(page, "Negocio A2");
  const id = crypto.randomUUID();
  const { datos } = await api<FichaDelNegocio>(page, RUTA);
  // La ficha con algo en espera, y el cancelar que responde sin nada en espera.
  await page.route(`**${RUTA}`, (r) =>
    r.fulfill({
      json: {
        ...datos,
        version: 2,
        enEspera: { id, nombre: "Nombre nuevo", frase: null, desde: new Date().toISOString() },
      },
    }),
  );
  await page.route(`**${RUTA}/cambios/${id}/cancelar`, async (r) => {
    await new Promise((s) => setTimeout(s, 1500));
    await r.fulfill({ json: { ...datos, version: 3 } });
  });
  await page.goto("/negocio");
  await titulo(page);
  await page.getByRole("button", { name: texto("talento.negocio.espera.cancelar") }).click();
  await campo(page, "desde_anio").fill("2014");
  await expect(page.getByText(texto("talento.negocio.espera.cancelado"))).toBeVisible();
  await expect(campo(page, "desde_anio")).toHaveValue("2014", { timeout: 1000 });
});

for (const como of ["otra cuenta", "otro negocio"] as const)
  test(`RF-TAL-54 ${como}: si cambia justo antes de guardar, no se guarda en el otro`, async ({
    page,
    context,
  }) => {
    await entrarComo(
      page,
      perfilDe(
        como === "otra cuenta" ? PERSONAS.fichaCambiaDeCuenta : PERSONAS.fichaCambiaDeNegocio,
      ),
    );
    await abrirNegocio(page, "Negocio Uno");
    await page.goto("/negocio");
    await titulo(page);
    await campo(page, "desde_anio").fill("2014");
    const antes = (await api<{ id: string }>(page, "/api/negocio")).datos.id;
    let cambiada = false;
    await page.route(`**${RUTA}`, async (r) => {
      if (cambiada || r.request().method() !== "PUT") return r.continue();
      cambiada = true;
      const otra = await context.newPage();
      if (como === "otra cuenta") await entrarComo(otra, perfilDe(PERSONAS.fichaCambiaDeCuentaDos));
      else await otra.goto("/cuenta");
      await abrirNegocio(otra, "Negocio Dos");
      await r.continue();
    });
    const put = page.waitForResponse((r) => r.request().method() === "PUT", { timeout: 20_000 });
    await guardar(page);
    await put.catch(() => null);
    await page.unrouteAll({ behavior: "wait" });
    // El negocio abierto ya es el otro: lo que se lea abajo es suyo.
    expect((await api<{ id: string }>(page, "/api/negocio")).datos.id).not.toBe(antes);
    const { datos } = await api<FichaDelNegocio>(page, RUTA);
    expect({ nombre: datos.nombre, version: datos.version, anio: datos.desdeAnio }).toEqual({
      nombre: "Negocio Dos",
      version: 0,
      anio: null,
    });
  });

test("RF-TAL-54, RF-TAL-10: si guardar nota que entró otra cuenta, «Atrás» no muestra lo de la primera", async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await entrarComo(page, perfilDe(PERSONAS.fichaVuelveAtras));
  await abrirNegocio(page, "Negocio Secreto Uno");
  await page.goto("/cuenta");
  const main = page.getByRole("main");
  await expect(main).toContainText("Negocio Secreto Uno");
  await main.getByRole("link", { name: texto("talento.negocio.titulo") }).click();
  await titulo(page);
  const otra = await context.newPage();
  await entrarComo(otra, perfilDe(PERSONAS.fichaVuelveAtrasDos));
  await abrirNegocio(otra, "Negocio Dos");
  await guardar(page);
  await expect(campo(page, "nombre")).toHaveValue("Negocio Dos");
  await page.route(/\/api\//, async (r) => {
    await new Promise((s) => setTimeout(s, 3000));
    await r.continue();
  });
  await page.goBack();
  for (let i = 0; i < 8; i++) {
    await page.waitForTimeout(200);
    expect(await main.getByText("Negocio Secreto Uno").count()).toBe(0);
  }
});

test("RF-TAL-54: tocar «Cancelar» mientras se guarda no borra lo escrito", async ({ page }) => {
  await entrarComo(page, perfilDe(PERSONAS.fichaCancelaAlGuardar));
  await abrirNegocio(page, "Negocio A6");
  const id = crypto.randomUUID();
  const { datos } = await api<FichaDelNegocio>(page, RUTA);
  const espera = {
    ...datos,
    version: 2,
    enEspera: { id, nombre: "Nombre nuevo", frase: null, desde: new Date().toISOString() },
  };
  let cancelado = false;
  let responder = () => {};
  const guardando = new Promise<void>((s) => {
    responder = s;
  });
  await page.route(`**${RUTA}`, async (r) => {
    if (r.request().method() === "GET")
      return r.fulfill({ json: cancelado ? { ...datos, version: 3 } : espera });
    await guardando;
    // Como el servidor: la versión ya subió con la cancelación.
    return r.fulfill({
      status: 409,
      contentType: "application/problem+json",
      json: { clave: "talento.errores.ficha.cambio" },
    });
  });
  await page.route(`**${RUTA}/cambios/${id}/cancelar`, async (r) => {
    cancelado = true;
    await r.fulfill({ json: { ...datos, version: 3 } });
  });
  await page.goto("/negocio");
  await titulo(page);
  await campo(page, "nombre").fill("El que quiero de verdad");
  await guardar(page);
  // Mientras se guarda no se puede cancelar; después sí, y lo escrito sin guardar se queda.
  const cancelar = page.getByRole("button", { name: texto("talento.negocio.espera.cancelar") });
  await expect(cancelar).toBeDisabled();
  responder();
  await cancelar.click();
  // Se mira con la cancelación ya hecha: antes de su respuesta el campo todavía no cambia.
  await expect(page.getByText(texto("talento.negocio.espera.cancelado"))).toBeVisible();
  await expect(campo(page, "nombre")).toHaveValue("El que quiero de verdad");
});

for (const como of ["se cancela", "el equipo ya lo resolvió"] as const)
  test(`RF-TAL-54: si ${como}, la frase escrita sin guardar se queda y el nombre que esperaba vuelve al de hoy`, async ({
    page,
  }) => {
    await entrarComo(
      page,
      perfilDe(
        como === "se cancela" ? PERSONAS.fichaCancelaConAlgoEscrito : PERSONAS.fichaYaResuelta,
      ),
    );
    await abrirNegocio(page, "Negocio A7");
    const id = crypto.randomUUID();
    const { datos } = await api<FichaDelNegocio>(page, RUTA);
    const enEspera = {
      id,
      nombre: "Nombre nuevo",
      frase: "La que esperaba.",
      desde: new Date().toISOString(),
    };
    let yaNoEspera = false;
    await page.route(`**${RUTA}`, (r) =>
      r.fulfill({
        json: yaNoEspera ? { ...datos, version: 3 } : { ...datos, version: 2, enEspera },
      }),
    );
    await page.route(`**${RUTA}/cambios/${id}/cancelar`, async (r) => {
      yaNoEspera = true;
      if (como === "se cancela") return r.fulfill({ json: { ...datos, version: 3 } });
      return r.fulfill({
        status: 409,
        contentType: "application/problem+json",
        json: { clave: "talento.errores.ficha.ya_resuelto" },
      });
    });
    await page.goto("/negocio");
    await titulo(page);
    await expect(campo(page, "nombre")).toHaveValue("Nombre nuevo");
    await campo(page, "frase").fill("Otra, sin guardar.");
    const cancelar = page.getByRole("button", { name: texto("talento.negocio.espera.cancelar") });
    await cancelar.click();
    await expect(cancelar).toHaveCount(0);
    await expect(campo(page, "nombre")).toHaveValue("Negocio A7");
    await expect(campo(page, "frase")).toHaveValue("Otra, sin guardar.");
  });

// El editor de avisos de punta a punta, en Chromium a 375 px (RF-TAL-03): la
// dueña escribe una opción por hora con sus horas y sus días por semana. Si las
// horas no caben en los días, la pantalla lo dice antes de mandar nada. Con 40
// horas en 5 días, S/ 5.13 la hora queda bajo el mínimo del mes (con 4 horas o
// más al día cuenta el mes entero) y el sueldo lo dice; con S/ 5.98 el aviso
// sale a la revisión del equipo. El editor con sus errores, sin faltas de axe
// en claro y en oscuro (RF-TAL-19).
//
// Las ayudas (entrar con el Google falso, pedir a la API) son las de
// reportar.e2e.ts.
import AxeBuilder from "@axe-core/playwright";
import { RUC_DE_PRUEBA } from "@coddvisor/pais-pe";
import { texto } from "@coddvisor/textos";
import { expect, type Page, test } from "@playwright/test";
import { ORIGEN, PERSONAS } from "./personas.ts";

async function alServidor(ruta: string, cuerpo: unknown): Promise<unknown> {
  const r = await fetch(`${ORIGEN}${ruta}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(cuerpo),
  });
  return r.json();
}

/** Entra con el Google falso: vuelve al servidor con un código de un solo uso. */
async function entrarComo(page: Page, correo: string, nombre: string) {
  const perfil = {
    sub: `sub-${crypto.randomUUID()}`,
    email: correo,
    email_verified: true,
    name: nombre,
  };
  await page.route("https://accounts.google.com/**", async (ruta) => {
    const pedido = new URL(ruta.request().url());
    const { codigo } = (await alServidor("/__prueba/codigo", perfil)) as { codigo: string };
    const vuelta = new URL(pedido.searchParams.get("redirect_uri") ?? "");
    vuelta.searchParams.set("code", codigo);
    vuelta.searchParams.set("state", pedido.searchParams.get("state") ?? "");
    await ruta.fulfill({ status: 302, headers: { location: vuelta.toString() } });
  });
  await page.goto("/entrar");
  await page.getByRole("button", { name: texto("talento.entrar.boton") }).click();
  await expect(page).toHaveURL(/\/cuenta$/);
}

/** Abre su negocio con el RUC activo de prueba y vuelve a su cuenta. */
async function abrirNegocio(page: Page, razonSocial: string) {
  await page.getByRole("link", { name: texto("talento.cuenta.abrir_negocio") }).click();
  await page.getByLabel(texto("talento.abrir.ruc")).fill(RUC_DE_PRUEBA.activo);
  await page.getByLabel(texto("talento.abrir.razon_social")).fill(razonSocial);
  await page.getByLabel(texto("talento.abrir.direccion")).fill("Calle de Prueba 123");
  await page.getByLabel(texto("talento.abrir.distrito")).fill("San Juan de Lurigancho");
  await page.getByRole("button", { name: texto("talento.abrir.enviar") }).click();
  await expect(
    page.getByRole("region", { name: texto("talento.cuenta.su_negocio") }),
  ).toBeVisible();
}

/** Lo que la página anota de cada pedido que escribe un aviso. */
interface Vigilada {
  escrituras: string[];
  retener: boolean;
  soltar: () => void;
}

/**
 * Anota en la página cada pedido que escribe un aviso, en el momento en que
 * sale. Con `retener`, el próximo espera hasta `soltar`: así la prueba actúa
 * mientras el editor espera, sin depender de lo rápida que sea la máquina.
 */
async function vigilarEscrituras(page: Page) {
  await page.evaluate(() => {
    const w = window as unknown as Vigilada;
    const original = window.fetch;
    w.escrituras = [];
    w.retener = false;
    w.soltar = () => {};
    window.fetch = async (entrada, opciones) => {
      const metodo = opciones?.method ?? "GET";
      const ruta = String(entrada);
      if (metodo !== "GET" && ruta.startsWith("/api/talento/avisos")) {
        w.escrituras.push(`${metodo} ${ruta}`);
        if (w.retener) {
          w.retener = false;
          await new Promise<void>((listo) => {
            w.soltar = listo;
          });
        }
      }
      return original(entrada, opciones);
    };
  });
}
const retener = (page: Page) =>
  page.evaluate(() => {
    (window as unknown as Vigilada).retener = true;
  });
const soltar = (page: Page) => page.evaluate(() => (window as unknown as Vigilada).soltar());
const escrituras = (page: Page) => page.evaluate(() => (window as unknown as Vigilada).escrituras);

/**
 * Detiene la lectura del aviso, lo último que pide su página al abrirse, hasta
 * la función que devuelve: así la prueba mira la pantalla mientras esa página
 * carga, sin depender de lo rápida que sea la máquina.
 */
async function retenerLaLectura(page: Page) {
  let soltarla = () => {};
  const suelta = new Promise<void>((listo) => {
    soltarla = listo;
  });
  await page.route(/\/api\/talento\/avisos\/[0-9a-f-]{36}$/, async (ruta) => {
    if (ruta.request().method() === "GET") await suelta;
    await ruta.fallback();
  });
  return soltarla;
}

/** Cuántos botones de guardar y de publicar se pueden tocar en este momento. */
const aLaMano = (page: Page) =>
  Promise.all(
    ["talento.editor.guardar", "talento.editor.publicar"].map((clave) =>
      page.getByRole("button", { name: texto(clave), exact: true, disabled: false }).count(),
    ),
  );

/** axe sin faltas, en claro y en oscuro. */
async function sinFaltas(page: Page, nombre: string) {
  for (const modo of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: modo });
    await page.waitForFunction(() =>
      document.getAnimations().every((a) => a.playState !== "running"),
    );
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
      .analyze();
    expect(
      violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`),
      `${nombre}, ${modo}`,
    ).toEqual([]);
  }
  await page.emulateMedia({ colorScheme: "light" });
}

test("RF-TAL-03: en el editor, 40 horas en 5 días a S/ 5.13 la hora quedan bajo el mínimo; a S/ 5.98 el aviso sale", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const { correo, nombre } = PERSONAS.duenaEditor;
  await entrarComo(page, correo, nombre);
  await abrirNegocio(page, "Bodega del Editor S.A.C.");

  // 1. La opción por hora, con más horas de las que caben en 2 días: lo dice la pantalla.
  await page.goto("/avisos/nuevo");
  await page.getByLabel(texto("talento.editor.puesto")).fill("Ayudante de bodega");
  await page.getByLabel(texto("talento.editor.sueldo")).fill("5.13");
  await page.getByLabel(texto("talento.editor.unidad")).selectOption({
    label: texto("talento.unidades.hora"),
  });
  const horas = page.getByLabel(texto("talento.editor.horas"));
  const dias = page.getByLabel(texto("talento.editor.dias"));
  await horas.fill("49");
  await dias.fill("2");
  const publicar = page.getByRole("button", { name: texto("talento.editor.publicar") });
  await publicar.click();
  await expect(
    page.getByText(texto("talento.editor.horas_de_mas.varios_dias", { dias: "2", horas: "48" })),
  ).toBeVisible();
  await expect(horas).toBeFocused();

  // 2. 40 horas en 5 días: 8 horas al día, y S/ 5.13 la hora no alcanza el mínimo del mes.
  await horas.fill("40");
  await dias.fill("5");
  await publicar.click();
  await expect(page.getByText(texto("talento.editor.bajo_el_minimo"))).toBeVisible();
  await expect(page.getByText(texto("talento.errores.bajo_el_minimo"))).toBeVisible();
  await sinFaltas(page, "editor con el sueldo bajo el mínimo");

  // 3. Con S/ 5.98 la hora alcanza: el primer aviso va a la revisión del equipo.
  await page.getByLabel(texto("talento.editor.sueldo")).fill("5.98");
  await publicar.click();
  await expect(page).toHaveURL(/\/avisos$/);
  await expect(page.getByText("Ayudante de bodega")).toBeVisible();
});

test("RF-TAL-03: el editor hace una cosa a la vez: mientras guarda, «Ir» en un campo no publica, y mientras publica, guardar no hace nada", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const { correo, nombre } = PERSONAS.duenaEditorOcupado;
  await entrarComo(page, correo, nombre);
  await abrirNegocio(page, "Bodega del Editor Ocupado S.A.C.");

  // Un aviso que se puede publicar, guardado una vez: desde aquí, cada pedido
  // lleva la versión del aviso.
  await page.goto("/avisos/nuevo");
  const puesto = page.getByLabel(texto("talento.editor.puesto"));
  await puesto.fill("Ayudante de almacén");
  await page.getByLabel(texto("talento.editor.sueldo")).fill("5.98");
  await page.getByLabel(texto("talento.editor.unidad")).selectOption({
    label: texto("talento.unidades.hora"),
  });
  await page.getByLabel(texto("talento.editor.horas")).fill("40");
  await page.getByLabel(texto("talento.editor.dias")).fill("5");
  const guardar = page.getByRole("button", { name: texto("talento.editor.guardar") });
  const soltarLaLectura = await retenerLaLectura(page);
  await guardar.click();

  // 0. Guardado, el aviso nuevo pasa a su página, que monta otro editor. Mientras
  // esa página carga, el editor de antes sigue ocupado: no deja a la mano un
  // «Guardar» ni un «Publicar» (ni la tecla «Ir») que mande un pedido que se
  // pierda o salga dos veces. Se mira una vez, en el momento: pasado un segundo,
  // la página dice que está cargando y ya no hay editor.
  await expect(page).toHaveURL(/\/avisos\/[0-9a-f-]{36}$/);
  expect(await aLaMano(page)).toEqual([0, 0]);
  soltarLaLectura();
  // El editor nuevo dice que quedó guardado, y desde ahí se sigue.
  await expect(
    page.getByRole("heading", { name: texto("talento.editor.titulo_editar"), exact: true }),
  ).toBeVisible();
  await expect(page.getByText(texto("talento.editor.guardado"))).toBeVisible();
  await expect(guardar).toBeEnabled();
  const ruta = `/api/talento/avisos/${new URL(page.url()).pathname.split("/").at(-1)}`;
  await vigilarEscrituras(page);

  // 1. Mientras guarda, la tecla «Ir» del teclado (Enter) en un campo no manda a publicar.
  await retener(page);
  await guardar.click();
  await expect(page.getByRole("button", { name: texto("talento.editor.guardando") })).toBeVisible();
  await puesto.press("Enter");
  expect(await escrituras(page)).toEqual([`PUT ${ruta}`]);
  await soltar(page);
  await expect(page.getByText(texto("talento.editor.guardado"))).toBeVisible();

  // 2. Mientras publica, tocar «Guardar sin publicar» no hace nada.
  await retener(page);
  await page.getByRole("button", { name: texto("talento.editor.publicar") }).click();
  await expect(
    page.getByRole("button", { name: texto("talento.editor.publicando") }),
  ).toBeVisible();
  await guardar.click({ force: true });
  expect(await escrituras(page)).toEqual([`PUT ${ruta}`, `PUT ${ruta}`]);
  await soltar(page);

  // Se guardó dos veces, cada una cuando se pidió, y se publicó una sola.
  await expect(page).toHaveURL(/\/avisos$/);
  expect(await escrituras(page)).toEqual([`PUT ${ruta}`, `PUT ${ruta}`, `POST ${ruta}/publicar`]);
});

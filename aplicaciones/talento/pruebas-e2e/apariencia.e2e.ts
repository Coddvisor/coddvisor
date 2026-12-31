// R35: elegir cómo se ve Talento en «Mi cuenta» (RF-TAL-43). De fábrica se ve claro; lo elegido cambia al tocarlo, vale
// en todas las páginas, se guarda solo en el dispositivo y se pone antes de pintar.
import { texto } from "@coddvisor/textos/pruebas";
import { expect, type Page, test } from "@playwright/test";
import { APARIENCIAS, type Apariencia, CLAVE } from "../src/apariencia.ts";
import { entrarComo, perfilDe } from "./escenario.ts";
import { ORIGEN, PERSONAS } from "./personas.ts";
import { revisarConAxe, revisarReglasVisuales } from "./revisar.ts";

const pildora = (page: Page, cual: Apariencia) =>
  page
    .getByRole("region", { name: texto("talento.apariencia.titulo") })
    .getByRole("radio", { name: texto(`talento.apariencia.${cual}`), exact: true });

/** Cómo se ve la página de verdad: lo que calcula el navegador, no el atributo. */
const seVe = (page: Page) =>
  page.evaluate(() => getComputedStyle(document.documentElement).colorScheme);

test("RF-TAL-43: elegir oscuro cambia al tocarlo, sigue en cada página y al salir, y no va al servidor", async ({
  page,
}) => {
  // Su dispositivo está en oscuro, y aun así Talento abre claro.
  await page.emulateMedia({ colorScheme: "dark" });
  await entrarComo(page, perfilDe(PERSONAS.aparienciaElige));
  expect(await seVe(page)).toBe("light");
  await expect(pildora(page, "claro")).toBeChecked();
  await page.emulateMedia({ colorScheme: "light" });

  const pedidos: string[] = [];
  page.on("request", (r) =>
    pedidos.push(`${r.url()} ${JSON.stringify(r.headers())} ${r.postData() ?? ""}`),
  );
  await pildora(page, "oscuro").check();
  await expect.poll(() => seVe(page)).toBe("dark");
  expect(pedidos).toEqual([]);

  await page.reload();
  await expect(pildora(page, "oscuro")).toBeChecked();
  expect(await seVe(page)).toBe("dark");
  await page.goto("/perfil");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(await seVe(page)).toBe("dark");

  await page.goto("/cuenta");
  await page.getByRole("button", { name: texto("talento.cuenta.salir") }).click();
  await expect(page).toHaveURL(`${ORIGEN}/`);
  expect(await seVe(page)).toBe("dark");
  await page.goto("/entrar");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(await seVe(page)).toBe("dark");
  expect(pedidos.filter((p) => p.includes(CLAVE) || p.includes('"oscuro"'))).toEqual([]);
});

test("RF-TAL-43: la página ya abre oscura, antes de que llegue el programa", async ({ page }) => {
  await page.goto("/");
  await page.evaluate((k) => localStorage.setItem(k, "oscuro"), CLAVE);
  // El programa de la web no llega nunca: solo queda lo que corre antes de pintar.
  await page.route(/\/assets\/index-[^/]+\.js$/, () => {});
  await page.goto("/", { waitUntil: "commit" });
  await page.waitForFunction(() => document.styleSheets.length > 0 && document.body !== null);
  expect(await seVe(page)).toBe("dark");
  await expect(page.locator("#raiz")).toBeEmpty();
});

test("RF-TAL-43: un valor que no es de la lista se ve claro", async ({ page }) => {
  await page.goto("/");
  await page.evaluate((k) => localStorage.setItem(k, "morado"), CLAVE);
  await page.emulateMedia({ colorScheme: "dark" });
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(await seVe(page)).toBe("light");
});

test("RF-TAL-43, RF-TAL-19: igual que el dispositivo cambia con él sin recargar, y las tres se eligen con el teclado", async ({
  page,
}) => {
  await entrarComo(page, perfilDe(PERSONAS.aparienciaDispositivo));
  await pildora(page, "claro").focus();
  for (const cual of APARIENCIAS) {
    await expect(pildora(page, cual)).toBeChecked();
    await expect(page.getByText(texto(`talento.apariencia.${cual}_ayuda`))).toBeVisible();
    await revisarReglasVisuales(page, `Apariencia, ${cual}`);
    await revisarConAxe(page, `Apariencia, ${cual}`);
    if (cual !== "dispositivo") await page.keyboard.press("ArrowRight");
  }
  await page.emulateMedia({ colorScheme: "dark" });
  await expect.poll(() => seVe(page)).toBe("dark");
  await page.emulateMedia({ colorScheme: "light" });
  await expect.poll(() => seVe(page)).toBe("light");
});

test("RF-TAL-43, RF-TAL-16: olvidar sus datos no cambia cómo se ve este dispositivo", async ({
  page,
}) => {
  await entrarComo(page, perfilDe(PERSONAS.aparienciaOlvida));
  await pildora(page, "oscuro").check();
  await page.getByRole("button", { name: texto("talento.olvidarme.boton") }).click();
  await page.getByRole("button", { name: texto("talento.olvidarme.si") }).click();
  await expect(page).toHaveURL(`${ORIGEN}/`);
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(await seVe(page)).toBe("dark");
});

test("RF-TAL-43: si el navegador no deja guardar, cambia igual y la tarjeta lo dice", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get: () => {
        throw new DOMException("cerrado", "SecurityError");
      },
    });
  });
  await entrarComo(page, perfilDe(PERSONAS.aparienciaSinGuardar));
  const aviso = page.getByText(texto("talento.apariencia.sin_guardar"));
  await expect(aviso).toHaveCount(0);
  await pildora(page, "oscuro").check();
  await expect.poll(() => seVe(page)).toBe("dark");
  await expect(aviso).toBeVisible();
  // La tarjeta no se contradice: ya no dice que se guarda.
  await expect(page.getByText(texto("talento.apariencia.oscuro_ayuda"))).toHaveCount(0);
  await revisarReglasVisuales(page, "Apariencia, sin guardar");
  await revisarConAxe(page, "Apariencia, sin guardar");
  // Sigue al pasar a otra página sin recargar.
  await page.getByRole("link", { name: texto("talento.cuenta.abrir_negocio") }).click();
  await expect(page).toHaveURL(/\/abrir-negocio$/);
  expect(await seVe(page)).toBe("dark");
});

test("RF-TAL-43: con dos pestañas abiertas, elegir en una cambia la otra sin recargar", async ({
  page,
}) => {
  await entrarComo(page, perfilDe(PERSONAS.aparienciaDosPestanas));
  const otra = await page.context().newPage();
  await otra.goto("/cuenta");
  await expect(pildora(otra, "claro")).toBeChecked();
  await pildora(page, "oscuro").check();
  await expect(pildora(otra, "oscuro")).toBeChecked();
  await expect.poll(() => seVe(otra)).toBe("dark");
});

// Su equipo y Reportar cuando en otra pestaña entra otra cuenta, con otro negocio (RF-TAL-18, RF-TAL-17):
// nada de lo que escribió, creó o leyó la primera se queda a la vista ni sale con la sesión de la segunda. A
// es quien estaba; B, quien entra después. El servidor va simulado.
import { texto } from "@coddvisor/textos/pruebas";
import { expect, type Page, type Route, test } from "@playwright/test";

const id = () => crypto.randomUUID();
const t = (c: string) => texto(`talento.integrantes.${c}`);
const ENLACE_DE_A = "https://talento.ejemplo.pe/invitacion#secreto-de-A";
const CLAVE_DE_A = "CLAVESECRETADEANA";
const encargado = { codigo: "encargado", clave: "identidad.roles.encargado", localId: null };
const persona = (nombre: string, mas = {}) => ({
  id: id(),
  cuentaId: id(),
  nombre,
  correo: `${nombre.split(" ")[0]?.toLowerCase()}@ejemplo.pe`,
  situacion: "activa",
  principal: false,
  esUsted: false,
  version: 1,
  roles: [encargado],
  ...mas,
});
const lado = (
  quien: string,
  negocio: string,
  vigente: boolean,
  equipo: string[],
  situacion = "activo",
) => ({
  cuenta: {
    id: id(),
    nombre: quien,
    correo: "x@ejemplo.pe",
    negocioActivo: id(),
    partesDelEquipo: [],
  },
  negocio: {
    id: id(),
    nombre: negocio,
    empresa: { identificadorTributario: "20000000001", paisCodigo: "PE" },
    locales: [{ id: id(), nombre: `Local de ${negocio}`, direccion: "Calle 1", distrito: "Comas" }],
  },
  vigente,
  situacion,
  equipo: equipo.map((n) => persona(n)),
  siguiente: null as string | null,
});
type Lado = ReturnType<typeof lado>;

async function simular(page: Page, primero: Lado) {
  const e = { hoy: primero, enviados: [] as { quien: string; ruta: string }[] };
  await page.route("**/api/cuenta", (r) => r.fulfill({ json: e.hoy.cuenta }));
  await page.route("**/api/negocio", (r) => r.fulfill({ json: e.hoy.negocio }));
  await page.route("**/api/negocio/permisos", (r) =>
    r.fulfill({
      json: {
        membresiaId: id(),
        principal: true,
        permisos: ["identidad.administrar", "identidad.invitar", "identidad.ver_integrantes"].map(
          (codigo) => ({ codigo, locales: null }),
        ),
        rolesQueDa: [
          { codigo: "encargado", clave: "identidad.roles.encargado", alcance: "negocio" },
        ],
        segundoPaso: { situacion: e.hoy.situacion, vigente: e.hoy.vigente },
      },
    }),
  );
  await page.route("**/api/negocio/integrantes?*", (r) =>
    r.fulfill({
      json: r.request().url().includes("cursor")
        ? { integrantes: [persona("Segunda PaginaDeA")], invitaciones: [], siguiente: null }
        : { integrantes: e.hoy.equipo, invitaciones: [], siguiente: e.hoy.siguiente },
    }),
  );
  const anotar = (r: Route) =>
    e.enviados.push({ quien: e.hoy.cuenta.nombre, ruta: new URL(r.request().url()).pathname });
  await page.route("**/api/negocio/invitaciones", (r) => {
    anotar(r);
    return r.fulfill({
      json: { id: id(), enlace: ENLACE_DE_A, venceEn: new Date().toISOString() },
    });
  });
  await page.route("**/api/negocio/locales", (r) => {
    anotar(r);
    return r.fulfill({ json: { id: id() } });
  });
  await page.route("**/api/negocio/integrantes/*/*", (r) => {
    anotar(r);
    return r.fulfill({ json: {} });
  });
  await page.route("**/api/cuenta/segundo-paso", (r) => {
    e.hoy.vigente = true;
    return r.fulfill({ json: {} });
  });
  await page.route("**/api/cuenta/segundo-paso/app", (r) =>
    r.fulfill({ json: { direccion: `otpauth://totp/x?secret=${CLAVE_DE_A}` } }),
  );
  await page.goto("/negocio/equipo");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(t("titulo"));
  return e;
}
/** En otra pestaña entra otra persona; al volver, la web lo lee. */
async function cambiaA(page: Page, e: { hoy: Lado }, otro: Lado) {
  e.hoy = otro;
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect.poll(() => page.content()).toContain(otro.negocio.locales[0]?.nombre);
  await expect.poll(() => page.content()).toContain(otro.cuenta.nombre);
}
const abrir = (page: Page, b: string) =>
  page.getByRole("button", { name: t(b), exact: true }).click();
async function invitar(page: Page) {
  await abrir(page, "invitar");
  await page.getByLabel(t("correo")).fill("nuevo@ejemplo.pe");
  await abrir(page, "crear_invitacion");
  await expect(page.getByText(ENLACE_DE_A)).toBeVisible();
}

test("RF-TAL-18: el enlace que creó A no le reaparece a B cuando B da su segundo paso", async ({
  page,
}) => {
  const e = await simular(page, lado("Ana Uno", "NegocioA", true, ["Luis Ramos"]));
  await invitar(page);
  await cambiaA(page, e, lado("Beto Dos", "NegocioB", false, ["Olga Diaz"]));
  await expect(page.getByText(ENLACE_DE_A)).toHaveCount(0);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await abrir(page, "invitar");
  await page.locator("input[name=codigo]").fill("123456");
  await abrir(page, "seguir");
  await expect(page.locator("input[name=codigo]")).toHaveCount(0);
  await page.waitForTimeout(500);
  await expect(page.getByText(ENLACE_DE_A)).toHaveCount(0);
});
test("RF-TAL-18: la invitación de A que responde tarde no la ve B", async ({ page }) => {
  const e = await simular(page, lado("Ana Uno", "NegocioA", true, ["Luis Ramos"]));
  let soltar = () => {};
  const espera = new Promise<void>((r) => {
    soltar = r;
  });
  await page.route("**/api/negocio/invitaciones", async (r) => {
    await espera;
    await r.fulfill({ json: { id: id(), enlace: ENLACE_DE_A, venceEn: new Date().toISOString() } });
  });
  await abrir(page, "invitar");
  await page.getByLabel(t("correo")).fill("nuevo@ejemplo.pe");
  await abrir(page, "crear_invitacion");
  await cambiaA(page, e, lado("Beto Dos", "NegocioB", false, ["Olga Diaz"]));
  soltar();
  await page.waitForTimeout(500);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await abrir(page, "invitar");
  await page.locator("input[name=codigo]").fill("123456");
  await abrir(page, "seguir");
  await expect(page.locator("input[name=codigo]")).toHaveCount(0);
  await page.waitForTimeout(500);
  await expect(page.getByText(ENLACE_DE_A)).toHaveCount(0);
});
test("RF-TAL-18: el enlace de A no queda a la vista de B", async ({ page }) => {
  const e = await simular(page, lado("Ana Uno", "NegocioA", true, ["Luis Ramos"]));
  await invitar(page);
  await cambiaA(page, e, lado("Beto Dos", "NegocioB", true, ["Olga Diaz"]));
  await expect(page.getByText(ENLACE_DE_A)).toHaveCount(0);
});
test("RF-TAL-18: la clave de la app de códigos de A no queda a la vista de B", async ({ page }) => {
  const e = await simular(page, lado("Ana Uno", "NegocioA", false, ["Luis Ramos"], "sin_anotar"));
  await abrir(page, "invitar");
  await page.getByRole("button", { name: texto("talento.equipo.anotar") }).click();
  await expect(page.getByText(CLAVE_DE_A)).toBeVisible();
  await cambiaA(page, e, lado("Beto Dos", "NegocioB", false, ["Olga Diaz"], "sin_anotar"));
  await expect(page.getByText(CLAVE_DE_A)).toHaveCount(0);
});
test("RF-TAL-18: la segunda página del equipo de A no queda en la lista de B", async ({ page }) => {
  const a = lado("Ana Uno", "NegocioA", true, ["Luis Ramos"]);
  a.siguiente = "c1";
  const e = await simular(page, a);
  await abrir(page, "mas");
  await expect(page.getByText("Segunda PaginaDeA").first()).toBeVisible();
  await cambiaA(page, e, lado("Beto Dos", "NegocioB", true, ["Olga Diaz"]));
  await expect(page.getByText("Segunda PaginaDeA")).toHaveCount(0);
});
test("RF-TAL-18: el mensaje con el nombre de alguien de A no queda a la vista de B", async ({
  page,
}) => {
  const e = await simular(page, lado("Ana Uno", "NegocioA", true, ["Luis Ramos"]));
  await page.getByRole("button", { name: "Luis Ramos" }).click();
  await abrir(page, "suspender");
  const dicho = texto("talento.integrantes.suspendido", { nombre: "Luis Ramos" });
  await expect(page.getByText(dicho)).toBeVisible();
  await cambiaA(page, e, lado("Beto Dos", "NegocioB", true, ["Olga Diaz"]));
  await expect(page.getByText(dicho)).toHaveCount(0);
});
test("RF-TAL-18: el correo que escribió A no sale con la cuenta de B", async ({ page }) => {
  const e = await simular(page, lado("Ana Uno", "NegocioA", true, ["Luis Ramos"]));
  await abrir(page, "invitar");
  await page.getByLabel(t("correo")).fill("nuevo@ejemplo.pe");
  await cambiaA(page, e, lado("Beto Dos", "NegocioB", true, ["Olga Diaz"]));
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(e.enviados).toEqual([]);
});
test("RF-TAL-18: el local que escribió A no se suma al negocio de B", async ({ page }) => {
  const e = await simular(page, lado("Ana Uno", "NegocioA", true, ["Luis Ramos"]));
  await abrir(page, "sumar_local");
  await page.getByLabel(t("local_nombre")).fill("Local secreto de A");
  await page.getByLabel(texto("talento.abrir.direccion")).fill("Calle de A 1");
  await page.getByLabel(texto("talento.abrir.distrito")).fill("Comas");
  await cambiaA(page, e, lado("Beto Dos", "NegocioB", true, ["Olga Diaz"]));
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(e.enviados).toEqual([]);
});
test("RF-TAL-18: de una persona a otra del equipo, y cerrar y abrir, no arrastra nada", async ({
  page,
}) => {
  await simular(page, lado("Ana Uno", "NegocioA", true, ["Luis Ramos", "Olga Diaz"]));
  await page.route("**/api/negocio/integrantes/*/*", (r) => r.fulfill({ status: 500, json: {} }));
  await page.getByRole("button", { name: "Luis Ramos" }).click();
  await abrir(page, "suspender");
  await expect(page.getByRole("dialog").getByRole("alert")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Olga Diaz" }).click();
  const d = page.getByRole("dialog", { name: "Olga Diaz" });
  await expect(d.getByRole("alert")).toHaveCount(0);
  await expect(d).not.toContainText("luis@ejemplo.pe");
  await page.keyboard.press("Escape");
  await invitar(page);
  await page.keyboard.press("Escape");
  await expect(page.getByText(ENLACE_DE_A)).toHaveCount(0);
  await abrir(page, "invitar");
  await expect(page.getByText(ENLACE_DE_A)).toHaveCount(0);
  await expect(page.getByLabel(t("correo"))).toHaveValue("");
});
for (const caso of ["elegido", "recibido"] as const)
  test(`RF-TAL-17: el motivo ${caso} de A no queda para B`, async ({ page }) => {
    const ID = id();
    let cuenta = {
      id: id(),
      nombre: "Ana Uno",
      correo: "a@ejemplo.pe",
      negocioActivo: null,
      partesDelEquipo: [],
    };
    const enviados: Record<string, unknown>[] = [];
    await page.route("**/api/cuenta", (r) => r.fulfill({ json: cuenta }));
    await page.route(`**/api/talento/publico/avisos/${ID}`, (r) =>
      r.fulfill({
        json: {
          id: ID,
          direccion: ID,
          puesto: "Ayudante",
          oficio: "cocina",
          distrito: "Comas",
          publicadoEn: new Date().toISOString(),
          venceEn: new Date().toISOString(),
          numeroDeVersion: 1,
          tareas: "x",
          pideExperiencia: false,
          nombrePublico: "Negocio",
          rucActivoYHabido: true,
          opciones: [
            {
              id: id(),
              sueldo: "1300.00",
              moneda: "PEN",
              unidad: "mes",
              horasPorSemana: 48,
              diasPorSemana: 6,
              personas: 1,
            },
          ],
        },
      }),
    );
    await page.route(`**/api/talento/publico/avisos/${ID}/reportes`, (r) => {
      enviados.push(r.request().postDataJSON());
      return r.fulfill({ json: { recibido: true } });
    });
    await page.goto(`/aviso/${ID}`);
    await page.getByRole("button", { name: texto("talento.reportes.boton") }).click();
    const d = page.getByRole("dialog");
    await d.getByRole("radio").first().check();
    if (caso === "recibido") {
      await d.getByRole("button", { name: texto("talento.reportes.si") }).click();
      await expect(page.getByText(texto("talento.reportes.recibido"))).toBeVisible();
      expect(Object.keys(enviados[0] ?? {}).sort()).toEqual(["motivo", "opId"]);
    }
    cuenta = { ...cuenta, id: id(), nombre: "Beto Dos" };
    await page.evaluate(() => window.dispatchEvent(new Event("focus")));
    await expect.poll(() => page.content()).toContain("Beto Dos");
    await page.waitForTimeout(500);
    if (caso === "recibido")
      await expect(page.getByText(texto("talento.reportes.recibido"))).toHaveCount(0);
    else expect(await page.locator('dialog input[type="radio"]:checked').count()).toBe(0);
  });

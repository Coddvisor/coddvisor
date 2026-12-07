// Coddvisor Talento de punta a punta, en Chromium a 375 px: abrir el inicio sin
// cuenta, entrar con Google (el falso), ver su cuenta, abrir su negocio,
// volver y verlo, y salir. Además, los dos errores de la entrada y la revisión
// de cada página con axe, en claro y en oscuro.
//
// Google es el falso de las pruebas de identidad: el navegador nunca llega a
// accounts.google.com. La prueba atiende esa dirección y vuelve al servidor con
// un código de un solo uso, como lo haría Google.
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { texto } from "@coddvisor/textos";
import { expect, type Page, test } from "@playwright/test";
import { ORIGEN, PERSONAS } from "./personas.ts";

interface Perfil {
  readonly sub: string;
  readonly email: string;
  readonly email_verified: boolean;
  readonly name: string;
}

const perfilDe = (p: { correo: string; nombre: string }, sub = crypto.randomUUID()): Perfil => ({
  sub: `sub-${sub}`,
  email: p.correo,
  email_verified: true,
  name: p.nombre,
});

async function alServidor(ruta: string, cuerpo: unknown): Promise<unknown> {
  const r = await fetch(`${ORIGEN}${ruta}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(cuerpo),
  });
  return r.json();
}

/** Hace de Google: la próxima vez que el navegador vaya a Google, vuelve con este perfil. */
async function googleDevuelve(page: Page, perfil: Perfil) {
  await page.unroute("https://accounts.google.com/**");
  await page.route("https://accounts.google.com/**", async (ruta) => {
    const pedido = new URL(ruta.request().url());
    const { codigo } = (await alServidor("/__prueba/codigo", perfil)) as { codigo: string };
    const vuelta = new URL(pedido.searchParams.get("redirect_uri") ?? "");
    vuelta.searchParams.set("code", codigo);
    vuelta.searchParams.set("state", pedido.searchParams.get("state") ?? "");
    await ruta.fulfill({ status: 302, headers: { location: vuelta.toString() } });
  });
}

async function entrarComo(page: Page, perfil: Perfil) {
  await googleDevuelve(page, perfil);
  await page.goto("/entrar");
  await page.getByRole("button", { name: texto("talento.entrar.boton") }).click();
}

/** Lo que toda página dice (RF-TAL-19). */
async function revisarMarco(page: Page) {
  await expect(page.getByRole("banner")).toContainText(texto("talento.marco.nombre"));
  await expect(page.getByRole("banner")).toContainText(texto("talento.marco.linea_privada"));
  await expect(
    page.getByRole("contentinfo").getByRole("link", { name: texto("talento.marco.libro") }),
  ).toHaveAttribute("href", texto("talento.marco.libro_direccion"));
}

test.afterEach(async () => {
  await alServidor("/__prueba/google-caido", { caido: false });
});

test("RF-TAL-02: sin cuenta abre el inicio, entra con Google, abre su negocio, lo ve y sale", async ({
  page,
}) => {
  const perfil = perfilDe(PERSONAS.recorrido);

  // 1. El inicio, sin cuenta.
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(texto("talento.inicio.titulo"));
  await page.getByRole("link", { name: texto("talento.inicio.entrar") }).click();
  await expect(page).toHaveURL(/\/entrar$/);

  // 2. Entra con Google.
  await googleDevuelve(page, perfil);
  await page.getByRole("button", { name: texto("talento.entrar.boton") }).click();

  // 3. Su cuenta, todavía sin negocio.
  await expect(page).toHaveURL(/\/cuenta$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(texto("talento.cuenta.titulo"));
  await expect(page.getByText(perfil.email)).toBeVisible();
  await expect(page.getByText(texto("talento.cuenta.sin_negocio_titulo"))).toBeVisible();

  // 4. Abre su negocio. Sin datos, la pantalla dice qué completar.
  await page.getByRole("link", { name: texto("talento.cuenta.abrir_negocio") }).click();
  await expect(page).toHaveURL(/\/abrir-negocio$/);
  await page.getByRole("button", { name: texto("talento.abrir.enviar") }).click();
  await expect(page.getByText(texto("talento.abrir.errores.obligatorio")).first()).toBeVisible();
  await expect(page).toHaveURL(/\/abrir-negocio$/);

  await page.getByLabel(texto("talento.abrir.razon_social")).fill("Bodega de Prueba S.A.C.");
  await page.getByLabel(texto("talento.abrir.ruc")).fill("20123456789");
  await expect(page.getByLabel(texto("talento.abrir.local_nombre"))).toHaveValue(
    texto("talento.abrir.local_nombre_sugerido"),
  );
  await page.getByLabel(texto("talento.abrir.direccion")).fill("Calle de Prueba 123");
  await page.getByLabel(texto("talento.abrir.distrito")).fill("150101");
  await expect(page.getByLabel(texto("talento.abrir.zona_horaria"))).toHaveValue("America/Lima");
  await page.getByRole("button", { name: texto("talento.abrir.enviar") }).click();

  // 5. Vuelve a su cuenta y ve su negocio, también al volver desde el inicio.
  const negocio = page.getByRole("region", { name: texto("talento.cuenta.su_negocio") });
  await expect(page).toHaveURL(/\/cuenta$/);
  await expect(negocio.getByRole("heading", { level: 2 })).toHaveText("Bodega de Prueba S.A.C.");
  await expect(negocio).toContainText("20123456789");
  await expect(negocio).toContainText("Calle de Prueba 123");
  await page.getByRole("link", { name: texto("talento.marco.nombre") }).click();
  await page.getByRole("link", { name: texto("talento.inicio.ir_a_cuenta") }).click();
  await expect(negocio.getByRole("heading", { level: 2 })).toHaveText("Bodega de Prueba S.A.C.");

  // 6. Sale: vuelve al inicio sin cuenta, y su cuenta ya no se abre.
  await page.getByRole("button", { name: texto("talento.cuenta.salir") }).click();
  await expect(page).toHaveURL(`${ORIGEN}/`);
  await expect(page.getByRole("link", { name: texto("talento.inicio.entrar") })).toBeVisible();
  await page.goto("/cuenta");
  await expect(page).toHaveURL(/\/entrar$/);
});

test("RF-TAL-01: si Google no responde, la pantalla lo dice y deja reintentar", async ({
  page,
}) => {
  const perfil = perfilDe(PERSONAS.caido);
  await alServidor("/__prueba/google-caido", { caido: true });
  await entrarComo(page, perfil);

  await expect(page).toHaveURL(/\/entrar\?error=/);
  await expect(page.getByRole("alert")).toHaveText(
    texto("identidad.entrar.errores.google_no_responde"),
  );
  await revisarMarco(page);

  // Google vuelve: el mismo botón entra.
  await alServidor("/__prueba/google-caido", { caido: false });
  await page.getByRole("button", { name: texto("talento.entrar.boton") }).click();
  await expect(page).toHaveURL(/\/cuenta$/);
});

test("RF-TAL-01: el mismo correo con otra cuenta de Google no se une, y la pantalla manda a soporte", async ({
  page,
}) => {
  await entrarComo(page, perfilDe(PERSONAS.soporte));
  await expect(page).toHaveURL(/\/cuenta$/);
  await page.getByRole("button", { name: texto("talento.cuenta.salir") }).click();
  await expect(page).toHaveURL(`${ORIGEN}/`);

  // El mismo correo llega con otro identificador de Google.
  await entrarComo(page, perfilDe(PERSONAS.soporte));
  await expect(page).toHaveURL(/\/entrar\?error=account_not_linked/);
  await expect(page.getByRole("alert")).toHaveText(
    texto("identidad.entrar.errores.cuenta_ya_existe"),
  );
});

test("RF-TAL-19: cada página dice Coddvisor Talento, la línea de servicio privado y el enlace al libro, sin faltas de axe", async ({
  page,
}) => {
  const capturas = process.env.CAPTURAS;
  if (capturas) mkdirSync(capturas, { recursive: true });

  const revisar = async (nombre: string) => {
    for (const modo of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme: modo });
      // Los colores cambian con su transición: axe mira cuando ya llegaron.
      await page.waitForFunction(() =>
        document.getAnimations().every((a) => a.playState !== "running"),
      );
      await revisarMarco(page);
      const { violations } = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
        .analyze();
      expect(
        violations.map(
          (v) =>
            `${v.id}: ${v.nodes.map((n) => `${n.target.join(" ")} ${n.failureSummary}`).join(", ")}`,
        ),
        `${nombre}, ${modo}`,
      ).toEqual([]);
      if (capturas)
        await page.screenshot({
          path: join(capturas, `${nombre}-${modo === "light" ? "claro" : "oscuro"}.png`),
          fullPage: true,
        });
    }
  };

  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await revisar("inicio");

  await page.goto("/entrar");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await revisar("entrar");

  await entrarComo(page, perfilDe(PERSONAS.paginas));
  await expect(page).toHaveURL(/\/cuenta$/);
  await revisar("cuenta");

  await page.getByRole("link", { name: texto("talento.cuenta.abrir_negocio") }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(texto("talento.abrir.titulo"));
  await revisar("abrir-negocio");
});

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
import { rucDePrueba } from "@coddvisor/pais-pe";
import { texto } from "@coddvisor/textos/pruebas";
import { expect, type Page, test } from "@playwright/test";
import { yaCargo } from "./mientras-carga.ts";
import { ORIGEN, PERSONAS } from "./personas.ts";
import {
  ponerModo,
  revisarBotonDeGoogle,
  revisarConAxe,
  revisarMarco,
  revisarReglasVisuales,
} from "./revisar.ts";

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

/** Llena el formulario de registrar el negocio, con el distrito por nombre. */
async function llenarNegocio(page: Page, razonSocial: string): Promise<string> {
  // Un RUC, un negocio (R10): cada negocio de prueba con el suyo.
  const ruc = rucDePrueba();
  await page.getByLabel(texto("talento.abrir.ruc")).fill(ruc);
  await page.getByLabel(texto("talento.abrir.razon_social")).fill(razonSocial);
  await page.getByLabel(texto("talento.abrir.direccion")).fill("Calle de Prueba 123");
  await page.getByLabel(texto("talento.abrir.distrito")).fill("San Juan de Lurigancho");
  return ruc;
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
  // El negocio llega desde el menú de la visita a su página y, desde ella, entra (R12, T44).
  await page
    .getByRole("link", { name: texto("talento.menu.para_negocios") })
    .first()
    .click();
  await expect(page).toHaveURL(/\/para-negocios$/);

  // 2. Entra con Google.
  await googleDevuelve(page, perfil);
  await page.getByRole("button", { name: texto("talento.entrar.boton") }).click();

  // 3. Su cuenta, todavía sin negocio.
  await expect(page).toHaveURL(/\/cuenta$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(texto("talento.menu.mi_cuenta"));
  await expect(page.getByText(perfil.email)).toBeVisible();
  await expect(page.getByText(texto("talento.cuenta.sin_negocio_titulo"))).toBeVisible();

  // 4. Registra su negocio. Sin datos, la pantalla dice qué completar y lleva
  // el foco al primer campo, que a 375 px queda fuera de la vista.
  await page.getByRole("link", { name: texto("talento.cuenta.abrir_negocio") }).click();
  await expect(page).toHaveURL(/\/abrir-negocio$/);
  await page.getByRole("button", { name: texto("talento.abrir.enviar") }).click();
  await expect(page.getByText(texto("talento.abrir.errores.obligatorio")).first()).toBeVisible();
  await expect(page.getByLabel(texto("talento.abrir.ruc"))).toBeFocused();
  await expect(page.getByRole("alert")).toHaveText(texto("talento.abrir.errores.faltan"));
  await expect(page).toHaveURL(/\/abrir-negocio$/);

  // La zona horaria no se pregunta: el Perú tiene una sola.
  await expect(page.getByLabel(texto("talento.abrir.zona_horaria"))).toHaveCount(0);
  await expect(page.getByLabel(texto("talento.abrir.local_nombre"))).toHaveValue(
    texto("talento.abrir.local_nombre_sugerido"),
  );
  const ruc = await llenarNegocio(page, "Bodega de Prueba S.A.C.");
  await page.getByRole("button", { name: texto("talento.abrir.enviar") }).click();

  // 5. Vuelve a su cuenta y ve su negocio, también al volver desde el inicio.
  const negocio = page.getByRole("region", { name: texto("talento.cuenta.su_negocio") });
  await expect(page).toHaveURL(/\/cuenta$/);
  await expect(negocio).toContainText("Bodega de Prueba S.A.C.");
  await expect(negocio).toContainText(texto("talento.cuenta.negocio_listo"));
  // Sus datos están en Mi negocio, a un toque (R46).
  await negocio.getByRole("link", { name: texto("talento.negocio.titulo") }).click();
  await expect(page).toHaveURL(/\/negocio$/);
  const principal = page.getByRole("main");
  await expect(principal).toContainText(ruc);
  await expect(principal).toContainText(texto("talento.abrir.local_nombre_sugerido"));
  await expect(principal).toContainText("Calle de Prueba 123");
  await expect(principal).toContainText("San Juan de Lurigancho");
  await page.getByRole("link", { name: texto("talento.marco.nombre") }).click();
  await page.goto("/para-negocios");
  // Quien ya entró no tiene a qué lado pasar: no se le ofrece volver a entrar (R12, T44).
  const aSuCuenta = page.getByRole("link", { name: texto("talento.para_negocios.ir_a_cuenta") });
  await expect(aSuCuenta).toBeVisible();
  await expect(page.getByRole("link", { name: texto("talento.entrar.persona") })).toHaveCount(0);
  await aSuCuenta.click();
  await expect(negocio).toContainText("Bodega de Prueba S.A.C.");

  // 6. Sale: vuelve al inicio sin cuenta, y su cuenta ya no se abre.
  await page.getByRole("button", { name: texto("talento.cuenta.salir") }).click();
  await expect(page).toHaveURL(`${ORIGEN}/`);
  await expect(
    page.getByRole("link", { name: texto("talento.menu.para_negocios") }).first(),
  ).toBeVisible();
  await page.goto("/cuenta");
  await expect(page).toHaveURL(/\/entrar$/);
});

test("RF-TAL-01 y EX-18: se entra con el botón de Google del catálogo, con su logo oficial y sin ámbar", async ({
  page,
}) => {
  await page.goto("/entrar");
  await revisarBotonDeGoogle(
    page.getByRole("button", { name: texto("talento.entrar.boton") }),
    "entrar",
  );
  // Las reglas de Google no lo dejan en ámbar: la acción principal es él, y no hay otra (EX-10).
  await expect(page.locator(".bg-primary")).toHaveCount(0);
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

  const capturar = async (nombre: string) => {
    if (capturas) await page.screenshot({ path: join(capturas, `${nombre}.png`), fullPage: true });
  };

  const revisar = async (nombre: string) => {
    await revisarReglasVisuales(page, nombre);
    // Axe en claro y en oscuro, a 375 y a 1280 px. Las capturas, en cada modo, a 375.
    await revisarConAxe(page, nombre);
    for (const modo of ["claro", "oscuro"] as const) {
      const volver = await ponerModo(page, modo);
      await revisarMarco(page);
      await capturar(`${nombre}-${modo}`);
      await volver();
    }
    // En la web también a 1280 (skill pantalla), en claro.
    if (capturas) {
      await page.setViewportSize({ width: 1280, height: 800 });
      await revisarReglasVisuales(page, `${nombre}, a 1280`);
      await capturar(`${nombre}-1280`);
      await page.setViewportSize({ width: 375, height: 812 });
    }
  };

  await page.goto("/");
  await yaCargo(page);
  await revisar("inicio");

  await page.goto("/entrar");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await revisar("entrar");

  await entrarComo(page, perfilDe(PERSONAS.paginas));
  await expect(page).toHaveURL(/\/cuenta$/);
  // Como las demás: se revisa cuando la página ya está, no apenas cambia la dirección.
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(texto("talento.menu.mi_cuenta"));
  await revisar("cuenta");

  await page.getByRole("link", { name: texto("talento.cuenta.abrir_negocio") }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(texto("talento.abrir.titulo"));
  await revisar("abrir-negocio");

  // Los estados: el formulario enviado vacío, con el foco en el primer campo...
  await page.getByRole("button", { name: texto("talento.abrir.enviar") }).click();
  await expect(page.getByLabel(texto("talento.abrir.ruc"))).toBeFocused();
  await revisar("abrir-negocio-faltan");

  // ...con «reducir movimiento», y la página que no existe, dentro del Marco.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/no-existe");
  await expect(page.getByRole("alert")).toHaveText(texto("identidad.errores.no_encontrado"));
  await revisar("no-existe");
  await page.emulateMedia({ reducedMotion: "no-preference" });
});

test("RF-TAL-19: si una página falla, el error sale dentro del Marco y deja reintentar", async ({
  page,
}) => {
  await entrarComo(page, perfilDe(PERSONAS.estados));
  await expect(page).toHaveURL(/\/cuenta$/);
  let fallar = true;
  await page.route("**/api/cuenta", (ruta) =>
    fallar ? ruta.fulfill({ status: 500, body: "" }) : ruta.fallback(),
  );
  await page.reload();
  await expect(page.getByRole("alert")).toHaveText(texto("identidad.errores.algo_fallo"));
  await revisarMarco(page);
  fallar = false;
  await page.getByRole("button", { name: texto("talento.error.reintentar") }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(texto("talento.menu.mi_cuenta"));
});

test("RF-TAL-02: si su negocio no se puede leer, la cuenta lo dice y no ofrece registrar otro", async ({
  page,
}) => {
  await entrarComo(page, perfilDe(PERSONAS.ilegible));
  await expect(page).toHaveURL(/\/cuenta$/);
  await page.getByRole("link", { name: texto("talento.cuenta.abrir_negocio") }).click();
  await llenarNegocio(page, "Pollería de Prueba S.A.C.");
  await page.getByRole("button", { name: texto("talento.abrir.enviar") }).click();
  await expect(
    page.getByRole("region", { name: texto("talento.cuenta.su_negocio") }),
  ).toBeVisible();

  await page.route("**/api/negocio", (ruta) => ruta.fulfill({ status: 500, body: "" }));
  await page.reload();
  await expect(page.getByRole("alert")).toHaveText(texto("identidad.errores.algo_fallo"));
  await expect(page.getByText(texto("talento.cuenta.sin_negocio_titulo"))).toHaveCount(0);
  await expect(page.getByRole("link", { name: texto("talento.cuenta.abrir_negocio") })).toHaveCount(
    0,
  );
  await revisarMarco(page);
});

test("RF-TAL-02: sin internet, el formulario dice que no recibió respuesta y conserva lo escrito", async ({
  page,
  context,
}) => {
  await entrarComo(page, perfilDe(PERSONAS.sinRed));
  await expect(page).toHaveURL(/\/cuenta$/);
  await page.getByRole("link", { name: texto("talento.cuenta.abrir_negocio") }).click();
  await llenarNegocio(page, "Bodega Sin Red S.A.C.");
  await context.setOffline(true);
  await page.getByRole("button", { name: texto("talento.abrir.enviar") }).click();
  await expect(page.getByRole("alert")).toHaveText(texto("talento.abrir.errores.sin_red"));
  await expect(page.getByLabel(texto("talento.abrir.razon_social"))).toHaveValue(
    "Bodega Sin Red S.A.C.",
  );
  if (process.env.CAPTURAS)
    await page.screenshot({
      path: join(process.env.CAPTURAS, "abrir-negocio-sin-red.png"),
      fullPage: true,
    });
  // Vuelve la red: el mismo botón lo registra.
  await context.setOffline(false);
  await page.getByRole("button", { name: texto("talento.abrir.enviar") }).click();
  await expect(page).toHaveURL(/\/cuenta$/);
  await expect(
    page.getByRole("region", { name: texto("talento.cuenta.su_negocio") }),
  ).toContainText("Bodega Sin Red S.A.C.");
});

// La entrada con Google (RF-NEG-01), de punta a punta: la web armada, el servidor
// del sistema y el Google falso. Cada prueba, en la computadora y a 375 píxeles.
import { expect, test } from "@playwright/test";
import { botonDeGoogle, enGoogleElige, entrarComo, sinFaltasDeAxe } from "./ayudas.ts";
import { PERSONAS } from "./ensayo/personas.ts";

const { rosa } = PERSONAS;

test("RF-NEG-01: Rosa entra con Google, ve su negocio y su nombre, y sale; «atrás» no muestra nada", async ({
  page,
}) => {
  // Abre la dirección a secas: sin sesión, llega a la entrada.
  await page.goto("/");
  await expect(page).toHaveURL(/\/entrar$/);
  await expect(page).toHaveTitle("Entre a su negocio | Coddvisor");
  await enGoogleElige(page, rosa.nombre);

  await expect(page.getByRole("heading", { level: 1 })).toHaveText(rosa.negocios[0].nombre);
  await expect(page).toHaveTitle(`${rosa.negocios[0].nombre} | Coddvisor`);
  // Solo está adentro: la lista de personas del ensayo también escribe su nombre y su negocio.
  const adentro = page.getByText(`Entró como ${rosa.nombre}.`);
  await expect(adentro).toBeVisible();
  // Sigue adentro si vuelve a cargar.
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(rosa.negocios[0].nombre);

  await page.getByRole("button", { name: "Salir" }).click();
  await expect(page).toHaveURL(/\/entrar$/);
  await expect(botonDeGoogle(page)).toBeVisible();
  for (let i = 0; i < 3; i++) {
    await page.goBack();
    await expect(adentro).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Salir" })).toHaveCount(0);
  }
  await page.goto("/");
  await expect(page).toHaveURL(/\/entrar$/);
  expect((await page.request.get("/api/cuenta")).status()).toBe(401);
});

test("RF-NEG-01: con dos negocios entra y ve los dos nombres", async ({ page }) => {
  await entrarComo(page, "carmen");
  for (const n of PERSONAS.carmen.negocios) await expect(page.getByText(n.nombre)).toBeVisible();
  await expect(page.getByText(PERSONAS.carmen.nombre)).toBeVisible();
});

for (const quien of ["lucia", "pedro"] as const)
  test(`RF-NEG-01: sin acceso no entra, lo lee en palabras y puede pedirlo (${quien})`, async ({
    page,
  }) => {
    await entrarComo(page, quien);
    await expect(page.getByRole("alert")).toContainText("todavía no tiene acceso a Coddvisor");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Entre a su negocio");
    const { pedirAcceso } = await (await page.request.get("/api/entrada")).json();
    await expect(page.getByRole("link", { name: "Pida su acceso" })).toHaveAttribute(
      "href",
      pedirAcceso,
    );
    expect((await page.request.get("/api/cuenta")).status()).toBe(401);
  });

test("EX-04: cancelar en Google vuelve a la entrada, sin mensaje de error", async ({ page }) => {
  await page.goto("/entrar");
  await enGoogleElige(page, "Cancelar");
  await expect(page).toHaveURL(/\/entrar$/);
  await expect(botonDeGoogle(page)).toBeEnabled();
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("EX-04: si Google falla al volver lo dice en palabras, y reintentar funciona", async ({
  page,
}) => {
  await page.goto("/entrar");
  await enGoogleElige(page, "Que Google falle al volver");
  await expect(page.getByRole("alert")).toHaveText(
    "Google no respondió. Inténtelo otra vez en un momento.",
  );
  await expect(page.getByText("invalid_code")).toHaveCount(0);
  await enGoogleElige(page, rosa.nombre);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(rosa.negocios[0].nombre);
});

test("EX-04: sin internet hay un solo aviso, y se va solo cuando vuelve", async ({
  page,
  context,
}) => {
  await page.goto("/entrar?error=invalid_code");
  await expect(page.getByRole("alert")).toContainText("Google no respondió");
  await context.setOffline(true);
  await expect(page.getByRole("alert")).toHaveText(/No hay internet/);
  await botonDeGoogle(page).click();
  await expect(botonDeGoogle(page)).not.toHaveAttribute("aria-busy", "true");
  await expect(page.getByRole("alert")).toHaveCount(1);
  await expect(page.getByRole("alert")).toHaveText(/No hay internet/);
  await context.setOffline(false);
  await expect(page.getByRole("alert")).toHaveCount(0);
  await enGoogleElige(page, rosa.nombre);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(rosa.negocios[0].nombre);
});

test("EX-04: con wifi pero sin internet también lo dice, y también se va solo", async ({
  page,
}) => {
  // El navegador cree que hay red: solo se sabe al pedir. Aquí nadie avisa que volvió.
  await page.route("**/api/**", (ruta) => ruta.abort("internetdisconnected"));
  await page.goto("/entrar");
  await expect(page.getByRole("alert")).toHaveText(/No hay internet/);
  await page.unroute("**/api/**");
  await expect(page.getByRole("alert")).toHaveCount(0, { timeout: 10_000 });
  await expect(page.getByRole("link", { name: "Pida su acceso" })).toBeVisible();
});

test("EX-04: «Salir» sin internet dice que no se pudo y no finge que salió", async ({
  page,
  context,
}) => {
  await entrarComo(page, "rosa");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(rosa.negocios[0].nombre);
  await context.setOffline(true);
  await page.getByRole("button", { name: "Salir" }).click();
  await expect(page.getByRole("alert")).toHaveText(/No hay internet/);
  await context.setOffline(false);
  await page.getByRole("button", { name: "Salir" }).click();
  await expect(page).toHaveURL(/\/entrar$/);
});

test("EX-04: si el servidor falla adentro, lo dice en palabras y deja reintentar", async ({
  page,
}) => {
  await entrarComo(page, "rosa");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(rosa.negocios[0].nombre);
  await page.route("**/api/cuenta", (ruta) => ruta.fulfill({ status: 502, body: "" }));
  await page.reload();
  await expect(page.getByRole("alert")).toContainText("Algo falló de nuestro lado");
  await page.unroute("**/api/cuenta");
  await page.getByRole("button", { name: "Intentar otra vez" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(rosa.negocios[0].nombre);
});

test("EX-10: dos toques seguidos hacen un solo viaje a Google", async ({ page }) => {
  let viajes = 0;
  await page.route("**/api/auth/sign-in/social", async (ruta) => {
    viajes += 1;
    await new Promise((r) => setTimeout(r, 400));
    await ruta.continue();
  });
  await page.goto("/entrar");
  await botonDeGoogle(page).dblclick();
  await expect(botonDeGoogle(page)).toHaveAttribute("aria-busy", "true");
  await expect(page.getByRole("link", { name: rosa.nombre })).toBeVisible();
  expect(viajes).toBe(1);
});

test("EX-18: abre de noche, el día está a un toque y se recuerda en ese equipo", async ({
  page,
}) => {
  await page.goto("/entrar");
  await expect(page.locator("html")).toHaveAttribute("data-tema", "oscuro");
  await page.getByRole("button", { name: "Modo día" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-tema", "claro");
  await page.reload();
  await expect(page.getByRole("button", { name: "Modo noche" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-tema", "claro");
});

test("EX-18: la entrada y la página de adentro pasan axe de noche y de día, y lo que se toca mide 48 píxeles", async ({
  page,
}) => {
  await page.goto("/entrar?error=sin_acceso");
  await expect(page.getByRole("link", { name: "Pida su acceso" })).toBeVisible();
  await sinFaltasDeAxe(page);
  await enGoogleElige(page, rosa.nombre);
  await expect(page.getByRole("button", { name: "Salir" })).toBeVisible();
  await sinFaltasDeAxe(page);
  await page.getByRole("button", { name: "Salir" }).click();
  await expect(botonDeGoogle(page)).toBeVisible();
  for (const boton of await page.getByRole("button").all()) {
    const caja = await boton.boundingBox();
    expect(Math.round(caja?.height ?? 0), (await boton.textContent()) ?? "").toBeGreaterThanOrEqual(
      48,
    );
  }
});

test("RF-NEG-01: apenas sale, lo suyo deja de verse aunque la entrada tarde en cargar", async ({
  page,
}) => {
  // Con otra página en camino, Playwright deja de mirar esta: ella misma anota lo que muestra.
  let visto = "";
  page.on("console", (m) => {
    if (m.text().startsWith("VISTO ")) visto = m.text();
  });
  await page.addInitScript(() => {
    setInterval(() => console.log(`VISTO ${document.title} ${document.body.textContent}`), 50);
  });
  await entrarComo(page, "rosa");
  await expect.poll(() => visto).toContain(rosa.nombre);
  let soltar = () => {};
  const espera = new Promise<void>((r) => {
    soltar = r;
  });
  await page.route("**/entrar", async (ruta) => {
    await espera;
    await ruta.continue();
  });
  await page.getByRole("button", { name: "Salir" }).click({ noWaitAfter: true });
  await expect.poll(() => visto).toContain("Un momento… | Coddvisor");
  expect(visto).not.toContain(rosa.nombre);
  expect(visto).not.toContain(rosa.negocios[0].nombre);
  soltar();
  await expect(botonDeGoogle(page)).toBeVisible();
});

test("RF-NEG-01: al irse, la página se tapa antes de que el navegador la guarde para «atrás»", async ({
  page,
}) => {
  await entrarComo(page, "rosa");
  await expect(page.getByRole("button", { name: "Salir" })).toBeVisible();
  // Lo que queda en la página cuando termina «pagehide» es lo que el navegador guarda.
  const guardado = await page.evaluate(() => {
    window.dispatchEvent(new PageTransitionEvent("pagehide", { persisted: true }));
    return `${document.title} ${document.body.textContent}`;
  });
  expect(guardado).toContain("Un momento… | Coddvisor");
  expect(guardado).not.toContain(rosa.nombre);
  expect(guardado).not.toContain(rosa.negocios[0].nombre);
  // Y si vuelve de esa memoria, se carga otra vez.
  await page.evaluate(() =>
    window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true })),
  );
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(rosa.negocios[0].nombre);
});

test("RF-NEG-01: quien ya tiene su sesión abierta no ve la entrada: va a su negocio", async ({
  page,
}) => {
  await entrarComo(page, "rosa");
  await expect(page.getByRole("button", { name: "Salir" })).toBeVisible();
  await page.goto("/entrar");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(rosa.negocios[0].nombre);
  await page.goto("/no-existe");
  await page.getByRole("link", { name: "Ir al inicio" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(rosa.negocios[0].nombre);
});

test("RF-NEG-01: si la sesión se cierra mientras carga, va a la entrada y no a una página de error", async ({
  page,
}) => {
  await entrarComo(page, "rosa");
  await expect(page.getByRole("button", { name: "Salir" })).toBeVisible();
  await page.route("**/api/negocios", (ruta) =>
    ruta.fulfill({ status: 401, contentType: "application/problem+json", body: "{}" }),
  );
  await page.route("**/api/cuenta", async (ruta) => {
    await ruta.continue();
    await page.context().clearCookies();
  });
  await page.reload();
  await expect(page).toHaveURL(/\/entrar$/);
  await expect(botonDeGoogle(page)).toBeVisible();
});

test("RF-NEG-01: si el servidor falla al decir dónde pedir acceso, el enlace llega solo", async ({
  page,
}) => {
  let fallas = 0;
  await page.route("**/api/entrada", async (ruta) => {
    fallas += 1;
    if (fallas === 1) await ruta.fulfill({ status: 502, body: "" });
    else await ruta.continue();
  });
  await page.goto("/entrar?error=sin_acceso");
  await expect(page.getByRole("alert")).toContainText("Pídalo");
  await expect(page.getByRole("link", { name: "Pida su acceso" })).toBeVisible({ timeout: 10_000 });
});

test("EX-17: el botón de Google no se mueve cuando llega «Pida su acceso»", async ({ page }) => {
  let soltar = () => {};
  const espera = new Promise<void>((r) => {
    soltar = r;
  });
  await page.route("**/api/entrada", async (ruta) => {
    await espera;
    await ruta.continue();
  });
  await page.goto("/entrar");
  await expect(botonDeGoogle(page)).toBeVisible();
  const antes = await botonDeGoogle(page).boundingBox();
  soltar();
  await expect(page.getByRole("link", { name: "Pida su acceso" })).toBeVisible();
  expect(await botonDeGoogle(page).boundingBox()).toEqual(antes);
});

test("EX-04: adentro, el aviso de «No hay internet» se va solo cuando la red vuelve", async ({
  page,
  context,
}) => {
  await entrarComo(page, "rosa");
  await expect(page.getByRole("button", { name: "Salir" })).toBeVisible();
  await context.setOffline(true);
  await page.getByRole("button", { name: "Salir" }).click();
  await expect(page.getByRole("alert")).toHaveText(/No hay internet/);
  await context.setOffline(false);
  await expect(page.getByRole("alert")).toHaveCount(0);
  // No salió sola: eso lo decide la persona.
  await expect(page.getByRole("button", { name: "Salir" })).toBeEnabled();
});

test("EX-04: la página que no abrió por falta de internet abre sola cuando vuelve", async ({
  page,
}) => {
  await entrarComo(page, "rosa");
  await expect(page.getByRole("button", { name: "Salir" })).toBeVisible();
  await page.route("**/api/**", (ruta) => ruta.abort("internetdisconnected"));
  await page.reload();
  await expect(page.getByRole("alert")).toHaveText(/No hay internet/);
  await page.unroute("**/api/**");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(rosa.negocios[0].nombre, {
    timeout: 10_000,
  });
});

test("EX-18: al cambiar de página o reintentar, el foco sigue en el título", async ({ page }) => {
  const titulo = page.getByRole("heading", { level: 1 });
  await page.goto("/no-existe");
  await page.getByRole("link", { name: "Ir al inicio" }).focus();
  await page.keyboard.press("Enter");
  await expect(titulo).toHaveText("Entre a su negocio");
  await expect(titulo).toBeFocused();

  await page.route("**/api/cuenta", (ruta) => ruta.fulfill({ status: 502, body: "" }));
  await page.goto("/");
  await expect(page.getByRole("alert")).toBeVisible();
  await page.getByRole("button", { name: "Intentar otra vez" }).focus();
  await page.keyboard.press("Enter");
  await expect(titulo).toBeFocused();
});

test("EX-18: quien eligió el día no ve la noche mientras carga la web", async ({ page }) => {
  await page.goto("/entrar");
  await page.getByRole("button", { name: "Modo día" }).click();
  // El programa no llega: lo que se ve es solo lo que trae la página.
  await page.route(/\/assets\/.*\.js$/, (ruta) => ruta.abort());
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(page.locator("html")).toHaveAttribute("data-tema", "claro");
});

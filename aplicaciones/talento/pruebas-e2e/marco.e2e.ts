// El marco de cada página con su menú (R12, solicitud 3; EX-10, EX-18, EX-26, RF-TAL-19). A 375 y a
// 1280 px, con la visita, quien busca trabajo, la dueña, la encargada de un local y quien es del equipo
// de Coddvisor:
// - hay un solo menú a la vista, el del lado donde está la persona, y marca una sola pestaña: la de la
//   página o, en el celular, la última si la página no tiene la suya. En la computadora, una página sin
//   fila no marca ninguna;
// - una cuenta con los dos lados ve el menú del lado donde está, y el menú de la cuenta lleva al otro;
// - «Publicar», en la cabecera, es secundario: el ámbar queda para la acción de la página (EX-10);
// - el menú de la cuenta se maneja con el teclado, y Escape devuelve el foco a su botón (EX-18).
//
// El lado se reconoce por las páginas a las que lleva su menú, no por sus textos: los nombres de las
// pestañas llegan con el menú de cada ruta (T29).
//
// Nacieron como falla esperada (`test.fail`, T22): el marco de hoy no tenía menú. T29 les quitó la marca a
// las de una sola pestaña, y T30 a la de la cuenta con los dos lados. Las pestañas son los
// enlaces del menú y el botón de la cuenta del celular; lo que abre el menú de la cuenta se mira aparte.
import { codigoDelPaso, deBase32, pasoDe } from "@coddvisor/identidad/servidor";
import { rucDePrueba } from "@coddvisor/pais-pe";
import { texto } from "@coddvisor/textos";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { api, entrarComo, otraPagina, type Perfil, perfilDe } from "./escenario.ts";
import { yaCargo } from "./mientras-carga.ts";
import { ORIGEN, PERSONAS } from "./personas.ts";
import { revisarReglasVisuales } from "./revisar.ts";

const ANCHOS = [
  { width: 375, height: 812 },
  { width: 1280, height: 800 },
] as const;

/** Las páginas a las que lleva el menú de cada lado, y las que nunca están en él. */
const LADOS = {
  visita: { lleva: ["/", "/para-negocios"], noLleva: ["/avisos", "/mis-postulaciones", "/equipo"] },
  persona: {
    lleva: ["/", "/mis-postulaciones"],
    noLleva: ["/avisos", "/equipo", "/para-negocios"],
  },
  negocio: { lleva: ["/avisos"], noLleva: ["/", "/mis-postulaciones", "/equipo"] },
  equipo: { lleva: ["/equipo"], noLleva: ["/avisos", "/mis-postulaciones"] },
} as const;
type Lado = keyof typeof LADOS;

interface Caso {
  /** La página que se abre. */
  readonly ruta: string;
  readonly lado: Lado;
  /** La pestaña que va marcada: la página a la que lleva, o «ninguna» si la página no tiene fila. */
  readonly marcada: string | "ninguna";
}

async function alServidor(ruta: string, cuerpo: unknown): Promise<void> {
  await fetch(`${ORIGEN}${ruta}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(cuerpo),
  });
}

/** El único menú a la vista: el de la cabecera en la computadora, la barra de abajo en el celular. */
async function elMenu(page: Page, donde: string): Promise<Locator> {
  const menus = page.getByRole("navigation");
  await expect(menus, `${donde}: un solo menú a la vista`).toHaveCount(1);
  return menus.first();
}

/**
 * Las pestañas del menú: sus enlaces, y el botón de la cuenta que hay en el celular. Lo que abre el menú de
 * la cuenta no es una pestaña: se mira aparte.
 */
const pestanas = (menu: Locator) => menu.locator(":scope > a, :scope > div > button");

/** A qué páginas lleva el menú, por sus pestañas. */
const destinos = (menu: Locator) =>
  menu.locator(":scope > a[href]").evaluateAll((as) => as.map((a) => a.getAttribute("href") ?? ""));

/** Revisa el menú de una página, a los dos anchos. */
async function revisarElMenu(page: Page, caso: Caso, quien: string) {
  for (const ancho of ANCHOS) {
    await page.setViewportSize(ancho);
    await page.goto(caso.ruta);
    await yaCargo(page);
    const donde = `${quien} en ${caso.ruta}, a ${ancho.width}`;
    const menu = await elMenu(page, donde);

    const lleva = await destinos(menu);
    for (const ruta of LADOS[caso.lado].lleva)
      expect(lleva, `${donde}: el menú de ${caso.lado} lleva a ${ruta}`).toContain(ruta);
    for (const ruta of LADOS[caso.lado].noLleva)
      expect(lleva, `${donde}: el menú de ${caso.lado} no lleva a ${ruta}`).not.toContain(ruta);

    const marcadas = menu.locator('[aria-current="page"]');
    if (caso.marcada !== "ninguna") {
      await expect(marcadas, `${donde}: una sola pestaña marcada`).toHaveCount(1);
      await expect(marcadas, `${donde}: la de la página`).toHaveAttribute("href", caso.marcada);
    } else if (ancho.width < 980) {
      // En el celular siempre hay una marcada: si la página no tiene la suya, la última (EX-26).
      await expect(marcadas, `${donde}: una sola pestaña marcada`).toHaveCount(1);
      const ultima = pestanas(menu).last();
      await expect(ultima, `${donde}: la última`).toHaveAttribute("aria-current", "page");
    } else {
      await expect(marcadas, `${donde}: sin fila, ninguna marcada`).toHaveCount(0);
    }
  }
}

/** El botón que abre el menú de la cuenta: el único de la cabecera que dice si está abierto. */
const botonDeLaCuenta = (page: Page) => page.getByRole("banner").locator("button[aria-expanded]");

/** Abre el menú de la cuenta y devuelve a qué páginas lleva. */
async function abrirElMenuDeLaCuenta(page: Page): Promise<string[]> {
  const boton = botonDeLaCuenta(page);
  await expect(boton).toHaveCount(1);
  await boton.click();
  await expect(boton).toHaveAttribute("aria-expanded", "true");
  const lista = page.locator(`#${await boton.getAttribute("aria-controls")}`);
  await expect(lista).toBeVisible();
  return lista.locator("a[href]").evaluateAll((as) => as.map((a) => a.getAttribute("href") ?? ""));
}

/** La dueña entra y abre su negocio. */
async function abrirSuNegocio(page: Page, perfil: Perfil, razonSocial: string) {
  await entrarComo(page, perfil);
  await page.getByRole("link", { name: texto("talento.cuenta.abrir_negocio") }).click();
  await page.getByLabel(texto("talento.abrir.ruc")).fill(rucDePrueba());
  await page.getByLabel(texto("talento.abrir.razon_social")).fill(razonSocial);
  await page.getByLabel(texto("talento.abrir.direccion")).fill("Calle de Prueba 123");
  await page.getByLabel(texto("talento.abrir.distrito")).fill("San Juan de Lurigancho");
  await page.getByRole("button", { name: texto("talento.abrir.enviar") }).click();
  await expect(
    page.getByRole("region", { name: texto("talento.cuenta.su_negocio") }),
  ).toBeVisible();
}

/** Da el segundo paso con la app de códigos, por la ruta de su prefijo. */
async function segundoPaso(page: Page, prefijo: "/api/cuenta" | "/api/equipo") {
  const app = await api<{ direccion: string }>(page, `${prefijo}/segundo-paso/app`, "POST");
  expect(app.estado).toBe(201);
  const secreto = deBase32(new URL(app.datos.direccion).searchParams.get("secret") ?? "");
  const paso = await api(page, `${prefijo}/segundo-paso`, "POST", {
    codigo: codigoDelPaso(secreto, pasoDe(Date.now())),
  });
  expect(paso.estado).toBe(204);
}

test("RF-TAL-19, EX-26: la visita ve el menú de la visita, con una sola pestaña marcada", async ({
  page,
}) => {
  await revisarElMenu(page, { ruta: "/", lado: "visita", marcada: "/" }, "la visita");
  await revisarElMenu(page, { ruta: "/entrar", lado: "visita", marcada: "ninguna" }, "la visita");
  await revisarElMenu(
    page,
    { ruta: "/para-negocios", lado: "visita", marcada: "/para-negocios" },
    "la visita",
  );
});

test("RF-TAL-19, EX-26: quien busca trabajo ve su menú, con una sola pestaña marcada", async ({
  page,
}) => {
  await entrarComo(page, perfilDe(PERSONAS.personaMarco));
  const quien = "quien busca trabajo";
  await revisarElMenu(page, { ruta: "/", lado: "persona", marcada: "/" }, quien);
  await revisarElMenu(
    page,
    { ruta: "/mis-postulaciones", lado: "persona", marcada: "/mis-postulaciones" },
    quien,
  );
  // Mi perfil y Mi cuenta no tienen fila: en el celular se marca la cuenta, la última (EX-26).
  await revisarElMenu(page, { ruta: "/perfil", lado: "persona", marcada: "ninguna" }, quien);
  await revisarElMenu(page, { ruta: "/cuenta", lado: "persona", marcada: "ninguna" }, quien);
});

test("RF-TAL-19, EX-26, EX-10: la dueña ve el menú del negocio, y «Publicar» es secundario", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await abrirSuNegocio(page, perfilDe(PERSONAS.duenaMarco), "Bodega del Marco S.A.C.");
  const quien = "la dueña";
  await revisarElMenu(page, { ruta: "/avisos", lado: "negocio", marcada: "/avisos" }, quien);
  await revisarElMenu(
    page,
    { ruta: "/negocio/equipo", lado: "negocio", marcada: "/negocio/equipo" },
    quien,
  );
  // Publicar es parte de sus avisos: se marca Mis avisos.
  await revisarElMenu(page, { ruta: "/avisos/nuevo", lado: "negocio", marcada: "/avisos" }, quien);
  // Mi cuenta no es de ningún lado: muestra el de quien busca trabajo.
  await revisarElMenu(page, { ruta: "/cuenta", lado: "persona", marcada: "ninguna" }, quien);

  for (const ancho of ANCHOS) {
    await page.setViewportSize(ancho);
    await page.goto("/avisos");
    const publicar = page.getByRole("banner").locator('a[href="/avisos/nuevo"]');
    await expect(publicar, `«Publicar» a ${ancho.width}`).toBeVisible();
    await expect(publicar, `«Publicar» a ${ancho.width}`).not.toHaveClass(/\bbg-primary\b/);
    await expect(publicar, `«Publicar» a ${ancho.width}`).toHaveClass(/\bbg-secondary\b/);
    await revisarReglasVisuales(page, `Mis avisos con «Publicar», a ${ancho.width}`);
  }
});

test("RF-TAL-19, EX-26: la encargada de un local ve el menú del negocio sin su equipo", async ({
  browser,
  page,
}) => {
  test.setTimeout(180_000);
  // La dueña invita a la encargada de su local, con el segundo paso dado.
  const duena = perfilDe(PERSONAS.duenaQueInvita);
  await abrirSuNegocio(page, duena, "Pollería del Marco S.A.C.");
  await alServidor("/__prueba/plan", { correo: duena.email, plan: "varias_sedes" });
  await segundoPaso(page, "/api/cuenta");
  await alServidor("/__prueba/app-que-vale", { correo: duena.email });
  const negocio = await api<{ locales: { id: string }[] }>(page, "/api/negocio");
  const encargada = perfilDe(PERSONAS.encargadaMarco);
  const invitacion = await api<{ enlace: string }>(page, "/api/negocio/invitaciones", "POST", {
    opId: crypto.randomUUID(),
    correo: encargada.email,
    rol: "encargado",
    localId: negocio.datos.locales[0]?.id ?? null,
  });
  expect(invitacion.estado, JSON.stringify(invitacion.datos)).toBe(201);

  const suya = await otraPagina(browser);
  await entrarComo(suya, encargada);
  const aceptada = await api(suya, "/api/invitaciones/aceptar", "POST", {
    codigo: invitacion.datos.enlace.split("#")[1],
  });
  expect(aceptada.estado, JSON.stringify(aceptada.datos)).toBe(200);

  await revisarElMenu(
    suya,
    { ruta: "/avisos", lado: "negocio", marcada: "/avisos" },
    "la encargada",
  );
  for (const ancho of ANCHOS) {
    await suya.setViewportSize(ancho);
    await suya.goto("/avisos");
    const lleva = await destinos(await elMenu(suya, `la encargada, a ${ancho.width}`));
    expect(lleva, `la encargada no ve Su equipo, a ${ancho.width}`).not.toContain(
      "/negocio/equipo",
    );
  }
  await suya.context().close();
});

test("RF-TAL-19, EX-26: quien es del equipo de Coddvisor ve el menú del equipo", async ({
  page,
}) => {
  const equipo = perfilDe(PERSONAS.equipoMarco);
  await entrarComo(page, equipo);
  await alServidor("/__prueba/equipo", { correo: equipo.email });
  await segundoPaso(page, "/api/equipo");
  await revisarElMenu(
    page,
    { ruta: "/equipo", lado: "equipo", marcada: "/equipo" },
    "el equipo de Coddvisor",
  );
});

test("RF-TAL-19, EX-26: una cuenta con los dos lados ve el menú del lado donde está, y la cuenta lleva al otro", async ({
  page,
}) => {
  test.setTimeout(120_000);
  // La dueña también busca trabajo.
  await abrirSuNegocio(page, perfilDe(PERSONAS.duenaDosLados), "Panadería del Marco S.A.C.");
  const quien = "la dueña que busca trabajo";
  await revisarElMenu(
    page,
    { ruta: "/mis-postulaciones", lado: "persona", marcada: "/mis-postulaciones" },
    quien,
  );
  await revisarElMenu(page, { ruta: "/avisos", lado: "negocio", marcada: "/avisos" }, quien);

  for (const ancho of ANCHOS) {
    await page.setViewportSize(ancho);
    await page.goto("/mis-postulaciones");
    expect(await abrirElMenuDeLaCuenta(page), `al negocio, a ${ancho.width}`).toContain("/avisos");
    await page.goto("/avisos");
    const alOtroLado = await abrirElMenuDeLaCuenta(page);
    expect(
      alOtroLado.some((r) => r === "/" || r === "/mis-postulaciones"),
      `a buscar trabajo, a ${ancho.width}: ${alOtroLado.join(", ")}`,
    ).toBe(true);
  }
});

test("RF-TAL-19, EX-26: si la cuenta no responde, se ve el menú de la visita, con «Entrar»", async ({
  page,
}) => {
  await entrarComo(page, perfilDe(PERSONAS.personaSinCuenta));
  await page.route("**/api/cuenta", (ruta) => ruta.fulfill({ status: 500, body: "" }));
  for (const ancho of ANCHOS) {
    await page.setViewportSize(ancho);
    await page.goto("/");
    await yaCargo(page);
    const donde = `sin cuenta, a ${ancho.width}`;
    const lleva = await destinos(await elMenu(page, donde));
    expect(lleva, `${donde}: el menú de la visita`).toContain("/");
    expect(lleva, `${donde}: sin Mis postulaciones`).not.toContain("/mis-postulaciones");
    expect(await botonDeLaCuenta(page).count(), `${donde}: sin menú de la cuenta`).toBe(0);
    // La acción de la cabecera es «Entrar», secundaria (EX-10).
    const entrar = page.getByRole("banner").locator('a[href="/entrar"]');
    await expect(entrar, `${donde}: «Entrar»`).toHaveText(texto("talento.menu.entrar"));
    await expect(entrar, `${donde}: «Entrar»`).toHaveClass(/\bbg-secondary\b/);
  }
});

/**
 * Lo que se sale, se parte o deja de leerse en la barra de abajo con la letra del navegador grande, en los anchos
 * donde «Mis postulaciones» llegó a empujar a las otras. Con la letra de verdad de la app.
 */
async function faltasConLetraGrande(
  page: Page,
  rutas: readonly string[],
  seLeenTodas: boolean,
  cuantas = 3,
) {
  const cdp = await page.context().newCDPSession(page);
  const faltas: string[] = [];
  for (const [letra, width] of [
    [16, 320],
    [20, 320],
    [21, 360],
    [22, 375],
    [24, 320],
    [24, 360],
    [28, 375],
    [30, 390],
    [32, 320],
    [32, 375],
    [32, 430],
  ] as const) {
    await cdp.send("Page.setFontSizes", { fontSizes: { standard: letra, fixed: letra } });
    await page.setViewportSize({ width, height: 812 });
    for (const ruta of rutas) {
      await page.goto(ruta);
      const todas = pestanas(page.getByRole("navigation"));
      await expect(todas).toHaveCount(cuantas);
      const ve = await todas.evaluateAll(
        (lista, conTodas) =>
          lista.flatMap((p) => {
            const nombre = p.querySelector(":scope > span");
            const dice = nombre?.textContent ?? "";
            const { left, right } = p.getBoundingClientRect();
            const texto = document.createRange();
            if (nombre) texto.selectNodeContents(nombre);
            const lineas = new Set([...texto.getClientRects()].map((c) => Math.round(c.top))).size;
            const seVe = (nombre?.getBoundingClientRect().width ?? 0) > 1;
            const debeVerse = conTodas || p.getAttribute("aria-current");
            return [
              ...(left < -0.5 || right > innerWidth + 0.5 ? [`«${dice}» se sale`] : []),
              ...(seVe && lineas > dice.split(" ").length ? [`«${dice}» parte su palabra`] : []),
              ...(!seVe && debeVerse ? [`«${dice}» no dice su nombre`] : []),
            ];
          }),
        seLeenTodas,
      );
      faltas.push(...ve.map((f) => `letra ${letra}, a ${width}, en ${ruta}: ${f}`));
    }
  }
  return faltas;
}

test("RF-TAL-19, EX-18: con la letra del navegador grande, ninguna pestaña de la barra se sale ni parte su palabra", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await entrarComo(page, perfilDe(PERSONAS.letraGrandeMarco));
  expect(await faltasConLetraGrande(page, ["/mis-postulaciones", "/cuenta"], false)).toEqual([]);
  // El nombre que no se ve se sigue oyendo.
  await page.setViewportSize({ width: 320, height: 812 });
  await expect(
    page
      .getByRole("navigation")
      .getByRole("link", { name: texto("talento.mis_postulaciones.titulo"), exact: true }),
  ).toBeVisible();
});

test("RF-TAL-19, EX-18: con la letra del navegador grande, la visita lee los tres nombres de su barra, y a la dueña ninguno se le sale ni se le parte", async ({
  page,
}) => {
  test.setTimeout(90_000);
  expect(await faltasConLetraGrande(page, ["/", "/para-negocios", "/entrar"], true)).toEqual([]);
  // Con Postulantes son cuatro (R41): cuando no caben todas, se lee la de la página donde está.
  await abrirSuNegocio(page, perfilDe(PERSONAS.duenaLetraGrande), "Bodega del Marco S.A.C.");
  expect(await faltasConLetraGrande(page, ["/avisos", "/negocio/equipo"], false, 4)).toEqual([]);
  // Con la letra normal se leen las cuatro, también en el teléfono más angosto.
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Page.setFontSizes", { fontSizes: { standard: 16, fixed: 16 } });
  await page.setViewportSize({ width: 320, height: 812 });
  const nombres = pestanas(page.getByRole("navigation")).locator(":scope > span");
  await expect(nombres).toHaveCount(4);
  for (const nombre of await nombres.all())
    expect((await nombre.boundingBox())?.width).toBeGreaterThan(20);
});

test("RF-TAL-19, EX-18: el menú de la cuenta se maneja con el teclado, y Escape devuelve el foco", async ({
  page,
}) => {
  await entrarComo(page, perfilDe(PERSONAS.personaTeclado));
  for (const ancho of ANCHOS) {
    await page.setViewportSize(ancho);
    await page.goto("/mis-postulaciones");
    const boton = botonDeLaCuenta(page);
    await expect(boton, `el botón de la cuenta, a ${ancho.width}`).toHaveCount(1);
    await boton.focus();
    await page.keyboard.press("Enter");
    await expect(boton).toHaveAttribute("aria-expanded", "true");
    const lista = page.locator(`#${await boton.getAttribute("aria-controls")}`);
    await page.keyboard.press("Tab");
    await expect(lista.locator(":focus"), `el foco entra al menú, a ${ancho.width}`).toHaveCount(1);
    await page.keyboard.press("Escape");
    await expect(boton).toHaveAttribute("aria-expanded", "false");
    await expect(boton, `Escape devuelve el foco, a ${ancho.width}`).toBeFocused();
    await expect(lista).toBeHidden();
  }
});

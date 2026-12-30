// La portada no espera al servidor (EX-20, RF-TAL-07): con la cuenta, los avisos y los catálogos demorados, el
// titular se ve igual, y es el mismo hasta el final: no se borra ni vuelve. Mientras tanto la página no dice nada
// que no sepa: ni que no hay avisos, ni si la persona entró. Y al llegar los datos nada cambia de lugar.
//
// Antes, la raíz esperaba la cuenta y la lista esperaba los avisos y los catálogos: hasta entonces, en blanco.
import type { AvisoPublico, Catalogos } from "@coddvisor/empleo/contratos";
import { texto } from "@coddvisor/textos";
import { type Browser, expect, type Page, test } from "@playwright/test";
import { entrarComo, perfilDe } from "./escenario.ts";
import { retenerLaLectura, yaCargo } from "./mientras-carga.ts";
import { ORIGEN, PERSONAS } from "./personas.ts";

const CUENTA = /\/api\/cuenta(\?|$)/;
const LISTA = /\/api\/talento\/publico\/avisos(\?|$)/;
const CATALOGOS = /\/api\/talento\/publico\/catalogos(\?|$)/;
const TELEFONO = { width: 375, height: 812 } as const;
const COMPUTADORA = { width: 1280, height: 800 } as const;
// El más angosto que se prueba: aquí una línea de más en la portada aparece con cualquier letra.
const ANGOSTO = { width: 360, height: 800 } as const;

/** Lo que separa la página de su pie, en píxeles. */
const AIRE_SOBRE_EL_PIE = 48;
/** Lo que hay hoy: desde lo último que la página dibuja, no desde su caja, que se puede estirar y esconder el hueco. */
const aireSobreElPie = (page: Page) =>
  page.evaluate(() => {
    const ultimo = document.querySelector("main")?.lastElementChild?.getBoundingClientRect();
    const pie = document.querySelector("footer")?.getBoundingClientRect();
    return Math.round((pie?.top ?? 0) - (ultimo?.bottom ?? 0));
  });

const titular = (page: Page) => page.getByRole("heading", { level: 1 });
const menuALaVista = (page: Page) => page.locator("nav:visible");

/** Retiene los tres pedidos de la portada y la abre. Cada uno se suelta aparte. */
async function abrirDemorada(page: Page) {
  const cuenta = await retenerLaLectura(page, CUENTA);
  const lista = await retenerLaLectura(page, LISTA);
  const catalogos = await retenerLaLectura(page, CATALOGOS);
  await page.goto("/", { waitUntil: "commit" });
  await Promise.all([cuenta.llego, lista.llego, catalogos.llego]);
  return { cuenta, lista, catalogos };
}

/** Una lista pública con `cuantos` avisos, con un oficio que el catálogo trae. */
async function conAvisos(page: Page, cuantos: number) {
  const r = await page.request.get(`${ORIGEN}/api/talento/publico/catalogos`);
  const oficio = ((await r.json()) as Catalogos).oficios[0]?.codigo ?? "";
  const avisos = Array.from({ length: cuantos }, (_, i) => ({
    id: crypto.randomUUID(),
    direccion: `ayudante-prueba${i}`,
    puesto: `Ayudante ${i + 1}`,
    oficio,
    distrito: "Comas, Lima",
    publicadoEn: "2026-12-01T12:00:00Z",
    opciones: [],
  })) as unknown as AvisoPublico[];
  await page.route(LISTA, (ruta) => ruta.fulfill({ json: { avisos, siguiente: null } }));
}

/** Desde ahora anota lo que cambia de lugar solo, y si el titular se quita o se pone otra vez. */
async function vigilar(page: Page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    // Dos cuadros: lo que la letra movió al llegar ya pasó, y no es de los datos.
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const visto = { saltos: [] as string[], titulares: 0 };
    (window as unknown as { __visto: typeof visto }).__visto = visto;
    new PerformanceObserver((lista) => {
      for (const e of lista.getEntries() as unknown as {
        value: number;
        sources: { node: Node | null }[];
      }[])
        visto.saltos.push(
          `${e.value.toFixed(4)} ${e.sources.map((s) => (s.node as Element | null)?.outerHTML?.slice(0, 80) ?? s.node?.textContent).join(" | ")}`,
        );
    }).observe({ type: "layout-shift" });
    const conTitular = (n: Node) =>
      n instanceof Element && (n.matches("h1") || n.querySelector("h1") !== null);
    new MutationObserver((cambios) => {
      for (const c of cambios)
        visto.titulares += [...c.addedNodes, ...c.removedNodes].filter(conTitular).length;
    }).observe(document, { childList: true, subtree: true });
  });
}

/** Lo que `vigilar` anotó, ya pintado el último cambio. */
const loVisto = (page: Page) =>
  page.evaluate(async () => {
    await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 50)));
    return (window as unknown as { __visto: { saltos: string[]; titulares: number } }).__visto;
  });

/** Lo que la cabecera y la barra no pueden decir mientras no se sabe quién mira. */
async function noDiceQuienMira(page: Page, cuando: string) {
  for (const clave of [
    "talento.menu.entrar",
    "talento.menu.para_negocios",
    "talento.menu.cuenta",
    "talento.mis_postulaciones.titulo",
  ])
    await expect(
      menuALaVista(page).getByText(texto(clave), { exact: true }),
      `${cuando}: ${clave}`,
    ).toHaveCount(0);
  await expect(page.getByRole("banner").getByRole("button"), cuando).toHaveCount(0);
  await expect(
    page.getByRole("banner").getByRole("link", { name: texto("talento.menu.entrar") }),
    cuando,
  ).toHaveCount(0);
}

for (const [donde, tamano] of [
  ["el teléfono", TELEFONO],
  ["la computadora", COMPUTADORA],
] as const) {
  for (const cuantos of [0, 1, 12]) {
    test(`EX-20, RF-TAL-07: en ${donde}, con ${cuantos} avisos y los tres pedidos demorados, el titular se ve igual, una sola vez, y nada salta`, async ({
      page,
    }) => {
      await page.setViewportSize(tamano);
      await conAvisos(page, cuantos);
      const pedidos = await abrirDemorada(page);

      // Ninguno respondió, y el encabezado entero ya está.
      await expect(titular(page)).toHaveText(texto("talento.inicio.titulo"));
      await expect(titular(page)).toBeInViewport();
      // Desde R36 la portada no lleva antetítulo: lo demás que dice es su botón (y, en la computadora, los pasos).
      await expect(page.getByRole("link", { name: texto("talento.inicio.entrar") })).toBeVisible();
      await expect(page.getByText(texto("talento.inicio.bajada"))).toBeVisible();
      await expect(page.getByText(texto("talento.cargando"))).toBeVisible();
      await vigilar(page);

      const vacio = page.getByText(texto("talento.publico.vacio"));
      const noCarga = page.getByText(texto("talento.publico.no_carga"));
      const avisos = page.getByRole("list", { name: texto("talento.publico.titulo") });
      const sinLista = async (cuando: string) => {
        await expect(page.getByText(texto("talento.cargando")), cuando).toBeVisible();
        for (const falta of [vacio, noCarga, avisos]) await expect(falta, cuando).toHaveCount(0);
      };
      await sinLista("sin nada");
      await noDiceQuienMira(page, "sin nada");
      const pie = page.getByRole("contentinfo");
      await expect(pie, "el pie espera saber dónde va").toHaveCount(0);
      const deAvisos = menuALaVista(page).locator('a[href="/"]');
      const pestana = await deAvisos.boundingBox();

      pedidos.cuenta.soltar();
      await expect(
        menuALaVista(page).getByText(texto("talento.menu.para_negocios"), { exact: true }),
      ).toBeVisible();
      // El navegador no cuenta como salto lo que se mueve menos de 3 px: se mide.
      expect(await deAvisos.boundingBox(), "«Avisos» no se angosta ni se corre").toEqual(pestana);
      await sinLista("con la cuenta");
      pedidos.lista.soltar();
      await sinLista("con la cuenta y los avisos, sin los catálogos");
      pedidos.catalogos.soltar();
      await expect(cuantos === 0 ? vacio : avisos).toBeVisible();
      // El libro de reclamaciones va justo después de lo último de la página: no hay un hueco sobre él. Desde R17, sin
      // avisos lo último es la puerta del CV, y la página ya no entra entera en la primera pantalla.
      await expect(pie).toBeVisible();
      expect(await aireSobreElPie(page), "el aire sobre el pie").toBe(AIRE_SOBRE_EL_PIE);

      const visto = await loVisto(page);
      expect(visto.titulares, "veces que el titular se quitó o se puso otra vez").toBe(0);
      expect(visto.saltos, "lo que cambió de lugar al llegar los datos").toEqual([]);
      await expect(titular(page)).toHaveCount(1);
    });
  }
}

// La puerta del CV (R17) no va del lado de un negocio (RF-TAL-59), así que espera a saber quién mira; y el pie, con ella.
for (const quien of ["una visita", "quien tiene un negocio"] as const)
  for (const tamano of [TELEFONO, COMPUTADORA])
    test(`EX-20, RF-TAL-29: a ${tamano.width} px, si la cuenta de ${quien} llega al final, ni los avisos, ni la puerta del CV, ni el pie se mueven`, async ({
      page,
    }) => {
      const negocioActivo = quien === "una visita" ? null : crypto.randomUUID();
      await page.setViewportSize(tamano);
      await conAvisos(page, 3);
      let soltar = () => {};
      const espera = new Promise<void>((r) => {
        soltar = r;
      });
      await page.route(CUENTA, async (ruta) => {
        await espera;
        await (negocioActivo === null
          ? ruta.fulfill({ status: 401, json: {} })
          : ruta.fulfill({
              json: {
                id: negocioActivo,
                nombre: "Dueña de Prueba",
                correo: "duena-de-prueba@example.com",
                negocioActivo,
                partesDelEquipo: [],
              },
            }));
      });
      await page.route("**/api/negocio/permisos", (r) =>
        r.fulfill({
          json: {
            membresiaId: negocioActivo,
            principal: true,
            permisos: [],
            rolesQueDa: [],
            segundoPaso: { situacion: "activo", vigente: true },
          },
        }),
      );
      await page.goto("/", { waitUntil: "commit" });
      const primero = page.getByRole("link", { name: "Ayudante 1" });
      await expect(primero).toBeVisible();
      const donde = await primero.boundingBox();
      await vigilar(page);
      const puerta = page.getByRole("link", { name: texto("talento.inicio.cv_boton") });
      const pie = page.getByRole("contentinfo");
      await expect(puerta).toHaveCount(0);
      await expect(pie).toHaveCount(0);
      soltar();
      await expect(pie).toBeVisible();
      await expect(puerta).toHaveCount(negocioActivo === null ? 1 : 0);
      expect(await primero.boundingBox(), "los avisos siguen donde estaban").toEqual(donde);
      expect((await loVisto(page)).saltos).toEqual([]);
    });

/** La misma cuenta de Google cada vez que entra, también si la prueba se repite. */
const PERSONA = { ...perfilDe(PERSONAS.portadaSinEsperar), sub: "sub-portada-sin-esperar" };

/** Una página nueva con la sesión de la persona, sin nada retenido todavía. */
async function conSesion(browser: Browser, viewport: { width: number; height: number }) {
  const contexto = await browser.newContext({ baseURL: ORIGEN, viewport });
  const page = await contexto.newPage();
  await entrarComo(page, PERSONA);
  return { contexto, page };
}

test("EX-20, RF-TAL-19, EX-26: a quien entró, la cabecera no le ofrece «Entrar» mientras su cuenta llega, y nada salta", async ({
  browser,
}) => {
  for (const tamano of [ANGOSTO, TELEFONO, COMPUTADORA]) {
    const { contexto, page } = await conSesion(browser, tamano);
    await conAvisos(page, 3);
    const pedidos = await abrirDemorada(page);
    await expect(titular(page)).toBeVisible();
    await vigilar(page);

    // La lista llega antes que la cuenta: se ve, y sigue sin decirse quién mira.
    pedidos.lista.soltar();
    pedidos.catalogos.soltar();
    await expect(page.getByRole("link", { name: "Ayudante 1" })).toBeVisible();
    await noDiceQuienMira(page, `con la lista, a ${tamano.width}`);
    // Siempre se sabe dónde está la persona (EX-26).
    await expect(menuALaVista(page).locator('[aria-current="page"]')).toHaveText(
      texto("talento.menu.avisos"),
    );

    pedidos.cuenta.soltar();
    await expect(
      menuALaVista(page).getByText(texto("talento.mis_postulaciones.titulo"), { exact: true }),
    ).toBeVisible();
    const visto = await loVisto(page);
    expect(visto, `a ${tamano.width}`).toEqual({ saltos: [], titulares: 0 });
    await contexto.close();
  }
});

test("EX-20, EX-22, RF-TAL-08: tocar un aviso antes de que llegue la cuenta la espera: la página sale entera y con su nombre", async ({
  browser,
}) => {
  const { contexto, page } = await conSesion(browser, TELEFONO);
  await conAvisos(page, 1);
  const id = crypto.randomUUID();
  await page.route(/\/api\/talento\/publico\/avisos\/ayudante-prueba0$/, (ruta) =>
    ruta.fulfill({
      json: {
        id,
        direccion: "ayudante-prueba0",
        puesto: "Ayudante 1",
        oficio: "cocina",
        distrito: "Comas, Lima",
        tareas: "Ayudar en la cocina.",
        pideExperiencia: false,
        publicadoEn: "2026-12-01T12:00:00Z",
        venceEn: "2026-12-31T12:00:00Z",
        nombrePublico: null,
        razonSocial: null,
        rucActivoYHabido: false,
        numeroDeVersion: 1,
        opciones: [],
      },
    }),
  );
  let vecesQueSePidio = 0;
  page.on("request", (r) => {
    if (CUENTA.test(r.url())) vecesQueSePidio += 1;
  });
  const pedidos = await abrirDemorada(page);
  pedidos.lista.soltar();
  pedidos.catalogos.soltar();
  await page.getByRole("link", { name: "Ayudante 1" }).click();
  await expect(page).toHaveURL(/\/aviso\/ayudante-prueba0$/);
  // Se ve que respondió al toque: la lista ya no está, y la página nueva dice que está cargando.
  await expect(page.getByText(texto("talento.cargando"), { exact: true })).toBeVisible();
  await expect(titular(page)).toHaveCount(0);
  // Lo que depende de la cuenta (postular) no se ofrece hasta saber de quién es.
  await expect(page.getByRole("button", { name: texto("talento.postular.boton") })).toHaveCount(0);
  await noDiceQuienMira(page, "tras tocar el aviso");

  pedidos.cuenta.soltar();
  await expect(titular(page)).toHaveText("Ayudante 1");
  await expect(page).toHaveTitle(/^Ayudante 1/);
  await expect(titular(page)).toBeFocused();
  expect(vecesQueSePidio, "la cuenta que venía en camino se espera; no se pide otra").toBe(1);
  await expect(
    menuALaVista(page).getByText(texto("talento.mis_postulaciones.titulo"), { exact: true }),
  ).toBeVisible();
  await contexto.close();
});

test("RF-TAL-19: si la lista falla al pintarse, lo dice bajo la portada, y la página sigue con un solo título", async ({
  page,
}) => {
  await conAvisos(page, 1);
  // Un oficio con un nombre que esta versión de la web todavía no trae.
  await page.route(CATALOGOS, async (ruta) => {
    const respuesta = await ruta.fetch();
    const cat = (await respuesta.json()) as Catalogos;
    const oficios = cat.oficios.map((o) => ({ ...o, clave: `${o.clave}_nuevo` }));
    await ruta.fulfill({ response: respuesta, json: { ...cat, oficios } });
  });
  await page.goto("/");
  await expect(page.getByText(texto("talento.publico.no_carga"))).toBeVisible();
  await expect(titular(page)).toHaveCount(1);
  await expect(titular(page)).toHaveText(texto("talento.inicio.titulo"));
});

test("EX-20, RF-TAL-19: en la computadora, el logotipo guarda su sitio mientras llega: el menú no se corre", async ({
  page,
}) => {
  await page.setViewportSize(COMPUTADORA);
  const logotipo = await retenerLaLectura(page, /coddvisor-logotipo-horizontal[^/]*\.svg$/);
  await page.goto("/", { waitUntil: "commit" });
  await logotipo.llego;
  await yaCargo(page);
  await page.evaluate(() => document.fonts.ready);
  const izquierda = async () => (await menuALaVista(page).boundingBox())?.x ?? 0;
  const antes = await izquierda();
  logotipo.soltar();
  const imagen = page.getByRole("banner").locator('img[src*="logotipo"]');
  await expect
    .poll(() => imagen.evaluate((i) => (i as HTMLImageElement).naturalWidth))
    .toBeGreaterThan(0);
  expect(Math.abs((await izquierda()) - antes)).toBeLessThan(1);
});

// Lo que se muestra al instante es al arrancar, cuando no hay otra página que mirar. Desde otra, esa sigue a la
// vista: si se quitara apenas se toca «Avisos», «Atrás» con la lista en camino traería lo que se leyó al abrirla
// (Mi perfil, vacío, después de guardarlo).
test("EX-20, RF-TAL-08: desde otra página, la portada no la quita al instante: sigue a la vista hasta un segundo", async ({
  page,
}) => {
  await page.setViewportSize(TELEFONO);
  await page.goto("/para-negocios");
  await yaCargo(page);
  const lista = await retenerLaLectura(page, LISTA);
  await page.evaluate((nuevo) => {
    const visto = { toque: 0, cambio: 0 };
    (window as unknown as { __cambio: typeof visto }).__cambio = visto;
    document.addEventListener("click", () => (visto.toque = performance.now()), { capture: true });
    new MutationObserver(() => {
      if (!visto.cambio && document.querySelector("h1")?.textContent === nuevo)
        visto.cambio = performance.now();
    }).observe(document, { childList: true, subtree: true, characterData: true });
  }, texto("talento.inicio.titulo"));

  await menuALaVista(page).getByText(texto("talento.menu.avisos"), { exact: true }).click();
  await lista.llego;
  await expect(titular(page)).toHaveText(texto("talento.inicio.titulo"));
  const { toque, cambio } = await page.evaluate(
    () => (window as unknown as { __cambio: { toque: number; cambio: number } }).__cambio,
  );
  expect(toque).toBeGreaterThan(0);
  expect(cambio - toque).toBeGreaterThan(900);
  lista.soltar();
  await yaCargo(page);
});

/** Una pantalla de poco alto, para que haya qué desplazar también mientras carga. */
const TELEFONO_BAJO = { width: 375, height: 400 } as const;
const desplazada = (page: Page) => page.evaluate(() => window.scrollY);
async function bajar(page: Page, cuanto: number) {
  await page.mouse.move(100, 200);
  await page.mouse.wheel(0, cuanto);
  await expect.poll(() => desplazada(page)).toBe(cuanto);
}

test("EX-20, EX-22, RF-TAL-07: si la persona baja mientras la lista carga, la página no vuelve arriba sola al llegar, y con «Atrás» sigue ahí", async ({
  page,
}) => {
  await page.setViewportSize(TELEFONO_BAJO);
  await conAvisos(page, 12);
  const pedidos = await abrirDemorada(page);
  await expect(titular(page)).toBeVisible();
  await bajar(page, 120);

  pedidos.cuenta.soltar();
  pedidos.lista.soltar();
  pedidos.catalogos.soltar();
  await expect(page.getByRole("link", { name: "Ayudante 1", exact: true })).toBeVisible();
  await yaCargo(page);
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 50))));
  expect(await desplazada(page)).toBe(120);

  await menuALaVista(page).getByText(texto("talento.menu.para_negocios"), { exact: true }).click();
  await expect(titular(page)).not.toHaveText(texto("talento.inicio.titulo"));
  expect(await desplazada(page)).toBe(0);
  await page.goBack();
  await expect(titular(page)).toHaveText(texto("talento.inicio.titulo"));
  await expect.poll(() => desplazada(page)).toBe(120);
});

test("EX-22, RF-TAL-07: quien toca «Avisos» y vuelve con «Atrás» antes de que llegue la lista sigue donde estaba", async ({
  page,
}) => {
  await page.setViewportSize(TELEFONO_BAJO);
  await page.goto("/para-negocios");
  await yaCargo(page);
  const lista = await retenerLaLectura(page, LISTA);
  await bajar(page, 200);
  await menuALaVista(page).getByText(texto("talento.menu.avisos"), { exact: true }).click();
  await lista.llego;
  await page.goBack();
  await expect(page).toHaveURL(/\/para-negocios$/);
  lista.soltar();
  await expect(titular(page)).not.toHaveText(texto("talento.inicio.titulo"));
  await expect.poll(() => desplazada(page)).toBe(200);
});

test("EX-20, EX-22, RF-TAL-07: al recargar estando abajo, con la lista en camino, la página vuelve a donde estaba", async ({
  page,
}) => {
  await page.setViewportSize(TELEFONO_BAJO);
  await conAvisos(page, 12);
  await page.goto("/");
  await yaCargo(page);
  await bajar(page, 900);
  const lista = await retenerLaLectura(page, LISTA);
  await page.reload({ waitUntil: "commit" });
  await lista.llego;
  await expect(titular(page)).toHaveText(texto("talento.inicio.titulo"));
  lista.soltar();
  await expect.poll(() => desplazada(page)).toBe(900);
});

// Las pantallas de primer nivel (R36, T10): Registre su negocio, el Inicio, la ficha del trabajo y Quienes
// postulan, medidas como quedan en el lienzo «Talento: antes y después».
//
// La ronda nació con cinco. Mi cuenta salió y conserva el diseño que ya tiene en producción (FA, 2026-12-23,
// R39): aquí no se le pide nada, y la miden cuenta.e2e.ts y apariencia.e2e.ts.
//
// Cada pantalla tiene su bloque, y en él dos clases de prueba:
//
// - **La que protege**, sin marca: lo que la pantalla ya cumple hoy y no puede perder al vestirse. También
//   comprueba que la página cargó con sus datos: así la otra solo puede fallar por el armado.
// - **La del armado**, con su marca de falla esperada («Hasta T14 …») mientras la pantalla siga como hoy. Junta todo
//   lo que le falta y lo dice en una lista. La marca va después de medir: si la página no carga o la siembra falla,
//   la prueba falla de verdad y no pasa por «esperada».
//
// Quien construye una pantalla borra las líneas `test.fail(` de su bloque, y nada más: si la pantalla ya cumple y
// la marca sigue, Playwright lo dice («Expected to fail, but passed»). Los textos nuevos van escritos aquí porque el
// catálogo todavía no los tiene; al sumarlos, se leen con texto().
//
// Lo que no se mide aquí: la franja y el borde común de cada portada (marco-en-todas-las-rutas.e2e.ts, al declarar
// `portada: true` en rutas-por-quien.ts) y lo que cada pantalla hace, que no cambia.
import type { ListaPublica, PostulacionesDelAviso } from "@coddvisor/empleo/contratos";
import { rucDePrueba } from "@coddvisor/pais-pe";
import { texto } from "@coddvisor/textos/negocio";
import { expect, type Locator, type Page, test } from "@playwright/test";
import {
  ANCHOS,
  aLaDerecha,
  aLoAncho,
  apuntes,
  type Caja,
  COMPUTADORA,
  cajasDe,
  dondeNoSeToca,
  leFaltaALaPortada,
  leFaltaParaDiscreto,
  letraDe,
  loQueNoCabeAlDoble,
  type Medidas,
  medir,
  TELEFONO,
  unoDebajoDeOtro,
} from "./armado.ts";
import { entrar } from "./avisos-simulados.ts";
import {
  type ElencoDelEscenario,
  type Escenario,
  entrarComo,
  sembrarEscenario,
} from "./escenario.ts";
import { ORIGEN, PERSONAS } from "./personas.ts";
import { prefiereLaLista } from "./postulantes-simulados.ts";
import { revisarConAxe, revisarReglasVisuales } from "./revisar.ts";

const ELENCO: ElencoDelEscenario = {
  duena: PERSONAS.duenaCinco,
  equipo: PERSONAS.equipoCinco,
  enviada: PERSONAS.enviadaCinco,
  interesa: PERSONAS.interesaCinco,
  proxima: PERSONAS.proximaCinco,
  noSigue: PERSONAS.noSigueCinco,
  retirada: PERSONAS.retiradaCinco,
};

// Una siembra para todas: la base de la prueba es una sola, y una cuenta ya creada no vuelve a nacer. En
// serie, para que un fallo no siembre otra vez con los mismos correos. Una falla esperada no corta la serie.
test.describe.configure({ mode: "serial" });
let e: Escenario;
test.beforeAll(async ({ browser }) => {
  const contexto = await browser.newContext({ baseURL: ORIGEN, locale: "es-PE" });
  e = await sembrarEscenario(browser, await contexto.newPage(), ELENCO);
  await contexto.close();
});

/**
 * Lo que todas cumplen, hoy y después (EX-10, EX-17, EX-18): nada se sale de 320 a 1440 px, un ámbar como
 * mucho, que en el teléfono llena su lugar, 48 px para tocar, y sin faltas de axe en claro y en oscuro.
 */
async function cumpleLoComun(page: Page, pantalla: string) {
  for (const ancho of ANCHOS) {
    await aLoAncho(page, ancho);
    expect((await medir(page)).seSale, `${pantalla}, a ${ancho}`).toEqual([]);
  }
  await revisarReglasVisuales(page, `${pantalla}, a ${COMPUTADORA}`);
  await aLoAncho(page, TELEFONO);
  await revisarReglasVisuales(page, `${pantalla}, a ${TELEFONO}`);
  for (const { dice, ancho, lugar } of (await medir(page)).ambar)
    expect(ancho, `${pantalla}: «${dice}» llena su lugar en el teléfono`).toBeGreaterThanOrEqual(
      lugar - 1,
    );
  await revisarConAxe(page, pantalla);
}

/** Que el único ámbar de la página sea ese (EX-10). */
function leFaltaAlAmbar({ ambar }: Medidas, dice: string): string[] {
  const son = ambar.map((a) => `«${a.dice}»`).join(", ") || "ninguno";
  return son === `«${dice}»` ? [] : [`el único ámbar no es «${dice}»: ${son}`];
}
const sinSueltos = ({ sueltos }: Medidas) => sueltos.map((x) => `enlace suelto subrayado: «${x}»`);
const sinAnchos = ({ anchos }: Medidas) => anchos.map((x) => `a todo el ancho a 1440: ${x}`);

/** Cuánto más grande que sus horas va la cifra de un sueldo, como mínimo: es lo que se lee primero (EX-08). */
const MANDA = 1.25;

/** Lo que dice la página, en una línea. */
const loQueDice = (page: Page) =>
  page.locator("main").evaluate((m) => (m.textContent ?? "").replaceAll(/\s+/g, " "));

// Una medida que no viera nada dejaría pasar cualquier armado: aquí se le muestra una página bien hecha, que no
// tiene faltas, y una mal hecha, que las tiene todas.
test("EX-08, EX-10, EX-18, RF-TAL-19: las medidas ven lo que está mal armado, y solo eso", async ({
  page,
}) => {
  await aLoAncho(page, COMPUTADORA);
  const pagina = (contenido: string) =>
    page.setContent(
      `<!doctype html><style>
        * { margin: 0; box-sizing: border-box }
        :root { --subtle-foreground: gray; color: black }
        a { color: blue } .bg-primary, .tonal { background: orange; padding: 12px; min-height: 48px; border: 0 }
        .discreto { display: inline-flex; align-items: center; background: none; border: 0; color: gray; min-height: 48px; text-decoration: none }
        .fila { position: relative; width: 300px; height: 60px } .fila.toda a::after { content: ""; position: absolute; inset: 0 }
      </style><main>${contenido}</main>`,
    );
  const volver = { texto: "Volver", href: "#atras" };
  const portada = { tamano: "baja", dice: ["Una página", "Su bajada"], volver } as const;
  const icono = '<svg width="16" height="16"></svg>';

  await pagina(`
    <div data-portada="baja"><a class="discreto" href="#atras">${icono} Volver</a><h1>Una página</h1><p>Su bajada</p></div>
    <p>Lea <a href="#guia">la guía</a> antes de empezar.</p>
    <button class="bg-primary">Uno</button>
    <div class="fila toda"><a class="discreto" href="#fila">La fila</a></div>
    <p id="grande" style="font-size: 32px">1,300</p>`);
  expect(await medir(page)).toMatchObject({ sueltos: [], anchos: [], seSale: [] });
  expect(leFaltaAlAmbar(await medir(page), "Uno")).toEqual([]);
  expect(await leFaltaALaPortada(page, portada)).toEqual([]);
  expect(await leFaltaParaDiscreto(page.getByRole("link", { name: "Volver" }), "Volver")).toEqual(
    [],
  );
  expect(await dondeNoSeToca(page.locator(".fila"), "la fila")).toEqual([]);
  expect(await letraDe(page.locator("main"), "1,300")).toBe(32);
  expect(await loQueNoCabeAlDoble(page)).toEqual([]);
  expect(
    await unoDebajoDeOtro(page.locator("h1"), page.locator(".fila"), page.locator("#grande")),
  ).toBe(true);

  await pagina(`
    <div data-portada="alta"><p>Una página</p></div><h1>Otro título</h1>
    <p><a href="#suelto">Un enlace suelto</a></p>
    <button class="bg-primary" style="width: 900px">Uno</button><button class="bg-primary">Dos</button>
    <div class="fila"><a href="#fila">La fila</a></div>
    <p style="width: 3000px">Se sale</p>
    <button class="tonal" style="width: 60px; white-space: nowrap; overflow: hidden">Corta su texto</button>`);
  const mal = await medir(page);
  expect(mal.sueltos).toEqual(["Un enlace suelto", "La fila"]);
  expect(mal.anchos).toEqual(["«Uno» mide 900 px"]);
  expect(mal.seSale).toEqual([
    expect.stringMatching(/^la página corre de lado: 30\d\d de 1440$/),
    "p «Se sale» se sale de la pantalla",
    "«Corta su texto» corta su texto",
  ]);
  expect(leFaltaAlAmbar(mal, "Uno")).toEqual(["el único ámbar no es «Uno»: «Uno», «Dos»"]);
  expect(await leFaltaALaPortada(page, portada)).toEqual([
    "su portada no es baja",
    "su único título no está en la portada",
    "la portada no dice «Su bajada»",
    "la portada no tiene «Volver»",
  ]);
  expect(await leFaltaParaDiscreto(page.getByText("Un enlace suelto"), "suelto")).toHaveLength(4);
  expect(await leFaltaParaDiscreto(page.getByText("No existe"), "nada")).toHaveLength(1);
  expect(await dondeNoSeToca(page.locator(".fila"), "la fila")).toEqual([
    expect.stringContaining("no se toca en 4 de 5 puntos"),
  ]);
  expect(await dondeNoSeToca(page.locator(".no-hay"), "la fila")).toHaveLength(1);
  expect(await letraDe(page.locator("main"), "No existe")).toBe(0);
  expect(await aLaDerecha(page.locator("h1"), page.getByText("No existe"))).toBe(false);
  expect(await unoDebajoDeOtro(page.locator(".fila"), page.locator("h1"))).toBe(false);

  // La barra de abajo se mide con la pantalla: con la letra al doble, su última pestaña ya no cabe.
  await pagina("<h1>Una página</h1>");
  await page.evaluate(() =>
    document.body.insertAdjacentHTML(
      "beforeend",
      '<nav data-barra-de-abajo=""><button style="margin-left: 11rem">Cuenta</button></nav>',
    ),
  );
  expect(await loQueNoCabeAlDoble(page)).toEqual([
    "con la letra al doble, a 375: button «Cuenta» se sale de la pantalla",
  ]);
});

// -------------------------------------------------------------------------------------- Registre su negocio
test.describe("Registre su negocio", () => {
  const VISTA = texto("talento.abrir.vista");
  const campo = (page: Page, clave: string) =>
    page.getByRole("textbox", { name: texto(`talento.abrir.${clave}`), exact: true });
  const titulo = (page: Page, clave: string) =>
    page.getByRole("heading", { name: texto(`talento.abrir.${clave}`), exact: true });
  const registrar = (page: Page) =>
    page.getByRole("button", { name: texto("talento.abrir.enviar"), exact: true });

  /** Quien todavía no tiene negocio, en el formulario. Ninguna de estas pruebas lo envía. */
  async function abrir(page: Page) {
    await entrar(page);
    await page.goto("/abrir-negocio");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(texto("talento.abrir.titulo"));
    for (const c of ["ruc", "razon_social", "local_nombre", "direccion", "distrito"])
      await expect(campo(page, c)).toBeVisible();
  }

  test("EX-10, EX-18, RF-TAL-02: Registre su negocio conserva sus campos y cumple lo que todas", async ({
    page,
  }) => {
    await abrir(page);
    await expect(registrar(page)).toBeVisible();
    expect(await loQueNoCabeAlDoble(page)).toEqual([]);
    await cumpleLoComun(page, "Registre su negocio");
    expect(leFaltaAlAmbar(await medir(page), texto("talento.abrir.enviar"))).toEqual([]);
  });

  test("EX-08, EX-10, EX-18, RF-TAL-02: Registre su negocio, con el armado del lienzo", async ({
    page,
  }) => {
    await abrir(page);
    const { faltas, pide, suma } = apuntes();

    await aLoAncho(page, COMPUTADORA);
    const medidas = await medir(page);
    suma([...sinAnchos(medidas), ...sinSueltos(medidas)]);
    suma(
      await leFaltaALaPortada(page, {
        tamano: "baja",
        dice: [texto("talento.abrir.titulo"), texto("talento.abrir.bajada")],
        volver: { texto: texto("talento.abrir.volver"), href: "/cuenta" },
      }),
    );
    pide(
      (await loQueDice(page)).includes(texto("talento.abrir.un_local")),
      "no dice que aquí se registra un local y que los demás se suman después",
    );

    // Dos grupos, y al lado cómo se verá; en el teléfono, la vista previa va entre los campos y el botón.
    const vista = page.getByRole("complementary").filter({ hasText: VISTA });
    pide(await aLaDerecha(campo(page, "distrito"), vista), `a 1440 no hay «${VISTA}» al lado`);
    const [ruc] = await cajasDe(campo(page, "ruc"));
    pide(Math.round(ruc?.ancho ?? 0) === 240, `el campo del RUC mide ${ruc?.ancho} px y no 240`);
    await aLoAncho(page, TELEFONO);
    pide(
      await unoDebajoDeOtro(
        titulo(page, "su_empresa"),
        campo(page, "ruc"),
        campo(page, "razon_social"),
        titulo(page, "su_primer_local"),
        campo(page, "local_nombre"),
        campo(page, "direccion"),
        campo(page, "distrito"),
      ),
      "los campos no van en «Su empresa» y «Su primer local»",
    );
    pide(
      await unoDebajoDeOtro(campo(page, "distrito"), vista, registrar(page)),
      `a 375 «${VISTA}» no va entre los campos y el botón`,
    );

    // La vista cambia al escribir. Con el RUC de una persona no dice su nombre (RF-TAL-07).
    const seVe = async () => (await vista.allTextContents()).join(" ");
    await campo(page, "ruc").fill(rucDePrueba());
    await campo(page, "razon_social").fill("Bodega de Prueba");
    await campo(page, "distrito").fill("Comas");
    const conEmpresa = await seVe();
    for (const d of ["Bodega de Prueba", "Comas"])
      pide(conEmpresa.includes(d), `la vista previa no dice «${d}», que se acaba de escribir`);
    const candado = texto("talento.abrir.texto");
    pide(conEmpresa.includes(candado), `la vista previa no dice «${candado}»`);
    await campo(page, "ruc").fill(rucDePrueba("personaNatural"));
    const conPersona = await seVe();
    pide(
      conPersona.includes(texto("talento.publico.negocio_persona")) &&
        !conPersona.includes("Bodega de Prueba"),
      `con el RUC de una persona, la vista previa no dice «${texto("talento.publico.negocio_persona")}»`,
    );

    expect(faltas).toEqual([]);
  });
});

// ------------------------------------------------------------------------------------------------ El Inicio
test.describe("El Inicio", () => {
  const tarjetas = (page: Page) =>
    page.getByRole("listitem").filter({ has: page.locator('a[href^="/aviso/"]') });
  const columnas = (cajas: readonly Caja[]) =>
    new Set(cajas.map((c) => Math.round(c.izquierda))).size;

  /**
   * El Inicio con cuatro avisos y otra página por pedir. Los cuatro llevan los datos del que publicó el escenario:
   * con uno solo no se verían las dos columnas ni «Ver más avisos».
   */
  async function abrir(page: Page) {
    await page.route(/\/api\/talento\/publico\/avisos(\?.*)?$/, async (ruta) => {
      const { avisos } = (await (await ruta.fetch()).json()) as ListaPublica;
      const suyo = avisos.filter((a) => a.id === e.aviso);
      const lista: ListaPublica = {
        avisos: [0, 1, 2, 3].flatMap((i) =>
          suyo.map((a) => ({ ...a, id: i === 0 ? a.id : crypto.randomUUID() })),
        ),
        siguiente: "la-segunda",
      };
      await ruta.fulfill({ json: lista });
    });
    await page.goto("/");
    await expect(tarjetas(page)).toHaveCount(4);
    await expect(
      page.getByRole("button", { name: texto("talento.publico.mas"), exact: true }),
    ).toBeVisible();
  }

  test("EX-10, EX-18, RF-TAL-07: el Inicio no nombra al negocio y cumple lo que todas", async ({
    page,
  }) => {
    await abrir(page);
    await expect(tarjetas(page).first()).toContainText(e.puesto);
    await expect(tarjetas(page).first()).toContainText(texto("talento.publico.publicado_hoy"));
    await expect(page.getByRole("main")).not.toContainText("Pollería de Prueba");
    expect(await loQueNoCabeAlDoble(page)).toEqual([]);
    for (const ancho of [COMPUTADORA, TELEFONO]) {
      await aLoAncho(page, ancho);
      expect(await dondeNoSeToca(tarjetas(page), "la tarjeta")).toEqual([]);
      expect((await medir(page)).sueltos, "ningún enlace suelto subrayado").toEqual([]);
    }
    expect(columnas(await cajasDe(tarjetas(page))), "a 375, una columna").toBe(1);
    await cumpleLoComun(page, "El Inicio");
  });

  test("EX-19, RF-TAL-19: a quien ya entró y no tiene negocio, el Inicio no le pide que entre", async ({
    page,
  }) => {
    await entrar(page);
    await page.goto("/");
    await expect(page.getByText(texto("talento.inicio.bajada"))).toBeVisible();
    await expect(page.locator("[data-portada]")).not.toContainText(/\bentre\b/i);
    await expect(page.getByRole("link", { name: texto("talento.inicio.entrar") })).toHaveCount(0);
  });

  test("EX-08, EX-10, EX-18, RF-TAL-19: el Inicio de una visita, con el armado del lienzo", async ({
    page,
  }) => {
    await abrir(page);
    const { faltas, pide, suma } = apuntes();

    await aLoAncho(page, COMPUTADORA);
    const medidas = await medir(page);
    suma(sinAnchos(medidas));
    // La portada le habla a quien tiene un negocio, y su botón, el único ámbar, lleva a «Para negocios».
    const suBoton = page.locator('[data-portada] a.bg-primary[href="/para-negocios"]');
    pide(
      medidas.ambar.length === 1 && (await cajasDe(suBoton)).length === 1,
      "el único ámbar no es el de la portada, que lleva a «Para negocios»",
    );
    suma(
      await leFaltaALaPortada(page, {
        tamano: "alta",
        dice: [
          "Encuentre gente para su negocio.",
          "Si tiene un negocio, publique aquí sus avisos de trabajo.",
        ],
      }),
    );
    const [titulo, ...pasos] = [
      page.getByRole("heading", { level: 1 }),
      ...["Registre su negocio", "Publique su aviso", "Responda a quienes postulan"].map((p) =>
        page.getByText(p, { exact: true }),
      ),
    ] as const;
    pide(await unoDebajoDeOtro(...pasos), "la portada no dice los tres pasos, en su orden");
    for (const paso of pasos) pide(await aLaDerecha(titulo, paso), "un paso no va junto al título");

    // La lista, con su título a la vista, en dos columnas en la computadora y en una en el teléfono.
    pide(
      (
        await cajasDe(
          page.getByRole("heading", { name: texto("talento.publico.titulo"), exact: true }),
        )
      ).length === 1,
      "la lista no lleva su título a la vista",
    );
    pide(
      columnas(await cajasDe(tarjetas(page))) === 2,
      "a 1440 las tarjetas no van en dos columnas",
    );
    pide(
      (await page.getByRole("main").getByRole("complementary").count()) === 0,
      "todavía hay un aviso al lado de la lista",
    );

    // Cada opción con su sueldo grande, más que sus horas; al pie, cuándo se publicó y «Ver el aviso».
    const tarjeta = tarjetas(page).first();
    const horas = await letraDe(tarjeta, "horas por semana");
    for (const cifra of ["1,300", "60", "1,500"])
      pide(
        horas > 0 && (await letraDe(tarjeta, cifra)) >= horas * MANDA,
        `el sueldo de ${cifra} no manda sobre sus horas`,
      );
    pide(
      (await letraDe(tarjeta, texto("talento.avisos.abrir"))) > 0,
      `la tarjeta no dice «${texto("talento.avisos.abrir")}»`,
    );

    expect(faltas).toEqual([]);
  });

  test("EX-08, RF-TAL-19: la portada del Inicio lleva a su cuenta a quien ya entró", async ({
    page,
  }) => {
    await entrarComo(page, e.postulaciones.enviada.persona);
    await abrir(page);
    await aLoAncho(page, COMPUTADORA);
    const aSuCuenta = page
      .locator('[data-portada] a[href="/cuenta"]')
      .filter({ hasText: "Ir a su cuenta" });
    const { faltas, pide } = apuntes();
    pide((await cajasDe(aSuCuenta)).length === 1, "la portada no tiene «Ir a su cuenta»");
    expect((await medir(page)).ambar.length, "un ámbar como mucho").toBeLessThanOrEqual(1);

    expect(faltas).toEqual([]);
  });
});

// ------------------------------------------------------------------------------------- La ficha del trabajo
test.describe("La ficha del trabajo", () => {
  const NEGOCIO = "Pollería de Prueba S.A.C.";
  /** El botón de postular, con el nombre de hoy o con el del lienzo. */
  const postular = (page: Page) => page.getByRole("button", { name: /postular$/i });
  const reportar = (page: Page) =>
    page.getByRole("button", { name: texto("talento.reportes.boton"), exact: true });

  /** El aviso del escenario, con sus tres opciones, para quien no entró. */
  async function abrir(page: Page) {
    await page.goto(`/aviso/${e.aviso}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(e.puesto);
    await expect(postular(page)).toBeVisible();
    await expect(reportar(page)).toBeVisible();
  }

  test("EX-10, EX-18, RF-TAL-07: la ficha dice el negocio, deja «Postular» a la vista en el teléfono y cumple lo que todas", async ({
    page,
  }) => {
    await abrir(page);
    await expect(page.getByRole("main")).toContainText(NEGOCIO);
    // La insignia es un estado: su ícono va con la palabra.
    const insignia = page.getByText(texto("talento.publico.insignia"), { exact: true });
    await expect(insignia.locator("xpath=..").locator("svg")).not.toHaveCount(0);
    expect(await loQueNoCabeAlDoble(page)).toEqual([]);
    // En el teléfono queda fijo abajo, sobre la barra de pestañas: arriba, a la mitad y al final de la ficha.
    await aLoAncho(page, TELEFONO);
    for (const parte of [0, 0.5, 1]) {
      await page.evaluate((p) => {
        const { scrollHeight, clientHeight } = document.documentElement;
        window.scrollTo({ top: (scrollHeight - clientHeight) * p, behavior: "instant" });
      }, parte);
      await postular(page).click({ trial: true });
      await expect(postular(page)).toBeInViewport({ ratio: 1 });
    }
    await cumpleLoComun(page, "La ficha del trabajo");
  });

  test("EX-08, EX-10, EX-18, RF-TAL-07, RF-TAL-08: la ficha del trabajo, con el armado del lienzo", async ({
    page,
  }) => {
    await abrir(page);
    const { faltas, pide, suma } = apuntes();

    await aLoAncho(page, COMPUTADORA);
    const medidas = await medir(page);
    suma([...leFaltaAlAmbar(medidas, "Postular"), ...sinAnchos(medidas), ...sinSueltos(medidas)]);
    suma(
      await leFaltaALaPortada(page, {
        tamano: "baja",
        dice: [e.puesto, NEGOCIO],
        volver: { texto: "Volver a los trabajos", href: "/" },
      }),
    );
    suma(await leFaltaParaDiscreto(reportar(page), texto("talento.reportes.boton")));

    // La insignia, el distrito y cuándo se publicó, en una línea; debajo, los dos bloques.
    const main = page.getByRole("main");
    const linea = [
      texto("talento.publico.insignia"),
      "San Juan de Lurigancho",
      texto("talento.publico.publicado_hoy"),
    ].map((t) => main.getByText(t, { exact: true }).first());
    for (const [i, dato] of linea.slice(1).entries())
      pide(
        await aLaDerecha(linea[i] ?? dato, dato),
        "la insignia, el distrito y cuándo se publicó no van en una línea",
      );
    for (const bloque of [texto("talento.publico.experiencia"), "Qué hará"])
      pide((await letraDe(main, bloque)) > 0, `falta el bloque «${bloque}»`);

    // El panel de pago, al lado: cada opción con su sueldo grande, «Postular» y lo que conviene saber antes.
    const panel = page
      .locator("main :is(aside, section, [role=region])")
      .filter({ has: page.getByRole("heading", { name: "Opciones de sueldo", exact: true }) })
      .last();
    const seLee = (await panel.allTextContents()).join(" ");
    pide(seLee !== "", "falta el panel «Opciones de sueldo»");
    const queHara = main.getByText("Qué hará", { exact: true });
    const opciones = page.getByRole("heading", { name: "Opciones de sueldo", exact: true });
    pide(
      (await aLaDerecha(queHara, panel)) && (await unoDebajoDeOtro(opciones, postular(page))),
      "a 1440 el panel de sueldo, con «Postular» debajo, no va al lado",
    );
    const horas = await letraDe(panel, "horas por semana");
    for (const cifra of ["1,300", "60", "1,500"])
      pide(
        horas > 0 && (await letraDe(panel, cifra)) >= horas * MANDA,
        `el sueldo de ${cifra} no manda sobre sus horas`,
      );
    const dice = await loQueDice(page);
    for (const t of [
      "Usted elige la opción al postular.",
      "Puede postular hasta el",
      "Antes de enviar, usted acepta lo que el negocio verá.",
    ])
      pide(dice.includes(t), `no dice «${t}»`);
    // En la computadora, «Postular» va dentro del panel, después de las opciones, y no tapa lo que se lee
    // antes de tocarlo: ni fijo ni encima de esas frases.
    const [boton] = await cajasDe(postular(page));
    for (const t of [
      texto("talento.postular.gratis"),
      "Puede postular hasta el",
      "Antes de enviar, usted acepta lo que el negocio verá.",
    ]) {
      const [frase] = await cajasDe(panel.getByText(t));
      pide(
        boton !== undefined && frase !== undefined && boton.abajo <= frase.arriba + 1,
        `«Postular» no va antes de «${t}» sin taparla`,
      );
    }
    await aLoAncho(page, TELEFONO);
    pide(
      (await cajasDe(panel)).length === 1 && !(await aLaDerecha(queHara, panel)),
      "a 375 no va una columna con el panel de pago",
    );

    expect(faltas).toEqual([]);
  });

  test("EX-10, EX-19, RF-TAL-07: en una computadora de poco alto «Postular» no queda fijo, y el plazo dice su hora", async ({
    page,
  }) => {
    await page.setViewportSize({ width: COMPUTADORA, height: 900 });
    await abrir(page);
    await page.setViewportSize({ width: 1280, height: 560 });
    // Fijo abajo taparía las opciones de sueldo del panel.
    await expect(page.locator("[data-barra-de-accion]")).toHaveCSS("position", "static");
    await expect(page.getByRole("main")).toContainText(
      /Puede postular hasta el \d{2}\/\d{2}\/\d{4} a las \d{1,2}:\d{2}\./,
    );
    const gratis = page.getByText(texto("talento.postular.gratis"), { exact: true });
    await expect(gratis.locator("xpath=..").locator(":scope > svg")).toHaveCount(1);
  });
});

// ----------------------------------------------------------------------------------------- Quienes postulan
test.describe("Quienes postulan", () => {
  const TOPE = "Abrir una postulación cuenta para el tope";
  const fichaDe = (id: string) => `/avisos/${e.aviso}/postulaciones/${id}`;
  // Por lo que dice cada una: valen armadas como lista, como tabla o como filas.
  const filas = (page: Page) =>
    page.locator("main :is(li, tr, [role=row])").filter({ hasText: /Postulación de/ });
  const filaDe = (page: Page, id: string) =>
    filas(page).filter({ has: page.locator(`a[href="${fichaDe(id)}"]`) });
  const seAbren = (page: Page) =>
    filas(page).filter({ has: page.locator(`a[href^="${fichaDe("")}"]`) });
  const columna = (page: Page, name: string) =>
    page.getByRole("columnheader", { name, exact: true });
  /** En el teléfono no hay tabla: una tarjeta por postulación. */
  const tarjetas = (page: Page) =>
    page
      .getByRole("list", { name: texto("talento.postulantes.etapa.todas"), exact: true })
      .locator(":scope > li");

  /**
   * Las cuatro postulaciones del escenario, como las ve la dueña, y dos cosas que el escenario no trae: una suya, de
   * antes de sumarse al negocio, y otra página por pedir. Devuelve lo que se pide a /leer, que gasta una lectura.
   */
  async function abrir(page: Page) {
    // Con todas en la lista, que es lo que se mide aquí; las columnas, en postulantes-por-etapa.e2e.ts.
    await prefiereLaLista(page);
    await page.setViewportSize({ width: COMPUTADORA, height: 900 });
    await entrarComo(page, e.duena);
    const leidas: string[] = [];
    page.on("request", (p) => {
      if (p.url().endsWith("/leer")) leidas.push(p.url());
    });
    await page.route(
      (url) => url.pathname === `/api/talento/negocio/avisos/${e.aviso}/postulaciones`,
      async (ruta) => {
        const cuerpo = await (await ruta.fetch()).json();
        // Las de cada etapa llegan aparte y van como están: aquí se mira la lista con todas.
        if ("etapas" in cuerpo) return ruta.fulfill({ json: cuerpo });
        const lista = cuerpo as PostulacionesDelAviso;
        const suya = lista.postulaciones.slice(0, 1).map((p) => ({
          ...p,
          id: crypto.randomUUID(),
          esSuya: true,
          nombre: null,
          sePuedeResponder: false,
          vistaPrimeraEn: new Date().toISOString(),
        }));
        const con: PostulacionesDelAviso = {
          ...lista,
          postulaciones: [...lista.postulaciones, ...suya],
          siguiente: "la-segunda",
        };
        await ruta.fulfill({ json: con });
      },
    );
    await page.goto(`/avisos/${e.aviso}/postulaciones`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(e.puesto);
    await expect(filas(page)).toHaveCount(5);
    await expect(seAbren(page)).toHaveCount(4);
    return leidas;
  }

  test("EX-10, EX-18, RF-TAL-10: Quienes postulan no gasta una lectura sola, no abre la suya y cumple lo que todas", async ({
    page,
  }) => {
    const leidas = await abrir(page);
    const laSuya = filas(page).filter({ hasText: texto("talento.postulantes.es_suya") });
    await expect(laSuya).toHaveCount(1);
    // La suya no dice cuándo la abrieron (CV093): la raya de lo que no se muestra (EX-19).
    await expect(laSuya).toContainText(texto("formato.dato.falta"));
    await expect(laSuya).not.toContainText(/La abrió|Sin abrir/);
    expect((await loQueDice(page)).split(TOPE).length - 1, "el tope se dice una vez").toBe(1);
    expect(await loQueNoCabeAlDoble(page)).toEqual([]);
    for (const ancho of [COMPUTADORA, TELEFONO]) {
      await aLoAncho(page, ancho);
      if (ancho === COMPUTADORA)
        expect(await dondeNoSeToca(seAbren(page), "la postulación")).toEqual([]);
      else await expect(tarjetas(page)).toHaveCount(5);
      // «Cerrar aviso», y en el teléfono el título de cada tarjeta, van sueltos y sin ícono: se subrayan, como en
      // la maqueta (EX-18).
      const titulos =
        ancho === TELEFONO
          ? await tarjetas(page).evaluateAll((ts) =>
              ts.map((x) => x.querySelector("a")?.textContent),
            )
          : [];
      const otros = (await medir(page)).sueltos.filter((x) => !titulos.includes(x));
      expect(otros, "ningún otro enlace suelto subrayado").toEqual([
        texto("talento.postulantes.cerrar_aviso"),
      ]);
    }
    await cumpleLoComun(page, "Quienes postulan");
    expect(leidas, "ninguna lectura sin tocar «Abrir»").toEqual([]);

    // Con una ficha abierta, la lista sigue a su lado (R12): el armado nuevo no se la come.
    await aLoAncho(page, COMPUTADORA);
    await seAbren(page).first().getByRole("link").click();
    const ficha = page.getByRole("complementary", { name: texto("talento.postulantes.elegida") });
    await expect(ficha.getByRole("heading").first()).toBeVisible();
    expect(await aLaDerecha(filas(page), ficha), "la ficha, al lado de la lista").toBe(true);
    expect((await medir(page)).seSale, "con la ficha al lado").toEqual([]);
  });

  test("EX-08, EX-10, EX-18, EX-29, RF-TAL-10: Quienes postulan, con el armado del lienzo", async ({
    page,
  }) => {
    const leidas = await abrir(page);
    const { faltas, pide, suma } = apuntes();

    await aLoAncho(page, COMPUTADORA);
    // Su encabezado es el del aviso, como en la maqueta: el puesto, su sueldo, compartirlo y cerrarlo.
    suma(
      await leFaltaParaDiscreto(
        page.getByRole("link", { name: texto("talento.postulantes.a_mis_avisos") }).last(),
        "Mis avisos",
      ),
    );
    pide((await page.locator("[data-portada]").count()) === 0, "todavía lleva la portada oscura");
    for (const clave of ["compartir", "cerrar_aviso"])
      pide(
        (await page
          .getByRole("link", { name: texto(`talento.postulantes.${clave}`), exact: true })
          .count()) === 1,
        `falta «${texto(`talento.postulantes.${clave}`)}»`,
      );
    suma(sinAnchos(await medir(page)));
    pide(
      (await page.getByRole("button", { name: "Ver más postulaciones", exact: true }).count()) ===
        1,
      "falta «Ver más postulaciones»",
    );

    // El aviso del tope va una vez, en la misma nota que dice cómo se conoce a la persona, con su ícono.
    const enUnaNota = await page.locator("main *").evaluateAll((es, tope) => {
      const caja = es
        .filter((x) => x.textContent?.includes(tope))
        .filter((x) => x.textContent?.includes("Abra una postulación para conocer"))
        .at(-1);
      // El ícono va dentro de lo que junta los dos textos o a su lado, nunca en una fila de la lista.
      return [caja, caja?.parentElement].some(
        (x) => x?.querySelector("svg") && !/Postulación de/.test(x.textContent ?? ""),
      );
    }, TOPE);
    pide(enUnaNota, "el tope y cómo se conoce a la persona no van en una nota con su ícono");

    // En la computadora, una tabla: cada postulación con su hora, en qué va y cuándo se abrió.
    const COLUMNAS = ["Postulación", "En qué va", "Abierta por primera vez"];
    for (const c of COLUMNAS)
      pide((await cajasDe(columna(page, c))).length === 1, `a 1440 falta la columna «${c}»`);
    const { enviada, paraLaProxima } = e.postulaciones;
    const dicen = await filas(page).allTextContents();
    pide(
      dicen.every((d) => /\d{1,2}:\d{2}/.test(d)),
      "una postulación no dice su hora",
    );
    const sinAbrir = filaDe(page, enviada.id).filter({ hasText: "Sin abrir" });
    pide((await sinAbrir.count()) === 1, "la que nadie abrió no dice «Sin abrir»");
    pide(
      (await filaDe(page, paraLaProxima.id).filter({ hasText: "Sin abrir" }).count()) === 0,
      "la que ya se abrió dice «Sin abrir»",
    );
    // «Para la próxima» no parece pendiente: su ícono es otro que el de la que espera.
    const icono = (id: string, situacion: "enviada" | "para_la_proxima") =>
      filaDe(page, id)
        .getByText(texto(`talento.situacion_negocio.${situacion}`), { exact: true })
        .evaluateAll((es) => es.map((x) => x.querySelector("svg")?.outerHTML ?? "").join(""));
    pide(
      (await icono(enviada.id, "enviada")) !== (await icono(paraLaProxima.id, "para_la_proxima")),
      "«Para la próxima» lleva el ícono de lo que está pendiente",
    );

    // En el teléfono, una tarjeta por postulación, todas del mismo ancho y sin los títulos de las columnas.
    await aLoAncho(page, TELEFONO);
    for (const c of COLUMNAS)
      pide((await cajasDe(columna(page, c))).length === 0, `a 375 todavía se ve la columna «${c}»`);
    const cajas = await cajasDe(tarjetas(page));
    pide(cajas.length === 5, `a 375 hay ${cajas.length} tarjetas y no 5`);
    pide(
      new Set(cajas.map((c) => `${c.izquierda} ${c.derecha}`)).size === 1 &&
        cajas.every((c) => c.izquierda > 0 && c.derecha < TELEFONO),
      "a 375 las tarjetas no van con el margen de la página",
    );
    expect(leidas, "ninguna lectura sin tocar «Abrir»").toEqual([]);

    expect(faltas).toEqual([]);
  });

  test("EX-19, EX-29, RF-TAL-10: cuándo se abrió dice el día, y en el teléfono cada tarjeta dice cómo se abre", async ({
    page,
  }) => {
    await abrir(page);
    const { paraLaProxima, enviada } = e.postulaciones;
    await aLoAncho(page, COMPUTADORA);
    // Después de esa va la de «Responder» (R41), vacía en la que ya no tiene respuestas.
    const celdas = filaDe(page, paraLaProxima.id).getByRole("cell");
    await expect(celdas.nth(1)).toHaveText(/Hoy$/);
    await expect(page.locator("main")).not.toContainText("La abrió");
    await aLoAncho(page, TELEFONO);
    const de = (id: string) =>
      tarjetas(page).filter({ has: page.locator(`a[href="${fichaDe(id)}"]`) });
    await expect(
      de(enviada.id).getByText(texto("talento.postulantes.abrir"), { exact: true }),
    ).toBeVisible();
    await expect(
      de(paraLaProxima.id).getByText(texto("talento.postulantes.ver_ficha"), { exact: true }),
    ).toBeVisible();
    const laSuya = tarjetas(page).filter({ hasText: texto("talento.postulantes.es_suya") });
    await expect(laSuya).toHaveCount(1);
    await expect(laSuya.getByRole("link")).toHaveCount(0);
  });

  /** En cuántos renglones se dibuja el texto de lo que se le dé, y dónde empieza a la izquierda. */
  const dibujo = (donde: Locator) =>
    donde.evaluate((el) => {
      const textos = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      const cajas: DOMRect[] = [];
      for (let t = textos.nextNode(); t; t = textos.nextNode()) {
        const rango = document.createRange();
        rango.selectNodeContents(t);
        cajas.push(...rango.getClientRects());
      }
      return {
        renglones: new Set(cajas.map((c) => Math.round(c.top))).size,
        izquierda: Math.round(Math.min(...cajas.map((c) => c.left))),
      };
    });

  test("EX-08, RF-TAL-10: en la computadora, el título de cada columna va en un solo renglón", async ({
    page,
  }) => {
    await abrir(page);
    for (const ancho of [1280, COMPUTADORA]) {
      await aLoAncho(page, ancho);
      for (const c of ["Postulación", "En qué va", "Abierta por primera vez"])
        expect((await dibujo(columna(page, c))).renglones, `«${c}» a ${ancho}`).toBe(1);
    }
  });

  test("EX-10, EX-29, RF-TAL-10: en el teléfono, la postulación propia y su nota llevan el margen de las demás", async ({
    page,
  }) => {
    await abrir(page);
    await aLoAncho(page, TELEFONO);
    // Su título y su nota, contra el título y los datos de la de otra persona.
    const laSuya = tarjetas(page).filter({ hasText: texto("talento.postulantes.es_suya") });
    const otra = tarjetas(page).filter({
      has: page.locator(`a[href="${fichaDe(e.postulaciones.enviada.id)}"]`),
    });
    const titulo = (t: Locator) => t.getByText(/^Postulación de hoy$/).first();
    const margen = (await dibujo(otra.getByText(/^Espera su respuesta/))).izquierda;
    expect(margen, "las demás tarjetas no van pegadas al borde").toBeGreaterThan(0);
    expect((await dibujo(titulo(laSuya))).izquierda, "la suya").toBe(
      (await dibujo(titulo(otra))).izquierda,
    );
    const nota = laSuya.getByText(texto("talento.postulantes.es_suya_texto"));
    expect((await dibujo(nota)).izquierda, "su nota").toBe(margen);
  });
});

// El Inicio del negocio en un navegador (RF-TAL-58, R51): qué ve la dueña, quien solo publica y quien solo revisa, sin
// nada pendiente, sin avisos y cuando algo no carga. Los números se simulan en la respuesta del servidor, para que
// salgan todos los renglones a la vez; que cuadren con la base lo prueban el servidor y escenario.e2e.ts, que hace el
// recorrido con datos de verdad.
import type { InicioDelNegocio } from "@coddvisor/empleo/contratos";
import { rucDePrueba } from "@coddvisor/pais-pe";
import { texto as delNegocio } from "@coddvisor/textos/negocio";
import { texto as deLaWeb } from "@coddvisor/textos/pruebas";
import { expect, type Page, test } from "@playwright/test";
import { entrarComo, PUESTO_LARGO, perfilDe } from "./escenario.ts";
import { PERSONAS } from "./personas.ts";
import { revisar } from "./revisar.ts";

const t = (clave: string, datos?: Record<string, string>) =>
  delNegocio(`talento.inicio_del_negocio.${clave}`, datos);
const ZONA = "America/Lima";
const uno = crypto.randomUUID();
const dos = crypto.randomUUID();
const tres = crypto.randomUUID();
/** Las 9:00 del 28/12/2026 en Lima: la hora del recorrido de Rosa. */
const LAS_NUEVE = new Date("2026-12-28T09:00:00-05:00");

const local = crypto.randomUUID();
const NEGOCIO = {
  id: crypto.randomUUID(),
  nombre: "Panadería Trigo Dorado",
  empresa: { identificadorTributario: null, paisCodigo: "PE" },
  locales: [
    {
      id: local,
      nombre: "Principal",
      direccion: "Calle 1",
      distrito: "Los Olivos",
      zonaHoraria: ZONA,
    },
  ],
};
const aviso = (avisoId: string, puesto: string) => ({
  avisoId,
  puesto,
  establecimientoId: local,
});
const LIMPIEZA = aviso(uno, "Limpieza del local");
const HORNO = aviso(dos, "Ayudante de panadería");
const CAJA = aviso(tres, "Caja");
const LLENO: InicioDelNegocio = {
  zonaHoraria: ZONA,
  avisos: { hay: true, abiertos: 2 },
  revisa: {
    esperan: 6,
    postularon: 24,
    avisoQueLleva: dos,
    entrevistas: {
      dias: 7,
      cuantas: 1,
      proxima: { iniciaEn: "2026-12-30T15:40:00-05:00", zonaHoraria: ZONA, primerNombre: "Ana" },
    },
  },
  porResolver: {
    filas: [
      {
        tipo: "esperan",
        ...LIMPIEZA,
        cuantas: 2,
        hasta: "2027-01-01T12:00:00-05:00",
        dias: 10,
        zonaHoraria: ZONA,
      },
      { tipo: "esperan", ...HORNO, cuantas: 4, hasta: null, dias: 10, zonaHoraria: ZONA },
      { tipo: "escribieron", ...HORNO, cuantas: 1 },
      {
        tipo: "por_vencer",
        ...CAJA,
        diasParaVencer: 1,
        venceEn: "2026-12-29T12:00:00-05:00",
        zonaHoraria: ZONA,
      },
    ],
    total: 4,
  },
};
/** A quien solo revisa no le llega lo que vence: eso es de quien publica. */
const SOLO_REVISA: InicioDelNegocio = {
  ...LLENO,
  porResolver: { filas: LLENO.porResolver.filas.slice(0, 3), total: 3 },
};
const PUBLICA = "talento.publicar_avisos";
const REVISA = "talento.revisar_postulantes";

/** Rosa entra y registra su negocio, y el servidor le responde lo que la prueba pide. */
async function abrirInicio(
  page: Page,
  quien: keyof typeof PERSONAS,
  inicio: InicioDelNegocio,
  {
    permisos = [PUBLICA, REVISA],
    negocio = NEGOCIO,
  }: { permisos?: readonly string[]; negocio?: typeof NEGOCIO } = {},
) {
  await entrarComo(page, perfilDe(PERSONAS[quien]));
  await page.getByRole("link", { name: deLaWeb("talento.cuenta.abrir_negocio") }).click();
  await page.getByLabel(deLaWeb("talento.abrir.ruc")).fill(rucDePrueba());
  await page.getByLabel(deLaWeb("talento.abrir.razon_social")).fill("Trigo Dorado S.A.C.");
  await page.getByLabel(deLaWeb("talento.abrir.direccion")).fill("Calle de Prueba 123");
  await page.getByLabel(deLaWeb("talento.abrir.distrito")).fill("Los Olivos");
  await page.getByRole("button", { name: deLaWeb("talento.abrir.enviar") }).click();
  await expect(
    page.getByRole("region", { name: deLaWeb("talento.cuenta.su_negocio") }),
  ).toBeVisible();
  await page.route("**/api/negocio/permisos", (r) =>
    r.fulfill({ json: { permisos: permisos.map((codigo) => ({ codigo, locales: null })) } }),
  );
  await page.route("**/api/negocio", (r) => r.fulfill({ json: negocio }));
  await page.route("**/api/talento/negocio/inicio", (r) => r.fulfill({ json: inicio }));
  await page.clock.setFixedTime(LAS_NUEVE);
  await page.goto("/negocio/inicio");
  await expect(page.getByRole("heading", { level: 1, name: "Inicio" })).toBeVisible();
}

const lista = (page: Page, clave: string) =>
  page.getByRole("list", { name: t(clave), exact: true }).getByRole("listitem");

test("RF-TAL-58, EX-07, EX-15, EX-19, EX-31: la dueña lee qué le falta hacer, cada cosa una vez y con su botón", async ({
  page,
}) => {
  await abrirInicio(page, "duenaDelInicio", LLENO);
  await expect(
    page.getByRole("heading", { level: 2, name: "Buenos días, Rosa", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Panadería Trigo Dorado, Los Olivos. Hoy es 28/12/2026."),
  ).toBeVisible();

  const accesos = lista(page, "accesos");
  await expect(accesos).toHaveText([
    "Publicar un aviso",
    "Revisar postulantes 6 esperan respuesta",
  ]);
  await expect(accesos.nth(1).getByRole("link")).toHaveAttribute(
    "href",
    `/avisos/${dos}/postulaciones`,
  );
  await expect(lista(page, "cifras")).toHaveText([
    "Avisos abiertos2Ver avisos",
    "Postulantes nuevos6Por responder",
    "Entrevistas, próximos 7 días1La próxima: 30/12/2026, 15:40, Ana",
  ]);
  const cosas = lista(page, "por_resolver");
  await expect(cosas).toHaveText([
    "2 personas esperan su respuestaLimpieza del local. Responda hasta el 01/01/2027.Revisar",
    "4 personas esperan su respuestaAyudante de panadería. La primera espera desde hace más de 10 días.Revisar",
    "1 persona le escribióAyudante de panaderíaRevisar",
    "Caja: vence mañanaAbrir el aviso",
  ]);
  const lleva = await cosas
    .getByRole("link")
    .evaluateAll((l) => l.map((a) => a.getAttribute("href")));
  expect(lleva).toEqual([
    `/avisos/${uno}/postulaciones`,
    `/avisos/${dos}/postulaciones`,
    `/avisos/${dos}/postulaciones`,
    `/avisos/${tres}`,
  ]);
  await expect(page.getByRole("region", { name: t("lograron") })).toHaveCount(1);
  await expect(page.getByRole("region", { name: t("lograron") })).toContainText(
    `24${t("postularon.varias")}`,
  );
  // Con cuatro de cuatro a la vista, no dice que haya más.
  await expect(page.getByText(/^Hay /)).toHaveCount(0);
  // El menú marca una sola fila: Inicio, la primera.
  const menu = page.getByRole("navigation");
  await expect(menu.locator('[aria-current="page"]')).toHaveCount(1);
  await expect(menu.getByRole("link").first()).toHaveAttribute("href", "/negocio/inicio");
  await expect(menu.getByRole("link").first()).toHaveAttribute("aria-current", "page");
});

test("RF-TAL-58, EX-18: a 375 y a 1280 px, en claro y en oscuro, sin faltas de axe ni de las reglas visuales", async ({
  page,
}) => {
  test.setTimeout(90_000);
  await abrirInicio(page, "duenaDelInicioRevisada", LLENO);
  for (const ancho of [
    { width: 375, height: 812 },
    { width: 1280, height: 800 },
  ]) {
    await page.setViewportSize(ancho);
    await revisar(page, `Inicio del negocio, a ${ancho.width}`);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      ),
    ).toBeLessThanOrEqual(0);
  }
});

test("RF-TAL-58: lo que frena un aviso va con su motivo, dice cuántas cosas más hay y, con dos locales, de cuál es", async ({
  page,
}) => {
  const otro = { ...NEGOCIO.locales[0], id: crypto.randomUUID(), nombre: "Tienda de Comas" };
  const filas: InicioDelNegocio["porResolver"]["filas"] = [
    { tipo: "pausado", ...LIMPIEZA },
    { tipo: "no_publicado", ...HORNO, motivo: "no_es_un_trabajo" },
    { tipo: "no_publicado", ...CAJA, motivo: null },
    {
      tipo: "esperan",
      ...aviso(crypto.randomUUID(), PUESTO_LARGO),
      cuantas: 1,
      hasta: "2026-12-28T23:00:00-05:00",
      dias: 10,
      zonaHoraria: ZONA,
    },
    {
      tipo: "esperan",
      ...LIMPIEZA,
      establecimientoId: otro.id,
      cuantas: 1,
      hasta: null,
      dias: 1,
      zonaHoraria: ZONA,
    },
  ];
  await page.setViewportSize({ width: 360, height: 800 });
  await abrirInicio(
    page,
    "duenaDelInicioConFrenos",
    { ...LLENO, porResolver: { filas, total: 8 } },
    { negocio: { ...NEGOCIO, locales: [...NEGOCIO.locales, otro] as typeof NEGOCIO.locales } },
  );
  // Con dos locales no hay un distrito que decir.
  await expect(page.getByText("Panadería Trigo Dorado. Hoy es 28/12/2026.")).toBeVisible();
  const cosas = lista(page, "por_resolver");
  await expect(cosas.nth(0)).toContainText("Limpieza del local: está pausado");
  await expect(cosas.nth(0)).toContainText(t("pausado_texto"));
  await expect(cosas.nth(1)).toContainText("Ayudante de panadería: no se publicó");
  await expect(cosas.nth(1)).toContainText(deLaWeb("talento.motivos_del_equipo.no_es_un_trabajo"));
  await expect(cosas.nth(2)).toContainText(t("no_publicado_sin_motivo"));
  await expect(cosas.nth(3)).toContainText("Responda hoy.");
  await expect(cosas.nth(3)).toContainText("Principal");
  await expect(cosas.nth(4)).toContainText("Espera desde hace más de un día.");
  await expect(cosas.nth(4)).toContainText("Tienda de Comas");
  await expect(page.getByRole("link", { name: t("hay_mas.varias", { n: "3" }) })).toHaveAttribute(
    "href",
    "/avisos",
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

test("RF-TAL-58, RF-TAL-18: quien solo publica no ve números de personas, y quien solo revisa no ve «Publicar un aviso»", async ({
  page,
}) => {
  const vencen = LLENO.porResolver.filas.filter((f) => f.tipo === "por_vencer");
  await abrirInicio(
    page,
    "quienSoloPublica",
    { ...LLENO, revisa: null, porResolver: { filas: vencen, total: 1 } },
    { permisos: [PUBLICA] },
  );
  await expect(lista(page, "accesos")).toHaveText(["Publicar un aviso"]);
  await expect(lista(page, "cifras")).toHaveCount(1);
  await expect(page.getByRole("main")).not.toContainText(/postul|entrevista|\bAna\b/i);

  await page.unroute("**/api/negocio/permisos");
  await page.route("**/api/negocio/permisos", (r) =>
    r.fulfill({ json: { permisos: [{ codigo: REVISA, locales: null }] } }),
  );
  await page.unroute("**/api/talento/negocio/inicio");
  await page.route("**/api/talento/negocio/inicio", (r) => r.fulfill({ json: SOLO_REVISA }));
  await page.reload();
  await expect(lista(page, "accesos")).toHaveText(["Revisar postulantes 6 esperan respuesta"]);
  await expect(lista(page, "cifras")).toHaveCount(3);
  await expect(lista(page, "por_resolver")).toHaveCount(3);
  await expect(page.locator('a[href="/avisos/nuevo"]')).toHaveCount(0);
});

test("RF-TAL-58, EX-14: sin pendientes lee que está al día; sin avisos, cómo publicar el primero", async ({
  page,
}) => {
  const alDia: InicioDelNegocio = {
    ...LLENO,
    revisa: {
      esperan: 0,
      postularon: 0,
      avisoQueLleva: null,
      entrevistas: { dias: 7, cuantas: 0, proxima: null },
    },
    porResolver: { filas: [], total: 0 },
  };
  await abrirInicio(page, "duenaDelInicioAlDia", alDia);
  await expect(page.getByRole("heading", { name: t("nada_por_resolver") })).toBeVisible();
  await expect(lista(page, "accesos").nth(1)).toHaveText("Revisar postulantes Está al día");
  await expect(lista(page, "accesos").nth(1).getByRole("link")).toHaveAttribute("href", "/avisos");
  await expect(lista(page, "cifras").nth(1)).toHaveText("Postulantes nuevos0Ninguno");
  await expect(lista(page, "cifras").nth(2)).toContainText("Ninguna");
  // Nadie postuló: no se dice que lograron cero.
  await expect(page.getByText(t("lograron"))).toHaveCount(0);

  const responde = async (inicio: InicioDelNegocio) => {
    await page.unroute("**/api/talento/negocio/inicio");
    await page.route("**/api/talento/negocio/inicio", (r) => r.fulfill({ json: inicio }));
    await page.reload();
  };
  await responde({ ...alDia, avisos: { hay: false, abiertos: 0 } });
  await expect(page.getByRole("heading", { name: t("sin_avisos_titulo") })).toBeVisible();
  await expect(
    page.getByRole("main").getByRole("link", { name: deLaWeb("talento.avisos.nuevo") }),
  ).toHaveCount(1);
  await expect(lista(page, "cifras")).toHaveCount(0);
  await revisar(page, "Inicio sin avisos");

  // Quien no publica ni revisa tampoco lee un cero: se le dice por qué no hay nada.
  await page.unroute("**/api/negocio/permisos");
  await page.route("**/api/negocio/permisos", (r) => r.fulfill({ json: { permisos: [] } }));
  await responde({ ...alDia, avisos: null, revisa: null });
  await expect(page.getByRole("heading", { name: t("sin_papel_titulo") })).toBeVisible();
});

test("RF-TAL-58, EX-18: con la letra grande, en un celular angosto, ninguna palabra ni número se parte", async ({
  page,
}) => {
  await abrirInicio(page, "duenaDelInicioConLetraGrande", LLENO);
  await page.evaluate(() => document.fonts.ready);
  for (const width of [320, 360, 375])
    for (const letra of [16, 18, 20, 22, 24]) {
      await page.setViewportSize({ width, height: 800 });
      await page.evaluate((px) => {
        document.documentElement.style.fontSize = `${px}px`;
      }, letra);
      const partidas = await page.evaluate(
        (nombres) =>
          nombres.flatMap((nombre) => {
            const lista = document.querySelector(`ul[aria-label="${nombre}"]`);
            if (!lista) return [`falta ${nombre}`];
            const paso = document.createTreeWalker(lista, NodeFilter.SHOW_TEXT);
            const malas: string[] = [];
            while (paso.nextNode()) {
              const nodo = paso.currentNode;
              for (const p of (nodo.textContent ?? "").matchAll(/\S+/g)) {
                const r = document.createRange();
                r.setStart(nodo, p.index);
                r.setEnd(nodo, p.index + p[0].length);
                if (new Set([...r.getClientRects()].map((c) => Math.round(c.top))).size > 1)
                  malas.push(p[0]);
              }
            }
            return malas;
          }),
        [t("accesos"), t("cifras")],
      );
      expect(partidas, `a ${width} px con letra ${letra}`).toEqual([]);
    }
});

test("RF-TAL-58, EX-04: si no carga, lo dice sin ninguna cifra y deja reintentar", async ({
  page,
}) => {
  await abrirInicio(page, "duenaDelInicioSinRed", LLENO);
  await page.unroute("**/api/talento/negocio/inicio");
  await page.route("**/api/talento/negocio/inicio", (r) => r.abort());
  await page.reload();
  await expect(
    page.getByRole("heading", { level: 1, name: deLaWeb("talento.error.titulo") }),
  ).toBeVisible();
  await expect(lista(page, "cifras")).toHaveCount(0);
  await page.unroute("**/api/talento/negocio/inicio");
  await page.route("**/api/talento/negocio/inicio", (r) => r.fulfill({ json: LLENO }));
  await page.getByRole("button", { name: deLaWeb("talento.error.reintentar") }).click();
  await expect(lista(page, "cifras")).toHaveCount(3);
});

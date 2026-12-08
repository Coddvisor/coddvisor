// Talento R6 de punta a punta, en Chromium a 375 px (RF-TAL-18): la dueña suma
// un local desde su equipo, da el código de su app de códigos e invita a una
// encargada de ese local. La encargada abre el enlace en su propio navegador,
// entra con Google desde la invitación, vuelve a ella y la acepta: ve solo el
// aviso de su local. La dueña la suspende, y la pantalla siguiente de la
// encargada dice que ya no tiene acceso a ese negocio. Su equipo y la
// invitación, sin faltas de axe en claro y en oscuro (RF-TAL-19).
//
// Las ayudas (entrar con el Google falso, pedir a la API, revisar con axe) son
// las de reportar.e2e.ts.
import AxeBuilder from "@axe-core/playwright";
import { codigoDelPaso, deBase32, pasoDe } from "@coddvisor/identidad/servidor";
import { RUC_DE_PRUEBA } from "@coddvisor/pais-pe";
import { texto } from "@coddvisor/textos";
import { type Browser, expect, type Page, test } from "@playwright/test";
import { aLaMano, retenerLaLectura } from "./mientras-carga.ts";
import { ORIGEN, PERSONAS } from "./personas.ts";

interface Perfil {
  readonly sub: string;
  readonly email: string;
  readonly email_verified: boolean;
  readonly name: string;
}
type Persona = (typeof PERSONAS)[keyof typeof PERSONAS];

const perfilDe = (p: Persona): Perfil => ({
  sub: `sub-${crypto.randomUUID()}`,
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

/** El Google falso: vuelve al servidor con un código de un solo uso para este perfil. */
async function googleFalso(page: Page, perfil: Perfil) {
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

/** Un pedido a la API desde la página, con la cookie de su sesión. */
async function api<T>(
  page: Page,
  ruta: string,
  metodo = "GET",
  cuerpo?: unknown,
): Promise<{ estado: number; datos: T }> {
  return page.evaluate(
    async ({ ruta, metodo, cuerpo }) => {
      const r = await fetch(ruta, {
        method: metodo,
        credentials: "same-origin",
        headers: cuerpo === undefined ? {} : { "content-type": "application/json" },
        body: cuerpo === undefined ? null : JSON.stringify(cuerpo),
      });
      const t = await r.text();
      return { estado: r.status, datos: t ? JSON.parse(t) : null };
    },
    { ruta, metodo, cuerpo },
  );
}

/** Otra persona, en su propio navegador: su sesión no toca la de la página de la prueba. */
async function otraPagina(browser: Browser): Promise<Page> {
  const contexto = await browser.newContext({
    baseURL: ORIGEN,
    locale: "es-PE",
    timezoneId: "America/Lima",
    viewport: { width: 375, height: 812 },
  });
  return contexto.newPage();
}

/** Un borrador de aviso en un local: basta para que salga en «Mis avisos». */
async function borrador(page: Page, establecimientoId: string, puesto: string) {
  const r = await api(page, "/api/talento/avisos", "POST", {
    id: crypto.randomUUID(),
    opId: crypto.randomUUID(),
    establecimientoId,
    oficio: "cocina",
    puesto,
    tareas: "Picar, lavar y ordenar la cocina.",
    pideExperiencia: false,
    opciones: [
      { sueldo: "1300.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
    ],
  });
  expect(r.estado, JSON.stringify(r.datos)).toBe(201);
}

/**
 * Lo que 04 pide revisar solo (EX-10, EX-17, EX-18), como en reportar.e2e.ts:
 * un solo botón ámbar, lo que se toca de 48 de alto y nada con sombra en reposo.
 */
async function revisarReglasVisuales(page: Page, donde: string) {
  const faltas = await page.evaluate(() => {
    const salida: string[] = [];
    const nombre = (e: Element) =>
      `${e.tagName.toLowerCase()} «${(e.textContent ?? "").trim().slice(0, 30)}»`;
    const ambar = [...document.querySelectorAll("[class]")].filter((e) =>
      e.classList.contains("bg-primary"),
    );
    if (ambar.length > 1)
      salida.push(`${ambar.length} botones ámbar: ${ambar.map(nombre).join(", ")}`);
    const tocables = document.querySelectorAll(
      "button, a, input:not([type=checkbox]):not([type=radio]), select, label:has(input)",
    );
    for (const e of tocables) {
      const caja = e.getBoundingClientRect();
      if (caja.width <= 1 || caja.height <= 1) continue;
      if (caja.height < 48) salida.push(`${nombre(e)} mide ${caja.height} de alto`);
    }
    for (const e of document.querySelectorAll("body *")) {
      const sombra = getComputedStyle(e).boxShadow;
      if (sombra !== "none" && !sombra.includes("inset"))
        salida.push(`${nombre(e)} tiene sombra: ${sombra}`);
    }
    return salida;
  });
  expect(faltas, donde).toEqual([]);
}

/** axe sin faltas, en claro y en oscuro. */
async function axe(page: Page, nombre: string) {
  for (const modo of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: modo });
    await page.waitForFunction(() =>
      document.getAnimations().every((a) => a.playState !== "running"),
    );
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
  }
  await page.emulateMedia({ colorScheme: "light" });
}

test("RF-TAL-18: la dueña invita a una encargada de un local, ella acepta y ve solo su local, y suspendida ya no tiene acceso", async ({
  browser,
  page,
}) => {
  test.setTimeout(180_000);
  const duena = perfilDe(PERSONAS.duenaEquipo);
  const encargada = perfilDe(PERSONAS.encargadaEquipo);
  const local = "Local de Comas";
  const avisoDeLaCasa = "Cocinero de la casa matriz";
  const avisoDelLocal = "Ayudante del local de Comas";

  // La dueña registra su negocio, con su primer local, y deja un aviso en él.
  await googleFalso(page, duena);
  await page.goto("/entrar");
  await page.getByRole("button", { name: texto("talento.entrar.boton") }).click();
  await expect(page).toHaveURL(/\/cuenta$/);
  await page.getByRole("link", { name: texto("talento.cuenta.abrir_negocio") }).click();
  await page.getByLabel(texto("talento.abrir.ruc")).fill(RUC_DE_PRUEBA.activo);
  await page.getByLabel(texto("talento.abrir.razon_social")).fill("Pollería del Equipo S.A.C.");
  await page.getByLabel(texto("talento.abrir.direccion")).fill("Calle de Prueba 123");
  await page.getByLabel(texto("talento.abrir.distrito")).fill("San Juan de Lurigancho");
  await page.getByRole("button", { name: texto("talento.abrir.enviar") }).click();
  await expect(
    page.getByRole("region", { name: texto("talento.cuenta.su_negocio") }),
  ).toBeVisible();
  // Su plan deja sumar personas: lo cambia quien cobra, fuera del servidor.
  await alServidor("/__prueba/plan", { correo: duena.email, plan: "varias_sedes" });
  const antes = await api<{ locales: { id: string }[] }>(page, "/api/negocio");
  await borrador(page, antes.datos.locales[0]?.id ?? "", avisoDeLaCasa);

  // Desde sus avisos llega a su equipo: solo ella, sin invitaciones.
  await page.goto("/avisos");
  await page.getByRole("link", { name: texto("talento.avisos.equipo") }).click();
  await expect(page).toHaveURL(/\/negocio\/equipo$/);
  await expect(
    page.getByRole("heading", { level: 1, name: texto("talento.integrantes.titulo") }),
  ).toBeVisible();
  const personas = page.getByRole("list", { name: texto("talento.integrantes.lista") });
  await expect(personas.getByRole("listitem")).toHaveCount(1);
  await revisarReglasVisuales(page, "su equipo");
  await axe(page, "su equipo");

  // Suma un local en su panel.
  await page.getByRole("button", { name: texto("talento.integrantes.sumar_local") }).click();
  const panelDelLocal = page.getByRole("dialog", {
    name: texto("talento.integrantes.sumar_local"),
  });
  await panelDelLocal.getByLabel(texto("talento.integrantes.local_nombre")).fill(local);
  await panelDelLocal.getByLabel(texto("talento.abrir.direccion")).fill("Avenida de Prueba 456");
  await panelDelLocal.getByLabel(texto("talento.abrir.distrito")).fill("Comas");
  await panelDelLocal
    .getByRole("button", { name: texto("talento.integrantes.guardar_local") })
    .click();
  await expect(page.getByRole("status")).toHaveText(
    texto("talento.integrantes.local_sumado", { nombre: local }),
  );
  await expect(
    page
      .getByRole("list", { name: texto("talento.integrantes.lista_de_locales") })
      .getByRole("listitem"),
  ).toHaveCount(2);
  const despues = await api<{ locales: { id: string; nombre: string }[] }>(page, "/api/negocio");
  const comas = despues.datos.locales.find((l) => l.nombre === local)?.id ?? "";
  await borrador(page, comas, avisoDelLocal);

  // Invitar pide primero el código de su app: la prepara y escribe el primero.
  await page.getByRole("button", { name: texto("talento.integrantes.invitar") }).click();
  const panel = page.getByRole("dialog", { name: texto("talento.integrantes.invitar") });
  await panel.getByRole("button", { name: texto("talento.equipo.anotar") }).click();
  const clave = await panel
    .locator("dt", { hasText: texto("talento.equipo.clave") })
    .locator("xpath=following-sibling::dd")
    .textContent();
  await panel
    .getByRole("textbox", { name: texto("talento.equipo.codigo") })
    .fill(codigoDelPaso(deBase32((clave ?? "").trim()), pasoDe(Date.now())));
  // Con el código dado, la página vuelve a leer sus permisos. Mientras tanto,
  // «Seguir» sigue esperando: el mismo código no sale dos veces.
  const susPermisos = await retenerLaLectura(page, /\/api\/negocio\/permisos$/);
  await panel.getByRole("button", { name: texto("talento.integrantes.seguir") }).click();
  await susPermisos.llego;
  expect(await aLaMano(panel, ["talento.integrantes.seguir"])).toEqual([0]);
  susPermisos.soltar();

  // Con el código dado, invita a la encargada de ese local.
  await panel.getByLabel(texto("talento.integrantes.correo")).fill(encargada.email);
  await panel
    .getByLabel(texto("talento.integrantes.rol"))
    .selectOption({ label: texto("identidad.roles.encargado") });
  await panel.getByLabel(texto("talento.integrantes.local")).selectOption({ label: local });
  await revisarReglasVisuales(page, "invitar a alguien");
  await axe(page, "invitar a alguien");
  await panel.getByRole("button", { name: texto("talento.integrantes.crear_invitacion") }).click();
  const enlace = ((await panel.getByText(`${ORIGEN}/invitacion#`).textContent()) ?? "").trim();
  const whatsapp = await panel
    .getByRole("link", { name: texto("talento.integrantes.whatsapp") })
    .getAttribute("href");
  expect(whatsapp).toContain(encodeURIComponent(enlace));
  await revisarReglasVisuales(page, "la invitación lista");
  await axe(page, "la invitación lista");
  await panel.getByRole("button", { name: texto("talento.integrantes.cerrar") }).click();
  await expect(
    page
      .getByRole("list", { name: texto("talento.integrantes.invitaciones") })
      .getByRole("listitem"),
  ).toContainText([encargada.email]);

  // La encargada abre el enlace sin haber entrado: entra con Google y vuelve a la invitación.
  const suya = await otraPagina(browser);
  await googleFalso(suya, encargada);
  await suya.goto(enlace);
  await expect(
    suya.getByRole("region", { name: texto("identidad.invitacion.entrar_titulo") }),
  ).toBeVisible();
  await revisarReglasVisuales(suya, "la invitación sin entrar");
  await axe(suya, "la invitación sin entrar");
  await suya.getByRole("button", { name: texto("talento.entrar.boton") }).click();
  await expect(suya).toHaveURL(/\/invitacion$/);
  const ficha = suya.locator("dl");
  await expect(ficha).toContainText("Pollería del Equipo S.A.C.");
  await expect(ficha).toContainText(texto("identidad.roles.encargado"));
  await expect(ficha).toContainText(local);
  await revisarReglasVisuales(suya, "la invitación");
  await axe(suya, "la invitación");
  await suya.getByRole("button", { name: texto("identidad.invitacion.aceptar") }).click();

  // Ve solo el aviso de su local, y ni publicar ni su equipo.
  await expect(suya).toHaveURL(/\/avisos$/);
  await expect(suya.getByRole("region", { name: avisoDelLocal })).toBeVisible();
  await expect(suya.getByRole("region", { name: avisoDeLaCasa })).toHaveCount(0);
  await expect(suya.getByRole("link", { name: texto("talento.avisos.equipo") })).toHaveCount(0);

  // La dueña la ve en su equipo y la suspende.
  await page.reload();
  await personas
    .getByRole("button", { name: PERSONAS.encargadaEquipo.nombre, exact: true })
    .click();
  const detalle = page.getByRole("dialog", { name: PERSONAS.encargadaEquipo.nombre });
  await expect(detalle).toContainText(
    texto("talento.integrantes.rol_en_local", { rol: texto("identidad.roles.encargado"), local }),
  );
  await revisarReglasVisuales(page, "el detalle de una persona");
  await axe(page, "el detalle de una persona");
  await detalle.getByRole("button", { name: texto("talento.integrantes.suspender") }).click();
  await expect(page.getByRole("status")).toHaveText(
    texto("talento.integrantes.suspendido", { nombre: PERSONAS.encargadaEquipo.nombre }),
  );
  await expect(personas).toContainText(texto("talento.integrantes.situacion.suspendida"));

  // La pantalla siguiente de la encargada dice que ya no tiene acceso.
  await suya.getByRole("link", { name: texto("talento.avisos.abrir") }).click();
  await expect(
    suya.getByRole("heading", { level: 1, name: texto("talento.sin_acceso.titulo") }),
  ).toBeVisible();
  await expect(suya.getByRole("alert")).toHaveText(texto("talento.errores.ya_no_tiene_acceso"));
  await expect(
    suya.getByRole("link", { name: texto("talento.sin_acceso.elegir_otro") }),
  ).toBeVisible();
});

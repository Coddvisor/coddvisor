// Talento R5 de punta a punta, en Chromium a 375 px: alguien sin cuenta
// reporta un aviso desde la ficha pública, eligiendo un motivo de la lista
// cerrada (RF-TAL-17), y la persona del equipo lo ve en su cola con cuántos
// reportes tiene y su motivo más grave, abre el caso, que nunca dice quién
// reportó, y lo desestima: el aviso sigue a la vista. La pregunta y el caso,
// sin faltas de axe en claro y en oscuro, y con las reglas visuales de 04.
//
// El aviso aprobado se prepara como en entrevista.e2e.ts, de donde vienen
// estas ayudas.
import AxeBuilder from "@axe-core/playwright";
import { codigoDelPaso, deBase32, pasoDe } from "@coddvisor/identidad/servidor";
import { RUC_DE_PRUEBA } from "@coddvisor/pais-pe";
import { texto } from "@coddvisor/textos";
import { type Browser, expect, type Page, test } from "@playwright/test";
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

/** Entra con el Google falso: vuelve al servidor con un código de un solo uso. */
async function entrarComo(page: Page, perfil: Perfil) {
  await page.unroute("https://accounts.google.com/**");
  await page.route("https://accounts.google.com/**", async (ruta) => {
    const pedido = new URL(ruta.request().url());
    const { codigo } = (await alServidor("/__prueba/codigo", perfil)) as { codigo: string };
    const vuelta = new URL(pedido.searchParams.get("redirect_uri") ?? "");
    vuelta.searchParams.set("code", codigo);
    vuelta.searchParams.set("state", pedido.searchParams.get("state") ?? "");
    await ruta.fulfill({ status: 302, headers: { location: vuelta.toString() } });
  });
  await page.goto("/entrar");
  await page.getByRole("button", { name: texto("talento.entrar.boton") }).click();
  await expect(page).toHaveURL(/\/cuenta$/);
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

/**
 * Un negocio del Perú con un aviso visible: la dueña registra su negocio y
 * publica; su primer aviso entra en revisión y una persona del equipo, en su
 * propio navegador, lo aprueba. La dueña queda adentro, con su negocio activo;
 * la persona del equipo también, con su segundo paso dado, para revisar después.
 */
async function avisoVisible(
  browser: Browser,
  page: Page,
  duena: Perfil,
  equipoPerfil: Perfil,
  puesto: string,
): Promise<{ id: string; equipo: Page }> {
  await entrarComo(page, duena);
  await page.getByRole("link", { name: texto("talento.cuenta.abrir_negocio") }).click();
  await page.getByLabel(texto("talento.abrir.ruc")).fill(RUC_DE_PRUEBA.activo);
  await page.getByLabel(texto("talento.abrir.razon_social")).fill("Pollería de Prueba S.A.C.");
  await page.getByLabel(texto("talento.abrir.direccion")).fill("Calle de Prueba 123");
  await page.getByLabel(texto("talento.abrir.distrito")).fill("San Juan de Lurigancho");
  await page.getByRole("button", { name: texto("talento.abrir.enviar") }).click();
  await expect(
    page.getByRole("region", { name: texto("talento.cuenta.su_negocio") }),
  ).toBeVisible();

  const negocio = await api<{ locales: { id: string }[] }>(page, "/api/negocio");
  const id = crypto.randomUUID();
  const guardado = await api(page, "/api/talento/avisos", "POST", {
    id,
    opId: crypto.randomUUID(),
    establecimientoId: negocio.datos.locales[0]?.id,
    oficio: "cocina",
    puesto,
    tareas: "Picar, lavar y ordenar la cocina.",
    pideExperiencia: false,
    opciones: [
      { sueldo: "1300.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
      { sueldo: "60.00", unidad: "dia", horasPorSemana: 24, diasPorSemana: 6, personas: 2 },
    ],
  });
  expect(guardado.estado, JSON.stringify(guardado.datos)).toBe(201);
  const publicado = await api<{ situacion: string }>(
    page,
    `/api/talento/avisos/${id}/publicar`,
    "POST",
    { opId: crypto.randomUUID() },
  );
  expect(publicado.estado, JSON.stringify(publicado.datos)).toBe(200);
  expect(publicado.datos.situacion).toBe("en_revision");

  const equipo = await otraPagina(browser);
  await entrarComo(equipo, equipoPerfil);
  await alServidor("/__prueba/equipo", { correo: equipoPerfil.email });
  const app = await api<{ direccion: string }>(equipo, "/api/equipo/segundo-paso/app", "POST");
  expect(app.estado).toBe(201);
  const secreto = deBase32(new URL(app.datos.direccion).searchParams.get("secret") ?? "");
  const paso = await api(equipo, "/api/equipo/segundo-paso", "POST", {
    codigo: codigoDelPaso(secreto, pasoDe(Date.now())),
  });
  expect(paso.estado).toBe(204);
  const cola = await api<{ casos: { id: string }[] }>(equipo, "/api/equipo/talento/revisiones");
  for (const caso of cola.datos.casos) {
    const r = await api(equipo, `/api/equipo/talento/revisiones/${caso.id}/resolver`, "POST", {
      decision: "aprobar",
    });
    expect(r.estado).toBe(200);
  }
  return { id, equipo };
}

/**
 * Lo que 04 pide revisar solo (EX-10, EX-17, EX-18), como en recorrido.e2e.ts:
 * un solo botón ámbar, lo que se toca de 48 de alto y nada con sombra en
 * reposo. Una casilla o una opción se toca en toda su fila, que mide 48.
 */
async function revisarReglasVisuales(page: Page, donde: string) {
  const faltas = await page.evaluate(() => {
    const salida: string[] = [];
    const nombre = (e: Element) =>
      `${e.tagName.toLowerCase()} «${(e.textContent ?? "").trim().slice(0, 30)}»`;
    const ambar = [...document.querySelectorAll("[class]")].filter((e) =>
      e.classList.contains("bg-primary"),
    );
    if (ambar.length > 1) salida.push(`${ambar.length} botones ámbar`);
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

/** axe sin faltas, en claro y en oscuro, y las reglas visuales. */
async function revisar(page: Page, nombre: string) {
  await revisarReglasVisuales(page, nombre);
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

test("RF-TAL-17: alguien sin cuenta reporta un aviso desde la ficha y el equipo lo desestima", async ({
  browser,
  page,
}) => {
  test.setTimeout(180_000);
  const puesto = "Ayudante del aviso reportado";
  const { id, equipo } = await avisoVisible(
    browser,
    page,
    perfilDe(PERSONAS.duenaReporte),
    perfilDe(PERSONAS.equipoReporte),
    puesto,
  );

  // 1. Sin cuenta, abre la ficha y toca «Reportar este aviso»: la pregunta trae los motivos.
  const anonima = await otraPagina(browser);
  await anonima.goto(`/trabajos/${id}`);
  await expect(anonima.getByRole("heading", { level: 1 })).toHaveText(puesto);
  await anonima.getByRole("button", { name: texto("talento.reportes.boton") }).click();
  const pregunta = anonima.getByRole("dialog", { name: texto("talento.reportes.titulo") });
  await expect(pregunta).toBeVisible();
  await expect(pregunta.getByRole("radio")).toHaveCount(6);
  await revisar(anonima, "reportar");

  // 2. Sin elegir, dice que falta el motivo; con el motivo, el reporte se recibe.
  const enviar = pregunta.getByRole("button", { name: texto("talento.reportes.si") });
  await enviar.click();
  await expect(pregunta.getByText(texto("talento.reportes.elija"))).toBeVisible();
  await pregunta
    .getByRole("radio", { name: texto("talento.reportes.motivos.cobra_a_quien_postula") })
    .check();
  await enviar.click();
  await expect(pregunta).toBeHidden();
  await expect(anonima.getByText(texto("talento.reportes.recibido"))).toBeVisible();
  await anonima.context().close();

  // 3. El equipo lo ve en su cola: cuántos reportes y el motivo más grave.
  await equipo.goto("/equipo");
  const enLaCola = equipo.getByRole("region", { name: puesto });
  await expect(enLaCola).toContainText(texto("talento.equipo.motivo_de_entrada.reporte"));
  await expect(enLaCola).toContainText(texto("talento.equipo.reportes_cuantos"));
  await expect(enLaCola).toContainText(texto("talento.reportes.motivos.cobra_a_quien_postula"));
  await enLaCola.getByRole("link", { name: texto("talento.equipo.leer") }).click();

  // 4. El caso dice cuántos por motivo, nunca quién, y se desestima.
  const reportes = equipo.getByRole("region", {
    name: texto("talento.equipo.motivo_de_entrada.reporte"),
  });
  await expect(reportes).toContainText(texto("talento.reportes.motivos.cobra_a_quien_postula"));
  await expect(reportes).toContainText(texto("talento.equipo.reportes_primero"));
  await revisar(equipo, "caso de reportes");
  await equipo.getByRole("button", { name: texto("talento.equipo.desestimar") }).click();
  await expect(equipo.getByText(texto("talento.equipo.resuelto_desestimado"))).toBeVisible();
  await equipo.context().close();

  // 5. El aviso sigue a la vista.
  await page.goto(`/trabajos/${id}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(puesto);
});

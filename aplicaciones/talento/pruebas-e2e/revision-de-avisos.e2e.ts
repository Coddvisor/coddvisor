// La cola del equipo de Coddvisor, «Revisión de avisos», en Chromium a 375 px (RF-TAL-06, RF-TAL-17, RF-TAL-25):
// quien del equipo tiene un rol que no la ve se entera, y no se le pide el código de su app sin fin; y para no
// publicar o retirar un aviso se elige el motivo, que no viene puesto de fábrica.
import { codigoDelPaso, deBase32, pasoDe } from "@coddvisor/identidad/servidor";
import { rucDePrueba } from "@coddvisor/pais-pe";
import { texto } from "@coddvisor/textos";
import { type Browser, expect, type Page, test } from "@playwright/test";
import { ORIGEN, PERSONAS } from "./personas.ts";

type Persona = (typeof PERSONAS)[keyof typeof PERSONAS];

async function alServidor(ruta: string, cuerpo: unknown): Promise<unknown> {
  const r = await fetch(`${ORIGEN}${ruta}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(cuerpo),
  });
  return r.json();
}

/** Entra con el Google falso: vuelve al servidor con un código de un solo uso. */
async function entrarComo(page: Page, persona: Persona) {
  const perfil = {
    sub: `sub-${crypto.randomUUID()}`,
    email: persona.correo,
    email_verified: true,
    name: persona.nombre,
  };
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

/** Suma la cuenta al equipo con ese rol y da su segundo paso en esta sesión. */
async function alEquipo(page: Page, persona: Persona, rol: "revisor" | "solo_cifras") {
  await alServidor("/__prueba/equipo", { correo: persona.correo, rol });
  const app = await api<{ direccion: string }>(page, "/api/equipo/segundo-paso/app", "POST");
  expect(app.estado).toBe(201);
  const secreto = deBase32(new URL(app.datos.direccion).searchParams.get("secret") ?? "");
  const paso = await api(page, "/api/equipo/segundo-paso", "POST", {
    codigo: codigoDelPaso(secreto, pasoDe(Date.now())),
  });
  expect(paso.estado).toBe(204);
}

/** La dueña, en su propio navegador, con su negocio abierto. Entra una sola vez: una cuenta es un Google. */
async function duenaConNegocio(browser: Browser): Promise<Page> {
  const contexto = await browser.newContext({ baseURL: ORIGEN, locale: "es-PE" });
  const page = await contexto.newPage();
  await entrarComo(page, PERSONAS.duenaRevision);
  const abierto = await api(page, "/api/negocios", "POST", {
    opId: crypto.randomUUID(),
    nombre: "Pollería de la Revisión S.A.C.",
    empresa: { identificadorTributario: rucDePrueba(), paisCodigo: "PE" },
    local: {
      nombre: "Local principal",
      direccion: "Calle de Prueba 123",
      distrito: "Comas",
      zonaHoraria: "America/Lima",
    },
  });
  expect(abierto.estado, JSON.stringify(abierto.datos)).toBe(201);
  return page;
}

/** Guarda un aviso y lo manda a publicar: el primero del negocio entra en revisión. */
async function mandarAPublicar(page: Page, puesto: string): Promise<string> {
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
    ],
  });
  expect(guardado.estado, JSON.stringify(guardado.datos)).toBe(201);
  const publicado = await api(page, `/api/talento/avisos/${id}/publicar`, "POST", {
    opId: crypto.randomUUID(),
  });
  expect(publicado.estado, JSON.stringify(publicado.datos)).toBe(200);
  return id;
}

test("RF-TAL-25: quien del equipo solo ve las cifras, con su código ya dado, lee que la revisión no está en su rol y no se le pide el código otra vez", async ({
  page,
}) => {
  await entrarComo(page, PERSONAS.equipoSoloCifras);
  await alEquipo(page, PERSONAS.equipoSoloCifras, "solo_cifras");

  await page.goto("/equipo");
  await expect(page.getByText(texto("talento.equipo.sin_la_cola"))).toBeVisible();
  await expect(page.getByRole("textbox", { name: texto("talento.equipo.codigo") })).toHaveCount(0);

  // Con la dirección de un caso llega a lo mismo.
  await page.goto(`/equipo/${crypto.randomUUID()}`);
  await expect(page).toHaveURL(/\/equipo$/);
  await expect(page.getByText(texto("talento.equipo.sin_la_cola"))).toBeVisible();
  await expect(page.getByRole("textbox", { name: texto("talento.equipo.codigo") })).toHaveCount(0);
});

test("RF-TAL-06 y RF-TAL-17: para no publicar o retirar un aviso se elige el motivo; ninguno viene puesto", async ({
  browser,
  page,
}) => {
  test.setTimeout(120_000);
  const primero = "Ayudante sin publicar";
  const duena = await duenaConNegocio(browser);
  await mandarAPublicar(duena, primero);
  await entrarComo(page, PERSONAS.equipoRevision);
  await alEquipo(page, PERSONAS.equipoRevision, "revisor");
  const casos = async () =>
    (await api<{ casos: { id: string; puesto: string }[] }>(page, "/api/equipo/talento/revisiones"))
      .datos.casos;
  const casoDe = async (puesto: string) => (await casos()).find((c) => c.puesto === puesto)?.id;

  // No publicar: sin motivo no se resuelve, y lo dice.
  await page.goto(`/equipo/${await casoDe(primero)}`);
  const motivo = page.getByRole("combobox", { name: texto("talento.equipo.motivo") });
  await expect(motivo).toHaveValue("");
  await page.getByRole("button", { name: texto("talento.equipo.rechazar") }).click();
  await expect(page.getByText(texto("talento.equipo.elija_motivo"))).toBeVisible();
  await expect(motivo).toBeFocused();
  expect(await casoDe(primero)).toBeDefined();
  await motivo.selectOption("no_es_un_trabajo");
  await expect(page.getByText(texto("talento.equipo.elija_motivo"))).toHaveCount(0);
  await page.getByRole("button", { name: texto("talento.equipo.rechazar") }).click();
  await expect(page.getByText(texto("talento.equipo.resuelto_rechazado"))).toBeVisible();

  // Retirar por un reporte: el mismo cuidado.
  const segundo = "Ayudante que se reporta";
  const aviso = await mandarAPublicar(duena, segundo);
  const aprobado = await api(
    page,
    `/api/equipo/talento/revisiones/${await casoDe(segundo)}/resolver`,
    "POST",
    { decision: "aprobar" },
  );
  expect(aprobado.estado).toBe(200);
  const reporte = await api(page, `/api/talento/publico/avisos/${aviso}/reportes`, "POST", {
    opId: crypto.randomUUID(),
    motivo: "cobra_a_quien_postula",
  });
  expect(reporte.estado, JSON.stringify(reporte.datos)).toBe(202);
  await page.goto(`/equipo/${await casoDe(segundo)}`);
  const paraRetirar = page.getByRole("combobox", {
    name: texto("talento.equipo.motivo_para_retirar"),
  });
  await expect(paraRetirar).toHaveValue("");
  await page.getByRole("button", { name: texto("talento.equipo.retirar") }).click();
  await expect(page.getByText(texto("talento.equipo.elija_motivo"))).toBeVisible();
  expect(await casoDe(segundo)).toBeDefined();
  await duena.context().close();
});

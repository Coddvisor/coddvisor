// Talento R5 de punta a punta, en Chromium a 375 px: alguien sin cuenta
// reporta un aviso desde la ficha pública, eligiendo un motivo de la lista
// cerrada (RF-TAL-17), y la persona del equipo lo ve en su cola con cuántos
// reportes tiene y su motivo más grave, abre el caso, que nunca dice quién
// reportó, y lo desestima: el aviso sigue a la vista. La pregunta y el caso,
// sin faltas de axe en claro y en oscuro, y con las reglas visuales de 04.
//
// El aviso aprobado se prepara como en entrevista.e2e.ts, de donde vienen
// estas ayudas.
import { codigoDelPaso, deBase32, pasoDe } from "@coddvisor/identidad/servidor";
import { rucDePrueba } from "@coddvisor/pais-pe";
import { texto } from "@coddvisor/textos/pruebas";
import { type Browser, expect, type Page, test } from "@playwright/test";
import { ORIGEN, PERSONAS } from "./personas.ts";
import { revisar } from "./revisar.ts";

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
  await page.getByLabel(texto("talento.abrir.ruc")).fill(rucDePrueba());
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
  // La carga del día trae la razón social: sin ella, el primer aviso de una empresa no se aprueba.
  await alServidor("/__prueba/razones-sociales", {});
  const cola = await api<{ casos: { id: string }[] }>(equipo, "/api/equipo/talento/revisiones");
  for (const caso of cola.datos.casos) {
    const r = await api(equipo, `/api/equipo/talento/revisiones/${caso.id}/resolver`, "POST", {
      decision: "aprobar",
    });
    expect(r.estado).toBe(200);
  }
  return { id, equipo };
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
  // Cada caso es una fila de la tabla, con lo de sus reportes en el renglón de debajo.
  const enLaCola = equipo.getByRole("row").filter({ hasText: puesto });
  const suNota = enLaCola.locator("xpath=following-sibling::tr[1]");
  await expect(enLaCola).toContainText(texto("talento.equipo.motivo_de_entrada.reporte"));
  await expect(suNota).toContainText(texto("talento.equipo.reportes_cuantos"));
  await expect(suNota).toContainText(texto("talento.reportes.motivos.cobra_a_quien_postula"));
  await enLaCola.getByRole("link", { name: puesto }).click();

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

test("RF-TAL-31: la lista y la dirección de antes llevan a la dirección que se lee", async ({
  browser,
  page,
}) => {
  test.setTimeout(180_000);
  const puesto = "Ayudante del aviso compartido";
  const { id, equipo } = await avisoVisible(
    browser,
    page,
    perfilDe(PERSONAS.duenaEnlace),
    perfilDe(PERSONAS.equipoEnlace),
    puesto,
  );
  await equipo.context().close();
  // Las palabras se cortan entre palabra y palabra: solo se exige cómo empiezan.
  const direccion = /\/aviso\/ayudante-del-aviso[a-z0-9-]*-[2-9a-hjkmnp-z]{6}/;

  const anonima = await otraPagina(browser);
  // En el teléfono la tarjeta lleva a la página del aviso; en la computadora lo abre al lado (EX-08).
  await anonima.setViewportSize({ width: 375, height: 812 });
  await anonima.goto("/");
  await anonima.getByRole("listitem").getByRole("link", { name: puesto }).click();
  await expect(anonima).toHaveURL(direccion);
  await expect(anonima.getByRole("heading", { level: 1 })).toHaveText(puesto);

  // La dirección de antes lleva a la nueva y conserva de dónde venía.
  await anonima.goto(`/trabajos/${id}?de=cartel`);
  await expect(anonima).toHaveURL(new RegExp(`${direccion.source}\\?de=cartel$`));
  await expect(anonima.getByRole("heading", { level: 1 })).toHaveText(puesto);

  // Un aviso que no está lo dice así, como su vista previa en el chat, y sin datos suyos: no es una
  // dirección mal escrita ni una estafa.
  const yaNoEsta = anonima.getByRole("heading", { level: 1 });
  await anonima.goto("/aviso/no-existe");
  await expect(yaNoEsta).toHaveText(texto("talento.enlace.no_esta"));
  await expect(anonima.getByText(texto("talento.enlace.no_esta_descripcion"))).toBeVisible();
  await expect(
    anonima.getByRole("link", { name: texto("talento.no_existe.ir_a_los_avisos") }),
  ).toBeVisible();
  // Una dirección que no cabe en la ruta tampoco es un aviso, y no es un error.
  await anonima.goto(`/aviso/${"a".repeat(201)}`);
  await expect(yaNoEsta).toHaveText(texto("talento.enlace.no_esta"));
  // La dirección de antes de un aviso que no está dice lo mismo.
  await anonima.goto(`/trabajos/${crypto.randomUUID()}`);
  await expect(yaNoEsta).toHaveText(texto("talento.enlace.no_esta"));
  // Lo demás que no existe sigue siendo una página que no existe.
  await anonima.goto("/no-hay-tal-pagina");
  await expect(yaNoEsta).toHaveText(texto("talento.no_existe.titulo"));
  await anonima.context().close();
});

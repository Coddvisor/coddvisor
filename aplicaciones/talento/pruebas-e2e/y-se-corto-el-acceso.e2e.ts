// R28, T6 (RF-TAL-17 y RF-TAL-13): cada pantalla dice el hecho cuando algo se
// cortó. El equipo retira un aviso: el negocio que abre una de sus
// postulaciones lee que el equipo lo retiró, y la persona que escribe en su
// conversación, que quedó cerrada. Una persona que bloqueó al negocio y postula
// a otro de sus avisos lee que lo bloqueó. Nadie ve un error sin explicación.
// Su nombre la hace correr al final: su escenario publica otra vez el mismo
// puesto (vea una-postulacion-al-retirar.e2e.ts).
import { texto } from "@coddvisor/textos";
import { type Browser, expect, type Page, test } from "@playwright/test";
import {
  api,
  type Escenario,
  entrarComo,
  entrarComoEquipo,
  otraPagina,
  sembrarEscenario,
} from "./escenario.ts";
import { PERSONAS } from "./personas.ts";
import { revisar } from "./revisar.ts";

test.describe.configure({ mode: "serial" });

let e: Escenario;
/** Otro aviso del mismo negocio, a la vista. */
let otroAviso: string;

test.beforeAll(async ({ browser }) => {
  test.setTimeout(300_000);
  const duena = await otraPagina(browser);
  e = await sembrarEscenario(browser, duena, {
    duena: PERSONAS.duenaDelCorte,
    equipo: PERSONAS.equipoDelCorte,
    enviada: PERSONAS.enviadaDelCorte,
    interesa: PERSONAS.interesaDelCorte,
    proxima: PERSONAS.proximaDelCorte,
    noSigue: PERSONAS.noSigueDelCorte,
    retirada: PERSONAS.retiradaDelCorte,
  });
  otroAviso = await publicarOtro(duena);
  await duena.context().close();
});

/** La dueña publica un segundo aviso, que ya no pasa por el equipo. */
async function publicarOtro(duena: Page): Promise<string> {
  const negocio = await api<{ locales: { id: string }[] }>(duena, "/api/negocio");
  const id = crypto.randomUUID();
  const guardado = await api(duena, "/api/talento/avisos", "POST", {
    id,
    opId: crypto.randomUUID(),
    establecimientoId: negocio.datos.locales[0]?.id,
    oficio: "cocina",
    puesto: "Cajera de fin de semana",
    tareas: "Cobrar y cuadrar la caja.",
    pideExperiencia: false,
    opciones: [
      { sueldo: "1300.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
    ],
  });
  expect(guardado.estado, JSON.stringify(guardado.datos)).toBe(201);
  const publicado = await api<{ situacion: string }>(
    duena,
    `/api/talento/avisos/${id}/publicar`,
    "POST",
    { opId: crypto.randomUUID() },
  );
  expect(publicado.datos.situacion, JSON.stringify(publicado.datos)).toBe("publicado");
  return id;
}

/** Alguien reporta el aviso y el equipo lo retira. */
async function retirar(browser: Browser, aviso: string): Promise<void> {
  const equipo = await entrarComoEquipo(browser, PERSONAS.equipoQueRetira);
  const reporte = await api(equipo, `/api/talento/publico/avisos/${aviso}/reportes`, "POST", {
    opId: crypto.randomUUID(),
    motivo: "no_es_un_trabajo",
  });
  expect(reporte.estado, JSON.stringify(reporte.datos)).toBe(202);
  const cola = await api<{ casos: { id: string; puesto: string; motivoDeEntrada: string }[] }>(
    equipo,
    "/api/equipo/talento/revisiones",
  );
  const caso = cola.datos.casos.find(
    (c) => c.motivoDeEntrada === "reporte" && c.puesto === e.puesto,
  );
  expect(caso, JSON.stringify(cola.datos)).toBeDefined();
  const r = await api(equipo, `/api/equipo/talento/revisiones/${caso?.id}/resolver`, "POST", {
    decision: "rechazar",
    motivo: "no_es_un_trabajo",
  });
  expect(r.estado, JSON.stringify(r.datos)).toBe(200);
  await equipo.context().close();
}

/**
 * Entra sin que su cuenta llegue al servidor: su sesión queda recién nacida, sin negocio elegido. A la página
 * se le responde una cuenta sin negocio, para que termine de cargar.
 */
async function entrarSinLeerLaCuenta(page: Page, persona: Escenario["duena"]): Promise<void> {
  await page.route("**/api/cuenta", (ruta) =>
    ruta.fulfill({
      json: {
        id: crypto.randomUUID(),
        nombre: persona.name,
        correo: persona.email,
        negocioActivo: null,
        partesDelEquipo: [],
      },
    }),
  );
  await entrarComo(page, persona);
  await page.unroute("**/api/cuenta");
}

test("RF-TAL-02: quien acaba de entrar abre el enlace de una postulación suya aunque su cuenta responda después", async ({
  browser,
}) => {
  const suya = e.postulaciones.meInteresa;
  const page = await otraPagina(browser);
  await entrarSinLeerLaCuenta(page, e.duena);

  // El orden que fallaba, sin depender de la suerte: la cuenta sale al servidor cuando la postulación ya
  // respondió, y los permisos, cuando ya respondió la cuenta.
  const postulacion = page.waitForResponse("**/api/talento/negocio/postulaciones/*/leer");
  const cuenta = page.waitForResponse("**/api/cuenta");
  let lecturas = 0;
  page.on("request", (r) => {
    if (r.url().endsWith("/leer")) lecturas += 1;
  });
  await page.route("**/api/cuenta", async (ruta) => {
    await postulacion;
    await ruta.continue();
  });
  await page.route("**/api/negocio/permisos", async (ruta) => {
    await cuenta;
    await ruta.continue();
  });
  await page.goto(`/postulaciones/${suya.id}`);

  await expect(page).toHaveURL(new RegExp(`/avisos/${e.aviso}/postulaciones/${suya.id}$`));
  await expect(page.getByRole("heading", { name: suya.persona.name })).toBeVisible();
  await expect(page.getByText(texto("talento.no_existe.titulo"))).toHaveCount(0);
  // Abrirla gasta una lectura del día: se pidió una sola vez.
  expect(lecturas).toBe(1);
  await page.context().close();
});

test("RF-TAL-13: quien bloqueó al negocio y postula a otro de sus avisos lee que lo bloqueó", async ({
  browser,
}) => {
  const suya = e.postulaciones.paraLaProxima;
  const page = await otraPagina(browser);
  await entrarComo(page, suya.persona);
  const bloqueo = await api(page, `/api/talento/mis-postulaciones/${suya.id}/bloquear`, "POST", {
    opId: crypto.randomUUID(),
  });
  expect(bloqueo.estado, JSON.stringify(bloqueo.datos)).toBe(200);
  await page.goto(`/trabajos/${otroAviso}`);
  await page.getByRole("button", { name: texto("talento.postular.boton") }).click();
  await page.getByRole("radio").first().check();
  await page.getByLabel(texto("talento.consentimiento.v1")).check();
  await page.getByRole("button", { name: texto("talento.postular.enviar") }).click();
  await expect(page.getByRole("alert")).toHaveText(
    texto("talento.errores.usted_bloqueo_al_negocio"),
  );
  await revisar(page, "postular-a-quien-bloqueo");
  await page.context().close();
});

test("RF-TAL-17: retirado el aviso, la persona lee al escribir que su conversación quedó cerrada, y el negocio, al abrir una postulación, que el equipo lo retiró", async ({
  browser,
}) => {
  test.setTimeout(120_000);
  // La persona tiene su conversación abierta cuando el equipo retira el aviso.
  const persona = await otraPagina(browser);
  await entrarComo(persona, e.postulaciones.meInteresa.persona);
  await persona.goto(`/mis-postulaciones/${e.postulaciones.meInteresa.id}`);
  await persona.getByLabel(texto("talento.conversacion.su_mensaje")).fill("¿Sigue en pie?");

  await retirar(browser, e.aviso);

  await persona
    .getByRole("button", { name: texto("talento.conversacion.enviar"), exact: true })
    .click();
  await expect(
    persona.getByText(texto("talento.errores.conversacion_cerrada_por_retiro")),
  ).toBeVisible();
  await revisar(persona, "conversacion-cerrada-por-retiro");
  await persona.context().close();

  const duena = await otraPagina(browser);
  await entrarComo(duena, e.duena);
  await duena.goto(`/postulaciones/${e.postulaciones.meInteresa.id}`);
  await expect(duena.getByRole("alert")).toHaveText(
    texto("talento.errores.aviso_retirado_por_el_equipo"),
  );
  // Sin nada de la persona, y con por dónde seguir.
  await expect(duena.getByText(e.postulaciones.meInteresa.persona.name)).toHaveCount(0);
  await expect(
    duena.getByRole("main").getByRole("link", { name: texto("talento.avisos.titulo") }),
  ).toBeVisible();
  await revisar(duena, "postulacion-de-aviso-retirado");
  await duena.context().close();
});

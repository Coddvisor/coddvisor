// R12, T46, T54 y T59 (RF-TAL-09, EX-08, EX-11): lo que Una postulación hace con la conversación y al
// retirar, y el orden en el teléfono, con el escenario sembrado con su propio elenco.
// - Silenciar no le llega a nadie: el mensaje pasajero lo dice y ofrece «Deshacer», que la deja como estaba.
// - Retirar ya se lo dijo al negocio: el mensaje lo dice sin «Deshacer», promete un lugar del cupo solo si
//   lo liberó, y el foco no se pierde.
// - En el teléfono, la entrevista, con lo que hay que decidir, va justo después del camino.
import { texto } from "@coddvisor/textos";
import { expect, type Page, test } from "@playwright/test";
import { api, type Escenario, entrarComo, otraPagina, sembrarEscenario } from "./escenario.ts";
import { PERSONAS } from "./personas.ts";

test.describe.configure({ mode: "serial" });

type Suya = Escenario["postulaciones"]["enviada"];
let e: Escenario;

test.beforeAll(async ({ browser }) => {
  test.setTimeout(300_000);
  const duena = await otraPagina(browser);
  e = await sembrarEscenario(browser, duena, {
    duena: PERSONAS.duenaConversacionYRetirar,
    equipo: PERSONAS.equipoConversacionYRetirar,
    enviada: PERSONAS.enviadaConversacionYRetirar,
    interesa: PERSONAS.interesaConversacionYRetirar,
    proxima: PERSONAS.proximaConversacionYRetirar,
    noSigue: PERSONAS.noSigueConversacionYRetirar,
    retirada: PERSONAS.retiradaConversacionYRetirar,
  });
  await duena.context().close();
});

async function abrir(page: Page, suya: Suya) {
  await entrarComo(page, suya.persona);
  await page.goto(`/mis-postulaciones/${suya.id}`);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
}

test("EX-08: en el teléfono, la entrevista va justo después del camino, antes de la conversación", async ({
  browser,
}) => {
  const page = await otraPagina(browser);
  await page.setViewportSize({ width: 360, height: 800 });
  await abrir(page, e.postulaciones.meInteresa);
  const arriba = async (nombre: string) =>
    (await page.getByRole("heading", { name: nombre }).boundingBox())?.y ??
    Number.POSITIVE_INFINITY;
  expect(await arriba(texto("talento.camino.titulo"))).toBeLessThan(
    await arriba(texto("talento.entrevista.titulo")),
  );
  expect(await arriba(texto("talento.entrevista.titulo"))).toBeLessThan(
    await arriba(texto("talento.conversacion.titulo")),
  );
  await page.context().close();
});

test("RF-TAL-09 y EX-11: silenciar ofrece «Deshacer», y retirar no", async ({ browser }) => {
  test.setTimeout(120_000);
  const silenciada = async (page: Page, id: string) =>
    (await api<{ silenciada: boolean }>(page, `/api/talento/mis-postulaciones/${id}`)).datos
      .silenciada;

  // Silenciar: el mensaje pasajero lo dice y ofrece «Deshacer», que la vuelve a dejar como estaba.
  const interesa = await otraPagina(browser);
  await abrir(interesa, e.postulaciones.meInteresa);
  const { id } = e.postulaciones.meInteresa;
  const silenciar = interesa.getByRole("button", { name: texto("talento.conversacion.silenciar") });
  await expect(silenciar).toBeVisible();
  // La ayuda va unida al botón: el lector de pantalla la dice con él.
  await expect(silenciar).toHaveAccessibleDescription(
    texto("talento.conversacion.silenciar_ayuda"),
  );
  await silenciar.click();
  const mensaje = interesa.getByRole("status");
  await expect(mensaje).toContainText(texto("talento.conversacion.silenciada"));
  expect(await silenciada(interesa, id)).toBe(true);
  await mensaje.getByRole("button", { name: texto("talento.conversacion.deshacer") }).click();
  await expect(silenciar).toBeVisible();
  expect(await silenciada(interesa, id)).toBe(false);
  // El mensaje se cerró y el botón se apagó mientras esperaba: el foco no se pierde, va a la conversación.
  await expect(
    interesa.getByRole("heading", { name: texto("talento.conversacion.titulo") }),
  ).toBeFocused();

  // Retirar una que ya no ocupa cupo: no se promete un lugar que no se libera.
  await interesa.getByRole("button", { name: texto("talento.mis_postulaciones.retirar") }).click();
  await expect(interesa.getByRole("dialog")).toContainText(
    texto("talento.mis_postulaciones.retirar_texto_sin_cupo"),
  );
  await interesa
    .getByRole("button", { name: texto("talento.mis_postulaciones.retirar_si") })
    .click();
  await expect(interesa.getByRole("status")).toHaveText(
    texto("talento.mis_postulaciones.retirada_sin_cupo"),
  );
  await interesa.context().close();

  // Retirar una que ocupa cupo: el mensaje lo dice, sin «Deshacer», porque el negocio ya lo sabe.
  const enviada = await otraPagina(browser);
  await abrir(enviada, e.postulaciones.enviada);
  await enviada.getByRole("button", { name: texto("talento.mis_postulaciones.retirar") }).click();
  await enviada
    .getByRole("button", { name: texto("talento.mis_postulaciones.retirar_si") })
    .click();
  await expect(enviada.getByRole("status")).toContainText(
    texto("talento.mis_postulaciones.retirada"),
  );
  await expect(
    enviada.getByRole("button", { name: texto("talento.conversacion.deshacer") }),
  ).toHaveCount(0);
  // El botón que se tocó ya no está: el foco no se pierde, va al título de la tarjeta del aviso, donde estaba.
  await expect(
    enviada.getByRole("heading", { name: texto("talento.mis_postulaciones.el_aviso") }),
  ).toBeFocused();
  await enviada.context().close();
});

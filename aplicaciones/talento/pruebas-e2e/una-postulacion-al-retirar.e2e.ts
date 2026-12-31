// R12, T59 (RF-TAL-09, EX-08, EX-11): lo que Una postulación hace al retirar, y el orden en el teléfono,
// con el escenario sembrado con su propio elenco. Silenciar con «Deshacer» lo prueba una-postulacion.e2e.ts.
// Su nombre la hace correr después de recorrido.e2e.ts: su escenario publica otro aviso con el mismo puesto,
// y hoy la lista de trabajos nombra cada tarjeta con su puesto, así que dos iguales chocan en axe
// (landmark-unique). Lo arregla la lista nueva de Avisos (S4a).
// - Retirar ya se lo dijo al negocio: el mensaje lo dice sin «Deshacer», promete un lugar del cupo solo si
//   lo liberó, y el foco no se pierde.
// - En el teléfono, la entrevista, con lo que hay que decidir, va justo después del camino.
// - Del lado del negocio, responder desde Me interesa con una entrevista aceptada pregunta antes de
//   cancelarla (revisión de R8).
import { texto } from "@coddvisor/textos/pruebas";
import { expect, type Page, test } from "@playwright/test";
import { type Escenario, entrarComo, otraPagina, sembrarEscenario } from "./escenario.ts";
import { PERSONAS } from "./personas.ts";

test.describe.configure({ mode: "serial" });

/** El estado que dice algo: la página tiene otros, vacíos, esperando su turno. */
const dicho = (page: Page) => page.getByRole("status").filter({ hasText: /\S/ });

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

test("RF-TAL-09 y EX-08: en el teléfono, la entrevista va justo después del camino, antes de la conversación", async ({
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

test("RF-TAL-14: desde Me interesa, responder con una entrevista aceptada pregunta antes de cancelarla", async ({
  browser,
}) => {
  // Revisión de R8: la salida de Me interesa cancela la entrevista vigente, y
  // una aceptada cuenta como cancelación del negocio. Un toque no lo hace sin
  // preguntar, y ninguna respuesta va como la principal.
  const page = await otraPagina(browser);
  await entrarComo(page, e.duena);
  await page.goto(`/postulaciones/${e.postulaciones.meInteresa.id}`);
  const paraLaProxima = page.getByRole("button", {
    name: texto("talento.postulante.para_la_proxima"),
  });
  await paraLaProxima.click();
  // La ficha ya va en su panel: la confirmación es el diálogo que se abre encima.
  const dialogo = page.getByRole("dialog", {
    name: texto("talento.postulante.cancela_entrevista_titulo"),
  });
  await expect(dialogo).toContainText(texto("talento.postulante.cancela_entrevista_titulo"));
  await expect(dialogo).toContainText(texto("talento.entrevista_negocio.cancelar_revision"));
  // Volver no responde: la entrevista sigue y la postulación también.
  await dialogo
    .getByRole("button", { name: texto("talento.mis_postulaciones.volver_sin_cambios") })
    .click();
  await expect(dialogo).toHaveCount(0);
  await page.reload();
  await expect(paraLaProxima).toBeVisible();
  await page.context().close();
});

test("RF-TAL-09 y EX-11: retirar avisa sin «Deshacer», promete un lugar del cupo solo si lo libera, y el foco no se pierde", async ({
  browser,
}) => {
  test.setTimeout(120_000);
  // Retirar una que ya no ocupa cupo: no se promete un lugar que no se libera.
  const interesa = await otraPagina(browser);
  await abrir(interesa, e.postulaciones.meInteresa);
  await interesa.getByRole("button", { name: texto("talento.mis_postulaciones.retirar") }).click();
  await expect(interesa.getByRole("dialog")).toContainText(
    texto("talento.mis_postulaciones.retirar_texto_sin_cupo"),
  );
  await interesa
    .getByRole("button", { name: texto("talento.mis_postulaciones.retirar_si") })
    .click();
  await expect(dicho(interesa)).toHaveText(texto("talento.mis_postulaciones.retirada_sin_cupo"));
  await interesa.context().close();

  // Retirar una que ocupa cupo: el mensaje lo dice, sin «Deshacer», porque el negocio ya lo sabe.
  const enviada = await otraPagina(browser);
  await abrir(enviada, e.postulaciones.enviada);
  await enviada.getByRole("button", { name: texto("talento.mis_postulaciones.retirar") }).click();
  await enviada
    .getByRole("button", { name: texto("talento.mis_postulaciones.retirar_si") })
    .click();
  await expect(dicho(enviada)).toContainText(texto("talento.mis_postulaciones.retirada"));
  await expect(
    enviada.getByRole("button", { name: texto("talento.mensaje.deshacer") }),
  ).toHaveCount(0);
  // El botón que se tocó ya no está: el foco no se pierde, va al título de la tarjeta del aviso, donde estaba.
  await expect(
    enviada.getByRole("heading", { name: texto("talento.mis_postulaciones.el_aviso") }),
  ).toBeFocused();
  await enviada.context().close();
});

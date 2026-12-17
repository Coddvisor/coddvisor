// R12, T46 y T52 (EX-08, EX-18): Una postulación con el armado de la maqueta. En la computadora va en dos
// columnas, con la entrevista y el aviso a la derecha; en el teléfono, en una. El camino marca la etapa de
// hoy, la situación va junto al título, y el puesto de 120 caracteres no se sale de su caja.
import { texto } from "@coddvisor/textos";
import { type Browser, expect, type Page, test } from "@playwright/test";
import {
  type Escenario,
  entrarComo,
  otraPagina,
  PUESTO_LARGO,
  sembrarEscenario,
} from "./escenario.ts";
import { PERSONAS } from "./personas.ts";
import { revisar } from "./revisar.ts";

type Suya = Escenario["postulaciones"]["enviada"];

async function abrirLaSuya(browser: Browser, suya: Suya): Promise<Page> {
  const page = await otraPagina(browser);
  await entrarComo(page, suya.persona);
  await page.goto(`/mis-postulaciones/${suya.id}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(PUESTO_LARGO);
  return page;
}

const camino = (page: Page) => page.getByRole("list", { name: texto("talento.camino.titulo") });

/** Nada de la página es más ancho que la pantalla. */
async function sinDesborde(page: Page) {
  const ancho = await page.evaluate(() => ({
    pagina: document.documentElement.scrollWidth,
    pantalla: window.innerWidth,
  }));
  expect(ancho.pagina).toBeLessThanOrEqual(ancho.pantalla);
}

test("RF-TAL-09, EX-08 y EX-18: Una postulación marca su etapa en el camino, con la situación junto al título y sin salirse de su caja", async ({
  browser,
  page,
}) => {
  test.setTimeout(300_000);
  const e = await sembrarEscenario(browser, page, {
    duena: PERSONAS.duenaUnaPostulacion,
    equipo: PERSONAS.equipoUnaPostulacion,
    enviada: PERSONAS.enviadaUnaPostulacion,
    interesa: PERSONAS.interesaUnaPostulacion,
    proxima: PERSONAS.proximaUnaPostulacion,
    noSigue: PERSONAS.noSigueUnaPostulacion,
    retirada: PERSONAS.retiradaUnaPostulacion,
  });

  // Recién enviada, en el teléfono: el camino va en la primera etapa, y el puesto largo cabe.
  const enviada = await abrirLaSuya(browser, e.postulaciones.enviada);
  await enviada.setViewportSize({ width: 360, height: 800 });
  await expect(camino(enviada)).toBeVisible();
  await expect(camino(enviada).getByRole("listitem")).toHaveCount(4);
  await expect(camino(enviada).locator('[aria-current="step"]')).toContainText(
    texto("talento.camino.etapa.enviada"),
  );
  // La situación va junto al título, antes del camino.
  const situacion = enviada.getByText(texto("talento.situacion_persona.enviada"), { exact: true });
  await expect(situacion).toBeVisible();
  const arriba = await situacion.boundingBox();
  const delCamino = await camino(enviada).boundingBox();
  expect(arriba && delCamino && arriba.y < delCamino.y).toBe(true);
  await sinDesborde(enviada);
  await revisar(enviada, "Una postulación, enviada, a 360 px");
  await enviada.context().close();

  // Con la entrevista aceptada, en la computadora: la etapa es la entrevista, y la entrevista y el aviso
  // van en la columna de la derecha.
  const interesa = await abrirLaSuya(browser, e.postulaciones.meInteresa);
  await interesa.setViewportSize({ width: 1280, height: 900 });
  await expect(camino(interesa).locator('[aria-current="step"]')).toContainText(
    texto("talento.camino.etapa.entrevista"),
  );
  const lado = interesa.getByRole("complementary", {
    name: texto("talento.mis_postulaciones.al_lado"),
  });
  await expect(
    lado.getByRole("heading", { name: texto("talento.entrevista.titulo") }),
  ).toBeVisible();
  await expect(
    lado.getByRole("link", { name: texto("talento.mis_postulaciones.ver_aviso") }),
  ).toBeVisible();
  const principal = await camino(interesa).boundingBox();
  const derecha = await lado.boundingBox();
  expect(principal && derecha && derecha.x > principal.x + principal.width).toBe(true);
  await sinDesborde(interesa);
  await revisar(interesa, "Una postulación, con entrevista, a 1280 px");
  await interesa.context().close();

  // La que ya terminó no lleva camino: dice lo que pasó.
  const retirada = await abrirLaSuya(browser, e.postulaciones.retirada);
  await expect(
    retirada.getByText(texto("talento.situacion_persona.retirada"), { exact: true }),
  ).toBeVisible();
  await expect(camino(retirada)).toHaveCount(0);
  await retirada.context().close();
});

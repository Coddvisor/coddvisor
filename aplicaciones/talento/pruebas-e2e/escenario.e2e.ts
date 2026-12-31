// EX-08: el escenario con el que se mira la web con datos de verdad. Esta prueba lo siembra por las rutas de
// siempre y comprueba que quedó todo: el aviso de 120 caracteres con varias opciones, una postulación en cada
// situación, una entrevista aceptada y una conversación.

import { texto as delNegocio } from "@coddvisor/textos/negocio";
import { texto } from "@coddvisor/textos/pruebas";
import { expect, test } from "@playwright/test";
import { api, entrarComo, otraPagina, PUESTO_LARGO, sembrarEscenario, toca } from "./escenario.ts";

test("RF-TAL-12 y EX-08: el escenario deja el aviso largo, una postulación en cada situación, la entrevista aceptada y la conversación", async ({
  browser,
  page,
}) => {
  test.setTimeout(240_000);
  const e = await sembrarEscenario(browser, page);

  // El aviso: 120 caracteres justos y varias opciones, a la vista de cualquiera.
  expect(PUESTO_LARGO).toHaveLength(120);
  const publico = await api<{ puesto: string; opciones: unknown[] }>(
    page,
    `/api/talento/publico/avisos/${e.aviso}`,
  );
  expect(publico.estado).toBe(200);
  expect(publico.datos.puesto).toBe(e.puesto);
  expect(publico.datos.opciones).toHaveLength(e.opciones);
  expect(e.opciones).toBeGreaterThanOrEqual(3);

  // Lo que ve cada persona: su situación de hoy.
  const situaciones = {
    enviada: e.postulaciones.enviada,
    me_interesa: e.postulaciones.meInteresa,
    para_la_proxima: e.postulaciones.paraLaProxima,
    esta_vez_no: e.postulaciones.estaVezNo,
    retirada: e.postulaciones.retirada,
  };
  for (const [situacion, { persona, id }] of Object.entries(situaciones)) {
    const otra = await otraPagina(browser);
    await entrarComo(otra, persona);
    const suya = await api<{
      situacion: string;
      entrevista: { situacion: string } | null;
    }>(otra, `/api/talento/mis-postulaciones/${id}`);
    expect(suya.datos.situacion, `la postulación de ${persona.name}`).toBe(situacion);
    if (situacion === "me_interesa") {
      // La entrevista aceptada y la conversación de dos mensajes.
      expect(suya.datos.entrevista?.situacion).toBe("aceptada");
      const mensajes = await api<{ mensajes: unknown[] }>(
        otra,
        `/api/talento/mis-postulaciones/${id}/mensajes`,
      );
      expect(mensajes.datos.mensajes).toHaveLength(2);
    }
    await otra.context().close();
  }

  // RF-TAL-58: Inicio dice lo mismo que la base, con su próxima entrevista y su primer nombre.
  const inicio = (clave: string, datos?: Record<string, string>) =>
    delNegocio(`talento.inicio_del_negocio.${clave}`, datos);
  const cifras = page.getByRole("list", { name: inicio("cifras") }).getByRole("listitem");
  const cosas = page.getByRole("list", { name: inicio("por_resolver") }).getByRole("listitem");
  // RF-TAL-62, RF-TAL-51: después de publicar, Mis avisos y Planes dicen lo mismo, contado por la base.
  await page.goto("/avisos");
  const enMisAvisos = await page.getByText(/usó \d+ de \d+ publicaciones/u).textContent();
  const [, usadas, delMes] = /usó (\d+) de (\d+)/u.exec(enMisAvisos ?? "") ?? [];
  expect(Number(usadas)).toBeGreaterThan(0);
  await page.goto("/negocio/planes");
  await expect(
    page.getByRole("region", { name: delNegocio("talento.planes.su_plan_hoy") }),
  ).toContainText(new RegExp(`${usadas}\\s*de ${delMes} publicaciones usadas`, "u"));

  await page.goto("/negocio/inicio");
  await expect(cifras.nth(0)).toContainText(`${inicio("abiertos")}1`);
  await expect(cifras.nth(1)).toContainText(`${inicio("nuevos")}1`);
  const [primerNombre] = e.postulaciones.meInteresa.persona.name.split(" ");
  await expect(cifras.nth(2)).toContainText(
    new RegExp(`1La próxima: \\d{2}/\\d{2}/\\d{4}, 10:30, ${primerNombre}$`),
  );
  await expect(cosas).toHaveCount(2);
  await expect(cosas.nth(0)).toContainText(inicio("esperan.una"));
  await expect(cosas.nth(1)).toContainText(inicio("escribieron.una"));
  await expect(page.getByRole("main")).toContainText(`4${inicio("postularon.varias")}`);

  // RF-TAL-51: el enlace que da Mis avisos abre ese aviso a quien no tiene cuenta.
  await page.goto("/avisos");
  const fila = page.getByRole("row").filter({ hasText: e.puesto });
  await fila
    .getByRole("button", { name: texto("talento.avisos.opciones", { puesto: e.puesto }) })
    .click();
  await page.evaluate(() => {
    navigator.clipboard.writeText = async (t) => {
      document.documentElement.dataset.copiado = t;
    };
  });
  await page.getByRole("button", { name: texto("talento.avisos.copiar") }).click();
  await expect(page.locator("html")).toHaveAttribute("data-copiado", /\/aviso\//);
  const enlace = (await page.locator("html").getAttribute("data-copiado")) ?? "";
  const sinCuenta = await otraPagina(browser);
  await sinCuenta.goto(enlace);
  await expect(sinCuenta.getByRole("heading", { level: 1, name: e.puesto })).toBeVisible();
  await sinCuenta.context().close();

  // RF-TAL-39: de las cuatro que siguen en la lista, una espera. Se le responde y, al volver, nadie espera.
  const espera = fila.getByText(texto("talento.avisos.espera_una")).filter({ visible: true });
  await expect(espera).toBeVisible();
  await fila.getByRole("link", { name: texto("talento.avisos.postularon", { n: "4" }) }).click();
  await expect(page).toHaveURL(/\/postulaciones/);
  await toca(page, e.postulaciones.enviada.id, "esta_vez_no");
  await page.goBack();
  await expect(
    fila.getByRole("link", { name: texto("talento.avisos.postularon", { n: "4" }) }),
  ).toBeVisible();
  await expect(espera).toHaveCount(0);

  // RF-TAL-58: en Inicio ese renglón ya no está; queda quien le escribió.
  await page
    .getByRole("navigation")
    .getByRole("link", { name: inicio("titulo") })
    .click();
  await expect(cifras.nth(1)).toContainText(`${inicio("nuevos")}0`);
  await expect(cosas).toHaveCount(1);
  await expect(cosas).toContainText(inicio("escribieron.una"));

  // El botón de «Su negocio», en Mi cuenta, también llega a Inicio (RF-TAL-58).
  await page.goto("/cuenta");
  await expect(
    page.getByRole("link", { name: texto("talento.cuenta.ir_a_inicio"), exact: true }),
  ).toHaveAttribute("href", "/negocio/inicio");
});

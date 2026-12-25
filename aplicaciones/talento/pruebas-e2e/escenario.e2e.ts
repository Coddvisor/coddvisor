// EX-08: el escenario con el que se mira la web con datos de verdad. Esta prueba lo siembra por las rutas de
// siempre y comprueba que quedó todo: el aviso de 120 caracteres con varias opciones, una postulación en cada
// situación, una entrevista aceptada y una conversación.
import { texto } from "@coddvisor/textos";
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
});

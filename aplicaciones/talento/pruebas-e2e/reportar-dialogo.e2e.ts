// Reportar en un diálogo (R12, T55): el foco entra por la pregunta, los motivos van en píldoras, enviar
// queda a la vista y «Volver» no manda nada (RF-TAL-17, EX-08). El aviso y la respuesta van simulados: el
// recorrido de verdad, con la cola del equipo, lo prueba reportar.e2e.ts.
import type { FichaPublica } from "@coddvisor/empleo/contratos";
import { texto } from "@coddvisor/textos";
import { expect, type Page, test } from "@playwright/test";

const ID = crypto.randomUUID();
const FICHA: FichaPublica = {
  id: ID,
  direccion: ID,
  puesto: "Ayudante de cocina",
  oficio: "cocina",
  distrito: "Comas",
  publicadoEn: new Date().toISOString(),
  venceEn: new Date().toISOString(),
  numeroDeVersion: 1,
  tareas: "Ayudar en la cocina.",
  pideExperiencia: false,
  nombrePublico: "Negocio de Prueba",
  rucActivoYHabido: true,
  opciones: [
    {
      id: crypto.randomUUID(),
      sueldo: "1300.00",
      moneda: "PEN",
      unidad: "mes",
      horasPorSemana: 48,
      diasPorSemana: 6,
      personas: 1,
    },
  ],
};

async function abrirElDialogo(page: Page, estado: number) {
  const enviados: unknown[] = [];
  await page.route(`**/api/talento/publico/avisos/${ID}`, (r) => r.fulfill({ json: FICHA }));
  await page.route(`**/api/talento/publico/avisos/${ID}/reportes`, (r) => {
    enviados.push(r.request().postDataJSON());
    return estado === 200
      ? r.fulfill({ json: { recibido: true } })
      : r.fulfill({ status: estado, body: "" });
  });
  await page.goto(`/aviso/${ID}`);
  const reportar = page.getByRole("button", { name: texto("talento.reportes.boton") });
  await reportar.click();
  const dialogo = page.getByRole("dialog", { name: texto("talento.reportes.titulo") });
  await expect(dialogo).toBeVisible();
  return { dialogo, reportar, enviados };
}

test("RF-TAL-17, EX-08: el foco entra por la pregunta, los motivos son píldoras y enviar está a la vista", async ({
  page,
}) => {
  const { dialogo } = await abrirElDialogo(page, 200);
  await expect(dialogo.getByRole("heading", { level: 2 })).toBeFocused();
  await expect(dialogo.getByRole("button", { name: texto("talento.reportes.si") })).toBeInViewport({
    ratio: 1,
  });
  // Una píldora rellena la elegida: su fondo cambia al marcarla.
  const primera = dialogo.locator("fieldset label").first();
  const fondo = () => primera.evaluate((e) => getComputedStyle(e).backgroundColor);
  const antes = await fondo();
  await dialogo.getByRole("radio").first().check();
  expect(await fondo()).not.toBe(antes);
});

test("RF-TAL-17: «Volver» no manda nada, y al abrir otra vez empieza de cero", async ({ page }) => {
  const { dialogo, reportar, enviados } = await abrirElDialogo(page, 200);
  await dialogo.getByRole("button", { name: texto("talento.reportes.si") }).click();
  await expect(dialogo.getByText(texto("talento.reportes.elija"))).toBeVisible();
  await dialogo.getByRole("button", { name: texto("talento.reportes.volver") }).click();
  await expect(dialogo).toHaveCount(0);
  await expect(reportar).toBeFocused();
  await reportar.click();
  await expect(dialogo.getByText(texto("talento.reportes.elija"))).toHaveCount(0);
  expect(enviados).toEqual([]);
});

test("RF-TAL-17, EX-04: si no se pudo enviar, lo dice a la vista y lo elegido sigue", async ({
  page,
}) => {
  const { dialogo, enviados } = await abrirElDialogo(page, 500);
  await dialogo.getByRole("radio").first().check();
  await dialogo.getByRole("button", { name: texto("talento.reportes.si") }).click();
  await expect(dialogo.getByRole("alert")).toBeInViewport({ ratio: 1 });
  await expect(dialogo.getByRole("radio").first()).toBeChecked();
  expect(enviados).toHaveLength(1);
});

test("RF-TAL-17, EX-04: sin motivo, el mensaje se ve entero y no queda detrás del pie", async ({
  page,
}) => {
  for (const alto of [812, 667, 480]) {
    await page.setViewportSize({ width: 375, height: alto });
    const { dialogo } = await abrirElDialogo(page, 200);
    await dialogo.getByRole("button", { name: texto("talento.reportes.si") }).click();
    const mensaje = await dialogo.getByText(texto("talento.reportes.elija")).boundingBox();
    const pie = await dialogo.locator("[data-pie]").boundingBox();
    expect((mensaje?.y ?? -1) >= 0, `a ${alto}`).toBe(true);
    expect((mensaje?.y ?? 0) + (mensaje?.height ?? 0), `a ${alto}`).toBeLessThanOrEqual(
      pie?.y ?? 0,
    );
  }
});

test("RF-TAL-17, EX-18: enviado el reporte, el foco queda en lo que se dice", async ({ page }) => {
  const { dialogo } = await abrirElDialogo(page, 200);
  await dialogo.getByRole("radio").first().check();
  await dialogo.getByRole("button", { name: texto("talento.reportes.si") }).click();
  await expect(
    page.getByRole("status").filter({ hasText: texto("talento.reportes.recibido") }),
  ).toBeFocused();
});

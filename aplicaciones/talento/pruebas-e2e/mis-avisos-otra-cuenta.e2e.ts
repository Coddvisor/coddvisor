// Mis avisos cuando entra otra cuenta en otra pestaña y un filtro viene en camino (RF-TAL-18, RF-TAL-51): lo que se
// leyó con la cuenta de antes, como el uso de su plan, no queda a la vista de quien entró. Lo halló la revisión
// adversaria de R43, con «Mi cuenta» sin responder al abrir la página.
import { texto } from "@coddvisor/textos/pruebas";
import { expect, test } from "@playwright/test";
import { avisoCon, entrar, usoDelPlan } from "./avisos-simulados.ts";

const PUBLICA = "talento.publicar_avisos";
const REVISA = "talento.revisar_postulantes";
const usoDeAna = texto("talento.avisos.uso_del_plan", {
  plan: texto("talento.planes.gratis"),
  usadas: "2",
  total: "3",
});

/** Una puerta que se abre después: lo que la espera llega cuando la prueba quiere. */
function puerta() {
  let abrir = () => {};
  const abierta = new Promise<void>((r) => {
    abrir = r;
  });
  return { abierta, abrir };
}

test("RF-TAL-18, RF-TAL-51: si entra quien solo revisa, no queda viendo el plan de la cuenta de antes", async ({
  page,
}) => {
  const ids = { ana: crypto.randomUUID(), beto: crypto.randomUUID() };
  let quien: keyof typeof ids = "ana";
  let sinResponder = true;
  const cerrados = puerta();
  const relectura = puerta();
  await entrar(page);
  await page.route("**/api/cuenta", (r) =>
    sinResponder
      ? r.fulfill({ status: 503, json: { clave: "identidad.errores.algo_fallo" } })
      : r.fulfill({
          json: {
            id: ids[quien],
            nombre: quien,
            correo: `${quien}@prueba.pe`,
            negocioActivo: ids[quien],
          },
        }),
  );
  await page.route("**/api/negocio/permisos", (r) =>
    r.fulfill({
      json: {
        permisos: (quien === "ana" ? [PUBLICA, REVISA] : [REVISA]).map((codigo) => ({
          codigo,
          locales: null,
        })),
      },
    }),
  );
  await page.route("**/api/talento/publicaciones-del-mes", (r) =>
    quien === "ana"
      ? r.fulfill({ json: usoDelPlan(2) })
      : r.fulfill({ status: 403, json: { clave: "talento.errores.sin_permiso" } }),
  );
  await page.route(
    (u) => u.pathname === "/api/talento/avisos",
    async (r) => {
      const grupo = new URL(r.request().url()).searchParams.get("grupo") ?? "abiertos";
      if (grupo === "cerrados") await cerrados.abierta;
      else if (quien === "beto") await relectura.abierta;
      await r.fulfill({
        json: {
          avisos: [avisoCon({ puesto: `Puesto de ${quien}` })],
          grupo,
          cuentas: { abiertos: 1, porVencer: 0, cerrados: 1, todos: 2 },
          siguiente: null,
        },
      });
    },
  );
  await page.goto("/avisos");
  await expect(page.getByText(usoDeAna)).toBeVisible();

  sinResponder = false;
  quien = "beto";
  const releida = page.waitForResponse((r) => r.url().endsWith("/api/cuenta"));
  await page
    .getByRole("radio", { name: new RegExp(`^${texto("talento.avisos.cerrados")}`) })
    .check();
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await releida;
  const llegaron = page.waitForResponse((r) => r.url().includes("grupo=cerrados"));
  cerrados.abrir();
  await llegaron;
  relectura.abrir();
  await expect(page.getByText("Puesto de beto").first()).toBeVisible();
  await expect(page.getByText(usoDeAna)).toHaveCount(0);
  await expect(page.getByRole("link", { name: texto("talento.avisos.nuevo") })).toHaveCount(0);
});

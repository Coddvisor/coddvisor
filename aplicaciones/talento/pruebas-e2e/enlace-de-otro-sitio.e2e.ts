// Un enlace armado en otro sitio no usa la entrada ni Mi perfil para pedir, con la sesión de quien lo abre, algo
// que esa persona no pidió (RF-TAL-08, RF-TAL-25). Lo encontró la revisión adversaria de R30: el enrutador
// completa la búsqueda validada con la que llegó cruda.
import { codigoDelPaso, deBase32, pasoDe } from "@coddvisor/identidad/servidor";
import { expect, type Page, test } from "@playwright/test";
import { api, entrarComo, perfilDe } from "./escenario.ts";
import { ORIGEN, PERSONAS } from "./personas.ts";

/** Abre la dirección con un enlace puesto en otro sitio. */
async function desdeOtroSitio(page: Page, camino: string) {
  await page.route("https://otro.example/", (r) =>
    r.fulfill({ contentType: "text/html", body: `<a href="${ORIGEN}${camino}">Ver</a>` }),
  );
  await page.goto("https://otro.example/");
  await page.getByRole("link", { name: "Ver" }).click();
  await page.waitForURL(`${ORIGEN}/**`);
  await page.waitForLoadState("networkidle");
}

/** Cuántas lecturas de la cola quedaron anotadas: lo dice el servidor. */
async function lecturas(page: Page): Promise<number> {
  const r = await api<{ filas: { puerta: string }[] }>(
    page,
    "/api/equipo/talento/anotado?limite=100",
  );
  expect(r.estado, JSON.stringify(r.datos)).toBe(200);
  return r.datos.filas.filter((f) => f.puerta === "cola").length;
}

test("RF-TAL-25, RF-TAL-08: un enlace de otro sitio a la entrada no anota una lectura del equipo", async ({
  page,
}) => {
  const persona = perfilDe(PERSONAS.equipoDelEnlace);
  await entrarComo(page, persona);
  await expect(page).toHaveURL(/\/cuenta$/);
  await fetch(`${ORIGEN}/__prueba/equipo`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ correo: persona.email, rol: "administrador" }),
  });
  const app = await api<{ direccion: string }>(page, "/api/equipo/segundo-paso/app", "POST");
  const secreto = deBase32(new URL(app.datos.direccion).searchParams.get("secret") ?? "");
  const paso = await api(page, "/api/equipo/segundo-paso", "POST", {
    codigo: codigoDelPaso(secreto, pasoDe(Date.now())),
  });
  expect(paso.estado).toBe(204);
  const antes = await lecturas(page);

  // Control: abierta directo desde otro sitio, la ruta no lee ni anota (RF-TAL-25).
  await desdeOtroSitio(page, "/api/equipo/talento/revisiones");
  await page.goto("/cuenta");
  expect(await lecturas(page), "control").toBe(antes);

  // Escrito como viaja en el enlace: sube de carpeta (%2F es la barra) hasta otra ruta de la API.
  const aviso = "..%2F..%2F..%2Fequipo%2Ftalento%2Frevisiones";
  await desdeOtroSitio(page, `/entrar?aviso=${aviso}`);
  expect(await lecturas(page)).toBe(antes);
});

test("RF-TAL-08: la entrada no muestra un puesto si no llegó el número de un aviso", async ({
  page,
}) => {
  const id = crypto.randomUUID();
  await page.route(`**/api/talento/publico/avisos/*${id}`, (r) =>
    r.fulfill({ json: { puesto: "Ayudante" } }),
  );
  await page.goto(`/entrar?aviso=ayudante-${id}`);
  await page.waitForLoadState("networkidle");
  await expect(page.getByText(/^Para postular a/)).toHaveCount(0);
});

test("RF-TAL-08: Mi perfil no ofrece volver a algo que no es el número de un aviso", async ({
  page,
}) => {
  await entrarComo(page, perfilDe(PERSONAS.personaDelEnlace));
  await expect(page).toHaveURL(/\/cuenta$/);
  await page.goto("/perfil?aviso=cualquier-cosa");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator('a[href*="cualquier-cosa"]')).toHaveCount(0);
});

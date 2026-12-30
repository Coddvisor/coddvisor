// RF-TAL-02 (R29, T4): una cuenta que ya abrió los negocios de su tope no
// registra otro, y la pantalla le dice a quién escribir.
import { rucDePrueba } from "@coddvisor/pais-pe";
import { texto } from "@coddvisor/textos/pruebas";
import { expect, test } from "@playwright/test";
import { ORIGEN, PERSONAS } from "./personas.ts";

async function alServidor(ruta: string, cuerpo: unknown): Promise<unknown> {
  const r = await fetch(`${ORIGEN}${ruta}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(cuerpo),
  });
  return r.json();
}

test("RF-TAL-02: llegado al tope, lee a quién escribir", async ({ page }) => {
  const perfil = {
    sub: `sub-${crypto.randomUUID()}`,
    email: PERSONAS.topeDeNegocios.correo,
    email_verified: true,
    name: PERSONAS.topeDeNegocios.nombre,
  };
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

  async function registrar(): Promise<void> {
    await page.goto("/abrir-negocio");
    await page.getByLabel(texto("talento.abrir.ruc")).fill(rucDePrueba());
    await page.getByLabel(texto("talento.abrir.razon_social")).fill("Panadería Trigo Dorado");
    await page.getByLabel(texto("talento.abrir.direccion")).fill("Calle de Prueba 123");
    await page.getByLabel(texto("talento.abrir.distrito")).fill("San Juan de Lurigancho");
    await page.getByRole("button", { name: texto("talento.abrir.enviar") }).click();
  }
  for (let i = 0; i < 3; i++) {
    await registrar();
    await expect(page).toHaveURL(/\/cuenta$/);
  }

  await registrar();
  const alerta = page.getByRole("alert");
  await expect(alerta).toHaveText(texto("identidad.errores.tope_de_negocios"));
  await expect(page).toHaveURL(/\/abrir-negocio$/);

  // El servidor ya dijo que no: aunque falle lo que se pregunta después, no dice que no sabe si se registró.
  await page.route("**/api/negocio", (ruta) => ruta.abort());
  const pregunta = page.waitForEvent("requestfailed", (p) => p.url().endsWith("/api/negocio"));
  await page.getByRole("button", { name: texto("talento.abrir.enviar") }).click();
  await pregunta;
  await expect(page.getByRole("button", { name: texto("talento.abrir.enviar") })).toBeEnabled();
  await expect(alerta).toHaveText(texto("identidad.errores.tope_de_negocios"));
});

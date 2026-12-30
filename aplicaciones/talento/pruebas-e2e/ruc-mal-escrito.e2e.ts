// RF-TAL-02 (R29): un RUC mal escrito no registra el negocio y el error sale
// junto al campo del RUC, con el foco puesto ahí. Quien lo corrige, aunque lo
// escriba con espacios, registra su negocio con el RUC limpio.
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

test("RF-TAL-02: un RUC con un número cambiado no registra nada, el error sale junto al campo y al corregirlo se registra limpio", async ({
  page,
}) => {
  const perfil = {
    sub: `sub-${crypto.randomUUID()}`,
    email: PERSONAS.rucMalEscrito.correo,
    email_verified: true,
    name: PERSONAS.rucMalEscrito.nombre,
  };
  // Hace de Google: vuelve al servidor con un código de un solo uso de este perfil.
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

  await page.goto("/abrir-negocio");
  const bueno = rucDePrueba();
  const conUnNumeroCambiado = `${bueno.slice(0, 10)}${(Number(bueno[10]) + 1) % 10}`;
  const campoDelRuc = page.getByLabel(texto("talento.abrir.ruc"));
  await campoDelRuc.fill(conUnNumeroCambiado);
  await page.getByLabel(texto("talento.abrir.razon_social")).fill("Panadería Trigo Dorado");
  await page.getByLabel(texto("talento.abrir.direccion")).fill("Calle de Prueba 123");
  await page.getByLabel(texto("talento.abrir.distrito")).fill("San Juan de Lurigancho");
  await page.getByRole("button", { name: texto("talento.abrir.enviar") }).click();

  // Nada se registró: sigue en la pantalla, con el error junto al campo y el foco en él.
  const error = page.getByText(texto("identidad.errores.ruc_mal_escrito"));
  await expect(error).toBeVisible();
  await expect(campoDelRuc).toHaveAttribute("aria-invalid", "true");
  await expect(campoDelRuc).toBeFocused();
  await expect(page).toHaveURL(/\/abrir-negocio$/);

  // Escribir otra vez quita el error; con espacios de más, el negocio se registra con el RUC limpio.
  const conEspacios = `${bueno.slice(0, 2)} ${bueno.slice(2, 6)} ${bueno.slice(6)}`;
  await campoDelRuc.fill(conEspacios);
  await expect(error).toHaveCount(0);
  await page.getByRole("button", { name: texto("talento.abrir.enviar") }).click();
  await expect(page).toHaveURL(/\/cuenta$/);
  // El RUC se lee en Mi negocio (R46).
  await page.goto("/negocio");
  const negocio = page.getByRole("region", {
    name: texto("talento.negocio.ruc.titulo"),
    exact: true,
  });
  await expect(negocio).toContainText(bueno);
  await expect(negocio).not.toContainText(conEspacios);
});

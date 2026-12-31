// RF-TAL-02 (R29, T11): la pantalla de registrar el negocio pide el «Nombre de su
// negocio», el que conoce la gente. La razón social ya no la escribe nadie: la
// trae la SUNAT. La clave del catálogo conserva su nombre de antes
// (talento.abrir.razon_social) para no tocar las pruebas de otras rondas.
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

test("RF-TAL-02: la pantalla de registrar pide el «Nombre de su negocio» y ya no la razón social", async ({
  page,
}) => {
  const perfil = {
    sub: `sub-${crypto.randomUUID()}`,
    email: PERSONAS.rotuloDelNegocio.correo,
    email_verified: true,
    name: PERSONAS.rotuloDelNegocio.nombre,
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

  await page.goto("/abrir-negocio");
  const campo = page.getByLabel("Nombre de su negocio");
  await expect(campo).toBeVisible();
  // El mismo campo que antes se llamaba «Razón social», y el texto del catálogo lo dice igual.
  expect(texto("talento.abrir.razon_social")).toBe("Nombre de su negocio");
  await expect(page.getByLabel(/raz[oó]n social/i)).toHaveCount(0);
  await expect(page.getByText(/raz[oó]n social/i)).toHaveCount(0);
  // Su ayuda dice qué escribir, con el ejemplo de la clientela.
  await expect(campo).toHaveAccessibleDescription(texto("talento.abrir.razon_social_ayuda"));
});

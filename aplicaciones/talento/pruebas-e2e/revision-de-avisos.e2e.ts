// La cola del equipo de Coddvisor, «Revisión de avisos», en Chromium a 375 px (RF-TAL-06, RF-TAL-17, RF-TAL-25):
// quien del equipo tiene un rol que no la ve se entera, y no se le pide el código de su app sin fin; y para no
// publicar o retirar un aviso se elige el motivo, que no viene puesto de fábrica.
import { codigoDelPaso, deBase32, pasoDe } from "@coddvisor/identidad/servidor";
import { texto } from "@coddvisor/textos";
import { expect, type Page, test } from "@playwright/test";
import { ORIGEN, PERSONAS } from "./personas.ts";

type Persona = (typeof PERSONAS)[keyof typeof PERSONAS];

async function alServidor(ruta: string, cuerpo: unknown): Promise<unknown> {
  const r = await fetch(`${ORIGEN}${ruta}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(cuerpo),
  });
  return r.json();
}

/** Entra con el Google falso: vuelve al servidor con un código de un solo uso. */
async function entrarComo(page: Page, persona: Persona) {
  const perfil = {
    sub: `sub-${crypto.randomUUID()}`,
    email: persona.correo,
    email_verified: true,
    name: persona.nombre,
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
}

/** Un pedido a la API desde la página, con la cookie de su sesión. */
async function api<T>(
  page: Page,
  ruta: string,
  metodo = "GET",
  cuerpo?: unknown,
): Promise<{ estado: number; datos: T }> {
  return page.evaluate(
    async ({ ruta, metodo, cuerpo }) => {
      const r = await fetch(ruta, {
        method: metodo,
        credentials: "same-origin",
        headers: cuerpo === undefined ? {} : { "content-type": "application/json" },
        body: cuerpo === undefined ? null : JSON.stringify(cuerpo),
      });
      const t = await r.text();
      return { estado: r.status, datos: t ? JSON.parse(t) : null };
    },
    { ruta, metodo, cuerpo },
  );
}

/** Suma la cuenta al equipo con ese rol y da su segundo paso en esta sesión. */
async function alEquipo(page: Page, persona: Persona, rol: "revisor" | "solo_cifras") {
  await alServidor("/__prueba/equipo", { correo: persona.correo, rol });
  const app = await api<{ direccion: string }>(page, "/api/equipo/segundo-paso/app", "POST");
  expect(app.estado).toBe(201);
  const secreto = deBase32(new URL(app.datos.direccion).searchParams.get("secret") ?? "");
  const paso = await api(page, "/api/equipo/segundo-paso", "POST", {
    codigo: codigoDelPaso(secreto, pasoDe(Date.now())),
  });
  expect(paso.estado).toBe(204);
}

test("RF-TAL-25: quien del equipo solo ve las cifras, con su código ya dado, lee que la revisión no está en su rol y no se le pide el código otra vez", async ({
  page,
}) => {
  await entrarComo(page, PERSONAS.equipoSoloCifras);
  await alEquipo(page, PERSONAS.equipoSoloCifras, "solo_cifras");

  await page.goto("/equipo");
  await expect(page.getByText(texto("talento.equipo.sin_la_cola"))).toBeVisible();
  await expect(page.getByRole("textbox", { name: texto("talento.equipo.codigo") })).toHaveCount(0);

  // Con la dirección de un caso llega a lo mismo.
  await page.goto(`/equipo/${crypto.randomUUID()}`);
  await expect(page).toHaveURL(/\/equipo$/);
  await expect(page.getByText(texto("talento.equipo.sin_la_cola"))).toBeVisible();
  await expect(page.getByRole("textbox", { name: texto("talento.equipo.codigo") })).toHaveCount(0);
});

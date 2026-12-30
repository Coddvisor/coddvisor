// RF-TAL-02 (R29, T6 y T12): quien registró su negocio con un RUC que no era el
// suyo lo corrige en Mi negocio (R46; antes, en Mi cuenta). La pantalla rechaza uno mal escrito junto al
// campo, guarda el bueno limpio y deja de ofrecer la corrección cuando el
// negocio ya envió un aviso. Cubre también RF-TAL-04: al publicar con un RUC
// que no está en la lista, el error lleva a corregirlo.
import { rucDePrueba } from "@coddvisor/pais-pe";
import { texto } from "@coddvisor/textos/pruebas";
import { expect, type Route, test } from "@playwright/test";
import { ORIGEN, PERSONAS } from "./personas.ts";
import { alPago, aRevisar, campo } from "./publicar-ayudas.ts";
import { revisar } from "./revisar.ts";

async function alServidor(ruta: string, cuerpo: unknown): Promise<unknown> {
  const r = await fetch(`${ORIGEN}${ruta}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(cuerpo),
  });
  return r.json();
}

test("RF-TAL-02: un RUC equivocado se corrige en Mi negocio mientras no se envió ningún aviso", async ({
  page,
}) => {
  const perfil = {
    sub: `sub-${crypto.randomUUID()}`,
    email: PERSONAS.corrigeSuRuc.correo,
    email_verified: true,
    name: PERSONAS.corrigeSuRuc.nombre,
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

  const equivocado = rucDePrueba();
  await page.goto("/abrir-negocio");
  await page.getByLabel(texto("talento.abrir.ruc")).fill(equivocado);
  await page.getByLabel(texto("talento.abrir.razon_social")).fill("Bodega Santa Rosa");
  await page.getByLabel(texto("talento.abrir.direccion")).fill("Calle de Prueba 123");
  await page.getByLabel(texto("talento.abrir.distrito")).fill("San Juan de Lurigancho");
  const anchoAlRegistrar = (await page.getByLabel(texto("talento.abrir.ruc")).boundingBox())?.width;
  await page.getByRole("button", { name: texto("talento.abrir.enviar") }).click();
  await expect(page).toHaveURL(/\/cuenta$/);

  // Sin avisos enviados, Mi negocio ofrece corregirlo.
  await page.goto("/negocio");
  const enlace = page.getByRole("link", { name: texto("talento.cuenta.corregir_ruc") });
  await expect(enlace).toBeVisible();

  // Ese RUC no está en la lista de la SUNAT: publicar lo dice y lleva a corregirlo.
  await alServidor("/__prueba/ruc", { ruc: equivocado, situacion: "no_existe" });
  await page.goto("/avisos/nuevo");
  await campo(page, "talento.editor.puesto").fill("Ayudante de bodega");
  await alPago(page);
  await page.getByLabel(texto("talento.editor.sueldo")).fill("1500");
  await page.getByLabel(texto("talento.editor.horas")).fill("48");
  await page.getByLabel(texto("talento.editor.dias")).fill("6");
  await aRevisar(page);
  const publicar = page.getByRole("button", { name: texto("talento.editor.publicar") });
  // A quien no puede corregirlo (quien publica sin ser la dueña principal) no se le ofrece.
  await page.route("**/api/negocio/identificador", (r) =>
    r.fulfill({ json: { sePuedeCorregir: false } }),
  );
  const pregunta = page.waitForResponse("**/api/negocio/identificador");
  await publicar.click();
  await expect(page.getByText(texto("talento.errores.ruc_no_encontrado"))).toBeVisible();
  await pregunta;
  await expect(enlace).toHaveCount(0);
  await page.unroute("**/api/negocio/identificador");
  await publicar.click();
  // Dentro del aviso: quien lo escucha se entera de que está.
  await expect(page.getByRole("alert").getByRole("link")).toHaveCount(1);
  await expect(enlace).toBeVisible();

  await enlace.click();
  await expect(page).toHaveURL(/\/corregir-ruc$/);
  await expect(page.getByLabel(texto("talento.corregir_ruc.campo"))).toBeVisible();
  await revisar(page, "corregir el RUC");
  const bueno = rucDePrueba();
  const elRuc = page.getByLabel(texto("talento.corregir_ruc.campo"));
  // El mismo dato, del mismo largo que al registrar (EX-08, EX-17).
  expect((await elRuc.boundingBox())?.width).toBe(anchoAlRegistrar);
  await elRuc.fill(`${bueno.slice(0, 10)}${(Number(bueno[10]) + 1) % 10}`);
  await page.getByRole("button", { name: texto("talento.corregir_ruc.guardar") }).click();
  await expect(page.getByText(texto("identidad.errores.ruc_mal_escrito"))).toBeVisible();
  await expect(elRuc).toBeFocused();

  // Uno que ya tiene negocio: también se corrige en el campo.
  await page.route("**/api/negocio/identificador", (r) =>
    r.fulfill({
      status: 409,
      json: { clave: "identidad.errores.identificador_con_otro_negocio" },
    }),
  );
  await elRuc.fill(bueno);
  await page.getByRole("button", { name: texto("talento.corregir_ruc.guardar") }).click();
  await expect(elRuc).toHaveAccessibleDescription(
    new RegExp(texto("identidad.errores.identificador_con_otro_negocio").slice(0, 20)),
  );
  await expect(elRuc).toBeFocused();
  await page.unroute("**/api/negocio/identificador");

  // El negocio abierto ya no tiene el RUC que muestra la página: lo dice y no cambia nada.
  await page.route("**/api/negocio/identificador", (r) =>
    r.fulfill({ status: 409, json: { clave: "talento.errores.ruc_cambio" } }),
  );
  await page.getByRole("button", { name: texto("talento.corregir_ruc.guardar") }).click();
  await expect(page.getByRole("alert")).toContainText(texto("talento.errores.ruc_cambio"));
  await page.unroute("**/api/negocio/identificador");

  // Se guarda y la respuesta se pierde, por la red o en el camino: no afirma que no se cambió, y tocar otra vez lo
  // termina.
  expect(texto("talento.corregir_ruc.sin_red")).toContain("no sabemos si su RUC se cambió");
  await elRuc.fill(`${bueno.slice(0, 2)} ${bueno.slice(2)}`);
  const guardar = page.getByRole("button", { name: texto("talento.corregir_ruc.guardar") });
  for (const sePierde of [
    (r: Route) => r.abort(),
    (r: Route) => r.fulfill({ status: 502, contentType: "text/html", body: "<html></html>" }),
  ]) {
    await page.route(
      "**/api/negocio/identificador",
      async (r) => {
        expect((await r.fetch()).status()).toBe(200);
        await sePierde(r);
      },
      { times: 1 },
    );
    await guardar.click();
    await expect(page.getByRole("alert")).toHaveText(texto("talento.corregir_ruc.sin_red"));
  }
  await guardar.click();
  await expect(page).toHaveURL(/\/negocio$/);
  const negocio = page.getByRole("region", {
    name: texto("talento.negocio.ruc.titulo"),
    exact: true,
  });
  await expect(negocio).toContainText(bueno);
  await expect(negocio).not.toContainText(equivocado);

  // Envía su primer aviso: desde ahí la opción no se ofrece.
  const { locales } = (await (await page.request.get("/api/negocio")).json()) as {
    locales: { id: string }[];
  };
  const id = crypto.randomUUID();
  const headers = { origin: ORIGEN };
  const guardado = await page.request.post("/api/talento/avisos", {
    headers,
    data: {
      id,
      opId: crypto.randomUUID(),
      establecimientoId: locales[0]?.id,
      oficio: "caja",
      puesto: "Cajera o cajero",
      tareas: "Cobrar y cuadrar la caja.",
      pideExperiencia: false,
      opciones: [
        { sueldo: "1300.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
      ],
    },
  });
  expect(guardado.status(), await guardado.text()).toBe(201);
  const publicado = await page.request.post(`/api/talento/avisos/${id}/publicar`, {
    headers,
    data: { opId: crypto.randomUUID() },
  });
  expect(publicado.status(), await publicado.text()).toBe(200);

  await page.goto("/negocio");
  await expect(negocio).toContainText(bueno);
  await expect(page.getByRole("link", { name: texto("talento.cuenta.corregir_ruc") })).toHaveCount(
    0,
  );
  await page.goto("/corregir-ruc");
  await expect(page).toHaveURL(/\/negocio$/);
});

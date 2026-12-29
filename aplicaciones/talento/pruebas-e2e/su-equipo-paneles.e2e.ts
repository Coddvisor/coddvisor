// Su equipo en paneles (R12, T76): cada persona con sus iniciales y su situación arriba, lo que se le cambia
// en su bloque, y en invitar y sumar un local el botón al pie, a la vista. Ningún panel lleva ámbar
// (RF-TAL-18, EX-08, EX-10). El negocio va simulado: el recorrido de verdad lo prueba integrantes.e2e.ts.
import type { Integrantes, MiNegocio, MisPermisos } from "@coddvisor/identidad/contratos";
import { texto } from "@coddvisor/textos/pruebas";
import { expect, type Page, test } from "@playwright/test";
import { revisar } from "./revisar.ts";

const id = () => crypto.randomUUID();
const LOCAL = id();
const CUENTA = id();
const NEGOCIO: MiNegocio = {
  id: id(),
  nombre: "Negocio de Prueba",
  empresa: { identificadorTributario: "20000000001", paisCodigo: "PE" },
  locales: [
    { id: LOCAL, nombre: "Local de Comas", direccion: "Calle de Prueba 123", distrito: "Comas" },
  ],
};
const encargado = { codigo: "encargado", clave: "identidad.roles.encargado", localId: LOCAL };
const persona = (nombre: string, situacion: "activa" | "suspendida" | "de_baja", mas = {}) => ({
  id: id(),
  cuentaId: id(),
  nombre,
  correo: `${nombre.split(" ")[0]?.toLowerCase()}@ejemplo.pe`,
  situacion,
  principal: false,
  esUsted: false,
  version: 1,
  roles: [encargado],
  ...mas,
});
const EQUIPO: Integrantes = {
  integrantes: [
    persona("Rosa Quispe", "activa", { principal: true, esUsted: true }),
    persona("Luis Ramos", "activa"),
    persona("Ana Torres", "suspendida"),
  ],
  invitaciones: [],
  siguiente: null,
};

async function abrirSuEquipo(page: Page, vigente = true) {
  const permisos: MisPermisos = {
    membresiaId: id(),
    principal: true,
    permisos: [
      "identidad.administrar",
      "identidad.invitar",
      "identidad.ver_integrantes",
      "empleo.publicar",
    ].map((codigo) => ({ codigo, locales: null })),
    rolesQueDa: [{ codigo: "encargado", clave: "identidad.roles.encargado", alcance: "local" }],
    segundoPaso: { situacion: "activo", vigente },
  };
  await page.route("**/api/cuenta", (r) =>
    r.fulfill({
      json: {
        id: CUENTA,
        nombre: "Rosa Quispe",
        correo: "rosa@ejemplo.pe",
        negocioActivo: NEGOCIO.id,
        partesDelEquipo: [],
      },
    }),
  );
  await page.route("**/api/negocio", (r) => r.fulfill({ json: NEGOCIO }));
  await page.route("**/api/negocio/permisos", (r) => r.fulfill({ json: permisos }));
  await page.route("**/api/negocio/integrantes?*", (r) => r.fulfill({ json: EQUIPO }));
  await page.goto("/negocio/equipo");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    texto("talento.integrantes.titulo"),
  );
}

test("RF-TAL-18, EX-08: el panel de una persona dice quién es y agrupa su rol y su acceso", async ({
  page,
}) => {
  await abrirSuEquipo(page);
  await page.getByRole("button", { name: "Luis Ramos" }).click();
  const panel = page.getByRole("dialog", { name: "Luis Ramos" });
  await expect(panel).toContainText("LR");
  await expect(panel).toContainText("luis@ejemplo.pe");
  await expect(panel).toContainText(texto("talento.integrantes.situacion.activa"));
  const rol = panel.getByRole("region", { name: texto("talento.integrantes.cambiar_rol") });
  await expect(
    rol.getByRole("button", { name: texto("talento.integrantes.guardar_rol") }),
  ).toBeVisible();
  const acceso = panel.getByRole("region", { name: texto("talento.integrantes.su_acceso") });
  for (const boton of ["suspender", "dar_de_baja"])
    await expect(
      acceso.getByRole("button", { name: texto(`talento.integrantes.${boton}`) }),
    ).toBeVisible();
  await expect(panel.locator(".bg-primary")).toHaveCount(0);
  await revisar(page, "una persona del equipo");
});

test("RF-TAL-18: a quien está suspendida se le devuelve el acceso, y usted no se cambia a sí", async ({
  page,
}) => {
  await abrirSuEquipo(page);
  await page.getByRole("button", { name: "Ana Torres" }).click();
  const deAna = page.getByRole("dialog", { name: "Ana Torres" });
  const acceso = deAna.getByRole("region", { name: texto("talento.integrantes.su_acceso") });
  await expect(
    acceso.getByRole("button", { name: texto("talento.integrantes.reactivar") }),
  ).toBeVisible();
  await expect(
    acceso.getByRole("button", { name: texto("talento.integrantes.suspender") }),
  ).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: /Rosa Quispe/ }).click();
  const suyo = page.getByRole("dialog", { name: "Rosa Quispe" });
  await expect(suyo.getByRole("note")).toHaveText(
    texto("talento.integrantes.no_se_cambia_usted_principal"),
  );
  await expect(suyo.getByRole("region")).toHaveCount(0);
});

for (const [abre, envia] of [
  ["invitar", "crear_invitacion"],
  ["sumar_local", "guardar_local"],
] as const)
  test(`RF-TAL-18, EX-10: el panel de «${abre}» lleva su botón al pie, a la vista y sin ámbar`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 480 });
    await abrirSuEquipo(page);
    await page.getByRole("button", { name: texto(`talento.integrantes.${abre}`) }).click();
    const panel = page.getByRole("dialog", { name: texto(`talento.integrantes.${abre}`) });
    const boton = panel.getByRole("button", { name: texto(`talento.integrantes.${envia}`) });
    await expect(boton).toBeInViewport({ ratio: 1 });
    await expect(panel.locator(".bg-primary")).toHaveCount(0);
    await boton.click();
    await expect(panel.locator('[aria-invalid="true"]').first()).toBeVisible();
    await revisar(page, `el panel de ${abre}`);
    // Cerrar y abrir otra vez empieza de cero (EX-04).
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: texto(`talento.integrantes.${abre}`) }).click();
    await expect(panel.locator('[aria-invalid="true"]')).toHaveCount(0);
  });

test("RF-TAL-18: sin el código de la sesión, invitar lo pide primero y no ofrece crear la invitación", async ({
  page,
}) => {
  await abrirSuEquipo(page, false);
  await page.getByRole("button", { name: texto("talento.integrantes.invitar") }).click();
  const panel = page.getByRole("dialog", { name: texto("talento.integrantes.invitar") });
  await expect(
    panel.getByRole("button", { name: texto("talento.integrantes.seguir") }),
  ).toBeVisible();
  await expect(
    panel.getByRole("button", { name: texto("talento.integrantes.crear_invitacion") }),
  ).toHaveCount(0);
  await expect(panel.locator(".bg-primary")).toHaveCount(0);
});

/** Abre la pregunta de dar de baja a Luis Ramos, desde su panel. */
async function preguntarLaBaja(page: Page) {
  await abrirSuEquipo(page);
  await page.getByRole("button", { name: "Luis Ramos" }).click();
  const panel = page.getByRole("dialog", { name: "Luis Ramos" });
  const baja = panel.getByRole("button", { name: texto("talento.integrantes.dar_de_baja") });
  const pregunta = page.getByRole("dialog", {
    name: texto("talento.integrantes.baja_titulo", { nombre: "Luis Ramos" }),
  });
  return { panel, baja, pregunta };
}

test("RF-TAL-18, EX-11: Escape en la pregunta de la baja la cierra a ella, no al panel", async ({
  page,
}) => {
  const { panel, baja, pregunta } = await preguntarLaBaja(page);
  await baja.click();
  await page.keyboard.press("Escape");
  await expect(pregunta).toHaveCount(0);
  await expect(panel).toBeVisible();
  await expect(baja).toBeFocused();
});

test("RF-TAL-18, EX-04: la pregunta de la baja no se abre con el error de otra acción", async ({
  page,
}) => {
  await page.route("**/api/negocio/integrantes/*/suspender", (r) =>
    r.fulfill({ status: 500, body: "" }),
  );
  const { panel, baja, pregunta } = await preguntarLaBaja(page);
  await panel.getByRole("button", { name: texto("talento.integrantes.suspender") }).click();
  await expect(panel.getByRole("alert")).toBeInViewport({ ratio: 1 });
  await baja.click();
  await expect(pregunta).toBeVisible();
  await expect(pregunta.getByRole("alert")).toHaveCount(0);
});

test("RF-TAL-18, EX-04: el error al invitar se ve entero en una pantalla baja", async ({
  page,
}) => {
  await page.route("**/api/negocio/invitaciones", (r) => r.fulfill({ status: 500, body: "" }));
  await page.setViewportSize({ width: 375, height: 480 });
  await abrirSuEquipo(page);
  await page.getByRole("button", { name: texto("talento.integrantes.invitar") }).click();
  const panel = page.getByRole("dialog");
  await panel.getByLabel(texto("talento.integrantes.correo")).fill("nuevo@ejemplo.pe");
  const enviar = panel.getByRole("button", { name: texto("talento.integrantes.crear_invitacion") });
  await enviar.click();
  const aviso = panel.getByRole("alert");
  await expect(aviso).toBeVisible();
  const [a, b] = [await aviso.boundingBox(), await enviar.boundingBox()];
  expect((a?.y ?? 0) + (a?.height ?? 0)).toBeLessThanOrEqual(b?.y ?? 0);
});

test("RF-TAL-18, EX-11: mientras crea la invitación el panel no se cierra, y al final el foco queda en ella", async ({
  page,
}) => {
  let soltar = () => {};
  const espera = new Promise<void>((listo) => {
    soltar = listo;
  });
  await page.route("**/api/negocio/invitaciones", async (r) => {
    await espera;
    await r.fulfill({
      json: { id: id(), enlace: "https://ejemplo.pe/i#uno", venceEn: new Date().toISOString() },
    });
  });
  await abrirSuEquipo(page);
  await page.getByRole("button", { name: texto("talento.integrantes.invitar") }).click();
  const panel = page.getByRole("dialog");
  await panel.getByLabel(texto("talento.integrantes.correo")).fill("nuevo@ejemplo.pe");
  await panel.getByRole("button", { name: texto("talento.integrantes.crear_invitacion") }).click();
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await expect(panel).toBeVisible();
  soltar();
  await expect(panel.getByText("https://ejemplo.pe/i#uno")).toBeVisible();
  await expect(panel.getByRole("status").first()).toBeFocused();
});

test("RF-TAL-27, EX-04: con la versión de antes abierta en Safari, Su equipo y Mis avisos se recargan solos una vez y se abren", async ({
  page,
}) => {
  await page.route(
    (u) => u.pathname === "/api/talento/avisos",
    (r) =>
      r.fulfill({
        json: {
          avisos: [],
          grupo: "todos",
          cuentas: { abiertos: 0, porVencer: 0, cerrados: 0, todos: 0 },
          siguiente: null,
        },
      }),
  );
  await abrirSuEquipo(page);
  let cargas = 0;
  page.on("load", () => {
    cargas += 1;
  });
  for (const [archivo, desde, clave] of [
    ["lista-de-mis-avisos", "/negocio/equipo", "talento.avisos.titulo"],
    ["integrantes", "/avisos", "talento.integrantes.titulo"],
  ] as const) {
    await page.goto(desde);
    // Su equipo va en el menú de la cuenta (R52).
    if (archivo === "integrantes")
      await page.getByRole("button", { name: texto("talento.menu.cuenta"), exact: true }).click();
    const pestana = page
      .getByRole("link", { name: texto(clave), exact: true })
      .filter({ visible: true });
    await expect(pestana).toBeVisible();
    // Por un archivo que ya no existe llega la página de entrada, y Safari lo dice con este error, que lo nombra.
    await page.route(
      `**/assets/${archivo}-*.js`,
      (r) =>
        r.fulfill({
          contentType: "text/javascript",
          body: `throw new TypeError("'text/html' is not a valid JavaScript MIME type for module script '${archivo}'.")`,
        }),
      { times: 1 },
    );
    cargas = 0;
    await pestana.click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(texto(clave));
    expect(cargas, archivo).toBe(1);
  }
});

// RF-TAL-04 de punta a punta, en Chromium a 375 px: el RUC de un negocio con un
// aviso a la vista deja de figurar activo y habido, y el aviso se pausa. La
// dueña lo abre y toca «Publicar otra vez». Mientras el RUC siga igual, o si la
// consulta no responde, la pantalla le dice qué hacer y el aviso sigue pausado.
// Con el RUC al día, el mismo botón lo vuelve a poner a la vista. Una pestaña
// vieja, que todavía lo muestra pausado, toca después y no lo renueva. Una cosa
// a la vez: mientras publica o cierra, y hasta que la página muestra lo nuevo,
// ningún botón manda otro pedido. La página del aviso pausado, con su error, sin
// faltas de axe en claro y en oscuro.
//
// Lo que no es de la pantalla se prepara por las rutas del servidor, como en
// postular.e2e.ts: el aviso, su aprobación por el equipo y lo que responde la
// consulta falsa del RUC (/__prueba/ruc y /__prueba/ruc-caida). Usa un RUC de
// prueba que ninguna otra prueba usa, y lo deja activo y habido al terminar.
import AxeBuilder from "@axe-core/playwright";
import { codigoDelPaso, deBase32, pasoDe } from "@coddvisor/identidad/servidor";
import { rucDePrueba } from "@coddvisor/pais-pe";
import { texto } from "@coddvisor/textos";
import { type Browser, expect, type Page, test } from "@playwright/test";
import { aLaMano, retenerLaLectura } from "./mientras-carga.ts";
import { ORIGEN, PERSONAS } from "./personas.ts";

interface Perfil {
  readonly sub: string;
  readonly email: string;
  readonly email_verified: boolean;
  readonly name: string;
}
type Persona = (typeof PERSONAS)[keyof typeof PERSONAS];

const perfilDe = (p: Persona): Perfil => ({
  sub: `sub-${crypto.randomUUID()}`,
  email: p.correo,
  email_verified: true,
  name: p.nombre,
});

// Un RUC, un negocio (R10): este negocio con su propio RUC de prueba.
const RUC = rucDePrueba();

async function alServidor(ruta: string, cuerpo: unknown): Promise<unknown> {
  const r = await fetch(`${ORIGEN}${ruta}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(cuerpo),
  });
  return r.json();
}

/** Entra con el Google falso: vuelve al servidor con un código de un solo uso. */
async function entrarComo(page: Page, perfil: Perfil) {
  await page.unroute("https://accounts.google.com/**");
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

/** axe sin faltas, en claro y en oscuro. */
async function sinFaltas(page: Page, nombre: string) {
  for (const modo of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: modo });
    await page.waitForFunction(() =>
      document.getAnimations().every((a) => a.playState !== "running"),
    );
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
      .analyze();
    expect(
      violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`),
      `${nombre}, ${modo}`,
    ).toEqual([]);
  }
  await page.emulateMedia({ colorScheme: "light" });
}

/** Guarda un aviso de un local del negocio y lo manda a publicar: devuelve su id y la respuesta. */
async function publicarUnAviso(page: Page, puesto: string) {
  const negocio = await api<{ locales: { id: string }[] }>(page, "/api/negocio");
  const id = crypto.randomUUID();
  const guardado = await api(page, "/api/talento/avisos", "POST", {
    id,
    opId: crypto.randomUUID(),
    establecimientoId: negocio.datos.locales[0]?.id,
    oficio: "cocina",
    puesto,
    tareas: "Atender la caja y ordenar la tienda.",
    pideExperiencia: false,
    opciones: [
      { sueldo: "1300.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
    ],
  });
  expect(guardado.estado, JSON.stringify(guardado.datos)).toBe(201);
  const publicado = await api<{ situacion: string }>(
    page,
    `/api/talento/avisos/${id}/publicar`,
    "POST",
    { opId: crypto.randomUUID() },
  );
  return { id, publicado };
}

/** El primer aviso del negocio entra en revisión: una persona del equipo, en su propio navegador, lo aprueba. */
async function aprobarLaCola(browser: Browser) {
  const contexto = await browser.newContext({
    baseURL: ORIGEN,
    locale: "es-PE",
    timezoneId: "America/Lima",
    viewport: { width: 375, height: 812 },
  });
  const equipo = await contexto.newPage();
  const perfil = perfilDe(PERSONAS.equipoPausado);
  await entrarComo(equipo, perfil);
  await alServidor("/__prueba/equipo", { correo: perfil.email });
  const app = await api<{ direccion: string }>(equipo, "/api/equipo/segundo-paso/app", "POST");
  expect(app.estado).toBe(201);
  const secreto = deBase32(new URL(app.datos.direccion).searchParams.get("secret") ?? "");
  const paso = await api(equipo, "/api/equipo/segundo-paso", "POST", {
    codigo: codigoDelPaso(secreto, pasoDe(Date.now())),
  });
  expect(paso.estado).toBe(204);
  const cola = await api<{ casos: { id: string }[] }>(equipo, "/api/equipo/talento/revisiones");
  for (const caso of cola.datos.casos) {
    const r = await api(equipo, `/api/equipo/talento/revisiones/${caso.id}/resolver`, "POST", {
      decision: "aprobar",
    });
    expect(r.estado).toBe(200);
  }
  await contexto.close();
}

test.afterAll(async () => {
  await alServidor("/__prueba/ruc-caida", { caida: false });
  await alServidor("/__prueba/ruc", { ruc: RUC, situacion: "activo_y_habido" });
});

test("RF-TAL-04: la dueña vuelve a publicar su aviso pausado cuando su RUC vuelve a estar activo y habido", async ({
  browser,
  page,
}) => {
  test.setTimeout(120_000);
  await entrarComo(page, perfilDe(PERSONAS.duenaPausado));
  await page.getByRole("link", { name: texto("talento.cuenta.abrir_negocio") }).click();
  await page.getByLabel(texto("talento.abrir.ruc")).fill(RUC);
  await page.getByLabel(texto("talento.abrir.razon_social")).fill("Bodega Pausada S.A.C.");
  await page.getByLabel(texto("talento.abrir.direccion")).fill("Calle de Prueba 123");
  await page.getByLabel(texto("talento.abrir.distrito")).fill("San Juan de Lurigancho");
  await page.getByRole("button", { name: texto("talento.abrir.enviar") }).click();
  await expect(
    page.getByRole("region", { name: texto("talento.cuenta.su_negocio") }),
  ).toBeVisible();

  // 1. El primer aviso pasa por el equipo y queda a la vista.
  const { id, publicado } = await publicarUnAviso(page, "Cajera de bodega");
  expect(publicado.datos.situacion).toBe("en_revision");
  await aprobarLaCola(browser);
  const aprobado = await api<{ situacion: string }>(page, `/api/talento/avisos/${id}`);
  expect(aprobado.datos.situacion).toBe("publicado");

  // 2. El RUC deja de figurar habido: al publicar otro aviso se anota, y el primero se pausa.
  await alServidor("/__prueba/ruc", { ruc: RUC, situacion: "no_habido" });
  const otro = await publicarUnAviso(page, "Ayudante de bodega");
  expect(otro.publicado.estado).toBe(422);
  const pausado = await api<{ situacion: string }>(page, `/api/talento/avisos/${id}`);
  expect(pausado.datos.situacion).toBe("pausado");

  // 3. La dueña abre el aviso pausado: lo dice y ofrece publicarlo otra vez.
  await page.goto(`/avisos/${id}`);
  await expect(page.getByText(texto("talento.avisos.pausado_texto"))).toBeVisible();
  const otraVez = page.getByRole("button", { name: texto("talento.editor.publicar_otra_vez") });
  await expect(otraVez).toBeVisible();

  // 4. Con el RUC todavía no habido, la pantalla dice qué hacer y el aviso sigue pausado.
  await otraVez.click();
  await expect(page.getByText(texto("talento.errores.ruc_no_habilitado"))).toBeVisible();
  await expect(otraVez).toBeEnabled();
  await sinFaltas(page, "aviso pausado con el RUC no habido");
  expect(
    (await api<{ situacion: string }>(page, `/api/talento/avisos/${id}`)).datos.situacion,
  ).toBe("pausado");

  // 5. Si la consulta del RUC no responde, tampoco se publica, y se dice que lo intente después.
  await alServidor("/__prueba/ruc", { ruc: RUC, situacion: "activo_y_habido" });
  await alServidor("/__prueba/ruc-caida", { caida: true });
  await otraVez.click();
  await expect(page.getByText(texto("talento.errores.consulta_ruc_caida"))).toBeVisible();
  expect(
    (await api<{ situacion: string }>(page, `/api/talento/avisos/${id}`)).datos.situacion,
  ).toBe("pausado");

  // Desde aquí se anota cada pedido que cambia el aviso, en el momento en que sale.
  const escrituras: string[] = [];
  page.on("request", (pedido) => {
    if (pedido.method() !== "GET" && pedido.url().includes("/api/talento/avisos/"))
      escrituras.push(new URL(pedido.url()).pathname);
  });
  const ruta = `/api/talento/avisos/${id}`;
  const cerrar = page.getByRole("button", { name: texto("talento.editor.cerrar") });

  // 6. Una cosa a la vez: mientras cierra, «Publicar otra vez» espera. Si el cierre
  //    no llega por falta de señal, el aviso sigue pausado y la pantalla lo dice.
  let soltarCierre = () => {};
  const cierre = new Promise<void>((listo) => {
    soltarCierre = listo;
  });
  await page.route(`**${ruta}/cerrar`, async (pedido) => {
    await cierre;
    await pedido.abort("internetdisconnected");
  });
  await cerrar.click();
  await expect(cerrar).toHaveAttribute("aria-busy", "true");
  await expect(otraVez).toBeDisabled();
  await expect(otraVez).not.toHaveAttribute("aria-busy");
  await otraVez.click({ force: true });
  soltarCierre();
  await expect(page.getByText(texto("identidad.errores.sin_red"))).toBeVisible();
  await page.unroute(`**${ruta}/cerrar`);
  expect(escrituras).toEqual([`${ruta}/cerrar`]);
  expect((await api<{ situacion: string }>(page, ruta)).datos.situacion).toBe("pausado");

  // Otra pestaña con el aviso abierto, todavía pausado: la usa en el paso 8.
  const vieja = await page.context().newPage();
  await vieja.goto(`/avisos/${id}`);
  const otraVezVieja = vieja.getByRole("button", {
    name: texto("talento.editor.publicar_otra_vez"),
  });
  await expect(otraVezVieja).toBeVisible();

  // 7. Con el RUC al día y la consulta de vuelta, el mismo botón lo pone a la vista.
  //    Mientras publica, «Cerrar» espera sin decir que está cerrando.
  await alServidor("/__prueba/ruc-caida", { caida: false });
  let soltarPublicar = () => {};
  const publicar = new Promise<void>((listo) => {
    soltarPublicar = listo;
  });
  await page.route(`**${ruta}/publicar`, async (pedido) => {
    await publicar;
    await pedido.continue();
  });
  await otraVez.click();
  await expect(
    page.getByRole("button", { name: texto("talento.editor.publicando") }),
  ).toBeVisible();
  await expect(cerrar).toBeDisabled();
  await expect(cerrar).not.toHaveAttribute("aria-busy");
  await cerrar.click({ force: true });
  //    Publicado, la página vuelve a leer el aviso y pasa a «Mis avisos». Mientras
  //    tanto, los dos botones siguen esperando: ninguno se puede tocar otra vez.
  const aviso = new RegExp(`${ruta}$`);
  const relecturaAlPublicar = await retenerLaLectura(page, aviso);
  soltarPublicar();
  await relecturaAlPublicar.llego;
  expect(
    await aLaMano(page, ["talento.editor.publicar_otra_vez", "talento.editor.cerrar"]),
  ).toEqual([0, 0]);
  relecturaAlPublicar.soltar();
  await expect(page).toHaveURL(/\/avisos$/);
  expect(escrituras).toEqual([`${ruta}/cerrar`, `${ruta}/publicar`]);
  expect((await api<{ situacion: string }>(page, ruta)).datos.situacion).toBe("publicado");
  const ficha = await api(page, `/api/talento/publico/avisos/${id}`);
  expect(ficha.estado).toBe(200);

  // 8. En la otra pestaña el aviso sigue pausado. Tocar ahí no lo renueva: no
  //    alarga su vencimiento ni gasta otra publicación. Lleva a «Mis avisos».
  const vence = async () => (await api<{ venceEn: string | null }>(page, ruta)).datos.venceEn;
  const venceAntes = await vence();
  await otraVezVieja.click();
  await expect(vieja).toHaveURL(/\/avisos$/);
  expect(await vence()).toBe(venceAntes);
  await vieja.close();

  // 9. A la vista, la dueña lo cierra. Mientras la página vuelve a leer el aviso,
  //    «Cerrar» sigue cerrando: no se toca dos veces. Cerrado, se puede cambiar.
  await page.goto(`/avisos/${id}`);
  await expect(cerrar).toBeEnabled();
  const relecturaAlCerrar = await retenerLaLectura(page, aviso);
  await cerrar.click();
  await relecturaAlCerrar.llego;
  expect(await aLaMano(page, ["talento.editor.cerrar"])).toEqual([0]);
  relecturaAlCerrar.soltar();
  await expect(page.getByRole("button", { name: texto("talento.editor.publicar") })).toBeVisible();
  expect(escrituras).toEqual([`${ruta}/cerrar`, `${ruta}/publicar`, `${ruta}/cerrar`]);
  expect((await api<{ situacion: string }>(page, ruta)).datos.situacion).toBe("cerrado");
});

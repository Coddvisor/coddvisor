// Mi cuenta acomodada como la maqueta aprobada (EX-08, EX-18): en la computadora cada botón mide lo suyo
// y empieza donde empieza el texto de su tarjeta; los dos accesos de quien busca trabajo van en una fila.
// En el teléfono van a todo el ancho, uno debajo de otro.
import { rucDePrueba } from "@coddvisor/pais-pe";
import { texto } from "@coddvisor/textos/pruebas";
import { expect, type Locator, test } from "@playwright/test";
import { api, entrarComo, PERFIL, perfilDe } from "./escenario.ts";
import { PERSONAS } from "./personas.ts";
import { revisarConAxe, revisarReglasVisuales } from "./revisar.ts";

async function cajaDe(l: Locator) {
  const caja = await l.boundingBox();
  if (!caja) throw new Error("no está a la vista");
  return caja;
}

test("RF-TAL-19, EX-08, EX-18: en Mi cuenta los botones y los accesos van alineados, en el teléfono y en la computadora, sin faltas de axe", async ({
  page,
}) => {
  const perfil = perfilDe(PERSONAS.cuentaOrdenada);
  await entrarComo(page, perfil);

  const tarjeta = (clave: Parameters<typeof texto>[0]) =>
    page.getByRole("region", { name: texto(clave) });
  const entra = tarjeta("talento.cuenta.como_entra");
  await expect(entra).toContainText(perfil.name);
  await expect(entra).toContainText(perfil.email);

  const trabajo = tarjeta("talento.cuenta.busca_trabajo");
  const registrar = page.getByRole("link", { name: texto("talento.cuenta.abrir_negocio") });
  const miPerfil = trabajo.getByRole("link", { name: texto("talento.cuenta.mi_perfil") });
  const postulaciones = trabajo.getByRole("link", {
    name: texto("talento.cuenta.mis_postulaciones"),
  });
  const olvidar = page.getByRole("button", { name: texto("talento.olvidarme.boton") });
  const salir = page.getByRole("button", { name: texto("talento.cuenta.salir") });
  const titulo = trabajo.getByRole("heading", { level: 2 });

  await page.setViewportSize({ width: 1280, height: 800 });
  // Una columna angosta, como la maqueta: el texto no cruza la pantalla.
  expect((await cajaDe(trabajo)).width).toBeLessThanOrEqual(520);
  const izquierda = (await cajaDe(titulo)).x;
  for (const boton of [registrar, miPerfil, olvidar]) {
    const caja = await cajaDe(boton);
    expect(caja.x).toBeCloseTo(izquierda, 0);
    expect(caja.width).toBeLessThan((await cajaDe(titulo)).width * 0.75);
  }
  const uno = await cajaDe(miPerfil);
  const dos = await cajaDe(postulaciones);
  expect(dos.y).toBeCloseTo(uno.y, 0);
  expect(dos.x).toBeGreaterThan(uno.x + uno.width);
  // «Salir» no va en una tarjeta: empieza donde empiezan ellas.
  expect((await cajaDe(salir)).x).toBeCloseTo((await cajaDe(trabajo)).x, 0);

  await page.setViewportSize({ width: 375, height: 812 });
  const ancho = (await cajaDe(titulo)).width;
  for (const boton of [registrar, miPerfil, postulaciones, olvidar])
    expect((await cajaDe(boton)).width).toBeCloseTo(ancho, 0);
  expect((await cajaDe(postulaciones)).y).toBeGreaterThan((await cajaDe(miPerfil)).y);

  await expect(entra).toContainText(texto("talento.cuenta.con_google"));
  await revisarReglasVisuales(page, "Mi cuenta");
  await revisarConAxe(page, "Mi cuenta");
});

// Olvidar llegó y se perdió la respuesta; después guardó un perfil nuevo y lo confirmó otra vez. La web
// reusa el número del pedido, y con ese número la base no borra lo nuevo: «Olvidamos sus datos» tiene que
// ser verdad.
test("RF-TAL-16: si se perdió la respuesta de olvidar, confirmarlo otra vez borra lo que guardó después", async ({
  page,
}) => {
  await entrarComo(page, perfilDe(PERSONAS.duenaQueSeOlvida));
  const abierto = await api(page, "/api/negocios", "POST", {
    opId: crypto.randomUUID(),
    nombre: "Negocio de quien se olvida",
    empresa: { identificadorTributario: rucDePrueba(), paisCodigo: "PE" },
    local: {
      nombre: "Local principal",
      direccion: "Calle de Prueba 123",
      distrito: "Comas",
      zonaHoraria: "America/Lima",
    },
  });
  expect(abierto.estado, JSON.stringify(abierto.datos)).toBe(201);
  const guardarPerfil = async () => {
    const r = await api(page, "/api/talento/perfil", "PUT", {
      opId: crypto.randomUUID(),
      version: null,
      nombre: PERSONAS.duenaQueSeOlvida.nombre,
      fechaNacimiento: null,
      distrito: null,
      celular: PERFIL.celular,
      presentacion: null,
      oficios: [],
      experiencia: null,
    });
    expect(r.estado, JSON.stringify(r.datos)).toBe(200);
  };
  const miPerfil = async () =>
    (await api<{ perfil: { celular: string | null } | null }>(page, "/api/talento/perfil")).datos
      .perfil;
  const pregunta = page.getByRole("dialog", { name: texto("talento.olvidarme.confirmar_titulo") });
  const confirmar = async () => {
    await page.getByRole("button", { name: texto("talento.olvidarme.boton") }).click();
    await pregunta.getByRole("button", { name: texto("talento.olvidarme.si") }).click();
  };

  await guardarPerfil();
  await page.route("**/api/talento/olvidarme", async (ruta) => {
    await ruta.fetch();
    await ruta.abort();
  });
  await confirmar();
  await expect(pregunta.getByRole("alert")).toBeVisible();
  await page.unroute("**/api/talento/olvidarme");
  expect(await miPerfil(), "control: el pedido sí llegó").toBeNull();
  await pregunta
    .getByRole("button", { name: texto("talento.mis_postulaciones.volver_sin_cambios") })
    .click();

  await guardarPerfil();
  await confirmar();
  await expect(page.getByText(texto("talento.olvidarme.hecho"))).toBeVisible();
  expect(await miPerfil()).toBeNull();
});

// Computadora compartida: la pregunta quedó abierta en una pestaña y en otra entró otra persona.
test("RF-TAL-16, RNF-SEG-01: si en otra pestaña entró otra persona, «Olvidar mis datos» no la olvida a ella", async ({
  page,
}) => {
  await entrarComo(page, perfilDe(PERSONAS.quienConfirmaOlvidar));
  await page.getByRole("button", { name: texto("talento.olvidarme.boton") }).click();
  const pregunta = page.getByRole("dialog", { name: texto("talento.olvidarme.confirmar_titulo") });
  await expect(pregunta).toBeVisible();

  const otra = await page.context().newPage();
  await entrarComo(otra, perfilDe(PERSONAS.quienEntroDespues));
  const guardado = await api(otra, "/api/talento/perfil", "PUT", {
    opId: crypto.randomUUID(),
    version: null,
    nombre: PERSONAS.quienEntroDespues.nombre,
    fechaNacimiento: null,
    distrito: null,
    celular: PERFIL.celular,
    presentacion: null,
    oficios: [],
    experiencia: null,
  });
  expect(guardado.estado, JSON.stringify(guardado.datos)).toBe(200);

  await pregunta.getByRole("button", { name: texto("talento.olvidarme.si") }).click();
  await expect(pregunta.getByRole("alert")).toHaveText(texto("identidad.errores.otra_persona"));
  const suyo = await api<{ perfil: { celular: string | null } | null }>(
    otra,
    "/api/talento/perfil",
  );
  expect(suyo.datos.perfil?.celular).toBe(PERFIL.celular);
});

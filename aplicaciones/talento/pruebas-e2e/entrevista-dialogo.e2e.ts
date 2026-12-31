// La entrevista y la conversación del negocio con el armado de la maqueta (R12, T73 y T74): invitar en un
// diálogo con el nombre de la persona, el foco donde sigue lo que se hacía, y el chat solo desde «Me
// interesa» (RF-TAL-11, RF-TAL-13, RF-TAL-14, EX-08). El servidor va simulado: el recorrido de verdad, con
// la persona del otro lado, lo prueba entrevista.e2e.ts.
import type { EntrevistaDelNegocio, Seguimiento } from "@coddvisor/empleo/contratos";
import { texto } from "@coddvisor/textos/negocio";
import { expect, type Page, test } from "@playwright/test";
import { revisar } from "./revisar.ts";

const id = () => crypto.randomUUID();
const AVISO = id();
const POSTULACION = id();
const NEGOCIO = id();
const CUENTA = id();
const HOY = new Date().toISOString();
const NOMBRE = "Carlos Mendoza";

const entrevista = (situacion: EntrevistaDelNegocio["situacion"]): EntrevistaDelNegocio => ({
  id: id(),
  situacion,
  modalidad: "por_llamada",
  iniciaEn: new Date(Date.now() + 2 * 86_400_000).toISOString(),
  zonaHoraria: "America/Lima",
  version: 1,
  propuestaEn: HOY,
  aceptadaEn: situacion === "aceptada" ? HOY : null,
  direccionPorRevisar: false,
});

interface Simulado {
  situacion: Seguimiento["situacion"];
  entrevista: EntrevistaDelNegocio | null;
  /** Lo que responde proponer: 201, o un fallo. */
  proponer: number;
  propuestas: unknown[];
}

async function abrirLaFicha(page: Page, inicio: Partial<Simulado> = {}) {
  const s: Simulado = {
    situacion: "me_interesa",
    entrevista: null,
    proponer: 201,
    propuestas: [],
    ...inicio,
  };
  const opcion = id();
  const json = (ruta: string | RegExp, cuerpo: () => unknown) =>
    page.route(ruta, (r) => r.fulfill({ json: cuerpo() }));
  await json("**/api/cuenta", () => ({
    id: CUENTA,
    nombre: "Rosa Quispe",
    correo: "rosa@ejemplo.pe",
    negocioActivo: NEGOCIO,
    partesDelEquipo: [],
  }));
  await json("**/api/negocio/permisos", () => ({
    membresiaId: NEGOCIO,
    principal: true,
    permisos: ["empleo.publicar", "empleo.revisar"].map((codigo) => ({ codigo, locales: null })),
    rolesQueDa: [],
    segundoPaso: { situacion: "activo", vigente: true },
  }));
  await json(`**/api/talento/avisos/${AVISO}`, () => ({
    id: AVISO,
    establecimientoId: id(),
    oficio: "cocina",
    puesto: "Ayudante de cocina",
    tareas: "Ayudar.",
    pideExperiencia: false,
    situacion: "publicado",
    version: 1,
    motivoDelEquipo: null,
    publicadoEn: HOY,
    venceEn: HOY,
    opciones: [
      {
        id: opcion,
        sueldo: "1300.00",
        moneda: "PEN",
        unidad: "mes",
        horasPorSemana: 48,
        diasPorSemana: 6,
        personas: 1,
      },
    ],
    direccion: null,
  }));
  await json(new RegExp(`/api/talento/negocio/avisos/${AVISO}/postulaciones`), () => ({
    postulaciones: [
      {
        id: POSTULACION,
        opcionId: opcion,
        situacion: s.situacion,
        motivo: null,
        enviadaEn: HOY,
        vistaPrimeraEn: HOY,
        respondidaEn: null,
        version: 1,
        entrevistaSituacion: s.entrevista?.situacion ?? null,
        entrevistaEn: s.entrevista?.iniciaEn ?? null,
      },
    ],
    siguiente: null,
  }));
  const deElla = `**/api/talento/negocio/postulaciones/${POSTULACION}`;
  await json(`${deElla}/leer`, () => ({
    id: POSTULACION,
    avisoId: AVISO,
    opcionId: opcion,
    situacion: s.situacion,
    motivo: null,
    copia: {
      nombre: NOMBRE,
      distrito: "Los Olivos",
      oficios: ["cocina"],
      experiencia: "Dos años en cocina.",
      presentacion: null,
    },
    cumpleLaEdad: true,
    enviadaEn: HOY,
    respondidaEn: null,
    version: 1,
    pasos: [{ toque: "esta_vez_no", requiereMotivo: true }],
    motivos: [{ codigo: "otra_persona", clave: "talento.motivos.otra_persona" }],
  }));
  await json(`${deElla}/seguimiento`, () => ({
    id: POSTULACION,
    situacion: s.situacion,
    motivo: null,
    version: 1,
    primeraEntrevista: false,
    enLocal: { permitido: true, motivo: null },
    entrevista: s.entrevista,
    eventos: [],
  }));
  await json(`${deElla}/mensajes`, () => ({
    mensajes: [
      { id: id(), quien: "negocio", texto: "¿Podría venir esta semana?", escritoEn: HOY },
      { id: id(), quien: "persona", texto: "Claro que sí.", escritoEn: HOY },
    ],
    siguiente: null,
  }));
  await page.route(`${deElla}/entrevistas`, (r) => {
    s.propuestas.push(r.request().postDataJSON());
    if (s.proponer !== 201) return r.fulfill({ status: s.proponer, body: "" });
    s.entrevista = entrevista("propuesta");
    return r.fulfill({ status: 201, json: { id: s.entrevista.id, version: 1 } });
  });
  await page.route("**/api/talento/negocio/entrevistas/*/cancelar", (r) => {
    s.entrevista = null;
    return r.fulfill({ json: { version: 2 } });
  });
  await page.goto(`/avisos/${AVISO}/postulaciones/${POSTULACION}`);
  await expect(page.getByRole("heading", { level: 2, name: NOMBRE }).first()).toBeVisible();
  return s;
}

const botonDeInvitar = (page: Page) =>
  page.getByRole("button", { name: texto("talento.entrevista_negocio.invitar"), exact: true });
const elDialogo = (page: Page) =>
  page.getByRole("dialog", {
    name: texto("talento.entrevista_negocio.invitar_a", { nombre: NOMBRE }),
  });
const laEntrevista = (page: Page) =>
  page.getByRole("region", { name: texto("talento.entrevista_negocio.titulo") });

async function llenar(page: Page) {
  const manana = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
  await page.getByLabel(texto("talento.entrevista_negocio.fecha")).fill(manana);
  await page.getByLabel(texto("talento.entrevista_negocio.hora")).fill("10:30");
}

for (const ancho of [375, 1280])
  test(`RF-TAL-14, EX-08: a ${ancho} px invitar se abre en un diálogo con el nombre, y al enviar el foco va a la entrevista`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: ancho, height: 812 });
    const s = await abrirLaFicha(page);
    await botonDeInvitar(page).click();
    const dialogo = elDialogo(page);
    await expect(dialogo.getByRole("heading", { level: 2 })).toBeFocused();
    const enviar = dialogo.getByRole("button", {
      name: texto("talento.entrevista_negocio.enviar"),
    });
    await expect(enviar).toBeInViewport({ ratio: 1 });
    await expect(dialogo.locator(".bg-primary")).toHaveCount(0);
    await revisar(page, `invitar a entrevista, a ${ancho}`);
    await llenar(page);
    await enviar.click();
    await expect(dialogo).toHaveCount(0);
    expect(s.propuestas).toHaveLength(1);
    await expect(
      laEntrevista(page).getByText(texto("talento.entrevista_negocio.propuesta")),
    ).toBeVisible();
    await expect(laEntrevista(page).getByRole("heading")).toBeFocused();
  });

test("RF-TAL-14, EX-11: Escape cierra solo el diálogo, no manda nada y al abrir otra vez empieza de cero", async ({
  page,
}) => {
  const s = await abrirLaFicha(page);
  await botonDeInvitar(page).click();
  const dialogo = elDialogo(page);
  await dialogo.getByLabel(texto("talento.entrevista_negocio.fecha")).fill("");
  await dialogo.getByRole("button", { name: texto("talento.entrevista_negocio.enviar") }).click();
  await expect(dialogo.getByText(texto("talento.entrevista_negocio.falta_fecha"))).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialogo).toHaveCount(0);
  // La ficha, que en el teléfono es un panel, sigue abierta.
  await expect(botonDeInvitar(page)).toBeFocused();
  await botonDeInvitar(page).click();
  await expect(dialogo.getByText(texto("talento.entrevista_negocio.falta_fecha"))).toHaveCount(0);
  expect(s.propuestas).toEqual([]);
});

test("RF-TAL-14, EX-04: si no se pudo invitar, lo dice a la vista y lo escrito sigue", async ({
  page,
}) => {
  await abrirLaFicha(page, { proponer: 500 });
  await botonDeInvitar(page).click();
  const dialogo = elDialogo(page);
  await llenar(page);
  await dialogo.getByRole("button", { name: texto("talento.entrevista_negocio.enviar") }).click();
  await expect(dialogo.getByRole("alert")).toBeInViewport({ ratio: 1 });
  await expect(dialogo.getByLabel(texto("talento.entrevista_negocio.hora"))).toHaveValue("10:30");
});

test("RF-TAL-14, EX-18: cancelada la entrevista, el foco va a «Invitar a entrevista»", async ({
  page,
}) => {
  await abrirLaFicha(page, { entrevista: entrevista("aceptada") });
  await laEntrevista(page)
    .getByRole("button", { name: texto("talento.entrevista.cancelar") })
    .click();
  await page.getByRole("button", { name: texto("talento.entrevista.cancelar_si") }).click();
  await expect(laEntrevista(page)).toHaveCount(0);
  await expect(botonDeInvitar(page)).toBeFocused();
});

test("RF-TAL-13, EX-08: el chat muestra lo propio a la derecha y relleno, y lo de la persona a la izquierda", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await abrirLaFicha(page);
  const chat = page.getByRole("log", { name: texto("talento.conversacion.titulo_negocio") });
  const [propio, ajeno] = [
    chat.getByText("¿Podría venir esta semana?"),
    chat.getByText("Claro que sí."),
  ];
  const [a, b] = [await propio.boundingBox(), await ajeno.boundingBox()];
  expect(a?.x ?? 0).toBeGreaterThan(b?.x ?? 0);
  const fondo = (l: typeof propio) => l.evaluate((e) => getComputedStyle(e).backgroundColor);
  expect(await fondo(propio)).not.toBe(await fondo(ajeno));
  // «Enviar» va al lado del campo, no debajo.
  const campo = await page.getByLabel(texto("talento.conversacion.su_mensaje")).boundingBox();
  const enviar = await page
    .getByRole("button", { name: texto("talento.conversacion.enviar"), exact: true })
    .boundingBox();
  if (!campo || !enviar) throw new Error("falta el campo o el botón");
  expect(enviar.x).toBeGreaterThanOrEqual(campo.x + campo.width);
  expect(enviar.y).toBeLessThan(campo.y + campo.height);
  await revisar(page, "la ficha con su conversación");
});

test("RF-TAL-13: sin «Me interesa» no hay conversación ni se puede invitar", async ({ page }) => {
  await abrirLaFicha(page, { situacion: "enviada" });
  await expect(page.getByRole("log")).toHaveCount(0);
  await expect(botonDeInvitar(page)).toHaveCount(0);
});

test("RF-TAL-14, EX-13: el diálogo abre con un día y una hora propuestos, y así como está se puede enviar", async ({
  page,
}) => {
  const s = await abrirLaFicha(page);
  await botonDeInvitar(page).click();
  const dialogo = elDialogo(page);
  const dia = await dialogo.getByLabel(texto("talento.entrevista_negocio.fecha")).inputValue();
  const dentroDe = (Date.parse(dia) - Date.now()) / 86_400_000;
  expect(dentroDe).toBeGreaterThan(0);
  expect(dentroDe).toBeLessThanOrEqual(2);
  await dialogo.getByRole("button", { name: texto("talento.entrevista_negocio.enviar") }).click();
  await expect(laEntrevista(page)).toBeVisible();
  expect(s.propuestas).toMatchObject([{ fecha: dia, hora: "15:00", modalidad: "por_llamada" }]);
});

for (const ancho of [375, 1280])
  test(`RF-TAL-12, EX-08: a ${ancho} px, lo que se puede hacer va junto, antes de sus datos y de la conversación`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: ancho, height: 900 });
    await abrirLaFicha(page);
    const y = async (l: ReturnType<Page["locator"]>) => (await l.boundingBox())?.y ?? 0;
    const acciones = page.getByRole("region", { name: texto("talento.postulante.responder") });
    await expect(acciones.getByRole("button")).toHaveText([
      texto("talento.entrevista_negocio.invitar"),
      texto("talento.postulante.esta_vez_no"),
    ]);
    const orden = [
      await y(acciones),
      await y(page.getByText("Dos años en cocina.")),
      await y(page.getByRole("log")),
    ];
    expect(orden).toEqual([...orden].sort((a, b) => a - b));
  });

test("RF-TAL-13, EX-08: una frase lista se escribe en el campo, sin borrar lo escrito ni enviarse sola", async ({
  page,
}) => {
  await abrirLaFicha(page);
  const enviados: string[] = [];
  page.on("request", (r) => {
    if (r.method() === "POST" && r.url().endsWith("/mensajes")) enviados.push(r.url());
  });
  const campo = page.getByLabel(texto("talento.conversacion.su_mensaje"));
  await campo.fill("Hola, Carlos.");
  const frases = page.getByRole("group", { name: texto("talento.conversacion.frases") });
  await frases
    .getByRole("button", { name: texto("talento.conversacion.frases_negocio.dato") })
    .click();
  await expect(campo).toHaveValue(
    `Hola, Carlos. ${texto("talento.conversacion.frases_negocio.dato_mensaje")}`,
  );
  await expect(campo).toBeFocused();
  expect(enviados).toEqual([]);
});

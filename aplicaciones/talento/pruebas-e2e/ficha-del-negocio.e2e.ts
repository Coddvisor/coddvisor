// Lo que halló la revisión adversaria de la ficha del negocio (R12, T79): el celular que quedaba a la vista,
// la entrevista que la pantalla no decía, dos cosas a la vez y otra cuenta en la misma pestaña (RF-TAL-10 a 14).
// El servidor va simulado: el recorrido de verdad es entrevista.e2e.ts.
import type { EntrevistaDelNegocio, Mensaje, Seguimiento } from "@coddvisor/empleo/contratos";
import { texto } from "@coddvisor/textos/negocio";
import { expect, type Page, type Route, test } from "@playwright/test";
import { prefiereLaLista } from "./postulantes-simulados.ts";

const id = () => crypto.randomUUID();
const HOY = new Date().toISOString();
const CELULAR = "987654321";
/** Lo que entrega el servidor al pedir el celular: hasta cuándo se ve, con su propia hora. */
const contacto = (faltanMs = 86_400_000, ahora = Date.now()) => ({
  celular: CELULAR,
  visibleHasta: new Date(ahora + faltanMs).toISOString(),
  vistoEn: new Date(ahora).toISOString(),
});
const t = texto;

const entrevista = (situacion: EntrevistaDelNegocio["situacion"]): EntrevistaDelNegocio => ({
  id: id(),
  situacion,
  modalidad: "por_llamada",
  iniciaEn: new Date(
    Date.now() + (situacion === "realizada" ? -3_600_000 : 2 * 86_400_000),
  ).toISOString(),
  zonaHoraria: "America/Lima",
  version: 1,
  propuestaEn: HOY,
  aceptadaEn: situacion === "propuesta" ? null : HOY,
  direccionPorRevisar: false,
});

const problema = (r: Route, status: number, clave: string) =>
  r.fulfill({ status, contentType: "application/problem+json", body: JSON.stringify({ clave }) });

interface Una {
  id: string;
  nombre: string;
  situacion: Seguimiento["situacion"];
  version: number;
  entrevista: EntrevistaDelNegocio | null;
  pasos: { toque: string; requiereMotivo: boolean }[];
  lecturas: number;
}
type Manejo = (r: Route, u: Una) => unknown;
interface Manejos {
  leer?: Manejo;
  seguimiento?: Manejo;
  proponer?: Manejo;
  cancelar?: Manejo;
  contacto?: Manejo;
  toques?: Manejo;
  mensajes?: Manejo;
  /** Quién mira: cambiarla a mitad de la prueba es que entró otra cuenta en otra pestaña. */
  cuenta?: string;
}

const DESDE_ME_INTERESA = [
  { toque: "para_la_proxima", requiereMotivo: false },
  { toque: "esta_vez_no", requiereMotivo: true },
];
const una = (d: Partial<Una> = {}): Una => ({
  id: id(),
  nombre: "Carlos Mendoza",
  situacion: "me_interesa",
  version: 1,
  entrevista: null,
  pasos: DESDE_ME_INTERESA,
  lecturas: 0,
  ...d,
});

const seguimientoDe = (u: Una) => ({
  id: u.id,
  situacion: u.situacion,
  motivo: null,
  version: u.version,
  primeraEntrevista: false,
  enLocal: { permitido: true, motivo: null },
  entrevista: u.entrevista,
  eventos: [],
});

/** El servidor de la pantalla. `m` se puede cambiar a mitad de la prueba. */
async function servir(page: Page, todas: Una[], m: Manejos) {
  const AVISO = id();
  const NEGOCIO = id();
  const opcion = id();
  const json = (ruta: string | RegExp, cuerpo: () => unknown) =>
    page.route(ruta, (r) => r.fulfill({ json: cuerpo() }));
  await json("**/api/cuenta", () => ({
    id: m.cuenta ?? NEGOCIO,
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
    postulaciones: todas.map((u) => ({
      id: u.id,
      opcionId: opcion,
      situacion: u.situacion,
      motivo: null,
      enviadaEn: HOY,
      vistaPrimeraEn: HOY,
      respondidaEn: null,
      version: u.version,
      entrevistaSituacion: u.entrevista?.situacion ?? null,
      entrevistaEn: u.entrevista?.iniciaEn ?? null,
    })),
    siguiente: null,
  }));
  for (const u of todas) {
    const base = `**/api/talento/negocio/postulaciones/${u.id}`;
    const con = (ruta: string, clave: Exclude<keyof Manejos, "cuenta">, deFabrica: Manejo) =>
      page.route(ruta, (r) => (m[clave] ?? deFabrica)(r, u) as Promise<void>);
    await con(`${base}/leer`, "leer", (r) => {
      u.lecturas += 1;
      return leida(r, u);
    });
    await con(`${base}/seguimiento`, "seguimiento", (r) => r.fulfill({ json: seguimientoDe(u) }));
    await con(`${base}/mensajes*`, "mensajes", (r) =>
      r.fulfill({ json: { mensajes: [], siguiente: null } }),
    );
    await con(`${base}/entrevistas`, "proponer", (r) => {
      u.entrevista = entrevista("propuesta");
      return r.fulfill({ status: 201, json: { id: u.entrevista.id, version: 1 } });
    });
    await con(`${base}/contacto`, "contacto", (r) => r.fulfill({ json: contacto() }));
    await con(`${base}/toques`, "toques", (r) => {
      u.situacion = r.request().postDataJSON().toque;
      u.version += 1;
      u.entrevista = null;
      u.pasos = u.situacion === "me_interesa" ? DESDE_ME_INTERESA : [];
      return r.fulfill({ json: { situacion: u.situacion } });
    });
  }
  await page.route("**/api/talento/negocio/entrevistas/*/cancelar", (r) => {
    const u = todas[0] as Una;
    if (m.cancelar) return m.cancelar(r, u) as Promise<void>;
    u.entrevista = null;
    return r.fulfill({ json: { version: 2 } });
  });
  const leida = (r: Route, u: Una) =>
    r.fulfill({
      json: {
        id: u.id,
        avisoId: AVISO,
        opcionId: opcion,
        situacion: u.situacion,
        motivo: null,
        copia: {
          nombre: u.nombre,
          distrito: "Los Olivos",
          oficios: ["cocina"],
          experiencia: null,
          presentacion: null,
        },
        cumpleLaEdad: true,
        enviadaEn: HOY,
        respondidaEn: null,
        version: u.version,
        pasos: u.pasos,
        motivos: [{ codigo: "otra_persona", clave: "talento.motivos.otra_persona" }],
      },
    });
  return { lista: `/avisos/${AVISO}/postulaciones`, leida };
}

async function abrir(page: Page, u: Una, m: Manejos = {}) {
  const s = await servir(page, [u], m);
  await page.goto(`${s.lista}/${u.id}`);
  await expect(page.getByRole("heading", { level: 2, name: u.nombre }).first()).toBeVisible();
  return s;
}

const boton = (page: Page, clave: string) =>
  page.getByRole("button", { name: t(clave), exact: true });
const INVITAR = "talento.entrevista_negocio.invitar";
const ENVIAR = "talento.entrevista_negocio.enviar";
const laEntrevista = (page: Page) =>
  page.getByRole("region", { name: t("talento.entrevista_negocio.titulo") });
async function llenar(page: Page, hora = "10:30") {
  const manana = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
  await page.getByLabel(t("talento.entrevista_negocio.fecha")).fill(manana);
  await page.getByLabel(t("talento.entrevista_negocio.hora"), { exact: true }).fill(hora);
}
async function invitar(page: Page) {
  await boton(page, INVITAR).click();
  await llenar(page);
  await boton(page, ENVIAR).click();
}
const verCelular = async (page: Page) => {
  await boton(page, "talento.celular.ver").click();
  await expect(page.getByText(CELULAR)).toBeVisible();
};
const enLaLista = (page: Page, u: Una) => page.locator(`a[href$="${u.id}"]`).first();
const elNombre = (page: Page, u: Una) =>
  page.getByRole("heading", { level: 2, name: u.nombre }).first();
const suMensaje = (page: Page) => page.getByLabel(t("talento.conversacion.su_mensaje"));
/** Entró otra cuenta en otra pestaña, y se vuelve a esta. */
const entraOtra = async (page: Page, m: Manejos) => {
  m.cuenta = id();
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
};
/** Como si la respuesta se perdiera: el servidor lo hizo y no se supo. */
const seInvitaYSePierde: Manejo = (r, u) => {
  u.entrevista = entrevista("propuesta");
  return r.abort("connectionreset");
};
const elFoco = (page: Page) => page.evaluate(() => document.activeElement?.tagName ?? null);
const retener = () => {
  let soltar = () => {};
  const espera = new Promise<void>((r) => {
    soltar = r;
  });
  return { espera, soltar };
};

test("RF-TAL-11: la invitación nueva, sin aceptar, no muestra el celular de la entrevista anterior", async ({
  page,
}) => {
  await abrir(page, una({ entrevista: entrevista("realizada") }));
  await boton(page, "talento.celular.ver").click();
  await expect(page.getByText(CELULAR)).toBeVisible();
  await invitar(page);
  await expect(
    laEntrevista(page).getByText(t("talento.entrevista_negocio.propuesta")),
  ).toBeVisible();
  await expect(page.getByText(CELULAR)).toHaveCount(0);
});

test("RF-TAL-11: si el servidor ya no entrega el celular, el que se vio antes no sigue a la vista", async ({
  page,
}) => {
  const m: Manejos = {};
  await abrir(page, una({ entrevista: entrevista("aceptada") }), m);
  await boton(page, "talento.celular.ver").click();
  await expect(page.getByText(CELULAR)).toBeVisible();
  m.contacto = (r) => problema(r, 409, "talento.errores.sin_entrevista_aceptada");
  await boton(page, "talento.celular.ver").click();
  await expect(page.getByText(t("talento.errores.sin_entrevista_aceptada"))).toBeVisible();
  await expect(page.getByText(CELULAR)).toHaveCount(0);
});

test("RF-TAL-11: con la ficha abierta, el celular deja de verse cuando llega la hora que dijo el servidor", async ({
  page,
}) => {
  await page.clock.install();
  await abrir(page, una({ entrevista: entrevista("realizada") }), {
    // El reloj del servidor va dos días adelante del de este equipo: manda el del servidor.
    contacto: (r) => r.fulfill({ json: contacto(3_600_000, Date.now() + 2 * 86_400_000) }),
  });
  await verCelular(page);
  await page.clock.fastForward("59:00");
  await expect(page.getByText(CELULAR)).toBeVisible();
  await page.clock.fastForward("01:05");
  await expect(page.getByText(CELULAR)).toHaveCount(0);
  // Se puede volver a pedir: si ya no corresponde, lo dice el servidor.
  await expect(boton(page, "talento.celular.ver")).toBeVisible();
});

test("RF-TAL-11: si el reloj del equipo se corrige hacia atrás con la ficha abierta, el celular igual se va a su hora", async ({
  page,
}) => {
  await page.clock.install();
  await abrir(page, una({ entrevista: entrevista("realizada") }), {
    contacto: (r) => r.fulfill({ json: contacto(3_600_000) }),
  });
  await verCelular(page);
  await page.clock.setSystemTime(Date.now() - 2 * 86_400_000);
  await page.clock.runFor(3_700_000);
  await expect(page.getByText(CELULAR)).toHaveCount(0);
});

test("RF-TAL-11: el celular que llega después de su hora no se muestra ni un instante", async ({
  page,
}) => {
  await abrir(page, una({ entrevista: entrevista("realizada") }), {
    contacto: async (r) => {
      const json = contacto(300);
      await new Promise((s) => setTimeout(s, 1_000));
      await r.fulfill({ json });
    },
  });
  await page.evaluate((n) => {
    const w = window as unknown as { visto: number };
    w.visto = 0;
    const mirar = () => {
      if (document.body.innerText.includes(n)) w.visto += 1;
      requestAnimationFrame(mirar);
    };
    mirar();
  }, CELULAR);
  await boton(page, "talento.celular.ver").click();
  await page.waitForTimeout(3_000);
  expect(await page.evaluate(() => (window as unknown as { visto: number }).visto)).toBe(0);
});

test("RF-TAL-11: con la entrevista a más de un mes, el celular sigue a la vista", async ({
  page,
}) => {
  await page.clock.install();
  await abrir(page, una({ entrevista: entrevista("aceptada") }), {
    contacto: (r) => r.fulfill({ json: contacto(40 * 86_400_000) }),
  });
  await verCelular(page);
  await page.clock.fastForward("10:00");
  await expect(page.getByText(CELULAR)).toBeVisible();
});

test("RF-TAL-14, EX-04: al volver de una invitación que falló, la tarjeta de la entrevista no se queda con ese error", async ({
  page,
}) => {
  await abrir(page, una({ entrevista: entrevista("realizada") }), {
    proponer: (r) => problema(r, 409, "talento.errores.entrevista_vigente"),
  });
  await invitar(page);
  await expect(page.getByText(t("talento.errores.entrevista_vigente")).first()).toBeVisible();
  await boton(page, "talento.mis_postulaciones.volver_sin_cambios").click();
  await expect(boton(page, ENVIAR)).toHaveCount(0);
  await expect(page.getByText(t("talento.errores.entrevista_vigente"))).toHaveCount(0);
});

for (const que of ["invitar", "cancelar"] as const)
  test(`RF-TAL-10: ${que} con otra ficha ya abierta no vuelve a leer la de la otra persona`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    const a = una({ entrevista: que === "cancelar" ? entrevista("aceptada") : null });
    const b = una({ nombre: "Lucía Ramos" });
    const { espera, soltar } = retener();
    await prefiereLaLista(page);
    const s = await servir(page, [a, b], {
      proponer: async (r, u) => {
        await espera;
        u.entrevista = entrevista("propuesta");
        await r.fulfill({ status: 201, json: { id: u.entrevista.id, version: 1 } });
      },
      cancelar: async (r, u) => {
        await espera;
        u.entrevista = null;
        await r.fulfill({ json: { version: 2 } });
      },
    });
    await page.goto(s.lista);
    await page.locator(`a[href$="${b.id}"]`).click();
    await expect(page.getByRole("heading", { level: 2, name: b.nombre }).first()).toBeVisible();
    await page.locator(`a[href$="${a.id}"]`).click();
    await expect(page.getByRole("heading", { level: 2, name: a.nombre }).first()).toBeVisible();
    if (que === "invitar") await invitar(page);
    else {
      await boton(page, "talento.entrevista.cancelar").click();
      await boton(page, "talento.entrevista.cancelar_si").click();
    }
    await page.goBack();
    await expect(page.getByRole("heading", { level: 2, name: b.nombre }).first()).toBeVisible();
    const antes = b.lecturas;
    const respuesta = page.waitForResponse(/\/(entrevistas|cancelar)$/u);
    soltar();
    await respuesta;
    await page.waitForTimeout(1000);
    expect(b.lecturas).toBe(antes);
  });

test("RF-TAL-14, EX-04: una invitación que falla con la ficha ya cerrada se dice", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const a = una();
  const { espera, soltar } = retener();
  const s = await servir(page, [a], {
    proponer: async (r) => {
      await espera;
      await problema(r, 409, "talento.errores.entrevista_vigente");
    },
  });
  await page.goto(s.lista);
  await page.locator(`a[href$="${a.id}"]`).click();
  await invitar(page);
  await page.goBack();
  await expect(boton(page, ENVIAR)).toHaveCount(0);
  soltar();
  await expect(page.getByText(t("talento.errores.entrevista_vigente"))).toBeVisible();
});

test("RF-TAL-14: invitó bien y el seguimiento falla: no queda ocupada y el foco no se pierde", async ({
  page,
}) => {
  const m: Manejos = {};
  await abrir(page, una(), m);
  m.seguimiento = (r) => r.fulfill({ status: 500, body: "" });
  await invitar(page);
  await expect(boton(page, ENVIAR)).toHaveCount(0);
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
  await expect(page.getByText(t("talento.entrevista_negocio.hecho_sin_ver"))).toBeVisible();
  await expect.poll(() => elFoco(page)).not.toBe("BODY");
});

test("RF-TAL-14: invitó bien y volver a leer no responde: se sabe que salió y se puede cerrar", async ({
  page,
}) => {
  const m: Manejos = {};
  await abrir(page, una(), m);
  m.seguimiento = () => new Promise(() => {});
  await invitar(page);
  await expect(boton(page, ENVIAR)).toHaveCount(0);
});

test("RF-TAL-14: canceló bien y volver a leer no responde: se sabe que se canceló y se puede cerrar", async ({
  page,
}) => {
  const m: Manejos = {};
  await abrir(page, una({ entrevista: entrevista("aceptada") }), m);
  m.seguimiento = () => new Promise(() => {});
  await boton(page, "talento.entrevista.cancelar").click();
  await boton(page, "talento.entrevista.cancelar_si").click();
  await expect(boton(page, "talento.entrevista.cancelar_si")).toHaveCount(0);
});

test("RF-TAL-14: si otra persona del equipo ya la invitó, la ficha muestra esa entrevista y no vuelve a ofrecer invitar", async ({
  page,
}) => {
  await abrir(page, una(), {
    proponer: (r, u) => {
      u.entrevista = entrevista("propuesta");
      return problema(r, 409, "talento.errores.entrevista_vigente");
    },
  });
  await invitar(page);
  await expect(page.getByText(t("talento.errores.entrevista_vigente"))).toBeVisible();
  await expect(boton(page, "talento.entrevista.cancelar")).toBeVisible();
  await expect(boton(page, INVITAR)).toHaveCount(0);
});

test("RF-TAL-12: tras «otra persona de su equipo ya respondió», no se manda otra vez la versión vieja", async ({
  page,
}) => {
  const versiones: number[] = [];
  const u = una({
    situacion: "enviada",
    pasos: [{ toque: "me_interesa", requiereMotivo: false }, ...DESDE_ME_INTERESA],
  });
  await abrir(page, u, {
    toques: (r) => {
      versiones.push(r.request().postDataJSON().version);
      u.situacion = "esta_vez_no";
      u.version = 2;
      u.pasos = [];
      return problema(r, 409, "talento.errores.postulacion_cambio");
    },
  });
  await boton(page, "talento.postulante.me_interesa").click();
  await expect(page.getByText(t("talento.errores.postulacion_cambio"))).toBeVisible();
  await expect(boton(page, "talento.postulante.para_la_proxima")).toHaveCount(0);
  expect(versiones).toEqual([1]);
});

test("RF-TAL-14: el fallo de ver el celular no sale dentro del diálogo de invitar", async ({
  page,
}) => {
  const { espera, soltar } = retener();
  await abrir(page, una({ entrevista: entrevista("realizada") }), {
    contacto: async (r) => {
      await espera;
      await problema(r, 409, "talento.errores.sin_entrevista_aceptada");
    },
  });
  await boton(page, "talento.celular.ver").click();
  await boton(page, INVITAR).click();
  await expect(boton(page, ENVIAR)).toBeVisible();
  const llego = page.waitForResponse(/\/contacto$/u);
  soltar();
  await llego;
  await page.waitForTimeout(500);
  await expect(
    page.locator("form").getByText(t("talento.errores.sin_entrevista_aceptada")),
  ).toHaveCount(0);
});

test("RF-TAL-14, EX-11: si no llegó en qué va la entrevista, responder no la cancela sin preguntar", async ({
  page,
}) => {
  const toques: unknown[] = [];
  await abrir(page, una({ entrevista: entrevista("aceptada") }), {
    seguimiento: (r) => r.fulfill({ status: 500, body: "" }),
    toques: (r) => {
      toques.push(r.request().postDataJSON());
      return r.fulfill({ json: { situacion: "para_la_proxima" } });
    },
  });
  const proxima = boton(page, "talento.postulante.para_la_proxima");
  if (await proxima.isVisible()) await proxima.click();
  await page.waitForTimeout(500);
  expect(toques).toEqual([]);
});

test("RF-TAL-12, EX-04: si la segunda respuesta falla, la ficha no dice también «Listo»", async ({
  page,
}) => {
  const m: Manejos = {};
  await abrir(
    page,
    una({
      situacion: "enviada",
      pasos: [{ toque: "me_interesa", requiereMotivo: false }, ...DESDE_ME_INTERESA],
    }),
    m,
  );
  await boton(page, "talento.postulante.me_interesa").click();
  await expect(page.getByText(t("talento.postulante.respondida"))).toBeVisible();
  await expect(boton(page, INVITAR)).toBeVisible();
  m.toques = (r) => problema(r, 409, "talento.errores.postulacion_terminada");
  await boton(page, "talento.postulante.para_la_proxima").click();
  await expect(page.getByText(t("talento.errores.postulacion_terminada"))).toBeVisible();
  await expect(page.getByText(t("talento.postulante.respondida"))).toHaveCount(0);
});

test("RF-TAL-12, EX-18: después de responder, el foco no se pierde", async ({ page }) => {
  await abrir(
    page,
    una({
      situacion: "enviada",
      pasos: [{ toque: "me_interesa", requiereMotivo: false }, ...DESDE_ME_INTERESA],
    }),
  );
  await boton(page, "talento.postulante.me_interesa").click();
  await expect(boton(page, INVITAR)).toBeVisible();
  await expect(page.getByText(t("talento.postulante.respondida"))).toBeVisible();
  await expect.poll(() => elFoco(page)).not.toBe("BODY");
});

test("RF-TAL-11, 14: la persona ya la canceló; al cancelarla el negocio, la ficha lo dice y el celular se va", async ({
  page,
}) => {
  const u = una({ entrevista: entrevista("aceptada") });
  await abrir(page, u, {
    cancelar: (r) => problema(r, 409, "talento.errores.no_se_respondio"),
  });
  await verCelular(page);
  u.entrevista = null; // la canceló la persona
  await boton(page, "talento.entrevista.cancelar").click();
  await boton(page, "talento.entrevista.cancelar_si").click();
  await expect(page.getByText(t("talento.errores.no_se_respondio"))).toBeVisible();
  await expect(laEntrevista(page)).toHaveCount(0);
  await expect(page.getByText(CELULAR)).toHaveCount(0);
  await expect(boton(page, INVITAR)).toBeFocused();
});

test("RF-TAL-14: la persona la aceptó mientras el negocio la cancelaba: la ficha dice que está aceptada", async ({
  page,
}) => {
  const u = una({ entrevista: entrevista("propuesta") });
  await abrir(page, u, {
    cancelar: (r) => problema(r, 409, "talento.errores.no_se_respondio"),
  });
  u.entrevista = { ...(u.entrevista as EntrevistaDelNegocio), situacion: "aceptada", version: 2 };
  await boton(page, "talento.entrevista.cancelar").click();
  await boton(page, "talento.entrevista.cancelar_si").click();
  await expect(
    laEntrevista(page).getByText(t("talento.entrevista_negocio.aceptada")),
  ).toBeVisible();
  await expect(laEntrevista(page).getByText(t("talento.errores.no_se_respondio"))).toBeVisible();
});

test("RF-TAL-14: mientras la invitación viaja no se puede enviar otra, aunque llegue el celular", async ({
  page,
}) => {
  const [celular, invitacion] = [retener(), retener()];
  const cuerpos: unknown[] = [];
  await abrir(page, una({ entrevista: entrevista("realizada") }), {
    contacto: async (r) => {
      await celular.espera;
      await r.fulfill({ json: contacto() });
    },
    proponer: async (r) => {
      cuerpos.push(r.request().postDataJSON());
      await invitacion.espera;
      await r.fulfill({ status: 201, json: { id: id(), version: 1 } });
    },
  });
  await boton(page, "talento.celular.ver").click();
  await invitar(page);
  await expect.poll(() => cuerpos.length).toBe(1);
  celular.soltar();
  await expect(page.getByText(CELULAR)).toHaveCount(1);
  await expect(boton(page, ENVIAR)).toBeDisabled();
  await page.getByLabel(t("talento.entrevista_negocio.hora"), { exact: true }).press("Enter");
  invitacion.soltar();
  await expect(boton(page, ENVIAR)).toHaveCount(0);
  expect(cuerpos).toHaveLength(1);
});

test("RF-TAL-11: el celular pedido por la entrevista anterior no llega a verse con la nueva sin aceptar", async ({
  page,
}) => {
  const { espera, soltar } = retener();
  await abrir(page, una({ entrevista: entrevista("realizada") }), {
    contacto: async (r) => {
      await espera;
      await r.fulfill({ json: contacto() });
    },
  });
  await boton(page, "talento.celular.ver").click();
  await invitar(page);
  await expect(
    laEntrevista(page).getByText(t("talento.entrevista_negocio.propuesta")),
  ).toBeVisible();
  const llego = page.waitForResponse(/\/contacto$/u);
  soltar();
  await llego;
  await page.waitForTimeout(500);
  await expect(page.getByText(CELULAR)).toHaveCount(0);
});

test("RF-TAL-14, EX-04: si se pierde la respuesta pero la invitación salió, la ficha la muestra", async ({
  page,
}) => {
  await abrir(page, una(), { proponer: seInvitaYSePierde });
  await invitar(page);
  await expect(
    laEntrevista(page).getByText(t("talento.entrevista_negocio.propuesta")),
  ).toBeVisible();
  await expect(boton(page, ENVIAR)).toHaveCount(0);
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("RF-TAL-14, EX-04: sin red no se sabe si salió: lo dice, y reintentar lleva el mismo número", async ({
  page,
}) => {
  const numeros: string[] = [];
  await abrir(page, una(), {
    proponer: (r) => {
      numeros.push(r.request().postDataJSON().opId);
      return r.abort("connectionreset");
    },
  });
  await page.route("**/seguimiento", (r) => r.abort("connectionreset"));
  await invitar(page);
  await expect(page.getByText(t("talento.entrevista_negocio.invitar_sin_red"))).toBeVisible();
  await boton(page, ENVIAR).click();
  await expect.poll(() => numeros.length).toBe(2);
  expect(numeros[1]).toBe(numeros[0]);
});

test("RF-TAL-14: invitó, se perdió la respuesta, la canceló y la vuelve a invitar a la misma hora: es otra invitación", async ({
  page,
}) => {
  const numeros: string[] = [];
  const m: Manejos = {
    proponer: (r, u) => {
      numeros.push(r.request().postDataJSON().opId);
      if (numeros.length === 1) return seInvitaYSePierde(r, u);
      u.entrevista = entrevista("propuesta");
      return r.fulfill({ status: 201, json: { id: u.entrevista.id, version: 1 } });
    },
  };
  await abrir(page, una(), m);
  await invitar(page);
  await boton(page, "talento.entrevista.cancelar").click();
  await boton(page, "talento.entrevista.cancelar_si").click();
  await expect(laEntrevista(page)).toHaveCount(0);
  await invitar(page);
  await expect(laEntrevista(page)).toBeVisible();
  expect(new Set(numeros).size).toBe(2);
});

test("RF-TAL-14, EX-11: otra persona del equipo la invitó: «Esta vez no» desde una ficha de antes pregunta", async ({
  page,
}) => {
  const toques: unknown[] = [];
  const u = una();
  await abrir(page, u, {
    toques: (r) => {
      toques.push(r.request().postDataJSON());
      return r.fulfill({ json: { situacion: "esta_vez_no" } });
    },
  });
  u.entrevista = entrevista("aceptada");
  await boton(page, "talento.postulante.esta_vez_no").click();
  await page.getByText(t("talento.motivos.otra_persona")).click();
  await boton(page, "talento.postulante.enviar_no").click();
  await expect(boton(page, "talento.postulante.cancela_entrevista_si")).toBeVisible();
  expect(toques).toEqual([]);
});

test("RF-TAL-14: responder manda la entrevista que se vio; si cambió en ese instante, la ficha la muestra y vuelve a preguntar", async ({
  page,
}) => {
  const vistas: unknown[] = [];
  const u = una();
  const nueva = entrevista("propuesta");
  await abrir(page, u, {
    toques: (r) => {
      vistas.push(r.request().postDataJSON().entrevista);
      if (vistas.length > 1) return r.fulfill({ json: { situacion: "para_la_proxima" } });
      // Entre la lectura y la respuesta, otra persona del equipo la invitó.
      u.entrevista = nueva;
      return problema(r, 409, "talento.errores.no_se_respondio");
    },
  });
  await boton(page, "talento.postulante.para_la_proxima").click();
  await expect(page.getByText(t("talento.errores.no_se_respondio"))).toBeVisible();
  await expect(laEntrevista(page)).toBeVisible();
  await boton(page, "talento.postulante.para_la_proxima").click();
  await boton(page, "talento.postulante.cancela_entrevista_si").click();
  await expect.poll(() => vistas.length).toBe(2);
  expect(vistas).toEqual([null, { id: nueva.id, version: nueva.version }]);
});

test("RF-TAL-14: con la pregunta abierta, la respuesta lleva la entrevista por la que se preguntó", async ({
  page,
}) => {
  const vistas: unknown[] = [];
  const u = una({ entrevista: entrevista("propuesta") });
  const vista = u.entrevista;
  await abrir(page, u, {
    toques: (r) => {
      vistas.push(r.request().postDataJSON().entrevista);
      return r.fulfill({ json: { situacion: "para_la_proxima" } });
    },
  });
  await boton(page, "talento.postulante.para_la_proxima").click();
  await expect(boton(page, "talento.postulante.cancela_entrevista_si")).toBeVisible();
  // La persona la aceptó con el diálogo abierto: esa aceptación no se vio.
  u.entrevista = vista && { ...vista, situacion: "aceptada", version: 2 };
  await boton(page, "talento.postulante.cancela_entrevista_si").click();
  await expect.poll(() => vistas).toEqual([{ id: vista?.id, version: 1 }]);
});

test("RF-TAL-14: si la ficha se pone al día con la pregunta abierta, no se cancela la entrevista que apareció", async ({
  page,
}) => {
  const aceptada = entrevista("aceptada");
  const otra = entrevista("propuesta");
  const { espera, soltar } = retener();
  const vistas: unknown[] = [];
  await abrir(page, una({ entrevista: aceptada }), {
    contacto: async (r, u) => {
      await espera;
      u.entrevista = otra;
      return problema(r, 409, "talento.errores.sin_entrevista_aceptada");
    },
    toques: (r) => {
      vistas.push(r.request().postDataJSON().entrevista);
      return problema(r, 409, "talento.errores.no_se_respondio");
    },
  });
  await boton(page, "talento.celular.ver").click();
  await boton(page, "talento.postulante.para_la_proxima").click();
  await expect(page.getByText(t("talento.entrevista_negocio.cancelar_revision"))).toBeVisible();
  soltar();
  // La nueva es propuesta: el diálogo ya no dice lo de una aceptada.
  await expect(page.getByText(t("talento.entrevista_negocio.cancelar_revision"))).toHaveCount(0);
  await boton(page, "talento.postulante.cancela_entrevista_si").click();
  await expect.poll(() => vistas).toEqual([{ id: aceptada.id, version: 1 }]);
});

test("RF-TAL-14: la respuesta que se perdió, repetida con una entrevista nueva a la vista, pregunta antes de cancelarla", async ({
  page,
}) => {
  let toques = 0;
  await abrir(page, una(), {
    toques: (r) => {
      toques += 1;
      return r.abort("connectionreset");
    },
  });
  await boton(page, "talento.postulante.para_la_proxima").click();
  await expect.poll(() => toques).toBe(1);
  await expect(boton(page, INVITAR)).toBeEnabled();
  await invitar(page);
  await expect(laEntrevista(page)).toBeVisible();
  await boton(page, "talento.postulante.para_la_proxima").click();
  await expect(boton(page, "talento.postulante.cancela_entrevista_si")).toBeVisible();
  expect(toques).toBe(1);
});

test("RF-TAL-14: una entrevista ya realizada también se manda, sin preguntar", async ({ page }) => {
  const vistas: unknown[] = [];
  const u = una({ entrevista: entrevista("realizada") });
  await abrir(page, u, {
    toques: (r) => {
      vistas.push(r.request().postDataJSON().entrevista);
      return r.fulfill({ json: { situacion: "para_la_proxima" } });
    },
  });
  await boton(page, "talento.postulante.para_la_proxima").click();
  await expect.poll(() => vistas).toEqual([{ id: u.entrevista?.id, version: 1 }]);
});

test("RF-TAL-13: los mensajes que llegan tarde no dejan un hueco en la conversación", async ({
  page,
}) => {
  const todos = [1, 2, 3, 4, 5, 6].map(
    (n): Mensaje => ({ id: id(), quien: "persona", texto: `Mensaje ${n}`, escritoEn: HOY }),
  );
  const { espera, soltar } = retener();
  let retenida = false;
  const u = una();
  await abrir(page, u, {
    mensajes: async (r) => {
      const despues = new URL(r.request().url()).searchParams.get("despuesDe");
      const desde = todos.findIndex((x) => x.id === despues) + 1;
      if (desde === 4 && !retenida) {
        retenida = true;
        await espera;
      }
      const mensajes = todos.slice(desde, desde + 2);
      const siguiente = desde + 2 < todos.length ? mensajes.at(-1)?.id : null;
      await r.fulfill({ json: { mensajes, siguiente } });
    },
    // Otra persona del equipo respondió y volvió a «Me interesa»: la ficha se lee entera otra vez.
    toques: (r) => {
      u.version += 1;
      return problema(r, 409, "talento.errores.postulacion_cambio");
    },
  });
  const chat = page.getByRole("log");
  const mas = boton(page, "talento.conversacion.mas");
  await mas.click();
  await expect(chat.getByText("Mensaje 4")).toBeVisible();
  await mas.click();
  await boton(page, "talento.postulante.para_la_proxima").click();
  await expect(chat.getByText("Mensaje 4")).toHaveCount(0);
  soltar();
  await expect(mas).toBeEnabled();
  await mas.click();
  await expect(chat.getByText("Mensaje 4")).toBeVisible();
  await mas.click();
  await expect(chat.getByText("Mensaje 6")).toBeVisible();
  expect(await chat.getByText(/^Mensaje \d$/u).allTextContents()).toEqual(
    todos.map((x) => x.texto),
  );
});

test("RF-TAL-13, EX-12: el mensaje a medio escribir sigue al pasar a otra ficha y volver, y no pasa a la otra", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const [a, b] = [una(), una({ nombre: "Lucía Ramos" })];
  await prefiereLaLista(page);
  const s = await servir(page, [a, b], {});
  await page.goto(`${s.lista}/${a.id}`);
  await suMensaje(page).fill("¿Podría venir el jueves?");
  await enLaLista(page, b).click();
  await expect(elNombre(page, b)).toBeVisible();
  await expect(suMensaje(page)).toHaveValue("");
  await enLaLista(page, a).click();
  await expect(elNombre(page, a)).toBeVisible();
  await expect(suMensaje(page)).toHaveValue("¿Podría venir el jueves?");
});

test("RF-TAL-10, 11 y 14: con otra cuenta en la misma pestaña, la ficha empieza de cero", async ({
  page,
}) => {
  const m: Manejos = { cuenta: id() };
  const u = una({ entrevista: entrevista("realizada") });
  await abrir(page, u, m);
  await verCelular(page);
  await suMensaje(page).fill("Borrador de la primera");
  await boton(page, INVITAR).click();
  await llenar(page);
  await entraOtra(page, m);
  // No se abre sola a nombre de la otra cuenta: queda la lista, y la abre ella.
  await enLaLista(page, u).click();
  await expect(elNombre(page, u)).toBeVisible();
  await expect(boton(page, ENVIAR)).toHaveCount(0);
  await expect(boton(page, "talento.celular.ver")).toBeVisible();
  await expect(page.getByText(CELULAR)).toHaveCount(0);
  await expect(suMensaje(page)).toHaveValue("");
});

test("RF-TAL-10 y 11: mientras llega lo de la otra cuenta, ni la copia ni el celular siguen a la vista", async ({
  page,
}) => {
  const m: Manejos = { cuenta: id() };
  const u = una({ entrevista: entrevista("aceptada") });
  await abrir(page, u, m);
  await verCelular(page);
  const { espera, soltar } = retener();
  const abiertas: string[] = [];
  page.on("request", (r) => {
    if (r.url().endsWith("/leer")) abiertas.push(r.url());
  });
  const DEL_AVISO = /\/api\/talento\/avisos\/[^/]+$/u;
  await page.route(DEL_AVISO, async (r) => {
    await espera;
    await problema(r, 404, "talento.errores.no_encontrado");
  });
  const pedido = page.waitForRequest(DEL_AVISO);
  await entraOtra(page, m);
  await pedido;
  await expect(page.getByText(CELULAR)).toHaveCount(0);
  await expect(page.getByText(u.nombre)).toHaveCount(0);
  soltar();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(await page.getByText(u.nombre).count()).toBe(0);
  expect(abiertas).toEqual([]);
});

test("RF-TAL-10: una respuesta atrasada no le dice a la otra cuenta el nombre de quien postuló", async ({
  page,
}) => {
  const m: Manejos = { cuenta: id() };
  const u = una();
  await abrir(page, u, m);
  const { espera, soltar } = retener();
  m.toques = async (r) => {
    await espera;
    await problema(r, 404, "talento.errores.postulacion_no_encontrada");
  };
  m.leer = (r) => problema(r, 404, "talento.errores.postulacion_no_encontrada");
  const tocada = page.waitForRequest(/\/toques$/u);
  await boton(page, "talento.postulante.para_la_proxima").click();
  await tocada;
  await entraOtra(page, m);
  await expect(page.getByText(u.nombre)).toHaveCount(0);
  const llego = page.waitForResponse(/\/toques$/u);
  soltar();
  await llego;
  await page.waitForTimeout(500);
  // Se mira una vez: el mensaje se va solo, y esperar a que no esté lo escondería.
  expect(await page.getByText(u.nombre).count()).toBe(0);
});

for (const ancho of [375, 1280])
  test(`RF-TAL-12, EX-18: a ${ancho} px, «Esta vez no» lleva el foco a los motivos, y «Ahora no» lo devuelve`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: ancho, height: 812 });
    await abrir(page, una());
    const no = boton(page, "talento.postulante.esta_vez_no");
    await no.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("radio").first()).toBeFocused();
    await boton(page, "talento.postulante.cancelar").click();
    await expect(no).toBeFocused();
  });

for (const ancho of [375, 1280])
  test(`RF-TAL-12, EX-10: a ${ancho} px, el ámbar es de la página: el panel del teléfono no lo lleva`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: ancho, height: 812 });
    await prefiereLaLista(page);
    await abrir(
      page,
      una({ situacion: "enviada", pasos: [{ toque: "me_interesa", requiereMotivo: false }] }),
    );
    await expect(boton(page, "talento.postulante.me_interesa")).toBeVisible();
    await expect(page.locator(".bg-primary")).toHaveCount(ancho === 375 ? 0 : 1);
    // Al agrandar la ventana, la ficha sigue en su panel: dice el puesto, que la página tapa.
    if (ancho === 1280) return;
    await page.setViewportSize({ width: 1280, height: 812 });
    await expect(page.locator(".bg-primary")).toHaveCount(0);
    await expect(page.getByRole("dialog").getByText("Ayudante de cocina")).toBeVisible();
  });

test("RF-TAL-14, EX-18: un apellido muy largo se parte y no saca «Volver» del diálogo", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 812 });
  await abrir(page, una({ nombre: "Maximiliano Huamanchumoquispesivanacondori" }));
  await boton(page, INVITAR).click();
  await expect(boton(page, "talento.mis_postulaciones.volver_sin_cambios")).toBeInViewport({
    ratio: 1,
  });
  const dialogo = page.getByRole("dialog").last();
  expect(await dialogo.evaluate((d) => d.scrollWidth - d.clientWidth)).toBe(0);
});

for (const ancho of [375, 1280])
  test(`RF-TAL-10, EX-31: a ${ancho} px, el puesto se ve una vez`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: 812 });
    await prefiereLaLista(page);
    await abrir(page, una());
    const puesto = page.getByText("Ayudante de cocina", { exact: true });
    // En el teléfono, la ficha va en un panel que tapa la página: ahí lo dice ella.
    await expect(ancho === 375 ? page.getByRole("dialog").locator(puesto) : puesto).toHaveCount(1);
  });

/** Dos fichas en la computadora: `a` abierta, con `b` al lado para pasar a ella. */
async function conOtraAlLado(page: Page, a: Una, m: Manejos) {
  await prefiereLaLista(page);
  await page.setViewportSize({ width: 1280, height: 900 });
  const b = una({ nombre: "Lucía Ramos" });
  const s = await servir(page, [a, b], m);
  await page.goto(`${s.lista}/${a.id}`);
  await expect(elNombre(page, a)).toBeVisible();
  return b;
}

test("RF-TAL-10: un fallo que llega mientras cambia la cuenta no dice el nombre de quien postuló", async ({
  page,
}) => {
  const m: Manejos = { cuenta: id() };
  const u = una();
  await abrir(page, u, m);
  const [toque, lectura] = [retener(), retener()];
  m.toques = async (r) => {
    await toque.espera;
    await problema(r, 409, "talento.errores.postulacion_cambio");
  };
  m.leer = async (r) => {
    await lectura.espera;
    await problema(r, 404, "talento.errores.postulacion_no_encontrada");
  };
  // El marco tampoco ha leído todavía a la segunda.
  await page.route("**/api/negocio/permisos", async (r) => {
    await lectura.espera;
    await r.fulfill({ json: { permisos: [] } });
  });
  const tocada = page.waitForRequest(/\/toques$/u);
  await boton(page, "talento.postulante.para_la_proxima").click();
  await tocada;
  await entraOtra(page, m);
  await expect(page.getByText(u.nombre)).toHaveCount(0);
  const llego = page.waitForResponse(/\/toques$/u);
  toque.soltar();
  await llego;
  await page.waitForTimeout(500);
  // Se mira una vez: el mensaje se va solo, y esperar a que no esté lo escondería.
  expect(await page.getByText(u.nombre).count()).toBe(0);
  lectura.soltar();
});

test("RF-TAL-12: pasar a otra ficha apenas se responde no deja la respuesta sin enviar", async ({
  page,
}) => {
  const { espera, soltar } = retener();
  const toques: unknown[] = [];
  const m: Manejos = {
    toques: (r) => {
      toques.push(r.request().postDataJSON());
      return r.fulfill({ json: { situacion: "para_la_proxima" } });
    },
  };
  const a = una();
  const b = await conOtraAlLado(page, a, m);
  m.seguimiento = async (r, u) => {
    if (u === a) await espera;
    await r.fulfill({ json: seguimientoDe(u) });
  };
  await boton(page, "talento.postulante.para_la_proxima").click();
  await enLaLista(page, b).click();
  await expect(elNombre(page, b)).toBeVisible();
  soltar();
  await expect.poll(() => toques.length).toBe(1);
});

test("RF-TAL-12, EX-04: si con la ficha cerrada la respuesta cancelaría una entrevista, no sale y se dice", async ({
  page,
}) => {
  const { espera, soltar } = retener();
  const toques: unknown[] = [];
  const m: Manejos = {
    toques: (r) => {
      toques.push(1);
      return r.fulfill({ json: { situacion: "para_la_proxima" } });
    },
  };
  const a = una();
  const b = await conOtraAlLado(page, a, m);
  m.seguimiento = async (r, u) => {
    if (u === a) await espera;
    await r.fulfill({ json: seguimientoDe(u) });
  };
  await boton(page, "talento.postulante.para_la_proxima").click();
  await enLaLista(page, b).click();
  await expect(elNombre(page, b)).toBeVisible();
  a.entrevista = entrevista("aceptada");
  soltar();
  await expect(page.getByText(`Su respuesta a ${a.nombre} no se envió.`)).toBeVisible();
  expect(toques).toEqual([]);
});

test("RF-TAL-12: se perdió la respuesta y se toca otra vez: sale con el mismo número y no culpa a otra persona", async ({
  page,
}) => {
  const numeros: string[] = [];
  await abrir(page, una(), {
    toques: (r, u) => {
      numeros.push(r.request().postDataJSON().opId);
      if (numeros.length > 1) return r.fulfill({ json: { situacion: u.situacion } });
      Object.assign(u, { situacion: "para_la_proxima", version: 2, pasos: [] });
      return r.abort("connectionreset");
    },
  });
  await boton(page, "talento.postulante.para_la_proxima").click();
  await expect(page.getByText(t("identidad.errores.sin_red"))).toBeVisible();
  await boton(page, "talento.postulante.para_la_proxima").click();
  await expect(page.getByText(t("talento.postulante.respondida"))).toBeVisible();
  await expect(page.getByText(t("talento.errores.postulacion_cambio"))).toHaveCount(0);
  expect(numeros[1]).toBe(numeros[0]);
});

test("RF-TAL-13: un mensaje en camino no se ofrece otra vez al volver a la ficha, y si falla vuelve", async ({
  page,
}) => {
  const { espera, soltar } = retener();
  const a = una();
  const b = await conOtraAlLado(page, a, {
    mensajes: async (r) => {
      if (r.request().method() === "GET")
        return r.fulfill({ json: { mensajes: [], siguiente: null } });
      await espera;
      return r.abort("connectionreset");
    },
  });
  await suMensaje(page).fill("¿Podría venir el jueves?");
  await boton(page, "talento.conversacion.enviar").click();
  await enLaLista(page, b).click();
  await expect(elNombre(page, b)).toBeVisible();
  await enLaLista(page, a).click();
  await expect(elNombre(page, a)).toBeVisible();
  await expect(suMensaje(page)).toHaveValue("");
  const fallo = page.waitForEvent("requestfailed");
  soltar();
  await fallo;
  await enLaLista(page, b).click();
  await expect(elNombre(page, b)).toBeVisible();
  await enLaLista(page, a).click();
  await expect(suMensaje(page)).toHaveValue("¿Podría venir el jueves?");
});

test("RF-TAL-14: cerrada la ficha mientras se pone al día, la fila dice la entrevista", async ({
  page,
}) => {
  const m: Manejos = {};
  const a = una();
  const b = await conOtraAlLado(page, a, m);
  const { espera, soltar } = retener();
  m.seguimiento = async (r, u) => {
    if (u === a) await espera;
    await r.fulfill({ json: seguimientoDe(u) });
  };
  const pedida = page.waitForRequest((r) => r.url().endsWith(`${a.id}/seguimiento`));
  await invitar(page);
  await pedida;
  await enLaLista(page, b).click();
  await expect(elNombre(page, b)).toBeVisible();
  await expect(page.getByText(/^Entrevista propuesta/u)).toHaveCount(0);
  soltar();
  await expect(page.getByText(/^Entrevista propuesta/u)).toBeVisible();
});

test("RF-TAL-11: el celular que llega después de cancelar no se muestra", async ({ page }) => {
  const [celular, cancelada] = [retener(), retener()];
  await abrir(page, una({ entrevista: entrevista("aceptada") }), {
    contacto: async (r) => {
      await celular.espera;
      await r.fulfill({ json: contacto() });
    },
    cancelar: async (r) => {
      await cancelada.espera;
      await problema(r, 409, "talento.errores.no_se_respondio");
    },
  });
  await boton(page, "talento.celular.ver").click();
  await boton(page, "talento.entrevista.cancelar").click();
  await boton(page, "talento.entrevista.cancelar_si").click();
  const llego = page.waitForResponse(/\/contacto$/u);
  celular.soltar();
  await llego;
  cancelada.soltar();
  await expect(page.getByText(t("talento.errores.no_se_respondio"))).toBeVisible();
  await expect(page.getByText(CELULAR)).toHaveCount(0);
});

test("RF-TAL-14: una lectura vieja que llega tarde no borra la entrevista nueva", async ({
  page,
}) => {
  const vieja = entrevista("realizada");
  const m: Manejos = {
    contacto: (r) => problema(r, 409, "talento.errores.sin_entrevista_aceptada"),
  };
  const u = una({ entrevista: vieja });
  await abrir(page, u, m);
  const { espera, soltar } = retener();
  let lecturas = 0;
  m.seguimiento = async (r) => {
    lecturas += 1;
    if (lecturas > 1) return r.fulfill({ json: seguimientoDe(u) });
    const deAntes = seguimientoDe({ ...u, entrevista: vieja });
    await espera;
    return r.fulfill({ json: deAntes });
  };
  await boton(page, "talento.celular.ver").click();
  await expect.poll(() => lecturas).toBe(1);
  await invitar(page);
  await expect(
    laEntrevista(page).getByText(t("talento.entrevista_negocio.propuesta")),
  ).toBeVisible();
  soltar();
  await page.waitForTimeout(500);
  await expect(
    laEntrevista(page).getByText(t("talento.entrevista_negocio.propuesta")),
  ).toBeVisible();
});

test("RF-TAL-13: mientras un mensaje viaja, una frase lista no se suma a lo que ya se envió", async ({
  page,
}) => {
  const { espera, soltar } = retener();
  await abrir(page, una(), {
    mensajes: async (r) => {
      if (r.request().method() === "GET")
        return r.fulfill({ json: { mensajes: [], siguiente: null } });
      await espera;
      return r.fulfill({ status: 201, json: { id: id(), escritoEn: HOY } });
    },
  });
  const frase = boton(page, "talento.conversacion.frases_negocio.agradecer");
  await suMensaje(page).fill("Hola");
  await boton(page, "talento.conversacion.enviar").click();
  await expect(frase).toBeDisabled();
  soltar();
  await expect(suMensaje(page)).toHaveValue("");
  await expect(frase).toBeEnabled();
});

test("RF-TAL-14, EX-18: cancelada la entrevista con los motivos abiertos, el foco va a «Invitar»", async ({
  page,
}) => {
  await abrir(page, una({ entrevista: entrevista("propuesta") }));
  await boton(page, "talento.postulante.esta_vez_no").click();
  await boton(page, "talento.entrevista.cancelar").click();
  await boton(page, "talento.entrevista.cancelar_si").click();
  await expect(boton(page, INVITAR)).toBeFocused();
  await expect(page.getByRole("radio").first()).toBeVisible();
});

test("RF-TAL-12: si la entrevista llega recién al responder, el motivo elegido sigue", async ({
  page,
}) => {
  const m: Manejos = { seguimiento: (r) => r.fulfill({ status: 500, body: "" }) };
  const u = una({ entrevista: entrevista("aceptada") });
  await abrir(page, u, m);
  await boton(page, "talento.postulante.esta_vez_no").click();
  await page.getByText(t("talento.motivos.otra_persona")).click();
  m.seguimiento = (r) => r.fulfill({ json: seguimientoDe(u) });
  await boton(page, "talento.postulante.enviar_no").click();
  await boton(page, "talento.mis_postulaciones.volver_sin_cambios").click();
  await expect(page.getByRole("radio").first()).toBeChecked();
});

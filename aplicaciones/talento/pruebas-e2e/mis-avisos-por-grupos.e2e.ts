// Mis avisos como la maqueta (R43; RF-TAL-51, RF-TAL-40, RF-TAL-39): los filtros con su número, cuántas personas
// postularon y esperan, el plazo, «Ver más avisos» y copiar el enlace. La lista va simulada por filtro y por
// página: cómo se cuentan de verdad lo prueba aplicaciones/servidor/pruebas/mis-avisos-por-grupos.test.ts.
import { fechaEnPalabras, texto } from "@coddvisor/textos/pruebas";
import { expect, type Page, test } from "@playwright/test";
import {
  avisoCon,
  DIRECCION,
  puesto,
  simular,
  simularUso,
  usoDelPlan,
} from "./avisos-simulados.ts";
import { ORIGEN } from "./personas.ts";
import { revisar } from "./revisar.ts";

const PUBLICA_Y_REVISA = ["talento.publicar_avisos", "talento.revisar_postulantes"];
const OPCIONES = [
  {
    orden: 1,
    sueldo: "1300.00",
    moneda: "PEN",
    unidad: "mes",
    horasPorSemana: 48,
    diasPorSemana: 6,
    personas: 1,
  },
  {
    orden: 2,
    sueldo: "60.00",
    moneda: "PEN",
    unidad: "dia",
    horasPorSemana: 24,
    diasPorSemana: 3,
    personas: 1,
  },
];
const abierto = avisoCon({
  puesto: "Ayudante de panadería",
  opciones: OPCIONES,
  postularon: 8,
  esperanRespuesta: 4,
  leEscribieron: 1,
  diasParaVencer: 20,
});
const porVencer = avisoCon({
  puesto: "Cajera de fin de semana",
  opciones: OPCIONES.slice(0, 1),
  postularon: 0,
  esperanRespuesta: 0,
  leEscribieron: 0,
  porVencer: true,
  diasParaVencer: 1,
});
const vencido = avisoCon({
  puesto: "Repartidor",
  venceEn: "2026-11-17T12:00:00Z",
  vencido: true,
  postularon: 1,
  esperanRespuesta: 0,
  leEscribieron: 0,
});
const cerrado = avisoCon({
  puesto: "Hornero",
  situacion: "cerrado",
  venceEn: null,
  postularon: 2,
  esperanRespuesta: 0,
  leEscribieron: 0,
});
const cuentas = { abiertos: 2, porVencer: 1, cerrados: 2, todos: 4 };
const POR_GRUPO: Record<string, unknown[]> = {
  abiertos: [abierto, porVencer],
  por_vencer: [porVencer],
  cerrados: [vencido, cerrado],
  todos: [abierto, porVencer, vencido, cerrado],
};
const porGrupos = (q: URLSearchParams) => {
  const grupo = q.get("grupo") ?? "abiertos";
  return { avisos: POR_GRUPO[grupo], grupo, cuentas, siguiente: null };
};

/** La fecha como la escribe la pantalla: el año depende de cuándo corre la prueba. */
const fechaDicha = (iso: string) => fechaEnPalabras(iso, "America/Lima", new Date());
const filtro = (page: Page, clave: string, n: number) =>
  page.getByRole("radio", { name: `${texto(`talento.avisos.${clave}`)} ${n}`, exact: true });
const fila = (page: Page, de: string) => page.getByRole("row").filter({ hasText: de });
const abrirMenu = (page: Page, de: string) =>
  page.getByRole("button", { name: texto("talento.avisos.opciones", { puesto: de }) }).click();

test("RF-TAL-51: los filtros dicen cuántos hay, y al entrar se ven los abiertos", async ({
  page,
}) => {
  await simular(page, PUBLICA_Y_REVISA, porGrupos);
  await page.goto("/avisos");
  await expect(filtro(page, "abiertos", 2)).toBeChecked();
  await expect(filtro(page, "por_vencer", 1)).toBeVisible();
  await expect(filtro(page, "cerrados", 2)).toBeVisible();
  await expect(filtro(page, "todos", 4)).toBeVisible();
  await expect(page.getByRole("link", { name: "Hornero" })).toHaveCount(0);
  await filtro(page, "cerrados", 2).check();
  await expect(page.getByRole("link", { name: "Hornero" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Ayudante de panadería" })).toHaveCount(0);
});

test("RF-TAL-51, EX-12: el filtro sigue al recargar, y al abrir un aviso y volver", async ({
  page,
}) => {
  await simular(page, PUBLICA_Y_REVISA, porGrupos);
  await page.route(`**/api/talento/avisos/${cerrado.id}`, (r) => r.fulfill({ json: cerrado }));
  await page.route("**/api/negocio", (r) =>
    r.fulfill({
      json: {
        locales: [{ id: cerrado.establecimientoId, nombre: "Local" }],
        empresa: { paisCodigo: "PE" },
      },
    }),
  );
  await page.goto("/avisos");
  await filtro(page, "cerrados", 2).check();
  await expect(page).toHaveURL(/\/avisos\?grupo=cerrados$/);
  await page.reload();
  await expect(filtro(page, "cerrados", 2)).toBeChecked();
  await page.getByRole("link", { name: "Hornero" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: texto("talento.editor.titulo_editar") }),
  ).toBeVisible();
  await page.goBack();
  await expect(filtro(page, "cerrados", 2)).toBeChecked();
  // También con el enlace de la página, no solo con «Atrás».
  await page.getByRole("link", { name: "Hornero" }).click();
  await page.getByRole("link", { name: texto("talento.editor.volver") }).click();
  await expect(filtro(page, "cerrados", 2)).toBeChecked();
});

test("RF-TAL-51: tocar filtros no deja páginas para volver, y uno que no existe es como ninguno", async ({
  page,
}) => {
  await simular(page, PUBLICA_Y_REVISA, porGrupos);
  await page.goto("/cuenta");
  await page.goto("/avisos?grupo=otro");
  await expect(filtro(page, "abiertos", 2)).toBeChecked();
  await filtro(page, "cerrados", 2).check();
  await filtro(page, "todos", 4).check();
  await expect(page.getByRole("link", { name: "Repartidor" })).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/\/cuenta$/);
});

test("RF-TAL-51, EX-20: con la red lenta, cambiar de filtro no saca la pantalla ni el foco, y dice que espere", async ({
  page,
}) => {
  await simular(page, PUBLICA_Y_REVISA, porGrupos);
  await page.goto("/avisos");
  await expect(filtro(page, "abiertos", 2)).toBeChecked();
  let soltar = () => {};
  const suelta = new Promise<void>((r) => {
    soltar = r;
  });
  await page.route(
    (u) => u.pathname === "/api/talento/avisos" && u.searchParams.get("grupo") === "cerrados",
    async (r) => {
      await suelta;
      await r.fallback();
    },
  );
  await filtro(page, "cerrados", 2).check();
  await expect(filtro(page, "cerrados", 2)).toBeFocused();
  await expect(page.getByRole("main").getByText(texto("talento.cargando"))).toBeVisible();
  // Más de lo que el enrutador espera antes de poner su «Un momento» en lugar de la página.
  await page.waitForTimeout(1_500);
  await expect(page.getByRole("heading", { name: texto("talento.avisos.titulo") })).toBeVisible();
  await expect(filtro(page, "cerrados", 2)).toBeFocused();
  soltar();
  await expect(page.getByRole("link", { name: "Hornero" })).toBeVisible();
  await expect(page.getByRole("main").getByText(texto("talento.cargando"))).toHaveCount(0);
  await expect(filtro(page, "cerrados", 2)).toBeFocused();
});

/** Retiene lo que responde Mis avisos a esos pedidos hasta que se suelta. */
async function retener(page: Page, cuales: (q: URLSearchParams) => boolean) {
  let soltar = () => {};
  const suelta = new Promise<void>((r) => {
    soltar = r;
  });
  await page.route(
    (u) => u.pathname === "/api/talento/avisos" && cuales(u.searchParams),
    async (r) => {
      await suelta;
      await r.fallback();
    },
  );
  return () => soltar();
}

test("RF-TAL-51, EX-12: un filtro que llega tarde no saca a la persona de la página a la que ya fue", async ({
  page,
}) => {
  await simular(page, PUBLICA_Y_REVISA, porGrupos);
  await page.goto("/avisos");
  const soltar = await retener(page, (q) => q.get("grupo") === "cerrados");
  await filtro(page, "cerrados", 2).check();
  await page
    .getByRole("link", { name: texto("talento.marco.nombre") })
    .first()
    .click();
  await expect(page).toHaveURL(`${ORIGEN}/`);
  const llego = page.waitForResponse((r) => r.url().includes("grupo=cerrados"));
  soltar();
  await llego;
  await page.waitForTimeout(300);
  await expect(page).toHaveURL(`${ORIGEN}/`);
});

test("RF-TAL-51, RF-TAL-40: una página que llega tarde no se mete en otro filtro, y el foco va siempre a lo nuevo", async ({
  page,
}) => {
  const paginas = (q: URLSearchParams) => {
    const grupo = q.get("grupo") ?? "abiertos";
    if (grupo !== "cerrados") return porGrupos(q);
    return q.has("cursor")
      ? { avisos: [cerrado], grupo, cuentas: null, siguiente: null }
      : { avisos: [vencido], grupo, cuentas, siguiente: "c1" };
  };
  await simular(page, PUBLICA_Y_REVISA, paginas);
  await page.goto("/avisos?grupo=cerrados");
  const mas = page.getByRole("button", { name: texto("talento.avisos.mas") });
  const soltar = await retener(page, (q) => q.has("cursor"));
  await mas.click();
  await filtro(page, "abiertos", 2).check();
  await expect(page.getByRole("link", { name: "Ayudante de panadería" })).toBeVisible();
  const llego = page.waitForResponse((r) => r.url().includes("cursor=c1"));
  soltar();
  await llego;
  await page.waitForTimeout(300);
  await expect(page.getByRole("link", { name: "Hornero" })).toHaveCount(0);
  await expect(mas).toHaveCount(0);
  // Dos veces la misma página: las dos llevan el foco al primero de los que llegaron.
  for (let vez = 0; vez < 2; vez++) {
    await filtro(page, "cerrados", 2).check();
    await mas.click();
    await expect(page.getByRole("link", { name: "Hornero" })).toBeFocused();
    await filtro(page, "abiertos", 2).check();
    await expect(page.getByRole("link", { name: "Ayudante de panadería" })).toBeVisible();
  }
});

test("RF-TAL-51, EX-04: si el otro filtro no llega, lo dice, y la lista y su filtro quedan como estaban", async ({
  page,
}) => {
  await simular(page, PUBLICA_Y_REVISA, porGrupos);
  await page.goto("/avisos");
  await page.route(
    (u) => u.pathname === "/api/talento/avisos" && u.searchParams.has("grupo"),
    (r) => r.abort(),
  );
  await filtro(page, "cerrados", 2).click();
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(filtro(page, "abiertos", 2)).toBeChecked();
  await expect(page.getByRole("link", { name: "Ayudante de panadería" })).toBeVisible();
});

test("RF-TAL-51, EX-14: un filtro sin avisos lo dice y deja los botones", async ({ page }) => {
  await simular(page, PUBLICA_Y_REVISA, (q) => ({
    avisos: (q.get("grupo") ?? "abiertos") === "abiertos" ? [abierto] : [],
    grupo: q.get("grupo") ?? "abiertos",
    cuentas: { abiertos: 1, porVencer: 0, cerrados: 0, todos: 1 },
    siguiente: null,
  }));
  await page.goto("/avisos");
  await filtro(page, "por_vencer", 0).check();
  await expect(page.getByText(texto("talento.avisos.sin_por_vencer"))).toBeVisible();
  await expect(page.getByRole("table")).toHaveCount(0);
  await filtro(page, "abiertos", 1).check();
  await expect(page.getByRole("table")).toBeVisible();
});

test("RF-TAL-39: cada aviso dice cuántas personas postularon, cuántas esperan y cuántas escribieron", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await simular(page, PUBLICA_Y_REVISA, porGrupos);
  await page.goto("/avisos");
  const conGente = fila(page, "Ayudante de panadería");
  await expect(
    conGente.getByRole("cell").getByText(texto("talento.avisos.esperan", { n: "4" })),
  ).toBeVisible();
  await expect(
    conGente.getByRole("cell").getByText(texto("talento.avisos.escribio_una")),
  ).toBeVisible();
  await expect(
    conGente.getByRole("link", {
      name: texto("talento.avisos.postularon", { n: "8" }),
      exact: true,
    }),
  ).toHaveAttribute("href", `/avisos/${abierto.id}/postulaciones`);
  // Lo que se toca mide 24 px o más, también con una sola cifra (EX-18).
  const cifra = await conGente
    .getByRole("cell")
    .getByRole("link", { name: texto("talento.avisos.postularon", { n: "8" }) })
    .boundingBox();
  expect(cifra?.width).toBeGreaterThanOrEqual(24);
  // Sin nadie, un cero, y nada que esperar.
  const sinGente = fila(page, "Cajera de fin de semana");
  await expect(sinGente.getByRole("cell", { name: "0", exact: true })).toBeVisible();
  await expect(sinGente.getByText(/esperan? su respuesta/)).toHaveCount(0);
});

test("RF-TAL-39, EX-08: en el teléfono, los postulantes van debajo del puesto, con su enlace", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await simular(page, PUBLICA_Y_REVISA, porGrupos);
  await page.goto("/avisos");
  await expect(
    page.getByRole("columnheader", { name: texto("talento.avisos.postulantes") }),
  ).toBeHidden();
  const conGente = fila(page, "Ayudante de panadería").getByRole("rowheader");
  await expect(
    conGente.getByRole("link", { name: texto("talento.avisos.postularon", { n: "8" }) }),
  ).toBeVisible();
  await expect(conGente.getByText(texto("talento.avisos.esperan", { n: "4" }))).toBeVisible();
  await expect(
    fila(page, "Cajera")
      .getByRole("rowheader")
      .getByText(texto("talento.avisos.postularon", { n: "0" })),
  ).toBeVisible();
});

test("RF-TAL-51, RF-TAL-39, EX-08: la fila dice la jornada antes que el pago, cuántas opciones más hay y si nadie espera", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await simular(page, PUBLICA_Y_REVISA, porGrupos);
  await page.goto("/avisos?grupo=todos");
  await expect(
    fila(page, "Ayudante de panadería").getByText(
      "48 horas por semana, en 6 días. S/ 1,300.00 al mes, y 1 opción más",
      { exact: true },
    ),
  ).toBeVisible();
  await expect(
    fila(page, "Cajera").getByText("48 horas por semana, en 6 días. S/ 1,300.00 al mes", {
      exact: true,
    }),
  ).toBeVisible();
  // Con postulantes y nadie que espere, lo dice; sin ninguno, el cero basta.
  const nadie = texto("talento.avisos.nadie_espera");
  await expect(fila(page, "Hornero").getByRole("cell").getByText(nadie)).toBeVisible();
  await expect(fila(page, "Cajera").getByText(nadie)).toHaveCount(0);
});

test("RF-TAL-51: un borrador con la primera opción vacía dice lo que ya tiene en las otras", async ({
  page,
}) => {
  const vacia = { sueldo: null, unidad: null, horasPorSemana: null, diasPorSemana: null };
  await simular(page, PUBLICA_Y_REVISA, () => ({
    avisos: [
      avisoCon({
        puesto: "Mozo",
        situacion: "borrador",
        venceEn: null,
        direccion: null,
        opciones: [{ ...OPCIONES[0], ...vacia }, OPCIONES[1]],
      }),
    ],
    grupo: "abiertos",
    cuentas: { abiertos: 1, porVencer: 0, cerrados: 0, todos: 1 },
    siguiente: null,
  }));
  await page.goto("/avisos");
  await expect(
    fila(page, "Mozo").getByText("24 horas por semana, en 3 días. S/ 60.00 por día", {
      exact: true,
    }),
  ).toBeVisible();
});

test("RF-TAL-39: al volver a Mis avisos, los que esperan se leen de nuevo", async ({ page }) => {
  let esperan = 3;
  await page.setViewportSize({ width: 1280, height: 800 });
  await simular(page, PUBLICA_Y_REVISA, () => ({
    avisos: [{ ...abierto, esperanRespuesta: esperan, leEscribieron: 0 }],
    grupo: "abiertos",
    cuentas: { abiertos: 1, porVencer: 0, cerrados: 0, todos: 1 },
    siguiente: null,
  }));
  await page.goto("/avisos");
  await expect(
    page.getByRole("cell").getByText(texto("talento.avisos.esperan", { n: "3" })),
  ).toBeVisible();
  await page
    .getByRole("link", { name: texto("talento.marco.nombre") })
    .first()
    .click();
  esperan = 2;
  await page.goBack();
  await expect(
    page.getByRole("cell").getByText(texto("talento.avisos.esperan", { n: "2" })),
  ).toBeVisible();
});

test("RF-TAL-18, RF-TAL-39: quien solo publica no ve la columna de postulantes", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await simular(page, ["talento.publicar_avisos"], () => ({
    avisos: [{ ...abierto, postularon: null, esperanRespuesta: null, leEscribieron: null }],
    grupo: "abiertos",
    cuentas,
    siguiente: null,
  }));
  await page.goto("/avisos");
  await expect(page.getByRole("link", { name: "Ayudante de panadería" })).toBeVisible();
  await expect(
    page.getByRole("columnheader", { name: texto("talento.avisos.postulantes") }),
  ).toHaveCount(0);
});

test("RF-TAL-51, EX-18, EX-19: el estado dice el plazo, y vencido nunca dice «Abierto»", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await simular(page, PUBLICA_Y_REVISA, porGrupos);
  await page.goto("/avisos?grupo=todos");
  await expect(fila(page, "Cajera").getByText(texto("talento.avisos.vence_manana"))).toBeVisible();
  const yaVencio = fila(page, "Repartidor");
  await expect(
    yaVencio.getByText(
      texto("talento.avisos.vencio_el", { fecha: fechaDicha("2026-11-17T12:00:00Z") }),
    ),
  ).toBeVisible();
  await expect(yaVencio.getByText(texto("talento.situaciones.publicado"))).toHaveCount(0);
  await expect(
    fila(page, "Hornero").getByText(texto("talento.situaciones.cerrado"), { exact: true }),
  ).toBeVisible();
  await expect(
    fila(page, "Ayudante").getByText(texto("talento.situaciones.publicado"), { exact: true }),
  ).toBeVisible();
});

test("RF-TAL-40: «Ver más avisos» llega hasta el último, sin repetir, y los números no cambian", async ({
  page,
}) => {
  const paginas: Record<string, { avisos: unknown[]; siguiente: string | null }> = {
    "": { avisos: [vencido], siguiente: "c1" },
    // El que cambió de lugar entre dos páginas no sale dos veces.
    c1: { avisos: [vencido, cerrado], siguiente: null },
  };
  const pedidos: string[] = [];
  await simular(page, PUBLICA_Y_REVISA, (q) => {
    pedidos.push(q.toString());
    const cursor = q.get("cursor") ?? "";
    return { ...paginas[cursor], grupo: "cerrados", cuentas: cursor ? null : cuentas };
  });
  await page.goto("/avisos?grupo=cerrados");
  await page.getByRole("button", { name: texto("talento.avisos.mas") }).click();
  await expect(page.getByRole("link", { name: "Hornero" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Repartidor" })).toHaveCount(1);
  await expect(page.getByRole("button", { name: texto("talento.avisos.mas") })).toHaveCount(0);
  // El botón ya no está: el foco va al primero de los que llegaron, no al comienzo de la página.
  await expect(page.getByRole("link", { name: "Hornero" })).toBeFocused();
  await expect(filtro(page, "cerrados", 2)).toBeChecked();
  expect(pedidos.at(-1)).toBe("grupo=cerrados&cursor=c1");
});

test("RF-TAL-40, EX-04: si la página que sigue no llega, lo dice y lo que había sigue", async ({
  page,
}) => {
  await simular(page, PUBLICA_Y_REVISA, () => ({
    avisos: [abierto],
    grupo: "abiertos",
    cuentas,
    siguiente: "c1",
  }));
  await page.goto("/avisos");
  await expect(page.getByRole("link", { name: "Ayudante de panadería" })).toBeVisible();
  await page.route(
    (u) => u.pathname === "/api/talento/avisos" && u.searchParams.has("cursor"),
    (r) => r.abort(),
  );
  await page.getByRole("button", { name: texto("talento.avisos.mas") }).click();
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(page.getByRole("link", { name: "Ayudante de panadería" })).toBeVisible();
  await expect(page.getByRole("button", { name: texto("talento.avisos.mas") })).toBeEnabled();
});

test("RF-TAL-51: «Copiar el enlace» deja la dirección del aviso y lo dice; «Cómo lo ven» lleva a él", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: ORIGEN });
  await simular(page, PUBLICA_Y_REVISA, porGrupos);
  await page.goto("/avisos");
  await abrirMenu(page, "Ayudante de panadería");
  await expect(
    page.getByRole("link", { name: texto("talento.avisos.como_lo_ven") }),
  ).toHaveAttribute("href", `/aviso/${DIRECCION}`);
  await page.getByRole("button", { name: texto("talento.avisos.copiar") }).click();
  await expect(page.getByText(texto("talento.avisos.copiado"))).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    `${ORIGEN}/aviso/${DIRECCION}`,
  );
});

test("RF-TAL-51, EX-04: si el teléfono no deja copiar, muestra el enlace para copiarlo a mano", async ({
  page,
}) => {
  await simular(page, PUBLICA_Y_REVISA, porGrupos);
  await page.goto("/avisos");
  await page.evaluate(() => {
    navigator.clipboard.writeText = () => Promise.reject(new Error("sin permiso"));
  });
  await abrirMenu(page, "Ayudante de panadería");
  await page.getByRole("button", { name: texto("talento.avisos.copiar") }).click();
  const dialogo = page.getByRole("dialog", { name: texto("talento.avisos.enlace") });
  await expect(dialogo.getByText(`${ORIGEN}/aviso/${DIRECCION}`)).toBeVisible();
  await revisar(page, "Copiar el enlace a mano");
  await dialogo.getByRole("button", { name: texto("talento.avisos.cerrar_enlace") }).click();
  await expect(dialogo).toHaveCount(0);
});

test("RF-TAL-51: lo que no está a la vista no ofrece su enlace", async ({ page }) => {
  await simular(page, PUBLICA_Y_REVISA, () => ({
    avisos: [
      avisoCon({ situacion: "borrador", puesto: puesto("borrador") }),
      avisoCon({ vencido: true, puesto: puesto("vencido") }),
    ],
    grupo: "todos",
    cuentas,
    siguiente: null,
  }));
  await page.goto("/avisos");
  for (const s of ["borrador", "vencido"]) {
    await abrirMenu(page, puesto(s));
    await expect(page.getByRole("link", { name: texto("talento.avisos.abrir") })).toBeVisible();
    await expect(page.getByRole("button", { name: texto("talento.avisos.copiar") })).toHaveCount(0);
    await expect(page.getByRole("link", { name: texto("talento.avisos.como_lo_ven") })).toHaveCount(
      0,
    );
    await page.keyboard.press("Escape");
  }
});

for (const ancho of [360, 1280])
  test(`RF-TAL-51, EX-08, EX-18: Mis avisos con sus filtros cabe y se lee a ${ancho} px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: ancho, height: 800 });
    await simular(page, PUBLICA_Y_REVISA, porGrupos);
    await page.goto("/avisos?grupo=todos");
    await expect(page.getByRole("table")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      ancho,
    );
    const caja = page.getByRole("region", { name: texto("talento.avisos.titulo") });
    expect(await caja.evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0);
    await revisar(page, `Mis avisos con filtros a ${ancho}`);
  });

const usoDelMes = (page: Page, clave: string, datos: Record<string, string>) =>
  page.getByText(texto(clave, { plan: texto("talento.planes.gratis"), total: "3", ...datos }));
/** Cualquier frase del plan, diga lo que diga. */
const fraseDelPlan = (page: Page) => page.getByRole("main").getByText(/publicaciones de este mes/);

for (const ancho of [375, 1280])
  test(`RF-TAL-51, RF-TAL-05, EX-19: usó 3 de 3 dice cuándo vuelven, a ${ancho} px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: ancho, height: 800 });
    await simular(page, PUBLICA_Y_REVISA, porGrupos);
    await simularUso(page, usoDelPlan(3));
    await page.goto("/avisos");
    await expect(
      usoDelMes(page, "talento.avisos.uso_del_plan_completo", {
        usadas: "3",
        fecha: fechaDicha("2027-01-01T12:00:00Z"),
      }),
    ).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      ancho,
    );
    await revisar(page, `Mis avisos con el plan completo a ${ancho}`);
  });

test("RF-TAL-51, RF-TAL-05: con publicaciones por usar dice cuántas usó, también al cambiar de filtro, y no cuándo vuelven", async ({
  page,
}) => {
  await simular(page, PUBLICA_Y_REVISA, porGrupos);
  await simularUso(page, usoDelPlan(2));
  await page.goto("/avisos");
  const dice = usoDelMes(page, "talento.avisos.uso_del_plan", { usadas: "2" });
  await expect(dice).toBeVisible();
  // «Ver planes» va en la misma frase (RF-TAL-62).
  await expect(dice.getByRole("link", { name: "Ver planes" })).toHaveAttribute(
    "href",
    "/negocio/planes",
  );
  await filtro(page, "cerrados", 2).check();
  await expect(page.getByRole("link", { name: "Hornero" })).toBeVisible();
  await expect(dice).toBeVisible();
});

test("RF-TAL-51: si el uso del plan falla, la lista se ve sin la frase", async ({ page }) => {
  await simular(page, PUBLICA_Y_REVISA, porGrupos);
  await page.route("**/api/talento/publicaciones-del-mes", (r) =>
    r.fulfill({ status: 503, json: { clave: "identidad.errores.intente_de_nuevo", status: 503 } }),
  );
  await page.goto("/avisos");
  await expect(page.getByRole("link", { name: "Ayudante de panadería" })).toBeVisible();
  await expect(fraseDelPlan(page)).toHaveCount(0);
  await expect(page.getByRole("alert")).toHaveCount(0);
  // Sin respuesta tampoco: la lista no la espera para siempre ni inventa un cero.
  await page.route("**/api/talento/publicaciones-del-mes", (r) => r.abort());
  await page.reload();
  await expect(page.getByRole("link", { name: "Ayudante de panadería" })).toBeVisible();
  await expect(fraseDelPlan(page)).toHaveCount(0);
});

test("RF-TAL-51, EX-04: si el uso del plan se queda sin responder, la lista no lo espera", async ({
  page,
}) => {
  await simular(page, PUBLICA_Y_REVISA, porGrupos);
  // Nunca responde: ni falla ni termina.
  await page.route("**/api/talento/publicaciones-del-mes", () => {});
  await page.goto("/avisos");
  await expect(page.getByRole("link", { name: "Ayudante de panadería" })).toBeVisible();
  await expect(fraseDelPlan(page)).toHaveCount(0);
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("RF-TAL-51: con un plan que no trae publicaciones no se dice «usó 1 de 0»", async ({
  page,
}) => {
  await simular(page, PUBLICA_Y_REVISA, porGrupos);
  await simularUso(page, usoDelPlan(1, 0));
  await page.goto("/avisos");
  await expect(page.getByRole("link", { name: "Ayudante de panadería" })).toBeVisible();
  await expect(fraseDelPlan(page)).toHaveCount(0);
});

test("RF-TAL-51, RF-TAL-18: quien solo revisa no ve el uso del plan", async ({ page }) => {
  await simular(page, ["talento.revisar_postulantes"], porGrupos);
  // Aunque el servidor lo mandara.
  await simularUso(page, usoDelPlan(2));
  await page.goto("/avisos");
  await expect(page.getByRole("link", { name: "Ayudante de panadería" })).toBeVisible();
  await expect(fraseDelPlan(page)).toHaveCount(0);
});

test("RF-TAL-51, EX-14: sin ningún aviso, la pantalla enseña a publicar y no habla del plan", async ({
  page,
}) => {
  await simular(page, PUBLICA_Y_REVISA, () => ({
    avisos: [],
    grupo: "todos",
    cuentas: { abiertos: 0, porVencer: 0, cerrados: 0, todos: 0 },
    siguiente: null,
  }));
  await simularUso(page, usoDelPlan(0));
  await page.goto("/avisos");
  await expect(page.getByText(texto("talento.avisos.vacio_titulo"))).toBeVisible();
  await expect(fraseDelPlan(page)).toHaveCount(0);
});

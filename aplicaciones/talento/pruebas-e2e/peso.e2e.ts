// RF-TAL-27 y EX-20: lo que pesa cada página. Abre cada página sin caché y suma el JavaScript que baja, sin comprimir:
// el teléfono lee todos los bytes aunque la red lleve menos. El techo es un número y solo baja: 570 KiB desde R23, que
// sacó Zod de la web (medida el 20-dic-2026, pesaba 528 530 bytes, unos 516 KiB). Los 300 KiB de EX-20 quedan como
// meta sin fecha: piden partir la web. Si una página pesa más, la prueba dice cuánto y de qué archivo.
//
// El CV a toques (RF-TAL-29, R17) es una página aparte, con su entrada: sus tarjetas y lo que arma su PDF no bajan con
// ninguna otra, y él no baja el resto de Talento.
import { readdirSync } from "node:fs";
import { texto as delCv } from "@coddvisor/textos/cv";
import { expect, type Page, test } from "@playwright/test";
import cvDeLosPaises from "../src/cv/generado/cv.json" with { type: "json" };

/** El máximo de JavaScript de una página, sin comprimir, en bytes. */
const TECHO = 570 * 1024;

/** Las páginas que se abren sin cuenta. La web sale de un archivo, salvo lo de APARTE. */
const DE_LA_WEB = ["/", "/entrar", "/no-existe"] as const;
/** El CV a toques, con su propia entrada (cv.html). */
const DEL_CV = "/cv";
const PAGINAS = [...DE_LA_WEB, DEL_CV] as const;

/** Lo que usa solo quien tiene un negocio, lo registra, o es del equipo de Coddvisor: baja en su propio archivo, junto con los datos de su página. */
const APARTE = [
  { que: "el editor de avisos", archivo: "editor-de-aviso" }, // R12, S6c
  { que: "el registro de un negocio", archivo: "registro-de-negocio" }, // R36, T12
  { que: "el Inicio del negocio", archivo: "lo-del-inicio" }, // R51, T17
  { que: "Mis avisos", archivo: "lista-de-mis-avisos" }, // R43, T11
  { que: "Postulantes", archivo: "pantalla-de-postulantes" }, // R41, T11
  { que: "Su equipo", archivo: "integrantes" }, // R43, T11
  { que: "Mi negocio", archivo: "la-ficha-del-negocio" }, // R46, T20
  { que: "la revisión del equipo", archivo: "revision-del-equipo" }, // R13, T26, y los mensajes de R39
  { que: "las cifras del equipo", archivo: "las-cifras" }, // R13, T26
  { que: "el equipo de Coddvisor", archivo: "pantalla-de-equipo-de-coddvisor" }, // R44, T38
  // Una pieza del catálogo que solo usan esas pantallas viaja con ellas. Si vuelve a la primera bajada, falta el
  // «sideEffects» de paquetes/ui-web/package.json: sin él, importar una pieza las trae todas.
  { que: "la tabla del catálogo", archivo: "Tabla" }, // R44, T43
] as const;

/** El JavaScript que baja una página, sin comprimir, con el peso de cada archivo y lo que dicen todos juntos. */
async function jsDe(
  page: Page,
  ruta: string,
): Promise<{ total: number; archivos: string[]; codigo: string }> {
  const pesos = new Map<string, number>();
  const codigos: string[] = [];
  const pendientes: Promise<void>[] = [];
  page.on("response", (r) => {
    const tipo = r.headers()["content-type"] ?? "";
    if (r.request().resourceType() !== "script" && !tipo.includes("javascript")) return;
    pendientes.push(
      r.body().then((cuerpo) => {
        pesos.set(r.url(), cuerpo.length);
        codigos.push(cuerpo.toString("utf8"));
      }),
    );
  });
  await page.goto(ruta);
  await page.waitForLoadState("networkidle");
  await Promise.all(pendientes);
  const total = [...pesos.values()].reduce((suma, n) => suma + n, 0);
  return {
    total,
    archivos: [...pesos].map(([url, n]) => `${new URL(url).pathname} ${(n / 1024).toFixed(0)} KiB`),
    codigo: codigos.join("\n"),
  };
}

const dentroDelTecho = (total: number) => total <= TECHO;

for (const ruta of PAGINAS) {
  test(`RF-TAL-27 y EX-20: ${ruta} baja menos JavaScript que el techo (${(TECHO / 1024).toFixed(0)} KiB sin comprimir)`, async ({
    browser,
  }) => {
    // Un contexto nuevo: sin caché, como la primera visita.
    const contexto = await browser.newContext();
    const page = await contexto.newPage();
    const { total, archivos } = await jsDe(page, ruta);
    await contexto.close();
    expect(total, `${ruta}: ${archivos.join(", ")}`).toBeGreaterThan(100 * 1024);
    expect(
      dentroDelTecho(total),
      `${ruta} baja ${(total / 1024).toFixed(0)} KiB: ${archivos.join(", ")}`,
    ).toBe(true);
  });
}

test("RF-TAL-27: los textos de la caja del sistema no bajan con Talento", async ({ page }) => {
  const archivos: string[] = [];
  page.on("response", async (r) => {
    if (r.url().includes("/assets/index-")) archivos.push(await r.text());
  });
  await page.goto("/");
  await expect.poll(() => archivos.some((a) => a.includes("talento.marco.nombre"))).toBe(true);
  expect(archivos.filter((a) => a.includes("tesoreria.errores"))).toEqual([]);
});

for (const { que, archivo } of APARTE) {
  test(`RF-TAL-27: quien busca trabajo no descarga ${que}, que viaja en su propio archivo`, async ({
    browser,
  }) => {
    const contexto = await browser.newContext();
    const page = await contexto.newPage();
    const { archivos } = await jsDe(page, "/");
    await contexto.close();
    expect(archivos.filter((a) => a.includes(archivo))).toEqual([]);
    // Existe aparte: si vuelve a quedar dentro del programa, esto lo dice.
    const suyos = readdirSync("dist/assets").filter(
      (a) => a.startsWith(`${archivo}-`) && a.endsWith(".js"),
    );
    expect(suyos, que).toHaveLength(1);
  });
}

test("RF-TAL-27, RF-TAL-48: quien busca trabajo no descarga la lista de puestos de ningún país, que va en un archivo por país", async ({
  browser,
}) => {
  const contexto = await browser.newContext();
  const page = await contexto.newPage();
  const { archivos } = await jsDe(page, "/");
  await contexto.close();
  expect(archivos.filter((a) => /\/[A-Z]{2}-/.test(a))).toEqual([]);
  expect(readdirSync("dist/assets").filter((a) => /^PE-.*\.js$/.test(a))).toHaveLength(1);
});

/** Lo que es solo del CV: la frase de cada tarjeta de cada país, sus palabras y la letra de su PDF. */
const SOLO_DEL_CV = [
  ...Object.values(cvDeLosPaises.paises).flatMap((p) =>
    [
      ...Object.values(p.oficios).flat(),
      ...p.generales,
      ...p.primerTrabajo.flatMap((h) => h.tareas),
    ].map((t) => t.texto),
  ),
  delCv("talento.cv.error.propia_vacia"),
  "WinAnsiEncoding",
];

/** Lo que es de la web y el CV no necesita: su enrutador, quién mira, sus avisos y sus palabras. */
const SOLO_DE_LA_WEB = [
  "__TSR_",
  "/api/cuenta",
  "/api/talento/avisos",
  "talento.inicio.",
  "talento.errores.",
];

test("RF-TAL-29, RF-TAL-27: ninguna página de la web baja una tarjeta del CV ni lo que arma su PDF", async ({
  browser,
}) => {
  expect(SOLO_DEL_CV.length).toBeGreaterThan(80);
  for (const ruta of DE_LA_WEB) {
    const contexto = await browser.newContext();
    const { codigo } = await jsDe(await contexto.newPage(), ruta);
    await contexto.close();
    expect(
      SOLO_DEL_CV.filter((t) => codigo.includes(t)),
      ruta,
    ).toEqual([]);
  }
});

test("RF-TAL-29, RF-TAL-27: el CV trae todas sus tarjetas y no baja el resto de Talento", async ({
  browser,
}) => {
  const contexto = await browser.newContext();
  const { codigo } = await jsDe(await contexto.newPage(), DEL_CV);
  const { codigo: deLaWeb } = await jsDe(await contexto.newPage(), "/");
  await contexto.close();
  expect(SOLO_DEL_CV.filter((t) => !codigo.includes(t))).toEqual([]);
  // El control: si la web dejara de decirlo así, esta prueba no miraría nada.
  expect(SOLO_DE_LA_WEB.filter((t) => !deLaWeb.includes(t))).toEqual([]);
  expect(SOLO_DE_LA_WEB.filter((t) => codigo.includes(t))).toEqual([]);
});

test("RF-TAL-27 y EX-20: 100 KiB de JavaScript de más pasan el techo, así que la prueba frena el peso", async ({
  browser,
}) => {
  const contexto = await browser.newContext();
  const page = await contexto.newPage();
  // Al archivo de la web se le suman 100 KiB de comentario, como si alguien sumara una librería.
  await page.route("**/assets/*.js", async (ruta) => {
    const respuesta = await ruta.fetch();
    const cuerpo = `${await respuesta.text()}\n/*${"x".repeat(100 * 1024)}*/`;
    await ruta.fulfill({ response: respuesta, body: cuerpo });
  });
  const { total } = await jsDe(page, "/");
  await contexto.close();
  expect(dentroDelTecho(total), `con 100 KiB de más baja ${(total / 1024).toFixed(0)} KiB`).toBe(
    false,
  );
});

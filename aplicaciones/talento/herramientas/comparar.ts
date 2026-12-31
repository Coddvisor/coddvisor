// Saca cada pantalla de la web de Talento junto a su par de la maqueta que manda, prototipos/talento/ (R12, decisión 12; R59).
// No es una prueba ni corre en `pnpm verificar`: se usa al rehacer una pantalla, para ver las dos lado a lado.
//
// Uso, desde la raíz del repositorio, con la web construida (`pnpm --dir aplicaciones/talento construir`):
//
//   pnpm --dir aplicaciones/talento comparar <carpeta> [pantallas]
//
// La carpeta va fuera del repositorio. Las pantallas se piden separadas por coma («inicio,perfil»); sin
// pedir ninguna, salen todas. Para cada una deja, a 375 y a 1440 px, en claro y en oscuro:
//   web-<ancho>-<modo>-<pantalla>.png, maqueta-<ancho>-<modo>-<pantalla>.png y
//   lado-<ancho>-<modo>-<pantalla>.png (las dos juntas, la web a la izquierda).
// Al final dice qué par no abrió y por qué. Si alguno no abrió, termina con error.
//
// Cómo funciona: arranca pruebas-e2e/servidor.ts en un puerto libre, siembra pruebas-e2e/escenario.ts por
// las rutas de siempre, sirve la maqueta y entra a cada pantalla con quien corresponde.
import { readFileSync, statSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, resolve, sep } from "node:path";
import { chromium, type Page } from "@playwright/test";
import { CLAVE } from "../src/apariencia.ts";
import { arrancarElServidor } from "./servidor-de-prueba.ts";

const RAIZ = resolve(import.meta.dirname, "..", "..", "..");
const ANCHOS = [375, 1440] as const;
const MAQUETA = "prototipos/talento/index.html";
const MODOS = ["claro", "oscuro"] as const;

/** Quién abre cada pantalla: la dueña, o la persona de una situación. */
type Quien = "visita" | "duena" | "interesa";

interface Par {
  /** El nombre con que se pide y con que se guarda. */
  readonly nombre: string;
  readonly quien: Quien;
  /** La ruta de la web. Puede nombrar el aviso o la postulación del escenario. */
  readonly web: (e: Escenario) => string;
  /** Con quién se abre la maqueta («Ver como») y su ruta. */
  readonly maqueta: { readonly rol: "visita" | "persona" | "negocio"; readonly ruta: string };
}

type Escenario = Awaited<
  ReturnType<typeof import("../pruebas-e2e/escenario.ts")["sembrarEscenario"]>
>;

/** Cada pantalla de la web y su par en la maqueta. Una pantalla nueva se suma aquí. */
export const PARES: readonly Par[] = [
  { nombre: "inicio", quien: "visita", web: () => "/", maqueta: { rol: "visita", ruta: "/" } },
  {
    nombre: "inicio-de-quien-entro",
    quien: "interesa",
    web: () => "/",
    maqueta: { rol: "persona", ruta: "/" },
  },
  {
    nombre: "un-aviso",
    quien: "visita",
    web: (e) => `/trabajos/${e.aviso}`,
    maqueta: { rol: "visita", ruta: "/aviso/a1" },
  },
  {
    nombre: "entrar",
    quien: "visita",
    web: () => "/entrar",
    maqueta: { rol: "visita", ruta: "/entrar/postulante" },
  },
  {
    nombre: "para-negocios",
    quien: "visita",
    web: () => "/para-negocios",
    maqueta: { rol: "visita", ruta: "/entrar/empresa" },
  },
  {
    nombre: "cuenta",
    quien: "interesa",
    web: () => "/cuenta",
    maqueta: { rol: "persona", ruta: "/configuracion" },
  },
  {
    nombre: "perfil",
    quien: "interesa",
    web: () => "/perfil",
    maqueta: { rol: "persona", ruta: "/perfil" },
  },
  {
    nombre: "mis-postulaciones",
    quien: "interesa",
    web: () => "/mis-postulaciones",
    maqueta: { rol: "persona", ruta: "/mis-postulaciones" },
  },
  {
    nombre: "mis-avisos",
    quien: "duena",
    web: () => "/avisos",
    maqueta: { rol: "negocio", ruta: "/empresa/avisos" },
  },
  {
    nombre: "postulantes",
    quien: "duena",
    web: (e) => `/avisos/${e.aviso}/postulaciones`,
    maqueta: { rol: "negocio", ruta: "/empresa/aviso/a1" },
  },
  {
    nombre: "mi-negocio",
    quien: "duena",
    web: () => "/negocio",
    maqueta: { rol: "negocio", ruta: "/empresa/datos" },
  },
  {
    nombre: "su-equipo",
    quien: "duena",
    web: () => "/negocio/equipo",
    maqueta: { rol: "negocio", ruta: "/empresa/equipo" },
  },
];

const TIPOS: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".woff2": "font/woff2",
};

/** Sirve una carpeta en 127.0.0.1, en un puerto libre. Nada fuera de la carpeta se puede pedir. */
function servirCarpeta(carpeta: string): Promise<{ origen: string; cerrar: () => void }> {
  const servidor = createServer((pedido, respuesta) => {
    const camino = decodeURIComponent(new URL(pedido.url ?? "/", "http://local").pathname);
    let archivo = resolve(join(carpeta, camino));
    if (archivo !== carpeta && !archivo.startsWith(carpeta + sep))
      return void respuesta.writeHead(403).end();
    try {
      if (statSync(archivo).isDirectory()) archivo = join(archivo, "index.html");
      respuesta.writeHead(200, {
        "content-type": TIPOS[extname(archivo)] ?? "application/octet-stream",
      });
      respuesta.end(readFileSync(archivo));
    } catch {
      respuesta.writeHead(404).end();
    }
  });
  return new Promise((listo) =>
    servidor.listen(0, "127.0.0.1", () => {
      const direccion = servidor.address();
      const puerto = typeof direccion === "object" && direccion ? direccion.port : 0;
      listo({ origen: `http://127.0.0.1:${puerto}`, cerrar: () => servidor.close() });
    }),
  );
}

/** Los nombres de «Ver como» de la maqueta: quien busca trabajo y quien contrata. */
const VER_COMO = { visita: null, persona: "Carlos", negocio: "Rosa" } as const;

/** Elige quién mira la maqueta, en su franja de prueba, como lo haría una persona. */
async function verComo(page: Page, origen: string, rol: keyof typeof VER_COMO) {
  await page.goto(`${origen}/${MAQUETA}`);
  const quien = VER_COMO[rol];
  const elegir = page.locator('select[data-cambio="ver-como"]');
  await elegir.waitFor({ state: "attached" });
  const opciones = await elegir
    .locator("option")
    .evaluateAll((os) => os.map((o) => [o.getAttribute("value") ?? "", o.textContent ?? ""]));
  const opcion = quien === null ? opciones[0] : opciones.find(([, t]) => t?.startsWith(quien));
  if (!opcion) throw new Error(`La maqueta no tiene a ${quien} en «Ver como».`);
  await elegir.selectOption(opcion[0] as string);
}

/** Las dos capturas, una al lado de la otra, en una sola imagen. */
async function juntar(page: Page, web: Buffer, maqueta: Buffer, ancho: number): Promise<Buffer> {
  const img = (b: Buffer) =>
    `<img src="data:image/png;base64,${b.toString("base64")}" style="width:${ancho}px;display:block">`;
  await page.setViewportSize({ width: ancho * 2 + 24, height: 800 });
  await page.setContent(
    `<body style="margin:0;display:flex;gap:24px;align-items:flex-start">${img(web)}${img(maqueta)}</body>`,
  );
  return page.screenshot({ fullPage: true });
}

async function main() {
  const [carpeta, pedidas] = process.argv.slice(2);
  if (!carpeta) throw new Error("Diga en qué carpeta dejar las capturas, fuera del repositorio.");
  if (resolve(carpeta).startsWith(RAIZ + sep))
    throw new Error("La carpeta va fuera del repositorio.");
  const nombres = pedidas ? pedidas.split(",") : PARES.map((p) => p.nombre);
  const desconocidas = nombres.filter((n) => !PARES.some((p) => p.nombre === n));
  if (desconocidas.length) {
    throw new Error(
      `No conozco ${desconocidas.join(", ")}. Las pantallas son: ${PARES.map((p) => p.nombre).join(", ")}.`,
    );
  }
  await mkdir(carpeta, { recursive: true });

  const { proceso, origen } = await arrancarElServidor();
  const maqueta = await servirCarpeta(RAIZ);
  const navegador = await chromium.launch();
  const noAbrieron: string[] = [];
  try {
    // El puerto ya quedó en la variable: la prueba toma de ella su origen.
    const { sembrarEscenario, entrarComo, otraPagina } = await import(
      "../pruebas-e2e/escenario.ts"
    );
    const pagDuena = await otraPagina(navegador);
    const escenario = await sembrarEscenario(navegador, pagDuena);
    const sesiones: Record<Quien, Page | null> = { visita: null, duena: pagDuena, interesa: null };
    sesiones.visita = await otraPagina(navegador);
    sesiones.interesa = await otraPagina(navegador);
    await entrarComo(sesiones.interesa, escenario.postulaciones.meInteresa.persona);
    const lienzo = await otraPagina(navegador);

    for (const nombre of nombres) {
      const par = PARES.find((p) => p.nombre === nombre) as Par;
      const web = sesiones[par.quien] as Page;
      const paraMaqueta = await otraPagina(navegador);
      await verComo(paraMaqueta, maqueta.origen, par.maqueta.rol);
      for (const ancho of ANCHOS) {
        for (const modo of MODOS) {
          const donde = `${nombre}, ${ancho} px, ${modo}`;
          try {
            await web.setViewportSize({ width: ancho, height: 800 });
            await web.goto(`${origen}${par.web(escenario)}`);
            // La web abre en lo elegido en «Mi cuenta» (RF-TAL-43), no en el modo del equipo.
            await web.evaluate(([k, m]) => localStorage.setItem(k, m), [CLAVE, modo] as const);
            await web.reload();
            await web.waitForLoadState("networkidle");
            const aWeb = await web.screenshot({ fullPage: true });

            await paraMaqueta.setViewportSize({ width: ancho, height: 800 });
            await paraMaqueta.evaluate(
              (m) => localStorage.setItem("coddvisor-talento-apariencia", m),
              modo,
            );
            // Otra dirección cada vez: la maqueta lee la apariencia en una carga completa.
            await paraMaqueta.goto(
              `${maqueta.origen}/${MAQUETA}?par=${nombre}-${ancho}-${modo}#${par.maqueta.ruta}`,
            );
            // La franja de prueba es de la maqueta, no de Talento.
            await paraMaqueta.addStyleTag({ content: "#prueba { display: none !important; }" });
            if (await paraMaqueta.getByRole("heading", { name: "Esta página no existe" }).count())
              throw new Error(`la maqueta no tiene la ruta ${par.maqueta.ruta}`);
            await paraMaqueta.waitForTimeout(900);
            const aMaqueta = await paraMaqueta.screenshot({ fullPage: true });

            const sufijo = `${ancho}-${modo}-${nombre}`;
            await writeFile(join(carpeta, `web-${sufijo}.png`), aWeb);
            await writeFile(join(carpeta, `maqueta-${sufijo}.png`), aMaqueta);
            await writeFile(
              join(carpeta, `lado-${sufijo}.png`),
              await juntar(lienzo, aWeb, aMaqueta, ancho),
            );
          } catch (error) {
            noAbrieron.push(`${donde}: ${(error as Error).message.split("\n")[0]}`);
          }
        }
      }
      await paraMaqueta.context().close();
    }
  } finally {
    await navegador.close();
    maqueta.cerrar();
    proceso.kill();
  }
  if (noAbrieron.length) {
    console.error(`\nNo abrió:\n  ${noAbrieron.join("\n  ")}`);
    process.exitCode = 1;
  } else {
    console.log(`Listo: ${nombres.length} pantallas en ${carpeta}.`);
  }
}

await main();

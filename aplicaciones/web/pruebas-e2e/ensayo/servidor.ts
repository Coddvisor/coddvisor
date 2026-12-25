// El ensayo de la web del sistema: la web armada y el servidor del sistema, en el
// mismo origen, sobre PGlite con las migraciones de coddvisor-gestion y con el
// Google falso de las pruebas de identidad. Nunca se publica ni usa una llave real.
//
//   node pruebas-e2e/ensayo/servidor.ts [carpeta] [--abrir]
//
// La carpeta es la web armada: dist, la que se publica (de fábrica, la de las
// pruebas), o dist-ensayo, que suma la pantalla de ensayo. Con --abrir, la abre en
// el navegador: es lo que corre «pnpm --filter @coddvisor/web ensayo».
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { baseMigrada } from "@coddvisor/base/pruebas";
import {
  CLIENTE,
  iniciarGoogleFalso,
  type Perfil,
} from "@coddvisor/identidad/pruebas/google-falso";
import { sembrarGestionPeru } from "@coddvisor/pais-pe/gestion";
import { conexionPGlite } from "@coddvisor/servidor/conexion-pglite";
import { negocioDeLaFicha, personaConCuenta } from "@coddvisor/servidor/pruebas/ficha";
import { crearAppDelSistema } from "@coddvisor/servidor/sistema";
import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { Hono } from "hono";
import { puertoDeLaPrueba } from "../../../../herramientas/puerto-libre.ts";
import { ELEGIR, paginaDeElegir } from "./google.ts";
import { PERSONAS } from "./personas.ts";

const WEB = join(import.meta.dirname, "..", "..");
const [carpeta = "dist"] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const ARMADA = join(WEB, carpeta);
const PUERTO = puertoDeLaPrueba("WEB_E2E_PUERTO");
const ORIGEN = `http://localhost:${PUERTO}`;

const google = await iniciarGoogleFalso();
// Lo que el servidor pide a Google llega al Google falso.
globalThis.fetch = google.fetch;

// Las llaves nacen con el ensayo y se van con él.
const nueva = (cual: string) => `${cual}-del-ensayo-${crypto.randomUUID()}`;
const entorno = {
  GESTION_ORIGEN: ORIGEN,
  GESTION_AUTENTICACION_SECRETO: nueva("secreto"),
  GESTION_PORTERO_LLAVE: nueva("llave-del-portero"),
  GESTION_BORRADORES_SECRETO: nueva("secreto-de-los-borradores"),
  GESTION_PEDIR_ACCESO: "https://www.coddvisor.com/#contacto",
  GOOGLE_CLIENTE_ID: CLIENTE,
  GOOGLE_CLIENTE_SECRETO: nueva("secreto-del-cliente"),
  SEGUNDO_PASO_LLAVE: nueva("llave-del-segundo-paso"),
  BASE_DE_DATOS_URL: "postgres://no-se-usa",
  BASE_DE_DATOS_URL_AUTENTICACION: "postgres://no-se-usa",
  BASE_DE_DATOS_CONEXIONES: 2,
  BASE_DE_DATOS_SEGUNDOS_POR_CONSULTA: 8,
  PUERTO,
};

const resumen = async (texto: string) =>
  Buffer.from(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto))).toString(
    "hex",
  );
const pg = await baseMigrada("gestion");
await pg.query("select portero.poner_llave_de($1, 'sistema')", [
  await resumen(entorno.GESTION_PORTERO_LLAVE),
]);
await sembrarGestionPeru((q, v) => pg.query(q, [...v]));

// Las personas y sus negocios, antes de abrir la conexión del servidor: aquí
// todavía se escribe como dueña de la base.
const base = {
  dueno: async <T>(q: string, v: unknown[] = []) => (await pg.query<T>(q, v)).rows,
};
const perfiles = new Map<string, Perfil>();
for (const [clave, p] of Object.entries(PERSONAS)) {
  const perfil = { sub: `ensayo-${clave}`, email: p.correo, email_verified: true, name: p.nombre };
  perfiles.set(clave, perfil);
  if (!p.tieneCuenta) continue;
  const persona = await personaConCuenta(base, { p: perfil, cuenta: crypto.randomUUID() });
  for (const n of p.negocios) await negocioDeLaFicha(base, persona, n);
}

const api = crearAppDelSistema({ entorno, conexion: await conexionPGlite(pg) });
const indice = readFileSync(join(ARMADA, "index.html"), "utf8");
const app = new Hono();

// El viaje a Google: en vez de a accounts.google.com, a la página de este ensayo.
app.post("/api/auth/sign-in/social", async (c) => {
  const r = await api.fetch(c.req.raw);
  if (!r.ok) return r;
  const cuerpo = (await r.json()) as { url: string };
  const estado = new URL(cuerpo.url).searchParams.get("state") ?? "";
  const cabeceras = new Headers(r.headers);
  cabeceras.delete("content-length");
  return new Response(
    JSON.stringify({ ...cuerpo, url: `${ELEGIR}?${new URLSearchParams({ state: estado })}` }),
    { status: r.status, headers: cabeceras },
  );
});
app.get(ELEGIR, (c) => c.html(paginaDeElegir(c.req.query("state") ?? "")));
app.get(`${ELEGIR}/:que`, (c) => {
  const que = c.req.param("que");
  const perfil = perfiles.get(que);
  const vuelta = new URLSearchParams({ state: c.req.query("state") ?? "" });
  if (que === "cancelar") vuelta.set("error", "access_denied");
  // Un código que Google no reconoce: la vuelta no trae a nadie.
  else vuelta.set("code", perfil ? google.codigoPara(perfil) : "codigo-que-no-existe");
  return c.redirect(`/api/auth/callback/google?${vuelta}`);
});

app.all("/api/*", (c) => api.fetch(c.req.raw));
app.use("/assets/*", serveStatic({ root: relative(process.cwd(), ARMADA) || "." }));
// Cualquier otra página es la web: la elige su enrutador.
app.get("*", (c) => c.html(indice));

const ABRIR: Partial<Record<NodeJS.Platform, string>> = { darwin: "open", win32: "explorer" };

serve({ fetch: app.fetch, port: PUERTO, hostname: "localhost" }, () => {
  if (!process.argv.includes("--abrir")) return;
  console.log(`El ensayo está en ${ORIGEN}. Ábralo en Chrome o en Edge. Se apaga con Ctrl+C.`);
  spawn(ABRIR[process.platform] ?? "xdg-open", [ORIGEN], { stdio: "ignore" }).on("error", () => {});
});

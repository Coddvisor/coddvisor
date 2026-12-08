// El servidor de la prueba de punta a punta: la web construida (dist/) y el
// servidor de verdad en el mismo origen, sobre PGlite con todas las
// migraciones y con el Google falso de las pruebas de identidad. Solo para
// pruebas: nunca se despliega, nunca usa una credencial real.
//
// Además de /api, atiende rutas que solo existen aquí: dos para que la prueba
// maneje al Google falso, /__prueba/codigo (el código de un solo uso de un
// perfil) y /__prueba/google-caido (Google deja de responder), y
// /__prueba/equipo, que suma una cuenta de prueba al equipo de Coddvisor, y
// /__prueba/plan, que pasa el negocio de una dueña de prueba a otro plan: lo
// que en la vida real hacen el equipo y quien cobra, fuera del servidor.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { baseMigrada } from "@coddvisor/base/pruebas";
import {
  CLIENTE,
  iniciarGoogleFalso,
  type Perfil,
} from "@coddvisor/identidad/pruebas/google-falso";
import { consultaFalsaDelRuc, sembrarPeru } from "@coddvisor/pais-pe";
import { crearApp } from "@coddvisor/servidor";
import { conexionPGlite } from "@coddvisor/servidor/conexion";
import { entradaDeTalento } from "@coddvisor/servidor/talento";
import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { Hono } from "hono";
import { ORIGEN, PERSONAS, PUERTO } from "./personas.ts";

const resumen = async (texto: string) =>
  Buffer.from(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto))).toString(
    "hex",
  );

const google = await iniciarGoogleFalso();
// Lo que el servidor pide a Google llega al Google falso.
globalThis.fetch = google.fetch;

const llave = `llave-del-portero-de-la-prueba-${crypto.randomUUID()}`;
const pg = await baseMigrada();
await pg.query("select portero.poner_llave($1)", [await resumen(llave)]);
for (const { correo } of Object.values(PERSONAS))
  await pg.query(
    "insert into control.alta_permitida (id, correo, vigente_desde) values (nucleo.uuid_nuevo(), $1, now() - interval '1 minute')",
    [correo],
  );
await sembrarPeru((q, v) => pg.query(q, [...v]));
const conexion = await conexionPGlite(pg);

const entorno = {
  TALENTO_ORIGEN: ORIGEN,
  AUTENTICACION_SECRETO: `secreto-de-la-prueba-${crypto.randomUUID()}`,
  GOOGLE_CLIENTE_ID: CLIENTE,
  GOOGLE_CLIENTE_SECRETO: "secreto-del-cliente-de-prueba",
  PORTERO_LLAVE: llave,
  SEGUNDO_PASO_LLAVE: `llave-del-segundo-paso-de-la-prueba-${crypto.randomUUID()}`,
  BASE_DE_DATOS_URL: "postgres://no-se-usa",
  BASE_DE_DATOS_URL_AUTENTICACION: "postgres://no-se-usa",
  PUERTO,
  REPORTES_POR_IP_POR_HORA: 30,
  CABECERA_DE_LA_IP: "cf-connecting-ip",
};
// El origen de la prueba es http://localhost: Chromium lo trata como seguro y
// acepta la cookie __Host- con Secure, igual que en https.
// La consulta del RUC es la falsa del Perú: responde por los RUC de prueba.
const api = crearApp({
  entorno,
  conexion,
  aplicacion: entradaDeTalento(entorno),
  consultas: { PE: consultaFalsaDelRuc() },
});

const DIST = join(import.meta.dirname, "..", "dist");
const indice = readFileSync(join(DIST, "index.html"), "utf8");

const app = new Hono();
app.post("/__prueba/codigo", async (c) =>
  c.json({ codigo: google.codigoPara((await c.req.json()) as Perfil) }),
);
app.post("/__prueba/google-caido", async (c) => {
  google.caido = ((await c.req.json()) as { caido: boolean }).caido;
  return c.json({ caido: google.caido });
});
app.post("/__prueba/equipo", async (c) => {
  const { correo } = (await c.req.json()) as { correo: string };
  // Solo las personas inventadas de la prueba, y como dueño de la base de prueba.
  if (!Object.values(PERSONAS).some((p) => p.correo === correo)) return c.json({}, 400);
  await pg.exec("reset role");
  try {
    await pg.query(
      "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde) select nucleo.uuid_nuevo(), id, 'revisor', now() - interval '1 minute' from control.cuenta where correo = $1",
      [correo],
    );
  } finally {
    await pg.exec("set role coddvisor_autenticacion");
  }
  return c.json({ correo });
});
app.post("/__prueba/plan", async (c) => {
  const { correo, plan } = (await c.req.json()) as { correo: string; plan: string };
  // Solo el negocio donde una persona inventada de la prueba es la principal.
  if (!Object.values(PERSONAS).some((p) => p.correo === correo)) return c.json({}, 400);
  await pg.exec("reset role");
  try {
    await pg.query(
      "insert into configuracion.plan_del_negocio (tenant_id, id, plan_codigo, vigente_desde) select m.tenant_id, nucleo.uuid_nuevo(), $2, now() - interval '1 minute' from identidad.membresia m join control.cuenta c on c.id = m.cuenta_id where c.correo = $1 and m.principal",
      [correo, plan],
    );
  } finally {
    await pg.exec("set role coddvisor_autenticacion");
  }
  return c.json({ correo, plan });
});
app.all("/api/*", (c) => api.fetch(c.req.raw));
app.use("/assets/*", serveStatic({ root: DIST }));
// Cualquier otra página es la web: la elige su enrutador.
app.get("*", (c) => c.html(indice));

serve({ fetch: app.fetch, port: PUERTO, hostname: "localhost" });

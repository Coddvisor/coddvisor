// El servidor de la prueba de punta a punta: la web construida (dist/) y el
// servidor de verdad en el mismo origen, sobre PGlite con todas las
// migraciones y con el Google falso de las pruebas de identidad. Solo para
// pruebas: nunca se despliega, nunca usa una credencial real.
//
// Además de /api, atiende rutas que solo existen aquí: dos para que la prueba
// maneje al Google falso, /__prueba/codigo (el código de un solo uso de un
// perfil) y /__prueba/google-caido (Google deja de responder), y
// /__prueba/equipo, que suma una cuenta de prueba al equipo de Coddvisor (y, si
// se le pide, deja su entrada como de hace unas horas),
// /__prueba/equipo-que-invita, que enciende o apaga que quien administra sume
// gente y dice cuántas invitaciones salen por día, /__prueba/otro-codigo, que deja
// dar otro código sin esperar medio minuto, /__prueba/invitacion-vencida, que pasa
// los días de una invitación al equipo,
// /__prueba/plan, que pasa el negocio de una dueña de prueba a otro plan, y
// /__prueba/ruc y /__prueba/ruc-caida, que cambian lo que responde la consulta
// falsa del RUC, y /__prueba/razones-sociales, que hace la carga del día: lo
// que en la vida real hacen el equipo, quien cobra y la SUNAT, fuera del
// servidor. El correo de los códigos también es falso y nace apagado, como en
// producción mientras no haya llave: /__prueba/correo lo enciende o lo apaga, y
// /__prueba/buzon da el último código que le llegó a una persona de prueba.
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { appQueVale, baseMigrada, MIRAR_RAZONES_SOCIALES } from "@coddvisor/base/pruebas";
import { correoFalso } from "@coddvisor/correo/pruebas";
import {
  CLIENTE,
  iniciarGoogleFalso,
  type Perfil,
} from "@coddvisor/identidad/pruebas/google-falso";
import {
  consultaFalsaDelRuc,
  esRucDePrueba,
  type SituacionDelRuc,
  sembrarDistritos,
  sembrarPeru,
} from "@coddvisor/pais-pe";
import { crearApp } from "@coddvisor/servidor";
import { conexionPGlite } from "@coddvisor/servidor/conexion-pglite";
import { entradaDeTalento } from "@coddvisor/servidor/talento";
import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { Hono } from "hono";
import { build } from "vite";
import { SEGURIDAD_DE_LAS_PAGINAS } from "../../../sistema/aplicaciones/repartidor/configuracion.ts";
import { paginasLegales } from "../paginas-legales/complemento.ts";
import { ORIGEN, PERSONAS, PUERTO } from "./personas.ts";
import { PERSONAS_DE_LAS_RUTAS } from "./personas-de-las-rutas.ts";

const resumen = async (texto: string) =>
  Buffer.from(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto))).toString(
    "hex",
  );

/** Todas las personas inventadas de la prueba, de personas.ts y de personas-de-las-rutas.ts. */
const PERSONAS_DE_PRUEBA = [...Object.values(PERSONAS), ...Object.values(PERSONAS_DE_LAS_RUTAS)];

const google = await iniciarGoogleFalso();
// Lo que el servidor pide a Google llega al Google falso.
globalThis.fetch = google.fetch;

const llave = `llave-del-portero-de-la-prueba-${crypto.randomUUID()}`;
const pg = await baseMigrada();
await pg.query("select portero.poner_llave($1)", [await resumen(llave)]);
for (const { correo } of PERSONAS_DE_PRUEBA)
  await pg.query(
    "insert into control.alta_permitida (id, correo, vigente_desde) values (nucleo.uuid_nuevo(), $1, now() - interval '1 minute')",
    [correo],
  );
await sembrarPeru((q, v) => pg.query(q, [...v]));
await sembrarDistritos((q, v) => pg.query(q, [...v]));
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
  // Donde opera Talento: sin él, el equipo no ve sus cifras (RF-TAL-24).
  TALENTO_PAIS: "PE",
  REPORTES_POR_IP_POR_HORA: 30,
  VISITAS_POR_IP_POR_HORA: 300,
  INVITACIONES_POR_IP_POR_HORA: 10_000,
  CABECERA_DE_LA_IP: "cf-connecting-ip",
  BASE_DE_DATOS_CONEXIONES: 2,
  BASE_DE_DATOS_SEGUNDOS_POR_CONSULTA: 8,
};
// El origen de la prueba es http://localhost: Chromium lo trata como seguro y
// acepta la cookie __Host- con Secure, igual que en https.
// La consulta del RUC es la falsa del Perú: responde por los RUC de prueba.
const consultaDelRuc = consultaFalsaDelRuc();
const correo = correoFalso();
correo.fallaCon("apagado");
const api = crearApp({
  correo,
  entorno,
  conexion,
  aplicacion: entradaDeTalento(entorno),
  consultas: { PE: consultaDelRuc },
});

const DIST = join(import.meta.dirname, "..", "dist");
const indice = readFileSync(join(DIST, "index.html"), "utf8");
// El CV a toques, su propia página (R17). La puerta la sirve en /cv, sin su .html, y con su política de seguridad.
const elCv = readFileSync(join(DIST, "cv.html"), "utf8");

// Las páginas legales, con los documentos de prueba: el registro real está vacío y
// no publica ninguna. Las arma la misma compilación de la web (vite.config.ts), en
// una carpeta aparte, para no tocar dist/, que comparten los dos trozos.
const LEGALES = mkdtempSync(join(tmpdir(), "talento-legales-"));
await build({
  root: join(import.meta.dirname, ".."),
  logLevel: "error",
  build: { outDir: LEGALES },
  plugins: [
    paginasLegales(
      join(import.meta.dirname, "../../../paquetes/textos/pruebas/documentos-de-prueba"),
    ),
  ],
});

const app = new Hono();
app.post("/__prueba/codigo", async (c) =>
  c.json({ codigo: google.codigoPara((await c.req.json()) as Perfil) }),
);
app.post("/__prueba/google-caido", async (c) => {
  google.caido = ((await c.req.json()) as { caido: boolean }).caido;
  return c.json({ caido: google.caido });
});
app.post("/__prueba/correo", async (c) => {
  const { encendido } = (await c.req.json()) as { encendido: boolean };
  correo.fallaCon(encendido ? null : "apagado");
  return c.json({ encendido });
});
app.post("/__prueba/buzon", async (c) => {
  const { correo: para } = (await c.req.json()) as { correo: string };
  const suyo = correo.enviados.findLast((e) => e.para === para);
  return c.json({ codigo: suyo?.texto.match(/\b\d{6}\b/)?.[0] ?? null });
});
app.post("/__prueba/equipo", async (c) => {
  const {
    correo,
    rol = "revisor",
    horas = 0,
  } = (await c.req.json()) as { correo: string; rol?: string; horas?: number };
  // Solo las personas inventadas de la prueba, y como dueño de la base de prueba.
  if (!PERSONAS_DE_PRUEBA.some((p) => p.correo === correo)) return c.json({}, 400);
  await pg.exec("reset role");
  try {
    // Quien ya es del equipo no entra dos veces: se vuelve a llamar para envejecer una sesión nueva.
    await pg.query(
      "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen) select nucleo.uuid_nuevo(), c.id, $2, now() - interval '1 minute', 'talento', 'piso' from control.cuenta c where c.correo = $1 and not exists (select 1 from control.equipo_coddvisor e where e.cuenta_id = c.id and e.rol_del_equipo = $2)",
      [correo, rol],
    );
    // Con horas, sus sesiones quedan como nacidas hace tanto: una entrada reciente con Google abre
    // la revisión sin el código (RF-TAL-06). La hora la ponen los sellos de la base: se apagan un momento.
    if (horas > 0) {
      await pg.exec("alter table control.sesion disable trigger sello");
      await pg.query(
        "update control.sesion s set creado_en = now() - make_interval(hours => $2) from control.cuenta c where c.id = s.cuenta_id and c.correo = $1",
        [correo, horas],
      );
      await pg.exec("alter table control.sesion enable trigger sello");
    }
  } finally {
    await pg.exec("set role coddvisor_autenticacion");
  }
  return c.json({ correo });
});
app.post("/__prueba/app-que-vale", async (c) => {
  const { correo } = (await c.req.json()) as { correo: string };
  // Pasaron las horas de espera de su app de códigos (RF-NEG-15): ya da accesos.
  if (!PERSONAS_DE_PRUEBA.some((p) => p.correo === correo)) return c.json({}, 400);
  await pg.exec("reset role");
  try {
    const { rows } = await pg.query<{ id: string }>(
      "select id from control.cuenta where correo = $1",
      [correo],
    );
    if (!rows[0]) return c.json({}, 404);
    await pg.exec(appQueVale(rows[0].id));
  } finally {
    await pg.exec("set role coddvisor_autenticacion");
  }
  return c.json({ correo });
});
app.post("/__prueba/equipo-que-invita", async (c) => {
  // Lo que en la vida real es una migración: de fábrica ningún rol suma gente (RF-TAL-52).
  const { enciende, porDia } = (await c.req.json()) as { enciende: boolean; porDia: number };
  await pg.exec("reset role");
  try {
    await pg.query(
      enciende
        ? "insert into control.parte_del_rol_del_equipo (rol_codigo, parte, vigente_desde) select 'administrador', 'sumar_al_equipo', now() where not exists (select 1 from control.parte_del_rol_del_equipo where parte = 'sumar_al_equipo' and vigente_hasta is null)"
        : "update control.parte_del_rol_del_equipo set vigente_hasta = now() where parte = 'sumar_al_equipo' and vigente_hasta is null",
    );
    await pg.query(
      "update identidad.regla set valor = $1 where clave = 'identidad.invitaciones_al_equipo_por_dia'",
      [porDia],
    );
  } finally {
    await pg.exec("set role coddvisor_autenticacion");
  }
  return c.json({ enciende, porDia });
});
app.post("/__prueba/otro-codigo", async (c) => {
  const { correo } = (await c.req.json()) as { correo: string };
  // Cada código sirve una vez y cambia cada 30 segundos: así una prueba da varios seguidos sin esperar.
  if (!PERSONAS_DE_PRUEBA.some((p) => p.correo === correo)) return c.json({}, 400);
  await pg.exec("reset role");
  try {
    await pg.query(
      "update control.segundo_paso s set ultimo_paso = 0 from control.cuenta c where c.id = s.cuenta_id and c.correo = $1 and s.estado = 'activo'",
      [correo],
    );
  } finally {
    await pg.exec("set role coddvisor_autenticacion");
  }
  return c.json({ correo });
});
app.post("/__prueba/invitacion-vencida", async (c) => {
  const { id } = (await c.req.json()) as { id: string };
  await pg.exec("reset role");
  try {
    await pg.query(
      "update control.invitacion_al_equipo set vence_en = now() - interval '1 minute' where id = $1",
      [id],
    );
  } finally {
    await pg.exec("set role coddvisor_autenticacion");
  }
  return c.json({ id });
});
app.post("/__prueba/plan", async (c) => {
  const { correo, plan } = (await c.req.json()) as { correo: string; plan: string };
  // Solo el negocio donde una persona inventada de la prueba es la principal.
  if (!PERSONAS_DE_PRUEBA.some((p) => p.correo === correo)) return c.json({}, 400);
  await pg.exec("reset role");
  try {
    await pg.query(
      "insert into configuracion.plan_del_negocio (tenant_id, id, plan_codigo, vigente_desde) select m.tenant_id, nucleo.uuid_nuevo(), $2, now() - interval '1 minute' from identidad.membresia m join control.cuenta c on c.id = m.cuenta_id where c.correo = $1 and m.es_principal",
      [correo, plan],
    );
  } finally {
    await pg.exec("set role coddvisor_autenticacion");
  }
  return c.json({ correo, plan });
});
app.post("/__prueba/ruc", async (c) => {
  const { ruc, situacion } = (await c.req.json()) as { ruc: string; situacion: SituacionDelRuc };
  // Solo los RUC inventados de la prueba.
  if (!esRucDePrueba(ruc)) return c.json({}, 400);
  consultaDelRuc.poner(ruc, situacion);
  return c.json({ ruc, situacion });
});
app.post("/__prueba/ruc-caida", async (c) => {
  const { caida } = (await c.req.json()) as { caida: boolean };
  consultaDelRuc.caida(caida);
  return c.json({ caida });
});
app.post("/__prueba/razones-sociales", async (c) => {
  await pg.exec("reset role");
  try {
    await pg.exec(MIRAR_RAZONES_SOCIALES);
  } finally {
    await pg.exec("set role coddvisor_autenticacion");
  }
  return c.json({});
});
app.all("/api/*", (c) => api.fetch(c.req.raw));
app.use("/assets/*", serveStatic({ root: DIST }));
// Lo que solo usan las páginas legales (su copia de los logos) y ellas.
app.use("/assets/*", serveStatic({ root: LEGALES }));
for (const pagina of ["privacidad", "terminos"])
  app.get(`/${pagina}/`, (c) => c.html(readFileSync(join(LEGALES, pagina, "index.html"), "utf8")));
app.get("/cv", (c) => c.html(elCv, 200, { ...SEGURIDAD_DE_LAS_PAGINAS }));
// Cualquier otra página es la web: la elige su enrutador.
app.get("*", (c) => c.html(indice));

serve({ fetch: app.fetch, port: PUERTO, hostname: "localhost" });

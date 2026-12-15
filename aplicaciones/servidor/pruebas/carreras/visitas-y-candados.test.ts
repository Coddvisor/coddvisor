// RF-TAL-24 (R13, solicitud 2, decisión 1), revisión adversaria: la ruta de
// visitas y los candados, sobre la imagen de Supabase. El plan dice que cada
// visita espera un candado a lo sumo 200 ms y que nadie espera al contador.
// Estas pruebas fallan hoy:
// 1. La ruta lee empleo.origen_de_visita fuera de empleo.anotar_visita, con la
//    espera de la transacción (ESPERA_POR_UN_CANDADO, 3 s), no la de 200 ms:
//    una migración que altera el catálogo de orígenes la frena 3 s.
// 2. Mientras espera, la visita ocupa una de las 2 conexiones de la copia
//    (BASE_DE_DATOS_CONEXIONES): dos visitas dejan sin conexión al resto de la
//    API.
// 3. Con la fila más usada trabada, las esperas de 200 ms también ocupan las
//    conexiones: diez visitas frenan cerca de un segundo un pedido ajeno.
// Cada prueba fuerza el orden con un candado que toma antes y suelta al final.
import { crearFrenoPorIp } from "@coddvisor/empleo/servidor";
import { sembrarPeru } from "@coddvisor/pais-pe";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { crearApp } from "../../src/app.ts";
import { type Conexion, conexionPostgres } from "../../src/conexion.ts";
import { entornoDePrueba, ORIGEN } from "../apoyo.ts";
import { type BaseDeSupabase, baseDeSupabase } from "./supabase.ts";

const CELULAR =
  "Mozilla/5.0 (Linux; Android 14; SM-A155M) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";

let b: BaseDeSupabase;
let conexion: Conexion;
let app: ReturnType<typeof crearApp>;

beforeAll(async () => {
  const entorno = { ...entornoDePrueba(), TALENTO_PAIS: "PE" };
  b = await baseDeSupabase(entorno);
  await sembrarPeru((q, v) => b.dueno.unsafe(q, v as never[]));
  const url = `postgres://prueba_servidor:prueba@${b.base}`;
  const urlAutenticacion = `postgres://prueba_autenticacion:prueba@${b.base}`;
  // Las conexiones de la copia, como en arranque.ts y edge/servir.ts.
  conexion = await conexionPostgres(url, urlAutenticacion, {
    conexiones: entorno.BASE_DE_DATOS_CONEXIONES,
  });
  app = crearApp({
    entorno: {
      ...entorno,
      BASE_DE_DATOS_URL: url,
      BASE_DE_DATOS_URL_AUTENTICACION: urlAutenticacion,
    },
    conexion,
    frenoDeVisitas: crearFrenoPorIp(100_000),
  });
});
afterAll(async () => {
  await conexion?.cerrar();
  await b?.dueno.end();
  await b?.contenedor.stop();
});

/** Una visita de la web real, directa, desde un celular. */
async function visitar(): Promise<Response> {
  return app.request(new URL("/api/talento/visitas", ORIGEN).toString(), {
    method: "POST",
    headers: {
      origin: ORIGEN,
      "user-agent": CELULAR,
      "cf-connecting-ip": `198.51.100.${Math.floor(Math.random() * 250) + 1}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({ pagina: "avisos" }),
  });
}

/** Un pedido ajeno al contador que también usa la base. */
async function cronometrarCatalogos(): Promise<{ status: number; ms: number }> {
  const t0 = performance.now();
  const r = await app.request(new URL("/api/talento/publico/catalogos", ORIGEN).toString());
  return { status: r.status, ms: performance.now() - t0 };
}

/** Espera a que n conexiones distintas esperen un candado. */
async function esperarEsperas(n: number) {
  for (let i = 0; i < 400; i++) {
    const [f] = await b.dueno<{ n: number }[]>`
      select count(distinct pid)::int as n from pg_locks where not granted`;
    if ((f?.n ?? 0) >= n) return;
    await new Promise((r) => setTimeout(r, 25));
  }
  throw new Error(`No llegaron ${n} esperas`);
}

describe("RF-TAL-24: una visita espera un candado a lo sumo 200 ms (decisión 1)", () => {
  it("RF-TAL-24: con el catálogo de orígenes trabado por una migración, la visita responde sin esperar más que su candado", async () => {
    // Lo que toma un «alter table empleo.origen_de_visita» de una migración
    // hasta su commit (lock_timeout 1s para tomarlo, statement_timeout 30s).
    const migracion = await b.dueno.reserve();
    try {
      await migracion`begin`;
      await migracion`lock table empleo.origen_de_visita in access exclusive mode`;
      const t0 = performance.now();
      const r = await visitar();
      const ms = performance.now() - t0;
      expect(r.status).toBe(204);
      // Hoy tarda unos 3000 ms: la lectura del catálogo en rutas.ts no corre
      // con los 200 ms de empleo.anotar_visita sino con los 3 s de la transacción.
      expect(ms).toBeLessThan(1000);
    } finally {
      await migracion`rollback`;
      migracion.release();
    }
  });

  it("RF-TAL-24: con el catálogo de orígenes trabado, dos visitas no dejan sin conexión al resto de la API", async () => {
    const migracion = await b.dueno.reserve();
    try {
      await migracion`begin`;
      await migracion`lock table empleo.origen_de_visita in access exclusive mode`;
      const visitas = Promise.all([visitar(), visitar()]);
      await esperarEsperas(2);
      const ajeno = await cronometrarCatalogos();
      expect(ajeno.status).toBe(200);
      // Hoy tarda unos 3000 ms: las dos conexiones de la copia esperan el candado.
      expect(ajeno.ms).toBeLessThan(1000);
      await visitas;
    } finally {
      await migracion`rollback`;
      migracion.release();
    }
  });
});

// RF-TAL-05: dos publicaciones a la vez no gastan juntas la última del mes.
// Un candado del negocio (pg_advisory_xact_lock) ordena las dos: la segunda
// cuenta lo que ya gastó la primera. Para que la carrera ocurra siempre, la
// prueba toma antes el mismo candado y lo suelta cuando las dos esperan.
// Corre sobre la imagen de Supabase (PostgreSQL 17), la de la base real.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { consultaFalsaDelRuc, rucDePrueba, sembrarPeru } from "@coddvisor/pais-pe";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { crearApp } from "../../src/app.ts";
import { type Conexion, conexionPostgres } from "../../src/conexion.ts";
import {
  entornoDePrueba,
  IDENTIFICADORES_DE_PRUEBA,
  Navegador,
  negocioEnPeru,
  perfil,
  permitirAlta,
} from "../apoyo.ts";
import { type BaseDeSupabase, baseDeSupabase } from "./supabase.ts";

let b: BaseDeSupabase;
let conexion: Conexion;
let google: GoogleFalso;
let app: ReturnType<typeof crearApp>;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  const entorno = entornoDePrueba();
  b = await baseDeSupabase(entorno);
  await sembrarPeru((q, v) => b.dueno.unsafe(q, v as never[]));
  const url = `postgres://prueba_servidor:prueba@${b.base}`;
  const urlAutenticacion = `postgres://prueba_autenticacion:prueba@${b.base}`;
  conexion = await conexionPostgres(url, urlAutenticacion);
  app = crearApp({
    identificadores: IDENTIFICADORES_DE_PRUEBA,
    entorno: {
      ...entorno,
      BASE_DE_DATOS_URL: url,
      BASE_DE_DATOS_URL_AUTENTICACION: urlAutenticacion,
    },
    conexion,
    consultas: { PE: consultaFalsaDelRuc() },
  });
});

afterAll(async () => {
  vi.unstubAllGlobals();
  await conexion?.cerrar();
  await b?.dueno.end();
  await b?.contenedor.stop();
  await google?.cerrar();
});

async function esperarCandados(n: number) {
  for (let i = 0; i < 400; i++) {
    const [f] = await b.dueno<{ n: number }[]>`
      select count(distinct pid)::int as n from pg_locks where not granted and locktype = 'advisory'`;
    if ((f?.n ?? 0) >= n) return;
    await new Promise((r) => setTimeout(r, 25));
  }
  throw new Error(`No llegaron ${n} esperas al candado del negocio`);
}

describe("RF-TAL-05: dos publicaciones a la vez", () => {
  it("RF-TAL-05: con una publicación disponible en el mes, de dos a la vez una sale y la otra se rechaza", async () => {
    const p = perfil();
    await permitirAlta((q, v) => b.dueno.unsafe(q, v as never[]), p.email);
    const n = new Navegador(app);
    await n.entrar(google, p);
    const abierto = await n.pedir("/api/negocios", {
      method: "POST",
      body: JSON.stringify(negocioEnPeru(rucDePrueba())),
    });
    expect(abierto.status, await abierto.clone().text()).toBe(201);
    const { negocioId } = (await abierto.json()) as { negocioId: string };
    const { locales } = (await (await n.pedir("/api/negocio")).json()) as {
      locales: { id: string }[];
    };

    const guardar = async () => {
      const id = crypto.randomUUID();
      const r = await n.pedir("/api/talento/avisos", {
        method: "POST",
        body: JSON.stringify({
          id,
          opId: crypto.randomUUID(),
          establecimientoId: locales[0]?.id,
          oficio: "caja",
          puesto: "Cajera o cajero",
          tareas: "Cobrar y cuadrar la caja.",
          pideExperiencia: false,
          opciones: [
            { sueldo: "1300.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
          ],
        }),
      });
      expect(r.status).toBe(201);
      return id;
    };
    const [a, c, gastado] = [await guardar(), await guardar(), await guardar()];
    // El plan gratis trae 3 al mes: dos ya se gastaron, queda una.
    await b.dueno.unsafe(
      `insert into empleo.publicacion_usada (tenant_id, id, aviso_id, tipo, fecha_del_mes)
       select $1, nucleo.uuid_nuevo(), $2, 'publicacion', date_trunc('month', now() at time zone 'America/Lima')::date
       from generate_series(1, 2)`,
      [negocioId, gastado],
    );

    const candado = await b.dueno.reserve();
    await candado`begin`;
    await candado`select pg_advisory_xact_lock(hashtextextended(${`empleo.publicaciones|${negocioId}`}, 0))`;
    const publicar = (id: string) =>
      n.pedir(`/api/talento/avisos/${id}/publicar`, {
        method: "POST",
        body: JSON.stringify({ opId: crypto.randomUUID() }),
      });
    const ambas = Promise.all([publicar(a), publicar(c)]);
    await esperarCandados(2);
    await candado`commit`;
    candado.release();
    const estados = (await ambas).map((r) => r.status).sort();

    expect(estados).toEqual([200, 422]);
    const [usadas] = await b.dueno<{ n: number }[]>`
      select count(*)::int as n from empleo.publicacion_usada where tenant_id = ${negocioId}`;
    expect(usadas?.n).toBe(3);
  });
});

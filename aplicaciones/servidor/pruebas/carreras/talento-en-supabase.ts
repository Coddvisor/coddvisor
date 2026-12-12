// Lo que comparten las carreras de las postulaciones (R3): la app entera sobre
// la imagen de Supabase, con el Perú sembrado, como escenario de
// postulaciones-apoyo.ts, y una espera hasta que n conexiones esperan un
// candado. Cada prueba fuerza el orden: toma antes el mismo candado que las
// rutas y lo suelta cuando las dos esperan.
import type { Migracion } from "@coddvisor/base";
import type { GoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { consultaFalsaDelRuc, sembrarPeru } from "@coddvisor/pais-pe";
import { crearApp } from "../../src/app.ts";
import { type Conexion, conexionPostgres } from "../../src/conexion.ts";
import type { Entorno } from "../../src/entorno.ts";
import { entornoDePrueba } from "../apoyo.ts";
import type { Escenario } from "../postulaciones-apoyo.ts";
import { type BaseDeSupabase, baseDeSupabase } from "./supabase.ts";

export interface TalentoEnSupabase extends Escenario {
  readonly b: BaseDeSupabase;
  /** El entorno de la app, con la llave del portero. */
  readonly entorno: Entorno;
  /** La consulta falsa del RUC que usa la app: la prueba elige qué responde. */
  readonly consulta: ReturnType<typeof consultaFalsaDelRuc>;
  cerrar(): Promise<void>;
  /** Espera a que n conexiones distintas esperen un candado. */
  esperarEsperas(n: number): Promise<void>;
}

export async function talentoEnSupabase(
  google: GoogleFalso,
  migraciones?: readonly Migracion[],
  /** Verdadero: la app del sistema de gestión, con los medios y los módulos. */
  gestion = false,
): Promise<TalentoEnSupabase> {
  const entorno = entornoDePrueba();
  const b = await baseDeSupabase(entorno, undefined, migraciones);
  // Una base migrada solo hasta una migración vieja todavía no tiene tesorería.
  const [t] = await b.dueno`select to_regclass('tesoreria.medio_de_fabrica') is not null as hay`;
  await sembrarPeru(async (q, v) => {
    if (t?.hay || !q.includes("tesoreria.")) await b.dueno.unsafe(q, v as never[]);
  });
  const url = `postgres://prueba_servidor:prueba@${b.base}`;
  const urlAutenticacion = `postgres://prueba_autenticacion:prueba@${b.base}`;
  const conexion: Conexion = await conexionPostgres(url, urlAutenticacion);
  const consulta = consultaFalsaDelRuc();
  const app = crearApp({
    entorno: {
      ...entorno,
      BASE_DE_DATOS_URL: url,
      BASE_DE_DATOS_URL_AUTENTICACION: urlAutenticacion,
    },
    conexion,
    consultas: { PE: consulta },
    gestion,
  });
  return {
    app,
    google,
    b,
    entorno,
    consulta,
    dueno: async <T>(sql: string, params: unknown[] = []) =>
      (await b.dueno.unsafe(sql, params as never[])) as unknown as T[],
    async esperarEsperas(n: number) {
      for (let i = 0; i < 400; i++) {
        const [f] = await b.dueno<{ n: number }[]>`
          select count(distinct pid)::int as n from pg_locks where not granted`;
        if ((f?.n ?? 0) >= n) return;
        await new Promise((r) => setTimeout(r, 25));
      }
      throw new Error(`No llegaron ${n} esperas`);
    },
    async cerrar() {
      await conexion.cerrar();
      await b.dueno.end();
      await b.contenedor.stop();
    },
  };
}

// Lo que comparten las carreras del servidor del sistema: la app sobre la base
// del ERP en la imagen de Supabase, con el Perú sembrado y con el conector de
// verdad, como escenario de sistema-apoyo.ts. La base del ERP nace sin Talento
// (sus migraciones empiezan por retirarlo) y tiene solo la llave del sistema.
import { migracionesDe } from "@coddvisor/base";
import type { GoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { sembrarGestionPeru } from "@coddvisor/pais-pe/gestion";
import { conexionPostgres } from "../../src/conexion.ts";
import { crearAppDelSistema } from "../../src/sistema.ts";
import type { Escenario } from "../postulaciones-apoyo.ts";
import { entornoDelSistemaDePrueba } from "../sistema-apoyo.ts";
import { type BaseDeSupabase, baseDeSupabase } from "./supabase.ts";

export interface SistemaEnSupabase extends Escenario {
  readonly b: BaseDeSupabase;
  cerrar(): Promise<void>;
}

export async function sistemaEnSupabase(google: GoogleFalso): Promise<SistemaEnSupabase> {
  const entorno = entornoDelSistemaDePrueba();
  const b = await baseDeSupabase(entorno, undefined, await migracionesDe("gestion"));
  await sembrarGestionPeru((q, v) => b.dueno.unsafe(q, v as never[]));
  const conexion = await conexionPostgres(
    `postgres://prueba_servidor:prueba@${b.base}`,
    `postgres://prueba_autenticacion:prueba@${b.base}`,
  );
  return {
    app: crearAppDelSistema({ entorno, conexion }),
    google,
    b,
    dueno: async <T>(sql: string, params: unknown[] = []) =>
      (await b.dueno.unsafe(sql, params as never[])) as unknown as T[],
    async cerrar() {
      await conexion.cerrar();
      await b.dueno.end();
      await b.contenedor.stop();
    },
  };
}

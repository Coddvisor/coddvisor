// La app entera sobre la imagen de Supabase para las carreras de «El equipo se invita desde
// el panel» (RF-TAL-52) por sus rutas: con el reloj de los códigos en la mano (los apoyos de
// equipo-apoyo.ts valen igual) y las conexiones por copia que se pidan (2, las de fábrica).

import { appQueVale } from "@coddvisor/base/pruebas";
import type { GoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import type { BaseDeLaApp } from "@coddvisor/identidad/servidor";
import { consultaFalsaDelRuc, sembrarPeru } from "@coddvisor/pais-pe";
import postgres from "postgres";
import { crearApp } from "../../src/app.ts";
import { type Conexion, conexionPostgres } from "../../src/conexion.ts";
import { baseDeTrabajos as deTrabajos } from "../../src/trabajos.ts";
import { entornoDePrueba } from "../apoyo.ts";
import { type DelEquipo, type EscenarioDelEquipo, encender, sumada } from "../equipo-apoyo.ts";
import { baseDeSupabase } from "./supabase.ts";

export async function equipoEnSupabase(google: GoogleFalso, conexiones = 2) {
  const entorno = {
    ...entornoDePrueba(),
    TALENTO_PAIS: "PE",
    INVITACIONES_POR_IP_POR_HORA: 10_000,
  };
  const b = await baseDeSupabase(entorno);
  await sembrarPeru(async (q, v) => {
    await b.dueno.unsafe(q, v as never[]);
  });
  const url = `postgres://prueba_servidor:prueba@${b.base}`;
  const urlAutenticacion = `postgres://prueba_autenticacion:prueba@${b.base}`;
  const delServidor = await conexionPostgres(url, urlAutenticacion, { conexiones });
  /** Cuántas veces el servidor recibió el secreto de una app sin bloquear: un código comparado. */
  const contador = { comparados: 0 };
  const conexion: Conexion = {
    ...delServidor,
    enTransaccion: (fn) =>
      delServidor.enTransaccion((tx) =>
        fn({
          async consultar<F>(sql: string, params?: readonly unknown[]) {
            const filas = await tx.consultar<F>(sql, params);
            if (
              sql.includes("identidad.segundo_paso_de_la_cuenta") &&
              (filas[0] as { bloqueada?: boolean } | undefined)?.bloqueada === false
            )
              contador.comparados += 1;
            return filas;
          },
        }),
      ),
  };
  const reloj = { ahora: Date.now() };
  const app = crearApp({
    entorno: {
      ...entorno,
      BASE_DE_DATOS_URL: url,
      BASE_DE_DATOS_URL_AUTENTICACION: urlAutenticacion,
    },
    conexion,
    consultas: { PE: consultaFalsaDelRuc() },
    ahora: () => reloj.ahora,
  });
  const dueno = async <T>(sql: string, params: unknown[] = []) =>
    (await b.dueno.unsafe(sql, params as never[])) as unknown as T[];
  const e = { app, google, dueno, reloj } as unknown as EscenarioDelEquipo;
  await encender(e);
  await dueno(
    "update identidad.regla set valor = 1000000 where clave = 'identidad.invitaciones_al_equipo_por_dia'",
  );
  // El trabajador entra con un rol que puede tomar coddvisor_trabajos.
  await dueno(
    "create role prueba_trabajos login password 'prueba' nosuperuser nobypassrls; grant coddvisor_trabajos to prueba_trabajos",
  );
  const urlTrabajos = `postgres://prueba_trabajos:prueba@${b.base}`;
  const sqlTrabajos = postgres(urlTrabajos, { prepare: false, max: 6, onnotice: () => {} });
  const trabajos: BaseDeLaApp = deTrabajos(sqlTrabajos);
  return {
    e,
    b,
    dueno,
    trabajos,
    urlTrabajos,
    contador,
    /** Lo que quedó de otras pruebas no sale en esta. */
    vaciarLaBandeja: () =>
      dueno(
        "update control.envio_de_correo set proximo_intento_en = now() + interval '1 day' where situacion = 'pendiente'",
      ),
    async cerrar() {
      await sqlTrabajos.end();
      await conexion.cerrar();
      await b.dueno.end();
      await b.contenedor.stop();
    },
  };
}
export type EquipoEnSupabase = Awaited<ReturnType<typeof equipoEnSupabase>>;

export const enviar = (quien: DelEquipo, ruta: string, cuerpo: object) =>
  quien.n.pedir(ruta, { method: "POST", body: JSON.stringify(cuerpo) });
export const INVITACIONES = "/api/equipo/personas/invitaciones";
export const pedidoDeInvitar = (codigo: string, correo: string, rol = "revisor") => ({
  opId: crypto.randomUUID(),
  correo,
  nombre: "Lucía Ramos",
  rol,
  codigo,
});

/** Alguien que administra sin ser del piso, con su app que ya vale: se la puede quitar. */
export async function administraPorInvitacion(t: EquipoEnSupabase, por: DelEquipo) {
  const p = await sumada(t.e, por, "administrador");
  await t.dueno(appQueVale(p.cuenta));
  const [f] = await t.dueno<{ id: string }>(
    "select id from control.equipo_coddvisor where cuenta_id = $1 and vigente_hasta is null",
    [p.cuenta],
  );
  return { ...p, lugar: f?.id as string };
}
export const invitacionA = async (t: EquipoEnSupabase, id: string) =>
  (
    await t.dueno<{ situacion: string; envio: number; correos: string }>(
      `select i.situacion, i.numero_de_envio as envio,
              (select string_agg(c.numero_de_envio || ':' || c.situacion, ',' order by c.numero_de_envio)
                 from control.envio_de_correo c where c.invitacion_id = i.id) as correos
         from control.invitacion_al_equipo i where i.id = $1`,
      [id],
    )
  ).map((f) => ({ ...f }))[0];

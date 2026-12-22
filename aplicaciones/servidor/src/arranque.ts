// Arranca el servidor con las llaves del entorno. Sin una, no arranca.
import { serve } from "@hono/node-server";
import { crearApp } from "./app.ts";
import { conexionPostgres } from "./conexion.ts";
import { leerEntorno } from "./entorno.ts";

export async function arrancar(env: Readonly<Record<string, string | undefined>> = process.env) {
  const entorno = leerEntorno(env);
  const conexion = await conexionPostgres(
    entorno.BASE_DE_DATOS_URL,
    entorno.BASE_DE_DATOS_URL_AUTENTICACION,
    {
      conexiones: entorno.BASE_DE_DATOS_CONEXIONES,
      segundosPorConsulta: entorno.BASE_DE_DATOS_SEGUNDOS_POR_CONSULTA,
    },
  );
  const app = crearApp({ entorno, conexion });
  return serve({ fetch: app.fetch, port: entorno.PUERTO });
}

if (import.meta.main) await arrancar();

// Arranca el servidor del sistema con sus llaves del entorno. Sin una, no
// arranca y dice cuál; con la llave del portero de otro sistema, tampoco.
import { serve } from "@hono/node-server";
import { conexionPostgres } from "./conexion.ts";
import { leerEntornoDelSistema } from "./entorno.ts";
import { crearAppDelSistema, revisarLaLlaveDelSistema } from "./sistema.ts";

export async function arrancarElSistema(
  env: Readonly<Record<string, string | undefined>> = process.env,
) {
  const entorno = leerEntornoDelSistema(env);
  const conexion = await conexionPostgres(
    entorno.BASE_DE_DATOS_URL,
    entorno.BASE_DE_DATOS_URL_AUTENTICACION,
    {
      conexiones: entorno.BASE_DE_DATOS_CONEXIONES,
      segundosPorConsulta: entorno.BASE_DE_DATOS_SEGUNDOS_POR_CONSULTA,
    },
  );
  try {
    await revisarLaLlaveDelSistema(conexion, entorno.GESTION_PORTERO_LLAVE);
  } catch (e) {
    await conexion.cerrar();
    throw e;
  }
  const app = crearAppDelSistema({ entorno, conexion });
  return serve({ fetch: app.fetch, port: entorno.PUERTO });
}

if (import.meta.main) await arrancarElSistema();

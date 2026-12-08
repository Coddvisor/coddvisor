// Arranca el proceso de los trabajos de fondo con las llaves del entorno. Sin
// BASE_DE_DATOS_URL_TRABAJOS, no arranca. Hoy ningún país tiene una consulta
// del RUC contratada: revisar_ruc termina «sin consulta» y no pausa nada.
import { iniciarTrabajos, leerEntornoDeTrabajos, lotesDelEntorno } from "./trabajos.ts";

export async function arrancarTrabajos(
  env: Readonly<Record<string, string | undefined>> = process.env,
) {
  const entorno = leerEntornoDeTrabajos(env);
  const trabajos = await iniciarTrabajos({
    url: entorno.BASE_DE_DATOS_URL_TRABAJOS,
    consultas: {},
    lotes: lotesDelEntorno(entorno),
  });
  const cerrar = () => void trabajos.cerrar().then(() => process.exit(0));
  process.once("SIGTERM", cerrar);
  process.once("SIGINT", cerrar);
  return trabajos;
}

if (import.meta.main)
  await arrancarTrabajos().catch((e: unknown) => {
    console.error("Los trabajos no arrancaron:", e);
    process.exit(1);
  });

// Siembra los datos inventados del ensayo de salida de la ola 5 en un entorno
// de prueba (arquitectura/propuestas/talento-ensayo-de-salida.md):
//
//   pnpm --filter @coddvisor/servidor sembrar-ensayo             cinco negocios y cinco personas
//   pnpm --filter @coddvisor/servidor sembrar-ensayo --postular  además, cada persona postula a cada aviso a la vista
//
// Pide BASE_DE_DATOS_URL_DEL_ENSAYO (el dueño de la base de prueba, que puede
// tomar el rol coddvisor_app) y PORTERO_LLAVE, del entorno, nunca del
// repositorio. Se niega ante una base que no esté marcada de prueba.
import postgres from "postgres";
import {
  type BaseDelEnsayo,
  type Consultar,
  leerDatosDelEnsayo,
  postularAlEnsayo,
  sembrarEnsayo,
} from "./ensayo.ts";

export async function sembrar(
  env: Readonly<Record<string, string | undefined>>,
  argumentos: readonly string[],
): Promise<void> {
  const url = env.BASE_DE_DATOS_URL_DEL_ENSAYO;
  const llave = env.PORTERO_LLAVE;
  if (!url || !llave) throw new Error("Falta BASE_DE_DATOS_URL_DEL_ENSAYO o PORTERO_LLAVE");
  const sql = postgres(url, { prepare: false, max: 1, onnotice: () => {} });
  try {
    const base: BaseDelEnsayo = {
      transaccion: <T>(fn: (q: Consultar) => Promise<T>) =>
        sql.begin((tx) => {
          const q: Consultar = async (texto, params = []) =>
            (await tx.unsafe(texto, [...params] as never[])) as never;
          return fn(q);
        }) as Promise<T>,
    };
    const datos = await leerDatosDelEnsayo();
    const sembrado = await sembrarEnsayo(base, llave, datos);
    console.log(
      `Sembrados ${sembrado.negocios.length} negocios y ${sembrado.personas.length} personas.`,
    );
    for (const n of sembrado.negocios) console.log(`  negocio ${n.clave}: aviso ${n.situacion}`);
    if (argumentos.includes("--postular")) {
      const r = await postularAlEnsayo(base, llave, datos);
      console.log(
        `Postulaciones nuevas: ${r.postuladas}; rechazadas por la base: ${r.rechazadas}.`,
      );
    }
  } finally {
    await sql.end();
  }
}

if (import.meta.main)
  await sembrar(process.env, process.argv.slice(2)).catch((e: unknown) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  });

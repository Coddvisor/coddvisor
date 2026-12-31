// El reloj de los trabajos (R9, T17; plan de R9, decisiones 4 y 12): un
// guion de plataforma, no una migración, porque pg_cron, pg_net y Vault solo
// existen en Supabase. Corre con el «postgres» del proyecto (lo corre el
// flujo de preparar la base de Talento, T43). Repetido, deja lo mismo.
//
// - Prende pg_cron y pg_net.
// - Guarda en Vault la dirección de la función trabajos y su secreto.
// - Deja ocho tareas con su hora: encolar cada trabajo que la declara
//   (programadosDeTalento, con su clave, para no apilarse); despertar la
//   función cada minuto, solo si hay pendientes, con su secreto y la
//   región; y limpiar cada semana el registro del reloj.
//
// pg_net es asíncrono y puede perder su respuesta: nada depende de ella. La
// verdad está en la cola y en las tablas (decisión 4).
import type postgres from "postgres";
import { z } from "zod";
import { abrirConexion, type Entorno } from "./conexion-de-talento.ts";
import { ENCABEZADO_DE_TRABAJOS, type Programado, programadosDeTalento } from "./trabajos.ts";

/** El nombre de cada tarea del reloj en pg_cron. */
export const TAREAS_DEL_RELOJ = {
  anonimizar_vencidos: "trabajos_anonimizar_vencidos",
  cuidar_el_equipo: "trabajos_cuidar_el_equipo",
  enviar_correos: "trabajos_enviar_correos",
  limpiar_codigos: "trabajos_limpiar_codigos",
  medir_respuestas: "trabajos_medir_respuestas",
  planear_revision_de_ruc: "trabajos_planear_revision_de_ruc",
  despertar: "trabajos_despertar",
  limpiar: "trabajos_limpiar_registro",
} as const;

/**
 * Cada cuánto se despierta la función, si hay pendientes. A cada minuto, para que el
 * correo de una invitación salga en dos o tres (R44, T27; antes, cada cinco).
 */
export const DESPERTAR_CADA = "* * * * *";
/** La limpieza del registro del reloj: los domingos, de madrugada en UTC. */
export const LIMPIAR_CADA = "17 3 * * 0";
/** Cuántos días se guarda el registro del reloj. */
export const DIAS_DEL_REGISTRO = 7;

/** Los nombres de los secretos en Vault. */
export const SECRETOS_DE_VAULT = {
  funcion: "trabajos_funcion",
  secreto: "trabajos_secreto",
} as const;

export interface OpcionesDelReloj {
  /** La dirección de la función trabajos (https://<proyecto>.supabase.co/functions/v1/trabajos). */
  readonly funcion: string;
  /** El secreto de la función (TRABAJOS_SECRETO). */
  readonly secreto: string;
  /** La región donde corre la función (x-region). */
  readonly region: string;
  readonly programados: readonly Programado[];
}

// Lo que entra en el texto de una tarea se revisa antes: nunca se arma SQL
// con algo que no tenga esta forma.
const NOMBRE = /^[a-z_]+$/;
const CRON = /^[0-9*/,\- ]+$/;
const REGION = /^[a-z0-9-]+$/;
/** Una función de la base con su esquema, sin argumentos o con una sola palabra. */
const LLAMADA = /^[a-z_]+\.[a-z_]+\((?:'[a-z_]+')?\)$/;

const literal = (texto: string) => `'${texto.replaceAll("'", "''")}'`;

/** El comando de la tarea de un trabajo: lo encola con su clave, y solo si hay algo que hacer cuando dice cómo saberlo. */
export function comandoDeEncolar(p: Programado): string {
  if (!NOMBRE.test(p.nombre) || !NOMBRE.test(p.clave))
    throw new Error(`Un trabajo programado lleva nombre y clave en minúsculas: ${p.nombre}`);
  if (p.soloSi !== undefined && !LLAMADA.test(p.soloSi))
    throw new Error(
      `La condición de ${p.nombre} es la llamada a una función de la base, con su esquema`,
    );
  const encolar = `select cola.encolar(${literal(p.nombre)}, '{}'::jsonb, ${literal(p.clave)})`;
  return p.soloSi === undefined ? encolar : `${encolar} where ${p.soloSi}`;
}

/** El comando que despierta la función, solo si hay pendientes. La dirección y el secreto salen de Vault. */
export function comandoDeDespertar(region: string): string {
  if (!REGION.test(region)) throw new Error(`La región no tiene la forma de una región: ${region}`);
  const deVault = (nombre: string) =>
    `(select decrypted_secret from vault.decrypted_secrets where name = ${literal(nombre)})`;
  return `select net.http_post(
  url := ${deVault(SECRETOS_DE_VAULT.funcion)},
  headers := jsonb_build_object('content-type', 'application/json', ${literal(ENCABEZADO_DE_TRABAJOS)}, ${deVault(SECRETOS_DE_VAULT.secreto)}, 'x-region', ${literal(region)}),
  body := '{}'::jsonb
) where cola.hay_pendientes()`;
}

export const COMANDO_DE_LIMPIAR = `delete from cron.job_run_details where end_time < now() - interval '${DIAS_DEL_REGISTRO} days'`;

/** Guarda un secreto en Vault: lo crea, o lo cambia si ya está. Nunca deja dos con el mismo nombre. */
async function guardarEnVault(tx: postgres.TransactionSql, nombre: string, valor: string) {
  const [existe] = await tx.unsafe<{ id: string }[]>(
    "select id::text as id from vault.secrets where name = $1",
    [nombre],
  );
  if (existe) await tx.unsafe("select vault.update_secret($1::uuid, $2)", [existe.id, valor]);
  else await tx.unsafe("select vault.create_secret($1, $2)", [valor, nombre]);
}

/** Deja el reloj de los trabajos como dice el código, en una sola transacción. */
export async function programarTrabajos(sql: postgres.Sql, o: OpcionesDelReloj): Promise<void> {
  const tareas: [string, string, string][] = [];
  for (const p of o.programados) {
    const nombre = TAREAS_DEL_RELOJ[p.nombre as keyof typeof TAREAS_DEL_RELOJ];
    if (!nombre || !CRON.test(p.cada))
      throw new Error(`El reloj no sabe programar ${p.nombre} cada «${p.cada}»`);
    tareas.push([nombre, p.cada, comandoDeEncolar(p)]);
  }
  tareas.push([TAREAS_DEL_RELOJ.despertar, DESPERTAR_CADA, comandoDeDespertar(o.region)]);
  tareas.push([TAREAS_DEL_RELOJ.limpiar, LIMPIAR_CADA, COMANDO_DE_LIMPIAR]);
  await sql.begin(async (tx) => {
    await tx.unsafe("create extension if not exists pg_cron with schema pg_catalog");
    await tx.unsafe("create extension if not exists pg_net with schema extensions");
    await guardarEnVault(tx, SECRETOS_DE_VAULT.funcion, o.funcion);
    await guardarEnVault(tx, SECRETOS_DE_VAULT.secreto, o.secreto);
    // cron.schedule con un nombre que ya existe cambia esa tarea: no la duplica.
    for (const [nombre, cada, comando] of tareas)
      await tx.unsafe("select cron.schedule($1, $2, $3)", [nombre, cada, comando]);
  });
}

const EsquemaDelEntorno = z.object({
  /** La conexión del «postgres» del proyecto, en modo sesión. */
  BASE_DE_DATOS_URL_PLATAFORMA: z.string().regex(/^postgres(ql)?:\/\//),
  TRABAJOS_FUNCION_URL: z.url({ protocol: /^https$/ }),
  TRABAJOS_SECRETO: z
    .string()
    .min(32)
    .regex(/^[!-~]+$/),
  TRABAJOS_REGION: z.string().regex(REGION),
});

/** Lee el entorno, abre la base comprobando con quién habla y deja el reloj programado. */
export async function correrElReloj(entorno: Entorno, certificado?: string): Promise<void> {
  const r = EsquemaDelEntorno.safeParse(entorno);
  if (!r.success) {
    const llaves = [...new Set(r.error.issues.map((i) => String(i.path[0])))].sort();
    throw new Error(`El reloj no se programa: falta o está mal ${llaves.join(", ")}`);
  }
  const sql = await abrirConexion(
    { conexion: r.data.BASE_DE_DATOS_URL_PLATAFORMA, ensayo: false },
    certificado,
  );
  try {
    await programarTrabajos(sql, {
      funcion: r.data.TRABAJOS_FUNCION_URL,
      secreto: r.data.TRABAJOS_SECRETO,
      region: r.data.TRABAJOS_REGION,
      programados: programadosDeTalento(),
    });
  } finally {
    await sql.end();
  }
}

/** Desde la línea de órdenes: `pnpm programar-trabajos`, con su entorno. */
if (import.meta.main) {
  try {
    await correrElReloj(process.env);
    console.log("El reloj de los trabajos quedó programado.");
  } catch (error) {
    // Solo el mensaje: la traza de un error de conexión puede traer la dirección.
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}

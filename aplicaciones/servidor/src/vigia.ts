// La vigía de cada día de la base de Talento (R9, T31; plan de R9, K). Corre en
// GitHub Actions después de la carga del padrón, con el rol de los trabajos, y
// solo lee. Si algo está mal, la corrida falla y GitHub avisa por correo.
//
// Revisa: que haya un padrón vigente, que la cola no tenga trabajos atascados,
// que ningún vaciado de lo vencido se haya abandonado y que la base no pase del
// tope. No puede comprobar que el vaciado corrió: nada guarda cuándo terminó.
//
// El registro de la corrida es público: solo palabras y cuentas.
import { PAIS, RUC_QUE_SIEMPRE_ESTAN, rucEnPadron } from "@coddvisor/pais-pe";
import postgres from "postgres";
import type { BaseQuePregunta } from "./consultas.ts";
import { baseDeTrabajos } from "./trabajos.ts";

/** Tres cuartos de los 8 GB que incluye el plan de la base (plan de R9). */
export const TAMANO_MAXIMO_DE_LA_BASE = 6 * 1024 ** 3;
/** Los trabajos se toman cada pocos minutos: dos horas listos es que nadie los toma. */
const HORAS_DE_UN_TRABAJO_ATASCADO = 2;
/** El vaciado corre cada hora: se miran los abandonados de estos días. */
const DIAS_DE_VACIADOS_ABANDONADOS = 2;

const enMegas = (bytes: number) => Math.round(bytes / 1024 ** 2);

/** Lo que está mal. Una lista vacía es que todo está bien. */
export async function revisarConLaVigia(
  base: BaseQuePregunta,
  tamanoMaximo = TAMANO_MAXIMO_DE_LA_BASE,
): Promise<string[]> {
  const mal: string[] = [];
  const donde = rucEnPadron(RUC_QUE_SIEMPRE_ESTAN[0] ?? "");
  const [fila] = await base.enTransaccion((tx) =>
    tx.consultar<{ padron: number | null; atascados: number; abandonados: number; bytes: string }>(
      `select nucleo.situacion_en_padron($1, $2, $3) as padron,
              (select count(*)::int from pgmq.q_trabajos
                where vt < now() - make_interval(hours => $4)) as atascados,
              (select count(*)::int from pgmq.a_trabajos
                where message ->> 'nombre' = 'anonimizar_vencidos'
                  and archived_at > now() - make_interval(days => $5)) as abandonados,
              pg_database_size(current_database())::text as bytes`,
      [
        PAIS,
        donde?.tramo,
        donde?.numero,
        HORAS_DE_UN_TRABAJO_ATASCADO,
        DIAS_DE_VACIADOS_ABANDONADOS,
      ],
    ),
  );
  if (!fila) throw new Error("La base no respondió a la vigía.");
  if (fila.padron === null)
    mal.push("No hay un padrón vigente: publicar responde que no está disponible.");
  if (fila.atascados > 0)
    mal.push(
      `Trabajos que esperan hace más de ${HORAS_DE_UN_TRABAJO_ATASCADO} horas, sin que nadie los tome: ${fila.atascados}.`,
    );
  if (fila.abandonados > 0)
    mal.push(
      `Vaciados de lo vencido abandonados en los últimos ${DIAS_DE_VACIADOS_ABANDONADOS} días: ${fila.abandonados}.`,
    );
  if (Number(fila.bytes) > tamanoMaximo)
    mal.push(
      `La base pesa ${enMegas(Number(fila.bytes))} MB y el tope es ${enMegas(tamanoMaximo)} MB.`,
    );
  return mal;
}

/** Desde un flujo de GitHub: `node src/vigia.ts`. */
if (import.meta.main) {
  const url = process.env.BASE_DE_DATOS_URL_TRABAJOS;
  if (!url) {
    console.error("Falta BASE_DE_DATOS_URL_TRABAJOS: la conexión del rol de los trabajos.");
    process.exit(1);
  }
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(new URL(url).hostname);
  const sql = postgres(url, {
    prepare: false,
    max: 1,
    ssl: local ? false : "require",
    onnotice: () => {},
  });
  try {
    const mal = await revisarConLaVigia(baseDeTrabajos(sql));
    for (const uno of mal) console.error(`✘ ${uno}`);
    if (mal.length === 0) console.log("✔ Padrón vigente, cola al día y base dentro del tope.");
    else process.exitCode = 1;
  } catch (e) {
    const codigo = (e as { code?: unknown }).code;
    console.error(`✘ La vigía no pudo revisar${typeof codigo === "string" ? ` (${codigo})` : ""}.`);
    process.exitCode = 1;
  } finally {
    await sql.end();
  }
}

// La vigía de cada día de la base de Talento (R9, T31; plan de R9, K). Corre en
// GitHub Actions después de la carga del padrón, con el rol de los trabajos, y
// solo lee. Si algo está mal, la corrida falla y GitHub avisa por correo.
//
// Revisa: que haya un padrón vigente, que la cola no tenga trabajos atascados,
// que ningún vaciado de lo vencido ni medida de cómo responden los negocios se haya abandonado, que los códigos para entrar
// estén saliendo y que la base no pase del tope. No puede comprobar que el vaciado corrió: nada guarda cuándo terminó.
//
// El registro de la corrida es público: solo palabras y cuentas.
import { baseDirecta, DireccionMalEscrita } from "./base-directa.ts";
import type { BaseQuePregunta } from "./consultas.ts";
import { PADRON } from "./paises.ts";
import { baseDeTrabajos } from "./trabajos.ts";

/** Tres cuartos de los 8 GB que incluye el plan de la base (plan de R9). */
export const TAMANO_MAXIMO_DE_LA_BASE = 6 * 1024 ** 3;
/** Los trabajos se toman cada pocos minutos: dos horas listos es que nadie los toma. */
const HORAS_DE_UN_TRABAJO_ATASCADO = 2;
/** Los vaciados corren cada hora, y la medida de cómo responden, cada día: se miran los abandonados de estos días. */
const DIAS_DE_VACIADOS_ABANDONADOS = 2;

/** La vigía corre una vez al día: cuenta los códigos desde la vuelta anterior. */
const HORAS_DE_CODIGOS = 24;

const enMegas = (bytes: number) => Math.round(bytes / 1024 ** 2);

/** Lo que está mal. Una lista vacía es que todo está bien. */
export async function revisarConLaVigia(
  base: BaseQuePregunta,
  tamanoMaximo = TAMANO_MAXIMO_DE_LA_BASE,
): Promise<string[]> {
  const mal: string[] = [];
  const donde = PADRON.donde(PADRON.conocidos[0] ?? "");
  const [fila] = await base.enTransaccion((tx) =>
    tx.consultar<{
      padron: number | null;
      atascados: number;
      abandonados: number;
      sin_medir: number;
      bytes: string;
    }>(
      `select nucleo.situacion_en_padron($1, $2, $3) as padron,
              (select count(*)::int from pgmq.q_trabajos
                where vt < now() - make_interval(hours => $4)) as atascados,
              (select count(*)::int from pgmq.a_trabajos
                where message ->> 'nombre' in ('anonimizar_vencidos', 'limpiar_codigos')
                  and archived_at > now() - make_interval(days => $5)) as abandonados,
              (select count(*)::int from pgmq.a_trabajos
                where message ->> 'nombre' = 'medir_respuestas'
                  and archived_at > now() - make_interval(days => $5)) as sin_medir,
              pg_database_size(current_database())::text as bytes`,
      [
        PADRON.pais,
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
  if (fila.sin_medir > 0)
    mal.push(
      `Medidas de cómo responden los negocios abandonadas en los últimos ${DIAS_DE_VACIADOS_ABANDONADOS} días: ${fila.sin_medir}.`,
    );
  if (Number(fila.bytes) > tamanoMaximo)
    mal.push(
      `La base pesa ${enMegas(Number(fila.bytes))} MB y el tope es ${enMegas(tamanoMaximo)} MB.`,
    );
  return mal;
}

/** Los códigos para entrar con el correo del último día (RF-TAL-55). Solo cuentas: nunca de quién. */
export interface CodigosDelDia {
  readonly pedidos: number;
  readonly salieron: number;
  readonly acertados: number;
  readonly vencidos: number;
}

export async function contarLosCodigos(base: BaseQuePregunta): Promise<CodigosDelDia> {
  const [fila] = await base.enTransaccion((tx) =>
    tx.consultar<{ codigos: CodigosDelDia }>("select identidad.contar_codigos($1) as codigos", [
      HORAS_DE_CODIGOS,
    ]),
  );
  if (!fila) throw new Error("La base no respondió a la vigía.");
  return fila.codigos;
}

/** Lo que está mal con los códigos: se pidieron y no salió ninguno. */
export const loMaloDeLosCodigos = ({ pedidos, salieron }: CodigosDelDia): string[] =>
  pedidos > 0 && salieron === 0
    ? [
        `Se pidieron ${pedidos} códigos para entrar en ${HORAS_DE_CODIGOS} horas y no salió ninguno: revise la cuenta de correo de los códigos.`,
      ]
    : [];

/** Lo que dice de los códigos la vuelta de cada día. */
export const loQueDiceDeLosCodigos = (c: CodigosDelDia): string =>
  `Códigos para entrar en ${HORAS_DE_CODIGOS} horas: ${c.pedidos} pedidos, ${c.salieron} enviados, ${c.acertados} acertados y ${c.vencidos} vencidos.`;

/** Desde un flujo de GitHub: `node src/vigia.ts`. */
if (import.meta.main) {
  const url = process.env.BASE_DE_DATOS_URL_TRABAJOS;
  if (!url) {
    console.error("Falta BASE_DE_DATOS_URL_TRABAJOS: la conexión del rol de los trabajos.");
    process.exit(1);
  }
  let sql: ReturnType<typeof baseDirecta> | undefined;
  try {
    sql = baseDirecta(url);
    const base = baseDeTrabajos(sql);
    // Lo de siempre va primero: si contar los códigos falla, ya se dijo.
    const mal = await revisarConLaVigia(base);
    for (const uno of mal) console.error(`✘ ${uno}`);
    const codigos = await contarLosCodigos(base);
    const malDeLosCodigos = loMaloDeLosCodigos(codigos);
    for (const uno of malDeLosCodigos) console.error(`✘ ${uno}`);
    mal.push(...malDeLosCodigos);
    console.log(loQueDiceDeLosCodigos(codigos));
    if (mal.length === 0) console.log("✔ Padrón vigente, cola al día y base dentro del tope.");
    else process.exitCode = 1;
  } catch (e) {
    const codigo = (e as { code?: unknown }).code;
    console.error(
      e instanceof DireccionMalEscrita
        ? `✘ ${e.message}`
        : `✘ La vigía no pudo revisar${typeof codigo === "string" ? ` (${codigo})` : ""}.`,
    );
    process.exitCode = 1;
  } finally {
    await sql?.end();
  }
}

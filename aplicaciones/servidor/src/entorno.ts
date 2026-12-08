// Las llaves del servidor vienen del entorno, nunca del repositorio
// (RNF-SEG-02). Si falta una o está mal, el servidor no arranca, y el error
// dice cuál es, nunca su valor.
import { z } from "zod";

const secreto = z.string().min(32);

/** Un origen: https, sin ruta. */
const esOrigen = (v: string) => {
  try {
    const u = new URL(v);
    return u.protocol === "https:" && u.origin === v;
  } catch {
    return false;
  }
};

const Esquema = z.object({
  /** El origen de Talento: https, sin ruta. */
  TALENTO_ORIGEN: z.string().url().refine(esOrigen),
  /** Otros orígenes desde donde se aceptan cambios, separados por comas. Opcional. */
  ORIGENES_DE_CONFIANZA: z.preprocess(
    (v) =>
      v === "" || v === undefined
        ? undefined
        : String(v)
            .split(",")
            .map((o) => o.trim())
            .filter((o) => o !== ""),
    z.array(z.string().refine(esOrigen)).optional(),
  ),
  AUTENTICACION_SECRETO: secreto,
  GOOGLE_CLIENTE_ID: z.string().min(1),
  GOOGLE_CLIENTE_SECRETO: z.string().min(1),
  PORTERO_LLAVE: secreto,
  /** Cifra los secretos de la app de códigos del equipo de Coddvisor. */
  SEGUNDO_PASO_LLAVE: secreto,
  /** La aplicación: un rol que solo puede tomar coddvisor_app. */
  BASE_DE_DATOS_URL: z.string().regex(/^postgres(ql)?:\/\//),
  /** Better Auth: un rol que hereda coddvisor_autenticacion y nada más. */
  BASE_DE_DATOS_URL_AUTENTICACION: z.string().regex(/^postgres(ql)?:\/\//),
  /**
   * El freno técnico de los reportes de avisos sin cuenta: cuántos por IP y
   * por hora, contados en la memoria del proceso. La IP nunca se guarda.
   */
  REPORTES_POR_IP_POR_HORA: z.preprocess(
    (v) => (v === "" || v === undefined ? undefined : v),
    z.coerce.number().int().min(1).max(10_000).default(30),
  ),
  /**
   * El encabezado del que se lee la IP de quien reporta: el que pone el
   * borde de confianza delante del servidor (hoy, el de Cloudflare). Si el
   * servidor queda detrás de otro borde, se cambia aquí, no en el código.
   */
  CABECERA_DE_LA_IP: z.preprocess(
    (v) => (v === "" || v === undefined ? undefined : v),
    z
      .string()
      .regex(/^[a-z0-9-]{1,64}$/)
      .default("cf-connecting-ip"),
  ),
  PUERTO: z.preprocess(
    (v) => (v === "" || v === undefined ? undefined : v),
    z.coerce.number().int().min(1).max(65535).default(8787),
  ),
});

export type Entorno = z.infer<typeof Esquema>;

export function leerEntorno(env: Readonly<Record<string, string | undefined>>): Entorno {
  const r = Esquema.safeParse(env);
  if (r.success) return r.data;
  const llaves = [...new Set(r.error.issues.map((i) => String(i.path[0])))].sort();
  throw new Error(`El servidor no arranca: falta o está mal ${llaves.join(", ")}`);
}

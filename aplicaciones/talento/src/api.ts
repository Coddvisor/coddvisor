// Lo que la web pide al servidor, en el mismo origen y con la cookie de la
// sesión. Un error llega como problem+json con su clave de texto: la pantalla
// la muestra desde el catálogo, nunca el código.

export type Respuesta<T> =
  | { readonly ok: true; readonly estado: number; readonly datos: T }
  | {
      readonly ok: false;
      readonly estado: number;
      readonly clave: string;
      /** Qué falta o qué opción quedó mal, por su lugar (problem+json de empleo). */
      readonly detalle?: readonly string[];
    };

const ALGO_FALLO = "identidad.errores.algo_fallo";
/** Sin red el pedido ni salió: se dice así, no «algo falló de nuestro lado». */
export const SIN_RED = "identidad.errores.sin_red";

export async function pedir<T>(
  ruta: string,
  {
    metodo = "GET",
    cuerpo,
    sinCache = false,
  }: {
    metodo?: "GET" | "POST" | "PUT";
    cuerpo?: unknown;
    /** Saltar la caché del navegador: lo público se guarda un rato y a veces hace falta lo vigente. */
    sinCache?: boolean;
  } = {},
): Promise<Respuesta<T>> {
  let r: Response;
  try {
    r = await fetch(ruta, {
      method: metodo,
      cache: sinCache ? "no-store" : "default",
      credentials: "same-origin",
      headers: cuerpo === undefined ? {} : { "content-type": "application/json" },
      body: cuerpo === undefined ? null : JSON.stringify(cuerpo),
    });
  } catch {
    return { ok: false, estado: 0, clave: SIN_RED };
  }
  const datos: unknown = await r.json().catch(() => null);
  if (r.ok) return { ok: true, estado: r.status, datos: datos as T };
  const { clave, detalle } = (datos ?? {}) as { clave?: unknown; detalle?: unknown };
  return {
    ok: false,
    estado: r.status,
    clave: typeof clave === "string" ? clave : ALGO_FALLO,
    ...(Array.isArray(detalle) ? { detalle: detalle.filter((d) => typeof d === "string") } : {}),
  };
}

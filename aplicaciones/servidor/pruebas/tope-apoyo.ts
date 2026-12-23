// Lo que comparten las pruebas del tope del cuerpo de Talento
// (tope-del-cuerpo.test.ts) y del sistema (tope-del-cuerpo-del-sistema.test.ts):
// cuerpos por partes que cuentan lo que se leyó o que se cortan a mitad, y lo
// que se ve de un rechazo.

/** El largo de cada trozo de un cuerpo por partes, en bytes. */
export const TROZO = 16 * 1024;

/** Un cuerpo por partes de `total` bytes, que cuenta cuántos se leyeron. */
export function cuerpoQueCuenta(total: number): {
  cuerpo: ReadableStream<Uint8Array>;
  leidos: () => number;
} {
  let entregados = 0;
  const cuerpo = new ReadableStream<Uint8Array>(
    {
      pull(control) {
        if (entregados >= total) {
          control.close();
          return;
        }
        const largo = Math.min(TROZO, total - entregados);
        entregados += largo;
        control.enqueue(new Uint8Array(largo).fill(0x61));
      },
    },
    { highWaterMark: 0 },
  );
  return { cuerpo, leidos: () => entregados };
}

/** Un cuerpo por partes que se corta a mitad, como cuando quien pide cierra la conexión. */
export function cuerpoQueSeCorta(): ReadableStream<Uint8Array> {
  let entregados = 0;
  return new ReadableStream<Uint8Array>(
    {
      pull(control) {
        entregados += 1;
        if (entregados > 2) control.error(new TypeError("la conexión se cortó"));
        else control.enqueue(new Uint8Array(TROZO).fill(0x61));
      },
    },
    { highWaterMark: 0 },
  );
}

/** Lo que se ve de un rechazo: su estado, la clave de su texto y si se guarda en el camino. */
export async function rechazo(
  r: Response,
): Promise<{ estado: number; clave: unknown; cache: string | null }> {
  const cuerpo = (await r.json()) as { clave?: unknown };
  return { estado: r.status, clave: cuerpo.clave, cache: r.headers.get("cache-control") };
}

/** Lo que responde el servidor a un cuerpo de más de su tope. */
export const DEMASIADO_LARGO = {
  estado: 413,
  clave: "identidad.errores.datos_invalidos",
  cache: "private, no-store",
};

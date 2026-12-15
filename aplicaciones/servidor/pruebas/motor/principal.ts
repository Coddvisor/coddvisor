// El servicio principal del motor, solo para las pruebas: hace lo que hace
// Supabase delante de cada función. Crea la copia de la función que nombra el
// camino, con los topes
// del plan gratis y le pasa el pedido. Se copia a la imagen como
// main/index.ts tal cual; no lo empaqueta nadie.

interface CopiaDeLaFuncion {
  fetch(pedido: Request): Promise<Response>;
}
declare const EdgeRuntime: {
  userWorkers: { create(opciones: Record<string, unknown>): Promise<CopiaDeLaFuncion> };
};
declare const Deno: {
  readonly env: { toObject(): Record<string, string> };
  serve(atender: (pedido: Request) => Promise<Response>): unknown;
};

/**
 * Los topes de una función en el plan gratis de Supabase
 * (supabase.com/docs/guides/functions/limits): 256 MB de memoria, 2 s de
 * cálculo por pedido y 150 s de vida.
 */
export const TOPES_DEL_PLAN_GRATIS = {
  memoryLimitMb: 256,
  cpuTimeSoftLimitMs: 1_000,
  cpuTimeHardLimitMs: 2_000,
  workerTimeoutMs: 150_000,
} as const;

Deno.serve(async (pedido) => {
  try {
    // Como Supabase: la función es la primera parte del camino.
    const funcion = new URL(pedido.url).pathname.split("/")[1] ?? "";
    if (!/^[a-z]+$/.test(funcion)) return new Response("sin función", { status: 404 });
    const copia = await EdgeRuntime.userWorkers.create({
      servicePath: `/home/deno/functions/${funcion}`,
      ...TOPES_DEL_PLAN_GRATIS,
      noModuleCache: false,
      importMapPath: null,
      envVars: Object.entries(Deno.env.toObject()),
      forceCreate: false,
      netAccessDisabled: false,
    });
    return await copia.fetch(pedido);
  } catch (e) {
    // Para la prueba: por qué no arrancó la función. Supabase responde 5xx sin detalle.
    return new Response(`la función no arrancó: ${String(e)}`, { status: 503 });
  }
});

// ¿Se puede tener las dos cosas: un documento OpenAPI para terceros y el cliente
// tipado de Hono (sin generar código) para la web y la app? Se define una ruta
// con @hono/zod-openapi y se usa desde hc<AppType>. TypeScript 7 revisa los tipos.
import { OpenAPIHono, createRoute, z } from "@hono/zod-openapi";
import { hc } from "hono/client";

const Venta = z.object({
  op_id: z.string().uuid(),
  total_centimos: z.number().int().nonnegative(),
  lineas: z.array(z.object({ variante_id: z.number().int(), cantidad: z.number().int().positive() })).min(1),
}).openapi("Venta");

const ruta = createRoute({
  method: "post",
  path: "/ventas",
  request: { body: { content: { "application/json": { schema: Venta } } } },
  responses: {
    200: { description: "Venta guardada", content: { "application/json": { schema: z.object({ estado: z.enum(["aplicado", "recibido"]), op_id: z.string() }) } } },
  },
});

const app = new OpenAPIHono().openapi(ruta, (c) => {
  const v = c.req.valid("json");
  return c.json({ estado: "aplicado" as const, op_id: v.op_id }, 200);
});

export type AppType = typeof app;

// El cliente de la web y de la app: tipos sacados del servidor, sin generar código.
const cliente = hc<AppType>("http://local", { fetch: (input: RequestInfo | URL, init?: RequestInit) => app.request(input, init) });
const res = await cliente.ventas.$post({ json: { op_id: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b", total_centimos: 17970, lineas: [{ variante_id: 7, cantidad: 1 }] } });
const cuerpo = await res.json();
const estado: "aplicado" | "recibido" = cuerpo.estado; // si el tipo no viniera del servidor, esto no compilaría

// Un error a propósito: el servidor rechaza una venta sin líneas.
const malo = await app.request("/ventas", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ op_id: "x", total_centimos: -1, lineas: [] }) });

const doc = app.getOpenAPI31Document({ openapi: "3.1.0", info: { title: "Coddvisor", version: "0" } });
console.log(JSON.stringify({ respuesta_tipada: { estado, op_id: cuerpo.op_id }, rechazo_por_esquema: malo.status, rutas_en_openapi: Object.keys(doc.paths ?? {}), esquemas: Object.keys(doc.components?.schemas ?? {}) }));

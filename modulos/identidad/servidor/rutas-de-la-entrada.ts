// Lo que la pantalla de entrar pregunta antes de dibujarse, sin sesión (RF-TAL-55): si se
// puede entrar con el correo, con qué números, y el código que este navegador ya pidió.
// Quien fue a leer su correo y volvió sigue en el mismo paso, aunque su celular haya
// cerrado la página. No dice nada de una cuenta: solo lo que este navegador escribió.
import { createRoute, OpenAPIHono } from "@hono/zod-openapi";
import { EntradaConCorreo } from "../contratos/codigo.ts";
import type { Autenticacion } from "./autenticacion.ts";

const rutaEntrada = createRoute({
  method: "get",
  path: "/api/entrada",
  responses: {
    200: {
      content: { "application/json": { schema: EntradaConCorreo } },
      description: "Cómo se entra hoy, y el código que este navegador tiene pendiente",
    },
  },
});

export function rutasDeLaEntrada(d: { readonly auth: Autenticacion }) {
  const app = new OpenAPIHono();
  app.openapi(rutaEntrada, async (c) => c.json(await d.auth.verEntrada(c.req.raw.headers), 200));
  return app;
}

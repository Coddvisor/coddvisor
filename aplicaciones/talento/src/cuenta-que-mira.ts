// Quién mira, según el marco: su cuenta y su negocio. Si en otra pestaña entra otra persona, elige otro
// negocio o sale, cambia; usado como `key`, lo que la primera escribió o leyó no se queda para la segunda ni
// sale con su sesión. Si la cuenta no responde, sigue la última que se supo.
import { useState } from "react";
import { raiz } from "./rutas/raiz.tsx";

export function useCuentaQueMira(): string {
  const { huella } = raiz.useLoaderData();
  const [cuenta, setCuenta] = useState(huella);
  if (huella !== null && huella !== cuenta) setCuenta(huella);
  return cuenta ?? "";
}

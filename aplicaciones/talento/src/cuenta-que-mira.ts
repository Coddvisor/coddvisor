// Quién mira, según el marco: su cuenta y su negocio. Si en otra pestaña entra otra persona, elige otro
// negocio o sale, cambia; usado como `key`, lo que la primera escribió o leyó no se queda para la segunda ni
// sale con su sesión. Si la cuenta no responde, sigue la última que se supo.
import { useState } from "react";
import { useLoQueLlego } from "./en-camino.ts";
import { type DelMarco, raiz } from "./rutas/raiz.tsx";

/** Lo que el marco leyó de quien mira, o null si todavía viene en camino (en una página, solo pasa en la portada). */
export function useDelMarco(): DelMarco | null {
  return useLoQueLlego(raiz.useLoaderData());
}

export function useCuentaQueMira(): string {
  const huella = useDelMarco()?.huella ?? null;
  const [cuenta, setCuenta] = useState(huella);
  if (huella !== null && huella !== cuenta) setCuenta(huella);
  return cuenta ?? "";
}

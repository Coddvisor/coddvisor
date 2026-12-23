// Quién mira, según el marco: su cuenta y su negocio. Si en otra pestaña entra otra persona, elige otro
// negocio o sale, cambia; usado como `key`, lo que la primera escribió o leyó no se queda para la segunda ni
// sale con su sesión. Si la cuenta no responde, sigue la última que se supo.
import type { useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { raiz } from "./rutas/raiz.tsx";

let cambiando = false;

/** Se vio que entró otra cuenta en otra pestaña y todavía no llega lo suyo. */
export function avisarQueCambia(si: boolean): void {
  cambiando = si;
}

/**
 * Quién mira en este momento, fuera de una pantalla: para lo que llega cuando ya se cerró. null si no se sabe:
 * la cuenta no respondió, o está cambiando y el marco todavía dice la de antes.
 */
export function quienMira(router: ReturnType<typeof useRouter>): string | null {
  if (cambiando) return null;
  const marco = router.state.matches[0]?.loaderData as { huella?: string | null } | undefined;
  return marco?.huella ?? null;
}

export function useCuentaQueMira(): string {
  const { huella } = raiz.useLoaderData();
  const [cuenta, setCuenta] = useState(huella);
  if (huella !== null && huella !== cuenta) setCuenta(huella);
  return cuenta ?? "";
}

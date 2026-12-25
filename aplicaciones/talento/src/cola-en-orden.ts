// En qué orden ve el equipo lo que espera (RF-TAL-17, RF-TAL-47).
import type { Cola } from "@coddvisor/empleo/contratos";

/** Una fila de la cola: un caso o un mensaje a Coddvisor. */
type Espera =
  | { readonly que: "caso"; readonly cuando: string; readonly caso: Cola["casos"][number] }
  | {
      readonly que: "mensaje";
      readonly cuando: string;
      readonly mensaje: NonNullable<Cola["mensajes"]>[number];
    };

/**
 * Los casos y los mensajes a Coddvisor (RF-TAL-47) en una sola cola: los avisos reportados primero, como los
 * ordena el servidor; después lo demás, del que llegó primero.
 */
export function enOrden({ casos, mensajes = [] }: Cola): readonly Espera[] {
  const deCaso = (caso: Cola["casos"][number]): Espera => ({
    que: "caso",
    cuando: caso.entroEn,
    caso,
  });
  return [
    ...casos.filter((c) => c.reportes).map(deCaso),
    ...[
      ...casos.filter((c) => !c.reportes).map(deCaso),
      ...mensajes.map((m): Espera => ({ que: "mensaje", cuando: m.enviadoEn, mensaje: m })),
    ].sort((a, b) => Date.parse(a.cuando) - Date.parse(b.cuando)),
  ];
}

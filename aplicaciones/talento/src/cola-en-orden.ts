// En qué orden ve el equipo lo que espera (RF-TAL-17, RF-TAL-47, RF-TAL-54).
import type { Cola } from "@coddvisor/empleo/contratos";

/** Una fila de la cola: un caso, un mensaje a Coddvisor o un cambio de nombre o de frase (RF-TAL-54). */
type Espera =
  | { readonly que: "caso"; readonly cuando: string; readonly caso: Cola["casos"][number] }
  | {
      readonly que: "mensaje";
      readonly cuando: string;
      readonly mensaje: NonNullable<Cola["mensajes"]>[number];
    }
  | {
      readonly que: "ficha";
      readonly cuando: string;
      readonly cambio: NonNullable<Cola["cambiosDeFicha"]>[number];
    };

/**
 * Los casos, los mensajes a Coddvisor (RF-TAL-47) y los cambios de ficha (RF-TAL-54) en una sola cola: los avisos reportados primero, como los
 * ordena el servidor; después lo demás, del que llegó primero.
 */
export function enOrden({ casos, mensajes = [], cambiosDeFicha = [] }: Cola): readonly Espera[] {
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
      ...cambiosDeFicha.map((c): Espera => ({ que: "ficha", cuando: c.entroEn, cambio: c })),
    ].sort((a, b) => Date.parse(a.cuando) - Date.parse(b.cuando)),
  ];
}

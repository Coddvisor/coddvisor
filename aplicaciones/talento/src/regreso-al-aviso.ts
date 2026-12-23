// Volver al aviso después de entrar (RF-TAL-08, R30): quien toca Postular sin sesión entra y sigue donde
// estaba. La dirección de regreso la arma la web con el número del aviso; nunca usa una que llegó escrita,
// porque un enlace armado por otra persona podría mandar a cualquier parte.

const NUMERO_DE_AVISO = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** El número del aviso, si lo que llegó en la dirección de la página lo es. */
export const avisoPedido = (v: unknown): string | undefined =>
  typeof v === "string" && NUMERO_DE_AVISO.test(v) ? v : undefined;

export type RegresoAlEntrar = "/cuenta" | `/trabajos/${string}?postular=1`;
export type EntradaConAviso = "/entrar" | `/entrar?aviso=${string}`;

/** A dónde va quien entró: al aviso, a seguir postulando, o a su cuenta. */
export function regresoAlEntrar(pedido: unknown): RegresoAlEntrar {
  const aviso = avisoPedido(pedido);
  return aviso ? `/trabajos/${aviso}?postular=1` : "/cuenta";
}

/** La entrada que conserva el aviso: a ella se vuelve si Google falla. */
export function entradaConAviso(pedido: unknown): EntradaConAviso {
  const aviso = avisoPedido(pedido);
  return aviso ? `/entrar?aviso=${aviso}` : "/entrar";
}

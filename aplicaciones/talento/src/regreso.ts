// Volver al aviso después de entrar (RF-TAL-08 y RF-TAL-01, R30). Quien toca
// Postular sin cuenta entra con Google y vuelve a ese aviso, a seguir el mismo
// paso. Lo único que se cree de una dirección es el número de un aviso: con él
// se arma aquí el camino, siempre dentro de Talento. Cualquier otra cosa vale
// como si no viniera, y la persona va a su cuenta.

/** Un número de aviso ya revisado: solo lo da `numeroDeAviso`. */
export type NumeroDeAviso = string & { readonly __numeroDeAviso: true };

const FORMA = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** El número de un aviso, si lo que vino escrito lo es entero y nada más. */
export const numeroDeAviso = (v: unknown): NumeroDeAviso | undefined =>
  typeof v === "string" && FORMA.test(v) ? (v as NumeroDeAviso) : undefined;

/**
 * El `aviso` de una búsqueda, revisado: el número, o undefined dicho a propósito. El enrutador junta lo que
 * da `validateSearch` con lo que venía en la dirección: callar el campo dejaría pasar lo escrito, sin revisar.
 */
export const conAviso = (v: unknown): { aviso?: NumeroDeAviso | undefined } => ({
  aviso: numeroDeAviso(v),
});

/** A dónde vuelve quien entra, y a dónde si Google falla. Solo estos: ninguno se escribe a mano. */
export interface Regreso {
  readonly volverA:
    | "/cuenta"
    | "/invitacion"
    | "/equipo/invitacion"
    | `/trabajos/${NumeroDeAviso}?postular=1`;
  readonly siFalla:
    | "/entrar"
    | "/para-negocios"
    | "/invitacion"
    | "/equipo/invitacion"
    | `/entrar?aviso=${NumeroDeAviso}`;
}

/** Si Google falla se queda en la invitación: desde «Entrar», quien sigue con un código acabaría en su cuenta. */
export const A_LA_INVITACION: Regreso = { volverA: "/invitacion", siFalla: "/invitacion" };

/** La invitación al equipo de Coddvisor (RF-TAL-52): un Google que no tiene cuenta vuelve ahí, que le dice con cuál entrar. */
export const A_LA_INVITACION_AL_EQUIPO: Regreso = {
  volverA: "/equipo/invitacion",
  siFalla: "/equipo/invitacion",
};

/** Desde «Para negocios»: a su cuenta; si Google falla, otra vez a ese lado. */
export const DESDE_PARA_NEGOCIOS: Regreso = { volverA: "/cuenta", siFalla: "/para-negocios" };

/** El regreso de la entrada: al aviso, a seguir postulando; sin uno, a su cuenta. */
export const regresoDe = (aviso: NumeroDeAviso | undefined): Regreso =>
  aviso
    ? { volverA: `/trabajos/${aviso}?postular=1`, siFalla: `/entrar?aviso=${aviso}` }
    : { volverA: "/cuenta", siFalla: "/entrar" };

// El aviso que se estaba postulando, entre la dirección de vuelta y su ficha. Queda en la memoria de la
// página y se usa una vez: en la dirección o en el historial, volver atrás desde el perfil abriría la hoja
// otra vez y no dejaría salir.
let enCurso: string | null = null;

/** La dirección de vuelta pidió seguir postulando a este aviso. */
export function siguePostulando(aviso: string): void {
  enCurso = aviso.toLowerCase();
}

/** Si al abrir la ficha de este aviso toca seguir el paso de postular. Responde que sí una sola vez. */
export function tocaSeguir(aviso: string): boolean {
  const toca = enCurso === aviso.toLowerCase();
  enCurso = null;
  return toca;
}

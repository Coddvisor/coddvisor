// Dónde va la puerta del CV en el inicio (RF-TAL-29): se decide la primera vez que se ve la lista, y vale mientras la
// página siga abierta. Si cambiara de lugar al volver de un aviso, la lista saldría corrida (RF-TAL-07, EX-20).
let arriba: boolean | null = null;

/** Arriba si, al verse la lista por primera vez, ya se sabía quién mira: ponerla después empujaría los avisos. */
export function laPuertaVaArriba(seSabeQuienMira: boolean): boolean {
  arriba ??= seSabeQuienMira;
  return arriba;
}

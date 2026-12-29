// Si en esta página quedó algo escrito sin guardar ni enviar (EX-12): el perfil, un mensaje. Vive en la memoria, así que
// recargar lo borra. Quien guarda un borrador lo dice aquí, para que la página no se recargue sola encima de él
// (archivo-aparte.ts).
const borradores: (() => boolean)[] = [];

/** Suma un lugar donde puede quedar algo escrito, con cómo saberlo. */
export function avisarSiQueda(queda: () => boolean): void {
  borradores.push(queda);
}

export const quedaAlgoEscrito = (): boolean => borradores.some((queda) => queda());

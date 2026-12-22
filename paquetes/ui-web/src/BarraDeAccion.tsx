// La barra de la acción de una página larga (EX-08, EX-10): al pie de un aviso, «Quiero postular» queda a
// la mano mientras se lee, fija abajo y, en el teléfono, sobre la barra de pestañas. La nota al lado dice
// lo que conviene saber antes de tocar («Postular no le cuesta nada»); en el teléfono se esconde, para que
// el botón vaya a todo el ancho. La barra no pinta botones: los recibe hechos, y la acción principal sigue
// siendo la única ámbar de la página.
import { barraDeAccion, type PropsDeBarraDeAccion } from "@coddvisor/ui-recetas";
import type { ReactNode } from "react";

export interface PropsDeLaBarraDeAccion extends PropsDeBarraDeAccion {
  /** Una frase corta junto a la acción; en el teléfono no se ve. */
  readonly nota?: ReactNode;
  /** Lo que pasó al tocar (un error, «guardado»): va sobre los botones, a todo el ancho. */
  readonly mensaje?: ReactNode;
  /** Los botones de la acción. */
  readonly children: ReactNode;
}

export function BarraDeAccion({ nota, mensaje, dentro, children }: PropsDeLaBarraDeAccion) {
  const s = barraDeAccion({ dentro });
  return (
    <div data-barra-de-accion="" className={s.raiz()}>
      {mensaje ? <div className={s.mensaje()}>{mensaje}</div> : null}
      {nota ? <p className={s.nota()}>{nota}</p> : null}
      <div className={s.acciones()}>{children}</div>
    </div>
  );
}

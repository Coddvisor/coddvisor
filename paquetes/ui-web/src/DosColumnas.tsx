// Dos columnas (R12, EX-08): lo principal y, a su lado, lo que lo acompaña, como «Así le ven los negocios»
// en Mi perfil o la cita en Una postulación. En el teléfono va todo en una columna, con el lado después; en
// la computadora, el lado tiene el ancho de la maqueta. Si el lado trae algo que decidir (la cita), lo
// principal puede dejar `arriba` lo que va antes: en el teléfono, el lado va justo después de eso, y no al
// fondo de la página. El orden de la página es ese mismo (arriba, el lado, lo demás) también en la
// computadora, a propósito: con el tabulador o el lector de pantalla, lo que hay que decidir llega antes
// que la conversación. El lado es una región con su nombre, para que quien
// usa un lector de pantalla sepa que está ahí.
import { dosColumnas, soloEnElTelefono } from "@coddvisor/ui-recetas";
import type { ReactNode } from "react";

export interface PropsDeDosColumnas {
  /** Lo principal: va primero, también en el teléfono. */
  readonly children: ReactNode;
  /** Lo que acompaña a lo principal. */
  readonly lado: ReactNode;
  /** El nombre del lado, para el lector de pantalla. */
  readonly nombreDelLado: string;
  /** Lo primero de lo principal: en el teléfono va antes del lado; lo demás, después. */
  readonly arriba?: ReactNode;
  /**
   * La barra de la acción (BarraDeAccion con `dentro="lado"`): en la computadora va en el lado; en el
   * teléfono, fija abajo de la página. El lado deja entonces de ser una caja en el teléfono.
   */
  readonly barra?: ReactNode;
  /** En el teléfono el lado no se ve: la pantalla lo pone donde toca, con `EnElTelefono`. */
  readonly ladoSoloEnComputadora?: boolean;
  /** El lado con más ancho, para una ficha y una tabla corta. */
  readonly ladoAncho?: boolean;
  /** Lo que separa a los bloques en el teléfono: «grande» en un formulario, como un campo de otro. */
  readonly espacio?: "medio" | "grande";
}

/**
 * Lo que en la computadora va en el lado y en el teléfono, dentro de lo principal: así la barra de acción,
 * que se queda en su columna, está a la vista desde el comienzo también en un teléfono bajo.
 */
export function EnElTelefono({ children }: { readonly children: ReactNode }) {
  return <div className={soloEnElTelefono()}>{children}</div>;
}

export function DosColumnas({
  children,
  lado,
  nombreDelLado,
  arriba,
  ladoSoloEnComputadora = false,
  ladoAncho = false,
  espacio,
  barra,
}: PropsDeDosColumnas) {
  const s = dosColumnas({
    conArriba: arriba != null,
    ladoSoloEnComputadora,
    ladoAncho,
    espacio,
    conBarra: barra != null,
  });
  return (
    <div className={s.raiz()}>
      {arriba != null ? <div className={s.arriba()}>{arriba}</div> : null}
      {arriba != null ? null : <div className={s.principal()}>{children}</div>}
      <aside aria-label={nombreDelLado} className={s.lado()}>
        {lado}
        {barra}
      </aside>
      {arriba != null ? <div className={s.principal()}>{children}</div> : null}
    </div>
  );
}

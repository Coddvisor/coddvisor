// Dos columnas (R12, EX-08): lo principal y, a su lado, lo que lo acompaña, como «Así le ven los negocios»
// en Mi perfil o la cita en Una postulación. En el teléfono va todo en una columna, con el lado después; en
// la computadora, el lado tiene el ancho de la maqueta. El lado es una región con su nombre, para que quien
// usa un lector de pantalla sepa que está ahí.
import { dosColumnas } from "@coddvisor/ui-recetas";
import type { ReactNode } from "react";

export interface PropsDeDosColumnas {
  /** Lo principal: va primero, también en el teléfono. */
  readonly children: ReactNode;
  /** Lo que acompaña a lo principal. */
  readonly lado: ReactNode;
  /** El nombre del lado, para el lector de pantalla. */
  readonly nombreDelLado: string;
}

export function DosColumnas({ children, lado, nombreDelLado }: PropsDeDosColumnas) {
  const s = dosColumnas();
  return (
    <div className={s.raiz()}>
      <div className={s.principal()}>{children}</div>
      <aside aria-label={nombreDelLado} className={s.lado()}>
        {lado}
      </aside>
    </div>
  );
}

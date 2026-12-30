// La pantalla vacía (EX-08, EX-14): donde no hay nada que mostrar, lo dice con un título, un ícono
// decorativo, una explicación corta y, si lo hay, el siguiente paso (un botón o un enlace, que llega
// como hijo). No es un error ni se anuncia: es un lugar donde todavía no hay nada.
import { vacio } from "@coddvisor/ui-recetas";
import type { ReactNode } from "react";

export interface PropsDelVacio {
  readonly titulo: string;
  /** El nivel de su título: 2 dentro de una página; 3 bajo un título de sección; 1 si es la página entera (un error, algo que no existe). */
  readonly nivel?: 1 | 2 | 3;
  readonly detalle?: string | undefined;
  /** Un ícono del catálogo; decorativo. */
  readonly icono?: ReactNode;
  /** El siguiente paso, si lo hay. */
  readonly children?: ReactNode;
}

export function Vacio({ titulo, nivel = 2, detalle, icono, children }: PropsDelVacio) {
  const s = vacio({ nivel });
  const Nivel = `h${nivel}` as const;
  return (
    <div className={s.raiz()}>
      {icono ? <span className={s.icono()}>{icono}</span> : null}
      <Nivel className={s.titulo()}>{titulo}</Nivel>
      {detalle ? <p className={s.detalle()}>{detalle}</p> : null}
      {children ? <div className={s.paso()}>{children}</div> : null}
    </div>
  );
}

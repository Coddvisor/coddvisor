// Lo que se hace por pasos, uno por vez (EX-08): en cuál va, dicho en texto («Paso 1 de 3»), y una barra con
// un tramo por paso, que solo lo muestra. Los tramos van en tinta: el ámbar es del botón principal (EX-10).
// El Paso guarda lo suyo aunque no se vea: ir y volver no borra lo escrito (EX-12).
import { barraDePasos, pila } from "@coddvisor/ui-recetas";
import type { ReactNode } from "react";

export function BarraDePasos({
  paso,
  total,
  children,
}: {
  /** En cuál va, desde 1. */
  readonly paso: number;
  readonly total: number;
  /** Lo mismo, en palabras: «Paso 1 de 3». */
  readonly children: ReactNode;
}) {
  const s = barraDePasos();
  return (
    <div className={s.raiz()}>
      <span aria-hidden="true" className={s.tramos()}>
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={barraDePasos({ hecho: i < paso }).tramo()} />
        ))}
      </span>
      <p className={s.texto()}>{children}</p>
    </div>
  );
}

/** Un paso: sus campos siguen en el formulario aunque no se vean, y solo uno está a la vista. */
export function Paso({
  aLaVista,
  children,
}: {
  readonly aLaVista: boolean;
  readonly children: ReactNode;
}) {
  return (
    <div hidden={!aLaVista} className={pila({ espacio: "grande" })}>
      {children}
    </div>
  );
}

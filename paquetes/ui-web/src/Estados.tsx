// La situación de algo (una postulación, un pedido) en una pastilla, y lo que
// le pasó en orden, en una línea de tiempo. La pastilla lleva su ícono según
// el tono: un estado nunca se dice solo con el color (EX-18).
import { lineaDeTiempo, type PropsDePastilla, pastilla } from "@coddvisor/ui-recetas";
import type { ReactNode } from "react";
import { IconoAlerta, IconoAnulado, IconoCerrado, IconoCorrecto, IconoReloj } from "./Iconos.tsx";

const ICONO = {
  espera: IconoReloj,
  correcto: IconoCorrecto,
  aviso: IconoAlerta,
  cerrado: IconoCerrado,
  anulado: IconoAnulado,
} as const;

export function Pastilla({
  tono = "espera",
  children,
}: { readonly children: ReactNode } & PropsDePastilla) {
  const Icono = ICONO[tono];
  return (
    <span className={pastilla({ tono })}>
      <Icono />
      {children}
    </span>
  );
}

export interface PasoDelTiempo {
  readonly titulo: ReactNode;
  readonly detalle?: ReactNode;
}

/** Lo que pasó, del primero al último, como lista ordenada. */
export function LineaDeTiempo({
  pasos,
  nombre,
}: {
  readonly pasos: readonly PasoDelTiempo[];
  /** Cómo se anuncia la lista, el mismo texto que la nombra en la pantalla. */
  readonly nombre: string;
}) {
  const s = lineaDeTiempo();
  return (
    <ol className={s.raiz()} aria-label={nombre}>
      {pasos.map((p, i) => (
        <li key={i} className={s.paso()}>
          <span className={s.titulo()}>{p.titulo}</span>
          {p.detalle ? <span className={s.detalle()}>{p.detalle}</span> : null}
        </li>
      ))}
    </ol>
  );
}

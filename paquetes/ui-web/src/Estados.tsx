// La situación de algo (una postulación, un pedido) en una pastilla, y lo que
// le pasó en orden, en una línea de tiempo, que también dibuja un camino con el
// estado de cada paso. La pastilla lleva su ícono según
// el tono: un estado nunca se dice solo con el color (EX-18).
import {
  type EstadoDelPaso,
  lineaDeTiempo,
  type PropsDePastilla,
  pastilla,
} from "@coddvisor/ui-recetas";
import type { ReactNode } from "react";
import { IconoAlerta, IconoCerrado, IconoCorrecto, IconoHecho, IconoReloj } from "./Iconos.tsx";

const ICONO = {
  espera: IconoReloj,
  correcto: IconoCorrecto,
  aviso: IconoAlerta,
  cerrado: IconoCerrado,
} as const;

/**
 * `forma="texto"` deja el ícono y el texto en el color del tono, sin el fondo: va en una fila de una
 * lista, donde una pastilla por fila pesaría demasiado.
 */
export function Pastilla({
  tono = "espera",
  forma = "pastilla",
  icono,
  children,
}: {
  readonly children: ReactNode;
  /** Otro ícono que el de su tono, si dice mejor lo que pasa: un reloj en un plazo, un rayo en «Responde rápido». */
  readonly icono?: ReactNode;
} & PropsDePastilla) {
  const Icono = ICONO[tono];
  return (
    <span className={pastilla({ tono, forma })}>
      {icono ?? <Icono />}
      {children}
    </span>
  );
}

export interface PasoDelTiempo {
  readonly titulo: ReactNode;
  readonly detalle?: ReactNode;
  /** Si el paso ya pasó, es el de ahora o falta. Sin estado, la línea es la lista de lo que pasó. */
  readonly estado?: EstadoDelPaso;
}

/**
 * Lo que pasó, del primero al último, como lista ordenada. Si los pasos traen
 * su estado, es un camino: cada uno con su punto, lo hecho con su marca y el
 * de ahora anunciado como tal. `compacta` deja solo los puntos, en fila, como
 * un dibujo con nombre: va en una fila de una lista, junto a su pastilla.
 */
export function LineaDeTiempo({
  pasos,
  nombre,
  compacta = false,
  estados,
}: {
  readonly pasos: readonly PasoDelTiempo[];
  /**
   * Cómo se anuncia: el mismo texto que la nombra en la pantalla. En la
   * compacta es todo lo que oye quien no ve, así que dice el paso de ahora.
   */
  readonly nombre: string;
  readonly compacta?: boolean;
  /** Cómo se dice cada estado a quien no ve (EX-18). */
  readonly estados?: Readonly<Record<EstadoDelPaso, string>>;
}) {
  const conEstado = compacta || pasos.some((p) => p.estado !== undefined);
  if (!conEstado) {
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
  const forma = compacta ? "compacta" : "camino";
  const partes = pasos.map((p, i) => {
    const estado = p.estado ?? "pendiente";
    const ultimo = i === pasos.length - 1;
    const s = lineaDeTiempo({ forma, estado, ultimo });
    const riel = (
      <span className={s.riel()}>
        <span className={s.punto()}>
          {estado === "actual" ? (
            <span className={s.marca()} data-marca="actual" />
          ) : estado === "hecho" && !compacta ? (
            <IconoHecho />
          ) : null}
        </span>
        {ultimo ? null : <span className={s.tramo()} />}
      </span>
    );
    return { p, estado, s, riel };
  });
  const raiz = lineaDeTiempo({ forma }).raiz();
  if (compacta)
    return (
      <span className={raiz} role="img" aria-label={nombre}>
        {partes.map(({ estado, s, riel }, i) => (
          <span key={i} className={s.paso()} data-estado={estado}>
            {riel}
          </span>
        ))}
      </span>
    );
  return (
    <ol className={raiz} aria-label={nombre}>
      {partes.map(({ p, estado, s, riel }, i) => (
        <li
          key={i}
          className={s.paso()}
          data-estado={estado}
          aria-current={estado === "actual" ? "step" : undefined}
        >
          {riel}
          <span className={s.cuerpo()}>
            <span className={s.titulo()}>
              {p.titulo}
              {estados ? <span className={s.dicho()}> {estados[estado]}</span> : null}
            </span>
            {p.detalle ? <span className={s.detalle()}>{p.detalle}</span> : null}
          </span>
        </li>
      ))}
    </ol>
  );
}

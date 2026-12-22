// La tarjeta con su cifra (EX-08, EX-21): una cosa de una lista que se elige por un número, como un aviso
// por lo que paga. La cifra va primero y grande; el título es el enlace de la tarjeta entera; debajo, sus
// datos y, si la cosa trae varias partes, las primeras y cuántas más hay. Una tarjeta, un tema, una cifra.
//
// La tarjeta no conoce el enrutador: lleva su dirección (href) y, si se toca, avisa (alTocar). Quien la
// pone al lado de un detalle decide, al tocarla, si abre la página o la muestra al lado. Un clic con
// Ctrl, Cmd, Mayúsculas o la rueda no avisa: abre la página en otra pestaña, como cualquier enlace.
import { type PropsDeTarjetaDeCifra, tarjetaDeCifra } from "@coddvisor/ui-recetas";
import type { MouseEvent } from "react";
import { EnlaceDeLaPagina, esClicSimple } from "./navegacion.tsx";

export interface PropsDeLaTarjetaDeCifra extends PropsDeTarjetaDeCifra {
  /** La cifra, ya escrita por el formateador del país: «S/ 1,300.00». */
  readonly cifra: string;
  /** De qué es la cifra, junto a ella: «al mes». */
  readonly unidad?: string | undefined;
  /** El nombre de la cosa: es el enlace que abre la tarjeta. */
  readonly titulo: string;
  /** A dónde lleva. Una muestra no lleva a ningún lado. */
  readonly href?: string | undefined;
  /** Es una vista previa: se ve igual, y el título no es un enlace ni un título de la página. */
  readonly muestra?: boolean;
  /** El nivel de su título en la página: 2 bajo el título de la página. */
  readonly nivel?: 2 | 3;
  /** Datos cortos que la acompañan, en una línea apagada: el lugar, cuándo. */
  readonly datos?: readonly string[];
  /** Las partes que la tarjeta muestra, ya recortadas por quien la arma. */
  readonly partes?: readonly string[];
  /** Cuántas partes más hay y no se muestran: «y 17 opciones más». */
  readonly resto?: string | undefined;
  readonly alTocar?: ((e: MouseEvent<HTMLAnchorElement>) => void) | undefined;
}

export function TarjetaDeCifra({
  cifra,
  unidad,
  titulo,
  href,
  muestra = false,
  nivel = 2,
  datos = [],
  partes = [],
  resto,
  elegida,
  alTocar,
}: PropsDeLaTarjetaDeCifra) {
  const s = tarjetaDeCifra({ elegida, muestra });
  // Una muestra no suma títulos a la página: repetiría el de lo que muestra.
  const Titulo = muestra ? "p" : nivel === 3 ? "h3" : "h2";
  return (
    <article className={s.raiz()}>
      <p className={s.cifra()}>
        <span className={s.numero()}>{cifra}</span>
        {unidad ? <span className={s.unidad()}>{unidad}</span> : null}
      </p>
      <Titulo className={s.titulo()}>
        {muestra || href === undefined ? (
          titulo
        ) : (
          <EnlaceDeLaPagina
            href={href}
            className={s.enlace()}
            aria-current={elegida ? "true" : undefined}
            onClick={(e) => {
              if (esClicSimple(e)) alTocar?.(e);
            }}
          >
            {titulo}
          </EnlaceDeLaPagina>
        )}
      </Titulo>
      {datos.length > 0 ? (
        <p className={s.datos()}>
          {datos.map((d) => (
            <span key={d}>{d}</span>
          ))}
        </p>
      ) : null}
      {partes.length > 0 ? (
        <ul className={s.lista()}>
          {partes.map((p, i) => (
            <li key={i}>{p}</li>
          ))}
        </ul>
      ) : null}
      {resto ? <p className={s.resto()}>{resto}</p> : null}
    </article>
  );
}

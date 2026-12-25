// La tarjeta con sus cifras (EX-08, EX-21): una cosa de una lista que se elige por un número, como un aviso
// por lo que paga. El título es el enlace de la tarjeta entera; debajo, sus datos, cada opción con su cifra
// grande (las primeras y cuántas más hay) y el pie. Una tarjeta, un tema.
//
// La tarjeta no conoce el enrutador: lleva su dirección (href) y, si se toca, avisa (alTocar). Quien la
// pone al lado de un detalle decide, al tocarla, si abre la página o la muestra al lado. Un clic con
// Ctrl, Cmd, Mayúsculas o la rueda no avisa: abre la página en otra pestaña, como cualquier enlace.
import { type PropsDeTarjetaDeCifra, tarjetaDeCifra } from "@coddvisor/ui-recetas";
import type { MouseEvent } from "react";
import { IconoIr } from "./Iconos.tsx";
import { EnlaceDeLaPagina, esClicSimple } from "./navegacion.tsx";
import { Cifra, type PropsDeLaCifra } from "./Texto.tsx";

export interface OpcionDeLaTarjeta {
  /** La cifra, ya escrita por el formateador del país, entera o en partes (Cifra). */
  readonly cifra?: PropsDeLaCifra["numero"] | undefined;
  /** De qué es la cifra, junto a ella: «al mes». */
  readonly unidad?: string | undefined;
  /** Lo que la acompaña, debajo, en letra normal: las horas y las personas. */
  readonly detalle?: string | undefined;
}

export interface PropsDeLaTarjetaDeCifra extends PropsDeTarjetaDeCifra {
  /** El nombre de la cosa: es el enlace que abre la tarjeta. */
  readonly titulo: string;
  /** A dónde lleva. Una muestra no lleva a ningún lado. */
  readonly href?: string | undefined;
  /** Es una vista previa: se ve igual, y el título no es un enlace ni un título de la página. */
  readonly muestra?: boolean;
  /** El nivel de su título en la página: 2 bajo el título de la página. */
  readonly nivel?: 2 | 3;
  /** Datos cortos que la acompañan, en una línea apagada: el lugar, el oficio. */
  readonly datos?: readonly string[];
  /** Las opciones que la tarjeta muestra, ya recortadas por quien la arma. */
  readonly opciones?: readonly OpcionDeLaTarjeta[];
  /** Cuántas más hay y no se muestran: «y 17 opciones más». */
  readonly resto?: string | undefined;
  /** Al pie: cuándo se publicó. */
  readonly pie?: string | undefined;
  /** Al pie, lo que pasa al tocar la tarjeta: «Ver el aviso». No es otro enlace. */
  readonly accion?: string | undefined;
  readonly alTocar?: ((e: MouseEvent<HTMLAnchorElement>) => void) | undefined;
}

export function TarjetaDeCifra({
  titulo,
  href,
  muestra = false,
  nivel = 2,
  datos = [],
  opciones = [],
  resto,
  pie,
  accion,
  elegida,
  alTocar,
}: PropsDeLaTarjetaDeCifra) {
  const s = tarjetaDeCifra({ elegida, muestra });
  // Una muestra no suma títulos a la página: repetiría el de lo que muestra.
  const Titulo = muestra ? "p" : nivel === 3 ? "h3" : "h2";
  return (
    <article className={s.raiz()}>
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
      {opciones.length > 0 ? (
        <ul className={s.opciones()}>
          {opciones.map((o, i) => (
            <li key={i} className={s.opcion()}>
              {o.cifra === undefined ? null : (
                <Cifra numero={o.cifra} unidad={o.unidad} tamano="mediana" />
              )}
              {o.detalle ? <p className={s.detalle()}>{o.detalle}</p> : null}
            </li>
          ))}
        </ul>
      ) : null}
      {resto ? <p className={s.resto()}>{resto}</p> : null}
      {pie || accion ? (
        <p className={s.pie()}>
          {pie ? <span>{pie}</span> : null}
          {accion ? (
            <span className={s.accion()} aria-hidden="true">
              {accion}
              <IconoIr />
            </span>
          ) : null}
        </p>
      ) : null}
    </article>
  );
}

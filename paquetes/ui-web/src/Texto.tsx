// Los títulos, los párrafos y la cifra grande: pocos tamaños; se resalta con el peso (EX-17).
import {
  cifra,
  type PropsDeCifra,
  type PropsDeParrafo,
  type PropsDeTitulo,
  parrafo,
  resaltado,
  titulo,
} from "@coddvisor/ui-recetas";
import type { ReactElement, ReactNode } from "react";

export function Titulo({
  nivel = 1,
  ancla,
  children,
}: {
  /** Para llegar a él desde un enlace: con «trabajos», «/#trabajos». */
  readonly ancla?: string | undefined;
  readonly children: ReactNode;
} & PropsDeTitulo) {
  const Etiqueta = nivel === 2 ? "h2" : "h1";
  return (
    <Etiqueta id={ancla} className={titulo({ nivel })}>
      {children}
    </Etiqueta>
  );
}

export function Parrafo({
  tono,
  icono,
  children,
}: {
  /** Un ícono del catálogo al lado, decorativo: «La dirección de su local», con un lugar en el mapa. */
  readonly icono?: ReactElement;
  readonly children: ReactNode;
} & Pick<PropsDeParrafo, "tono">) {
  return (
    <p className={parrafo({ tono, conIcono: icono !== undefined })}>
      {icono}
      {icono ? <span>{children}</span> : children}
    </p>
  );
}

/** Lo que hay que comprobar dentro de un párrafo: el correo al que se mandó algo. */
export function Resaltado({ children }: { readonly children: ReactNode }) {
  return <strong className={resaltado()}>{children}</strong>;
}

/** Un pedazo de una cifra ya escrita. El orden es del país: el símbolo puede ir detrás. */
export interface ParteDeLaCifra {
  readonly tipo: "signo" | "simbolo" | "espacio" | "entero" | "fraccion";
  readonly texto: string;
}

export interface PropsDeLaCifra extends PropsDeCifra {
  /**
   * El número ya escrito como en el país («S/ 1,130.00»), entero o en las partes que da el formateador
   * (@coddvisor/textos, `partesDelImporte`). En partes, los enteros van grandes y la moneda y los
   * decimales, chicos; quien la oye o la copia lee el mismo importe.
   */
  readonly numero: string | readonly ParteDeLaCifra[];
  readonly unidad?: string | undefined;
}

/** Una cifra grande con su unidad: lo que paga un aviso («S/ 1,130.00», «al mes»). */
export function Cifra({ numero, unidad, tamano }: PropsDeLaCifra) {
  const s = cifra({ tamano });
  const grande = (p: ParteDeLaCifra) => p.tipo === "entero" || p.tipo === "signo";
  return (
    <p className={s.raiz()}>
      <span className={s.numero()}>
        {typeof numero === "string"
          ? numero
          : numero.map((p, i) =>
              grande(p) ? (
                p.texto
              ) : (
                // La llave es su lugar: un país puede llevar dos espacios.
                <span key={i} className={s.chico()}>
                  {p.texto}
                </span>
              ),
            )}
      </span>
      {unidad ? <span className={s.unidad()}>{unidad}</span> : null}
    </p>
  );
}

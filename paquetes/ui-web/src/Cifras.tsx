// La cifra de un período (EX-14) y el mosaico de un registro. Una cifra dice lo
// que es, su valor y una nota; sin valor muestra una raya, nunca un cero (EX-19).
// El mosaico es el cuadro con el ícono del tipo de un registro: decorativo, el
// nombre lo dice el texto de al lado.
import { cifra, mosaico, type PropsDeCifra, type PropsDeMosaico } from "@coddvisor/ui-recetas";
import type { ReactNode } from "react";

export function Cifra({
  etiqueta,
  valor,
  nota,
  sinValor,
  forma,
}: PropsDeCifra & {
  readonly etiqueta: ReactNode;
  /** El valor ya escrito («S/ 650.00»), o null si todavía no hay de dónde sacarlo. */
  readonly valor: ReactNode | null;
  readonly nota?: ReactNode;
  /** Lo que oye quien usa un lector de pantalla cuando no hay valor: la raya sola no dice nada. */
  readonly sinValor?: string;
}) {
  const s = cifra({ forma });
  return (
    <div className={s.raiz()}>
      <dt className={s.termino()}>{etiqueta}</dt>
      <dd className={s.valor()}>
        {valor ?? <>—{sinValor ? <span className={s.solo()}>{sinValor}</span> : null}</>}
      </dd>
      {nota ? <dd className={s.nota()}>{nota}</dd> : null}
    </div>
  );
}

/** Las cifras de un período, juntas: tres en la computadora, una debajo de otra en el teléfono. */
export function Cifras({
  nombre,
  children,
}: {
  /** Cómo se anuncia el grupo: «Resumen de este mes». */
  readonly nombre: string;
  readonly children: ReactNode;
}) {
  return (
    <dl aria-label={nombre} className={cifra().grupo()}>
      {children}
    </dl>
  );
}

export function Mosaico({
  tono,
  children,
}: PropsDeMosaico & {
  /** El ícono del tipo. */
  readonly children: ReactNode;
}) {
  return (
    <span aria-hidden="true" className={mosaico({ tono })}>
      {children}
    </span>
  );
}

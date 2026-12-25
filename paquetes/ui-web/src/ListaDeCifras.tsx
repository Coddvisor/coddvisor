// Opciones con su cifra, una debajo de otra (EX-08, R36): lo que paga cada opción de un aviso. La usan la
// tarjeta con sus cifras y el panel de pago de la ficha, para que un sueldo se escriba igual en los dos.
import { listaDeCifras } from "@coddvisor/ui-recetas";
import { Cifra, type PropsDeLaCifra } from "./Texto.tsx";

export interface OpcionConCifra {
  /** La cifra, ya escrita por el formateador del país, entera o en partes (Cifra). */
  readonly cifra?: PropsDeLaCifra["numero"] | undefined;
  /** De qué es la cifra, junto a ella: «al mes». */
  readonly unidad?: string | undefined;
  /** Lo que la acompaña, debajo, en letra normal: las horas y las personas. */
  readonly detalle?: string | undefined;
}

export interface PropsDeLaListaDeCifras {
  readonly opciones: readonly OpcionConCifra[];
  /**
   * Son muchas: en la computadora se desplazan dentro de su caja, que se alcanza con Tab y lleva este
   * nombre.
   */
  readonly nombreSiSeDesplaza?: string | undefined;
}

export function ListaDeCifras({ opciones, nombreSiSeDesplaza }: PropsDeLaListaDeCifras) {
  const conTope = nombreSiSeDesplaza !== undefined;
  const s = listaDeCifras({ conTope });
  return (
    <ul
      className={s.raiz()}
      aria-label={nombreSiSeDesplaza}
      // Lo que se desliza se alcanza con el teclado (axe).
      tabIndex={conTope ? 0 : undefined}
    >
      {opciones.map((o, i) => (
        <li key={i} className={s.opcion()}>
          {o.cifra === undefined ? null : (
            <Cifra numero={o.cifra} unidad={o.unidad} tamano="mediana" />
          )}
          {o.detalle ? <p className={s.detalle()}>{o.detalle}</p> : null}
        </li>
      ))}
    </ul>
  );
}

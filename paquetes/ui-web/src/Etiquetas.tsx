// Etiquetas cortas en fila (EX-08, R45): los oficios de una persona en su ficha, los distritos que eligió.
// Son una lista con nombre: el lector de pantalla dice cuántas son. Con `alQuitar`, cada una es un botón que
// la quita, y el foco pasa a la que sigue.
import { etiquetas as receta } from "@coddvisor/ui-recetas";
import { type RefObject, useRef } from "react";
import { QUITAR, useFocoAlQuitar } from "./al-quitar.ts";
import { IconoQuitar } from "./Iconos.tsx";

export interface Etiqueta {
  readonly valor: string;
  readonly texto: string;
}

export type PropsDeLasEtiquetas = {
  /** El nombre de la lista, para quien no la ve. */
  readonly nombre: string;
  readonly etiquetas: readonly Etiqueta[];
  /** «celeste»: lo que distingue a una tarjeta de otra, como a qué opción postuló. */
  readonly tono?: "gris" | "celeste";
} & (
  | { readonly alQuitar?: undefined }
  | {
      readonly alQuitar: (valor: string) => void;
      /** Cómo se llama el botón de cada una: «Quitar Comas, Lima». */
      readonly quitar: (texto: string) => string;
      /** Adónde va el foco al quitar la última: a lo que suma otra. Sin esto, a la lista, que quedó vacía. */
      readonly siNoQueda?: RefObject<HTMLElement | null>;
    }
);

export function Etiquetas(props: PropsDeLasEtiquetas) {
  const { nombre, etiquetas } = props;
  const s = receta({ tono: props.tono });
  const caja = useRef<HTMLUListElement>(null);
  const anotar = useFocoAlQuitar(caja, (props.alQuitar && props.siNoQueda) || caja);
  return (
    // Sin ninguna, sigue en la página y puede tomar el foco de la última que se quitó.
    <ul ref={caja} aria-label={nombre} tabIndex={-1} className={s.raiz()}>
      {etiquetas.map((e, i) => (
        <li key={e.valor} className={s.elemento()}>
          {props.alQuitar ? (
            <button
              type="button"
              {...{ [QUITAR]: "" }}
              aria-label={props.quitar(e.texto)}
              className={s.boton()}
              onClick={() => {
                anotar(i);
                props.alQuitar(e.valor);
              }}
            >
              {e.texto}
              <IconoQuitar />
            </button>
          ) : (
            <span className={s.etiqueta()}>{e.texto}</span>
          )}
        </li>
      ))}
    </ul>
  );
}

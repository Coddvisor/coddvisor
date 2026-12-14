// Opciones en píldoras (EX-08): el período de una lista («Hoy», «Semana»,
// «Mes»…) y el selector de un formulario («Gasto» y «Compra», cada uno con su
// ícono). Son radios de verdad: con el teclado se mueve con las flechas, y el
// lector de pantalla dice cuántas hay y cuál está elegida.
import { type PropsDePildoras, pildoras } from "@coddvisor/ui-recetas";
import { type ReactNode, useId } from "react";

export interface OpcionDePildora {
  readonly valor: string;
  readonly texto: ReactNode;
  /** Un ícono delante del texto: el selector de un formulario lo lleva. */
  readonly icono?: ReactNode;
}

export interface PropsDePildorasDelCatalogo extends PropsDePildoras {
  /** Cómo se anuncia el grupo: lo que se está eligiendo. */
  readonly nombre: string;
  readonly opciones: readonly OpcionDePildora[];
  readonly valor: string;
  readonly alCambiar: (valor: string) => void;
}

export function Pildoras({
  nombre,
  opciones,
  valor,
  alCambiar,
  forma,
}: PropsDePildorasDelCatalogo) {
  const s = pildoras({ forma });
  const grupo = useId();
  return (
    <div role="radiogroup" aria-label={nombre} className={s.raiz()}>
      {opciones.map((o) => (
        <label key={o.valor} className={s.opcion()}>
          <input
            type="radio"
            name={grupo}
            value={o.valor}
            checked={o.valor === valor}
            onChange={() => alCambiar(o.valor)}
            className={s.entrada()}
          />
          {o.icono}
          {o.texto}
        </label>
      ))}
    </div>
  );
}

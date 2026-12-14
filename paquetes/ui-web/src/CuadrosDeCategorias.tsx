// Los cuadros de categorías de un pago (RF-CAJ-08): radios grandes con su
// ícono, y al final, para quien puede, «Añadir categoría». El elegido se
// rellena en tinta sin cambiar de lugar ni de tamaño: al tocar, nada salta.
import { cuadrosDeCategorias } from "@coddvisor/ui-recetas";
import { type ReactNode, useId } from "react";

export interface CategoriaParaElegir {
  readonly valor: string;
  readonly texto: ReactNode;
  readonly icono?: ReactNode;
}

export interface PropsDeCuadrosDeCategorias {
  /** Cómo se anuncia el grupo: «Categoría». */
  readonly nombre: string;
  readonly categorias: readonly CategoriaParaElegir[];
  /** La elegida, o null si todavía no eligió. */
  readonly valor: string | null;
  readonly alElegir: (valor: string) => void;
  /** El cuadro del final: abre el cuadro para crear una categoría. */
  readonly anadir?: {
    readonly texto: string;
    readonly icono?: ReactNode;
    readonly alAnadir: () => void;
  };
}

export function CuadrosDeCategorias({
  nombre,
  categorias,
  valor,
  alElegir,
  anadir,
}: PropsDeCuadrosDeCategorias) {
  const s = cuadrosDeCategorias();
  const grupo = useId();
  return (
    <div role="radiogroup" aria-label={nombre} className={s.raiz()}>
      {categorias.map((c) => (
        <label key={c.valor} className={s.cuadro()}>
          <input
            type="radio"
            name={grupo}
            value={c.valor}
            checked={c.valor === valor}
            onChange={() => alElegir(c.valor)}
            className={s.entrada()}
          />
          {c.icono ? <span className={s.icono()}>{c.icono}</span> : null}
          <span className={s.nombre()}>{c.texto}</span>
        </label>
      ))}
      {anadir ? (
        <button type="button" onClick={anadir.alAnadir} className={s.anadir()}>
          {anadir.icono ? <span className={s.icono()}>{anadir.icono}</span> : null}
          <span className={s.nombre()}>{anadir.texto}</span>
        </button>
      ) : null}
    </div>
  );
}

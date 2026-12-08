// Las piezas que ordenan una pantalla: la tarjeta (una tarjeta, un tema; EX-21),
// la lista de datos, la pila y el formulario. Una pantalla no escribe clases:
// elige estas piezas.
import { listaDeDatos, type PropsDePila, pila, tarjeta, titulo } from "@coddvisor/ui-recetas";
import { type ComponentProps, type ReactNode, type Ref, useId } from "react";

export function Tarjeta({
  titulo: tituloVisible,
  refDelTitulo,
  children,
}: {
  /** El título de la tarjeta: se ve y nombra la región, el mismo para todos. */
  readonly titulo?: ReactNode;
  /**
   * Para llevar el foco al título cuando la tarjeta se abre en la misma página
   * (una hoja): el título se puede enfocar y muestra su anillo.
   */
  readonly refDelTitulo?: Ref<HTMLHeadingElement>;
  readonly children: ReactNode;
}) {
  const id = useId();
  const enfocable = refDelTitulo !== undefined;
  return tituloVisible ? (
    <section aria-labelledby={id} className={tarjeta()}>
      <h2
        ref={refDelTitulo}
        id={id}
        tabIndex={enfocable ? -1 : undefined}
        className={titulo({ nivel: 2, enfocable })}
      >
        {tituloVisible}
      </h2>
      {children}
    </section>
  ) : (
    <div className={tarjeta()}>{children}</div>
  );
}

export interface Dato {
  readonly etiqueta: ReactNode;
  /** null o vacío: el dato falta, y se dice con la raya. */
  readonly valor: ReactNode | null;
}

/**
 * Un dato que falta (EX-19): una raya en el color del texto apagado. Nunca un
 * cero, que es un dato; nunca un blanco, que parece que no cargó; nunca se
 * borra la fila, que esconde qué se preguntó.
 */
const FALTA = "\u2014";

export function ListaDeDatos({ datos }: { readonly datos: readonly Dato[] }) {
  const s = listaDeDatos();
  return (
    <dl className={s.raiz()}>
      {datos.map((d, i) => (
        <div key={i} className={s.fila()}>
          <dt className={s.termino()}>{d.etiqueta}</dt>
          {d.valor === null || d.valor === undefined || d.valor === "" ? (
            <dd className={s.falta()}>{FALTA}</dd>
          ) : (
            <dd className={s.valor()}>{d.valor}</dd>
          )}
        </div>
      ))}
    </dl>
  );
}

export function Pila({ espacio, children }: { readonly children: ReactNode } & PropsDePila) {
  return <div className={pila({ espacio })}>{children}</div>;
}

/** Un formulario: sus campos uno debajo de otro. Nunca valida con el navegador: lo dice la pantalla. */
export function Formulario({
  children,
  ...resto
}: Omit<ComponentProps<"form">, "className" | "style">) {
  return (
    <form noValidate {...resto} className={pila({ espacio: "grande" })}>
      {children}
    </form>
  );
}

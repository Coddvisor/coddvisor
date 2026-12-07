// Las piezas que ordenan una pantalla: la tarjeta (una tarjeta, un tema; EX-21),
// la lista de datos, la pila y el formulario. Una pantalla no escribe clases:
// elige estas piezas.
import { listaDeDatos, type PropsDePila, pila, tarjeta } from "@coddvisor/ui-recetas";
import type { ComponentProps, ReactNode } from "react";

export function Tarjeta({
  etiqueta,
  children,
}: {
  /** El nombre de la región, si la tarjeta es una sección con título. */
  readonly etiqueta?: string;
  readonly children: ReactNode;
}) {
  return etiqueta ? (
    <section aria-label={etiqueta} className={tarjeta()}>
      {children}
    </section>
  ) : (
    <div className={tarjeta()}>{children}</div>
  );
}

export interface Dato {
  readonly etiqueta: ReactNode;
  readonly valor: ReactNode;
}

export function ListaDeDatos({ datos }: { readonly datos: readonly Dato[] }) {
  const s = listaDeDatos();
  return (
    <dl className={s.raiz()}>
      {datos.map((d, i) => (
        <div key={i} className={s.fila()}>
          <dt className={s.termino()}>{d.etiqueta}</dt>
          <dd className={s.valor()}>{d.valor}</dd>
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

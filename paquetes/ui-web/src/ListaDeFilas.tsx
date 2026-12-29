// Una lista de filas (EX-08): las personas de un equipo, las invitaciones, los
// locales. Cada fila dice qué es, sus datos y su situación, y lleva lo que se
// hace con ella. Es una lista de verdad: el lector de pantalla dice cuántas hay.
//
// Una fila con `href` se toca entera (R12): su título es el enlace, que cubre la fila, y lo que lleva
// encima (una acción) se sigue tocando aparte. El enlace se llama como el título: lo demás de la fila se
// lee después, en su orden.
//
// Con `forma="accesos"` (R36) es la lista de lo que hay en otras pantallas, como Mi perfil: va dentro de
// una tarjeta, sin caja propia, y cada fila lleva su ícono y una flecha.
//
// Con `forma="tareas"` (R51) es lo que falta hacer (EX-15): cada fila lleva su ícono, qué pasa y un solo botón.
// Varias filas pueden decir «Revisar»: el lector de pantalla lee además el título y los datos de la suya.
import { listaDeFilas, tonoDeTarea } from "@coddvisor/ui-recetas";
import { cloneElement, type MouseEvent, type ReactElement, type ReactNode, useId } from "react";
import { IconoIr } from "./Iconos.tsx";
import { EnlaceDeLaPagina } from "./navegacion.tsx";

export interface FilaDeLista {
  /** Lo que distingue a la fila: no se repite en la lista. */
  readonly id: string;
  /** Su nombre: un texto, o el botón o el enlace que la abre. */
  readonly titulo: ReactNode;
  /** Sus datos, uno por línea, en el texto apagado. */
  readonly detalles?: readonly ReactNode[];
  /** Su situación, en una pastilla. */
  readonly estado?: ReactNode;
  /** Lo que se hace con ella: dos botones como máximo. */
  readonly accion?: ReactNode;
  /** A dónde lleva la fila, si se toca entera: su título se vuelve el enlace. */
  readonly href?: string | undefined;
  /** La fila que está abierta al lado de la lista: se marca y se anuncia como la actual. */
  readonly elegida?: boolean | undefined;
  /** Al tocar el enlace, antes de navegar. Con preventDefault, quien usa la lista decide qué hacer. */
  readonly alTocar?: ((e: MouseEvent<HTMLAnchorElement>) => void) | undefined;
  /** Una línea al final, a todo el ancho: lo que sigue. */
  readonly nota?: ReactNode;
}

/** Una fila que lleva a otra pantalla: siempre con su destino y su ícono, decorativo. No lleva botones. */
export interface FilaDeAcceso extends Pick<FilaDeLista, "id" | "titulo" | "detalles"> {
  readonly href: string;
  readonly icono: ReactElement;
}

/** Algo por hacer: qué pasa, hasta cuándo y su botón. */
export interface FilaDeTarea extends Pick<FilaDeLista, "id" | "titulo" | "detalles"> {
  /** Decorativo. */
  readonly icono: ReactElement;
  /** El único botón de la fila: un verbo. */
  readonly accion: ReactElement<{ readonly "aria-describedby"?: string }>;
  /** Tiene plazo o frena algo: su ícono va en el color de aviso. Lo que apura lo dice también el texto. */
  readonly apura?: boolean;
}

export type PropsDeListaDeFilas = {
  /** Cómo se anuncia la lista: el mismo texto que la nombra en la pantalla. */
  readonly nombre: string;
} & (
  | { readonly forma?: "caja"; readonly filas: readonly FilaDeLista[] }
  | { readonly forma: "accesos"; readonly filas: readonly FilaDeAcceso[] }
  | { readonly forma: "tareas"; readonly filas: readonly FilaDeTarea[] }
);

export function ListaDeFilas({ nombre, forma, filas }: PropsDeListaDeFilas) {
  const s = listaDeFilas({ forma });
  const base = useId();
  return (
    <ul aria-label={nombre} className={s.raiz()}>
      {filas.map((f: FilaDeLista & Partial<Pick<FilaDeTarea, "icono" | "apura">>, i) => (
        <li key={f.id} className={s.fila()}>
          {f.icono ? (
            <span
              className={
                forma === "tareas" ? `${s.icono()} ${tonoDeTarea({ apura: f.apura })}` : s.icono()
              }
            >
              {f.icono}
            </span>
          ) : null}
          <div id={forma === "tareas" ? `${base}-${i}` : undefined} className={s.cuerpo()}>
            <span className={s.titulo()}>
              {f.href ? (
                <EnlaceDeLaPagina
                  href={f.href}
                  className={s.enlace()}
                  aria-current={f.elegida ? "true" : undefined}
                  onClick={f.alTocar}
                >
                  {f.titulo}
                </EnlaceDeLaPagina>
              ) : (
                f.titulo
              )}
            </span>
            {(f.detalles ?? []).map((d, n) => (
              <span key={n} className={s.detalle()}>
                {d}
              </span>
            ))}
          </div>
          {f.estado || f.accion ? (
            <div className={s.pie()}>
              {f.estado ? <div className={s.estado()}>{f.estado}</div> : null}
              {forma === "tareas"
                ? cloneElement(f.accion as FilaDeTarea["accion"], {
                    "aria-describedby": `${base}-${i}`,
                  })
                : f.accion}
            </div>
          ) : null}
          {f.nota ? <p className={s.nota()}>{f.nota}</p> : null}
          {forma === "accesos" ? <IconoIr clase={s.flecha()} /> : null}
        </li>
      ))}
    </ul>
  );
}

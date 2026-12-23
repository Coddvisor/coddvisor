// El encabezado de una página (EX-08): «Volver» si la página sale de otra, el título, que es el nombre
// de la página, su bajada y sus acciones. La acción principal, si la hay, es la única ámbar de la
// página (EX-10): el encabezado no pinta ninguna, las recibe hechas. La portada es la de una página de
// inicio: un bloque oscuro a todo el ancho bajo la cabecera, con el título grande.
import { boton, encabezado, rotulo } from "@coddvisor/ui-recetas";
import type { ReactNode } from "react";
import { IconoVolver } from "./Iconos.tsx";
import { EnlaceDeLaPagina } from "./navegacion.tsx";

export interface PropsDelEncabezado {
  /** El nombre de la página: el mismo de su pestaña en el menú (EX-22). */
  readonly titulo: ReactNode;
  readonly bajada?: ReactNode;
  /** A dónde vuelve: «Volver a los avisos». */
  readonly volver?: { readonly texto: string; readonly href: string } | undefined;
  /** Los botones de la página, como «Invitar» o «Publicar». */
  readonly acciones?: ReactNode;
  /** El rótulo sobre el título, en la letra de máquina: dice de qué trata la página, como en coddvisor.com. */
  readonly antetitulo?: ReactNode;
  /** La portada oscura de una página de inicio. */
  readonly portada?: boolean | undefined;
}

export function Encabezado({
  antetitulo,
  titulo,
  bajada,
  volver,
  acciones,
  portada,
}: PropsDelEncabezado) {
  const s = encabezado({ portada });
  return (
    <div data-tema={portada ? "oscuro" : undefined} className={s.raiz()}>
      <div className={s.dentro()}>
        {volver ? (
          <EnlaceDeLaPagina
            href={volver.href}
            className={`${boton({ intent: "discreto" })} ${s.volver()}`}
          >
            <IconoVolver />
            {volver.texto}
          </EnlaceDeLaPagina>
        ) : null}
        {antetitulo ? <p className={rotulo()}>{antetitulo}</p> : null}
        <div className={s.fila()}>
          <h1 className={s.titulo()}>{titulo}</h1>
          {acciones ? <div className={s.acciones()}>{acciones}</div> : null}
        </div>
        {bajada ? <p className={s.bajada()}>{bajada}</p> : null}
      </div>
    </div>
  );
}

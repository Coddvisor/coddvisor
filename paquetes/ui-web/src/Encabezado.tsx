// El encabezado de una página (EX-08): «Volver» si la página sale de otra, el título, que es el nombre
// de la página, su bajada y sus acciones. La acción principal, si la hay, es la única ámbar de la
// página (EX-10): el encabezado no pinta ninguna, las recibe hechas. La portada es la de una página de
// inicio: un bloque oscuro a todo el ancho bajo la cabecera, con el título grande.
import { encabezado, rotulo, titulo as tituloDelPaso } from "@coddvisor/ui-recetas";
import { type ReactNode, type Ref, useId } from "react";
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
  /** En qué paso va lo que se hace por pasos: la `BarraDePasos`. */
  readonly pasos?: ReactNode;
  /**
   * Lo que se pide en este paso, grande: «¿Qué puesto busca?». El nombre de la página pasa a rótulo y sigue
   * siendo su título (EX-22).
   */
  readonly pregunta?: ReactNode;
  /** Para llevar el foco a la pregunta al cambiar de paso. */
  readonly refDeLaPregunta?: Ref<HTMLHeadingElement>;
  /** La portada oscura de una página de inicio. */
  readonly portada?: boolean | undefined;
}

export function Encabezado({
  antetitulo,
  titulo,
  bajada,
  volver,
  acciones,
  pasos,
  pregunta,
  refDeLaPregunta,
  portada,
}: PropsDelEncabezado) {
  const s = encabezado({ portada });
  const idDeLosPasos = useId();
  return (
    <div data-tema={portada ? "oscuro" : undefined} className={s.raiz()}>
      <div className={s.dentro()}>
        {volver ? (
          <EnlaceDeLaPagina href={volver.href} className={s.volver()}>
            <IconoVolver />
            {volver.texto}
          </EnlaceDeLaPagina>
        ) : null}
        {pasos ? <div id={idDeLosPasos}>{pasos}</div> : null}
        {antetitulo ? <p className={rotulo()}>{antetitulo}</p> : null}
        <div className={s.fila()}>
          <h1 className={pregunta ? rotulo() : s.titulo()}>{titulo}</h1>
          {acciones ? <div className={s.acciones()}>{acciones}</div> : null}
        </div>
        {pregunta ? (
          <h2
            ref={refDeLaPregunta}
            tabIndex={refDeLaPregunta ? -1 : undefined}
            // El foco llega aquí al cambiar de paso: se oye también en cuál va.
            aria-describedby={pasos ? idDeLosPasos : undefined}
            className={tituloDelPaso({ nivel: 1, enfocable: refDeLaPregunta !== undefined })}
          >
            {pregunta}
          </h2>
        ) : null}
        {bajada ? <p className={s.bajada()}>{bajada}</p> : null}
      </div>
    </div>
  );
}

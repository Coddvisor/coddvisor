// El encabezado de una página (EX-08): «Volver» si la página sale de otra, el título, que es el nombre
// de la página, su bajada y sus acciones. La acción principal, si la hay, es la única ámbar de la
// página (EX-10): el encabezado no pinta ninguna, las recibe hechas.
//
// La portada (RF-TAL-19, EX-17, R36) es el mismo encabezado en un bloque oscuro a todo el ancho, pegado
// a la cabecera y cerrado por abajo con la franja de la marca. La baja abre una página; la alta, el
// inicio, con lugar para explicarse a un lado. La cabecera (Marco) suelta su franja cuando ve la de la
// portada: quien pone una portada no avisa nada. Va antes de la Pagina, nunca dentro: tiene su propio ancho.
import { boton, encabezado, rotulo } from "@coddvisor/ui-recetas";
import type { ReactNode } from "react";
import { IconoVolver } from "./Iconos.tsx";
import { Iniciales } from "./Iniciales.tsx";
import { EnlaceDeLaPagina } from "./navegacion.tsx";
import { Papeles } from "./Papeles.tsx";

interface LoDeTodoEncabezado {
  /**
   * El nombre de la página: el mismo de su fila en el menú (EX-22). Es siempre el h1, también en la portada
   * de una persona: de él salen el nombre de la pestaña y el foco al llegar.
   */
  readonly titulo: ReactNode;
  /** A dónde vuelve: «Volver a los avisos». */
  readonly volver?: { readonly texto: string; readonly href: string } | undefined;
  /** Los botones de la página, como «Invitar» o «Publicar». En la portada alta van bajo la bajada. */
  readonly acciones?: ReactNode;
}

interface EnPortada {
  /** La línea bajo el título: dice de qué trata la página. Una portada no va sin ella (R36). */
  readonly bajada: NonNullable<ReactNode>;
}

interface ConRotulo {
  /** El rótulo sobre el título, en la letra de máquina: dice de qué trata la página, como en coddvisor.com. */
  readonly antetitulo?: ReactNode;
  readonly persona?: undefined;
}

export type PropsDelEncabezado = LoDeTodoEncabezado &
  (
    | (ConRotulo & {
        readonly portada?: undefined;
        readonly bajada?: ReactNode;
        readonly lado?: undefined;
      })
    | (ConRotulo & EnPortada & { readonly portada: "baja"; readonly lado?: undefined })
    | (EnPortada & {
        readonly portada: "baja";
        /** El nombre de la persona de quien es la página: va grande, con sus iniciales, bajo el título. */
        readonly persona: string;
        readonly antetitulo?: undefined;
        readonly lado?: undefined;
      })
    | (ConRotulo &
        EnPortada & {
          readonly portada: "alta";
          /** Lo que explica la página, a un lado del título. Solo se ve en la computadora. */
          readonly lado?: ReactNode;
        })
  );

export function Encabezado({
  antetitulo,
  titulo,
  bajada,
  volver,
  acciones,
  portada,
  persona,
  lado,
}: PropsDelEncabezado) {
  const s = encabezado({ portada, dePersona: persona !== undefined });
  const elVolver = volver ? (
    <EnlaceDeLaPagina
      href={volver.href}
      className={`${boton({ intent: "discreto" })} ${s.volver()}`}
    >
      <IconoVolver />
      {volver.texto}
    </EnlaceDeLaPagina>
  ) : null;
  const laBajada = bajada ? <p className={s.bajada()}>{bajada}</p> : null;
  const lasAcciones = acciones ? <div className={s.acciones()}>{acciones}</div> : null;

  const cuerpo =
    persona === undefined ? (
      <>
        {elVolver}
        {antetitulo ? <p className={rotulo()}>{antetitulo}</p> : null}
        <div className={s.fila()}>
          <h1 className={s.titulo()}>{titulo}</h1>
          {portada === "alta" ? null : lasAcciones}
        </div>
        {laBajada}
        {portada === "alta" ? lasAcciones : null}
      </>
    ) : (
      <>
        {elVolver}
        <div className={s.fila()}>
          <div className={s.conPersona()}>
            <span className={s.iniciales()}>
              <Iniciales nombre={persona} tamano="grande" tono="suave" />
            </span>
            <div className={s.persona()}>
              <h1 className={s.pagina()}>{titulo}</h1>
              <p className={s.titulo()}>{persona}</p>
              {laBajada}
            </div>
          </div>
          {lasAcciones}
        </div>
      </>
    );

  if (!portada) return <div className={s.raiz()}>{cuerpo}</div>;
  return (
    <div data-portada={portada}>
      <div data-tema="oscuro" className={s.bloque()}>
        <div className={s.dentro()}>
          <div className={s.cuerpo()}>{cuerpo}</div>
          {lado ? <div className={s.lado()}>{lado}</div> : null}
        </div>
      </div>
      <div aria-hidden="true" className={s.franja()}>
        <Papeles />
      </div>
    </div>
  );
}

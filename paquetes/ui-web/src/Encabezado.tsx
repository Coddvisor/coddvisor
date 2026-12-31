// El encabezado de una página (EX-08): «Volver» si la página sale de otra, el título, que es el nombre
// de la página, su bajada y sus acciones. La acción principal, si la hay, es la única ámbar de la
// página (EX-10): el encabezado no pinta ninguna, las recibe hechas.
//
// La portada (RF-TAL-19, EX-17, R36) es el mismo encabezado en un bloque oscuro a todo el ancho, pegado
// a la cabecera y cerrado por abajo con la franja de la marca. La baja abre una página; la alta, el
// inicio, con lugar para explicarse a un lado. La cabecera (Marco) suelta su franja cuando ve la de la
// portada: quien pone una portada no avisa nada. Va antes de la Pagina, nunca dentro: tiene su propio ancho.
import { boton, encabezado, rotulo, titulo as tituloDelPaso } from "@coddvisor/ui-recetas";
import { type ReactNode, type Ref, useId } from "react";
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
  /** Un segundo dato de la bajada, en su propio renglón: la razón social bajo el nombre del negocio. */
  readonly bajadaAparte?: ReactNode;
  /** A dónde vuelve: «Volver a los avisos». */
  readonly volver?: { readonly texto: string; readonly href: string } | undefined;
  /** Los botones de la página, como «Invitar» o «Publicar». En la portada alta van bajo la bajada. */
  readonly acciones?: ReactNode;
}

interface EnPortada {
  readonly firmado?: undefined;
  readonly dato?: undefined;
  /** La línea bajo el título: dice de qué trata la página. Una portada no va sin ella (R36). */
  readonly bajada: NonNullable<ReactNode>;
}

interface ConRotulo {
  /** El rótulo sobre el título, en la letra de máquina: dice de qué trata la página, como en coddvisor.com. */
  readonly antetitulo?: ReactNode;
  readonly persona?: undefined;
}

/** Lo que se hace por pasos, uno por vez (R12, T89). Solo en el encabezado sin portada. */
interface PorPasos {
  /** En qué paso va: la `BarraDePasos`. */
  readonly pasos?: ReactNode;
  /**
   * Lo que se pide en este paso, grande: «¿Qué puesto busca?». El nombre de la página pasa a rótulo y sigue
   * siendo su título (EX-22).
   */
  readonly pregunta?: ReactNode;
  /** Para llevar el foco a la pregunta al cambiar de paso. */
  readonly refDeLaPregunta?: Ref<HTMLHeadingElement>;
}
interface SinPasos {
  readonly pasos?: undefined;
  readonly pregunta?: undefined;
  readonly refDeLaPregunta?: undefined;
}

export type PropsDelEncabezado = LoDeTodoEncabezado &
  (
    | (ConRotulo &
        PorPasos & {
          readonly portada?: undefined;
          readonly bajada?: ReactNode;
          readonly lado?: undefined;
          readonly negocio?: undefined;
          /** La página de una sola cosa, como un aviso (R41): lleva la firma de la marca y la luz de arriba. */
          readonly firmado?: boolean;
          /** Lo primero que se busca de ella, grande y antes de la bajada: el sueldo de un aviso. */
          readonly dato?: string | undefined;
        })
    | (SinPasos & {
        /** El nombre del negocio de quien es la página: va con sus iniciales, la firma de la marca y la luz de arriba. */
        readonly negocio: string;
        readonly bajada?: ReactNode;
        readonly portada?: undefined;
        readonly antetitulo?: undefined;
        readonly persona?: undefined;
        readonly lado?: undefined;
        readonly firmado?: undefined;
        readonly dato?: undefined;
      })
    | (ConRotulo &
        SinPasos &
        EnPortada & {
          readonly portada: "baja";
          readonly lado?: undefined;
          readonly negocio?: undefined;
        })
    | (SinPasos &
        EnPortada & {
          readonly portada: "baja";
          /** El nombre de la persona de quien es la página: va grande, con sus iniciales, bajo el título. */
          readonly persona: string;
          readonly antetitulo?: undefined;
          readonly lado?: undefined;
          readonly negocio?: undefined;
        })
    | (ConRotulo &
        SinPasos &
        EnPortada & {
          readonly portada: "alta";
          readonly negocio?: undefined;
          /** Lo que explica la página, a un lado del título. Solo se ve en la computadora. */
          readonly lado?: ReactNode;
        })
  );

export function Encabezado({
  antetitulo,
  titulo,
  bajada,
  bajadaAparte,
  volver,
  acciones,
  pasos,
  pregunta,
  refDeLaPregunta,
  portada,
  persona,
  negocio,
  lado,
  firmado,
  dato,
}: PropsDelEncabezado) {
  const s = encabezado({ portada, dePersona: persona !== undefined });
  const idDeLosPasos = useId();
  const elVolver = volver ? (
    <EnlaceDeLaPagina
      href={volver.href}
      className={`${boton({ intent: "discreto" })} ${s.volver()}`}
    >
      <IconoVolver />
      {volver.texto}
    </EnlaceDeLaPagina>
  ) : null;
  const laBajada =
    bajada || dato ? (
      <p className={s.bajada()}>
        {dato ? <strong className={s.dato()}>{dato}</strong> : null}
        {dato && bajada ? " " : null}
        {bajada}
        {bajadaAparte ? <span className={s.bajadaAparte()}>{bajadaAparte}</span> : null}
      </p>
    ) : null;
  const laFirma = (
    <div aria-hidden="true" className={s.firma()}>
      <Papeles />
    </div>
  );
  const lasAcciones = acciones ? <div className={s.acciones()}>{acciones}</div> : null;

  // Sin portada, la bajada va pegada al título y las acciones quedan a la derecha de los dos, como en la maqueta.
  const conElTitulo = !portada && !pregunta && laBajada !== null && lasAcciones !== null;
  const elTitulo = <h1 className={pregunta ? rotulo() : s.titulo()}>{titulo}</h1>;

  const cuerpo =
    negocio !== undefined ? (
      <>
        {elVolver}
        <div className={s.fila()}>
          <div className={s.conNegocio()}>
            <Iniciales nombre={negocio} forma="cuadro" tamano="grande" />
            <div className={s.delNegocio()}>
              {laFirma}
              <h1 className={s.titulo()}>{titulo}</h1>
              {laBajada}
            </div>
          </div>
          {lasAcciones}
        </div>
      </>
    ) : persona === undefined ? (
      <>
        {elVolver}
        {pasos ? <div id={idDeLosPasos}>{pasos}</div> : null}
        {firmado ? laFirma : null}
        {antetitulo ? <p className={rotulo()}>{antetitulo}</p> : null}
        <div className={s.fila()}>
          {conElTitulo ? (
            <div className={s.persona()}>
              {elTitulo}
              {laBajada}
            </div>
          ) : (
            elTitulo
          )}
          {portada === "alta" ? null : lasAcciones}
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
        {conElTitulo ? null : laBajada}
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

  if (!portada)
    return (
      <div className={s.raiz()} data-con-luz={negocio === undefined && !firmado ? undefined : ""}>
        {cuerpo}
      </div>
    );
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

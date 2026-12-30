// Un panel lateral (EX-08): ver o cambiar una cosa sin salir de la lista
// (invitar a alguien, el detalle de una persona, sumar un local). Es el
// diálogo del navegador: atrapa el foco y se cierra con Escape o con
// «Cerrar». Solo existe mientras está abierto.
//
// El foco: al abrir va al título, que lo anuncia; al cerrar vuelve a lo que lo
// abrió. Si el panel cambia por dentro (`paso`), va otra vez al título: lo que se
// tocó ya no está. Como en la confirmación, el diálogo se cierra en el efecto de diseño,
// mientras sigue en la página, y el foco se devuelve a mano.
import { panelLateral, titulo as tituloDe } from "@coddvisor/ui-recetas";
import { type ReactNode, useEffect, useId, useLayoutEffect, useRef } from "react";
import { Boton } from "./Boton.tsx";

export interface PropsDelPanelLateral {
  readonly abierto: boolean;
  readonly titulo: ReactNode;
  /** El verbo de cerrar sin hacer nada más: «Cerrar». */
  readonly cerrar: ReactNode;
  readonly alCerrar: () => void;
  readonly children: ReactNode;
  /** Lo que queda al pie, a la vista mientras lo de arriba se corre. */
  readonly pie?: ReactNode;
  /** Mientras envía no se cierra: no se sabría si salió. */
  readonly ocupado?: boolean;
  /**
   * En qué va, si el mismo panel tiene varios pasos: «los datos», «la revisión». Al cambiar, lo de adentro empieza
   * arriba y el foco va al título, que dice cuál es.
   */
  readonly paso?: string | undefined;
}

export function PanelLateral({ abierto, ...resto }: PropsDelPanelLateral) {
  return abierto ? <Abierto {...resto} /> : null;
}

function Abierto({
  titulo,
  cerrar,
  alCerrar,
  children,
  pie,
  ocupado = false,
  paso,
}: Omit<PropsDelPanelLateral, "abierto">) {
  const ref = useRef<HTMLDialogElement>(null);
  const tituloRef = useRef<HTMLHeadingElement>(null);
  const id = useId();
  useLayoutEffect(() => {
    const d = ref.current;
    const quienAbrio =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (d && !d.open) d.showModal();
    tituloRef.current?.focus();
    return () => {
      d?.close();
      if (quienAbrio?.isConnected) quienAbrio.focus();
    };
  }, []);
  const cuerpoRef = useRef<HTMLDivElement>(null);
  const pasoDeAntes = useRef(paso);
  useEffect(() => {
    if (pasoDeAntes.current === paso) return;
    pasoDeAntes.current = paso;
    // En una pantalla baja se corre el panel entero; en las demás, solo lo de adentro.
    ref.current?.scrollTo(0, 0);
    cuerpoRef.current?.scrollTo(0, 0);
    tituloRef.current?.focus();
  }, [paso]);
  const s = panelLateral({ conPie: Boolean(pie) });
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      className={s.raiz()}
      onCancel={(e) => {
        // El Escape de un diálogo que está dentro del panel (una confirmación) es solo suyo.
        if (e.target !== e.currentTarget) return;
        e.preventDefault();
        if (!ocupado) alCerrar();
      }}
      // Con un segundo Escape seguido, el navegador lo cierra sin preguntar.
      onClose={(e) => {
        const d = e.currentTarget;
        if (e.target !== d || d.open) return;
        if (ocupado) d.showModal();
        else alCerrar();
      }}
    >
      <div className={s.cabecera()}>
        <h2
          ref={tituloRef}
          id={id}
          tabIndex={-1}
          className={tituloDe({ nivel: 2, enfocable: true })}
        >
          {titulo}
        </h2>
        <Boton intent="enlace" disabled={ocupado} onClick={alCerrar}>
          {cerrar}
        </Boton>
      </div>
      <div ref={cuerpoRef} className={s.cuerpo()}>
        {children}
      </div>
      {pie ? <div className={s.pie()}>{pie}</div> : null}
    </dialog>
  );
}

// Un diálogo con algo que llenar (EX-08): elegir el motivo de un reporte, invitar a una entrevista. Arriba,
// su título y «Volver»; abajo, siempre a la vista, el botón que envía. No lleva ámbar (R12, decisión 9).
//
// Es el diálogo del navegador: atrapa el foco y se cierra con Escape. Solo existe mientras está abierto. Sin
// sombra (EX-17): lo separan su borde y la página oscurecida.
//
// El foco: al abrir va al título, que lo anuncia; al cerrar vuelve a lo que lo abrió. El diálogo se cierra en
// el efecto de diseño, mientras sigue en la página: si React ya lo hubiera sacado, el navegador no sabría a
// dónde devolver el foco. Por eso además se devuelve a mano.
import { dialogo, titulo as tituloDe } from "@coddvisor/ui-recetas";
import { type ReactNode, type RefObject, useId, useLayoutEffect, useRef } from "react";
import { Boton } from "./Boton.tsx";

/**
 * La caja de un diálogo abierto, la misma del diálogo y de la confirmación: abre, lleva el foco, cierra con
 * Escape y lo devuelve. No sale del catálogo: las pantallas usan `Dialogo` o `Confirmacion`.
 */
export function CajaDeDialogo({
  nombre,
  clase,
  foco,
  alCerrar,
  ocupado,
  children,
}: {
  /** El id de lo que le da nombre: su título. */
  readonly nombre: string;
  readonly clase: string;
  /** Lo que recibe el foco al abrir. */
  readonly foco: RefObject<HTMLElement | null>;
  readonly alCerrar: () => void;
  /** Mientras envía no se cierra: no se sabría si salió. */
  readonly ocupado: boolean;
  readonly children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const d = ref.current;
    const quienAbrio =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (d && !d.open) d.showModal();
    foco.current?.focus();
    return () => {
      d?.close();
      if (quienAbrio?.isConnected) quienAbrio.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={nombre}
      className={clase}
      // Lo de este diálogo es solo suyo: si está dentro de un panel, el panel no se entera.
      onCancel={(e) => {
        e.stopPropagation();
        e.preventDefault();
        if (!ocupado) alCerrar();
      }}
      // Con un segundo Escape seguido, el navegador lo cierra sin preguntar.
      onClose={(e) => {
        e.stopPropagation();
        const d = e.currentTarget;
        if (d.open) return;
        if (ocupado) d.showModal();
        else alCerrar();
      }}
    >
      {children}
    </dialog>
  );
}

export interface PropsDelDialogo {
  readonly abierto: boolean;
  readonly titulo: ReactNode;
  /** El verbo de cerrar sin hacer nada: «Volver». */
  readonly volver: ReactNode;
  readonly alVolver: () => void;
  /** El botón que envía: queda a la vista aunque lo de arriba se corra. Vacío si solo hay algo que leer. */
  readonly pie: ReactNode;
  /** Mientras envía, no se cierra. */
  readonly ocupado?: boolean;
  readonly children: ReactNode;
}

export function Dialogo({ abierto, ...resto }: PropsDelDialogo) {
  return abierto ? <Abierto {...resto} /> : null;
}

function Abierto({
  titulo,
  volver,
  alVolver,
  pie,
  ocupado = false,
  children,
}: Omit<PropsDelDialogo, "abierto">) {
  const tituloRef = useRef<HTMLHeadingElement>(null);
  const id = useId();
  const s = dialogo();
  return (
    <CajaDeDialogo
      nombre={id}
      clase={s.raiz()}
      foco={tituloRef}
      alCerrar={alVolver}
      ocupado={ocupado}
    >
      <div className={s.cabecera()}>
        <div className={s.titular()}>
          <h2
            ref={tituloRef}
            id={id}
            tabIndex={-1}
            className={tituloDe({ nivel: 2, enfocable: true })}
          >
            {titulo}
          </h2>
        </div>
        <Boton intent="enlace" disabled={ocupado} onClick={alVolver}>
          {volver}
        </Boton>
      </div>
      <div className={s.cuerpo()}>{children}</div>
      {pie == null ? null : (
        <div data-pie="" className={s.pie()}>
          {pie}
        </div>
      )}
    </CajaDeDialogo>
  );
}

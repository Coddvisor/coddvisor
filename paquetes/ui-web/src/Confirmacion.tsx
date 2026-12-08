// Preguntar antes de lo que no se deshace (EX-11): retirar una postulación,
// olvidar la cuenta. Es el diálogo del navegador: atrapa el foco y se cierra
// con Escape. Solo existe mientras está abierto. Sin sombra (EX-17): lo separa
// su borde y la página oscurecida.
//
// El foco: al abrir va a «Volver», que no hace nada que no se deshaga; al
// cerrar, por Escape o por «Volver», vuelve a lo que lo abrió. El diálogo se
// cierra en el efecto de diseño, mientras sigue en la página: si React ya lo
// hubiera sacado, el navegador no sabría a dónde devolver el foco y quedaría
// en el cuerpo de la página. Por eso además se devuelve a mano.
import { confirmacion } from "@coddvisor/ui-recetas";
import { type ReactNode, useId, useLayoutEffect, useRef } from "react";
import { AvisoDeError } from "./AvisoDeError.tsx";
import { Boton } from "./Boton.tsx";
import { Titulo } from "./Texto.tsx";

export interface PropsDeConfirmacion {
  readonly abierta: boolean;
  readonly titulo: ReactNode;
  readonly children: ReactNode;
  /** El verbo de lo que se hace: «Retirar», «Olvidar mis datos». */
  readonly confirmar: ReactNode;
  /** El verbo de volver sin hacer nada. */
  readonly volver: ReactNode;
  readonly alConfirmar: () => void;
  readonly alVolver: () => void;
  readonly cargando?: boolean;
  readonly error?: ReactNode;
}

export function Confirmacion({ abierta, ...resto }: PropsDeConfirmacion) {
  return abierta ? <Abierta {...resto} /> : null;
}

function Abierta({
  titulo,
  children,
  confirmar,
  volver,
  alConfirmar,
  alVolver,
  cargando = false,
  error,
}: Omit<PropsDeConfirmacion, "abierta">) {
  const ref = useRef<HTMLDialogElement>(null);
  const volverRef = useRef<HTMLButtonElement>(null);
  const id = useId();
  useLayoutEffect(() => {
    const d = ref.current;
    const quienAbrio =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (d && !d.open) d.showModal();
    volverRef.current?.focus();
    return () => {
      d?.close();
      if (quienAbrio?.isConnected) quienAbrio.focus();
    };
  }, []);
  const s = confirmacion();
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      className={s.raiz()}
      onCancel={(e) => {
        e.preventDefault();
        if (!cargando) alVolver();
      }}
    >
      <div className={s.cuerpo()}>
        <div id={id}>
          <Titulo nivel={2}>{titulo}</Titulo>
        </div>
        {children}
        {error ? <AvisoDeError>{error}</AvisoDeError> : null}
        <div className={s.acciones()}>
          <Boton intent="secundario" ancho="completo" cargando={cargando} onClick={alConfirmar}>
            {confirmar}
          </Boton>
          <Boton
            ref={volverRef}
            intent="enlace"
            ancho="completo"
            disabled={cargando}
            autoFocus
            onClick={alVolver}
          >
            {volver}
          </Boton>
        </div>
      </div>
    </dialog>
  );
}

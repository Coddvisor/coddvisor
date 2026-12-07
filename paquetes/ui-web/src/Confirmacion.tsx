// Preguntar antes de lo que no se deshace (EX-11): retirar una postulación,
// olvidar la cuenta. Es el diálogo del navegador: atrapa el foco, se cierra
// con Escape y devuelve el foco a lo que lo abrió. Solo existe mientras está
// abierto. Sin sombra (EX-17): lo separa su borde y la página apagada.
import { confirmacion } from "@coddvisor/ui-recetas";
import { type ReactNode, useEffect, useId, useRef } from "react";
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
  const id = useId();
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    return () => d?.close();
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
          <Boton intent="enlace" ancho="completo" disabled={cargando} onClick={alVolver}>
            {volver}
          </Boton>
        </div>
      </div>
    </dialog>
  );
}

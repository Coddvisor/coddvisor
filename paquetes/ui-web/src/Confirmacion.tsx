// Preguntar antes de lo que no se deshace (EX-11): retirar una postulación, olvidar la cuenta. Es un
// diálogo (Dialogo.tsx) con su pregunta y dos botones. Al abrir, el foco va a «Volver», que no hace nada
// que no se deshaga; al cerrar, por Escape o por «Volver», vuelve a lo que lo abrió.
import { confirmacion } from "@coddvisor/ui-recetas";
import { type ReactNode, useId, useRef } from "react";
import { AvisoDeError } from "./AvisoDeError.tsx";
import { Boton } from "./Boton.tsx";
import { CajaDeDialogo } from "./Dialogo.tsx";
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
  const volverRef = useRef<HTMLButtonElement>(null);
  const id = useId();
  const s = confirmacion();
  return (
    <CajaDeDialogo
      nombre={id}
      clase={s.raiz()}
      foco={volverRef}
      alCerrar={alVolver}
      ocupado={cargando}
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
    </CajaDeDialogo>
  );
}

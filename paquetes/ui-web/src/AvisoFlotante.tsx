// Un aviso que aparece abajo, dice lo que pasó («Se anuló Luz de S/ 85.00») y se
// va (EX-14). Se anuncia sin quitarle el foco a nadie (role=status) y se cierra
// con su botón: no desaparece solo antes de que se pueda leer, porque quien lo
// necesita lo cierra a su ritmo y el tiempo lo pone quien lo usa (WCAG 2.2.1).
import { avisoFlotante } from "@coddvisor/ui-recetas";
import { useEffect } from "react";
import { IconoCerrar } from "./Iconos.tsx";

export interface PropsDeAvisoFlotante {
  /** Lo que pasó. Sin texto, no se dibuja nada. */
  readonly texto: string | null;
  /** El nombre del botón que lo cierra. */
  readonly cerrar: string;
  readonly alCerrar: () => void;
  /** Cuántos milisegundos se queda a la vista antes de irse solo. */
  readonly duracion: number;
}

export function AvisoFlotante({ texto, cerrar, alCerrar, duracion }: PropsDeAvisoFlotante) {
  useEffect(() => {
    if (texto === null) return;
    const espera = setTimeout(alCerrar, duracion);
    return () => clearTimeout(espera);
  }, [texto, alCerrar, duracion]);
  if (texto === null) return null;
  const s = avisoFlotante();
  return (
    <div role="status" aria-live="polite" className={s.raiz()}>
      <p className={s.texto()}>{texto}</p>
      <button type="button" aria-label={cerrar} onClick={alCerrar} className={s.cerrar()}>
        <IconoCerrar />
      </button>
    </div>
  );
}

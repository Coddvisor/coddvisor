// Un aviso que aparece abajo, dice lo que pasó («Se anuló Luz de S/ 85.00») y se
// va (EX-14). Se anuncia sin quitarle el foco a nadie (role=status). Se cierra
// con su botón, o solo después de `duracion`, que pone quien lo usa; mientras el
// puntero o el foco estén encima, no se va, y al soltarlo cuenta de nuevo
// (WCAG 2.2.1).
import { avisoFlotante } from "@coddvisor/ui-recetas";
import { useEffect, useState } from "react";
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
  const [encima, setEncima] = useState(false);
  useEffect(() => {
    if (texto === null || encima) return;
    const espera = setTimeout(alCerrar, duracion);
    return () => clearTimeout(espera);
  }, [texto, alCerrar, duracion, encima]);
  if (texto === null) return null;
  const s = avisoFlotante();
  return (
    <div
      role="status"
      aria-live="polite"
      className={s.raiz()}
      onMouseEnter={() => setEncima(true)}
      onMouseLeave={() => setEncima(false)}
      onFocus={() => setEncima(true)}
      onBlur={() => setEncima(false)}
    >
      <p className={s.texto()}>{texto}</p>
      <button type="button" aria-label={cerrar} onClick={alCerrar} className={s.cerrar()}>
        <IconoCerrar />
      </button>
    </div>
  );
}

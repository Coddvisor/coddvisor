// Un enlace para mandar a otra persona (una invitación): el enlace entero a
// la vista, «Copiar» y, si la pantalla lo da, otra forma de mandarlo (por
// WhatsApp). Al copiar, lo dice con ícono y texto y lo anuncia (EX-18). Si el
// navegador no deja copiar, el enlace sigue a la vista para copiarlo a mano.
import { copiarEnlace } from "@coddvisor/ui-recetas";
import { type ReactNode, useState } from "react";
import { Boton, BotonEnlace } from "./Boton.tsx";
import { IconoCopiar, IconoCorrecto } from "./Iconos.tsx";

export interface PropsDeCopiarEnlace {
  /** Qué es el enlace: «Enlace de la invitación». */
  readonly etiqueta: ReactNode;
  readonly enlace: string;
  /** El verbo de copiar: «Copiar el enlace». */
  readonly copiar: ReactNode;
  /** Lo que se dice al copiar: «Enlace copiado». */
  readonly copiado: ReactNode;
  /** Otra forma de mandarlo, que se abre en otra pestaña. */
  readonly compartir?: { readonly texto: ReactNode; readonly href: string } | undefined;
}

export function CopiarEnlace({
  etiqueta,
  enlace,
  copiar,
  copiado,
  compartir,
}: PropsDeCopiarEnlace) {
  const [hecho, setHecho] = useState(false);
  const s = copiarEnlace();
  async function alCopiar() {
    try {
      await navigator.clipboard.writeText(enlace);
      setHecho(true);
    } catch {
      setHecho(false);
    }
  }
  return (
    <div className={s.raiz()}>
      <span className={s.etiqueta()}>{etiqueta}</span>
      <p className={s.enlace()}>{enlace}</p>
      <div className={s.acciones()}>
        <Boton intent="secundario" ancho="completo" icono={<IconoCopiar />} onClick={alCopiar}>
          {copiar}
        </Boton>
        {compartir ? (
          <BotonEnlace
            intent="secundario"
            ancho="completo"
            href={compartir.href}
            target="_blank"
            rel="noopener noreferrer"
          >
            {compartir.texto}
          </BotonEnlace>
        ) : null}
      </div>
      <p role="status" className={s.hecho()}>
        {hecho ? (
          <>
            <IconoCorrecto />
            {copiado}
          </>
        ) : null}
      </p>
    </div>
  );
}

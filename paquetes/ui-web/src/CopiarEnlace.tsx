// Un enlace para mandar a otra persona (una invitación): el enlace entero a
// la vista, «Copiar» y, si la pantalla lo da, otra forma de mandarlo (por
// WhatsApp). Al copiar, lo dice con ícono y texto y lo anuncia (EX-18). Si el
// navegador no deja copiar, lo dice y qué hacer: el enlace sigue a la vista
// para copiarlo a mano.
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
  /** Lo que se dice si el navegador no dejó copiar, con qué hacer. */
  readonly noSePudo: ReactNode;
  /** Otra forma de mandarlo, que se abre en otra pestaña. */
  readonly compartir?: { readonly texto: ReactNode; readonly href: string } | undefined;
}

/** Copia un texto y dice si pudo: el navegador puede no dejar (sin permiso, dentro de otra aplicación). */
export async function copiarAlPortapapeles(texto: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {
    return false;
  }
}

export function CopiarEnlace({
  etiqueta,
  enlace,
  copiar,
  copiado,
  noSePudo,
  compartir,
}: PropsDeCopiarEnlace) {
  const [hecho, setHecho] = useState<"copiado" | "no_se_pudo" | null>(null);
  const s = copiarEnlace();
  async function alCopiar() {
    setHecho((await copiarAlPortapapeles(enlace)) ? "copiado" : "no_se_pudo");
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
      <p role="status" className={hecho === "no_se_pudo" ? s.noSePudo() : s.hecho()}>
        {hecho === "copiado" ? (
          <>
            <IconoCorrecto />
            {copiado}
          </>
        ) : hecho === "no_se_pudo" ? (
          noSePudo
        ) : null}
      </p>
    </div>
  );
}

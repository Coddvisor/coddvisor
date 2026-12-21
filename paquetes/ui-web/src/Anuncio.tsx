// Lo que pasó después de una acción («Guardamos su perfil», «No hay mensajes
// nuevos»), que el lector de pantalla dice solo, sin robar el foco (EX-18). Es
// un estado que está antes que su texto: uno que aparece ya escrito no se
// anuncia, por eso nace vacío aunque la pantalla llegue con algo que decir.
// Vacío no ocupa sitio. Lo que sale mal va en AvisoDeError.
import { anuncio } from "@coddvisor/ui-recetas";
import { type ReactNode, useEffect, useState } from "react";

/** Lo que se espera, en milisegundos, para que el navegador ya conozca la región antes del texto. */
const LO_QUE_TARDA_EN_CONOCERSE = 100;

export function Anuncio({ children }: { readonly children?: ReactNode }) {
  const [conocida, setConocida] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setConocida(true), LO_QUE_TARDA_EN_CONOCERSE);
    return () => clearTimeout(t);
  }, []);
  const dicho = conocida ? children : null;
  return (
    <div role="status" className={anuncio({ vacio: !dicho })}>
      {dicho}
    </div>
  );
}
